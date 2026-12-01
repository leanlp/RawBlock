"use client";

import Header from "@/components/Header";
import { useBitcoinLiveMetrics } from "@/hooks/useBitcoinLiveMetrics";
import { useFeeMarketData } from "@/hooks/useFeeMarketData";
import { formatSatVb } from "@/lib/feeBands";
import ConfirmedFeesChart from "@/components/ConfirmedFeesChart";
import { useTranslation } from "@/lib/i18n";

export default function VitalsPage() {
  const { status, metrics, error, retry } = useBitcoinLiveMetrics(30_000);
  const { history, recommendations, loading: feeLoading, failed, retry: retryFees } = useFeeMarketData();
  const cardFees = recommendations?.fees;
  const { t, locale } = useTranslation();

  const renderFee = (value: number | null | undefined) => {
    const formatted = formatSatVb(value);
    return formatted === "Data temporarily unavailable" ? formatted : `${formatted} sat/vB`;
  };


  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <Header />

        <div className="flex flex-col md:flex-row justify-between items-center md:items-end pb-6 border-b border-slate-800">
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-500">
              {t.vitals.title}
            </h1>
            <p className="mt-2 text-slate-400 text-sm">{t.vitals.subtitle}</p>
          </div>
        </div>

        {status === "loading" && !metrics ? (
          <div>
            <p className="mb-4 text-sm text-slate-500">{t.vitals.connectingVitals}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={`vitals-skeleton-${idx}`} className="h-40 rounded-xl border border-slate-800 bg-slate-900/50 animate-pulse" />
              ))}
            </div>
          </div>
        ) : null}

        {status === "error" && !metrics ? (
          <div className="p-6 bg-red-900/20 border border-red-500/30 rounded-xl text-center">
            <h3 className="text-red-400 font-bold mb-2">Data temporarily unavailable</h3>
            <p className="text-red-300 text-sm">{error ?? "Unable to fetch metrics right now."}</p>
            <button
              onClick={retry}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg text-xs font-bold transition-colors"
            >
              Retry
            </button>
          </div>
        ) : null}

        {error && metrics && <p role="status" className="text-sm text-amber-300">{t.hero.lastKnown}</p>}

        {metrics ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <p className="text-xs uppercase tracking-widest text-slate-500">{t.hero.blockHeight}</p>
              <p className="mt-2 text-3xl font-bold text-slate-100">{metrics.blockHeight?.toLocaleString() ?? "Data temporarily unavailable"}</p>

            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <p className="text-xs uppercase tracking-widest text-slate-500">{t.hero.hashrate}</p>
              <p className="mt-2 text-3xl font-bold text-slate-100">
                {metrics.hashrateEh !== null ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(metrics.hashrateEh)} EH/s` : "Data temporarily unavailable"}
              </p>

            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <p className="text-xs uppercase tracking-widest text-slate-500">{t.fees.title}</p>
              <div className="mt-2 space-y-1 text-sm text-slate-200">
                <p>Fast: {renderFee(cardFees?.fast)}</p>
                <p>30 min: {renderFee(cardFees?.medium)}</p>
                <p>60 min: {renderFee(cardFees?.slow)}</p>
                {failed.recommendations && cardFees && <p className="text-xs text-amber-300">{t.hero.lastKnown}</p>}
              </div>

            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <p className="text-xs uppercase tracking-widest text-slate-500">{t.hero.daysToHalving}</p>
              <p className="mt-2 text-3xl font-bold text-slate-100">
                {metrics.daysUntilHalving !== null ? `${metrics.daysUntilHalving} days` : "Data temporarily unavailable"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {metrics.blocksUntilHalving !== null ? `${metrics.blocksUntilHalving.toLocaleString()} blocks remaining` : ""}
              </p>

            </div>

          </div>
        ) : null}

        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-500">Vital Trend Panel</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-100">{t.fees.feeTrend}</h2>
              {failed.history && !!history?.length && <p className="text-xs text-amber-300">{t.hero.lastKnown}</p>}
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-mono">
              <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-1 text-red-300">
                Fast {renderFee(cardFees?.fast)}
              </span>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-amber-300">
                30m {renderFee(cardFees?.medium)}
              </span>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-emerald-300">
                60m {renderFee(cardFees?.slow)}
              </span>
            </div>
          </div>

          {history?.length ? <ConfirmedFeesChart points={history} /> : feeLoading ? (
            <p role="status" className="py-8 text-sm text-slate-400">{t.fees.connectingFee}</p>
          ) : (
            <button type="button" onClick={retryFees} className="min-h-11 rounded border border-slate-700 px-3 text-sm">
              {t.fees.historyUnavailable} · {t.common.tryAgain}
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
