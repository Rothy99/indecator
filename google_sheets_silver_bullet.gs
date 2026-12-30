/**
 * ============================================================================
 * INDECATOR — Silver Bullet By Mano -> Google Sheets Auto-Logger (Apps Script)
 * ============================================================================
 * HOW TO SETUP (1 minute):
 *   1. Open your Google Sheet -> Extensions -> Apps Script
 *   2. Delete any existing code and paste this entire file
 *   3. Click Deploy -> New deployment -> Select type: Web app
 *   4. Execute as: "Me" | Who has access: "Anyone" -> Click Deploy
 *   5. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *   6. Paste it into the "⚙️ Sheet URL" button on the 🔫 Silver Bullet tab
 *      (and/or set GOOGLE_SHEET_WEBHOOK_URL in your .env / Vercel Env Vars
 *      for 24/7 automatic server-side logging).
 * ============================================================================
 */

const SHEET_NAME = 'Silver Bullet';
const HEADERS = [
  'Timestamp (UTC+7)',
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
  'Status',
  'Reason',
  'Source',
];

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0f172a');
    headerRange.setFontColor('#f8fafc');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function formatUtc7_(isoOrNow) {
  const dt = isoOrNow ? new Date(isoOrNow) : new Date();
  return Utilities.formatDate(dt, 'Asia/Phnom_Penh', 'yyyy-MM-dd HH:mm:ss');
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const rows = Array.isArray(data.rows) ? data.rows : [data];
    const sheet = getOrCreateSheet_();
    let inserted = 0;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {};
      const entry = Number(r.entry || 0);
      const sl = Number(r.stopLoss || r.sl || 0);
      const tp1 = Number(r.tp1 || 0);
      const tp2 = Number(r.tp2 || 0);
      const risk = r.risk != null ? Number(r.risk) : Math.abs(entry - sl);

      sheet.appendRow([
        r.timestamp || formatUtc7_(r.isoTime),
        String(r.symbol || 'XAUUSD').toUpperCase(),
        String(r.timeframe || '15M').toUpperCase(),
        String(r.session || 'Silver Bullet'),
        String(r.direction || 'NO TRADE').toUpperCase(),
        String(r.orderType || 'LIMIT'),
        entry ? Number(entry.toFixed(2)) : '',
        sl ? Number(sl.toFixed(2)) : '',
        tp1 ? Number(tp1.toFixed(2)) : '',
        tp2 ? Number(tp2.toFixed(2)) : '',
        risk ? Number(risk.toFixed(2)) : '',
        r.confidence != null ? Number(r.confidence) : '',
        String(r.status || 'SAVED'),
        String(r.reason || ''),
        String(r.source || 'Web Indecator'),
      ]);
      inserted++;
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true, rowsInserted: inserted, sheetName: SHEET_NAME }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: String(err && err.message ? err.message : err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, sheetName: SHEET_NAME, service: 'Indecator Silver Bullet Logger' }))
    .setMimeType(ContentService.MimeType.JSON);
}
