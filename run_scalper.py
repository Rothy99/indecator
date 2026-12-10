import os
import sys
import time
import subprocess
import psutil

if sys.platform == "win32":
    import io
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

print("=" * 72)
print("  INDECATOR MT5 AUTO-TRADING — 1-CLICK LAUNCHER (STRICT STAND-ASIDE)")
print("=" * 72)


def is_process_running(name_substr, cmd_substr=None):
    for p in psutil.process_iter(["name", "cmdline"]):
        try:
            pname = (p.info.get("name") or "").lower()
            if name_substr.lower() not in pname:
                continue
            if cmd_substr:
                cmd = " ".join(p.info.get("cmdline") or []).lower()
                if cmd_substr.lower() not in cmd:
                    continue
            return True
        except Exception:
            pass
    return False


# 1. Ensure MetaTrader 5 is open visibly on desktop
mt5_exe = r"C:\Program Files\MetaTrader 5\terminal64.exe"
if not is_process_running("terminal64"):
    if os.path.exists(mt5_exe):
        print("[1/3] Launching MetaTrader 5 visibly on desktop...")
        os.startfile(mt5_exe)
        time.sleep(5)
    else:
        print(f"[1/3] Please open MetaTrader 5 manually (not found at {mt5_exe}).")
else:
    print("[1/3] MetaTrader 5 is running.")

# 2. Ensure MT5 Real-Time Chart Bridge is running
if not is_process_running("python", "mt5_bridge.py"):
    print("[2/3] Starting MT5 Real-Time Chart Bridge (200ms Live Sync)...")
    subprocess.Popen(
        [sys.executable, os.path.join(BASE_DIR, "mt5_bridge.py")],
        cwd=BASE_DIR,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(1.5)
else:
    print("[2/3] MT5 Real-Time Chart Bridge is already running.")

# 3. Launch Dual-Lane Strict Stand-Aside MT5 Auto-Trader (1H/15M @ 0.10 Lots + 5M Scalp @ 0.10 Lots)
print("[3/3] Launching Dual-Lane Strict Stand-Aside MT5 Auto-Trader (1H/15M: 0.10L | 5M Scalp: 0.10L)...\n")
try:
    from mt5_autotrader import main as run_autotrader
    run_autotrader()
except KeyboardInterrupt:
    print("\n\n[INFO] MT5 Auto-Trader stopped by user. Existing broker SL/TP remain active.")
