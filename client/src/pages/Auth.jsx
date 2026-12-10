import {useState} from "react";
import {Link,useLocation,useNavigate,useSearchParams} from "react-router-dom";
import {Eye,EyeOff} from "lucide-react";
import {useAuth} from "../context/AuthContext";
import SiteHeader from "../components/SiteHeader";
import BrandMark from "../components/BrandMark";

const homeFor=user=>user?.role==="Admin"?"/admin":user?.role==="Provider"?"/provider":"/dashboard";
const demoAccounts=[
 {role:"Customer",email:"customer@sahulat.pk"},
 {role:"Provider",email:"provider@sahulat.pk"},
 {role:"Admin",email:"admin@sahulat.pk"}
];

export function Login(){
 const{login}=useAuth(),nav=useNavigate(),location=useLocation();
 const[form,setForm]=useState({email:"",password:""}),[error,setError]=useState(""),[showPassword,setShowPassword]=useState(false);
 const change=event=>setForm({...form,[event.target.name]:event.target.value});
 const submit=async event=>{
  event.preventDefault();setError("");
  try{
   const user=await login(form);
   nav(location.state?.from?.pathname||homeFor(user),{replace:true});
  }catch(e){setError(e.response?.data?.message||"Unable to sign in")}
 };
 const selectDemo=account=>{setForm({email:account.email,password:"Sahulat@123"});setError("")};
 return <AuthFrame title="Welcome back" sub="Sign in to manage your services.">
  <div className="demo-login">
   <b>Quick-fill a demo account</b>
   <div>{demoAccounts.map(account=><button type="button" key={account.role} onClick={()=>selectDemo(account)}>{account.role}</button>)}</div>
   <small>Select a role, then sign in with its public demo account.</small>
  </div>
  <form onSubmit={submit}>
   <label htmlFor="login-email">Email</label>
   <input id="login-email" name="email" type="email" value={form.email} onChange={change} autoComplete="username" required/>
   <label htmlFor="login-password">Password</label>
   <div className="auth-password-field">
    <input id="login-password" name="password" type={showPassword?"text":"password"} value={form.password} onChange={change} autoComplete="current-password" required/>
    <button type="button" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button>
   </div>
   {error&&<p className="error">{error}</p>}
   <button className="btn-primary full">Sign in</button>
  </form>
  <p className="auth-foot">Don't have an account? <Link to="/register" state={location.state}>Register</Link></p>
  <p className="auth-admin-note">Only one Admin account is available.</p>
 </AuthFrame>;
}

export function Register(){
 const{register}=useAuth(),nav=useNavigate(),location=useLocation(),[params]=useSearchParams();
 const[form,setForm]=useState({name:"",email:"",phone:"",password:"",role:params.get("role")==="Provider"?"Provider":"Customer"}),[error,setError]=useState(""),[showPassword,setShowPassword]=useState(false);
 const change=event=>setForm({...form,[event.target.name]:event.target.value});
 const submit=async event=>{
  event.preventDefault();setError("");
  try{
   const user=await register(form);
   nav(user.role==="Provider"?"/provider":location.state?.from?.pathname||homeFor(user),{replace:true});
  }catch(e){setError(e.response?.data?.message||"Registration failed")}
 };
 return <AuthFrame title="Create your account" sub="Get started with trusted everyday services.">
  <form onSubmit={submit}>
   <label htmlFor="register-name">Full name</label><input id="register-name" name="name" value={form.name} onChange={change} autoComplete="name" required/>
   <label htmlFor="register-email">Email</label><input id="register-email" name="email" type="email" value={form.email} onChange={change} autoComplete="email" required/>
   <label htmlFor="register-phone">Phone number</label><input id="register-phone" name="phone" type="tel" value={form.phone} onChange={change} autoComplete="tel"/>
   <label htmlFor="register-password">Password</label>
   <div className="auth-password-field">
    <input id="register-password" name="password" type={showPassword?"text":"password"} minLength="8" value={form.password} onChange={change} autoComplete="new-password" required/>
    <button type="button" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button>
   </div>
   <label htmlFor="register-role">Account type</label>
   <select id="register-role" name="role" value={form.role} onChange={change}><option>Customer</option><option>Provider</option></select>
   {error&&<p className="error">{error}</p>}
   <button className="btn-primary full">Create account</button>
  </form>
  <p className="auth-foot">Already have an account? <Link to="/login" state={location.state}>Sign in</Link></p>
 </AuthFrame>;
}

function AuthFrame({title,sub,children}){
 return <div className="public-site auth-screen">
  <SiteHeader/>
  <main className="auth-screen-main">
   <section className="auth-card">
    <div className="auth-wordmark"><BrandMark/><span className="landing-eyebrow">SAHULAT ACCOUNT</span></div>
    <h1>{title}</h1><p className="auth-subtitle">{sub}</p>
    {children}
   </section>
  </main>
  <footer className="site-footer">
   <Link to="/" className="site-brand"><BrandMark/><span><b>Sahulat</b><small>Aap Ki Har Zaroorat Ka Hal</small></span></Link>
   <span>Everyday help, made easier.</span><span>© 2026 Sahulat Platform · Educational demo</span>
  </footer>
 </div>;
}
