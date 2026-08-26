/** Text record keys written on payment-request subdomains (public metadata only). */
export const SOLPAY_KEYS = {
  depositAddress: "solpay.depositAddress",
  amount: "solpay.amount",
  amountFormatted: "solpay.amountFormatted",
  originChain: "solpay.originChain",
  originSymbol: "solpay.originSymbol",
  refundTo: "solpay.refundTo",
  createdAt: "solpay.createdAt",
} as const;

export type EnsPaymentRecord = {
  ens: string;
  depositAddress: string | null;
  amount: string | null;
  amountFormatted: string | null;
  originChain: string | null;
  originSymbol: string | null;
  refundTo: string | null;
  createdAt: string | null;
};

export function isValidSolanaAddress(address: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address.trim());
}

export function normalizeEns(ens: string): string {
  return ens.trim().toLowerCase();
}

export function paymentLabelFromNonce(nonce: string): string {
  const slug = nonce.replace(/-/g, "").slice(0, 10);
  return `pay-${slug}`;
}
