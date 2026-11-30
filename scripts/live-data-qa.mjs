import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { expect } from "@playwright/test";
import { createLocaleContext, launchBrowser } from "./qa/runtime.mjs";

let app;
let browser;
let base;

before(async () => {
  app = spawn(process.execPath, [resolve("node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", "0"], {
    env: {
      ...process.env,
      NEXT_PUBLIC_API_URL: "http://127.0.0.1:1",
      RAWBLOCK_API_URL: "http://127.0.0.1:1",
      RAWBLOCK_HERO_API_URL: "https://invalid.invalid",
      RAWBLOCK_HERO_API_TOKEN: "invalid",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  base = await new Promise((resolveUrl, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error("Next.js test app did not start: " + output)), 20_000);
    const capture = chunk => {
      output = (output + chunk).slice(-8000);
      const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      if (url && /Ready in/.test(output)) {
        clearTimeout(timeout);
        resolveUrl(url);
      }
    };
    app.stdout.on("data", capture);
    app.stderr.on("data", capture);
    app.once("error", error => { clearTimeout(timeout); reject(error); });
    app.once("exit", code => { clearTimeout(timeout); reject(new Error(`App exited (${code}): ${output}`)); });
  });
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  if (app && app.exitCode === null && app.signalCode === null) {
    const exited = once(app, "exit");
    app.kill();
    await exited;
  }
});

test("mempool reconnects to the provider and retains HTTP snapshots", async t => {
  const context = await createLocaleContext(browser, { locale: "en", viewport: { width: 1280, height: 800 } });
  t.after(() => context.close());
  const page = await context.newPage();
  const txid = "a1".repeat(32);
  const sockets = [];
  const height = 980_000;
  await page.route("**/api/mempool-recent", route => route.fulfill({
    json: [{ txid, fee: 0.00001, size: 100 }],
    headers: { "X-RawBlock-Provider": "mempool.space", "X-RawBlock-Updated-At": new Date().toISOString() },
  }));
  await page.route("**/api/bitcoin/fee-blocks", route => route.fulfill({ json: {
    blocks: [{ nTx: 1, totalFees: 1000, medianFee: 10, blockVSize: 100 }],
  } }));
  await page.route("**/api/network-stats", route => route.fulfill({ json: { height, blocks: height } }));
  await page.routeWebSocket("wss://mempool.space/api/v1/ws", socket => {
    sockets.push(socket);
    socket.onMessage(message => {
      if (JSON.parse(message)["track-mempool-block"] !== 0) return;
      socket.send(JSON.stringify({ block: { height }, mempoolInfo: { size: 10 } }));
      socket.send(JSON.stringify({
        "projected-block-transactions": {
          index: 0, sequence: 1, blockTransactions: [[txid, 1000, 100, 50000, 10]],
        },
      }));
    });
  });

  await page.goto(base + "/explorer/mempool");
  const status = page.getByTestId("mempool-stream-status");
  const recent = page.getByTestId("mempool-recent-transactions");
  await expect(status).toContainText("mempool.space");
  await expect(recent).toContainText(txid);
  await expect(page.getByTestId("candidate-block-panel").getByRole("button", { name: "TreeMap" })).toBeVisible();
  await sockets[0].close();
  await expect(recent).toContainText(txid);
  await expect.poll(() => sockets.length).toBeGreaterThan(1);
  await expect(status).toContainText("mempool.space");
  assert.equal(new URL(page.url()).origin, base);
});
