import jwt from "jsonwebtoken";
import User from "../models/User.js";
export async function protect(req,res,next){
 try{
  const header=req.headers.authorization||"";
  const token=header.startsWith("Bearer ")?header.slice(7):null;
  if(!token) return res.status(401).json({message:"Authentication required"});
  const decoded=jwt.verify(token,process.env.JWT_SECRET);
  const user=await User.findById(decoded.id);
  if(!user) return res.status(401).json({message:"Account not found"});
  if(user.isActive===false) return res.status(403).json({message:"This account has been deactivated"});
  req.user=user; next();
 }catch(error){return res.status(401).json({message:"Invalid or expired token"});}
}
export const allow=(...roles)=>(req,res,next)=>roles.includes(req.user.role)?next():res.status(403).json({message:"You do not have permission"});