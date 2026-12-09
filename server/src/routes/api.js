import 'express-async-errors';
import express from 'express'; import mongoose from 'mongoose'; import bcrypt from 'bcryptjs'; import jwt from 'jsonwebtoken'; import multer from 'multer'; import {randomBytes} from 'node:crypto'; import {toFile} from '@imagekit/nodejs';
import {User,ProviderProfile,Service,AvailabilitySlot,Booking,Payment,Wallet,Notification,Review,Favorite,Message,Complaint,Subscription,Job,AuditLog} from '../models/index.js'; import {authenticate,requireRole} from '../middleware/auth.js'; import {getAdminInviteError,getAdminOwnerError,notify} from '../controllers/helpers.js';
import {createImageKitClient} from '../config/imagekit.js';
const router=express.Router(); const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024},fileFilter:(req,file,cb)=>cb(null,['image/jpeg','image/png','application/pdf'].includes(file.mimetype))});
const avatarUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024},fileFilter:(req,file,cb)=>['image/jpeg','image/png','image/webp'].includes(file.mimetype)?cb(null,true):cb(new Error('Profile picture must be JPG, PNG, or WebP'))});
const safeUser=u=>({id:u._id,name:u.name,email:u.email,phone:u.phone,role:u.role,avatarUrl:u.avatarUrl||''});
const issueToken=u=>jwt.sign({id:u._id,role:u.role,tokenVersion:u.tokenVersion||0},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'7d'});
const bookingStatuses=['Requested','Accepted','On the way','In Progress','Completed','Cancelled'];
const selfRegisterableRoles=['customer','provider','user'];
const userRoles=['customer','provider','admin','senior','staff','user'];
const escapeRegex=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function receiveAvatar(req,res,next){avatarUpload.single('avatar')(req,res,error=>{if(error)return res.status(error.code==='LIMIT_FILE_SIZE'?413:400).json({message:error.message});next();});}
async function addBookingMetadata(bookings){
 const providerIds=bookings.map(booking=>booking.provider?._id).filter(Boolean);
 const bookingIds=bookings.map(booking=>booking._id);
 const [profiles,payments,reviews,ratings]=await Promise.all([ProviderProfile.find({user:{$in:providerIds},verificationStatus:'verified'}).select('user'),Payment.find({booking:{$in:bookingIds},status:'success'}).select('booking'),Review.find({booking:{$in:bookingIds}}).select('booking rating comment'),Review.aggregate([{$match:{provider:{$in:providerIds}}},{$group:{_id:'$provider',average:{$avg:'$rating'},count:{$sum:1}}}])]);
 const verifiedIds=new Set(profiles.map(profile=>String(profile.user)));
 const paidBookingIds=new Set(payments.map(payment=>String(payment.booking)));
 const reviewByBooking=new Map(reviews.map(review=>[String(review.booking),{rating:review.rating,comment:review.comment}]));
 const ratingByProvider=new Map(ratings.map(row=>[String(row._id),{average:Number(row.average.toFixed(2)),count:row.count}]));
 return bookings.map(booking=>({...booking.toObject(),providerIsVerified:Boolean(booking.provider&&verifiedIds.has(String(booking.provider._id))),providerRating:booking.provider?ratingByProvider.get(String(booking.provider._id))||{average:0,count:0}:null,review:reviewByBooking.get(String(booking._id))||null,isPaid:paidBookingIds.has(String(booking._id))}));
}
router.post('/auth/register',async(req,res)=>{try{const {name,email,phone,password,role='customer'}=req.body;if(!name||!email||!phone||!password)return res.status(400).json({message:'All fields are required'});if(!selfRegisterableRoles.includes(role))return res.status(400).json({message:'Invalid role'});if(password.length<6)return res.status(400).json({message:'Password must be at least 6 characters'});const user=await User.create({name,email,phone,passwordHash:await bcrypt.hash(password,10),role});if(role!=='user')await Wallet.create({user:user._id,balance:10000});if(role==='provider')await ProviderProfile.create({user:user._id});res.status(201).json({token:issueToken(user),user:safeUser(user)});}catch(e){res.status(400).json({message:e.code===11000?'Email already registered':e.message});}});
router.post('/auth/admin-register', async (req, res) => {
  try {
    const { name, email, phone, password, inviteCode } = req.body;
    const inviteError = getAdminInviteError(inviteCode);
    if (inviteError) return res.status(inviteError.status).json({ message: inviteError.message });
    const ownerError = getAdminOwnerError(email);
    if (ownerError) return res.status(ownerError.status).json({ message: ownerError.message });
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim()
      || typeof phone !== 'string' || !phone.trim() || typeof password !== 'string') {
      return res.status(400).json({ message: 'All fields are required' });
    }
    if (password.length < 12 || password.length > 128) {
      return res.status(400).json({ message: 'Admin passwords must be between 12 and 128 characters' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      passwordHash: await bcrypt.hash(password, 12),
      role: 'admin',
    });
    await User.updateMany(
      { _id: { $ne: user._id }, role: 'admin' },
      { $set: { role: 'customer' }, $inc: { tokenVersion: 1 } },
    );
    return res.status(201).json({ token: issueToken(user), user: safeUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'Email already registered' });
    console.error('Admin registration failed:', error);
    return res.status(500).json({ message: 'Admin account could not be created. Please try again.' });
  }
});
router.post('/auth/admin-claim',authenticate,async(req,res)=>{try{const inviteError=getAdminInviteError(req.body?.inviteCode);if(inviteError)return res.status(inviteError.status).json({message:inviteError.message});const ownerError=getAdminOwnerError(req.user.email);if(ownerError)return res.status(ownerError.status).json({message:ownerError.message});const {currentPassword,newPassword}=req.body||{};if(typeof currentPassword!=='string'||typeof newPassword!=='string')return res.status(400).json({message:'Current and new passwords are required'});if(newPassword.length<12||newPassword.length>128)return res.status(400).json({message:'Choose a new password with at least 12 characters'});if(currentPassword===newPassword)return res.status(400).json({message:'Choose a new password different from your current password'});const user=await User.findById(req.user._id);if(!user)return res.status(404).json({message:'User not found'});if(!await bcrypt.compare(currentPassword,user.passwordHash))return res.status(401).json({message:'Current password is incorrect'});user.role='admin';user.passwordHash=await bcrypt.hash(newPassword,12);user.tokenVersion=(user.tokenVersion||0)+1;await user.save();await User.updateMany({_id:{$ne:user._id},role:'admin'},{$set:{role:'customer'},$inc:{tokenVersion:1}});res.json({token:issueToken(user),user:safeUser(user)});}catch(error){console.error('Admin claim failed:',error);res.status(500).json({message:'Could not finish sole-admin setup. Please try again.'});}});
router.post('/auth/login',async(req,res)=>{const user=await User.findOne({email:req.body.email});if(!user||!user.isActive||!await bcrypt.compare(req.body.password||'',user.passwordHash))return res.status(401).json({message:'Incorrect email or password'});res.json({token:issueToken(user),user:safeUser(user)});});
router.get('/profile',authenticate,(req,res)=>res.json({user:safeUser(req.user)}));
router.patch('/profile', authenticate, receiveAvatar, async (req, res) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
    if (name.length < 2 || name.length > 80) return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
    if (phone.length < 7 || phone.length > 20) return res.status(400).json({ message: 'Phone must be between 7 and 20 characters' });
    if (await User.exists({ email, _id: { $ne: req.user._id } })) return res.status(409).json({ message: 'Email already registered' });

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    let avatar;
    if (req.file) {
      const imageKit = createImageKitClient();
      if (!imageKit) {
        return res.status(503).json({ message: 'Profile picture uploads require IMAGEKIT_PRIVATE_KEY configuration' });
      }
      try {
        const fileName = `user-${user._id}`;
        avatar = await imageKit.files.upload({
          file: await toFile(req.file.buffer, fileName, { type: req.file.mimetype }),
          fileName,
          folder: 'sahulat/profile-images',
          useUniqueFileName: false,
          overwriteFile: true,
        });
        if (!avatar.url || !avatar.fileId) throw new Error('ImageKit returned incomplete profile image details');
      } catch (error) {
        console.error('Profile picture upload failed:', error);
        return res.status(502).json({ message: 'ImageKit could not store the picture. Check IMAGEKIT_PRIVATE_KEY and try again.' });
      }
    }

    user.name = name;
    user.email = email;
    user.phone = phone;
    if (avatar) {
      user.avatarUrl = avatar.url;
      user.avatarFileId = avatar.fileId;
    }
    await user.save();
    res.json({ user: safeUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Email already registered' });
    console.error('Profile update failed:', error);
    res.status(500).json({ message: 'Profile update failed. Please try again.' });
  }
});
router.patch('/profile/password',authenticate,async(req,res)=>{try{const {currentPassword,newPassword}=req.body;if(typeof currentPassword!=='string'||typeof newPassword!=='string')return res.status(400).json({message:'Current and new passwords are required'});if(newPassword.length<8||newPassword.length>128)return res.status(400).json({message:'New password must be between 8 and 128 characters'});const user=await User.findById(req.user._id);if(!user)return res.status(404).json({message:'User not found'});if(!await bcrypt.compare(currentPassword,user.passwordHash))return res.status(400).json({message:'Current password is incorrect'});if(currentPassword===newPassword)return res.status(400).json({message:'Choose a password different from your current password'});user.passwordHash=await bcrypt.hash(newPassword,12);user.tokenVersion=(user.tokenVersion||0)+1;await user.save();req.app.get('io')?.in(`user:${user._id}`).disconnectSockets(true);res.json({token:issueToken(user),user:safeUser(user)});}catch(e){console.error('Password change failed:',e);res.status(500).json({message:'Password change failed'});}});
router.get('/auth/me',authenticate,(req,res)=>res.json({user:safeUser(req.user)}));
router.get('/services',async(req,res)=>{const filter={isActive:true};if(typeof req.query.category==='string'&&req.query.category.trim())filter.category=req.query.category.trim();if(typeof req.query.area==='string'&&req.query.area.trim())filter.serviceArea={$regex:escapeRegex(req.query.area.trim()),$options:'i'};if(typeof req.query.search==='string'&&req.query.search.trim()){const search=new RegExp(escapeRegex(req.query.search.trim()),'i');filter.$or=[{title:search},{description:search},{category:search}];}res.json(await Service.find(filter).sort({createdAt:-1}));});
router.get('/services/:id',async(req,res)=>{const item=await Service.findById(req.params.id);if(!item)return res.status(404).json({message:'Service not found'});res.json(item);});
router.get('/track/:trackingNumber',async(req,res)=>{const booking=await Booking.findOne({trackingNumber:req.params.trackingNumber}).populate('service','title category');if(!booking)return res.status(404).json({message:'Tracking number not found'});res.json({trackingNumber:booking.trackingNumber,status:booking.status,scheduledAt:booking.scheduledAt,service:booking.service?{title:booking.service.title,category:booking.service.category}:null,statusHistory:booking.statusHistory.map(({status,timestamp})=>({status,timestamp}))});});
router.get('/availability',async(req,res)=>{const {service:serviceId,from,to}=req.query;if(!mongoose.isValidObjectId(serviceId))return res.status(400).json({message:'A valid service is required'});const service=await Service.findOne({_id:serviceId,isActive:true});if(!service)return res.status(404).json({message:'Service not found'});const fromDate=new Date(from);const toDate=new Date(to);const now=new Date();if(Number.isNaN(fromDate.getTime())||Number.isNaN(toDate.getTime())||toDate<=fromDate||toDate-fromDate>31*24*60*60*1000)return res.status(400).json({message:'Choose a valid availability window of up to 31 days'});const profiles=await ProviderProfile.find({verificationStatus:'verified',available:true,serviceCategories:service.category}).select('user');const providerIds=profiles.map(profile=>profile.user);const slots=await AvailabilitySlot.find({provider:{$in:providerIds},status:'available',startAt:{$gte:fromDate>now?fromDate:now,$lte:toDate}}).populate('provider','name').sort({startAt:1}).limit(150);res.json(slots.map(slot=>({id:slot._id,startAt:slot.startAt,endAt:slot.endAt,provider:{id:slot.provider._id,name:slot.provider.name}})));});
router.get('/jobs',authenticate,async(req,res)=>{
 if(!['customer','provider','admin'].includes(req.user.role))return res.status(403).json({message:'Access denied'});
 let filter=req.user.role==='customer'?{customer:req.user._id}:{};
 if(req.user.role==='provider'){
  const profile=await ProviderProfile.findOne({user:req.user._id,verificationStatus:'verified'});
  if(!profile)return res.status(403).json({message:'Verified providers only can browse job listings'});
  filter={$or:[
   ...(profile.available?[{status:'open',category:{$in:profile.serviceCategories}}]:[]),
   {status:'awarded',acceptedProvider:req.user._id},
  ]};
 }
 const jobs=await Job.find(filter).populate('customer','name').populate('quotes.provider','name avatarUrl').populate('acceptedProvider','name phone avatarUrl').sort({createdAt:-1}).limit(100);
 const acceptedJobs=jobs.filter(job=>req.user.role==='provider'&&String(job.acceptedProvider?._id||job.acceptedProvider)===String(req.user._id));
 const acceptedCustomerIds=acceptedJobs.map(job=>job.customer?._id||job.customer);
 const customersWithPhone=acceptedCustomerIds.length?await User.find({_id:{$in:acceptedCustomerIds}}).select('_id phone').lean():[];
 const phoneByCustomer=new Map(customersWithPhone.map(customer=>[String(customer._id),customer.phone]));
 res.json(jobs.map(job=>{
  const item=job.toObject();
  if(req.user.role==='provider'){
   item.quotes=item.quotes.filter(quote=>String(quote.provider?._id||quote.provider)===String(req.user._id));
   const customerId=String(item.customer?._id||item.customer);
   if(item.status==='awarded'&&item.customer)item.customer.phone=phoneByCustomer.get(customerId);
  }
  return item;
 }));
});
router.post('/jobs',authenticate,requireRole('customer'),async(req,res)=>{
 const {title,description,category,location,budgetMin,budgetMax,preferredDate}=req.body||{};
 const min=Number(budgetMin);const max=Number(budgetMax);const date=new Date(preferredDate);
 if(typeof title!=='string'||title.trim().length<4||title.trim().length>120)return res.status(400).json({message:'Job title must be between 4 and 120 characters'});
 if(typeof description!=='string'||description.trim().length<10||description.trim().length>3000)return res.status(400).json({message:'Description must be between 10 and 3000 characters'});
 if(typeof category!=='string'||!category.trim()||category.trim().length>80)return res.status(400).json({message:'Choose a valid service category'});
 if(typeof location!=='string'||location.trim().length<4||location.trim().length>300)return res.status(400).json({message:'Enter a valid service location'});
 if(!Number.isFinite(min)||!Number.isFinite(max)||min<0||max<min||max>10000000)return res.status(400).json({message:'Enter a valid budget range in PKR'});
 if(Number.isNaN(date.getTime())||date<=new Date())return res.status(400).json({message:'Preferred date must be in the future'});
 const job=await Job.create({customer:req.user._id,title:title.trim(),description:description.trim(),category:category.trim(),location:location.trim(),budgetMin:min,budgetMax:max,preferredDate:date});
 res.status(201).json(job);
});
router.get('/jobs/:id',authenticate,async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid job id'});
 const job=await Job.findById(req.params.id).populate('customer','name').populate('quotes.provider','name avatarUrl').populate('acceptedProvider','name phone avatarUrl');
 if(!job)return res.status(404).json({message:'Job not found'});
 const isOwner=String(job.customer?._id||job.customer)===String(req.user._id);
 const isAcceptedProvider=String(job.acceptedProvider||'')===String(req.user._id);
 if(req.user.role==='admin'||isOwner)return res.json(job);
 if(req.user.role!=='provider')return res.status(403).json({message:'Access denied'});
 const profile=await ProviderProfile.findOne({user:req.user._id,verificationStatus:'verified'});
 if(!profile)return res.status(403).json({message:'Verified providers only can view job details'});
 if(job.status==='open'&&!profile.available)return res.status(403).json({message:'Set your provider profile to available to browse open jobs'});
 if(job.status!=='open'&&!isAcceptedProvider)return res.status(403).json({message:'This job is no longer available'});
 if(!isAcceptedProvider&&!profile.serviceCategories.includes(job.category))return res.status(403).json({message:'This job is outside your verified service categories'});
 const item=job.toObject();
 item.quotes=item.quotes.filter(quote=>String(quote.provider?._id||quote.provider)===String(req.user._id));
 if(isAcceptedProvider&&item.customer){
  const customer=await User.findById(item.customer._id||item.customer).select('phone').lean();
  item.customer.phone=customer?.phone;
 }
 res.json(item);
});
router.post('/jobs/:id/quotes',authenticate,requireRole('provider'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid job id'});
 const profile=await ProviderProfile.findOne({user:req.user._id,verificationStatus:'verified',available:true});
 if(!profile)return res.status(403).json({message:'Only verified, available providers can submit quotes'});
 const amount=Number(req.body?.amount);const estimatedDays=Number(req.body?.estimatedDays);const message=typeof req.body?.message==='string'?req.body.message.trim():'';
 if(!Number.isFinite(amount)||amount<1||amount>10000000)return res.status(400).json({message:'Enter a valid quote amount in PKR'});
 if(!Number.isInteger(estimatedDays)||estimatedDays<1||estimatedDays>365)return res.status(400).json({message:'Estimated duration must be from 1 to 365 days'});
 if(message.length<10||message.length>1000)return res.status(400).json({message:'Quote message must be between 10 and 1000 characters'});
 const job=await Job.findById(req.params.id);
 if(!job)return res.status(404).json({message:'Job not found'});
 if(job.status!=='open'||job.preferredDate<=new Date())return res.status(409).json({message:'This job is no longer accepting quotes'});
 if(!profile.serviceCategories.includes(job.category))return res.status(403).json({message:'This job is outside your verified service categories'});
 const result=await Job.updateOne(
  {_id:job._id,status:'open',preferredDate:{$gt:new Date()},'quotes.provider':{$ne:req.user._id}},
  {$push:{quotes:{provider:req.user._id,amount,estimatedDays,message}}},
 );
 if(!result.modifiedCount)return res.status(409).json({message:'You have already quoted or this job is no longer open'});
 const updated=await Job.findById(job._id).select('customer title').lean();
 try{await notify(req.app.get('io'),updated.customer,'New quote received',`A provider sent a quote for "${updated.title}"`,undefined,'job');}
 catch(error){console.error('Job quote notification failed:',error);}
 const saved=await Job.findOne({_id:job._id,'quotes.provider':req.user._id}).select('quotes').lean();
 res.status(201).json(saved.quotes.find(quote=>String(quote.provider)===String(req.user._id)));
});
router.patch('/jobs/:id/quotes/:quoteId/accept',authenticate,requireRole('customer'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id)||!mongoose.isValidObjectId(req.params.quoteId))return res.status(400).json({message:'Invalid job or quote id'});
 const job=await Job.findOne({_id:req.params.id,customer:req.user._id,status:'open'}).select('quotes');
 if(!job)return res.status(404).json({message:'Open job not found'});
 const quote=job.quotes.id(req.params.quoteId);
 if(!quote||quote.status!=='pending')return res.status(404).json({message:'Pending quote not found'});
 const updated=await Job.findOneAndUpdate(
  {_id:job._id,customer:req.user._id,status:'open',quotes:{$elemMatch:{_id:quote._id,status:'pending'}}},
  {$set:{status:'awarded',acceptedQuote:quote._id,acceptedProvider:quote.provider,'quotes.$[other].status':'rejected','quotes.$[winner].status':'accepted'}},
  {new:true,arrayFilters:[{'other._id':{$ne:quote._id}},{'winner._id':quote._id}]},
 ).populate('quotes.provider','name avatarUrl').populate('acceptedProvider','name phone avatarUrl');
 if(!updated)return res.status(409).json({message:'This job or quote has already been updated'});
 try{await notify(req.app.get('io'),quote.provider,'Your quote was accepted',`Your quote for "${updated.title}" was accepted`,undefined,'job');}
 catch(error){console.error('Accepted quote notification failed:',error);}
 res.json(updated);
});
router.patch('/jobs/:id/cancel',authenticate,requireRole('customer'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid job id'});
 const job=await Job.findOneAndUpdate({_id:req.params.id,customer:req.user._id,status:'open'},{$set:{status:'cancelled'}},{new:true});
 if(!job)return res.status(404).json({message:'Open job not found'});
 res.json(job);
});
router.get('/providers/:id/ratings',async(req,res)=>{if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid provider id'});const [result]=await Review.aggregate([{$match:{provider:new mongoose.Types.ObjectId(req.params.id)}},{$group:{_id:null,average:{$avg:'$rating'},count:{$sum:1}}}]);res.json({provider:req.params.id,average:result?Number(result.average.toFixed(2)):0,count:result?.count||0});});
router.get('/providers',async(req,res)=>{
 const filter={verificationStatus:'verified',available:true};
 if(typeof req.query.category==='string'&&req.query.category.trim())filter.serviceCategories=req.query.category.trim();
 if(typeof req.query.area==='string'&&req.query.area.trim())filter.serviceAreas={$regex:escapeRegex(req.query.area.trim()),$options:'i'};
 const profiles=await ProviderProfile.find(filter).populate('user','name avatarUrl').sort({createdAt:-1}).limit(100);
 const providerIds=profiles.map(profile=>profile.user?._id).filter(Boolean);
 const ratings=providerIds.length?await Review.aggregate([{$match:{provider:{$in:providerIds}}},{$group:{_id:'$provider',average:{$avg:'$rating'},count:{$sum:1}}}]):[];
 const ratingByProvider=new Map(ratings.map(rating=>[String(rating._id),{average:Number(rating.average.toFixed(1)),count:rating.count}]));
 const search=typeof req.query.search==='string'?req.query.search.trim().toLowerCase():'';
 const providers=profiles.filter(profile=>profile.user).map(profile=>({
  id:profile.user._id,
  name:profile.user.name,
  avatarUrl:profile.user.avatarUrl||'',
  bio:profile.bio,
  serviceCategories:profile.serviceCategories,
  serviceAreas:profile.serviceAreas,
  rating:ratingByProvider.get(String(profile.user._id))||{average:0,count:0},
 })).filter(provider=>!search||`${provider.name} ${provider.bio} ${provider.serviceCategories.join(' ')}`.toLowerCase().includes(search));
 providers.sort((left,right)=>right.rating.average-left.rating.average||right.rating.count-left.rating.count);
 res.json(providers.slice(0,20));
});
router.post('/admin/services',authenticate,requireRole('admin'),async(req,res)=>{try{res.status(201).json(await Service.create(req.body));}catch(e){res.status(400).json({message:e.message});}});
router.patch('/admin/services/:id',authenticate,requireRole('admin'),async(req,res)=>{const item=await Service.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true});res.json(item);});
router.delete('/admin/services/:id',authenticate,requireRole('admin'),async(req,res)=>{await Service.findByIdAndUpdate(req.params.id,{isActive:false});res.json({message:'Service deactivated'});});
router.post('/providers/apply',authenticate,requireRole('provider'),upload.array('documents',5),async(req,res)=>{
 const docs=[];
 if(req.files?.length){
  const imageKit=createImageKitClient();
  if(!imageKit)return res.status(503).json({message:'Provider document uploads require IMAGEKIT_PRIVATE_KEY configuration'});
  try{
   for(const [index,file] of req.files.entries()){
    const safeName=file.originalname.replace(/[^a-zA-Z0-9._-]/g,'_');
    const fileName=`provider-${req.user._id}-${Date.now()}-${index}-${safeName}`;
    const result=await imageKit.files.upload({
     file:await toFile(file.buffer,fileName,{type:file.mimetype}),
     fileName,
     folder:'sahulat/provider-documents',
     isPrivateFile:true,
    });
    if(!result.url||!result.fileId)throw new Error('ImageKit returned incomplete provider document details');
    docs.push({url:result.url,fileId:result.fileId,originalName:file.originalname});
   }
  }catch(error){
   console.error('Provider document upload failed:',error);
   return res.status(502).json({message:'ImageKit could not store the provider documents. Check IMAGEKIT_PRIVATE_KEY and try again.'});
  }
 }
 try{
  const profile=await ProviderProfile.findOneAndUpdate({user:req.user._id},{bio:req.body.bio,serviceCategories:(req.body.serviceCategories||'').split(',').map(x=>x.trim()).filter(Boolean),documents:docs.length?docs:undefined,verificationStatus:'pending',rejectionReason:''},{new:true,upsert:true});
  res.json(profile);
 }catch(error){
  console.error('Provider application update failed:',error);
  res.status(500).json({message:'Provider application could not be saved. Please try again.'});
 }
});
router.get('/providers/me',authenticate,requireRole('provider'),async(req,res)=>res.json(await ProviderProfile.findOne({user:req.user._id})));
router.get('/providers/availability',authenticate,requireRole('provider'),async(req,res)=>res.json(await AvailabilitySlot.find({provider:req.user._id,startAt:{$gte:new Date()}}).populate('booking','trackingNumber status').sort({startAt:1})));
router.post('/providers/availability',authenticate,requireRole('provider'),async(req,res)=>{const startAt=new Date(req.body.startAt);const now=new Date();if(Number.isNaN(startAt.getTime())||startAt<=now||startAt.getUTCMinutes()!==0||startAt.getUTCSeconds()!==0||startAt.getUTCMilliseconds()!==0)return res.status(400).json({message:'Choose a future, full-hour start time'});const profile=await ProviderProfile.findOne({user:req.user._id});if(!profile)return res.status(404).json({message:'Provider profile not found'});const endAt=new Date(startAt.getTime()+60*60*1000);if(await Booking.exists({provider:req.user._id,status:{$in:['Requested','Accepted','On the way','In Progress']},scheduledAt:{$gte:startAt,$lt:endAt}}))return res.status(409).json({message:'An active booking already overlaps this hour'});try{const slot=await AvailabilitySlot.create({provider:req.user._id,startAt,endAt});res.status(201).json(slot);}catch(error){if(error.code===11000)return res.status(409).json({message:'You already have an availability slot at this time'});console.error('Availability slot creation failed:',error);res.status(500).json({message:'Availability could not be saved'});}});
router.delete('/providers/availability/:id',authenticate,requireRole('provider'),async(req,res)=>{const slot=await AvailabilitySlot.findOne({_id:req.params.id,provider:req.user._id});if(!slot)return res.status(404).json({message:'Availability slot not found'});if(slot.status!=='available'||slot.startAt<=new Date())return res.status(409).json({message:'Booked or past availability cannot be removed'});await slot.deleteOne();res.json({message:'Availability slot removed'});});
router.get('/admin/providers',authenticate,requireRole('admin'),async(req,res)=>res.json(await ProviderProfile.find().populate('user','name email phone').sort({createdAt:-1})));
router.patch('/admin/providers/:id/verify',authenticate,requireRole('admin'),async(req,res)=>{const status=req.body.status;if(!['verified','rejected'].includes(status))return res.status(400).json({message:'Invalid verification status'});const p=await ProviderProfile.findByIdAndUpdate(req.params.id,{verificationStatus:status,rejectionReason:status==='rejected'?req.body.reason||'Please update your application':'',verifiedAt:status==='verified'?new Date():null},{new:true});if(!p)return res.status(404).json({message:'Provider not found'});res.json(p);});
router.post('/bookings',authenticate,requireRole('customer','user'),async(req,res)=>{try{const service=await Service.findOne({_id:req.body.service,isActive:true});if(!service)return res.status(400).json({message:'Service unavailable'});if(typeof req.body.address!=='string'||req.body.address.trim().length<5||req.body.address.trim().length>500)return res.status(400).json({message:'Enter a valid service address'});if(!mongoose.isValidObjectId(req.body.availabilitySlot))return res.status(400).json({message:'Choose an available appointment time'});const slot=await AvailabilitySlot.findById(req.body.availabilitySlot);if(!slot||slot.status!=='available'||slot.startAt<=new Date())return res.status(409).json({message:'That appointment is no longer available. Choose another time.'});const profile=await ProviderProfile.findOne({user:slot.provider,verificationStatus:'verified',available:true,serviceCategories:service.category});if(!profile)return res.status(409).json({message:'That provider is no longer available for this service'});const booking=new Booking({trackingNumber:`SH-${new Date().getFullYear()}-${randomBytes(8).toString('hex').toUpperCase()}`,customer:req.user._id,provider:slot.provider,service:service._id,availabilitySlot:slot._id,address:req.body.address.trim(),scheduledAt:slot.startAt,amount:service.basePrice,status:'Requested',statusHistory:[{status:'Requested',changedBy:req.user._id}]});const reserved=await AvailabilitySlot.findOneAndUpdate({_id:slot._id,status:'available'},{$set:{status:'booked',booking:booking._id}},{new:true});if(!reserved)return res.status(409).json({message:'That appointment was just booked. Choose another time.'});try{await booking.save();}catch(error){await AvailabilitySlot.updateOne({_id:slot._id,status:'booked',booking:booking._id},{$set:{status:'available'},$unset:{booking:1}});throw error;}let notificationWarning='';try{await notify(req.app.get('io'),slot.provider,'New service request',`A new ${service.title} booking is available`,booking._id);}catch(error){console.error('Booking notification failed:',error);notificationWarning='Booking created, but the provider notification could not be sent.';}res.status(201).json({...booking.toObject(),notificationWarning});}catch(error){if(error.code===11000)return res.status(409).json({message:'Booking could not be created because the tracking number is already in use'});console.error('Booking creation failed:',error);res.status(500).json({message:'Booking could not be created. Please try again.'});}});
router.get('/bookings/my',authenticate,async(req,res)=>{if(!['customer','user','provider','admin'].includes(req.user.role))return res.status(403).json({message:'Access denied'});let filter=['customer','user'].includes(req.user.role)?{customer:req.user._id}:{};if(req.user.role==='provider'){const profile=await ProviderProfile.findOne({user:req.user._id,verificationStatus:'verified'});const categories=profile?.serviceCategories||[];const matching=await Service.find({category:{$in:categories}}).select('_id');filter={$or:[{provider:req.user._id},{provider:null,status:'Requested',service:{$in:matching.map(x=>x._id)}}]};}const bookings=await Booking.find(filter).populate({path:'service',select:'title category serviceArea basePrice'}).populate({path:'customer',select:'name email'}).populate({path:'provider',select:'name email'}).sort({createdAt:-1});res.json(await addBookingMetadata(bookings));});
router.get('/bookings/:id',authenticate,async(req,res)=>{if(!['admin','provider','customer','user'].includes(req.user.role))return res.status(403).json({message:'Access denied'});const b=await Booking.findById(req.params.id).populate('service customer provider','title name email');if(!b)return res.status(404).json({message:'Booking not found'});if(req.user.role!=='admin'&&String(b.customer?._id||b.customer)!==String(req.user._id)&&String(b.provider?._id||b.provider)!==String(req.user._id))return res.status(403).json({message:'Not your booking'});res.json(b);});
router.patch('/bookings/:id/status', authenticate, async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });

  const next = req.body.status;
  const transitions = {
    Requested: ['Accepted', 'Cancelled'],
    Accepted: ['On the way', 'Cancelled'],
    'On the way': ['In Progress', 'Cancelled'],
    'In Progress': ['Completed'],
  };
  if (!transitions[booking.status]?.includes(next)) {
    return res.status(400).json({ message: 'Invalid status transition' });
  }

  const filter = { _id: booking._id, status: booking.status };
  const update = {
    $set: { status: next },
    $push: {
      statusHistory: {
        status: next,
        changedBy: req.user._id,
        note: typeof req.body.note === 'string' ? req.body.note.slice(0, 500) : '',
      },
    },
  };

  if (req.user.role === 'provider') {
    if (booking.provider && String(booking.provider) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This booking is assigned to another provider' });
    }
    if (!booking.provider && next !== 'Accepted') {
      return res.status(403).json({ message: 'Only the assigned provider can change this booking' });
    }
    if (next === 'Accepted') {
      const profile = await ProviderProfile.findOne({
        user: req.user._id,
        verificationStatus: 'verified',
      });
      const service = await Service.findById(booking.service);
      if (!profile || !service || !profile.serviceCategories.includes(service.category)) {
        return res.status(403).json({ message: 'You are not verified for this service category' });
      }

      if (booking.availabilitySlot) {
        const slot = await AvailabilitySlot.findOne({
          booking: booking._id,
          provider: req.user._id,
          status: 'booked',
        });
        if (!slot) {
          return res.status(409).json({ message: 'The reserved appointment slot is no longer available' });
        }
      } else {
        const start = new Date(booking.scheduledAt.getTime() - 60 * 60 * 1000);
        const end = new Date(booking.scheduledAt.getTime() + 60 * 60 * 1000);
        const conflict = await Booking.exists({
          _id: { $ne: booking._id },
          provider: req.user._id,
          status: { $in: ['Requested', 'Accepted', 'On the way', 'In Progress'] },
          scheduledAt: { $gt: start, $lt: end },
        });
        if (conflict) {
          return res.status(409).json({ message: 'This time conflicts with another active booking' });
        }
      }
    }
    filter.provider = booking.provider || null;
    if (next === 'Accepted') update.$set.provider = req.user._id;
  } else if (req.user.role === 'admin') {
    if (!['Requested', 'Accepted', 'On the way', 'In Progress'].includes(booking.status)) {
      return res.status(400).json({ message: 'Invalid status transition' });
    }
  } else if (['customer', 'user'].includes(req.user.role)) {
    if (
      String(booking.customer) !== String(req.user._id)
      || next !== 'Cancelled'
      || !['Requested', 'Accepted'].includes(booking.status)
    ) {
      return res.status(403).json({ message: 'You cannot make this status change' });
    }
    filter.customer = req.user._id;
  } else {
    return res.status(403).json({ message: 'Access denied' });
  }

  const updated = await Booking.findOneAndUpdate(filter, update, { new: true });
  if (!updated) return res.status(409).json({ message: 'The booking changed. Refresh and try again.' });
  if (next === 'Cancelled' && updated.availabilitySlot) {
    await AvailabilitySlot.updateOne(
      { booking: updated._id, status: 'booked', startAt: { $gt: new Date() } },
      { $set: { status: 'available' }, $unset: { booking: 1 } },
    );
  }

  const target = ['customer', 'user'].includes(req.user.role) ? updated.provider : updated.customer;
  if (target) {
    try {
      await notify(
        req.app.get('io'),
        target,
        'Booking updated',
        `Booking ${updated.trackingNumber} is now ${next}`,
        updated._id,
      );
    } catch (error) {
      console.error('Booking notification failed:', error);
    }
  }
  res.json(updated);
});
router.get('/wallet',authenticate,requireRole('admin','provider','customer'),async(req,res)=>res.json(await Wallet.findOne({user:req.user._id})));
router.post('/payments/wallet',authenticate,requireRole('customer'),async(req,res)=>{const {bookingId,idempotencyKey}=req.body;if(!idempotencyKey)return res.status(400).json({message:'Idempotency key required'});const old=await Payment.findOne({idempotencyKey});if(old)return res.json({payment:old,replayed:true});const booking=await Booking.findById(bookingId);if(!booking||String(booking.customer)!==String(req.user._id))return res.status(404).json({message:'Booking not found'});if(booking.status!=='Completed')return res.status(400).json({message:'Only completed bookings can be paid'});if(await Payment.findOne({booking:booking._id,status:'success'}))return res.status(409).json({message:'Booking already paid'});const session=await mongoose.startSession();let payment;try{await session.withTransaction(async()=>{const existing=await Payment.findOne({idempotencyKey}).session(session);if(existing){payment=existing;return;}const wallet=await Wallet.findOne({user:req.user._id}).session(session);if(!wallet||wallet.balance<booking.amount)throw new Error('Insufficient wallet balance');wallet.balance-=booking.amount;await wallet.save({session});[payment]=await Payment.create([{booking:booking._id,customer:req.user._id,amount:booking.amount,idempotencyKey,receiptNumber:`SHR-${Date.now()}`,status:'success'}],{session});});const wallet=await Wallet.findOne({user:req.user._id});res.status(payment?201:200).json({payment,wallet});}catch(e){return res.status(e.message==='Insufficient wallet balance'?400:409).json({message:e.code===11000?'Payment request already processed':e.message});}finally{await session.endSession();}});
router.get('/bookings/:id/receipt',authenticate,async(req,res)=>{const p=await Payment.findOne({booking:req.params.id}).populate({path:'booking',populate:[{path:'service',select:'title category serviceArea'},{path:'customer',select:'name email'},{path:'provider',select:'name email'}]});if(!p)return res.status(404).json({message:'Receipt not found'});if(req.user.role!=='admin'&&String(p.customer)!==String(req.user._id))return res.status(403).json({message:'Access denied'});res.json(p);});
router.get('/notifications',authenticate,async(req,res)=>res.json(await Notification.find({user:req.user._id}).sort({createdAt:-1}).limit(100)));
router.get('/notifications/unread-count',authenticate,async(req,res)=>res.json({count:await Notification.countDocuments({user:req.user._id,isRead:false})}));
router.patch('/notifications/:id/read',authenticate,async(req,res)=>{const n=await Notification.findOneAndUpdate({_id:req.params.id,user:req.user._id},{isRead:true},{new:true});if(!n)return res.status(404).json({message:'Notification not found'});res.json(n);});
router.get('/messages/unread-count',authenticate,requireRole('customer','provider'),async(req,res)=>res.json({count:await Message.countDocuments({recipient:req.user._id,readAt:null})}));
router.get('/messages/:bookingId',authenticate,requireRole('customer','provider'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.bookingId))return res.status(400).json({message:'Invalid booking id'});
 const booking=await Booking.findById(req.params.bookingId);
 if(!booking||!booking.provider||!['customer','provider'].includes(req.user.role))return res.status(404).json({message:'Conversation not found'});
 const isParticipant=String(booking.customer)===String(req.user._id)||String(booking.provider)===String(req.user._id);
 if(!isParticipant)return res.status(403).json({message:'This conversation is not yours'});
 await Message.updateMany({booking:booking._id,recipient:req.user._id,readAt:null},{$set:{readAt:new Date()}});
 const messages=await Message.find({booking:booking._id}).populate('sender','name avatarUrl role').populate('recipient','name avatarUrl role').sort({createdAt:-1}).limit(200);
 res.json(messages.reverse());
});
router.post('/messages/:bookingId',authenticate,requireRole('customer','provider'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.bookingId))return res.status(400).json({message:'Invalid booking id'});
 const body=typeof req.body.body==='string'?req.body.body.trim():'';
 if(!body||body.length>2000)return res.status(400).json({message:'Message must be between 1 and 2000 characters'});
 const booking=await Booking.findById(req.params.bookingId);
 if(!booking||!booking.provider)return res.status(404).json({message:'Conversation not found'});
 if(booking.status==='Cancelled')return res.status(409).json({message:'Messages are closed for cancelled bookings'});
 const senderIsCustomer=String(booking.customer)===String(req.user._id)&&req.user.role==='customer';
 const senderIsProvider=String(booking.provider)===String(req.user._id)&&req.user.role==='provider';
 if(!senderIsCustomer&&!senderIsProvider)return res.status(403).json({message:'This conversation is not yours'});
 const recipient=senderIsCustomer?booking.provider:booking.customer;
 const message=await Message.create({booking:booking._id,sender:req.user._id,recipient,body});
 await message.populate([{path:'sender',select:'name avatarUrl role'},{path:'recipient',select:'name avatarUrl role'}]);
 try{await notify(req.app.get('io'),recipient,'New message',`${req.user.name} sent you a message`,booking._id,'message');}
 catch(error){console.error('Message notification failed:',error);}
 res.status(201).json(message);
});
router.get('/favorites',authenticate,requireRole('customer'),async(req,res)=>{
 const favorites=await Favorite.find({user:req.user._id}).populate('provider','name avatarUrl role isActive').sort({createdAt:-1});
 const providers=favorites.map(item=>item.provider).filter(provider=>provider?.isActive&&provider.role==='provider');
 const ids=providers.map(provider=>provider._id);
 const [profiles,ratings]=await Promise.all([
  ProviderProfile.find({user:{$in:ids},verificationStatus:'verified',available:true}).select('user serviceCategories serviceAreas'),
  ids.length?Review.aggregate([{$match:{provider:{$in:ids}}},{$group:{_id:'$provider',average:{$avg:'$rating'},count:{$sum:1}}}]):[],
 ]);
 const profileByUser=new Map(profiles.map(profile=>[String(profile.user),profile]));
 const ratingByUser=new Map(ratings.map(row=>[String(row._id),{average:Number(row.average.toFixed(1)),count:row.count}]));
 res.json(favorites.flatMap(item=>{
  const provider=item.provider;
  const profile=provider&&profileByUser.get(String(provider._id));
  if(!provider||!profile)return [];
  return [{id:item._id,createdAt:item.createdAt,provider:{id:provider._id,name:provider.name,avatarUrl:provider.avatarUrl||'',serviceCategories:profile.serviceCategories,serviceAreas:profile.serviceAreas,rating:ratingByUser.get(String(provider._id))||{average:0,count:0}}}];
 }));
});
router.post('/favorites/:providerId',authenticate,requireRole('customer'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.providerId))return res.status(400).json({message:'Invalid provider id'});
 if(String(req.params.providerId)===String(req.user._id))return res.status(400).json({message:'You cannot favorite your own account'});
 const provider=await User.findOne({_id:req.params.providerId,role:'provider',isActive:true}).select('_id');
 const profile=provider&&await ProviderProfile.findOne({user:provider._id,verificationStatus:'verified',available:true});
 if(!profile)return res.status(404).json({message:'Verified available provider not found'});
 try{res.status(201).json(await Favorite.create({user:req.user._id,provider:provider._id}));}
 catch(error){if(error.code===11000)return res.status(409).json({message:'Provider is already in favourites'});throw error;}
});
router.delete('/favorites/:providerId',authenticate,requireRole('customer'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.providerId))return res.status(400).json({message:'Invalid provider id'});
 const favorite=await Favorite.findOneAndDelete({user:req.user._id,provider:req.params.providerId});
 if(!favorite)return res.status(404).json({message:'Favourite not found'});
 res.json({message:'Provider removed from favourites'});
});
router.get('/reviews',authenticate,async(req,res)=>{
 if(!['admin','customer','provider'].includes(req.user.role))return res.status(403).json({message:'Access denied'});
 const filter=req.user.role==='customer'?{customer:req.user._id}:req.user.role==='provider'?{provider:req.user._id}:{};
 const reviews=await Review.find(filter).populate({path:'booking',select:'trackingNumber scheduledAt service',populate:{path:'service',select:'title category'}}).populate('customer','name avatarUrl').populate('provider','name avatarUrl').sort({createdAt:-1}).limit(200);
 res.json(reviews);
});
router.patch('/reviews/:id',authenticate,requireRole('customer'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid review id'});
 const rating=Number(req.body.rating);
 const comment=typeof req.body.comment==='string'?req.body.comment.trim():'';
 if(!Number.isInteger(rating)||rating<1||rating>5)return res.status(400).json({message:'Rating must be a whole number from 1 to 5'});
 if(comment.length>1000)return res.status(400).json({message:'Review must be 1000 characters or fewer'});
 const review=await Review.findOneAndUpdate({_id:req.params.id,customer:req.user._id},{$set:{rating,comment}},{new:true,runValidators:true});
 if(!review)return res.status(404).json({message:'Review not found'});
 res.json(review);
});
router.delete('/reviews/:id',authenticate,async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid review id'});
 const filter=req.user.role==='admin'?{_id:req.params.id}:{_id:req.params.id,customer:req.user._id};
 if(!['admin','customer'].includes(req.user.role))return res.status(403).json({message:'Access denied'});
 const review=await Review.findOneAndDelete(filter);
 if(!review)return res.status(404).json({message:'Review not found'});
 res.json({message:'Review deleted'});
});
router.get('/complaints',authenticate,requireRole('customer','admin'),async(req,res)=>{
 const filter=req.user.role==='admin'?{}:{customer:req.user._id};
 const complaints=await Complaint.find(filter).populate({path:'booking',select:'trackingNumber status service',populate:{path:'service',select:'title'}}).populate('customer','name email').sort({createdAt:-1}).limit(200);
 res.json(complaints);
});
router.post('/complaints',authenticate,requireRole('customer'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.body.booking))return res.status(400).json({message:'Select one of your bookings'});
 const booking=await Booking.findOne({_id:req.body.booking,customer:req.user._id});
 if(!booking)return res.status(404).json({message:'Booking not found'});
 const categories=['Service quality','Provider conduct','Scheduling','Payment','Other'];
 const category=typeof req.body.category==='string'?req.body.category:'';
 const subject=typeof req.body.subject==='string'?req.body.subject.trim():'';
 const description=typeof req.body.description==='string'?req.body.description.trim():'';
 if(!categories.includes(category))return res.status(400).json({message:'Choose a valid complaint category'});
 if(subject.length<4||subject.length>120)return res.status(400).json({message:'Subject must be between 4 and 120 characters'});
 if(description.length<10||description.length>3000)return res.status(400).json({message:'Description must be between 10 and 3000 characters'});
 const complaint=await Complaint.create({customer:req.user._id,booking:booking._id,category,subject,description});
 res.status(201).json(complaint);
});
router.patch('/complaints/:id',authenticate,requireRole('admin'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid complaint id'});
 const allowedStatuses=['open','in_review','resolved','closed'];
 const status=req.body.status;
 const adminNote=typeof req.body.adminNote==='string'?req.body.adminNote.trim():'';
 if(!allowedStatuses.includes(status))return res.status(400).json({message:'Choose a valid complaint status'});
 if(adminNote.length>1000)return res.status(400).json({message:'Admin note must be 1000 characters or fewer'});
 const complaint=await Complaint.findByIdAndUpdate(req.params.id,{$set:{status,adminNote,reviewedBy:req.user._id,reviewedAt:new Date()}},{new:true,runValidators:true});
 if(!complaint)return res.status(404).json({message:'Complaint not found'});
 res.json(complaint);
});
router.get('/subscriptions/mine',authenticate,requireRole('customer'),async(req,res)=>res.json(await Subscription.findOne({customer:req.user._id})));
router.post('/subscriptions/request',authenticate,requireRole('customer'),async(req,res)=>{
 const current=await Subscription.findOne({customer:req.user._id});
 if(current&&['pending','active'].includes(current.status))return res.status(409).json({message:'You already have a pending or active subscription'});
 try{
  const subscription=current
   ? await Subscription.findOneAndUpdate({customer:req.user._id},{$set:{plan:'sahulat-plus',status:'pending',billingPeriod:'monthly',requestedAt:new Date(),reviewedBy:null,reviewedAt:null}},{new:true,runValidators:true})
   : await Subscription.create({customer:req.user._id,plan:'sahulat-plus',billingPeriod:'monthly',status:'pending'});
  res.status(201).json(subscription);
 }catch(error){if(error.code===11000)return res.status(409).json({message:'A subscription request is already being processed'});throw error;}
});
router.patch('/subscriptions/cancel',authenticate,requireRole('customer'),async(req,res)=>{
 const subscription=await Subscription.findOneAndUpdate({customer:req.user._id,status:{$in:['pending','active']}},{$set:{status:'cancelled'}},{new:true});
 if(!subscription)return res.status(404).json({message:'No active or pending subscription to cancel'});
 res.json(subscription);
});
router.get('/admin/subscriptions',authenticate,requireRole('admin'),async(req,res)=>res.json(await Subscription.find().populate('customer','name email phone').sort({updatedAt:-1})));
router.patch('/admin/subscriptions/:id',authenticate,requireRole('admin'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid subscription id'});
 const status=req.body.status;
 if(!['active','declined','cancelled'].includes(status))return res.status(400).json({message:'Invalid subscription decision'});
 const subscription=await Subscription.findByIdAndUpdate(req.params.id,{$set:{status,reviewedBy:req.user._id,reviewedAt:new Date()}},{new:true,runValidators:true});
 if(!subscription)return res.status(404).json({message:'Subscription request not found'});
 res.json(subscription);
});
router.get('/admin/users',authenticate,requireRole('admin'),async(req,res)=>{
 const search=typeof req.query.search==='string'?req.query.search.trim():'';
 const role=typeof req.query.role==='string'?req.query.role:'';
 const status=typeof req.query.status==='string'?req.query.status:'';
 const page=Math.max(1,Number.parseInt(req.query.page,10)||1);
 const pageSize=25;
 if(search.length>100)return res.status(400).json({message:'Search must be 100 characters or fewer'});
 if(role&&!userRoles.includes(role))return res.status(400).json({message:'Invalid role filter'});
 if(status&&!['active','inactive'].includes(status))return res.status(400).json({message:'Invalid account status filter'});
 const filter={};
 if(role)filter.role=role;
 if(status)filter.isActive=status==='active';
 if(search){
  const expression=new RegExp(escapeRegex(search),'i');
  filter.$or=[{name:expression},{email:expression},{phone:expression}];
 }
 const [users,total]=await Promise.all([
  User.find(filter).select('name email phone role avatarUrl isActive createdAt').sort({createdAt:-1,_id:1}).skip((page-1)*pageSize).limit(pageSize).lean(),
  User.countDocuments(filter),
 ]);
 res.json({users,total,page,pageSize});
});
router.patch('/admin/users/:id',authenticate,requireRole('admin'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid user id'});
 const body=req.body||{};
 const user=await User.findById(req.params.id);
 if(!user)return res.status(404).json({message:'User not found'});
 const name=body.name===undefined?user.name:typeof body.name==='string'?body.name.trim():'';
 const email=body.email===undefined?user.email:typeof body.email==='string'?body.email.trim().toLowerCase():'';
 const phone=body.phone===undefined?user.phone:typeof body.phone==='string'?body.phone.trim():'';
 const role=body.role===undefined?user.role:body.role;
 if(name.length<2||name.length>80)return res.status(400).json({message:'Name must be between 2 and 80 characters'});
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({message:'Enter a valid email address'});
 if(phone.length<7||phone.length>20)return res.status(400).json({message:'Phone must be between 7 and 20 characters'});
 if(!userRoles.includes(role))return res.status(400).json({message:'Invalid user role'});
 if(String(user._id)===String(req.user._id)&&role!==user.role)return res.status(403).json({message:'You cannot change your own role'});
 if(await User.exists({email,_id:{$ne:user._id}}))return res.status(409).json({message:'Email already registered'});
 const roleChanged=user.role!==role;
 if(user.role==='admin'&&user.isActive&&role!=='admin'){
  const anotherAdmin=await User.exists({role:'admin',isActive:true,_id:{$ne:user._id}});
  if(!anotherAdmin)return res.status(409).json({message:'The last active admin cannot be demoted'});
 }
 const previousRole=user.role;
 user.name=name;
 user.email=email;
 user.phone=phone;
 user.role=role;
 if(roleChanged)user.tokenVersion=(user.tokenVersion||0)+1;
 try{await user.save();}
 catch(error){if(error.code===11000)return res.status(409).json({message:'Email already registered'});throw error;}
 if(roleChanged){
  await ProviderProfile.updateOne({user:user._id},{$set:{verificationStatus:'pending',available:false,verifiedAt:null}},{upsert:role==='provider'});
  req.app.get('io')?.in(`user:${user._id}`).disconnectSockets(true);
  try{await AuditLog.create({actor:req.user._id,action:'user.role_changed',entity:'User',entityId:String(user._id),details:{from:previousRole,to:role}});}
  catch(error){console.error('User role change audit record failed:',error);}
 }
 res.json({user:{id:user._id,name:user.name,email:user.email,phone:user.phone,role:user.role,avatarUrl:user.avatarUrl||'',isActive:user.isActive,createdAt:user.createdAt}});
});
router.delete('/admin/users/:id',authenticate,requireRole('admin'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid user id'});
 if(String(req.params.id)===String(req.user._id))return res.status(403).json({message:'You cannot deactivate your own account'});
 const user=await User.findById(req.params.id);
 if(!user)return res.status(404).json({message:'User not found'});
 if(user.role==='admin'&&user.isActive){
  const anotherAdmin=await User.exists({role:'admin',isActive:true,_id:{$ne:user._id}});
  if(!anotherAdmin)return res.status(409).json({message:'The last active admin cannot be deactivated'});
 }
 if(!user.isActive)return res.json({message:'User is already deactivated'});
 user.isActive=false;
 user.tokenVersion=(user.tokenVersion||0)+1;
 await user.save();
 if(user.role==='provider')await ProviderProfile.updateOne({user:user._id},{$set:{available:false}});
 req.app.get('io')?.in(`user:${user._id}`).disconnectSockets(true);
 try{await AuditLog.create({actor:req.user._id,action:'user.deactivated',entity:'User',entityId:String(user._id)});}
 catch(error){console.error('User deactivation audit record failed:',error);}
 res.json({message:'User deactivated',user:{id:user._id,isActive:user.isActive}});
});
router.patch('/admin/users/:id/restore',authenticate,requireRole('admin'),async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid user id'});
 const user=await User.findByIdAndUpdate(req.params.id,{$set:{isActive:true},$inc:{tokenVersion:1}},{new:true}).select('name email phone role avatarUrl isActive createdAt');
 if(!user)return res.status(404).json({message:'User not found'});
 try{await AuditLog.create({actor:req.user._id,action:'user.reactivated',entity:'User',entityId:String(user._id)});}
 catch(error){console.error('User reactivation audit record failed:',error);}
 res.json({user:{id:user._id,name:user.name,email:user.email,phone:user.phone,role:user.role,avatarUrl:user.avatarUrl||'',isActive:user.isActive,createdAt:user.createdAt}});
});
router.get('/admin/analytics',authenticate,requireRole('admin'),async(req,res)=>{const [breakdowns,paid,users,providers,bookings]=await Promise.all([Booking.aggregate([{$lookup:{from:'services',localField:'service',foreignField:'_id',as:'serviceDetails'}},{$unwind:{path:'$serviceDetails',preserveNullAndEmptyArrays:true}},{$facet:{statusCounts:[{$group:{_id:'$status',count:{$sum:1}}}],categoryCounts:[{$group:{_id:{$ifNull:['$serviceDetails.category','Unknown']},count:{$sum:1}}},{$sort:{count:-1,_id:1}}],areaCounts:[{$group:{_id:{$ifNull:['$serviceDetails.serviceArea','Unknown']},count:{$sum:1}}},{$sort:{count:-1,_id:1}}]}}]),Payment.aggregate([{$match:{status:'success'}},{$group:{_id:null,total:{$sum:'$amount'}}}]),User.countDocuments(),ProviderProfile.countDocuments(),Booking.countDocuments()]);const {statusCounts,categoryCounts,areaCounts}=breakdowns[0];res.json({users,providers,bookings,statusCounts,categoryCounts,areaCounts,simulatedRevenue:paid[0]?.total||0});});
router.get('/admin/bookings',authenticate,requireRole('admin'),async(req,res)=>{const {status,category,area}=req.query;const search=typeof req.query.search==='string'?req.query.search.trim():'';if(status&&!bookingStatuses.includes(status))return res.status(400).json({message:'Invalid booking status'});if(search.length>100)return res.status(400).json({message:'Search must be 100 characters or fewer'});const clauses=[];if(status)clauses.push({status});if(category||area){const serviceFilter={};if(category)serviceFilter.category=category;if(area)serviceFilter.serviceArea=area;const matchingServices=await Service.find(serviceFilter).distinct('_id');clauses.push({service:{$in:matchingServices}});}if(search){const regex=new RegExp(escapeRegex(search),'i');const [matchingServices,matchingUsers]=await Promise.all([Service.find({$or:[{title:regex},{category:regex},{serviceArea:regex}]}).distinct('_id'),User.find({$or:[{name:regex},{email:regex}]}).distinct('_id')]);clauses.push({$or:[{trackingNumber:regex},{address:regex},{service:{$in:matchingServices}},{customer:{$in:matchingUsers}},{provider:{$in:matchingUsers}}]});}const filter=clauses.length>1?{$and:clauses}:clauses[0]||{};const bookings=await Booking.find(filter).populate({path:'service',select:'title category serviceArea basePrice'}).populate({path:'customer',select:'name email'}).populate({path:'provider',select:'name email'}).sort({createdAt:-1});res.json(await addBookingMetadata(bookings));});
router.post('/reviews',authenticate,requireRole('customer'),async(req,res)=>{if(!mongoose.isValidObjectId(req.body.booking))return res.status(400).json({message:'A valid booking is required'});const booking=await Booking.findOne({_id:req.body.booking,customer:req.user._id,status:'Completed'});if(!booking||!booking.provider)return res.status(400).json({message:'Only your completed booking with an assigned provider can be reviewed'});const rating=Number(req.body.rating);const comment=typeof req.body.comment==='string'?req.body.comment.trim():'';if(!Number.isInteger(rating)||rating<1||rating>5)return res.status(400).json({message:'Rating must be a whole number from 1 to 5'});if(comment.length>1000)return res.status(400).json({message:'Review must be 1000 characters or fewer'});try{res.status(201).json(await Review.create({booking:booking._id,customer:req.user._id,provider:booking.provider,rating,comment}));}catch(error){if(error.code===11000)return res.status(409).json({message:'This booking already has a review'});console.error('Review creation failed:',error);res.status(500).json({message:'Review could not be saved'});}});
export default router;
