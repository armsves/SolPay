"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EnsBadge, FlowRail, SolanaBadge } from "./ChainBadges";

type Token = {
  assetId: string;
  decimals: number;
  blockchain: string;
  symbol: string;
};

type PublicConfig = {
  parentEns?: string;
  controllerConfigured?: boolean;
  onChainMint?: boolean;
  intentsConfigured?: boolean;
};

const CHAIN_LABEL: Record<string, string> = {
  arb: "Arbitrum",
  op: "Optimism",
  base: "Base",
  eth: "Ethereum",
};

export function RequestPaymentForm() {
  const [amount, setAmount] = useState("10");
  const [solanaAddress, setSolanaAddress] = useState("");
  const [refundTo, setRefundTo] = useState("");
  const [originAsset, setOriginAsset] = useState("");
  const [tokens, setTokens] = useState<Token[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [result, setResult] = useState<{
    payUrl: string;
    ens: string;
    depositAddress: string;
    mintStatus?: string;
    txHash?: string | null;
  } | null>(null);

  useEffect(() => {
    void (async () => {
      const [cRes, tRes] = await Promise.all([
        fetch("/api/config"),
        fetch("/api/tokens?scope=origin"),
      ]);
      setConfig((await cRes.json()) as PublicConfig);
      const tJson = (await tRes.json()) as { tokens?: Token[] };
      const list = tJson.tokens ?? [];
      setTokens(list);
      const preferred =
        list.find((t) => t.symbol === "USDC" && t.blockchain === "arb") ??
        list.find((t) => t.symbol === "USDC" && t.blockchain === "op") ??
        list[0];
      if (preferred) setOriginAsset(preferred.assetId);
    })();
  }, []);

  const selected = useMemo(
    () => tokens.find((t) => t.assetId === originAsset),
    [tokens, originAsset],
  );

  const amountBaseUnits = useMemo(() => {
    if (!selected) return "";
    const [whole, frac = ""] = amount.trim().split(".");
    const padded = (frac + "0".repeat(selected.decimals)).slice(
      0,
      selected.decimals,
    );
    const raw = `${whole.replace(/\D/g, "") || "0"}${padded}`.replace(
      /^0+(?=\d)/,
      "",
    );
    return raw || "0";
  }, [amount, selected]);

  const createRequest = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      if (!solanaAddress.trim()) throw new Error("Enter your Solana address");
      if (!originAsset) throw new Error("Select a payment token");

      const reqRes = await fetch("/api/payment/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountBaseUnits,
          originAsset,
          solanaAddress: solanaAddress.trim(),
          ...(refundTo.trim() ? { refundTo: refundTo.trim() } : {}),
        }),
      });
      const data = (await reqRes.json()) as {
        payUrl?: string;
        ens?: string;
        depositAddress?: string;
        mint?: { status?: string; txHash?: string | null; error?: string };
        error?: string;
      };
      if (!reqRes.ok) throw new Error(data.error ?? "Payment request failed");

      setResult({
        payUrl: data.payUrl ?? `/pay/${data.ens}`,
        ens: data.ens ?? "",
        depositAddress: data.depositAddress ?? "",
        mintStatus: data.mint?.status,
        txHash: data.mint?.txHash ?? null,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment request failed");
    } finally {
      setLoading(false);
    }
  };

  const parentEns = config?.parentEns ?? "superteambk.eth";

  return (
    <div className="mx-auto w-full max-w-xl px-5 pb-16 pt-6">
      <div className="mb-4 flex flex-wrap gap-2">
        <EnsBadge size="sm" />
        <SolanaBadge size="sm" />
      </div>
      <p className="mb-3 font-[family-name:var(--font-mono)] text-xs tracking-[0.22em] text-[var(--ens)] uppercase">
        No wallet needed · backend mints ENS
      </p>
      <h1 className="font-[family-name:var(--font-display)] text-4xl md:text-5xl">
        Request payment
      </h1>
      <p className="mt-4 text-[var(--fg-muted)]">
        Enter your Solana address and amount. SolPay mints{" "}
        <span className="font-[family-name:var(--font-mono)] text-[var(--ens)]">
          pay-*.{parentEns}
        </span>{" "}
        on Sepolia and writes the Intents deposit address to ENS. No sign-in
        required.
      </p>
      <div className="mt-4">
        <FlowRail />
      </div>

      <div className="mt-8 space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--bg-panel)] p-6">
        <label className="block text-sm text-[var(--fg-muted)]">
          <span className="mb-1 inline-flex items-center gap-2">
            <SolanaBadge size="sm" />
            Settlement address (private)
          </span>
          <input
            value={solanaAddress}
            onChange={(e) => setSolanaAddress(e.target.value)}
            placeholder="Solana wallet…"
            className="mt-2 w-full rounded-xl border border-[var(--line-sol)] bg-[#0a0e1a] px-3 py-3 font-[family-name:var(--font-mono)] text-sm text-[var(--fg)] outline-none focus:border-[var(--solana)]"
          />
        </label>

        <label className="block text-sm text-[var(--fg-muted)]">
          Pay with (EVM L2)
          <select
            className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[#0a0e1a] px-3 py-3 text-[var(--fg)] outline-none focus:border-[var(--ens)]"
            value={originAsset}
            onChange={(e) => setOriginAsset(e.target.value)}
          >
            {tokens.map((t) => (
              <option key={t.assetId} value={t.assetId}>
                {t.symbol} · {CHAIN_LABEL[t.blockchain] ?? t.blockchain}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm text-[var(--fg-muted)]">
          Amount ({selected?.symbol ?? "token"})
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[#0a0e1a] px-3 py-3 text-[var(--fg)] outline-none focus:border-[var(--ens)]"
          />
        </label>

        <label className="block text-sm text-[var(--fg-muted)]">
          Refund wallet (EVM, optional)
          <input
            value={refundTo}
            onChange={(e) => setRefundTo(e.target.value)}
            placeholder="0x… (defaults to SolPay controller)"
            className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[#0a0e1a] px-3 py-3 font-[family-name:var(--font-mono)] text-sm text-[var(--fg)] outline-none focus:border-[var(--ens)]"
          />
        </label>

        <div className="rounded-lg border border-[var(--line)] bg-black/20 px-3 py-2 text-xs text-[var(--fg-muted)]">
          Backend mints ENS subdomain via controller key
          {config?.controllerConfigured && config.onChainMint
            ? " (configured)"
            : " — ENS_CONTROLLER_PRIVATE_KEY required"}
          {" · "}
          Intents: {config?.intentsConfigured ? "configured" : "missing API key"}
        </div>

        <button
          type="button"
          disabled={loading || !config?.intentsConfigured}
          onClick={() => void createRequest()}
          className="w-full rounded-xl bg-gradient-to-r from-[var(--ens)] to-[var(--solana)] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Creating ENS link…" : "Create payment link"}
        </button>

        {error && (
          <p className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">
            {error}
          </p>
        )}

        {result && (
          <div className="rounded-xl border border-[var(--line-sol)] bg-[var(--solana)]/10 p-4">
            <p className="text-sm text-[var(--solana-mint)]">
              ENS link ready:{" "}
              <span className="font-[family-name:var(--font-mono)] text-[var(--ens)]">
                {result.ens}
              </span>
            </p>
            {result.mintStatus && (
              <p className="mt-2 text-xs text-[var(--fg-muted)]">
                On-chain: {result.mintStatus}
                {result.txHash ? ` · tx ${result.txHash.slice(0, 10)}…` : ""}
              </p>
            )}
            <p className="mt-2 break-all font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
              Deposit: {result.depositAddress}
            </p>
            <Link
              href={result.payUrl}
              className="mt-3 inline-block text-[var(--ens)] underline"
            >
              Open pay page →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
