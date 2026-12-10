import {Router} from "express";
import Booking from "../models/Booking.js";
import Availability from "../models/Availability.js";
import Review from "../models/Review.js";
import SupportTicket from "../models/SupportTicket.js";
import {randomBytes} from "node:crypto";
import {protect,allow} from "../middleware/auth.js";
import {writeAudit} from "../utils/audit.js";
const router=Router();
router.get("/tracking/:trackingNumber",async(req,res)=>{const b=await Booking.findOne({trackingNumber:req.params.trackingNumber}).populate("service","name category");if(!b)return res.status(404).json({message:"Tracking number not found"});res.json({trackingNumber:b.trackingNumber,service:b.service?.name,status:b.status,statusHistory:b.statusHistory.map(x=>({status:x.status,createdAt:x.createdAt})),area:b.area,scheduledAt:b.scheduledAt});});
router.post("/availability",protect,allow("Provider"),async(req,res)=>{
 const start=new Date(req.body.start),end=new Date(req.body.end);if(!(start<end)||start<new Date())return res.status(400).json({message:"Choose a valid future time range"});
 const conflict=await Availability.findOne({provider:req.user.id,start:{$lt:end},end:{$gt:start}});if(conflict)return res.status(409).json({message:"This time slot conflicts with an existing slot"});
 res.status(201).json(await Availability.create({provider:req.user.id,start,end}));
});
router.get("/availability/:providerId",async(req,res)=>res.json(await Availability.find({provider:req.params.providerId,start:{$gte:new Date()},isBooked:false}).sort({start:1})));
router.post("/reviews",protect,allow("Customer"),async(req,res)=>{
 const b=await Booking.findOne({_id:req.body.bookingId,customer:req.user.id,status:"Completed"});if(!b)return res.status(400).json({message:"Only your completed bookings can be reviewed"});
 try{const review=await Review.create({booking:b.id,customer:req.user.id,service:b.service,rating:req.body.rating,comment:req.body.comment});await writeAudit(req,"review.created","Review",review.id,{rating:review.rating});res.status(201).json(review);}
 catch(e){if(e.code===11000)return res.status(409).json({message:"This booking already has a review"});throw e;}
});
router.get("/reviews/service/:serviceId",async(req,res)=>{const data=await Review.find({service:req.params.serviceId,visible:true}).populate("customer","name").sort({createdAt:-1});const avg=data.length?data.reduce((s,r)=>s+r.rating,0)/data.length:0;res.json({average:Number(avg.toFixed(1)),count:data.length,reviews:data});});
router.get("/support/tickets",protect,allow("Customer","Provider"),async(req,res)=>res.json(await SupportTicket.find({user:req.user.id}).sort({createdAt:-1})));
router.post("/support/tickets",protect,allow("Customer","Provider"),async(req,res)=>{
 const subject=String(req.body.subject||"").trim(),message=String(req.body.message||"").trim(),category=String(req.body.category||"General").trim();
 if(!subject||!message)return res.status(400).json({message:"Subject and message are required"});
 const ticket=await SupportTicket.create({ticketNumber:`SUP-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`,user:req.user.id,role:req.user.role,subject,message,category});
 await writeAudit(req,"support.created","SupportTicket",ticket.id,{ticketNumber:ticket.ticketNumber});
 res.status(201).json(ticket);
});
export default router;