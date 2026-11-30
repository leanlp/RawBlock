import { NextResponse } from "next/server";
import { bitcoinError } from "@/lib/bitcoinResponses";
import { isAddress, isHash, readAddress, readTransaction } from "@/lib/bitcoinProviders";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim() : "";

  try {
    if (isHash(query) || isAddress(query)) {
      const reading = isHash(query) ? await readTransaction(query.toLowerCase(), true) : await readAddress(query);
      return NextResponse.json({ ...reading.value, provider: reading.source, observedAt: reading.observedAt });
    }
    if (query.length >= 20 && query.length <= 800_000 && query.length % 2 === 0 && /^[0-9a-f]+$/i.test(query)) {
      try {
        const { decodeRawTransaction } = await import("@/lib/rawBitcoinTransaction");
        return NextResponse.json(decodeRawTransaction(query.toLowerCase()));
      } catch {
        return NextResponse.json({ error: "Invalid raw Bitcoin transaction" }, { status: 400 });
      }
    }
    return NextResponse.json({ error: "Enter a mainnet TxID, Bitcoin address, or raw transaction hex" }, { status: 400 });
  } catch (error) {
    return bitcoinError(error);
  }
}
