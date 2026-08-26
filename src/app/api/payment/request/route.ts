import { NextResponse } from "next/server";
import { isAddress, type Address } from "viem";
import {
  getControllerAddress,
  getParentEnsName,
  mintPaymentRequestSubdomain,
} from "@/lib/ens-subdomain";
import {
  isValidSolanaAddress,
  paymentLabelFromNonce,
} from "@/lib/ens-records";
import {
  listTokens,
  redactRecipient,
  requestConfidentialQuote,
} from "@/lib/intents";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = {
  amount: string;
  originAsset: string;
  solanaAddress: string;
  refundTo?: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;

    if (!body.amount || !body.originAsset || !body.solanaAddress) {
      return NextResponse.json(
        { error: "amount, originAsset, and solanaAddress are required" },
        { status: 400 },
      );
    }

    if (!/^\d+$/.test(body.amount)) {
      return NextResponse.json(
        { error: "amount must be base units integer string" },
        { status: 400 },
      );
    }

    if (!isValidSolanaAddress(body.solanaAddress)) {
      return NextResponse.json(
        { error: "Invalid Solana address" },
        { status: 400 },
      );
    }

    const refundRaw = body.refundTo?.trim();
    const refundTo = (
      refundRaw && isAddress(refundRaw)
        ? refundRaw
        : getControllerAddress()
    ) as Address | null;

    if (!refundTo) {
      return NextResponse.json(
        {
          error:
            "refundTo must be a valid EVM address, or set ENS_CONTROLLER_PRIVATE_KEY on the server",
        },
        { status: 400 },
      );
    }

    const solanaAddress = body.solanaAddress.trim();
    const requestId = crypto.randomUUID();
    const label = paymentLabelFromNonce(requestId);
    const parentEns = getParentEnsName();
    const ens = `${label}.${parentEns}`;

    const quote = await requestConfidentialQuote({
      amount: body.amount,
      originAsset: body.originAsset,
      solanaRecipient: solanaAddress,
      refundTo,
      dry: false,
    });

    const depositAddress = quote.quote.depositAddress;
    if (!depositAddress) {
      throw new Error("Intents quote did not return a deposit address");
    }

    const tokens = await listTokens();
    const originToken = tokens.find((t) => t.assetId === body.originAsset);

    const mint = await mintPaymentRequestSubdomain({
      label,
      metadata: {
        depositAddress: depositAddress as Address,
        amount: body.amount,
        amountFormatted: quote.quote.amountInFormatted,
        originChain: originToken?.blockchain ?? "evm",
        originSymbol: originToken?.symbol ?? "TOKEN",
        refundTo,
        createdAt: new Date().toISOString(),
      },
    });

    if (mint.status === "failed") {
      return NextResponse.json(
        {
          error: mint.error ?? "Failed to mint payment subdomain on ENS",
          ens,
          quote: redactRecipient(
            {
              depositAddress,
              amountInFormatted: quote.quote.amountInFormatted,
              amountOutFormatted: quote.quote.amountOutFormatted,
            },
            solanaAddress,
          ),
        },
        { status: 500 },
      );
    }

    if (mint.status === "skipped") {
      return NextResponse.json(
        {
          error:
            mint.error ??
            "ENS mint skipped — set ENS_CONTROLLER_PRIVATE_KEY and ENS_ONCHAIN_MINT=true",
        },
        { status: 503 },
      );
    }

    const safeQuote = redactRecipient(
      quote as unknown as Record<string, unknown>,
      solanaAddress,
    );

    return NextResponse.json({
      ok: true,
      ens,
      payUrl: `/pay/${encodeURIComponent(ens)}`,
      depositAddress,
      amountFormatted: quote.quote.amountInFormatted,
      amountOutFormatted: quote.quote.amountOutFormatted,
      originChain: originToken?.blockchain ?? null,
      originSymbol: originToken?.symbol ?? null,
      mint,
      quote: safeQuote,
      note: "Solana settlement is confidential — only the deposit address is on ENS.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Payment request failed",
      },
      { status: 400 },
    );
  }
}
