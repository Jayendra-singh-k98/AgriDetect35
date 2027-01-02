"use client";
import {useApp} from "../../components/common/Providers";
import {distribution} from "../../data/guide";
import Link from "next/link";
import { CircleHelp, Activity, CheckCircle2, ScanLine, Bug } from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import { Card, H1, Stat, btn } from "../../components/common/ui";
import { DonutChart } from "../../components/charts/Charts";
export default function Dashboard() {
  const {t,scans:P,hi}=useApp();
  const usable=P.filter(p=>!p.uncertain)
  const unknown=t("Inconclusive","अनिश्चित")
  const diseaseDist=distribution(P.map(p=>p.uncertain?{disease:unknown}:p),"disease")
  const healthy=usable.filter(p=>p.healthy).length;
  return (
    <AppShell>
      <H1>{t("Welcome back","डैशबोर्ड")}</H1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Activity} label={t("Total analyses","कुल जाँच")} value={P.length} />
        <Stat icon={CheckCircle2} label={t("Appear healthy","स्वस्थ दिखे")} value={healthy} />
        <Stat icon={Bug} label={t("Possible issues","संभावित समस्याएँ")} value={usable.length - healthy} />
        <Stat icon={CircleHelp} label={unknown} value={P.length-usable.length}/>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><h2 className="mb-2 font-semibold">{t("Disease distribution","रोगों का वितरण")}</h2>{P.length?<DonutChart data={diseaseDist} />:<p>{t("Analyze a leaf to see your chart.","चार्ट के लिए पत्ते की जाँच करें।")}</p>}</Card>
        <Card>
          <h2 className="mb-2 font-semibold">{t("Recent predictions","हाल की जाँच")}</h2>
          <ul className="divide-y divide-green-100">{P.slice(0, 5).map((p) => <li key={p.id} className="flex justify-between py-2 text-sm"><Link href={`/results/report/?id=${p.id}`} className="font-medium underline">{p.uncertain?unknown:p.crop+" · "+p.disease}</Link><span>{p.confidence}% | {new Date(p.date).toLocaleDateString(hi?"hi-IN":"en-IN")}</span></li>)}</ul>
          <Link href="/detect" className={`${btn} mt-4`}><ScanLine size={18} />{t("Detect a disease","रोग जाँचें")}</Link>
        </Card>
      </div>
    </AppShell>
  );
}