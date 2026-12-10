import {NavLink,Outlet,useLocation,useNavigate} from "react-router-dom";
import {Home,CalendarDays,Wallet,UserRound,ShieldCheck,Bell,LogOut,Briefcase,Menu,X,LayoutDashboard,Users,ClipboardCheck,Tags,Wrench,ChartNoAxesColumn,Star,MessageSquare,Settings,ScrollText} from "lucide-react";
import {useAuth} from "../context/AuthContext";
import {useSocket} from "../context/SocketContext";
import {useEffect,useState} from "react";
import ThemeToggle from "./ThemeToggle";
import BrandMark from "./BrandMark";
import {imageUrl} from "../api";

const adminSections=[
 ["dashboard","Dashboard",LayoutDashboard],
 ["customers","Manage Customers",Users],
 ["providers","Manage Providers",Briefcase],
 ["verification","Provider Verification",ClipboardCheck],
 ["categories","Manage Categories",Tags],
 ["services","Manage Services",Wrench],
 ["bookings","Manage Bookings",CalendarDays],
 ["wallet","Wallet & Transactions",Wallet],
 ["analytics","Revenue & Analytics",ChartNoAxesColumn],
 ["reviews","Reviews Management",Star],
 ["notifications","Notifications",Bell],
 ["support","Complaints & Support",MessageSquare],
 ["settings","Reports & Settings",Settings],
 ["audit","Audit Logs",ScrollText]
];

export default function Layout(){
 const{user,logout}=useAuth(),{unread,connected}=useSocket(),[open,setOpen]=useState(false),nav=useNavigate(),location=useLocation();
 const isAdmin=user?.role==="Admin";
 useEffect(()=>{if(!location.hash)return;const timeout=setTimeout(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"smooth",block:"start"}),0);return()=>clearTimeout(timeout)},[location.hash]);
 let links=[{to:"/dashboard",label:"Overview",icon:Home},{to:"/services",label:"Explore services",icon:Briefcase},{to:"/bookings",label:"My bookings",icon:CalendarDays},{to:"/wallet",label:"Sahulat Wallet",icon:Wallet},{to:"/notifications",label:"Notifications",icon:Bell}];
 if(user?.role==="Provider")links=[
  {to:"/provider",label:"Dashboard",icon:Home},
  {to:"/provider#earnings",label:"Business Earnings",icon:Wallet},
  {to:"/provider#orders",label:"Service Orders",icon:CalendarDays},
  {to:"/provider#profile",label:"Provider Profile",icon:UserRound},
  {to:"/notifications",label:"Notifications",icon:Bell}
 ];
 return <div className="app-shell">
  <aside className={`sidebar ${isAdmin?"admin-sidebar":""} ${open?"sidebar-open":""}`}>
   <div className="brand"><BrandMark/><span>{isAdmin?"Sahulat Admin":user?.role==="Provider"?"InstaService Pro":"Sahulat"}<small>{isAdmin?"PLATFORM CONTROL":user?.role==="Provider"?"PROVIDER WORKSPACE":"EVERYDAY MADE EASIER"}</small></span><button className="mobile-close" onClick={()=>setOpen(false)}><X/></button></div>
   <div className="side-label">{isAdmin?"ADMIN WORKSPACE":"WORKSPACE"}</div>
   <nav>{isAdmin?adminSections.map(([id,label,Icon])=><NavLink key={id} to={`/admin?section=${id}`} onClick={()=>setOpen(false)} className={()=>`nav-link ${location.pathname==="/admin"&&(location.search.includes(`section=${id}`)||(!location.search&&id==="dashboard"))?"active":""}`}><Icon size={18}/>{label}</NavLink>):links.map((x,i)=><NavLink key={`${x.to}-${i}`} to={x.to} end onClick={()=>setOpen(false)} className={({isActive})=>i===0&&user?.role==="Provider"&&isActive?"nav-link active":"nav-link"}><x.icon size={18}/>{x.label}{x.to==="/notifications"&&unread>0&&<b className="unread-dot">{unread}</b>}</NavLink>)}</nav>
   <div className="sidebar-bottom"><NavLink to="/profile" className={({isActive})=>`nav-link ${isActive?"active":""}`} onClick={()=>setOpen(false)}><UserRound size={18}/>My profile</NavLink><div className="profile-mini"><div className="avatar">{user?.avatar?<img src={imageUrl(user.avatar)} alt=""/>:user?.name?.[0]?.toUpperCase()}</div><div><b>{user?.name}</b><small>{user?.role}</small></div></div><button className="nav-link logout" onClick={()=>{logout();nav("/login")}}><LogOut size={18}/>Sign out</button></div>
  </aside>
  <main className={`main-area ${user?.role==="Provider"?"provider-main":""} ${isAdmin?"admin-main":""}`}>
   <header className="topbar"><button className="mobile-menu" onClick={()=>setOpen(true)}><Menu/></button><div className="topbar-greeting"><span className="muted">Good day,</span>{" "}<b>{user?.name?.split(" ")[0]}</b><span className="role-pill">{user?.role}</span></div><div className="top-actions"><span className={`online-dot ${connected?"":"offline"}`}/>{connected?"Live updates connected":"Live updates offline"}</div><ThemeToggle/></header>
   <section className="page-content"><Outlet/></section>
  </main>
 </div>;
}
