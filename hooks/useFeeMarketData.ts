"use client";

import { useEffect, useState } from "react";
import type { ConfirmedFeePoint } from "@/lib/bitcoinProviders";

type Recommendations = {
  provider: string;
  observedAt: string | null;
  fees: { fast: number; medium: number; slow: number };
};

export function useFeeMarketData() {
  const [recommendations, setRecommendations] = useState<Recommendations | null>(null);
  const [history, setHistory] = useState<ConfirmedFeePoint[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState({ recommendations: false, history: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const request = (url: string) => fetch(url, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8500)]),
    }).then(response => {
      if (!response.ok) throw new Error("Fee data unavailable");
      return response;
    });

    async function refresh() {
      const [current, confirmed] = await Promise.allSettled([
        request("/api/bitcoin/fee-rates").then(async response => ({
          provider: response.headers.get("X-RawBlock-Provider") ?? "",
          observedAt: response.headers.get("X-RawBlock-Updated-At"),
          fees: await response.json() as Recommendations["fees"],
        })),
        request("/api/bitcoin/confirmed-fees").then(async response => await response.json() as ConfirmedFeePoint[]),
      ]);
      if (controller.signal.aborted) return;
      if (current.status === "fulfilled") setRecommendations(current.value);
      if (confirmed.status === "fulfilled") setHistory(confirmed.value);
      setFailed({ recommendations: current.status === "rejected", history: confirmed.status === "rejected" });
      setLoading(false);
      timer = setTimeout(refresh, 30_000);
    }

    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [attempt]);

  return { recommendations, history, loading, failed, retry: () => setAttempt(value => value + 1) };
}
