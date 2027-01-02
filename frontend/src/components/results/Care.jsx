import {useApp} from "../common/Providers"
import {inconclusive} from "../../lib/reliability.mjs"
import options from "../../data/care.json"

export default function Care({scan,reference=false}) {
  const {t}=useApp()
  const entry=options[scan.index]
  const paused=!reference&&inconclusive(scan)
  const eligible=!paused&&!scan.healthy&&entry
  return <section id={reference?undefined:"care"} className="scroll-mt-24 space-y-4">
    <h2 className="text-xl font-bold">{t("Treatment and prevention","उपचार और रोकथाम")}</h2>
    {paused&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-950">{t("Care plan paused. Review the reliability warnings, then scan a clear photo of one leaf in even light.","देखभाल योजना रोकी गई है। भरोसे की चेतावनियाँ पढ़ें और समान रोशनी में एक पत्ते की स्पष्ट फ़ोटो से फिर जाँचें।")}</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl bg-green-50 p-4 text-green-950 dark:bg-green-900 dark:text-green-50">
        <h3 className="mb-2 font-semibold">{t("Organic and non-chemical treatment","जैविक और गैर-रासायनिक उपचार")}</h3>
        <p>{eligible?t(...entry.practice):paused?t("Confirm the disease before treating or removing plant tissue.","उपचार या पौधे का कोई भाग हटाने से पहले रोग की पुष्टि कराएँ।"):t("No disease-specific treatment is indicated by this scan.","इस जाँच के आधार पर किसी विशेष रोग का उपचार आवश्यक नहीं दिखता।")}</p>
      </div>
      <div className="rounded-xl border border-green-200 p-4">
        <h3 className="mb-2 font-semibold">{t("Chemical treatment and limits","रासायनिक उपचार और सीमाएँ")}</h3>
        <p>{eligible?t(...entry.chemical):paused?t("No chemical is recommended for an uncertain result. Ask a local crop expert before spraying.","अनिश्चित पहचान पर किसी दवा की सलाह नहीं है। छिड़काव से पहले स्थानीय कृषि विशेषज्ञ से पूछें।"):t("No spray is suggested for this result.","इस नतीजे पर छिड़काव की सलाह नहीं है।")}</p>
      </div>
    </div>
    <div className="rounded-xl border border-green-200 p-4">
      <h3 className="mb-2 font-semibold">{t("Preventive measures","रोकथाम के उपाय")}</h3>
      <p>{paused?t("Monitor nearby plants and photograph any new symptoms. If damage spreads, contact a local agricultural expert promptly.","पास के पौधों पर नज़र रखें और नए लक्षणों की फ़ोटो लें। नुकसान बढ़ने पर तुरंत स्थानीय कृषि विशेषज्ञ से संपर्क करें।"):scan.care}</p>
      {eligible&&<p className="mt-2">{t(...entry.prevention)}</p>}
    </div>
    {eligible&&<>
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{t("Do not spray based on a photo. Confirm the diagnosis and local registration for this crop with an expert. Follow label precautions and the waiting period before harvest.","सिर्फ़ फ़ोटो के आधार पर छिड़काव न करें। स्थानीय विशेषज्ञ से रोग और इस फसल के लिए दवा के पंजीकरण की पुष्टि कराएँ। लेबल की सावधानियाँ और कटाई से पहले प्रतीक्षा अवधि मानें।")}</p>
      {entry.controlSource&&<a className="block break-words underline" href={entry.controlSource} target="_blank" rel="noopener noreferrer">{t("University of California treatment reference · US guidance, local approval required","कैलिफ़ोर्निया विश्वविद्यालय का उपचार संदर्भ · अमेरिकी मार्गदर्शन, स्थानीय अनुमति ज़रूरी")}</a>}
      <a className="block break-words underline" href={entry.source} target="_blank" rel="noopener noreferrer">{t("Agricultural reference (English)","कृषि संदर्भ (अंग्रेज़ी)")} · {new URL(entry.source).hostname}</a>
    </>}
  </section>
}
