"use client";
import {useApp} from "../components/common/Providers";
import Link from "next/link";
import { btn } from "../components/common/ui";
export default function NotFound() {
  const {t}=useApp();return <div className="px-4 py-24 text-center"><h1 className="text-5xl font-bold text-green-900 dark:text-green-50">404</h1><p className="my-4">{t("Page not found.","पृष्ठ नहीं मिला।")}</p><Link href="/" className={btn}>{t("Return home","मुखपृष्ठ पर जाएँ")}</Link></div>;
}