@echo off
title INDECATOR MT5 AUTO-TRADER (STRICT STAND-ASIDE 15M & 1H)
color 0A
cd /d "D:\hono\indecator"
python run_scalper.py %*
pause
