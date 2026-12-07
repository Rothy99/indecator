import { Candle } from './indicators.js';

export type SupportedTimeframe = '1m' | '3m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d';
export const ALL_TIMEFRAMES: SupportedTimeframe[] = ['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d'];

export type SupportedSymbol = 'XAUUSD' | 'BTCUSD' | 'ETHUSD' | 'SOLUSD';
export const ALL_SYMBOLS: SupportedSymbol[] = ['XAUUSD', 'BTCUSD', 'ETHUSD', 'SOLUSD'];

export interface SymbolConfig {
  symbol: SupportedSymbol;
  displayName: string;
  assetName: string;
  ticker: string;
  krakenPair?: string;
  category: 'COMMODITY' | 'CRYPTO';
  icon: string;
  pipMultiplier: number;
  unitLabel: string;
  priceDecimals: number;
  defaultPrice: number;
}

export const SYMBOL_CONFIGS: Record<SupportedSymbol, SymbolConfig> = {
  XAUUSD: {
    symbol: 'XAUUSD',
    displayName: 'XAU/USD',
    assetName: 'Gold Spot',
    ticker: 'GC=F',
    krakenPair: 'PAXGUSD',
    category: 'COMMODITY',
    icon: '◆',
    pipMultiplier: 10,
    unitLabel: 'oz',
    priceDecimals: 2,
    defaultPrice: 3587.0,
  },
  BTCUSD: {
    symbol: 'BTCUSD',
    displayName: 'BTC/USD',
    assetName: 'Bitcoin',
    ticker: 'BTC-USD',
    krakenPair: 'XXBTZUSD',
    category: 'CRYPTO',
    icon: '₿',
    pipMultiplier: 1,
    unitLabel: 'BTC',
    priceDecimals: 2,
    defaultPrice: 67200.0,
  },
  ETHUSD: {
    symbol: 'ETHUSD',
    displayName: 'ETH/USD',
    assetName: 'Ethereum',
    ticker: 'ETH-USD',
    krakenPair: 'XETHZUSD',
    category: 'CRYPTO',
    icon: 'Ξ',
    pipMultiplier: 10,
    unitLabel: 'ETH',
    priceDecimals: 2,
    defaultPrice: 1910.0,
  },
  SOLUSD: {
    symbol: 'SOLUSD',
    displayName: 'SOL/USD',
    assetName: 'Solana',
    ticker: 'SOL-USD',
    krakenPair: 'SOLUSD',
    category: 'CRYPTO',
    icon: '◎',
    pipMultiplier: 10,
    unitLabel: 'SOL',
    priceDecimals: 2,
    defaultPrice: 75.8,
  },
};

export interface LiveSpotQuote {
  symbol?: SupportedSymbol;
  bid: number;
  ask: number;
  mid: number;
  spreadPips: number;
  timestamp: number;
  source: string;
  isLive?: boolean;
}

export interface Mt5ConnectionStatus {
  connected: boolean;
  broker: string;
  account: string;
  terminalName: string;
  lastSeenMs: number;
  secondsAgo: number;
  latencyMs: number;
  symbolsReceived: string[];
  totalUpdates: number;
}

export interface Mt5FeedPayload {
  broker?: string;
  account?: string | number;
  terminalName?: string;
  symbol: string;
  timeframe?: string;
  bid?: number;
  ask?: number;
  spread?: number;
  candles?: Array<{
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume?: number;
  }>;
  timestamp?: number;
}

const mt5Status = {
  broker: '',
  account: '',
  terminalName: 'MetaTrader 5',
  lastSeenMs: 0,
  latencyMs: 0,
  symbolsReceived: new Set<string>(),
  totalUpdates: 0,
};

export function isMt5Connected(): boolean {
  return mt5Status.lastSeenMs > 0 && Date.now() - mt5Status.lastSeenMs < 30000;
}

export function getMt5Status(): Mt5ConnectionStatus {
  const connected = isMt5Connected();
  const secondsAgo = mt5Status.lastSeenMs > 0 ? Math.round((Date.now() - mt5Status.lastSeenMs) / 1000) : -1;
  return {
    connected,
    broker: mt5Status.broker || (connected ? 'MT5 Connected' : 'Disconnected'),
    account: mt5Status.account || '--',
    terminalName: mt5Status.terminalName,
    lastSeenMs: mt5Status.lastSeenMs,
    secondsAgo,
    latencyMs: mt5Status.latencyMs,
    symbolsReceived: Array.from(mt5Status.symbolsReceived),
    totalUpdates: mt5Status.totalUpdates,
  };
}

export function parseMt5Symbol(raw: any): SupportedSymbol {
  const s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.includes('BTC')) return 'BTCUSD';
  if (s.includes('ETH')) return 'ETHUSD';
  if (s.includes('SOL')) return 'SOLUSD';
  if (s.includes('XAU') || s.includes('GOLD')) return 'XAUUSD';
  return 'XAUUSD';
}

export function parseMt5Timeframe(raw: any): SupportedTimeframe {
  const s = String(raw || '15m').toUpperCase().trim().replace(/^PERIOD_/, '');
  if (s === '1M' || s === 'M1' || s === '1') return '1m';
  if (s === '3M' || s === 'M3' || s === '3') return '3m';
  if (s === '5M' || s === 'M5' || s === '5') return '5m';
  if (s === '15M' || s === 'M15' || s === '15') return '15m';
  if (s === '30M' || s === 'M30' || s === '30') return '30m';
  if (s === '1H' || s === 'H1' || s === '60') return '1h';
  if (s === '4H' || s === 'H4' || s === '240') return '4h';
  if (s === '1D' || s === 'D1' || s === '1440' || s === 'DAILY') return '1d';
  return '15m';
}

export function ingestMt5Feed(payload: Mt5FeedPayload): { success: boolean; symbol: SupportedSymbol; message: string } {
  if (!payload || !payload.symbol) {
    return { success: false, symbol: 'XAUUSD', message: 'Missing symbol in MT5 payload' };
  }

  const symbol: SupportedSymbol = parseMt5Symbol(payload.symbol);
  const tf: SupportedTimeframe = parseMt5Timeframe(payload.timeframe);

  const cfg = SYMBOL_CONFIGS[symbol];
  const now = Date.now();
  mt5Status.lastSeenMs = now;
  mt5Status.broker = String(payload.broker || 'MetaTrader 5');
  mt5Status.account = String(payload.account || 'Direct EA');
  mt5Status.symbolsReceived.add(symbol);
  mt5Status.totalUpdates++;

  if (payload.timestamp) {
    const tsMs = payload.timestamp > 1e11 ? payload.timestamp : payload.timestamp * 1000;
    mt5Status.latencyMs = Math.max(1, Math.min(2500, now - tsMs));
  }

  const roundSym = (n: number) => (symbol === 'XAUUSD' ? Math.round(n * 1000) / 1000 : round2(n));

  // 1. Process Real-Time Tick (Bid / Ask)
  if (typeof payload.bid === 'number' && payload.bid > 0) {
    const bid = roundSym(payload.bid);
    const ask = typeof payload.ask === 'number' && payload.ask > 0 ? roundSym(payload.ask) : roundSym(bid + (symbol === 'BTCUSD' ? 5 : 0.2));
    const mid = roundSym((bid + ask) / 2);
    const spreadPips = typeof payload.spread === 'number'
      ? round2(payload.spread)
      : round2((ask - bid) * (cfg.pipMultiplier || 10));

    const quote: LiveSpotQuote = {
      symbol,
      bid,
      ask,
      mid,
      spreadPips,
      timestamp: now,
      source: `⚡ MT5 LIVE DIRECT (${mt5Status.broker})`,
      isLive: true,
    };

    quotesBySymbol[symbol] = quote;
    if (symbol === 'XAUUSD') latestSpotQuote = quote;

    // Live-patch the active candle bar across all MT5-stored timeframes for sub-second sync
    const tfSteps: Record<SupportedTimeframe, number> = {
      '1m': 60, '3m': 180, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '4h': 14400, '1d': 86400,
    };
    const nowSec = Math.floor(now / 1000);
    for (const activeTf of ALL_TIMEFRAMES) {
      const storeKey = `${symbol}_${activeTf}`;
      const existing = rawStore.get(storeKey);
      if (existing && existing.isMt5Direct && existing.rawCandles.length > 0) {
        const lastBar = existing.rawCandles[existing.rawCandles.length - 1];
        // Sanity guard: reject impossible >2.5% single-tick spikes
        if (lastBar.close > 0 && Math.abs(bid - lastBar.close) / lastBar.close > 0.025) {
          continue;
        }
        const step = tfSteps[activeTf];
        const barBucket = Math.floor(nowSec / step) * step;
        if (barBucket > lastBar.time && barBucket - lastBar.time <= step * 3) {
          existing.rawCandles.push({
            time: barBucket,
            open: bid,
            high: bid,
            low: bid,
            close: bid,
            volume: 1,
          });
          if (existing.rawCandles.length > 260) existing.rawCandles.shift();
        } else {
          lastBar.close = bid;
          if (bid > lastBar.high) lastBar.high = bid;
          if (bid < lastBar.low) lastBar.low = bid;
        }
        existing.lastRawClose = bid;
        existing.fetchedAt = now;
      }
    }

    tickListeners.forEach((cb) => {
      try {
        cb(quote);
      } catch {}
    });
  }

  // 2. Process Candles array if provided
  if (Array.isArray(payload.candles) && payload.candles.length > 0) {
    const cleanCandles: Candle[] = payload.candles.map((c) => ({
      time: c.time > 1e11 ? Math.floor(c.time / 1000) : c.time,
      open: roundSym(c.open),
      high: roundSym(c.high),
      low: roundSym(c.low),
      close: roundSym(c.close),
      volume: round2(c.volume || 100),
    })).sort((a, b) => a.time - b.time);

    rawStore.set(`${symbol}_${tf}`, {
      rawCandles: cleanCandles.slice(-260),
      lastRawClose: cleanCandles[cleanCandles.length - 1].close,
      calibratedBasis: 0,
      fetchedAt: now,
      isMt5Direct: true,
    });
  }

  return {
    success: true,
    symbol,
    message: `MT5 feed received for ${symbol} from ${mt5Status.broker} (${mt5Status.totalUpdates} updates)`,
  };
}

interface RawTimeframeStore {
  rawCandles: Candle[];
  lastRawClose: number;
  calibratedBasis: number;
  fetchedAt: number;
  isMt5Direct?: boolean;
  isSimulated?: boolean;
  provider?: string;
}

const quotesBySymbol: Record<SupportedSymbol, LiveSpotQuote> = {
  XAUUSD: {
    symbol: 'XAUUSD',
    bid: 0,
    ask: 0,
    mid: 0,
    spreadPips: 6.0,
    timestamp: Date.now(),
    source: 'Awaiting Live XAU/USD Feed',
    isLive: false,
  },
  BTCUSD: {
    symbol: 'BTCUSD',
    bid: 0,
    ask: 0,
    mid: 0,
    spreadPips: 5.0,
    timestamp: Date.now(),
    source: 'Awaiting Live BTC/USD Feed',
    isLive: false,
  },
  ETHUSD: {
    symbol: 'ETHUSD',
    bid: 0,
    ask: 0,
    mid: 0,
    spreadPips: 5.0,
    timestamp: Date.now(),
    source: 'Awaiting Live ETH/USD Feed',
    isLive: false,
  },
  SOLUSD: {
    symbol: 'SOLUSD',
    bid: 0,
    ask: 0,
    mid: 0,
    spreadPips: 5.0,
    timestamp: Date.now(),
    source: 'Awaiting Live SOL/USD Feed',
    isLive: false,
  },
};

let latestSpotQuote: LiveSpotQuote = quotesBySymbol.XAUUSD;

let latestSilverQuote: {
  bid: number;
  ask: number;
  mid: number;
  timestamp: number;
  source: string;
} = {
  bid: 42.50,
  ask: 42.54,
  mid: 42.52,
  timestamp: Date.now(),
  source: 'Swissquote Spot XAG/USD',
};

export function getLatestSilverQuote() {
  return latestSilverQuote;
}

const rawStore = new Map<string, RawTimeframeStore>();
// Do NOT pre-populate rawStore with fake simulated candles; fetch real OHLCV on-demand from MT5/Kraken/Yahoo.

let basisOffset = 0;
let isInitialized = false;
const tickListeners = new Set<(quote: LiveSpotQuote) => void>();

export function subscribeToTicks(fn: (quote: LiveSpotQuote) => void): () => void {
  tickListeners.add(fn);
  return () => tickListeners.delete(fn);
}

export function getLatestSpotQuote(symbol: SupportedSymbol = 'XAUUSD'): LiveSpotQuote {
  return quotesBySymbol[symbol] || latestSpotQuote;
}

/**
 * Poll Swissquote Institutional Spot XAU/USD BBO Feed (Exact MT5 Spot Gold Bid/Ask)
 */
async function pollSwissquoteSpotXau(): Promise<void> {
  // If user has an active direct MT5 bridge connected (e.g. Exness), MT5 live broker ticks take precedence
  if (isMt5Connected()) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2200);

  try {
    const res = await fetch(
      'https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/XAU/USD',
      {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      }
    );
    if (!res.ok) return;
    const data = (await res.json()) as any[];
    const profiles: any[] = data?.[0]?.spreadProfilePrices ?? [];
    const prime =
      profiles.find((p) => p.spreadProfile?.toLowerCase() === 'prime') ||
      profiles.find((p) => p.spreadProfile?.toLowerCase() === 'standard') ||
      profiles[0];

    if (prime && typeof prime.bid === 'number' && typeof prime.ask === 'number') {
      const bid = round2(prime.bid);
      const ask = round2(prime.ask);
      const mid = round2((bid + ask) / 2);
      const spreadPips = round2((ask - bid) * 10);

      const quote: LiveSpotQuote = {
        symbol: 'XAUUSD',
        bid,
        ask,
        mid,
        spreadPips,
        timestamp: data?.[0]?.ts || Date.now(),
        source: 'MT5 Live Spot XAU/USD (Swissquote Feed)',
        isLive: true,
      };

      quotesBySymbol.XAUUSD = quote;
      latestSpotQuote = quote;

      // Update basis offset against latest raw 1m/5m futures close
      const refRaw = rawStore.get('XAUUSD_1m') || rawStore.get('XAUUSD_5m') || rawStore.get('XAUUSD_15m');
      if (refRaw && refRaw.lastRawClose > 0) {
        basisOffset = round2(bid - refRaw.lastRawClose);
      }

      tickListeners.forEach((cb) => {
        try {
          cb(latestSpotQuote);
        } catch {}
      });
    }
  } catch {
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Poll Swissquote Institutional Spot XAG/USD BBO Feed (Exact MT5 Spot Silver Bid/Ask)
 */
async function pollSwissquoteSpotXag(): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2200);

  try {
    const res = await fetch(
      'https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/XAG/USD',
      {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      }
    );
    if (!res.ok) return;
    const data = (await res.json()) as any[];
    const profiles: any[] = data?.[0]?.spreadProfilePrices ?? [];
    const prime =
      profiles.find((p) => p.spreadProfile?.toLowerCase() === 'prime') ||
      profiles.find((p) => p.spreadProfile?.toLowerCase() === 'standard') ||
      profiles[0];

    if (prime && typeof prime.bid === 'number' && typeof prime.ask === 'number') {
      const bid = round2(prime.bid);
      const ask = round2(prime.ask);
      const mid = round2((bid + ask) / 2);

      latestSilverQuote = {
        bid,
        ask,
        mid,
        timestamp: data?.[0]?.ts || Date.now(),
        source: 'MT5 Live Spot XAG/USD (Swissquote Feed)',
      };
    }
  } catch {
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Poll Kraken Institutional Crypto Tickers (BTC/USD, ETH/USD, SOL/USD)
 */
async function pollKrakenCrypto(): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    const res = await fetch(
      'https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD,SOLUSD',
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    if (!res.ok) return;
    const json = (await res.json()) as any;
    const resObj = json?.result || {};

    if (resObj.XXBTZUSD) {
      const b = parseFloat(resObj.XXBTZUSD.b?.[0]);
      const a = parseFloat(resObj.XXBTZUSD.a?.[0]);
      if (b > 0 && a > 0) {
        quotesBySymbol.BTCUSD = {
          symbol: 'BTCUSD',
          bid: round2(b),
          ask: round2(a),
          mid: round2((b + a) / 2),
          spreadPips: round2(a - b),
          timestamp: Date.now(),
          source: 'Kraken Live Institutional Feed (BTC/USD)',
          isLive: true,
        };
      }
    }

    if (resObj.XETHZUSD) {
      const b = parseFloat(resObj.XETHZUSD.b?.[0]);
      const a = parseFloat(resObj.XETHZUSD.a?.[0]);
      if (b > 0 && a > 0) {
        quotesBySymbol.ETHUSD = {
          symbol: 'ETHUSD',
          bid: round2(b),
          ask: round2(a),
          mid: round2((b + a) / 2),
          spreadPips: round2((a - b) * 10),
          timestamp: Date.now(),
          source: 'Kraken Live Institutional Feed (ETH/USD)',
          isLive: true,
        };
      }
    }

    if (resObj.SOLUSD) {
      const b = parseFloat(resObj.SOLUSD.b?.[0]);
      const a = parseFloat(resObj.SOLUSD.a?.[0]);
      if (b > 0 && a > 0) {
        quotesBySymbol.SOLUSD = {
          symbol: 'SOLUSD',
          bid: round2(b),
          ask: round2(a),
          mid: round2((b + a) / 2),
          spreadPips: round2((a - b) * 10),
          timestamp: Date.now(),
          source: 'Kraken Live Institutional Feed (SOL/USD)',
          isLive: true,
        };
      }
    }
  } catch {
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch real OHLCV candles from Kraken Public OHLC API (works reliably on Vercel & local without geo-blocks)
 * Supports XAUUSD via PAXGUSD (1:1 physical gold token calibrated to Swissquote spot), BTCUSD, ETHUSD, SOLUSD.
 */
async function fetchKrakenRawCandles(symbol: SupportedSymbol, tf: SupportedTimeframe): Promise<Candle[] | null> {
  const cfg = SYMBOL_CONFIGS[symbol];
  const pair = cfg.krakenPair;
  if (!pair) return null;

  const intervalMap: Record<SupportedTimeframe, number> = {
    '1m': 1,
    '3m': 5,
    '5m': 5,
    '15m': 15,
    '30m': 30,
    '1h': 60,
    '4h': 240,
    '1d': 1440,
  };
  const interval = intervalMap[tf] || 15;
  const url = `https://api.kraken.com/0/public/OHLC?pair=${encodeURIComponent(pair)}&interval=${interval}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    if (Array.isArray(data?.error) && data.error.length > 0) return null;
    const result = data?.result;
    if (!result || typeof result !== 'object') return null;

    const pairKey = Object.keys(result).find((k) => k !== 'last');
    if (!pairKey || !Array.isArray(result[pairKey])) return null;

    const parsed: Candle[] = [];
    for (const row of result[pairKey]) {
      if (!Array.isArray(row) || row.length < 7) continue;
      const t = Number(row[0]);
      const o = Number(row[1]);
      const h = Number(row[2]);
      const l = Number(row[3]);
      const c = Number(row[4]);
      const v = Number(row[6]);
      if (Number.isFinite(t) && Number.isFinite(o) && Number.isFinite(h) && Number.isFinite(l) && Number.isFinite(c)) {
        parsed.push({
          time: t,
          open: round2(o),
          high: round2(h),
          low: round2(l),
          close: round2(c),
          volume: round2(Number.isFinite(v) ? v : 100),
        });
      }
    }

    if (parsed.length < 25) return null;
    return parsed.slice(-260);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch real OHLCV candles from Yahoo Finance (tries query1 then query2)
 */
async function fetchYahooRawCandles(ticker: string, tf: SupportedTimeframe): Promise<Candle[] | null> {
  const queryInterval = tf === '4h' ? '1h' : tf;
  const range =
    tf === '1m'
      ? '1d'
      : tf === '5m'
      ? '5d'
      : tf === '15m'
      ? '5d'
      : tf === '30m'
      ? '1mo'
      : tf === '1h'
      ? '1mo'
      : tf === '4h'
      ? '3mo'
      : '1y';

  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
  for (const host of hosts) {
    const url = `https://${host}/v8/finance/chart/${ticker}?interval=${queryInterval}&range=${range}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'application/json',
        },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as any;
      const result = data?.chart?.result?.[0];
      const timestamps: number[] = result?.timestamp ?? [];
      const quote = result?.indicators?.quote?.[0] ?? {};

      const parsed: Candle[] = [];
      for (let i = 0; i < timestamps.length; i++) {
        const o = quote.open?.[i];
        const h = quote.high?.[i];
        const l = quote.low?.[i];
        const c = quote.close?.[i];
        const v = quote.volume?.[i] ?? 100;
        if (o != null && h != null && l != null && c != null) {
          parsed.push({
            time: timestamps[i],
            open: round2(Number(o)),
            high: round2(Number(h)),
            low: round2(Number(l)),
            close: round2(Number(c)),
            volume: round2(Number(v)),
          });
        }
      }

      if (parsed.length < 25) continue;

      let finalCandles = parsed;
      if (tf === '4h') {
        finalCandles = aggregate1hTo4h(parsed);
      }
      return finalCandles.slice(-260);
    } catch {
      continue;
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

/**
 * Fetch raw OHLCV candles with multi-provider fallback (MT5 -> Kraken/Yahoo -> Simulated offline-only)
 */
async function fetchYahooCandlesForSymbolTf(symbol: SupportedSymbol, tf: SupportedTimeframe): Promise<void> {
  // Never overwrite active live direct MT5 broker candles with delayed external feeds
  const existingStore = rawStore.get(`${symbol}_${tf}`);
  if (isMt5Connected() && existingStore?.isMt5Direct && Date.now() - existingStore.fetchedAt < 60000) {
    return;
  }

  const cfg = SYMBOL_CONFIGS[symbol];
  const preferKrakenFirst = Boolean(process.env.VERCEL) || cfg.category === 'CRYPTO';

  let sliced: Candle[] | null = null;
  let provider = '';

  if (preferKrakenFirst) {
    sliced = await fetchKrakenRawCandles(symbol, tf);
    if (sliced) provider = 'Kraken';
    if (!sliced) {
      sliced = await fetchYahooRawCandles(cfg.ticker, tf);
      if (sliced) provider = 'Yahoo';
    }
  } else {
    sliced = await fetchYahooRawCandles(cfg.ticker, tf);
    if (sliced) provider = 'Yahoo';
    if (!sliced) {
      sliced = await fetchKrakenRawCandles(symbol, tf);
      if (sliced) provider = 'Kraken';
    }
  }

  if (sliced && sliced.length >= 25) {
    const lastRawClose = sliced[sliced.length - 1].close;
    const currentQuote = quotesBySymbol[symbol] || latestSpotQuote;
    const basis = currentQuote.bid > 0 ? round2(currentQuote.bid - lastRawClose) : (symbol === 'XAUUSD' ? basisOffset : 0);

    rawStore.set(`${symbol}_${tf}`, {
      rawCandles: sliced,
      lastRawClose,
      calibratedBasis: basis,
      fetchedAt: Date.now(),
      isSimulated: false,
      provider,
    });

    if (symbol === 'XAUUSD' && currentQuote.bid > 0) {
      basisOffset = basis;
    }
    return;
  }

  // Absolute offline last-resort fallback (marked isSimulated so next request retries real feeds)
  if (!existingStore) {
    const sim = generateSimulatedCandles(symbol, tf, 240);
    rawStore.set(`${symbol}_${tf}`, {
      rawCandles: sim,
      lastRawClose: sim[sim.length - 1].close,
      calibratedBasis: 0,
      fetchedAt: Date.now(),
      isSimulated: true,
      provider: 'Simulated',
    });
  }
}

async function fetchYahooCandlesForTf(tf: SupportedTimeframe): Promise<void> {
  return fetchYahooCandlesForSymbolTf('XAUUSD', tf);
}

/**
 * Fetch raw OHLCV candles from Yahoo Finance for Silver futures (SI=F) to compute SMT Divergence
 */
async function fetchYahooCandlesForSilver(tf: SupportedTimeframe): Promise<void> {
  const queryInterval = tf === '4h' ? '1h' : tf;
  const range =
    tf === '1m'
      ? '1d'
      : tf === '5m'
      ? '5d'
      : tf === '15m'
      ? '5d'
      : tf === '30m'
      ? '1mo'
      : tf === '1h'
      ? '1mo'
      : tf === '4h'
      ? '3mo'
      : '1y';

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/SI=F?interval=${queryInterval}&range=${range}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as any;
    const result = data?.chart?.result?.[0];
    const timestamps: number[] = result?.timestamp ?? [];
    const quote = result?.indicators?.quote?.[0] ?? {};

    const parsed: Candle[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open?.[i];
      const h = quote.high?.[i];
      const l = quote.low?.[i];
      const c = quote.close?.[i];
      const v = quote.volume?.[i] ?? 100;
      if (o != null && h != null && l != null && c != null) {
        parsed.push({
          time: timestamps[i],
          open: round2(Number(o)),
          high: round2(Number(h)),
          low: round2(Number(l)),
          close: round2(Number(c)),
          volume: round2(Number(v)),
        });
      }
    }

    if (parsed.length < 25) return;

    let finalCandles = parsed;
    if (tf === '4h') {
      finalCandles = aggregate1hTo4h(parsed);
    }

    const sliced = finalCandles.slice(-260);
    const lastRawClose = sliced[sliced.length - 1].close;
    const basis = latestSilverQuote.bid > 0 ? round2(latestSilverQuote.bid - lastRawClose) : 0;

    rawStore.set(`XAGUSD_${tf}`, {
      rawCandles: sliced,
      lastRawClose,
      calibratedBasis: basis,
      fetchedAt: Date.now(),
    });
  } catch {
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Get calibrated Silver candles for SMT Divergence against Gold
 */
export async function getSilverCandles(timeframe: SupportedTimeframe): Promise<Candle[]> {
  const key = `XAGUSD_${timeframe}`;
  let stored = rawStore.get(key);
  if (!stored) {
    await fetchYahooCandlesForSilver(timeframe);
    stored = rawStore.get(key);
  }
  if (!stored || !stored.rawCandles || stored.rawCandles.length === 0) {
    return [];
  }

  const rawList = stored.rawCandles;
  const basis = stored.calibratedBasis || 0;

  return rawList.map((c, idx) => {
    const isLast = idx === rawList.length - 1;
    const open = round2(c.open + basis);
    let close = round2(c.close + basis);
    let high = round2(c.high + basis);
    let low = round2(c.low + basis);

    if (isLast && latestSilverQuote.bid > 0) {
      close = latestSilverQuote.bid;
      if (close > high) high = close;
      if (close < low) low = close;
    }

    return {
      time: c.time,
      open,
      high,
      low,
      close,
      volume: c.volume,
    };
  });
}

function aggregate1hTo4h(candles1h: Candle[]): Candle[] {
  const map = new Map<number, Candle>();
  const step4h = 4 * 3600;
  for (const c of candles1h) {
    const bucket = Math.floor(c.time / step4h) * step4h;
    const existing = map.get(bucket);
    if (!existing) {
      map.set(bucket, {
        time: bucket,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
      });
    } else {
      existing.high = Math.max(existing.high, c.high);
      existing.low = Math.min(existing.low, c.low);
      existing.close = c.close;
      existing.volume = round2(existing.volume + c.volume);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.time - b.time);
}

function generateSimulatedCandles(symbol: SupportedSymbol, timeframe: SupportedTimeframe, count = 240): Candle[] {
  const stepSec =
    timeframe === '1m'
      ? 60
      : timeframe === '5m'
      ? 300
      : timeframe === '15m'
      ? 900
      : timeframe === '30m'
      ? 1800
      : timeframe === '1h'
      ? 3600
      : timeframe === '4h'
      ? 14400
      : 86400;
  const nowSec = Math.floor(Date.now() / 1000);
  const currentBarTime = Math.floor(nowSec / stepSec) * stepSec;

  const quote = quotesBySymbol[symbol] || latestSpotQuote;
  let price = quote.bid || SYMBOL_CONFIGS[symbol].defaultPrice;
  const pctScale = timeframe === '1m' ? 0.0005 : timeframe === '5m' ? 0.0012 : timeframe === '15m' ? 0.0022 : timeframe === '1d' ? 0.009 : 0.004;
  const volScale = price * pctScale;

  // Deterministic pseudo-random walk (only used when completely offline with zero live feeds)
  let seed = (symbol.charCodeAt(0) * 9301 + stepSec * 49297 + 233280) % 2147483647;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const candles: Candle[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const t = currentBarTime - i * stepSec;
    const r1 = nextRand() - 0.49;
    const r2 = nextRand() - 0.5;
    const delta = (r1 * 1.4 + r2 * 0.7) * volScale;
    const open = round2(price);
    const close = round2(open + delta);
    const upperWick = (0.15 + nextRand() * 0.65) * volScale;
    const lowerWick = (0.15 + nextRand() * 0.65) * volScale;
    const high = round2(Math.max(open, close) + upperWick);
    const low = round2(Math.min(open, close) - lowerWick);
    candles.push({ time: t, open, high, low, close, volume: Math.round(80 + nextRand() * 240) });
    price = close;
  }
  return candles;
}

function generateSimulatedGoldCandles(timeframe: SupportedTimeframe, count = 240): Candle[] {
  return generateSimulatedCandles('XAUUSD', timeframe, count);
}

/**
 * Start background real-time market synchronization loop
 */
export async function initRealtimeMarketEngine(): Promise<void> {
  if (isInitialized) return;
  isInitialized = true;

  // 1. Fetch live Swissquote Spot XAU/USD & Spot XAG/USD & Kraken Crypto immediately
  await Promise.all([pollSwissquoteSpotXau(), pollSwissquoteSpotXag(), pollKrakenCrypto()]);

  // 2. On long-running local server, warm up caches and run periodic polling.
  //    On Vercel serverless, fetch on-demand per request to avoid 429 rate-limit bursts.
  if (!process.env.VERCEL) {
    void Promise.all([
      ...ALL_SYMBOLS.flatMap((sym) => ALL_TIMEFRAMES.map((tf) => fetchYahooCandlesForSymbolTf(sym, tf))),
      ...ALL_TIMEFRAMES.map((tf) => fetchYahooCandlesForSilver(tf)),
    ]);

    setInterval(() => {
      void pollSwissquoteSpotXau();
      void pollSwissquoteSpotXag();
      void pollKrakenCrypto();
    }, 1500);

    setInterval(() => {
      void Promise.all([
        ...ALL_SYMBOLS.flatMap((sym) => ALL_TIMEFRAMES.map((tf) => fetchYahooCandlesForSymbolTf(sym, tf))),
        ...ALL_TIMEFRAMES.map((tf) => fetchYahooCandlesForSilver(tf)),
      ]);
    }, 20000);
  }
}

/**
 * Universal Market Candle Retrieval with basis calibration
 */
export async function getMarketCandles(
  symbol: SupportedSymbol = 'XAUUSD',
  timeframe: SupportedTimeframe
): Promise<{ candles: Candle[]; source: string; spotQuote: LiveSpotQuote; symbolConfig: SymbolConfig }> {
  if (!isInitialized) {
    await initRealtimeMarketEngine();
  } else if (process.env.VERCEL) {
    if (symbol === 'XAUUSD') {
      await Promise.all([pollSwissquoteSpotXau(), pollSwissquoteSpotXag()]);
    } else {
      await pollKrakenCrypto();
    }
  }

  const key = `${symbol}_${timeframe}`;
  let stored = rawStore.get(key);
  const needsRefresh =
    !stored ||
    stored.isSimulated ||
    (!stored.isMt5Direct && Date.now() - stored.fetchedAt > 30000);
  if (needsRefresh) {
    await fetchYahooCandlesForSymbolTf(symbol, timeframe);
    stored = rawStore.get(key);
  }

  const rawList = stored?.rawCandles ?? generateSimulatedCandles(symbol, timeframe, 240);
  const currentQuote = quotesBySymbol[symbol] || latestSpotQuote;

  const isDirectMt5 = Boolean(stored?.isMt5Direct && isMt5Connected());
  const roundSym = (n: number) => (symbol === 'XAUUSD' ? Math.round(n * 1000) / 1000 : round2(n));

  const basis = isDirectMt5
    ? 0
    : stored && typeof stored.calibratedBasis === 'number' && stored.calibratedBasis !== 0
    ? stored.calibratedBasis
    : currentQuote.bid > 0
    ? round2(currentQuote.bid - rawList[rawList.length - 1].close)
    : (symbol === 'XAUUSD' ? basisOffset : 0);

  const calibrated: Candle[] = rawList.map((c, idx) => {
    const isLast = idx === rawList.length - 1;
    const open = isDirectMt5 ? roundSym(c.open) : round2(c.open + basis);
    let close = isDirectMt5 ? roundSym(c.close) : round2(c.close + basis);
    let high = isDirectMt5 ? roundSym(c.high) : round2(c.high + basis);
    let low = isDirectMt5 ? roundSym(c.low) : round2(c.low + basis);

    if (isLast && currentQuote.isLive && currentQuote.bid > 0) {
      const nextClose = isDirectMt5 ? roundSym(currentQuote.bid) : currentQuote.bid;
      if (close <= 0 || Math.abs(nextClose - close) / close <= 0.025) {
        close = nextClose;
        if (close > high) high = close;
        if (close < low) low = close;
      }
    }

    return {
      time: c.time,
      open,
      high,
      low,
      close,
      volume: c.volume,
    };
  });

  const cfg = SYMBOL_CONFIGS[symbol];
  const isMt5 = isMt5Connected();
  const sourceName = isMt5
    ? `⚡ MT5 LIVE BRIDGE (${mt5Status.broker}) • Spread: ${currentQuote.spreadPips.toFixed(1)}${cfg.category === 'CRYPTO' ? '$' : 'p'}`
    : `${currentQuote.source} (Spread: ${currentQuote.spreadPips.toFixed(1)}${cfg.category === 'CRYPTO' ? '$' : 'p'})`;

  return {
    candles: calibrated,
    source: sourceName,
    spotQuote: currentQuote,
    symbolConfig: cfg,
  };
}

export async function getGoldCandles(
  timeframe: SupportedTimeframe
): Promise<{ candles: Candle[]; source: string; spotQuote: LiveSpotQuote }> {
  return getMarketCandles('XAUUSD', timeframe);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
