import mongoose from "mongoose";
const statuses=["Requested","Accepted","On the way","In Progress","Completed","Cancelled"];
export const statusTransitions={
 Requested:["Accepted","Cancelled"],
 Accepted:["On the way","Cancelled"],
 "On the way":["In Progress","Cancelled"],
 "In Progress":["Completed"],
 Completed:[],
 Cancelled:[]
};
const schema=new mongoose.Schema({
 trackingNumber:{type:String,unique:true,index:true},
 customer:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
 provider:{type:mongoose.Schema.Types.ObjectId,ref:"User",default:null},
 service:{type:mongoose.Schema.Types.ObjectId,ref:"Service",required:true},
 area:{type:String,required:true},address:{type:String,required:true},
 scheduledAt:{type:Date,required:true},notes:{type:String,default:""},
 status:{type:String,enum:statuses,default:"Requested"},
 statusHistory:[{status:String,note:String,changedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User"},createdAt:{type:Date,default:Date.now}}],
 total:{type:Number,required:true,min:0}
},{timestamps:true});
schema.index({customer:1,createdAt:-1});
export {statuses};
export default mongoose.model("Booking",schema);