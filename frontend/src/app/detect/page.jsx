"use client";
import {useApp} from "../../components/common/Providers";
import AppShell from "../../components/layout/AppShell";
import Uploader from "../../components/detection/Uploader";
import { H1 } from "../../components/common/ui";
export default function Detect() {
  const {t}=useApp(); return <AppShell><H1>{t("Disease detection","फसल रोग की जाँच")}</H1><Uploader /></AppShell>;
}