import assert from "node:assert/strict";
import { readConfirmedFees, readFees, readMiners } from "../lib/bitcoinProviders";
import {
  displayableHeroReading,
  isHeroReadingFresh,
  mergeHeroCore,
  NETWORK_FRESH_MS,
  updateHeroReading,
  type HeroCoreMetrics,
  type HeroReading,
} from "../lib/heroMetrics";
import {
  parseHeroHistory,
  parseHeroNetworkStats,
  parseHeroRecent,
  parseHeroVitals,
} from "../lib/heroMetrics.server";

const now = Date.parse("2026-11-11T02:00:00Z");
const reading: HeroReading<number> = {
  value: 975_371,
  source: "node",
  observedAt: now - 5_000,
  retrievedAt: now - 2_000,
  fromDisk: false,
};

assert.equal(isHeroReadingFresh(reading, now, NETWORK_FRESH_MS), true);
assert.equal(isHeroReadingFresh({ ...reading, source: "fallback" }, now, NETWORK_FRESH_MS), true);
assert.equal(isHeroReadingFresh({ ...reading, source: "unknown" }, now, NETWORK_FRESH_MS), false);
assert.equal(isHeroReadingFresh({ ...reading, observedAt: null }, now, NETWORK_FRESH_MS), false);
assert.equal(isHeroReadingFresh({ ...reading, fromDisk: true }, now, NETWORK_FRESH_MS), false);
assert.equal(isHeroReadingFresh({ ...reading, lastKnown: true }, now, NETWORK_FRESH_MS), false);
assert.equal(displayableHeroReading({ ...reading, observedAt: now - 301_000 }, now), null);
assert.equal(displayableHeroReading({ ...reading, observedAt: null, retrievedAt: now - 301_000 }, now), null);

const retained = updateHeroReading(reading, null, now);
assert.equal(retained?.value, 975_371);
assert.equal(retained?.observedAt, reading.observedAt);
assert.equal(retained?.lastKnown, true);
assert.equal(updateHeroReading(reading, { ...reading, value: 975_370, observedAt: now - 10_000 }, now)?.value, 975_371);
assert.equal(updateHeroReading(reading, { ...reading, value: 975_372, observedAt: now }, now)?.value, 975_372);

const empty: HeroReading<[]> = { ...reading, value: [] };
assert.deepEqual(updateHeroReading(null, empty, now)?.value, []);
const zero: HeroReading<number> = { ...reading, value: 0 };
assert.equal(updateHeroReading(null, zero, now)?.value, 0);

const prior: HeroCoreMetrics = { height: reading, hashrate: null, fees: null, mempool: null, checkedAt: now };
const incoming: HeroCoreMetrics = { height: null, hashrate: { ...reading, value: 954 }, fees: null, mempool: null, checkedAt: now };
const merged = mergeHeroCore(prior, incoming);
assert.equal(merged.height?.lastKnown, true);
assert.equal(merged.height?.observedAt, reading.observedAt);
assert.equal(merged.hashrate?.value, 954);

assert.equal(parseHeroNetworkStats({ height: null }), null);
assert.equal(parseHeroNetworkStats({ height: "" }), null);
assert.equal(parseHeroNetworkStats({ height: -1 }), null);
assert.equal(parseHeroNetworkStats({ height: 975_371 })?.height, 975_371);
assert.equal(parseHeroNetworkStats({ height: 0 })?.height, 0);
assert.deepEqual(parseHeroVitals({ mempool: { size: 0, bytes: 0 } }), { count: 0, vsizeMb: 0 });
assert.equal(parseHeroVitals({ mempool: { size: null, bytes: null } }), null);
assert.deepEqual(parseHeroRecent([]), []);
assert.equal(parseHeroRecent({ txid: "a".repeat(64) }), null);
assert.equal(parseHeroRecent([{ txid: "a".repeat(60) }]), null);
const transactions = parseHeroRecent([{ txid: "a".repeat(64), fee: 0.00000001, size: 100 }]);
assert.equal(transactions?.[0]?.feeSat, 1);
assert.equal(transactions?.[0]?.feeRate, 0.01);
assert.equal(transactions?.[0]?.time, null);
assert.equal(parseHeroRecent([{ txid: "b".repeat(64), fee: Number.MAX_SAFE_INTEGER }])?.[0]?.feeSat, null);
assert.deepEqual(parseHeroHistory([]), []);
assert.equal(parseHeroHistory([{ timestamp: now, fast: 1, medium: 1 }]), null);
assert.deepEqual(parseHeroHistory([
  { timestamp: now, fast: 1, medium: 0.5, slow: 0 },
  { timestamp: now, fast: 2, medium: 1, slow: 0 },
]), [{ timestamp: now, fast: 2, medium: 1, slow: 0 }]);

async function testProviderFallback() {
  const realFetch = globalThis.fetch;
  const seen: string[] = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    seen.push(url);
    if (url.includes("mempool.space") && url.includes("/fees/precise")) return new Response(null, { status: 429 });
    if (url.includes("blockstream.info")) return Response.json({ "1": 3, "3": 2, "6": 1 });
    if (url.includes("/fee-rates/24h")) return Response.json([{
      timestamp: 1796050500, avgHeight: 978204, avgFee_25: 1, avgFee_50: 2, avgFee_75: 3,
    }]);
    throw new Error("Unexpected provider URL");
  };
  try {
    const { source, value } = await readFees();
    assert.equal(source, "blockstream.info");
    assert.deepEqual(value, { fast: 3, medium: 2, slow: 1 });
    assert.equal(seen.length, 2);
    const { value: points } = await readConfirmedFees();
    assert.deepEqual(points[0], { timestamp: 1796050500000, height: 978204, lower: 1, median: 2, upper: 3 });
    globalThis.fetch = async () => new Response(null, { status: 503 });
    await assert.rejects(readFees());
    await assert.rejects(readConfirmedFees());
  } finally {
    globalThis.fetch = realFetch;
  }
}

async function testBlockFeedFreshness() {
  const realFetch = globalThis.fetch;
  const tipHeight = 978_316;
  const oldHeight = 978_209;
  const liveDate = new Date().toUTCString();
  const oldDate = new Date(Date.now() - 18 * 60 * 60 * 1_000).toUTCString();
  const block = (height: number) => ({ id: "a".repeat(64), height, timestamp: 1_796_119_881 });
  const seen: Array<{ path: string; host: string; bypassed: boolean }> = [];
  let staleBackup = false;
  globalThis.fetch = async (input, init) => {
    const { pathname: path, hostname: host } = new URL(String(input));
    const bypassed = init?.cache === "no-store";
    seen.push({ path, host, bypassed });
    if (path === "/api/blocks/tip/height") {
      return new Response(String(bypassed ? tipHeight : oldHeight), { headers: { date: bypassed ? liveDate : oldDate } });
    }
    if (host === "mempool.space" && path === `/api/v1/blocks/${tipHeight}`) {
      return Response.json([block(oldHeight)], { headers: { date: liveDate } });
    }
    if (host === "blockstream.info" && path === `/api/blocks/${tipHeight}`) {
      return Response.json([block(tipHeight)], { headers: { date: staleBackup ? oldDate : liveDate } });
    }
    throw new Error("Unexpected provider URL");
  };
  try {
    const { source, value } = await readMiners();
    assert.equal(source, "blockstream.info");
    assert.equal(value.blocks[0].height, tipHeight);
    assert.deepEqual(seen.map(({ path, bypassed }) => [path, bypassed]), [
      ["/api/blocks/tip/height", false],
      ["/api/blocks/tip/height", true],
      [`/api/v1/blocks/${tipHeight}`, false],
      [`/api/blocks/${tipHeight}`, false],
    ]);
    staleBackup = true;
    await assert.rejects(readMiners(), { status: 503 });
    assert.equal(seen.at(-1)?.bypassed, true);
  } finally {
    globalThis.fetch = realFetch;
  }
}

void testProviderFallback()
  .then(testBlockFeedFreshness)
  .then(() => console.log("Hero metrics, provider fallback and block freshness regression checks passed."));
