import { NextResponse } from "next/server";
import snapshots from "@/data/bitcoinSnapshots.json";
import { bitcoinError, bitcoinJson } from "@/lib/bitcoinResponses";
import {
  isAddress, isHash, MEMPOOL, optional, readAddress, readAddressTransactions, readBlock, readConfirmedFees, readFees, readHashrate,
  readHeight, readMempool, readMiners, readRecent, readTransaction,
} from "@/lib/bitcoinProviders";

const isHeight = (value: string) => /^\d{1,8}$/.test(value);
const paused = new Set(["peers", "known-nodes", "node-health", "rpc-playground", "mempool/events", "mempool/replay",
  "mempool/weather", "mempool/tracker-status", "forensics/analyze", "fee-history", "fee-market-stats", "bitcoin-flows"]);

export async function GET(request: Request, { params }: { params: Promise<{ bitcoin: string[] }> }) {
  const segments = (await params).bitcoin;
  const [resource, id, detail] = segments;
  const invalid = () => NextResponse.json({ error: "Invalid Bitcoin query" }, { status: 400 });

  const archive = (data: unknown) => NextResponse.json(data, { headers: {
    "Cache-Control": "public, max-age=300, s-maxage=3600",
    "X-RawBlock-Data-Source": "archive",
    "X-RawBlock-Updated-At": snapshots.capturedAt,
  } });
  try {
    switch (segments.join("/")) {
      case "ws":
        return NextResponse.json({
          error: "RawBlock's WebSocket has been retired. Use the provider feed for live mempool data.",
          provider: "wss://mempool.space/api/v1/ws",
          snapshot: "/api/mempool-recent",
        }, { status: 410 });
      case "bitcoin/confirmed-fees":
        return bitcoinJson(await readConfirmedFees(), 60);
      case "bitcoin/fee-rates":
        return bitcoinJson(await readFees(), 20);
      case "rich-list": return archive(snapshots.richList);
      case "evolution": return archive(snapshots.evolution);
      case "graffiti-recent": return archive(snapshots.graffiti);
      case "miners":
        return bitcoinJson(await readMiners(), 25);
      case "latest-block": {
        const blocks = await readMiners();
        const block = blocks.value.blocks[0];
        if (!block) return bitcoinError(null);
        return bitcoinJson({ ...blocks, value: block });
      }
      case "mempool-recent": {
        const reading = await readRecent();
        return bitcoinJson({ ...reading, value: reading.value.map(row => ({ ...row, feeSats: row.fee, fee: row.fee / 100_000_000, size: row.vsize })) });
      }
      case "vitals": {
        const [tip, mempool] = await Promise.all([optional(readHeight()), optional(readMempool())]);
        if (!tip && !mempool) return bitcoinError(null);
        return bitcoinJson({
          source: [tip?.source, mempool?.source].filter(Boolean).join(", "),
          observedAt: Math.min(tip?.observedAt ?? Infinity, mempool?.observedAt ?? Infinity),
          value: { height: tip?.value ?? null, mempool: mempool ? { size: mempool.value.count, bytes: mempool.value.vsize } : null },
        });
      }
      case "network-stats": {
        const [tip, fees, mining] = await Promise.all([optional(readHeight()), optional(readFees()), optional(readHashrate())]);
        const base = tip ?? fees ?? mining;
        if (!base) return bitcoinError(null);
        return bitcoinJson({
          source: [...new Set([tip?.source, fees?.source, mining?.source].filter(Boolean))].join(", "),
          observedAt: Math.min(tip?.observedAt ?? Infinity, fees?.observedAt ?? Infinity, mining?.observedAt ?? Infinity),
          value: {
            blocks: tip?.value ?? null, height: tip?.value ?? null, chain: "main",
            fees: fees?.value ?? null, difficulty: mining?.value.difficulty ?? null,
            hashrate: mining ? mining.value.hashrateEh * 1e18 : null,
          },
        });
      }
      case "health": {
        const [tip, fees, mempool] = await Promise.all([optional(readHeight()), optional(readFees()), optional(readMempool())]);
        const ok = Boolean(tip && fees && mempool);
        const dependency = (reading: { source: string; observedAt: number } | null) => reading
          ? { ok: true, source: reading.source, observedAt: reading.observedAt }
          : { ok: false };
        return NextResponse.json({
          ok, degraded: !ok, timestamp: new Date().toISOString(),
          dependencies: { chain: dependency(tip), fees: dependency(fees), mempool: dependency(mempool) },
          height: tip?.value ?? null,
          metrics: { fees: fees?.value ?? null, mempool: mempool?.value ?? null },
        }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
      }
      case "explorer/search": {
        const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
        if (isHeight(query)) return NextResponse.json({ type: "block", value: query, url: `/explorer/block/${query}` });
        if (isHash(query) || isAddress(query)) {
          const value = isHash(query) ? query.toLowerCase() : query;
          const isBlock = isHash(value) && value.startsWith("00000000");
          return NextResponse.json({
            type: isBlock ? "block" : isHash(value) ? "transaction" : "address", value,
            url: isBlock ? `/explorer/block/${value}` : `/explorer/decoder?query=${encodeURIComponent(value)}`,
          });
        }
        return invalid();
      }
    }
    if (resource === "block" && segments.length === 2) {
      if (!isHash(id) && !isHeight(id)) return invalid();
      return bitcoinJson(await readBlock(id.toLowerCase()), 60);
    }
    if (resource === "block" && id === "height" && segments.length === 3) {
      if (!isHeight(detail)) return invalid();
      return bitcoinJson(await readBlock(detail), 30);
    }
    if (resource === "tx" && segments.length === 2) {
      if (!isHash(id)) return invalid();
      return bitcoinJson(await readTransaction(id.toLowerCase()));
    }
    if (resource === "address" && detail === "txs" && segments.length === 3) {
      if (!isAddress(id)) return invalid();
      return bitcoinJson(await readAddressTransactions(id));
    }
    if (resource === "wallet" && detail === "balance" && segments.length === 3) {
      if (!isAddress(id)) return invalid();
      return bitcoinJson(await readAddress(id));
    }
    if (resource === "rich-list" && segments.length === 2) {
      const item = snapshots.richList.find(entry => entry.rank.toString() === id);
      if (!item) return NextResponse.json({ error: "Rank not found" }, { status: 404 });
      return archive({ ...item, utxos: [], scanHeight: null, utxosAvailable: false });
    }
    if (resource === "candidate-block" && segments.length === 1) {
      return NextResponse.json({ error: "Projected block data is available via the provider feed", provider: MEMPOOL }, { status: 410 });
    }
    if (paused.has(resource) || paused.has(`${resource}/${id}`)) {
      return NextResponse.json({ error: "This node-backed feature is paused" }, { status: 410 });
    }
    return NextResponse.json({ error: "API route not found" }, { status: 404 });
  } catch (error) {
    return bitcoinError(error);
  }
}
