#!/usr/bin/env node

const HOST = "www.rawblock.net";
const SITE_URL = `https://${HOST}`;
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || "f4a9c2e7b1084d6fa3c5e81290b7d4e1";
const KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`;
const SITEMAPS = [
  `${SITE_URL}/sitemap.xml`,
  `${SITE_URL}/sitemaps/en.xml`,
  `${SITE_URL}/sitemaps/es.xml`,
];

async function collectSitemapUrls() {
  const urls = new Set();
  for (const sm of SITEMAPS) {
    const res = await fetch(sm, { headers: { "User-Agent": "RawBlock-IndexNow/1.0" } });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${sm}: HTTP ${res.status}`);
    }
    const xml = await res.text();
    for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      urls.add(match[1].trim());
    }
  }
  return Array.from(urls);
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const keyCheck = await fetch(KEY_LOCATION, { headers: { "User-Agent": "RawBlock-IndexNow/1.0" } });
  if (!dryRun && (!keyCheck.ok || (await keyCheck.text()).trim() !== INDEXNOW_KEY)) {
    throw new Error(`IndexNow key file is not live at ${KEY_LOCATION} (status ${keyCheck.status}). Deploy first.`);
  }

  const urlList = await collectSitemapUrls();
  console.log(`Collected ${urlList.length} unique URLs from ${SITEMAPS.length} sitemaps.`);

  if (dryRun) {
    console.log("Dry run complete. First 5 URLs:", urlList.slice(0, 5));
    return;
  }

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key: INDEXNOW_KEY,
      keyLocation: KEY_LOCATION,
      urlList,
    }),
  });

  const body = await response.text();
  if (!response.ok) {
    throw new Error(`IndexNow submission failed: HTTP ${response.status} ${body}`);
  }
  console.log(`IndexNow accepted ${urlList.length} URLs (HTTP ${response.status}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
