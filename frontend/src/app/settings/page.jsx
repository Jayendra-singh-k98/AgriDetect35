"use client";
import {useApp} from "../../components/common/Providers";
import {Card,H1} from "../../components/common/ui";
import AppShell from "../../components/layout/AppShell";
export default function Settings(){
 const {theme,setTheme,t,toggle}=useApp()
 return <AppShell><H1>{t("Settings","सेटिंग्स")}</H1>
 <Card><label className="flex gap-2"><input type="checkbox" checked={theme==="dark"} onChange={()=>setTheme(theme==="dark"?"light":"dark")}/>{t("Dark theme","डार्क थीम")}</label>
 <button className="my-5 underline" onClick={toggle}>{t("हिन्दी में देखें","Switch to English")}</button>
 <p>{t("Your browser stores up to 50 scans with thumbnails. Clear history on shared devices.","इस ब्राउज़र में अधिकतम 50 जाँच और छोटी तस्वीरें रहती हैं। साझा उपकरण पर इतिहास मिटा दें।")}</p></Card></AppShell>
}