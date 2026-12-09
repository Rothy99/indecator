@echo off
title CLEAR PENDING MT5 BOT ORDERS
color 0E
cd /d "D:\hono\indecator"
python mt5_autotrader.py --clear %*
pause
