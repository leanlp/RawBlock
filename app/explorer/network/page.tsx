"use client";

import Link from "next/link";
import Header from "@/components/Header";
import { useTranslation } from "@/lib/i18n";

export default function NetworkPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <Header />
      <h1 className="text-3xl font-bold text-cyan-300">{t.migration.networkTitle}</h1>
      <p role="status" className="text-slate-400">{t.migration.peersPaused}</p>
      <Link className="inline-flex min-h-11 items-center text-cyan-300 underline" href="/explorer/vitals">
        {t.vitals.title}
      </Link>
    </div>
  );
}
