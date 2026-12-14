"""
Indecator ICT + Order-Flow Gold Scalper — Dual-Mode Selector (Up to 5 Positions)
=================================================================================
Real-time Exness MT5 M1 ICT (Sweep + MSS/CHoCH + FVG/iFVG/OB + CISD) + Sub-Second Tick Order Flow.
When launched via START_SCALP_001.bat (or `python scalper_001.py`), gives an instant mode menu:

  [1] SAFE SNIPER (Recommended — Max 5 Positions, Pyramid ONLY after previous at BE)
      * Lot: 0.01 | SL: $2.50 (Cut -$1.40 on flip) | TP: $6.00 (1:2.4 R:R)
      * BE: +$1.00 -> locks 50% (+$0.50+) | Trail: +$3.00 -> -$1.20 | Flow-Flip: 70% Lock

  [2] AGGRESSIVE SCALING (Up to 5 Winning Positions — NEVER scales into losers)
      * Lot: 0.01 | SL: $2.80 (Cut -$1.60 on flip) | TP: $6.80 (1:2.4 R:R)
      * BE: +$0.80 -> locks 50% (+$0.40+) | Trail: +$2.00 -> -$0.80 | Flow-Flip: 70% Lock

  [3] CUSTOM (Choose Lot Size, Max Positions 1-10, SL, BE Trigger, BE Lock %, TP)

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
import requests
import MetaTrader5 as mt5
from m1_scalper import calc_ema_series, calc_atr_series, calc_rsi_series, evaluate_m1_closed_bar

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

# --- Global Constants (Web Indecator Entry Engine + Sub-Second 50% BE) ---
LOCAL_API_BASE = os.environ.get("INDECATOR_LOCAL_BASE", "http://127.0.0.1:3000")
CLOUD_API_BASE = os.environ.get("INDECATOR_CLOUD_BASE", "https://indecator-lke5.vercel.app")
WEB_POLL_SEC = 1.50           # Poll our Web Indecator locked entries every 1.5s
WEB_ENTRY_ZONE_PAD = 2.50     # Allow entering within $2.50 of Web Indecator's locked entry price
SYMBOL = "XAUUSD"
MAX_SPREAD = 1.50             # Max $1.50 spread guard (blocks wide news/spike gaps)
MAX_M1_SPIKE_RANGE = 12.00    # Pause new entries if last M1 candle exceeds $12 news spike
MAX_ADAPTIVE_SL = 5.50        # Fallback SL cap if Web SL unavailable
FAST_TRAIL_SEC = 0.10         # 10x/sec ultra-fast 50% Profit-Lock BE management
FLOW_POLL_SEC = 0.20          # 5x/sec live tick order-flow timing (ultra-fast!)
BAR_CACHE_SEC = 2.50          # Cache M1/M5 bars for 2.5s so tick IPC stays <10ms
MAGIC_NUMBER = 992601
DRY_RUN = "--dry-run" in sys.argv

local_http = requests.Session()
local_http.trust_env = False  # Direct 127.0.0.1 bypasses Windows system proxy
cloud_http = requests.Session()
_web_cache = {"ts": 0.0, "fail_streak": 0, "setup": None, "status": "WAIT_API"}

# Post-SL Protection (Stops revenge entries into reversals / chop)
POST_SL_COOLDOWN_SEC = 45     # Wait 45s after 1 SL loss
SAME_DIR_LOCKOUT_SEC = 90     # Block re-entering the SAME losing direction for 90s
STREAK_PAUSE_SEC = 180        # Pause 3 minutes after 2 consecutive SL losses

# Turbo Order-Flow Thresholds (5s micro-burst + 20s CVD alignment on Exness XAUUSDc)
DELTA_5S_IMPULSE = 12.0       # >= +12% / <= -12% net price-weighted tick burst (5s)
DELTA_20S_TREND = 6.0         # >= +6% / <= -6% short CVD alignment (20s)
DELTA_5S_VWAP_FLOW = 10.0     # >= +10% / <= -10% continuation burst (must agree with Δ20s!)
DELTA_20S_VWAP_FLOW = 5.0     # >= +5% / <= -5% 20s CVD must agree (stops noise flips!)
DELTA_5S_ABSORB = 16.0        # >= 16% quick delta flip for liquidity sweep absorption
DELTA_REVERSAL_TIGHTEN = 28.0 # Lock 70% profit if Δ5s flips >= 28% against open trade
DELTA_5S_EARLY_CUT = 18.0     # Cut losing trade early if Δ5s flips >= 18% AND Δ20s >= 8% against us
DELTA_20S_EARLY_CUT = 8.0

PROFILES = {
    "1": {
        "name": "SAFE SNIPER (QUICK 1:2 | UP TO 5 POS / ADD AFTER BE)",
        "lot": 0.01,
        "max_trades": 5,            # Up to 5 total, adding next entry ONLY after open positions are locked at BE!
        "require_be_for_add": True, # Strictly 1 position at risk at any moment
        "min_spacing": 0.40,
        "cooldown": 2,              # Fast 2s re-entry once flat or BE-locked
        "sl_dist": 1.40,            # Tight quick M1 $1.40 SL (-$4.20 @ 0.03L)
        "tp_dist": 2.80,            # Quick M1 $2.80 TP (Exact 1:2 R:R)
        "be_trigger": 0.55,         # At +$0.55 profit -> locks 50% (+$0.28+ guaranteed profit!)
        "be_lock_pct": 0.50,        # Always lock at least 50% of profit once BE triggers
        "trail_trigger": 1.10,      # Above +$1.10, trail max(50% profit, price - $0.45)
        "trail_dist": 0.45,
        "flip_min_gain": 0.75,      # Quick Leave: on strong opposite flow flip >= +$0.75, lock 75% profit
        "flip_lock_pct": 0.75,
    },
    "2": {
        "name": "AGGRESSIVE SCALING (QUICK 1:2 | MAX 10 POSITIONS)",
        "lot": 0.01,
        "max_trades": 10,
        "require_be_for_add": False, # Scales up to 10 positions on M1 waves (blocks scaling into deep losers)
        "min_spacing": 0.35,        # Fast $0.35 spacing between scaled entries
        "cooldown": 3,              # Quick 3s cooldown between entries
        "sl_dist": 1.50,            # Tight quick M1 $1.50 SL
        "tp_dist": 3.00,            # Quick M1 $3.00 TP (Exact 1:2 R:R)
        "be_trigger": 0.50,         # At +$0.50 profit -> locks 50% (+$0.25+ guaranteed profit!)
        "be_lock_pct": 0.50,        # Always lock at least 50% of profit
        "trail_trigger": 1.00,      # Above +$1.00, trail max(50% profit, price - $0.40)
        "trail_dist": 0.40,
        "flip_min_gain": 0.70,      # Quick Leave: on strong opposite flow flip >= +$0.70, lock 75% profit
        "flip_lock_pct": 0.75,
    },
    "4": {
        "name": "QUICK LIMIT SNIPER (BUY/SELL LIMIT | 1:2 QUICK CLOSE | MAX 5 POS)",
        "trailing_stop_mode": True, # Broker-server Trailing BUY LIMIT / SELL LIMIT + Quick 1:2 Close
        "lot": 0.01,
        "max_trades": 5,
        "require_be_for_add": True, # Adds #2..#5 ONLY after open trades are locked at BE
        "min_spacing": 0.30,
        "cooldown": 2,
        "sl_dist": 1.10,            # Tight quick M1 $1.10 SL
        "tp_dist": 2.20,            # Quick-Close $2.20 TP (Exact 1:2 R:R — hits in 30s-2m!)
        "be_trigger": 0.40,         # At +$0.40 profit -> locks 50% (+$0.20+ guaranteed profit!)
        "be_lock_pct": 0.50,
        "trail_trigger": 0.75,      # Above +$0.75, tight trail -$0.30 behind price
        "trail_dist": 0.30,
        "flip_min_gain": 0.50,      # Quick Close lock: on opposite flow flip >= +$0.50, lock 75% profit
        "flip_lock_pct": 0.75,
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
            elif raw_m in ("2", "scale", "scaling", "5", "10"):
                mode_arg = "2"
            elif raw_m in ("4", "stop", "trailing", "trap"):
                mode_arg = "4"
        except Exception:
            pass

    if mode_arg in PROFILES:
        cfg = dict(PROFILES[mode_arg])
    elif not sys.stdin or not sys.stdin.isatty():
        # Non-interactive background default -> Safe Sniper (Mode 1)
        cfg = dict(PROFILES["1"])
    else:
        print("=" * 80)
        print("  INDECATOR ICT + ORDER-FLOW GOLD SCALPER — CHOOSE YOUR MODE")
        print("  Strategy: M1 ICT (Sweep + MSS + FVG/iFVG/OB + CISD) + 0.25s Tick Flow")
        print("=" * 80)
        print("  [1] SAFE SNIPER (Recommended — Up to 5 Positions, 1 at Risk)")
        print("      * Max 5 positions total (adds #2..#5 ONLY after previous trades are locked at BE)")
        print("      * Lot: 0.01 | SL: $1.40 | BE: +$0.55 locks 50% (+$0.28+) | TP: $2.80 (1:2)")
        print("      * Speed: 2s cooldown | $0.40 spacing")
        print("")
        print("  [2] AGGRESSIVE SCALING (Max 10 Positions — M1 One-Direction + Sideways)")
        print("      * Up to 10 same-direction entries ($0.35 spacing, 3s cooldown, 1:2 TP)")
        print("      * Lot: 0.01 | SL: $1.50 | BE: +$0.50 locks 50% (+$0.25+) | TP: $3.00 (1:2)")
        print("")
        print("  [3] CUSTOM (Set Lot Size, Positions 1-10, SL, BE Trigger, BE Lock %, TP)")
        print("")
        print("  [4] QUICK LIMIT SNIPER (BUY LIMIT / SELL LIMIT + QUICK 1:2 CLOSE)")
        print("      * M15+M1 Trend & Heatmap Walls -> Trails tight BUY LIMIT / SELL LIMIT for instant fills")
        print("      * Quick In/Out | Lot: 0.01 | SL: $1.10 / TP: $2.20 (1:2) | BE: +$0.40 locks 50%+")
        print("      * Tight Trail: +$0.75 (-$0.30) | Max 5 Pos (adds #2..#5 after BE)")
        print("=" * 80)
        choice = input("  Select mode [1 / 2 / 3 / 4] (Press Enter for 4): ").strip() or "4"

        if choice == "1":
            cfg = dict(PROFILES["1"])
        elif choice == "2":
            cfg = dict(PROFILES["2"])
        elif choice == "4":
            cfg = dict(PROFILES["4"])
        elif choice == "3":
            cfg = dict(PROFILES["1"])
            print("\n--- Custom Scalping Parameters ---")
            cfg["lot"] = ask_float("Lot Size (e.g. 0.01 or 0.05)", 0.01, 0.01, 5.0)
            cfg["max_trades"] = ask_int("Max Concurrent Positions (1 - 10)", 5, 1, 10)
            be_only = input("  Allow extra entries ONLY after previous trades are locked at BE? [Y/n]: ").strip().lower()
            cfg["require_be_for_add"] = (be_only != "n") if cfg["max_trades"] > 1 else True
            cfg["sl_dist"] = ask_float("Hard Stop Loss in $ (e.g. 2.5)", 2.50, 1.50, 10.0)
            cfg["tp_dist"] = ask_float("Take Profit in $ (1:2.2 recommended)", round(cfg["sl_dist"] * 2.2, 2), 2.50, 50.0)
            cfg["be_trigger"] = ask_float("Auto-BE Trigger in $ profit (e.g. 1.0 -> locks $0.50)", 1.00, 0.30, 10.0)
            lock_pct_num = ask_float("Profit % to lock on BE (e.g. 50 = 50% of profit)", 50.0, 20.0, 85.0)
            cfg["be_lock_pct"] = round(lock_pct_num / 100.0, 2)
            cfg["early_cut_loss"] = round(cfg["sl_dist"] * 0.65, 2)
            cfg["trail_trigger"] = max(cfg["be_trigger"] + 1.50, round(cfg["sl_dist"] * 1.40, 2))
            cfg["trail_dist"] = max(1.00, round(cfg["sl_dist"] * 0.50, 2))
            cfg["flip_min_gain"] = max(cfg["be_trigger"] + 0.20, 2.00)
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


def calc_rsi(vals, period=14):
    if len(vals) < period + 1:
        return 50.0
    gains = 0.0
    losses = 0.0
    for i in range(1, period + 1):
        d = vals[i] - vals[i - 1]
        if d >= 0:
            gains += d
        else:
            losses -= d
    avg_g = gains / period
    avg_l = losses / period
    for i in range(period + 1, len(vals)):
        d = vals[i] - vals[i - 1]
        g = d if d > 0 else 0.0
        l = -d if d < 0 else 0.0
        avg_g = (avg_g * (period - 1) + g) / period
        avg_l = (avg_l * (period - 1) + l) / period
    if avg_l <= 1e-9:
        return 100.0
    rs = avg_g / avg_l
    return 100.0 - (100.0 / (1.0 + rs))


_bar_cache = {
    "ts": 0.0, "m1": None, "m5": None, "vwap": 0.0, "htf_bias": "NEUTRAL",
    "m1_bias": "NEUTRAL", "m1_ema9": 0.0, "m1_rsi": 50.0, "atr_m1": 2.5,
    "last_m1_range": 0.0, "swing_high": 0.0, "swing_low": 0.0, "ict": None,
}


def detect_m1_ict_structures(m1_rates, atr_m1):
    """
    Real-Time M1 ICT Structure Detector (cached every 2.5s so live tick analysis stays <2ms):
      - Active Bull/Bear FVG (Fair Value Gaps) & iFVG (Inversion FVGs)
      - Unmitigated Bull/Bear Order Blocks (OB) backed by Displacement candles
      - Fractal Swing Highs/Lows, Recent BSL/SSL Liquidity Sweeps, MSS/CHoCH, CISD, & Dealing-Range Equilibrium
    """
    n = len(m1_rates)
    opens = [float(r["open"]) for r in m1_rates]
    highs = [float(r["high"]) for r in m1_rates]
    lows = [float(r["low"]) for r in m1_rates]
    closes = [float(r["close"]) for r in m1_rates]

    min_gap = max(0.20, atr_m1 * 0.08)
    bull_fvgs, bear_fvgs = [], []
    bull_ifvgs, bear_ifvgs = [], []

    # 1. Scan last 28 M1 bars for active FVGs and violated Inversion FVGs (iFVGs)
    start_fvg = max(2, n - 28)
    for i in range(start_fvg, n - 1):
        # Bullish FVG: bar[i].low > bar[i-2].high
        if lows[i] - highs[i - 2] >= min_gap:
            z_lo, z_hi = highs[i - 2], lows[i]
            violated_idx = -1
            for j in range(i + 1, n - 1):
                if closes[j] < z_lo:
                    violated_idx = j
                    break
            if violated_idx == -1:
                bull_fvgs.append((z_lo, z_hi))
            else:
                # Violated Bull FVG becomes Bearish iFVG unless subsequently reclaimed above z_hi
                reclaimed = any(closes[k] > z_hi for k in range(violated_idx + 1, n - 1))
                if not reclaimed:
                    bear_ifvgs.append((z_lo, z_hi))

        # Bearish FVG: bar[i-2].low > bar[i].high
        if lows[i - 2] - highs[i] >= min_gap:
            z_lo, z_hi = highs[i], lows[i - 2]
            violated_idx = -1
            for j in range(i + 1, n - 1):
                if closes[j] > z_hi:
                    violated_idx = j
                    break
            if violated_idx == -1:
                bear_fvgs.append((z_lo, z_hi))
            else:
                # Violated Bear FVG becomes Bullish iFVG unless subsequently broken below z_lo
                reclaimed = any(closes[k] < z_lo for k in range(violated_idx + 1, n - 1))
                if not reclaimed:
                    bull_ifvgs.append((z_lo, z_hi))

    # 2. Scan last 24 M1 bars for unmitigated Displacement Order Blocks (OB)
    bull_obs, bear_obs = [], []
    start_ob = max(1, n - 24)
    for i in range(start_ob, n - 1):
        body = abs(closes[i] - opens[i])
        rng = max(0.05, highs[i] - lows[i])
        is_disp = (body >= max(0.60, atr_m1 * 0.55)) and ((body / rng) >= 0.50)
        if not is_disp:
            continue
        if closes[i] > opens[i] and closes[i - 1] < opens[i - 1]:
            ob_lo, ob_hi = lows[i - 1], highs[i - 1]
            if not any(closes[j] < ob_lo for j in range(i + 1, n - 1)):
                bull_obs.append((ob_lo, ob_hi))
        elif closes[i] < opens[i] and closes[i - 1] > opens[i - 1]:
            ob_lo, ob_hi = lows[i - 1], highs[i - 1]
            if not any(closes[j] > ob_hi for j in range(i + 1, n - 1)):
                bear_obs.append((ob_lo, ob_hi))

    # 3. 3-bar Swing Fractals -> MSS / CHoCH + Recent Liquidity Sweeps (last 8 bars)
    swing_highs, swing_lows = [], []
    for i in range(max(1, n - 36), n - 2):
        if highs[i] >= highs[i - 1] and highs[i] >= highs[i + 1]:
            swing_highs.append((i, highs[i]))
        if lows[i] <= lows[i - 1] and lows[i] <= lows[i + 1]:
            swing_lows.append((i, lows[i]))

    last_closed = closes[-2]
    mss_bias = "NEUTRAL"
    recent_sh = [lvl for idx, lvl in swing_highs if idx <= n - 4]
    recent_sl = [lvl for idx, lvl in swing_lows if idx <= n - 4]
    ref_sh = recent_sh[-1] if recent_sh else max(highs[-14:-2])
    ref_sl = recent_sl[-1] if recent_sl else min(lows[-14:-2])

    # Check if recent 6 closed bars broke structure (MSS/BOS) with displacement
    broke_up = any(closes[k] > ref_sh for k in range(max(0, n - 7), n))
    broke_dn = any(closes[k] < ref_sl for k in range(max(0, n - 7), n))
    if broke_up and not broke_dn:
        mss_bias = "BUY"
    elif broke_dn and not broke_up:
        mss_bias = "SELL"
    elif last_closed > ref_sh:
        mss_bias = "BUY"
    elif last_closed < ref_sl:
        mss_bias = "SELL"

    # Recent SSL / BSL liquidity sweep within last 6 M1 bars
    prior_15_low = min(lows[-18:-3])
    prior_15_high = max(highs[-18:-3])
    recent_ssl_sweep = any(
        (lows[k] <= min(ref_sl, prior_15_low) + 0.15) and (closes[k] > min(ref_sl, prior_15_low))
        for k in range(max(0, n - 6), n)
    )
    recent_bsl_sweep = any(
        (highs[k] >= max(ref_sh, prior_15_high) - 0.15) and (closes[k] < max(ref_sh, prior_15_high))
        for k in range(max(0, n - 6), n)
    )

    # 4. CISD (Change in State of Delivery) on latest 2 M1 bars
    bull_cisd = False
    bear_cisd = False
    for k in range(n - 3, max(1, n - 10), -1):
        if closes[k] < opens[k]:
            # Found recent down-close candle: Bull CISD if latest close > its open
            if closes[-1] > opens[k] or closes[-2] > opens[k]:
                bull_cisd = True
            break
    for k in range(n - 3, max(1, n - 10), -1):
        if closes[k] > opens[k]:
            # Found recent up-close candle: Bear CISD if latest close < its open
            if closes[-1] < opens[k] or closes[-2] < opens[k]:
                bear_cisd = True
            break

    # 5. Dealing Range Equilibrium (30-bar Premium / Discount)
    dr_hi = max(highs[-30:])
    dr_lo = min(lows[-30:])
    dr_eq = (dr_hi + dr_lo) * 0.5
    dr_rng = max(1.0, dr_hi - dr_lo)

    return {
        "bull_fvgs": bull_fvgs[-4:],
        "bear_fvgs": bear_fvgs[-4:],
        "bull_ifvgs": bull_ifvgs[-3:],
        "bear_ifvgs": bear_ifvgs[-3:],
        "bull_obs": bull_obs[-3:],
        "bear_obs": bear_obs[-3:],
        "mss_bias": mss_bias,
        "recent_ssl_sweep": recent_ssl_sweep,
        "recent_bsl_sweep": recent_bsl_sweep,
        "bull_cisd": bull_cisd,
        "bear_cisd": bear_cisd,
        "eq": dr_eq,
        "dr_rng": dr_rng,
    }


def _price_in_zones(price, zones, pad=0.45):
    for z_lo, z_hi in zones:
        if (z_lo - pad) <= price <= (z_hi + pad):
            return True
    return False


def refresh_bar_context(broker_sym):
    now = time.time()
    if _bar_cache["m1"] is not None and (now - _bar_cache["ts"]) < BAR_CACHE_SEC:
        return _bar_cache

    m1_rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 60)
    m5_rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M5, 0, 30)
    if m1_rates is None or len(m1_rates) < 35:
        return None

    pv_sum = 0.0
    v_sum = 0.0
    for r in m1_rates[-30:]:
        tp = (float(r["high"]) + float(r["low"]) + float(r["close"])) / 3.0
        vol = max(1.0, float(r["tick_volume"]))
        pv_sum += tp * vol
        v_sum += vol
    vwap = pv_sum / max(1.0, v_sum)

    # Fast M1 structure (EMA5 / EMA9 / EMA13 + RSI-14 + ATR-10)
    m1_closes = [float(r["close"]) for r in m1_rates]
    m1_ema5 = calc_ema(m1_closes, 5)
    m1_ema9 = calc_ema(m1_closes, 9)
    m1_ema13 = calc_ema(m1_closes, 13)
    m1_rsi = calc_rsi(m1_closes, 14)

    trs = []
    for i in range(len(m1_rates) - 10, len(m1_rates)):
        h = float(m1_rates[i]["high"])
        l = float(m1_rates[i]["low"])
        pc = float(m1_rates[i - 1]["close"])
        trs.append(max(h - l, abs(h - pc), abs(l - pc)))
    atr_m1 = sum(trs) / max(1, len(trs))
    last_m1_range = max(
        float(m1_rates[-1]["high"] - m1_rates[-1]["low"]),
        float(m1_rates[-2]["high"] - m1_rates[-2]["low"]),
    )

    m1_bias = "NEUTRAL"
    c1 = m1_closes[-1]
    if c1 > m1_ema9 and m1_ema5 >= m1_ema13:
        m1_bias = "BUY"
    elif c1 < m1_ema9 and m1_ema5 <= m1_ema13:
        m1_bias = "SELL"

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

    ict = detect_m1_ict_structures(m1_rates, atr_m1)
    prior_12 = m1_rates[-14:-2]
    _bar_cache["ts"] = now
    _bar_cache["m1"] = m1_rates
    _bar_cache["m5"] = m5_rates
    _bar_cache["vwap"] = vwap
    _bar_cache["htf_bias"] = htf_bias
    _bar_cache["m1_bias"] = m1_bias
    _bar_cache["m1_ema9"] = m1_ema9
    _bar_cache["m1_rsi"] = m1_rsi
    _bar_cache["atr_m1"] = atr_m1
    _bar_cache["last_m1_range"] = last_m1_range
    _bar_cache["swing_high"] = max(float(r["high"]) for r in prior_12)
    _bar_cache["swing_low"] = min(float(r["low"]) for r in prior_12)
    _bar_cache["ict"] = ict
    return _bar_cache


def compute_order_flow(broker_sym):
    """M1 ICT (Sweep + MSS/CHoCH + FVG/iFVG/OB + CISD) + Sub-Second Tick Order Flow (Δ5s/Δ20s)."""
    ctx = refresh_bar_context(broker_sym)
    if not ctx or not ctx.get("ict"):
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
    up_cnt_5 = dn_cnt_5 = 0
    cnt_5 = cnt_base = 0
    first_mid_5 = None

    prev_mid = (float(ticks[0]["bid"]) + float(ticks[0]["ask"])) * 0.5
    last_mid = prev_mid
    for i in range(1, len(ticks)):
        tk = ticks[i]
        ts = int(tk["time"])
        mid = (float(tk["bid"]) + float(tk["ask"])) * 0.5
        diff = mid - prev_mid
        prev_mid = mid
        last_mid = mid

        if ts >= cut_5:
            cnt_5 += 1
            if first_mid_5 is None:
                first_mid_5 = mid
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
                up_cnt_5 += 1
            else:
                sell_5 += mag
                dn_cnt_5 += 1

    tot_5 = buy_5 + sell_5
    tot_20 = buy_20 + sell_20
    delta_5s = ((buy_5 - sell_5) / tot_5 * 100.0) if tot_5 > 0 else 0.0
    delta_20s = ((buy_20 - sell_20) / tot_20 * 100.0) if tot_20 > 0 else 0.0
    dir_cnt_5 = up_cnt_5 + dn_cnt_5
    tick_imbal_5s = ((up_cnt_5 - dn_cnt_5) / dir_cnt_5 * 100.0) if dir_cnt_5 > 0 else 0.0
    micro_move_5s = (last_mid - first_mid_5) if first_mid_5 is not None else 0.0
    cvd_accel = delta_5s - delta_20s

    rate_5 = cnt_5 / 5.0
    rate_base = max(0.5, cnt_base / 15.0)
    vel_ratio = rate_5 / rate_base

    m1_rates = ctx["m1"]
    vwap = ctx["vwap"]
    htf_bias = ctx["htf_bias"]
    m1_bias = ctx["m1_bias"]
    m1_ema9 = ctx["m1_ema9"]
    m1_rsi = ctx["m1_rsi"]
    atr_m1 = ctx["atr_m1"]
    last_m1_range = ctx["last_m1_range"]
    swing_high = ctx["swing_high"]
    swing_low = ctx["swing_low"]
    ict = ctx["ict"]
    c_last = m1_rates[-1]
    c_prev = m1_rates[-2]
    cur_price = float(ticks[-1]["bid"])
    cur_spread = float(ticks[-1]["ask"] - ticks[-1]["bid"])

    rng = max(0.05, float(c_last["high"] - c_last["low"]))
    lower_wick_pct = (min(float(c_last["open"]), float(c_last["close"])) - float(c_last["low"])) / rng
    upper_wick_pct = (float(c_last["high"]) - max(float(c_last["open"]), float(c_last["close"]))) / rng

    live_ssl_sweep = (min(float(c_last["low"]), float(c_prev["low"])) <= swing_low and cur_price > swing_low) or ict["recent_ssl_sweep"]
    live_bsl_sweep = (max(float(c_last["high"]), float(c_prev["high"])) >= swing_high and cur_price < swing_high) or ict["recent_bsl_sweep"]

    # ICT POI Mitigation checks (price tapping/inside active M1 FVG, iFVG, or Order Block)
    pad = max(0.35, min(0.85, atr_m1 * 0.16))
    in_bull_fvg = _price_in_zones(cur_price, ict["bull_fvgs"], pad)
    in_bear_fvg = _price_in_zones(cur_price, ict["bear_fvgs"], pad)
    in_bull_ifvg = _price_in_zones(cur_price, ict["bull_ifvgs"], pad)
    in_bear_ifvg = _price_in_zones(cur_price, ict["bear_ifvgs"], pad)
    in_bull_ob = _price_in_zones(cur_price, ict["bull_obs"], pad)
    in_bear_ob = _price_in_zones(cur_price, ict["bear_obs"], pad)

    mss_bias = ict["mss_bias"]
    bull_cisd = ict["bull_cisd"]
    bear_cisd = ict["bear_cisd"]
    in_discount = cur_price <= ict["eq"] + ict["dr_rng"] * 0.15
    in_premium = cur_price >= ict["eq"] - ict["dr_rng"] * 0.15

    # Anti-Chasing / Overextension Guards
    dist_ema9 = cur_price - m1_ema9
    max_ema_stretch = max(3.50, atr_m1 * 1.60)
    overext_buy = (m1_rsi >= 72.0) or (dist_ema9 > max_ema_stretch)
    overext_sell = (m1_rsi <= 28.0) or (-dist_ema9 > max_ema_stretch)

    signal = "WAIT"
    reason = "NO_POI"

    # Shield 1: Extreme News Spike / Wide Spread Pause
    if cur_spread > MAX_SPREAD:
        reason = "WIDE_SPREAD"
    elif last_m1_range > MAX_M1_SPIKE_RANGE:
        reason = "NEWS_SPIKE"
    # ICT Trigger 1: Silver-Bullet Liquidity Sweep (ONLY WITH 5M Trend — never catch falling knives!)
    elif live_ssl_sweep and htf_bias != "SELL" and delta_5s >= 14.0 and delta_20s >= 0.0 and (bull_cisd or lower_wick_pct >= 0.30 or cur_price > float(c_last["open"])):
        signal = "BUY"
        reason = "ICT_SWEEP"
    elif live_bsl_sweep and htf_bias != "BUY" and delta_5s <= -14.0 and delta_20s <= 0.0 and (bear_cisd or upper_wick_pct >= 0.30 or cur_price < float(c_last["open"])):
        signal = "SELL"
        reason = "ICT_SWEEP"
    # ICT Trigger 2: M1 Inversion FVG (iFVG) Retest WITH 5M Trend + Order-Flow Trigger
    elif in_bull_ifvg and htf_bias != "SELL" and not overext_buy and (mss_bias == "BUY" or htf_bias == "BUY" or bull_cisd) and delta_5s >= 10.0 and delta_20s >= 4.0:
        signal = "BUY"
        reason = "ICT_IFVG"
    elif in_bear_ifvg and htf_bias != "BUY" and not overext_sell and (mss_bias == "SELL" or htf_bias == "SELL" or bear_cisd) and delta_5s <= -10.0 and delta_20s <= -4.0:
        signal = "SELL"
        reason = "ICT_IFVG"
    # ICT Trigger 3: M1 Fair Value Gap (FVG) Mitigation WITH 5M Trend + Order-Flow Trigger
    elif in_bull_fvg and htf_bias != "SELL" and not overext_buy and (mss_bias == "BUY" or htf_bias == "BUY") and delta_5s >= 10.0 and delta_20s >= 4.0:
        signal = "BUY"
        reason = "ICT_FVG"
    elif in_bear_fvg and htf_bias != "BUY" and not overext_sell and (mss_bias == "SELL" or htf_bias == "SELL") and delta_5s <= -10.0 and delta_20s <= -4.0:
        signal = "SELL"
        reason = "ICT_FVG"
    # ICT Trigger 4: M1 Order Block (OB) Mitigation + Order-Flow Trigger
    elif in_bull_ob and not overext_buy and htf_bias != "SELL" and in_discount and delta_5s >= 10.0 and delta_20s >= 5.0:
        signal = "BUY"
        reason = "ICT_OB"
    elif in_bear_ob and not overext_sell and htf_bias != "BUY" and in_premium and delta_5s <= -10.0 and delta_20s <= -5.0:
        signal = "SELL"
        reason = "ICT_OB"
    # ICT Trigger 5: Aligned MSS + CISD + 5M HTF Displacement Continuation (Not Overextended)
    elif (
        mss_bias == "BUY" and htf_bias == "BUY" and m1_bias == "BUY" and bull_cisd
        and not overext_buy and cur_price >= vwap - 0.50
        and delta_5s >= 12.0 and delta_20s >= 6.0
    ):
        signal = "BUY"
        reason = "ICT_MSS"
    elif (
        mss_bias == "SELL" and htf_bias == "SELL" and m1_bias == "SELL" and bear_cisd
        and not overext_sell and cur_price <= vwap + 0.50
        and delta_5s <= -12.0 and delta_20s <= -6.0
    ):
        signal = "SELL"
        reason = "ICT_MSS"
    # Order-Flow Trigger 6: Tape Velocity Burst + Delta Imbalance + Micro-Push (OF_BURST)
    elif (
        vel_ratio >= 1.25 and delta_5s >= 12.0 and delta_20s >= 5.0
        and micro_move_5s >= 0.30 and m1_bias == "BUY" and htf_bias != "SELL"
        and not overext_buy
    ):
        signal = "BUY"
        reason = "OF_BURST"
    elif (
        vel_ratio >= 1.25 and delta_5s <= -12.0 and delta_20s <= -5.0
        and micro_move_5s <= -0.30 and m1_bias == "SELL" and htf_bias != "BUY"
        and not overext_sell
    ):
        signal = "SELL"
        reason = "OF_BURST"
    # Order-Flow Trigger 7: Sustained CVD + Tick Imbalance + VWAP Trend Continuation (OF_CVD)
    elif (
        delta_5s >= 9.0 and delta_20s >= 7.0 and tick_imbal_5s >= 10.0
        and cur_price >= vwap - 0.35 and m1_bias == "BUY" and htf_bias == "BUY"
        and not overext_buy
    ):
        signal = "BUY"
        reason = "OF_CVD"
    elif (
        delta_5s <= -9.0 and delta_20s <= -7.0 and tick_imbal_5s <= -10.0
        and cur_price <= vwap + 0.35 and m1_bias == "SELL" and htf_bias == "SELL"
        and not overext_sell
    ):
        signal = "SELL"
        reason = "OF_CVD"
    # Order-Flow Trigger 8: Fast Tape Absorption Flip WITH 5M Trend at Wick / VWAP (OF_ABSORB)
    elif (
        htf_bias != "SELL" and delta_5s >= 16.0 and cvd_accel >= 12.0 and vel_ratio >= 1.15
        and (lower_wick_pct >= 0.30 or abs(cur_price - vwap) <= 1.20)
        and not overext_buy and cur_price > float(c_last["open"])
    ):
        signal = "BUY"
        reason = "OF_ABSORB"
    elif (
        htf_bias != "BUY" and delta_5s <= -16.0 and cvd_accel <= -12.0 and vel_ratio >= 1.15
        and (upper_wick_pct >= 0.30 or abs(cur_price - vwap) <= 1.20)
        and not overext_sell and cur_price < float(c_last["open"])
    ):
        signal = "SELL"
        reason = "OF_ABSORB"
    elif overext_buy or overext_sell:
        reason = "OVEREXT"
    elif in_bull_ifvg or in_bear_ifvg or in_bull_fvg or in_bear_fvg or in_bull_ob or in_bear_ob or live_ssl_sweep or live_bsl_sweep:
        reason = "WAIT_FLOW"

    fvg_cnt = len(ict["bull_fvgs"]) + len(ict["bear_fvgs"]) + len(ict["bull_ifvgs"]) + len(ict["bear_ifvgs"])
    ob_cnt = len(ict["bull_obs"]) + len(ict["bear_obs"])
    poi_tag = (
        "iFVG+" if in_bull_ifvg else "iFVG-" if in_bear_ifvg
        else "FVG+" if in_bull_fvg else "FVG-" if in_bear_fvg
        else "OB+" if in_bull_ob else "OB-" if in_bear_ob
        else "SWP+" if live_ssl_sweep else "SWP-" if live_bsl_sweep
        else f"Z:{fvg_cnt}/{ob_cnt}"
    )

    return {
        "signal": signal,
        "reason": reason,
        "delta_5s": round(delta_5s, 1),
        "delta_20s": round(delta_20s, 1),
        "delta_12s": round(delta_5s, 1),  # Back-compat key for Flow-Flip check
        "tick_imbal_5s": round(tick_imbal_5s, 1),
        "micro_move_5s": round(micro_move_5s, 2),
        "vel_ratio": round(vel_ratio, 2),
        "vwap": round(vwap, 2),
        "above_vwap": cur_price >= vwap,
        "htf_bias": htf_bias,
        "m1_bias": m1_bias,
        "mss_bias": mss_bias,
        "poi_tag": poi_tag,
        "m1_rsi": round(m1_rsi, 1),
        "atr_m1": round(atr_m1, 2),
        "price": cur_price,
    }


def close_position_early(broker_sym, pos, tick, reason_tag, gain):
    if DRY_RUN:
        return False
    is_buy = pos.type == mt5.POSITION_TYPE_BUY
    req = {
        "action": mt5.TRADE_ACTION_DEAL,
        "position": pos.ticket,
        "symbol": broker_sym,
        "volume": float(pos.volume),
        "type": mt5.ORDER_TYPE_SELL if is_buy else mt5.ORDER_TYPE_BUY,
        "price": tick.bid if is_buy else tick.ask,
        "deviation": 30,
        "magic": MAGIC_NUMBER,
        "comment": f"OF|{reason_tag[:8]}",
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": get_filling_mode(broker_sym),
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        side = "BUY" if is_buy else "SELL"
        print(f"\n[{reason_tag}] {side} #{pos.ticket} closed early at {gain:+.2f}$ (saved from full SL!)")
        return True
    return False


def manage_orderflow_trail_be(broker_sym, latest_flow, cfg):
    """
    0.15s Positive-Expectancy Trade Manager:
      1. Breathing-Room BE (50% Profit Lock): Triggers at +$2.00+ -> locks +$1.00+ (leaves $1.00 room to reach TP!)
      2. Smart Ratchet Trail: +$3.50 -> locks +$2.10, +$4.50 -> +$3.10, riding all the way to 1:2.2 TP!
      3. Flow-Flip Early Loss Cut: Cuts underwater trade at -$1.60/-$1.80 if Δ5s & Δ20s both flip against us!
    """
    positions = get_open_scalps(broker_sym)
    if not positions:
        return
    tick = mt5.symbol_info_tick(broker_sym)
    info = mt5.symbol_info(broker_sym)
    if not tick or not info:
        return
    digits = info.digits
    d5 = float(latest_flow["delta_5s"]) if latest_flow else 0.0
    d20 = float(latest_flow["delta_20s"]) if latest_flow else 0.0
    atr_m1 = float(latest_flow["atr_m1"]) if latest_flow else 2.5

    # Fast 50% Profit-Lock BE (exact same responsive BE as before: +$1.00 -> +$0.50, +$0.80 -> +$0.40)
    be_trig = cfg["be_trigger"]
    lock_pct = cfg["be_lock_pct"]
    tr_trig = cfg["trail_trigger"]
    tr_dist = cfg["trail_dist"]
    fl_min = cfg["flip_min_gain"]
    fl_pct = cfg["flip_lock_pct"]
    early_cut = float(cfg.get("early_cut_loss", 1.40))

    for p in positions:
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        cur_price = tick.bid if is_buy else tick.ask
        gain = (cur_price - p.price_open) if is_buy else (p.price_open - cur_price)

        if gain < be_trig:
            continue

        # Core Rule: Lock at least 50% of current profit (e.g. +$2.00 -> +$1.00, +$3.00 -> +$1.50)
        locked_profit = gain * lock_pct
        tag = f"BE {int(lock_pct * 100)}% LOCK"

        # Above trail_trigger, tighten further if price - trail_dist locks even MORE than 50%
        if gain >= tr_trig and (gain - tr_dist) > locked_profit:
            locked_profit = gain - tr_dist
            tag = "SMART-TRAIL"

        # On violent opposite order-flow flip while in profit, lock 70% of profit immediately
        opposite_flip = (is_buy and d5 <= -DELTA_REVERSAL_TIGHTEN) or ((not is_buy) and d5 >= DELTA_REVERSAL_TIGHTEN)
        if gain >= fl_min and opposite_flip and (gain * fl_pct) > locked_profit:
            locked_profit = gain * fl_pct
            tag = f"FLOW-FLIP {int(fl_pct * 100)}%"

        # Keep $0.25 broker buffer so Exness accepts SL immediately at +$0.80 / +$1.00 BE!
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


def get_latest_deal_ticket():
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    deals = mt5.history_deals_get(now_utc - datetime.timedelta(hours=24), now_utc + datetime.timedelta(hours=14))
    if not deals:
        return 0
    return max(int(d.ticket) for d in deals)


def check_recent_sl_guard(broker_sym, guard):
    """Detects closed Magic 992601 deals and enforces Post-SL Cooldown + Same-Direction Lockout."""
    now = time.time()
    if now - guard["last_check"] < 1.5:
        return
    guard["last_check"] = now
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    deals = mt5.history_deals_get(now_utc - datetime.timedelta(hours=2), now_utc + datetime.timedelta(hours=14))
    if not deals:
        return

    new_exits = [
        d for d in deals
        if int(d.ticket) > guard["last_ticket"]
        and d.magic == MAGIC_NUMBER
        and d.symbol == broker_sym
        and d.entry in (mt5.DEAL_ENTRY_OUT, mt5.DEAL_ENTRY_INOUT, mt5.DEAL_ENTRY_OUT_BY)
    ]
    if not new_exits:
        return

    new_exits.sort(key=lambda x: int(x.ticket))
    for d in new_exits:
        guard["last_ticket"] = max(guard["last_ticket"], int(d.ticket))
        net_pnl = float(d.profit) + float(d.swap) + float(d.commission)
        # Exit deal type is opposite to original position side
        orig_dir = "BUY" if d.type == mt5.DEAL_TYPE_SELL else "SELL"
        if net_pnl < -0.50:
            guard["consec_losses"] += 1
            guard["blocked_dir"] = orig_dir
            guard["blocked_until"] = max(guard["blocked_until"], now + SAME_DIR_LOCKOUT_SEC)
            pause_s = STREAK_PAUSE_SEC if guard["consec_losses"] >= 2 else POST_SL_COOLDOWN_SEC
            guard["pause_until"] = max(guard["pause_until"], now + pause_s)
            print(
                f"\n[SL SHIELD] Loss #{guard['consec_losses']} ({net_pnl:+.2f}) on {orig_dir} "
                f"-> Pause {pause_s}s | {orig_dir} locked {SAME_DIR_LOCKOUT_SEC}s"
            )
        elif net_pnl > 0.10:
            guard["consec_losses"] = 0
            guard["blocked_dir"] = None
            guard["blocked_until"] = 0.0


def fetch_web_indecator_setup():
    """
    Fetches the active Strict Stand-Aside entry directly from our Web Indecator (/api/mtf):
      - Priority: 5m first (primary scalp entry), then 15m if 5m is Stand-Aside.
      - Returns dict with {id, tf, direction ('BUY'|'SELL'), entry, sl, tp1, tp2, grade, conf5, zone}
        or None when our Web Indecator is in STAND ASIDE / NO TRADE.
    """
    now = time.time()
    if (now - _web_cache["ts"]) < WEB_POLL_SEC:
        return _web_cache["setup"], _web_cache["status"]
    _web_cache["ts"] = now

    data = None
    try:
        r = local_http.get(f"{LOCAL_API_BASE}/api/mtf?symbol={SYMBOL}", timeout=4.0)
        if r.status_code == 200:
            data = r.json()
            _web_cache["fail_streak"] = 0
        else:
            _web_cache["fail_streak"] += 1
    except Exception:
        _web_cache["fail_streak"] += 1

    if data is None and _web_cache["fail_streak"] >= 3:
        try:
            r = cloud_http.get(f"{CLOUD_API_BASE}/api/mtf?symbol={SYMBOL}", timeout=5.0)
            if r.status_code == 200:
                data = r.json()
        except Exception:
            pass

    if not data:
        _web_cache["setup"] = None
        _web_cache["status"] = "WAIT_WEB_API"
        return None, _web_cache["status"]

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

        if not sa.get("canTrade"):
            continue
        if raw_dir not in ("LONG", "SHORT"):
            continue
        if grade not in ("A", "A+") or conf_cnt < 4:
            continue

        entry = float(row.get("entry") or 0)
        sl = float(row.get("stopLoss") or 0)
        tp1 = float(row.get("tp1") or 0)
        tp2 = float(row.get("tp2") or 0)
        if entry <= 0 or sl <= 0 or tp1 <= 0 or tp2 <= 0:
            continue

        side = "BUY" if raw_dir == "LONG" else "SELL"
        cur_p = live_p or float(row.get("price") or entry)
        in_zone = (
            (cur_p <= entry + WEB_ENTRY_ZONE_PAD and cur_p > sl + 1.20 and cur_p < tp1 - 2.00)
            if side == "BUY"
            else (cur_p >= entry - WEB_ENTRY_ZONE_PAD and cur_p < sl - 1.20 and cur_p > tp1 + 2.00)
        )
        setup = {
            "id": f"WEB_{tf}_{side}_{round(entry, 2)}_{round(sl, 2)}",
            "tf": tf,
            "direction": side,
            "entry": entry,
            "sl": sl,
            "tp1": tp1,
            "tp2": tp2,
            "grade": grade,
            "conf5": conf_cnt,
            "zone": str((row.get("entryTiming") or {}).get("lifecycle", {}).get("statusBadge", "WEB_POI")),
        }
        # Prioritize: (1) currently in entry zone, (2) 5m over 1m when both in zone, (3) closest to live price
        tf_prio = 1 if tf == "5m" else 0
        candidates.append(((1 if in_zone else 0, tf_prio, -abs(cur_p - entry)), setup))

    if candidates:
        candidates.sort(key=lambda x: x[0], reverse=True)
        best = candidates[0][1]
        _web_cache["setup"] = best
        _web_cache["status"] = f"{best['tf'].upper()}:{best['direction']}@{best['entry']:.2f}({best['grade']})"
        return best, _web_cache["status"]

    _web_cache["setup"] = None
    _web_cache["status"] = f"STAND_ASIDE({','.join(decs)})"
    return None, _web_cache["status"]


def execute_orderflow_scalp(broker_sym, direction, flow, idx, cfg, web_setup=None):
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
    eff_be = cfg["be_trigger"]

    # Use Web Indecator direction/levels, while ALWAYS guaranteeing SL <= cfg["sl_dist"] and TP >= 2.0x SL (min 1:2 R:R)!
    # Pure M1 Quick-In/Quick-Out SL & Exact 1:2 R:R TP (NO Web Indecator dependency!)
    if web_setup:
        sl_dist = round(float(cfg["sl_dist"]), 2)
        rr_min = max(2.0, cfg["tp_dist"] / max(0.1, cfg["sl_dist"]))
        tp_dist = round(sl_dist * rr_min, 2)

        final_sl = round(price - sl_dist if is_buy else price + sl_dist, digits)
        final_tp = round(price + tp_dist if is_buy else price - tp_dist, digits)
        reason_tag = str(web_setup.get("reason", "M1_QUICK"))
        regime_tag = str(web_setup.get("regime", "M1"))
        comment = f"Q1M|{reason_tag[:8]} #{idx}"
        src_tag = f"M1 [{regime_tag}] {reason_tag}"
    else:
        return False

    if DRY_RUN:
        print(
            f"\n[DRY-RUN M1 SCALP #{idx}/{cfg['max_trades']}] {direction} {cfg['lot']:.2f}L @ ${price:.2f} "
            f"| SL ${final_sl:.2f} (-${sl_dist:.2f}) | BE +${eff_be:.2f} | TP ${final_tp:.2f} (+${tp_dist:.2f} / 1:{tp_dist/sl_dist:.1f}) | {src_tag}"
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
        "comment": comment[:16],
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": get_filling_mode(broker_sym),
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        rr = tp_dist / max(0.1, sl_dist)
        print(
            f"\n[M1 SCALP #{idx}/{cfg['max_trades']}] {direction} #{res.order} {cfg['lot']:.2f}L @ ${res.price:.2f} "
            f"| SL ${final_sl:.2f} (-${sl_dist:.2f}) | BE +${eff_be:.2f} | TP ${final_tp:.2f} (1:{rr:.1f}) | {src_tag}"
        )
        return True
    print(f"\n[SCALP ERROR] {getattr(res, 'comment', res)} (code {getattr(res, 'retcode', -1)})")
    return False


# --- Fast Local MT5 M1 Liquidity Heatmap Engine (POC / VAH-VAL / BSL-SSL Walls / Buyer-Seller %) ---
def compute_m1_heatmap(rates, live_price, bin_count=24):
    """Computes real-time 100-bar M1 Liquidity Heatmap directly from MT5 rates (<1ms, zero web delay)."""
    window = rates[-100:]
    lo = min(float(r["low"]) for r in window)
    hi = max(float(r["high"]) for r in window)
    span = max(1.0, hi - lo)
    step = span / bin_count

    bins = [{"lo": lo + i * step, "hi": lo + (i + 1) * step, "mid": lo + (i + 0.5) * step, "vol": 0.0, "buy": 0.0, "sell": 0.0} for i in range(bin_count)]
    for r in window:
        v = max(1.0, float(r["tick_volume"] or 1.0))
        rng = max(0.001, float(r["high"]) - float(r["low"]))
        b_share = max(0.10, min(0.90, (float(r["close"]) - float(r["low"])) / rng))
        i0 = max(0, min(bin_count - 1, int((float(r["low"]) - lo) / step)))
        i1 = max(0, min(bin_count - 1, int((float(r["high"]) - lo) / step)))
        per = v / max(1, i1 - i0 + 1)
        for k in range(i0, i1 + 1):
            bins[k]["vol"] += per
            bins[k]["buy"] += per * b_share
            bins[k]["sell"] += per * (1.0 - b_share)

    max_v = max(1.0, max(b["vol"] for b in bins))
    poc_idx = 0
    for i, b in enumerate(bins):
        b["heat"] = int(round((b["vol"] / max_v) * 100))
        if b["vol"] >= bins[poc_idx]["vol"]:
            poc_idx = i

    poc_price = bins[poc_idx]["mid"]
    sell_walls = [b for b in bins if b["mid"] > live_price + 0.25 and b["heat"] >= 60]
    buy_walls = [b for b in bins if b["mid"] < live_price - 0.25 and b["heat"] >= 60]
    sell_walls.sort(key=lambda b: (b["mid"] - live_price))
    buy_walls.sort(key=lambda b: (live_price - b["mid"]))

    # Recent 6 M1 bars Buyer vs Seller Volume %
    rb = rs = 0.0
    for r in window[-6:]:
        v = max(1.0, float(r["tick_volume"] or 1.0))
        rng = max(0.001, float(r["high"]) - float(r["low"]))
        bs = max(0.10, min(0.90, (float(r["close"]) - float(r["low"])) / rng))
        rb += v * bs
        rs += v * (1.0 - bs)
    tot_r = max(1.0, rb + rs)
    buyer_pct = int(round((rb / tot_r) * 100))
    seller_pct = 100 - buyer_pct

    nearest_sell = sell_walls[0] if sell_walls else None
    nearest_buy = buy_walls[0] if buy_walls else None
    return {
        "poc": poc_price,
        "buyer_pct": buyer_pct,
        "seller_pct": seller_pct,
        "sell_wall": nearest_sell,
        "buy_wall": nearest_buy,
        "sell_wall_dist": (nearest_sell["mid"] - live_price) if nearest_sell else 999.0,
        "buy_wall_dist": (live_price - nearest_buy["mid"]) if nearest_buy else 999.0,
    }


def heatmap_allows_direction(hm, is_buy):
    """Blocks fighting >=62% opposite M1 heatmap volume OR entering straight into a >=75% liquidity wall within $0.90."""
    if not hm:
        return True, "OK"
    if is_buy:
        if hm["seller_pct"] >= 62:
            return False, f"HM_SELLERS({hm['seller_pct']}%)"
        if hm["sell_wall"] and hm["sell_wall"]["heat"] >= 75 and hm["sell_wall_dist"] <= 0.90:
            return False, f"HM_BSL_WALL(${hm['sell_wall']['mid']:.1f})"
    else:
        if hm["buyer_pct"] >= 62:
            return False, f"HM_BUYERS({hm['buyer_pct']}%)"
        if hm["buy_wall"] and hm["buy_wall"]["heat"] >= 75 and hm["buy_wall_dist"] <= 0.90:
            return False, f"HM_SSL_WALL(${hm['buy_wall']['mid']:.1f})"
    return True, "HM_OK"


# --- Mode 4: High-Probability Server-Side Trailing BUY STOP / SELL STOP Engine ---
def get_open_scalp_orders(broker_sym):
    orders = mt5.orders_get(symbol=broker_sym) or []
    return [o for o in orders if o.magic == MAGIC_NUMBER]


def cancel_scalp_pending_orders(broker_sym, reason=""):
    orders = get_open_scalp_orders(broker_sym)
    for o in orders:
        if DRY_RUN:
            print(f"\n[DRY-RUN CANCEL STOP] #{o.ticket} ({reason})")
            continue
        res = mt5.order_send({"action": mt5.TRADE_ACTION_REMOVE, "order": o.ticket})
        if res and res.retcode == mt5.TRADE_RETCODE_DONE:
            print(f"\n[CANCEL STOP] #{o.ticket} removed ({reason})")


def manage_trailing_stop_entry(broker_sym, cfg, tick, positions, can_add, algo_ok, shield_rem, cooldown_rem, dir_lock_active, guard):
    """
    High-Probability One-Direction Trailing BUY STOP / SELL STOP:
      - Requires M15 + M1 trend agreement (never fades trend / never straddles blindly).
      - Waits for M1 pullback, then places broker-server BUY STOP above pullback high (or SELL STOP below low).
      - Trails the pending Stop tighter as the pullback continues, so MT5 fills on the exact millisecond momentum snaps back.
      - Auto-cancels immediately if trend flips, spread widens, or shield activates.
    """
    spread = float(tick.ask - tick.bid)
    if (not can_add) or (not algo_ok and not DRY_RUN) or shield_rem > 0 or cooldown_rem > 0 or spread > MAX_SPREAD:
        cancel_scalp_pending_orders(broker_sym, "guard/pos-cap")
        return "GUARD", "HOLD"

    m15_rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M15, 0, 80)
    m1_rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 100)
    if m15_rates is None or len(m15_rates) < 55 or m1_rates is None or len(m1_rates) < 60:
        return "WARMUP", "WAIT_DATA"

    # Use CLOSED M15[-2] & CLOSED M1[-2] candles for trend direction so $0.02 live ticks NEVER flicker ARM -> CANCEL!
    m15_c = [float(r["close"]) for r in m15_rates]
    m15_e20_s = calc_ema_series(m15_c, 20)
    m15_e50_s = calc_ema_series(m15_c, 50)
    m15_up = (m15_c[-2] > m15_e20_s[-2]) and (m15_e20_s[-2] >= m15_e50_s[-2])
    m15_dn = (m15_c[-2] < m15_e20_s[-2]) and (m15_e20_s[-2] <= m15_e50_s[-2])

    m1_h = [float(r["high"]) for r in m1_rates]
    m1_l = [float(r["low"]) for r in m1_rates]
    m1_c = [float(r["close"]) for r in m1_rates]
    m1_e9 = calc_ema_series(m1_c, 9)
    m1_e20 = calc_ema_series(m1_c, 20)
    m1_e50 = calc_ema_series(m1_c, 50)
    m1_rsi = calc_rsi_series(m1_c, 14)[-1]

    m1_up = (m1_e20[-2] > m1_e50[-2]) and (m1_e20[-2] >= m1_e20[-4])
    m1_dn = (m1_e20[-2] < m1_e50[-2]) and (m1_e20[-2] <= m1_e20[-4])

    trend_dir = "BUY" if (m15_up and m1_up) else ("SELL" if (m15_dn and m1_dn) else None)
    hm_m1 = compute_m1_heatmap(m1_rates, tick.bid)

    # In sideways/chop, also allow Heatmap Wall Limit (BUY LIMIT at SSL Buy Wall / SELL LIMIT at BSL Sell Wall)
    regime_lbl = "1DIR"
    if not trend_dir:
        if hm_m1["buyer_pct"] >= 54 and hm_m1["buy_wall"] and hm_m1["buy_wall_dist"] <= 1.20:
            trend_dir = "BUY"
            regime_lbl = "HM_WALL"
        elif hm_m1["seller_pct"] >= 54 and hm_m1["sell_wall"] and hm_m1["sell_wall_dist"] <= 1.20:
            trend_dir = "SELL"
            regime_lbl = "HM_WALL"
        else:
            cancel_scalp_pending_orders(broker_sym, "M15/M1 chop & no wall")
            return "CHOP", f"WAIT_WALL(B{hm_m1['buyer_pct']}%/S{hm_m1['seller_pct']}%)"

    if dir_lock_active and trend_dir == guard.get("blocked_dir"):
        cancel_scalp_pending_orders(broker_sym, "post-SL direction lock")
        return f"{regime_lbl}_{trend_dir}", "DIR_LOCKED"

    is_buy = trend_dir == "BUY"
    hm_ok, hm_blk_reason = heatmap_allows_direction(hm_m1, is_buy)
    if not hm_ok:
        cancel_scalp_pending_orders(broker_sym, hm_blk_reason)
        return f"{regime_lbl}_{'UP' if is_buy else 'DN'}", hm_blk_reason

    if positions and not all((p.type == mt5.POSITION_TYPE_BUY) == is_buy for p in positions):
        cancel_scalp_pending_orders(broker_sym, "opposite open pos")
        return f"{regime_lbl}_{trend_dir}", "OPP_POS_OPEN"

    info = mt5.symbol_info(broker_sym)
    if not info:
        return f"{regime_lbl}_{trend_dir}", "NO_INFO"
    digits = info.digits
    min_limit_dist = max(0.30, float(info.trade_stops_level or 0) * float(info.point or 0.001) + 0.15)

    # Tight Broker-Server BUY LIMIT (just below ask) / SELL LIMIT (just above bid) for quick zero-slippage fills!
    if is_buy:
        wall_anchor = hm_m1["buy_wall"]["mid"] if (regime_lbl == "HM_WALL" and hm_m1["buy_wall"]) else (tick.ask - 0.35)
        target_entry = round(min(tick.ask - min_limit_dist, max(tick.ask - 0.85, wall_anchor)), digits)
    else:
        wall_anchor = hm_m1["sell_wall"]["mid"] if (regime_lbl == "HM_WALL" and hm_m1["sell_wall"]) else (tick.bid + 0.35)
        target_entry = round(max(tick.bid + min_limit_dist, min(tick.bid + 0.85, wall_anchor)), digits)

    sl_dist = round(float(cfg["sl_dist"]), 2)
    tp_dist = round(sl_dist * max(2.0, cfg["tp_dist"] / max(0.1, sl_dist)), 2)
    target_sl = round(target_entry - sl_dist if is_buy else target_entry + sl_dist, digits)
    target_tp = round(target_entry + tp_dist if is_buy else target_entry - tp_dist, digits)

    existing = get_open_scalp_orders(broker_sym)
    desired_type = mt5.ORDER_TYPE_BUY_LIMIT if is_buy else mt5.ORDER_TYPE_SELL_LIMIT

    # Cancel any opposite-direction pending order
    for o in existing:
        if o.type != desired_type:
            cancel_scalp_pending_orders(broker_sym, "direction flip")
            existing = []
            break

    if existing:
        o = existing[0]
        # Trail BUY LIMIT UP (chase dips higher) or SELL LIMIT DOWN (chase bounces lower) when >= $0.15 closer
        should_trail = (is_buy and target_entry > o.price_open + 0.15) or ((not is_buy) and target_entry < o.price_open - 0.15)
        if should_trail and not DRY_RUN:
            mod_res = mt5.order_send({
                "action": mt5.TRADE_ACTION_MODIFY,
                "order": o.ticket,
                "price": target_entry,
                "sl": target_sl,
                "tp": target_tp,
            })
            if mod_res and mod_res.retcode == mt5.TRADE_RETCODE_DONE:
                print(f"\n[TRAIL {'BUY' if is_buy else 'SELL'} LIMIT] #{o.ticket} -> ${target_entry:.2f} | SL ${target_sl:.2f} | TP ${target_tp:.2f} (1:2)")
        return f"{regime_lbl}_{'UP' if is_buy else 'DN'}", f"{'B' if is_buy else 'S'}_LMT@${o.price_open:.2f}"

    if not is_far_enough(target_entry, positions, cfg["min_spacing"]):
        return f"{regime_lbl}_{'UP' if is_buy else 'DN'}", "TOO_CLOSE_POS"

    if DRY_RUN:
        print(f"\n[DRY-RUN {'BUY' if is_buy else 'SELL'} LIMIT] {cfg['lot']:.2f}L @ ${target_entry:.2f} | SL ${target_sl:.2f} (-${sl_dist:.2f}) | TP ${target_tp:.2f} (+${tp_dist:.2f} / 1:2)")
        return f"{regime_lbl}_{'UP' if is_buy else 'DN'}", f"LMT@${target_entry:.2f}"

    req = {
        "action": mt5.TRADE_ACTION_PENDING,
        "symbol": broker_sym,
        "volume": float(cfg["lot"]),
        "type": desired_type,
        "price": target_entry,
        "sl": target_sl,
        "tp": target_tp,
        "deviation": 25,
        "magic": MAGIC_NUMBER,
        "comment": f"QLMT_{'B' if is_buy else 'S'} #{len(positions)+1}"[:16],
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": mt5.ORDER_FILLING_RETURN,
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        print(
            f"\n[ARMED {'BUY' if is_buy else 'SELL'} LIMIT #{len(positions)+1}/{cfg['max_trades']}] #{res.order} {cfg['lot']:.2f}L @ ${target_entry:.2f} "
            f"| SL ${target_sl:.2f} (-${sl_dist:.2f}) | TP ${target_tp:.2f} (1:2) | {regime_lbl}"
        )
        return f"{regime_lbl}_{'UP' if is_buy else 'DN'}", f"{'B' if is_buy else 'S'}_LMT@${target_entry:.2f}"
    print(f"\n[LIMIT ORDER ERROR] {getattr(res, 'comment', res)} (code {getattr(res, 'retcode', -1)})")
    return f"{regime_lbl}_{'UP' if is_buy else 'DN'}", "LMT_ERR"


def main():
    cfg = select_profile()
    acquire_single_instance_lock()

    be_pct_int = int(round(cfg["be_lock_pct"] * 100))
    fl_pct_int = int(round(cfg["flip_lock_pct"] * 100))
    rr_show = max(2.0, cfg["tp_dist"] / max(0.1, cfg["sl_dist"]))
    print("\n" + "=" * 80)
    print(f"  INDECATOR M1 PURE SCALPER ({cfg['lot']:.2f}L) — {cfg['name']}")
    print(f"  Signal   : PURE M1 DIRECT MT5 (NO WEB) — One-Direction Trend + Sideways Range")
    scale_desc = "Add ONLY after BE" if cfg["require_be_for_add"] else f"Scale up to {cfg['max_trades']} Pos"
    print(f"  Sizing   : {cfg['lot']:.2f} Lots | Max Pos: {cfg['max_trades']} ({scale_desc})")
    print(f"  SL / TP  : Max SL ${cfg['sl_dist']:.2f} | Strict 1:{rr_show:.1f} TP (${cfg['tp_dist']:.2f}) | Post-SL Pause ({POST_SL_COOLDOWN_SEC}s/{STREAK_PAUSE_SEC}s)")
    print(f"  BE/Trail : At +${cfg['be_trigger']:.2f}+ locks {be_pct_int}% (+${cfg['be_trigger']*cfg['be_lock_pct']:.2f}+) | Flow-Flip {fl_pct_int}%")
    print(f"  Mode     : {'DRY-RUN SIMULATION' if DRY_RUN else 'LIVE MT5 EXECUTION'}")
    print("=" * 80)

    mt5_path = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    if not (mt5.initialize(path=mt5_path) if os.path.exists(mt5_path) else mt5.initialize()):
        print(f"[ERROR] MT5 initialization failed: {mt5.last_error()}")
        return

    acc = mt5.account_info()
    broker_sym = resolve_broker_symbol(SYMBOL)
    print(f"[OK] Connected: {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Symbol   : {SYMBOL} -> {broker_sym} | Magic: {MAGIC_NUMBER} | Timeframe: M1 DIRECT (NO WEB)\n")

    last_flow_poll = 0.0
    last_entry_time = 0.0
    last_m1_eval_ts = 0.0
    latest_flow = None
    last_m1_eval = None
    guard = {
        "last_check": 0.0,
        "last_ticket": get_latest_deal_ticket(),
        "consec_losses": 0,
        "pause_until": 0.0,
        "blocked_dir": None,
        "blocked_until": 0.0,
    }

    while True:
        try:
            now = time.time()
            manage_orderflow_trail_be(broker_sym, latest_flow, cfg)
            check_recent_sl_guard(broker_sym, guard)

            if now - last_flow_poll >= FLOW_POLL_SEC:
                last_flow_poll = now
                term = mt5.terminal_info()
                tick = mt5.symbol_info_tick(broker_sym)
                if not term or not tick:
                    time.sleep(FAST_TRAIL_SEC)
                    continue

                latest_flow = compute_order_flow(broker_sym)
                bid = tick.bid
                spread = float(tick.ask - tick.bid)
                positions = get_open_scalps(broker_sym)
                open_cnt = len(positions)
                total_pnl = sum(p.profit for p in positions)
                algo_ok = bool(term.trade_allowed)
                cooldown_rem = max(0, int(cfg["cooldown"] - (now - last_entry_time)))
                shield_rem = max(0, int(guard["pause_until"] - now))
                dir_lock_active = (guard["blocked_dir"] is not None) and (now < guard["blocked_until"])

                all_at_be = all(is_position_at_be(p) for p in positions)
                all_healthy = all(p.profit >= -1.50 for p in positions)
                can_add = (open_cnt < cfg["max_trades"]) and (
                    open_cnt == 0
                    or (all_at_be if cfg["require_be_for_add"] else all_healthy)
                )

                # Mode 4: High-Probability Broker-Server Trailing BUY STOP / SELL STOP
                if cfg.get("trailing_stop_mode"):
                    if now - last_m1_eval_ts >= 0.35:
                        last_m1_eval_ts = now
                        ts_reg, ts_state = manage_trailing_stop_entry(
                            broker_sym, cfg, tick, positions, can_add, algo_ok, shield_rem, cooldown_rem, dir_lock_active, guard
                        )
                        last_m1_eval = {"decision": "STOP", "regime": ts_reg, "reason": ts_state}
                    algo_tag = "ALGO ON" if algo_ok else "ALGO OFF"
                    if shield_rem > 0:
                        algo_tag = f"SHIELD {shield_rem}s"
                    d5_s = f"{latest_flow['delta_5s']:+.0f}%Δ5" if latest_flow else "Δ5:--"
                    be_cnt = sum(1 for p in positions if is_position_at_be(p))
                    pos_str = f"{open_cnt}/{cfg['max_trades']}({total_pnl:+.2f}|BE:{be_cnt})" if open_cnt > 0 else f"0/{cfg['max_trades']}"
                    reg_s = last_m1_eval.get("regime", "STOP") if last_m1_eval else "STOP"
                    st_s = last_m1_eval.get("reason", "SCAN") if last_m1_eval else "SCAN"
                    print(
                        f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${bid:.2f} | TSTOP[{reg_s}]:{st_s} | {d5_s} | {pos_str} | [{algo_tag}]      ",
                        end="",
                        flush=True,
                    )
                    continue

                # Evaluate Quick Pure M1 (One-Direction + Sideways) every 0.40s
                if now - last_m1_eval_ts >= 0.40:
                    last_m1_eval_ts = now
                    rates = mt5.copy_rates_from_pos(broker_sym, mt5.TIMEFRAME_M1, 0, 120)
                    if rates is not None and len(rates) >= 60:
                        opens = [float(r["open"]) for r in rates]
                        highs = [float(r["high"]) for r in rates]
                        lows = [float(r["low"]) for r in rates]
                        closes = [float(r["close"]) for r in rates]
                        e9 = calc_ema_series(closes, 9)
                        e20 = calc_ema_series(closes, 20)
                        e50 = calc_ema_series(closes, 50)
                        atr14 = calc_atr_series(highs, lows, closes, 14)
                        rsi14 = calc_rsi_series(closes, 14)

                        c_open, c_close = opens[-1], closes[-1]
                        c_high, c_low = highs[-1], lows[-1]
                        atr = max(0.50, atr14[-1])
                        rsi = rsi14[-1]
                        d5_live = float(latest_flow["delta_5s"]) if latest_flow else 0.0
                        hm_m1 = compute_m1_heatmap(rates, bid)
                        hm_tag = f"B{hm_m1['buyer_pct']}%/S{hm_m1['seller_pct']}%"

                        # 1. One-Direction Fast Momentum + Heatmap Alignment
                        one_dir_up = (e9[-1] > e20[-1] > e50[-1]) and (c_close > e9[-1]) and (e9[-1] >= e9[-2])
                        one_dir_dn = (e9[-1] < e20[-1] < e50[-1]) and (c_close < e9[-1]) and (e9[-1] <= e9[-2])

                        if one_dir_up:
                            hm_ok, hm_why = heatmap_allows_direction(hm_m1, True)
                            bouncing_up = (c_close >= c_open and d5_live >= 3.0) or (c_close > c_low + 0.20 and d5_live >= 6.0)
                            if not hm_ok:
                                last_m1_eval = {"decision": "STAND_ASIDE", "regime": "1DIR_UP", "reason": hm_why, "hm": hm_tag}
                            elif bouncing_up and rsi >= 50.0 and rsi <= 82.0:
                                last_m1_eval = {"decision": "BUY", "regime": "1DIR_UP", "reason": "HM_1DIR_BUY", "sl_dist": cfg["sl_dist"], "hm": hm_tag}
                            else:
                                last_m1_eval = {"decision": "STAND_ASIDE", "regime": "1DIR_UP", "reason": f"WAIT_TICK(Δ5:{d5_live:+.0f}% {hm_tag})", "hm": hm_tag}
                        elif one_dir_dn:
                            hm_ok, hm_why = heatmap_allows_direction(hm_m1, False)
                            bouncing_dn = (c_close <= c_open and d5_live <= -3.0) or (c_close < c_high - 0.20 and d5_live <= -6.0)
                            if not hm_ok:
                                last_m1_eval = {"decision": "STAND_ASIDE", "regime": "1DIR_DN", "reason": hm_why, "hm": hm_tag}
                            elif bouncing_dn and rsi <= 50.0 and rsi >= 18.0:
                                last_m1_eval = {"decision": "SELL", "regime": "1DIR_DN", "reason": "HM_1DIR_SELL", "sl_dist": cfg["sl_dist"], "hm": hm_tag}
                            else:
                                last_m1_eval = {"decision": "STAND_ASIDE", "regime": "1DIR_DN", "reason": f"WAIT_TICK(Δ5:{d5_live:+.0f}% {hm_tag})", "hm": hm_tag}
                        else:
                            # 2. Sideways / Heatmap Liquidity Wall Bounce (Buy SSL Wall / Sell BSL Wall)
                            rng_hi = max(highs[-16:-1])
                            rng_lo = min(lows[-16:-1])
                            rng_sp = max(0.50, rng_hi - rng_lo)
                            near_sup = (min(c_low, lows[-2]) <= (rng_lo + rng_sp * 0.28)) or (hm_m1["buy_wall"] is not None and hm_m1["buy_wall_dist"] <= 0.85)
                            near_res = (max(c_high, highs[-2]) >= (rng_hi - rng_sp * 0.28)) or (hm_m1["sell_wall"] is not None and hm_m1["sell_wall_dist"] <= 0.85)
                            buy_hm_ok, _ = heatmap_allows_direction(hm_m1, True)
                            sell_hm_ok, _ = heatmap_allows_direction(hm_m1, False)
                            if near_sup and buy_hm_ok and hm_m1["buyer_pct"] >= 50 and ((c_close >= c_open and d5_live >= 3.0) or d5_live >= 8.0):
                                last_m1_eval = {"decision": "BUY", "regime": "HM_WALL", "reason": "HM_BUY_WALL", "sl_dist": cfg["sl_dist"], "hm": hm_tag}
                            elif near_res and sell_hm_ok and hm_m1["seller_pct"] >= 50 and ((c_close <= c_open and d5_live <= -3.0) or d5_live <= -8.0):
                                last_m1_eval = {"decision": "SELL", "regime": "HM_WALL", "reason": "HM_SELL_WALL", "sl_dist": cfg["sl_dist"], "hm": hm_tag}
                            else:
                                last_m1_eval = {"decision": "STAND_ASIDE", "regime": "SIDEWAYS", "reason": f"HM({hm_tag} POC:${hm_m1['poc']:.1f})", "hm": hm_tag}

                all_at_be = all(is_position_at_be(p) for p in positions)
                all_healthy = all(p.profit >= -1.50 for p in positions)
                can_add = (open_cnt < cfg["max_trades"]) and (
                    open_cnt == 0
                    or (all_at_be if cfg["require_be_for_add"] else all_healthy)
                )

                m1_sig = last_m1_eval["decision"] if (last_m1_eval and last_m1_eval.get("decision") in ("BUY", "SELL")) else None
                m1_regime = last_m1_eval.get("regime", "M1") if last_m1_eval else "M1"
                m1_reason = last_m1_eval.get("reason", "SCAN") if last_m1_eval else "SCAN"

                if m1_sig and can_add and (algo_ok or DRY_RUN) and cooldown_rem == 0 and shield_rem == 0:
                    is_buy = m1_sig == "BUY"
                    ref_price = tick.ask if is_buy else tick.bid
                    d5 = float(latest_flow["delta_5s"]) if latest_flow else 0.0
                    flow_ok = (d5 >= -3.0) if is_buy else (d5 <= 3.0)
                    if flow_ok and not (dir_lock_active and m1_sig == guard["blocked_dir"]):
                        same_dir_ok = all((p.type == mt5.POSITION_TYPE_BUY) == is_buy for p in positions)
                        if same_dir_ok and is_far_enough(ref_price, positions, cfg["min_spacing"]):
                            if execute_orderflow_scalp(broker_sym, m1_sig, latest_flow, open_cnt + 1, cfg, web_setup=last_m1_eval):
                                last_entry_time = now
                                positions = get_open_scalps(broker_sym)
                                open_cnt = len(positions)

                algo_tag = "ALGO ON" if algo_ok else "ALGO OFF"
                if shield_rem > 0:
                    algo_tag = f"SHIELD {shield_rem}s"
                d5_s = f"{latest_flow['delta_5s']:+.0f}%Δ5" if latest_flow else "Δ5:--"
                be_cnt = sum(1 for p in positions if is_position_at_be(p))
                pos_str = f"{open_cnt}/{cfg['max_trades']}({total_pnl:+.2f}|BE:{be_cnt})" if open_cnt > 0 else f"0/{cfg['max_trades']}"
                print(
                    f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${bid:.2f} | M1[{m1_regime}]:{m1_sig or 'WAIT'}({m1_reason}) | {d5_s} | {pos_str} | [{algo_tag}]      ",
                    end="",
                    flush=True,
                )

        except KeyboardInterrupt:
            print("\n\n[STOPPED] Order-Flow Scalper stopped cleanly. Existing SL/TP remain active on Exness.")
            break
        except Exception as e:
            print(f"\n[WARN] {e}")

        time.sleep(FAST_TRAIL_SEC)

    mt5.shutdown()


if __name__ == "__main__":
    main()
