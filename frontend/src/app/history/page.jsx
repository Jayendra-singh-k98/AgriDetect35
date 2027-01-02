"use client";
import {useApp} from "../../components/common/Providers";
import Link from "next/link";
import { useState } from "react";
import AppShell from "../../components/layout/AppShell";
import { Card, H1, LeafArt, input } from "../../components/common/ui";
export default function History() {
  const {scans,t,hi,clear}=useApp()
  return <Records key={String(hi)} {...{scans,t,hi,clear}}/>
}
function Records({scans,t,hi,clear}){
  const crops=[...new Set(scans.map(p=>p.crop))]
  const [q, setQ] = useState("");
  const [crop, setCrop] = useState("");
  const [dis, setDis] = useState("");
  const diseases = [...new Set(scans.map((p) => p.disease))];
  const rows = scans.filter((p) => (!crop || p.crop === crop) && (!dis || p.disease === dis) && `${p.crop} ${p.disease}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <AppShell>
      <H1>{t("Prediction history","जाँच का इतिहास")}</H1><Link className="mb-5 inline-block rounded-xl border border-green-500 px-4 py-3 font-semibold underline" href="/results/report/?id=example">{t("View full example report · Tomato early blight","पूरी उदाहरण रिपोर्ट देखें · टमाटर का अगेती झुलसा")}</Link>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <input className={input} placeholder={t("Search crop or disease","फसल या रोग खोजें")} aria-label={t("Search","खोजें")} value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={input} aria-label={t("Crop filter","फसल फ़िल्टर")} value={crop} onChange={(e) => setCrop(e.target.value)}><option value="">{t("All crops","सभी फसलें")}</option>{crops.map((c) => <option key={c}>{c}</option>)}</select>
        <select className={input} aria-label={t("Disease filter","रोग फ़िल्टर")} value={dis} onChange={(e) => setDis(e.target.value)}><option value="">{t("All diseases","सभी रोग")}</option>{diseases.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <p className="mb-4">{t("Only the last 50 reports are saved in this browser.","इस ब्राउज़र में अंतिम 50 रिपोर्ट रहती हैं।")}</p>
      <Card className="overflow-x-auto">
        {rows.length === 0 ? <p className="py-8 text-center">{t("No predictions match. Clear the filters or analyze a new image.","रिपोर्ट नहीं मिली। फ़िल्टर हटाएँ या नई जाँच करें।")}</p> : (
          <table className="w-full text-left text-sm"><thead><tr className="text-green-700"><th className="p-2">{t("Image","फ़ोटो")}</th><th>{t("Crop","फसल")}</th><th>{t("Disease","रोग")}</th><th>{t("Confidence","मॉडल स्कोर")}</th><th>{t("Date","तारीख")}</th><th /></tr></thead>
            <tbody>{rows.map((p) => <tr key={p.id} className="border-t border-green-100"><td className="p-2"><LeafArt src={p.thumb} className="h-10 w-10 rounded-lg" /></td><td>{p.crop}</td><td>{p.uncertain?t("Inconclusive","अनिश्चित"):p.disease}</td><td>{p.confidence}%</td><td>{new Date(p.date).toLocaleDateString(hi?"hi-IN":"en-IN")}</td><td><Link href={`/results/report/?id=${p.id}`} className="font-medium underline">{t("View details","विवरण देखें")}</Link></td></tr>)}</tbody></table>
        )}
      </Card>
      {!!scans.length&&<button className="mt-4 underline" onClick={()=>{if(confirm(t("Delete all saved scans?","सभी रिपोर्ट मिटाएँ?")))clear()}}>{t("Clear history","इतिहास मिटाएँ")}</button>}
    </AppShell>
  );
}