import {useEffect,useMemo,useState} from "react";
import {Link} from "react-router-dom";
import {api,imageUrl} from "../api";
import {useAuth} from "../context/AuthContext";
import {Empty} from "./Home";
import Status from "../components/Status";
import {ChevronRight} from "lucide-react";

const DAY_MS=24*60*60*1000;
const activeStatuses=["Requested","Accepted","On the way","In Progress"];

export default function Provider(){
 const{user}=useAuth();
 const[profile,setProfile]=useState(null);
 const[jobs,setJobs]=useState([]);
 const[period,setPeriod]=useState(7);
 const[loading,setLoading]=useState(true);
 const[error,setError]=useState("");
 const[form,setForm]=useState({category:"Home Cleaning",area:"",experience:0,bio:""});
 const[file,setFile]=useState(null);
 const[message,setMessage]=useState("");

 const load=async()=>{
  setLoading(true);
  setError("");
  try{
   const [profileResponse,jobsResponse]=await Promise.all([api.get("/providers/me"),api.get("/bookings")]);
   setProfile(profileResponse.data);
   setJobs(jobsResponse.data);
  }catch(e){
   setError(e.response?.data?.message||"Provider dashboard could not be loaded.");
  }finally{
   setLoading(false);
  }
 };
 useEffect(()=>{load()},[]);

 const report=useMemo(()=>{
  const start=new Date();
  start.setHours(0,0,0,0);
  start.setTime(start.getTime()-(period-1)*DAY_MS);
  const rangeJobs=jobs.filter(job=>new Date(job.createdAt)>=start);
  const completed=rangeJobs.filter(job=>job.status==="Completed");
  const counts=makeSeries(rangeJobs,period,job=>1);
  const earnings=makeSeries(rangeJobs,period,job=>job.status==="Completed"?Number(job.total||0):0);
  const cancelled=makeSeries(rangeJobs,period,job=>job.status==="Cancelled"?1:0);
  return{
   rangeJobs,
   active:rangeJobs.filter(job=>activeStatuses.includes(job.status)).length,
   scheduled:rangeJobs.filter(job=>["Accepted","On the way"].includes(job.status)).length,
   completed:completed.length,
   cancelled:rangeJobs.filter(job=>job.status==="Cancelled").length,
   earnings:completed.reduce((sum,job)=>sum+Number(job.total||0),0),
   counts,earningsSeries:earnings,cancelledSeries:cancelled
  };
 },[jobs,period]);

 const update=async(id,status)=>{
  setMessage("");
  try{
   await api.patch(`/bookings/${id}/status`,{status});
   await load();
   setMessage("Booking updated.");
  }catch(e){
   setMessage(e.response?.data?.message||"Could not update booking.");
  }
 };

 if(loading)return <div className="loading">Loading provider dashboard…</div>;
 if(error)return <div className="panel provider-load-error"><p className="error">{error}</p><button className="btn-primary" onClick={load}>Try again</button></div>;
 if(!profile||profile.status!=="Verified")return <VerificationForm profile={profile} onApplied={setProfile}/>;

 return <div className="provider-dashboard">
  <header className="provider-greeting">
   <div><h1>Hi, {user?.name?.split(" ")[0]||"there"}!</h1><p>Track your service orders and earnings at a glance.</p></div>
   <span className="provider-verified"><i/> Verified provider</span>
  </header>

  <div className="provider-summary">
   <SummaryCard title="Business Earnings" value={`Rs. ${report.earnings.toLocaleString()}`} detail="Completed jobs"/>
   <SummaryCard title="Service Orders" value={report.rangeJobs.length} detail={`${report.active} ongoing`}/>
   <SummaryCard title="Scheduled" value={report.scheduled} detail="Accepted or on the way"/>
   <SummaryCard title="Completed / Cancelled" value={`${report.completed} / ${report.cancelled}`} detail="In selected period"/>
  </div>

  <div className="provider-toolbar">
   <span className="provider-category">{profile.category}</span>
   <label className="provider-range">Reporting period
    <select aria-label="Reporting period" value={period} onChange={event=>setPeriod(Number(event.target.value))}>
     <option value="7">Last 7 days</option>
     <option value="30">Last 30 days</option>
    </select>
   </label>
  </div>

  <div className="provider-charts">
   <ChartCard title="Booking Data" value={report.rangeJobs.length} unit="Bookings" values={report.counts} period={period} color="blue"/>
   <ChartCard title="Earnings" value={`Rs. ${report.earnings.toLocaleString()}`} unit="Completed jobs" values={report.earningsSeries} period={period} color="green"/>
   <ChartCard title="Cancelled Bookings" value={report.cancelled} unit="Cancelled" values={report.cancelledSeries} period={period} color="orange"/>
  </div>

  <section className="provider-job-strip" id="orders">
   <div className="provider-section-heading"><h2>Latest service orders</h2><Link to="/bookings">View all <ChevronRight size={15}/></Link></div>
   {report.rangeJobs.slice(0,5).map(job=><div className="booking-row" key={job._id}>
    <div className="booking-info"><b>{job.service?.name||"Service booking"}</b><small>{job.trackingNumber} · {job.area}</small></div>
    <Status value={job.status}/>
    {job.status==="Requested"&&<button className="btn-small" onClick={()=>update(job._id,"Accepted")}>Accept</button>}
    {job.status==="Accepted"&&<button className="btn-small" onClick={()=>update(job._id,"On the way")}>On the way</button>}
    {job.status==="On the way"&&<button className="btn-small" onClick={()=>update(job._id,"In Progress")}>Start job</button>}
    {job.status==="In Progress"&&<button className="btn-small" onClick={()=>update(job._id,"Completed")}>Complete</button>}
   </div>)}
   {!report.rangeJobs.length&&<Empty text="No service orders in this period."/>}
   {message&&<p className={message==="Booking updated."?"success":"error"}>{message}</p>}
  </section>

  <section className="provider-profile-strip" id="profile">
   <h2>Provider profile</h2>
   <p><b>Category:</b> {profile.category} <span>·</span> <b>Service area:</b> {profile.area}</p>
   {profile.documentUrl&&<a href={imageUrl(profile.documentUrl)} target="_blank" rel="noreferrer">View verification document</a>}
  </section>
 </div>;
}

function VerificationForm({profile,onApplied}){
 const[form,setForm]=useState({category:profile?.category||"Home Cleaning",area:profile?.area||"",experience:profile?.experience||0,bio:profile?.bio||""});
 const[file,setFile]=useState(null);
 const[message,setMessage]=useState("");
 const[error,setError]=useState("");
 const[busy,setBusy]=useState(false);
 const submit=async event=>{
  event.preventDefault();
  setMessage("");
  setError("");
  setBusy(true);
  const data=new FormData();
  Object.entries(form).forEach(([key,value])=>data.append(key,value));
  if(file)data.append("document",file);
  try{
   const response=await api.post("/providers/apply",data,{headers:{"Content-Type":"multipart/form-data"}});
   onApplied(response.data);
   setMessage("Application submitted for review.");
  }catch(e){
   setError(e.response?.data?.message||"Application could not be submitted.");
  }finally{
   setBusy(false);
  }
 };
 return <><div className="page-title"><span className="eyebrow green">PROVIDER WORKSPACE</span><h1>Manage your service jobs.</h1><p>Complete verification before you can receive service orders.</p></div>
  <div className="panel form-panel"><h3>Provider verification</h3>{profile&&<p>Application status: <Status value={profile.status}/></p>}<p className="muted">Submit your details and a JPG, PNG or PDF document for admin review.</p>
   <form onSubmit={submit}>
    <label>Service category</label><select value={form.category} onChange={event=>setForm({...form,category:event.target.value})}><option>Home Cleaning</option><option>Home Maintenance</option><option>Health</option><option>Tutoring</option><option>Bills</option></select>
    <label>Service area</label><input required value={form.area} onChange={event=>setForm({...form,area:event.target.value})}/>
    <label>Experience (years)</label><input type="number" min="0" value={form.experience} onChange={event=>setForm({...form,experience:event.target.value})}/>
    <label>About you</label><textarea value={form.bio} onChange={event=>setForm({...form,bio:event.target.value})}/>
    <label>Verification document</label><input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={event=>setFile(event.target.files[0])} required/>
    {error&&<p className="error">{error}</p>}{message&&<p className="success">{message}</p>}
    <button className="btn-primary full" disabled={busy}>{busy?"Submitting…":"Submit application"}</button>
   </form>
  </div>
 </>;
}

function makeSeries(jobs,period,selectValue){
 const bucketDays=Math.ceil(period/7);
 const bucketCount=Math.ceil(period/bucketDays);
 const buckets=Array.from({length:bucketCount},()=>0);
 const today=new Date();
 today.setHours(23,59,59,999);
 for(const job of jobs){
  const created=new Date(job.createdAt);
  const age=Math.floor((today-created)/DAY_MS);
  if(age<0||age>=period)continue;
  const index=Math.max(0,bucketCount-1-Math.floor(age/bucketDays));
  buckets[index]+=selectValue(job);
 }
 return buckets;
}

function SummaryCard({title,value,detail}){
 return <div className="provider-summary-card"><span className="summary-title">{title}</span><strong>{value}</strong><small>{detail}</small></div>;
}

function ChartCard({title,value,unit,values,period,color}){
 const max=Math.max(...values,1);
 const ticks=[...new Set([max,Math.ceil(max*.75),Math.ceil(max*.5),Math.ceil(max*.25),0])];
 const bucketDays=Math.ceil(period/7);
 return <section className="provider-chart-card" id={title==="Earnings"?"earnings":undefined}>
  <div className="provider-chart-heading"><div><span>{title}</span><strong>{value}</strong><small>{unit}</small></div></div>
  <div className={`provider-chart ${color}`}>
   <div className="chart-axis">{ticks.map((tick,index)=><span key={`${tick}-${index}`}>{title==="Earnings"?`Rs. ${Math.round(tick).toLocaleString()}`:tick}</span>)}</div>
   <div className="chart-bars">{values.map((amount,index)=>{
    const height=amount?Math.max(3,amount/max*100):0;
    const label=period===7?new Date(Date.now()-(6-index)*DAY_MS).getDate():`${index*bucketDays+1}-${Math.min(period,(index+1)*bucketDays)}`;
    return <div className="chart-bar-column" key={index} title={`${label}: ${title==="Earnings"?`Rs. ${amount.toLocaleString()}`:amount}`}><i style={{height:`${height}%`}}/><small>{label}</small></div>;
   })}</div>
  </div>
  <div className="week-label">{period===7?"Last 7 days":"Last 30 days (5-day groups)"}</div>
 </section>;
}
