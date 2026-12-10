import {Router} from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import {makeToken} from "../utils/token.js";
import {protect} from "../middleware/auth.js";
import {avatarUpload,saveUpload} from "../middleware/upload.js";
const router=Router();
const publicUser=user=>({id:user.id,name:user.name,email:user.email,role:user.role,walletBalance:user.walletBalance,phone:user.phone,avatar:user.avatar||""});
router.post("/register",async(req,res)=>{
 try{
  const {name,email,password,phone,role="Customer"}=req.body;
  const normalizedName=String(name||"").trim();
  const normalizedEmail=String(email||"").trim().toLowerCase();
  if(!normalizedName||!normalizedEmail||typeof password!=="string"||password.length<8) return res.status(400).json({message:"Name, email and password (8+ characters) are required"});
  if(!["Customer","Provider","Admin"].includes(role)) return res.status(400).json({message:"Invalid role"});
  if(role==="Admin") return res.status(403).json({message:"Admin registration is disabled; only the seeded administrator account can access the admin console"});
  if(await User.findOne({email:normalizedEmail})) return res.status(409).json({message:"Email already registered"});
  const user=await User.create({name:normalizedName,email:normalizedEmail,password:await bcrypt.hash(password,12),phone,role});
  res.status(201).json({token:makeToken(user.id),user:publicUser(user)});
 }catch(e){if(e.code===11000)return res.status(409).json({message:"Email already registered"});res.status(500).json({message:"Registration failed"});}
});
router.post("/login",async(req,res)=>{
 try{
  const {email,password}=req.body;
  const user=await User.findOne({email:String(email||"").trim().toLowerCase()}).select("+password");
  if(!user||!await bcrypt.compare(password||"",user.password)) return res.status(401).json({message:"Invalid email or password"});
  if(user.isActive===false)return res.status(403).json({message:"This account has been deactivated"});
  res.json({token:makeToken(user.id),user:publicUser(user)});
 }catch(e){
  console.error("[auth] login failed", {name:e?.name,code:e?.code});
  res.status(500).json({message:"Login failed. Check the API database and JWT configuration."});
 }
});
router.get("/me",protect,(req,res)=>res.json({user:publicUser(req.user)}));
router.patch("/me",protect,avatarUpload.single("avatar"),async(req,res,next)=>{
 const name=typeof req.body.name==="string"?req.body.name.trim():"";
 const phone=typeof req.body.phone==="string"?req.body.phone.trim():"";
 if(!name||name.length>80)return res.status(400).json({message:"Name is required and must be 80 characters or fewer"});
 if(phone.length>40)return res.status(400).json({message:"Phone number must be 40 characters or fewer"});
 try{
  req.user.name=name;
  req.user.phone=phone;
  if(req.file)req.user.avatar=await saveUpload(req.file,"profile-images");
  await req.user.save();
  res.json({user:publicUser(req.user)});
 }catch(error){next(error);}
});
export default router;