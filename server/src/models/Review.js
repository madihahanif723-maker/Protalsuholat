import mongoose from "mongoose";
const schema=new mongoose.Schema({
 booking:{type:mongoose.Schema.Types.ObjectId,ref:"Booking",required:true,unique:true},
 customer:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
 service:{type:mongoose.Schema.Types.ObjectId,ref:"Service",required:true},
 rating:{type:Number,min:1,max:5,required:true},comment:{type:String,default:""},
 visible:{type:Boolean,default:true}
},{timestamps:true});
export default mongoose.model("Review",schema);