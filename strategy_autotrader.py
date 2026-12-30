"""
Indecator Multi-Strategy MT5 Auto-Trader (All 5 Strategies | 15M & 1H | Multi-Position)
========================================================================================
Automatically executes LIVE trades on MetaTrader 5 for ALL 5 Web Indecator strategies
across 15M and 1H simultaneously (up to 10 concurrent positions: 1 per Strategy x TF):

  1. ICT + SNR        (Magic 992701) | Comment: ICT_15M / ICT_1H
  2. SMC              (Magic 992702) | Comment: SMC_15M / SMC_1H
  3. Order Flow       (Magic 992703) | Comment: OF_15M  / OF_1H
  4. Liquidity Heatmap(Magic 992704) | Comment: HM_15M  / HM_1H
  5. Price Action EMA (Magic 992705) | Comment: PA_15M  / PA_1H

Account Guard : Locked to MT5 Account #184115373 (pass --any-account to override)
Risk & Exits  : 0.20 Lots/slot (configurable via --lot) | 1H SL $7.50 / 4H SL $10.00 / 1D SL $14.00
                Exact 1:3 TP2 + 0.25s 4-Step Auto-BE Ladder (+1R -> +0.25R | +1.5R -> +0.75R | TP1 -> +1.25R)

Usage:
  python strategy_autotrader.py                  # Live MT5 on #184115373 (0.01L)
  python strategy_autotrader.py --lot 0.02       # Live with 0.02 lots per strategy
  python strategy_autotrader.py --dry-run        # Safe simulation (no real orders)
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

EXPECTED_ACCOUNT = 184115373
SYMBOL = "XAUUSD"
TIMEFRAMES = ["15m", "1h", "4h"]
LOCAL_API_BASE = os.environ.get("INDECATOR_LOCAL_BASE", "http://127.0.0.1:3000")
CLOUD_API_BASE = os.environ.get("INDECATOR_CLOUD_BASE", "https://indecator-lke5.vercel.app")

LOT_SIZE = 0.05
if "--lot" in sys.argv:
    try:
        LOT_SIZE = max(0.01, float(sys.argv[sys.argv.index("--lot") + 1]))
    except Exception:
        pass

DRY_RUN = "--dry-run" in sys.argv
ANY_ACCOUNT = "--any-account" in sys.argv

STRATEGIES = [
    {"key": "ict",         "name": "ICT",        "tag": "ICT", "magic": 992701},
    {"key": "snr",         "name": "SNR",        "tag": "SNR", "magic": 992707},
    {"key": "tbs",          "name": "GoldTBS",      "tag": "TBS", "magic": 992706},
    {"key": "silverbullet", "name": "SilverBullet", "tag": "SB",  "magic": 992708},
    {"key": "smc",         "name": "SMC",        "tag": "SMC", "magic": 992702},
    {"key": "orderflow",   "name": "OrderFlow",  "tag": "OF",  "magic": 992703},
    {"key": "heatmap",     "name": "Heatmap",    "tag": "HM",  "magic": 992704},
    {"key": "priceaction", "name": "PriceAct",   "tag": "PA",  "magic": 992705},
]
ALL_MAGICS = {s["magic"] for s in STRATEGIES}

MIN_CONF_PCT = 96.0
MAX_CONCURRENT_POS = 12          # Up to 12 concurrent positions across all 6 strategies (15M, 1H, 4H)
SLOT_COOLDOWN_SEC = 10 * 60      # 10-min cooldown per Strategy+TF after opening/closing
MAX_SPREAD_USD = 0.65            # Spread guard ($0.65 max on XAUUSDc)
DAILY_MAX_LOSS_PCT = 0.02        # 2% daily loss limit (Centralized Risk Engine)
MAX_CONSEC_LOSSES = 2            # 2-consecutive-loss circuit breaker
FAST_LOOP_SEC = 0.25             # 4x/sec Auto-BE & Trailing Stop management
POLL_API_SEC = 3.0               # Fetch /api/mtf every 3 seconds

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LOCK_FILE = os.path.join(BASE_DIR, "data", "strategy_autotrader.pid")

local_http = requests.Session()
local_http.trust_env = False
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
                    if "strategy_autotrader" in " ".join(p.cmdline()).lower():
                        print(f"[INFO] Stopping previous Strategy Auto-Trader (PID {old_pid})...")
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


def fetch_mtf_payload():
    for base, sess in ((LOCAL_API_BASE, local_http), (CLOUD_API_BASE, cloud_http)):
        try:
            r = sess.get(f"{base}/api/mtf?symbol={SYMBOL}", timeout=6)
            if r.status_code == 200:
                data = r.json()
                if data and data.get("timeframes"):
                    return data, ("LOCAL" if base == LOCAL_API_BASE else "CLOUD")
        except Exception:
            continue
    return None, "OFFLINE"


def compute_strategy_signal(strat_key, tf, d, live_px, mtf_all=None):
    """Mirrors the exact 6-strategy Final Entry Rules for 15M, 1H, 4H."""
    if not d:
        return None
    px = float(live_px or d.get("price") or 0.0)
    if px <= 0:
        return None

    risk = 4.80 if tf == "15m" else (7.50 if tf == "1h" else 10.00)
    ict = d.get("ictStructure") or {}
    liq = d.get("liquidityLevels") or {}
    hm = d.get("volumeHeatmap") or {}
    sm = d.get("smartMoney") or {}
    c7 = d.get("ictChecklist7") or {"passedCount": 0, "totalCount": 7}
    c5 = d.get("confirmation5") or {"passedCount": 0, "totalCount": 5}
    pred = hm.get("prediction") or {}

    direction = "LONG"
    entry = px
    order_type = "LIMIT"
    conf = 60.0
    reason = ""

    if strat_key == "ict":
        hi = float(ict.get("lastSwingHigh") or liq.get("majorResistance") or 0)
        lo = float(ict.get("lastSwingLow") or liq.get("majorSupport") or 0)
        pd_pct = max(0.0, min(100.0, ((px - lo) / (hi - lo)) * 100.0)) if hi > lo else 50.0
        maj_res = float(liq.get("majorResistance") or hi or 0)
        maj_sup = float(liq.get("majorSupport") or lo or 0)
        buy_pct = float(hm.get("buyerPressurePct") if hm.get("buyerPressurePct") is not None else 50.0)
        sell_pct = 100.0 - buy_pct
        struct = str(ict.get("marketStructure") or "")
        swept = str(liq.get("sweptLevel") or "")
        sup_broken = maj_sup > 0 and px < maj_sup - 0.50
        res_broken = maj_res > 0 and px > maj_res + 0.50
        near_sup = maj_sup > 0 and -0.50 <= (px - maj_sup) <= 3.00
        near_res = maj_res > 0 and -0.50 <= (maj_res - px) <= 3.00
        bull_sweep = "LOW" in swept.upper() or "SSL" in swept.upper() or "PDL" in swept.upper()
        bear_sweep = "HIGH" in swept.upper() or "BSL" in swept.upper() or "PDH" in swept.upper()

        # Smart ICT + SNR Direction: respects SNR Break & Retest (S->R / R->S flips) & blocks falling knives!
        if sup_broken and ("DOWNTREND" in struct or sell_pct >= 55.0):
            direction = "SHORT"
            snr_tag = "S->R FLIP"
        elif res_broken and ("UPTREND" in struct or buy_pct >= 55.0):
            direction = "LONG"
            snr_tag = "R->S FLIP"
        elif "DOWNTREND" in struct and sell_pct >= 58.0 and not bull_sweep:
            direction = "SHORT"
            snr_tag = "BEAR TREND"
        elif "UPTREND" in struct and buy_pct >= 58.0 and not bear_sweep:
            direction = "LONG"
            snr_tag = "BULL TREND"
        elif near_sup and pd_pct <= 48.0 and sell_pct < 60.0:
            direction = "LONG"
            snr_tag = "SUP+DISC"
        elif near_res and pd_pct >= 52.0 and buy_pct < 60.0:
            direction = "SHORT"
            snr_tag = "RES+PREM"
        else:
            direction = "LONG" if ("UPTREND" in struct or buy_pct >= 52.0) else "SHORT"
            snr_tag = "ICT+SNR"

        fvg = ict.get("activeFvgZone") or {}
        ob = ict.get("activeOrderBlock") or {}
        max_lim = 3.00 if tf == "1h" else (4.50 if tf == "4h" else 6.00)
        if direction == "LONG":
            if res_broken and buy_pct >= 58.0:
                entry = px
            elif fvg.get("type") == "BULLISH FVG":
                cand = (float(fvg["top"]) + float(fvg["bottom"])) / 2.0
                entry = max(cand, px - max_lim) if cand <= px else px
            elif ob.get("type") == "BULLISH OB":
                cand = float(ob["top"])
                entry = max(cand, px - max_lim) if cand <= px else px
            elif maj_sup > 0 and maj_sup < px:
                entry = max(maj_sup + 0.25, px - max_lim)
            else:
                entry = px
        else:
            if sup_broken and sell_pct >= 58.0:
                entry = px
            elif fvg.get("type") == "BEARISH FVG":
                cand = (float(fvg["top"]) + float(fvg["bottom"])) / 2.0
                entry = min(cand, px + max_lim) if cand >= px else px
            elif ob.get("type") == "BEARISH OB":
                cand = float(ob["bottom"])
                entry = min(cand, px + max_lim) if cand >= px else px
            elif maj_res > 0 and maj_res > px:
                entry = min(maj_res - 0.25, px + max_lim)
            else:
                entry = px

        # 48%-52% Equilibrium Buffer: NO TRADE
        if 48.0 < pd_pct < 52.0:
            return None
        if int(c7.get("passedCount", 0)) < 5:
            return None

        base_conf = round((float(c7.get("passedCount", 0)) / 7.0) * 100.0)
        flow_bonus = 8.0 if ((direction == "LONG" and buy_pct >= 56.0) or (direction == "SHORT" and sell_pct >= 56.0)) else (-10.0 if ((direction == "LONG" and sell_pct >= 62.0) or (direction == "SHORT" and buy_pct >= 62.0)) else 0.0)
        conf = min(96.0, max(45.0, base_conf + flow_bonus))
        reason = f"{c7.get('passedCount', 0)}/7 ICT {snr_tag} PD:{pd_pct:.0f}% B:{buy_pct:.0f}%"

    elif strat_key == "snr":
        maj_res = float(liq.get("majorResistance") or 0)
        maj_sup = float(liq.get("majorSupport") or 0)
        buy_pct = float(hm.get("buyerPressurePct") if hm.get("buyerPressurePct") is not None else 50.0)
        sell_pct = 100.0 - buy_pct
        struct = str(ict.get("marketStructure") or "")
        sup_broken = maj_sup > 0 and px < maj_sup - 0.50
        res_broken = maj_res > 0 and px > maj_res + 0.50
        near_sup = maj_sup > 0 and -0.50 <= (px - maj_sup) <= 3.50
        near_res = maj_res > 0 and -0.50 <= (maj_res - px) <= 3.50
        if sup_broken and ("DOWNTREND" in struct or sell_pct >= 55.0):
            direction, entry, snr_tag = "SHORT", px, "S->R FLIP"
        elif res_broken and ("UPTREND" in struct or buy_pct >= 55.0):
            direction, entry, snr_tag = "LONG", px, "R->S FLIP"
        elif near_sup and sell_pct < 60.0:
            direction, entry, snr_tag = "LONG", maj_sup, "S1 SUPPORT"
        elif near_res and buy_pct < 60.0:
            direction, entry, snr_tag = "SHORT", maj_res, "R1 RESIST"
        else:
            return None
        conf = min(96.0, 66.0 + (16.0 if (sup_broken or res_broken or near_sup or near_res) else 0.0) + (14.0 if ((direction == "LONG" and buy_pct >= 55.0) or (direction == "SHORT" and sell_pct >= 55.0)) else 0.0))
        reason = f"SNR {snr_tag} S1:{maj_sup:.1f} R1:{maj_res:.1f}"

    elif strat_key == "tbs":
        # GOLD PRECISION TBS: H4 x H1 MUST AGREE + M15 Sweep + BOS + Retest
        tfs_map = mtf_all or {}
        d4h = tfs_map.get("4h") or d
        d1h = tfs_map.get("1h") or d
        d15 = tfs_map.get("15m") or d
        h4_px, h4_e50, h4_e200 = float(d4h.get("price") or px), float(d4h.get("ema50") or 0), float(d4h.get("ema200") or 0)
        h4_st = str((d4h.get("ictStructure") or {}).get("marketStructure") or "")
        h4_bull = (h4_px > h4_e200 and h4_e50 > h4_e200 and h4_e200 > 0) or ("UPTREND" in h4_st)
        h4_bear = (h4_px < h4_e200 and h4_e50 < h4_e200 and h4_e200 > 0) or ("DOWNTREND" in h4_st)
        h1_px, h1_e50, h1_e200 = float(d1h.get("price") or px), float(d1h.get("ema50") or 0), float(d1h.get("ema200") or 0)
        h1_st = str((d1h.get("ictStructure") or {}).get("marketStructure") or "")
        h1_bull = (h1_px > h1_e200 and h1_e50 > h1_e200 and h1_e200 > 0) or ("UPTREND" in h1_st)
        h1_bear = (h1_px < h1_e200 and h1_e50 < h1_e200 and h1_e200 > 0) or ("DOWNTREND" in h1_st)

        if h4_bull and not h4_bear and h1_bull and not h1_bear:
            direction = "LONG"
        elif h4_bear and not h4_bull and h1_bear and not h1_bull:
            direction = "SHORT"
        else:
            return None  # Conflict or Sideways = NO TRADE

        m15_sm = d15.get("smartMoney") or {}
        m15_bos = bool((m15_sm.get("activeBos") or {}).get("confirmed") or (m15_sm.get("bosList") or []))
        m15_swp = bool((m15_sm.get("sweeps") or []) or (d15.get("liquidityLevels") or {}).get("sweptLevel"))
        m15_pat = d15.get("currentCandlePattern") or {}
        m15_pa = (direction == "LONG" and m15_pat.get("direction") == "BULLISH") or (direction == "SHORT" and m15_pat.get("direction") == "BEARISH")
        if not (m15_bos and m15_swp and m15_pa):
            return None  # Strict TBS: Sweep + BOS + Retest all required!
        entry = px
        conf = 96.0
        reason = f"H4+H1 {direction} • M15 Sweep+BOS+Retest({m15_pat.get('name', 'Candle')})"

    elif strat_key == "silverbullet":
        kh_h = (datetime.datetime.now(datetime.timezone.utc).hour + 7) % 24
        in_sb = kh_h in (3, 8, 16, 22)
        has_struct = bool((sm.get("activeBos") or {}).get("confirmed") or (sm.get("mssList") or []) or (sm.get("bosList") or []))
        fvg = ict.get("activeFvgZone") or {}
        has_swp = bool((sm.get("sweeps") or []) or liq.get("sweptLevel"))
        if not (has_struct or fvg):
            return None
        is_bull = (fvg.get("type") == "BULLISH FVG") or ("UPTREND" in str(ict.get("marketStructure") or "") and fvg.get("type") != "BEARISH FVG")
        direction = "LONG" if is_bull else "SHORT"
        entry = (float(fvg["top"]) + float(fvg["bottom"])) / 2.0 if fvg.get("top") else px
        conf = min(98.0, 60.0 + (14.0 if in_sb else 4.0) + (10.0 if has_struct else 0.0) + (8.0 if fvg else 0.0) + (6.0 if has_swp else 0.0))
        reason = f"{'IN SB' if in_sb else 'OFF SB'} • {'BOS/CHoCH✓' if has_struct else 'Wait'} • {fvg.get('type', 'No FVG')}"

    elif strat_key == "smc":
        bos = sm.get("activeBos") or {}
        cisd = sm.get("activeCisd") or {}
        ob_cnt = len(sm.get("orderBlocks") or [])
        fvg_cnt = len(sm.get("fvgs") or [])
        swp_cnt = len(sm.get("sweeps") or [])
        struct = str(ict.get("marketStructure") or "")
        ob = ict.get("activeOrderBlock") or {}
        fvg = ict.get("activeFvgZone") or {}
        bull = ("UPTREND" in struct) or (cisd.get("direction") == "BULLISH") or (ob.get("type") == "BULLISH OB")
        bear = ("DOWNTREND" in struct) or (cisd.get("direction") == "BEARISH") or (ob.get("type") == "BEARISH OB")
        direction = "LONG" if (bull and not bear) else ("SHORT" if (bear and not bull) else ("LONG" if d.get("direction") == "LONG" else "SHORT"))
        conf = min(98.0, 58.0 + (16.0 if bos.get("confirmed") else 0.0) + (10.0 if ob_cnt > 0 else 0.0) + (8.0 if fvg_cnt > 0 else 0.0) + (6.0 if swp_cnt > 0 else 0.0))
        max_lim = 3.00 if tf == "1h" else (4.50 if tf == "4h" else 6.00)
        if direction == "LONG":
            if ob.get("type") == "BULLISH OB":
                cand = (float(ob["top"]) + float(ob["bottom"])) / 2.0
                entry = px if abs(px - cand) > max_lim and conf >= 80.0 else max(cand, px - max_lim)
            elif fvg.get("type") == "BULLISH FVG":
                cand = float(fvg["top"])
                entry = px if abs(px - cand) > max_lim and conf >= 80.0 else max(cand, px - max_lim)
            else:
                entry = px if conf >= 80.0 else max(float(liq.get("majorSupport") or (px - max_lim)), px - max_lim)
        else:
            if ob.get("type") == "BEARISH OB":
                cand = (float(ob["top"]) + float(ob["bottom"])) / 2.0
                entry = px if abs(cand - px) > max_lim and conf >= 80.0 else min(cand, px + max_lim)
            elif fvg.get("type") == "BEARISH FVG":
                cand = float(fvg["bottom"])
                entry = px if abs(cand - px) > max_lim and conf >= 80.0 else min(cand, px + max_lim)
            else:
                entry = px if conf >= 80.0 else min(float(liq.get("majorResistance") or (px + max_lim)), px + max_lim)
        reason = f"OB:{ob_cnt} FVG:{fvg_cnt} SWP:{swp_cnt}"

    elif strat_key == "orderflow":
        buy_pct = float(hm.get("buyerPressurePct") if hm.get("buyerPressurePct") is not None else (hm.get("buyVolumePct") or 50.0))
        sell_pct = float(hm.get("sellerPressurePct") if hm.get("sellerPressurePct") is not None else (100.0 - buy_pct))
        poc = float(hm.get("poc") if hm.get("poc") is not None else (hm.get("pocPrice") or 0.0))
        pred_dir = str(pred.get("bias") or pred.get("direction") or "NEUTRAL")
        direction = "LONG" if (pred_dir == "BULLISH" or (pred_dir == "NEUTRAL" and buy_pct >= 50.0)) else "SHORT"
        bw = hm.get("nearestBuyWall") or {}
        sw = hm.get("nearestSellWall") or {}
        max_lim = 2.50 if tf == "1h" else (3.50 if tf == "4h" else 5.00)
        strong_flow = (direction == "LONG" and buy_pct >= 58.0) or (direction == "SHORT" and sell_pct >= 58.0)
        if strong_flow:
            entry = px  # Instant Market activation on strong institutional Buy/Sell volume dominance (>=58%)
        elif direction == "LONG":
            if bw.get("price") and float(bw["price"]) < px:
                entry = max(float(bw["price"]), px - max_lim)
            elif poc > 0 and poc < px:
                entry = max(poc, px - max_lim)
        else:
            if sw.get("price") and float(sw["price"]) > px:
                entry = min(float(sw["price"]), px + max_lim)
            elif poc > 0 and poc > px:
                entry = min(poc, px + max_lim)
        conf = min(95.0, max(55.0, float(pred.get("confidencePct") if pred.get("confidencePct") is not None else max(buy_pct, sell_pct))))
        reason = f"B:{buy_pct:.0f}%/S:{sell_pct:.0f}% POC:{poc:.1f}"

    elif strat_key == "heatmap":
        buy_pct = float(hm.get("buyerPressurePct") if hm.get("buyerPressurePct") is not None else 50.0)
        sell_pct = 100.0 - buy_pct
        pred_dir = str(pred.get("bias") or "NEUTRAL")
        direction = "LONG" if pred_dir == "BULLISH" else ("SHORT" if pred_dir == "BEARISH" else ("LONG" if buy_pct >= 50.0 else "SHORT"))
        conf = min(95.0, max(55.0, float(pred.get("confidencePct") or 65.0)))
        bw = hm.get("nearestBuyWall") or {}
        sw = hm.get("nearestSellWall") or {}
        max_lim = 2.50 if tf == "1h" else (3.50 if tf == "4h" else 5.00)
        if conf >= 70.0 and ((direction == "LONG" and buy_pct >= 58.0) or (direction == "SHORT" and sell_pct >= 58.0)):
            entry = px
        elif direction == "LONG" and bw.get("price") and float(bw["price"]) < px:
            entry = max(float(bw["price"]), px - max_lim)
        elif direction == "SHORT" and sw.get("price") and float(sw["price"]) > px:
            entry = min(float(sw["price"]), px + max_lim)
        reason = f"Magnet:{pred.get('bias', 'NEUTRAL')}"

    else:  # priceaction
        ema50 = float(d.get("ema50") or 0.0)
        ema200 = float(d.get("ema200") or 0.0)
        rsi = float(d.get("rsi14") or 50.0)
        pat = d.get("currentCandlePattern") or {}
        conf = min(95.0, max(55.0, round((float(c5.get("passedCount", 2)) / 5.0) * 90.0)))
        strong_bull = px >= ema50 and ema50 >= ema200 and ema50 > 0
        strong_bear = px <= ema50 and ema50 <= ema200 and ema50 > 0
        if strong_bull:
            direction = "LONG"
        elif strong_bear:
            direction = "SHORT"
        else:
            direction = "LONG" if rsi >= 50.0 else "SHORT"
        max_lim = 2.50 if tf == "1h" else (3.50 if tf == "4h" else 5.00)
        if (strong_bull or strong_bear) and conf >= 72.0:
            entry = px
        elif direction == "LONG" and ema50 > 0 and ema50 < px:
            entry = max(ema50, px - max_lim)
        elif direction == "SHORT" and ema50 > 0 and ema50 > px:
            entry = min(ema50, px + max_lim)
        reason = f"EMA50:{ema50:.1f} RSI:{rsi:.0f} {pat.get('name', '')}"

    # Strict POI-band activation check (never fills $20+ away from a broken level!)
    band = 1.25 if tf == "1h" else (1.80 if tf == "4h" else 2.50)
    is_activated = abs(px - entry) <= band
    order_type = "MARKET" if is_activated else "LIMIT"

    # === STRICT ANTI-SL INSTITUTIONAL GATES (Same as Web 5/5 + Grade A/A+ + Heatmap + P/D Zone) ===
    c5_passed = int(c5.get("passedCount") or 0)
    grade = str(d.get("setupGrade") or d.get("grade") or "").upper()
    hi_r = float(ict.get("lastSwingHigh") or liq.get("majorResistance") or 0)
    lo_r = float(ict.get("lastSwingLow") or liq.get("majorSupport") or 0)
    pd_pct_g = max(0.0, min(100.0, ((px - lo_r) / (hi_r - lo_r)) * 100.0)) if hi_r > lo_r else 50.0
    hm_buy_g = float(hm.get("buyerPressurePct") if hm.get("buyerPressurePct") is not None else 50.0)
    hm_sell_g = 100.0 - hm_buy_g

    gate_block = None
    if c5_passed < 4:
        gate_block = f"CONF {c5_passed}/5 (<4)"
    elif grade not in ("A+", "A"):
        gate_block = f"GRADE {grade or 'LOW'} (Need A/A+)"
    elif direction == "LONG" and pd_pct_g > 68.0:
        gate_block = f"PREMIUM ZONE ({pd_pct_g:.0f}% > 68%)"
    elif direction == "SHORT" and pd_pct_g < 32.0:
        gate_block = f"DISCOUNT ZONE ({pd_pct_g:.0f}% < 32%)"
    elif direction == "LONG" and hm_sell_g >= 62.0:
        gate_block = f"SELL WALL ({hm_sell_g:.0f}% >= 62%)"
    elif direction == "SHORT" and hm_buy_g >= 62.0:
        gate_block = f"BUY WALL ({hm_buy_g:.0f}% >= 62%)"

    if gate_block:
        is_activated = False
        reason = f"WAIT({gate_block}) | {reason}"

    sl = round(entry - risk if direction == "LONG" else entry + risk, 2)
    tp1 = round(entry + risk * 2.0 if direction == "LONG" else entry - risk * 2.0, 2)
    tp2 = round(entry + risk * 3.0 if direction == "LONG" else entry - risk * 3.0, 2)
    magic_map = {s["key"]: s["magic"] for s in STRATEGIES}
    sig_dir = "NO_TRADE" if (gate_block or conf < MIN_CONF_PCT) else ("BUY" if direction == "LONG" else "SELL")
    if sig_dir == "NO_TRADE":
        is_activated = False

    return {
        "strategy_id": strat_key,
        "magic_number": magic_map.get(strat_key, 992700),
        "symbol": SYMBOL,
        "timeframe": tf.upper(),
        "direction": direction,
        "signal_direction": sig_dir,
        "entry_type": order_type,
        "order_type": order_type,
        "entry_price": round(entry, 2),
        "entry": round(entry, 2),
        "stop_loss": sl,
        "sl": sl,
        "take_profit": tp1,
        "tp1": tp1,
        "tp2": tp2,
        "risk_reward": 2.0,
        "risk": risk,
        "confidence": round(conf, 1),
        "conf": conf,
        "checklist_score": f"{c5_passed}/5",
        "invalidation_price": sl,
        "signal_status": "CONFIRMED" if is_activated else ("NO_TRADE" if sig_dir == "NO_TRADE" else "WAITING"),
        "timestamp": int(time.time()),
        "data_source": "INDECATOR_MTF",
        "is_activated": is_activated,
        "gate_block": gate_block,
        "reason": reason,
    }


def get_bot_positions(broker_sym):
    return [p for p in (mt5.positions_get(symbol=broker_sym) or []) if p.magic in ALL_MAGICS]


def calc_today_stats(broker_sym):
    """Returns (daily_pnl, consecutive_losses_today) for centralized risk controls."""
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    day_start = datetime.datetime(now_utc.year, now_utc.month, now_utc.day, tzinfo=datetime.timezone.utc)
    deals = mt5.history_deals_get(day_start, now_utc + datetime.timedelta(hours=14)) or []
    bot_deals = [d for d in deals if d.magic in ALL_MAGICS and d.symbol == broker_sym]
    realized = sum(float(d.profit) + float(d.swap) + float(d.commission) for d in bot_deals)
    floating = sum(float(p.profit) for p in get_bot_positions(broker_sym))

    # Count trailing consecutive losing closed deals (entry == 1) today
    closed = sorted([d for d in bot_deals if d.entry == 1], key=lambda x: x.ticket)
    consec_losses = 0
    for d in reversed(closed):
        net = float(d.profit) + float(d.swap) + float(d.commission)
        if net < -0.05:
            consec_losses += 1
        elif net > 0.05:
            break
    return realized + floating, consec_losses


def manage_be_ladder(broker_sym):
    """0.25s 4-Step Auto-BE Ladder on all open Multi-Strategy positions."""
    positions = get_bot_positions(broker_sym)
    if not positions or DRY_RUN:
        return
    info = mt5.symbol_info(broker_sym)
    tick = mt5.symbol_info_tick(broker_sym)
    if not info or not tick:
        return
    digits = info.digits

    for p in positions:
        is_buy = p.type == mt5.POSITION_TYPE_BUY
        cur = float(tick.bid if is_buy else tick.ask)
        entry = float(p.price_open)
        tp = float(p.tp)
        if tp <= 0:
            continue
        # TP is 3.0R, so 1R = |tp - entry| / 3.0
        one_r = abs(tp - entry) / 3.0
        if one_r < 0.50:
            continue
        gain = (cur - entry) if is_buy else (entry - cur)
        r_mult = gain / one_r

        lock_r = None
        stage = ""
        if r_mult >= 2.60:
            lock_r = 2.00
            stage = "NEAR-TP2(SL=TP1)"
        elif r_mult >= 2.00:
            lock_r = 1.25
            stage = "TP1-LOCK(+1.25R)"
        elif r_mult >= 1.50:
            lock_r = 0.75
            stage = "BE-STEP2(+0.75R)"
        elif r_mult >= 1.00:
            lock_r = 0.25
            stage = "BE-STEP1(+0.25R)"

        if lock_r is not None:
            target_sl = round(entry + one_r * lock_r if is_buy else entry - one_r * lock_r, digits)
            needs_move = (is_buy and (p.sl == 0 or target_sl > p.sl + 0.05)) or ((not is_buy) and (p.sl == 0 or target_sl < p.sl - 0.05))
            safe_dist = (is_buy and cur > target_sl + 0.15) or ((not is_buy) and cur < target_sl - 0.15)
            if needs_move and safe_dist:
                res = mt5.order_send({
                    "action": mt5.TRADE_ACTION_SLTP,
                    "position": p.ticket,
                    "symbol": broker_sym,
                    "sl": target_sl,
                    "tp": p.tp,
                })
                if res and res.retcode == mt5.TRADE_RETCODE_DONE:
                    print(f"\n[{stage}] {p.comment} #{p.ticket} Gain +{r_mult:.2f}R -> SL ${target_sl:.2f}")


def open_strategy_position(broker_sym, strat, tf, sig, tick, info):
    is_buy = sig["direction"] == "LONG"
    digits = info.digits
    exec_px = float(tick.ask if is_buy else tick.bid)
    risk = sig["risk"]
    sl_px = round(exec_px - risk if is_buy else exec_px + risk, digits)
    tp_px = round(exec_px + risk * 3.0 if is_buy else exec_px - risk * 3.0, digits)
    comment = f"{strat['tag']}_{tf.upper()}"

    if DRY_RUN:
        print(f"\n[SIM OPEN {comment}] {'BUY' if is_buy else 'SELL'} {LOT_SIZE:.2f}L @ ${exec_px:.2f} | SL ${sl_px:.2f} | TP2 ${tp_px:.2f} (1:3) | Conf {sig['conf']:.0f}% | {sig['reason']}")
        return True

    req = {
        "action": mt5.TRADE_ACTION_DEAL,
        "symbol": broker_sym,
        "volume": float(LOT_SIZE),
        "type": mt5.ORDER_TYPE_BUY if is_buy else mt5.ORDER_TYPE_SELL,
        "price": exec_px,
        "sl": sl_px,
        "tp": tp_px,
        "deviation": 35,
        "magic": strat["magic"],
        "comment": comment,
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": get_filling_mode(broker_sym),
    }
    res = mt5.order_send(req)
    if res and res.retcode == mt5.TRADE_RETCODE_DONE:
        print(
            f"\n[OPENED {comment}] #{res.order} {'BUY' if is_buy else 'SELL'} {LOT_SIZE:.2f}L @ ${exec_px:.2f} | "
            f"SL ${sl_px:.2f} (-${risk:.2f}) | TP2 ${tp_px:.2f} (1:3) | Conf {sig['conf']:.0f}% | {sig['reason']}"
        )
        return True
    if res:
        print(f"\n[ERR {comment}] retcode={res.retcode} ({res.comment})")
    return False


def main():
    acquire_single_instance_lock()

    mt5_path = r"C:\Program Files\MetaTrader 5\terminal64.exe"
    if not (mt5.initialize(path=mt5_path) if os.path.exists(mt5_path) else mt5.initialize()):
        print(f"[ERROR] MT5 initialization failed: {mt5.last_error()}")
        return

    acc = mt5.account_info()
    if not acc:
        print("[ERROR] Could not read MT5 account info.")
        mt5.shutdown()
        return

    if not ANY_ACCOUNT and int(acc.login) != EXPECTED_ACCOUNT:
        print(f"[BLOCKED] Connected to MT5 Account #{acc.login}, expected #{EXPECTED_ACCOUNT}!")
        print("          Please log into account #184115373 in MetaTrader 5 (or pass --any-account).")
        mt5.shutdown()
        return

    broker_sym = resolve_broker_symbol(SYMBOL)
    day_start_bal = float(acc.balance)

    print("\n" + "=" * 88)
    print("  INDECATOR STRICT ANTI-SL MULTI-STRATEGY AUTO-TRADER — 1H, 4H & 1D")
    print("  Gates      : Min 4/5 Conf | Grade A/A+ | Heatmap Opp <62% | P/D Zone (BUY<=68% / SELL>=32%)")
    print("  Strategies : ICT+SNR (992701) | SMC (992702) | OrderFlow (992703) | Heatmap (992704) | PriceAct (992705)")
    print(f"  Timeframes : 1H (SL $7.50) | 4H (SL $10.00) | 1D (SL $14.00) — 1:3 TP | Multi-Pos up to {MAX_CONCURRENT_POS}")
    print(f"  Sizing     : {LOT_SIZE:.2f} Lots/slot | Min Conf: {MIN_CONF_PCT:.0f}% | 4-Step Auto-BE Ladder (+1R/+1.5R/TP1/TP2)")
    print(f"  Mode       : {'DRY-RUN SIMULATION' if DRY_RUN else 'LIVE MT5 EXECUTION'}")
    print("=" * 88)
    print(f"[OK] MT5 Connected : {acc.company} | Account #{acc.login} ({acc.server}) | Balance: {acc.balance:.2f} {acc.currency}")
    print(f"[OK] Symbol        : {SYMBOL} -> {broker_sym} | Algo: {mt5.terminal_info().trade_allowed} | ServerExpert: {acc.trade_expert}\n")

    slot_cooldowns = {}  # key: f"{strat_tag}_{tf.upper()}" -> timestamp
    last_api_poll = 0.0
    last_print = 0.0
    api_src = "INIT"

    try:
        while True:
            now = time.time()
            manage_be_ladder(broker_sym)

            if now - last_api_poll >= POLL_API_SEC:
                last_api_poll = now
                tick = mt5.symbol_info_tick(broker_sym)
                info = mt5.symbol_info(broker_sym)
                term = mt5.terminal_info()
                acc_now = mt5.account_info()
                if not tick or not info or not term or not acc_now:
                    time.sleep(FAST_LOOP_SEC)
                    continue

                if not ANY_ACCOUNT and int(acc_now.login) != EXPECTED_ACCOUNT:
                    print(f"\r[{time.strftime('%H:%M:%S')}] [PAUSED] Wrong account #{acc_now.login} (expected #{EXPECTED_ACCOUNT})   ", end="", flush=True)
                    time.sleep(1.0)
                    continue

                spread = float(tick.ask - tick.bid)
                algo_ok = bool(term.trade_allowed) and bool(acc_now.trade_expert)
                daily_pnl, consec_losses = calc_today_stats(broker_sym)
                daily_blocked = daily_pnl <= -(day_start_bal * DAILY_MAX_LOSS_PCT)
                breaker_tripped = consec_losses >= MAX_CONSEC_LOSSES
                open_pos = get_bot_positions(broker_sym)
                open_slots = {str(p.comment or "").upper() for p in open_pos}

                mtf, api_src = fetch_mtf_payload()
                status_msg = "OK"

                if daily_blocked:
                    status_msg = f"DAILY_2%_CAP({daily_pnl:+.2f})"
                elif breaker_tripped:
                    status_msg = f"2LOSS_BREAKER({consec_losses}/{MAX_CONSEC_LOSSES})"
                elif spread > MAX_SPREAD_USD:
                    status_msg = f"SPREAD(${spread:.2f})"
                elif not algo_ok and not DRY_RUN:
                    status_msg = "ALGO_OFF"
                elif not mtf or not mtf.get("timeframes"):
                    status_msg = "API_WAIT"
                else:
                    live_mid = (float(tick.bid) + float(tick.ask)) * 0.5
                    act_slots = 0
                    for tf in TIMEFRAMES:
                        d = mtf["timeframes"].get(tf)
                        if not d:
                            continue
                        for strat in STRATEGIES:
                            slot_id = f"{strat['tag']}_{tf.upper()}"
                            if slot_id in open_slots:
                                continue
                            if len(open_pos) >= MAX_CONCURRENT_POS:
                                continue
                            if now - slot_cooldowns.get(slot_id, 0.0) < SLOT_COOLDOWN_SEC:
                                continue
                            sig = compute_strategy_signal(strat["key"], tf, d, live_mid, mtf.get("timeframes"))
                            if not sig:
                                continue
                            if sig["is_activated"] and sig["conf"] >= MIN_CONF_PCT:
                                act_slots += 1
                                if open_strategy_position(broker_sym, strat, tf, sig, tick, info):
                                    slot_cooldowns[slot_id] = now
                                    open_slots.add(slot_id)
                                    open_pos = get_bot_positions(broker_sym)
                    status_msg = f"SCAN[{api_src}] Open:{len(open_pos)}/{MAX_CONCURRENT_POS}"

                if now - last_print >= 1.5:
                    last_print = now
                    algo_lbl = "DRY" if DRY_RUN else ("ALGO ON" if algo_ok else "ALGO OFF")
                    print(
                        f"\r[{time.strftime('%H:%M:%S')}] {broker_sym} ${tick.bid:.2f} (sp:${spread:.2f}) | {status_msg} | Day:{daily_pnl:+.2f} | [{algo_lbl}]    ",
                        end="",
                        flush=True,
                    )

            time.sleep(FAST_LOOP_SEC)
    except KeyboardInterrupt:
        print("\n\n[STOPPED] Strategy Auto-Trader exited cleanly (open position SL/TP remain active).")
    finally:
        mt5.shutdown()


if __name__ == "__main__":
    main()
