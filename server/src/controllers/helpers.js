import {Notification} from '../models/index.js';
export async function notify(io,userId,title,message,booking){const item=await Notification.create({user:userId,type:'booking',title,message,booking});io?.to(`user:${userId}`).emit('notification:new',item);return item;}
