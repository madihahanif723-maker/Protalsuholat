import jwt from "jsonwebtoken";
export const makeToken=(id)=>jwt.sign({id},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||"7d"});