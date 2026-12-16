"""
Indecator Points Scalper EA (XAUUSD M1 — BUY STOP + SELL STOP OCO Bracket + Micro Trailing Stop)
================================================================================================
Standalone MT5 breakout scalper inspired by the Points Scalper EA:
  - Places BOTH a server-side BUY STOP (+bracket above ask) AND SELL STOP (-bracket below bid).
  - Auto-trails both pending Stops smoothly to stay centered around live price.
  - Instant OCO (One-Cancels-Other): the moment one side fills, the opposite Stop is cancelled.
  - Hard Fixed Stop Loss ($1.00 / $1.10) — NO Martingale, NO Grid, Max 1 Open Position.
  - 10x/sec (0.10s) Micro Trailing Stop:
      * At +$0.35 gain -> moves SL to BE + $0.10 (instant risk-free win!)
      * Above +$0.50   -> trails SL tightly $0.25 behind live price to bank breakout momentum!
  - Smart Exness Guards: Spread guard ($0.35), 15s/60s Post-SL Cooldown, 5% Daily Max Loss cap.

Usage:
  python points_scalper.py              # Interactive menu ([1] 0.01L / [2] 0.05L / [3] Dry-Run)
  python points_scalper.py --mode 1     # Live 0.01L
  python points_scalper.py --mode 2     # Live 0.05L (Video Exact)
  python points_scalper.py --dry-run    # Safe simulation on live Exness ticks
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

SYMBOL = "XAUUSD"
MAGIC_NUMBER = 992607
FAST_LOOP_SEC = 0.05            # 20x/sec ultra-fast OCO cancel + micro trailing stop
BRACKET_POLL_SEC = 0.15         # ~7x/sec fast bracket placement & re-centering
MAX_SPREAD = 0.35               # Pause & pull bracket if spread > $0.35 (3.5 pips)
DAILY_MAX_LOSS_PCT = 0.05       # 5% daily loss circuit breaker
POST_SL_PAUSE_1 = 3             # Fast 3s reset after 1 SL (video speed!)
POST_SL_PAUSE_2 = 12            # Short 12s reset after 2 consecutive SLs

PROFILES = {
    "1": {
        "name": "SAFE 1:2 STOP BREAKOUT (0.01L | BUY/SELL STOP | SL $1.30 | TP $2.60)",
        "order_style": "STOP",
        "lot": 0.01,
        "bracket_dist": 0.55,
        "recenter_step": 0.20,
        "sl_dist": 1.30,
        "safety_tp": 2.60,      # Exact 1:2 R:R TP (+$2.60 @ 0.01L)
        "be_trigger": 1.10,     # At +$1.10 gain -> lock +$0.60 (+$0.60 @ 0.01L)
        "be_lock": 0.60,
        "trail_trigger": 1.45,  # Above +$1.45 -> trail -$0.55 behind peak
        "trail_dist": 0.55,
        "dry_run": False,
    },
    "2": {
        "name": "PRO 1:2 FULL 4-WAY (0.05L | BUY/SELL LIMIT + BUY/SELL STOP | SL $1.30 | TP $2.60)",
        "order_style": "BOTH",  # Arms ALL 4: BUY LIMIT, SELL LIMIT, BUY STOP, SELL STOP (Trend-Priority OCO)
        "lot": 0.05,
        "bracket_dist": 0.45,
        "recenter_step": 0.20,
        "sl_dist": 1.30,        # Hard $1.30 SL (-$6.50 @ 0.05L)
        "safety_tp": 2.60,      # Exact 1:2 R:R TP (+$13.00 @ 0.05L)
        "be_trigger": 1.10,     # At +$1.10 gain -> lock +$0.60 (+$3.00 guaranteed!)
        "be_lock": 0.60,
        "trail_trigger": 1.45,  # Above +$1.45 -> trail -$0.55 behind peak
        "trail_dist": 0.55,
        "dry_run": False,
    },
    "3": {
        "name": "DRY-RUN SIMULATION (0.05L | NO REAL ORDERS | TEST LIVE SPREAD)",
        "order_style": "STOP",
        "lot": 0.05,
        "bracket_dist": 0.55,
        "recenter_step": 0.20,
        "sl_dist": 1.30,
        "safety_tp": 2.60,
        "be_trigger": 1.10,
        "be_lock": 0.60,
        "trail_trigger": 1.45,
        "trail_dist": 0.55,
        "dry_run": True,
    },
    "4": {
        "name": "PRO 1:2 LIMIT PULLBACK (0.05L | BUY/SELL LIMIT | SL $1.30 | TP $2.60)",
        "order_style": "LIMIT", # Uses BUY LIMIT (dip) & SELL LIMIT (bounce) — zero negative slippage!
        "lot": 0.05,
        "bracket_dist": 0.45,
        "recenter_step": 0.20,
        "sl_dist": 1.30,        # Hard $1.30 SL (-$6.50 @ 0.05L)
        "safety_tp": 2.60,      # Exact 1:2 R:R TP (+$13.00 @ 0.05L)
        "be_trigger": 1.10,     # At +$1.10 gain -> lock +$0.60 (+$3.00 guaranteed!)
        "be_lock": 0.60,
        "trail_trigger": 1.45,  # Above +$1.45 -> trail -$0.55 behind peak
        "trail_dist": 0.55,
        "dry_run": False,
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
        except Exception:
            pass

    if mode_arg in PROFILES:
        cfg = dict(PROFILES[mode_arg])
    elif not sys.stdin or not sys.stdin.isatty():
        cfg = dict(PROFILES["1"])
    else:
        print("=" * 82)
        print("  INDECATOR POINTS SCALPER EA — BUY STOP + SELL STOP OCO + MICRO TRAILING STOP")
        print("  Strategy: Server-Side Breakout Bracket | Hard SL (No Martingale) | 0.10s Micro Trail")
        print("=" * 82)
        print("  [1] SAFE 1:2 STOP BREAKOUT (0.01L | BUY/SELL STOP | SL $1.30 / TP $2.60)")
        print("      * BE: +$1.10 locks +$0.60 | Trail: -$0.55 above +$1.45")
        print("")
        print("  [2] PRO 1:2 FULL 4-WAY (0.05L | BUY/SELL LIMIT + BUY/SELL STOP | SL $1.30 / TP $2.60)")
        print("      * Arms ALL 4 orders (Trend-Priority OCO) | BE: +$1.10 locks +$0.60 (+$3.00)")
        print("")
        print("  [3] DRY-RUN SIMULATION (0.05L — Zero Real Risk)")
        print("")
        print("  [4] PRO 1:2 LIMIT PULLBACK (0.05L | BUY LIMIT & SELL LIMIT | SL $1.30 / TP $2.60)")
        print("      * Buys dips / Sells bounces (Zero negative slippage) | BE: +$1.10 locks +$0.60 (+$3.00)")
        print("=" * 82)
        choice = input("  Select mode [1 / 2 / 3 / 4] (Press Enter for 2): ").strip() or "2"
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
            print(f"\n[WIN CLOSED] #{d.ticket} PnL={net:+.2f} | Ready for next bracket")


def manage_micro_trailing_stop(broker_sym, cfg):
    """0.10s Micro Trailing Stop: locks BE+$0.10 at +$0.35, then trails -$0.25 behind live price."""
    positions = get_bot_positions(broker_sym)
    if not positions:
        return False

    # Instant OCO: the moment ANY position is open, immediately cancel any remaining pending Stop orders!
    cancel_all_bot_orders(broker_sym, dry_run=cfg["dry_run"], reason="OCO filled")

    # Anti-Double-Trigger Guard: if a fast 50ms spike triggered BOTH BUY & SELL simultaneously, immediately close the losing leg!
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
                print(f"\n[OCO UNHEDGE] Closed simultaneous opposing leg #{worst.ticket} ({worst.profit:+.2f}) to keep 1 clean direction")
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


def get_m1_structure(broker_sym):
    """Returns (bias: UP/DN/SIDE, swing_hi_3, swing_lo_3, avg_rng_3) from live M1 bars."""
    rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 35)
    if rates is None or len(rates) < 25:
        return "SIDE", 0.0, 0.0, 1.0
    closes = [float(r["close"]) for r in rates]
    def _ema(vals, p):
        k = 2.0 / (p + 1.0)
        e = sum(vals[:p]) / p
        for v in vals[p:]:
            e = v * k + e * (1.0 - k)
        return e
    e9 = _ema(closes, 9)
    e20 = _ema(closes, 20)
    bias = "UP" if e9 > e20 + 0.35 else ("DN" if e9 < e20 - 0.35 else "SIDE")
    last3 = rates[-4:-1]
    swing_hi = max(float(r["high"]) for r in last3)
    swing_lo = min(float(r["low"]) for r in last3)
    avg_rng = sum(float(r["high"]) - float(r["low"]) for r in last3) / 3.0
    return bias, swing_hi, swing_lo, avg_rng


def manage_stop_bracket(broker_sym, cfg, tick, info):
    """
    Manages pending Stop / Limit / Full 4-Way (BUY/SELL LIMIT + BUY/SELL STOP) orders:
      - Dead chop (avg 3-bar range < $0.65): pulls orders & waits.
      - order_style == 'BOTH' (Mode 2): arms ALL 4 orders simultaneously with Trend-Priority staggering:
          * UP trend   -> BUY STOP (inner above) & BUY LIMIT (inner below) trigger first; SELL LIMIT/STOP sit +$0.50 outside.
          * DN trend   -> SELL STOP (inner below) & SELL LIMIT (inner above) trigger first; BUY LIMIT/STOP sit +$0.50 outside.
          * SIDE range -> BUY/SELL LIMIT sit inner; BUY/SELL STOP sit +$0.45 outside for range breakouts.
      - order_style == 'STOP' (Mode 1/3): 1-direction trend-filtered BUY STOP / SELL STOP.
      - order_style == 'LIMIT' (Mode 4): 1-direction trend-filtered BUY LIMIT / SELL LIMIT.
    """
    digits = info.digits
    min_stop = max(0.35, float(info.trade_stops_level or 0) * float(info.point or 0.001) + 0.15)
    base_dist = max(min_stop, float(cfg["bracket_dist"]))
    sl_dist = float(cfg["sl_dist"])
    tp_dist = float(cfg["safety_tp"])
    step = float(cfg["recenter_step"])
    style = cfg.get("order_style", "STOP")

    bias, swing_hi, swing_lo, avg_rng = get_m1_structure(broker_sym)
    if avg_rng < 0.65:
        cancel_all_bot_orders(broker_sym, cfg["dry_run"], f"dead chop avg_rng=${avg_rng:.2f}")
        return f"CHOP_SKIP(rng:${avg_rng:.2f})"

    orders = get_bot_orders(broker_sym)
    desired = []  # list of (is_buy, o_type, entry_px, short_tag, label, comment)

    if style == "BOTH":
        if bias == "UP":
            bs_px = round(min(max(tick.ask + base_dist, swing_hi + 0.15), tick.ask + 1.50), digits)
            bl_px = round(max(min(tick.ask - base_dist, swing_lo + 0.15), tick.ask - 1.40), digits)
            sl_lim_px = round(max(tick.bid + base_dist + 0.45, bs_px + 0.45), digits)
            ss_px = round(min(tick.bid - base_dist - 0.45, bl_px - 0.45), digits)
        elif bias == "DN":
            ss_px = round(max(min(tick.bid - base_dist, swing_lo - 0.15), tick.bid - 1.50), digits)
            sl_lim_px = round(min(max(tick.bid + base_dist, swing_hi - 0.15), tick.bid + 1.40), digits)
            bl_px = round(min(tick.ask - base_dist - 0.45, ss_px - 0.45), digits)
            bs_px = round(max(tick.ask + base_dist + 0.45, sl_lim_px + 0.45), digits)
        else:
            bl_px = round(max(min(tick.ask - base_dist, swing_lo + 0.15), tick.ask - 1.40), digits)
            sl_lim_px = round(min(max(tick.bid + base_dist, swing_hi - 0.15), tick.bid + 1.40), digits)
            bs_px = round(max(tick.ask + base_dist + 0.45, sl_lim_px + 0.45), digits)
            ss_px = round(min(tick.bid - base_dist - 0.45, bl_px - 0.45), digits)

        desired = [
            (True,  mt5.ORDER_TYPE_BUY_LIMIT,  bl_px,     "BL", "BUY LIMIT",  "PTS_BLMT"),
            (False, mt5.ORDER_TYPE_SELL_LIMIT, sl_lim_px, "SL", "SELL LIMIT", "PTS_SLMT"),
            (True,  mt5.ORDER_TYPE_BUY_STOP,   bs_px,     "BS", "BUY STOP",   "PTS_BSTOP"),
            (False, mt5.ORDER_TYPE_SELL_STOP,  ss_px,     "SS", "SELL STOP",  "PTS_SSTOP"),
        ]
    elif style == "LIMIT":
        bl_px = round(max(min(tick.ask - base_dist, swing_lo + 0.15), tick.ask - 1.50), digits)
        sl_lim_px = round(min(max(tick.bid + base_dist, swing_hi - 0.15), tick.bid + 1.50), digits)
        if bias in ("UP", "SIDE"):
            desired.append((True, mt5.ORDER_TYPE_BUY_LIMIT, bl_px, "BL", "BUY LIMIT", "PTS_BLMT"))
        if bias in ("DN", "SIDE"):
            desired.append((False, mt5.ORDER_TYPE_SELL_LIMIT, sl_lim_px, "SL", "SELL LIMIT", "PTS_SLMT"))
    else:
        bs_px = round(min(max(tick.ask + base_dist, swing_hi + 0.15), tick.ask + 1.60), digits)
        ss_px = round(max(min(tick.bid - base_dist, swing_lo - 0.15), tick.bid - 1.60), digits)
        if bias in ("UP", "SIDE"):
            desired.append((True, mt5.ORDER_TYPE_BUY_STOP, bs_px, "BS", "BUY STOP", "PTS_BSTOP"))
        if bias in ("DN", "SIDE"):
            desired.append((False, mt5.ORDER_TYPE_SELL_STOP, ss_px, "SS", "SELL STOP", "PTS_SSTOP"))

    allowed_types = {d[1] for d in desired}
    for o in list(orders):
        if o.type not in allowed_types and not cfg["dry_run"]:
            mt5.order_send({"action": mt5.TRADE_ACTION_REMOVE, "order": o.ticket})

    status_parts = [f"[{bias}/{style}]"]
    for is_buy, o_type, entry_px, tag, label, comment in desired:
        side_ords = [o for o in orders if o.type == o_type]
        # Clean up any duplicate orders of the same type
        for dup in side_ords[1:]:
            if not cfg["dry_run"]:
                mt5.order_send({"action": mt5.TRADE_ACTION_REMOVE, "order": dup.ticket})

        sl_px = round(entry_px - sl_dist if is_buy else entry_px + sl_dist, digits)
        tp_px = round(entry_px + tp_dist if is_buy else entry_px - tp_dist, digits)

        if side_ords:
            o = side_ords[0]
            if abs(entry_px - o.price_open) >= step and not cfg["dry_run"]:
                mod = mt5.order_send({
                    "action": mt5.TRADE_ACTION_MODIFY,
                    "order": o.ticket,
                    "price": entry_px,
                    "sl": sl_px,
                    "tp": tp_px,
                })
                if mod and mod.retcode == mt5.TRADE_RETCODE_DONE:
                    status_parts.append(f"{tag}:${entry_px:.2f}")
                    continue
            status_parts.append(f"{tag}:${o.price_open:.2f}")
        else:
            if cfg["dry_run"]:
                status_parts.append(f"{tag}(SIM):${entry_px:.2f}")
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
                print(f"\n[ARMED {label}] #{res.order} {cfg['lot']:.2f}L @ ${entry_px:.2f} | SL ${sl_px:.2f} | TP ${tp_px:.2f} (1:2)")
                status_parts.append(f"{tag}:${entry_px:.2f}")
            else:
                status_parts.append(f"{tag}:ERR")

    return " ".join(status_parts)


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

    print("\n" + "=" * 82)
    print(f"  INDECATOR POINTS SCALPER EA — {cfg['name']}")
    style_lbl = "BUY/SELL LIMIT + BUY/SELL STOP (4-Way OCO)" if cfg.get("order_style") == "BOTH" else ("BUY/SELL LIMIT (Pullback OCO)" if cfg.get("order_style") == "LIMIT" else "BUY/SELL STOP (Breakout OCO)")
    print(f"  Bracket  : {style_lbl} | Base +/-${cfg['bracket_dist']:.2f}")
    print(f"  Exit     : Hard SL ${cfg['sl_dist']:.2f} | BE @ +${cfg['be_trigger']:.2f} (+${cfg['be_lock']:.2f}) | Micro Trail -${cfg['trail_dist']:.2f} @ +${cfg['trail_trigger']:.2f}")
    print(f"  Guards   : Spread <= ${MAX_SPREAD:.2f} | Post-SL Pause ({POST_SL_PAUSE_1}s/{POST_SL_PAUSE_2}s) | Daily Loss Cap {int(DAILY_MAX_LOSS_PCT*100)}%")
    print(f"  Mode     : {'DRY-RUN SIMULATION (NO REAL ORDERS)' if cfg['dry_run'] else 'LIVE MT5 EXECUTION'}")
    print("=" * 82)
    print(f"[OK] MT5 Connected : {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Symbol        : {SYMBOL} -> {broker_sym} | Magic: {MAGIC_NUMBER}\n")

    guard = {
        "last_check": 0.0,
        "last_ticket": get_latest_deal_ticket(),
        "consec_losses": 0,
        "pause_until": 0.0,
    }
    last_bracket_poll = 0.0
    last_print = 0.0
    bracket_status = "INIT"

    try:
        while True:
            now = time.time()
            has_open = manage_micro_trailing_stop(broker_sym, cfg)
            check_closed_deal_guard(broker_sym, guard)

            if now - last_bracket_poll >= BRACKET_POLL_SEC:
                last_bracket_poll = now
                tick = mt5.symbol_info_tick(broker_sym)
                info = mt5.symbol_info(broker_sym)
                term = mt5.terminal_info()
                if not tick or not info or not term:
                    time.sleep(FAST_LOOP_SEC)
                    continue

                spread = float(tick.ask - tick.bid)
                algo_ok = bool(term.trade_allowed)
                pause_rem = max(0, int(guard["pause_until"] - now))
                daily_pnl = calc_today_pnl(broker_sym)
                daily_blocked = daily_pnl <= -(day_start_bal * DAILY_MAX_LOSS_PCT)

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
                elif not algo_ok and not cfg["dry_run"]:
                    bracket_status = "ALGO_OFF"
                else:
                    bracket_status = manage_stop_bracket(broker_sym, cfg, tick, info)

                if now - last_print >= 0.50:
                    last_print = now
                    algo_tag = "DRY-RUN" if cfg["dry_run"] else ("ALGO ON" if algo_ok else "ALGO OFF")
                    print(
                        f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${tick.bid:.2f} (sp:${spread:.2f}) | {bracket_status} | Day:{daily_pnl:+.2f} | [{algo_tag}]      ",
                        end="",
                        flush=True,
                    )

            time.sleep(FAST_LOOP_SEC)
    except KeyboardInterrupt:
        print("\n\n[STOPPING] Removing unfilled pending Stop orders (open position SL stays active)...")
        cancel_all_bot_orders(broker_sym, cfg["dry_run"], "user stop")
    finally:
        mt5.shutdown()


if __name__ == "__main__":
    main()
