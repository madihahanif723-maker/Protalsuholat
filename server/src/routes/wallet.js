import {Router} from "express";
import User from "../models/User.js";
import Payment from "../models/Payment.js";
import Booking from "../models/Booking.js";
import {protect,allow} from "../middleware/auth.js";
import {notify} from "../utils/notify.js";
import {randomUUID} from "node:crypto";
import WalletTransaction from "../models/WalletTransaction.js";
import {writeAudit} from "../utils/audit.js";
const router=Router();
router.get("/wallet",protect,async(req,res)=>res.json({balance:req.user.walletBalance}));
router.get("/wallet/transactions",protect,async(req,res)=>{
 const page=Math.max(1,Number.parseInt(req.query.page,10)||1),limit=Math.min(100,Math.max(1,Number.parseInt(req.query.limit,10)||25));
 const [items,total]=await Promise.all([
  WalletTransaction.find({user:req.user.id}).populate("booking","trackingNumber").sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
  WalletTransaction.countDocuments({user:req.user.id})
 ]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});
router.post("/wallet/topup",protect,allow("Customer"),async(req,res)=>{
 const amount=Number(req.body.amount);if(!Number.isFinite(amount)||amount<=0||amount>50000)return res.status(400).json({message:"Top-up must be between Rs. 1 and Rs. 50,000"});
 const user=await User.findByIdAndUpdate(req.user.id,{$inc:{walletBalance:amount}},{new:true});
 const reference=`topup-${randomUUID()}`;
 try{
  await WalletTransaction.create({user:user.id,kind:"TopUp",direction:"Credit",amount,balanceAfter:user.walletBalance,reference,description:"Demo wallet top-up"});
  await writeAudit(req,"wallet.top_up","WalletTransaction",reference,{amount});
 }catch(error){await WalletTransaction.deleteOne({reference});await User.findByIdAndUpdate(user.id,{$inc:{walletBalance:-amount}});throw error}
 res.json({balance:user.walletBalance,message:"Demo wallet topped up"});
});
router.post("/payments",protect,allow("Customer"),async(req,res)=>{
 const {bookingId,idempotencyKey}=req.body;if(!idempotencyKey)return res.status(400).json({message:"Idempotency key is required"});
 const prior=await Payment.findOne({idempotencyKey});
 if(prior)return prior.customer.equals(req.user.id)?res.json(prior):res.status(409).json({message:"Payment key has already been used"});
 const booking=await Booking.findOne({_id:bookingId,customer:req.user.id});if(!booking)return res.status(404).json({message:"Booking not found"});
 if(booking.status==="Cancelled")return res.status(400).json({message:"Cancelled booking cannot be paid"});
 const existing=await Payment.findOne({booking:bookingId});if(existing)return res.json(existing);
 const user=await User.findById(req.user.id);
 if(user.walletBalance<booking.total)return res.status(400).json({message:"Insufficient wallet balance"});
 // Conditional atomic debit prevents concurrent requests from taking the balance below zero.
 const debited=await User.findOneAndUpdate({_id:user.id,walletBalance:{$gte:booking.total}},{$inc:{walletBalance:-booking.total}},{new:true});
 if(!debited)return res.status(400).json({message:"Insufficient wallet balance"});
 let createdPayment=null;
 try{
  createdPayment=await Payment.create({booking:bookingId,customer:user.id,amount:booking.total,idempotencyKey});
  await WalletTransaction.create({user:user.id,kind:"Payment",direction:"Debit",amount:booking.total,balanceAfter:debited.walletBalance,reference:`payment-${createdPayment.id}`,booking:booking.id,description:`Payment for ${booking.trackingNumber}`});
  await notify(req.app.get("io"),user.id,"Payment successful",`Rs. ${booking.total} paid for ${booking.trackingNumber}.`,"payment",booking.id);
  await writeAudit(req,"wallet.payment","Payment",createdPayment.id,{amount:booking.total,trackingNumber:booking.trackingNumber});
  res.status(201).json(createdPayment);
 }catch(e){
  if(createdPayment){await WalletTransaction.deleteOne({reference:`payment-${createdPayment.id}`});await Payment.deleteOne({_id:createdPayment.id});}
  await User.findByIdAndUpdate(user.id,{$inc:{walletBalance:booking.total}});
  const retry=await Payment.findOne({$or:[{idempotencyKey,customer:user.id},{booking:bookingId,customer:user.id}]});
  if(retry)return res.json(retry);
  if(await Payment.exists({idempotencyKey}))return res.status(409).json({message:"Payment key has already been used"});
  throw e;
 }
});
router.get("/payments/:bookingId",protect,async(req,res)=>{
 const b=await Booking.findById(req.params.bookingId);if(!b)return res.status(404).json({message:"Booking not found"});
 if(req.user.role!=="Admin"&&!b.customer.equals(req.user.id)&&(!b.provider||!b.provider.equals(req.user.id)))return res.status(403).json({message:"Not your receipt"});
 const p=await Payment.findOne({booking:b.id}).populate("booking");if(!p)return res.status(404).json({message:"Payment not found"});res.json(p);
});
export default router;