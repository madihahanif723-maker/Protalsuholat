import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";
import Service from "./models/Service.js";
import Booking from "./models/Booking.js";
import Payment from "./models/Payment.js";
import WalletTransaction from "./models/WalletTransaction.js";
import SupportTicket from "./models/SupportTicket.js";
import Notification from "./models/Notification.js";
import AuditLog from "./models/AuditLog.js";
import Review from "./models/Review.js";

await mongoose.connect(process.env.MONGO_URI);

const accounts=await Promise.all([
 User.findOne({email:"customer@sahulat.pk",role:"Customer"}),
 User.findOne({email:"provider@sahulat.pk",role:"Provider"}),
 Service.findOne({name:"Home Cleaning",active:true}),
 User.findOne({role:"Admin"})
]);
const [customer,provider,service,admin]=accounts;

if(!customer||!provider||!service){
 console.error("Demo records require the seeded customer, provider, and Home Cleaning service.");
 process.exitCode=1;
}else{
 const now=new Date();
 const cases=[
  {number:"SH-DEMO-2026-0001",status:"Requested",age:0},
  {number:"SH-DEMO-2026-0002",status:"Accepted",age:1},
  {number:"SH-DEMO-2026-0003",status:"On the way",age:2},
  {number:"SH-DEMO-2026-0004",status:"In Progress",age:3},
  {number:"SH-DEMO-2026-0005",status:"Completed",age:4},
  {number:"SH-DEMO-2026-0006",status:"Completed",age:5},
  {number:"SH-DEMO-2026-0007",status:"Cancelled",age:6}
 ];
 for(const item of cases){
  const createdAt=new Date(now.getTime()-item.age*24*60*60*1000);
  createdAt.setHours(9,0,0,0);
  const flow=["Requested"];
  if(["Accepted","On the way","In Progress","Completed"].includes(item.status))flow.push("Accepted");
  if(["On the way","In Progress","Completed"].includes(item.status))flow.push("On the way");
  if(["In Progress","Completed"].includes(item.status))flow.push("In Progress");
  if(["Completed","Cancelled"].includes(item.status))flow.push(item.status);
  const statusHistory=flow.map((status,index)=>({
   status,
   note:status==="Requested"?"Demo booking created":`Demo booking ${status.toLowerCase()}`,
   changedBy:status==="Requested"?customer._id:provider._id,
   createdAt:new Date(createdAt.getTime()+index*60*60*1000)
  }));
  const scheduledAt=new Date(createdAt);
  scheduledAt.setDate(scheduledAt.getDate()+(item.status==="Completed"||item.status==="Cancelled"?-1:2));
  await Booking.collection.updateOne(
   {trackingNumber:item.number},
   {$set:{
    trackingNumber:item.number,
    customer:customer._id,
    provider:item.status==="Requested"?null:provider._id,
    service:service._id,
    area:"Gulshan-e-Iqbal",
    address:"Demo address, Gulshan-e-Iqbal",
    scheduledAt,
    notes:"Seeded demonstration booking",
    status:item.status,
    statusHistory,
    total:service.price,
    updatedAt:now
   },$setOnInsert:{createdAt}},
   {upsert:true}
  );
  if(item.status==="Completed"){
   const booking=await Booking.findOne({trackingNumber:item.number}).select("_id");
   await Payment.findOneAndUpdate(
    {booking:booking._id},
    {$setOnInsert:{booking:booking._id,customer:customer._id,amount:service.price,method:"Sahulat Wallet",status:"Paid",idempotencyKey:`demo-payment-${item.number}`}},
    {upsert:true,new:true}
   );
  }
 }
 const completedPayments=await Payment.find({customer:customer._id,status:"Paid"}).sort({createdAt:1});
 let balanceAfter=customer.walletBalance;
 for(let index=completedPayments.length-1;index>=0;index--){
  const payment=completedPayments[index];
  const booking=await Booking.findById(payment.booking).select("trackingNumber");
  await WalletTransaction.findOneAndUpdate(
   {reference:`payment-${payment.id}`},
   {$setOnInsert:{user:customer._id,kind:"Payment",direction:"Debit",amount:payment.amount,balanceAfter,reference:`payment-${payment.id}`,booking:payment.booking,description:`Payment for ${booking?.trackingNumber||"completed booking"}`,createdAt:payment.createdAt}},
   {upsert:true,new:true}
  );
  balanceAfter+=payment.amount;
 }
 const reviewedBooking=await Booking.findOne({trackingNumber:"SH-DEMO-2026-0005"}).select("_id");
 await SupportTicket.findOneAndUpdate(
  {ticketNumber:"SUP-DEMO-0001"},
  {$setOnInsert:{ticketNumber:"SUP-DEMO-0001",user:customer._id,role:"Customer",subject:"Need help with my booking",message:"Please confirm the service visit time for my home cleaning request.",category:"Booking",status:"Open"}},
  {upsert:true,new:true}
 );
 await SupportTicket.findOneAndUpdate(
  {ticketNumber:"SUP-DEMO-0002"},
  {$setOnInsert:{ticketNumber:"SUP-DEMO-0002",user:provider._id,role:"Provider",subject:"Verification follow-up",message:"Please let me know if any additional provider verification documents are needed.",category:"Verification",status:"In Progress",adminNote:"Documents are being reviewed."}},
  {upsert:true,new:true}
 );
 await Notification.findOneAndUpdate(
  {user:customer._id,title:"Welcome to Sahulat"},
  {$setOnInsert:{user:customer._id,title:"Welcome to Sahulat",message:"Your demo account is ready. Explore services and manage bookings from your dashboard.",type:"announcement",read:false}},
  {upsert:true,new:true}
 );
 if(admin)await AuditLog.findOneAndUpdate(
  {action:"demo.data.seeded",entity:"DemoData"},
  {$setOnInsert:{actor:admin._id,action:"demo.data.seeded",entity:"DemoData",entityId:"demo",details:{bookings:cases.length,supportTickets:2,seededReviews:1}}},
  {upsert:true,new:true}
 );
 if(reviewedBooking)await Review.findOneAndUpdate(
  {booking:reviewedBooking._id},
  {$setOnInsert:{booking:reviewedBooking._id,customer:customer._id,service:service._id,rating:5,comment:"Friendly and helpful service from start to finish.",visible:true}},
  {upsert:true,new:true}
 );
 console.log(`Seeded ${cases.length} demo bookings, wallet entries, support tickets and dashboard records.`);
}

await mongoose.disconnect();
