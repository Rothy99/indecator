"""
Indecator MT5 Real-Time Python Bridge (High-Speed All-Timeframe Edition)
Connects to live MetaTrader 5 on Windows and streams sub-second ticks (200ms)
and exact broker OHLC candles (1m, 5m, 15m, 30m, 1h, 4h) directly to Indecator Terminal.
Requirement: pip install MetaTrader5 requests
"""
import io
import os
import sys
import time
import threading
import subprocess
import requests
import MetaTrader5 as mt5

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

LOCAL_URL = os.environ.get("INDECATOR_LOCAL_URL", "http://127.0.0.1:3000/api/mt5/feed")
CLOUD_URL = os.environ.get("INDECATOR_CLOUD_URL", "https://indecator-lke5.vercel.app/api/mt5/feed")
TARGET_SYMBOLS = ["XAUUSD", "BTCUSD", "ETHUSD", "SOLUSD"]

FAST_TIMEFRAMES = [
    ("1m", mt5.TIMEFRAME_M1, 240),
    ("5m", mt5.TIMEFRAME_M5, 180),
    ("15m", mt5.TIMEFRAME_M15, 180),
]

SLOW_TIMEFRAMES = [
    ("1h", mt5.TIMEFRAME_H1, 180),
    ("4h", mt5.TIMEFRAME_H4, 180),
    ("1d", mt5.TIMEFRAME_D1, 180),
]

local_session = requests.Session()
local_session.trust_env = False  # Always post directly to 127.0.0.1 without system proxy interference
cloud_session = requests.Session()


def ensure_mt5_running():
    if mt5.initialize():
        return True
    mt5_exe = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    if os.path.exists(mt5_exe):
        print("[BRIDGE] MetaTrader 5 not running — launching terminal64.exe visibly...")
        try:
            os.startfile(mt5_exe)
        except Exception:
            subprocess.Popen([mt5_exe])
        for _ in range(15):
            time.sleep(1.0)
            if mt5.initialize():
                return True
    return mt5.initialize()


def resolve_broker_symbol(target):
    info = mt5.symbol_info(target)
    if info:
        mt5.symbol_select(target, True)
        return target
    all_syms = mt5.symbols_get()
    if all_syms:
        for s in all_syms:
            name = s.name.upper()
            if target == "XAUUSD" and ("XAUUSD" in name or "GOLD" in name):
                mt5.symbol_select(s.name, True)
                return s.name
            if target == "BTCUSD" and "BTC" in name and "USD" in name:
                mt5.symbol_select(s.name, True)
                return s.name
            if target == "ETHUSD" and "ETH" in name and "USD" in name:
                mt5.symbol_select(s.name, True)
                return s.name
            if target == "SOLUSD" and "SOL" in name and "USD" in name:
                mt5.symbol_select(s.name, True)
                return s.name
    return None


def fetch_candles(sym, mt5_tf, count=180):
    rates = mt5.copy_rates_from_pos(sym, mt5_tf, 0, count)
    candles = []
    if rates is not None:
        for r in rates:
            candles.append({
                "time": int(r["time"]),
                "open": float(r["open"]),
                "high": float(r["high"]),
                "low": float(r["low"]),
                "close": float(r["close"]),
                "volume": int(r["tick_volume"]),
            })
    return candles


def post_cloud_async(payload):
    def _send():
        try:
            cloud_session.post(CLOUD_URL, json=payload, timeout=6.0)
        except Exception:
            pass
    threading.Thread(target=_send, daemon=True).start()


def run_bridge():
    print("=" * 65)
    print("  INDECATOR MT5 REAL-TIME LIVE BRIDGE (200ms TICKS + ALL TFs)")
    print("=" * 65)
    print("[BRIDGE] Connecting to MetaTrader 5...")
    if not ensure_mt5_running():
        print(f"[ERROR] Failed to initialize MT5: {mt5.last_error()}")
        print("[HINT] Ensure MetaTrader 5 is running and logged in.")
        return

    account_info = mt5.account_info()
    broker = account_info.company if account_info else "MetaTrader 5"
    account = account_info.login if account_info else 0
    print(f"[OK] MT5 Connected: Broker={broker}, Account={account}")
    print(f"[OK] Streaming live ticks & candles -> {LOCAL_URL}")

    symbol_map = {}
    for tgt in TARGET_SYMBOLS:
        mapped = resolve_broker_symbol(tgt)
        if mapped:
            symbol_map[tgt] = mapped
            print(f"  + {tgt} -> broker symbol '{mapped}'")
        else:
            print(f"  - {tgt} not found in Market Watch")

    last_fast_push = 0.0
    last_slow_push = 0.0
    last_cloud_push = 0.0
    last_print = 0.0
    tick_count = 0

    while True:
        now = time.time()
        do_fast = (now - last_fast_push) >= 1.5
        do_slow = (now - last_slow_push) >= 6.0
        do_cloud = (now - last_cloud_push) >= 2.5

        for tgt, broker_sym in symbol_map.items():
            tick = mt5.symbol_info_tick(broker_sym)
            if tick is None or tick.bid <= 0:
                continue

            spread_val = round((tick.ask - tick.bid) * (10 if "XAU" in tgt else 1), 1)
            base_payload = {
                "broker": broker,
                "account": account,
                "symbol": tgt,
                "bid": float(tick.bid),
                "ask": float(tick.ask),
                "spread": spread_val,
                "timestamp": int(now * 1000),
            }

            if do_fast:
                for tf_str, tf_code, cnt in FAST_TIMEFRAMES:
                    candles = fetch_candles(broker_sym, tf_code, cnt)
                    if candles:
                        p = {**base_payload, "timeframe": tf_str, "candles": candles}
                        try:
                            local_session.post(LOCAL_URL, json=p, timeout=0.6)
                        except Exception:
                            pass
                        if do_cloud and tgt == "XAUUSD" and tf_str in ("1m", "15m"):
                            post_cloud_async(p)
            else:
                # Sub-second tick-only push (200ms)
                p = {**base_payload, "timeframe": "15m"}
                try:
                    local_session.post(LOCAL_URL, json=p, timeout=0.4)
                except Exception:
                    pass

            if do_slow:
                for tf_str, tf_code, cnt in SLOW_TIMEFRAMES:
                    candles = fetch_candles(broker_sym, tf_code, cnt)
                    if candles:
                        p = {**base_payload, "timeframe": tf_str, "candles": candles}
                        try:
                            local_session.post(LOCAL_URL, json=p, timeout=0.8)
                        except Exception:
                            pass

            if tgt == "XAUUSD":
                tick_count += 1
                if now - last_print >= 2.0:
                    print(
                        f"\r[{time.strftime('%H:%M:%S')}] MT5 LIVE {broker_sym} | "
                        f"Bid: {tick.bid:.3f} | Ask: {tick.ask:.3f} | Spread: {spread_val:.1f}p | Updates: {tick_count}   ",
                        end="",
                        flush=True,
                    )
                    last_print = now

        if do_fast:
            last_fast_push = now
        if do_slow:
            last_slow_push = now
        if do_cloud:
            last_cloud_push = now

        time.sleep(0.2)


if __name__ == "__main__":
    run_bridge()
