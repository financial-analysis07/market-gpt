# Crypto Scanner AI — Website (`website/`)

Vercel-ready project website featuring:
- Overview of **Crypto Scanner AI**: hardware-adaptive tiers (`<4 GB` Android/Termux up to `128 GB+` Multi-GPU Institutional), Crypto + Gold/Silver (`PAXG`, `XAU`, `XAG`) + Stocks (`AAPL`, `TSLA`, `NVDA`, `SPY`), FinRL + GPU MLP & FinBERT NLP, separate Binance & Bybit Portfolio + Wealth Manager, optional Spot/Futures Auto-Trade (Default OFF), and HA failover cluster
- **Hardware Scaling Matrix** detailing `mobile_light`, `pro_quant`, `deep_quant`, `ultra_quant`, and `institutional_quant` (`128 GB+`)
- **Public Website & Project Info Repo**: [`financial-analysis07/market-gpt`](https://github.com/financial-analysis07/market-gpt) *(public showcase, architecture overview, donation portal & contributor onboarding — contains no private core trading source code)*
- **Private Core Codebase & Contributor Access Form** (`/api/contribute`): vetted collaborator onboarding for the invite-only private repository
- **~$15,000 USDT Training & Compute Fundraiser** with budget breakdown & interactive progress bar
- **Multi-Chain Crypto Donation Panel** supporting BTC, SOL, ETH, BNB Chain (BEP20), Tron (TRC20 / TRX), and USDT / USDC
- **Top 10 Donors Hall of Fame** with rank badges, USDT totals, chains, notes, and social links

---

### Website Purpose & Telegram Bot Access
Live coin/stock/gold analysis, futures alerts, and Wealth AI run **exclusively inside our Paid Telegram Bot** (not on the website and not via public API keys). Visitors use **[https://marketgpt.in](https://marketgpt.in)** to:
- Launch the **Telegram Bot** for the **3-Day Free Trial**, redeem limited-time **Promo Codes** (`/redeem CODE`), or subscribe
- Connect a **Cluster Device** (`python client/market_gpt_client.py join`) via the **1 Fixed Cluster-Only API**
- **Donate / Sponsor** toward the `$15,000 USDT` AI training fund & Top 10 Donors leaderboard
- **Apply to Contribute Code** to our invite-only private repository (repo details shared only upon approval)
- **Contact the Owner** (`/api/contribute` `kind: "contact"`) for trial/promo help or manual **owner-approved free VIP bot access** for heavy contributors / top sponsors

---

## 1. Before Deploying: Domain, Telegram Bot & Donation Settings

Edit `website/data/site-config.js`:
1. Update `project.websiteUrl` (currently `"https://marketgpt.in"`) whenever you switch domains.
2. Update `project.telegramBotUrl` (currently placeholder `"https://t.me/"`) to your official bot link (e.g. `"https://t.me/YourMarketGPTBot"`) and keep `project.telegramChannelUrl` pointing to your public/invite signals channel.
3. Replace every `YOUR_*_ADDRESS` inside `wallets` with your actual deposit addresses (`TRC20`, `BEP20`, `SOL`, `BTC`, `ERC20`).
4. Update `fundraising.raisedUsd` (or set `autoFromDonors: true` to sum `topDonors`) toward `goalUsd: 15000`.
5. Update `topDonors` (ranks `#1`–`#10`) with verified donor names, amounts, and social URLs (`x`, `github`, `telegram`, `website`).
6. Keep `project.contactEmail` empty (`""`) so your private email stays hidden. For the **fastest 1-line setup** without any backend env variables, paste a free key from [web3forms.com](https://web3forms.com) into `project.web3formsAccessKey` (or a Formspree endpoint in `project.formspreeUrl`). Or use the built-in `/api/contribute` Telegram/webhook relay below.

---

## 2. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repository (or upload `website/` using Vercel CLI `npx vercel` inside `website/`).
2. Set **Root Directory** to `website` (Framework Preset: **Other** / static + serverless).
3. *(Recommended)* In Vercel **Project Settings → Environment Variables**, add:
   - `CONTRIB_TELEGRAM_BOT_TOKEN` — bot token to notify you when someone applies or submits a donor TXID
   - `CONTRIB_TELEGRAM_CHAT_ID` — your private numeric Telegram chat ID
   - *(Optional)* `CONTRIB_WEBHOOK_URL` — Discord / Slack webhook fallback
- *(Fixed 1-Endpoint Cluster-Only API — VPS Now → 128 GB+ RAM Later)* Set `MARKET_GPT_SERVER_URL` & `MARKET_GPT_API_KEY` in Vercel Environment Variables so anyone can query `/api/market?action=cluster` / `?action=health` or join their 128 GB RAM / GPU / PC node via `python client/market_gpt_client.py join` (`cluster_join` / `cluster_heartbeat`) using one permanent URL (`https://marketgpt.in/api/market`). Coin analysis (`analyze` / `top` / `breadth`) is permanently blocked (`403`) on the public API because coin analysis runs exclusively in the Paid Telegram Bot.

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
