# Crypto Scanner AI — Website (`website/`)

Vercel-ready project website featuring:
- Overview of **Crypto Scanner AI**: hardware-adaptive tiers (`<4 GB` Android/Termux up to `128 GB+` Multi-GPU Institutional), Crypto + Gold/Silver (`PAXG`, `XAU`, `XAG`) + Stocks (`AAPL`, `TSLA`, `NVDA`, `SPY`), FinRL + GPU MLP & FinBERT NLP, separate Binance & Bybit Portfolio + Wealth Manager, optional Spot/Futures Auto-Trade (Default OFF), and HA failover cluster
- **Hardware Scaling Matrix** detailing `mobile_light`, `pro_quant`, `deep_quant`, `ultra_quant`, and `institutional_quant` (`128 GB+`)
- **Public Website & Project Info Repo**: [`financial-analysis07/market-gpt`](https://github.com/financial-analysis07/market-gpt) *(public showcase, architecture overview, donation portal & contributor onboarding — contains no private core trading source code)*
- **Private Core Codebase & Contributor Access Form** (`/api/contribute`): vetted collaborator onboarding for private source repo `financial-analysis07/market-analyser`
- **~$15,000 USDT Training & Compute Fundraiser** with budget breakdown & interactive progress bar
- **Multi-Chain Crypto Donation Panel** supporting BTC, SOL, ETH, BNB Chain (BEP20), Tron (TRC20 / TRX), and USDT / USDC
- **Top 10 Donors Hall of Fame** with rank badges, USDT totals, chains, notes, and social links

---

### Quick Start for Users (Zero Config • Zero Source Code)
All AI models, signal logic, and keys run privately on our VPS (`market-analyser`). Users simply visit **[https://marketgpt.in](https://marketgpt.in)** or clone this public client and run (zero `pip install` needed — connects to `https://marketgpt.in/api/market` automatically):

```bash
git clone https://github.com/financial-analysis07/market-gpt.git
cd market-gpt

# Zero-config interactive mode (connects to https://marketgpt.in):
python client/market_gpt_client.py

# Or single commands / live cluster stream:
python client/market_gpt_client.py top
python client/market_gpt_client.py breadth
python client/market_gpt_client.py cluster
python client/market_gpt_client.py watch
python client/market_gpt_client.py analyze BTC/USDT
```

---

## 1. Before Deploying: Set Your Real Wallet Addresses & Top Donors

Edit `website/data/site-config.js`:
1. Replace every `YOUR_*_ADDRESS` inside `wallets` with your actual deposit addresses (`TRC20`, `BEP20`, `SOL`, `BTC`, `ERC20`).
2. Update `fundraising.raisedUsd` (or set `autoFromDonors: true` to sum `topDonors`) toward `goalUsd: 15000`.
3. Update `topDonors` (ranks `#1`–`#10`) with verified donor names, amounts, and social URLs (`x`, `github`, `telegram`, `website`).
4. Update `project.contactEmail`.

---

## 2. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repository (or upload `website/` using Vercel CLI `npx vercel` inside `website/`).
2. Set **Root Directory** to `website` (Framework Preset: **Other** / static + serverless).
3. *(Recommended)* In Vercel **Project Settings → Environment Variables**, add:
   - `CONTRIB_TELEGRAM_BOT_TOKEN` — bot token to notify you when someone applies or submits a donor TXID
   - `CONTRIB_TELEGRAM_CHAT_ID` — your private numeric Telegram chat ID
   - *(Optional)* `CONTRIB_WEBHOOK_URL` — Discord / Slack webhook fallback
- *(Optional)* In Vercel **Project Settings → Environment Variables**, add:
  - `MARKET_GPT_SERVER_URL` & `MARKET_GPT_API_KEY` — enables the read-only `/api/market` thin-client proxy connected to your private server (`api_server.py`) without ever exposing secrets or source code.

---

## 3. Thin Public CLI Client (`client/market_gpt_client.py`)

Anyone can download and run [`client/market_gpt_client.py`](client/market_gpt_client.py) without seeing or editing any private quant engine code, model weights, or bot tokens (everything executes strictly on your private server via `api_server.py`):

```bash
export MARKET_GPT_SERVER_URL="https://your-private-server.example.com"
export MARKET_GPT_API_KEY="your-client-api-key"
python client/market_gpt_client.py top
python client/market_gpt_client.py breadth
python client/market_gpt_client.py analyze BTC/USDT
```
4. Click **Deploy**.
