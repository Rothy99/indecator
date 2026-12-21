@echo off
title INDECATOR MULTI-STRATEGY MT5 AUTO-TRADER (#184115373 | 1H, 4H & 1D | ALL 5 STRATEGIES)
color 0A
cd /d "D:\hono\indecator"
python strategy_autotrader.py %*
pause
