import { convertHashrateToEh } from "@/lib/hashrate";
import type { RecentMempoolTx } from "@/lib/bitcoinData";
import { optional, readConfirmedFees, readFees as readProviderFees, readHashrate, readHeight, readMempool, readRecent, type ProviderReading } from "@/lib/bitcoinProviders";
import type { HeroCoreMetrics, HeroFees, HeroHistoryMetrics, HeroReading, HeroRecentMetrics } from "@/lib/heroMetrics";

type LegacyFeePoint = { timestamp: number; fast: number; medium: number; slow: number };

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function nonnegative(value: unknown): number | null {
  if (typeof value === "string" && value.trim()) value = Number(value);
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function wholeNumber(value: unknown): number | null {
  const number = nonnegative(value);
  return number !== null && Number.isSafeInteger(number) ? number : null;
}

function readFees(raw: unknown): HeroFees | null {
  const fields = record(raw);
  if (!fields) return null;
  const fees = {
    fast: nonnegative(fields.fast),
    medium: nonnegative(fields.medium),
    slow: nonnegative(fields.slow),
  };
  return Object.values(fees).some(value => value !== null) ? fees : null;
}

export function parseHeroNetworkStats(raw: unknown) {
  const payload = record(raw);
  const height = wholeNumber(payload?.height);
  const hashrateHs = nonnegative(payload?.hashrate);
  const hashrate = hashrateHs === null ? null : convertHashrateToEh(hashrateHs, "H/s");
  const fees = readFees(payload?.fees);
  return height !== null || hashrate !== null || fees !== null ? { height, hashrate, fees } : null;
}

export function parseHeroVitals(raw: unknown) {
  const mempool = record(record(raw)?.mempool);
  const count = wholeNumber(mempool?.size);
  const vsize = wholeNumber(mempool?.bytes);
  return count === null && vsize === null ? null : { count, vsizeMb: vsize === null ? null : vsize / 1_000_000 };
}

export function parseHeroRecent(raw: unknown): RecentMempoolTx[] | null {
  if (!Array.isArray(raw)) return null;
  const transactions: RecentMempoolTx[] = [];
  for (const row of raw) {
    const fields = record(row);
    const txid = fields?.txid;
    if (typeof txid !== "string" || !/^[a-f0-9]{64}$/i.test(txid)) continue;
    const feeBtc = nonnegative(fields?.fee);
    const convertedFee = feeBtc === null ? null : Math.round(feeBtc * 100_000_000);
    const feeSat = convertedFee !== null && Number.isSafeInteger(convertedFee) ? convertedFee : null;
    const vsize = wholeNumber(fields?.size);
    const time = wholeNumber(fields?.time);
    transactions.push({
      txid,
      feeSat,
      vsize: vsize !== null && vsize > 0 ? vsize : null,
      feeRate: feeSat !== null && vsize !== null && vsize > 0 ? feeSat / vsize : null,
      time: time !== null && time > 0 ? time : null,
    });
    if (transactions.length === 3) break;
  }
  return raw.length === 0 || transactions.length > 0 ? transactions : null;
}

export function parseHeroHistory(raw: unknown): LegacyFeePoint[] | null {
  if (!Array.isArray(raw)) return null;
  const points = new Map<number, LegacyFeePoint>();
  for (const row of raw) {
    const fields = record(row);
    const timestamp = wholeNumber(fields?.timestamp);
    const fees = readFees(fields);
    if (!timestamp || !fees || fees.fast === null || fees.medium === null || fees.slow === null) continue;
    points.set(timestamp, { timestamp, fast: fees.fast, medium: fees.medium, slow: fees.slow });
  }
  return raw.length === 0 || points.size > 0
    ? [...points.values()].sort((a, b) => a.timestamp - b.timestamp).slice(-1_440)
    : null;
}

function publicReading<T, U>(result: ProviderReading<T> | null, transform: (value: T) => U): HeroReading<U> | null {
  return result ? {
    value: transform(result.value), provider: result.source, source: "fallback",
    observedAt: result.observedAt, retrievedAt: Date.now(), fromDisk: false,
  } : null;
}

export async function getHeroCoreMetrics(): Promise<HeroCoreMetrics> {
  const [height, hashrate, fees, mempool] = await Promise.all([
    optional(readHeight()), optional(readHashrate()), optional(readProviderFees()), optional(readMempool()),
  ]);
  return {
    height: publicReading(height, value => value),
    hashrate: publicReading(hashrate, value => value.hashrateEh),
    fees: publicReading(fees, value => value),
    mempool: publicReading(mempool, value => ({ count: value.count, vsizeMb: value.vsize / 1_000_000 })),
    checkedAt: Date.now(),
  };
}

export async function getHeroRecentMetrics(): Promise<HeroRecentMetrics | null> {
  return publicReading(await optional(readRecent()), rows => rows.slice(0, 3).map(row => ({
    txid: row.txid, feeSat: row.fee, vsize: row.vsize,
    feeRate: row.vsize > 0 ? row.fee / row.vsize : null, time: null,
  })));
}

export async function getHeroHistoryMetrics(): Promise<HeroHistoryMetrics | null> {
  return publicReading(await optional(readConfirmedFees()), points => points);
}
