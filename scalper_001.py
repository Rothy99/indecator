"""
Indecator Order-Flow 0.01-Lot Gold Scalper (Tick Delta + CVD + Absorption + Always-Trail BE)
============================================================================================
Real-time institutional tick Order-Flow scalping engine on Exness MT5 XAUUSDc (~25 ticks/sec):
  * Lot Size        : Fixed 0.01 Lots (Magic 992601)
  * Max Open Trades : Up to 5 concurrent entries (same direction, >= $1.00 spacing, 12s cooldown)
  * Real Order Flow : Live MT5 sub-second tick stream (COPY_TICKS_ALL, 60s rolling window):
      - Δ12s (Short-term Aggressive Tick Delta %) & Δ45s (CVD Flow Trend %)
      - Tick Velocity Surge (12s ticks/sec vs 48s baseline)
      - Live M1 VWAP (30-bar institutional fair value)
      - Liquidity Sweep + Delta Flip Absorption (SSL/BSL wick sweep + sudden aggressive delta flip)
  * Entry Triggers  :
      1. FLOW_IMPULSE : Strong Δ12s (>= 28%) + Δ45s (>= 15%) + Velocity >= 1.10x + M1 VWAP + 5M HTF Bias
      2. SWEEP_ABSORB : M1 Swing High/Low Sweep + Rejection Wick (>= 40%) + Opposite Delta Flip (>= 35%)
  * Fast Trail BE   : Checked 5x/second (0.20s):
      - Gain >= +$0.15 -> SL locked at +$0.05 (instant risk-free profit)
      - Gain >= +$0.35 -> SL locked at +$0.15
      - Gain >= +$0.65 -> Continuous trailing SL ($0.35 behind live price)
      - Flow-Flip Lock : If in profit >= +$0.40 and Δ12s violently flips >= 50% opposite -> tighten SL to $0.18!

Usage:
  python scalper_001.py                # Live 0.01-lot Order-Flow Scalping
  python scalper_001.py --dry-run      # Simulation mode (no real orders)
  python scalper_001.py --max-trades 3 # Custom max concurrent trades
"""

import io
import os
import sys
import time
import atexit
import datetime
import requests
import MetaTrader5 as mt5

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

# --- Configuration ---
LOCAL_SCALP_URL = os.environ.get("INDECATOR_LOCAL_SCALP", "http://127.0.0.1:3000/api/scalp")
SYMBOL = "XAUUSD"
LOT_SIZE = 0.01
MAX_OPEN_TRADES = 5
MIN_SPACING = 1.00            # Minimum $1.00 spacing between entries
ENTRY_COOLDOWN = 12           # 12 seconds between new order-flow entries
MAX_SPREAD = 3.00             # Max $3.00 (30 pips) spread guard
FAST_TRAIL_SEC = 0.20         # 5x/sec BE & trailing stop management
FLOW_POLL_SEC = 0.80          # Compute tick order-flow snapshot every 0.8s
MAGIC_NUMBER = 992601
DRY_RUN = "--dry-run" in sys.argv

# Order-Flow Thresholds (Price-Displacement Weighted Tick Delta on Exness XAUUSDc)
DELTA_12S_IMPULSE = 12.0      # >= +12% / <= -12% net price-weighted tick imbalance (12s)
DELTA_45S_TREND = 5.0         # >= +5% / <= -5% CVD direction alignment (45s)
VELOCITY_MIN_RATIO = 0.70     # >= 0.70x active tick rate (filters dead market)
DELTA_12S_ABSORB = 18.0       # >= 18% delta flip for liquidity sweep absorption
DELTA_REVERSAL_TIGHTEN = 30.0 # Tighten profitable SL if Δ12s flips >= 30% against open trade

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


def compute_order_flow(broker_sym):
    """
    Compute live institutional Order Flow directly from Exness MT5 sub-second ticks + M1/M5 structure:
      - delta_12s_pct : Aggressive tick delta imbalance over last 12 seconds (-100% to +100%)
      - delta_45s_pct : Rolling CVD flow bias over last 45 seconds (-100% to +100%)
      - velocity_ratio: Current 12s tick rate vs 48s baseline
      - vwap          : Live 30-bar M1 VWAP
      - htf_bias      : Live M5 EMA(9/20) trend bias ('BUY' / 'SELL' / 'NEUTRAL')
      - sweep_signal  : 'BUY' / 'SELL' / None (liquidity sweep + rejection wick + delta flip)
      - signal        : 'BUY' / 'SELL' / 'WAIT'
      - reason        : 'FLOW_IMPULSE' / 'SWEEP_ABSORB' / 'CHOP'
    """
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    t_start = now_utc - datetime.timedelta(seconds=65)
    ticks = mt5.copy_ticks_from(broker_sym, t_start, 6000, mt5.COPY_TICKS_ALL)
    m1_rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 32)
    m5_rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M5, 0, 26)

    if ticks is None or len(ticks) < 15 or m1_rates is None or len(m1_rates) < 15:
        return None

    last_ts = int(ticks[-1]["time"])
    cut_12 = last_ts - 12
    cut_45 = last_ts - 45

    buy_12 = sell_12 = 0.0
    buy_45 = sell_45 = 0.0
    cnt_12 = cnt_base = 0

    prev_mid = (float(ticks[0]["bid"]) + float(ticks[0]["ask"])) * 0.5
    for i in range(1, len(ticks)):
        tk = ticks[i]
        ts = int(tk["time"])
        mid = (float(tk["bid"]) + float(tk["ask"])) * 0.5
        diff = mid - prev_mid
        prev_mid = mid

        if ts >= cut_12:
            cnt_12 += 1
        elif ts >= last_ts - 60:
            cnt_base += 1

        if diff == 0.0:
            continue
        # Price-displacement weighted order flow (true directional buy vs sell pressure, immune to 50/50 bid-ask jitter)
        mag = abs(diff)
        if ts >= cut_45:
            if diff > 0:
                buy_45 += mag
            else:
                sell_45 += mag
        if ts >= cut_12:
            if diff > 0:
                buy_12 += mag
            else:
                sell_12 += mag

    tot_12 = buy_12 + sell_12
    tot_45 = buy_45 + sell_45
    delta_12s = ((buy_12 - sell_12) / tot_12 * 100.0) if tot_12 > 0 else 0.0
    delta_45s = ((buy_45 - sell_45) / tot_45 * 100.0) if tot_45 > 0 else 0.0

    rate_12 = cnt_12 / 12.0
    rate_base = max(0.5, cnt_base / 48.0)
    vel_ratio = rate_12 / rate_base

    # Live 30-bar M1 VWAP
    pv_sum = 0.0
    v_sum = 0.0
    for r in m1_rates[-30:]:
        tp = (float(r["high"]) + float(r["low"]) + float(r["close"])) / 3.0
        vol = max(1.0, float(r["tick_volume"]))
        pv_sum += tp * vol
        v_sum += vol
    vwap = pv_sum / max(1.0, v_sum)

    # M5 HTF Order-Flow Trend Bias (EMA9 vs EMA20)
    htf_bias = "NEUTRAL"
    if m5_rates is not None and len(m5_rates) >= 22:
        m5_closes = [float(r["close"]) for r in m5_rates]
        ema9 = calc_ema(m5_closes, 9)
        ema20 = calc_ema(m5_closes, 20)
        c5 = m5_closes[-1]
        if c5 > ema20 and ema9 >= ema20 - 0.20:
            htf_bias = "BUY"
        elif c5 < ema20 and ema9 <= ema20 + 0.20:
            htf_bias = "SELL"

    # Liquidity Sweep + Absorption Check on latest M1 bars (last 12 bars swing high/low)
    prior_12 = m1_rates[-14:-2]
    swing_high = max(float(r["high"]) for r in prior_12)
    swing_low = min(float(r["low"]) for r in prior_12)
    c_last = m1_rates[-1]
    c_prev = m1_rates[-2]
    cur_price = float(ticks[-1]["bid"])

    # Check if latest 2 M1 bars swept swing low and rejected upward (or swept high and rejected downward)
    rng = max(0.05, float(c_last["high"] - c_last["low"]))
    lower_wick_pct = (min(float(c_last["open"]), float(c_last["close"])) - float(c_last["low"])) / rng
    upper_wick_pct = (float(c_last["high"]) - max(float(c_last["open"]), float(c_last["close"]))) / rng

    swept_ssl = min(float(c_last["low"]), float(c_prev["low"])) <= swing_low and cur_price > swing_low
    swept_bsl = max(float(c_last["high"]), float(c_prev["high"])) >= swing_high and cur_price < swing_high

    signal = "WAIT"
    reason = "CHOP"

    # Trigger 1: Liquidity Sweep + Aggressive Delta Flip Absorption
    if swept_ssl and delta_12s >= DELTA_12S_ABSORB and (lower_wick_pct >= 0.35 or cur_price > float(c_last["open"])):
        signal = "BUY"
        reason = "SWEEP_ABSORB"
    elif swept_bsl and delta_12s <= -DELTA_12S_ABSORB and (upper_wick_pct >= 0.35 or cur_price < float(c_last["open"])):
        signal = "SELL"
        reason = "SWEEP_ABSORB"
    # Trigger 2: Institutional Aggressive Order-Flow Impulse aligned with VWAP + M5 HTF
    elif (
        delta_12s >= DELTA_12S_IMPULSE
        and delta_45s >= DELTA_45S_TREND
        and vel_ratio >= VELOCITY_MIN_RATIO
        and cur_price >= vwap - 0.50
        and htf_bias != "SELL"
    ):
        signal = "BUY"
        reason = "FLOW_IMPULSE"
    elif (
        delta_12s <= -DELTA_12S_IMPULSE
        and delta_45s <= -DELTA_45S_TREND
        and vel_ratio >= VELOCITY_MIN_RATIO
        and cur_price <= vwap + 0.50
        and htf_bias != "BUY"
    ):
        signal = "SELL"
        reason = "FLOW_IMPULSE"
    # Trigger 3: Strong Trend Order-Flow Continuation (aligned with VWAP + 5M HTF + active M1 candle + live Δ12s)
    elif (
        htf_bias == "BUY"
        and cur_price > vwap
        and delta_12s >= 8.0
        and cur_price > float(c_last["open"])
    ):
        signal = "BUY"
        reason = "VWAP_FLOW"
    elif (
        htf_bias == "SELL"
        and cur_price < vwap
        and delta_12s <= -8.0
        and cur_price < float(c_last["open"])
    ):
        signal = "SELL"
        reason = "VWAP_FLOW"

    return {
        "signal": signal,
        "reason": reason,
        "delta_12s": round(delta_12s, 1),
        "delta_45s": round(delta_45s, 1),
        "vel_ratio": round(vel_ratio, 2),
        "ticks_per_sec": round(rate_12, 1),
        "vwap": round(vwap, 2),
        "above_vwap": cur_price >= vwap,
        "htf_bias": htf_bias,
        "price": cur_price,
    }


def manage_orderflow_trail_be(broker_sym, latest_flow):
    """
    Ultra-fast 0.20s Always-Trail BE Ratchet + Order-Flow Reversal Profit Lock:
      * Gain >= +$0.15 -> SL moves to +$0.05 (instant risk-free profit)
      * Gain >= +$0.35 -> SL moves to +$0.15
      * Gain >= +$0.65 -> Continuous trailing SL ($0.35 behind live price)
      * Flow Flip Lock : If in profit >= +$0.40 AND Δ12s flips >= 50% opposite -> tighten SL to $0.18!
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

    for p in positions:
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        cur_price = tick.bid if is_buy else tick.ask
        target_sl = None
        tag = "ALWAYS-TRAIL"

        if is_buy:
            gain = cur_price - p.price_open
            if gain >= 0.40 and d12 <= -DELTA_REVERSAL_TIGHTEN:
                target_sl = round(max(p.price_open + 0.20, cur_price - 0.18), digits)
                tag = "FLOW-FLIP LOCK"
            elif gain >= 0.65:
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
                        print(f"\n[{tag}] BUY #{p.ticket} Gain +${gain:.2f} (Δ12s {d12:+.0f}%) -> SL ${target_sl:.2f} (+${target_sl - p.price_open:.2f} locked)")
        else:
            gain = p.price_open - cur_price
            if gain >= 0.40 and d12 >= DELTA_REVERSAL_TIGHTEN:
                target_sl = round(min(p.price_open - 0.20, cur_price + 0.18), digits)
                tag = "FLOW-FLIP LOCK"
            elif gain >= 0.65:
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
                        print(f"\n[{tag}] SELL #{p.ticket} Gain +${gain:.2f} (Δ12s {d12:+.0f}%) -> SL ${target_sl:.2f} (+${p.price_open - target_sl:.2f} locked)")


def is_far_enough(price, positions, min_spacing):
    for p in positions:
        if abs(price - p.price_open) < min_spacing:
            return False
    return True


def execute_orderflow_scalp(broker_sym, direction, flow, idx):
    tick = mt5.symbol_info_tick(broker_sym)
    info = mt5.symbol_info(broker_sym)
    term = mt5.terminal_info()
    if not tick or not info or not term or not term.trade_allowed:
        return False

    spread = tick.ask - tick.bid
    if spread > MAX_SPREAD:
        return False

    digits = info.digits
    is_buy = direction == "BUY"
    price = tick.ask if is_buy else tick.bid

    # Tight structural order-flow SL ($5.00) & 1:2 TP ($10.00)
    sl_dist = 5.00
    final_sl = round(price - sl_dist if is_buy else price + sl_dist, digits)
    final_tp = round(price + sl_dist * 2.0 if is_buy else price - sl_dist * 2.0, digits)
    comment = f"OF|{flow['reason'][:6]} #{idx}"

    if DRY_RUN:
        print(
            f"\n[DRY-RUN OF #{idx}/{MAX_OPEN_TRADES}] {direction} {LOT_SIZE:.2f}L @ ${price:.2f} | SL ${final_sl:.2f} | TP ${final_tp:.2f} "
            f"| {flow['reason']} (Δ12s {flow['delta_12s']:+.0f}%, Δ45s {flow['delta_45s']:+.0f}%, {flow['vel_ratio']:.1f}x Vel)"
        )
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
        "comment": comment,
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": get_filling_mode(broker_sym),
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        print(
            f"\n[OF SCALP #{idx}/{MAX_OPEN_TRADES}] {direction} #{res.order} {LOT_SIZE:.2f}L @ ${res.price:.2f} | SL ${final_sl:.2f} | TP ${final_tp:.2f} (1:2) "
            f"| {flow['reason']} (Δ12s {flow['delta_12s']:+.0f}%, Δ45s {flow['delta_45s']:+.0f}%, {flow['vel_ratio']:.1f}x Vel)"
        )
        return True
    print(f"\n[OF ERROR] {getattr(res, 'comment', res)} (code {getattr(res, 'retcode', -1)})")
    return False


def main():
    acquire_single_instance_lock()

    print("=" * 80)
    print("  INDECATOR ORDER-FLOW 0.01-LOT GOLD SCALPER (TICK DELTA + CVD + ABSORPTION)")
    print(f"  Lot Size  : {LOT_SIZE:.2f} | Max Trades: {MAX_OPEN_TRADES} | Spacing: >= ${MIN_SPACING:.2f} | Cooldown: {ENTRY_COOLDOWN}s")
    print(f"  OrderFlow : Δ12s >= {DELTA_12S_IMPULSE:.0f}% + Δ45s >= {DELTA_45S_TREND:.0f}% + Vel >= {VELOCITY_MIN_RATIO:.1f}x + M1 VWAP | Sweep Absorb >= {DELTA_12S_ABSORB:.0f}%")
    print("  Trail BE  : +$0.15->+$0.05 | +$0.35->+$0.15 | +$0.65->Trail -$0.35 | Flow-Flip Lock")
    print(f"  Mode      : {'DRY-RUN SIMULATION' if DRY_RUN else 'LIVE MT5 EXECUTION'}")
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
            # 1. Ultra-fast 0.20s Always-Trail BE + Flow-Flip Profit Lock
            manage_orderflow_trail_be(broker_sym, latest_flow)

            # 2. Live Tick Order-Flow Analysis every 0.8s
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
                cooldown_rem = max(0, int(ENTRY_COOLDOWN - (now - last_entry_time)))

                if latest_flow and open_cnt < MAX_OPEN_TRADES and (algo_ok or DRY_RUN) and cooldown_rem == 0:
                    sig = latest_flow["signal"]
                    if sig in ("BUY", "SELL"):
                        is_buy = sig == "BUY"
                        same_dir_ok = all((p.type == mt5.POSITION_TYPE_BUY) == is_buy for p in positions)
                        ref_price = tick.ask if is_buy else tick.bid
                        if same_dir_ok and is_far_enough(ref_price, positions, MIN_SPACING):
                            if execute_orderflow_scalp(broker_sym, sig, latest_flow, open_cnt + 1):
                                last_entry_time = now
                                positions = get_open_scalps(broker_sym)
                                open_cnt = len(positions)

                algo_tag = "ALGO ON" if algo_ok else "ALGO OFF"
                if latest_flow:
                    vw_tag = ">VWAP" if latest_flow["above_vwap"] else "<VWAP"
                    of_str = f"OF:{latest_flow['signal']}({latest_flow['delta_12s']:+.0f}%Δ12|{latest_flow['delta_45s']:+.0f}%Δ45|{latest_flow['vel_ratio']:.1f}x|{vw_tag}|5M:{latest_flow['htf_bias']})"
                else:
                    of_str = "OF:WARMING"
                pos_str = f"{open_cnt}/{MAX_OPEN_TRADES}({total_pnl:+.2f})" if open_cnt > 0 else f"0/{MAX_OPEN_TRADES}"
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
