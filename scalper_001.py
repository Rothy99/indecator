"""
Indecator Order-Flow Gold Scalper — Dual-Mode Selector (Safe Sniper 1-Pos & Scaling 5-Pos)
==========================================================================================
Real-time Exness MT5 Tick Order-Flow Scalper (Price-Displacement Delta + CVD + VWAP + Absorption).
When launched via START_SCALP_001.bat (or `python scalper_001.py`), gives an instant mode menu:

  [1] SAFE SNIPER (Recommended — Max 1 Risk Position, +2nd ONLY after #1 is at BE)
      * Lot: 0.01 | SL: $3.50 | TP: $7.00 (1:2 R:R) | Cooldown: 3s | Spacing: $0.80
      * BE: +$1.00 -> locks 50% of profit (+$0.50+) | Flow-Flip: 70% Lock

  [2] AGGRESSIVE SCALING (Up to 5 Positions — $0.60 spacing, 4s cooldown)
      * Lot: 0.01 | SL: $4.00 | TP: $8.00 (1:2 R:R)
      * BE: +$0.80 -> locks 50% of profit (+$0.40+) | Flow-Flip: 70% Lock

  [3] CUSTOM (Choose Lot Size, Max Positions, SL, BE Trigger, TP)

CLI Flags (non-interactive):
  python scalper_001.py --mode 1            # Safe Sniper (1 risk pos, 2nd only after BE)
  python scalper_001.py --mode 2            # Scaling (up to 5 positions)
  python scalper_001.py --mode 1 --lot 0.02 # Custom lot override
  python scalper_001.py --dry-run           # Simulation (no real orders)
"""

import io
import os
import sys
import time
import atexit
import datetime
import MetaTrader5 as mt5

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

# --- Global Constants (Turbo Sub-Second Order Flow) ---
SYMBOL = "XAUUSD"
MAX_SPREAD = 3.00             # Max $3.00 (30 pips) spread guard
FAST_TRAIL_SEC = 0.15         # ~6.6x/sec 50% Profit-Lock BE & trailing stop management
FLOW_POLL_SEC = 0.25          # 4x/sec live tick order-flow analysis (ultra-fast!)
BAR_CACHE_SEC = 2.50          # Cache M1/M5 bars for 2.5s so tick IPC stays <10ms
MAGIC_NUMBER = 992601
DRY_RUN = "--dry-run" in sys.argv

# Turbo Order-Flow Thresholds (5s micro-burst + 20s CVD on Exness XAUUSDc)
DELTA_5S_IMPULSE = 10.0       # >= +10% / <= -10% net price-weighted tick burst (5s)
DELTA_20S_TREND = 4.0         # >= +4% / <= -4% short CVD alignment (20s)
DELTA_5S_VWAP_FLOW = 6.0      # >= +6% / <= -6% quick continuation with VWAP + 5M trend
DELTA_5S_ABSORB = 14.0        # >= 14% quick delta flip for liquidity sweep absorption
DELTA_REVERSAL_TIGHTEN = 28.0 # Lock 70% profit if Δ5s flips >= 28% against open trade

PROFILES = {
    "1": {
        "name": "SAFE SNIPER (1 RISK POS / 2ND AFTER BE)",
        "lot": 0.01,
        "max_trades": 2,            # Up to 2 total, ONLY if existing position is already locked in profit (BE)!
        "require_be_for_add": True, # Strictly 1 position at risk at any moment
        "min_spacing": 0.80,
        "cooldown": 3,              # Instant 3s re-entry once flat or BE-locked
        "sl_dist": 3.50,
        "tp_dist": 7.00,            # Exact 1:2 R:R
        "be_trigger": 1.00,         # At +$1.00 profit -> lock 50% (+$0.50 guaranteed profit!)
        "be_lock_pct": 0.50,        # Always lock at least 50% of profit once BE triggers
        "trail_trigger": 3.00,      # Above +$3.00, trail max(50% profit, price - $1.20)
        "trail_dist": 1.20,
        "flip_min_gain": 1.50,      # On strong opposite flow flip, lock 70% of profit
        "flip_lock_pct": 0.70,
    },
    "2": {
        "name": "AGGRESSIVE SCALING (UP TO 5 POSITIONS)",
        "lot": 0.01,
        "max_trades": 5,
        "require_be_for_add": False,
        "min_spacing": 0.60,        # Fast scaling every $0.60
        "cooldown": 4,              # Fast 4s cooldown between scaled entries
        "sl_dist": 4.00,
        "tp_dist": 8.00,            # Exact 1:2 R:R
        "be_trigger": 0.80,         # At +$0.80 profit -> lock 50% (+$0.40 guaranteed profit!)
        "be_lock_pct": 0.50,        # Always lock at least 50% of profit
        "trail_trigger": 2.00,      # Above +$2.00, trail max(50% profit, price - $0.80)
        "trail_dist": 0.80,
        "flip_min_gain": 1.00,
        "flip_lock_pct": 0.70,
    },
}

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LOCK_FILE = os.path.join(BASE_DIR, "data", "scalper_001.pid")


def ask_float(prompt_txt, default_val, min_val=0.01, max_val=100.0):
    try:
        raw = input(f"  {prompt_txt} [{default_val}]: ").strip()
        if not raw:
            return default_val
        val = float(raw)
        return max(min_val, min(max_val, val))
    except Exception:
        return default_val


def ask_int(prompt_txt, default_val, min_val=1, max_val=10):
    try:
        raw = input(f"  {prompt_txt} [{default_val}]: ").strip()
        if not raw:
            return default_val
        val = int(raw)
        return max(min_val, min(max_val, val))
    except Exception:
        return default_val


def select_profile():
    # Check CLI --mode flag first (non-interactive support)
    mode_arg = None
    if "--mode" in sys.argv:
        try:
            raw_m = sys.argv[sys.argv.index("--mode") + 1].strip().lower()
            if raw_m in ("1", "safe", "sniper"):
                mode_arg = "1"
            elif raw_m in ("2", "scale", "scaling", "5"):
                mode_arg = "2"
        except Exception:
            pass

    if mode_arg in PROFILES:
        cfg = dict(PROFILES[mode_arg])
    elif not sys.stdin or not sys.stdin.isatty():
        # Non-interactive background default -> Safe Sniper (Mode 1)
        cfg = dict(PROFILES["1"])
    else:
        print("=" * 80)
        print("  INDECATOR TURBO ORDER-FLOW GOLD SCALPER — CHOOSE YOUR MODE")
        print("  Engine: 0.25s Live Tick Analysis (Δ5s/Δ20s) + 0.15s 50% Profit-Lock BE")
        print("=" * 80)
        print("  [1] SAFE SNIPER (Recommended — 1 Position at Risk)")
        print("      * Max 1 active risk trade (+ 2nd entry ONLY after #1 is locked in profit)")
        print("      * Lot: 0.01 | SL: $3.50 | BE: +$1.00 locks 50% (+$0.50+) | TP: $7.00 (1:2)")
        print("      * Speed: 3s cooldown | $0.80 spacing")
        print("")
        print("  [2] AGGRESSIVE SCALING (Up to 5 Concurrent Positions)")
        print("      * Up to 5 same-direction entries (min $0.60 spacing, 4s cooldown)")
        print("      * Lot: 0.01 | SL: $4.00 | BE: +$0.80 locks 50% (+$0.40+) | TP: $8.00 (1:2)")
        print("")
        print("  [3] CUSTOM (Set Lot Size, Positions, SL, BE Trigger, BE Lock %, TP)")
        print("=" * 80)
        choice = input("  Select mode [1 / 2 / 3] (Press Enter for 1): ").strip() or "1"

        if choice == "2":
            cfg = dict(PROFILES["2"])
        elif choice == "3":
            cfg = dict(PROFILES["1"])
            print("\n--- Custom Scalping Parameters ---")
            cfg["lot"] = ask_float("Lot Size (e.g. 0.01 or 0.05)", 0.01, 0.01, 5.0)
            cfg["max_trades"] = ask_int("Max Concurrent Positions (1 - 5)", 1, 1, 5)
            be_only = input("  Allow extra entries ONLY after #1 is locked at BE? [Y/n]: ").strip().lower()
            cfg["require_be_for_add"] = (be_only != "n") if cfg["max_trades"] > 1 else True
            cfg["sl_dist"] = ask_float("Hard Stop Loss in $ (e.g. 3.5)", 3.50, 1.50, 15.0)
            cfg["tp_dist"] = ask_float("Take Profit in $ (1:2 recommended)", round(cfg["sl_dist"] * 2.0, 2), 2.00, 50.0)
            cfg["be_trigger"] = ask_float("Auto-BE Trigger in $ profit (e.g. 1.0)", 1.00, 0.30, 10.0)
            lock_pct_num = ask_float("Profit % to lock on BE (e.g. 50 = 50% of profit)", 50.0, 10.0, 85.0)
            cfg["be_lock_pct"] = round(lock_pct_num / 100.0, 2)
            cfg["trail_trigger"] = max(cfg["be_trigger"] + 1.00, round(cfg["sl_dist"] * 0.85, 2))
            cfg["trail_dist"] = max(0.50, round(cfg["sl_dist"] * 0.35, 2))
            cfg["flip_lock_pct"] = min(0.85, max(cfg["be_lock_pct"] + 0.15, 0.70))
            cfg["name"] = f"CUSTOM ({cfg['max_trades']} POS | {cfg['lot']:.2f}L | BE {int(lock_pct_num)}% | SL ${cfg['sl_dist']:.1f} / TP ${cfg['tp_dist']:.1f})"
        else:
            cfg = dict(PROFILES["1"])

    # CLI overrides always take precedence if provided
    if "--lot" in sys.argv:
        try:
            cfg["lot"] = max(0.01, float(sys.argv[sys.argv.index("--lot") + 1]))
        except Exception:
            pass
    if "--max-trades" in sys.argv:
        try:
            cfg["max_trades"] = max(1, min(10, int(sys.argv[sys.argv.index("--max-trades") + 1])))
        except Exception:
            pass

    return cfg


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
                        print(f"[INFO] Stopping previous scalper instance (PID {old_pid})...")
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


def is_position_at_be(pos):
    """Returns True if position's SL is already locked at or beyond Breakeven."""
    if pos.sl <= 0:
        return False
    if pos.type == mt5.POSITION_TYPE_BUY:
        return pos.sl >= pos.price_open
    return pos.sl <= pos.price_open


def calc_ema(vals, period):
    if len(vals) < period:
        return vals[-1] if vals else 0.0
    k = 2.0 / (period + 1.0)
    ema = sum(vals[:period]) / period
    for v in vals[period:]:
        ema = v * k + ema * (1.0 - k)
    return ema


_bar_cache = {"ts": 0.0, "m1": None, "m5": None, "vwap": 0.0, "htf_bias": "NEUTRAL", "swing_high": 0.0, "swing_low": 0.0}


def refresh_bar_context(broker_sym):
    now = time.time()
    if _bar_cache["m1"] is not None and (now - _bar_cache["ts"]) < BAR_CACHE_SEC:
        return _bar_cache

    m1_rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 32)
    m5_rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M5, 0, 26)
    if m1_rates is None or len(m1_rates) < 15:
        return None

    pv_sum = 0.0
    v_sum = 0.0
    for r in m1_rates[-30:]:
        tp = (float(r["high"]) + float(r["low"]) + float(r["close"])) / 3.0
        vol = max(1.0, float(r["tick_volume"]))
        pv_sum += tp * vol
        v_sum += vol
    vwap = pv_sum / max(1.0, v_sum)

    htf_bias = "NEUTRAL"
    if m5_rates is not None and len(m5_rates) >= 22:
        m5_closes = [float(r["close"]) for r in m5_rates]
        ema9 = calc_ema(m5_closes, 9)
        ema20 = calc_ema(m5_closes, 20)
        c5 = m5_closes[-1]
        if c5 > ema20 and ema9 >= ema20 - 0.25:
            htf_bias = "BUY"
        elif c5 < ema20 and ema9 <= ema20 + 0.25:
            htf_bias = "SELL"

    prior_12 = m1_rates[-14:-2]
    _bar_cache["ts"] = now
    _bar_cache["m1"] = m1_rates
    _bar_cache["m5"] = m5_rates
    _bar_cache["vwap"] = vwap
    _bar_cache["htf_bias"] = htf_bias
    _bar_cache["swing_high"] = max(float(r["high"]) for r in prior_12)
    _bar_cache["swing_low"] = min(float(r["low"]) for r in prior_12)
    return _bar_cache


def compute_order_flow(broker_sym):
    """Turbo Sub-Second MT5 Tick Order-Flow (5s Micro-Burst + 20s CVD + Cached M1 VWAP + Sweep Absorption)."""
    ctx = refresh_bar_context(broker_sym)
    if not ctx:
        return None

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    t_start = now_utc - datetime.timedelta(seconds=26)
    ticks = mt5.copy_ticks_from(broker_sym, t_start, 2000, mt5.COPY_TICKS_ALL)
    if ticks is None or len(ticks) < 10:
        return None

    last_ts = int(ticks[-1]["time"])
    cut_5 = last_ts - 5
    cut_20 = last_ts - 20

    buy_5 = sell_5 = 0.0
    buy_20 = sell_20 = 0.0
    cnt_5 = cnt_base = 0

    prev_mid = (float(ticks[0]["bid"]) + float(ticks[0]["ask"])) * 0.5
    for i in range(1, len(ticks)):
        tk = ticks[i]
        ts = int(tk["time"])
        mid = (float(tk["bid"]) + float(tk["ask"])) * 0.5
        diff = mid - prev_mid
        prev_mid = mid

        if ts >= cut_5:
            cnt_5 += 1
        elif ts >= cut_20:
            cnt_base += 1

        if diff == 0.0:
            continue
        mag = abs(diff)
        if ts >= cut_20:
            if diff > 0:
                buy_20 += mag
            else:
                sell_20 += mag
        if ts >= cut_5:
            if diff > 0:
                buy_5 += mag
            else:
                sell_5 += mag

    tot_5 = buy_5 + sell_5
    tot_20 = buy_20 + sell_20
    delta_5s = ((buy_5 - sell_5) / tot_5 * 100.0) if tot_5 > 0 else 0.0
    delta_20s = ((buy_20 - sell_20) / tot_20 * 100.0) if tot_20 > 0 else 0.0

    rate_5 = cnt_5 / 5.0
    rate_base = max(0.5, cnt_base / 15.0)
    vel_ratio = rate_5 / rate_base

    m1_rates = ctx["m1"]
    vwap = ctx["vwap"]
    htf_bias = ctx["htf_bias"]
    swing_high = ctx["swing_high"]
    swing_low = ctx["swing_low"]
    c_last = m1_rates[-1]
    c_prev = m1_rates[-2]
    cur_price = float(ticks[-1]["bid"])

    rng = max(0.05, float(c_last["high"] - c_last["low"]))
    lower_wick_pct = (min(float(c_last["open"]), float(c_last["close"])) - float(c_last["low"])) / rng
    upper_wick_pct = (float(c_last["high"]) - max(float(c_last["open"]), float(c_last["close"]))) / rng

    swept_ssl = min(float(c_last["low"]), float(c_prev["low"])) <= swing_low and cur_price > swing_low
    swept_bsl = max(float(c_last["high"]), float(c_prev["high"])) >= swing_high and cur_price < swing_high

    signal = "WAIT"
    reason = "CHOP"

    # Trigger 1: Quick Liquidity Sweep + 5s Delta Flip Absorption
    if swept_ssl and delta_5s >= DELTA_5S_ABSORB and (lower_wick_pct >= 0.30 or cur_price > float(c_last["open"])):
        signal = "BUY"
        reason = "SWEEP_ABSORB"
    elif swept_bsl and delta_5s <= -DELTA_5S_ABSORB and (upper_wick_pct >= 0.30 or cur_price < float(c_last["open"])):
        signal = "SELL"
        reason = "SWEEP_ABSORB"
    # Trigger 2: Turbo 5s + 20s Order-Flow Impulse
    elif delta_5s >= DELTA_5S_IMPULSE and delta_20s >= DELTA_20S_TREND and cur_price >= vwap - 0.60 and htf_bias != "SELL":
        signal = "BUY"
        reason = "TURBO_FLOW"
    elif delta_5s <= -DELTA_5S_IMPULSE and delta_20s <= -DELTA_20S_TREND and cur_price <= vwap + 0.60 and htf_bias != "BUY":
        signal = "SELL"
        reason = "TURBO_FLOW"
    # Trigger 3: Fast Trend Continuation aligned with VWAP + 5M HTF + 5s Delta
    elif htf_bias == "BUY" and cur_price >= vwap and delta_5s >= DELTA_5S_VWAP_FLOW and cur_price >= float(c_last["open"]):
        signal = "BUY"
        reason = "VWAP_FLOW"
    elif htf_bias == "SELL" and cur_price <= vwap and delta_5s <= -DELTA_5S_VWAP_FLOW and cur_price <= float(c_last["open"]):
        signal = "SELL"
        reason = "VWAP_FLOW"

    return {
        "signal": signal,
        "reason": reason,
        "delta_5s": round(delta_5s, 1),
        "delta_20s": round(delta_20s, 1),
        "delta_12s": round(delta_5s, 1),  # Back-compat key for Flow-Flip check
        "vel_ratio": round(vel_ratio, 2),
        "vwap": round(vwap, 2),
        "above_vwap": cur_price >= vwap,
        "htf_bias": htf_bias,
        "price": cur_price,
    }


def manage_orderflow_trail_be(broker_sym, latest_flow, cfg):
    """
    0.15s Profit-Lock BE (50% of Profit) + Continuous Ratchet + Flow-Flip 70% Lock:
      * Example: Gain >= +$1.00 -> locks 50% (+$0.50) guaranteed profit!
      * Gain +$2.00 -> SL ratchets to +$1.00 (50% locked)
      * Gain +$3.00 -> SL ratchets to max(50% = +$1.50, gain - trail_dist = +$1.80)
      * Flow-Flip against open profitable trade -> locks 70% of current profit!
    """
    positions = get_open_scalps(broker_sym)
    if not positions:
        return
    tick = mt5.symbol_info_tick(broker_sym)
    info = mt5.symbol_info(broker_sym)
    if not tick or not info:
        return
    digits = info.digits
    d12 = float(latest_flow["delta_12s"]) if latest_flow else 0.0

    be_trig = cfg["be_trigger"]
    lock_pct = cfg["be_lock_pct"]
    tr_trig = cfg["trail_trigger"]
    tr_dist = cfg["trail_dist"]
    fl_min = cfg["flip_min_gain"]
    fl_pct = cfg["flip_lock_pct"]

    for p in positions:
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        cur_price = tick.bid if is_buy else tick.ask
        gain = (cur_price - p.price_open) if is_buy else (p.price_open - cur_price)
        if gain < be_trig:
            continue

        # Core Rule: Lock at least 50% of current profit (e.g. +$1.00 -> +$0.50, +$2.00 -> +$1.00)
        locked_profit = gain * lock_pct
        tag = f"BE {int(lock_pct * 100)}% LOCK"

        # Above trail_trigger, tighten further if price - trail_dist locks even MORE than 50%
        if gain >= tr_trig and (gain - tr_dist) > locked_profit:
            locked_profit = gain - tr_dist
            tag = "SMART-TRAIL"

        # On violent opposite order-flow flip while in profit, lock 70% of profit immediately
        opposite_flip = (is_buy and d12 <= -DELTA_REVERSAL_TIGHTEN) or ((not is_buy) and d12 >= DELTA_REVERSAL_TIGHTEN)
        if gain >= fl_min and opposite_flip and (gain * fl_pct) > locked_profit:
            locked_profit = gain * fl_pct
            tag = f"FLOW-FLIP {int(fl_pct * 100)}%"

        # Always keep at least $0.25 buffer from current price so Exness never rejects stop modification
        locked_profit = min(locked_profit, gain - 0.25)
        if locked_profit <= 0.05:
            continue

        target_sl = round(p.price_open + locked_profit if is_buy else p.price_open - locked_profit, digits)
        improves_sl = (is_buy and (p.sl == 0 or target_sl > p.sl + 0.03)) or ((not is_buy) and (p.sl == 0 or target_sl < p.sl - 0.03))

        if improves_sl and not DRY_RUN:
            res = mt5.order_send({
                "action": mt5.TRADE_ACTION_SLTP,
                "position": p.ticket,
                "symbol": broker_sym,
                "sl": target_sl,
                "tp": p.tp,
            })
            if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                side = "BUY" if is_buy else "SELL"
                actual_locked = abs(target_sl - p.price_open)
                pct_locked = int(round((actual_locked / max(0.01, gain)) * 100))
                print(f"\n[{tag}] {side} #{p.ticket} Gain +${gain:.2f} -> SL ${target_sl:.2f} (+${actual_locked:.2f} / {pct_locked}% profit locked)")


def is_far_enough(price, positions, min_spacing):
    for p in positions:
        if abs(price - p.price_open) < min_spacing:
            return False
    return True


def execute_orderflow_scalp(broker_sym, direction, flow, idx, cfg):
    tick = mt5.symbol_info_tick(broker_sym)
    info = mt5.symbol_info(broker_sym)
    term = mt5.terminal_info()
    if not tick or not info or not term or not term.trade_allowed:
        return False

    if (tick.ask - tick.bid) > MAX_SPREAD:
        return False

    digits = info.digits
    is_buy = direction == "BUY"
    price = tick.ask if is_buy else tick.bid
    sl_dist = cfg["sl_dist"]
    tp_dist = cfg["tp_dist"]
    final_sl = round(price - sl_dist if is_buy else price + sl_dist, digits)
    final_tp = round(price + tp_dist if is_buy else price - tp_dist, digits)
    comment = f"OF|{flow['reason'][:6]} #{idx}"

    if DRY_RUN:
        print(
            f"\n[DRY-RUN OF #{idx}/{cfg['max_trades']}] {direction} {cfg['lot']:.2f}L @ ${price:.2f} "
            f"| SL ${final_sl:.2f} (-${sl_dist:.1f}) | TP ${final_tp:.2f} (+${tp_dist:.1f}) | {flow['reason']}"
        )
        return True

    req = {
        "action": mt5.TRADE_ACTION_DEAL,
        "symbol": broker_sym,
        "volume": float(cfg["lot"]),
        "type": mt5.ORDER_TYPE_BUY if is_buy else mt5.ORDER_TYPE_SELL,
        "price": price,
        "sl": final_sl,
        "tp": final_tp,
        "deviation": 25,
        "magic": MAGIC_NUMBER,
        "comment": comment,
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": get_filling_mode(broker_sym),
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        rr = tp_dist / max(0.1, sl_dist)
        print(
            f"\n[OF SCALP #{idx}/{cfg['max_trades']}] {direction} #{res.order} {cfg['lot']:.2f}L @ ${res.price:.2f} "
            f"| SL ${final_sl:.2f} (-${sl_dist:.1f}) | BE +${cfg['be_trigger']:.2f} | TP ${final_tp:.2f} (1:{rr:.1f}) | {flow['reason']}"
        )
        return True
    print(f"\n[OF ERROR] {getattr(res, 'comment', res)} (code {getattr(res, 'retcode', -1)})")
    return False


def main():
    cfg = select_profile()
    acquire_single_instance_lock()

    rr = cfg["tp_dist"] / max(0.1, cfg["sl_dist"])
    be_pct_int = int(round(cfg["be_lock_pct"] * 100))
    fl_pct_int = int(round(cfg["flip_lock_pct"] * 100))
    print("\n" + "=" * 80)
    print(f"  INDECATOR TURBO ORDER-FLOW SCALPER — {cfg['name']}")
    print(f"  Engine   : 0.25s Tick Flow (Δ5s/Δ20s + Cached Bars) | 0.15s BE Guard | Cooldown {cfg['cooldown']}s")
    print(f"  Sizing   : {cfg['lot']:.2f} Lots | Max Pos: {cfg['max_trades']} ({'Add ONLY after BE' if cfg['require_be_for_add'] else 'Multi-Entry Scaling'})")
    print(f"  SL / TP  : Hard SL -${cfg['sl_dist']:.2f} | TP +${cfg['tp_dist']:.2f} (1:{rr:.1f} R:R)")
    print(f"  BE/Trail : At +${cfg['be_trigger']:.2f}+ locks {be_pct_int}% of profit (e.g. +$1.00 -> +$0.50) | Flow-Flip {fl_pct_int}%")
    print(f"  Mode     : {'DRY-RUN SIMULATION' if DRY_RUN else 'LIVE MT5 EXECUTION'}")
    print("=" * 80)

    mt5_path = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    if not (mt5.initialize(path=mt5_path) if os.path.exists(mt5_path) else mt5.initialize()):
        print(f"[ERROR] MT5 initialization failed: {mt5.last_error()}")
        return

    acc = mt5.account_info()
    broker_sym = resolve_broker_symbol(SYMBOL)
    print(f"[OK] Connected: {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Symbol   : {SYMBOL} -> {broker_sym} | Magic: {MAGIC_NUMBER}\n")

    last_flow_poll = 0.0
    last_entry_time = 0.0
    latest_flow = None

    while True:
        try:
            now = time.time()
            manage_orderflow_trail_be(broker_sym, latest_flow, cfg)

            if now - last_flow_poll >= FLOW_POLL_SEC:
                last_flow_poll = now
                term = mt5.terminal_info()
                tick = mt5.symbol_info_tick(broker_sym)
                if not term or not tick:
                    time.sleep(FAST_TRAIL_SEC)
                    continue

                latest_flow = compute_order_flow(broker_sym)
                bid = tick.bid
                positions = get_open_scalps(broker_sym)
                open_cnt = len(positions)
                total_pnl = sum(p.profit for p in positions)
                algo_ok = bool(term.trade_allowed)
                cooldown_rem = max(0, int(cfg["cooldown"] - (now - last_entry_time)))

                # Check if allowed to open a new entry under selected mode
                all_at_be = all(is_position_at_be(p) for p in positions)
                can_add = (open_cnt < cfg["max_trades"]) and (open_cnt == 0 or (not cfg["require_be_for_add"]) or all_at_be)

                if latest_flow and can_add and (algo_ok or DRY_RUN) and cooldown_rem == 0:
                    sig = latest_flow["signal"]
                    if sig in ("BUY", "SELL"):
                        is_buy = sig == "BUY"
                        same_dir_ok = all((p.type == mt5.POSITION_TYPE_BUY) == is_buy for p in positions)
                        ref_price = tick.ask if is_buy else tick.bid
                        if same_dir_ok and is_far_enough(ref_price, positions, cfg["min_spacing"]):
                            if execute_orderflow_scalp(broker_sym, sig, latest_flow, open_cnt + 1, cfg):
                                last_entry_time = now
                                positions = get_open_scalps(broker_sym)
                                open_cnt = len(positions)

                algo_tag = "ALGO ON" if algo_ok else "ALGO OFF"
                if latest_flow:
                    vw_tag = ">VWAP" if latest_flow["above_vwap"] else "<VWAP"
                    of_str = f"OF:{latest_flow['signal']}({latest_flow['delta_5s']:+.0f}%Δ5|{latest_flow['delta_20s']:+.0f}%Δ20|{latest_flow['vel_ratio']:.1f}x|{vw_tag}|5M:{latest_flow['htf_bias']})"
                else:
                    of_str = "OF:WARMING"
                be_cnt = sum(1 for p in positions if is_position_at_be(p))
                pos_str = f"{open_cnt}/{cfg['max_trades']}({total_pnl:+.2f}|BE:{be_cnt})" if open_cnt > 0 else f"0/{cfg['max_trades']}"
                print(f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${bid:.2f} | {of_str} | {pos_str} | [{algo_tag}]      ", end="", flush=True)

        except KeyboardInterrupt:
            print("\n\n[STOPPED] Order-Flow Scalper stopped cleanly. Existing SL/TP remain active on Exness.")
            break
        except Exception as e:
            print(f"\n[WARN] {e}")

        time.sleep(FAST_TRAIL_SEC)

    mt5.shutdown()


if __name__ == "__main__":
    main()
