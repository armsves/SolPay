# SolPay

Create **one-time ENS payment links** under **`superteambk.eth`**. Payers send USDC on Arbitrum/Optimism; settlement routes to a **private Solana address** via [Aurora confidential Intents](https://docs.intents.aurora.dev/). No database — deposit address and amount live on ENS.

## Flow

1. User enters amount, token, and private Solana address at `/request` (no wallet).
2. Backend requests a confidential Intents quote and mints `pay-{id}.superteambk.eth` on Sepolia via the controller key.
3. ENS text records store the deposit address, amount, token, and chain (never Solana).
4. Payers open `/pay/pay-{id}.superteambk.eth` — SolPay resolves Sepolia ENS and lets them connect a wallet to send USDC (wallets do not need Sepolia ENS support).

## Env (Vercel)

| Var | Required | Notes |
| --- | --- | --- |
| `INTENTS_API_KEY` | yes | [studio.aurora.dev](https://studio.aurora.dev/) |
| `ENS_CONTROLLER_PRIVATE_KEY` | yes | Parent owner of `superteambk.eth` (`0x955b…`) |
| `ENS_PARENT_NAME` | yes | default `superteambk.eth` |
| `ENS_CHAIN` | yes | `sepolia` |
| `ENS_ONCHAIN_MINT` | no | `false` disables on-chain mint (payment links won't work) |

## Deploy

```bash
npm install
npm run build
# push to GitHub → import on Vercel → add env vars → deploy
```

Set function duration ≥ 60s for `/api/payment/request` (subdomain mint + ENS records). `vercel.json` already sets this.

## Test payment (Arb/OP → Solana)

```bash
npm run test:payment:dry -- --refund 0xYourEvmWallet
npm run test:payment -- --chain arb --refund 0xYourEvmWallet
```

## Privacy

| Public (ENS) | Private |
| --- | --- |
| Subdomain name | Solana settlement address |
| Intents deposit address | Signed only at request time |
| Amount, token, chain | Confidential Intents route |
| Refund EVM address | — |

## API

| Route | Role |
| --- | --- |
| `POST /api/payment/request` | Quote, mint ENS subdomain + records (no auth) |
| `GET /api/payment?ens=` | Read payment metadata from ENS |
| `GET /api/status?depositAddress=` | Intents swap status |
| `GET /api/config` | Public app config |
