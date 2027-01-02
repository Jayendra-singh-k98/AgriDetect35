"use client";
import {useApp} from "../../components/common/Providers";
import {Card,H1} from "../../components/common/ui";
import AppShell from "../../components/layout/AppShell";
import {crops,guide} from "../../data/guide"
export default function Explain(){
 const {t,hi}=useApp()
 return <AppShell><H1>{t("How it works","पहचान समझें")}</H1>
 <Card className="mb-4"><h2 className="font-semibold">Grad-CAM</h2>
 <p>{t("Each new report compares your photo, a heatmap and an overlay. Grad-CAM uses the predicted class’s gradients at the last feature layer. Red shows stronger positive influence within that image. A second scan hides the edges to check if the prediction changes. Neither test proves a disease is present.","हर नई रिपोर्ट में फ़ोटो, रंगीन नक्शा और दोनों एक साथ दिखते हैं। ग्रैड-कैम अंतिम फ़ीचर परत में अनुमानित वर्ग के ग्रेडिएंट का उपयोग करता है। लाल रंग अधिक सकारात्मक असर दिखाता है। दूसरी जाँच में किनारे छिपाकर अनुमान की तुलना होती है। कोई भी जाँच रोग की पुष्टि नहीं करती।")}</p></Card>
 <Card><p>{t("MobileNetV3 compares your leaf with 38 crop and condition categories. A high score can still be wrong. Compare the suggested signs with the actual plant.","MobileNetV3 पत्ते की तुलना फसल और रोग की 38 श्रेणियों से करता है। अधिक स्कोर भी गलत हो सकता है। बताए गए लक्षण पौधे से मिलाएँ।")}</p></Card>
 <h2 className="my-5 font-semibold">{t("Conditions by crop","फसल के अनुसार स्थितियाँ")}</h2>
 {crops.map(([emoji,en,h,a,b])=><details key={en} className="mb-2 rounded-xl border border-green-300 p-3"><summary className="cursor-pointer">{emoji} {t(en,h)}</summary>
 {guide.slice(a,b+1).map(g=><p className="mt-2" key={g[0]}><b>{g[+hi]}</b> · {g[3+Number(hi)]}</p>)}</details>)}
 </AppShell>
}