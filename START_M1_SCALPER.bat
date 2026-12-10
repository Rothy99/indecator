@echo off
title INDECATOR XAUUSD M1-ONLY SCALPING BOT (EMA 20/50/200 + SWEEP + 1.5R)
color 0B
cd /d "D:\hono\indecator"
python m1_scalper.py %*
pause
