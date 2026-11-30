import { BITCOIN_BLOCK_TIME_MINUTES, BITCOIN_HALVING_INTERVAL_BLOCKS } from "@/lib/constants/bitcoinProtocol";
import { optional, readFees, readHashrate, readHeight, readMempool, readRecent } from "@/lib/bitcoinProviders";

export type BitcoinLiveMetrics = {
  blockHeight: number | null;
  feeFast: number | null;
  feeHalfHour: number | null;
  feeHour: number | null;
  hashrateEh: number | null;
  mempoolTxCount: number | null;
  mempoolVsizeMb: number | null;
  recentTxIds: string[];
  recentTxs: RecentMempoolTx[];
  blocksUntilHalving: number | null;
  daysUntilHalving: number | null;
  lastUpdated: string;
  source: "rawblock" | "mempool" | "blockstream" | "mixed" | "unavailable";
  provenance: BitcoinMetricProvenanceMap;
};

export type BitcoinMetricUpstream =
  | "rawblock"
  | "electrs"
  | "mempool"
  | "blockstream"
  | "mixed"
  | "unavailable";

export type BitcoinMetricSourceClass =
  | "local-node"
  | "electrs"
  | "fallback"
  | "mixed"
  | "unavailable";

export type BitcoinMetricProvenance = {
  sourceClass: BitcoinMetricSourceClass;
  upstream: BitcoinMetricUpstream;
  timestamp: string;
};

export type BitcoinMetricProvenanceMap = {
  blockHeight: BitcoinMetricProvenance;
  hashrate: BitcoinMetricProvenance;
  fees: BitcoinMetricProvenance;
  halving: BitcoinMetricProvenance;
  mempool: BitcoinMetricProvenance;
};

export type RecentMempoolTx = {
  txid: string;
  feeSat: number | null;
  vsize: number | null;
  feeRate: number | null;
  time: number | null;
};

export async function getBitcoinLiveMetrics(): Promise<BitcoinLiveMetrics> {
  const [height, hashrate, fees, mempool, recent] = await Promise.all([
    optional(readHeight()), optional(readHashrate()), optional(readFees()), optional(readMempool()), optional(readRecent()),
  ]);
  const lastUpdated = new Date().toISOString();
  const provenanceFor = (reading: { source: string; observedAt: number } | null): BitcoinMetricProvenance => ({
    sourceClass: reading ? "fallback" : "unavailable",
    upstream: reading?.source === "mempool.space" ? "mempool" : reading?.source === "blockstream.info" ? "blockstream" : "unavailable",
    timestamp: reading ? new Date(reading.observedAt).toISOString() : lastUpdated,
  });
  const provenance = {
    blockHeight: provenanceFor(height), hashrate: provenanceFor(hashrate), fees: provenanceFor(fees),
    halving: provenanceFor(height), mempool: provenanceFor(mempool),
  };
  const providers = new Set(Object.values(provenance).map(metric => metric.upstream).filter(source => source !== "unavailable"));
  const source = providers.size > 1 ? "mixed" : providers.has("mempool") ? "mempool" : providers.has("blockstream") ? "blockstream" : "unavailable";
  const blocksUntilHalving = height === null ? null : BITCOIN_HALVING_INTERVAL_BLOCKS - height.value % BITCOIN_HALVING_INTERVAL_BLOCKS;
  const recentTxs = (recent?.value ?? []).map(transaction => ({
    txid: transaction.txid, feeSat: transaction.fee, vsize: transaction.vsize,
    feeRate: transaction.vsize > 0 ? transaction.fee / transaction.vsize : null, time: null,
  }));
  return {
    blockHeight: height?.value ?? null, hashrateEh: hashrate?.value.hashrateEh ?? null,
    feeFast: fees?.value.fast ?? null, feeHalfHour: fees?.value.medium ?? null, feeHour: fees?.value.slow ?? null,
    mempoolTxCount: mempool?.value.count ?? null, mempoolVsizeMb: mempool ? mempool.value.vsize / 1_000_000 : null,
    recentTxIds: recentTxs.map(transaction => transaction.txid), recentTxs,
    blocksUntilHalving, daysUntilHalving: blocksUntilHalving === null ? null : Math.ceil(blocksUntilHalving * BITCOIN_BLOCK_TIME_MINUTES / 1440),
    lastUpdated, source, provenance,
  };
}
