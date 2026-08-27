"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createPublicClient,
  createWalletClient,
  custom,
  formatUnits,
  type Address,
  type Hex,
} from "viem";
import { EnsBadge, FlowRail, SolanaBadge } from "./ChainBadges";
import { erc20Abi, PAY_CHAINS, type PayToken } from "@/lib/pay-chains";

type PaymentRecord = {
  ens: string;
  depositAddress: string | null;
  amount: string | null;
  amountFormatted: string | null;
  originChain: string | null;
  originSymbol: string | null;
  refundTo: string | null;
  createdAt: string | null;
  chainLabel?: string | null;
  payToken?: PayToken | null;
};

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

function getEthereum(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { ethereum?: EthereumProvider }).ethereum ?? null;
}

async function ensureChain(eth: EthereumProvider, chainId: number) {
  const hexId = `0x${chainId.toString(16)}`;
  const meta = Object.values(PAY_CHAINS).find((c) => c.chainId === chainId);
  try {
    await eth.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: hexId }],
    });
  } catch (err) {
    const code = (err as { code?: number })?.code;
    if (code !== 4902 || !meta) throw err;
    await eth.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: hexId,
          chainName: meta.chain.name,
          nativeCurrency: meta.chain.nativeCurrency,
          rpcUrls: [...meta.chain.rpcUrls.default.http],
          blockExplorerUrls: meta.chain.blockExplorers
            ? [meta.chain.blockExplorers.default.url]
            : [],
        },
      ],
    });
  }
}

function shorten(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function PayPanel({ ens }: { ens: string }) {
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [wallet, setWallet] = useState<Address | null>(null);
  const [paying, setPaying] = useState(false);
  const [txHash, setTxHash] = useState<Hex | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/payment?ens=${encodeURIComponent(ens)}`);
        const data = (await res.json()) as PaymentRecord & { error?: string };
        if (!res.ok) throw new Error(data.error ?? "Payment not found");
        setPayment(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load payment");
      } finally {
        setLoading(false);
      }
    })();
  }, [ens]);

  const pollStatus = useCallback(async () => {
    if (!payment?.depositAddress) return;
    setPolling(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/status?depositAddress=${encodeURIComponent(payment.depositAddress)}`,
      );
      const data = (await res.json()) as { status?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Status failed");
      setStatus(
        typeof data.status === "string"
          ? data.status
          : JSON.stringify(data, null, 2),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Status failed");
    } finally {
      setPolling(false);
    }
  }, [payment?.depositAddress]);

  const connect = async () => {
    setError(null);
    const eth = getEthereum();
    if (!eth) {
      setError("Install an EVM wallet (MetaMask, Rabby, etc.)");
      return;
    }
    const chainId = payment?.payToken?.chainId;
    if (chainId) await ensureChain(eth, chainId);
    const accounts = (await eth.request({
      method: "eth_requestAccounts",
    })) as string[];
    if (!accounts[0]) {
      setError("No account returned");
      return;
    }
    setWallet(accounts[0] as Address);
  };

  const pay = async () => {
    setPaying(true);
    setError(null);
    try {
      const eth = getEthereum();
      if (!eth) throw new Error("Wallet not available");
      if (!payment?.depositAddress || !payment.amount || !payment.payToken) {
        throw new Error("Payment details incomplete");
      }
      if (!/^\d+$/.test(payment.amount)) {
        throw new Error("Invalid payment amount");
      }

      await ensureChain(eth, payment.payToken.chainId);
      const accounts = (await eth.request({
        method: "eth_requestAccounts",
      })) as string[];
      const account = accounts[0] as Address | undefined;
      if (!account) throw new Error("Connect a wallet first");
      setWallet(account);

      const chainMeta = PAY_CHAINS[payment.payToken.blockchain];
      if (!chainMeta) {
        throw new Error(`Unsupported payment chain: ${payment.payToken.blockchain}`);
      }

      const walletClient = createWalletClient({
        account,
        chain: chainMeta.chain,
        transport: custom(eth as never),
      });
      const publicClient = createPublicClient({
        chain: chainMeta.chain,
        transport: custom(eth as never),
      });

      const amount = BigInt(payment.amount);
      const to = payment.depositAddress as Address;
      let hash: Hex;

      if (payment.payToken.contractAddress) {
        const balance = await publicClient.readContract({
          address: payment.payToken.contractAddress,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [account],
        });
        if (balance < amount) {
          throw new Error(
            `Insufficient ${payment.payToken.symbol}. Need ${payment.amountFormatted ?? payment.amount}, wallet has ${formatUnits(balance, payment.payToken.decimals)}.`,
          );
        }
        hash = await walletClient.writeContract({
          address: payment.payToken.contractAddress,
          abi: erc20Abi,
          functionName: "transfer",
          args: [to, amount],
        });
      } else {
        const balance = await publicClient.getBalance({ address: account });
        if (balance < amount) {
          throw new Error(
            `Insufficient ${payment.payToken.symbol} for this payment.`,
          );
        }
        hash = await walletClient.sendTransaction({ to, value: amount });
      }

      setTxHash(hash);
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") {
        throw new Error(`Payment transaction reverted (${hash})`);
      }
      await pollStatus();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment failed");
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center text-[var(--fg-muted)]">
        Resolving Sepolia ENS…
      </div>
    );
  }

  if (error && !payment) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl">{ens}</h1>
        <p className="mt-4 text-[var(--danger)]">{error}</p>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          Ask them to create a payment link at /request first.
        </p>
      </div>
    );
  }

  if (!payment?.depositAddress) return null;

  const chainLabel =
    payment.chainLabel ??
    PAY_CHAINS[payment.originChain ?? ""]?.label ??
    payment.originChain ??
    "EVM";
  const explorer =
    payment.payToken && PAY_CHAINS[payment.payToken.blockchain]?.explorerTx;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-10 md:py-14">
      <header className="mb-10 max-w-2xl">
        <div className="mb-4 flex flex-wrap gap-2">
          <EnsBadge size="sm" />
        </div>
        <p className="mb-3 font-[family-name:var(--font-mono)] text-xs tracking-[0.22em] text-[var(--ens)] uppercase">
          Pay via ENS · settles on Solana
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-5xl tracking-tight text-[var(--ens)] md:text-6xl">
          {payment.ens}
        </h1>
        <p className="mt-4 text-[var(--fg-muted)]">
          Send {payment.amountFormatted ?? payment.amount}{" "}
          {payment.originSymbol ?? "USDC"} on {chainLabel}. SolPay resolves this
          Sepolia ENS name for you — wallets never need to.
        </p>
        <div className="mt-4">
          <FlowRail />
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-[var(--ens)]/35 bg-[var(--ens)]/5 p-6 md:p-8">
          <p className="text-xs tracking-wide text-[var(--ens)] uppercase">
            Pay in wallet
          </p>
          <p className="mt-3 text-3xl font-[family-name:var(--font-display)]">
            {payment.amountFormatted ?? payment.amount}{" "}
            {payment.originSymbol}
          </p>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{chainLabel}</p>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => void connect()}
              className="rounded-xl border border-[var(--line)] px-4 py-3 text-sm text-[var(--fg)] hover:border-[var(--ens)]"
            >
              {wallet ? shorten(wallet) : `Connect wallet (${chainLabel})`}
            </button>
            <button
              type="button"
              disabled={paying || !payment.payToken}
              onClick={() => void pay()}
              className="rounded-xl bg-gradient-to-r from-[var(--ens)] to-[var(--solana)] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {paying
                ? "Confirm in wallet…"
                : `Pay ${payment.amountFormatted ?? ""} ${payment.originSymbol ?? ""}`}
            </button>
          </div>

          {!payment.payToken && (
            <p className="mt-3 text-sm text-[var(--danger)]">
              Could not resolve the payment token. Try again later.
            </p>
          )}

          {txHash && (
            <p className="mt-4 break-all font-[family-name:var(--font-mono)] text-xs text-[var(--ok)]">
              Sent{" "}
              {explorer ? (
                <a
                  href={explorer(txHash)}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {shorten(txHash)}
                </a>
              ) : (
                shorten(txHash)
              )}
            </p>
          )}

          <dl className="mt-6 grid gap-3 text-sm">
            <div>
              <dt className="text-[var(--fg-muted)]">Intents deposit</dt>
              <dd className="break-all font-[family-name:var(--font-mono)] text-xs">
                {payment.depositAddress}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={polling}
            onClick={() => void pollStatus()}
            className="mt-4 rounded-lg border border-[var(--line)] px-3 py-2 text-sm disabled:opacity-50"
          >
            {polling ? "Checking…" : "Check Intents status"}
          </button>

          {status && (
            <pre className="mt-4 overflow-x-auto rounded-lg bg-black/30 p-3 font-[family-name:var(--font-mono)] text-xs text-[var(--ok)]">
              {status}
            </pre>
          )}

          {error && payment && (
            <p className="mt-4 text-sm text-[var(--danger)]">{error}</p>
          )}
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-[var(--line-sol)] bg-[var(--bg-panel)] p-6">
            <div className="mb-3">
              <SolanaBadge size="sm" />
            </div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--solana-mint)]">
              Cross-chain privacy
            </h2>
            <ul className="mt-4 space-y-2 text-sm text-[var(--fg-muted)]">
              <li>
                ENS name:{" "}
                <span className="text-[var(--ens)]">{payment.ens}</span>
              </li>
              <li>
                Solana wallet:{" "}
                <span className="text-[var(--solana-mint)]">hidden</span>
              </li>
              <li>
                Route:{" "}
                <span className="text-[var(--solana)]">
                  confidential Intents
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-panel)] p-6 text-sm text-[var(--fg-muted)]">
            <p>
              Sepolia ENS is resolved by SolPay, not your wallet. Connecting
              sends {payment.originSymbol ?? "USDC"} on {chainLabel} to the
              Intents deposit address. Settlement lands on Solana.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
