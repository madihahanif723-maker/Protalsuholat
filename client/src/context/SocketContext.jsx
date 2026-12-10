import{createContext,useContext,useEffect,useState}from"react";import{io}from"socket.io-client";import{useAuth}from"./AuthContext";import{serverUrl}from"../api";
const C=createContext({socket:null,unread:0,setUnread:()=>{},connected:false});
export function SocketProvider({children}){const{user}=useAuth(),[socket,setSocket]=useState(null),[unread,setUnread]=useState(0),[connected,setConnected]=useState(false);
 useEffect(()=>{const token=localStorage.getItem("sahulat_token"),socketUrl=import.meta.env.VITE_SOCKET_URL||(import.meta.env.DEV?serverUrl:"");if(!user||!token||!socketUrl){setSocket(null);setConnected(false);return}
 const s=io(socketUrl,{auth:{token},transports:["websocket","polling"]});
 s.on("notification:unread-count",setUnread);s.on("notification:new",()=>setUnread(v=>v+1));s.on("connect",()=>setConnected(true));s.on("disconnect",()=>setConnected(false));s.on("connect_error",()=>setConnected(false));setSocket(s);setConnected(s.connected);
 return()=>{s.disconnect();setSocket(null);setConnected(false)}},[user?.id]);
 return <C.Provider value={{socket,unread,setUnread,connected}}>{children}</C.Provider>}
export const useSocket=()=>useContext(C);