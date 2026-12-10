import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
  name:{type:String,required:true,trim:true},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  phone:{type:String,default:""},
  password:{type:String,required:true,select:false},
  role:{type:String,enum:["Customer","Provider","Admin"],default:"Customer"},
  walletBalance:{type:Number,default:500,min:0},
  avatar:{type:String,default:""},
  isVerified:{type:Boolean,default:false},
  isActive:{type:Boolean,default:true}
},{timestamps:true});
userSchema.index({role:1},{unique:true,partialFilterExpression:{role:"Admin"},name:"only_one_admin"});
export default mongoose.model("User",userSchema);