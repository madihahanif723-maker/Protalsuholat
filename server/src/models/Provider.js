import mongoose from "mongoose";
const schema=new mongoose.Schema({
 user:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,unique:true},
 category:{type:String,required:true},bio:{type:String,default:""},experience:{type:Number,default:0},
 area:{type:String,required:true},documentUrl:{type:String,required:true},
 status:{type:String,enum:["Pending","Verified","Rejected"],default:"Pending"},
 decisionNote:{type:String,default:""}
},{timestamps:true});
export default mongoose.model("Provider",schema);