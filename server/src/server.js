import "dotenv/config";
import "express-async-errors";
import http from "http";
import {Server} from "socket.io";
import jwt from "jsonwebtoken";
import app from "./app.js";
import {connectDB} from "./config/db.js";
import User from "./models/User.js";
const server=http.createServer(app);
const io=new Server(server,{cors:{origin:process.env.CLIENT_URL||"http://localhost:5173",methods:["GET","POST","PATCH"]}});
io.use(async(socket,next)=>{
 try{
  const token=socket.handshake.auth?.token;if(!token)return next(new Error("Authentication required"));
  const payload=jwt.verify(token,process.env.JWT_SECRET);const user=await User.findById(payload.id);
  if(!user)return next(new Error("User not found"));socket.user={id:user.id,role:user.role};next();
 }catch(e){next(new Error("Invalid socket token"));}
});
io.on("connection",socket=>{
 socket.join(`user:${socket.user.id}`);
 if(socket.user.role==="Provider")socket.join("providers");
 socket.emit("socket:ready",{connected:true});
 socket.on("disconnect",()=>{});
});
app.set("io",io);
const port=process.env.PORT||5000;
connectDB().then(async()=>{
 const adminCount=await User.countDocuments({role:"Admin"});
 if(adminCount>1)throw new Error("More than one Admin account exists; keep one administrator before starting Sahulat");
 server.listen(port,()=>console.log(`Sahulat API listening on ${port}`));
}).catch(e=>{console.error(e);process.exit(1);});
