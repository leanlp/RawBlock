"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { useTranslation } from "@/lib/i18n";
import { formatSatVb } from "@/lib/feeBands";

type Status = {
  ok: boolean;
  height: number | null;
  dependencies: Record<string, { ok: boolean; source?: string; observedAt?: number }>;
  metrics?: {
    fees: { fast: number; medium: number; slow: number } | null;
    mempool: { count: number; vsize: number } | null;
  };
};

export default function OpsPage() {
  const { t, locale } = useTranslation();
  const [status, setStatus] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const response = await fetch("/api/health", { signal: controller.signal, cache: "no-store" });
        const next: Status = await response.json();
        if (!next.dependencies) throw new Error("Health data unavailable");
        if (!controller.signal.aborted) {
          setStatus(next);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) timeout = setTimeout(refresh, 30_000);
      }
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timeout); };
  }, [attempt]);

  const amounts = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const fees = status?.metrics?.fees;
  const mempool = status?.metrics?.mempool;
  const cardValues = {
    chain: status?.height == null ? null : amounts.format(status.height),
    fees: fees ? `${formatSatVb(fees.fast)} / ${formatSatVb(fees.medium)} / ${formatSatVb(fees.slow)} sat/vB` : null,
    mempool: mempool ? `${amounts.format(mempool.count)} ${t.migration.transactions} · ${amounts.format(mempool.vsize / 1e6)} vMB` : null,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <Header />
      <h1 className="text-3xl font-bold text-cyan-300">{t.migration.opsTitle}</h1>
      {failed ? <p role="status">{t.migration.unavailable}</p> : !status ? <p role="status">{t.common.loading}</p> : (
        <section className="space-y-4">
          <p role="status" className={status.ok ? "text-emerald-300" : "text-amber-300"}>
            {status.ok ? t.migration.operational : t.migration.degraded}
          </p>
          <dl className="grid gap-3 md:grid-cols-3">
            {(["chain", "fees", "mempool"] as const).map(key => {
              const dependency = status.dependencies[key];
              return (
                <div key={key} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <dt className="font-semibold">{t.migration[key]}</dt>
                  <dd className="mt-2 break-words text-sm font-semibold text-slate-100">
                    {cardValues[key] ?? t.migration.unavailable}
                  </dd>
                  {cardValues[key] !== null && key !== "mempool" && (
                    <dd className="mt-1 text-xs text-slate-400">
                      {key === "chain" ? t.hero.blockHeight : [t.hero.express, t.hero.standard, t.hero.economy].join(" / ")}
                    </dd>
                  )}
                  {dependency?.ok && (
                    <dd className="mt-2 text-xs text-slate-400">
                      {dependency.source}
                      {dependency.observedAt != null && <> · <time dateTime={new Date(dependency.observedAt).toISOString()}>{new Date(dependency.observedAt).toLocaleTimeString(locale)}</time></>}
                    </dd>
                  )}
                </div>
              );
            })}
          </dl>
        </section>
      )}
      <button type="button" className="min-h-11 rounded border border-slate-700 px-3 text-sm" onClick={() => setAttempt(value => value + 1)}>
        {t.common.tryAgain}
      </button>
    </div>
  );
}
