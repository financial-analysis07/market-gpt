#!/usr/bin/env python3
"""Market-GPT Public Cluster Helper & Status Client (Zero-Secret Architecture).

Safe to publish in `financial-analysis07/market-gpt`.
Contains ZERO proprietary strategies, ZERO model weights, ZERO Telegram bot tokens,
and ZERO coin analysis commands (coin analysis & signals run exclusively inside the Paid
Telegram Bot with 3-Day Free Trial and Promo Codes).

Connects automatically to the 1 fixed Public Cluster API (`https://marketgpt.in/api/market`).

Usage:
    python client/market_gpt_client.py join               # Join as a Cluster Helper Node (45s heartbeat)
    python client/market_gpt_client.py join --name box1  # Custom node alias
    python client/market_gpt_client.py cluster            # View Main Device & online cluster pool
    python client/market_gpt_client.py health             # Check cluster gateway uptime & tier
    python client/market_gpt_client.py watch              # Stream live cluster pool status
"""
import argparse
import json
import os
import platform
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

DEFAULT_SERVER_URL = "https://marketgpt.in"


def _build_path(action: str, use_web_relay: bool = True) -> str:
    if use_web_relay:
        q = urllib.parse.urlencode({"action": action})
        return f"/api/market?{q}"
    if action == "cluster_join":
        return "/v1/cluster/join"
    if action == "cluster_heartbeat":
        return "/v1/cluster/heartbeat"
    if action == "health":
        return "/v1/health"
    return "/v1/cluster"


def _detect_host_ram_gb() -> float:
    try:
        if os.name == "nt":
            import ctypes
            class _MEMSTAT(ctypes.Structure):
                _fields_ = [
                    ("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                    ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                    ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                    ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                    ("ullAvailExtendedVirtual", ctypes.c_ulonglong),
                ]
            st = _MEMSTAT()
            st.dwLength = ctypes.sizeof(_MEMSTAT)
            if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(st)):
                return round(st.ullTotalPhys / (1024 ** 3), 1)
        elif os.path.isfile("/proc/meminfo"):
            with open("/proc/meminfo", "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    if line.startswith("MemTotal:"):
                        kb = float(line.split()[1])
                        return round(kb / (1024 * 1024), 1)
        elif sys.platform == "darwin":
            out = subprocess.check_output(["sysctl", "-n", "hw.memsize"], text=True, timeout=3).strip()
            return round(float(out) / (1024 ** 3), 1)
    except Exception:
        pass
    return 0.0


def _detect_gpu_info() -> tuple[float, str]:
    try:
        out = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv,noheader,nounits"],
            text=True, stderr=subprocess.DEVNULL, timeout=4,
        ).strip()
        if out:
            names, tot_mb = [], 0.0
            for ln in out.splitlines():
                parts = [p.strip() for p in ln.split(",")]
                if parts:
                    names.append(parts[0])
                if len(parts) >= 2:
                    tot_mb += float(parts[1])
            return round(tot_mb / 1024.0, 1), (", ".join(dict.fromkeys(names)))[:48]
    except Exception:
        pass
    return 0.0, ""


def detect_cluster_hardware(node_name: str = "") -> dict:
    host = re.sub(r"[^A-Za-z0-9_.-]+", "-", (node_name or platform.node() or "worker").strip()).strip("-")[:32] or "worker"
    ram_gb = _detect_host_ram_gb()
    vram_gb, gpu_name = _detect_gpu_info()
    return {
        "node_id": host,
        "ram_gb": ram_gb,
        "vram_gb": vram_gb,
        "gpu_name": gpu_name,
        "cpu_cores": int(os.cpu_count() or 1),
        "platform": f"{platform.system().lower()}-{platform.machine().lower()}"[:32],
    }


def _should_use_web_relay(base_url: str, api_key: str) -> bool:
    if not api_key:
        return True
    host = (urllib.parse.urlparse(base_url).hostname or "").lower()
    default_host = (urllib.parse.urlparse(DEFAULT_SERVER_URL).hostname or "marketgpt.in").lower()
    return host in (default_host, f"www.{default_host}")


def _post_json(base_url: str, action: str, payload: dict, api_key: str = "", timeout: float = 20.0) -> dict:
    clean_base = str(base_url or DEFAULT_SERVER_URL).strip().rstrip("/") or DEFAULT_SERVER_URL
    use_relay = _should_use_web_relay(clean_base, api_key)
    url = clean_base + _build_path(action, use_web_relay=use_relay)
    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "User-Agent": "MarketGPT-ClusterClient/1.2",
    }
    if api_key and not use_relay:
        headers["Authorization"] = f"Bearer {api_key}"
    data_bytes = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data_bytes, headers=headers, method="POST")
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


def _request_json(base_url: str, action: str, api_key: str = "", timeout: float = 20.0) -> dict:
    clean_base = str(base_url or DEFAULT_SERVER_URL).strip().rstrip("/") or DEFAULT_SERVER_URL
    use_relay = _should_use_web_relay(clean_base, api_key)
    url = clean_base + _build_path(action, use_web_relay=use_relay)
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


def _print_cluster(res: dict) -> None:
    cl = res.get("cluster") or {}
    venues = ", ".join(cl.get("venues") or []) or "binance, bybit, okx"
    print(
        f"Cluster Mode: {cl.get('mode', 'vps')} | Role: {cl.get('role', 'primary')} | "
        f"Leader: {cl.get('active_leader', True)} | Scans: {cl.get('scan_count', 0)}"
    )
    print(
        f"Tier: {cl.get('tier_label', cl.get('tier', 'auto'))} | "
        f"Shard: {cl.get('shard_index', 0) + 1}/{cl.get('shard_total', 1)} | "
        f"Workers: {cl.get('workers_online', 0)} ({cl.get('total_worker_ram_gb', 0)} GB RAM / "
        f"{cl.get('total_worker_vram_gb', 0)} GB VRAM) | Venues: {venues}"
    )


def _dispatch_once(server_url: str, command: str, api_key: str, raw_json: bool = False) -> int:
    res = _request_json(server_url, command, api_key=api_key)
    if raw_json:
        print(json.dumps(res, indent=2))
        return 0 if res.get("ok") else 1

    if res.get("configured") is False:
        print(res.get("message") or "Main Cluster API not linked in Vercel yet.", file=sys.stderr)
        return 1
    if not res.get("ok"):
        print(f"Error: {res.get('error', 'Request failed')}", file=sys.stderr)
        return 1

    if command == "health":
        res_mode = res.get("tier_label", res.get("tier", "locked"))
        print(f"Server OK | Tier: {res_mode} | Scans: {res.get('scan_count', 0)}")
    else:
        _print_cluster(res)
    return 0


def _interactive_loop(server_url: str, api_key: str) -> int:
    print(f"\nMarket-GPT Public Cluster Client Connected -> {server_url}")
    print("Core AI, coin analysis & promo codes run strictly in the Paid Telegram Bot (zero source code stored locally).")
    print("Commands: cluster | health | join | quit\n")
    while True:
        try:
            cmd = input("market-gpt-cluster> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("")
            return 0
        if not cmd:
            continue
        low = cmd.lower()
        if low in ("q", "quit", "exit"):
            return 0
        if low in ("health", "cluster"):
            _dispatch_once(server_url, low, api_key)
        elif low in ("join", "worker"):
            _run_cluster_worker(server_url, api_key, once=True)
        else:
            print("Cluster-only client. Use: cluster | health | join | quit (Use Telegram Bot for coin analysis & promos)")


def _run_cluster_worker(server_url: str, api_key: str, node_name: str = "", once: bool = False, interval: int = 45) -> int:
    hw = detect_cluster_hardware(node_name)
    print(
        f"Joining fixed cluster API {server_url} as [{hw['node_id']}] "
        f"({hw['ram_gb']} GB RAM | {hw['vram_gb']} GB VRAM | {hw['cpu_cores']} CPU | zero source code)..."
    )
    reg = _post_json(server_url, "cluster_join", hw, api_key=api_key)
    if reg.get("configured") is False:
        print(reg.get("message") or "Main VPS cluster API not linked yet.", file=sys.stderr)
        return 1
    if not reg.get("ok"):
        print(f"Error joining cluster: {reg.get('error', 'Failed')}", file=sys.stderr)
        return 1
    print(
        f"Connected! Main Device Tier: {reg.get('main_device_tier', 'VPS')} ({reg.get('main_device_role', 'primary')}) | "
        f"Online Workers: {reg.get('workers_online', 1)} | Pool RAM: {reg.get('total_worker_ram_gb', hw['ram_gb'])} GB"
    )
    if once:
        return 0
    wait_s = max(15, int(interval or reg.get("heartbeat_interval_sec") or 45))
    try:
        while True:
            time.sleep(wait_s)
            hb = _post_json(server_url, "cluster_heartbeat", hw, api_key=api_key)
            if hb.get("ok"):
                print(
                    f"[Heartbeat] Main={hb.get('main_device_tier')} | Workers={hb.get('workers_online')} | "
                    f"Pool={hb.get('total_worker_ram_gb')} GB RAM / {hb.get('total_worker_vram_gb')} GB VRAM"
                )
            else:
                print(f"[Heartbeat] Reconnecting cleanly: {hb.get('error', hb.get('message', 'retrying'))}")
    except KeyboardInterrupt:
        return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Market-GPT Public Cluster Client (Connects to fixed API https://marketgpt.in/api/market)")
    parser.add_argument(
        "command",
        nargs="?",
        choices=["health", "cluster", "join", "worker", "watch", "interactive"],
        default="interactive",
        help="Cluster action to run",
    )
    parser.add_argument("--url", default=os.getenv("MARKET_GPT_SERVER_URL", DEFAULT_SERVER_URL), help="Fixed Public Cluster API URL (default https://marketgpt.in)")
    parser.add_argument("--key", default=os.getenv("MARKET_GPT_API_KEY", ""), help="Optional cluster relay token")
    parser.add_argument("--name", default="", help="Optional custom node alias when running 'join'")
    parser.add_argument("--once", action="store_true", help="Register once and exit cleanly (for 'join')")
    parser.add_argument("--interval", type=int, default=None, help="Refresh seconds (join defaults to 45s, watch to 60s)")
    parser.add_argument("--json", action="store_true", help="Print raw JSON output")
    args = parser.parse_args(argv)

    server_url = str(args.url or DEFAULT_SERVER_URL).strip() or DEFAULT_SERVER_URL
    api_key = str(args.key or "").strip()

    if args.command in ("join", "worker"):
        return _run_cluster_worker(server_url, api_key, node_name=args.name, once=args.once, interval=args.interval)

    if args.command == "interactive":
        return _interactive_loop(server_url, api_key)

    if args.command == "watch":
        wait_s = max(15, int(args.interval or 60))
        print(f"Streaming read-only cluster feed via {server_url} every {wait_s}s (Ctrl+C to stop)...")
        try:
            while True:
                _dispatch_once(server_url, "cluster", api_key)
                _dispatch_once(server_url, "health", api_key)
                print("-" * 60)
                time.sleep(wait_s)
        except KeyboardInterrupt:
            return 0

    return _dispatch_once(server_url, args.command, api_key, raw_json=args.json)


if __name__ == "__main__":
    raise SystemExit(main())
