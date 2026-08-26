"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { EnsBadge, FlowRail, SolanaBadge } from "./ChainBadges";

export function HomeClient() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const ens = query.trim().toLowerCase();
    if (!ens) return;
    router.push(`/pay/${encodeURIComponent(ens)}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pb-16 pt-6 md:pt-10">
      <header className="mb-14 max-w-3xl animate-[fadeUp_0.7s_ease_both]">
        <div className="mb-4 flex flex-wrap gap-2">
          <EnsBadge />
          <SolanaBadge />
        </div>
        <p className="mb-3 font-[family-name:var(--font-mono)] text-xs tracking-[0.22em] text-[var(--ens)] uppercase">
          Ethereum names · Solana settlement
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-5xl leading-[0.95] tracking-tight md:text-7xl">
          Pay with{" "}
          <span className="bg-gradient-to-r from-[var(--ens)] to-[var(--solana-mint)] bg-clip-text text-transparent">
            ENS
          </span>
          , settle on{" "}
          <span className="bg-gradient-to-r from-[var(--solana)] to-[var(--solana-mint)] bg-clip-text text-transparent">
            Solana
          </span>
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--fg-muted)] md:text-lg">
          Create a one-time{" "}
          <span className="font-[family-name:var(--font-mono)] text-[var(--ens)]">
            pay-*.superteambk.eth
          </span>{" "}
          link on Sepolia. Payers send USDC on Arbitrum or Optimism to the
          deposit address stored on ENS. Confidential Intents route settlement to
          your Solana wallet — never written on-chain.
        </p>
        <div className="mt-6">
          <FlowRail />
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/request"
            className="rounded-xl bg-gradient-to-r from-[var(--ens)] to-[var(--solana)] px-5 py-3 font-semibold text-white shadow-[0_8px_32px_rgba(82,152,255,0.2)] transition hover:brightness-110"
          >
            Create payment link
          </Link>
        </div>
      </header>

      <form
        onSubmit={onSearch}
        className="mb-12 flex max-w-xl flex-col gap-3 sm:flex-row animate-[fadeUp_0.75s_ease_0.05s_both]"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="pay-abc123.superteambk.eth"
          className="flex-1 rounded-xl border border-[var(--line)] bg-[#0a0e1a] px-4 py-3 font-[family-name:var(--font-mono)] text-[var(--fg)] outline-none focus:border-[var(--ens)]"
        />
        <button
          type="submit"
          className="rounded-xl border border-[var(--line-sol)] bg-[var(--solana)]/15 px-5 py-3 font-medium text-[var(--solana-mint)] transition hover:bg-[var(--solana)]/25"
        >
          Open pay page
        </button>
      </form>

      <section className="grid max-w-3xl gap-4 animate-[fadeUp_0.8s_ease_0.1s_both] md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-panel)] p-6">
          <div className="mb-3">
            <EnsBadge size="sm" />
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-xl text-[var(--ens)]">
            On Ethereum (ENS)
          </h2>
          <p className="mt-2 text-sm text-[var(--fg-muted)]">
            Payment links are ENS subdomains with public text records: deposit
            address, amount, token, and chain.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line-sol)] bg-[var(--bg-panel)] p-6">
          <div className="mb-3">
            <SolanaBadge size="sm" />
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-xl text-[var(--solana-mint)]">
            On Solana
          </h2>
          <p className="mt-2 text-sm text-[var(--fg-muted)]">
            Settlement address stays private. Intents swaps EVM USDC to Solana
            USDC confidentially after payment.
          </p>
        </div>
      </section>

      <style jsx global>{`
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
