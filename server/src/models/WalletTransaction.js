import mongoose from "mongoose";
const schema=new mongoose.Schema({
 user:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,index:true},
 kind:{type:String,enum:["TopUp","Payment"],required:true},
 direction:{type:String,enum:["Credit","Debit"],required:true},
 amount:{type:Number,required:true,min:0.01},
 balanceAfter:{type:Number,min:0},
 reference:{type:String,required:true,unique:true},
 booking:{type:mongoose.Schema.Types.ObjectId,ref:"Booking",default:null},
 description:{type:String,default:""}
},{timestamps:true});
schema.index({user:1,createdAt:-1});
export default mongoose.model("WalletTransaction",schema);
