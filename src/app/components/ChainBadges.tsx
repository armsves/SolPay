type BadgeProps = {
  size?: "sm" | "md";
};

export function EnsBadge({ size = "md" }: BadgeProps) {
  const cls =
    size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--ens)]/35 bg-[var(--ens)]/10 font-[family-name:var(--font-mono)] font-medium tracking-wide text-[var(--ens)] uppercase ${cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--ens)]" aria-hidden />
      ENS · Ethereum
    </span>
  );
}

export function SolanaBadge({ size = "md" }: BadgeProps) {
  const cls =
    size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--solana)]/35 bg-[var(--solana)]/10 font-[family-name:var(--font-mono)] font-medium tracking-wide text-[var(--solana)] uppercase ${cls}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-[var(--solana)] to-[var(--solana-mint)]"
        aria-hidden
      />
      Solana
    </span>
  );
}

export function FlowRail() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--fg-muted)]">
      <EnsBadge size="sm" />
      <span className="font-[family-name:var(--font-mono)] text-[var(--fg-muted)]">
        →
      </span>
      <span className="rounded-full border border-[var(--line)] bg-black/20 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[10px] tracking-wide text-[var(--fg)] uppercase">
        EVM USDC
      </span>
      <span className="font-[family-name:var(--font-mono)] text-[var(--fg-muted)]">
        →
      </span>
      <SolanaBadge size="sm" />
    </div>
  );
}
