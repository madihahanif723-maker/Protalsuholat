import mongoose from "mongoose";
const schema=new mongoose.Schema({
 name:{type:String,required:true,unique:true,trim:true,maxlength:60},
 description:{type:String,default:"",maxlength:300},
 active:{type:Boolean,default:true}
},{timestamps:true});
export default mongoose.model("Category",schema);
