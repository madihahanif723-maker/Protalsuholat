import {useEffect,useState} from "react";
import {api} from "../api";
import {CITIES} from "../constants/marketplace";
import {Empty} from "./Home";

const initialForm={name:"",category:"Home Cleaning",description:"",price:"",duration:"60",cities:[]};

export default function AdminServices(){
 const[services,setServices]=useState([]),[form,setForm]=useState(initialForm),[message,setMessage]=useState(""),[error,setError]=useState(""),[saving,setSaving]=useState(false),[loading,setLoading]=useState(true);
 const load=async()=>{setLoading(true);setError("");try{const response=await api.get("/services");setServices(response.data)}catch(e){setError(e.response?.data?.message||"Services could not be loaded")}finally{setLoading(false)}};
 useEffect(()=>{load()},[]);
 const toggleCity=city=>setForm(current=>({...current,cities:current.cities.includes(city)?current.cities.filter(item=>item!==city):[...current.cities,city]}));
 const submit=async event=>{
  event.preventDefault();setError("");setMessage("");setSaving(true);
  try{
   await api.post("/services",{...form,price:Number(form.price),duration:Number(form.duration)});
   setForm(initialForm);setMessage("Service added to the marketplace");await load();
  }catch(e){setError(e.response?.data?.message||"Service could not be added")}
  finally{setSaving(false)}
 };
 return <section className="panel admin-services">
  <div className="panel-toolbar"><div><b>Service catalogue</b><p className="muted">Add services and choose where they are available.</p></div><span className="count-pill">{services.length} active</span></div>
  <form className="admin-service-form" onSubmit={submit}>
   <div className="admin-service-fields">
    <label>Service name<input value={form.name} onChange={event=>setForm({...form,name:event.target.value})} required maxLength="80"/></label>
    <label>Category<select value={form.category} onChange={event=>setForm({...form,category:event.target.value})}><option>Home Cleaning</option><option>Home Maintenance</option><option>Health</option><option>Tutoring</option><option>Bills</option></select></label>
    <label>Price (Rs.)<input type="number" min="0" value={form.price} onChange={event=>setForm({...form,price:event.target.value})} required/></label>
    <label>Duration (minutes)<input type="number" min="1" value={form.duration} onChange={event=>setForm({...form,duration:event.target.value})} required/></label>
   </div>
   <label>Description<textarea value={form.description} onChange={event=>setForm({...form,description:event.target.value})} rows="2" maxLength="500"/></label>
   <fieldset className="city-choices"><legend>Available cities</legend><p className="muted">Leave all cities unchecked to make this service available everywhere.</p><div>{CITIES.map(city=><label key={city}><input type="checkbox" checked={form.cities.includes(city)} onChange={()=>toggleCity(city)}/>{city}</label>)}</div></fieldset>
   {message&&<p className="success">{message}</p>}{error&&<p className="error">{error}</p>}
   <button className="btn-primary" disabled={saving}>{saving?"Saving…":"Add service"}</button>
  </form>
  <div className="admin-service-list"><h3>Current services</h3>{loading?<p className="muted">Loading services…</p>:services.map(service=><div className="admin-service-row" key={service._id}><span><b>{service.name}</b><small>{service.category}</small></span><small>{service.cities?.length?service.cities.join(", "):"Available everywhere"}</small></div>)}{!loading&&!services.length&&!error&&<Empty text="No services have been added yet."/>}</div>
 </section>;
}
