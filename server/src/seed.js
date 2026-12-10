import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Service from "./models/Service.js";
import Provider from "./models/Provider.js";
import Category from "./models/Category.js";
await mongoose.connect(process.env.MONGO_URI);
const password=await bcrypt.hash("Sahulat@123",12);
const accounts=[
 {name:"Sahulat Admin",email:"admin@sahulat.pk",role:"Admin"},
 {name:"Ayesha Customer",email:"customer@sahulat.pk",role:"Customer"},
 {name:"Hamza Customer",email:"hamza.customer@sahulat.pk",role:"Customer"},
 {name:"Mariam Customer",email:"mariam.customer@sahulat.pk",role:"Customer"},
 {name:"Ali Provider",email:"provider@sahulat.pk",role:"Provider",isVerified:true},
 {name:"Sana Services",email:"sana.provider@sahulat.pk",role:"Provider",isVerified:true},
 {name:"Dr Ahmed",email:"ahmed.provider@sahulat.pk",role:"Provider"},
 {name:"Ayesha Tutor",email:"tutor.provider@sahulat.pk",role:"Provider"}
];
for(const account of accounts){
 const filter=account.role==="Admin"?{role:"Admin"}:{email:account.email};
 await User.findOneAndUpdate(filter,{$setOnInsert:{...account,password,walletBalance:500,isActive:true}},{upsert:true,new:true,setDefaultsOnInsert:true});
}
const providers=[
 {email:"provider@sahulat.pk",category:"Home Cleaning",area:"Gulshan-e-Iqbal",status:"Verified"},
 {email:"sana.provider@sahulat.pk",category:"Home Maintenance",area:"Clifton",status:"Verified"},
 {email:"ahmed.provider@sahulat.pk",category:"Health",area:"DHA",status:"Pending"},
 {email:"tutor.provider@sahulat.pk",category:"Tutoring",area:"North Nazimabad",status:"Pending"}
];
for(const item of providers){
 const user=await User.findOne({email:item.email});
 await Provider.findOneAndUpdate(
  {user:user._id},
  {$setOnInsert:{user:user._id,category:item.category,area:item.area,documentUrl:"/demo/verification.pdf",status:item.status}},
  {upsert:true,new:true,setDefaultsOnInsert:true}
 );
}
const services=[
 ["Home Cleaning","Home Cleaning","Reliable home cleaning service",1800],
 ["AC Repair","Home Maintenance","AC inspection and repair",2500],
 ["Plumbing","Home Maintenance","Leak and pipe repair",1200],
 ["Electrician","Home Maintenance","Electrical maintenance",1500],
 ["Doctor Appointment","Health","General physician consultation",2000],
 ["Math Tutoring","Tutoring","One-to-one tutoring session",1000],
 ["Bill Assistance","Bills","Help with utility bill payments",300]
];
for(const name of ["Home Cleaning","Home Maintenance","Health","Tutoring","Bills"])
 await Category.findOneAndUpdate({name},{$setOnInsert:{name,description:`${name} services`}}, {upsert:true,new:true,setDefaultsOnInsert:true});
for(const [name,category,description,price] of services)await Service.findOneAndUpdate({name},{name,category,description,price,duration:60},{upsert:true});
console.log("Seed complete. Demo password: Sahulat@123");await mongoose.disconnect();