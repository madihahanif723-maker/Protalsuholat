import {Notification} from '../models/index.js';
export async function notify(io,userId,title,message,booking,type='booking'){const item=await Notification.create({user:userId,type,title,message,booking});io?.to(`user:${userId}`).emit('notification:new',item);return item;}

export function getAdminInviteError(inviteCode, configuredCode = process.env.ADMIN_INVITE_CODE) {
  if (typeof configuredCode !== 'string' || configuredCode.length === 0) {
    return {
      status: 503,
      message: 'Admin registration is not configured. Set ADMIN_INVITE_CODE on the server.',
    };
  }
  if (typeof inviteCode !== 'string' || inviteCode !== configuredCode) {
    return { status: 403, message: 'Invalid admin invite code' };
  }
  return null;
}

export function getAdminOwnerError(email, configuredEmail = process.env.ADMIN_OWNER_EMAIL) {
  if (typeof configuredEmail !== 'string' || configuredEmail.trim().length === 0) {
    return {
      status: 503,
      message: 'Admin owner is not configured. Set ADMIN_OWNER_EMAIL on the server.',
    };
  }
  if (typeof email !== 'string' || email.trim().toLowerCase() !== configuredEmail.trim().toLowerCase()) {
    return { status: 403, message: 'This email is not authorized to be the platform admin' };
  }
  return null;
}
