import mongoose from "mongoose";
const schema=new mongoose.Schema({
 ticketNumber:{type:String,required:true,unique:true},
 user:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,index:true},
 role:{type:String,enum:["Customer","Provider"],required:true},
 subject:{type:String,required:true,trim:true,maxlength:120},
 message:{type:String,required:true,trim:true,maxlength:2000},
 category:{type:String,default:"General",maxlength:60},
 status:{type:String,enum:["Open","In Progress","Resolved","Closed"],default:"Open"},
 adminNote:{type:String,default:"",maxlength:1000},
 resolvedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",default:null},
 resolvedAt:{type:Date,default:null}
},{timestamps:true});
export default mongoose.model("SupportTicket",schema);
