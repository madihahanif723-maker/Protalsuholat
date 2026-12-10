import mongoose from "mongoose";
const schema=new mongoose.Schema({
 name:{type:String,required:true,trim:true},category:{type:String,required:true},
 description:{type:String,default:""},price:{type:Number,required:true,min:0},
 duration:{type:Number,default:60},image:{type:String,default:""},cities:{type:[String],default:[]},
 active:{type:Boolean,default:true}
},{timestamps:true});
export default mongoose.model("Service",schema);