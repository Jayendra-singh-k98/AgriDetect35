"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {inconclusive} from "../../lib/reliability.mjs";
import {describe} from "../../data/guide";
const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
export default function Providers({ children }) {
  const [hi,setHi]=useState(false)
  const [records,setRecords]=useState([])
  const [ready,setReady]=useState(false)
  const t=(en,hindi)=>hi?hindi:en
  useEffect(()=>{
    try {
      setHi(localStorage.language==="hi")
      const stored=JSON.parse(localStorage.getItem("agri-scans")||"[]")
      if(Array.isArray(stored))setRecords(stored.filter(r=>r&&Number.isInteger(r.index)&&r.index>=0&&r.index<38&&Number.isFinite(r.score)&&(!r.gradcam||Array.isArray(r.gradcam))).slice(0,50))
    } catch {}
    setReady(true)
  },[])
  useEffect(()=>{document.documentElement.lang=hi?"hi":"en"},[hi])
  function toggle(){
    setHi(!hi)
    try{localStorage.language=hi?"en":"hi"}catch{}
  }
  function update(next){
    setRecords(next)
    try{localStorage.setItem("agri-scans",JSON.stringify(next))}
    catch{toast(t("Storage full. This report is temporary.","जगह कम है। यह रिपोर्ट अस्थायी है।"))}
  }
  const save=record=>update([record,...records].slice(0,50))
  const clear=()=>update([])
  const scans=records.map(r=>({...describe(r,hi),uncertain:inconclusive(r)}))
  const [theme, setTheme] = useState("light");
  const [toasts, setToasts] = useState([]);
  useEffect(() => { try { setTheme(localStorage.getItem("theme") || "light") } catch {} }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try { localStorage.setItem("theme", theme) } catch {}
  }, [theme]);
  const toast = useCallback((msg) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);
  return (
    <Ctx.Provider value={{ hi,t,toggle,scans,save,clear,ready,theme, setTheme, toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className="rounded-xl bg-green-800 px-4 py-2 text-sm text-white shadow-lg">{t.msg}</div>)}
      </div>
    </Ctx.Provider>
  );
}