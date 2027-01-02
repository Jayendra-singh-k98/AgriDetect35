"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { Card, btn, btn2 } from "../common/ui";
import { useApp } from "../common/Providers";
import { validateImage } from "../../lib/utils";
import {analyzeLeaf} from "../../lib/predict";
import {crops} from "../../data/guide";
export default function Uploader() {
  const [img, setImg] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState(false);
  const ref = useRef(null);
  const router = useRouter();
  const [file,setFile]=useState(null);
  const [expected,setExpected]=useState("")
  const camera=useRef(null);
  const { t,hi,save } = useApp();
  const take = (f) => {
    if (!f) return;
    setExpected("")
    const err = validateImage(f);
    setError(err?t(err,"5 MB तक की JPG या PNG फ़ोटो चुनें।"):"");
    if (err) return;
    const r = new FileReader();
    r.onload = () => {setImg(r.result);setFile(f)};
    r.readAsDataURL(f);
  };
  const analyze = async () => {
    setLoading(true)
    setError("")
    try {
      const record=await analyzeLeaf(file,img,expected)
      const crop=crops.find(c=>c[1]===expected)
      save({...record,expected,cropMismatch:record.cropMismatch||Boolean(crop && (record.index<crop[3]||record.index>crop[4]))})
      router.push("/results/report/?id="+record.id)
    } catch(e){
      setError(e.message==="unsupported"?t("This photo looks different from the supported leaf examples. Try one clear leaf on plain paper. No diagnosis was saved.","यह फ़ोटो समर्थित पत्तियों के नमूनों से अलग है। सादे कागज़ पर एक पत्ते की स्पष्ट फ़ोटो लें। कोई पहचान सहेजी नहीं गई।"):e.message==="contrast"?t("Too little detail. Retake a clear photo of one leaf.","पत्ता साफ़ नहीं दिख रहा है। एक पत्ते की स्पष्ट फ़ोटो दोबारा लें।"):e.message==="size"?t("Choose a photo below 25 megapixels.","25 मेगापिक्सेल से छोटी फ़ोटो चुनें।"):t("Scan failed. Check your connection and try another clear photo.","जाँच विफल रही। कनेक्शन जाँचकर दूसरी साफ़ फ़ोटो चुनें।"))
      setLoading(false)
    }
  };
  return (
    <div className="space-y-6">
      <Card>
        {img ? (
          <div className="space-y-4">
            <img src={img} alt={t("Selected leaf","चुना हुआ पत्ता")} className="mx-auto max-h-80 rounded-xl" />
            <label className="block text-center">{t("Which crop is this? (optional)","यह कौन सी फसल है? (वैकल्पिक)")}
              <select disabled={loading} className="ml-2 rounded-lg border bg-white p-2 text-green-950" value={expected} onChange={e=>setExpected(e.target.value)}>
                <option value="">{t("Unknown","पता नहीं")}</option>
                {crops.map(c=><option key={c[1]} value={c[1]}>{c[0]} {c[hi?2:1]}</option>)}
                <option value="other">{t("Crop not listed","फसल सूची में नहीं है")}</option>
              </select>
            </label>
            {expected==="other"&&<p role="alert" className="text-center">{t("This crop is unsupported. Please consult a local crop expert.","यह फसल समर्थित नहीं है। स्थानीय कृषि विशेषज्ञ से सलाह लें।")}</p>}
            <div className="flex flex-wrap justify-center gap-3">
              <button className={btn} disabled={loading||expected==="other"} onClick={analyze}>{loading && <Loader2 className="animate-spin" size={18} />}{loading?t("Analyzing…","जाँच जारी है…"):t("Analyze image","जाँच शुरू करें")}</button>
              <button className={btn2} disabled={loading} onClick={() => ref.current.click()}><RefreshCw size={16} />{t("Replace image","फ़ोटो बदलें")}</button>
              <button className={btn2} disabled={loading} onClick={() => setImg(null)}><Trash2 size={16} />{t("Remove image","हटाएँ")}</button>
            </div>
          </div>
        ) : (
          <div role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && ref.current.click()} onClick={() => ref.current.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center ${drag ? "border-green-600 bg-green-50 dark:bg-green-900" : "border-green-300"}`}>
            <UploadCloud className="mx-auto text-green-700" size={44} />
            <p className="mt-2 font-semibold text-green-900 dark:text-green-50">{t("Drag a leaf image here, or click to browse","पत्ते की फ़ोटो यहाँ डालें या चुनने के लिए दबाएँ")}</p>
            <p className="text-sm text-green-700 dark:text-green-300">{t("JPG or PNG up to 5 MB. Use one well-lit leaf on a plain background.","5 MB तक की JPG या PNG फ़ोटो। सादी पृष्ठभूमि पर अच्छी रोशनी में एक पत्ता दिखाएँ।")}</p>
          </div>
        )}
        <input ref={ref} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="hidden" onChange={(e) => { take(e.target.files[0]); e.target.value = ""; }} />
        {!img && <div className="mt-4 text-center"><button className={btn} onClick={()=>camera.current.click()}>{t("Take a photo","फ़ोटो खींचें")}</button>
        <input ref={camera} hidden type="file" capture="environment" accept="image/*" onChange={e=>{take(e.target.files[0]);e.target.value=""}} /></div>}
        <p className="mt-4 text-sm text-center">{t("On the public site, your photo stays on this device. The first scan downloads the model.","सार्वजनिक साइट पर आपकी फ़ोटो इसी उपकरण पर रहती है। पहली जाँच में मॉडल डाउनलोड होता है।")}</p>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-red-600">{error}</p>}
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold text-green-900 dark:text-green-50">{t("Supported crops","उपलब्ध फसलें")}</h2>
        <div className="flex flex-wrap gap-3">{crops.map(c=><span key={c[1]}>{c[0]} {c[hi?2:1]}</span>)}</div>
        <p className="mt-4 text-sm">{t("Use only these crops. Other photos can produce misleading results, even with high scores.","केवल इन फसलों के पत्ते चुनें। दूसरी तस्वीरों पर अधिक स्कोर के साथ भी गलत पहचान हो सकती है।")}</p>
      </Card>
    </div>
  );
}
