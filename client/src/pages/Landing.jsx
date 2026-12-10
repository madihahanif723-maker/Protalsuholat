import {useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {ArrowRight,ArrowUpRight,BadgeCheck,CalendarCheck,Check,ChevronRight,Clock3,HeartPulse,House,Sparkles,Wrench} from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import BrandMark from "../components/BrandMark";

const categories=[
 {name:"Home Cleaning",description:"A little more calm in every corner.",icon:House,tone:"mint",category:"Home Cleaning"},
 {name:"Home Repair",description:"Plumbing, electrical and everyday fixes.",icon:Wrench,tone:"peach",category:"Home Maintenance"},
 {name:"Health",description:"Thoughtful care, right at home.",icon:HeartPulse,tone:"blue",category:"Health"},
 {name:"Tutoring",description:"One-to-one learning support at home.",icon:Sparkles,tone:"lilac",category:"Tutoring"},
 {name:"Bill assistance",description:"A little help with your utility bills.",icon:CalendarCheck,tone:"blue",category:"Bills"}
];

export default function Landing(){
 const navigate=useNavigate(),[search,setSearch]=useState("");
 const explore=event=>{event.preventDefault();const query=search.trim();navigate(query?`/services?search=${encodeURIComponent(query)}`:"/services");};
 return <div className="public-site">
  <SiteHeader/>
  <main>
   <section className="landing-hero">
    <div className="landing-hero-copy">
     <span className="landing-eyebrow"><Sparkles size={15}/> A little help goes a long way</span>
     <h1>Everyday help,<br/><em>beautifully sorted.</em></h1>
     <p>Find trusted home and care services, book in a few simple steps, and keep your day moving.</p>
     <form className="hero-search" onSubmit={explore}>
      <House size={18}/><input aria-label="Search services" placeholder="What can we help with?" value={search} onChange={event=>setSearch(event.target.value)}/>
      <button type="submit">Explore services <ArrowRight size={16}/></button>
     </form>
     <div className="landing-trust-list">
      <span><BadgeCheck size={16}/> Provider verification</span>
      <span><CalendarCheck size={16}/> Booking updates</span>
      <span><Check size={16}/> Secure accounts</span>
     </div>
    </div>
    <div className="landing-hero-art" aria-label="Sahulat service overview">
     <div className="hero-art-orbit hero-art-orbit-one"/>
     <div className="hero-art-orbit hero-art-orbit-two"/>
     <div className="hero-art-card">
      <div className="hero-art-card-top"><span className="hero-art-icon"><House size={19}/></span><span className="verified-label"><BadgeCheck size={14}/> Verified</span></div>
      <small>YOUR DAY, MADE EASIER</small>
      <h2>Good help is<br/>closer than you think.</h2>
      <div className="hero-art-service"><span className="service-avatar">A</span><span><b>Home cleaning</b><small>Trusted local providers</small></span><ChevronRight size={17}/></div>
      <div className="hero-art-service"><span className="service-avatar service-avatar-peach">✦</span><span><b>Booking updates</b><small>Every step, in one place</small></span><ChevronRight size={17}/></div>
     </div>
     <div className="hero-floating-note"><span className="floating-check"><Check size={14}/></span><span><b>Easy from the first step</b><small>Book, track, and feel at ease.</small></span></div>
    </div>
   </section>

   <section className="landing-glance">
    <div className="glance-label"><span className="landing-eyebrow">SAHULAT AT A GLANCE</span><b>Ready when you are</b></div>
    <div className="glance-promise"><Clock3 size={18}/><span><b>Simple, thoughtful service</b><small>Help for home, health and daily life</small></span></div>
    <div className="glance-promise"><BadgeCheck size={18}/><span><b>Verified providers</b><small>Book with more confidence</small></span></div>
    <span className="glance-location">Pakistan · Everyday services</span>
   </section>

   <section className="landing-section" id="services">
    <div className="landing-section-heading">
     <div><span className="landing-eyebrow">FIND YOUR EVERYDAY HELP</span><h2>Good people for the things that matter.</h2><p>Explore helpful services for your home, health and daily routine.</p></div>
     <Link className="section-link" to="/services">View all services <ArrowUpRight size={16}/></Link>
    </div>
    <div className="landing-category-grid">
     {categories.map((item,index)=><Link className={`landing-category ${item.tone}`} to={`/services?category=${encodeURIComponent(item.category)}`} key={item.name}>
      <div className="category-card-top"><span className="category-number">0{index+1}</span><item.icon size={22}/></div>
      <h3>{item.name}</h3><p>{item.description}</p><span className="category-action">Explore category <ArrowUpRight size={15}/></span>
     </Link>)}
    </div>
   </section>

   <section className="how-section" id="how">
    <div className="how-copy"><span className="landing-eyebrow">A BETTER WAY TO GET THINGS DONE</span><h2>More ease.<br/>Less to figure out.</h2><p>From the first search to the final update, Sahulat keeps your service journey clear and simple.</p><Link className="site-button" to="/services">Find your service <ArrowUpRight size={16}/></Link></div>
    <div className="how-steps">
     <article><span>01</span><div><h3>Choose a service</h3><p>Browse the help you need for your home and routine.</p></div></article>
     <article><span>02</span><div><h3>Book with ease</h3><p>Share your details and request a time that works for you.</p></div></article>
     <article><span>03</span><div><h3>Follow every step</h3><p>Keep up with booking updates from request to completion.</p></div></article>
    </div>
   </section>

   <section className="provider-callout">
    <span className="provider-callout-icon"><Sparkles size={20}/></span>
    <div><span className="landing-eyebrow">GROW WITH SAHULAT</span><h2>Bring your skills to more homes.</h2><p>Apply to become a provider and manage your service requests in one place.</p></div>
    <Link className="site-button" to="/register?role=Provider">Become a provider <ArrowUpRight size={16}/></Link>
   </section>
  </main>
  <footer className="site-footer"><Link to="/" className="site-brand"><BrandMark/><span><b>Sahulat</b><small>Aap Ki Har Zaroorat Ka Hal</small></span></Link><span>Everyday help, made easier.</span><span>© 2026 Sahulat Platform · Educational demo</span></footer>
 </div>;
}
