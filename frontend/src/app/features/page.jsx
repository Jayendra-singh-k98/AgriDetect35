"use client";
import {useApp} from "../../components/common/Providers";
import { H1 } from "../../components/common/ui";
import InfoGrid from "../../components/common/InfoGrid";
import { Brain, Gauge, History, ScanLine, Sprout, BarChart3 } from "lucide-react";
export default function Features(){
 const {t}=useApp()
 return <div className="mx-auto max-w-7xl px-4 py-10"><H1>{t("Features","सुविधाएँ")}</H1>
         <InfoGrid items={[[ScanLine, t("Disease classification","रोग की पहचान"), t("Identify crop diseases from a single leaf image.","एक पत्ते की फ़ोटो से रोग पहचानें।")], [Brain, t("Care guidance","देखभाल की सलाह"), t("Check symptoms and review sourced care options in English or Hindi.","लक्षण मिलाएँ और स्रोत सहित देखभाल के उपाय हिन्दी या अंग्रेज़ी में पढ़ें।")], [Gauge, t("Grad-CAM and reliability","ग्रैड-कैम और भरोसे की जाँच"), t("See which areas influenced the result and whether lighting or background changed it.","देखें कि पत्ते के किन हिस्सों का असर पड़ा और रोशनी या पृष्ठभूमि से पहचान बदली या नहीं।")], [History, t("Prediction history","जाँच का इतिहास"), t("Reopen saved reports and print or save them as PDFs.","पुरानी रिपोर्ट फिर खोलें और प्रिंट करें या PDF सहेजें।")], [BarChart3, t("Crop analytics","फसल के आँकड़े"), t("Track diseases and crops over time.","समय के साथ रोग और फसल की जानकारी देखें।")], [Sprout, t("Responsive dashboard","डैशबोर्ड"), t("Works on desktop, tablet and phone.","कंप्यूटर, टैबलेट और फ़ोन पर उपलब्ध।")]]} /></div>
}