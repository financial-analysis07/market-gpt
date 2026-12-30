#!/usr/bin/env python3
"""Market-GPT Public Thin CLI Client & Cluster Monitor (Zero-Secret Architecture).

Safe to publish in `financial-analysis07/market-gpt`.
Contains ZERO proprietary strategies, ZERO model weights, ZERO Telegram bot tokens,
and ZERO GitHub credentials. Connects automatically to https://marketgpt.in/api/market
(backed by the private VPS quant cluster) or directly to a private VPS gateway when --key is given.

Usage:
    python client/market_gpt_client.py                 # Interactive shell via marketgpt.in (0 config)
    python client/market_gpt_client.py top             # Live top setups from VPS
    python client/market_gpt_client.py breadth         # Market breadth environment
    python client/market_gpt_client.py cluster         # VPS cluster node status
    python client/market_gpt_client.py watch           # Live streaming cluster feed (every 60s)
    python client/market_gpt_client.py analyze BTC/USDT
"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

DEFAULT_SERVER_URL = "https://marketgpt.in"


def _build_path(action: str, symbol: str = "", use_web_relay: bool = True) -> str:
    if use_web_relay:
        if action == "analyze":
            q = urllib.parse.urlencode({"action": "analyze", "symbol": symbol})
            return f"/api/market?{q}"
        q = urllib.parse.urlencode({"action": action})
        return f"/api/market?{q}"
    if action == "top":
        return "/v1/top-setups"
    if action == "breadth":
        return "/v1/market-breadth"
    if action == "cluster":
        return "/v1/cluster"
    if action == "health":
        return "/v1/health"
    q = urllib.parse.urlencode({"symbol": symbol})
    return f"/v1/analyze?{q}"


def _request_json(base_url: str, action: str, api_key: str = "", symbol: str = "", timeout: float = 20.0) -> dict:
    clean_base = str(base_url or DEFAULT_SERVER_URL).strip().rstrip("/") or DEFAULT_SERVER_URL
    # Use Vercel /api/market proxy unless a direct API key was passed for a VPS /v1 endpoint
    use_relay = (not api_key) or ("marketgpt.in" in clean_base.lower())
    url = clean_base + _build_path(action, symbol=symbol, use_web_relay=use_relay)
    headers = {
        "Accept": "application/json",
        "User-Agent": "MarketGPT-ThinClient/1.1",
    }
    if api_key and not use_relay:
        headers["Authorization"] = f"Bearer {api_key}"
    req = urllib.request.Request(url, headers=headers, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return json.loads(raw)
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace") if hasattr(e, "read") else ""
        try:
            err_obj = json.loads(raw) if raw else {}
        except Exception:
            err_obj = {}
        msg = err_obj.get("error") or raw or f"HTTP {e.code}"
        return {"ok": False, "status": e.code, "error": msg}
    except Exception as e:
        return {"ok": False, "error": str(e)}


def _print_setup(s: dict) -> None:
    sym = s.get("symbol", "?")
    side = s.get("side", "?")
    grade = s.get("grade", "?")
    conf = s.get("confidence")
    conf_s = f"{conf:.1f}%" if isinstance(conf, (int, float)) else "N/A"
    strat = s.get("strategy") or "-"
    regime = s.get("regime") or "-"
    px = s.get("current_price")
    px_s = f"${px:,.4f}" if isinstance(px, (int, float)) else "N/A"
    print(f"[{grade}] {side:4s} {sym:12s} | Price: {px_s} | Conf: {conf_s} | Strat: {strat} | Regime: {regime}")
    tp = s.get("trade_plan") or {}
    if tp:
        print(
            f"     Entry: {tp.get('entry_price')} | SL: {tp.get('stop_price')} | "
            f"TP1: {tp.get('target_price')} | TP2: {tp.get('target_price_2')} | RR: {tp.get('rr_ratio')}"
        )


def _print_cluster(res: dict) -> None:
    cl = res.get("cluster") or {}
    venues = ", ".join(cl.get("venues") or []) or "binance, bybit, okx"
    print(
        f"Cluster Mode: {cl.get('mode', 'vps')} | Role: {cl.get('role', 'primary')} | "
        f"Leader: {cl.get('active_leader', True)} | Scans: {cl.get('scan_count', 0)}"
    )
    print(
        f"Tier: {cl.get('tier_label', cl.get('tier', 'auto'))} | "
        f"Shard: {cl.get('shard_index', 0) + 1}/{cl.get('shard_total', 1)} | Venues: {venues}"
    )


def _dispatch_once(server_url: str, command: str, api_key: str, symbol: str, raw_json: bool = False) -> int:
    res = _request_json(server_url, command, api_key=api_key, symbol=symbol)
    if raw_json:
        print(json.dumps(res, indent=2))
        return 0 if res.get("ok") else 1

    if res.get("configured") is False:
        print(res.get("message") or "VPS gateway not linked in Vercel yet.", file=sys.stderr)
        return 1
    if not res.get("ok"):
        print(f"Error: {res.get('error', 'Request failed')}", file=sys.stderr)
        return 1

    if command == "health":
        print(f"Server OK | Tier: {res.get('tier_label', res.get('tier', 'locked'))} | Scans: {res.get('scan_count', 0)}")
    elif command == "cluster":
        _print_cluster(res)
    elif command == "top":
        setups = res.get("setups") or []
        if not setups:
            print("No active top setups yet.")
        for s in setups:
            _print_setup(s)
    elif command == "breadth":
        b = res.get("breadth") or {}
        print(f"Environment: {b.get('environment', 'N/A')} | Stance: {b.get('stance', 'N/A')}")
        print(f"Above 20 EMA: {b.get('above_20_ema_pct', 'N/A')}% | A/D Ratio: {b.get('ad_ratio', 'N/A')}")
    else:
        _print_setup(res.get("analysis") or {})
    return 0


def _interactive_loop(server_url: str, api_key: str) -> int:
    print(f"\nMarket-GPT Thin Client Connected -> {server_url}")
    print("All AI & strategy logic runs privately on the VPS cluster (zero source code stored locally).")
    print("Commands: top | breadth | cluster | health | <SYMBOL> (e.g. BTC/USDT, XAU/USD, AAPL/USD) | quit\n")
    while True:
        try:
            cmd = input("market-gpt> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("")
            return 0
        if not cmd:
            continue
        low = cmd.lower()
        if low in ("q", "quit", "exit"):
            return 0
        if low in ("health", "top", "breadth", "cluster"):
            _dispatch_once(server_url, low, api_key, "")
        else:
            sym = cmd[8:].strip() if low.startswith("analyze ") else cmd
            _dispatch_once(server_url, "analyze", api_key, sym.upper())


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Market-GPT Thin Client (Connects to marketgpt.in / Private VPS Cluster)")
    parser.add_argument(
        "command",
        nargs="?",
        choices=["health", "top", "breadth", "cluster", "watch", "analyze", "interactive"],
        default="interactive",
        help="Action to run",
    )
    parser.add_argument("symbol", nargs="?", default="BTC/USDT", help="Symbol for 'analyze' (e.g. BTC/USDT, XAU/USD, AAPL/USD)")
    parser.add_argument("--url", default=os.getenv("MARKET_GPT_SERVER_URL", DEFAULT_SERVER_URL), help="Server URL (default https://marketgpt.in)")
    parser.add_argument("--key", default=os.getenv("MARKET_GPT_API_KEY", ""), help="Optional direct VPS Bearer API key")
    parser.add_argument("--interval", type=int, default=60, help="Refresh seconds for 'watch' cluster feed mode")
    parser.add_argument("--json", action="store_true", help="Print raw JSON output")
    args = parser.parse_args(argv)

    server_url = str(args.url or DEFAULT_SERVER_URL).strip() or DEFAULT_SERVER_URL
    api_key = str(args.key or "").strip()

    if args.command == "interactive":
        return _interactive_loop(server_url, api_key)

    if args.command == "watch":
        wait_s = max(15, int(args.interval or 60))
        print(f"Streaming read-only VPS cluster feed via {server_url} every {wait_s}s (Ctrl+C to stop)...")
        try:
            while True:
                _dispatch_once(server_url, "cluster", api_key, "")
                _dispatch_once(server_url, "top", api_key, "")
                print("-" * 60)
                time.sleep(wait_s)
        except KeyboardInterrupt:
            return 0

    return _dispatch_once(server_url, args.command, api_key, str(args.symbol or "BTC/USDT").upper(), raw_json=args.json)


if __name__ == "__main__":
    raise SystemExit(main())
