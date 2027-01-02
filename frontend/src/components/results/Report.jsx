"use client";
import {inconclusive} from "../../lib/reliability.mjs";
import HeatmapTabs from "./HeatmapTabs";
import Care from "./Care";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useApp} from "../common/Providers";
import AppShell from "../layout/AppShell";
import {Printer} from "lucide-react";
import {crops} from "../../data/guide";
import {Card,H1,btn,btn2} from "../common/ui";
export default function Report(){
  const id=useSearchParams().get("id")
  const {t,scans,ready,hi}=useApp()
  const p=scans.find(s=>s.id===id)
  if(!p)return <AppShell>{ready?t("Report unavailable in this browser.","इस ब्राउज़र में रिपोर्ट उपलब्ध नहीं है।"):"…"} <Link href="/detect" className={btn}>{t("New scan","नई जाँच")}</Link></AppShell>
  const uncertain=inconclusive(p)
  const selected=crops.find(c=>c[1]===p.expected)
  const when=new Date(p.date).toLocaleString(hi?"hi-IN":"en-IN",{dateStyle:"medium",timeStyle:"short"})
  return <AppShell>
    <H1 badge={<button className={btn2+" ml-auto print:hidden"} onClick={()=>window.print()}><Printer size={17}/>{t("Print / Save PDF","प्रिंट / PDF सहेजें")}</button>}>
      <span className="hidden print:inline">AgriDetect AI · </span>{t("Leaf health report","पत्ती की जाँच रिपोर्ट")}
    </H1>
    {uncertain&&<p role="alert" className="mb-4 rounded-xl bg-amber-100 p-4 text-amber-950">{t("Inconclusive scan. The match below is tentative. Retake the photo before using this result.","नतीजा अनिश्चित है। नीचे केवल संभावित पहचान है। इस नतीजे के उपयोग से पहले दोबारा फ़ोटो लें।")}</p>}
    {p.cropMismatch&&<p role="alert" className="mb-4 rounded-xl bg-amber-100 p-4 text-amber-950">{t("The predicted crop differs from your selection. Disregard this diagnosis and check with a local expert.","अनुमानित फसल आपके चयन से अलग है। इस पहचान पर भरोसा न करें और स्थानीय विशेषज्ञ से जाँच कराएँ।")}</p>}
    <Card className="mb-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">{uncertain?t("Tentative match","संभावित पहचान"):t("Model prediction","मॉडल का अनुमान")}</p>
          <h2 className="mt-1 text-2xl font-bold">{p.crop} · {p.disease}</h2>
          {selected&&<p className="mt-1 text-sm">{t("Selected crop","चुनी गई फसल")} · {selected[hi?2:1]}</p>}
        </div>
        <div className="min-w-36">
          <p className="text-sm">{t("Model score","मॉडल स्कोर")}</p>
          <strong className="text-2xl tabular-nums">{p.confidence}%</strong>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-green-100">
            <div className={uncertain?"h-full bg-amber-500":"h-full bg-green-700"} style={{width:p.confidence+"%"}}/>
          </div>
        </div>
      </div>
      {p.score<.75&&<p>{t("The model score is below 75%.","मॉडल का स्कोर 75% से कम है।")}</p>}
      {[4,23,24].includes(p.index)&&<p>{t("Only healthy examples were available for this crop.","इस फसल के केवल स्वस्थ नमूने उपलब्ध थे।")}</p>}
      {[15,25].includes(p.index)&&<p>{t("No healthy examples were available for this crop.","इस फसल का कोई स्वस्थ नमूना उपलब्ध नहीं था।")}</p>}
      <p className="mt-4 border-t border-green-200 pt-3 text-sm">{when} · MobileNetV3-Small · 160 × 160 {p.engine&&<>· {p.engine==="api"?t("Local FastAPI","स्थानीय FastAPI"):t("On this device","इसी उपकरण पर")}</>}</p>
    </Card>
    <Card className="mb-5"><HeatmapTabs scan={p}/></Card>
    <Card className="mb-5">
      <h2 className="text-lg font-semibold">{t("Reliability checks","भरोसे की जाँच")}</h2>
      {p.lightChanged===undefined?<p>{t("Scan again to run the new checks.","नई जाँच के लिए फिर फ़ोटो लें।")}</p>:<>
        <ul className="my-3 grid gap-3 sm:grid-cols-3">
          {[[t("Background replacement","पृष्ठभूमि बदलने पर"),p.backgroundChanged],
            [t("Brightness ±30%","रोशनी ±30%"),p.lightChanged],
            [t("Covered edges","किनारे ढकने पर"),p.edgeChanged]].map(([label,value])=>
            <li className="rounded-xl border p-3" key={label}><strong>{label}</strong>
              <p>{value==null?t("Leaf could not be isolated","पत्ता अलग नहीं हो पाया"):value?t("Match changed","पहचान बदली"):t("Same match","पहचान वही रही")}</p></li>)}
        </ul>
        <p>{p.careAgrees?t("The management model agrees with this category.","प्रबंधन मॉडल भी इसी श्रेणी का संकेत देता है।"):t("The management category is uncertain. Check with a crop expert.","प्रबंधन श्रेणी अनिश्चित है। कृषि विशेषज्ञ से जाँच कराएँ।")}</p>
      </>}
    </Card>
    <section className="report-details grid items-start gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        {[[t("Possible cause","संभावित कारण"),p.cause],[t("Signs to check","लक्षण और स्पष्टीकरण"),p.signs]].map(([title,text])=>
          <Card key={title}><h3 className="mb-2 font-semibold">{title}</h3><p>{text}</p></Card>)}
        <p className="text-sm">{t("These are typical signs. Compare them with your plant and confirm with a crop expert before treatment.","ये सामान्य लक्षण हैं। पौधे से मिलान करें और उपचार से पहले कृषि विशेषज्ञ से पुष्टि कराएँ।")}</p>
      </div>
      <Card><h3 className="font-semibold">{t("Care suggestions","उपचार संबंधी सुझाव")}</h3><Care scan={p}/></Card>
    </section>
    <div className="mt-6 flex flex-wrap gap-3 print:hidden">
      <Link href="/detect" className={btn}>{t("Analyze another leaf","दूसरे पत्ते की जाँच करें")}</Link>
      <Link href="/history" className={btn2}>{t("View history","इतिहास देखें")}</Link>
    </div>
  </AppShell>
}
