"use client";
import Link from "next/link";
import {useApp} from "../../components/common/Providers";
import {Card,H1} from "../../components/common/ui";
import AppShell from "../../components/layout/AppShell";
import {useState} from "react"
import Care from "../../components/results/Care"
import {describe,crops,guide} from "../../data/guide"
export default function Explain(){
 const {t,hi}=useApp()
 const [chosen,setChosen]=useState("")
 return <AppShell><H1>{t("How it works","पहचान समझें")}</H1><Link className="mb-5 inline-block rounded-xl border border-green-500 px-4 py-3 font-semibold underline" href="/results/report/?id=example">{t("View full example report · Tomato early blight","पूरी उदाहरण रिपोर्ट देखें · टमाटर का अगेती झुलसा")}</Link>
 <section id="treatments" className="mb-5 scroll-mt-24">
 <Card>
   <h2 className="text-xl font-semibold">{t("Organic and chemical treatment guide","जैविक और रासायनिक उपचार मार्गदर्शिका")}</h2>
   <p className="my-2">{t("For reference only. Choose a confirmed condition to read about care and prevention. This guide is separate from your scan.","केवल जानकारी के लिए। देखभाल और रोकथाम पढ़ने के लिए पुष्ट रोग चुनें। यह मार्गदर्शिका आपकी जाँच से अलग है।")}</p>
   <label className="block font-medium">{t("Crop and condition","फसल और रोग")}
     <select className="my-3 block w-full rounded-lg border border-green-500 bg-white p-3 text-green-950" value={chosen} onChange={e=>setChosen(e.target.value)}>
       <option value="">{t("Select a condition","रोग चुनें")}</option>
       {crops.map(([,en,h,a,b])=>guide.slice(a,b+1).map((g,j)=>g[2]?<option key={a+j} value={a+j}>{t(en,h)} · {g[Number(hi)]}</option>:null))}
     </select>
   </label>
   {chosen!==""&&<Care reference scan={describe({index:Number(chosen),score:0},hi)}/>}
 </Card>
 </section>
 <Card className="mb-4"><h2 className="font-semibold">Grad-CAM</h2>
 <p>{t("Each new report compares your photo, a heatmap and focus dots on the original photo. We cover small patches in the strongest Grad-CAM areas and mark up to five centres per region and 15 in total where the predicted class lost support. Grad-CAM uses the predicted class’s gradients at the last feature layer. Red shows stronger positive influence within that image. A second scan hides the edges to check if the prediction changes. Neither test proves a disease is present.","हर नई रिपोर्ट में फ़ोटो, रंगीन नक्शा और मूल फ़ोटो पर बिंदु दिखते हैं। ग्रैड-कैम के असरदार हिस्सों को ढककर हम प्रति हिस्से में अधिकतम 5 और कुल 15 ऐसे केंद्र दिखाते हैं जहाँ अनुमान कमज़ोर हुआ। ग्रैड-कैम अंतिम फ़ीचर परत में अनुमानित वर्ग के ग्रेडिएंट का उपयोग करता है। लाल रंग अधिक सकारात्मक असर दिखाता है। दूसरी जाँच में किनारे छिपाकर अनुमान की तुलना होती है। कोई भी जाँच रोग की पुष्टि नहीं करती।")}</p></Card>
 <Card><p>{t("MobileNetV3 compares your leaf with 38 crop and condition categories. A high score can still be wrong. Compare the suggested signs with the actual plant.","MobileNetV3 पत्ते की तुलना फसल और रोग की 38 श्रेणियों से करता है। अधिक स्कोर भी गलत हो सकता है। बताए गए लक्षण पौधे से मिलाएँ।")}</p></Card>
 <Card className="mt-4"><h2 className="font-semibold">{t("When to retake a photo","फ़ोटो दोबारा कब लें")}</h2>
 <p>{t("A photo unlike the training examples may be rejected. This check can miss unsupported objects. If the score is below 75%, the crop differs, the heatmap is unavailable or covering the edges changes the match, treat the result as inconclusive. Use one whole leaf in even light on plain paper.","प्रशिक्षण के नमूनों से अलग फ़ोटो अस्वीकार हो सकती है। फिर भी असंबंधित वस्तुएँ छूट सकती हैं। स्कोर 75% से कम हो, फसल अलग हो, नक्शा न मिले या किनारे छिपाने पर नतीजा बदले तो पहचान अनिश्चित मानें। सादे कागज़ पर पूरा पत्ता रखकर समान रोशनी में फ़ोटो लें।")}</p></Card>
 <Card className="mt-4">
 <h2 className="font-semibold">{t("How care suggestions are selected","देखभाल के सुझाव कैसे चुने जाते हैं")}</h2>
 <p>{t("The scanner repeats the prediction with changed lighting, covered edges and a neutral background around the estimated leaf. A second classifier uses the same image features to choose one of 11 management groups. Guidance appears only if both models agree, both scores reach 75% and all checks pass. A score does not measure the chance that a treatment will work.","स्कैनर रोशनी बदलकर, किनारे ढककर और पत्ते के अनुमानित हिस्से के आसपास सादी पृष्ठभूमि लगाकर फिर जाँचता है। दूसरा मॉडल उसी चित्र की विशेषताओं से 11 प्रबंधन समूहों में से एक चुनता है। दोनों मॉडल सहमत हों, दोनों के स्कोर कम से कम 75% हों और सभी जाँच सफल हों तभी सुझाव मिलते हैं। स्कोर से उपचार की सफलता का पता नहीं चलता।")}</p>
 </Card>
 <h2 className="my-5 font-semibold">{t("Conditions by crop","फसल के अनुसार स्थितियाँ")}</h2>
 {crops.map(([emoji,en,h,a,b])=><details key={en} className="mb-2 rounded-xl border border-green-300 p-3"><summary className="cursor-pointer">{emoji} {t(en,h)}</summary>
 {guide.slice(a,b+1).map(g=><p className="mt-2" key={g[0]}><b>{g[+hi]}</b> · {g[3+Number(hi)]}</p>)}</details>)}
 </AppShell>
}