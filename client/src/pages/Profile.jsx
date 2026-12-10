import {useEffect,useRef,useState} from "react";
import {Camera,Save,UserRound} from "lucide-react";
import {imageUrl} from "../api";
import {useAuth} from "../context/AuthContext";

const MAX_IMAGE_SIZE=5*1024*1024;
const IMAGE_TYPES=["image/jpeg","image/png","image/webp"];

export default function Profile(){
 const{user,updateProfile}=useAuth();
 const fileInput=useRef(null);
 const[name,setName]=useState(user?.name||"");
 const[phone,setPhone]=useState(user?.phone||"");
 const[avatarFile,setAvatarFile]=useState(null);
 const[preview,setPreview]=useState(user?.avatar?imageUrl(user.avatar):"");
 const[saving,setSaving]=useState(false);
 const[error,setError]=useState("");
 const[notice,setNotice]=useState("");

 useEffect(()=>{
  if(!avatarFile||!preview.startsWith("blob:"))return;
  return()=>URL.revokeObjectURL(preview);
 },[avatarFile,preview]);

 const chooseImage=event=>{
  const file=event.target.files?.[0];
  if(!file)return;
  setError("");
  setNotice("");
  if(!IMAGE_TYPES.includes(file.type)){
   setError("Choose a JPG, PNG or WebP image.");
   event.target.value="";
   return;
  }
  if(file.size>MAX_IMAGE_SIZE){
   setError("Profile images must be 5 MB or smaller.");
   event.target.value="";
   return;
  }
  setAvatarFile(file);
  setPreview(URL.createObjectURL(file));
 };

 const save=async event=>{
  event.preventDefault();
  setError("");
  setNotice("");
  if(!name.trim()){
   setError("Please enter your name.");
   return;
  }
  const form=new FormData();
  form.append("name",name.trim());
  form.append("phone",phone.trim());
  if(avatarFile)form.append("avatar",avatarFile);
  setSaving(true);
  try{
   const updatedUser=await updateProfile(form);
   setName(updatedUser.name);
   setPhone(updatedUser.phone||"");
   setAvatarFile(null);
   if(fileInput.current)fileInput.current.value="";
   setPreview(updatedUser.avatar?imageUrl(updatedUser.avatar):"");
   setNotice("Your profile has been updated.");
  }catch(e){
   setError(e.response?.data?.message||"Your profile could not be updated. Please try again.");
  }finally{
   setSaving(false);
  }
 };

 return <div className="narrow profile-page">
  <div className="page-title">
   <span className="eyebrow green">YOUR ACCOUNT</span>
   <h1>My profile</h1>
   <p>Update your contact details and profile photo.</p>
  </div>
  <form className="panel form-panel profile-form" onSubmit={save}>
   <div className="profile-photo-row">
    <div className="profile-avatar-preview">
     {preview?<img src={preview} alt="Profile preview"/>:<span>{name.trim()[0]?.toUpperCase()||<UserRound size={32}/>}</span>}
    </div>
    <div className="profile-photo-actions">
     <b>Profile photo</b>
     <small>JPG, PNG or WebP · up to 5 MB</small>
     <button className="btn-outline" type="button" onClick={()=>fileInput.current?.click()}><Camera size={15}/>Choose photo</button>
     <input ref={fileInput} className="profile-file-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile photo" onChange={chooseImage}/>
    </div>
   </div>
   <div className="profile-fields">
    <label htmlFor="profile-name">Full name<input id="profile-name" autoComplete="name" maxLength="80" value={name} onChange={event=>setName(event.target.value)} required/></label>
    <label htmlFor="profile-phone">Phone number<input id="profile-phone" autoComplete="tel" maxLength="40" value={phone} onChange={event=>setPhone(event.target.value)} placeholder="Add your phone number"/></label>
    <label htmlFor="profile-email">Email address<input id="profile-email" type="email" value={user?.email||""} readOnly/></label>
   </div>
   {error&&<p className="error" role="alert">{error}</p>}
   {notice&&<p className="success" role="status">{notice}</p>}
   <button className="btn-primary profile-save" type="submit" disabled={saving}><Save size={16}/>{saving?"Saving profile…":"Save changes"}</button>
  </form>
 </div>;
}
