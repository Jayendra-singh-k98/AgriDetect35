"use client";
import Link from "next/link";
import { useState } from "react";
import { Leaf, Menu, Moon, Sun, X } from "lucide-react";
import { useApp } from "../common/Providers";
const hindi=["सुविधाएँ","पहचान समझें","परिचय","डैशबोर्ड","जाँचें"];
const links = [["Features", "/features"], ["How it works", "/explainability"], ["About", "/about"], ["Dashboard", "/dashboard"], ["Detect", "/detect"]];
export default function Navbar() {
  const { t,hi,toggle,theme, setTheme } = useApp();
  const [open, setOpen] = useState(false);
  const flip = () => setTheme(theme === "dark" ? "light" : "dark");
  return (
    <header className="sticky top-0 z-40 border-b border-green-100 bg-white/90 backdrop-blur dark:border-green-900 dark:bg-green-950/90">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3" aria-label={t("Main","मुख्य मेन्यू")}>
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-green-900 dark:text-green-50"><Leaf className="text-green-600" />AgriDetect AI</Link>
        <div className="hidden items-center gap-6 lg:flex">
          {links.map(([l, h],i) => <Link key={h} href={h} className="text-green-800 hover:text-green-600 dark:text-green-100">{t(l,hindi[i])}</Link>)}
          <button onClick={flip} aria-label={t("Switch theme","थीम बदलें")} className="text-green-800 dark:text-green-100">{theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button>
        </div>
        <button onClick={toggle} className="rounded-full border border-green-500 px-3 py-1.5 text-sm font-semibold" lang={hi?"en":"hi"}>{t("हिन्दी","English")}</button>
        <button className="text-green-900 lg:hidden dark:text-green-50" onClick={() => setOpen(!open)} aria-label={t("Menu","मेन्यू")}>{open ? <X /> : <Menu />}</button>
      </nav>
      {open && <div className="space-y-3 border-t border-green-100 px-4 py-3 lg:hidden">
        {links.map(([l, h],i) => <Link key={h} href={h} onClick={() => setOpen(false)} className="block text-green-800 dark:text-green-100">{t(l,hindi[i])}</Link>)}
        <button onClick={flip} className="text-green-800 dark:text-green-100">{t("Switch theme","थीम बदलें")}</button>
      </div>}
    </header>
  );
}