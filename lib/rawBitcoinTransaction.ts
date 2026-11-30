import bitcore from "bitcore-lib";

export function decodeRawTransaction(hex: string) {
  const tx = new bitcore.Transaction(hex);
  if (tx.uncheckedSerialize().toLowerCase() !== hex) throw new Error("Invalid transaction encoding");
  const size = hex.length / 2;
  const baseSize = tx.toBuffer(true).length;
  const weight = baseSize * 3 + size;
  return {
    type: "transaction", txid: tx.id, version: tx.version, locktime: tx.nLockTime, size,
    weight, vsize: Math.ceil(weight / 4), hex, provider: "Local decoder",
    vin: tx.inputs.map((input: {
      prevTxId: Buffer; outputIndex: number; sequenceNumber: number;
      script: { toASM(): string }; _scriptBuffer: Buffer; getWitnesses(): Buffer[];
      isNull(): boolean;
    }) => ({
      txid: input.prevTxId.toString("hex"), vout: input.outputIndex, sequence: input.sequenceNumber,
      scriptSig: { hex: input._scriptBuffer.toString("hex"), asm: input.script?.toASM() ?? "" },
      txinwitness: input.getWitnesses().map(item => item.toString("hex")),
      ...(input.isNull() ? { coinbase: input._scriptBuffer.toString("hex") } : {}),
    })),
    vout: tx.outputs.map((output: {
      satoshis: number; script: { toHex(): string; toASM(): string; toAddress(): { toString(): string } | false };
    }, n: number) => ({
      n, value: output.satoshis / 100_000_000,
      scriptPubKey: { hex: output.script.toHex(), asm: output.script.toASM(),
        address: (output.script.toAddress() || undefined)?.toString() },
    })),
  };
}
