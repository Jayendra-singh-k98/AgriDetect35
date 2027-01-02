"use client";
import {useEffect,useRef} from "react";
import {useApp} from "../common/Providers";

function MapLayer({grid,overlay=false}) {
  const ref=useRef(null)
  useEffect(()=>{
    const ctx=ref.current.getContext("2d")
    const colors=[[30,41,110],[13,148,173],[251,213,70],[220,38,38]]
    grid.forEach((row,y)=>row.forEach((value,x)=>{
      const pos=Math.max(0,Math.min(1,value))*3
      const i=Math.min(2,Math.floor(pos))
      const rgb=colors[i].map((v,c)=>Math.round(v+(colors[i+1][c]-v)*(pos-i)))
      ctx.fillStyle="rgba("+rgb.join(",")+","+(overlay ? .06+.64*value : 1)+")"
      ctx.fillRect(x,y,1,1)
    }))
  },[grid,overlay])
  return <canvas aria-hidden="true" width={5} height={5} ref={ref} className="absolute inset-0 h-full w-full"/>
}

export default function HeatmapTabs({scan}) {
  const {t}=useApp()
  const {gradcam,thumb,crop,edgeChanged}=scan
  const valid=gradcam?.length===5 && gradcam.every(row=>row.length===5&&row.every(Number.isFinite)) && Math.max(...gradcam.flat())>0
  const labels=[t("Original","मूल फ़ोटो"),t("Grad-CAM","ग्रैड-कैम"),t("Overlay","फ़ोटो पर नक्शा")]
  return <section className="space-y-4">
    <h2 className="text-xl font-semibold">{t("What influenced this result?","इस नतीजे पर किस हिस्से का असर पड़ा?")}</h2>
    <div className="grid gap-4 sm:grid-cols-3">
      {labels.slice(0,valid?3:1).map((label,i)=><figure key={label}>
        <div className="relative overflow-hidden rounded-xl">
          <img src={thumb} alt={i===0?crop:""} className={"block w-full "+(i===1?"invisible":"")}/>
          {i>0&&<MapLayer grid={gradcam} overlay={i===2}/>}
        </div>
        <figcaption className="mt-2 text-center font-medium">{label}</figcaption>
      </figure>)}
    </div>
    {valid ? <>
      <div className="flex items-center gap-3 text-sm">
        {t("Less influence","कम असर")}<span className="h-3 flex-1 rounded-full" style={{background:"linear-gradient(90deg,#1e296e,#0d94ad,#fbd546,#dc2626)"}}/>{t("More influence","अधिक असर")}
      </div>
      <p>{t("Red areas supported this prediction most. This coarse 5 × 5 map cannot show exact disease boundaries. If red falls on the background, retake the photo on plain paper.","लाल हिस्सों ने इस अनुमान को सबसे अधिक प्रभावित किया। 5 × 5 के इस मानचित्र से रोग की सटीक सीमा पता नहीं चलती। अगर लाल रंग पृष्ठभूमि पर है तो सादे कागज़ पर पत्ता रखकर फिर फ़ोटो लें।")}</p>
    </> : <p>{t("No usable heatmap for this scan. Try a new photo.","इस जाँच का उपयोगी नक्शा उपलब्ध नहीं है। नई फ़ोटो लें।")}</p>}
    {typeof edgeChanged==="boolean"&&<p role="status" className={edgeChanged?"rounded-xl bg-amber-100 p-3 text-amber-950":"text-sm"}>
      {edgeChanged?t("The prediction changed when we covered the outer 10% on each side. Retake with the whole leaf centered before acting.","चारों ओर से 10% किनारा छिपाने पर अनुमान बदल गया। कोई कदम उठाने से पहले पूरा पत्ता बीच में रखकर फिर फ़ोटो लें।"):t("Covering the outer 10% on each side kept the same prediction. The model may still be wrong.","चारों ओर से 10% किनारा छिपाने पर भी अनुमान वही रहा। फिर भी अनुमान गलत हो सकता है।")}
    </p>}
  </section>
}
