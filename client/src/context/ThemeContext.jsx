import {createContext,useContext,useEffect,useState} from "react";

const ThemeContext=createContext(null);

export function ThemeProvider({children}){
 const[theme,setTheme]=useState(()=>localStorage.getItem("sahulat_theme")||"light");
 useEffect(()=>{
  document.documentElement.dataset.theme=theme;
  localStorage.setItem("sahulat_theme",theme);
 },[theme]);
 const toggleTheme=()=>setTheme(current=>current==="light"?"dark":"light");
 return <ThemeContext.Provider value={{theme,toggleTheme}}>{children}</ThemeContext.Provider>;
}

export function useTheme(){return useContext(ThemeContext);}
