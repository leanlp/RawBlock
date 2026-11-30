import { NextResponse } from "next/server";
import { bitcoinError } from "@/lib/bitcoinResponses";
import { isAddress, isHash, readAddress, readTransaction } from "@/lib/bitcoinProviders";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  try {
    if (isHash(query) || isAddress(query)) {
      const reading = isHash(query) ? await readTransaction(query.toLowerCase()) : await readAddress(query);
      return NextResponse.json({ ...reading.value, provider: reading.source, observedAt: reading.observedAt });
    }
    return NextResponse.json({ error: "Enter a mainnet TxID or Bitcoin address" }, { status: 400 });
  } catch (error) {
    return bitcoinError(error);
  }
}
