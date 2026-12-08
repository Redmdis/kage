# Kage — Solana memecoin terminal

**Live:** https://kagesol.com

Kage is a real-time terminal for Solana memecoins launched on pump.fun. It shows what just launched, what is about to graduate to a DEX, what already did and what is trending, with a risk audit for every token and trading from the user's own wallet.

![Kage](https://ronindigitals.com/img/case-kage.jpg)

## Features

- **Live columns:** new tokens, tokens about to graduate (bonding curve 30–99%), freshly graduated tokens, and trending tokens for 1h, 6h and 24h.
- **Risk badges on every card:** top-10 holder share, developer share, insiders, holder count, curve progress, 1h price change, paid DexScreener profile and RugCheck risk flags.
- **Token page:** chart, holders, latest trades, audit, developer wallet, pool info, and links to pump.fun, DexScreener, Bubblemaps, RugCheck and Solscan.
- **Trading from your own wallet:** Phantom, Solflare or Backpack, with buy, sell (25/50/75/100%) and ⚡ one-click buy. Routing goes through Jupiter, and keys never leave the wallet.
- **🎯 Sniper:** runs in the browser and buys new pump.fun launches that pass the user's filters. It sells automatically on take-profit, stop-loss or a time limit. The trading wallet is generated in the browser and its key is encrypted with the user's password (AES-GCM + PBKDF2).
- **Platform fee** of 0.75% is built into the same on-chain transaction: Jupiter `platformFeeBps` for manual trades, and an injected transfer for sniper trades.
- **5 languages:** RU, EN, LV, ES and 中文.

## Stack

| Part | Tech |
|---|---|
| Frontend | Vanilla JS, no build step, `@solana/web3.js` loaded on demand |
| Backend | Netlify Functions (`netlify/functions/api.mjs`): caching and aggregation |
| Data | GeckoTerminal, DexScreener, RugCheck, Jupiter, Solana RPC, PumpPortal WebSocket |
| Trading | Jupiter Swap API, PumpPortal `trade-local` |

## Run locally

```bash
npm i -g netlify-cli
netlify dev
```

## Disclaimer

This is not financial advice. Most memecoins go to zero. Only trade with money you can afford to lose.

---

Built by **[RONIN Digital](https://ronindigitals.com)**: web products, Web3 and AI automation.
