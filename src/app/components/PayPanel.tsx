"use client";

import { useEffect, useState } from "react";

type PaymentRecord = {
  ens: string;
  depositAddress: string | null;
  amountFormatted: string | null;
  originSymbol: string | null;
  originChain: string | null;
};

export function PayPanel({ ens }: { ens: string }) {
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch(`/api/payment?ens=${encodeURIComponent(ens)}`);
        const data = (await res.json()) as PaymentRecord & { error?: string };
        if (!res.ok) throw new Error(data.error ?? "Payment not found");
        setPayment(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load");
      }
    })();
  }, [ens]);

  if (error) return <p className="p-8 text-red-400">{error}</p>;
  if (!payment) return <p className="p-8">Loading…</p>;

  return (
    <div className="mx-auto max-w-xl p-8">
      <h1 className="text-3xl">{payment.ens}</h1>
      <p className="mt-4">
        Send {payment.amountFormatted} {payment.originSymbol} on {payment.originChain}
      </p>
      <p className="mt-2 break-all font-mono text-sm">{payment.depositAddress}</p>
    </div>
  );
}
