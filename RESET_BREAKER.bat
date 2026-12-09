@echo off
title RESET MT5 DAILY CIRCUIT BREAKER
color 0E
cd /d "D:\hono\indecator"
python mt5_autotrader.py --reset-breaker
pause
