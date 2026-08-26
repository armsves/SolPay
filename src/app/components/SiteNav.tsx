import Link from "next/link";
import { EnsBadge, SolanaBadge } from "./ChainBadges";

export function SiteNav() {
  return (
    <nav className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
      <Link href="/" className="group flex items-center gap-3">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--bg-panel)] text-lg font-bold"
          aria-hidden
        >
          <span className="bg-gradient-to-br from-[var(--ens)] to-[var(--solana)] bg-clip-text text-transparent">
            S
          </span>
        </span>
        <span className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--fg)]">
          SolPay
        </span>
      </Link>
      <div className="hidden items-center gap-2 sm:flex">
        <EnsBadge size="sm" />
        <SolanaBadge size="sm" />
      </div>
      <div className="flex items-center gap-4 text-sm">
        <Link
          href="/request"
          className="text-[var(--fg-muted)] transition hover:text-[var(--ens)]"
        >
          Create link
        </Link>
        <Link
          href="/"
          className="rounded-lg bg-gradient-to-r from-[var(--ens)] to-[var(--solana)] px-3 py-1.5 font-medium text-white shadow-[0_0_24px_rgba(82,152,255,0.25)]"
        >
          Pay someone
        </Link>
      </div>
    </nav>
  );
}
