@echo off
title INDECATOR MT5 AUTO-TRADER (STRICT STAND-ASIDE 1H + 15M + 5M)
color 0A
cd /d "D:\hono\indecator"
python run_scalper.py %*
pause
