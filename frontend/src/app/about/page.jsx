"use client";
import {useEffect,useState} from "react";
import {useApp} from "../../components/common/Providers";
import {Card,H1} from "../../components/common/ui";
import AppShell from "../../components/layout/AppShell";
const team = [["Jayendra Singh", "Data Engineer & Research Lead"], ["Shaurya Jain", "AI/ML Engineer"], ["Avni Tyagi", "Backend Developer & Deployment Lead"], ["Darshika Tyagi", "Frontend Developer & Deployment Lead"]];
export default function About(){
 const {t}=useApp()
 const [info,setInfo]=useState(null)
 useEffect(()=>{
  const ctrl=new AbortController()
  fetch("https://agridetect35-api.onrender.com/api/health",{signal:ctrl.signal,credentials:"omit"})
    .then(r=>r.ok?r.json():null).then(data=>{if(data?.ready)setInfo(data)})
    .catch(()=>{})
  return ()=>ctrl.abort()
 },[])
 return <div className="mx-auto max-w-5xl space-y-4 px-4 py-10"><H1>{t("About AgriDetect AI","AgriDetect AI के बारे में")}</H1>
 <Card>{t("A bilingual guide to 14 crops using MobileNetV3-Small. The model correctly classified 17,333 of 17,572 validation images. Performance on farms may differ.","MobileNetV3-Small पर आधारित 14 फसलों की द्विभाषी मार्गदर्शिका। मॉडल ने 17,572 सत्यापन चित्रों में 17,333 सही पहचाने। खेत में परिणाम अलग हो सकते हैं।")}</Card>
 <Card><h2 className="font-semibold">{t("Model information","मॉडल की जानकारी")}</h2>
 <p>{info?info.model+" · "+info.classes.length+" "+t("categories","श्रेणियाँ"):"MobileNetV3-Small"}</p>
 <a className="underline" href="https://agridetect35-api.onrender.com/docs">{t("FastAPI documentation","FastAPI का विवरण")}</a></Card>
 <h2 className="font-semibold">{t("Team","टीम")} · RG35</h2><Card>{team.map(([name])=><p key={name}>{name}</p>)}</Card></div>
}