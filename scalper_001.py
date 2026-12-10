"""
Indecator Fast 0.01-Lot Gold Scalper (Always-Trail BE Edition)
==============================================================
Fast micro-lot scalping engine for XAUUSD (XAUUSDc) on Exness Standard Cent:
  * Lot Size        : Fixed 0.01 Lots
  * Max Open Trades : Up to 5 concurrent entries (min $1.00 spacing, 15s cooldown)
  * Signal Engine   : Live /api/scalp (5M + 15M HTF alignment) + Live MT5 M1 EMA(9/20) momentum check
  * Fast Trail BE   : Checked 5x/second (0.20s):
      - Gain >= +$0.15 -> SL locked at +$0.05 (instant risk-free profit!)
      - Gain >= +$0.35 -> SL locked at +$0.15
      - Gain >= +$0.65 -> Continuous trailing SL (cur_price -/+ $0.35) all the way to 1:2 / 1:3 TP!
  * Magic Number    : 992601 (isolated from manual trades & Swing Auto-Trader)

Usage:
  python scalper_001.py                # Live 0.01-lot scalping
  python scalper_001.py --dry-run      # Simulation mode (no real orders)
  python scalper_001.py --max-trades 3 # Custom max concurrent trades
"""

import io
import os
import sys
import time
import atexit
import requests
import MetaTrader5 as mt5

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

# --- Configuration ---
LOCAL_SCALP_URL = os.environ.get("INDECATOR_LOCAL_SCALP", "http://127.0.0.1:3000/api/scalp")
CLOUD_SCALP_URL = os.environ.get("INDECATOR_CLOUD_SCALP", "https://indecator-lke5.vercel.app/api/scalp")
SYMBOL = "XAUUSD"
LOT_SIZE = 0.01
MAX_OPEN_TRADES = 5
MIN_SPACING = 1.00          # Minimum $1.00 spacing between entries
ENTRY_COOLDOWN = 15         # 15 seconds between new entries
MIN_SCORE = 65              # Minimum 65%+ scalp confluence score
MAX_SPREAD = 3.00           # Max $3.00 (30 pips) spread guard
FAST_TRAIL_SEC = 0.20       # Check BE & trailing stop 5x/second
SIGNAL_POLL_SEC = 1.00      # Poll scalp signal every 1.0s
MAGIC_NUMBER = 992601
DRY_RUN = "--dry-run" in sys.argv

if "--max-trades" in sys.argv:
    try:
        MAX_OPEN_TRADES = max(1, min(10, int(sys.argv[sys.argv.index("--max-trades") + 1])))
    except Exception:
        pass

if "--lot" in sys.argv:
    try:
        LOT_SIZE = max(0.01, float(sys.argv[sys.argv.index("--lot") + 1]))
    except Exception:
        pass

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LOCK_FILE = os.path.join(BASE_DIR, "data", "scalper_001.pid")

local_http = requests.Session()
local_http.trust_env = False  # Always connect directly to 127.0.0.1 bypassing Windows proxy
cloud_http = requests.Session()


def acquire_single_instance_lock():
    os.makedirs(os.path.dirname(LOCK_FILE), exist_ok=True)
    if os.path.exists(LOCK_FILE):
        try:
            old_pid = int(open(LOCK_FILE, "r", encoding="utf-8").read().strip())
            if old_pid != os.getpid():
                import psutil
                if psutil.pid_exists(old_pid):
                    p = psutil.Process(old_pid)
                    cmd = " ".join(p.cmdline()).lower()
                    if "scalper_001" in cmd or "scalper_bot" in cmd:
                        print(f"[INFO] Stopping previous 0.01 scalper instance (PID {old_pid})...")
                        p.terminate()
                        try:
                            p.wait(timeout=3)
                        except Exception:
                            p.kill()
        except Exception:
            pass
    with open(LOCK_FILE, "w", encoding="utf-8") as f:
        f.write(str(os.getpid()))

    def _cleanup():
        try:
            if os.path.exists(LOCK_FILE) and open(LOCK_FILE).read().strip() == str(os.getpid()):
                os.remove(LOCK_FILE)
        except Exception:
            pass

    atexit.register(_cleanup)


def resolve_broker_symbol(target="XAUUSD"):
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
    return target


def get_filling_mode(broker_sym):
    info = mt5.symbol_info(broker_sym)
    if not info:
        return mt5.ORDER_FILLING_IOC
    fm = info.filling_mode
    if fm & 2:
        return mt5.ORDER_FILLING_IOC
    if fm & 1:
        return mt5.ORDER_FILLING_FOK
    return mt5.ORDER_FILLING_RETURN


def get_open_scalps(broker_sym):
    positions = mt5.positions_get(symbol=broker_sym)
    if not positions:
        return []
    return [p for p in positions if p.magic == MAGIC_NUMBER]


def calc_ema(vals, period):
    if len(vals) < period:
        return vals[-1] if vals else 0.0
    k = 2.0 / (period + 1.0)
    ema = sum(vals[:period]) / period
    for v in vals[period:]:
        ema = v * k + ema * (1.0 - k)
    return ema


def m1_momentum_confirms(broker_sym, is_buy):
    """Ensure M1 micro-momentum agrees with the scalp direction (no catching falling knives!)."""
    try:
        rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 30)
        if rates is None or len(rates) < 22:
            return True
        closes = [float(r["close"]) for r in rates]
        ema9 = calc_ema(closes, 9)
        ema20 = calc_ema(closes, 20)
        last_close = closes[-1]
        prev_close = closes[-2]
        if is_buy:
            return last_close >= ema20 - 0.30 and (ema9 >= ema20 - 0.15 or last_close > prev_close)
        else:
            return last_close <= ema20 + 0.30 and (ema9 <= ema20 + 0.15 or last_close < prev_close)
    except Exception:
        return True


def manage_fast_always_trail(broker_sym):
    """Ultra-fast 0.20s Always-Trail Breakeven Ratchet (locks profit cleanly at +$0.15 / +$0.35 / +$0.65+)."""
    positions = get_open_scalps(broker_sym)
    if not positions:
        return
    tick = mt5.symbol_info_tick(broker_sym)
    info = mt5.symbol_info(broker_sym)
    if not tick or not info:
        return
    digits = info.digits

    for p in positions:
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        cur_price = tick.bid if is_buy else tick.ask
        target_sl = None

        if is_buy:
            gain = cur_price - p.price_open
            if gain >= 0.65:
                target_sl = round(max(p.price_open + 0.30, cur_price - 0.35), digits)
            elif gain >= 0.35:
                target_sl = round(p.price_open + 0.15, digits)
            elif gain >= 0.15:
                target_sl = round(p.price_open + 0.05, digits)

            if target_sl and target_sl < cur_price - 0.04 and (p.sl == 0 or target_sl > p.sl + 0.01):
                if not DRY_RUN:
                    res = mt5.order_send({
                        "action": mt5.TRADE_ACTION_SLTP,
                        "position": p.ticket,
                        "symbol": broker_sym,
                        "sl": target_sl,
                        "tp": p.tp,
                    })
                    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                        print(f"\n[ALWAYS-TRAIL] BUY #{p.ticket} Gain +${gain:.2f} -> SL ratcheted to ${target_sl:.2f} (+${target_sl - p.price_open:.2f} locked)")
        else:
            gain = p.price_open - cur_price
            if gain >= 0.65:
                target_sl = round(min(p.price_open - 0.30, cur_price + 0.35), digits)
            elif gain >= 0.35:
                target_sl = round(p.price_open - 0.15, digits)
            elif gain >= 0.15:
                target_sl = round(p.price_open - 0.05, digits)

            if target_sl and target_sl > cur_price + 0.04 and (p.sl == 0 or target_sl < p.sl - 0.01):
                if not DRY_RUN:
                    res = mt5.order_send({
                        "action": mt5.TRADE_ACTION_SLTP,
                        "position": p.ticket,
                        "symbol": broker_sym,
                        "sl": target_sl,
                        "tp": p.tp,
                    })
                    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                        print(f"\n[ALWAYS-TRAIL] SELL #{p.ticket} Gain +${gain:.2f} -> SL ratcheted to ${target_sl:.2f} (+${p.price_open - target_sl:.2f} locked)")


def is_far_enough(price, positions, min_spacing):
    for p in positions:
        if abs(price - p.price_open) < min_spacing:
            return False
    return True


def fetch_scalp_signal():
    try:
        r = local_http.get(f"{LOCAL_SCALP_URL}?symbol={SYMBOL}&tf=5m", timeout=3.0)
        if r.status_code == 200:
            return r.json()
    except Exception:
        pass
    try:
        r = cloud_http.get(f"{CLOUD_SCALP_URL}?symbol={SYMBOL}&tf=5m", timeout=3.0)
        if r.status_code == 200:
            return r.json()
    except Exception:
        pass
    return None


def execute_scalp(broker_sym, direction, sl, tp1, tp2, idx):
    tick = mt5.symbol_info_tick(broker_sym)
    info = mt5.symbol_info(broker_sym)
    term = mt5.terminal_info()
    if not tick or not info or not term or not term.trade_allowed:
        return False

    spread = tick.ask - tick.bid
    if spread > MAX_SPREAD:
        return False

    digits = info.digits
    is_buy = direction in ("BUY", "LONG")
    price = tick.ask if is_buy else tick.bid

    # Keep clean Gold scalp SL ($5.00 - $8.00) and 1:2 / 1:3 target
    sl_dist = abs(price - sl) if sl > 0 else 5.0
    sl_dist = max(5.0, min(8.0, sl_dist))
    final_sl = round(price - sl_dist if is_buy else price + sl_dist, digits)
    final_tp = round(price + sl_dist * 2.0 if is_buy else price - sl_dist * 2.0, digits)

    if DRY_RUN:
        print(f"\n[DRY-RUN SCALP #{idx}/{MAX_OPEN_TRADES}] {'BUY' if is_buy else 'SELL'} {LOT_SIZE:.2f}L {broker_sym} @ ${price:.2f} | SL ${final_sl:.2f} | TP ${final_tp:.2f}")
        return True

    req = {
        "action": mt5.TRADE_ACTION_DEAL,
        "symbol": broker_sym,
        "volume": float(LOT_SIZE),
        "type": mt5.ORDER_TYPE_BUY if is_buy else mt5.ORDER_TYPE_SELL,
        "price": price,
        "sl": final_sl,
        "tp": final_tp,
        "deviation": 25,
        "magic": MAGIC_NUMBER,
        "comment": f"Scalp001 #{idx}",
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": get_filling_mode(broker_sym),
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        print(f"\n[SCALP EXECUTED #{idx}/{MAX_OPEN_TRADES}] {'BUY' if is_buy else 'SELL'} #{res.order} {LOT_SIZE:.2f}L @ ${res.price:.2f} | SL ${final_sl:.2f} | TP ${final_tp:.2f} (1:2)")
        return True
    print(f"\n[SCALP ERROR] {getattr(res, 'comment', res)} (code {getattr(res, 'retcode', -1)})")
    return False


def main():
    acquire_single_instance_lock()

    print("=" * 72)
    print("  INDECATOR FAST 0.01-LOT GOLD SCALPER (ALWAYS-TRAIL BE EDITION)")
    print(f"  Lot Size: {LOT_SIZE:.2f} | Max Trades: {MAX_OPEN_TRADES} | Spacing: >= ${MIN_SPACING:.2f} | Cooldown: {ENTRY_COOLDOWN}s")
    print("  Trail BE: +$0.15 -> +$0.05 | +$0.35 -> +$0.15 | +$0.65 -> Trail -$0.35 (0.20s loop)")
    print(f"  Mode    : {'DRY-RUN SIMULATION' if DRY_RUN else 'LIVE MT5 EXECUTION'}")
    print("=" * 72)

    mt5_path = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    if not (mt5.initialize(path=mt5_path) if os.path.exists(mt5_path) else mt5.initialize()):
        print(f"[ERROR] MT5 initialization failed: {mt5.last_error()}")
        return

    acc = mt5.account_info()
    broker_sym = resolve_broker_symbol(SYMBOL)
    print(f"[OK] Connected: {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Symbol   : {SYMBOL} -> {broker_sym} | Magic: {MAGIC_NUMBER}\n")

    last_signal_poll = 0.0
    last_entry_time = 0.0

    while True:
        try:
            now = time.time()
            # 1. Ultra-fast 0.20s Always-Trail BE Ratchet
            manage_fast_always_trail(broker_sym)

            # 2. Signal & Scaling check every 1.0s
            if now - last_signal_poll >= SIGNAL_POLL_SEC:
                last_signal_poll = now
                term = mt5.terminal_info()
                tick = mt5.symbol_info_tick(broker_sym)
                if not term or not tick:
                    time.sleep(FAST_TRAIL_SEC)
                    continue

                bid = tick.bid
                positions = get_open_scalps(broker_sym)
                open_cnt = len(positions)
                total_pnl = sum(p.profit for p in positions)
                algo_ok = bool(term.trade_allowed)
                cooldown_rem = max(0, int(ENTRY_COOLDOWN - (now - last_entry_time)))

                if open_cnt < MAX_OPEN_TRADES and (algo_ok or DRY_RUN) and cooldown_rem == 0:
                    sig = fetch_scalp_signal()
                    if sig:
                        score = float(sig.get("score") or 0)
                        direction = str(sig.get("direction") or "NONE").upper()
                        can_exec = bool(sig.get("canExecute"))
                        htf_ok = bool(sig.get("htfAligned", True))

                        if can_exec and htf_ok and score >= MIN_SCORE and direction in ("LONG", "SHORT", "BUY", "SELL"):
                            is_buy = direction in ("LONG", "BUY")
                            # Keep all concurrent scalps aligned in the same direction (never hedge against self)
                            same_dir_ok = all((p.type == mt5.POSITION_TYPE_BUY) == is_buy for p in positions)
                            if same_dir_ok and m1_momentum_confirms(broker_sym, is_buy):
                                ref_price = tick.ask if is_buy else tick.bid
                                if is_far_enough(ref_price, positions, MIN_SPACING):
                                    if execute_scalp(broker_sym, direction, float(sig.get("stopLoss") or 0), float(sig.get("tp1") or 0), float(sig.get("tp2") or 0), open_cnt + 1):
                                        last_entry_time = now
                                        positions = get_open_scalps(broker_sym)
                                        open_cnt = len(positions)

                algo_tag = "ALGO ON" if algo_ok else "ALGO OFF (CTRL+E)"
                status = f"{open_cnt}/{MAX_OPEN_TRADES} OPEN | PnL: {total_pnl:+.2f}" if open_cnt > 0 else f"0/{MAX_OPEN_TRADES} SCANNING (5M+M1)"
                print(f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${bid:.2f} | {status} | [{algo_tag}]      ", end="", flush=True)

        except KeyboardInterrupt:
            print("\n\n[STOPPED] 0.01 Scalper paused by user. Existing SL/TP remain protected on Exness.")
            break
        except Exception as e:
            print(f"\n[WARN] {e}")

        time.sleep(FAST_TRAIL_SEC)

    mt5.shutdown()


if __name__ == "__main__":
    main()
