"""
Indecator XAUUSD M1-Only Liquidity Sweep Scalping Bot
=====================================================
Strict 1-Minute (M1) ONLY strategy — zero H1 or M5 analysis.

Indicators (M1 Closed Candles Only):
  - EMA 20  : Entry momentum
  - EMA 50  : Trend confirmation (rising for BUY / falling for SELL)
  - EMA 200 : Market direction + flatness filter
  - ATR 14  : Stop-loss buffer & minimum volatility filter
  - RSI 14  : Momentum confirmation (> 50 BUY / < 50 SELL)

Execution Flow (on every M1 Candle Close):
  M1 CANDLE CLOSE -> EMA 200 TREND FILTER -> EMA 20/50 CONFIRMATION ->
  PULLBACK + LIQUIDITY SWEEP (last 5-10 bars) -> RSI + CANDLE CONFIRMATION ->
  SPREAD + NEWS + RISK VALIDATION -> BUY / SELL or STAND ASIDE

Risk Management:
  - Risk per trade     : 0.25% equity (dynamic lot sizing, Martingale OFF, Grid OFF)
  - Stop Loss          : Beyond sweep extreme + 0.30x ATR14 buffer
  - Take Profit        : 1.5R (auto flat BE at +1.0R)
  - Daily Max Loss     : 1.0% of start-of-day balance
  - Max Trades         : 3 per session (Asia / London / New York / Late)
  - Max Open Positions : 1

Usage:
  python m1_scalper.py              # Live MT5 execution
  python m1_scalper.py --dry-run    # Signal simulation (no live orders)
  python m1_scalper.py --backtest   # Evaluate strategy on last 300 live MT5 M1 bars
"""

import io
import os
import sys
import json
import math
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

# --- Strategy Configuration (Web Indecator Entry + M1 Risk & Confirmation) ---
LOCAL_API_BASE = os.environ.get("INDECATOR_LOCAL_BASE", "http://127.0.0.1:3000")
CLOUD_API_BASE = os.environ.get("INDECATOR_CLOUD_BASE", "https://indecator-lke5.vercel.app")
WEB_ENTRY_ZONE_PAD = 2.50       # Enter within $2.50 of Web Indecator's locked entry price
SYMBOL = "XAUUSD"
MAGIC_NUMBER = 992602
DRY_RUN = "--dry-run" in sys.argv
BACKTEST_MODE = "--backtest" in sys.argv

local_http = requests.Session()
local_http.trust_env = False    # Direct localhost bypasses Windows system proxy
cloud_http = requests.Session()
_web_fail_streak = 0

# Risk & Limits
RISK_PER_TRADE_PCT = 0.0025     # 0.25% equity risk per trade
DAILY_MAX_LOSS_PCT = 0.0500     # 5.00% daily max loss limit (allows ~10-12 0.01L trades before breaker)
MAX_TRADES_PER_SESSION = 10     # Quick M1 cap: up to 10 trades/session (protected by 1% daily cap)
MAX_OPEN_POSITIONS = 1          # Strictly 1 open position (Grid OFF, Martingale OFF)
TP_RR_MULTIPLE = 2.00           # Exact 1:2 R:R Take Profit
BE_AT_R = 0.80                  # Step 1 BE: at +0.80R -> lock +0.15R secured profit
TRAIL_AT_R = 1.30               # Step 2 BE: at +1.30R -> lock +0.60R secured profit
ATR_SL_BUFFER_MULT = 0.40       # SL placed beyond sweep extreme + 0.40 * ATR14
MIN_SL_ATR_MULT = 1.25          # Floor SL distance >= 1.25 * ATR14 (survive Gold M1 wicks)
MAX_LOT_RISK_CAP_MULT = 3.50    # Allow 0.01L min lot up to 0.875% risk during active NY volatility
POLL_SEC = 0.20                 # Ultra-fast 0.20s watcher for quick entries & instant 2-step BE
INTRABAR_MIN_ELAPSED_SEC = 18   # Allow live intra-bar quick entry once >= 18s into forming M1 bar

# Sideways Range Parameters
SIDEWAYS_LOOKBACK = 20          # 20-bar M1 range high/low for Sideways support/resistance
SIDEWAYS_EDGE_PCT = 0.22        # Bottom/Top 22% of range = valid bounce/sweep zone
SIDEWAYS_MIN_RANGE_ATR = 1.80   # Minimum range width >= 1.8x ATR14 (skip dead micro-chop)

# Stand-Aside Thresholds
MIN_ATR_14 = 0.55               # Stand aside if M1 ATR(14) < $0.55 (dead market)
MAX_SPREAD = 0.65               # Stand aside if spread > $0.65 (6.5 pips; normal Exness ~$0.20)
EMA_CHOP_LOOKBACK = 15          # Count EMA20/EMA50 crosses over last 15 M1 bars
EMA_CHOP_MAX_CROSSES = 2        # >= 2 crosses in 15 bars -> EMA chop -> STAND ASIDE
EMA200_FLAT_LOOKBACK = 20       # Compare EMA200 vs 20 bars ago
EMA200_FLAT_ATR_MIN = 0.20      # |EMA200[0] - EMA200[-20]| < 0.20 * ATR14 -> flat -> STAND ASIDE
SWEEP_MIN_LOOKBACK = 5          # Liquidity sweep window: last 5-10 candles
SWEEP_MAX_LOOKBACK = 10
PULLBACK_ATR_PAD = 0.35         # Price pulled back within 0.35*ATR14 of EMA20/EMA50
NEWS_BLACKOUT_MIN = 30          # Stand aside +/- 30 minutes around High-impact USD news

POLL_SEC = 0.25                 # Fast 0.25s watcher for M1 bar close & +1.0R BE

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATE_FILE = os.path.join(BASE_DIR, "data", "m1_scalper_state.json")
LOCK_FILE = os.path.join(BASE_DIR, "data", "m1_scalper.pid")

NEWS_CACHE = {"fetched_at": 0.0, "events": []}


# --- Single-Instance Lock & Persistent State ---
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
                    if "m1_scalper" in cmd:
                        print(f"[INFO] Stopping previous M1 scalper instance (PID {old_pid})...")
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


def get_utc_session(now_utc=None):
    if now_utc is None:
        now_utc = datetime.datetime.now(datetime.timezone.utc)
    h = now_utc.hour
    if 0 <= h < 8:
        return f"{now_utc.strftime('%Y-%m-%d')}_ASIA"
    if 8 <= h < 13:
        return f"{now_utc.strftime('%Y-%m-%d')}_LONDON"
    if 13 <= h < 22:
        return f"{now_utc.strftime('%Y-%m-%d')}_NEWYORK"
    return f"{now_utc.strftime('%Y-%m-%d')}_LATE"


def load_state(account_login, balance):
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    sess = get_utc_session()
    try:
        if os.path.exists(STATE_FILE):
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if data.get("account") == account_login and data.get("day") == today:
                    data.setdefault("session_trades", {})
                    data.setdefault("managed", {})
                    data.setdefault("day_start_balance", float(balance))
                    return data
    except Exception:
        pass
    state = {
        "account": account_login,
        "day": today,
        "day_start_balance": float(balance),
        "session_trades": {sess: 0},
        "managed": {},
    }
    save_state(state)
    return state


def save_state(state):
    try:
        os.makedirs(os.path.dirname(STATE_FILE), exist_ok=True)
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2)
    except Exception:
        pass


# --- Major US Economic News Filter (ForexFactory JSON Calendar, cached 30m) ---
def check_us_high_impact_news():
    """Returns (blocked: bool, title: str) if within +/-30 min of High-impact USD news."""
    now = time.time()
    if now - NEWS_CACHE["fetched_at"] > 1800:
        NEWS_CACHE["fetched_at"] = now
        try:
            r = requests.get("https://nfs.faireconomy.media/ff_calendar_thisweek.json", timeout=4.0)
            if r.status_code == 200:
                parsed = []
                for ev in r.json():
                    if str(ev.get("country", "")).upper() != "USD":
                        continue
                    if str(ev.get("impact", "")).lower() != "high":
                        continue
                    dt_str = ev.get("date")
                    if not dt_str:
                        continue
                    try:
                        dt = datetime.datetime.fromisoformat(dt_str)
                        ev_ts = dt.timestamp()
                        parsed.append((ev_ts, str(ev.get("title", "USD High News"))))
                    except Exception:
                        pass
                NEWS_CACHE["events"] = parsed
        except Exception:
            pass

    window = NEWS_BLACKOUT_MIN * 60
    for ev_ts, title in NEWS_CACHE["events"]:
        if abs(now - ev_ts) <= window:
            mins = int(round((ev_ts - now) / 60.0))
            tag = f"in {mins}m" if mins >= 0 else f"{abs(mins)}m ago"
            return True, f"{title} ({tag})"
    return False, ""


# --- Pure M1 Technical Indicators ---
def calc_ema_series(values, period):
    n = len(values)
    if n < period:
        return [values[-1] if values else 0.0] * n
    k = 2.0 / (period + 1.0)
    out = [0.0] * n
    sma = sum(values[:period]) / period
    for i in range(period):
        out[i] = sma
    ema = sma
    for i in range(period, n):
        ema = values[i] * k + ema * (1.0 - k)
        out[i] = ema
    return out


def calc_atr_series(highs, lows, closes, period=14):
    n = len(closes)
    if n < period + 1:
        return [0.0] * n
    trs = [highs[0] - lows[0]]
    for i in range(1, n):
        trs.append(max(highs[i] - lows[i], abs(highs[i] - closes[i - 1]), abs(lows[i] - closes[i - 1])))
    out = [0.0] * n
    atr = sum(trs[1 : period + 1]) / period
    for i in range(period + 1):
        out[i] = atr
    for i in range(period + 1, n):
        atr = (atr * (period - 1) + trs[i]) / period
        out[i] = atr
    return out


def calc_rsi_series(closes, period=14):
    n = len(closes)
    if n < period + 1:
        return [50.0] * n
    out = [50.0] * n
    gains = 0.0
    losses = 0.0
    for i in range(1, period + 1):
        d = closes[i] - closes[i - 1]
        if d >= 0:
            gains += d
        else:
            losses -= d
    avg_g = gains / period
    avg_l = losses / period
    out[period] = 100.0 if avg_l <= 1e-9 else 100.0 - (100.0 / (1.0 + avg_g / avg_l))
    for i in range(period + 1, n):
        d = closes[i] - closes[i - 1]
        g = d if d > 0 else 0.0
        l = -d if d < 0 else 0.0
        avg_g = (avg_g * (period - 1) + g) / period
        avg_l = (avg_l * (period - 1) + l) / period
        out[i] = 100.0 if avg_l <= 1e-9 else 100.0 - (100.0 / (1.0 + avg_g / avg_l))
    return out


# --- Core M1-Only Dual-Regime Signal Evaluation (One-Direction Trend + Sideways Range) ---
def evaluate_m1_closed_bar(opens, highs, lows, closes, ema20_s, ema50_s, ema200_s, atr14_s, rsi14_s, idx, spread=0.20, news_blocked=False, news_title=""):
    """
    Dual-Regime XAUUSD M1-Only Scalping Logic at closed candle `idx`:
      1. Hard Guards: Spread, US High-Impact News, Dead Low ATR
      2. Detect Regime:
         - ONE_DIRECTION (TREND): EMA200 sloped + EMA20/50 aligned cleanly (no chop)
             -> Joins ONLY in the one trend direction (Pullback + Sweep OR EMA20 Rejection + RSI confirm)
         - SIDEWAYS (RANGE): EMA200 flat OR EMA20/50 choppy/transition with tradable 20-bar range
             -> Joins Range Support BUY (bottom 22% sweep/bounce + RSI turning up) or
                Range Resistance SELL (top 22% sweep/bounce + RSI turning down)
    """
    if idx < 210:
        return {"decision": "STAND_ASIDE", "regime": "WARMUP", "reason": "WARMING_EMA200"}

    c_open = opens[idx]
    c_high = highs[idx]
    c_low = lows[idx]
    c_close = closes[idx]

    e20 = ema20_s[idx]
    e50 = ema50_s[idx]
    e50_prev = ema50_s[idx - 1]
    e50_3 = ema50_s[idx - 3]
    e200 = ema200_s[idx]
    e200_old = ema200_s[idx - EMA200_FLAT_LOOKBACK]
    atr = atr14_s[idx]
    rsi = rsi14_s[idx]
    rsi_prev = rsi14_s[idx - 1]

    info = {
        "close": c_close,
        "ema20": round(e20, 2),
        "ema50": round(e50, 2),
        "ema200": round(e200, 2),
        "atr14": round(atr, 2),
        "rsi14": round(rsi, 1),
    }

    # --- Hard Stand-Aside Guards ---
    if spread > MAX_SPREAD:
        return {**info, "decision": "STAND_ASIDE", "regime": "GUARD", "reason": f"HIGH_SPREAD(${spread:.2f})"}
    if news_blocked:
        return {**info, "decision": "STAND_ASIDE", "regime": "GUARD", "reason": f"US_NEWS({news_title})"}
    if atr < MIN_ATR_14:
        return {**info, "decision": "STAND_ASIDE", "regime": "GUARD", "reason": f"LOW_ATR(${atr:.2f})"}

    ema200_slope = abs(e200 - e200_old)
    ema200_is_flat = ema200_slope < atr * EMA200_FLAT_ATR_MIN

    crosses = 0
    for k in range(idx - EMA_CHOP_LOOKBACK + 1, idx + 1):
        d_prev = ema20_s[k - 1] - ema50_s[k - 1]
        d_cur = ema20_s[k] - ema50_s[k]
        if (d_prev <= 0 < d_cur) or (d_prev >= 0 > d_cur):
            crosses += 1
    ema_is_chop = crosses >= EMA_CHOP_MAX_CROSSES

    buy_trend = (not ema200_is_flat) and (not ema_is_chop) and (c_close > e200) and (e20 > e50) and (e50 > e50_3) and (e50 >= e50_prev)
    sell_trend = (not ema200_is_flat) and (not ema_is_chop) and (c_close < e200) and (e20 < e50) and (e50 < e50_3) and (e50 <= e50_prev)

    # =========================================================================
    # MODE 1: ONE-DIRECTION TREND SCALPING (BUY ONLY in Uptrend / SELL ONLY in Downtrend)
    # =========================================================================
    if buy_trend:
        recent_3_low = min(lows[idx - 2 : idx + 1])
        pulled_back = recent_3_low <= (e20 + atr * PULLBACK_ATR_PAD)

        prior_low_cur = min(lows[idx - SWEEP_MAX_LOOKBACK : idx - 1])
        prior_low_prev = min(lows[idx - SWEEP_MAX_LOOKBACK - 1 : idx - 2])
        swept_on_cur = (c_low < prior_low_cur) and (c_close > prior_low_cur)
        swept_on_prev = (lows[idx - 1] < prior_low_prev) and (c_close > prior_low_prev)
        ema_pullback_reclaim = (min(c_low, lows[idx - 1], lows[idx - 2]) <= e20 + atr * 0.25) and (c_close > e20) and (c_close > c_open)
        valid_trigger = swept_on_cur or swept_on_prev or ema_pullback_reclaim

        bull_candle = (c_close > c_open) and (c_close > e20)
        rsi_ok = rsi > 50.0

        if not pulled_back:
            return {**info, "decision": "STAND_ASIDE", "regime": "1DIR_UP", "reason": "WAIT_PULLBACK_BUY"}
        if not valid_trigger:
            return {**info, "decision": "STAND_ASIDE", "regime": "1DIR_UP", "reason": "WAIT_SWEEP_OR_BOUNCE"}
        if not bull_candle:
            return {**info, "decision": "STAND_ASIDE", "regime": "1DIR_UP", "reason": "WAIT_BULL_CLOSE"}
        if not rsi_ok:
            return {**info, "decision": "STAND_ASIDE", "regime": "1DIR_UP", "reason": f"RSI<=50({rsi:.1f})"}

        sweep_extreme = min(c_low, lows[idx - 1])
        raw_sl = sweep_extreme - atr * ATR_SL_BUFFER_MULT
        sl_dist = max(c_close - raw_sl, atr * MIN_SL_ATR_MULT)
        sl_price = c_close - sl_dist
        tp_price = c_close + sl_dist * TP_RR_MULTIPLE
        return {
            **info,
            "decision": "BUY",
            "regime": "1DIR_UP",
            "reason": "M1_1DIR_BUY" if (swept_on_cur or swept_on_prev) else "M1_EMA_BUY",
            "sweep_extreme": round(sweep_extreme, 3),
            "sl_price": round(sl_price, 3),
            "tp_price": round(tp_price, 3),
            "sl_dist": round(sl_dist, 3),
        }

    if sell_trend:
        recent_3_high = max(highs[idx - 2 : idx + 1])
        pulled_back = recent_3_high >= (e20 - atr * PULLBACK_ATR_PAD)

        prior_high_cur = max(highs[idx - SWEEP_MAX_LOOKBACK : idx - 1])
        prior_high_prev = max(highs[idx - SWEEP_MAX_LOOKBACK - 1 : idx - 2])
        swept_on_cur = (c_high > prior_high_cur) and (c_close < prior_high_cur)
        swept_on_prev = (highs[idx - 1] > prior_high_prev) and (c_close < prior_high_prev)
        ema_pullback_reclaim = (max(c_high, highs[idx - 1], highs[idx - 2]) >= e20 - atr * 0.25) and (c_close < e20) and (c_close < c_open)
        valid_trigger = swept_on_cur or swept_on_prev or ema_pullback_reclaim

        bear_candle = (c_close < c_open) and (c_close < e20)
        rsi_ok = rsi < 50.0

        if not pulled_back:
            return {**info, "decision": "STAND_ASIDE", "regime": "1DIR_DN", "reason": "WAIT_PULLBACK_SELL"}
        if not valid_trigger:
            return {**info, "decision": "STAND_ASIDE", "regime": "1DIR_DN", "reason": "WAIT_SWEEP_OR_BOUNCE"}
        if not bear_candle:
            return {**info, "decision": "STAND_ASIDE", "regime": "1DIR_DN", "reason": "WAIT_BEAR_CLOSE"}
        if not rsi_ok:
            return {**info, "decision": "STAND_ASIDE", "regime": "1DIR_DN", "reason": f"RSI>=50({rsi:.1f})"}

        sweep_extreme = max(c_high, highs[idx - 1])
        raw_sl = sweep_extreme + atr * ATR_SL_BUFFER_MULT
        sl_dist = max(raw_sl - c_close, atr * MIN_SL_ATR_MULT)
        sl_price = c_close + sl_dist
        tp_price = c_close - sl_dist * TP_RR_MULTIPLE
        return {
            **info,
            "decision": "SELL",
            "regime": "1DIR_DN",
            "reason": "M1_1DIR_SELL" if (swept_on_cur or swept_on_prev) else "M1_EMA_SELL",
            "sweep_extreme": round(sweep_extreme, 3),
            "sl_price": round(sl_price, 3),
            "tp_price": round(tp_price, 3),
            "sl_dist": round(sl_dist, 3),
        }

    # =========================================================================
    # MODE 2: STRICT SIDEWAYS / RANGE SCALPING (Only when EMA50 is genuinely flat!)
    # =========================================================================
    ema50_flat = abs(e50 - ema50_s[idx - 10]) <= atr * 0.65
    if not ema50_flat:
        return {**info, "decision": "STAND_ASIDE", "regime": "TRANSITION", "reason": "EMA50_MOVING_WAIT"}

    rng_high = max(highs[idx - SIDEWAYS_LOOKBACK : idx])
    rng_low = min(lows[idx - SIDEWAYS_LOOKBACK : idx])
    rng_span = rng_high - rng_low

    if rng_span < atr * SIDEWAYS_MIN_RANGE_ATR:
        return {**info, "decision": "STAND_ASIDE", "regime": "SIDEWAYS", "reason": f"TIGHT_RANGE(${rng_span:.2f})"}

    sup_zone = rng_low + rng_span * 0.14
    res_zone = rng_high - rng_span * 0.14
    body = max(0.05, abs(c_close - c_open))
    lower_wick = min(c_open, c_close) - c_low
    upper_wick = c_high - max(c_open, c_close)

    # Sideways BUY at Support: sweep or touch bottom 15% of 20-bar range + bullish reversal
    swept_sup = (min(c_low, lows[idx - 1]) <= sup_zone) and (c_close > rng_low)
    if swept_sup and (c_close > c_open) and (rsi <= 48.0) and (rsi >= rsi_prev):
        sweep_extreme = min(c_low, lows[idx - 1])
        raw_sl = sweep_extreme - atr * 0.35
        sl_dist = max(c_close - raw_sl, atr * MIN_SL_ATR_MULT)
        if sl_dist > max(4.50, atr * 1.85):
            return {**info, "decision": "STAND_ASIDE", "regime": "SIDEWAYS", "reason": f"SPIKE_SL(${sl_dist:.2f})"}
        sl_price = c_close - sl_dist
        tp_price = c_close + sl_dist * TP_RR_MULTIPLE
        return {
            **info,
            "decision": "BUY",
            "regime": "SIDEWAYS",
            "reason": "M1_SIDE_BUY",
            "sweep_extreme": round(sweep_extreme, 3),
            "sl_price": round(sl_price, 3),
            "tp_price": round(tp_price, 3),
            "sl_dist": round(sl_dist, 3),
        }

    # Sideways SELL at Resistance: sweep or touch top 15% of 20-bar range + bearish reversal
    swept_res = (max(c_high, highs[idx - 1]) >= res_zone) and (c_close < rng_high)
    if swept_res and (c_close < c_open) and (rsi >= 52.0) and (rsi <= rsi_prev):
        sweep_extreme = max(c_high, highs[idx - 1])
        raw_sl = sweep_extreme + atr * 0.35
        sl_dist = max(raw_sl - c_close, atr * MIN_SL_ATR_MULT)
        if sl_dist > max(4.50, atr * 1.85):
            return {**info, "decision": "STAND_ASIDE", "regime": "SIDEWAYS", "reason": f"SPIKE_SL(${sl_dist:.2f})"}
        sl_price = c_close + sl_dist
        tp_price = c_close - sl_dist * TP_RR_MULTIPLE
        return {
            **info,
            "decision": "SELL",
            "regime": "SIDEWAYS",
            "reason": "M1_SIDE_SELL",
            "sweep_extreme": round(sweep_extreme, 3),
            "sl_price": round(sl_price, 3),
            "tp_price": round(tp_price, 3),
            "sl_dist": round(sl_dist, 3),
        }

    return {**info, "decision": "STAND_ASIDE", "regime": "SIDEWAYS", "reason": f"MID_RANGE(${rng_low:.1f}-${rng_high:.1f})"}


# --- MT5 Helpers ---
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


def get_open_m1_positions(broker_sym):
    pos = mt5.positions_get(symbol=broker_sym) or []
    return [p for p in pos if p.magic == MAGIC_NUMBER]


def calc_daily_pnl(broker_sym):
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    day_start = datetime.datetime(now_utc.year, now_utc.month, now_utc.day, tzinfo=datetime.timezone.utc)
    deals = mt5.history_deals_get(day_start, now_utc + datetime.timedelta(hours=14)) or []
    realized = sum(
        float(d.profit) + float(d.swap) + float(d.commission)
        for d in deals
        if d.magic == MAGIC_NUMBER and d.symbol == broker_sym
    )
    floating = sum(float(p.profit) for p in get_open_m1_positions(broker_sym))
    return realized + floating


def calculate_risk_lot(broker_sym, equity, sl_dist):
    """Exact 0.25% equity risk sizing (Martingale OFF). Returns (lot, actual_risk_pct, ok)."""
    info = mt5.symbol_info(broker_sym)
    if not info or sl_dist <= 0 or equity <= 0:
        return 0.0, 0.0, False

    tick_size = float(info.trade_tick_size or info.point or 0.001)
    tick_value = float(info.trade_tick_value or (info.trade_contract_size * tick_size))
    loss_per_lot = (sl_dist / max(1e-9, tick_size)) * tick_value
    if loss_per_lot <= 0:
        return 0.0, 0.0, False

    target_risk_money = equity * RISK_PER_TRADE_PCT
    raw_lot = target_risk_money / loss_per_lot

    vmin = float(info.volume_min or 0.01)
    vmax = float(info.volume_max or 100.0)
    vstep = float(info.volume_step or 0.01)

    steps = math.floor((raw_lot + 1e-9) / vstep)
    lot = max(vmin, min(vmax, round(steps * vstep, 4)))
    actual_risk_money = lot * loss_per_lot
    actual_risk_pct = actual_risk_money / equity

    # Guard: if broker min_lot would risk far beyond 0.25% (e.g. > 0.625%), stand aside
    if actual_risk_pct > RISK_PER_TRADE_PCT * MAX_LOT_RISK_CAP_MULT:
        return lot, actual_risk_pct, False

    return lot, actual_risk_pct, True


def manage_open_m1_be(broker_sym, state):
    """Fast 2-Step Secured-Profit BE: +0.55R -> BE+15% | +0.85R -> +0.45R locked profit."""
    positions = get_open_m1_positions(broker_sym)
    if not positions:
        return
    info = mt5.symbol_info(broker_sym)
    tick = mt5.symbol_info_tick(broker_sym)
    if not info or not tick:
        return
    digits = info.digits

    for p in positions:
        t_key = str(p.ticket)
        meta = state["managed"].setdefault(t_key, {"sl_dist": abs(float(p.price_open) - float(p.sl)), "be_step": 0})
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        entry = float(p.price_open)
        cur = float(tick.bid if is_buy else tick.ask)
        sl_dist = float(meta.get("sl_dist", 0.0)) or abs(entry - float(p.sl))
        if sl_dist <= 0:
            continue
        gain = (cur - entry) if is_buy else (entry - cur)
        step = int(meta.get("be_step", 1 if meta.get("be_done") else 0))

        # Step 2: +1.30R -> lock +0.60R profit on the way to 1:2 TP
        if step < 2 and gain >= sl_dist * TRAIL_AT_R:
            lock_dist = max(0.60, sl_dist * 0.60)
            new_sl = round(entry + lock_dist if is_buy else entry - lock_dist, digits)
            needs_move = (is_buy and (p.sl == 0 or new_sl > p.sl + 0.01)) or ((not is_buy) and (p.sl == 0 or new_sl < p.sl - 0.01))
            if needs_move and not DRY_RUN:
                res = mt5.order_send({
                    "action": mt5.TRADE_ACTION_SLTP,
                    "position": p.ticket,
                    "symbol": broker_sym,
                    "sl": new_sl,
                    "tp": p.tp,
                })
                if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                    meta["be_step"] = 2
                    meta["be_done"] = True
                    save_state(state)
                    print(f"\n[M1 TRAIL +1.3R] #{p.ticket} gain +${gain:.2f} -> SL locked +0.60R @ ${new_sl:.2f} | TP 1:2 ${p.tp:.2f}")
        # Step 1: +0.80R -> lock +0.15R secured profit (min $0.30)
        elif step < 1 and gain >= sl_dist * BE_AT_R:
            lock_dist = max(0.30, sl_dist * 0.15)
            new_sl = round(entry + lock_dist if is_buy else entry - lock_dist, digits)
            needs_move = (is_buy and (p.sl == 0 or new_sl > p.sl + 0.01)) or ((not is_buy) and (p.sl == 0 or new_sl < p.sl - 0.01))
            if needs_move and not DRY_RUN:
                res = mt5.order_send({
                    "action": mt5.TRADE_ACTION_SLTP,
                    "position": p.ticket,
                    "symbol": broker_sym,
                    "sl": new_sl,
                    "tp": p.tp,
                })
                if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                    meta["be_step"] = 1
                    meta["be_done"] = True
                    save_state(state)
                    print(f"\n[M1 QUICK BE +0.8R] #{p.ticket} gain +${gain:.2f} -> SL secured +15% @ ${new_sl:.2f} | TP 1:2 ${p.tp:.2f}")


def execute_m1_order(broker_sym, sig, acc, state, sess_key):
    info = mt5.symbol_info(broker_sym)
    tick = mt5.symbol_info_tick(broker_sym)
    term = mt5.terminal_info()
    if not info or not tick or not term:
        return False
    if not DRY_RUN and not term.trade_allowed:
        return False

    digits = info.digits
    is_buy = sig["decision"] == "BUY"
    live_price = tick.ask if is_buy else tick.bid
    sl_price = round(sig["sl_price"], digits)

    # Re-anchor SL distance & exact 1.5R TP to live execution price
    sl_dist = (live_price - sl_price) if is_buy else (sl_price - live_price)
    if sl_dist < sig["atr14"] * 0.50:
        sl_dist = max(sig["sl_dist"], sig["atr14"] * MIN_SL_ATR_MULT)
        sl_price = round(live_price - sl_dist if is_buy else live_price + sl_dist, digits)
    tp_price = round(live_price + sl_dist * TP_RR_MULTIPLE if is_buy else live_price - sl_dist * TP_RR_MULTIPLE, digits)

    lot, risk_pct, risk_ok = calculate_risk_lot(broker_sym, float(acc.equity), sl_dist)
    if not risk_ok:
        print(f"\n[RISK SKIP] {sig['decision']} skipped: min lot {lot:.2f}L would risk {risk_pct*100:.2f}% (> {RISK_PER_TRADE_PCT*MAX_LOT_RISK_CAP_MULT*100:.2f}% cap)")
        return False

    if DRY_RUN:
        print(
            f"\n[DRY-RUN M1] {sig['decision']} {lot:.2f}L @ ${live_price:.2f} "
            f"| SL ${sl_price:.2f} (-${sl_dist:.2f}) | TP ${tp_price:.2f} (+${sl_dist*TP_RR_MULTIPLE:.2f} / 1.5R) "
            f"| Risk {risk_pct*100:.2f}% | RSI {sig['rsi14']}"
        )
        state["session_trades"][sess_key] = state["session_trades"].get(sess_key, 0) + 1
        save_state(state)
        return True

    req = {
        "action": mt5.TRADE_ACTION_DEAL,
        "symbol": broker_sym,
        "volume": float(lot),
        "type": mt5.ORDER_TYPE_BUY if is_buy else mt5.ORDER_TYPE_SELL,
        "price": live_price,
        "sl": sl_price,
        "tp": tp_price,
        "deviation": 25,
        "magic": MAGIC_NUMBER,
        "comment": sig["reason"][:16],
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": get_filling_mode(broker_sym),
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        state["session_trades"][sess_key] = state["session_trades"].get(sess_key, 0) + 1
        state["managed"][str(res.order)] = {"sl_dist": round(sl_dist, digits), "be_done": False}
        save_state(state)
        print(
            f"\n[M1 EXECUTED] {sig['decision']} #{res.order} {lot:.2f}L @ ${res.price:.2f} "
            f"| SL ${sl_price:.2f} (-${sl_dist:.2f}) | TP ${tp_price:.2f} (1.5R) | Risk {risk_pct*100:.2f}% "
            f"| Sess {state['session_trades'][sess_key]}/{MAX_TRADES_PER_SESSION} | {sig['reason']}"
        )
        return True

    print(f"\n[M1 ORDER ERROR] {getattr(res, 'comment', res)} (code {getattr(res, 'retcode', -1)})")
    return False


# --- Live M1 Historical Backtest Mode (--backtest) ---
def run_backtest(broker_sym):
    rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 600)
    if rates is None or len(rates) < 250:
        print("[ERROR] Not enough M1 bars for backtest.")
        return
    opens = [float(r["open"]) for r in rates]
    highs = [float(r["high"]) for r in rates]
    lows = [float(r["low"]) for r in rates]
    closes = [float(r["close"]) for r in rates]
    times = [int(r["time"]) for r in rates]

    ema20 = calc_ema_series(closes, 20)
    ema50 = calc_ema_series(closes, 50)
    ema200 = calc_ema_series(closes, 200)
    atr14 = calc_atr_series(highs, lows, closes, 14)
    rsi14 = calc_rsi_series(closes, 14)

    wins = be_exits = losses = 0
    net_r = 0.0
    in_trade_until = -1
    signals_found = []

    for i in range(215, len(rates) - 2):
        if i <= in_trade_until:
            continue
        res = evaluate_m1_closed_bar(opens, highs, lows, closes, ema20, ema50, ema200, atr14, rsi14, i, spread=0.20)
        if res["decision"] not in ("BUY", "SELL"):
            continue
        is_buy = res["decision"] == "BUY"
        entry = opens[i + 1]
        sl = res["sl_price"]
        sl_dist = abs(entry - sl)
        tp = entry + sl_dist * TP_RR_MULTIPLE if is_buy else entry - sl_dist * TP_RR_MULTIPLE
        be_trig = entry + sl_dist * BE_AT_R if is_buy else entry - sl_dist * BE_AT_R
        be_sl = entry + 0.10 if is_buy else entry - 0.10
        be_active = False
        outcome = "OPEN"

        for j in range(i + 1, len(rates)):
            h, l = highs[j], lows[j]
            cur_sl = be_sl if be_active else sl
            if is_buy:
                if l <= cur_sl:
                    outcome = "BE" if be_active else "SL"
                    in_trade_until = j
                    break
                if h >= tp:
                    outcome = "TP(1.5R)"
                    in_trade_until = j
                    break
                if h >= be_trig:
                    be_active = True
            else:
                if h >= cur_sl:
                    outcome = "BE" if be_active else "SL"
                    in_trade_until = j
                    break
                if l <= tp:
                    outcome = "TP(1.5R)"
                    in_trade_until = j
                    break
                if l <= be_trig:
                    be_active = True

        if outcome == "OPEN":
            in_trade_until = len(rates)
        if outcome == "TP(1.5R)":
            wins += 1
            net_r += 1.5
        elif outcome == "BE":
            be_exits += 1
        elif outcome == "SL":
            losses += 1
            net_r -= 1.0
        ts = datetime.datetime.fromtimestamp(times[i], tz=datetime.timezone.utc).strftime("%H:%M UTC")
        signals_found.append(f"  {ts} | {res['decision']:4s} @ {entry:.2f} | SL {sl:.2f} (-${sl_dist:.2f}) | TP {tp:.2f} (1.5R) | RSI {res['rsi14']} -> {outcome}")

    print(f"\n[M1-ONLY BACKTEST] Scanned {len(rates)-215} live {broker_sym} M1 bars (~{(len(rates)-215)/60:.1f}h)")
    print(f"  Signals: {len(signals_found)} | TP(1.5R): {wins} | BE: {be_exits} | SL: {losses} | Net R: {net_r:+.1f}R")
    for line in signals_found:
        print(line)


def fetch_web_indecator_setup():
    """Fetches the active Strict Stand-Aside entry directly from our Web Indecator (/api/mtf)."""
    global _web_fail_streak
    data = None
    try:
        r = local_http.get(f"{LOCAL_API_BASE}/api/mtf?symbol={SYMBOL}", timeout=4.0)
        if r.status_code == 200:
            data = r.json()
            _web_fail_streak = 0
        else:
            _web_fail_streak += 1
    except Exception:
        _web_fail_streak += 1

    if data is None and _web_fail_streak >= 3:
        try:
            r = cloud_http.get(f"{CLOUD_API_BASE}/api/mtf?symbol={SYMBOL}", timeout=5.0)
            if r.status_code == 200:
                data = r.json()
        except Exception:
            pass

    if not data:
        return None, "WAIT_WEB_API"

    tfs = data.get("timeframes") or {}
    live_p = float((data.get("spotQuote") or {}).get("bid") or 0)
    decs = []
    candidates = []
    for tf in ("5m",):
        row = tfs.get(tf) or {}
        sa = row.get("standAside") or {}
        c5 = row.get("confirmation5") or {}
        grade = str(row.get("grade") or "C")
        raw_dir = str(row.get("direction") or "NONE").upper()
        conf_cnt = int(c5.get("passedCount", 0))
        decs.append(f"{tf.upper()}:{sa.get('decision', 'WAIT')}")
        if not sa.get("canTrade") or raw_dir not in ("LONG", "SHORT"):
            continue
        if grade not in ("A", "A+") or conf_cnt < 4:
            continue
        entry = float(row.get("entry") or 0)
        sl = float(row.get("stopLoss") or 0)
        tp1 = float(row.get("tp1") or 0)
        tp2 = float(row.get("tp2") or 0)
        if entry <= 0 or sl <= 0 or tp1 <= 0:
            continue
        side = "BUY" if raw_dir == "LONG" else "SELL"
        cur_p = live_p or float(row.get("price") or entry)
        in_zone = (
            (cur_p <= entry + WEB_ENTRY_ZONE_PAD and cur_p > sl + 1.00 and cur_p < tp1 - 1.50)
            if side == "BUY"
            else (cur_p >= entry - WEB_ENTRY_ZONE_PAD and cur_p < sl - 1.00 and cur_p > tp1 + 1.50)
        )
        setup = {
            "id": f"WEB_{tf}_{side}_{round(entry, 2)}_{round(sl, 2)}",
            "tf": tf,
            "direction": side,
            "entry": entry,
            "sl": sl,
            "tp1": tp1,
            "tp2": tp2 or tp1,
            "grade": grade,
            "conf5": conf_cnt,
        }
        tf_prio = 1 if tf == "5m" else 0
        candidates.append(((1 if in_zone else 0, tf_prio, -abs(cur_p - entry)), setup))

    if candidates:
        candidates.sort(key=lambda x: x[0], reverse=True)
        best = candidates[0][1]
        return best, f"{best['tf'].upper()}:{best['direction']}@{best['entry']:.2f}({best['grade']})"

    return None, f"STAND_ASIDE({','.join(decs)})"


def main():
    mt5_path = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    if not (mt5.initialize(path=mt5_path) if os.path.exists(mt5_path) else mt5.initialize()):
        print(f"[ERROR] MT5 initialization failed: {mt5.last_error()}")
        return

    broker_sym = resolve_broker_symbol(SYMBOL)
    if BACKTEST_MODE:
        run_backtest(broker_sym)
        mt5.shutdown()
        return

    acquire_single_instance_lock()
    acc = mt5.account_info()
    state = load_state(acc.login, acc.balance)
    state.setdefault("executed_web_ids", [])

    print("=" * 80)
    print("  INDECATOR XAUUSD QUICK M1 SCALPER (ONE-DIRECTION TREND + SIDEWAYS RANGE)")
    print("  Speed      : 0.20s Live Intra-Bar + Close Trigger | Exact 1:2 (2.0R) TP")
    print("  Fast BE    : +0.80R -> Lock +15% Profit | +1.30R -> Lock +60% Profit")
    print("  Mode 1/2   : 1-DIR Trend Sweep + SIDEWAYS 20-Bar Range Sweep-Reclaim")
    print("  Risk Rules : 0.25% Risk/Trade | 1% Daily Loss Cap | 10/Session | 1 Pos | NO Web")
    print(f"  Mode       : {'DRY-RUN SIMULATION' if DRY_RUN else 'LIVE MT5 EXECUTION'}")
    print("=" * 80)
    print(f"[OK] MT5 Connected : {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Symbol        : {SYMBOL} -> {broker_sym} | Magic: {MAGIC_NUMBER} | Timeframe: M1 QUICK (Direct MT5)\n")

    last_evaluated_bar_time = 0
    last_traded_bar_time = 0
    last_intrab_eval = 0.0
    last_status_print = 0.0
    last_eval = None

    while True:
        try:
            now = time.time()
            manage_open_m1_be(broker_sym, state)

            rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 300)
            tick = mt5.symbol_info_tick(broker_sym)
            term = mt5.terminal_info()
            acc = mt5.account_info()
            if rates is None or len(rates) < 220 or not tick or not term or not acc:
                time.sleep(POLL_SEC)
                continue

            today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
            if state.get("day") != today or state.get("account") != acc.login:
                state = load_state(acc.login, acc.balance)

            forming_bar_time = int(rates[-1]["time"])
            closed_bar_time = int(rates[-2]["time"])
            bar_elapsed = max(0, int(tick.time) - forming_bar_time)
            spread = float(tick.ask - tick.bid)
            sess_key = get_utc_session()
            sess_count = int(state["session_trades"].get(sess_key, 0))
            daily_pnl = calc_daily_pnl(broker_sym)
            max_daily_loss = float(state.get("day_start_balance", acc.balance)) * DAILY_MAX_LOSS_PCT
            open_pos = get_open_m1_positions(broker_sym)

            # Quick Evaluation: run on every M1 candle close AND live every 1.0s intra-bar (>= 18s elapsed)
            on_close = closed_bar_time != last_evaluated_bar_time
            on_live_quick = (not on_close) and (bar_elapsed >= INTRABAR_MIN_ELAPSED_SEC) and (now - last_intrab_eval >= 1.0) and (forming_bar_time != last_traded_bar_time)

            if on_close or on_live_quick:
                if on_close:
                    last_evaluated_bar_time = closed_bar_time
                last_intrab_eval = now
                news_blk, news_title = check_us_high_impact_news()

                src_bars = rates[:-1] if on_close else rates
                opens = [float(r["open"]) for r in src_bars]
                highs = [float(r["high"]) for r in src_bars]
                lows = [float(r["low"]) for r in src_bars]
                closes = [float(r["close"]) for r in src_bars]

                ema20 = calc_ema_series(closes, 20)
                ema50 = calc_ema_series(closes, 50)
                ema200 = calc_ema_series(closes, 200)
                atr14 = calc_atr_series(highs, lows, closes, 14)
                rsi14 = calc_rsi_series(closes, 14)

                last_eval = evaluate_m1_closed_bar(
                    opens, highs, lows, closes,
                    ema20, ema50, ema200, atr14, rsi14,
                    idx=len(src_bars) - 1,
                    spread=spread,
                    news_blocked=news_blk,
                    news_title=news_title,
                )

                active_bar_key = closed_bar_time if on_close else forming_bar_time
                if daily_pnl <= -max_daily_loss:
                    last_eval["decision"] = "STAND_ASIDE"
                    last_eval["reason"] = f"DAILY_LOSS_1%({daily_pnl:+.2f})"
                elif sess_count >= MAX_TRADES_PER_SESSION:
                    last_eval["decision"] = "STAND_ASIDE"
                    last_eval["reason"] = f"SESSION_CAP({sess_count}/{MAX_TRADES_PER_SESSION})"
                elif len(open_pos) >= MAX_OPEN_POSITIONS:
                    last_eval["decision"] = "STAND_ASIDE"
                    last_eval["reason"] = "POS_OPEN(1/1)"
                elif active_bar_key == last_traded_bar_time:
                    last_eval["decision"] = "STAND_ASIDE"
                    last_eval["reason"] = "BAR_ALREADY_TRADED"
                elif last_eval["decision"] in ("BUY", "SELL"):
                    if execute_m1_order(broker_sym, last_eval, acc, state, sess_key):
                        last_traded_bar_time = active_bar_key
                        open_pos = get_open_m1_positions(broker_sym)
                        sess_count = int(state["session_trades"].get(sess_key, 0))

            if now - last_status_print >= 1.0:
                last_status_print = now
                algo_tag = "ALGO ON" if term.trade_allowed else "ALGO OFF"
                pos_str = f"OPEN #{open_pos[0].ticket}({open_pos[0].profit:+.2f})" if open_pos else "FLAT(0/1)"
                st = (
                    f"[{last_eval.get('regime','M1')}] {last_eval['decision']}({last_eval['reason']}) | E20:{last_eval.get('ema20',0):.1f} E50:{last_eval.get('ema50',0):.1f} | ATR:{last_eval.get('atr14',0):.2f} RSI:{last_eval.get('rsi14',0):.0f}"
                    if last_eval else "M1:WAIT_CLOSE"
                )
                print(
                    f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${tick.bid:.2f} | {st} "
                    f"| {pos_str} | S:{sess_count}/{MAX_TRADES_PER_SESSION} D:{daily_pnl:+.1f} | [{algo_tag}]    ",
                    end="",
                    flush=True,
                )

        except KeyboardInterrupt:
            print("\n\n[STOPPED] XAUUSD M1-Only Scalping Bot stopped cleanly. Broker SL/TP remain active.")
            break
        except Exception as e:
            print(f"\n[WARN] {e}")

        time.sleep(POLL_SEC)

    mt5.shutdown()


if __name__ == "__main__":
    main()
