import mongoose from "mongoose";
const schema=new mongoose.Schema({
 provider:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
 start:{type:Date,required:true},end:{type:Date,required:true},
 isBooked:{type:Boolean,default:false}
},{timestamps:true});
schema.index({provider:1,start:1,end:1});
export default mongoose.model("Availability",schema);