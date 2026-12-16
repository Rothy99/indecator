"""
Indecator Unified Institutional Points Scalper EA (XAUUSD M1/M5)
=================================================================
Merged All-in-One High-Analysis Strategy + 4-Way OCO Execution Engine:
  1. Multi-Timeframe Structure : M5 + M1 EMA 9/20 + MSS/CHoCH Trend Alignment
  2. Local MT5 Liquidity Heatmap: 24-Bin M1 Volume Profile (POC, Buy Wall, Sell Wall, Buy/Sell Vol %)
  3. ICT Institutional Patterns : Stop Hunt (Turtle Soup Sweep), FVG (BISI/SIBI), Order Block, Premium/Discount
  4. Real-Time Tick Order Flow  : Rolling 24-tick Delta % (instant buyer/seller pressure)
  5. High-Analysis 4-Way OCO    : Arms BUY LIMIT + SELL LIMIT + BUY STOP + SELL STOP snapped to
                                  Heatmap Walls / FVG / Swing Breakouts with Trend-Priority Staggering.
  6. 0.05s OCO + 1:2 Micro Trail: Instant OCO cancel on fill, OCO Unhedge guard, Hard $1.30 SL,
                                  Exact $2.60 TP (1:2 R:R), BE +$1.10 -> +$0.60, Trail -$0.55 above +$1.45.

Usage:
  python points_scalper.py              # Interactive menu ([1] 0.01L / [2] 0.05L / [3] Dry-Run)
  python points_scalper.py --mode 1     # Live 0.01L High-Analysis 4-Way
  python points_scalper.py --mode 2     # Live 0.05L High-Analysis 4-Way (Recommended)
  python points_scalper.py --dry-run    # Safe simulation on live MT5 ticks
"""

import io
import os
import sys
import time
import atexit
import datetime
from collections import deque
import MetaTrader5 as mt5

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

SYMBOL = "XAUUSD"
MAGIC_NUMBER = 992607
FAST_LOOP_SEC = 0.05            # 20x/sec local tick read + instant OCO cancel + micro trailing stop
BRACKET_POLL_SEC = 0.50         # 2x/sec snappy broker-safe order sync (fast fills, no 10026 spam)
MIN_MODIFY_INTERVAL = 1.5       # Min 1.5s between TRADE_ACTION_MODIFY calls per order type
MAX_SPREAD = 0.35               # Pause & pull orders if spread > $0.35
DAILY_MAX_LOSS_PCT = 0.05       # 5% daily loss circuit breaker
POST_SL_PAUSE_1 = 3             # Fast 3s reset after 1 SL
POST_SL_PAUSE_2 = 10            # Short 10s reset after 2 consecutive SLs
MIN_CONF_SCORE = 52             # Minimum directional confluence score to prioritize a side
MARKET_JOIN_SCORE = 60          # Score >= 60% + matching tick flow -> INSTANT MARKET JOIN!

PROFILES = {
    "1": {
        "name": "QUICK SAFE 4-WAY (0.01L | LIMIT+STOP | SL $1.10 | TP $2.20 | FAST BE +$0.75)",
        "lot": 0.01,
        "bracket_dist": 0.35,
        "recenter_step": 0.25,
        "sl_dist": 1.10,        # Quick Hard $1.10 SL (-$1.10 @ 0.01L)
        "safety_tp": 2.20,      # Exact 1:2 R:R TP (+$2.20 @ 0.01L)
        "be_trigger": 0.75,     # Fast BE at +$0.75 gain -> lock +$0.40
        "be_lock": 0.40,
        "trail_trigger": 1.05,  # Above +$1.05 -> quick trail -$0.35 behind peak
        "trail_dist": 0.35,
        "dry_run": False,
    },
    "2": {
        "name": "QUICK PRO 4-WAY (0.05L | LIMIT+STOP | SL $1.10 | TP $2.20 | FAST BE +$0.75)",
        "lot": 0.05,
        "bracket_dist": 0.35,
        "recenter_step": 0.25,
        "sl_dist": 1.10,        # Quick Hard $1.10 SL (-$5.50 @ 0.05L)
        "safety_tp": 2.20,      # Exact 1:2 R:R TP (+$11.00 @ 0.05L)
        "be_trigger": 0.75,     # Fast BE at +$0.75 gain -> lock +$0.40 (+$2.00 guaranteed!)
        "be_lock": 0.40,
        "trail_trigger": 1.05,  # Above +$1.05 -> quick trail -$0.35 behind peak
        "trail_dist": 0.35,
        "dry_run": False,
    },
    "3": {
        "name": "DRY-RUN SIMULATION (0.05L | QUICK 4-WAY | ZERO RISK)",
        "lot": 0.05,
        "bracket_dist": 0.35,
        "recenter_step": 0.25,
        "sl_dist": 1.10,
        "safety_tp": 2.20,
        "be_trigger": 0.75,
        "be_lock": 0.40,
        "trail_trigger": 1.05,
        "trail_dist": 0.35,
        "dry_run": True,
    },
}

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LOCK_FILE = os.path.join(BASE_DIR, "data", "points_scalper.pid")


def select_profile():
    mode_arg = None
    if "--dry-run" in sys.argv:
        mode_arg = "3"
    elif "--mode" in sys.argv:
        try:
            raw = sys.argv[sys.argv.index("--mode") + 1].strip()
            if raw in PROFILES:
                mode_arg = raw
            elif raw == "4":
                mode_arg = "2"  # Legacy --mode 4 maps cleanly to merged Mode 2
        except Exception:
            pass

    if mode_arg in PROFILES:
        cfg = dict(PROFILES[mode_arg])
    elif not sys.stdin or not sys.stdin.isatty():
        cfg = dict(PROFILES["2"])
    else:
        print("=" * 86)
        print("  INDECATOR UNIFIED INSTITUTIONAL SCALPER — HIGH ANALYSIS + 4-WAY OCO")
        print("  Engines : M5/M1 Trend + Heatmap Walls + ICT (Sweep/FVG/OB/P-D) + Tick Flow Delta")
        print("  Orders  : BUY LIMIT + SELL LIMIT + BUY STOP + SELL STOP | Exact 1:2 TP | 0.05s OCO")
        print("=" * 86)
        print("  [1] QUICK SAFE 4-WAY          (0.01L | SL $1.10 / TP $2.20 | BE +$0.75->+$0.40)")
        print("")
        print("  [2] QUICK PRO 4-WAY           (0.05L | SL $1.10 / TP $2.20 | BE +$0.75->+$0.40) [REC]")
        print("")
        print("  [3] DRY-RUN SIMULATION        (0.05L | Live Signals, Zero Real Orders)")
        print("=" * 86)
        choice = input("  Select mode [1 / 2 / 3] (Press Enter for 2): ").strip() or "2"
        cfg = dict(PROFILES.get(choice, PROFILES["2"]))

    if "--lot" in sys.argv:
        try:
            cfg["lot"] = max(0.01, float(sys.argv[sys.argv.index("--lot") + 1]))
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
                    if "points_scalper" in " ".join(p.cmdline()).lower():
                        print(f"[INFO] Stopping previous Points Scalper instance (PID {old_pid})...")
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
    for s in (mt5.symbols_get() or []):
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


def get_bot_positions(broker_sym):
    return [p for p in (mt5.positions_get(symbol=broker_sym) or []) if p.magic == MAGIC_NUMBER]


def get_bot_orders(broker_sym):
    return [o for o in (mt5.orders_get(symbol=broker_sym) or []) if o.magic == MAGIC_NUMBER]


def cancel_all_bot_orders(broker_sym, dry_run=False, reason=""):
    for o in get_bot_orders(broker_sym):
        if dry_run:
            continue
        res = mt5.order_send({"action": mt5.TRADE_ACTION_REMOVE, "order": o.ticket})
        if res and res.retcode == mt5.TRADE_RETCODE_DONE and reason:
            print(f"\n[OCO CANCEL] #{o.ticket} removed ({reason})")


def calc_today_pnl(broker_sym):
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    day_start = datetime.datetime(now_utc.year, now_utc.month, now_utc.day, tzinfo=datetime.timezone.utc)
    deals = mt5.history_deals_get(day_start, now_utc + datetime.timedelta(hours=14)) or []
    realized = sum(
        float(d.profit) + float(d.swap) + float(d.commission)
        for d in deals
        if d.magic == MAGIC_NUMBER and d.symbol == broker_sym
    )
    floating = sum(float(p.profit) for p in get_bot_positions(broker_sym))
    return realized + floating


def get_latest_deal_ticket():
    now = datetime.datetime.now(datetime.timezone.utc)
    deals = mt5.history_deals_get(now - datetime.timedelta(minutes=5), now + datetime.timedelta(hours=14)) or []
    bot_deals = [d for d in deals if d.magic == MAGIC_NUMBER and d.entry == 1]
    return max((d.ticket for d in bot_deals), default=0)


def check_closed_deal_guard(broker_sym, guard):
    now_ts = time.time()
    if now_ts - guard["last_check"] < 1.0:
        return
    guard["last_check"] = now_ts
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    deals = mt5.history_deals_get(now_utc - datetime.timedelta(minutes=3), now_utc + datetime.timedelta(hours=14)) or []
    for d in sorted(deals, key=lambda x: x.ticket):
        if d.magic != MAGIC_NUMBER or d.symbol != broker_sym or d.entry != 1:
            continue
        if d.ticket <= guard["last_ticket"]:
            continue
        guard["last_ticket"] = d.ticket
        net = float(d.profit) + float(d.swap) + float(d.commission)
        if net < -0.05:
            guard["consec_losses"] += 1
            pause = POST_SL_PAUSE_2 if guard["consec_losses"] >= 2 else POST_SL_PAUSE_1
            guard["pause_until"] = max(guard["pause_until"], now_ts + pause)
            print(f"\n[SL HIT] #{d.ticket} PnL={net:+.2f} | Loss #{guard['consec_losses']} -> Pause {pause}s")
        else:
            guard["consec_losses"] = 0
            print(f"\n[WIN CLOSED] #{d.ticket} PnL={net:+.2f} | Ready for next High-Analysis setup")


def _ema(vals, p):
    if len(vals) < p:
        return sum(vals) / max(1, len(vals))
    k = 2.0 / (p + 1.0)
    e = sum(vals[:p]) / p
    for v in vals[p:]:
        e = v * k + e * (1.0 - k)
    return e


def compute_local_heatmap(rates_m1, cur_price, bins=24):
    """24-Bin Local MT5 M1 Liquidity Heatmap: returns POC, buy_wall, sell_wall, buy_vol_pct."""
    hi = max(float(r["high"]) for r in rates_m1)
    lo = min(float(r["low"]) for r in rates_m1)
    span = max(hi - lo, 0.50)
    step = span / bins
    buy_bins = [0.0] * bins
    sell_bins = [0.0] * bins
    tot_buy = 0.0
    tot_sell = 0.0

    for r in rates_m1:
        o, h, l, c = float(r["open"]), float(r["high"]), float(r["low"]), float(r["close"])
        v = max(1.0, float(r["tick_volume"]))
        rng = max(h - l, 0.01)
        buy_ratio = max(0.15, min(0.85, (c - l) / rng))
        bv = v * buy_ratio
        sv = v * (1.0 - buy_ratio)
        tot_buy += bv
        tot_sell += sv
        mid = (h + l + c) / 3.0
        idx = max(0, min(bins - 1, int((mid - lo) / step)))
        buy_bins[idx] += bv
        sell_bins[idx] += sv

    tot_bins = [buy_bins[i] + sell_bins[i] for i in range(bins)]
    poc_idx = max(range(bins), key=lambda i: tot_bins[i])
    poc_px = lo + (poc_idx + 0.5) * step

    # Strongest Buy Wall below cur_price (within $2.50) & Sell Wall above cur_price (within $2.50)
    buy_wall = None
    best_bv = 0.0
    sell_wall = None
    best_sv = 0.0
    for i in range(bins):
        px = lo + (i + 0.5) * step
        if cur_price - 2.50 <= px <= cur_price - 0.30 and buy_bins[i] > best_bv:
            best_bv = buy_bins[i]
            buy_wall = px
        if cur_price + 0.30 <= px <= cur_price + 2.50 and sell_bins[i] > best_sv:
            best_sv = sell_bins[i]
            sell_wall = px

    buy_pct = (tot_buy / max(1.0, tot_buy + tot_sell)) * 100.0
    return {
        "poc": poc_px,
        "buy_wall": buy_wall,
        "sell_wall": sell_wall,
        "buy_pct": buy_pct,
        "sell_pct": 100.0 - buy_pct,
    }


def analyze_market_confluence(broker_sym, tick, flow_delta_pct):
    """
    Unified Institutional High-Analysis Engine (100% local MT5 M1 + M5 + Heatmap + ICT + Tick Flow).
    Returns dict with regime, buy_score, sell_score, zones (buy_wall, sell_wall, fvg_bull, fvg_bear),
    swing_hi, swing_lo, avg_rng, exhaustion flag, and compact HUD tags.
    """
    rates_m1 = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 65)
    rates_m5 = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M5, 0, 30)
    if rates_m1 is None or len(rates_m1) < 25 or rates_m5 is None or len(rates_m5) < 22:
        return None

    cur_px = (float(tick.bid) + float(tick.ask)) * 0.5
    m1_closes = [float(r["close"]) for r in rates_m1]
    m5_closes = [float(r["close"]) for r in rates_m5]

    # 1. M5 + M1 Trend Alignment
    m1_e9, m1_e20 = _ema(m1_closes, 9), _ema(m1_closes, 20)
    m5_e9, m5_e20 = _ema(m5_closes, 9), _ema(m5_closes, 20)
    m1_bias = "UP" if m1_e9 > m1_e20 + 0.30 else ("DN" if m1_e9 < m1_e20 - 0.30 else "SIDE")
    m5_bias = "UP" if m5_e9 > m5_e20 + 0.55 else ("DN" if m5_e9 < m5_e20 - 0.55 else "SIDE")

    # Volatility / Dead Chop / Exhaustion Check
    last3 = rates_m1[-4:-1]
    last10 = rates_m1[-11:-1]
    swing_hi_3 = max(float(r["high"]) for r in last3)
    swing_lo_3 = min(float(r["low"]) for r in last3)
    avg_rng_3 = sum(float(r["high"]) - float(r["low"]) for r in last3) / 3.0
    avg_rng_10 = sum(float(r["high"]) - float(r["low"]) for r in last10) / 10.0
    cur_bar_rng = float(rates_m1[-1]["high"]) - float(rates_m1[-1]["low"])
    is_exhaustion = avg_rng_10 > 0.30 and cur_bar_rng > avg_rng_10 * 3.2

    # 2. Local MT5 M1 Liquidity Heatmap
    hm = compute_local_heatmap(rates_m1[-60:], cur_px, bins=24)

    # 3. ICT Institutional Patterns:
    #    (a) Premium / Discount (20-bar M1 dealing range)
    r20 = rates_m1[-21:-1]
    hi20 = max(float(r["high"]) for r in r20)
    lo20 = min(float(r["low"]) for r in r20)
    pd_pct = ((cur_px - lo20) / max(0.20, hi20 - lo20)) * 100.0
    pd_zone = "DISC" if pd_pct <= 42.0 else ("PREM" if pd_pct >= 58.0 else "EQ")

    #    (b) Stop Hunt / Liquidity Sweep (Turtle Soup) on last 2 closed bars vs prior 8 bars
    prior8 = rates_m1[-11:-3]
    p8_hi = max(float(r["high"]) for r in prior8)
    p8_lo = min(float(r["low"]) for r in prior8)
    b1, b2 = rates_m1[-2], rates_m1[-3]
    bull_sweep = (float(b1["low"]) < p8_lo and float(b1["close"]) > p8_lo) or (float(b2["low"]) < p8_lo and float(b2["close"]) > p8_lo)
    bear_sweep = (float(b1["high"]) > p8_hi and float(b1["close"]) < p8_hi) or (float(b2["high"]) > p8_hi and float(b2["close"]) < p8_hi)

    #    (c) Active FVG (BISI / SIBI) within $1.80 of current price
    fvg_bull = None
    fvg_bear = None
    for idx in range(len(rates_m1) - 2, len(rates_m1) - 10, -1):
        c_prev, c_next = rates_m1[idx - 2], rates_m1[idx]
        if float(c_prev["high"]) < float(c_next["low"]) - 0.10:
            top = float(c_next["low"])
            if cur_px - 1.80 <= top <= cur_px - 0.20 and fvg_bull is None:
                fvg_bull = top
        if float(c_prev["low"]) > float(c_next["high"]) + 0.10:
            bot = float(c_next["high"])
            if cur_px + 0.20 <= bot <= cur_px + 1.80 and fvg_bear is None:
                fvg_bear = bot

    #    (d) MSS / CHoCH micro-breakout check
    mss_bull = float(rates_m1[-2]["close"]) > max(float(r["high"]) for r in rates_m1[-6:-2])
    mss_bear = float(rates_m1[-2]["close"]) < min(float(r["low"]) for r in rates_m1[-6:-2])

    # 4. Confluence Scoring (0 - 100)
    buy_score = 30
    sell_score = 30
    tags = []

    if m5_bias == "UP":
        buy_score += 18
    elif m5_bias == "DN":
        sell_score += 18
    if m1_bias == "UP":
        buy_score += 16
    elif m1_bias == "DN":
        sell_score += 16

    if hm["buy_pct"] >= 53.0:
        buy_score += 12
    elif hm["sell_pct"] >= 53.0:
        sell_score += 12
    if hm["buy_wall"] is not None:
        buy_score += 8
    if hm["sell_wall"] is not None:
        sell_score += 8

    if pd_zone == "DISC":
        buy_score += 10
    elif pd_zone == "PREM":
        sell_score += 10

    if bull_sweep:
        buy_score += 14
        tags.append("SWP+")
    if bear_sweep:
        sell_score += 14
        tags.append("SWP-")
    if fvg_bull is not None:
        buy_score += 8
        tags.append("FVG+")
    if fvg_bear is not None:
        sell_score += 8
        tags.append("FVG-")
    if mss_bull:
        buy_score += 10
        tags.append("MSS+")
    if mss_bear:
        sell_score += 10
        tags.append("MSS-")

    if flow_delta_pct >= 18.0:
        buy_score += 10
    elif flow_delta_pct <= -18.0:
        sell_score += 10

    buy_score = min(100, buy_score)
    sell_score = min(100, sell_score)

    if buy_score >= MIN_CONF_SCORE and buy_score >= sell_score + 10:
        regime = "BULL"
    elif sell_score >= MIN_CONF_SCORE and sell_score >= buy_score + 10:
        regime = "BEAR"
    else:
        regime = "RANGE"

    return {
        "regime": regime,
        "m5_bias": m5_bias,
        "m1_bias": m1_bias,
        "buy_score": buy_score,
        "sell_score": sell_score,
        "pd_zone": pd_zone,
        "hm": hm,
        "fvg_bull": fvg_bull,
        "fvg_bear": fvg_bear,
        "swing_hi_3": swing_hi_3,
        "swing_lo_3": swing_lo_3,
        "avg_rng_3": avg_rng_3,
        "is_exhaustion": is_exhaustion,
        "tags": "+".join(tags[:3]) if tags else "CLEAN",
    }


def manage_micro_trailing_stop(broker_sym, cfg):
    """0.05s OCO Cancel + OCO Unhedge + 1:2 BE & Micro Trailing Stop."""
    positions = get_bot_positions(broker_sym)
    if not positions:
        return False

    # Instant OCO: the moment ANY position fills, cancel the remaining pending orders!
    cancel_all_bot_orders(broker_sym, dry_run=cfg["dry_run"], reason="OCO filled")

    # Anti-Double-Trigger Guard: if a fast spike fills both sides, immediately close the weaker leg!
    if len(positions) >= 2 and not cfg["dry_run"]:
        has_buy = any(p.type == mt5.POSITION_TYPE_BUY for p in positions)
        has_sell = any(p.type == mt5.POSITION_TYPE_SELL for p in positions)
        if has_buy and has_sell:
            tick_now = mt5.symbol_info_tick(broker_sym)
            if tick_now:
                worst = min(positions, key=lambda x: x.profit)
                close_type = mt5.ORDER_TYPE_SELL if worst.type == mt5.POSITION_TYPE_BUY else mt5.ORDER_TYPE_BUY
                close_px = tick_now.bid if worst.type == mt5.POSITION_TYPE_BUY else tick_now.ask
                mt5.order_send({
                    "action": mt5.TRADE_ACTION_DEAL,
                    "symbol": broker_sym,
                    "position": worst.ticket,
                    "volume": worst.volume,
                    "type": close_type,
                    "price": close_px,
                    "deviation": 30,
                    "magic": MAGIC_NUMBER,
                    "comment": "OCO_UNHEDGE",
                    "type_time": mt5.ORDER_TIME_GTC,
                    "type_filling": get_filling_mode(broker_sym),
                })
                print(f"\n[OCO UNHEDGE] Closed opposing leg #{worst.ticket} ({worst.profit:+.2f}) -> 1 clean trade")
                positions = get_bot_positions(broker_sym)

    info = mt5.symbol_info(broker_sym)
    tick = mt5.symbol_info_tick(broker_sym)
    if not info or not tick or cfg["dry_run"]:
        return True
    digits = info.digits

    for p in positions:
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        cur = tick.bid if is_buy else tick.ask
        entry = float(p.price_open)
        gain = (cur - entry) if is_buy else (entry - cur)

        target_sl = None
        tag = ""
        if gain >= cfg["trail_trigger"]:
            lock_dist = max(cfg["be_lock"], gain - cfg["trail_dist"])
            target_sl = round(entry + lock_dist if is_buy else entry - lock_dist, digits)
            tag = "MICRO-TRAIL"
        elif gain >= cfg["be_trigger"]:
            target_sl = round(entry + cfg["be_lock"] if is_buy else entry - cfg["be_lock"], digits)
            tag = "BE-LOCK"

        if target_sl is not None:
            needs_move = (
                (is_buy and (p.sl == 0 or target_sl > p.sl + 0.02))
                or ((not is_buy) and (p.sl == 0 or target_sl < p.sl - 0.02))
            )
            safe_dist = (is_buy and cur > target_sl + 0.08) or ((not is_buy) and cur < target_sl - 0.08)
            if needs_move and safe_dist:
                res = mt5.order_send({
                    "action": mt5.TRADE_ACTION_SLTP,
                    "position": p.ticket,
                    "symbol": broker_sym,
                    "sl": target_sl,
                    "tp": p.tp,
                })
                if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                    locked = abs(target_sl - entry)
                    print(f"\n[{tag}] {'BUY' if is_buy else 'SELL'} #{p.ticket} Gain +${gain:.2f} -> SL ${target_sl:.2f} (+${locked:.2f} locked)")
    return True


def execute_market_entry(broker_sym, is_buy, cfg, tick, info, sig, flow_delta_pct):
    """Instant Market Execution (TRADE_ACTION_DEAL) when High-Analysis Confluence + Tick Flow align."""
    cancel_all_bot_orders(broker_sym, dry_run=cfg["dry_run"], reason="instant market join")
    digits = info.digits
    entry_px = float(tick.ask if is_buy else tick.bid)
    sl_px = round(entry_px - float(cfg["sl_dist"]) if is_buy else entry_px + float(cfg["sl_dist"]), digits)
    tp_px = round(entry_px + float(cfg["safety_tp"]) if is_buy else entry_px - float(cfg["safety_tp"]), digits)
    side_lbl = "BUY" if is_buy else "SELL"

    if cfg["dry_run"]:
        print(f"\n[SIM MARKET {side_lbl}] {cfg['lot']:.2f}L @ ${entry_px:.2f} | SL ${sl_px:.2f} | TP ${tp_px:.2f} (1:2) | {sig['regime']} [{sig['tags']}] Δ{flow_delta_pct:+.0f}%")
        return True

    req = {
        "action": mt5.TRADE_ACTION_DEAL,
        "symbol": broker_sym,
        "volume": float(cfg["lot"]),
        "type": mt5.ORDER_TYPE_BUY if is_buy else mt5.ORDER_TYPE_SELL,
        "price": entry_px,
        "sl": sl_px,
        "tp": tp_px,
        "deviation": 30,
        "magic": MAGIC_NUMBER,
        "comment": f"PTS_MKT_{'B' if is_buy else 'S'}",
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": get_filling_mode(broker_sym),
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        print(
            f"\n[MARKET {side_lbl} JOINED] #{res.order} {cfg['lot']:.2f}L @ ${entry_px:.2f} | "
            f"SL ${sl_px:.2f} (-${cfg['sl_dist']:.2f}) | TP ${tp_px:.2f} (1:2) | "
            f"{sig['regime']} B:{sig['buy_score']}%/S:{sig['sell_score']}% [{sig['tags']}] Δ{flow_delta_pct:+.0f}%"
        )
        return True
    if res:
        print(f"\n[ERR MARKET {side_lbl}] retcode={res.retcode} ({res.comment})")
    return False


def manage_high_analysis_4way(broker_sym, cfg, tick, info, flow_delta_pct, mod_times=None):
    """
    1. INSTANT MARKET JOIN: If High-Analysis Score >= 60% AND live tick flow confirms direction ->
       joins IMMEDIATELY at market (zero waiting, zero pending-order modify spam!).
    2. SMART 4-WAY BACKUP: Otherwise arms BUY/SELL LIMIT + BUY/SELL STOP snapped to Heatmap/FVG.
    """
    sig = analyze_market_confluence(broker_sym, tick, flow_delta_pct)
    if not sig:
        return "WARMING_UP"

    if sig["avg_rng_3"] < 0.45:
        cancel_all_bot_orders(broker_sym, cfg["dry_run"], f"dead chop rng=${sig['avg_rng_3']:.2f}")
        return f"CHOP_SKIP(rng:${sig['avg_rng_3']:.2f})"

    if sig["is_exhaustion"]:
        cancel_all_bot_orders(broker_sym, cfg["dry_run"], "parabolic spike shield")
        return "SPIKE_SHIELD"

    # --- PRIORITY 1: INSTANT MARKET JOIN ON HIGH-CONFLUENCE IMPULSE ---
    if sig["regime"] == "BULL" and sig["buy_score"] >= MARKET_JOIN_SCORE and flow_delta_pct >= 8.0:
        if execute_market_entry(broker_sym, True, cfg, tick, info, sig, flow_delta_pct):
            return f"MKT_BUY(B{sig['buy_score']}% Δ{flow_delta_pct:+.0f}%)"
    elif sig["regime"] == "BEAR" and sig["sell_score"] >= MARKET_JOIN_SCORE and flow_delta_pct <= -8.0:
        if execute_market_entry(broker_sym, False, cfg, tick, info, sig, flow_delta_pct):
            return f"MKT_SELL(S{sig['sell_score']}% Δ{flow_delta_pct:+.0f}%)"

    digits = info.digits
    min_stop = max(0.30, float(info.trade_stops_level or 0) * float(info.point or 0.001) + 0.12)
    base_dist = max(min_stop, float(cfg["bracket_dist"]))
    sl_dist = float(cfg["sl_dist"])
    tp_dist = float(cfg["safety_tp"])
    step = float(cfg["recenter_step"])

    # Tight, quick institutional anchors (capped within $0.75 of live price for fast fills!)
    buy_anchor = sig["fvg_bull"] or sig["hm"]["buy_wall"] or (sig["swing_lo_3"] + 0.15)
    sell_anchor = sig["fvg_bear"] or sig["hm"]["sell_wall"] or (sig["swing_hi_3"] - 0.15)
    regime = sig["regime"]

    if regime == "BULL":
        # Priority: BUY STOP (+$0.35..$0.75) & BUY LIMIT (-$0.35..$0.75)
        bs_px = round(min(max(tick.ask + base_dist, sig["swing_hi_3"] + 0.10), tick.ask + 0.75), digits)
        bl_px = round(max(min(tick.ask - base_dist, buy_anchor), tick.ask - 0.75), digits)
        sl_lim_px = round(max(tick.bid + base_dist + 0.35, bs_px + 0.35), digits)
        ss_px = round(min(tick.bid - base_dist - 0.35, bl_px - 0.35), digits)
    elif regime == "BEAR":
        # Priority: SELL STOP (-$0.35..$0.75) & SELL LIMIT (+$0.35..$0.75)
        ss_px = round(max(min(tick.bid - base_dist, sig["swing_lo_3"] - 0.10), tick.bid - 0.75), digits)
        sl_lim_px = round(min(max(tick.bid + base_dist, sell_anchor), tick.bid + 0.75), digits)
        bl_px = round(min(tick.ask - base_dist - 0.35, ss_px - 0.35), digits)
        bs_px = round(max(tick.ask + base_dist + 0.35, sl_lim_px + 0.35), digits)
    else:
        # Range: tight inner BUY/SELL LIMIT ($0.35..$0.70) + outer breakout STOPs (+$0.35)
        bl_px = round(max(min(tick.ask - base_dist, buy_anchor), tick.ask - 0.70), digits)
        sl_lim_px = round(min(max(tick.bid + base_dist, sell_anchor), tick.bid + 0.70), digits)
        bs_px = round(max(tick.ask + base_dist + 0.35, sl_lim_px + 0.35), digits)
        ss_px = round(min(tick.bid - base_dist - 0.35, bl_px - 0.35), digits)

    desired = [
        (True,  mt5.ORDER_TYPE_BUY_LIMIT,  bl_px,     "BL", "BUY LIMIT",  "PTS_BLMT"),
        (False, mt5.ORDER_TYPE_SELL_LIMIT, sl_lim_px, "SL", "SELL LIMIT", "PTS_SLMT"),
        (True,  mt5.ORDER_TYPE_BUY_STOP,   bs_px,     "BS", "BUY STOP",   "PTS_BSTOP"),
        (False, mt5.ORDER_TYPE_SELL_STOP,  ss_px,     "SS", "SELL STOP",  "PTS_SSTOP"),
    ]

    orders = get_bot_orders(broker_sym)
    for is_buy, o_type, entry_px, tag, label, comment in desired:
        side_ords = [o for o in orders if o.type == o_type]
        for dup in side_ords[1:]:
            if not cfg["dry_run"]:
                mt5.order_send({"action": mt5.TRADE_ACTION_REMOVE, "order": dup.ticket})

        sl_px = round(entry_px - sl_dist if is_buy else entry_px + sl_dist, digits)
        tp_px = round(entry_px + tp_dist if is_buy else entry_px - tp_dist, digits)

        if side_ords:
            o = side_ords[0]
            now_m = time.time()
            last_m = (mod_times or {}).get(o_type, 0.0)
            if abs(entry_px - o.price_open) >= step and (now_m - last_m >= MIN_MODIFY_INTERVAL) and not cfg["dry_run"]:
                mod = mt5.order_send({
                    "action": mt5.TRADE_ACTION_MODIFY,
                    "order": o.ticket,
                    "price": entry_px,
                    "sl": sl_px,
                    "tp": tp_px,
                })
                if mod_times is not None and mod and mod.retcode == mt5.TRADE_RETCODE_DONE:
                    mod_times[o_type] = now_m
        else:
            if cfg["dry_run"]:
                continue
            req = {
                "action": mt5.TRADE_ACTION_PENDING,
                "symbol": broker_sym,
                "volume": float(cfg["lot"]),
                "type": o_type,
                "price": entry_px,
                "sl": sl_px,
                "tp": tp_px,
                "deviation": 25,
                "magic": MAGIC_NUMBER,
                "comment": comment,
                "type_time": mt5.ORDER_TIME_GTC,
                "type_filling": mt5.ORDER_FILLING_RETURN,
            }
            res = mt5.order_send(req)
            if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                print(
                    f"\n[ARMED {label}] #{res.order} {cfg['lot']:.2f}L @ ${entry_px:.2f} | "
                    f"SL ${sl_px:.2f} | TP ${tp_px:.2f} (1:2) | {regime} B:{sig['buy_score']}%/S:{sig['sell_score']}% [{sig['tags']}]"
                )
            elif res:
                print(f"\n[ERR {label}] retcode={res.retcode} ({res.comment}) @ ${entry_px:.2f}")

    hm_b = int(round(sig["hm"]["buy_pct"]))
    return (
        f"{regime}(B{sig['buy_score']}/S{sig['sell_score']}) "
        f"M5:{sig['m5_bias']}/M1:{sig['m1_bias']} HM:{hm_b}%B {sig['pd_zone']} [{sig['tags']}] Δ{flow_delta_pct:+.0f}%"
    )


def main():
    cfg = select_profile()
    acquire_single_instance_lock()

    mt5_path = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    if not (mt5.initialize(path=mt5_path) if os.path.exists(mt5_path) else mt5.initialize()):
        print(f"[ERROR] MT5 initialization failed: {mt5.last_error()}")
        return

    acc = mt5.account_info()
    broker_sym = resolve_broker_symbol(SYMBOL)
    day_start_bal = float(acc.balance)

    print("\n" + "=" * 86)
    print(f"  INDECATOR UNIFIED INSTITUTIONAL SCALPER — {cfg['name']}")
    print(f"  Analysis : M5+M1 Trend | 24-Bin Heatmap Walls | ICT (Sweep/FVG/P-D) | Live Tick Δ%")
    print(f"  Orders   : BUY LIMIT + SELL LIMIT + BUY STOP + SELL STOP (4-Way Priority OCO)")
    print(f"  Exit     : Hard SL ${cfg['sl_dist']:.2f} | TP ${cfg['safety_tp']:.2f} (1:2) | BE +${cfg['be_trigger']:.2f}->+${cfg['be_lock']:.2f} | Trail -${cfg['trail_dist']:.2f}")
    print(f"  Guards   : Spread <= ${MAX_SPREAD:.2f} | Spike Shield | Chop Skip | Daily Loss Cap {int(DAILY_MAX_LOSS_PCT*100)}%")
    print(f"  Mode     : {'DRY-RUN SIMULATION (NO REAL ORDERS)' if cfg['dry_run'] else 'LIVE MT5 EXECUTION'}")
    print("=" * 86)
    print(f"[OK] MT5 Connected : {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Symbol        : {SYMBOL} -> {broker_sym} | Magic: {MAGIC_NUMBER}\n")

    guard = {
        "last_check": 0.0,
        "last_ticket": get_latest_deal_ticket(),
        "consec_losses": 0,
        "pause_until": 0.0,
    }
    tick_dirs = deque(maxlen=24)
    mod_times = {}
    last_mid = None
    last_bracket_poll = 0.0
    last_print = 0.0
    bracket_status = "INIT"

    try:
        while True:
            now = time.time()
            tick_fast = mt5.symbol_info_tick(broker_sym)
            if tick_fast:
                mid = (float(tick_fast.bid) + float(tick_fast.ask)) * 0.5
                if last_mid is not None and abs(mid - last_mid) >= 0.005:
                    tick_dirs.append(1 if mid > last_mid else -1)
                last_mid = mid

            has_open = manage_micro_trailing_stop(broker_sym, cfg)
            check_closed_deal_guard(broker_sym, guard)

            if now - last_bracket_poll >= BRACKET_POLL_SEC:
                last_bracket_poll = now
                tick = tick_fast or mt5.symbol_info_tick(broker_sym)
                info = mt5.symbol_info(broker_sym)
                term = mt5.terminal_info()
                if not tick or not info or not term:
                    time.sleep(FAST_LOOP_SEC)
                    continue

                spread = float(tick.ask - tick.bid)
                acc_now = mt5.account_info()
                srv_algo_ok = bool(acc_now.trade_expert) if acc_now else True
                algo_ok = bool(term.trade_allowed) and srv_algo_ok
                pause_rem = max(0, int(guard["pause_until"] - now))
                daily_pnl = calc_today_pnl(broker_sym)
                daily_blocked = daily_pnl <= -(day_start_bal * DAILY_MAX_LOSS_PCT)
                flow_delta_pct = (sum(tick_dirs) / len(tick_dirs) * 100.0) if tick_dirs else 0.0

                if has_open:
                    pos = get_bot_positions(broker_sym)
                    p0 = pos[0] if pos else None
                    bracket_status = f"ACTIVE {'BUY' if p0 and p0.type == 0 else 'SELL'} #{p0.ticket}({p0.profit:+.2f})" if p0 else "ACTIVE"
                elif daily_blocked:
                    cancel_all_bot_orders(broker_sym, cfg["dry_run"], "daily 5% cap")
                    bracket_status = f"DAILY_CAP({daily_pnl:+.2f})"
                elif pause_rem > 0:
                    cancel_all_bot_orders(broker_sym, cfg["dry_run"], "post-SL pause")
                    bracket_status = f"PAUSE({pause_rem}s)"
                elif spread > MAX_SPREAD:
                    cancel_all_bot_orders(broker_sym, cfg["dry_run"], f"spread ${spread:.2f}")
                    bracket_status = f"SPREAD(${spread:.2f})"
                elif not srv_algo_ok and not cfg["dry_run"]:
                    bracket_status = "SERVER_ALGO_OFF(10026-Wait/Reconnect)"
                elif not algo_ok and not cfg["dry_run"]:
                    bracket_status = "ALGO_OFF"
                else:
                    bracket_status = manage_high_analysis_4way(broker_sym, cfg, tick, info, flow_delta_pct, mod_times)

                if now - last_print >= 0.50:
                    last_print = now
                    algo_tag = "DRY-RUN" if cfg["dry_run"] else ("ALGO ON" if algo_ok else "ALGO OFF")
                    print(
                        f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${tick.bid:.2f} | {bracket_status} | Day:{daily_pnl:+.2f} | [{algo_tag}]    ",
                        end="",
                        flush=True,
                    )

            time.sleep(FAST_LOOP_SEC)
    except KeyboardInterrupt:
        print("\n\n[STOPPING] Removing unfilled pending orders (open position SL stays active)...")
        cancel_all_bot_orders(broker_sym, cfg["dry_run"], "user stop")
    finally:
        mt5.shutdown()


if __name__ == "__main__":
    main()
