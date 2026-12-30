import { serve } from '@hono/node-server';
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Hono } from 'hono';

const execFileAsync = promisify(execFile);
import { cors } from 'hono/cors';
import { streamSSE } from 'hono/streaming';

// Load .env configuration on startup if present
if (fs.existsSync('.env')) {
  try {
    const envContent = fs.readFileSync('.env', 'utf8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx > 0) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  } catch (err) {
    console.warn('[Env] Failed to load .env:', err);
  }
}
import { analyzeGoldCandles, SignalDirection, getLockedClosedHistory, clearLockedChartSetup } from './indicators.js';
import { renderHeatmapHtml } from './heatmapHtml.js';
import {
  ALL_SYMBOLS,
  ALL_TIMEFRAMES,
  getLatestSpotQuote,
  getMarketCandles,
  getSilverCandles,
  getMt5Status,
  ingestMt5Feed,
  initRealtimeMarketEngine,
  isMt5Connected,
  subscribeToTicks,
  SupportedSymbol,
  SupportedTimeframe,
  SYMBOL_CONFIGS,
} from './marketData.js';
import { MQL5_EA_SCRIPT, PYTHON_MT5_SCRIPT } from './mt5Scripts.js';
import { DASHBOARD_HTML } from './dashboardHtml.js';
import { getAllStoredD1Entries, getD1Status, initD1Database, queryD1TradeHistory } from './d1Database.js';
import {
  checkAndBroadcastMilestone,
  checkAndBroadcastSetup,
  formatTelegramSignalCard,
  getTelegramStatus,
  saveTelegramConfig,
  sendTelegramMessage,
  sendTelegramTestPing,
} from './telegram.js';

const app = new Hono();

app.use('*', cors());

void initRealtimeMarketEngine();
void initD1Database();

let localChartsJs = '';
try {
  if (fs.existsSync('public/lightweight-charts.js')) {
    localChartsJs = fs.readFileSync('public/lightweight-charts.js', 'utf8');
  }
} catch {}

app.get('/js/lightweight-charts.js', (c: any) => {
  if (localChartsJs) {
    return c.text(localChartsJs, 200, { 'Content-Type': 'application/javascript; charset=utf-8' });
  }
  return c.redirect('https://unpkg.com/lightweight-charts@4.2.0/dist/lightweight-charts.standalone.production.js');
});

function parseSymbol(raw: any): SupportedSymbol {
  const s = String(raw || 'XAUUSD').toUpperCase().replace(/[^A-Z]/g, '');
  if (s.includes('BTC')) return 'BTCUSD';
  if (s.includes('ETH')) return 'ETHUSD';
  if (s.includes('SOL')) return 'SOLUSD';
  return 'XAUUSD';
}

const handleRoot = (c: any) => c.html(DASHBOARD_HTML);

app.get('/', handleRoot);
app.get('/api', handleRoot);
app.get('/heatmap', (c: any) => c.html(renderHeatmapHtml()));

app.get('/api/symbols', (c: any) =>
  c.json({
    symbols: ALL_SYMBOLS.map((s) => SYMBOL_CONFIGS[s]),
  })
);

const handleSignal = async (c: any) => {
  const rawTf = (c.req.query('tf') || c.req.query('timeframe') || '15m').toLowerCase();
  const tf: SupportedTimeframe = ALL_TIMEFRAMES.includes(rawTf as SupportedTimeframe)
    ? (rawTf as SupportedTimeframe)
    : '15m';
  const symbol = parseSymbol(c.req.query('symbol'));

  const { candles, source, spotQuote } = await getMarketCandles(symbol, tf);
  const silverCandles = symbol === 'XAUUSD' ? await getSilverCandles(tf) : undefined;
  const analysis = analyzeGoldCandles(candles, tf, source, symbol, silverCandles);

  return c.json({
    ...analysis,
    spotQuote,
    symbolConfig: SYMBOL_CONFIGS[symbol],
  });
};

app.get('/api/signal', handleSignal);
app.get('/signal', handleSignal);

app.post('/api/reset-entry', (c: any) => {
  const symbol = parseSymbol(c.req.query('symbol'));
  const tf = c.req.query('tf') ? String(c.req.query('tf')).toLowerCase() : undefined;
  clearLockedChartSetup(symbol, tf);
  return c.json({ success: true, symbol, timeframe: tf || 'ALL', message: 'Locked structural entry cleared for fresh analysis' });
});

app.get('/api/scalp', async (c: any) => {
  const rawTf = (c.req.query('tf') || c.req.query('timeframe') || '5m').toLowerCase();
  const tf: SupportedTimeframe = ALL_TIMEFRAMES.includes(rawTf as SupportedTimeframe)
    ? (rawTf as SupportedTimeframe)
    : '5m';
  const symbol = parseSymbol(c.req.query('symbol'));
  const { candles, source } = await getMarketCandles(symbol, tf);
  const silverCandles = symbol === 'XAUUSD' ? await getSilverCandles(tf) : undefined;
  const analysis = analyzeGoldCandles(candles, tf, source, symbol, silverCandles);
  const ts = analysis.tradeSetup;
  const timing = ts?.entryTiming;
  const price = analysis.currentPrice;
  let dir: string = ts?.direction || 'NONE';

  const is5m = tf === '5m';

  // --- Multi-Timeframe High-Probability Filter for 5M Scalping ---
  let htfAligned = true;
  let htfReason = 'HTF Aligned';
  if (is5m) {
    try {
      const m15Data = await getMarketCandles(symbol, '15m');
      const m15Analysis = analyzeGoldCandles(m15Data.candles, '15m', m15Data.source, symbol);
      const m15Dir = m15Analysis.tradeSetup?.direction || 'NONE';
      const m15Ema50 = m15Analysis.indicators?.ema50 || price;
      const m15Rsi = m15Analysis.indicators?.rsi14 || 50;

      if (dir === 'LONG' || dir === 'BUY') {
        if (m15Dir === 'SHORT' || (price < m15Ema50 && m15Rsi < 45)) {
          htfAligned = false;
          htfReason = '15M Bearish Momentum (Counter-Trend Blocked)';
        }
      } else if (dir === 'SHORT' || dir === 'SELL') {
        if (m15Dir === 'LONG' || (price > m15Ema50 && m15Rsi > 55)) {
          htfAligned = false;
          htfReason = '15M Bullish Momentum (Counter-Trend Blocked)';
        }
      }
    } catch {
      // Fallback: non-blocking
    }
  }

  // --- Dynamic Real-Time 5M Scalping Momentum & Direction Engine ---
  let scalpScore = analysis.score;
  let scalpGrade = analysis.setupGrade;
  if (is5m && candles.length >= 20) {
    const closes = candles.map((x: any) => x.close);
    const calcEma = (period: number, data: number[]) => {
      const k = 2 / (period + 1);
      let ema = data.slice(0, period).reduce((a: number, b: number) => a + b, 0) / period;
      for (let i = period; i < data.length; i++) {
        ema = data[i] * k + ema * (1 - k);
      }
      return ema;
    };

    const ema9 = calcEma(9, closes);
    const ema20 = calcEma(20, closes);
    const ema50 = closes.length >= 50 ? calcEma(50, closes) : ema20;
    const lastClose = closes[closes.length - 1];

    const isBullish1m = lastClose > ema20 && ema9 >= ema20;
    const isBearish1m = lastClose < ema20 && ema9 <= ema20;

    // Refresh directional bias dynamically if macro setup was waiting for deep pullback
    if (dir === 'NONE' || timing?.state === 'LATE_WAIT_PULLBACK' || !ts?.isActionable) {
      if (isBullish1m) dir = 'LONG';
      else if (isBearish1m) dir = 'SHORT';
    }

    // Dynamic 1M Scalping Confluence Score (0–100%)
    let dynamicScore = 50;
    const rsiVal = analysis.indicators?.rsi14 || 50;

    if (dir === 'LONG' || dir === 'BUY') {
      if (lastClose > ema20) dynamicScore += 15;
      if (ema9 >= ema20) dynamicScore += 10;
      if (lastClose > ema50) dynamicScore += 10;
      if (rsiVal >= 38 && rsiVal <= 75) dynamicScore += 10;
    } else if (dir === 'SHORT' || dir === 'SELL') {
      if (lastClose < ema20) dynamicScore += 15;
      if (ema9 <= ema20) dynamicScore += 10;
      if (lastClose < ema50) dynamicScore += 10;
      if (rsiVal <= 62 && rsiVal >= 25) dynamicScore += 10;
    }

    if (htfAligned) dynamicScore += 10;

    scalpScore = Math.min(95, Math.max(dynamicScore, analysis.score));
    scalpGrade = scalpScore >= 90 ? 'A+' : scalpScore >= 80 ? 'A' : scalpScore >= 65 ? 'B' : 'C';
  }

  // --- Dynamic ATR-Based Stop Loss & Exact 1:2 R:R ---
  // On Gold 1m, average candle ATR is ~$1.20 - $1.60 and spread is ~$0.20.
  // Tight $1.50 SL is 1x ATR, easily tagged by random noise.
  // Optimal high-prob SL is 1.6x ATR (min $2.00, max $2.60) to survive spread & wicks.
  const atr = analysis.indicators?.atr14 || (is5m ? 3.50 : 5.00);
  const adaptiveSlDist = Math.max(5.00, Math.min(10.00, Math.round(atr * 1.2 * 10) / 10));

  let safeSl = (dir === 'LONG' || dir === 'BUY')
    ? Math.round((price - adaptiveSlDist) * 100) / 100
    : Math.round((price + adaptiveSlDist) * 100) / 100;

  const actualSlDist = Math.abs(price - safeSl);
  let safeTp1 = (dir === 'LONG' || dir === 'BUY')
    ? Math.round((price + actualSlDist * 2.0) * 100) / 100  // Exact 1:2 PnL Risk-to-Reward
    : Math.round((price - actualSlDist * 2.0) * 100) / 100;
  let safeTp2 = (dir === 'LONG' || dir === 'BUY')
    ? Math.round((price + actualSlDist * 3.0) * 100) / 100  // 1:3 PnL Runner
    : Math.round((price - actualSlDist * 3.0) * 100) / 100;

  // --- Strict 65%+ High-Confidence Confluence Gates for 1M Scalps ---
  const rsi = analysis.indicators?.rsi14 || 50;
  const timingState: string = (timing?.state || 'WAIT') as string;
  
  // RSI Exhaustion Gates: never buy above 75 RSI or sell below 25 RSI
  const rsiOk = (dir === 'LONG' || dir === 'BUY') ? rsi <= 75 : (dir === 'SHORT' || dir === 'SELL') ? rsi >= 25 : false;
  
  // High-Confidence 65%+ Requirement (Grade B+ / Grade A / Grade A+):
  const minRequiredScore = Number(c.req.query('minScore')) || 65;
  const confidence = Math.round(scalpScore * 10) / 10;
  const isHighConfidence = scalpScore >= minRequiredScore;

  // canExecute requires valid direction + HTF alignment + safe RSI + 65%+ Scalp Score
  const canExecute = dir !== 'NONE' && htfAligned && rsiOk && isHighConfidence;

  return c.json({
    symbol,
    timeframe: tf,
    direction: dir,
    score: scalpScore,
    confidence,
    minRequiredScore,
    grade: scalpGrade,
    isActionable: ts?.isActionable || false,
    canExecute,
    timingState,
    marketRegime: analysis.marketRegime,
    rsi: Math.round(rsi * 10) / 10,
    htfAligned,
    htfReason,
    currentPrice: price,
    entry: price,
    stopLoss: safeSl,
    tp1: safeTp1,
    tp2: safeTp2,
    slDistance: Math.round(actualSlDist * 100) / 100,
    tp1Distance: Math.round(actualSlDist * 2.0 * 100) / 100,
  });
});

const handleMtf = async (c: any) => {
  const symbol = parseSymbol(c.req.query('symbol'));
  const results = await Promise.all(
    ALL_TIMEFRAMES.map(async (tf) => {
      const { candles, source } = await getMarketCandles(symbol, tf);
      const silverCandles = symbol === 'XAUUSD' ? await getSilverCandles(tf) : undefined;
      return { tf, analysis: analyzeGoldCandles(candles, tf, source, symbol, silverCandles) };
    })
  );

  const tfMap: Record<string, any> = {};
  const allHighProbSignals: any[] = [];

  for (const { tf, analysis } of results) {
    tfMap[tf] = {
      timeframe: tf,
      signal: analysis.signal,
      grade: analysis.setupGrade,
      probability: analysis.probability,
      gatesPassed: analysis.gatesPassed,
      totalGates: analysis.totalGates,
      marketRegime: analysis.marketRegime,
      score: analysis.score,
      price: analysis.currentPrice,
      entry: analysis.tradeSetup.entry,
      pullbackEntry: analysis.tradeSetup.optimalPullbackEntry,
      stopLoss: analysis.tradeSetup.stopLoss,
      tp1: analysis.tradeSetup.tp1,
      tp2: analysis.tradeSetup.tp2,
      riskPips: analysis.tradeSetup.riskPips,
      rewardTp1Pips: analysis.tradeSetup.rewardTp1Pips,
      rewardTp2Pips: analysis.tradeSetup.rewardTp2Pips,
      direction: analysis.tradeSetup.direction,
      isActionable: analysis.tradeSetup.isActionable,
      entryTiming: analysis.tradeSetup.entryTiming,
      lockedZone: analysis.tradeSetup.lockedZone,
      ictStructure: analysis.ictStructure,
      liquidityLevels: analysis.liquidityLevels,
      ema50: analysis.indicators.ema50,
      ema200: analysis.indicators.ema200,
      rsi14: analysis.indicators.rsi14,
      winRate: analysis.backtest.winRate,
      wins: analysis.backtest.wins,
      losses: analysis.backtest.losses,
      netPnlPerOz: analysis.backtest.netPnlPerOz,
      consecutiveLossesToday: analysis.backtest.consecutiveLossesToday,
      circuitBreakerTripped: analysis.backtest.circuitBreakerTripped,
      summaryReason: analysis.summaryReason,
      scoringMatrix: analysis.scoringMatrix,
      spreadGuard: analysis.spreadGuard,
      journal: analysis.journal,
      currentCandlePattern: analysis.currentCandlePattern,
      recentCandlePatterns: analysis.recentCandlePatterns,
      smartMoney: analysis.smartMoney,
      volumeHeatmap: analysis.volumeHeatmap,
      confirmation5: analysis.confirmation5,
      ictChecklist7: analysis.ictChecklist7,
      standAside: analysis.standAside,
    };

    for (const sig of analysis.historicalSignals) {
      allHighProbSignals.push({
        ...sig,
        timeframe: tf,
      });
    }
  }

  allHighProbSignals.sort((a, b) => b.time - a.time);

  // H4 + H1 + M15 Master Structure Alignment
  const h4Score = tfMap['4h']?.score ?? 0;
  const h1Score = tfMap['1h']?.score ?? 0;
  const m15Score = tfMap['15m']?.score ?? 0;
  const weightedScore = Math.round(h4Score * 0.35 + h1Score * 0.35 + m15Score * 0.3);

  let masterSignal: SignalDirection = 'WAIT';
  if (weightedScore >= 72) masterSignal = 'STRONG BUY';
  else if (weightedScore >= 48) masterSignal = 'BUY';
  else if (weightedScore <= -72) masterSignal = 'STRONG SELL';
  else if (weightedScore <= -48) masterSignal = 'SELL';

  const bullCount = Object.values(tfMap).filter((x: any) => x.score > 0 && x.gatesPassed >= 4).length;
  const bearCount = Object.values(tfMap).filter((x: any) => x.score < 0 && x.gatesPassed >= 4).length;

  let alignmentSummary = `D1 + H4 + H1 + M15 Structure: ${weightedScore >= 0 ? 'Bullish Bias' : 'Bearish Bias'}`;
  if (bullCount >= 5) alignmentSummary = `Strong Bullish Alignment (${bullCount}/${results.length} TFs Above 50/200 EMA)`;
  else if (bearCount >= 5) alignmentSummary = `Strong Bearish Alignment (${bearCount}/${results.length} TFs Below 50/200 EMA)`;

  const refSession = results.find((r) => r.tf === '15m')?.analysis.session ?? results[0].analysis.session;

  const highConfidenceByTf: Record<string, any[]> = {};
  for (const { tf, analysis } of results) {
    const rawSignals = analysis.historicalSignals || [];
    const lc = analysis.tradeSetup?.entryTiming?.lifecycle;
    const entries: any[] = [];

    // 1. If currently activated, include the active position as Entry #0 (⚡ LIVE ACTIVATED)
    if (lc && lc.isActivated) {
      entries.push({
        isLiveCurrent: true,
        time: lc.activatedTime || Math.floor(Date.now() / 1000),
        timeframe: tf,
        type: lc.direction as 'BUY' | 'SELL',
        grade: analysis.setupGrade,
        probability: analysis.probability,
        confidence: analysis.probability,
        entry: lc.entryPrice,
        stopLoss: lc.stopLoss,
        tp1: lc.tp1,
        tp2: lc.tp2,
        outcome: 'ACTIVE',
        pnlDollarsPerOz: lc.floatingDollarsPerOz || 0,
        isActivated: true,
        activationState: lc.activationState,
        statusBadge: lc.statusBadge,
        pnlStatusText: lc.pnlStatusText,
        distanceToEntryPips: 0,
        reason: lc.summaryText || '4-Confluence Setup',
      });
    }

    // 2. Add all previously activated & completed trades (#1, #2, #3...) in strict chronological order
    for (const s of rawSignals) {
      if (entries.length >= 15) break;
      // Skip if this signal is the active trade we already added above
      if (s.outcome === 'ACTIVE' && entries.some((e) => e.isLiveCurrent && e.isActivated)) {
        continue;
      }
      entries.push(s);
    }

    highConfidenceByTf[tf] = entries;
  }

  // Note: Automatic Telegram broadcasting is handled strictly by the single-flight
  // runAutonomousTelegramScanner() (local 15s loop / /api/cron/telegram-scan), NEVER inside
  // the browser-polled GET /api/mtf endpoint, preventing duplicate spam across tabs & serverless lambdas.

  return c.json({
    symbol: SYMBOL_CONFIGS[symbol].displayName,
    symbolCode: symbol,
    symbolConfig: SYMBOL_CONFIGS[symbol],
    spotQuote: getLatestSpotQuote(symbol),
    session: refSession,
    updatedAt: new Date().toISOString(),
    masterSignal,
    weightedScore,
    alignmentSummary,
    timeframes: tfMap,
    highConfidenceByTf,
    allHighProbSignals: allHighProbSignals.slice(0, 60),
  });
};

app.get('/api/mtf', handleMtf);

// Standardized 16-Field Strategy Signals Endpoint (All 6 Strategies x 15M, 1H, 4H)
app.get('/api/strategies', async (c: any) => {
  try {
    const rawSym = (c.req.query('symbol') || 'XAUUSD').toUpperCase();
    const symbol: SupportedSymbol = (rawSym in SYMBOL_CONFIGS ? rawSym : 'XAUUSD') as SupportedSymbol;
    const tfs: SupportedTimeframe[] = ['15m', '1h', '4h'];
    const analyses: Record<string, any> = {};
    let dataSource = 'LIVE';

    await Promise.all(
      tfs.map(async (tf) => {
        const { candles, source } = await getMarketCandles(symbol, tf);
        if (candles && candles.length > 0) {
          const silver = await getSilverCandles(tf);
          analyses[tf] = analyzeGoldCandles(candles, tf, source, symbol, silver);
          dataSource = source || dataSource;
        }
      })
    );

    const riskMap: Record<string, number> = { '15m': 4.8, '1h': 7.5, '4h': 10.0 };
    const stratDefs = [
      { id: 'ict',           magic: 992701, key: 'ict' },
      { id: 'snr',           magic: 992707, key: 'snr' },
      { id: 'gold_tbs',      magic: 992706, key: 'tbs' },
      { id: 'silver_bullet', magic: 992708, key: 'silverbullet' },
      { id: 'smc',           magic: 992702, key: 'smc' },
      { id: 'order_flow',    magic: 992703, key: 'orderflow' },
      { id: 'heatmap',       magic: 992704, key: 'heatmap' },
      { id: 'price_action',  magic: 992705, key: 'priceaction' },
    ];

    const d4h = analyses['4h'];
    const d1h = analyses['1h'];
    const d15 = analyses['15m'];
    const nowTs = Math.floor(Date.now() / 1000);
    const signals: any[] = [];

    for (const tf of tfs) {
      const a = analyses[tf];
      if (!a) continue;
      const px = Number(a.currentPrice || 0);
      if (!px) continue;
      const risk = riskMap[tf] || 5.0;
      const ict = a.ictStructure || {};
      const liq = a.liquidityLevels || {};
      const hm: any = a.volumeHeatmap || {};
      const sm = a.smartMoney || {};
      const c7 = a.ictChecklist7 || { passedCount: 0, totalCount: 7 };
      const c5 = a.confirmation5 || { passedCount: 0, totalCount: 5 };
      const pred: any = hm.prediction || {};
      const hi = Number(ict.lastSwingHigh || liq.majorResistance || 0);
      const lo = Number(ict.lastSwingLow || liq.majorSupport || 0);
      const pdPct = hi > lo ? Math.max(0, Math.min(100, ((px - lo) / (hi - lo)) * 100)) : 50;
      const buyPct = Number(hm.buyerPressurePct ?? 50);
      const sellPct = 100 - buyPct;

      for (const s of stratDefs) {
        let direction: 'BUY' | 'SELL' | 'NO TRADE' = 'NO TRADE';
        let entryType: 'MARKET' | 'LIMIT' | 'NONE' = 'NONE';
        let entryPrice = px;
        let confidence = 0;
        let checklistScore = `${c5.passedCount}/5`;

        if (s.key === 'ict') {
          checklistScore = `${c7.passedCount}/7`;
          const isEq = pdPct > 48 && pdPct < 52;
          if (!isEq && c7.passedCount >= 5) {
            if (pdPct <= 48 && sellPct < 60) {
              direction = 'BUY';
              entryType = 'LIMIT';
              entryPrice = ict.activeFvgZone?.type === 'BULLISH FVG' ? (ict.activeFvgZone.top + ict.activeFvgZone.bottom) / 2 : Number(liq.majorSupport || px);
              if (Math.abs(entryPrice - px) <= 0.65) { entryPrice = px; entryType = 'MARKET'; }
            } else if (pdPct >= 52 && buyPct < 60) {
              direction = 'SELL';
              entryType = 'LIMIT';
              entryPrice = ict.activeFvgZone?.type === 'BEARISH FVG' ? (ict.activeFvgZone.top + ict.activeFvgZone.bottom) / 2 : Number(liq.majorResistance || px);
              if (Math.abs(entryPrice - px) <= 0.65) { entryPrice = px; entryType = 'MARKET'; }
            }
            confidence = Math.min(96, Math.round((c7.passedCount / 7) * 100));
          }
        } else if (s.key === 'snr') {
          const majRes = Number(liq.majorResistance || 0);
          const majSup = Number(liq.majorSupport || 0);
          const supBroken = majSup > 0 && px < majSup - 0.5;
          const resBroken = majRes > 0 && px > majRes + 0.5;
          const nearSup = majSup > 0 && px - majSup >= -0.5 && px - majSup <= 3.5;
          const nearRes = majRes > 0 && majRes - px >= -0.5 && majRes - px <= 3.5;
          if (supBroken && sellPct >= 55) {
            direction = 'SELL'; entryType = 'MARKET'; entryPrice = px; confidence = 86;
          } else if (resBroken && buyPct >= 55) {
            direction = 'BUY'; entryType = 'MARKET'; entryPrice = px; confidence = 86;
          } else if (nearSup && sellPct < 60) {
            direction = 'BUY'; entryType = Math.abs(px - majSup) <= 0.65 ? 'MARKET' : 'LIMIT'; entryPrice = entryType === 'MARKET' ? px : majSup; confidence = 82;
          } else if (nearRes && buyPct < 60) {
            direction = 'SELL'; entryType = Math.abs(majRes - px) <= 0.65 ? 'MARKET' : 'LIMIT'; entryPrice = entryType === 'MARKET' ? px : majRes; confidence = 82;
          }
        } else if (s.key === 'tbs' && d4h && d1h && d15) {
          const h4B = (Number(d4h.currentPrice) > Number(d4h.indicators?.ema200) && Number(d4h.indicators?.ema50) > Number(d4h.indicators?.ema200)) || String(d4h.ictStructure?.marketStructure || '').includes('UPTREND');
          const h4S = (Number(d4h.currentPrice) < Number(d4h.indicators?.ema200) && Number(d4h.indicators?.ema50) < Number(d4h.indicators?.ema200)) || String(d4h.ictStructure?.marketStructure || '').includes('DOWNTREND');
          const h1B = (Number(d1h.currentPrice) > Number(d1h.indicators?.ema200) && Number(d1h.indicators?.ema50) > Number(d1h.indicators?.ema200)) || String(d1h.ictStructure?.marketStructure || '').includes('UPTREND');
          const h1S = (Number(d1h.currentPrice) < Number(d1h.indicators?.ema200) && Number(d1h.indicators?.ema50) < Number(d1h.indicators?.ema200)) || String(d1h.ictStructure?.marketStructure || '').includes('DOWNTREND');
          const m15Bos = Boolean(d15.smartMoney?.activeBos?.confirmed || (d15.smartMoney?.bosList || []).length > 0);
          const m15Swp = Boolean((d15.smartMoney?.sweeps || []).length > 0 || d15.liquidityLevels?.sweptLevel);
          const m15Dir = d15.currentCandlePattern?.direction;
          if (h4B && !h4S && h1B && !h1S) {
            direction = 'BUY';
            entryType = m15Bos && m15Swp && m15Dir === 'BULLISH' ? 'MARKET' : 'LIMIT';
            entryPrice = entryType === 'MARKET' ? px : Number(d1h.liquidityLevels?.majorSupport || px);
            confidence = Math.min(95, 58 + (m15Swp ? 12 : 0) + (m15Bos ? 14 : 0) + (m15Dir === 'BULLISH' ? 10 : 0));
          } else if (h4S && !h4B && h1S && !h1B) {
            direction = 'SELL';
            entryType = m15Bos && m15Swp && m15Dir === 'BEARISH' ? 'MARKET' : 'LIMIT';
            entryPrice = entryType === 'MARKET' ? px : Number(d1h.liquidityLevels?.majorResistance || px);
            confidence = Math.min(95, 58 + (m15Swp ? 12 : 0) + (m15Bos ? 14 : 0) + (m15Dir === 'BEARISH' ? 10 : 0));
          }
        } else if (s.key === 'silverbullet') {
          const khH = (new Date().getUTCHours() + 7) % 24;
          const inSb = khH === 8 || khH === 16 || khH === 22 || khH === 3;
          const hasStruct = Boolean(sm.activeBos?.confirmed || (sm.mssList || []).length > 0 || (sm.bosList || []).length > 0);
          const fvg = ict.activeFvgZone;
          const hasSwp = Boolean((sm.sweeps || []).length > 0 || liq.sweptLevel);
          if (hasStruct || fvg) {
            const isBull = fvg?.type === 'BULLISH FVG' || (String(ict.marketStructure || '').includes('UPTREND') && fvg?.type !== 'BEARISH FVG');
            direction = isBull ? 'BUY' : 'SELL';
            const ce = fvg ? (fvg.top + fvg.bottom) / 2 : px;
            entryPrice = ce;
            entryType = Math.abs(ce - px) <= 0.55 ? 'MARKET' : 'LIMIT';
            confidence = Math.min(98, 60 + (inSb ? 14 : 4) + (hasStruct ? 10 : 0) + (fvg ? 8 : 0) + (hasSwp ? 6 : 0));
          }
        } else if (s.key === 'smc') {
          const obCnt = (sm.orderBlocks || []).length;
          const fvgCnt = (sm.fvgs || []).length;
          const swpCnt = (sm.sweeps || []).length;
          const conf = Math.min(95, 58 + (sm.activeBos?.confirmed ? 14 : 0) + (obCnt > 0 ? 10 : 0) + (fvgCnt > 0 ? 8 : 0) + (swpCnt > 0 ? 5 : 0));
          if (conf >= 68) {
            direction = String(ict.marketStructure || '').includes('UPTREND') ? 'BUY' : 'SELL';
            entryType = conf >= 80 ? 'MARKET' : 'LIMIT';
            entryPrice = entryType === 'MARKET' ? px : (ict.activeOrderBlock ? (ict.activeOrderBlock.top + ict.activeOrderBlock.bottom) / 2 : px);
            confidence = conf;
          }
        } else if (s.key === 'orderflow') {
          const conf = Math.min(95, Number(pred.confidencePct || Math.round(Math.max(buyPct, sellPct))));
          if (conf >= 68 && (buyPct >= 58 || sellPct >= 58 || pred.bias === 'BULLISH' || pred.bias === 'BEARISH')) {
            direction = (buyPct >= 58 || pred.bias === 'BULLISH') ? 'BUY' : 'SELL';
            entryType = (buyPct >= 58 || sellPct >= 58) ? 'MARKET' : 'LIMIT';
            entryPrice = entryType === 'MARKET' ? px : Number(hm.poc || px);
            confidence = conf;
          }
        } else if (s.key === 'heatmap') {
          const conf = Math.min(95, Number(pred.confidencePct || 0));
          if (conf >= 70 && (pred.bias === 'BULLISH' || pred.bias === 'BEARISH')) {
            direction = pred.bias === 'BULLISH' ? 'BUY' : 'SELL';
            entryType = ((direction === 'BUY' && buyPct >= 58) || (direction === 'SELL' && sellPct >= 58)) ? 'MARKET' : 'LIMIT';
            entryPrice = entryType === 'MARKET' ? px : Number((direction === 'BUY' ? hm.nearestBuyWall?.price : hm.nearestSellWall?.price) || px);
            confidence = conf;
          }
        } else if (s.key === 'priceaction') {
          const e50 = Number(a.indicators?.ema50 || 0);
          const e200 = Number(a.indicators?.ema200 || 0);
          const rsi = Number(a.indicators?.rsi14 || 50);
          const patDir = a.currentCandlePattern?.direction;
          const conf = Math.min(95, Math.round((c5.passedCount / 5) * 90));
          if (px > e50 && e50 > e200 && e50 > 0 && rsi >= 50) {
            direction = 'BUY';
            entryType = conf >= 72 && patDir === 'BULLISH' ? 'MARKET' : 'LIMIT';
            entryPrice = entryType === 'MARKET' ? px : e50;
            confidence = conf;
          } else if (px < e50 && e50 < e200 && e50 > 0 && rsi <= 50) {
            direction = 'SELL';
            entryType = conf >= 72 && patDir === 'BEARISH' ? 'MARKET' : 'LIMIT';
            entryPrice = entryType === 'MARKET' ? px : e50;
            confidence = conf;
          }
        }

        const sl = direction === 'BUY' ? Number((entryPrice - risk).toFixed(2)) : (direction === 'SELL' ? Number((entryPrice + risk).toFixed(2)) : 0);
        const tp = direction === 'BUY' ? Number((entryPrice + risk * 2).toFixed(2)) : (direction === 'SELL' ? Number((entryPrice - risk * 2).toFixed(2)) : 0);
        signals.push({
          strategy_id: s.id,
          magic_number: s.magic,
          symbol,
          timeframe: tf.toUpperCase(),
          direction,
          entry_type: entryType,
          entry_price: direction === 'NO TRADE' ? null : Number(entryPrice.toFixed(2)),
          stop_loss: direction === 'NO TRADE' ? null : sl,
          take_profit: direction === 'NO TRADE' ? null : tp,
          risk_reward: direction === 'NO TRADE' ? null : 2.0,
          confidence,
          checklist_score: checklistScore,
          invalidation_price: direction === 'NO TRADE' ? null : sl,
          signal_status: direction === 'NO TRADE' ? 'WAITING' : (entryType === 'MARKET' ? 'CONFIRMED' : 'PENDING'),
          timestamp: nowTs,
          data_source: dataSource,
        });
      }
    }

    return c.json({ symbol, updatedAt: nowTs, count: signals.length, signals });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});
app.get('/mtf', handleMtf);

interface RadarSignal {
  symbol: SupportedSymbol;
  symbolName: string;
  symbolIcon: string;
  timeframe: SupportedTimeframe;
  direction: 'BUY' | 'SELL';
  grade: 'A+' | 'A' | 'B' | 'C';
  score: number;
  allMandatoryPassed: boolean;
  currentPrice: number;
  entry: number;
  pullbackEntry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  riskPips: number;
  rewardTp1Pips: number;
  rewardTp2Pips: number;
  pipUnit: string;
  proximityState: 'IN_ZONE' | 'APPROACHING' | 'ACTIVE' | 'PENDING' | 'LATE';
  proximityBadge: string;
  distanceToLimitPoints: number;
  distanceToLimitPips: number;
  distanceLabel: string;
  entryTimingState: string;
  isActivated: boolean;
  pnlStatusText: string;
  actionRecommendation: string;
  reason: string;
  candlePattern?: string;
  candleIcon?: string;
}

let cachedRadarData: { timestamp: number; signals: RadarSignal[]; summary: any } | null = null;

const handleRadar = async (c: any) => {
  const now = Date.now();
  if (cachedRadarData && now - cachedRadarData.timestamp < 3000) {
    return c.json({ status: 'ok', cached: true, ...cachedRadarData });
  }

  const allScanResults = await Promise.all(
    ALL_SYMBOLS.flatMap((sym) =>
      ALL_TIMEFRAMES.map(async (tf) => {
        try {
          const { candles, source } = await getMarketCandles(sym, tf);
          const silverCandles = sym === 'XAUUSD' ? await getSilverCandles(tf) : undefined;
          const analysis = analyzeGoldCandles(candles, tf, source, sym, silverCandles);
          return { sym, tf, analysis };
        } catch {
          return null;
        }
      })
    )
  );

  const signals: RadarSignal[] = [];

  for (const item of allScanResults) {
    if (!item) continue;
    const { sym, tf, analysis } = item;
    const cfg = SYMBOL_CONFIGS[sym];
    const ts = analysis.tradeSetup;
    const qm = analysis.scoringMatrix;
    const lc = ts?.entryTiming?.lifecycle;
    const score = qm?.totalScore ?? analysis.score ?? 0;
    const grade = analysis.setupGrade || 'B';
    const isActionable = ts?.isActionable || false;
    const isActivated = lc?.isActivated || false;

    // Strict Stand-Aside Mode: Radar surfaces ONLY qualified locked setups (VALID SETUP / HIGH CONFIDENCE / ACTIVE)
    if (!ts || ts.direction === 'NONE' || !ts.lockedZone || !analysis.standAside?.canTrade) continue;
    if (!isActionable && !isActivated && score < 70) continue;

    const currentPrice = analysis.currentPrice;
    const pullbackEntry = ts.optimalPullbackEntry || ts.entry;
    const pipMultiplier = cfg.pipMultiplier || 10;
    const pointsDiff = Math.abs(currentPrice - pullbackEntry);
    const pipsDiff = Number((pointsDiff * pipMultiplier).toFixed(1));
    const pctDiff = (pointsDiff / currentPrice) * 100;

    let proximityState: 'IN_ZONE' | 'APPROACHING' | 'ACTIVE' | 'PENDING' | 'LATE' = 'PENDING';
    let proximityBadge = '📋 PENDING';
    let distanceLabel = `${pipsDiff} ${cfg.unitLabel}`;
    let actionRecommendation = `Set CE Limit at ${pullbackEntry}`;

    if (isActivated) {
      proximityState = 'ACTIVE';
      proximityBadge = lc.hitTp1 ? '🏆 TP1 HIT' : '⚡ IN FLIGHT';
      distanceLabel = lc.pnlStatusText || 'Trade in Progress';
      actionRecommendation = lc.hitTp1 ? 'TP1 hit! Runner to TP2 active' : 'Position live: manage risk';
    } else if (pctDiff <= 0.08 || pipsDiff <= (sym === 'BTCUSD' ? 20 : 2.5)) {
      proximityState = 'IN_ZONE';
      proximityBadge = '🔥 IN ENTRY ZONE';
      distanceLabel = `${pipsDiff} ${cfg.unitLabel} to CE Limit`;
      actionRecommendation = `⚡ ENTER NOW at $${currentPrice.toFixed(2)} or CE Limit $${pullbackEntry.toFixed(2)}`;
    } else if (pctDiff <= 0.35 || pipsDiff <= (sym === 'BTCUSD' ? 100 : 15)) {
      proximityState = 'APPROACHING';
      proximityBadge = '⏳ APPROACHING';
      distanceLabel = `${pipsDiff} ${cfg.unitLabel} to CE Limit`;
      actionRecommendation = `🎯 Place CE 50% Limit Order at $${pullbackEntry.toFixed(2)}`;
    } else if (ts.entryTiming?.isLate) {
      proximityState = 'LATE';
      proximityBadge = '⚠️ WAIT RETEST';
      distanceLabel = `Moved +${pipsDiff} ${cfg.unitLabel}`;
      actionRecommendation = `Price extended: wait for pullback to $${pullbackEntry.toFixed(2)}`;
    } else {
      proximityState = 'PENDING';
      proximityBadge = '📋 PENDING PULLBACK';
      distanceLabel = `${pipsDiff} ${cfg.unitLabel} to CE Limit`;
      actionRecommendation = `Watch for pullback to $${pullbackEntry.toFixed(2)}`;
    }

    signals.push({
      symbol: sym,
      symbolName: cfg.displayName,
      symbolIcon: cfg.icon,
      timeframe: tf,
      direction: ts.direction === 'LONG' ? 'BUY' : 'SELL',
      grade,
      score,
      allMandatoryPassed: qm?.allMandatoryConfluencesPassed ?? false,
      currentPrice,
      entry: ts.entry,
      pullbackEntry,
      stopLoss: ts.stopLoss,
      tp1: ts.tp1,
      tp2: ts.tp2,
      riskPips: ts.riskPips,
      rewardTp1Pips: ts.rewardTp1Pips,
      rewardTp2Pips: ts.rewardTp2Pips,
      pipUnit: cfg.unitLabel || 'pips',
      proximityState,
      proximityBadge,
      distanceToLimitPoints: Number(pointsDiff.toFixed(2)),
      distanceToLimitPips: pipsDiff,
      distanceLabel,
      entryTimingState: ts.entryTiming?.state || 'WAIT_CONFIRMATION',
      isActivated,
      pnlStatusText: lc?.pnlStatusText || '',
      actionRecommendation,
      reason: analysis.summaryReason || `${tf.toUpperCase()} Confluence Setup`,
      candlePattern: analysis.currentCandlePattern?.badge || '',
      candleIcon: analysis.currentCandlePattern?.icon || '',
    });
  }

  // Sort: Priority 1 = IN_ZONE, Priority 2 = ACTIVE, Priority 3 = APPROACHING, Priority 4 = PENDING, Priority 5 = LATE
  const statePriority: Record<string, number> = {
    IN_ZONE: 1,
    ACTIVE: 2,
    APPROACHING: 3,
    PENDING: 4,
    LATE: 5,
  };

  signals.sort((a, b) => {
    const pA = statePriority[a.proximityState] || 99;
    const pB = statePriority[b.proximityState] || 99;
    if (pA !== pB) return pA - pB;
    return b.score - a.score;
  });

  const summary = {
    totalSignals: signals.length,
    inZoneCount: signals.filter((s) => s.proximityState === 'IN_ZONE').length,
    activeCount: signals.filter((s) => s.proximityState === 'ACTIVE').length,
    approachingCount: signals.filter((s) => s.proximityState === 'APPROACHING').length,
    aPlusCount: signals.filter((s) => s.grade === 'A+' || s.score >= 90).length,
    updatedAt: new Date().toISOString(),
  };

  cachedRadarData = {
    timestamp: now,
    signals,
    summary,
  };

  return c.json({ status: 'ok', cached: false, signals, summary });
};

app.get('/api/radar', handleRadar);
app.get('/radar', handleRadar);

const handleStream = (c: any) => {
  const symbol = parseSymbol(c.req.query('symbol'));
  return streamSSE(c, async (stream) => {
    let closed = false;
    stream.onAbort(() => {
      closed = true;
    });

    const initQuote = getLatestSpotQuote(symbol);
    if (initQuote && initQuote.isLive && initQuote.bid > 0) {
      await stream.writeSSE({
        event: 'tick',
        data: JSON.stringify(initQuote),
      });
    }

    const unsubscribe = subscribeToTicks((quote) => {
      if (!closed && quote.symbol === symbol) {
        void stream.writeSSE({
          event: 'tick',
          data: JSON.stringify(quote),
        });
      }
    });

    while (!closed) {
      await stream.sleep(1000);
    }
    unsubscribe();
  });
};

app.get('/api/stream', handleStream);
app.get('/stream', handleStream);

app.get('/api/d1/status', (c: any) =>
  c.json({ status: 'ok', d1: getD1Status() })
);
app.get('/d1/status', (c: any) =>
  c.json({ status: 'ok', d1: getD1Status() })
);

app.get('/api/d1/entries', (c: any) =>
  c.json({ status: 'ok', d1: getD1Status(), entries: getAllStoredD1Entries() })
);
app.get('/d1/entries', (c: any) =>
  c.json({ status: 'ok', d1: getD1Status(), entries: getAllStoredD1Entries() })
);

app.get('/api/history', (c: any) => {
  const timeframe = c.req.query('timeframe') || 'ALL';
  const outcome = c.req.query('outcome') || 'ALL';
  const grade = c.req.query('grade') || 'ALL';
  const limit = Number(c.req.query('limit')) || 100;
  const report = queryD1TradeHistory({ timeframe, outcome, grade, limit });
  return c.json({ status: 'ok', d1: getD1Status(), ...report });
});
app.get('/history', (c: any) => {
  const timeframe = c.req.query('timeframe') || 'ALL';
  const outcome = c.req.query('outcome') || 'ALL';
  const grade = c.req.query('grade') || 'ALL';
  const limit = Number(c.req.query('limit')) || 100;
  const report = queryD1TradeHistory({ timeframe, outcome, grade, limit });
  return c.json({ status: 'ok', d1: getD1Status(), ...report });
});

app.post('/api/d1/init', async (c: any) => {
  const success = await initD1Database(c.env?.DB);
  return c.json({ status: success ? 'ok' : 'fallback', d1: getD1Status() });
});

// Telegram Channel Integration Endpoints
app.get('/api/telegram/status', (c: any) => c.json(getTelegramStatus()));

app.post('/api/telegram/configure', async (c: any) => {
  try {
    const body = await c.req.json();
    const res = await saveTelegramConfig(body);
    if (!res.success) {
      return c.json({ success: false, error: res.error }, 400);
    }
    return c.json({
      success: true,
      botUsername: res.botUsername,
      status: getTelegramStatus(),
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

app.post('/api/telegram/test', async (c: any) => {
  let customChatId: string | undefined;
  try {
    const body = await c.req.json();
    if (body && body.chatId) customChatId = String(body.chatId).trim();
  } catch {}
  const res = await sendTelegramTestPing(customChatId);
  return c.json(res);
});

app.post('/api/telegram/push-now', async (c: any) => {
  try {
    const rawTf = (c.req.query('tf') || '15m').toLowerCase();
    if (rawTf === '5m' && !c.req.query('force')) {
      return c.json({
        success: false,
        error: 'Standalone 5M broadcast is disabled. 5M is strictly used as entry confirmation for 15M and 1H setups only.',
      }, 200);
    }

    const tf: SupportedTimeframe = rawTf === '1h' ? '1h' : '15m';
    const symbol: SupportedSymbol = 'XAUUSD';
    const uInfo = SYMBOL_CONFIGS[symbol];

    const { candles, source } = await getMarketCandles(symbol, tf);
    const silverCandles = await getSilverCandles(tf);
    const analysis = analyzeGoldCandles(candles, tf, source, symbol, silverCandles);
    const qm = analysis.scoringMatrix;
    const ts = analysis.tradeSetup;
    const sa = analysis.standAside;

    if (!ts || ts.direction === 'NONE' || !ts.lockedZone || !sa?.canTrade) {
      return c.json({
        success: false,
        error: `Strict Stand-Aside Active (${sa?.label || 'NO TRADE'}): ${sa?.reason || 'No qualified institutional POI setup.'}`,
        standAside: sa,
        grade: analysis.setupGrade || 'C',
        score: qm?.totalScore ?? analysis.score,
      }, 200);
    }

    const score = qm?.totalScore ?? analysis.score;
    const prob = analysis.probability;
    const is95Plus = (score >= 95 || prob >= 95) && (analysis.setupGrade === 'A+' || analysis.setupGrade === 'A');

    if (!is95Plus && !c.req.query('force')) {
      return c.json({
        success: false,
        error: `Current ${tf.toUpperCase()} setup is Grade ${analysis.setupGrade || 'C'} (${score}/100 PTS, ${prob}% prob). Telegram push is strictly restricted to 95%+ setups.`,
        grade: analysis.setupGrade || 'C',
        score,
        probability: prob
      }, 200);
    }

    const isConfirmed = ts.entryTiming?.state === 'ENTER_NOW';
    if (!isConfirmed && !c.req.query('force')) {
      return c.json({
        success: false,
        error: `Setup is NOT confirmed yet! Status: ${ts.entryTiming?.badgeText || 'WAITING CONFIRMATION'}. System is waiting for FVG CE 50% mitigation & candle confirmation before pushing.`,
        timingState: ts.entryTiming?.state,
        grade: analysis.setupGrade
      }, 200);
    }

    // Check 5M entry confirmation (user rule: 5mins push confirm entry for 15mins and 1h, only)
    const { candles: candles5m, source: source5m } = await getMarketCandles(symbol, '5m');
    const silverCandles5m = await getSilverCandles('5m');
    const analysis5m = analyzeGoldCandles(candles5m, '5m', source5m, symbol, silverCandles5m);
    const ts5m = analysis5m.tradeSetup;
    const lc5m = ts5m?.entryTiming?.lifecycle;

    const is5mAligned = ts5m && ts5m.direction === ts.direction;
    const is5mConfirmed = is5mAligned && (
      ts5m?.entryTiming?.state === 'ENTER_NOW' ||
      Boolean(lc5m?.isActivated)
    );

    if (!is5mConfirmed && !c.req.query('force')) {
      return c.json({
        success: false,
        error: `5M entry confirmation is pending! 5M state: ${ts5m?.entryTiming?.state || 'UNKNOWN'} (${ts5m?.direction}). Waiting for 5M candle to confirm entry for ${tf.toUpperCase()}.`,
        is5mAligned,
        tf5mDirection: ts5m?.direction,
        tf5mTimingState: ts5m?.entryTiming?.state,
        grade: analysis.setupGrade
      }, 200);
    }

    const isEnterNow = ts.entryTiming?.state === 'ENTER_NOW';
    const entryPrice = isEnterNow ? analysis.currentPrice : (ts.optimalPullbackEntry || ts.entry);
    const orderType = isEnterNow
      ? (ts.direction === 'LONG' ? 'BUY MARKET' : 'SELL MARKET')
      : (ts.direction === 'LONG' ? 'BUY LIMIT (FVG Pullback)' : 'SELL LIMIT (FVG Pullback)');

    const card = formatTelegramSignalCard({
      symbol,
      displayName: uInfo.displayName,
      assetIcon: uInfo.icon,
      timeframe: tf,
      type: ts.direction === 'LONG' ? 'BUY' : 'SELL',
      orderType,
      grade: analysis.setupGrade || 'A',
      probability: analysis.probability || 88,
      score: qm?.totalScore || analysis.score || 85,
      allMandatoryPassed: qm?.allMandatoryConfluencesPassed ?? true,
      entry: entryPrice,
      stopLoss: ts.stopLoss,
      tp1: ts.tp1,
      tp2: ts.tp2,
      riskPips: ts.riskPips,
      rewardTp1Pips: ts.rewardTp1Pips,
      rewardTp2Pips: ts.rewardTp2Pips,
      pipUnit: uInfo.unitLabel || 'pips',
      reason: analysis.summaryReason || `Live Real-Time ${tf.toUpperCase()} SMC Analysis`,
      plannedRiskUsd: ts.v3Config?.plannedRiskUsd || 25,
      positionSize: ts.v3Config?.positionSize || 0.03,
      positionUnit: ts.v3Config?.positionUnit || 'lots',
      smcSuite: analysis.smartMoney?.smcSuite,
      time: Math.floor(Date.now() / 1000),
      entryConfirmedBy5m: is5mConfirmed,
    });

    const res = await sendTelegramMessage(card);
    return c.json({
      success: res.success,
      messageId: res.messageId,
      entry: entryPrice,
      orderType,
      timeframe: tf,
      entryConfirmedBy5m: is5mConfirmed
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

app.post('/api/telegram/broadcast', async (c: any) => {
  try {
    const body = await c.req.json();
    if (!body) return c.json({ success: false, error: 'Missing signal body' }, 400);

    const sym = (body.symbol || 'XAUUSD') as SupportedSymbol;
    const uInfo = SYMBOL_CONFIGS[sym] || SYMBOL_CONFIGS['XAUUSD'];

    const messageHtml = formatTelegramSignalCard({
      symbol: sym,
      displayName: body.displayName || uInfo.displayName,
      assetIcon: body.assetIcon || uInfo.icon,
      timeframe: body.timeframe || '15m',
      type: body.type || 'BUY',
      grade: body.grade || 'A+',
      probability: Number(body.probability || 95),
      score: Number(body.score || 95),
      allMandatoryPassed: body.allMandatoryPassed !== false,
      entry: Number(body.entry || 0),
      stopLoss: Number(body.stopLoss || 0),
      tp1: Number(body.tp1 || 0),
      tp2: Number(body.tp2 || 0),
      riskPips: Number(body.riskPips || 0),
      rewardTp1Pips: Number(body.rewardTp1Pips || 0),
      rewardTp2Pips: Number(body.rewardTp2Pips || 0),
      pipUnit: body.pipUnit || uInfo.unitLabel || 'pips',
      reason: body.reason || 'Manual broadcast from terminal',
      plannedRiskUsd: Number(body.plannedRiskUsd || 25),
      positionSize: body.positionSize,
      positionUnit: body.positionUnit,
      time: body.time,
    });

    const res = await sendTelegramMessage(messageHtml, body.chatId);
    return c.json(res);
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// Per-Strategy Activated Telegram Alert Helper + Deduplication (30-min cooldown per strategy+tf+dir)
// ONLY allow Silver Bullet, ICT, and TBS when activated!
const strategyAlertSentCache = new Map<string, number>();
const STRATEGY_ALERT_COOLDOWN_MS = 30 * 60 * 1000;
const ALLOWED_STRATEGY_TG_TFS = new Set(['15m', '1h', '4h']);

function isAllowedTelegramStrategy(name: string): boolean {
  const s = String(name || '').toLowerCase();
  if (s.includes('silver bullet') || s.includes('silverbullet') || s.includes('silver_bullet')) return true;
  if (s.includes('tbs')) return true;
  if (s.includes('ict') && !s.includes('snr')) return true;
  if (s === '🎯 ict' || s === 'ict') return true;
  return false;
}

async function pushStrategyActivatedTelegram(payload: {
  strategy: string;
  symbol: string;
  timeframe: string;
  direction: 'LONG' | 'SHORT' | 'BUY' | 'SELL';
  orderType: string;
  entry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  confidence: number;
  reason: string;
  confirmed100?: boolean;
  chatId?: string;
}) {
  const cfg = getTelegramStatus();
  if (!cfg.enabled) return { success: false, skipped: true, reason: 'Telegram disabled' };

  if (!isAllowedTelegramStrategy(payload.strategy)) {
    return { success: false, skipped: true, reason: 'Telegram push restricted to Silver Bullet, ICT, and TBS only' };
  }

  const tfLow = String(payload.timeframe || '').toLowerCase();
  if (!ALLOWED_STRATEGY_TG_TFS.has(tfLow)) {
    return { success: false, skipped: true, reason: 'Only 15M, 1H, 4H strategy alerts enabled' };
  }
  if (Number(payload.confidence || 0) < 96) {
    return { success: false, skipped: true, reason: 'Confidence below 96% threshold' };
  }

  const dirNorm = payload.direction === 'LONG' || payload.direction === 'BUY' ? 'BUY' : 'SELL';
  const tfUp = tfLow.toUpperCase();
  const sym = String(payload.symbol || 'XAUUSD').toUpperCase();
  const key = `${payload.strategy}|${sym}|${tfUp}|${dirNorm}`;
  const now = Date.now();
  const lastSent = strategyAlertSentCache.get(key) || 0;
  if (now - lastSent < STRATEGY_ALERT_COOLDOWN_MS) {
    return { success: true, skipped: true, reason: 'Cooldown active' };
  }

  const entry = Number(payload.entry || 0);
  const sl = Number(payload.stopLoss || 0);
  const tp1 = Number(payload.tp1 || 0);
  const tp2 = Number(payload.tp2 || 0);
  if (!entry || !sl || !tp1) return { success: false, skipped: true, reason: 'Invalid levels' };

  const risk = Math.abs(entry - sl);
  const dirIcon = dirNorm === 'BUY' ? '🟢 BUY / LONG' : '🔴 SELL / SHORT';
  const esc = (s: string) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const html = [
    `⚡ <b>ENTRY ACTIVATED — ${esc(payload.strategy)}</b>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🪙 <b>${esc(sym)}</b> | ⏱ <b>${esc(tfUp)}</b>`,
    `${dirIcon} • <code>${esc(payload.orderType || 'ACTIVE')}</code>`,
    `📊 <b>Strategy:</b> ${esc(payload.strategy)} (<b>${Math.min(98, Math.round(Number(payload.confidence || 96)))}% Conf</b>)`,
    ``,
    `📍 <b>Entry:</b> <code>$${entry.toFixed(2)}</code>`,
    `🛑 <b>SL:</b> <code>$${sl.toFixed(2)}</code> (-$${risk.toFixed(2)})`,
    `🎯 <b>TP1 (1:2):</b> <code>$${tp1.toFixed(2)}</code> (+$${(risk * 2).toFixed(2)})`,
    `🚀 <b>TP2 (1:3):</b> <code>$${tp2.toFixed(2)}</code> (+$${(risk * 3).toFixed(2)})`,
    ``,
    `💡 <i>${esc(payload.reason || 'Live strategy activation')}</i>`,
  ].join('\n');

  strategyAlertSentCache.set(key, now);
  const res = await sendTelegramMessage(html, payload.chatId);
  if (!res.success) strategyAlertSentCache.delete(key);
  return res;
}

app.post('/api/telegram/strategy-alert', async (c: any) => {
  try {
    const body = await c.req.json();
    const res = await pushStrategyActivatedTelegram({
      strategy: String(body.strategy || 'Strategy'),
      symbol: String(body.symbol || 'XAUUSD'),
      timeframe: String(body.timeframe || '15m'),
      direction: body.direction === 'SHORT' || body.direction === 'SELL' ? 'SHORT' : 'LONG',
      orderType: String(body.orderType || 'ACTIVE'),
      entry: Number(body.entry || 0),
      stopLoss: Number(body.stopLoss || 0),
      tp1: Number(body.tp1 || 0),
      tp2: Number(body.tp2 || 0),
      confidence: Number(body.confidence || 100),
      reason: String(body.reason || ''),
      confirmed100: Boolean(body.confirmed100),
      chatId: body.chatId,
    });
    return c.json(res);
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// Google Sheets Trade Logger — Silver Bullet & TBS ONLY (Activation Insert + TP1/TP2/SL Outcome Update)
// Persisted to data/sheet_active_trades.json so server restarts NEVER lose track of locked/active sheet rows!
const silverBulletSheetCache = new Map<string, number>();
const SILVER_BULLET_SHEET_COOLDOWN_MS = 30 * 60 * 1000;
const SHEET_ACTIVE_TRADES_FILE = 'data/sheet_active_trades.json';

type TrackedSheetTrade = {
  tradeId: string;
  strategy: 'Silver Bullet' | 'TBS';
  symbol: string;
  timeframe: string;
  session: string;
  direction: 'BUY' | 'SELL';
  orderType: string;
  entry: number;
  sl: number;
  tp1: number;
  tp2: number;
  risk: number;
  confidence: number;
  result: 'ACTIVE' | 'TP1' | 'TP2' | 'SL';
};

const activeSilverBulletTrades = new Map<string, TrackedSheetTrade>();

function loadPersistedSheetTrades() {
  try {
    if (!fs.existsSync(SHEET_ACTIVE_TRADES_FILE)) return;
    const raw = fs.readFileSync(SHEET_ACTIVE_TRADES_FILE, 'utf8');
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (!item || !item.tradeId || !item.trackKey) continue;
      if (item.result === 'TP2' || item.result === 'SL') continue;
      activeSilverBulletTrades.set(String(item.trackKey), {
        tradeId: String(item.tradeId),
        strategy: item.strategy === 'TBS' ? 'TBS' : 'Silver Bullet',
        symbol: String(item.symbol || 'XAUUSD'),
        timeframe: String(item.timeframe || '15M'),
        session: String(item.session || 'Silver Bullet'),
        direction: item.direction === 'BUY' ? 'BUY' : 'SELL',
        orderType: String(item.orderType || 'MARKET'),
        entry: Number(item.entry || 0),
        sl: Number(item.sl || 0),
        tp1: Number(item.tp1 || 0),
        tp2: Number(item.tp2 || 0),
        risk: Number(item.risk || 0),
        confidence: Number(item.confidence || 0),
        result: item.result === 'TP1' ? 'TP1' : 'ACTIVE',
      });
    }
  } catch { /* ignore read errors on read-only FS */ }
}

function savePersistedSheetTrades() {
  try {
    if (!fs.existsSync('data')) fs.mkdirSync('data', { recursive: true });
    const rows = Array.from(activeSilverBulletTrades.entries()).map(([trackKey, tr]) => ({ trackKey, ...tr }));
    fs.writeFileSync(SHEET_ACTIVE_TRADES_FILE, JSON.stringify(rows, null, 2), 'utf8');
  } catch { /* ignore write errors on read-only FS (e.g. Vercel) */ }
}

loadPersistedSheetTrades();

function isAllowedSheetStrategy(raw: any): boolean {
  const s = String(raw || '').toLowerCase();
  return s.includes('tbs') || s.includes('silver bullet') || s.includes('silverbullet') || s.includes('silver_bullet');
}

function normalizeSheetStrategy(raw: any): 'Silver Bullet' | 'TBS' {
  const s = String(raw || '').toLowerCase();
  if (s.includes('tbs')) return 'TBS';
  return 'Silver Bullet';
}

function getSilverBulletSheetWebhookUrl(customUrl?: string): string {
  const fromClient = String(customUrl || '').trim();
  if (fromClient && /^https:\/\/script\.google\.com\/macros\/s\//i.test(fromClient)) {
    return fromClient;
  }
  return String(process.env.GOOGLE_SHEET_WEBHOOK_URL || process.env.SILVER_BULLET_SHEET_URL || '').trim();
}

function formatUtc7Now(): string {
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`;
}

function getSilverBulletSessionUtc7(): string {
  const h = new Date(Date.now() + 7 * 3600 * 1000).getUTCHours();
  if (h === 8) return 'Asia Silver Bullet (08:00-09:00 UTC+7)';
  if (h === 16) return 'London Silver Bullet (16:00-17:00 UTC+7)';
  if (h === 22) return 'NY AM Silver Bullet (22:00-23:00 UTC+7)';
  if (h === 3) return 'NY PM Silver Bullet (03:00-04:00 UTC+7)';
  return 'Outside SB Window';
}

function normalizeSbResult(raw: any): 'ACTIVE' | 'TP1' | 'TP2' | 'SL' {
  const s = String(raw || 'ACTIVE').toUpperCase();
  if (s.includes('TP2')) return 'TP2';
  if (s.includes('TP1')) return 'TP1';
  if (s === 'SL' || s.includes('SL_') || s.includes('STOP')) return 'SL';
  return 'ACTIVE';
}

async function pushSilverBulletToGoogleSheet(payload: {
  rows?: any[];
  tradeId?: string;
  strategy?: string;
  symbol?: string;
  timeframe?: string;
  session?: string;
  direction?: string;
  orderType?: string;
  entry?: number;
  stopLoss?: number;
  tp1?: number;
  tp2?: number;
  risk?: number;
  confidence?: number;
  result?: string;
  status?: string;
  exitPrice?: number;
  closedAt?: string;
  reason?: string;
  source?: string;
  auto?: boolean;
  webhookUrl?: string;
}) {
  const webhookUrl = getSilverBulletSheetWebhookUrl(payload.webhookUrl);
  if (!webhookUrl) {
    return { success: false, skipped: true, error: 'Google Sheet Webhook URL not configured. Set ⚙️ Sheet URL or GOOGLE_SHEET_WEBHOOK_URL.' };
  }

  const rawRows = Array.isArray(payload.rows) && payload.rows.length > 0 ? payload.rows : [payload];
  const now = Date.now();
  const tsUtc7 = formatUtc7Now();
  const defSession = getSilverBulletSessionUtc7();

  const preparedRows: any[] = [];
  for (const r of rawRows) {
    const sym = String(r.symbol || payload.symbol || 'XAUUSD').toUpperCase();
    const tf = String(r.timeframe || payload.timeframe || '15M').toUpperCase();
    const dirRaw = String(r.direction || payload.direction || 'BUY').toUpperCase();
    const dir = dirRaw === 'LONG' ? 'BUY' : dirRaw === 'SHORT' ? 'SELL' : dirRaw;
    const entry = Number(r.entry || 0);
    const sl = Number(r.stopLoss || r.sl || 0);
    const tp1 = Number(r.tp1 || 0);
    const tp2 = Number(r.tp2 || 0);
    const risk = r.risk != null ? Number(r.risk) : Math.abs(entry - sl);
    const result = normalizeSbResult(r.result || r.status || payload.result || payload.status);
    const rawStrat = r.strategy || payload.strategy || 'Silver Bullet';
    if (!isAllowedSheetStrategy(rawStrat)) continue;
    const confNum = Math.round(Number(r.confidence ?? payload.confidence ?? 0));
    if (result === 'ACTIVE' && confNum < 95) continue;
    const strategy = normalizeSheetStrategy(rawStrat);
    const prefix = strategy === 'TBS' ? 'TBS' : 'SB';
    const tradeId = String(r.tradeId || payload.tradeId || `${prefix}-${tf}-${dir}-${now}`);
    const exitPrice = Number(r.exitPrice || payload.exitPrice || 0);

    // Dedupe only identical (tradeId + result) pushes; allow ACTIVE -> TP1 -> TP2 / SL transitions immediately
    if (payload.auto) {
      const dedupeKey = `${prefix}|${tradeId}|${result}`;
      const last = silverBulletSheetCache.get(dedupeKey) || 0;
      if (now - last < SILVER_BULLET_SHEET_COOLDOWN_MS) continue;
      silverBulletSheetCache.set(dedupeKey, now);
    }

    preparedRows.push({
      tradeId,
      strategy,
      timestamp: r.timestamp || tsUtc7,
      symbol: sym,
      timeframe: tf,
      session: r.session || payload.session || defSession,
      direction: dir,
      orderType: String(r.orderType || payload.orderType || 'MARKET'),
      entry: entry ? Number(entry.toFixed(2)) : 0,
      stopLoss: sl ? Number(sl.toFixed(2)) : 0,
      tp1: tp1 ? Number(tp1.toFixed(2)) : 0,
      tp2: tp2 ? Number(tp2.toFixed(2)) : 0,
      risk: risk ? Number(risk.toFixed(2)) : 0,
      confidence: Math.round(Number(r.confidence ?? payload.confidence ?? 0)),
      result,
      exitPrice: exitPrice ? Number(exitPrice.toFixed(2)) : '',
      closedAt: result !== 'ACTIVE' ? (r.closedAt || payload.closedAt || tsUtc7) : '',
      reason: String(r.reason || payload.reason || ''),
      source: String(r.source || payload.source || strategy),
    });
  }

  if (preparedRows.length === 0) {
    return { success: true, skipped: true, rowsInserted: 0, rowsUpdated: 0, reason: 'Already synced' };
  }

  const resp = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({ rows: preparedRows }),
  });

  const text = await resp.text();
  let parsed: any = null;
  try { parsed = JSON.parse(text); } catch { /* Apps Script may return HTML on auth error */ }

  if (!resp.ok || (parsed && parsed.success === false)) {
    return {
      success: false,
      error: (parsed && parsed.error) ? parsed.error : `HTTP ${resp.status}: Check Apps Script Web App access is set to "Anyone"`,
    };
  }

  return {
    success: true,
    rowsInserted: parsed?.rowsInserted ?? preparedRows.length,
    rowsUpdated: parsed?.rowsUpdated ?? 0,
    sheetName: parsed?.sheetName || 'Silver Bullet',
  };
}

app.get('/api/sheets/silver-bullet/status', (c: any) => {
  const configured = Boolean(getSilverBulletSheetWebhookUrl());
  return c.json({ configured });
});

// Real-Time Google Sheet Reader (for Live Sheet Log & Win Rate UI)
const DEFAULT_SHEET_ID = process.env.GOOGLE_SHEET_ID || '1iAw83IVmTzOV2IY8UtCywDXvOPhXoZ0I_ktdEjPTNgQ';
let liveSheetCache: { ts: number; data: any } | null = null;

function buildSheetSummary(trades: any[], spotPrice: number) {
  let active = 0, tp1 = 0, tp2 = 0, sl = 0, netR = 0;
  const byStrat: Record<string, { name: string; total: number; active: number; tp1: number; tp2: number; sl: number; netR: number; winRate: number }> = {
    'Silver Bullet': { name: 'Silver Bullet', total: 0, active: 0, tp1: 0, tp2: 0, sl: 0, netR: 0, winRate: 0 },
    'TBS':           { name: 'TBS',           total: 0, active: 0, tp1: 0, tp2: 0, sl: 0, netR: 0, winRate: 0 },
  };
  const byTf: Record<string, { tf: string; total: number; active: number; tp1: number; tp2: number; sl: number; netR: number; winRate: number }> = {
    '15M': { tf: '15M', total: 0, active: 0, tp1: 0, tp2: 0, sl: 0, netR: 0, winRate: 0 },
    '1H':  { tf: '1H',  total: 0, active: 0, tp1: 0, tp2: 0, sl: 0, netR: 0, winRate: 0 },
    '4H':  { tf: '4H',  total: 0, active: 0, tp1: 0, tp2: 0, sl: 0, netR: 0, winRate: 0 },
  };

  const enriched = trades.map((t) => {
    const res = normalizeSbResult(t.result);
    const strat = String(t.tradeId || '').startsWith('TBS-') || String(t.strategy || '').toLowerCase().includes('tbs') ? 'TBS' : 'Silver Bullet';
    const tf = String(t.timeframe || '').toUpperCase();
    const entry = Number(t.entry || 0);
    const rVal = res === 'TP2' ? 3 : (res === 'TP1' ? 2 : (res === 'SL' ? -1 : null));
    const floatPnl = (res === 'ACTIVE' && spotPrice > 0 && entry > 0)
      ? Math.round(((String(t.direction).toUpperCase() === 'BUY' ? (spotPrice - entry) : (entry - spotPrice)) * 100)) / 100
      : null;

    if (res === 'TP2') { tp2++; netR += 3; }
    else if (res === 'TP1') { tp1++; netR += 2; }
    else if (res === 'SL') { sl++; netR -= 1; }
    else active++;

    const sb = byStrat[strat];
    if (sb) {
      sb.total++;
      if (res === 'TP2') { sb.tp2++; sb.netR += 3; }
      else if (res === 'TP1') { sb.tp1++; sb.netR += 2; }
      else if (res === 'SL') { sb.sl++; sb.netR -= 1; }
      else sb.active++;
    }
    const tb = byTf[tf];
    if (tb) {
      tb.total++;
      if (res === 'TP2') { tb.tp2++; tb.netR += 3; }
      else if (res === 'TP1') { tb.tp1++; tb.netR += 2; }
      else if (res === 'SL') { tb.sl++; tb.netR -= 1; }
      else tb.active++;
    }

    return { ...t, strategy: strat, result: res, resultR: rVal, floatPnl };
  });

  const wins = tp1 + tp2;
  const closed = wins + sl;
  const winRate = closed > 0 ? Math.round((wins / closed) * 1000) / 10 : 0;

  for (const k of Object.keys(byStrat)) {
    const b = byStrat[k];
    const c = b.tp1 + b.tp2 + b.sl;
    b.winRate = c > 0 ? Math.round(((b.tp1 + b.tp2) / c) * 1000) / 10 : 0;
  }
  for (const k of Object.keys(byTf)) {
    const b = byTf[k];
    const c = b.tp1 + b.tp2 + b.sl;
    b.winRate = c > 0 ? Math.round(((b.tp1 + b.tp2) / c) * 1000) / 10 : 0;
  }

  // Strict DESC ordering: newest Activated At first (tie-break by latest Trade ID / sheet row)
  const sortedDesc = enriched
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const ta = String(a.item.activatedAt || '');
      const tb = String(b.item.activatedAt || '');
      if (tb !== ta) return tb.localeCompare(ta);
      return b.idx - a.idx;
    })
    .map((x) => x.item);

  return {
    summary: { total: sortedDesc.length, active, closed, tp1, tp2, wins, sl, winRate, netR },
    byStrategy: Object.values(byStrat),
    byTimeframe: Object.values(byTf),
    trades: sortedDesc,
  };
}

app.get('/api/sheets/live', async (c: any) => {
  try {
    const force = c.req.query('refresh') === '1';
    if (!force && liveSheetCache && Date.now() - liveSheetCache.ts < 10000) {
      return c.json(liveSheetCache.data);
    }

    const sq: any = getLatestSpotQuote('XAUUSD');
    const spot = Number(sq?.bid ?? sq?.mid ?? sq?.price ?? 0);
    let rawTrades: any[] = [];
    let readSource = 'Apps Script';

    // 1. Try Apps Script ?action=read first (works 24/7 on Vercel + locally)
    const webhookUrl = getSilverBulletSheetWebhookUrl(c.req.query('webhookUrl'));
    if (webhookUrl) {
      try {
        const sep = webhookUrl.includes('?') ? '&' : '?';
        const resp = await fetch(`${webhookUrl}${sep}action=read`, { redirect: 'follow' });
        if (resp.ok) {
          const json: any = await resp.json();
          if (json && json.ok && Array.isArray(json.trades)) {
            rawTrades = json.trades;
          }
        }
      } catch { /* fallback to gsheets CLI */ }
    }

    // 2. Fallback: read directly via gsheets CLI (instant local real-time sync)
    if (rawTrades.length === 0 && !process.env.VERCEL && DEFAULT_SHEET_ID) {
      try {
        const { stdout } = await execFileAsync('gsheets', ['readonly', 'read', DEFAULT_SHEET_ID, '"Silver Bullet!A1:R250"'], { shell: true, timeout: 10000 });
        const lines = String(stdout || '').split(/\r?\n/).filter(Boolean);
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split('\t');
          const tid = String(cols[0] || '').trim();
          if (!tid || (!tid.startsWith('SB-') && !tid.startsWith('TBS-'))) continue;
          rawTrades.push({
            tradeId: tid,
            activatedAt: String(cols[1] || ''),
            symbol: String(cols[2] || 'XAUUSD'),
            timeframe: String(cols[3] || ''),
            session: String(cols[4] || ''),
            direction: String(cols[5] || ''),
            orderType: String(cols[6] || ''),
            entry: Number(cols[7] || 0),
            sl: Number(cols[8] || 0),
            tp1: Number(cols[9] || 0),
            tp2: Number(cols[10] || 0),
            risk: Number(cols[11] || 0),
            confidence: Number(cols[12] || 0),
            result: String(cols[13] || 'ACTIVE'),
            exitPrice: cols[14] ? Number(cols[14]) : null,
            resultR: cols[15] !== undefined && cols[15] !== '' ? Number(cols[15]) : null,
            closedAt: String(cols[16] || ''),
            strategy: String(cols[17] || (tid.startsWith('TBS-') ? 'TBS' : 'Silver Bullet')),
          });
        }
        readSource = 'Google Sheets Live';
      } catch { /* ignore if gsheets CLI unavailable */ }
    }

    const built = buildSheetSummary(rawTrades, spot);
    const payload = {
      ok: true,
      readSource,
      spotPrice: spot,
      sheetUrl: `https://docs.google.com/spreadsheets/d/${DEFAULT_SHEET_ID}/edit`,
      updatedAt: formatUtc7Now(),
      ...built,
    };
    liveSheetCache = { ts: Date.now(), data: payload };
    return c.json(payload);
  } catch (err: any) {
    return c.json({ ok: false, error: err?.message || 'Failed to read Google Sheet' }, 500);
  }
});

app.post('/api/sheets/silver-bullet', async (c: any) => {
  try {
    const body = await c.req.json();
    const res = await pushSilverBulletToGoogleSheet(body || {});
    return c.json(res, res.success || res.skipped ? 200 : 400);
  } catch (err: any) {
    return c.json({ success: false, error: err?.message || 'Failed to save to Google Sheet' }, 500);
  }
});

// MT5 Real-Time Integration & Bridge Endpoints
let latestAutoTraderStatus: any = {
  connected: false,
  statusText: 'DISCONNECTED (Start START_MT5_AUTO.bat)',
  updatedAt: 0,
};

app.get('/api/mt5/status', (c: any) => c.json(getMt5Status()));
app.get('/mt5/status', (c: any) => c.json(getMt5Status()));

app.get('/api/mt5/autotrader', (c: any) => {
  const stale = !latestAutoTraderStatus.updatedAt || (Date.now() - latestAutoTraderStatus.updatedAt > 15000);
  return c.json({
    ...latestAutoTraderStatus,
    connected: !stale && Boolean(latestAutoTraderStatus.connected),
  });
});

app.post('/api/mt5/autotrader', async (c: any) => {
  try {
    const body = await c.req.json();
    latestAutoTraderStatus = { ...body, updatedAt: Date.now() };
    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 400);
  }
});

app.post('/api/mt5/feed', async (c: any) => {
  try {
    const body = await c.req.json();
    const res = ingestMt5Feed(body);
    return c.json(res);
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 400);
  }
});
app.post('/mt5/feed', async (c: any) => {
  try {
    const body = await c.req.json();
    const res = ingestMt5Feed(body);
    return c.json(res);
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 400);
  }
});

app.get('/api/mt5/ea', (c: any) => {
  return c.text(MQL5_EA_SCRIPT, 200, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Disposition': 'attachment; filename="IndecatorBridge.mq5"',
  });
});

app.get('/api/mt5/python', (c: any) => {
  return c.text(PYTHON_MT5_SCRIPT, 200, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Disposition': 'attachment; filename="mt5_bridge.py"',
  });
});

const handleHealth = (c: any) => {
  const symbol = parseSymbol(c.req.query('symbol'));
  return c.json({
    status: 'ok',
    service: 'multi-asset-4-confluence-master-strategy',
    symbol,
    spotQuote: getLatestSpotQuote(symbol),
    d1Database: getD1Status(),
  });
};

app.get('/api/health', handleHealth);
app.get('/health', handleHealth);

const port = Number(process.env.PORT) || 3000;

if (!process.env.VERCEL) {
  serve(
    {
      fetch: app.fetch,
      port,
    },
    (info) => {
      console.log(`✨ Multi-Asset (Gold & Crypto) 4-Confluence Terminal running at http://localhost:${info.port}`);
    }
  );
}

// Autonomous 24/7 High-Confidence Scanner for Telegram Channel Alerts
let isScanningTelegram = false;
async function pushStrategyOutcomeTelegram(tr: TrackedSheetTrade, outcome: 'TP1' | 'TP2' | 'SL', exitPx: number) {
  const cfg = getTelegramStatus();
  if (!cfg.enabled) return;
  const key = `OUTCOME|${tr.tradeId}|${outcome}`;
  if (strategyAlertSentCache.has(key)) return;
  strategyAlertSentCache.set(key, Date.now());

  const esc = (s: string) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const stratIcon = tr.strategy === 'TBS' ? '📐 TBS' : '🔫 Silver Bullet';
  const dirIcon = tr.direction === 'BUY' ? '🟢 BUY' : '🔴 SELL';
  const header =
    outcome === 'TP2'
      ? `🚀 <b>TP2 FULL TARGET HIT (+3R) — ${esc(stratIcon)}</b>`
      : outcome === 'TP1'
        ? `🎯 <b>TP1 HIT (+2R) — ${esc(stratIcon)}</b>`
        : `🛑 <b>STOP LOSS HIT (-1R) — ${esc(stratIcon)}</b>`;

  const pnlMove = tr.direction === 'BUY' ? (exitPx - tr.entry) : (tr.entry - exitPx);
  const pnlStr = `${pnlMove >= 0 ? '+' : '-'}$${Math.abs(pnlMove).toFixed(2)}`;
  const rStr = outcome === 'TP2' ? '+3R' : outcome === 'TP1' ? '+2R' : '-1R';

  const html = [
    header,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🪙 <b>${esc(tr.symbol)}</b> | ⏱ <b>${esc(tr.timeframe)}</b> | ${dirIcon}`,
    `📍 <b>Entry:</b> <code>$${tr.entry.toFixed(2)}</code> → <b>Exit:</b> <code>$${exitPx.toFixed(2)}</code>`,
    `🛑 <b>SL:</b> <code>$${tr.sl.toFixed(2)}</code> | 🎯 <b>TP1:</b> <code>$${tr.tp1.toFixed(2)}</code> | 🚀 <b>TP2:</b> <code>$${tr.tp2.toFixed(2)}</code>`,
    `💰 <b>Result:</b> <b>${outcome} (${rStr} • ${pnlStr})</b>`,
    `🆔 <code>${esc(tr.tradeId)}</code>`,
  ].join('\n');

  await sendTelegramMessage(html).catch(() => {});
}

async function runAutonomousTelegramScanner() {
  if (isScanningTelegram) return;
  const cfg = getTelegramStatus();
  const hasSheet = Boolean(getSilverBulletSheetWebhookUrl());
  if ((!cfg.enabled || !cfg.autoBroadcast) && !hasSheet) return;

  isScanningTelegram = true;
  try {
    const symbol: SupportedSymbol = 'XAUUSD';
    const uInfo = SYMBOL_CONFIGS[symbol];
  const scanBase: SupportedTimeframe[] = ['15m', '1h', '4h', '1d'];
    const allowedTfs = Array.from(new Set([...scanBase, ...(cfg.allowedTimeframes || [])]))
      .filter((t): t is SupportedTimeframe => ALL_TIMEFRAMES.includes(t as SupportedTimeframe));
    const scanTfs: SupportedTimeframe[] = allowedTfs.length > 0 ? allowedTfs : scanBase;
    const tfAnalysesMap: Record<string, any> = {};

    for (const tf of scanTfs) {
      const { candles, source } = await getMarketCandles(symbol, tf);
      if (!candles || candles.length === 0) continue;
      const silverCandles = await getSilverCandles(tf);
      const analysis = analyzeGoldCandles(candles, tf, source, symbol, silverCandles);
      tfAnalysesMap[tf] = analysis;
      const qm = analysis.scoringMatrix;
      const ts = analysis.tradeSetup;
      const lz = ts?.lockedZone;
      const lc = ts?.entryTiming?.lifecycle;
      const conf5 = analysis.confirmation5;

      // 1. Pre-activation generic broadcasts disabled — Telegram pushes ONLY when Silver Bullet, ICT, or TBS activates!

      // 2. PUSH ACTIVATION (once when the locked entry is tapped & goes live)
      if (lz && (lz.status === 'ACTIVE' || lz.status === 'TP1_HIT')) {
        const dirType: 'BUY' | 'SELL' = lz.direction === 'LONG' ? 'BUY' : 'SELL';
        const actTime = lz.activatedTime || Math.floor(Date.now() / 1000);
        const richMeta = {
          stopLoss: lz.stopLoss,
          beTrigger: lz.beTrigger,
          tp1: lz.tp1,
          tp2: lz.tp2,
          zoneType: lz.zoneType,
          grade: analysis.setupGrade || 'A+',
          conf5Passed: conf5?.passedCount,
        };

        await checkAndBroadcastMilestone({
          symbol,
          displayName: uInfo.displayName,
          assetIcon: uInfo.icon,
          timeframe: tf,
          type: dirType,
          stage: 'ACTIVATED',
          entry: lz.entry,
          targetPrice: lz.tp1,
          ...richMeta,
          signalTime: actTime,
          pips: 0,
          rrRatio: lz.rrRatio,
          pipUnit: uInfo.unitLabel || 'pips',
        });

        // 3. PUSH BE PROTECTED (once when SL moves to Breakeven at +1R)
        if (lz.beLocked) {
          await checkAndBroadcastMilestone({
            symbol,
            displayName: uInfo.displayName,
            assetIcon: uInfo.icon,
            timeframe: tf,
            type: dirType,
            stage: 'BE_LOCKED',
            entry: lz.entry,
            targetPrice: lz.entry,
            ...richMeta,
            signalTime: actTime,
            pips: 0,
            rrRatio: lz.rrRatio,
            pipUnit: uInfo.unitLabel || 'pips',
          });
        }

        // 4. PUSH TP1 HIT (1:2 target reached)
        if (lz.status === 'TP1_HIT') {
          await checkAndBroadcastMilestone({
            symbol,
            displayName: uInfo.displayName,
            assetIcon: uInfo.icon,
            timeframe: tf,
            type: dirType,
            stage: 'TP1',
            entry: lz.entry,
            targetPrice: lz.tp1,
            ...richMeta,
            signalTime: actTime,
            pips: Math.abs(lz.tp1 - lz.entry) * (uInfo.pipMultiplier || 10),
            rrRatio: lz.rrRatio,
            pipUnit: uInfo.unitLabel || 'pips',
          });
        }
      }

      // 4b. PUSH PER-STRATEGY ACTIVATED ALERTS IMMEDIATELY (15M, 1H, 4H — All 6 Strategies, >= 68% Conf)
      if (ALLOWED_STRATEGY_TG_TFS.has(tf)) try {
        const px = Number(analysis.currentPrice || 0);
        if (px > 0) {
          const tfRiskMap: Record<string, number> = { '1m': 1.5, '5m': 2.8, '15m': 4.8, '1h': 7.5, '4h': 11.0, '1d': 16.0 };
          const risk = tfRiskMap[tf] || 4.8;
          const ict = analysis.ictStructure;
          const liq = analysis.liquidityLevels;
          const hm: any = analysis.volumeHeatmap || {};
          const sm = analysis.smartMoney;
          const c7 = analysis.ictChecklist7 || { passedCount: 0, totalCount: 7 };
          const c5 = analysis.confirmation5 || { passedCount: 0, totalCount: 5 };
          const pred: any = hm.prediction || {};

          const stratChecks: Array<{
            strategy: string;
            dir: 'LONG' | 'SHORT';
            orderType: string;
            entry: number;
            conf: number;
            reason: string;
          }> = [];

          // 1. 🎯 ICT (Institutional ICT — ONLY on activation)
          const hi = Number(ict?.lastSwingHigh || liq?.majorResistance || 0);
          const lo = Number(ict?.lastSwingLow || liq?.majorSupport || 0);
          const pdPct = hi > lo ? Math.max(0, Math.min(100, ((px - lo) / (hi - lo)) * 100)) : 50;
          const ictDir: 'LONG' | 'SHORT' = (ts.direction === 'LONG' || pdPct <= 48) ? 'LONG' : 'SHORT';
          let ictEntry = px;
          if (ictDir === 'LONG' && ict?.activeFvgZone?.type === 'BULLISH FVG') ictEntry = (ict.activeFvgZone.top + ict.activeFvgZone.bottom) / 2;
          else if (ictDir === 'SHORT' && ict?.activeFvgZone?.type === 'BEARISH FVG') ictEntry = (ict.activeFvgZone.top + ict.activeFvgZone.bottom) / 2;
          const ictConf = Math.min(96, Math.max(55, Math.round((c7.passedCount / 7) * 100)));
          if (Math.abs(ictEntry - px) <= 0.45 && ictConf >= 65) {
            stratChecks.push({
              strategy: '🎯 ICT',
              dir: ictDir,
              orderType: ictDir === 'LONG' ? 'BUY MARKET (ICT)' : 'SELL MARKET (ICT)',
              entry: ictEntry,
              conf: ictConf,
              reason: `${c7.passedCount}/7 ICT • ${pdPct >= 55 ? 'PREMIUM' : pdPct <= 45 ? 'DISCOUNT' : 'EQ'} (${pdPct.toFixed(0)}%) • S:$${Number(liq?.majorSupport || 0).toFixed(2)} / R:$${Number(liq?.majorResistance || 0).toFixed(2)}`,
            });
          }

          // 2. 📐 GOLD PRECISION TBS (Trend + BOS + Supply/Demand — ONLY on activation)
          const tbsE50 = Number(analysis.indicators?.ema50 || 0);
          const tbsE200 = Number(analysis.indicators?.ema200 || 0);
          const tbsBull = (px > tbsE200 && tbsE50 > tbsE200 && tbsE200 > 0) || (ict?.marketStructure || '').includes('UPTREND');
          const tbsBear = (px < tbsE200 && tbsE50 < tbsE200 && tbsE200 > 0) || (ict?.marketStructure || '').includes('DOWNTREND');
          const tbsBos = Boolean(sm?.activeBos?.confirmed || (sm?.bosList || []).length > 0);
          const tbsSwp = Boolean((sm?.sweeps || []).length > 0 || liq?.sweptLevel);
          const tbsPat = analysis.currentCandlePattern;
          const tbsDir: 'LONG' | 'SHORT' | null = tbsBull && !tbsBear ? 'LONG' : (tbsBear && !tbsBull ? 'SHORT' : null);
          const tbsRetestOk = Boolean(tbsDir && ((tbsDir === 'LONG' && tbsPat?.direction === 'BULLISH') || (tbsDir === 'SHORT' && tbsPat?.direction === 'BEARISH')));
          if (tbsDir && tbsBos && tbsSwp && tbsRetestOk) {
            stratChecks.push({
              strategy: '📐 GOLD PRECISION TBS',
              dir: tbsDir,
              orderType: tbsDir === 'LONG' ? 'BUY MARKET (TBS BOS+RETEST)' : 'SELL MARKET (TBS BOS+RETEST)',
              entry: px,
              conf: 100,
              reason: `Trend ${tbsDir === 'LONG' ? 'BULL' : 'BEAR'} • Sweep✓ • BOS✓ • Retest (${tbsPat?.name || 'Candle'}) • S:$${Number(liq?.majorSupport || 0).toFixed(2)} / R:$${Number(liq?.majorResistance || 0).toFixed(2)}`,
            });
          }

          // (SMC, SNR, Order Flow, Heatmap, Price Action excluded from Telegram — only Silver Bullet, ICT, and TBS push to Telegram)

          // Real-time check & update TP1 / TP2 / SL for ALL locked/active trades in the Sheet (Silver Bullet & TBS)
          const lastBar = candles[candles.length - 1];
          const barHigh = Math.max(px, Number(lastBar?.high || px));
          const barLow = Math.min(px, Number(lastBar?.low || px));
          for (const [trackKey, existingTr] of Array.from(activeSilverBulletTrades.entries())) {
            if (existingTr.symbol !== symbol) continue;
            if (existingTr.result === 'TP2' || existingTr.result === 'SL') continue;
            const hitTp2 = (existingTr.direction === 'BUY' && barHigh >= existingTr.tp2) || (existingTr.direction === 'SELL' && barLow <= existingTr.tp2);
            const hitTp1 = (existingTr.direction === 'BUY' && barHigh >= existingTr.tp1) || (existingTr.direction === 'SELL' && barLow <= existingTr.tp1);
            const hitSl = (existingTr.direction === 'BUY' && barLow <= existingTr.sl) || (existingTr.direction === 'SELL' && barHigh >= existingTr.sl);
            let nextRes: 'ACTIVE' | 'TP1' | 'TP2' | 'SL' = existingTr.result;
            let exitPx = px;
            if (hitTp2) { nextRes = 'TP2'; exitPx = existingTr.tp2; }
            else if (hitSl && existingTr.result === 'ACTIVE') { nextRes = 'SL'; exitPx = existingTr.sl; }
            else if (hitTp1 && existingTr.result === 'ACTIVE') { nextRes = 'TP1'; exitPx = existingTr.tp1; }

            if (nextRes !== existingTr.result) {
              existingTr.result = nextRes;
              // 1. Update Google Sheet row in real time
              if (getSilverBulletSheetWebhookUrl()) {
                pushSilverBulletToGoogleSheet({
                  tradeId: existingTr.tradeId,
                  strategy: existingTr.strategy,
                  symbol: existingTr.symbol,
                  timeframe: existingTr.timeframe,
                  session: existingTr.session,
                  direction: existingTr.direction,
                  orderType: existingTr.orderType,
                  entry: existingTr.entry,
                  stopLoss: existingTr.sl,
                  tp1: existingTr.tp1,
                  tp2: existingTr.tp2,
                  risk: existingTr.risk,
                  confidence: existingTr.confidence,
                  result: nextRes,
                  exitPrice: exitPx,
                  source: '24/7 Real-Time Monitor',
                  auto: true,
                }).catch(() => {});
              }
              // 2. Push SL / TP1 / TP2 outcome update to Telegram immediately
              if (nextRes === 'TP1' || nextRes === 'TP2' || nextRes === 'SL') {
                pushStrategyOutcomeTelegram(existingTr, nextRes, exitPx).catch(() => {});
              }
              if (nextRes === 'TP2' || nextRes === 'SL') {
                activeSilverBulletTrades.delete(trackKey);
              }
              savePersistedSheetTrades();
            }
          }

          const sbSession = getSilverBulletSessionUtc7();
          const sbInWin = !sbSession.startsWith('Outside');
          const sbFvg: any = (sm?.fvgs || []).find((f: any) => !f.mitigated) || ict.activeFvgZone || null;
          const sbBos = sm?.activeBos || null;
          const sbBosDir: 'LONG' | 'SHORT' | null = sbBos
            ? (sbBos.direction === 'BULLISH_BOS' ? 'LONG' : sbBos.direction === 'BEARISH_BOS' ? 'SHORT' : null)
            : null;
          const sbSigDir: 'LONG' | 'SHORT' | null = (analysis.signal === 'BUY' || analysis.signal === 'STRONG BUY')
            ? 'LONG'
            : ((analysis.signal === 'SELL' || analysis.signal === 'STRONG SELL') ? 'SHORT' : null);
          const sbDir: 'LONG' | 'SHORT' | null = sbBosDir || sbSigDir;
          if (sbDir && (sbBos || sbFvg)) {
            const fvgTop = Number(sbFvg?.zoneHigh ?? sbFvg?.top ?? px);
            const fvgBot = Number(sbFvg?.zoneLow ?? sbFvg?.bottom ?? px);
            const sbEntry = sbFvg ? (fvgTop + fvgBot) / 2 : px;
            const sbClose = Math.abs(sbEntry - px) <= Math.max(0.85, risk * 0.25);
            const sbConf = Math.min(98, (sbInWin ? 35 : 18) + (sbBos ? 25 : 0) + (sbFvg ? 22 : 0) + (c5.passedCount >= 4 ? 16 : 8));
            // Strictly require INSIDE Silver Bullet Session Window AND >= 95% Confidence!
            if (sbInWin && sbClose && sbConf >= 95) {
              const sbOrderType = sbDir === 'LONG' ? 'BUY MARKET (SB FVG/BOS)' : 'SELL MARKET (SB FVG/BOS)';
              const sbReason = `${sbSession} • ${sbBos ? sbBos.direction : 'Structure'} • ${sbFvg ? 'FVG CE' : 'Spot'}`;
              stratChecks.push({
                strategy: '🔫 Silver Bullet',
                dir: sbDir,
                orderType: sbOrderType,
                entry: px,
                conf: sbConf,
                reason: sbReason,
              });
            }
          }

          // Auto-log Silver Bullet & TBS to Google Sheet on activation + push Silver Bullet / ICT / TBS to Telegram (if >= 96%)
          for (const sc of stratChecks) {
            const sl = sc.dir === 'LONG' ? sc.entry - risk : sc.entry + risk;
            const tp1 = sc.dir === 'LONG' ? sc.entry + risk * 2 : sc.entry - risk * 2;
            const tp2 = sc.dir === 'LONG' ? sc.entry + risk * 3 : sc.entry - risk * 3;

            if (isAllowedSheetStrategy(sc.strategy) && Math.round(sc.conf) >= 95) {
              const stratNorm = normalizeSheetStrategy(sc.strategy);
              const trackKey = `${stratNorm}|${symbol}|${tf.toUpperCase()}`;

              if (!activeSilverBulletTrades.has(trackKey)) {
                const dirBS: 'BUY' | 'SELL' = sc.dir === 'LONG' ? 'BUY' : 'SELL';
                const prefix = stratNorm === 'TBS' ? 'TBS' : 'SB';
                const tradeId = `${prefix}-${tf.toUpperCase()}-${dirBS}-${Date.now()}`;
                activeSilverBulletTrades.set(trackKey, {
                  tradeId,
                  strategy: stratNorm,
                  symbol,
                  timeframe: tf.toUpperCase(),
                  session: sbSession,
                  direction: dirBS,
                  orderType: sc.orderType,
                  entry: sc.entry,
                  sl,
                  tp1,
                  tp2,
                  risk,
                  confidence: Math.min(98, Math.round(sc.conf)),
                  result: 'ACTIVE',
                });
                savePersistedSheetTrades();
                if (getSilverBulletSheetWebhookUrl()) {
                  pushSilverBulletToGoogleSheet({
                    tradeId,
                    strategy: stratNorm,
                    symbol,
                    timeframe: tf.toUpperCase(),
                    session: sbSession,
                    direction: dirBS,
                    orderType: sc.orderType,
                    entry: sc.entry,
                    stopLoss: sl,
                    tp1,
                    tp2,
                    risk,
                    confidence: Math.min(98, Math.round(sc.conf)),
                    result: 'ACTIVE',
                    reason: sc.reason,
                    source: '24/7 Server Scanner',
                    auto: true,
                  }).catch(() => {});
                }
              }
            }

            if (sc.conf < 96) continue;
            await pushStrategyActivatedTelegram({
              strategy: sc.strategy,
              symbol,
              timeframe: tf,
              direction: sc.dir,
              orderType: sc.orderType,
              entry: sc.entry,
              stopLoss: sl,
              tp1,
              tp2,
              confidence: Math.min(98, Math.round(sc.conf)),
              reason: sc.reason,
              confirmed100: true,
            });
          }
        }
      } catch (stratErr) {
        console.warn('[Telegram Strategy Scanner] warning:', stratErr);
      }

      // 5. PUSH CLOSED RESOLUTION (FULL TP / SL / BE_EXIT) once archived right upon resolving!
      const closedHistory = getLockedClosedHistory(symbol, tf);
      const lastClosed = closedHistory && closedHistory.length > 0 ? closedHistory[0] : null;
      if (lastClosed && lastClosed.time && (Date.now() / 1000 - lastClosed.time) < 3600) {
        const closedRisk = Math.max(0.01, Math.abs(lastClosed.entry - lastClosed.stopLoss));
        const closedRr = Math.max(2.0, Math.min(10.0, Math.round((Math.abs(lastClosed.tp2 - lastClosed.entry) / closedRisk) * 10) / 10));
        const closedMeta = {
          stopLoss: lastClosed.stopLoss,
          tp1: lastClosed.tp1,
          tp2: lastClosed.tp2,
          grade: lastClosed.grade,
        };
        if (lastClosed.outcome === 'TP2_HIT') {
          await checkAndBroadcastMilestone({
            symbol,
            displayName: uInfo.displayName,
            assetIcon: uInfo.icon,
            timeframe: tf,
            type: lastClosed.type as 'BUY' | 'SELL',
            stage: 'TP2',
            entry: lastClosed.entry,
            targetPrice: lastClosed.tp2,
            ...closedMeta,
            signalTime: lastClosed.time,
            pips: Math.abs(lastClosed.tp2 - lastClosed.entry) * (uInfo.pipMultiplier || 10),
            rrRatio: closedRr,
            pipUnit: uInfo.unitLabel || 'pips',
          });
        } else if (lastClosed.outcome === 'TP1_HIT') {
          await checkAndBroadcastMilestone({
            symbol,
            displayName: uInfo.displayName,
            assetIcon: uInfo.icon,
            timeframe: tf,
            type: lastClosed.type as 'BUY' | 'SELL',
            stage: 'TP1',
            entry: lastClosed.entry,
            targetPrice: lastClosed.tp1,
            ...closedMeta,
            signalTime: lastClosed.time,
            pips: Math.abs(lastClosed.tp1 - lastClosed.entry) * (uInfo.pipMultiplier || 10),
            rrRatio: closedRr,
            pipUnit: uInfo.unitLabel || 'pips',
          });
        } else if (lastClosed.outcome === 'SL_HIT') {
          await checkAndBroadcastMilestone({
            symbol,
            displayName: uInfo.displayName,
            assetIcon: uInfo.icon,
            timeframe: tf,
            type: lastClosed.type as 'BUY' | 'SELL',
            stage: 'SL',
            entry: lastClosed.entry,
            targetPrice: lastClosed.stopLoss,
            ...closedMeta,
            signalTime: lastClosed.time,
            pips: Math.abs(lastClosed.entry - lastClosed.stopLoss) * (uInfo.pipMultiplier || 10),
            rrRatio: closedRr,
            pipUnit: uInfo.unitLabel || 'pips',
          });
        } else if (lastClosed.outcome === 'BE_EXIT') {
          await checkAndBroadcastMilestone({
            symbol,
            displayName: uInfo.displayName,
            assetIcon: uInfo.icon,
            timeframe: tf,
            type: lastClosed.type as 'BUY' | 'SELL',
            stage: 'BE_EXIT',
            entry: lastClosed.entry,
            targetPrice: lastClosed.entry,
            ...closedMeta,
            signalTime: lastClosed.time,
            pips: 0,
            rrRatio: closedRr,
            pipUnit: uInfo.unitLabel || 'pips',
          });
        }
      }
    }
  } catch (err: any) {
    // Non-blocking background catch
  } finally {
    isScanningTelegram = false;
  }
}

// Serverless-friendly HTTP endpoint for 24/7 external cron / GitHub Actions signal scanning
app.get('/api/cron/telegram-scan', async (c: any) => {
  await runAutonomousTelegramScanner();
  return c.json({
    ok: true,
    telegram: getTelegramStatus(),
    scannedAt: new Date().toISOString(),
  });
});

// Run autonomous scanner every 15 seconds on long-running local Node servers (serverless uses /api/cron/telegram-scan)
if (!process.env.VERCEL) {
  setInterval(runAutonomousTelegramScanner, 15000);
}

export default app;
