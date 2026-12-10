import {useEffect,useState} from "react";
import {api} from "../api";
import {Wallet as WalletIcon,Plus} from "lucide-react";

export default function Wallet(){
 const[balance,setBalance]=useState(0);
 const[amount,setAmount]=useState(1000);
 const[message,setMessage]=useState("");
 const[error,setError]=useState("");
 const[loading,setLoading]=useState(true);
 const[busy,setBusy]=useState(false);
 const load=async()=>{
  setLoading(true);
  setError("");
  try{const response=await api.get("/wallet");setBalance(response.data.balance)}
  catch(e){setError(e.response?.data?.message||"Wallet balance could not be loaded")}
  finally{setLoading(false)}
 };
 useEffect(()=>{load()},[]);
 const topUp=async()=>{
  setMessage("");
  setError("");
  setBusy(true);
  try{const response=await api.post("/wallet/topup",{amount:Number(amount)});setBalance(response.data.balance);setMessage(response.data.message)}
  catch(e){setError(e.response?.data?.message||"Top-up failed")}
  finally{setBusy(false)}
 };
 if(loading)return <div className="loading">Loading your wallet…</div>;
 if(error&&balance===0)return <div className="panel provider-load-error"><p className="error">{error}</p><button className="btn-primary" onClick={load}>Try again</button></div>;
 return <div className="narrow"><div className="page-title"><span className="eyebrow green">SAHULAT WALLET</span><h1>Your money, made simple.</h1><p>Demo wallet for simulated Sahulat service payments.</p></div><div className="wallet-card"><WalletIcon size={26}/><span>AVAILABLE BALANCE</span><strong>Rs. {balance.toLocaleString()}</strong><small>SAHULAT · EVERYDAY MADE EASIER</small></div><div className="panel form-panel"><h3>Add demo funds</h3><p className="muted">This is a simulation only. No real money is transferred.</p><label>Amount (PKR)</label><input type="number" min="1" max="50000" value={amount} onChange={event=>setAmount(event.target.value)}/><button className="btn-primary full" onClick={topUp} disabled={busy}><Plus size={17}/>{busy?"Adding funds…":"Add funds"}</button>{message&&<p className="success">{message}</p>}{error&&<p className="error">{error}</p>}</div></div>;
}
