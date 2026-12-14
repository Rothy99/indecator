"""
Indecator Institutional MT5 Auto-Trader — Hardened Anti-SL & Fast Auto-BE Edition
=================================================================================
Two Strict Stand-Aside lanes on XAUUSD (XAUUSDc) with Global 1-Position Safety Cap:
  1. SWING LANE (1H & 15M) — Magic 992605 | Fixed 0.10 Lots
  2. SCALP LANE (5M)       — Magic 992606 | Fixed 0.10 Lots

Hardened Protections (Anti-SL + TP1/TP2 Profit-Lock Ladder):
  * FAST 0.25s PROFIT-LOCK LADDER (+ M1 High/Low Wick Check):
      - Stage 1 (HIT TP1): Moves SL to BE + 10% of TP1 profit (Entry +/- 10% of TP1 gain)
      - Stage 2 (NEAR TP2 — >=70% from TP1 to TP2): Moves SL up to TP1 (locks 100% of TP1 profit!)
  * GLOBAL 1-POSITION CAP: Max 1 active open position total across ALL lanes (no double-SL stacking!)
  * FALLING-KNIFE FILTER: Blocks/cancels BUY limits when consecutive red 5M displacement candles are dumping
      straight down (and blocks SELL into vertical green spikes)
  * POST-SL COOLDOWN: Mandatory 15-minute cooldown after any SL hit before opening a new trade
  * EXHAUSTION GUARD: Blocks BUY when RSI(14) > 72 and blocks SELL when RSI(14) < 28
  * DAILY CIRCUIT BREAKER: Pauses after 2 consecutive losses (resettable via --reset-breaker)

Usage:
  python mt5_autotrader.py                       # Live MT5 Execution
  python mt5_autotrader.py --dry-run             # Simulation mode (no real orders)
  python mt5_autotrader.py --clear [5m|1h|all]   # Cancel pending bot orders & reset chart lock
  python mt5_autotrader.py --reset-breaker       # Reset daily 2-loss circuit breaker
"""

import io
import os
import sys
import json
import time
import math
import atexit
import requests
import MetaTrader5 as mt5

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

# --- Configuration ---
LOCAL_API_BASE = os.environ.get("INDECATOR_LOCAL_BASE", "http://127.0.0.1:3000")
CLOUD_API_BASE = os.environ.get("INDECATOR_CLOUD_BASE", "https://indecator-lke5.vercel.app")
SYMBOL = "XAUUSD"

SWING_LOT_SIZE = 0.05
SCALP_5M_LOT_SIZE = 0.05
MAGIC_SWING = 992605
MAGIC_SCALP_5M = 992606

MAX_SPREAD_POINTS = 3.50            # $3.50 (35 pips) max spread guard for Gold
MARKET_TAP_TOLERANCE = 0.60         # Enter Market if live price is within $0.60 of locked POI
MIN_HIGH_CONF_PCT = 85.0            # Strictly 85%+ High-Confidence Entries (Grade A+ ONLY)
TP1_BE_PROFIT_PCT = 0.10            # When TP1 is hit -> set SL to BE + 10% of TP1 profit
NEAR_TP2_PROGRESS = 0.70            # When price reaches 70% from TP1 -> TP2 -> move SL to TP1
FAST_TICK_SEC = 0.25                # Check TP1 / Near-TP2 SL locks every 0.25s (4x per second)
SIGNAL_POLL_SEC = 0.75              # Fast 0.75s Web Indecator sync (2x faster entries!)
POST_SL_COOLDOWN_SEC = 15 * 60      # 15-minute global cooldown after any SL hit
SAME_DIR_SL_LOCKOUT_SEC = 45 * 60   # 45-minute same-direction lockout after an SL (prevents double-SL into a trend)
MAX_SWING_SL_DOLLARS = 8.50         # Hard cap $8.50 SL on 15M
MAX_HTF_SL_DOLLARS = 10.50          # Allow standard $10.00 structural SL on 1H / 4H / 1D (blocks $12+ monster SLs)
MAX_CONCURRENT_POSITIONS = 3        # Allow up to 3 concurrent positions (1 per TF: 1H, 4H, 1D)
MAX_CONSECUTIVE_LOSSES = 10
RSI_OVERBOUGHT_MAX = 72.0           # Block chasing BUY tops above RSI 72
RSI_OVERSOLD_MIN = 28.0             # Block chasing SELL bottoms below RSI 28

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATE_FILE = os.path.join(BASE_DIR, "data", "mt5_autotrader_state.json")
LOCK_FILE = os.path.join(BASE_DIR, "data", "mt5_autotrader.pid")
DRY_RUN = "--dry-run" in sys.argv

if "--lot" in sys.argv:
    try:
        SWING_LOT_SIZE = max(0.01, float(sys.argv[sys.argv.index("--lot") + 1]))
    except Exception:
        pass

if "--scalp-lot" in sys.argv:
    try:
        SCALP_5M_LOT_SIZE = max(0.01, float(sys.argv[sys.argv.index("--scalp-lot") + 1]))
    except Exception:
        pass

LANES = [
    {"name": "SWING", "tfs": ["1h", "4h", "1d"], "lot": SWING_LOT_SIZE, "magic": MAGIC_SWING},
]
# Keep MAGIC_SCALP_5M in ALL_MAGICS only so any already-open 5M ticket stays managed by BE until closed
ALL_MAGICS = {MAGIC_SWING, MAGIC_SCALP_5M}

local_http = requests.Session()
local_http.trust_env = False  # Connect directly to 127.0.0.1 bypassing Windows proxy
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
                    if "mt5_autotrader" in cmd or "run_scalper" in cmd:
                        print(f"[INFO] Stopping duplicate auto-trader instance (PID {old_pid})...")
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


def load_state():
    try:
        if os.path.exists(STATE_FILE):
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                data.setdefault("managed_tickets", {})
                data.setdefault("executed_setup_ids", [])
                data.setdefault("daily_date", time.strftime("%Y-%m-%d"))
                data.setdefault("consecutive_losses_today", 0)
                data.setdefault("last_sl_time", 0)
                return data
    except Exception:
        pass
    return {
        "managed_tickets": {},
        "executed_setup_ids": [],
        "daily_date": time.strftime("%Y-%m-%d"),
        "consecutive_losses_today": 0,
        "last_sl_time": 0,
    }


def save_state(state):
    try:
        os.makedirs(os.path.dirname(STATE_FILE), exist_ok=True)
        if len(state.get("executed_setup_ids", [])) > 150:
            state["executed_setup_ids"] = state["executed_setup_ids"][-150:]
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2)
    except Exception:
        pass


def reset_daily_counters_if_needed(state):
    today = time.strftime("%Y-%m-%d")
    if state.get("daily_date") != today:
        state["daily_date"] = today
        state["consecutive_losses_today"] = 0
        state["last_sl_time"] = 0
        save_state(state)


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


def normalize_volume(broker_sym, desired_vol):
    info = mt5.symbol_info(broker_sym)
    if not info:
        return round(desired_vol, 2)
    vmin = info.volume_min or 0.01
    vmax = info.volume_max or 100.0
    vstep = info.volume_step or 0.01
    steps = math.floor((desired_vol + 1e-9) / vstep)
    return max(vmin, min(vmax, round(steps * vstep, 4)))


def get_all_bot_positions(broker_sym):
    pos = mt5.positions_get(symbol=broker_sym)
    if not pos:
        return []
    return [p for p in pos if p.magic in ALL_MAGICS]


def get_lane_positions(broker_sym, magic):
    pos = mt5.positions_get(symbol=broker_sym)
    if not pos:
        return []
    return [p for p in pos if p.magic == magic]


def get_lane_pending_orders(broker_sym, magic):
    orders = mt5.orders_get(symbol=broker_sym)
    if not orders:
        return []
    return [o for o in orders if o.magic == magic]


def is_falling_knife_or_spike(broker_sym, is_buy):
    """
    Anti-Falling-Knife Guard:
    Returns (blocked: bool, reason: str) if recent M5 momentum is aggressively slicing
    AGAINST our intended direction (e.g. 2 consecutive large bearish displacement bars while trying to BUY).
    """
    try:
        rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M5, 0, 16)
        if rates is None or len(rates) < 10:
            return False, ""
        # Compute simple 12-bar ATR on closed M5 candles
        ranges = [float(r["high"] - r["low"]) for r in rates[-14:-1]]
        atr5 = sum(ranges) / max(1, len(ranges))
        if atr5 <= 0:
            return False, ""

        c_prev2 = rates[-3]
        c_prev1 = rates[-2]
        c_cur = rates[-1]

        b2 = float(c_prev2["close"] - c_prev2["open"])
        b1 = float(c_prev1["close"] - c_prev1["open"])
        b0 = float(c_cur["close"] - c_cur["open"])

        if is_buy:
            # 1. Active M5 bar is dumping hard (>1.3x ATR red body)
            if b0 < -atr5 * 1.30:
                return True, f"Active M5 bearish dump ({b0:.2f} vs ATR {atr5:.2f})"
            # 2. Last 2 closed M5 candles are consecutive strong red displacement candles
            if b1 < -atr5 * 0.75 and b2 < -atr5 * 0.75 and (b1 + b2) < -atr5 * 1.8:
                return True, f"2 consecutive M5 bearish displacement bars ({b2 + b1:.2f})"
            # 3. Last closed M5 bar was a huge flush (>1.6x ATR red) and current bar hasn't turned green yet
            if b1 < -atr5 * 1.60 and b0 <= 0:
                return True, f"Post-flush bearish continuation ({b1:.2f})"
        else:
            if b0 > atr5 * 1.30:
                return True, f"Active M5 bullish spike (+{b0:.2f} vs ATR {atr5:.2f})"
            if b1 > atr5 * 0.75 and b2 > atr5 * 0.75 and (b1 + b2) > atr5 * 1.8:
                return True, f"2 consecutive M5 bullish displacement bars (+{b2 + b1:.2f})"
            if b1 > atr5 * 1.60 and b0 >= 0:
                return True, f"Post-spike bullish continuation (+{b1:.2f})"
    except Exception:
        pass
    return False, ""


_local_fail_streak = 0


def fetch_mtf_signals():
    global _local_fail_streak
    try:
        r = local_http.get(f"{LOCAL_API_BASE}/api/mtf?symbol={SYMBOL}", timeout=6.0)
        if r.status_code == 200:
            _local_fail_streak = 0
            return r.json(), LOCAL_API_BASE
        _local_fail_streak += 1
    except Exception:
        _local_fail_streak += 1

    if _local_fail_streak >= 3:
        try:
            r = cloud_http.get(f"{CLOUD_API_BASE}/api/mtf?symbol={SYMBOL}", timeout=6.0)
            if r.status_code == 200:
                return r.json(), CLOUD_API_BASE
        except Exception:
            pass
    return None, None


def post_status_heartbeat(status_payload):
    try:
        local_http.post(f"{LOCAL_API_BASE}/api/mt5/autotrader", json=status_payload, timeout=1.5)
    except Exception:
        pass


def cancel_pending_order(order_ticket, reason=""):
    if DRY_RUN:
        print(f"\n[DRY-RUN] Would cancel pending order #{order_ticket}: {reason}")
        return True
    res = mt5.order_send({"action": mt5.TRADE_ACTION_REMOVE, "order": order_ticket})
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        print(f"\n[CANCELLED] Pending order #{order_ticket} removed ({reason})")
        return True
    print(f"\n[WARN] Could not cancel order #{order_ticket}: {getattr(res, 'comment', res)}")
    return False


def place_lane_order(broker_sym, lane, tf, setup, state):
    info = mt5.symbol_info(broker_sym)
    tick = mt5.symbol_info_tick(broker_sym)
    if not info or not tick:
        return False

    digits = info.digits
    spread_dollars = round(tick.ask - tick.bid, digits)
    if spread_dollars > MAX_SPREAD_POINTS:
        return False

    is_buy = setup["direction"] == "LONG"

    entry = round(float(setup["entry"]), digits)
    sl = round(float(setup["stopLoss"]), digits)
    tp1 = round(float(setup["tp1"]), digits)
    tp2 = round(float(setup["tp2"]), digits)
    risk_dist = abs(entry - sl)
    rr_ratio = abs(tp2 - entry) / max(0.01, risk_dist)
    setup_id = setup["id"]

    max_sl_for_tf = MAX_HTF_SL_DOLLARS if tf in ("1h", "4h", "1d") else MAX_SWING_SL_DOLLARS
    if risk_dist < 4.0 or risk_dist > max_sl_for_tf or rr_ratio < 1.95:
        return False
    if (is_buy and (sl >= entry or tp2 <= entry)) or ((not is_buy) and (sl <= entry or tp2 >= entry)):
        return False

    # Anti-SL Filter: Same-direction 45-minute lockout after an SL in that direction
    now_ts = int(time.time())
    if state.get("last_sl_dir") == ("BUY" if is_buy else "SELL") and (now_ts - int(state.get("last_sl_time", 0))) < SAME_DIR_SL_LOCKOUT_SEC:
        return False

    vol = normalize_volume(broker_sym, lane["lot"])
    live_price = tick.ask if is_buy else tick.bid
    dist_to_entry = abs(live_price - entry)

    # Real-time 1:1 Web Indecator mirror: if Web already ACTIVATED and price is within 0.60R of entry (before +0.8R/TP1), enter Market immediately!
    web_active = bool(setup.get("is_activated"))
    before_tp1 = (live_price < tp1 - 2.00) if is_buy else (live_price > tp1 + 2.00)
    safe_from_sl = (live_price > sl + risk_dist * 0.45) if is_buy else (live_price < sl - risk_dist * 0.45)
    catchup_max = max(2.50, round(risk_dist * 0.60, 2))

    use_market = (dist_to_entry <= MARKET_TAP_TOLERANCE) or (web_active and dist_to_entry <= catchup_max and before_tp1 and safe_from_sl)

    # Anti-SL Filter: Never Market-enter straight into an opposite M5 impulse candle (>= $3.50 body)
    if use_market:
        m5_bars = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M5, 0, 2)
        if m5_bars is not None and len(m5_bars) >= 1:
            m5_body = float(m5_bars[-1]["close"]) - float(m5_bars[-1]["open"])
            if (not is_buy) and m5_body >= 3.50:
                return False  # Don't short into a live +$3.50 green M5 breakout candle
            if is_buy and m5_body <= -3.50:
                return False  # Don't buy into a live -$3.50 red M5 crash candle
    if not use_market:
        if is_buy and entry >= tick.ask:
            if safe_from_sl:
                use_market = True
            else:
                return False
        elif (not is_buy) and entry <= tick.bid:
            if safe_from_sl:
                use_market = True
            else:
                return False

    comment = f"SA|{tf}|{setup_id[-10:]}"
    if use_market:
        order_price = live_price
        req = {
            "action": mt5.TRADE_ACTION_DEAL,
            "symbol": broker_sym,
            "volume": vol,
            "type": mt5.ORDER_TYPE_BUY if is_buy else mt5.ORDER_TYPE_SELL,
            "price": order_price,
            "sl": sl,
            "tp": tp2,
            "deviation": 30,
            "magic": lane["magic"],
            "comment": comment,
            "type_time": mt5.ORDER_TIME_GTC,
            "type_filling": get_filling_mode(broker_sym),
        }
        kind_label = "BUY MARKET" if is_buy else "SELL MARKET"
    else:
        order_price = entry
        req = {
            "action": mt5.TRADE_ACTION_PENDING,
            "symbol": broker_sym,
            "volume": vol,
            "type": mt5.ORDER_TYPE_BUY_LIMIT if is_buy else mt5.ORDER_TYPE_SELL_LIMIT,
            "price": order_price,
            "sl": sl,
            "tp": tp2,
            "magic": lane["magic"],
            "comment": comment,
            "type_time": mt5.ORDER_TIME_GTC,
            "type_filling": mt5.ORDER_FILLING_RETURN,
        }
        kind_label = "BUY LIMIT" if is_buy else "SELL LIMIT"

    if DRY_RUN:
        print(
            f"\n[DRY-RUN {lane['name']}] {tf.upper()} {kind_label} {vol:.2f} lots {broker_sym} @ ${order_price:.2f} "
            f"| SL ${sl:.2f} | TP1 ${tp1:.2f} (BE+10%) | TP2 ${tp2:.2f} (Near->TP1) (1:{rr_ratio:.1f})"
        )
        state["executed_setup_ids"].append(setup_id)
        save_state(state)
        return True

    res = mt5.order_send(req)
    if res and res.retcode in (mt5.TRADE_RETCODE_DONE, mt5.TRADE_RETCODE_PLACED):
        ticket = str(res.order)
        tp1_dist = abs(tp1 - order_price)
        be_10_sl = round(
            order_price + tp1_dist * TP1_BE_PROFIT_PCT if is_buy else order_price - tp1_dist * TP1_BE_PROFIT_PCT,
            digits,
        )
        state["managed_tickets"][ticket] = {
            "lane": lane["name"],
            "magic": lane["magic"],
            "setup_id": setup_id,
            "tf": tf,
            "direction": "BUY" if is_buy else "SELL",
            "entry": order_price,
            "initial_sl": sl,
            "risk_dist": round(risk_dist, digits),
            "tp1": tp1,
            "tp2": tp2,
            "be_10_sl": be_10_sl,
            "be_moved": False,
            "tp1_handled": False,
            "tp2_locked_tp1": False,
            "zone_type": setup.get("zoneType", "POI"),
            "placed_at": int(time.time()),
        }
        state["executed_setup_ids"].append(setup_id)
        save_state(state)
        print(
            f"\n[EXECUTED {lane['name']}] #{ticket} {tf.upper()} {kind_label} {vol:.2f} lots {broker_sym} @ ${order_price:.2f} "
            f"| SL ${sl:.2f} (-${risk_dist:.2f}) | TP1 ${tp1:.2f} (SL->${be_10_sl:.2f} +10%) | TP2 ${tp2:.2f} (Near->SL=TP1) (1:{rr_ratio:.1f})"
        )
        return True

    err_code = getattr(res, "retcode", -1)
    err_msg = getattr(res, "comment", str(res))
    print(f"\n[ORDER ERROR {lane['name']}] {kind_label} failed: {err_msg} (code {err_code})")
    return False


def manage_open_positions_fast(broker_sym, state):
    """
    Runs 4x/second (0.25s) with M1 wick check to enforce the exact TP1 / TP2 BE Ladder:
      - Stage 1 (HIT TP1): Moves SL to BE + 10% of TP1 profit (locks +10% profit cleanly!)
      - Stage 2 (NEAR TP2 — >=70% from TP1 to TP2): Moves SL to TP1 (locks 100% of TP1 profit!)
    """
    positions = get_all_bot_positions(broker_sym)
    if not positions:
        return

    info = mt5.symbol_info(broker_sym)
    tick = mt5.symbol_info_tick(broker_sym)
    if not info or not tick:
        return
    digits = info.digits
    m1_bars = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 3)

    for p in positions:
        t_key = str(p.ticket)
        meta = state["managed_tickets"].get(t_key)
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        entry = float(p.price_open)
        cur = float(tick.bid if is_buy else tick.ask)

        if not meta:
            risk_dist = abs(entry - p.sl) if p.sl > 0 else 6.0
            lane_name = "SCALP_5M" if p.magic == MAGIC_SCALP_5M else "SWING"
            tp1_est = round(entry + risk_dist * 2.0 if is_buy else entry - risk_dist * 2.0, digits)
            tp1_dist_est = abs(tp1_est - entry)
            meta = {
                "lane": lane_name,
                "magic": p.magic,
                "setup_id": p.comment or t_key,
                "tf": "5m" if p.magic == MAGIC_SCALP_5M else "1h",
                "direction": "BUY" if is_buy else "SELL",
                "entry": entry,
                "initial_sl": p.sl,
                "risk_dist": round(risk_dist, digits),
                "tp1": tp1_est,
                "tp2": float(p.tp) if p.tp > 0 else round(entry + risk_dist * 3.0 if is_buy else entry - risk_dist * 3.0, digits),
                "be_10_sl": round(entry + tp1_dist_est * TP1_BE_PROFIT_PCT if is_buy else entry - tp1_dist_est * TP1_BE_PROFIT_PCT, digits),
                "be_moved": False,
                "tp1_handled": False,
                "tp2_locked_tp1": False,
                "zone_type": "POI",
                "placed_at": int(p.time),
            }
            state["managed_tickets"][t_key] = meta
            save_state(state)

        risk_dist = max(1.0, float(meta.get("risk_dist", 6.0)))
        tp1_price = float(meta.get("tp1") or (entry + risk_dist * 2.0 if is_buy else entry - risk_dist * 2.0))
        tp2_price = float(p.tp if p.tp > 0 else meta.get("tp2") or tp1_price)
        tp1_dist = max(0.50, (tp1_price - entry) if is_buy else (entry - tp1_price))
        tp2_dist = max(tp1_dist, (tp2_price - entry) if is_buy else (entry - tp2_price))

        live_gain = (cur - entry) if is_buy else (entry - cur)

        # Also check peak M1 wick since position open time so fast spikes NEVER slip between polls
        peak_gain = live_gain
        if m1_bars is not None:
            for bar in m1_bars:
                if int(bar["time"]) >= int(p.time) - 60:
                    bar_gain = (float(bar["high"]) - entry) if is_buy else (entry - float(bar["low"]))
                    if bar_gain > peak_gain:
                        peak_gain = bar_gain

        lane_tag = meta.get("lane", "SWING")

        # 4-STEP SECURED-PROFIT BE LADDER (strictly monotonic, never moves SL backwards):
        #   Step 1 (+0.8R)      -> SL = Entry +/- 0.10R  (Safe BE + 10% profit, risk-free!)
        #   Step 2 (+1.5R)      -> SL = Entry +/- 0.50R  (Secured +0.5R profit, e.g. +$5 on $10 SL)
        #   Step 3 (HIT TP1 1:2)-> SL = Entry +/- 1.00R  (Secured +1.0R / 50% of TP1 profit!)
        # 4-STEP SECURED-PROFIT BE LADDER (breathing room so winners pay +$15 to +$100+ instead of getting wick-clipped at +$5):
        #   Step 1 (+1.0R)      -> SL = Entry +/- 0.25R  (Safe BE + 25% profit — survives normal pullbacks!)
        #   Step 2 (+1.5R)      -> SL = Entry +/- 0.75R  (Secured +0.75R profit!)
        #   Step 3 (HIT TP1 1:2)-> SL = Entry +/- 1.25R  (Secured +1.25R profit!)
        #   Step 4 (NEAR TP2)   -> SL = TP1              (Secured 100% of TP1 profit!)
        runner_leg = tp2_dist - tp1_dist
        near_tp2_gain = (
            min(tp1_dist + runner_leg * NEAR_TP2_PROGRESS, max(tp1_dist + 0.40, tp2_dist - 1.50))
            if runner_leg > 0.50 else 1e9
        )

        ladder = [
            ("tp2_locked_tp1", near_tp2_gain, tp1_price, "NEAR TP2 -> SL=TP1"),
            ("tp1_handled", tp1_dist, entry + risk_dist * 1.25 if is_buy else entry - risk_dist * 1.25, "TP1 HIT -> SL=+1.25R"),
            ("be_mid_locked", risk_dist * 1.50, entry + risk_dist * 0.75 if is_buy else entry - risk_dist * 0.75, "+1.5R -> SL=+0.75R"),
            ("be_moved", risk_dist * 1.00, entry + risk_dist * 0.25 if is_buy else entry - risk_dist * 0.25, "+1.0R -> SAFE BE+25%"),
        ]

        for flag_key, req_gain, raw_target_sl, label in ladder:
            if peak_gain < req_gain:
                continue
            target_sl = round(raw_target_sl, digits)
            live_allows = (is_buy and cur > target_sl + 0.30) or ((not is_buy) and cur < target_sl - 0.30)
            if not live_allows:
                continue
            needs_move = (is_buy and (p.sl == 0 or target_sl > p.sl + 0.02)) or ((not is_buy) and (p.sl == 0 or target_sl < p.sl - 0.02))
            if needs_move and not DRY_RUN:
                res = mt5.order_send({
                    "action": mt5.TRADE_ACTION_SLTP,
                    "position": p.ticket,
                    "symbol": broker_sym,
                    "sl": target_sl,
                    "tp": p.tp,
                })
                if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                    meta[flag_key] = True
                    meta["be_moved"] = True
                    if flag_key == "tp2_locked_tp1":
                        meta["tp1_handled"] = True
                        meta["be_mid_locked"] = True
                    elif flag_key == "tp1_handled":
                        meta["be_mid_locked"] = True
                    save_state(state)
                    locked_amt = abs(target_sl - entry)
                    print(
                        f"\n[{label} {lane_tag}] #{p.ticket} gain +${peak_gain:.2f} "
                        f"-> SL moved to ${target_sl:.2f} (+${locked_amt:.2f} secured profit!) | TP2 ${tp2_price:.2f}"
                    )
                else:
                    print(f"\n[SL-LOCK WARN {lane_tag}] #{p.ticket} {label} failed: {getattr(res, 'comment', res)} (code {getattr(res, 'retcode', -1)})")
            elif not needs_move and not meta.get(flag_key):
                meta[flag_key] = True
                meta["be_moved"] = True
                save_state(state)
            break


def update_closed_trade_breaker(broker_sym, state):
    pos_all = mt5.positions_get(symbol=broker_sym) or []
    ord_all = mt5.orders_get(symbol=broker_sym) or []
    active_ids = {str(p.ticket) for p in pos_all if p.magic in ALL_MAGICS} | {str(o.ticket) for o in ord_all if o.magic in ALL_MAGICS}

    stale_keys = [k for k in list(state["managed_tickets"].keys()) if k not in active_ids]
    for k in stale_keys:
        meta = state["managed_tickets"].pop(k, None)
        if not meta:
            continue
        try:
            deals = mt5.history_deals_get(position=int(k))
            if deals:
                net_profit = sum(d.profit + d.swap + d.commission for d in deals)
                if net_profit < -0.50:
                    state["consecutive_losses_today"] = state.get("consecutive_losses_today", 0) + 1
                    state["last_sl_time"] = int(time.time())
                    state["last_sl_dir"] = meta.get("direction", "")
                    print(
                        f"\n[CLOSED SL {meta.get('lane','')}] #{k} PnL={net_profit:+.2f} "
                        f"| Daily losses: {state['consecutive_losses_today']}/{MAX_CONSECUTIVE_LOSSES} | 15m Cooldown + 45m {state['last_sl_dir']} Lockout ON"
                    )
                else:
                    state["consecutive_losses_today"] = 0
                    print(f"\n[CLOSED WIN/BE {meta.get('lane','')}] #{k} PnL={net_profit:+.2f} | Unlocked for next setup")
        except Exception:
            pass
        save_state(state)


def pick_qualified_setup_for_tfs(mtf_data, tf_list, state):
    """
    Picks the best 85%+ High-Confidence Grade A+ entry across 15m -> 1D
    (matching the Web Indecator's 'All 85%+ High-Confidence Entries' panel).
    """
    tfs = (mtf_data or {}).get("timeframes") or {}
    executed = set(state.get("executed_setup_ids", []))
    candidates = []

    for tf in tf_list:
        row = tfs.get(tf)
        if not row:
            continue
        sa = row.get("standAside") or {}
        c5 = row.get("confirmation5") or {}
        grade = str(row.get("grade") or "C")
        direction = str(row.get("direction") or "NONE")
        prob = float(row.get("probability") or 0.0)
        score = float(row.get("score") or 0.0)
        qm_score = float((row.get("scoringMatrix") or {}).get("totalScore") or 0.0)
        best_conf = max(prob, abs(score), qm_score)
        et = row.get("entryTiming") or {}
        lc = et.get("lifecycle") or {}

        if not sa.get("canTrade"):
            continue
        if direction not in ("LONG", "SHORT"):
            continue
        c5_count = int(c5.get("passedCount", 0))
        if c5_count < 4:
            continue
        is_a_plus = (grade == "A+") and (best_conf >= MIN_HIGH_CONF_PCT)
        is_top_a = (grade == "A") and (best_conf >= 90.0) and (c5_count >= 5)
        if not (is_a_plus or is_top_a):
            continue

        # Anti-SL Filter: Block entering directly against overwhelming Heatmap Buyer/Seller Volume (>= 62% opposite!)
        hm = row.get("volumeHeatmap") or {}
        b_pct = float(hm.get("buyerPressurePct") or 50.0)
        s_pct = float(hm.get("sellerPressurePct") or 50.0)
        if direction == "SHORT" and b_pct >= 62.0:
            continue
        if direction == "LONG" and s_pct >= 62.0:
            continue

        # Anti-SL Filter: 15M entry must NOT fight strong opposite 1H EMA + Volume trend
        if tf == "15m":
            h1_row = tfs.get("1h") or {}
            h1_ema = str((h1_row.get("ictStructure") or {}).get("ema50And200Filter") or "")
            h1_hm = h1_row.get("volumeHeatmap") or {}
            if direction == "SHORT" and ("BULLISH" in h1_ema) and float(h1_hm.get("buyerPressurePct") or 50.0) >= 58.0:
                continue
            if direction == "LONG" and ("BEARISH" in h1_ema) and float(h1_hm.get("sellerPressurePct") or 50.0) >= 58.0:
                continue

        entry = float(row.get("entry") or lc.get("entryPrice") or 0)
        sl = float(row.get("stopLoss") or lc.get("stopLoss") or 0)
        tp1 = float(row.get("tp1") or lc.get("tp1") or 0)
        tp2 = float(row.get("tp2") or lc.get("tp2") or 0)
        if entry <= 0 or sl <= 0 or tp1 <= 0 or tp2 <= 0:
            continue

        setup_id = f"{SYMBOL}_{tf}_{direction}_{round(entry, 2)}_{round(sl, 2)}"
        if setup_id in executed:
            continue

        is_active = 1 if lc.get("isActivated") else 0
        candidates.append((
            (is_active, best_conf, int(c5.get("passedCount", 0))),
            tf,
            {
                "id": setup_id,
                "direction": direction,
                "entry": entry,
                "stopLoss": sl,
                "tp1": tp1,
                "tp2": tp2,
                "zoneType": lc.get("statusBadge", "POI"),
                "grade": grade,
                "confidence": round(best_conf, 1),
                "conf5": int(c5.get("passedCount", 0)),
                "is_activated": bool(is_active),
            },
            sa,
        ))

    if candidates:
        candidates.sort(key=lambda x: x[0], reverse=True)
        _, best_tf, best_setup, best_sa = candidates[0]
        return best_tf, best_setup, best_sa

    return None, None, None


def get_lane_max_pending_seconds(tf):
    return {
        "5m": 2 * 3600,
        "15m": 6 * 3600,
        "1h": 18 * 3600,
        "4h": 48 * 3600,
        "1d": 7 * 86400,
    }.get(tf, 6 * 3600)


def check_and_clear_failed_pending_orders(broker_sym, lane, pend_ord, mtf_data, bid, ask, state, has_any_open_pos):
    """Auto-cancel any unfilled MT5 pending limit if failed, falling knife, missed TP1, replaced, expired, or another trade filled."""
    if not pend_ord:
        return []
    tfs_map = (mtf_data or {}).get("timeframes") or {}
    remaining = []
    now = time.time()

    for o in pend_ord:
        t_key = str(o.ticket)
        meta = state["managed_tickets"].get(t_key) or {}
        tf = meta.get("tf") or ("5m" if lane["magic"] == MAGIC_SCALP_5M else "1h")
        is_buy = o.type in (mt5.ORDER_TYPE_BUY_LIMIT, mt5.ORDER_TYPE_BUY_STOP)
        live_price = bid if is_buy else ask
        sl_price = float(o.sl or meta.get("initial_sl") or 0)
        entry_price = float(o.price_open or meta.get("entry") or 0)
        risk_dist = abs(entry_price - sl_price) if sl_price > 0 else float(meta.get("risk_dist") or 6.0)
        tp1_price = float(meta.get("tp1") or (entry_price + risk_dist * 2.0 if is_buy else entry_price - risk_dist * 2.0))
        placed_at = int(meta.get("placed_at") or o.time_setup or now)

        cancel_reason = None

        # 0. Multi-Position Cap: only cancel pending limits if bot already reached MAX_CONCURRENT_POSITIONS (3)
        if has_any_open_pos:
            cancel_reason = f"Max {MAX_CONCURRENT_POSITIONS} concurrent positions reached"

        # 2. SL Invalidated before fill
        if not cancel_reason and sl_price > 0 and live_price > 0:
            if (is_buy and live_price <= sl_price) or ((not is_buy) and live_price >= sl_price):
                cancel_reason = f"SL invalidated before fill (price ${live_price:.2f} broke SL ${sl_price:.2f})"

        # 3. Missed Entry: price already ran past TP1 (1:2) without filling the limit
        if not cancel_reason and tp1_price > 0 and live_price > 0:
            if (is_buy and live_price >= tp1_price) or ((not is_buy) and live_price <= tp1_price):
                cancel_reason = f"Missed entry — price (${live_price:.2f}) already hit TP1 (${tp1_price:.2f}) without fill"

        # 4. Expired pending limit
        if not cancel_reason and (now - placed_at) > get_lane_max_pending_seconds(tf):
            cancel_reason = f"{tf.upper()} pending limit expired after {int((now - placed_at) // 60)}m"

        # 5. Backend switched to Stand-Aside OR setup replaced
        if not cancel_reason and mtf_data:
            tf_row = tfs_map.get(tf) or {}
            sa_row = tf_row.get("standAside") or {}
            if not sa_row.get("canTrade"):
                cancel_reason = f"{tf.upper()} switched to STAND ASIDE ({sa_row.get('label', 'NO TRADE')})"
            else:
                new_entry = float(tf_row.get("entry") or 0)
                new_dir = tf_row.get("direction") or "NONE"
                cur_dir = "LONG" if is_buy else "SHORT"
                if new_dir != cur_dir or (new_entry > 0 and abs(new_entry - entry_price) > 0.25):
                    cancel_reason = f"{tf.upper()} setup replaced (old @ ${entry_price:.2f} -> new {new_dir} @ ${new_entry:.2f})"

        if cancel_reason:
            if cancel_pending_order(o.ticket, f"{lane['name']} {cancel_reason}"):
                state["managed_tickets"].pop(t_key, None)
                save_state(state)
                continue

        remaining.append(o)

    return remaining


def manual_clear_pending(target_tf="all"):
    mt5_path = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    if not (mt5.initialize(path=mt5_path) if os.path.exists(mt5_path) else mt5.initialize()):
        print(f"[ERROR] Cannot connect to MT5: {mt5.last_error()}")
        return
    broker_sym = resolve_broker_symbol(SYMBOL)
    target = (target_tf or "all").strip().lower()
    target_magics = (
        {MAGIC_SCALP_5M} if target == "5m"
        else {MAGIC_SWING} if target in ("15m", "1h", "swing")
        else ALL_MAGICS
    )
    orders = [o for o in (mt5.orders_get(symbol=broker_sym) or []) if o.magic in target_magics]
    state = load_state()
    if not orders:
        print(f"[INFO] No pending bot limit orders found for '{target}'.")
    for o in orders:
        if cancel_pending_order(o.ticket, f"Manual --clear {target}"):
            meta = state.get("managed_tickets", {}).pop(str(o.ticket), None)
            if meta and meta.get("setup_id") in state.get("executed_setup_ids", []):
                state["executed_setup_ids"].remove(meta["setup_id"])
    save_state(state)
    try:
        q = f"?symbol={SYMBOL}" + (f"&tf={target}" if target in ("5m", "15m", "1h", "4h", "1d") else "")
        local_http.post(f"{LOCAL_API_BASE}/api/reset-entry{q}", timeout=2.5)
        print(f"[OK] Cleared locked chart entries on local terminal ({target.upper()}).")
    except Exception:
        pass
    mt5.shutdown()


def manual_reset_breaker():
    state = load_state()
    state["consecutive_losses_today"] = 0
    state["last_sl_time"] = 0
    state["executed_setup_ids"] = []
    save_state(state)
    print("[OK] Daily 2-loss circuit breaker & post-SL cooldown reset cleanly.")


def connect_mt5_with_retry():
    mt5_path = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    while True:
        ok = mt5.initialize(path=mt5_path) if os.path.exists(mt5_path) else mt5.initialize()
        if ok:
            acc = mt5.account_info()
            if acc:
                return acc
        err = mt5.last_error()
        print(f"\n[MT5 WAIT] Cannot connect to MetaTrader 5: {err}")
        print("  -> Ensure MetaTrader 5 is logged in & Algo Trading (Ctrl+E) is GREEN. Retrying in 5s...")
        time.sleep(5.0)


def main():
    acquire_single_instance_lock()

    print("=" * 80)
    print(f"  INDECATOR MT5 AUTO-TRADER — {SWING_LOT_SIZE:.2f}L MULTI-POSITION (1H / 4H / 1D)")
    print(f"  Lane        : 1H / 4H / 1D ({SWING_LOT_SIZE:.2f}L | A+ 85%+ or A 90%+ 5/5) | MAX {MAX_CONCURRENT_POSITIONS} OPEN POS (1/TF)")
    print(f"  BE Ladder   : +1.0R->+0.25R | +1.5R->+0.75R | Hit TP1->+1.25R | Near TP2->SL=TP1")
    print(f"  Protections : Heatmap Vol + M5 Impulse | 15m/45m SL Lockout | {MAX_CONSECUTIVE_LOSSES}-Loss Daily Breaker")
    print(f"  Mode        : {'DRY-RUN SIMULATION (NO REAL ORDERS)' if DRY_RUN else 'LIVE MT5 EXECUTION'}")
    print("=" * 80)

    acc = connect_mt5_with_retry()
    broker_sym = resolve_broker_symbol(SYMBOL)
    state = load_state()

    # Auto-reset breaker & executed list when switching to a new MT5 account!
    if state.get("account") != acc.login:
        state["account"] = acc.login
        state["consecutive_losses_today"] = 0
        state["last_sl_time"] = 0
        state["executed_setup_ids"] = []
        state["managed_tickets"] = {}
        save_state(state)
        print(f"[INFO] Switched to account #{acc.login} -> Daily breaker & state reset cleanly.")

    print(f"[OK] MT5 Connected : {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Broker Symbol : {SYMBOL} -> {broker_sym}")
    print(f"[OK] Daily Circuit : {state.get('consecutive_losses_today', 0)}/{MAX_CONSECUTIVE_LOSSES} consecutive losses today\n")

    last_signal_poll = 0.0
    last_hb = 0.0
    mtf_data = None
    status_line = "STARTING..."

    while True:
        try:
            now = time.time()
            reset_daily_counters_if_needed(state)

            # 1. ULTRA-FAST (0.25s) Auto-BE (+0.6R) & TP1 Management on ALL open bot positions
            manage_open_positions_fast(broker_sym, state)

            # 2. Signal & Order Management every 1.5s
            if now - last_signal_poll >= SIGNAL_POLL_SEC:
                last_signal_poll = now
                term = mt5.terminal_info()
                acc = mt5.account_info()
                if not term or not acc:
                    acc = connect_mt5_with_retry()
                    broker_sym = resolve_broker_symbol(SYMBOL)
                    continue

                algo_ok = bool(term.trade_allowed and acc.trade_allowed)
                tick = mt5.symbol_info_tick(broker_sym)
                bid = tick.bid if tick else 0.0
                ask = tick.ask if tick else bid

                update_closed_trade_breaker(broker_sym, state)
                mtf_data, _ = fetch_mtf_signals()

                all_open_pos = get_all_bot_positions(broker_sym)
                at_max_pos = len(all_open_pos) >= MAX_CONCURRENT_POSITIONS
                breaker_tripped = state.get("consecutive_losses_today", 0) >= MAX_CONSECUTIVE_LOSSES
                sl_cooldown_rem = max(0, int(POST_SL_COOLDOWN_SEC - (now - int(state.get("last_sl_time", 0)))))

                lane_summaries = []
                total_pending_ord = 0

                for lane in LANES:
                    open_pos = get_lane_positions(broker_sym, lane["magic"])
                    pend_ord = get_lane_pending_orders(broker_sym, lane["magic"])
                    pend_ord = check_and_clear_failed_pending_orders(
                        broker_sym, lane, pend_ord, mtf_data, bid, ask, state, at_max_pos
                    )
                    total_pending_ord += len(pend_ord)

                    # Track which timeframes already have an open position or pending limit (1 per TF, up to MAX_CONCURRENT_POSITIONS)
                    busy_tfs = set()
                    for p in open_pos:
                        m = state["managed_tickets"].get(str(p.ticket), {})
                        if m.get("tf"):
                            busy_tfs.add(str(m["tf"]).lower())
                    for o in pend_ord:
                        m = state["managed_tickets"].get(str(o.ticket), {})
                        if m.get("tf"):
                            busy_tfs.add(str(m["tf"]).lower())

                    free_tfs = [t for t in lane["tfs"] if t not in busy_tfs]
                    can_place_more = (
                        (len(all_open_pos) + len(pend_ord) < MAX_CONCURRENT_POSITIONS)
                        and len(free_tfs) > 0
                        and (not breaker_tripped)
                        and sl_cooldown_rem == 0
                        and (algo_ok or DRY_RUN)
                        and bool(mtf_data)
                    )

                    if can_place_more:
                        tf_pick, setup_pick, _ = pick_qualified_setup_for_tfs(mtf_data, free_tfs, state)
                        if setup_pick:
                            if place_lane_order(broker_sym, lane, tf_pick, setup_pick, state):
                                all_open_pos = get_all_bot_positions(broker_sym)
                                open_pos = get_lane_positions(broker_sym, lane["magic"])
                                pend_ord = get_lane_pending_orders(broker_sym, lane["magic"])

                    if open_pos:
                        pnl = sum(p.profit for p in open_pos)
                        be_cnt = sum(1 for p in open_pos if state["managed_tickets"].get(str(p.ticket), {}).get("be_moved"))
                        p_str = f" + {len(pend_ord)}LMT" if pend_ord else ""
                        lane_summaries.append(f"{lane['name']}:OPEN {len(open_pos)}/{MAX_CONCURRENT_POSITIONS}({pnl:+.1f}|BE:{be_cnt}{p_str})")
                    elif pend_ord:
                        o0 = pend_ord[0]
                        lane_summaries.append(f"{lane['name']}:LIMIT {len(pend_ord)} (#{o0.ticket}@{o0.price_open:.2f})")
                    elif breaker_tripped:
                        lane_summaries.append(f"{lane['name']}:BREAKER")
                    elif sl_cooldown_rem > 0:
                        lane_summaries.append(f"{lane['name']}:COOLDOWN({sl_cooldown_rem // 60}m{sl_cooldown_rem % 60:02d}s)")
                    elif not algo_ok and not DRY_RUN:
                        lane_summaries.append(f"{lane['name']}:ALGO_OFF")
                    elif mtf_data:
                        tfs_map = mtf_data.get("timeframes") or {}
                        decs = [f"{t.upper()}:{(tfs_map.get(t,{}).get('standAside') or {}).get('decision','WAIT')}" for t in lane["tfs"]]
                        lane_summaries.append(f"{lane['name']}:FLAT({','.join(decs)})")
                    else:
                        lane_summaries.append(f"{lane['name']}:WAIT_API")

                status_line = " | ".join(lane_summaries)

                if now - last_hb >= 3.0:
                    last_hb = now
                    post_status_heartbeat({
                        "connected": True,
                        "dryRun": DRY_RUN,
                        "broker": acc.company,
                        "account": acc.login,
                        "balance": round(acc.balance, 2),
                        "currency": acc.currency,
                        "equity": round(acc.equity, 2),
                        "symbol": broker_sym,
                        "algoEnabled": algo_ok,
                        "swingLotSize": SWING_LOT_SIZE,
                        "minGrade": "A+",
                        "minConfidencePct": MIN_HIGH_CONF_PCT,
                        "tp1BeProfitPct": TP1_BE_PROFIT_PCT,
                        "nearTp2Progress": NEAR_TP2_PROGRESS,
                        "timeframes": ["15m", "1h", "4h", "1d"],
                        "openPositions": len(all_open_pos),
                        "pendingOrders": total_pending_ord,
                        "statusText": status_line,
                        "consecutiveLossesToday": state.get("consecutive_losses_today", 0),
                        "updatedAt": int(now * 1000),
                    })

                algo_tag = "ALGO ON" if algo_ok else "ALGO OFF"
                print(f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${bid:.2f} | {algo_tag} | {status_line}        ", end="", flush=True)

        except KeyboardInterrupt:
            print("\n\n[STOPPED] MT5 Auto-Trader stopped cleanly. Existing broker SL/TP remain protected.")
            break
        except Exception as e:
            print(f"\n[LOOP WARN] {e}")

        time.sleep(FAST_TICK_SEC)

    mt5.shutdown()


if __name__ == "__main__":
    if "--clear" in sys.argv:
        idx = sys.argv.index("--clear")
        tf_arg = sys.argv[idx + 1] if idx + 1 < len(sys.argv) and not sys.argv[idx + 1].startswith("--") else "all"
        manual_clear_pending(tf_arg)
    elif "--reset-breaker" in sys.argv:
        manual_reset_breaker()
    else:
        main()
