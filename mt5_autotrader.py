"""
Indecator Institutional MT5 Auto-Trader — Dual-Lane Strict Stand-Aside Edition
==============================================================================
Two independent Strict Stand-Aside execution lanes on XAUUSD (XAUUSDc):
  1. SWING LANE (1H & 15M) — Magic 992605 | Fixed 0.50 Lots | Max 1 Locked Trade
     * Limit at locked FVG/iFVG/OB POI (or Market within $0.35)
     * Auto BE @ +1R | Closes 50% partial (0.25 lots) at TP1 (1:2) | 0.25 lots runner to Full TP2
  2. SCALP LANE (5M)       — Magic 992606 | Fixed 0.50 Lots | Max 1 Locked Trade
     * Limit at locked FVG/iFVG/OB POI (or Market within $0.35)
     * Auto BE @ +1R | Closes 50% partial (0.25 lots) at TP1 (1:2) | 0.25 lots runner to Full TP2 (1:2-1:5)

Strict Stand-Aside Rules enforced on BOTH lanes:
  * Minimum 4/5 confirmations + Grade A or A+ + valid FVG/iFVG/OB POI + R:R >= 1:2
  * Zero entry when NO SETUP / LOW CONFIDENCE / NO TRADE
  * Auto-cancels stale pending limit if that timeframe flips back to Stand-Aside
  * Daily 2-loss consecutive circuit breaker & max spread guard (<= $3.50)

Usage:
  python mt5_autotrader.py                       # Live Dual-Lane MT5 Execution
  python mt5_autotrader.py --dry-run             # Simulation mode (no real orders)
  python mt5_autotrader.py --lot 0.05 --scalp-lot 0.01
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

SWING_LOT_SIZE = 0.50
SCALP_5M_LOT_SIZE = 0.50
MAGIC_SWING = 992605
MAGIC_SCALP_5M = 992606

MAX_SPREAD_POINTS = 3.50            # $3.50 (35 pips) max spread guard for Gold
MARKET_TAP_TOLERANCE = 0.35         # If live price is within $0.35 of locked POI, enter Market
BE_BUFFER = 0.05                    # Move SL to Entry +/- $0.05 at +1R to cover spread/commission
POLL_INTERVAL_SEC = 1.5
MAX_CONSECUTIVE_LOSSES = 2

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
    {
        "name": "SWING",
        "tfs": ["1h", "15m"],
        "lot": SWING_LOT_SIZE,
        "magic": MAGIC_SWING,
    },
    {
        "name": "SCALP_5M",
        "tfs": ["5m"],
        "lot": SCALP_5M_LOT_SIZE,
        "magic": MAGIC_SCALP_5M,
    },
]
ALL_MAGICS = {lane["magic"] for lane in LANES}

local_http = requests.Session()
local_http.trust_env = False  # Always connect directly to 127.0.0.1 without Windows system proxy interception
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
                return json.load(f)
    except Exception:
        pass
    return {
        "managed_tickets": {},
        "executed_setup_ids": [],
        "daily_date": time.strftime("%Y-%m-%d"),
        "consecutive_losses_today": 0,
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

    # Only fall back to Vercel cloud if local server is genuinely down (>= 3 consecutive failures)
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
    res = mt5.order_send({
        "action": mt5.TRADE_ACTION_REMOVE,
        "order": order_ticket,
    })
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
        print(f"\n[GUARD] Spread ${spread_dollars:.2f} > max ${MAX_SPREAD_POINTS:.2f} — skipping {lane['name']} {tf.upper()}")
        return False

    is_buy = setup["direction"] == "LONG"
    entry = round(float(setup["entry"]), digits)
    sl = round(float(setup["stopLoss"]), digits)
    tp1 = round(float(setup["tp1"]), digits)
    tp2 = round(float(setup["tp2"]), digits)
    risk_dist = abs(entry - sl)
    rr_ratio = abs(tp2 - entry) / max(0.01, risk_dist)
    setup_id = setup["id"]

    if risk_dist < 4.0 or risk_dist > 12.0 or rr_ratio < 1.95:
        print(f"\n[GUARD] Invalid geometry on {tf.upper()}: SL=${risk_dist:.2f}, R:R=1:{rr_ratio:.1f}")
        return False
    if (is_buy and (sl >= entry or tp2 <= entry)) or ((not is_buy) and (sl <= entry or tp2 >= entry)):
        return False

    vol = normalize_volume(broker_sym, lane["lot"])
    live_price = tick.ask if is_buy else tick.bid
    dist_to_entry = abs(live_price - entry)

    use_market = dist_to_entry <= MARKET_TAP_TOLERANCE
    if not use_market:
        if is_buy and entry >= tick.ask:
            if tick.ask > sl + risk_dist * 0.5:
                use_market = True
            else:
                return False
        elif (not is_buy) and entry <= tick.bid:
            if tick.bid < sl - risk_dist * 0.5:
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
            f"| SL ${sl:.2f} | TP1 ${tp1:.2f} | TP2 ${tp2:.2f} (1:{rr_ratio:.1f})"
        )
        state["executed_setup_ids"].append(setup_id)
        save_state(state)
        return True

    res = mt5.order_send(req)
    if res and res.retcode in (mt5.TRADE_RETCODE_DONE, mt5.TRADE_RETCODE_PLACED):
        ticket = str(res.order)
        be_trigger = round(order_price + risk_dist if is_buy else order_price - risk_dist, digits)
        state["managed_tickets"][ticket] = {
            "lane": lane["name"],
            "magic": lane["magic"],
            "setup_id": setup_id,
            "tf": tf,
            "direction": "BUY" if is_buy else "SELL",
            "entry": order_price,
            "initial_sl": sl,
            "risk_dist": round(risk_dist, digits),
            "be_trigger": be_trigger,
            "tp1": tp1,
            "tp2": tp2,
            "be_moved": False,
            "tp1_handled": False,
            "zone_type": setup.get("zoneType", "POI"),
            "placed_at": int(time.time()),
        }
        state["executed_setup_ids"].append(setup_id)
        save_state(state)
        print(
            f"\n[EXECUTED {lane['name']}] #{ticket} {tf.upper()} {kind_label} {vol:.2f} lots {broker_sym} @ ${order_price:.2f} "
            f"| SL ${sl:.2f} (-${risk_dist:.2f}) | BE@+1R ${be_trigger:.2f} | TP1 ${tp1:.2f} | TP2 ${tp2:.2f} (1:{rr_ratio:.1f})"
        )
        return True

    err_code = getattr(res, "retcode", -1)
    err_msg = getattr(res, "comment", str(res))
    print(f"\n[ORDER ERROR {lane['name']}] {kind_label} failed: {err_msg} (code {err_code})")
    return False


def manage_open_positions(broker_sym, state):
    pos_all = mt5.positions_get(symbol=broker_sym)
    if not pos_all:
        return
    positions = [p for p in pos_all if p.magic in ALL_MAGICS]
    if not positions:
        return

    info = mt5.symbol_info(broker_sym)
    tick = mt5.symbol_info_tick(broker_sym)
    if not info or not tick:
        return
    digits = info.digits
    vmin = info.volume_min or 0.01
    vstep = info.volume_step or 0.01

    for p in positions:
        t_key = str(p.ticket)
        meta = state["managed_tickets"].get(t_key)
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        entry = p.price_open
        cur = tick.bid if is_buy else tick.ask

        if not meta:
            risk_dist = abs(entry - p.sl) if p.sl > 0 else 7.0
            lane_name = "SCALP_5M" if p.magic == MAGIC_SCALP_5M else "SWING"
            meta = {
                "lane": lane_name,
                "magic": p.magic,
                "setup_id": p.comment or t_key,
                "tf": "5m" if p.magic == MAGIC_SCALP_5M else "1h",
                "direction": "BUY" if is_buy else "SELL",
                "entry": entry,
                "initial_sl": p.sl,
                "risk_dist": round(risk_dist, digits),
                "be_trigger": round(entry + risk_dist if is_buy else entry - risk_dist, digits),
                "tp1": round(entry + risk_dist * 2.0 if is_buy else entry - risk_dist * 2.0, digits),
                "tp2": p.tp,
                "be_moved": False,
                "tp1_handled": False,
                "zone_type": "POI",
                "placed_at": int(p.time),
            }
            state["managed_tickets"][t_key] = meta
            save_state(state)

        risk_dist = max(1.0, float(meta.get("risk_dist", 7.0)))
        gain = (cur - entry) if is_buy else (entry - cur)
        lane_tag = meta.get("lane", "SWING")

        # 1. Auto Breakeven at +1R
        if (not meta.get("be_moved")) and gain >= risk_dist:
            be_sl = round(entry + BE_BUFFER if is_buy else entry - BE_BUFFER, digits)
            needs_move = (is_buy and (p.sl == 0 or be_sl > p.sl + 0.01)) or ((not is_buy) and (p.sl == 0 or be_sl < p.sl - 0.01))
            if needs_move and not DRY_RUN:
                res = mt5.order_send({
                    "action": mt5.TRADE_ACTION_SLTP,
                    "position": p.ticket,
                    "symbol": broker_sym,
                    "sl": be_sl,
                    "tp": p.tp,
                })
                if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                    meta["be_moved"] = True
                    save_state(state)
                    print(f"\n[BE PROTECTED {lane_tag}] #{p.ticket} hit +1R (+${gain:.2f}) -> SL moved to BE ${be_sl:.2f}")
            elif not needs_move:
                meta["be_moved"] = True
                save_state(state)

        # 2. TP1 (1:2): Close 50% partial if volume >= 2*min_lot (e.g. 0.05 -> close 0.02, hold 0.03); else lock +0.5R
        if (not meta.get("tp1_handled")) and gain >= risk_dist * 2.0:
            if p.volume >= vmin * 2.0 - 1e-9:
                half_vol = max(vmin, math.floor(((p.volume * 0.5) + 1e-9) / vstep) * vstep)
                half_vol = round(half_vol, 4)
                if not DRY_RUN:
                    close_req = {
                        "action": mt5.TRADE_ACTION_DEAL,
                        "symbol": broker_sym,
                        "volume": half_vol,
                        "type": mt5.ORDER_TYPE_SELL if is_buy else mt5.ORDER_TYPE_BUY,
                        "position": p.ticket,
                        "price": tick.bid if is_buy else tick.ask,
                        "deviation": 30,
                        "magic": p.magic,
                        "comment": "SA|TP1 50%",
                        "type_time": mt5.ORDER_TIME_GTC,
                        "type_filling": get_filling_mode(broker_sym),
                    }
                    res = mt5.order_send(close_req)
                    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                        meta["tp1_handled"] = True
                        save_state(state)
                        print(f"\n[TP1 1:2 HIT {lane_tag}] #{p.ticket} closed 50% ({half_vol:.2f} lots) @ ${res.price:.2f} | Runner riding to TP2 ${p.tp:.2f}")
            else:
                lock_sl = round(entry + risk_dist * 0.5 if is_buy else entry - risk_dist * 0.5, digits)
                needs_move = (is_buy and (p.sl == 0 or lock_sl > p.sl + 0.01)) or ((not is_buy) and (p.sl == 0 or lock_sl < p.sl - 0.01))
                if needs_move and not DRY_RUN:
                    res = mt5.order_send({
                        "action": mt5.TRADE_ACTION_SLTP,
                        "position": p.ticket,
                        "symbol": broker_sym,
                        "sl": lock_sl,
                        "tp": p.tp,
                    })
                    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                        meta["tp1_handled"] = True
                        meta["be_moved"] = True
                        save_state(state)
                        print(f"\n[TP1 1:2 HIT {lane_tag}] #{p.ticket} (0.01 lot) -> SL locked at +0.5R (${lock_sl:.2f}), runner targeting TP2 ${p.tp:.2f}")
                else:
                    meta["tp1_handled"] = True
                    save_state(state)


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
                    print(f"\n[CLOSED SL {meta.get('lane','')}] #{k} PnL={net_profit:+.2f} | Daily losses: {state['consecutive_losses_today']}/{MAX_CONSECUTIVE_LOSSES}")
                else:
                    state["consecutive_losses_today"] = 0
                    print(f"\n[CLOSED WIN/BE {meta.get('lane','')}] #{k} PnL={net_profit:+.2f} | Lane unlocked for next setup")
        except Exception:
            pass
        save_state(state)


def pick_qualified_setup_for_tfs(mtf_data, tf_list, state):
    tfs = (mtf_data or {}).get("timeframes") or {}
    executed = set(state.get("executed_setup_ids", []))

    for tf in tf_list:
        row = tfs.get(tf)
        if not row:
            continue
        sa = row.get("standAside") or {}
        c5 = row.get("confirmation5") or {}
        grade = row.get("grade") or "C"
        direction = row.get("direction") or "NONE"
        et = row.get("entryTiming") or {}
        lc = et.get("lifecycle") or {}

        if not sa.get("canTrade"):
            continue
        if direction not in ("LONG", "SHORT"):
            continue
        if int(c5.get("passedCount", 0)) < 4:
            continue
        if grade not in ("A", "A+"):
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

        return tf, {
            "id": setup_id,
            "direction": direction,
            "entry": entry,
            "stopLoss": sl,
            "tp1": tp1,
            "tp2": tp2,
            "zoneType": lc.get("statusBadge", "POI"),
            "grade": grade,
            "conf5": int(c5.get("passedCount", 0)),
        }, sa

    return None, None, None


def get_lane_max_pending_seconds(tf):
    return {
        "5m": 2 * 3600,     # 2 hours (24 bars)
        "15m": 6 * 3600,    # 6 hours (24 bars)
        "1h": 18 * 3600,    # 18 hours (18 bars)
        "4h": 48 * 3600,    # 48 hours (12 bars)
        "1d": 7 * 86400,    # 7 days (7 bars)
    }.get(tf, 6 * 3600)


def check_and_clear_failed_pending_orders(broker_sym, lane, pend_ord, mtf_data, bid, ask, state):
    """Auto-cancel any unfilled MT5 pending limit if failed, invalidated, missed TP1, replaced, or expired."""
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
        risk_dist = abs(entry_price - sl_price) if sl_price > 0 else float(meta.get("risk_dist") or 7.0)
        tp1_price = float(meta.get("tp1") or (entry_price + risk_dist * 2.0 if is_buy else entry_price - risk_dist * 2.0))
        placed_at = int(meta.get("placed_at") or o.time_setup or now)

        cancel_reason = None

        # 1. SL Invalidated before fill
        if sl_price > 0 and live_price > 0:
            if (is_buy and live_price <= sl_price) or ((not is_buy) and live_price >= sl_price):
                cancel_reason = f"SL invalidated before fill (price ${live_price:.2f} broke SL ${sl_price:.2f})"

        # 2. Missed Entry: price already ran past TP1 (1:2) without filling the limit
        if not cancel_reason and tp1_price > 0 and live_price > 0:
            if (is_buy and live_price >= tp1_price) or ((not is_buy) and live_price <= tp1_price):
                cancel_reason = f"Missed entry — price (${live_price:.2f}) already hit TP1 (${tp1_price:.2f}) without fill"

        # 3. Expired pending limit (timed out without pullback)
        if not cancel_reason and (now - placed_at) > get_lane_max_pending_seconds(tf):
            cancel_reason = f"{tf.upper()} pending limit expired after {int((now - placed_at) // 60)}m without fill"

        # 4. Backend switched to Stand-Aside OR user clicked Re-Analyze / setup replaced with new entry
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
    """CLI 1-click option: cancel pending bot limit orders in MT5 & reset locked chart entries."""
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
    # Also reset locked chart entry on local backend so fresh POI can be analyzed immediately
    try:
        q = f"?symbol={SYMBOL}" + (f"&tf={target}" if target in ("5m", "15m", "1h", "4h", "1d") else "")
        local_http.post(f"{LOCAL_API_BASE}/api/reset-entry{q}", timeout=2.5)
        print(f"[OK] Cleared locked chart entries on local terminal ({target.upper()}).")
    except Exception:
        pass
    mt5.shutdown()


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

    print("=" * 76)
    print("  INDECATOR MT5 AUTO-TRADER — DUAL-LANE STRICT STAND-ASIDE MODE")
    print(f"  Lane 1 (SWING)    : 1H & 15M | Fixed {SWING_LOT_SIZE:.2f} Lots | Max 1 Locked Trade (50% Partial @ TP1)")
    print(f"  Lane 2 (SCALP 5M) : 5M       | Fixed {SCALP_5M_LOT_SIZE:.2f} Lots | Max 1 Locked Trade (50% Partial @ TP1)")
    print("  Strict Filter     : >= 4/5 Conf + Grade A/A+ + Valid FVG/iFVG/OB POI + >= 1:2 R:R")
    print(f"  Mode              : {'DRY-RUN SIMULATION (NO REAL ORDERS)' if DRY_RUN else 'LIVE MT5 EXECUTION'}")
    print("=" * 76)

    acc = connect_mt5_with_retry()
    broker_sym = resolve_broker_symbol(SYMBOL)
    state = load_state()

    print(f"[OK] MT5 Connected : {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Broker Symbol : {SYMBOL} -> {broker_sym}")
    print(f"[OK] Daily Circuit : {state.get('consecutive_losses_today', 0)}/{MAX_CONSECUTIVE_LOSSES} consecutive losses today\n")

    last_hb = 0
    while True:
        try:
            reset_daily_counters_if_needed(state)
            term = mt5.terminal_info()
            acc = mt5.account_info()
            if not term or not acc:
                acc = connect_mt5_with_retry()
                broker_sym = resolve_broker_symbol(SYMBOL)
                continue

            algo_ok = bool(term.trade_allowed and acc.trade_allowed)
            tick = mt5.symbol_info_tick(broker_sym)
            bid = tick.bid if tick else 0.0

            # 1. Manage active open positions across BOTH lanes (BE @ +1R, TP1 partial/lock, closed breaker)
            manage_open_positions(broker_sym, state)
            update_closed_trade_breaker(broker_sym, state)

            # 2. Fetch live Strict Stand-Aside signals from Indecator backend
            mtf_data, _ = fetch_mtf_signals()
            breaker_tripped = state.get("consecutive_losses_today", 0) >= MAX_CONSECUTIVE_LOSSES

            lane_summaries = []
            total_open_pos = 0
            total_pending_ord = 0

            for lane in LANES:
                open_pos = get_lane_positions(broker_sym, lane["magic"])
                pend_ord = get_lane_pending_orders(broker_sym, lane["magic"])
                pend_ord = check_and_clear_failed_pending_orders(broker_sym, lane, pend_ord, mtf_data, bid, tick.ask if tick else bid, state)
                total_open_pos += len(open_pos)
                total_pending_ord += len(pend_ord)

                if open_pos:
                    pnl = sum(p.profit for p in open_pos)
                    lane_summaries.append(f"{lane['name']}:ACTIVE #{open_pos[0].ticket}({pnl:+.1f})")
                elif pend_ord:
                    lane_summaries.append(f"{lane['name']}:LIMIT #{pend_ord[0].ticket}@{pend_ord[0].price_open:.2f}({pend_ord[0].volume_current:.2f}L)")
                elif breaker_tripped:
                    lane_summaries.append(f"{lane['name']}:BREAKER")
                elif not algo_ok and not DRY_RUN:
                    lane_summaries.append(f"{lane['name']}:ALGO_OFF")
                elif mtf_data:
                    tf_pick, setup_pick, _ = pick_qualified_setup_for_tfs(mtf_data, lane["tfs"], state)
                    if setup_pick:
                        place_lane_order(broker_sym, lane, tf_pick, setup_pick, state)
                        lane_summaries.append(f"{lane['name']}:PLACED {tf_pick.upper()}@{setup_pick['entry']:.2f}")
                    else:
                        tfs_map = mtf_data.get("timeframes") or {}
                        decs = [f"{t.upper()}:{(tfs_map.get(t,{}).get('standAside') or {}).get('decision','WAIT')}" for t in lane["tfs"]]
                        lane_summaries.append(f"{lane['name']}:FLAT({','.join(decs)})")
                else:
                    lane_summaries.append(f"{lane['name']}:WAIT_API")

            status_line = " | ".join(lane_summaries)

            now = time.time()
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
                    "scalp5mLotSize": SCALP_5M_LOT_SIZE,
                    "timeframes": ["1h", "15m", "5m"],
                    "openPositions": total_open_pos,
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

        time.sleep(POLL_INTERVAL_SEC)

    mt5.shutdown()


if __name__ == "__main__":
    if "--clear" in sys.argv:
        idx = sys.argv.index("--clear")
        tf_arg = sys.argv[idx + 1] if idx + 1 < len(sys.argv) and not sys.argv[idx + 1].startswith("--") else "all"
        manual_clear_pending(tf_arg)
    else:
        main()
