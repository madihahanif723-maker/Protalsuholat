import multer from "multer";
import fs from "fs";
import path from "path";
import {fileURLToPath} from "url";
import {randomUUID} from "crypto";
import ImageKit,{toFile} from "@imagekit/nodejs";

const here=path.dirname(fileURLToPath(import.meta.url));
const dir=path.resolve(here,"../../../",process.env.UPLOAD_DIR||"uploads");
const imagekit=process.env.IMAGEKIT_PRIVATE_KEY?new ImageKit({privateKey:process.env.IMAGEKIT_PRIVATE_KEY}):null;

const storage=multer.memoryStorage();
const limits={fileSize:5*1024*1024};
export const upload=multer({storage,limits,fileFilter:(_req,file,cb)=>["image/jpeg","image/png","application/pdf"].includes(file.mimetype)?cb(null,true):cb(new Error("Only JPG, PNG or PDF files are allowed"))});
export const avatarUpload=multer({storage,limits,fileFilter:(_req,file,cb)=>["image/jpeg","image/png","image/webp"].includes(file.mimetype)?cb(null,true):cb(new Error("Profile images must be JPG, PNG or WebP"))});

export async function saveUpload(file,folder="provider-documents"){
 const fileName=`${Date.now()}-${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
 if(imagekit){
  const result=await imagekit.files.upload({file:await toFile(file.buffer,fileName),fileName,folder:`sahulat/${folder}`});
  if(!result.url)throw new Error("ImageKit upload succeeded without returning a file URL");
  return result.url;
 }
 if(process.env.VERCEL)throw new Error("ImageKit is required for uploads on Vercel");
 await fs.promises.mkdir(dir,{recursive:true});
 await fs.promises.writeFile(path.join(dir,fileName),file.buffer,{flag:"wx"});
 return `/uploads/${fileName}`;
}
