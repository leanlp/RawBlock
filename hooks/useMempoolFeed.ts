"use client";

import { useEffect, useState } from "react";
import { MEMPOOL_STREAM_LEASE_MS, parseMempoolRows, parseSnapshotObservation } from "@/lib/mempoolFeed";
import type { MempoolTransaction } from "@/lib/mempoolFeed";

const socketUrl = "wss://mempool.space/api/v1/ws";
const snapshotInterval = 15_000;
type StreamStatus = "connecting" | "awaiting" | "live" | "retrying" | "offline";

export type ProjectedTransaction = { txid: string; fee: number; weight: number; feeRate: number };
export type ProjectedSummary = { nTx: number; totalFees: number; medianFee: number; blockVSize: number };
type ProjectedUpdate = {
  index: number;
  sequence: number;
  blockTransactions?: unknown[];
  delta?: { added?: unknown[]; removed?: string[]; changed?: Array<[string, number]> };
};

export function readProjectedTransaction(value: unknown): ProjectedTransaction | null {
  if (!Array.isArray(value)) return null;
  const [txid, fee, vsize, , feeRate] = value;
  if (typeof txid !== "string" || !/^[0-9a-f]{64}$/i.test(txid) ||
      ![fee, vsize, feeRate].every(number => Number.isFinite(number) && number >= 0) || vsize === 0) return null;
  return { txid, fee, weight: vsize * 4, feeRate };
}

function getProjectedSummary(raw?: ProjectedSummary[]) {
  const first = Array.isArray(raw) ? raw[0] : undefined;
  return first && [first.nTx, first.totalFees, first.medianFee, first.blockVSize]
    .every(value => typeof value === "number" && Number.isFinite(value) && value >= 0) ? first : null;
}

type PublicFrame = {
  "mempool-blocks"?: ProjectedSummary[];
  "projected-block-transactions"?: ProjectedUpdate;
  mempoolInfo?: { size?: number };
  blocks?: Array<{ height?: number }>;
  block?: { height?: number };
};

export function useMempoolFeed() {
  const [rows, setRows] = useState<MempoolTransaction[]>([]);
  const [snapshot, setSnapshot] = useState<{ provider: string; observedAt: number | null } | null>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(true);
  const [snapshotFailed, setSnapshotFailed] = useState(false);
  const [streamStatus, setStreamStatus] = useState<StreamStatus>("connecting");
  const [streamObservedAt, setStreamObservedAt] = useState<number | null>(null);
  const [mempoolCount, setMempoolCount] = useState<number | null>(null);
  const [projection, setProjection] = useState<ProjectedTransaction[]>([]);
  const [summary, setSummary] = useState<ProjectedSummary | null>(null);
  const [tip, setTip] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const scope = new AbortController();
    let activeSocket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let leaseTimer: ReturnType<typeof setTimeout>;
    let snapshotTimer: ReturnType<typeof setTimeout>;
    let failures = 0;
    let sequence: number | null = null;
    let summaryFromSocket = false;
    const projected = new Map<string, ProjectedTransaction>();

    async function refresh() {
      const signal = AbortSignal.any([scope.signal, AbortSignal.timeout(6000)]);
      const [recent, blocks] = await Promise.allSettled([
        fetch("/api/mempool-recent", { signal }).then(async response => {
          if (!response.ok) throw new Error("Snapshot unavailable");
          const parsed = parseMempoolRows(await response.json(), "btc");
          if (parsed === null) throw new Error("Invalid snapshot");
          return {
            rows: parsed,
            provider: response.headers.get("X-RawBlock-Provider") ?? "",
            observedAt: parseSnapshotObservation(response.headers.get("X-RawBlock-Updated-At"), Date.now()),
          };
        }),
        fetch("/api/bitcoin/fee-blocks", { signal }).then(async response => response.ok ? getProjectedSummary((await response.json()).blocks) : null),
      ]);
      if (scope.signal.aborted) return;
      if (recent.status === "fulfilled") {
        setRows(recent.value.rows);
        setSnapshot({ provider: recent.value.provider, observedAt: recent.value.observedAt });
      }
      setSnapshotFailed(recent.status !== "fulfilled");
      setSnapshotLoading(false);
      if (blocks.status === "fulfilled" && blocks.value) {
        const value = blocks.value;
        if (!summaryFromSocket) setSummary(value);
      }
      snapshotTimer = setTimeout(refresh, snapshotInterval);
    }

    function release() {
      const previous = activeSocket;
      activeSocket = null;
      summaryFromSocket = false;
      clearTimeout(leaseTimer);
      if (previous) {
        previous.onclose = null;
        previous.onerror = null;
        previous.close();
      }
    }

    function reconnect() {
      release();
      clearTimeout(reconnectTimer);
      if (scope.signal.aborted) return;
      setStreamStatus(navigator.onLine ? "retrying" : "offline");
      setMempoolCount(null);
      if (navigator.onLine) {
        reconnectTimer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** Math.min(failures++, 5)));
      }
    }

    function connect() {
      clearTimeout(reconnectTimer);
      if (scope.signal.aborted || activeSocket) return;
      if (!navigator.onLine) {
        setStreamStatus("offline");
        return;
      }
      setStreamStatus("connecting");
      projected.clear();
      sequence = null;
      const socket = new WebSocket(socketUrl);
      activeSocket = socket;
      leaseTimer = setTimeout(reconnect, 6000);

      socket.onopen = () => {
        if (activeSocket !== socket) return;
        setStreamStatus("awaiting");
        socket.send(JSON.stringify({ action: "want", data: ["blocks", "stats", "mempool-blocks"] }));
        socket.send(JSON.stringify({ "track-mempool-block": 0 }));
      };
      socket.onmessage = event => {
        if (activeSocket !== socket || typeof event.data !== "string") return;
        let frame: PublicFrame;
        try {
          const decoded = JSON.parse(event.data);
          if (decoded === null || typeof decoded !== "object") return;
          frame = decoded;
        } catch {
          return;
        }

        const count = frame.mempoolInfo?.size;
        const block = frame.block ?? (Array.isArray(frame.blocks) ? frame.blocks.at(-1) : undefined);
        const projectedSummary = getProjectedSummary(frame["mempool-blocks"]);
        const update = frame["projected-block-transactions"];
        if (typeof count === "number" && Number.isSafeInteger(count) && count >= 0) setMempoolCount(count);
        if (typeof block?.height === "number" && Number.isSafeInteger(block.height)) setTip(block.height);
        if (projectedSummary) {
          summaryFromSocket = true;
          setSummary(projectedSummary);
        }
        if (update?.index === 0 && Number.isSafeInteger(update.sequence)) {
          if (Array.isArray(update.blockTransactions)) {
            projected.clear();
            sequence = update.sequence;
          } else if (sequence === null || update.sequence !== sequence + 1 || !update.delta) {
            if (sequence !== null) socket.send(JSON.stringify({ "track-mempool-block": 0 }));
            sequence = null;
            return;
          }
          for (const txid of update.delta?.removed ?? []) projected.delete(txid);
          for (const [txid, feeRate] of update.delta?.changed ?? []) {
            const existing = projected.get(txid);
            if (existing && Number.isFinite(feeRate) && feeRate >= 0) projected.set(txid, { ...existing, feeRate });
          }
          for (const raw of update.blockTransactions ?? update.delta?.added ?? []) {
            const transaction = readProjectedTransaction(raw);
            if (transaction) projected.set(transaction.txid, transaction);
          }
          sequence = update.sequence;
          setProjection(Array.from(projected.values()).slice(0, 500));
        }
        if (count === undefined && !block && !projectedSummary && !update) return;
        failures = 0;
        setStreamStatus("live");
        setStreamObservedAt(Date.now());
        clearTimeout(leaseTimer);
        leaseTimer = setTimeout(reconnect, MEMPOOL_STREAM_LEASE_MS);
      };
      socket.onerror = reconnect;
      socket.onclose = reconnect;
    }

    window.addEventListener("offline", reconnect);
    window.addEventListener("online", connect);
    void refresh();
    connect();

    return () => {
      scope.abort();
      release();
      clearTimeout(reconnectTimer);
      clearTimeout(snapshotTimer);
      window.removeEventListener("offline", reconnect);
      window.removeEventListener("online", connect);
    };
  }, [attempt]);

  return { rows, snapshot, snapshotLoading, snapshotFailed, streamStatus, streamObservedAt, mempoolCount,
    projection, summary, tip, retry: () => setAttempt(value => value + 1) };
}
