"use client";
import {useApp} from "../components/common/Providers";
import {crops} from "../data/guide";
import Link from "next/link";
import { Brain, Gauge, History, ScanLine, Upload, Sprout, BarChart3 } from "lucide-react";
import { LeafArt, btn, btn2 } from "../components/common/ui";
import InfoGrid from "../components/common/InfoGrid";
export default function Home() {
  const {t,hi}=useApp();
  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-10">
      <section className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-bold text-green-900 dark:text-green-50 sm:text-5xl">{t("Check your crop for leaf diseases","फसल के पत्तों में रोग की जाँच करें")}</h1>
          <p className="my-4 text-lg text-green-800 dark:text-green-200">{t("Upload a leaf photo to see a possible disease, what to look for and how to care for your crop.","पत्ते की फ़ोटो से संभावित रोग, उसके लक्षण और देखभाल के सुझाव जानें।")}</p>
          <div className="flex flex-wrap gap-3"><Link href="/detect" className={btn}>{t("Get started","जाँच शुरू करें")}</Link><Link href="#features" className={btn2}>{t("Explore features","सुविधाएँ देखें")}</Link></div>
        </div>
        <LeafArt src="/leaf.png" className="h-72 w-full rounded-3xl shadow-lg md:h-96" />
      </section>
      <section id="features"><h2 className="mb-4 text-2xl font-bold">{t("Features","सुविधाएँ")}</h2>
        <InfoGrid items={[[ScanLine, t("Disease classification","रोग की पहचान"), t("Identify crop diseases from a single leaf image.","एक पत्ते की फ़ोटो से रोग पहचानें।")], [Brain, t("Care guidance","देखभाल की सलाह"), t("Check symptoms and review sourced care options in English or Hindi.","लक्षण मिलाएँ और स्रोत सहित देखभाल के उपाय हिन्दी या अंग्रेज़ी में पढ़ें।")], [Gauge, t("Grad-CAM and reliability","ग्रैड-कैम और भरोसे की जाँच"), t("See which areas influenced the result and whether lighting or background changed it.","देखें कि पत्ते के किन हिस्सों का असर पड़ा और रोशनी या पृष्ठभूमि से पहचान बदली या नहीं।")], [History, t("Prediction history","जाँच का इतिहास"), t("Reopen saved reports and print or save them as PDFs.","पुरानी रिपोर्ट फिर खोलें और प्रिंट करें या PDF सहेजें।")], [BarChart3, t("Crop analytics","फसल के आँकड़े"), t("Track diseases and crops over time.","समय के साथ रोग और फसल की जानकारी देखें।")], [Sprout, t("Responsive dashboard","डैशबोर्ड"), t("Works on desktop, tablet and phone.","कंप्यूटर, टैबलेट और फ़ोन पर उपलब्ध।")]]} /></section>
      <section><h2 className="mb-4 text-2xl font-bold">{t("How it works","कैसे काम करता है")}</h2>
        <InfoGrid items={[[Upload, t("1. Upload","1. फ़ोटो चुनें"), t("Add a JPG or PNG leaf image.","JPG या PNG फ़ोटो जोड़ें।")], [Brain, t("2. Analyze","2. जाँच करें"), t("The model predicts crop and disease.","मॉडल फसल और संभावित रोग पहचानता है।")], [Gauge, t("3. Review","3. परिणाम देखें"), t("Check signs and suggested next steps.","लक्षण और अगले कदम देखें।")]]} /></section>
      <section><h2 className="mb-4 text-2xl font-bold">{t("Supported crops","उपलब्ध फसलें")}</h2>
        <div className="flex flex-wrap gap-3">{crops.map(c=>c[hi?2:1]).map((c) => <span key={c} className="rounded-full bg-green-100 px-4 py-2 font-medium text-green-900">{c}</span>)}</div></section>
    </div>
  );
}   