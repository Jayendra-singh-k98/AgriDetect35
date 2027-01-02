"use client";
import {inconclusive} from "../../lib/reliability.mjs";
import HeatmapTabs from "./HeatmapTabs";
import Care from "./Care";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useApp} from "../common/Providers";
import AppShell from "../layout/AppShell";
import {Printer} from "lucide-react";
import example from "../../data/example.json";
import {describe,crops} from "../../data/guide";
import {Card,H1,btn,btn2} from "../common/ui";
export default function Report(){
  const id=useSearchParams().get("id")
  const {t,scans,ready,hi}=useApp()
  const p=id==="example"?describe(example,hi):scans.find(s=>s.id===id)
  if(!p)return <AppShell>
    <H1>{t("Leaf health report","पत्ती की जाँच रिपोर्ट")}</H1>
    {ready&&<Card><p>{t("Open History in the browser and on the site where you scanned your leaf. Saved reports stay on that device.","जिस ब्राउज़र और साइट पर जाँच की थी, वहीं इतिहास खोलें। रिपोर्ट उसी उपकरण पर रहती हैं।")}</p>
      <div className="mt-4 flex flex-wrap gap-3"><Link href="/history" className={btn}>{t("View history","इतिहास देखें")}</Link>
      <Link href="/results/report/?id=example" className={btn2}>{t("See a full example report","पूरी उदाहरण रिपोर्ट देखें")}</Link></div></Card>}
  </AppShell>
  const uncertain=inconclusive(p)
  const selected=crops.find(c=>c[1]===p.expected)
  const when=p.sample?"PlantVillage":new Date(p.date).toLocaleString(hi?"hi-IN":"en-IN",{dateStyle:"medium",timeStyle:"short"})
  return <AppShell>
    <H1 badge={<button className={btn2+" ml-auto print:hidden"} onClick={()=>window.print()}><Printer size={17}/>{t("Print / Save PDF","प्रिंट / PDF सहेजें")}</button>}>
      <span className="hidden print:inline">AgriDetect AI · </span>{t("Leaf health report","पत्ती की जाँच रिपोर्ट")}
    </H1>
    {p.sample&&<p className="mb-4 rounded-xl bg-sky-50 p-4 text-sky-950">{t("Example report from a PlantVillage validation photo. This scan is separate from your history.","प्लांटविलेज की सत्यापन फ़ोटो से बनी उदाहरण रिपोर्ट। यह जाँच आपके इतिहास में नहीं जुड़ती।")}</p>}
    <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold underline print:hidden">
      <a href="#symptoms">{t("Cause and symptoms","कारण और लक्षण")}</a>
      <a href="#visual">{t("Visual explanation","दृश्य स्पष्टीकरण")}</a>
      <a href="#care">{t("Treatment and prevention","उपचार और रोकथाम")}</a>
      <a href="#reliability">{t("Reliability warnings","भरोसे की चेतावनियाँ")}</a>
    </div>
    {uncertain&&<p role="alert" className="mb-4 rounded-xl bg-amber-100 p-4 text-amber-950">{t("Inconclusive scan. The match below is tentative. Retake the photo before using this result.","नतीजा अनिश्चित है। नीचे केवल संभावित पहचान है। इस नतीजे के उपयोग से पहले दोबारा फ़ोटो लें।")}</p>}
    {p.cropMismatch&&<p role="alert" className="mb-4 rounded-xl bg-amber-100 p-4 text-amber-950">{t("The predicted crop differs from your selection. Disregard this diagnosis and check with a local expert.","अनुमानित फसल आपके चयन से अलग है। इस पहचान पर भरोसा न करें और स्थानीय विशेषज्ञ से जाँच कराएँ।")}</p>}
    <Card className="mb-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <dl className="flex flex-wrap gap-5">
            <div><dt className="text-sm">{t("Crop","फसल")}</dt><dd className="text-2xl font-bold">{p.crop}</dd></div>
            <div><dt className="text-sm">{uncertain?t("Tentative match","संभावित पहचान"):t("Predicted disease","अनुमानित रोग")}</dt><dd className="text-2xl font-bold">{p.disease}</dd></div>
          </dl>
          {selected&&p.cropMismatch&&<p className="mt-1 text-sm">{t("Selected crop","चुनी गई फसल")} · {selected[hi?2:1]}</p>}
        </div>
        <div className="min-w-36">
          <p className="text-sm">{t("Confidence · model score","विश्वास स्तर · मॉडल स्कोर")}</p>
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
    <section id="symptoms" className="mb-5 grid scroll-mt-24 gap-4 sm:grid-cols-2">
      <Card><h2 className="mb-2 text-lg font-semibold">{t("Possible cause","संभावित कारण")}</h2><p>{p.cause}</p></Card>
      <Card><h2 className="mb-2 text-lg font-semibold">{t("Symptoms and explanation","लक्षण और स्पष्टीकरण")}</h2>
        <p>{p.signs}</p>
        <p className="mt-2 text-sm">{p.healthy?t("The model can miss other conditions.","अन्य रोगों की पहचान छूट सकती है।"):t("Compare these typical signs with your plant. The model has not verified each symptom.","इन सामान्य लक्षणों को अपने पौधे से मिलाएँ। मॉडल ने हर लक्षण की पुष्टि नहीं की है।")}</p>
      </Card>
    </section>
    <section id="visual" className="scroll-mt-24"><Card className="mb-5"><HeatmapTabs scan={p}/></Card></section>
    <Card className="mb-5"><Care scan={p}/>
      <Link className="mt-4 inline-block font-semibold underline print:hidden" href="/explainability/#treatments">{t("Browse the treatment guide for confirmed conditions","पुष्ट रोगों के लिए उपचार मार्गदर्शिका देखें")}</Link>
    </Card>
    <Card className="mb-5">
      <h2 id="reliability" className="scroll-mt-24 text-lg font-semibold">{t("Prediction reliability warnings","अनुमान की विश्वसनीयता से जुड़ी चेतावनियाँ")}</h2>
      <p className="mt-2">{t("Even a high model score can be wrong. Confirm the crop and symptoms with a local expert before treatment.","अधिक स्कोर पर भी अनुमान गलत हो सकता है। उपचार से पहले स्थानीय विशेषज्ञ से फसल और लक्षणों की पुष्टि कराएँ।")}</p>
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
    <div className="mt-6 flex flex-wrap gap-3 print:hidden">
      <Link href="/detect" className={btn}>{t("Analyze another leaf","दूसरे पत्ते की जाँच करें")}</Link>
      <Link href="/history" className={btn2}>{t("View history","इतिहास देखें")}</Link>
    </div>
  </AppShell>
}
