import "server-only";

import { getEnsPublicClient } from "./ens-client";
import {
  normalizeEns,
  SOLPAY_KEYS,
  type EnsPaymentRecord,
} from "./ens-records";

/** Read payment metadata from ENS text records (no Solana — never stored on-chain). */
export async function readPaymentFromEns(ensInput: string): Promise<EnsPaymentRecord> {
  const ens = normalizeEns(ensInput);
  const client = getEnsPublicClient();

  const readText = async (key: string) => {
    try {
      return (await client.getEnsText({ name: ens, key })) ?? null;
    } catch {
      return null;
    }
  };

  // addr record may mirror deposit address; prefer explicit text record
  let depositAddress = await readText(SOLPAY_KEYS.depositAddress);
  if (!depositAddress) {
    try {
      depositAddress = (await client.getEnsAddress({ name: ens })) ?? null;
    } catch {
      depositAddress = null;
    }
  }

  return {
    ens,
    depositAddress,
    amount: await readText(SOLPAY_KEYS.amount),
    amountFormatted: await readText(SOLPAY_KEYS.amountFormatted),
    originChain: await readText(SOLPAY_KEYS.originChain),
    originSymbol: await readText(SOLPAY_KEYS.originSymbol),
    refundTo: await readText(SOLPAY_KEYS.refundTo),
    createdAt: await readText(SOLPAY_KEYS.createdAt),
  };
}

export async function assertPaymentExists(ensInput: string): Promise<EnsPaymentRecord> {
  const record = await readPaymentFromEns(ensInput);
  if (!record.depositAddress) {
    throw new Error(`No payment request found for ${record.ens}`);
  }
  return record;
}
