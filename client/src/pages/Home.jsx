import {useEffect,useState} from "react";
import {api} from "../api";
import {Link} from "react-router-dom";
import {ArrowUpRight,CalendarCheck,Wallet,ShieldCheck,Clock3,Sparkles} from "lucide-react";
import {useAuth} from "../context/AuthContext";
import Status from "../components/Status";

export default function Home(){
 const{user}=useAuth();
 const[bookings,setBookings]=useState([]);
 const[balance,setBalance]=useState(user?.walletBalance||0);
 const[loading,setLoading]=useState(true);
 const[error,setError]=useState("");
 const load=async()=>{
  setLoading(true);
  setError("");
  try{
   const [bookingResponse,walletResponse]=await Promise.all([api.get("/bookings"),api.get("/wallet")]);
   setBookings(bookingResponse.data);
   setBalance(walletResponse.data.balance);
  }catch(e){
   setError(e.response?.data?.message||"Your dashboard data could not be loaded.");
  }finally{
   setLoading(false);
  }
 };
 useEffect(()=>{load()},[]);
 const active=bookings.filter(booking=>!["Completed","Cancelled"].includes(booking.status));
 if(loading)return <div className="loading">Loading your dashboard…</div>;
 if(error)return <div className="panel provider-load-error"><p className="error">{error}</p><button className="btn-primary" onClick={load}>Try again</button></div>;
 return <><div className="welcome-banner"><div><span className="eyebrow"><Sparkles size={14}/> YOUR DAY, SIMPLIFIED</span><h1>Everything you need.<br/><em>Just a little easier.</em></h1><p>Find trusted help for home, health and everyday life.</p><Link to="/services" className="btn-white">Explore services <ArrowUpRight size={17}/></Link></div><div className="banner-art"><div className="art-circle"><span>سہولت</span><b>✓</b></div><div className="floating-card"><ShieldCheck size={17}/><span>Trusted providers<br/><b>Verified for you</b></span></div></div></div><div className="section-heading"><div><span className="eyebrow green">YOUR OVERVIEW</span><h2>A quick look at your Sahulat</h2></div><Link to="/bookings" className="text-link">View all bookings <ArrowUpRight size={16}/></Link></div><div className="stats-grid"><Stat icon={CalendarCheck}label="Total bookings"value={bookings.length}tone="mint"/><Stat icon={Clock3}label="Active requests"value={active.length}tone="peach"/><Stat icon={Wallet}label="Wallet balance"value={`Rs. ${Number(balance).toLocaleString()}`}tone="lavender"/></div><div className="section-heading"><div><span className="eyebrow green">RECENT ACTIVITY</span><h2>Your latest bookings</h2></div></div><div className="panel">{bookings.slice(0,5).map(booking=><div className="booking-row" key={booking._id}><div className="service-icon">✦</div><div className="booking-info"><b>{booking.service?.name||"Service booking"}</b><small>{booking.trackingNumber} · {booking.area}</small></div><Status value={booking.status}/><b className="amount">Rs. {booking.total?.toLocaleString()}</b></div>)}{!bookings.length&&<Empty text="No bookings yet. Explore services to get started."/>}</div></>;
}

function Stat({icon:Icon,label,value,tone}){return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={20}/></div><span>{label}</span><strong>{value}</strong></div>}
export function Empty({text}){return <div className="empty-state"><span>✦</span><p>{text}</p></div>}
