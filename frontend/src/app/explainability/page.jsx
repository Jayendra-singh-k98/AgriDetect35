"use client";
import {useApp} from "../../components/common/Providers";
import {Card,H1} from "../../components/common/ui";
import AppShell from "../../components/layout/AppShell";
import {crops,guide} from "../../data/guide"
export default function Explain(){
 const {t,hi}=useApp()
 return <AppShell><H1>{t("How it works","पहचान समझें")}</H1>
 <Card><p>{t("MobileNetV3 compares your leaf with 38 crop and condition categories. A high score can still be wrong. Compare the suggested signs with the actual plant.","MobileNetV3 पत्ते की तुलना फसल और रोग की 38 श्रेणियों से करता है। अधिक स्कोर भी गलत हो सकता है। बताए गए लक्षण पौधे से मिलाएँ।")}</p></Card>
 <h2 className="my-5 font-semibold">{t("Conditions by crop","फसल के अनुसार स्थितियाँ")}</h2>
 {crops.map(([emoji,en,h,a,b])=><details key={en} className="mb-2 rounded-xl border border-green-300 p-3"><summary className="cursor-pointer">{emoji} {t(en,h)}</summary>
 {guide.slice(a,b+1).map(g=><p className="mt-2" key={g[0]}><b>{g[+hi]}</b> · {g[3+Number(hi)]}</p>)}</details>)}
 </AppShell>
}