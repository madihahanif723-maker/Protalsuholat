import mongoose from "mongoose";
const schema=new mongoose.Schema({
 key:{type:String,unique:true,default:"platform"},
 maintenanceMode:{type:Boolean,default:false},
 supportEmail:{type:String,default:"support@sahulat.pk",trim:true},
 defaultCity:{type:String,default:"Karachi",trim:true},
 bookingPrefix:{type:String,default:"SH",trim:true,maxlength:8},
 updatedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",default:null}
},{timestamps:true});
export default mongoose.model("PlatformSetting",schema);
