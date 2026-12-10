import AuditLog from "../models/AuditLog.js";

export async function writeAudit(req,action,entity,entityId="",details={}){
 return AuditLog.create({
  actor:req.user.id,
  action,
  entity,
  entityId:String(entityId||""),
  details,
  ip:req.ip
 });
}
