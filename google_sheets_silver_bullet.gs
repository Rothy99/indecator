/**
 * ============================================================================
 * INDECATOR — Silver Bullet By Mano -> Google Sheets Trade & Win-Rate Logger
 * ============================================================================
 * Logs ONLY Activated trades, updates Result to TP1 / TP2 / SL automatically,
 * and auto-calculates live Win Rate % & Net R on the "Win Rate Summary" tab.
 *
 * HOW TO SETUP (1 minute):
 *   1. Open your Google Sheet -> Extensions -> Apps Script
 *   2. Delete any existing code and paste this entire file
 *   3. Click Deploy -> New deployment -> Select type: Web app
 *   4. Execute as: "Me" | Who has access: "Anyone" -> Click Deploy
 *   5. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *   6. Paste it into "⚙️ Set Sheet URL" on the 🔫 Silver Bullet tab
 *      (and/or set GOOGLE_SHEET_WEBHOOK_URL in .env / Vercel Env Vars).
 * ============================================================================
 */

const LOG_SHEET_NAME = 'Silver Bullet';
const SUMMARY_SHEET_NAME = 'Win Rate Summary';

const LOG_HEADERS = [
  'Trade ID',
  'Activated At (UTC+7)',
  'Symbol',
  'Timeframe',
  'Session',
  'Direction',
  'Order Type',
  'Entry',
  'SL',
  'TP1 (1:2)',
  'TP2 (1:3)',
  'Risk ($)',
  'Confidence %',
  'Result',
  'Exit Price',
  'Result (R)',
  'Closed At (UTC+7)',
  'Strategy',
];

function getOrCreateLogSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(LOG_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(LOG_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(LOG_HEADERS);
    const hdr = sheet.getRange(1, 1, 1, LOG_HEADERS.length);
    hdr.setFontWeight('bold');
    hdr.setBackground('#0f172a');
    hdr.setFontColor('#f8fafc');
    hdr.setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSummarySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sum = ss.getSheetByName(SUMMARY_SHEET_NAME);
  if (sum) return sum;

  sum = ss.insertSheet(SUMMARY_SHEET_NAME);
  const rows = [
    ['SILVER BULLET WIN RATE SUMMARY', 'VALUE', '', '', '', '', ''],
    ['Total Activated Trades', '=COUNTA(\'Silver Bullet\'!A2:A)', '', '', '', '', ''],
    ['Currently Active', '=COUNTIF(\'Silver Bullet\'!N2:N,"ACTIVE")', '', '', '', '', ''],
    ['Closed Trades (TP1 + TP2 + SL)', '=COUNTIF(\'Silver Bullet\'!N2:N,"TP1")+COUNTIF(\'Silver Bullet\'!N2:N,"TP2")+COUNTIF(\'Silver Bullet\'!N2:N,"SL")', '', '', '', '', ''],
    ['TP1 Wins (1:2)', '=COUNTIF(\'Silver Bullet\'!N2:N,"TP1")', '', '', '', '', ''],
    ['TP2 Wins (1:3)', '=COUNTIF(\'Silver Bullet\'!N2:N,"TP2")', '', '', '', '', ''],
    ['Total Wins (TP1 + TP2)', '=B5+B6', '', '', '', '', ''],
    ['Stop Loss (SL)', '=COUNTIF(\'Silver Bullet\'!N2:N,"SL")', '', '', '', '', ''],
    ['WIN RATE (%)', '=IFERROR(B7/B4,0)', '', '', '', '', ''],
    ['TOTAL NET R', '=SUM(\'Silver Bullet\'!P2:P)', '', '', '', '', ''],
    ['', '', '', '', '', '', ''],
    ['TIMEFRAME BREAKDOWN', 'TOTAL', 'ACTIVE', 'TP1 (2R)', 'TP2 (3R)', 'SL (-1R)', 'WIN RATE (%)'],
    ['15M', '=COUNTIF(\'Silver Bullet\'!D2:D,"15M")', '=COUNTIFS(\'Silver Bullet\'!D2:D,"15M",\'Silver Bullet\'!N2:N,"ACTIVE")', '=COUNTIFS(\'Silver Bullet\'!D2:D,"15M",\'Silver Bullet\'!N2:N,"TP1")', '=COUNTIFS(\'Silver Bullet\'!D2:D,"15M",\'Silver Bullet\'!N2:N,"TP2")', '=COUNTIFS(\'Silver Bullet\'!D2:D,"15M",\'Silver Bullet\'!N2:N,"SL")', '=IFERROR((D13+E13)/(D13+E13+F13),0)'],
    ['1H',  '=COUNTIF(\'Silver Bullet\'!D2:D,"1H")',  '=COUNTIFS(\'Silver Bullet\'!D2:D,"1H",\'Silver Bullet\'!N2:N,"ACTIVE")',  '=COUNTIFS(\'Silver Bullet\'!D2:D,"1H",\'Silver Bullet\'!N2:N,"TP1")',  '=COUNTIFS(\'Silver Bullet\'!D2:D,"1H",\'Silver Bullet\'!N2:N,"TP2")',  '=COUNTIFS(\'Silver Bullet\'!D2:D,"1H",\'Silver Bullet\'!N2:N,"SL")',  '=IFERROR((D14+E14)/(D14+E14+F14),0)'],
    ['4H',  '=COUNTIF(\'Silver Bullet\'!D2:D,"4H")',  '=COUNTIFS(\'Silver Bullet\'!D2:D,"4H",\'Silver Bullet\'!N2:N,"ACTIVE")',  '=COUNTIFS(\'Silver Bullet\'!D2:D,"4H",\'Silver Bullet\'!N2:N,"TP1")',  '=COUNTIFS(\'Silver Bullet\'!D2:D,"4H",\'Silver Bullet\'!N2:N,"TP2")',  '=COUNTIFS(\'Silver Bullet\'!D2:D,"4H",\'Silver Bullet\'!N2:N,"SL")',  '=IFERROR((D15+E15)/(D15+E15+F15),0)'],
  ];
  sum.getRange(1, 1, rows.length, 7).setValues(rows);
  sum.getRange('B9').setNumberFormat('0.0%');
  sum.getRange('G13:G15').setNumberFormat('0.0%');
  sum.getRange('A1:B1').setFontWeight('bold').setBackground('#0f172a').setFontColor('#f8fafc');
  sum.getRange('A9:B9').setFontWeight('bold').setBackground('#dcfce7').setFontColor('#166534');
  sum.getRange('A12:G12').setFontWeight('bold').setBackground('#0f172a').setFontColor('#f8fafc');
  return sum;
}

function formatUtc7_(isoOrNow) {
  const dt = isoOrNow ? new Date(isoOrNow) : new Date();
  return Utilities.formatDate(dt, 'Asia/Phnom_Penh', 'yyyy-MM-dd HH:mm:ss');
}

function normalizeResult_(raw) {
  const s = String(raw || 'ACTIVE').toUpperCase();
  if (s.indexOf('TP2') >= 0) return 'TP2';
  if (s.indexOf('TP1') >= 0) return 'TP1';
  if (s.indexOf('BE(HIT)') >= 0 || s === 'BE_HIT') return 'BE(HIT)';
  if (s.indexOf('BE(SET)') >= 0 || s === 'BE_SET') return 'BE(SET)';
  if (s === 'SL' || s.indexOf('SL_') >= 0 || s.indexOf('STOP') >= 0) return 'SL';
  return 'ACTIVE';
}

function styleResultCell_(cell, result) {
  if (result === 'TP2') {
    cell.setBackground('#065f46').setFontColor('#ecfdf5').setFontWeight('bold');
  } else if (result === 'TP1') {
    cell.setBackground('#166534').setFontColor('#dcfce7').setFontWeight('bold');
  } else if (result === 'BE(SET)') {
    cell.setBackground('#0e7490').setFontColor('#ecfeff').setFontWeight('bold');
  } else if (result === 'BE(HIT)') {
    cell.setBackground('#78350f').setFontColor('#fef3c7').setFontWeight('bold');
  } else if (result === 'SL') {
    cell.setBackground('#991b1b').setFontColor('#fee2e2').setFontWeight('bold');
  } else {
    cell.setBackground('#1e3a8a').setFontColor('#dbeafe').setFontWeight('bold');
  }
}

function findTradeRow_(sheet, tradeId, symbol, tf, direction, strategy) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const cols = Math.max(18, sheet.getLastColumn());
  const values = sheet.getRange(2, 1, lastRow - 1, cols).getValues();
  // 1. Exact Trade ID match (search newest first)
  if (tradeId) {
    for (let i = values.length - 1; i >= 0; i--) {
      if (String(values[i][0]) === String(tradeId)) return i + 2;
    }
  }
  // 2. Fallback: latest ACTIVE or TP1 row with same Symbol + TF + Direction + Strategy
  for (let i = values.length - 1; i >= 0; i--) {
    const st = String(values[i][13] || '').toUpperCase();
    const rowStrat = String(values[i][17] || 'Silver Bullet').toUpperCase();
    if (
      String(values[i][2]).toUpperCase() === symbol &&
      String(values[i][3]).toUpperCase() === tf &&
      String(values[i][5]).toUpperCase() === direction &&
      (!strategy || rowStrat === String(strategy).toUpperCase()) &&
      (st === 'ACTIVE' || st === 'BE(SET)' || st === 'TP1')
    ) {
      return i + 2;
    }
  }
  return -1;
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const rows = Array.isArray(data.rows) ? data.rows : [data];
    const sheet = getOrCreateLogSheet_();
    ensureSummarySheet_();

    let inserted = 0;
    let updated = 0;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {};
      const symbol = String(r.symbol || 'XAUUSD').toUpperCase();
      const tf = String(r.timeframe || '15M').toUpperCase();
      const dirRaw = String(r.direction || 'BUY').toUpperCase();
      const direction = dirRaw === 'LONG' ? 'BUY' : (dirRaw === 'SHORT' ? 'SELL' : dirRaw);
      const result = normalizeResult_(r.result || r.status);
      const strategy = String(r.strategy || 'Silver Bullet');
      const tradeId = String(r.tradeId || ('SB-' + tf + '-' + direction + '-' + Date.now()));
      const nowStr = r.timestamp || formatUtc7_(r.isoTime);
      const exitPrice = r.exitPrice ? Number(Number(r.exitPrice).toFixed(2)) : '';

      const existingRow = findTradeRow_(sheet, tradeId, symbol, tf, direction, strategy);

      if (existingRow > 0) {
        // Update existing trade row when BE(SET) / BE(HIT) / TP1 / TP2 / SL hits
        const currentResult = String(sheet.getRange(existingRow, 14).getValue() || '').toUpperCase();
        // Do not overwrite final closed states
        if (currentResult === 'TP2' || currentResult === 'SL' || currentResult === 'BE(HIT)') continue;
        if (currentResult === 'TP1' && (result === 'ACTIVE' || result === 'BE(SET)')) continue;
        if (currentResult === 'BE(SET)' && result === 'ACTIVE') continue;

        sheet.getRange(existingRow, 14).setValue(result);
        styleResultCell_(sheet.getRange(existingRow, 14), result);
        if (exitPrice !== '') sheet.getRange(existingRow, 15).setValue(exitPrice);
        sheet.getRange(existingRow, 16).setFormula('=IF(N' + existingRow + '="TP2",3,IF(N' + existingRow + '="TP1",2,IF(N' + existingRow + '="BE(HIT)",0,IF(N' + existingRow + '="SL",-1,""))))');
        if (result === 'TP1' || result === 'TP2' || result === 'SL' || result === 'BE(HIT)') {
          sheet.getRange(existingRow, 17).setValue(r.closedAt || nowStr);
        }
        updated++;
      } else {
        // Insert new activated trade row
        const entry = Number(r.entry || 0);
        const sl = Number(r.stopLoss || r.sl || 0);
        const tp1 = Number(r.tp1 || 0);
        const tp2 = Number(r.tp2 || 0);
        const risk = r.risk != null ? Number(r.risk) : Math.abs(entry - sl);
        // Insert new activated trade at Row 2 (DESC — newest on top!)
        sheet.insertRowBefore(2);
        const targetRow = 2;
        sheet.getRange(targetRow, 1, 1, 18).setValues([[
          tradeId,
          nowStr,
          symbol,
          tf,
          String(r.session || 'Silver Bullet'),
          direction,
          String(r.orderType || 'MARKET'),
          entry ? Number(entry.toFixed(2)) : '',
          sl ? Number(sl.toFixed(2)) : '',
          tp1 ? Number(tp1.toFixed(2)) : '',
          tp2 ? Number(tp2.toFixed(2)) : '',
          risk ? Number(risk.toFixed(2)) : '',
          r.confidence != null ? Number(r.confidence) : '',
          result,
          exitPrice,
          '=IF(N' + targetRow + '="TP2",3,IF(N' + targetRow + '="TP1",2,IF(N' + targetRow + '="BE(HIT)",0,IF(N' + targetRow + '="SL",-1,""))))',
          (result === 'TP1' || result === 'TP2' || result === 'SL' || result === 'BE(HIT)') ? (r.closedAt || nowStr) : '',
          strategy,
        ]]);
        styleResultCell_(sheet.getRange(targetRow, 14), result);
        inserted++;
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true, rowsInserted: inserted, rowsUpdated: updated, sheetName: LOG_SHEET_NAME }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: String(err && err.message ? err.message : err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : '';
    if (action === 'read') {
      const sheet = getOrCreateLogSheet_();
      const lastRow = sheet.getLastRow();
      const trades = [];
      if (lastRow >= 2) {
        const cols = Math.max(18, sheet.getLastColumn());
        const vals = sheet.getRange(2, 1, lastRow - 1, cols).getDisplayValues();
        for (let i = 0; i < vals.length; i++) {
          const r = vals[i];
          if (!r[0]) continue;
          const tid = String(r[0]);
          const strat = String(r[17] || (tid.indexOf('TBS-') === 0 ? 'TBS' : 'Silver Bullet'));
          trades.push({
            tradeId: tid,
            activatedAt: String(r[1] || ''),
            symbol: String(r[2] || 'XAUUSD'),
            timeframe: String(r[3] || ''),
            session: String(r[4] || ''),
            direction: String(r[5] || ''),
            orderType: String(r[6] || ''),
            entry: Number(r[7] || 0),
            sl: Number(r[8] || 0),
            tp1: Number(r[9] || 0),
            tp2: Number(r[10] || 0),
            risk: Number(r[11] || 0),
            confidence: Number(r[12] || 0),
            result: normalizeResult_(r[13]),
            exitPrice: r[14] ? Number(r[14]) : null,
            resultR: r[15] !== '' ? Number(r[15]) : null,
            closedAt: String(r[16] || ''),
            strategy: strat,
          });
        }
      }
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, sheetName: LOG_SHEET_NAME, trades: trades }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, sheetName: LOG_SHEET_NAME, summarySheet: SUMMARY_SHEET_NAME }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err && err.message ? err.message : err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
