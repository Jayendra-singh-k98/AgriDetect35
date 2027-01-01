"use client";
import {useApp} from "../../components/common/Providers";
import { H1 } from "../../components/common/ui";
import InfoGrid from "../../components/common/InfoGrid";
import { Brain, Gauge, History, ScanLine, Sprout, BarChart3 } from "lucide-react";
export default function Features(){
 const {t}=useApp()
 return <div className="mx-auto max-w-7xl px-4 py-10"><H1>{t("Features","सुविधाएँ")}</H1>
         <InfoGrid items={[[ScanLine, t("Disease classification","रोग की पहचान"), t("Identify crop diseases from a single leaf image.","एक पत्ते की फ़ोटो से रोग पहचानें।")], [Brain, t("Care guidance","देखभाल की सलाह"), t("Compare symptoms and review care options.","लक्षण मिलाएँ और देखभाल के उपाय समझें।")], [Gauge, t("Confidence analysis","स्कोर की जानकारी"), t("See the model score for each prediction.","हर जाँच का मॉडल स्कोर देखें।")], [History, t("Prediction history","जाँच का इतिहास"), t("Search and filter past analyses.","पुरानी रिपोर्ट खोजें और छाँटें।")], [BarChart3, t("Crop analytics","फसल के आँकड़े"), t("Track diseases and crops over time.","समय के साथ रोग और फसल की जानकारी देखें।")], [Sprout, t("Responsive dashboard","डैशबोर्ड"), t("Works on desktop, tablet and phone.","कंप्यूटर, टैबलेट और फ़ोन पर उपलब्ध।")]]} /></div>
}