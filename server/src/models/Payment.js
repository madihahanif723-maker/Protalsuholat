import mongoose from "mongoose";
const schema=new mongoose.Schema({
 booking:{type:mongoose.Schema.Types.ObjectId,ref:"Booking",required:true,unique:true},
 customer:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
 amount:{type:Number,required:true},method:{type:String,default:"Sahulat Wallet"},
 status:{type:String,enum:["Paid","Failed"],default:"Paid"},
 idempotencyKey:{type:String,required:true,unique:true}
},{timestamps:true});
export default mongoose.model("Payment",schema);