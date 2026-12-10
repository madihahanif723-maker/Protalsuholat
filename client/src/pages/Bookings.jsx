import {useEffect,useState} from "react";
import {api} from "../api";
import {Link} from "react-router-dom";
import {Empty} from "./Home";
import Status from "../components/Status";

export default function Bookings(){
 const[data,setData]=useState([]);
 const[filter,setFilter]=useState("All");
 const[loading,setLoading]=useState(true);
 const[error,setError]=useState("");
 const load=async()=>{
  setLoading(true);
  setError("");
  try{const response=await api.get("/bookings");setData(response.data)}
  catch(e){setError(e.response?.data?.message||"Bookings could not be loaded")}
  finally{setLoading(false)}
 };
 useEffect(()=>{load()},[]);
 const list=data.filter(booking=>filter==="All"||booking.status===filter);
 return <><div className="page-title"><span className="eyebrow green">BOOKING MANAGEMENT</span><h1>Your bookings</h1><p>Follow every request, from confirmation to completion.</p></div><div className="chips">{["All","Requested","Accepted","On the way","In Progress","Completed","Cancelled"].map(status=><button className={filter===status?"chip selected":"chip"} key={status} onClick={()=>setFilter(status)}>{status}</button>)}</div>{error&&<div className="panel"><p className="error">{error}</p><button className="btn-primary" onClick={load}>Try again</button></div>}{loading?<div className="loading">Loading your bookings…</div>:!error&&<div className="panel">{list.map(booking=><Link className="booking-row booking-link" key={booking._id} to={`/bookings/${booking._id}`}><div className="service-icon">✦</div><div className="booking-info"><b>{booking.service?.name}</b><small>{booking.trackingNumber} · {booking.area} · {new Date(booking.scheduledAt).toLocaleString()}</small></div><Status value={booking.status}/><b className="amount">Rs. {booking.total?.toLocaleString()}</b></Link>)}{!list.length&&<Empty text="No bookings found for this filter."/>}</div>}</>;
}
