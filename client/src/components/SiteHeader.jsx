import {useState} from "react";
import {Link} from "react-router-dom";
import {ArrowUpRight,Menu,X} from "lucide-react";
import {useAuth} from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
import BrandMark from "./BrandMark";

export default function SiteHeader(){
 const{user}=useAuth(),[menuOpen,setMenuOpen]=useState(false);
 const dashboard=user?.role==="Admin"?"/admin":user?.role==="Provider"?"/provider":"/dashboard";
 return <header className="site-header">
  <div className="site-header-inner">
   <Link to="/" className="site-brand" aria-label="Sahulat home">
    <BrandMark/>
    <span><b>Sahulat</b><small>Aap Ki Har Zaroorat Ka Hal</small></span>
   </Link>
   <button className="site-menu-toggle" onClick={()=>setMenuOpen(!menuOpen)} aria-label={menuOpen?"Close menu":"Open menu"}>
    {menuOpen?<X size={20}/>:<Menu size={20}/>}
   </button>
   <nav className={`site-nav ${menuOpen?"site-nav-open":""}`}>
    <Link to="/services" onClick={()=>setMenuOpen(false)}>Services</Link>
    <Link to="/#how" onClick={()=>setMenuOpen(false)}>How it works</Link>
   </nav>
   <div className="site-actions">
    <ThemeToggle/>
    {user?<Link className="site-button site-button-soft" to={dashboard}>My Sahulat <ArrowUpRight size={15}/></Link>:<>
     <Link className="site-login" to="/login">Log in</Link>
     <Link className="site-button" to="/register">Get started <ArrowUpRight size={16}/></Link>
    </>}
   </div>
  </div>
 </header>;
}
