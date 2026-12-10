import mongoose from "mongoose";
const schema=new mongoose.Schema({
 actor:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,index:true},
 action:{type:String,required:true,index:true},
 entity:{type:String,required:true},
 entityId:{type:String,default:""},
 details:{type:mongoose.Schema.Types.Mixed,default:{}},
 ip:{type:String,default:""}
},{timestamps:true});
schema.index({createdAt:-1});
export default mongoose.model("AuditLog",schema);
