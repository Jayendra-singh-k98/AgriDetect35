"use client";
import {useApp} from "../../components/common/Providers";
import {distribution} from "../../data/guide";
import { useState } from "react";
import { Activity, Gauge, Bug, Sprout } from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import { Card, H1, Stat, input } from "../../components/common/ui";
import { BarSimple, DonutChart, LineSimple } from "../../components/charts/Charts";
export default function Analytics() {
  const [days, setDays] = useState(30);
  const {scans,t,hi}=useApp()
  const dates=Array.from({length:days},(_,i)=>{const d=new Date();d.setDate(d.getDate()-days+1+i);return d})
  const rows=scans.filter(p=>dates.some(d=>d.toDateString()===new Date(p.date).toDateString()))
  const act=dates.map(d=>({name:d.toLocaleDateString(hi?"hi-IN":"en-IN",{day:"numeric",month:"short"}),value:rows.filter(p=>new Date(p.date).toDateString()===d.toDateString()).length}))
  const usable=rows.filter(p=>!p.uncertain)
  const cropDist=distribution(usable,"crop"), diseaseDist=distribution(usable,"disease")
  const confidenceDist=distribution(rows.map(p=>({band:p.score<.75?"<75%":p.score<.9?"75–90%":"≥90%"})),"band")
  return (
    <AppShell>
      <H1>{t("Analytics","आँकड़े")}</H1>
      <p className="mb-3">{t("Inconclusive scans excluded from crop and disease totals","फसल और रोग के आँकड़ों से हटाई गई अनिश्चित जाँचें")} · {rows.length-usable.length}</p>
      <select className={`${input} mb-4 max-w-xs`} aria-label={t("Date range","समय सीमा")} value={days} onChange={(e) => setDays(+e.target.value)}><option value={7}>{t("Last 7 days","पिछले 7 दिन")}</option><option value={14}>{t("Last 14 days","पिछले 14 दिन")}</option><option value={30}>{t("Last 30 days","पिछले 30 दिन")}</option></select>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Activity} label={t("Analyses","जाँच")} value={act.reduce((a, b) => a + b.value, 0)} /><Stat icon={Bug} label={t("Disease types","रोगों के प्रकार")} value={distribution(usable.filter(p=>!p.healthy),"disease").length} /><Stat icon={Sprout} label={t("Crops","फसलें")} value={cropDist.length} /><Stat icon={Gauge} label={t("Avg confidence","औसत स्कोर")} value={rows.length?Math.round(rows.reduce((a,b)=>a+b.confidence,0)/rows.length)+"%":"—"} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><h2 className="font-semibold">{t("Disease distribution","रोगों का वितरण")}</h2><DonutChart data={diseaseDist} /></Card>
        <Card><h2 className="font-semibold">{t("Crop distribution","फसलों का वितरण")}</h2><BarSimple data={cropDist} /></Card>
        <Card><h2 className="font-semibold">{t("Prediction activity","दैनिक जाँच")}</h2><LineSimple data={act} /></Card>
        <Card><h2 className="font-semibold">{t("Confidence distribution","स्कोर का वितरण")}</h2><BarSimple data={confidenceDist} /></Card>
      </div>
    </AppShell>
  );
}