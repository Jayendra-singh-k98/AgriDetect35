"use client";
import Link from "next/link";
import {useApp} from "../../components/common/Providers";
import AppShell from "../../components/layout/AppShell";
import Uploader from "../../components/detection/Uploader";
import { H1 } from "../../components/common/ui";
export default function Detect() {
  const {t}=useApp(); return <AppShell><H1>{t("Disease detection","फसल रोग की जाँच")}</H1><Link className="mb-5 inline-block rounded-xl border border-green-500 px-4 py-3 font-semibold underline" href="/results/report/?id=example">{t("View full example report · Tomato early blight","पूरी उदाहरण रिपोर्ट देखें · टमाटर का अगेती झुलसा")}</Link><div className="mb-4"><Link className="font-semibold underline" href="/explainability/#treatments">{t("Organic and chemical treatment guide","जैविक और रासायनिक उपचार मार्गदर्शिका")}</Link></div><Uploader /></AppShell>;
}