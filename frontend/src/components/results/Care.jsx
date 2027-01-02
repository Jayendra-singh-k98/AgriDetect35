import {useApp} from "../common/Providers"

const early=[
  "agriculture/specialty-crops/vegetable-farming/disease-management/early-blight-in-tomato-and-potato",
  ["Use straw mulch to limit soil splash and water at the base.","मिट्टी के छींटे रोकने के लिए पुआल बिछाएँ और जड़ में पानी दें।"],
  ["Ask whether a protective fungicide is justified for this crop under current weather conditions.","विशेषज्ञ से पूछें कि मौजूदा मौसम में इस फसल पर सुरक्षात्मक फफूंदनाशक ज़रूरी है या नहीं।"]
]
const options={
  0:["garden-and-home/yard-and-garden/gardening-in-minnesota/yard-and-garden-problems/apple-scab",
    ["Collect fallen leaves and improve airflow in the canopy.","गिरी पत्तियाँ एकत्र करें और पेड़ में हवा का आवागमन बढ़ाएँ।"],
    ["If scab recurs severely, ask about a preventive fungicide for new growth on edible apples.","बार-बार गंभीर स्कैब होने पर खाने वाले सेब की नई पत्तियों के लिए निवारक फफूंदनाशक के बारे में पूछें।"]],
  20:early,29:early,
  25:["agriculture/specialty-crops/vegetable-farming/disease-and-insect-management/powdery-mildew-of-cucurbits",
    ["Remove weeds and space plants for air circulation.","खरपतवार हटाएँ और पौधों के बीच हवा के लिए जगह रखें।"],
    ["If susceptible squash varieties have suffered yield loss before, ask about a registered powdery mildew fungicide.","संवेदनशील किस्म में पहले उपज घटी हो तो चूर्णिल आसिता के लिए पंजीकृत फफूंदनाशक के बारे में पूछें।"]]
}

export default function Care({scan}) {
  const {t}=useApp()
  const entry=options[scan.index]
  if(scan.cropMismatch || scan.score<.75 || scan.edgeChanged || !scan.gradcam?.flat().some(x=>x>0))
    return <p>{t("Treatment suggestions are paused. Retake a clear, centered photo and confirm the cause with a local expert.","उपचार के सुझाव अभी उपलब्ध नहीं हैं। पत्ता बीच में रखकर स्पष्ट फ़ोटो लें और स्थानीय विशेषज्ञ से कारण की पुष्टि कराएँ।")}</p>
  if(scan.healthy)return <p>{scan.care}</p>
  return <div className="space-y-3">
    <p>{scan.care}</p>
    {entry&&<>
      <h4 className="font-semibold">{t("Organic-compatible practice","जैविक खेती के अनुकूल उपाय")}</h4>
      <p>{t(...entry[1])}</p>
      <a className="underline" href={"https://extension.umn.edu/"+entry[0]} target="_blank" rel="noopener noreferrer">{t("Source · University of Minnesota Extension","स्रोत · मिनेसोटा विश्वविद्यालय विस्तार सेवा")}</a>
    </>}
    <h4 className="font-semibold">{t("Chemical control","रासायनिक नियंत्रण")}</h4>
    <p>{entry?t(...entry[2]):t("No verified chemical option is listed here for this condition.","इस स्थिति के लिए यहाँ कोई सत्यापित रासायनिक विकल्प सूचीबद्ध नहीं है।")}</p>
    <p>{t("Do not spray based on this prediction. Confirm the diagnosis, local approval, crop and label with a local agricultural expert.","इस अनुमान के आधार पर छिड़काव न करें। स्थानीय कृषि विशेषज्ञ से रोग, स्थानीय अनुमति, फसल और लेबल की पुष्टि कराएँ।")}</p>
  </div>
}
