"use client";
import {inconclusive} from "../../lib/reliability.mjs";
import HeatmapTabs from "./HeatmapTabs";
import Care from "./Care";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useApp} from "../common/Providers";
import AppShell from "../layout/AppShell";
import {Card,H1,btn} from "../common/ui";
export default function Report(){
  const id=useSearchParams().get("id")
  const {t,scans,ready}=useApp()
  const p=scans.find(s=>s.id===id)
  if(!p)return <AppShell>{ready?t("Report unavailable in this browser.","इस ब्राउज़र में रिपोर्ट उपलब्ध नहीं है।"):"…"} <Link href="/detect" className={btn}>{t("New scan","नई जाँच")}</Link></AppShell>
  const uncertain=inconclusive(p)
  return <AppShell>
    <H1>{t("Detection result","जाँच का परिणाम")}</H1>
    {uncertain&&<p role="alert" className="mb-4 rounded-xl bg-amber-100 p-4 text-amber-950">{t("Inconclusive scan. The match below is tentative. Retake the photo before using this result.","नतीजा अनिश्चित है। नीचे केवल संभावित पहचान है। इस नतीजे के उपयोग से पहले दोबारा फ़ोटो लें।")}</p>}
    {p.cropMismatch&&<p role="alert" className="mb-4 rounded-xl bg-amber-100 p-4 text-amber-950">{t("The predicted crop differs from your selection. Disregard this diagnosis and check with a local expert.","अनुमानित फसल आपके चयन से अलग है। इस पहचान पर भरोसा न करें और स्थानीय विशेषज्ञ से जाँच कराएँ।")}</p>}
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
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <h2 className="text-xl font-semibold">{p.crop} · {p.disease}</h2>
        <p className="mt-4 text-sm">MobileNetV3-Small · 160 × 160 RGB</p>
        {p.engine&&<p className="text-sm">{p.engine==="api"?t("Analyzed by FastAPI","FastAPI से जाँच हुई"):t("Analyzed in this browser","इस ब्राउज़र में जाँच हुई")}</p>}</Card>
      <div className="space-y-4"><Card>
        <h3 className="font-semibold">{uncertain?t("Tentative match","संभावित पहचान"):t("Prediction","अनुमान")}</h3>
        <p className="mt-3">{t("Model score","मॉडल स्कोर")} · {p.confidence}%</p>
        <div className="mt-1 h-3 rounded-full bg-green-100"><div className="h-3 rounded-full bg-green-700" style={{width:p.confidence+"%"}}/></div>
        {p.score<.75&&<p className="mt-3 font-bold">{t("Uncertain result. Retake the photo.","पहचान अनिश्चित है। फिर से फ़ोटो लें।")}</p>}
        {[4,23,24].includes(p.index)&&<p>{t("Training included only healthy examples for this crop.","इस फसल के केवल स्वस्थ पत्ते प्रशिक्षण में थे।")}</p>}
        {[15,25].includes(p.index)&&<p>{t("Training included no healthy examples for this crop.","प्रशिक्षण में इस फसल के स्वस्थ पत्ते नहीं थे।")}</p>}
      </Card>
      {[[t("Possible cause","संभावित कारण"),p.cause],[t("Signs to check","लक्षण और स्पष्टीकरण"),p.signs],[t("Care suggestions","उपचार संबंधी सुझाव"),<Care key="care" scan={p}/>]].map(([title,text])=><Card key={title}><h3 className="font-semibold">{title}</h3><div>{text}</div></Card>)}
      <p>{t("These are typical signs of the predicted condition. If the crop is wrong, disregard this result. Confirm with a crop expert before treatment.","ये संभावित रोग के सामान्य लक्षण हैं। फसल गलत हो तो परिणाम न मानें। उपचार से पहले कृषि विशेषज्ञ से पुष्टि कराएँ।")}</p>
      <Link href="/detect" className={btn}>{t("Analyze another image","दूसरी फ़ोटो जाँचें")}</Link></div>
    </div>
  </AppShell>
}
