import {Router} from "express";
import mongoose from "mongoose";
import PDFDocument from "pdfkit";
import AuditLog from "../models/AuditLog.js";
import Booking from "../models/Booking.js";
import Category from "../models/Category.js";
import Notification from "../models/Notification.js";
import Payment from "../models/Payment.js";
import PlatformSetting from "../models/PlatformSetting.js";
import Provider from "../models/Provider.js";
import Review from "../models/Review.js";
import Service from "../models/Service.js";
import SupportTicket from "../models/SupportTicket.js";
import User from "../models/User.js";
import WalletTransaction from "../models/WalletTransaction.js";
import {protect,allow} from "../middleware/auth.js";
import {notify} from "../utils/notify.js";
import {writeAudit} from "../utils/audit.js";

const router=Router();
router.use(protect,allow("Admin"));

const escapeRegex=value=>String(value||"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const paging=req=>({
 page:Math.max(1,Number.parseInt(req.query.page,10)||1),
 limit:Math.min(100,Math.max(1,Number.parseInt(req.query.limit,10)||25))
});
const searchRegex=req=>req.query?.search?new RegExp(escapeRegex(req.query.search),"i"):null;

router.get("/dashboard",async(req,res)=>{
 const [customers,providers,totalBookings,pendingBookings,completedBookings,revenue,statuses,categories,areas,recentBookings,topCounts,activity,notifications,pendingVerifications]=await Promise.all([
  User.countDocuments({role:"Customer"}),
  User.countDocuments({role:"Provider"}),
  Booking.countDocuments(),
  Booking.countDocuments({status:"Requested"}),
  Booking.countDocuments({status:"Completed"}),
  Payment.aggregate([{$match:{status:"Paid"}},{$group:{_id:null,total:{$sum:"$amount"}}}]),
  Booking.aggregate([{$group:{_id:"$status",count:{$sum:1}}},{$sort:{count:-1}}]),
  Booking.aggregate([{$lookup:{from:"services",localField:"service",foreignField:"_id",as:"service"}},{$unwind:"$service"},{$group:{_id:"$service.category",count:{$sum:1}}},{$sort:{count:-1}}]),
  Booking.aggregate([{$group:{_id:"$area",count:{$sum:1}}},{$sort:{count:-1}},{$limit:5}]),
  Booking.find().sort({createdAt:-1}).limit(5).populate("customer","name").populate("provider","name").populate("service","name category"),
  Booking.aggregate([{$match:{provider:{$ne:null}}},{$group:{_id:"$provider",jobs:{$sum:1},completed:{$sum:{$cond:[{$eq:["$status","Completed"]},1,0]}}}},{$sort:{completed:-1,jobs:-1}},{$limit:5}]),
  AuditLog.find().sort({createdAt:-1}).limit(4).populate("actor","name role"),
  Notification.countDocuments({read:false}),
  Provider.countDocuments({status:"Pending"})
 ]);
 const providerIds=topCounts.map(item=>item._id);
 const profiles=await Provider.find({user:{$in:providerIds}}).select("user category status");
 const users=await User.find({_id:{$in:providerIds}}).select("name");
 const topProviders=topCounts.map(item=>({
  ...item,
  name:users.find(user=>user._id.equals(item._id))?.name||"Provider",
  category:profiles.find(profile=>profile.user.equals(item._id))?.category||"Uncategorized"
 }));
 res.json({customers,providers,totalBookings,pendingBookings,completedBookings,pendingVerifications,revenue:revenue[0]?.total||0,statuses,categories,areas,recentBookings,topProviders,activity,unreadNotifications:notifications});
});

router.get("/users",async(req,res)=>{
 const role=String(req.query.role||"");
 if(!["Customer","Provider"].includes(role))return res.status(400).json({message:"Choose Customer or Provider"});
 const {page,limit}=paging(req),filter={role};
 const regex=searchRegex(req);
 if(regex)filter.$or=[{name:regex},{email:regex},{phone:regex}];
 if(req.query.active==="true")filter.isActive={$ne:false};
 if(req.query.active==="false")filter.isActive=false;
 const [items,total]=await Promise.all([
  User.find(filter).select("name email phone role isActive isVerified avatar createdAt").sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),
  User.countDocuments(filter)
 ]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});

router.patch("/users/:id/status",async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:"Invalid account id"});
 if(typeof req.body.active!=="boolean")return res.status(400).json({message:"active must be true or false"});
 const user=await User.findOneAndUpdate({_id:req.params.id,role:{$in:["Customer","Provider"]}},{isActive:req.body.active},{new:true});
 if(!user)return res.status(404).json({message:"Customer or provider not found"});
 await writeAudit(req,req.body.active?"account.activated":"account.deactivated","User",user.id,{role:user.role,email:user.email});
 await notify(req.app.get("io"),user.id,"Account status updated",`Your account has been ${req.body.active?"activated":"deactivated"}.`,"account");
 res.json({id:user.id,role:user.role,isActive:user.isActive});
});

router.get("/categories",async(_req,res)=>res.json(await Category.find().sort({name:1})));
router.post("/categories",async(req,res)=>{
 const name=String(req.body.name||"").trim(),description=String(req.body.description||"").trim();
 if(!name)return res.status(400).json({message:"Category name is required"});
 try{
  const category=await Category.create({name,description});
  await writeAudit(req,"category.created","Category",category.id,{name});
  res.status(201).json(category);
 }catch(error){if(error.code===11000)return res.status(409).json({message:"Category already exists"});throw error}
});
router.patch("/categories/:id",async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:"Invalid category id"});
 const category=await Category.findById(req.params.id);
 if(!category)return res.status(404).json({message:"Category not found"});
 const oldName=category.name,newName=String(req.body.name||oldName).trim();
 if(!newName)return res.status(400).json({message:"Category name is required"});
 if(req.body.active!==undefined&&typeof req.body.active!=="boolean")return res.status(400).json({message:"active must be true or false"});
 if(oldName!==newName&&await Category.exists({name:newName,_id:{$ne:category._id}}))return res.status(409).json({message:"Category already exists"});
 try{
  if(oldName!==newName){
   await Service.updateMany({category:oldName},{category:newName});
   await Provider.updateMany({category:oldName},{category:newName});
  }
  category.name=newName;
  if(req.body.description!==undefined)category.description=String(req.body.description).trim();
  if(req.body.active!==undefined)category.active=req.body.active;
  await category.save();
 }catch(error){if(error.code===11000)return res.status(409).json({message:"Category already exists"});throw error}
 await writeAudit(req,"category.updated","Category",category.id,{oldName,newName});
 res.json(category);
});
router.delete("/categories/:id",async(req,res)=>{
 const category=await Category.findById(req.params.id);
 if(!category)return res.status(404).json({message:"Category not found"});
 const [serviceExists,providerExists]=await Promise.all([Service.exists({category:category.name}),Provider.exists({category:category.name})]);
 if(serviceExists||providerExists)return res.status(409).json({message:"Category is in use; deactivate it instead"});
 await category.deleteOne();
 await writeAudit(req,"category.deleted","Category",category.id,{name:category.name});
 res.json({message:"Category deleted"});
});

router.get("/services",async(req,res)=>{
 const {page,limit}=paging(req),filter={};
 if(req.query.active==="true")filter.active=true;
 if(req.query.active==="false")filter.active=false;
 const regex=searchRegex(req);
 if(regex)filter.$or=[{name:regex},{category:regex},{description:regex}];
 const [items,total]=await Promise.all([Service.find(filter).sort({category:1,name:1}).skip((page-1)*limit).limit(limit),Service.countDocuments(filter)]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});

router.get("/bookings",async(req,res)=>{
 const {page,limit}=paging(req),filter={};
 if(req.query.status)filter.status=req.query.status;
 if(req.query.area)filter.area={$regex:escapeRegex(req.query.area),$options:"i"};
 if(req.query.trackingNumber)filter.trackingNumber={$regex:escapeRegex(req.query.trackingNumber),$options:"i"};
 const [items,total]=await Promise.all([
  Booking.find(filter).populate("customer","name email").populate("provider","name email").populate("service","name category").sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
  Booking.countDocuments(filter)
 ]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});

router.get("/transactions",async(req,res)=>{
 const {page,limit}=paging(req),filter={};
 const regex=searchRegex(req);
 if(regex)filter.$or=[{reference:regex},{description:regex}];
 const [items,total]=await Promise.all([
  WalletTransaction.find(filter).populate("user","name email role").populate("booking","trackingNumber").sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
  WalletTransaction.countDocuments(filter)
 ]);
 const [credits,debits]=await Promise.all([
  WalletTransaction.aggregate([{$match:{direction:"Credit"}},{$group:{_id:null,total:{$sum:"$amount"}}}]),
  WalletTransaction.aggregate([{$match:{direction:"Debit"}},{$group:{_id:null,total:{$sum:"$amount"}}}])
 ]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit),credits:credits[0]?.total||0,debits:debits[0]?.total||0});
});

router.get("/analytics",async(req,res)=>{
 const to=new Date(req.query.to||Date.now());
 const from=new Date(req.query.from||to.getTime()-29*24*60*60*1000);
 if(!Number.isFinite(from.getTime())||!Number.isFinite(to.getTime())||from>to)return res.status(400).json({message:"Choose a valid date range"});
 const dateFilter={createdAt:{$gte:from,$lte:to}};
 const [bookings,totalRevenue,byStatus,byCategory,byArea,revenueByDay]=await Promise.all([
  Booking.countDocuments(dateFilter),
  Payment.aggregate([{$match:{status:"Paid",createdAt:dateFilter.createdAt}},{$group:{_id:null,total:{$sum:"$amount"}}}]),
  Booking.aggregate([{$match:dateFilter},{$group:{_id:"$status",count:{$sum:1}}},{$sort:{count:-1}}]),
  Booking.aggregate([{$match:dateFilter},{$lookup:{from:"services",localField:"service",foreignField:"_id",as:"service"}},{$unwind:"$service"},{$group:{_id:"$service.category",count:{$sum:1},revenue:{$sum:"$total"}}},{$sort:{count:-1}}]),
  Booking.aggregate([{$match:dateFilter},{$group:{_id:"$area",count:{$sum:1},revenue:{$sum:"$total"}}},{$sort:{count:-1}},{$limit:10}]),
  Payment.aggregate([{$match:{status:"Paid",createdAt:dateFilter.createdAt}},{$group:{_id:{$dateToString:{format:"%Y-%m-%d",date:"$createdAt"}},revenue:{$sum:"$amount"},payments:{$sum:1}}},{$sort:{_id:1}}])
 ]);
 res.json({from,to,bookings,revenue:totalRevenue[0]?.total||0,byStatus,byCategory,byArea,revenueByDay});
});

router.get("/reviews",async(req,res)=>{
 const {page,limit}=paging(req),filter={};
 if(req.query.visible==="true")filter.visible=true;
 if(req.query.visible==="false")filter.visible=false;
 const [items,total]=await Promise.all([
  Review.find(filter).populate("customer","name email").populate("service","name category").populate("booking","trackingNumber").sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
  Review.countDocuments(filter)
 ]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});
router.patch("/reviews/:id/visibility",async(req,res)=>{
 if(typeof req.body.visible!=="boolean")return res.status(400).json({message:"visible must be true or false"});
 const review=await Review.findByIdAndUpdate(req.params.id,{visible:req.body.visible},{new:true});
 if(!review)return res.status(404).json({message:"Review not found"});
 await writeAudit(req,review.visible?"review.published":"review.hidden","Review",review.id);
 res.json(review);
});
router.delete("/reviews/:id",async(req,res)=>{
 const review=await Review.findByIdAndDelete(req.params.id);
 if(!review)return res.status(404).json({message:"Review not found"});
 await writeAudit(req,"review.deleted","Review",review.id,{rating:review.rating});
 res.json({message:"Review removed"});
});

router.get("/notifications",async(req,res)=>{
 const {page,limit}=paging(req),filter={};
 if(req.query.read==="true")filter.read=true;
 if(req.query.read==="false")filter.read=false;
 const [items,total]=await Promise.all([
  Notification.find(filter).populate("user","name email role").sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
  Notification.countDocuments(filter)
 ]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});
router.post("/notifications",async(req,res)=>{
 const title=String(req.body.title||"").trim(),message=String(req.body.message||"").trim(),role=req.body.role||"all";
 if(!title||!message)return res.status(400).json({message:"Notification title and message are required"});
 if(!["all","Customer","Provider"].includes(role))return res.status(400).json({message:"Invalid notification audience"});
 const filter={role:role==="all"?{$in:["Customer","Provider"]}:role,isActive:{$ne:false}};
 if(req.body.userId){
  if(!mongoose.isValidObjectId(req.body.userId))return res.status(400).json({message:"Invalid recipient"});
  filter._id=req.body.userId;
 }
 const users=await User.find(filter).select("_id");
 if(!users.length)return res.status(404).json({message:"No active recipients found"});
 const sent=[];
 for(const user of users)sent.push(await notify(req.app.get("io"),user.id,title,message,"announcement"));
 await writeAudit(req,"notification.sent","Notification","",{title,recipients:users.length,role});
 res.status(201).json({sent:sent.length});
});

router.get("/support",async(req,res)=>{
 const {page,limit}=paging(req),filter={};
 if(req.query.status)filter.status=req.query.status;
 if(req.query.role)filter.role=req.query.role;
 const regex=searchRegex(req);
 if(regex)filter.$or=[{ticketNumber:regex},{subject:regex},{category:regex}];
 const [items,total]=await Promise.all([
  SupportTicket.find(filter).populate("user","name email role").populate("resolvedBy","name").sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
  SupportTicket.countDocuments(filter)
 ]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});
router.patch("/support/:id",async(req,res)=>{
 const status=String(req.body.status||"");
 if(!["Open","In Progress","Resolved","Closed"].includes(status))return res.status(400).json({message:"Invalid support status"});
 const ticket=await SupportTicket.findById(req.params.id);
 if(!ticket)return res.status(404).json({message:"Support ticket not found"});
 ticket.status=status;
 ticket.adminNote=String(req.body.adminNote??ticket.adminNote).trim();
 if(["Resolved","Closed"].includes(status)){ticket.resolvedBy=req.user.id;ticket.resolvedAt=new Date()}
 else{ticket.resolvedBy=null;ticket.resolvedAt=null}
 await ticket.save();
 await writeAudit(req,"support.updated","SupportTicket",ticket.id,{status});
 await notify(req.app.get("io"),ticket.user,"Support ticket updated",`${ticket.ticketNumber} is now ${status}.`,"support");
 res.json(ticket);
});

router.get("/settings",async(_req,res)=>{
 const settings=await PlatformSetting.findOneAndUpdate({key:"platform"},{$setOnInsert:{key:"platform"}},{upsert:true,new:true,setDefaultsOnInsert:true});
 res.json(settings);
});
router.patch("/settings",async(req,res)=>{
 const allowed=["maintenanceMode","supportEmail","defaultCity","bookingPrefix"],changes={};
 for(const key of allowed)if(req.body[key]!==undefined)changes[key]=req.body[key];
 if(!Object.keys(changes).length)return res.status(400).json({message:"No supported settings were provided"});
 if(changes.maintenanceMode!==undefined&&typeof changes.maintenanceMode!=="boolean")return res.status(400).json({message:"maintenanceMode must be true or false"});
 if(changes.supportEmail!==undefined&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(changes.supportEmail))return res.status(400).json({message:"Enter a valid support email"});
 const settings=await PlatformSetting.findOneAndUpdate({key:"platform"},{$set:{...changes,updatedBy:req.user.id}},{upsert:true,new:true,runValidators:true,setDefaultsOnInsert:true});
 await writeAudit(req,"settings.updated","PlatformSetting","platform",changes);
 res.json(settings);
});

router.get("/audit-logs",async(req,res)=>{
 const {page,limit}=paging(req),filter={};
 if(req.query.action)filter.action={$regex:escapeRegex(req.query.action),$options:"i"};
 if(req.query.entity)filter.entity=req.query.entity;
 const [items,total]=await Promise.all([
  AuditLog.find(filter).populate("actor","name role email").sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
  AuditLog.countDocuments(filter)
 ]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});

router.get("/export.csv",async(req,res)=>{
 const rows=await Booking.find().populate("customer","name email").populate("provider","name").populate("service","name category").lean();
 const quote=value=>`"${String(value??"").replaceAll('"','""')}"`;
 const csv=["Tracking,Customer,Provider,Service,Category,Area,Status,Total,Created",...rows.map(item=>[item.trackingNumber,item.customer?.name,item.provider?.name,item.service?.name,item.service?.category,item.area,item.status,item.total,item.createdAt].map(quote).join(","))].join("\n");
 await writeAudit(req,"report.exported","Booking","","format=csv");
 res.header("Content-Type","text/csv").attachment("sahulat-bookings.csv").send(csv);
});
router.get("/export.pdf",async(req,res)=>{
 const rows=await Booking.find().populate("customer","name").populate("service","name").sort({createdAt:-1}).limit(100);
 await writeAudit(req,"report.exported","Booking","","format=pdf");
 const doc=new PDFDocument({margin:40});res.header("Content-Type","application/pdf").attachment("sahulat-report.pdf");doc.pipe(res);
 doc.fontSize(20).text("Sahulat Booking Report");doc.moveDown();
 rows.forEach(item=>doc.fontSize(9).text(`${item.trackingNumber} | ${item.customer?.name||"-"} | ${item.service?.name||"-"} | ${item.status} | Rs. ${item.total}`));
 doc.end();
});

export default router;
