import {Moon,Sun} from "lucide-react";
import {useTheme} from "../context/ThemeContext";

export default function ThemeToggle(){
 const{theme,toggleTheme}=useTheme();
 const next=theme==="light"?"dark":"light";
 return <button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${next} mode`}>
  {theme==="light"?<Moon size={16}/>:<Sun size={16}/>}
  <span>{theme==="light"?"Dark mode":"Light mode"}</span>
 </button>;
}
