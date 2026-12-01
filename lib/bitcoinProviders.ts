import { normalizeHashrateToEh } from "@/lib/hashrate";

export const MEMPOOL = "mempool.space";
export const BLOCKSTREAM = "blockstream.info";
const SATS_PER_BTC = 100_000_000;
const MAX_LIVE_READING_AGE_MS = 120_000;
export const isHash = (value: string) => /^[a-f0-9]{64}$/i.test(value);
export const isAddress = (value: string) => /^(?:[13][1-9A-HJ-NP-Za-km-z]{25,34}|bc1[02-9ac-hj-np-z]{11,87})$/i.test(value);

export class BitcoinDataError extends Error {
  constructor(readonly status: number) {
    super(status === 404 ? "Bitcoin data not found" : "Bitcoin data provider unavailable");
  }
}

async function read<T>(
  source: typeof MEMPOOL | typeof BLOCKSTREAM,
  path: string,
  revalidate: number,
  parse: (response: Response) => Promise<T>,
  live = false,
) {
  const url = `https://${source}/api${path}`;
  const request = async (bypassCache: boolean) => {
    const response = await fetch(url, {
      ...(bypassCache ? { cache: "no-store" } : { next: { revalidate } }),
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) throw new BitcoinDataError(response.status === 404 ? 404 : 503);
    const now = Date.now();
    const timestamp = Date.parse(response.headers.get("date") ?? "");
    const age = Number(response.headers.get("age"));
    const observedAt = Math.min(
      now,
      Number.isFinite(timestamp) ? timestamp : now,
      Number.isFinite(age) && age >= 0 ? now - age * 1_000 : now,
    );
    return { response, observedAt };
  };

  let { response, observedAt } = await request(false);
  if (live && Date.now() - observedAt > MAX_LIVE_READING_AGE_MS) {
    await response.body?.cancel().catch(() => {});
    ({ response, observedAt } = await request(true));
    if (Date.now() - observedAt > MAX_LIVE_READING_AGE_MS) {
      await response.body?.cancel().catch(() => {});
      throw new BitcoinDataError(503);
    }
  }
  return { value: await parse(response), source, observedAt };
}

const json = <T>(r: Response): Promise<T> => r.json();
const plain = (r: Response) => r.text();
export const mempool = <T>(path: string, ttl: number, live = false) => read(MEMPOOL, path, ttl, json<T>, live);

async function esplora<T>(path: string, ttl: number, parse: (response: Response) => Promise<T>, live = false) {
  try {
    return await read(MEMPOOL, path, ttl, parse, live);
  } catch (primary) {
    try {
      return await read(BLOCKSTREAM, path, ttl, parse, live);
    } catch (backup) {
      if (primary instanceof BitcoinDataError && primary.status === 404 &&
          backup instanceof BitcoinDataError && backup.status === 404) throw primary;
      throw new BitcoinDataError(503);
    }
  }
}

export const readHeight = () => esplora("/blocks/tip/height", 15, async (response) => {
  const text = (await response.text()).trim();
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text))) throw new BitcoinDataError(503);
  return Number(text);
}, true);
export const readMempool = () => esplora<{ count: number; vsize: number }>("/mempool", 15, json, true);
export const readRecent = () => esplora<Array<{ txid: string; fee: number; vsize: number }>>("/mempool/recent", 15, json, true);

export async function readHashrate() {
  const reading = await mempool<{ currentHashrate: number; currentDifficulty: number }>("/v1/mining/hashrate/3d", 60, true);
  const hashrateEh = normalizeHashrateToEh(reading.value.currentHashrate, "H/s");
  if (hashrateEh === null) throw new BitcoinDataError(503);
  return { ...reading, value: { hashrateEh, difficulty: reading.value.currentDifficulty } };
}

export async function readFees() {
  function rate(fast: number, medium: number, slow: number) {
    if (![fast, medium, slow].every(value => Number.isFinite(value) && value >= 0)) {
      throw new BitcoinDataError(503);
    }
    return { fast, medium, slow };
  }
  try {
    return await read(MEMPOOL, "/v1/fees/precise", 20, async (response) => {
      const fees = await json<{ fastestFee: number; halfHourFee: number; hourFee: number }>(response);
      return rate(fees.fastestFee, fees.halfHourFee, fees.hourFee);
    }, true);
  } catch {
    return read(BLOCKSTREAM, "/fee-estimates", 20, async (response) => {
      const fees = await json<Record<string, number>>(response);
      return rate(fees["1"], fees["3"], fees["6"]);
    }, true);
  }
}

export type ConfirmedFeePoint = {
  timestamp: number;
  height: number;
  lower: number;
  median: number;
  upper: number;
};

export async function readConfirmedFees() {
  const reading = await mempool<Array<{
    timestamp: number; avgHeight: number; avgFee_25: number; avgFee_50: number; avgFee_75: number;
  }>>("/v1/mining/blocks/fee-rates/24h", 60, true);
  const value: ConfirmedFeePoint[] = reading.value.flatMap(point => {
    const { timestamp, avgHeight, avgFee_25: lower, avgFee_50: median, avgFee_75: upper } = point;
    if (!Number.isSafeInteger(timestamp) || timestamp <= 0 || !Number.isSafeInteger(avgHeight) ||
        ![lower, median, upper].every(item => Number.isFinite(item) && item >= 0) ||
        lower > median || median > upper) return [];
    return [{ timestamp: timestamp * 1000, height: avgHeight, lower, median, upper }];
  }).sort((a, b) => a.timestamp - b.timestamp);
  if (!value.length) throw new BitcoinDataError(503);
  return { ...reading, value };
}

type ChainBlock = {
  id: string; height: number; timestamp: number; mediantime: number; tx_count: number;
  version: number; bits: number; nonce: number; merkle_root: string; previousblockhash?: string;
  size: number; weight: number; extras?: { pool?: { name?: string }; coinbaseRaw?: string; avgFee?: number };
};

type ChainTx = {
  txid: string; version: number; locktime: number; size: number; weight: number; fee: number;
  status?: { confirmed: boolean; block_height?: number; block_time?: number; block_hash?: string };
  vin: Array<{
    txid?: string; vout?: number; scriptsig?: string; scriptsig_asm?: string;
    sequence: number; is_coinbase?: boolean; witness?: string[];
    prevout?: { value: number; scriptpubkey?: string; scriptpubkey_address?: string };
  }>;
  vout: Array<{
    value: number; scriptpubkey: string; scriptpubkey_asm?: string;
    scriptpubkey_address?: string; scriptpubkey_type?: string;
  }>;
};

function normalizeTx(tx: ChainTx) {
  return {
    txid: tx.txid, version: tx.version, locktime: tx.locktime, size: tx.size, weight: tx.weight,
    vsize: Math.ceil(tx.weight / 4), fee: tx.fee, isSegwit: tx.vin.some(input => Boolean(input.witness?.length)),
    vin: tx.vin.map(input => ({
      txid: input.txid, vout: input.vout, sequence: input.sequence, txinwitness: input.witness ?? [],
      scriptSig: { hex: input.scriptsig ?? "", asm: input.scriptsig_asm ?? "" },
      prevout: input.prevout,
      ...(input.is_coinbase ? { coinbase: input.scriptsig ?? "" } : {}),
    })),
    vout: tx.vout.map((output, n) => ({
      n, value: output.value / SATS_PER_BTC,
      scriptPubKey: { hex: output.scriptpubkey, asm: output.scriptpubkey_asm, type: output.scriptpubkey_type,
        address: output.scriptpubkey_address, addresses: output.scriptpubkey_address ? [output.scriptpubkey_address] : [] },
    })),
  };
}

export function readAddressTransactions(address: string) {
  return esplora<ChainTx[]>(`/address/${encodeURIComponent(address)}/txs`, 20, json);
}

export async function readTransaction(txid: string, includeHex = false) {
  const path = `/tx/${txid}`;
  const [tx, hex, tip] = await Promise.all([
    esplora<ChainTx>(path, 20, json),
    includeHex ? esplora(`${path}/hex`, 3600, plain).catch(() => null) : null,
    readHeight().catch(() => null),
  ]);
  const blockheight = tx.value.status?.block_height;
  const confirmations = tx.value.status?.confirmed && blockheight !== undefined
    ? (tip === null || tip.value < blockheight ? null : tip.value - blockheight + 1) : 0;
  return { ...tx, value: {
    type: "transaction", ...normalizeTx(tx.value), hex: hex?.value.trim(),
    blockheight, blocktime: tx.value.status?.block_time, blockhash: tx.value.status?.block_hash,
    confirmations, status: tx.value.status,
  } };
}

export async function readBlock(id: string) {
  const hash = isHash(id) ? id : (await esplora(`/block-height/${id}`, 20, plain)).value.trim();
  if (!isHash(hash)) throw new BitcoinDataError(503);
  const path = `/block/${hash}`;
  const [metadata, ids, firstPage] = await Promise.all([
    mempool<ChainBlock>(`/v1${path}`, 300).catch(() => esplora<ChainBlock>(path, 300, json)),
    esplora<string[]>(`${path}/txids`, 3600, json),
    esplora<ChainTx[]>(`${path}/txs`, 3600, json),
  ]);
  const block = metadata.value;
  const coinbase = firstPage.value[0];
  if (ids.value.length !== block.tx_count || !ids.value.every(isHash) || coinbase?.txid !== ids.value[0]) {
    throw new BitcoinDataError(503);
  }
  return { ...metadata, value: {
    hash: block.id, height: block.height, time: block.timestamp, mediantime: block.mediantime,
    version: block.version, bits: (block.bits >>> 0).toString(16).padStart(8, "0"), nonce: block.nonce,
    merkleroot: block.merkle_root, previousblockhash: block.previousblockhash,
    size: block.size, weight: block.weight, miner: block.extras?.pool?.name ?? "Unknown",
    averageFeeSats: block.extras?.avgFee,
    txCount: block.tx_count, reward: coinbase.vout.reduce((sats, output) => sats + output.value, 0) / SATS_PER_BTC,
    txids: ids.value, transactions: firstPage.value.map(normalizeTx),
  } };
}

export async function readMiners() {
  const tip = await readHeight();
  const chainWindow = async (response: Response) => {
    const blocks = await json<ChainBlock[]>(response);
    if (!Array.isArray(blocks) || !blocks.length || blocks.some((block, index) =>
      block?.height !== tip.value - index || !isHash(block.id) || !Number.isSafeInteger(block.timestamp)
    )) throw new BitcoinDataError(503);
    return blocks;
  };
  const reading = await read(MEMPOOL, `/v1/blocks/${tip.value}`, 25, chainWindow, true)
    .catch(() => read(BLOCKSTREAM, `/blocks/${tip.value}`, 25, chainWindow, true));
  const blocks = reading.value.map(block => ({
    height: block.height, hash: block.id, time: block.timestamp, miner: block.extras?.pool?.name ?? "Unknown", coinbaseHex: block.extras?.coinbaseRaw ?? "",
  }));
  const counts = new Map<string, number>();
  for (const block of blocks) counts.set(block.miner, (counts.get(block.miner) ?? 0) + 1);
  const distribution = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  return { ...reading, value: { blocks, distribution } };
}

type AddressStats = { funded_txo_sum: number; spent_txo_sum: number; funded_txo_count: number; spent_txo_count: number };
type Utxo = { txid: string; vout: number; value: number; status: { confirmed: boolean; block_height?: number } };

export async function readAddress(address: string) {
  const path = `/address/${encodeURIComponent(address)}`;
  const [summary, tip] = await Promise.all([
    esplora<{ chain_stats: AddressStats; mempool_stats: AddressStats }>(path, 20, json),
    readHeight().catch(() => null),
  ]);
  const { chain_stats: confirmed, mempool_stats: pending } = summary.value;
  const confirmedBalance = confirmed.funded_txo_sum - confirmed.spent_txo_sum;
  const utxoCount = confirmed.funded_txo_count - confirmed.spent_txo_count +
    pending.funded_txo_count - pending.spent_txo_count;
  const utxoResult = utxoCount > 0 ? await esplora<Utxo[]>(`${path}/utxo`, 20, json).catch(() => null) : null;
  const script = utxoResult?.value.length ? await optional(mempool<{ scriptPubKey?: string }>(`/v1/validate-address/${encodeURIComponent(address)}`, 3600)) : null;
  return { ...summary, value: {
    type: "address", address, balance: confirmedBalance / SATS_PER_BTC,
    pendingBalance: (pending.funded_txo_sum - pending.spent_txo_sum) / SATS_PER_BTC,
    utxoCount, totalUtxoCount: utxoCount, scanHeight: tip?.value ?? null,
    utxosAvailable: utxoCount === 0 || utxoResult !== null,
    utxos: (utxoResult?.value ?? []).map(utxo => ({
      txid: utxo.txid, vout: utxo.vout, amount: utxo.value / SATS_PER_BTC,
      height: utxo.status.block_height ?? null, confirmed: utxo.status.confirmed, scriptPubKey: script?.value.scriptPubKey ?? "",
    })),
  } };
}

export type ProviderReading<T> = Awaited<ReturnType<typeof mempool<T>>>;
export async function optional<T>(promise: Promise<T>): Promise<T | null> {
  return promise.catch(() => null);
}
