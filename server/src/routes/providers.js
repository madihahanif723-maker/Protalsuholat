import {Router} from "express";
import Provider from "../models/Provider.js";
import User from "../models/User.js";
import {protect,allow} from "../middleware/auth.js";
import {upload,saveUpload} from "../middleware/upload.js";
import {notify} from "../utils/notify.js";
import {writeAudit} from "../utils/audit.js";
const router=Router();
router.post("/apply",protect,allow("Provider"),upload.single("document"),async(req,res)=>{
 if(!req.file)return res.status(400).json({message:"Please upload your verification document"});
 const documentUrl=await saveUpload(req.file);
 const data={user:req.user.id,category:req.body.category,area:req.body.area,bio:req.body.bio,experience:Number(req.body.experience||0),documentUrl,status:"Pending"};
 const item=await Provider.findOneAndUpdate({user:req.user.id},data,{new:true,upsert:true,runValidators:true});res.status(201).json(item);
});
router.get("/me",protect,allow("Provider"),async(req,res)=>res.json(await Provider.findOne({user:req.user.id})));
router.get("/pending",protect,allow("Admin"),async(req,res)=>res.json(await Provider.find({status:"Pending"}).populate("user","name email phone")));
router.patch("/:id/decision",protect,allow("Admin"),async(req,res)=>{
 const {status,decisionNote=""}=req.body;if(!["Verified","Rejected"].includes(status))return res.status(400).json({message:"Decision must be Verified or Rejected"});
 const p=await Provider.findByIdAndUpdate(req.params.id,{status,decisionNote},{new:true}).populate("user","name email");
 if(!p)return res.status(404).json({message:"Application not found"});
 await User.findByIdAndUpdate(p.user._id,{isVerified:status==="Verified"});
 await writeAudit(req,`provider.${status.toLowerCase()}`,"Provider",p.id,{provider:p.user.email,decisionNote});
 await notify(req.app.get("io"),p.user._id,"Provider application updated",`Your application is ${status.toLowerCase()}.`,"provider");
 res.json(p);
});
export default router;