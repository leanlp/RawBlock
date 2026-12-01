"use client";

import Header from "@/components/Header";
import { ErrorState, LoadingState } from "@/components/EmptyState";
import ConfirmedFeesChart from "@/components/ConfirmedFeesChart";
import { formatSatVb } from "@/lib/feeBands";
import { useFeeMarketData } from "@/hooks/useFeeMarketData";
import { useTranslation } from "@/lib/i18n";

export default function FeesPage() {
  const { recommendations, history, loading, failed, retry } = useFeeMarketData();
  const { t, locale } = useTranslation();
  const tiers = [
    { label: t.fees.economyLow, detail: t.fees.hourConfirm, value: recommendations?.fees.slow, color: "text-emerald-300" },
    { label: t.fees.standardRec, detail: t.fees.halfHourConfirm, value: recommendations?.fees.medium, color: "text-amber-300" },
    { label: t.fees.expressNext, detail: t.fees.tenMinConfirm, value: recommendations?.fees.fast, color: "text-red-300" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 text-slate-200 md:p-8">
      <Header />
      <header className="border-b border-slate-800 pb-5">
        <h1 className="text-3xl font-bold text-emerald-300">{t.fees.title}</h1>
        <p className="mt-2 text-sm text-slate-400">{t.fees.subtitle}</p>
      </header>

      {loading && !recommendations ? <LoadingState message={t.fees.connectingFee} /> : recommendations ? (
        <section aria-label={t.hero.feeMarket}>
          <div className="grid gap-4 sm:grid-cols-3">
            {tiers.map(tier => (
              <div key={tier.label} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-center">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">{tier.label}</h2>
                <p className={`my-2 font-mono text-3xl font-bold ${tier.color}`}>{formatSatVb(tier.value)} <span className="text-base">sat/vB</span></p>
                <p className="text-xs text-slate-400">{tier.detail}</p>
              </div>
            ))}
          </div>
          {(recommendations.observedAt || failed.recommendations) && (
            <p className="mt-2 text-sm text-slate-400">
              {recommendations.observedAt && (
                <>{t.fees.updatedAt} <time dateTime={recommendations.observedAt}>{new Date(recommendations.observedAt).toLocaleString(locale)}</time></>
              )}
              {failed.recommendations && (
                <>{recommendations.observedAt && " · "}{t.hero.lastKnown}</>
              )}
            </p>
          )}
        </section>
      ) : <ErrorState message={t.hero.dataTemporarilyUnavailable} onRetry={retry} />}

      <section aria-labelledby="confirmed-fees-heading" className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 md:p-6">
        <h2 id="confirmed-fees-heading" className="text-lg font-semibold">{t.fees.feeTrend}</h2>
        <p className="text-sm text-slate-400">{t.fees.feeTrendSubtitle}{failed.history && <> · {t.hero.lastKnown}</>}</p>
        {history?.length ? <ConfirmedFeesChart points={history} /> : loading
          ? <LoadingState message={t.fees.connectingFee} />
          : <ErrorState message={t.fees.historyUnavailable} onRetry={retry} />}
      </section>
    </div>
  );
}
