"use client";
import {useApp} from "../common/Providers";
export default function Footer() {
  const {t}=useApp();
  return (
    <footer className="mt-16 bg-green-900 px-4 py-8 text-center text-sm text-green-100">
      <p className="font-semibold">AgriDetect AI</p>
      <p className="mt-2 text-green-300">{t("Consult a local agricultural expert before treatment.","उपचार से पहले स्थानीय कृषि विशेषज्ञ से सलाह लें।")}</p>
    </footer>
  );
}