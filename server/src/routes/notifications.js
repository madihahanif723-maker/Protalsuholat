import {Router} from "express";
import Notification from "../models/Notification.js";
import {protect} from "../middleware/auth.js";
const router=Router();
router.get("/",protect,async(req,res)=>{const [items,unread]=await Promise.all([Notification.find({user:req.user.id}).sort({createdAt:-1}).limit(50),Notification.countDocuments({user:req.user.id,read:false})]);res.json({items,unread});});
router.patch("/read",protect,async(req,res)=>{const filter={user:req.user.id,read:false};if(req.body.id)filter._id=req.body.id;await Notification.updateMany(filter,{read:true});const unread=await Notification.countDocuments({user:req.user.id,read:false});req.app.get("io").to(`user:${req.user.id}`).emit("notification:unread-count",unread);res.json({unread});});
export default router;