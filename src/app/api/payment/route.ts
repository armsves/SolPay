import { NextResponse } from "next/server";
import { isAddress, type Address } from "viem";
import { readPaymentFromEns } from "@/lib/ens-payment";
import { listTokens } from "@/lib/intents";
import { PAY_CHAINS } from "@/lib/pay-chains";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ens = searchParams.get("ens");
    if (!ens) {
      return NextResponse.json({ error: "ens query param is required" }, { status: 400 });
    }

    const record = await readPaymentFromEns(ens);
    if (!record.depositAddress) {
      return NextResponse.json(
        { error: `No payment request found for ${record.ens}` },
        { status: 404 },
      );
    }

    const chainKey = (record.originChain ?? "").toLowerCase();
    const payChain = PAY_CHAINS[chainKey] ?? null;
    let payToken = null;

    if (payChain && record.originSymbol) {
      const tokens = await listTokens();
      const match = tokens.find(
        (t) =>
          t.blockchain === chainKey &&
          t.symbol.toUpperCase() === record.originSymbol!.toUpperCase() &&
          Boolean(t.contractAddress),
      );
      const contract =
        match?.contractAddress && isAddress(match.contractAddress)
          ? (match.contractAddress as Address)
          : null;
      payToken = {
        symbol: match?.symbol ?? record.originSymbol,
        decimals: match?.decimals ?? 6,
        blockchain: chainKey,
        contractAddress: contract,
        chainId: payChain.chainId,
      };
    }

    return NextResponse.json({
      ...record,
      payToken,
      chainLabel: payChain?.label ?? record.originChain,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to read payment from ENS",
      },
      { status: 500 },
    );
  }
}
