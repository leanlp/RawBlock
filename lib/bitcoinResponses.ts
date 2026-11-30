import { NextResponse } from "next/server";
import { BitcoinDataError } from "@/lib/bitcoinProviders";

export function bitcoinJson<T>(reading: { value: T; source: string; observedAt: number }, ttl = 15) {
  return NextResponse.json(reading.value, { headers: {
    "Cache-Control": `public, max-age=0, s-maxage=${ttl}, stale-while-revalidate=${ttl}`,
    "X-RawBlock-Data-Source": "public_api",
    "X-RawBlock-Provider": reading.source,
    "X-RawBlock-Updated-At": new Date(reading.observedAt).toISOString(),
  } });
}

export function bitcoinError(error: unknown) {
  const status = error instanceof BitcoinDataError ? error.status : 503;
  return NextResponse.json({
    error: status === 404 ? "Bitcoin data not found" : "Bitcoin data temporarily unavailable",
  }, { status, headers: { "Cache-Control": "no-store" } });
}
