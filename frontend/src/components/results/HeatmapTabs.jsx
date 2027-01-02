"use client";
import {useEffect,useRef} from "react";
import {useApp} from "../common/Providers";

function MapLayer({grid}) {
  const ref=useRef(null)
  useEffect(()=>{
    const ctx=ref.current.getContext("2d")
    const colors=[[30,41,110],[13,148,173],[251,213,70],[220,38,38]]
    grid.forEach((row,y)=>row.forEach((value,x)=>{
      const pos=Math.max(0,Math.min(1,value))*3
      const i=Math.min(2,Math.floor(pos))
      const rgb=colors[i].map((v,c)=>Math.round(v+(colors[i+1][c]-v)*(pos-i)))
      ctx.fillStyle="rgb("+rgb.join(",")+")"
      ctx.fillRect(x,y,1,1)
    }))
  },[grid])
  return <canvas aria-hidden="true" width={5} height={5} ref={ref} className="absolute inset-0 h-full w-full"/>
}

export default function HeatmapTabs({scan}) {
  const {t}=useApp()
  const {gradcam,thumb,crop,edgeChanged}=scan
  const valid=gradcam?.length===5 && gradcam.every(row=>row.length===5&&row.every(Number.isFinite)) && Math.max(...gradcam.flat())>0
  const points=scan.cropMismatch||!Array.isArray(scan.focusPoints)?[]:scan.focusPoints
  const band=k=>k<2?0:k===2?1:2
  const zone=points.length?band(Math.floor(points[0].y*5))*3+band(Math.floor(points[0].x*5)):0
  const location=t(["upper left","upper centre","upper right","middle left","centre","middle right","lower left","lower centre","lower right"],["ऊपर बाएँ","ऊपर बीच में","ऊपर दाएँ","बीच में बाएँ","बीच में","बीच में दाएँ","नीचे बाएँ","नीचे बीच में","नीचे दाएँ"])[zone]
  const labels=[t("Original","मूल फ़ोटो"),t("Grad-CAM","ग्रैड-कैम"),t("Focus dots","प्रभाव के बिंदु")]
  return <section className="space-y-4">
    <h2 className="text-xl font-semibold">{t("Visual explanation · Grad-CAM","दृश्य स्पष्टीकरण · ग्रैड-कैम")}</h2>
    <div className="grid gap-4 sm:grid-cols-3">
      {labels.slice(0,valid?3:1).map((label,i)=><figure key={label}>
        <div className="relative overflow-hidden rounded-xl">
          <img src={thumb} alt={i===0?crop:i===2?labels[2]:""} className={"block w-full "+(i===1?"invisible":"")}/>
          {i===1&&<MapLayer grid={gradcam}/>}
          {i===2&&points.map(({x,y},k)=><svg key={k} aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            style={{left:x*100+"%",top:y*100+"%",width:k===0?"clamp(8px,5%,17px)":"clamp(6px,3.6%,12px)"}}>
            <circle cx="10" cy="10" r="9" fill="#101820" opacity=".8"/>
            <circle cx="10" cy="10" r="7" stroke="#fff" strokeWidth="2" fill={k===0?"#e11d48":"#f59e0b"}/>
          </svg>)}
        </div>
        <figcaption className="mt-2 text-center font-medium">{label}{i===2&&<span className="ml-2 inline-block rounded-full bg-green-100 px-2 text-sm font-bold text-green-950">{points.length}</span>}</figcaption>
      </figure>)}
    </div>
    {valid ? <>
      {points.length>0?<p className="font-medium">{t("Red dot · highest ranked patch","लाल बिंदु · सबसे अधिक अंक वाला हिस्सा")} · {location}</p>:
        <p>{scan.cropMismatch?t("No dots shown because the crop does not match.","फसल अलग है, इसलिए बिंदु नहीं दिखाए गए हैं।"):scan.focusPoints?t("No tested leaf patch clearly supported the prediction. Retake the photo.","जाँच में पत्ते का कोई स्पष्ट प्रभावशाली हिस्सा नहीं मिला। दोबारा फ़ोटो लें।"):t("This older scan has no dot data. Scan the leaf again.","पुरानी जाँच में बिंदुओं का डेटा नहीं है। फिर से जाँचें।")}</p>}
      <div className="flex items-center gap-3 text-sm">
        {t("Less influence","कम असर")}<span className="h-3 flex-1 rounded-full" style={{background:"linear-gradient(90deg,#1e296e,#0d94ad,#fbd546,#dc2626)"}}/>{t("More influence","अधिक असर")}
      </div>
      <p>{t("The middle image shows Grad-CAM. Each dot marks the centre of a small patch where covering the leaf weakened the model’s prediction. Amber dots show other influential patches. A region can have up to five dots, with up to 15 per image. Dots can fall on healthy tissue and cannot confirm disease spots.","बीच में ग्रैड-कैम है। बिंदु उस छोटे हिस्से का केंद्र दिखाता है जिसे ढकने पर अनुमान कमज़ोर हुआ। पीले बिंदु अन्य असरदार हिस्से दिखाते हैं। एक हिस्से में अधिकतम 5 और पूरी फ़ोटो में अधिकतम 15 बिंदु दिख सकते हैं। बिंदु स्वस्थ हिस्से पर भी हो सकते हैं और रोग की पुष्टि नहीं करते।")}</p>
    </> : <p>{t("No usable heatmap for this scan. Try a new photo.","इस जाँच का उपयोगी नक्शा उपलब्ध नहीं है। नई फ़ोटो लें।")}</p>}
    {typeof edgeChanged==="boolean"&&<p role="status" className={edgeChanged?"rounded-xl bg-amber-100 p-3 text-amber-950":"text-sm"}>
      {edgeChanged?t("The prediction changed when we covered the outer 10% on each side. Retake with the whole leaf centered before acting.","चारों ओर से 10% किनारा छिपाने पर अनुमान बदल गया। कोई कदम उठाने से पहले पूरा पत्ता बीच में रखकर फिर फ़ोटो लें।"):t("Covering the outer 10% on each side kept the same prediction. The model may still be wrong.","चारों ओर से 10% किनारा छिपाने पर भी अनुमान वही रहा। फिर भी अनुमान गलत हो सकता है।")}
    </p>}
  </section>
}
