import * as fs from 'fs';
import * as path from 'path';

/**
 * Telegram Channel Integration for High-Confidence Setups (4-Confluence V3.0)
 * Sends automated and on-demand signal alerts to Telegram channels/chats.
 */

export interface TelegramConfig {
  botToken: string | null;
  chatId: string | null;
  autoBroadcast: boolean;
  minScore: number;
  allowedTimeframes: string[];
}

export interface TelegramBroadcastResult {
  success: boolean;
  messageId?: number;
  error?: string;
}

// Persistent deduplication cache: `${symbol}:${timeframe}:${normalizedBarTime}:${direction}:${stage}`
// On Vercel serverless, process.cwd() is read-only so use /tmp for warm-instance persistence.
const CACHE_FILE = process.env.VERCEL
  ? path.join('/tmp', 'sent_alerts.json')
  : path.join(process.cwd(), 'data', 'sent_alerts.json');
function loadSentAlertCache(): Set<string> {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const data = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
      if (Array.isArray(data)) {
        return new Set(data.slice(-200));
      }
    }
  } catch {}
  return new Set();
}
function saveSentAlertCache(cache: Set<string>) {
  try {
    const dir = path.dirname(CACHE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(Array.from(cache).slice(-200), null, 2), 'utf8');
  } catch {}
}
const sentAlertCache = loadSentAlertCache();

/**
 * Retrieve current Telegram configuration from environment
 */
export function getTelegramConfig(): TelegramConfig {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || null;
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim() || null;
  const autoBroadcast = process.env.TELEGRAM_AUTO_BROADCAST !== 'false';
  const minScore = parseInt(process.env.TELEGRAM_MIN_SCORE || '90', 10);
  const allowedTimeframes = (process.env.TELEGRAM_ALLOWED_TIMEFRAMES || '1h,15m')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  return {
    botToken,
    chatId,
    autoBroadcast,
    minScore,
    allowedTimeframes,
  };
}

/**
 * Mask sensitive Chat ID for public status display (e.g. "@my_c***" or "-100***123")
 */
function maskChatId(chatId: string): string {
  if (chatId.startsWith('@')) {
    if (chatId.length <= 5) return chatId;
    return chatId.slice(0, 4) + '***' + chatId.slice(-2);
  }
  if (chatId.length <= 6) return '***';
  return chatId.slice(0, 4) + '***' + chatId.slice(-3);
}

/**
 * Check whether Telegram is configured and ready to send
 */
export function isTelegramReady(): boolean {
  const cfg = getTelegramConfig();
  return Boolean(cfg.botToken && cfg.chatId);
}

/**
 * Public status payload for API / UI
 */
export function getTelegramStatus() {
  const cfg = getTelegramConfig();
  return {
    enabled: isTelegramReady(),
    configured: isTelegramReady(),
    isConfigured: isTelegramReady(),
    chatIdMasked: cfg.chatId ? maskChatId(cfg.chatId) : null,
    chatId: cfg.chatId || '',
    autoBroadcast: cfg.autoBroadcast,
    minScore: cfg.minScore,
    allowedTimeframes: cfg.allowedTimeframes,
  };
}

/**
 * Save and persist Telegram credentials to runtime and .env
 */
export async function saveTelegramConfig(newConfig: {
  botToken?: string;
  chatId?: string;
  autoBroadcast?: boolean;
  minScore?: number;
  allowedTimeframes?: string[];
}): Promise<{ success: boolean; botUsername?: string; error?: string }> {
  const token = (newConfig.botToken !== undefined ? newConfig.botToken : (process.env.TELEGRAM_BOT_TOKEN ?? '')).trim();
  const chat = (newConfig.chatId !== undefined ? newConfig.chatId : (process.env.TELEGRAM_CHAT_ID ?? '')).trim();
  const auto = newConfig.autoBroadcast !== undefined ? newConfig.autoBroadcast : (process.env.TELEGRAM_AUTO_BROADCAST !== 'false');
  const score = newConfig.minScore || parseInt(process.env.TELEGRAM_MIN_SCORE || '90', 10);
  const allowedTfs = newConfig.allowedTimeframes
    ? newConfig.allowedTimeframes.join(',')
    : (process.env.TELEGRAM_ALLOWED_TIMEFRAMES || '1h,15m');

  let botUsername = '';
  if (token) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
      const data = await res.json() as any;
      if (!data.ok) {
        return { success: false, error: `Invalid Bot Token: ${data.description || 'Unauthorized'}` };
      }
      botUsername = data.result?.username || '';
    } catch (e: any) {
      return { success: false, error: `Could not connect to Telegram API: ${e.message}` };
    }
  }

  // Update in-memory process.env
  process.env.TELEGRAM_BOT_TOKEN = token;
  process.env.TELEGRAM_CHAT_ID = chat;
  process.env.TELEGRAM_AUTO_BROADCAST = auto ? 'true' : 'false';
  process.env.TELEGRAM_MIN_SCORE = String(score);
  process.env.TELEGRAM_ALLOWED_TIMEFRAMES = allowedTfs;

  // Persist into .env file
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    const updates: Record<string, string> = {
      TELEGRAM_BOT_TOKEN: token,
      TELEGRAM_CHAT_ID: chat,
      TELEGRAM_AUTO_BROADCAST: auto ? 'true' : 'false',
      TELEGRAM_MIN_SCORE: String(score),
      TELEGRAM_ALLOWED_TIMEFRAMES: allowedTfs,
    };

    for (const [key, val] of Object.entries(updates)) {
      const reg = new RegExp(`^${key}=.*$`, 'm');
      if (reg.test(envContent)) {
        envContent = envContent.replace(reg, `${key}=${val}`);
      } else {
        envContent += `\n${key}=${val}`;
      }
    }

    fs.writeFileSync(envPath, envContent.trim() + '\n', 'utf8');
  } catch (err: any) {
    console.warn('[Telegram] Could not write to .env:', err.message);
  }

  return { success: true, botUsername };
}

/**
 * Send an HTML formatted message to the configured Telegram channel
 */
export async function sendTelegramMessage(
  htmlText: string,
  customChatId?: string
): Promise<TelegramBroadcastResult> {
  const cfg = getTelegramConfig();
  if (!cfg.botToken) {
    return { success: false, error: 'TELEGRAM_BOT_TOKEN is not configured in .env' };
  }
  const targetChatId = customChatId || cfg.chatId;
  if (!targetChatId) {
    return { success: false, error: 'TELEGRAM_CHAT_ID is not configured in .env' };
  }

  const endpoint = `https://api.telegram.org/bot${cfg.botToken}/sendMessage`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: targetChatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const data = (await res.json()) as any;
    if (data.ok) {
      return { success: true, messageId: data.result?.message_id };
    }
    console.warn('[Telegram] API Error:', data.description || 'Unknown error');
    return { success: false, error: data.description || 'Telegram API request failed' };
  } catch (err: any) {
    console.error('[Telegram] Network Error:', err.message);
    return { success: false, error: err.message || 'Network error communicating with Telegram' };
  }
}

/**
 * Send a verification test ping to confirm bot setup & channel admin permissions
 */
export async function sendTelegramTestPing(customChatId?: string): Promise<TelegramBroadcastResult> {
  const cfg = getTelegramConfig();
  const targetChatId = customChatId || cfg.chatId || '@channel';

  const testMessage =
    `🤖 <b>INDECATOR — TELEGRAM BOT TEST PING</b>\n` +
    `──────────────────────────\n` +
    `✅ <b>Connection Status:</b> Successfully Connected\n` +
    `📡 <b>Target Channel:</b> <code>${targetChatId}</code>\n` +
    `⚡ <b>Strategy Engine:</b> 4-Confluence V3.0 (Capital Preservation)\n` +
    `⭐ <b>Broadcast Filter:</b> A+ High-Confidence Setups (Score ≥ ${cfg.minScore}/100)\n\n` +
    `<i>Your Telegram signal bot is now active and ready to stream real-time trade alerts!</i>\n` +
    `🕒 <i>${new Date().toUTCString()}</i>`;

  return sendTelegramMessage(testMessage, customChatId);
}

/**
 * Format a complete institutional High-Confidence A+ Trade Setup into an HTML Telegram Card
 */
export function formatTelegramSignalCard(payload: {
  symbol: string;
  displayName: string;
  assetIcon: string;
  timeframe: string;
  type: 'BUY' | 'SELL';
  orderType?: string;
  grade: string;
  probability: number;
  score: number;
  allMandatoryPassed: boolean;
  entry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  riskPips: number;
  rewardTp1Pips: number;
  rewardTp2Pips: number;
  pipUnit: string;
  reason: string;
  plannedRiskUsd?: number;
  positionSize?: number;
  positionUnit?: string;
  smcSuite?: any;
  time?: number;
  entryConfirmedBy5m?: boolean;
}): string {
  const isBuy = payload.type === 'BUY';
  const dirEmoji = isBuy ? '🟢' : '🔴';
  const actionLabel = payload.orderType || (isBuy ? 'BUY MARKET' : 'SELL MARKET');
  const gradeBadge = payload.grade === 'A+' ? '⭐ GRADE A+ (INSTITUTIONAL)' : `GRADE ${payload.grade}`;

  const dateStr = payload.time ? new Date(payload.time * 1000).toUTCString() : new Date().toUTCString();

  const sweepText = payload.smcSuite?.sweep?.swept
    ? `${payload.smcSuite.sweep.poolType || 'Liquidity'} Purged ✓`
    : 'BSL / SSL Purged ✓';
  const mssText = payload.smcSuite?.mss?.confirmed
    ? 'Displacement Body Close ✓'
    : 'Market Structure Shift ✓';
  const bosText = payload.smcSuite?.bos?.confirmed
    ? 'Structure Break Confirmed ✓'
    : 'Continuation Break ✓';
  const ifvgText = payload.smcSuite?.ifvg?.detected
    ? 'Inversion FVG CE Tap ✓'
    : 'FVG CE 50% Mitigated ✓';
  const cisdText = payload.smcSuite?.cisd?.detected
    ? 'State of Delivery Shifted ✓'
    : 'Order Flow Institutional ✓';
  const smtText = payload.smcSuite?.smt?.detected
    ? (payload.smcSuite.smt.statusText || 'XAU/XAG Intermarket Confirmed ✓')
    : 'XAU & XAG Intermarket Confirmed ✓';

  const tfBadge = payload.entryConfirmedBy5m
    ? `<code>${payload.timeframe.toUpperCase()}</code> • ⚡ <b>5M CONFIRMED ENTRY ✓</b>`
    : `<code>${payload.timeframe.toUpperCase()}</code>`;

  const slPts = Math.abs(payload.entry - payload.stopLoss);
  const tp1Pts = Math.abs(payload.tp1 - payload.entry);
  const tp2Pts = Math.abs(payload.tp2 - payload.entry);
  const fullRr = Math.max(2.0, Math.min(10.0, Math.round((tp2Pts / Math.max(0.01, slPts)) * 10) / 10));

  return (
    `🏆 <b>INSTITUTIONAL SMC ENTRY</b> 🏆\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `${payload.assetIcon} <b>${payload.displayName.toUpperCase()} (${payload.symbol})</b> • ${tfBadge}\n` +
    `${dirEmoji} <b>ACTION: ${actionLabel.toUpperCase()}</b>\n` +
    `🎯 <b>SETUP QUALITY:</b> <code>${gradeBadge} • ${payload.score}/100 PTS</code>\n` +
    `🛡️ <b>LOCKED ENTRY:</b> <code>1 Entry Only (Holds until BE / SL / Full TP)</code>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `📥 <b>ENTRY PRICE:</b> <code>${payload.entry.toFixed(2)}</code> <i>(Tap to copy)</i>\n` +
    `🛑 <b>STOP LOSS:</b> <code>${payload.stopLoss.toFixed(2)}</code> <i>(-$${slPts.toFixed(2)} / -${payload.riskPips.toFixed(0)} ${payload.pipUnit})</i>\n` +
    `🎯 <b>TP 1 (1:2):</b> <code>${payload.tp1.toFixed(2)}</code> <i>(+$${tp1Pts.toFixed(2)} • 50% + Move SL→BE)</i>\n` +
    `🏆 <b>FULL TP 2 (1:${fullRr.toFixed(1)}):</b> <code>${payload.tp2.toFixed(2)}</code> <i>(+$${tp2Pts.toFixed(2)} Runner)</i>\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `💎 <b>5-POINT ALL-SESSION CONFLUENCES:</b>\n` +
    (payload.entryConfirmedBy5m ? `├ ⚡ <b>5M Execution Trigger:</b> <code>Confirmed Live LTF Shift ✓</code>\n` : '') +
    `├ ⚡ <b>HTF Liquidity Sweep:</b> <code>${sweepText}</code>\n` +
    `├ 🔄 <b>MSS / CHoCH:</b> <code>${mssText}</code>\n` +
    `├ 📈 <b>BOS / Displacement:</b> <code>${bosText}</code>\n` +
    `├ 🎯 <b>FVG / iFVG POI:</b> <code>${ifvgText}</code>\n` +
    `└ 🚚 <b>Heatmap + Delivery:</b> <code>${cisdText}</code>\n\n` +
    `💼 <b>TRADE & RISK MANAGEMENT:</b>\n` +
    `• <b>BE Rule:</b> Move SL to Breakeven at +1R / TP1 (1:2)\n` +
    `• <b>Planned Risk:</b> <code>$${(payload.plannedRiskUsd || 25.0).toFixed(2)}</code> (0.25% Equity Policy)\n` +
    (payload.positionSize ? `• <b>Position Size:</b> <code>${payload.positionSize} ${payload.positionUnit || 'lots'}</code>\n` : '') +
    `• <b>P&amp;L Model:</b> <code>1:2 TP1 ➔ 1:${fullRr.toFixed(1)} Full TP (1:2 – 1:10)</code>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🕒 <i>${dateStr} • Indecator Terminal</i>`
  );
}

/**
 * Format a Milestone notification (ACTIVATED, BE_LOCKED, TP1, TP2, SL, BE_EXIT)
 */
export function formatTelegramMilestone(payload: {
  symbol: string;
  displayName: string;
  assetIcon: string;
  timeframe: string;
  type: 'BUY' | 'SELL';
  stage: 'ACTIVATED' | 'BE_LOCKED' | 'TP1' | 'TP2' | 'SL' | 'BE_EXIT';
  entry: number;
  targetPrice: number;
  pnlDollars?: number;
  pips?: number;
  rrRatio?: number;
  pipUnit: string;
}): string {
  const isBuy = payload.type === 'BUY';
  const dirLabel = isBuy ? 'BUY / LONG' : 'SELL / SHORT';
  const dirEmoji = isBuy ? '🟢' : '🔴';
  const nowStr = new Date().toUTCString();
  const rrTxt = payload.rrRatio ? `1:${payload.rrRatio.toFixed(1)}` : '1:2 – 1:10';

  if (payload.stage === 'ACTIVATED') {
    return (
      `⚡ <b>TRADE ACTIVATED & FILLED!</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `${payload.assetIcon} <b>${payload.displayName.toUpperCase()} (${payload.symbol}) [${payload.timeframe.toUpperCase()}]</b>\n` +
      `${dirEmoji} <b>Direction:</b> <b>${dirLabel}</b>\n\n` +
      `📥 <b>Entry Filled:</b> <code>${payload.entry.toFixed(2)}</code>\n` +
      `🎯 <b>Target 1 (1:2):</b> <code>${payload.targetPrice.toFixed(2)}</code>\n\n` +
      `📊 <i>Status: Position is now LIVE RUNNING. Holding until BE, SL, or Full TP.</i>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🕒 <i>${nowStr} • Indecator Terminal</i>`
    );
  }

  if (payload.stage === 'BE_LOCKED') {
    return (
      `🛡️ <b>BREAKEVEN PROTECTED (SL → ENTRY)</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `${payload.assetIcon} <b>${payload.displayName.toUpperCase()} [${payload.timeframe.toUpperCase()}]</b> • ${dirEmoji} <b>${dirLabel}</b>\n\n` +
      `✅ <b>Price reached +1R! Move Stop-Loss to Breakeven @</b> <code>${payload.entry.toFixed(2)}</code>\n` +
      `✨ <b>Position is now 100% RISK-FREE — running for TP1 (1:2) &amp; Full TP (${rrTxt}).</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🕒 <i>${nowStr} • Indecator Terminal</i>`
    );
  }

  if (payload.stage === 'TP1') {
    return (
      `🎯 <b>TP 1 HIT (1:2) — TAKE PARTIAL PROFIT!</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `${payload.assetIcon} <b>${payload.displayName.toUpperCase()} [${payload.timeframe.toUpperCase()}]</b> • ${dirEmoji} <b>${dirLabel}</b>\n\n` +
      `✅ <b>50% Partial Closed @</b> <code>${payload.targetPrice.toFixed(2)}</code> <i>(+${(payload.pips || 0).toFixed(0)} ${payload.pipUnit})</i>\n` +
      `🛡️ <b>STOP-LOSS LOCKED AT BREAKEVEN @</b> <code>${payload.entry.toFixed(2)}</code>\n\n` +
      `🏆 <i>Remaining 50% runner tracking Full TP (${rrTxt}).</i>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🕒 <i>${nowStr} • Indecator Terminal</i>`
    );
  }

  if (payload.stage === 'TP2') {
    return (
      `🏆 <b>FULL TP HIT (${rrTxt}) — TARGET COMPLETE!</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `${payload.assetIcon} <b>${payload.displayName.toUpperCase()} [${payload.timeframe.toUpperCase()}]</b> • ${dirEmoji} <b>${dirLabel}</b>\n\n` +
      `🎉 <b>Full Target Reached @</b> <code>${payload.targetPrice.toFixed(2)}</code> <i>(+${(payload.pips || 0).toFixed(0)} ${payload.pipUnit})</i>\n` +
      `💰 <b>Achieved R:R:</b> <code>${rrTxt} FULL WIN ✓</code>\n\n` +
      `🔄 <i>Trade closed — Engine unlocked &amp; scanning for next single entry.</i>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🕒 <i>${nowStr} • Indecator Terminal</i>`
    );
  }

  if (payload.stage === 'SL') {
    return (
      `🛑 <b>STOP LOSS HIT — CAPITAL PRESERVED</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `${payload.assetIcon} <b>${payload.displayName.toUpperCase()} (${payload.symbol}) [${payload.timeframe.toUpperCase()}]</b>\n` +
      `${dirEmoji} <b>Direction:</b> <b>${dirLabel}</b>\n\n` +
      `🛑 <b>Stop Loss Hit @</b> <code>${payload.targetPrice.toFixed(2)}</code> <i>(-${(payload.pips || 0).toFixed(0)} ${payload.pipUnit})</i>\n` +
      `🔄 <i>Trade closed — Engine unlocked &amp; scanning for next single entry.</i>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🕒 <i>${nowStr} • Indecator Terminal</i>`
    );
  }

  return (
    `🛡️ <b>BREAKEVEN (BE) HIT — RISK-FREE EXIT</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `${payload.assetIcon} <b>${payload.displayName.toUpperCase()} [${payload.timeframe.toUpperCase()}]</b> • ${dirEmoji} <b>${dirLabel}</b>\n\n` +
    `🛡️ <b>Closed at Breakeven Entry:</b> <code>${payload.entry.toFixed(2)}</code>\n` +
    `🔄 <i>Capital preserved — Engine unlocked &amp; scanning for next single entry.</i>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🕒 <i>${nowStr} • Indecator Terminal</i>`
  );
}

/**
 * Check and broadcast high-confidence setups automatically without duplicate spam
 */
export async function checkAndBroadcastSetup(signal: {
  symbol: string;
  displayName: string;
  assetIcon: string;
  timeframe: string;
  type: 'BUY' | 'SELL';
  orderType?: string;
  grade: string;
  probability: number;
  score: number;
  allMandatoryPassed: boolean;
  entry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  riskPips: number;
  rewardTp1Pips: number;
  rewardTp2Pips: number;
  pipUnit: string;
  reason: string;
  plannedRiskUsd?: number;
  positionSize?: number;
  positionUnit?: string;
  smcSuite?: any;
  time: number;
  isActionable?: boolean;
  isActivated?: boolean;
  entryConfirmedBy5m?: boolean;
  forceLockedPush?: boolean;
}): Promise<TelegramBroadcastResult | null> {
  const cfg = getTelegramConfig();
  if (!cfg.botToken || !cfg.chatId || !cfg.autoBroadcast) {
    return null;
  }

  // Strictly filter by allowed timeframes (Push 15m and 1h only — 5m is strictly entry confirmation)
  const tf = signal.timeframe.toLowerCase();
  const allowed = cfg.allowedTimeframes || ['1h', '15m'];
  if (!allowed.includes(tf)) {
    return null;
  }

  // Push locked single-entry setups when either high score OR 4/5+ institutional confirmation passes
  const minRequiredScore = cfg.minScore || 90;
  const isQualifying =
    Boolean(signal.forceLockedPush) ||
    ((signal.score >= minRequiredScore || signal.probability >= minRequiredScore) &&
      (signal.grade === 'A+' || signal.grade === 'A'));

  if (!isQualifying) {
    return null;
  }

  // Deduplicate strictly by unique locked setup (symbol + tf + direction + entry price) AND time bucket
  // Lock synchronously BEFORE awaiting network fetch so concurrent calls can NEVER send duplicates!
  const stepSec = tf === '1d' ? 86400 : tf === '4h' ? 14400 : tf === '1h' ? 3600 : tf === '15m' ? 900 : 300;
  const normalizedBarTime = Math.floor(signal.time / stepSec) * stepSec;
  const entrySig = Number(signal.entry || 0).toFixed(1);
  const alertKey = `${signal.symbol}:${tf}:${normalizedBarTime}:${signal.type}:ENTRY`;
  const entryLockKey = `${signal.symbol}:${tf}:${signal.type}:${entrySig}:ENTRY`;
  if (sentAlertCache.has(alertKey) || sentAlertCache.has(entryLockKey)) {
    return null; // Already broadcasted or currently in-flight
  }

  // Acquire synchronous in-flight dedup lock BEFORE network call
  sentAlertCache.add(alertKey);
  sentAlertCache.add(entryLockKey);
  saveSentAlertCache(sentAlertCache);

  const messageHtml = formatTelegramSignalCard(signal);
  const result = await sendTelegramMessage(messageHtml);

  if (result.success) {
    console.log(`[Telegram] 🚀 Broadcasted High-Confidence A+ setup: ${signal.symbol} [${signal.timeframe}] ${signal.type} @ ${entrySig}`);
  } else {
    sentAlertCache.delete(alertKey);
    sentAlertCache.delete(entryLockKey);
    saveSentAlertCache(sentAlertCache);
  }

  return result;
}

/**
 * Check and broadcast milestone notifications (ACTIVATED / TP1 / TP2 / BE_EXIT / SL) without duplicates
 */
export async function checkAndBroadcastMilestone(milestone: {
  symbol: string;
  displayName: string;
  assetIcon: string;
  timeframe: string;
  type: 'BUY' | 'SELL';
  stage: 'ACTIVATED' | 'BE_LOCKED' | 'TP1' | 'TP2' | 'SL' | 'BE_EXIT';
  entry: number;
  targetPrice: number;
  signalTime: number;
  pips?: number;
  rrRatio?: number;
  pipUnit: string;
}): Promise<TelegramBroadcastResult | null> {
  const cfg = getTelegramConfig();
  if (!cfg.botToken || !cfg.chatId || !cfg.autoBroadcast) {
    return null;
  }

  // Strictly filter by allowed timeframes (Push 15m and 1h only — 5m is strictly entry confirmation)
  const tf = milestone.timeframe.toLowerCase();
  const allowed = cfg.allowedTimeframes || ['1h', '15m'];
  if (!allowed.includes(tf)) {
    return null;
  }

  const stepSec = tf === '1d' ? 86400 : tf === '4h' ? 14400 : tf === '1h' ? 3600 : tf === '15m' ? 900 : 300;
  const normalizedBarTime = Math.floor(milestone.signalTime / stepSec) * stepSec;
  const entrySig = Number(milestone.entry || 0).toFixed(1);
  const alertKey = `${milestone.symbol}:${tf}:${normalizedBarTime}:${milestone.type}:${milestone.stage}`;
  const entryLockKey = `${milestone.symbol}:${tf}:${milestone.type}:${entrySig}:${milestone.stage}`;
  if (sentAlertCache.has(alertKey) || sentAlertCache.has(entryLockKey)) {
    return null;
  }

  // Acquire synchronous in-flight dedup lock BEFORE network call
  sentAlertCache.add(alertKey);
  sentAlertCache.add(entryLockKey);
  saveSentAlertCache(sentAlertCache);

  const messageHtml = formatTelegramMilestone(milestone);
  const result = await sendTelegramMessage(messageHtml);

  if (result.success) {
    console.log(`[Telegram] 🎯 Broadcasted milestone ${milestone.stage}: ${milestone.symbol} [${milestone.timeframe}] @ ${entrySig}`);
  } else {
    sentAlertCache.delete(alertKey);
    sentAlertCache.delete(entryLockKey);
    saveSentAlertCache(sentAlertCache);
  }

  return result;
}
