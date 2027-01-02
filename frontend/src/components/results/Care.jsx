import {useApp} from "../common/Providers"
import {inconclusive} from "../../lib/reliability.mjs"
import options from "../../data/care.json"

export default function Care({scan}) {
  const {t}=useApp()
  if(inconclusive(scan)) return <p>{t("Care plan paused. Centre one leaf on plain paper in even light and scan again. If symptoms spread, contact a local agricultural expert promptly.","देखभाल योजना रोकी गई है। समान रोशनी में सादे कागज़ पर एक पत्ता बीच में रखकर फिर जाँचें। लक्षण फैलें तो तुरंत स्थानीय कृषि विशेषज्ञ से संपर्क करें।")}</p>
  if(scan.healthy)return <p>{scan.care} {t("No spray is suggested for this result.","इस नतीजे पर छिड़काव की सलाह नहीं है।")}</p>
  const entry=options[scan.index]
  if(!entry)return <p>{t("Confirm with a local expert.","स्थानीय विशेषज्ञ से पुष्टि कराएँ।")}</p>
  return <div className="mt-3 space-y-4">
    <div><h4 className="font-semibold">{t("First steps","पहले क्या करें")}</h4>
      <p>{scan.care}</p></div>
    <div className="rounded-xl bg-green-50 p-4 text-green-950 dark:bg-green-900 dark:text-green-50">
      <h4 className="font-semibold">{t("Organic and non-chemical care","जैविक और गैर-रासायनिक देखभाल")}</h4>
      <p>{t(...entry.practice)}</p></div>
    <div><h4 className="font-semibold">{t("Chemical options and limits","रासायनिक विकल्प और सीमाएँ")}</h4>
      <p>{t(...entry.chemical)}</p></div>
    <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{t("Do not spray based on a photo. Confirm the diagnosis and local registration for this crop with a local expert. Follow label precautions and the waiting period before harvest.","सिर्फ़ फ़ोटो के आधार पर छिड़काव न करें। स्थानीय विशेषज्ञ से रोग और इस फसल के लिए दवा के पंजीकरण की पुष्टि कराएँ। लेबल की सावधानियाँ और कटाई से पहले प्रतीक्षा अवधि मानें।")}</p>
    <a className="block break-words underline" href={entry.source} target="_blank" rel="noopener noreferrer">
      {t("Agricultural reference (English)","कृषि संदर्भ (अंग्रेज़ी)")} · {new URL(entry.source).hostname}
    </a>
  </div>
}
