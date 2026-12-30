# Market-GPT — Complete Cluster Setup Guide (`setupcluster.md`)

**Market-GPT** uses **1 Permanent Public Cluster API** (`https://marketgpt.in/api/market`) backed by one always-on **Main Device** (**VPS now → upgrading to a 128 GB+ RAM GPU server later**).

> **Important:** Live coin/gold/stock analysis, futures alerts, `/redeem` promo codes, and the **3-Day Free Trial** run **strictly inside the Paid Telegram Bot** — never via the website or public cluster API.

---

## Part 1: For Everyone — Join as a Cluster Helper Device (Zero Setup Secrets)

Any Windows, Linux, macOS, Termux, or **128 GB+ RAM / NVIDIA GPU** machine can join the Market-GPT cluster pool without seeing core strategy code, model weights, or keys.

### Requirements
- Python **3.8+** (`python --version` or `python3 --version`)
- Git
- **Zero `pip install` needed** (uses Python standard library only)

### Step-by-Step Setup

1. **Clone the Market-GPT repository:**
   ```bash
   git clone https://github.com/financial-analysis07/market-gpt.git
   cd market-gpt
   ```

2. **Test your connection to the fixed Cluster API (`cluster` & `health`):**
   ```bash
   python client/market_gpt_client.py cluster
   python client/market_gpt_client.py health
   ```

3. **Join as a Live Cluster Helper Node (45s automatic heartbeat):**
   ```bash
   python client/market_gpt_client.py join
   ```
   Optional flags:
   ```bash
   # Give your server a custom alias (e.g. if you run a 128 GB RAM GPU workstation):
   python client/market_gpt_client.py join --name my-128gb-gpu

   # Single registration check & exit (for quick verification):
   python client/market_gpt_client.py join --once

   # Adjust heartbeat interval (minimum 15s, default 45s):
   python client/market_gpt_client.py join --interval 60
   ```
   What happens automatically:
   - Detects your host **RAM GB**, **CPU cores**, OS/architecture, and **NVIDIA GPU VRAM** (`nvidia-smi` if installed).
   - Registers your node on `https://marketgpt.in/api/market?action=cluster_join` and sends heartbeats every 45s (`cluster_heartbeat`).
   - Your device immediately appears under **Cluster Helpers Online** on `https://marketgpt.in/#public-cluster`.

4. **Monitor Live Cluster Pool Continuously (`watch`):**
   ```bash
   python client/market_gpt_client.py watch
   ```

### Optional Linux Background Service (`systemd`) on Your Helper Server
To keep a Linux helper box running 24/7 after closing SSH:
```bash
sudo tee /etc/systemd/system/marketgpt-cluster.service >/dev/null <<'EOF'
[Unit]
Description=Market-GPT Cluster Helper Node
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/market-gpt
ExecStart=/usr/bin/python3 /opt/market-gpt/client/market_gpt_client.py join
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now marketgpt-cluster
sudo systemctl status marketgpt-cluster
```

### Linux / Mac / Windows Cheat Sheet
- **Linux / macOS:** replace `python` with `python3` if needed.
- **High-RAM / GPU Helpers (64 GB–128 GB+ RAM):** After running `join`, open the **Contact** form on `https://marketgpt.in/#contact`, select **Heavy Contributor Free Bot Access Approval**, and share your `node_id` + Telegram `@handle` for manual owner review.

---

## Part 2: For Main Device Owner — Link VPS (Now) or 128 GB RAM Server (Later)

This section is only for you (the owner running the core Market-GPT Main Device). Cluster helper users do **not** run Part 2.

### Step 1: Verify Your Local Gateway Settings (`.env`)
On your always-on VPS (or 128 GB RAM server later), inspect `.env`:
```bash
grep PUBLIC_API .env
```
*(Windows PowerShell: `Select-String -Path .env -Pattern "PUBLIC_API"`)*

Make sure these defaults exist (auto-generated on first setup):
```env
PUBLIC_API_ENABLED=true
PUBLIC_API_HOST=127.0.0.1
PUBLIC_API_PORT=8090
PUBLIC_API_KEY=<your-auto-generated-secret-token>
PUBLIC_API_ALLOW_ANALYSIS=false
```
- Keep `PUBLIC_API_ALLOW_ANALYSIS=false` so coin analysis can **never** run over the web API (Telegram Bot only).
- Start/keep your bot running so the gateway listens on `http://127.0.0.1:8090`.
- Quick local test on the VPS:
  ```bash
  curl http://127.0.0.1:8090/v1/health
  ```

### Step 2: Put HTTPS in Front of `127.0.0.1:8090`

#### Option A — Cloudflare Tunnel (Recommended: Works on Any VPS or Home 128 GB PC)
No open firewall ports or router port-forwarding required:
1. Install `cloudflared` on the VPS (or 128 GB RAM machine):
   ```bash
   # Quick temporary test URL:
   cloudflared tunnel --url http://127.0.0.1:8090
   ```
2. For a **permanent** origin URL (for production):
   - Open **Cloudflare Zero Trust → Networks → Tunnels → Create a Tunnel**.
   - Install & run the `cloudflared` service token command shown by Cloudflare on your server.
   - Under **Public Hostname**, map e.g. `cluster-origin.marketgpt.in` → **`HTTP` `127.0.0.1:8090`**.
   - Your `MARKET_GPT_SERVER_URL` is `https://cluster-origin.marketgpt.in`.

#### Option B — Nginx Reverse Proxy + SSL on VPS
If your VPS already has a public domain/subdomain pointed to its IP:
```nginx
server {
    listen 443 ssl;
    server_name cluster-origin.marketgpt.in;
    # SSL cert lines via certbot ...

    location / {
        proxy_pass http://127.0.0.1:8090;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Step 3: Set Vercel Environment Variables
1. Push the updated `website/` folder to `financial-analysis07/market-gpt`:
   ```powershell
   .\venv\Scripts\python.exe scratch\push_market_gpt.py
   ```
2. Open **Vercel → Your Project (`marketgpt.in`) → Settings → Environment Variables**.
3. Add (for **Production**, **Preview**, **Development**):
   - `MARKET_GPT_SERVER_URL` = `https://cluster-origin.marketgpt.in` *(no trailing slash)*
   - `MARKET_GPT_API_KEY` = *(paste your `PUBLIC_API_KEY` value from `.env`)*
4. Go to **Deployments → ⋯ → Redeploy**.

### Step 4: Verify Everything Live
Test from any computer:
```bash
curl "https://marketgpt.in/api/market?action=cluster"
python client/market_gpt_client.py join --once
```
Expected result:
- `GET /api/market?action=cluster` returns `"ok": true` with `tier_label`, `workers_online`, and `total_worker_ram_gb`.
- `GET /api/market?action=analyze&symbol=BTC/USDT` returns **`403`** (confirming paid Telegram Bot protection stays enforced).

---

## Part 3: Switching Main Device from VPS → 128 GB+ RAM Server Later

When your **128 GB+ RAM GPU server** is ready to become the new Main Device:

1. Run Market-GPT on the **128 GB+ RAM server** with `PUBLIC_API_ENABLED=true`.
2. Point your Cloudflare Tunnel (`cluster-origin.marketgpt.in`) to `http://127.0.0.1:8090` on the **128 GB+ RAM server** *(or update `MARKET_GPT_SERVER_URL` & `MARKET_GPT_API_KEY` in Vercel and redeploy)*.
3. *(Optional)* Switch the old VPS to a helper node (`python client/market_gpt_client.py join`) or secondary failover backup.
4. **Zero changes needed** on `https://marketgpt.in` or on any connected cluster device — every node automatically syncs with the upgraded **128 GB+ RAM** Main Device!
