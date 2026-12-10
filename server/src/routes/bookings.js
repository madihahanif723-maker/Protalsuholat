import {Router} from "express";
import {randomBytes} from "node:crypto";
import mongoose from "mongoose";
import Booking,{statusTransitions} from "../models/Booking.js";
import Service from "../models/Service.js";
import Provider from "../models/Provider.js";
import {protect,allow} from "../middleware/auth.js";
import {notify} from "../utils/notify.js";
import {writeAudit} from "../utils/audit.js";
import PlatformSetting from "../models/PlatformSetting.js";
const router=Router();
const populate="customer provider service";
router.post("/",protect,allow("Customer"),async(req,res)=>{
 try{
  const {serviceId,area,address,scheduledAt,notes}=req.body;
  const settings=await PlatformSetting.findOne({key:"platform"});
  if(settings?.maintenanceMode)return res.status(503).json({message:"Booking is temporarily unavailable while the platform is under maintenance"});
  const bookingDate=new Date(scheduledAt);
  if(!mongoose.isValidObjectId(serviceId)||typeof area!=="string"||!area.trim()||typeof address!=="string"||!address.trim()||!Number.isFinite(bookingDate.getTime())||bookingDate<=new Date())return res.status(400).json({message:"Valid service, area, address and future booking time are required"});
  const service=await Service.findOne({_id:serviceId,active:true});if(!service)return res.status(404).json({message:"Service not found"});
  const trackingNumber=`${settings?.bookingPrefix||"SH"}-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
  const b=await Booking.create({trackingNumber,customer:req.user.id,service:service.id,area:area.trim(),address:address.trim(),scheduledAt:bookingDate,notes,total:service.price,statusHistory:[{status:"Requested",note:"Booking created",changedBy:req.user.id}]});
  const io=req.app.get("io");const providers=await Provider.find({category:service.category,status:"Verified"}).select("user");
  for(const p of providers){io.to(`user:${p.user}`).emit("booking:new",b);await notify(io,p.user,"New service request",`${service.name} request in ${area}.`,"booking",b.id);}
  res.status(201).json(await Booking.findById(b.id).populate(populate));
 }catch(e){if(e.code===11000)return res.status(409).json({message:"Booking conflict; please retry"});throw e;}
});
router.get("/",protect,async(req,res)=>{
 let filter=req.user.role==="Admin"?{}:req.user.role==="Customer"?{customer:req.user.id}:{provider:req.user.id};
 if(req.user.role==="Provider"){const profile=await Provider.findOne({user:req.user.id,status:"Verified"});if(profile){const services=await Service.find({category:profile.category}).select("_id");filter={$or:[{provider:req.user.id},{provider:null,status:"Requested",service:{$in:services.map(x=>x._id)}}]};}}
 if(req.query.status)filter.status=req.query.status;if(req.query.area)filter.area={$regex:req.query.area,$options:"i"};
 res.json(await Booking.find(filter).populate(populate).sort({createdAt:-1}));
});
router.get("/:id",protect,async(req,res)=>{
 const b=await Booking.findById(req.params.id).populate(populate);if(!b)return res.status(404).json({message:"Booking not found"});
 const owns=b.customer._id.equals(req.user.id)||(b.provider&&b.provider._id.equals(req.user.id));
 if(req.user.role!=="Admin"&&!owns)return res.status(403).json({message:"Not your booking"});
 res.json(b);
});
router.patch("/:id/status",protect,allow("Provider","Admin"),async(req,res)=>{
 const b=await Booking.findById(req.params.id);if(!b)return res.status(404).json({message:"Booking not found"});
 const {status,note=""}=req.body;
 if(!statusTransitions[b.status]?.includes(status))return res.status(400).json({message:"Invalid booking status transition"});
 if(req.user.role==="Provider"){
  const p=await Provider.findOne({user:req.user.id,status:"Verified"});if(!p)return res.status(403).json({message:"Verified provider required"});
  const service=await Service.findById(b.service);if(!service||service.category!==p.category)return res.status(403).json({message:"This service is outside your verified category"});
  if(b.provider&&!b.provider.equals(req.user.id))return res.status(403).json({message:"Booking assigned to another provider"});
  if(b.status==="Requested"&&status==="Accepted")b.provider=req.user.id;
  else if(!b.provider||!b.provider.equals(req.user.id))return res.status(403).json({message:"Booking ownership required"});
 }
 b.status=status;b.statusHistory.push({status,note,changedBy:req.user.id});await b.save();
 await writeAudit(req,"booking.status_updated","Booking",b.id,{trackingNumber:b.trackingNumber,status});
 const io=req.app.get("io");await notify(io,b.customer,"Booking update",`${b.trackingNumber} is now ${status}.`,"booking",b.id);
 if(b.provider)await notify(io,b.provider,"Booking update",`${b.trackingNumber} is now ${status}.`,"booking",b.id);
 const full=await Booking.findById(b.id).populate(populate);io.emit("booking:updated",full);res.json(full);
});
export default router;