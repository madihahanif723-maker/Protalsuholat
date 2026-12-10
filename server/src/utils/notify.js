import Notification from "../models/Notification.js";
export async function notify(io,userId,title,message,type="info",booking=null){
 const item=await Notification.create({user:userId,title,message,type,booking});
 const unread=await Notification.countDocuments({user:userId,read:false});
 io.to(`user:${userId}`).emit("notification:new",item);
 io.to(`user:${userId}`).emit("notification:unread-count",unread);
 return item;
}