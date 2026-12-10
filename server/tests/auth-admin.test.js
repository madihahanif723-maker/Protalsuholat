import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/User.js";
import {protect} from "../src/middleware/auth.js";

test("public registration cannot create another administrator",async t=>{
 const server=await new Promise(resolve=>{
  const instance=app.listen(0,()=>resolve(instance));
 });
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const response=await fetch(`http://127.0.0.1:${server.address().port}/api/auth/register`,{
  method:"POST",
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify({name:"Extra Admin",email:"extra-admin@example.test",password:"Sahulat@123",role:"Admin",inviteCode:"anything"})
 });
 assert.equal(response.status,403);
 assert.match((await response.json()).message,/Admin registration is disabled/);
});

test("MongoDB enforces at most one Admin account",()=>{
 const adminIndex=User.schema.indexes().find(([fields,options])=>fields.role===1&&options.unique&&options.partialFilterExpression?.role==="Admin");
 assert.ok(adminIndex);
});

test("legacy accounts without an isActive field remain usable",async()=>{
 const previousSecret=process.env.JWT_SECRET,findById=User.findById;
 process.env.JWT_SECRET="legacy-account-test-secret";
 let account={isActive:undefined};
 User.findById=async()=>account;
 try{
  const token=jwt.sign({id:"legacy-user"},process.env.JWT_SECRET);
  const req={headers:{authorization:`Bearer ${token}`}};
  let nextCalled=false,statusCode;
  const res={status(code){statusCode=code;return this},json(){return this}};
  await protect(req,res,()=>{nextCalled=true});
  assert.equal(nextCalled,true);
  assert.equal(statusCode,undefined);
  account={isActive:false};
  nextCalled=false;statusCode=undefined;
  await protect(req,res,()=>{nextCalled=true});
  assert.equal(nextCalled,false);
  assert.equal(statusCode,403);
 }finally{
  User.findById=findById;
  if(previousSecret===undefined)delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET=previousSecret;
 }
});
