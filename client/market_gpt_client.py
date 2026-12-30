#!/usr/bin/env python3
"""Market-GPT Public Thin CLI Client (Zero-Secret Architecture).

Safe to publish in `financial-analysis07/market-gpt`.
Contains ZERO proprietary strategies, ZERO model weights, ZERO Telegram bot tokens,
and ZERO GitHub credentials. Connects exclusively to your private engine API gateway.

Usage:
    export MARKET_GPT_SERVER_URL="https://your-private-server.example.com"
    export MARKET_GPT_API_KEY="your-client-api-key"
    python market_gpt_client.py top
    python market_gpt_client.py breadth
    python market_gpt_client.py analyze BTC/USDT
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request


def _request_json(base_url: str, path: str, api_key: str, timeout: float = 20.0) -> dict:
    url = base_url.rstrip("/") + path
    headers = {
        "Accept": "application/json",
        "User-Agent": "MarketGPT-ThinClient/1.0",
    }
    if api_key:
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


def _interactive_loop(server_url: str, api_key: str) -> int:
    if not server_url and sys.stdin and sys.stdin.isatty():
        server_url = input("Engine Server URL (e.g. https://your-server.com): ").strip()
    if not server_url:
        print("Server URL is required.", file=sys.stderr)
        return 2
    if not api_key and sys.stdin and sys.stdin.isatty():
        api_key = input("Client API Key (or leave blank if public proxy): ").strip()

    print("\nMarket-GPT Thin Client Ready (all AI logic executes privately on server).")
    print("Commands: top | breadth | health | <SYMBOL> (e.g. BTC/USDT, XAU/USD, AAPL/USD) | quit\n")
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
        if low == "health":
            res = _request_json(server_url, "/v1/health", api_key)
            print(f"Server OK | Tier: {res.get('tier_label', res.get('tier', 'locked'))} | Scans: {res.get('scan_count', 0)}" if res.get("ok") else f"Error: {res.get('error')}")
        elif low == "top":
            res = _request_json(server_url, "/v1/top-setups", api_key)
            if not res.get("ok"):
                print(f"Error: {res.get('error')}")
            else:
                setups = res.get("setups") or []
                if not setups:
                    print("No active top setups yet.")
                for s in setups:
                    _print_setup(s)
        elif low == "breadth":
            res = _request_json(server_url, "/v1/market-breadth", api_key)
            if not res.get("ok"):
                print(f"Error: {res.get('error')}")
            else:
                b = res.get("breadth") or {}
                print(f"Environment: {b.get('environment', 'N/A')} | Stance: {b.get('stance', 'N/A')}")
                print(f"Above 20 EMA: {b.get('above_20_ema_pct', 'N/A')}% | A/D Ratio: {b.get('ad_ratio', 'N/A')}")
        else:
            sym = low[8:].strip() if low.startswith("analyze ") else cmd
            q = urllib.parse.urlencode({"symbol": sym.upper()})
            res = _request_json(server_url, f"/v1/analyze?{q}", api_key)
            if not res.get("ok"):
                print(f"Error: {res.get('error')}")
            else:
                _print_setup(res.get("analysis") or {})


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Market-GPT Thin Client (Connects to Private Quant Engine)")
    parser.add_argument("command", nargs="?", choices=["health", "top", "breadth", "analyze", "interactive"], default="interactive", help="Action to run")
    parser.add_argument("symbol", nargs="?", default="BTC/USDT", help="Symbol for 'analyze' (e.g. BTC/USDT, XAU/USD, AAPL/USD)")
    parser.add_argument("--url", default=os.getenv("MARKET_GPT_SERVER_URL", ""), help="Private server base URL")
    parser.add_argument("--key", default=os.getenv("MARKET_GPT_API_KEY", ""), help="Client Bearer API key")
    parser.add_argument("--json", action="store_true", help="Print raw JSON output")
    args = parser.parse_args(argv)

    server_url = str(args.url or "").strip()
    if args.command == "interactive":
        return _interactive_loop(server_url, str(args.key or "").strip())

    if not server_url:
        print("Set MARKET_GPT_SERVER_URL or pass --url https://your-server", file=sys.stderr)
        return 2

    if args.command == "health":
        res = _request_json(server_url, "/v1/health", args.key)
    elif args.command == "top":
        res = _request_json(server_url, "/v1/top-setups", args.key)
    elif args.command == "breadth":
        res = _request_json(server_url, "/v1/market-breadth", args.key)
    else:
        q = urllib.parse.urlencode({"symbol": args.symbol})
        res = _request_json(server_url, f"/v1/analyze?{q}", args.key)

    if args.json:
        print(json.dumps(res, indent=2))
        return 0 if res.get("ok") else 1

    if not res.get("ok"):
        print(f"Error: {res.get('error', 'Request failed')}", file=sys.stderr)
        return 1

    if args.command == "health":
        print(f"Server OK | Tier: {res.get('tier_label', res.get('tier', 'locked'))} | Scans: {res.get('scan_count', 0)}")
    elif args.command == "top":
        setups = res.get("setups") or []
        if not setups:
            print("No active top setups yet.")
        for s in setups:
            _print_setup(s)
    elif args.command == "breadth":
        b = res.get("breadth") or {}
        print(f"Environment: {b.get('environment', 'N/A')} | Stance: {b.get('stance', 'N/A')}")
        print(f"Above 20 EMA: {b.get('above_20_ema_pct', 'N/A')}% | A/D Ratio: {b.get('ad_ratio', 'N/A')}")
    else:
        _print_setup(res.get("analysis") or {})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
