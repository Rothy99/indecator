export const DASHBOARD_HTML = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#060911" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <title>XAU/USD — The 4-Confluence Master Strategy Terminal</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="/js/lightweight-charts.js"></script>
  <script>
    if (typeof LightweightCharts === 'undefined') {
      document.write('<script src="https://unpkg.com/lightweight-charts@4.2.0/dist/lightweight-charts.standalone.production.js"><\\/script>');
    }
  </script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;600;700;800&display=swap');
    :root {
      --bg-main: #07090e;
      --bg-panel: #0d121f;
      --bg-panel-elevated: #111728;
      --border-subtle: rgba(255, 255, 255, 0.07);
    }
    html, body {
      overflow-x: hidden;
      max-width: 100vw;
    }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: var(--bg-main);
      color: #f1f5f9;
      -webkit-tap-highlight-color: transparent;
      letter-spacing: -0.01em;
    }
    .mono {
      font-family: 'JetBrains Mono', monospace;
      font-feature-settings: "tnum" on, "zero" on;
    }
    .panel {
      background: var(--bg-panel);
      border: 1px solid var(--border-subtle);
      box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.4);
    }
    .panel-clean {
      background: rgba(13, 18, 31, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.06);
      backdrop-filter: blur(12px);
    }
    @keyframes flashUp {
      0% { background-color: rgba(16, 185, 129, 0.3); }
      100% { background-color: transparent; }
    }
    @keyframes flashDown {
      0% { background-color: rgba(244, 63, 94, 0.3); }
      100% { background-color: transparent; }
    }
    .tick-up { animation: flashUp 0.45s ease-out; }
    .tick-down { animation: flashDown 0.45s ease-out; }
    .banner-buy {
      background: linear-gradient(135deg, rgba(6, 78, 59, 0.3) 0%, #0d121f 70%);
      border: 1px solid rgba(16, 185, 129, 0.45);
    }
    .banner-sell {
      background: linear-gradient(135deg, rgba(136, 19, 55, 0.3) 0%, #0d121f 70%);
      border: 1px solid rgba(244, 63, 94, 0.45);
    }
    .banner-wait {
      background: linear-gradient(135deg, rgba(120, 53, 15, 0.22) 0%, #0d121f 70%);
      border: 1px solid rgba(245, 158, 11, 0.35);
    }
    /* Minimal sleek scrollbars */
    ::-webkit-scrollbar { width: 5px; height: 5px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 9999px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.25); }
    .scrollbar-none::-webkit-scrollbar { display: none; }
    .scrollbar-none { -ms-overflow-style: none; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
    .overflow-x-auto { -webkit-overflow-scrolling: touch; }
    .safe-pb { padding-bottom: max(0.5rem, env(safe-area-inset-bottom, 0px)); }
    .safe-pt { padding-top: max(0.5rem, env(safe-area-inset-top, 0px)); }
    @media (max-width: 640px) {
      body { padding-bottom: 5.5rem; }
      main { padding-left: 0.5rem !important; padding-right: 0.5rem !important; padding-top: 0.5rem !important; }
      .panel, .panel-clean { border-radius: 0.75rem; }
    }
  </style>
</head>
<body class="min-h-screen flex flex-col">

  <!-- Institutional Header (Compact Scrollable on Mobile, Sticky on Desktop) -->
  <header class="border-b border-slate-800/80 bg-[#07090e]/95 relative md:sticky md:top-0 z-40 backdrop-blur-md safe-pt">
    <div class="max-w-[1600px] mx-auto px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-col md:flex-row items-center justify-between gap-1.5 sm:gap-2">
      <!-- Left: Brand + Mobile Utility Row -->
      <div class="flex flex-col md:flex-row md:items-center gap-2 w-full md:w-auto">
        <div class="flex items-center justify-between w-full md:w-auto gap-2">
          <div class="flex items-center gap-2 shrink-0 min-w-0">
            <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center font-black text-slate-950 text-xs mono shrink-0 shadow-sm shadow-amber-400/20">
              4C
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span id="headerSymbolTitle" class="font-extrabold text-sm sm:text-base tracking-tight text-white whitespace-nowrap">XAU/USD</span>
                <span class="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  LIVE
                </span>
              </div>
              <span id="sourceBadge" class="text-[10px] text-slate-400 block truncate max-w-[165px] sm:max-w-none">4-Confluence V3.0 (Sweep + MSS + FVG)</span>
            </div>
          </div>

          <!-- Mobile utility shortcuts -->
          <div class="flex items-center gap-1 md:hidden shrink-0">
            <button onclick="openMt5Modal()" class="p-1.5 rounded-lg text-xs font-bold bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-1" title="MetaTrader 5 Real-Time Live Feed">
              <span class="w-1.5 h-1.5 rounded-full bg-slate-500" id="mt5StatusDotMob"></span>
              <span>⚡</span>
            </button>
            <button onclick="openTelegramModal()" class="p-1.5 rounded-lg text-xs font-bold bg-sky-500/10 border border-sky-500/30 text-sky-300" title="Telegram">
              <span>📱</span>
            </button>
            <button onclick="toggleAudio()" class="p-1.5 rounded-lg text-xs font-bold bg-slate-900 border border-slate-700 text-slate-300" title="Sound">
              <span id="soundIconMob">🔊</span>
            </button>
            <button onclick="toggleHotkeysModal(true)" class="p-1.5 rounded-lg text-xs font-bold bg-slate-900 border border-slate-700 text-slate-300" title="Shortcuts">
              <span>⌨️</span>
            </button>
          </div>
        </div>

        <!-- Clean 1-Click XAU vs Crypto Market Filter (Default: XAU) -->
        <div class="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto scrollbar-none">
          <div class="inline-flex rounded-lg bg-slate-900/95 p-0.5 border border-slate-700/80 gap-0.5 shadow-inner shrink-0">
            <button onclick="switchMarketCategory('XAU')" id="mkt-XAU" class="px-2.5 sm:px-3 py-1 rounded-md text-xs font-black transition-all bg-amber-400 text-slate-950 flex items-center gap-1 shadow-sm whitespace-nowrap">
              <span>◆</span><span>XAU</span>
            </button>
            <button onclick="switchMarketCategory('CRYPTO')" id="mkt-CRYPTO" class="px-2.5 sm:px-3 py-1 rounded-md text-xs font-bold transition-all text-slate-300 hover:text-white flex items-center gap-1 whitespace-nowrap">
              <span>₿</span><span>Crypto</span>
            </button>
          </div>

          <!-- Crypto Coin Sub-Pills (Shown automatically when Crypto is selected) -->
          <div id="cryptoSubSelector" class="hidden inline-flex rounded-lg bg-slate-900/90 p-0.5 border border-indigo-500/40 gap-0.5 shrink-0">
            <button onclick="switchSymbol('BTCUSD')" id="sym-BTCUSD" class="px-2 py-1 rounded-md text-[11px] font-black transition-all bg-indigo-500 text-white flex items-center gap-0.5 whitespace-nowrap">
              <span>₿</span><span>BTC</span>
            </button>
            <button onclick="switchSymbol('ETHUSD')" id="sym-ETHUSD" class="px-2 py-1 rounded-md text-[11px] font-bold transition-all text-slate-400 hover:text-white flex items-center gap-0.5 whitespace-nowrap">
              <span>Ξ</span><span>ETH</span>
            </button>
            <button onclick="switchSymbol('SOLUSD')" id="sym-SOLUSD" class="px-2 py-1 rounded-md text-[11px] font-bold transition-all text-slate-400 hover:text-white flex items-center gap-0.5 whitespace-nowrap">
              <span>◎</span><span>SOL</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Right: Live Price Ticker + Desktop Utility Badges -->
      <div class="flex items-center justify-between md:justify-end gap-2.5 w-full md:w-auto">
        <!-- Live Bid / Ask / Spread Combined Ticker Box -->
        <div id="priceBox" class="flex items-center justify-between md:justify-start gap-2 sm:gap-3 px-2.5 py-1 rounded-xl bg-slate-900/80 border border-slate-800/90 transition-colors w-full md:w-auto">
          <div>
            <span class="text-[8px] uppercase font-bold text-slate-400 block leading-none">BID</span>
            <span id="livePrice" class="mono text-base sm:text-xl font-black text-white tracking-tight whitespace-nowrap">$----.--</span>
          </div>
          <div class="border-l border-slate-800 pl-2">
            <span class="text-[8px] uppercase font-bold text-slate-400 block leading-none">ASK</span>
            <span id="liveAsk" class="mono text-xs sm:text-sm font-bold text-amber-300 whitespace-nowrap">$----.--</span>
          </div>
          <div class="border-l border-slate-800 pl-2">
            <span class="text-[8px] uppercase font-bold text-slate-400 block leading-none">SPREAD</span>
            <span id="liveSpread" class="mono text-[10px] sm:text-xs font-bold text-emerald-400 whitespace-nowrap">-- pt</span>
          </div>
          <span id="spreadGuardBadge" class="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 whitespace-nowrap shrink-0">OK</span>
          <span id="priceDirArrow" class="text-xs sm:text-sm font-bold text-amber-400 shrink-0">●</span>
        </div>

        <!-- Desktop Status & Utility Badges -->
        <div class="hidden md:flex items-center gap-1.5">
          <a href="/heatmap" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 rounded-lg text-xs font-black mono bg-amber-400 text-slate-950 hover:bg-amber-300 transition flex items-center gap-1 shadow-sm whitespace-nowrap" title="Open Dedicated Institutional Liquidity Heatmap in New Tab">
            <span>🔥</span>
            <span>Heatmap ↗</span>
          </a>

          <button id="mt5HeaderBtn" onclick="openMt5Modal()" class="px-2.5 py-1.5 rounded-lg text-xs font-bold mono bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 transition flex items-center gap-1.5" title="MetaTrader 5 Real-Time Live Feed Status & Bridge">
            <span class="w-2 h-2 rounded-full bg-slate-500" id="mt5StatusDot"></span>
            <span>⚡</span>
            <span class="hidden lg:inline" id="mt5HeaderLabel">MT5 Bridge</span>
          </button>

          <div id="d1DbPill" title="Cloudflare D1 Local SQLite Database" class="px-2 py-1.5 rounded-lg text-xs font-bold mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span class="hidden lg:inline">D1 Active</span>
          </div>

          <div id="circuitBreakerPill" class="px-2 py-1.5 rounded-lg text-xs font-bold mono bg-slate-900 text-slate-300 border border-slate-800">
            <span>🛡️ 0/2</span>
          </div>

          <button id="telegramHeaderBtn" onclick="openTelegramModal()" class="px-2 py-1.5 rounded-lg text-xs font-bold mono bg-sky-500/10 border border-sky-500/30 text-sky-300 hover:bg-sky-500/20 transition flex items-center gap-1" title="Telegram">
            <span class="w-2 h-2 rounded-full bg-slate-500" id="telegramStatusDot"></span>
            <span>📱</span>
          </button>

          <button id="soundToggleBtn" onclick="toggleAudio()" class="px-2 py-1.5 rounded-lg text-xs font-bold mono bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white transition flex items-center gap-1" title="Sound (M)">
            <span id="soundIcon">🔊</span>
          </button>

          <button onclick="toggleHotkeysModal(true)" class="px-2 py-1.5 rounded-lg text-xs font-bold mono bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-amber-300 transition flex items-center gap-1" title="Shortcuts (?)">
            <span>⌨️</span>
          </button>
        </div>
      </div>
    </div>
  </header>

    <main class="max-w-[1600px] w-full mx-auto px-2.5 sm:px-4 py-2 sm:py-3 flex-1 space-y-3">

    <!-- ========================================================================= -->
    <!-- TIER 1: INSTITUTIONAL MARKET CONTEXT & KILLZONE (PANORAMIC STRIP)          -->
    <!-- ========================================================================= -->
    <section class="panel-clean rounded-xl px-3 py-2 border border-slate-800/70 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
      <!-- Session Killzone Window (GMT+7 Phnom Penh & UTC) -->
      <div class="flex items-center gap-2 flex-wrap">
        <span id="sessionBadge" class="px-2 py-0.5 rounded text-[10px] font-black mono bg-amber-400 text-slate-950">SESSION</span>
        <span id="sessionClock" class="mono text-xs font-bold text-white">--:-- GMT+7 | --:-- UTC</span>
        <span id="sessionActionText" class="text-[11px] text-slate-400 hidden xl:inline border-l border-slate-800/80 pl-2">Loading session killzone rules...</span>
      </div>

      <!-- Institutional Liquidity Levels (PDH, PDL, Asian High, Asian Low) -->
      <div class="flex items-center gap-1.5 sm:gap-2 mono overflow-x-auto scrollbar-none pb-0.5 sm:pb-0">
        <div class="bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-800 flex items-center gap-1.5 shrink-0">
          <span class="text-[9px] text-slate-400 uppercase font-semibold">PDH</span>
          <span id="lvlPdh" class="text-xs font-black text-rose-300">$----</span>
        </div>
        <div class="bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-800 flex items-center gap-1.5 shrink-0">
          <span class="text-[9px] text-slate-400 uppercase font-semibold">PDL</span>
          <span id="lvlPdl" class="text-xs font-black text-emerald-300">$----</span>
        </div>
        <div class="bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-800 flex items-center gap-1.5 shrink-0">
          <span class="text-[9px] text-amber-400/80 uppercase font-semibold">Asian H</span>
          <span id="lvlAsianHigh" class="text-xs font-black text-amber-300">$----</span>
        </div>
        <div class="bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-800 flex items-center gap-1.5 shrink-0">
          <span class="text-[9px] text-amber-400/80 uppercase font-semibold">Asian L</span>
          <span id="lvlAsianLow" class="text-xs font-black text-amber-300">$----</span>
        </div>
      </div>

      <!-- Macro News Guard & MT5 Spread Buffer -->
      <div class="flex items-center gap-2">
        <span id="newsStatusBadge" class="px-2 py-0.5 rounded text-[10px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">NEWS CLEAR</span>
        <span id="spreadNoticeBox" class="text-[11px] mono text-emerald-400 font-bold hidden sm:inline">Spread: -- pt</span>
        <span id="newsStatusNote" class="hidden"></span>
      </div>
    </section>

    <!-- ========================================================================= -->
    <!-- CROSS-MARKET SIGNAL RADAR & QUICK SCANNER (A+ 90%+ & ACTIVE SIGNALS)      -->
    <!-- ========================================================================= -->
    <!-- Cross-market entry list hidden per strategy-tab layout -->
    <section id="signalRadarSection" class="hidden panel rounded-xl p-3 sm:p-3.5 space-y-2.5 border border-slate-800/80 shadow-md">
      <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
        <div class="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
            <div class="min-w-0">
              <div class="text-xs sm:text-sm font-black tracking-tight text-white flex items-center gap-1.5 flex-wrap">
                <span class="whitespace-nowrap">🎯 Signal Radar</span>
                <span id="radarCountBadge" class="mono text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 whitespace-nowrap">
                  Scanning...
                </span>
              </div>
              <p class="text-[10px] text-slate-400 hidden sm:block">
                Auto-scans Gold &amp; Crypto across 5 Timeframes (5M · 15M · 1H · 4H · 1D) • Single Locked Entry per TF
              </p>
            </div>
          </div>
          <button onclick="fetchSignalRadar()" class="sm:hidden px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold shrink-0" title="Rescan">🔄</button>
        </div>

        <div class="flex items-center gap-1.5 flex-nowrap overflow-x-auto scrollbar-none sm:flex-wrap w-full sm:w-auto pb-0.5 sm:pb-0">
          <!-- Market Filter Pills (Default: XAU) -->
          <div class="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-950/90 border border-slate-700/80 text-[10px] mono shrink-0">
            <button id="radarMktXau" onclick="setRadarMarketFilter('XAU')" class="px-2 py-1 rounded font-black bg-amber-400 text-slate-950 transition whitespace-nowrap">
              ◆ XAU
            </button>
            <button id="radarMktCrypto" onclick="setRadarMarketFilter('CRYPTO')" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white transition whitespace-nowrap">
              ₿ Crypto
            </button>
            <button id="radarMktAll" onclick="setRadarMarketFilter('ALL')" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white transition whitespace-nowrap">
              All
            </button>
          </div>

          <!-- Timeframe Filter Pills (5M, 15M, 1H, 4H, 1D) -->
          <div class="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-950/90 border border-slate-800 text-[10px] mono shrink-0">
            <button id="radarTfALL" onclick="setRadarTfFilter('ALL')" class="px-1.5 py-1 rounded font-black bg-amber-400 text-slate-950 transition shrink-0 whitespace-nowrap">All TF</button>
            <button id="radarTf1m" onclick="setRadarTfFilter('1m')" class="px-1.5 py-1 rounded font-bold text-slate-400 hover:text-white transition shrink-0">1M</button>
            <button id="radarTf5m" onclick="setRadarTfFilter('5m')" class="px-1.5 py-1 rounded font-bold text-slate-400 hover:text-white transition shrink-0">5M</button>
            <button id="radarTf15m" onclick="setRadarTfFilter('15m')" class="px-1.5 py-1 rounded font-bold text-slate-400 hover:text-white transition shrink-0">15M</button>
            <button id="radarTf1h" onclick="setRadarTfFilter('1h')" class="px-1.5 py-1 rounded font-bold text-slate-400 hover:text-white transition shrink-0">1H</button>
            <button id="radarTf4h" onclick="setRadarTfFilter('4h')" class="px-1.5 py-1 rounded font-bold text-slate-400 hover:text-white transition shrink-0">4H</button>
            <button id="radarTf1d" onclick="setRadarTfFilter('1d')" class="px-1.5 py-1 rounded font-bold text-slate-400 hover:text-white transition shrink-0">1D</button>
          </div>

          <!-- Filter Tabs -->
          <div class="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[10px] mono shrink-0">
            <button id="radarFilterAll" onclick="setRadarFilter('ALL')" class="px-2 py-1 rounded font-black bg-amber-400 text-slate-950 transition whitespace-nowrap">
              All
            </button>
            <button id="radarFilterInZone" onclick="setRadarFilter('IN_ZONE')" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white transition whitespace-nowrap">
              🔥 In Zone
            </button>
            <button id="radarFilterAPlus" onclick="setRadarFilter('A_PLUS')" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white transition whitespace-nowrap">
              ⭐ A+ 90%
            </button>
            <button id="radarFilterActive" onclick="setRadarFilter('ACTIVE')" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white transition whitespace-nowrap">
              ⚡ In Flight
            </button>
          </div>

          <button onclick="fetchSignalRadar()" id="btnRadarRefresh" class="hidden sm:flex px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition items-center gap-1 shrink-0" title="Rescan all symbols and timeframes">
            <span id="radarRefreshIcon">🔄</span>
            <span class="hidden sm:inline text-[11px]">Rescan</span>
          </button>
        </div>
      </div>

      <!-- Radar Carousel -->
      <div class="relative group">
        <div id="radarCardsContainer" class="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none snap-x scroll-smooth">
          <div class="text-xs text-slate-500 py-3 italic">Scanning cross-market signals...</div>
        </div>
      </div>
    </section>

    <!-- ========================================================================= -->
    <!-- TIER 2: THE MAIN TRADING DESK (2-COLUMN UNIFIED FLOW)                      -->
    <!-- Left: 6-TF Ribbon + Lightweight Chart + 3-Step Strategy & Scoring Matrix  -->
    <!-- Right: Complete Active Execution Ticket (Hero Banner + Risk Calculator)  -->
    <!-- ========================================================================= -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">

      <!-- FULL-WIDTH CHART & STRATEGY DESK (100% WIDTH) -->
      <div id="mainLeftColumn" class="xl:col-span-12 2xl:col-span-12 space-y-3.5 transition-all">

        <!-- 6-Timeframe Interactive Ribbon hidden for ultra-clean chart -->
        <div id="mtfEasyContainer" class="hidden panel-clean rounded-xl p-2.5 sm:p-3 space-y-2 border border-slate-800/80">
          <div class="flex items-center justify-between text-xs border-b border-slate-800/60 pb-1.5">
            <span class="font-extrabold uppercase tracking-wider text-[11px] text-amber-300 flex items-center gap-2">
              <span>⚡ Multi-Timeframe Status Strip</span>
              <span class="text-[10px] text-slate-400 font-normal hidden sm:inline">(Click any chip to switch active chart & setup)</span>
            </span>
            <span class="mono text-[10px] text-slate-400 flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Real-Time P&L
            </span>
          </div>
          <div id="mtfEasyStripContainer" class="flex overflow-x-auto sm:grid sm:grid-cols-3 lg:grid-cols-6 gap-2 pb-1 sm:pb-0 scrollbar-none snap-x">
            <!-- Populated dynamically with 6 sleek interactive chips -->
          </div>
        </div>

        <!-- Real-Time Candle Identification & Smart Money Anatomy (Desktop/Tablet) -->
        <div id="liveCandleIdentifierBox" class="hidden sm:block panel-clean rounded-xl p-3 border border-slate-800/80 space-y-2.5 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-2 border-b border-slate-800/60 pb-2">
            <div class="flex items-center gap-2">
              <span id="candlePatternIcon" class="text-base sm:text-lg">🕯️</span>
              <div>
                <span class="text-[9px] font-black uppercase tracking-wider text-slate-400">Live Candle Identification &amp; Anatomy</span>
                <div id="candlePatternName" class="text-xs sm:text-sm font-black text-white">Analyzing Real-Time Candle...</div>
              </div>
            </div>
            <div class="flex items-center gap-1.5">
              <span id="candlePatternBadge" class="px-2 py-0.5 rounded text-[10px] font-black mono bg-slate-800 text-amber-300 border border-slate-700/80">
                CALCULATING
              </span>
              <span id="candleRangeRatio" class="mono text-[10px] font-bold text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                1.0x ATR
              </span>
            </div>
          </div>

          <!-- Anatomy Proportions & Visual Ratio Bar -->
          <div class="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs">
            <!-- Proportion Breakdown Bar -->
            <div class="md:col-span-7 space-y-1">
              <div class="flex items-center justify-between text-[10px] mono">
                <span id="candleLowerWickPct" class="text-amber-300 font-bold">Lower Wick: --%</span>
                <span id="candleBodyPct" class="text-emerald-400 font-black">Body: --%</span>
                <span id="candleUpperWickPct" class="text-rose-400 font-bold">Upper Wick: --%</span>
              </div>
              <div class="w-full bg-slate-950 rounded-full h-2 overflow-hidden flex border border-slate-800">
                <div id="candleLowerWickBar" class="h-full bg-amber-400/80 transition-all duration-300" style="width: 20%"></div>
                <div id="candleBodyBar" class="h-full bg-emerald-400 transition-all duration-300" style="width: 60%"></div>
                <div id="candleUpperWickBar" class="h-full bg-rose-400/80 transition-all duration-300" style="width: 20%"></div>
              </div>
            </div>

            <!-- ICT Smart Money Interpretation -->
            <div class="md:col-span-5 text-[10px] sm:text-[11px] text-slate-300 border-l border-slate-800/80 pl-2.5 leading-snug">
              <span class="font-extrabold text-amber-300">Smart Money: </span>
              <span id="candleIctMeaning">Scanning real-time candle for displacement, sweep wicks, or engulfing flow...</span>
            </div>
          </div>

          <!-- Recent Completed Candles Recognition Flow -->
          <div class="pt-1.5 border-t border-slate-800/60 flex items-center justify-between overflow-x-auto scrollbar-none gap-2">
            <span class="text-[9px] font-black uppercase text-slate-500 shrink-0">Recent Flow:</span>
            <div id="recentCandlesFlowContainer" class="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              <!-- Rendered dynamically -->
            </div>
          </div>
        </div>

        <!-- Interactive Big Pro Chart Container -->
        <div id="chartPanelWrapper" class="panel rounded-xl p-2 sm:p-3.5 flex flex-col gap-2 sm:gap-2.5 border border-slate-800/80 shadow-md">
          <!-- Top Row: Timeframe, EMA legends, Crosshair Inspection Pill & Controls -->
          <div id="chartToolbarWrap" class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-1.5 sm:gap-2 border-b border-slate-800/80 pb-2">
            <div id="chartToolbarPrimary" class="flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2.5 text-xs overflow-x-auto scrollbar-none shrink-0">
              <span class="font-extrabold text-white flex items-center gap-1.5 shrink-0">
                <span id="chartTfLabel" class="px-1.5 sm:px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black mono text-[10px] sm:text-xs">15M</span>
                <span class="text-[11px] sm:text-xs hidden sm:inline">PRO CHART</span>
              </span>

              <!-- Fullscreen Quick Market Switcher (Visible in Fullscreen Mode) -->
              <div id="fsMarketBar" class="hidden inline-flex items-center gap-1 shrink-0">
                <div class="inline-flex rounded-lg bg-slate-950/90 p-0.5 border border-slate-700 text-[10px] mono">
                  <button onclick="switchMarketCategory('XAU')" id="fs-mkt-XAU" class="px-2 py-0.5 rounded font-black bg-amber-400 text-slate-950 transition">◆ XAU</button>
                  <button onclick="switchMarketCategory('CRYPTO')" id="fs-mkt-CRYPTO" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition">₿ Crypto</button>
                </div>
                <div id="fsCryptoSubSelector" class="hidden inline-flex rounded-lg bg-slate-950/90 p-0.5 border border-indigo-500/40 text-[10px] mono gap-0.5">
                  <button onclick="switchSymbol('BTCUSD')" id="fs-sym-BTCUSD" class="px-1.5 py-0.5 rounded font-black bg-indigo-500 text-white transition">BTC</button>
                  <button onclick="switchSymbol('ETHUSD')" id="fs-sym-ETHUSD" class="px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition">ETH</button>
                  <button onclick="switchSymbol('SOLUSD')" id="fs-sym-SOLUSD" class="px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition">SOL</button>
                </div>
              </div>

              <!-- Direct Chart Timeframe Switcher (5M, 15M, 1H, 4H, 1D) -->
              <div class="inline-flex rounded-lg bg-slate-950/90 p-0.5 border border-slate-800 text-[10px] mono shrink-0">
                <button id="chart-tf-1m" onclick="switchTimeframe('1m')" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition">1M</button>
                <button id="chart-tf-5m" onclick="switchTimeframe('5m')" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition">5M</button>
                <button id="chart-tf-15m" onclick="switchTimeframe('15m')" class="px-2 py-0.5 rounded font-black bg-amber-400 text-slate-950 transition">15M</button>
                <button id="chart-tf-1h" onclick="switchTimeframe('1h')" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition">1H</button>
                <button id="chart-tf-4h" onclick="switchTimeframe('4h')" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition">4H</button>
                <button id="chart-tf-1d" onclick="switchTimeframe('1d')" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition">1D</button>
              </div>

              <!-- Candle Countdown Badge -->
              <div id="candleCountdownBadge" class="mono text-[10px] font-bold text-amber-300 bg-amber-500/10 px-1.5 sm:px-2 py-0.5 rounded border border-amber-500/30 flex items-center gap-1 shrink-0 whitespace-nowrap">
                <span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                <span id="countdownTimerText">⏳ 15M: --:--</span>
              </div>

              <span class="hidden 2xl:flex items-center gap-1 text-purple-400 font-bold mono text-[10px]">
                <span class="w-2 h-0.5 bg-purple-400 inline-block"></span>50 EMA
              </span>
              <span class="hidden 2xl:flex items-center gap-1 text-sky-400 font-bold mono text-[10px]">
                <span class="w-2 h-0.5 bg-sky-400 inline-block"></span>200 EMA
              </span>
            </div>

            <!-- Live Crosshair Telemetry Pill -->
            <div id="chartCandleInspectPill" class="mono text-[10px] sm:text-[11px] text-slate-300 bg-slate-950/80 px-2.5 py-0.5 rounded border border-slate-800 hidden xl:flex items-center gap-2">
              <span class="text-amber-400 font-bold">INSPECT:</span>
              <span id="chartInspectText">Move cursor over candles to inspect FVG, OB &amp; levels</span>
            </div>

            <!-- Toolbar Controls: Single-Row Swipeable on Mobile, Wrapped on Desktop -->
            <div id="chartToolbarControls" class="flex items-center gap-1.5 flex-nowrap overflow-x-auto scrollbar-none pb-0.5 sm:pb-0 sm:flex-wrap">
              <!-- True Fullscreen Button (Desktop & Mobile) -->
              <button onclick="toggleChartFocusMode()" id="btnChartFocus" class="px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-black bg-amber-400/20 border border-amber-400/50 text-amber-300 hover:bg-amber-400/30 transition flex items-center gap-1 shrink-0 whitespace-nowrap" title="Toggle Fullscreen Chart (Press ESC to exit)">
                <span>⛶</span>
                <span id="btnChartFocusLabel">Fullscreen</span>
              </button>

              <!-- Smart Money Overlay Filter Pills -->
              <div class="inline-flex rounded-lg bg-slate-950/90 p-0.5 border border-slate-800 text-[10px] mono shrink-0">
                <button id="smFilterAll" onclick="setSmartMoneyOverlayFilter('ALL')" class="px-2 py-0.5 rounded font-black bg-amber-400 text-slate-950 transition whitespace-nowrap" title="Show all FVG, Order Blocks, Sweeps and Signals">⚡ ALL</button>
                <button id="smFilterFvg" onclick="setSmartMoneyOverlayFilter('FVG')" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition whitespace-nowrap" title="Show Fair Value Gaps only">📦 FVG</button>
                <button id="smFilterOb" onclick="setSmartMoneyOverlayFilter('OB')" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition whitespace-nowrap" title="Show Order Blocks only">🧱 OB</button>
                <button id="smFilterSig" onclick="setSmartMoneyOverlayFilter('SIGNALS')" class="px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition whitespace-nowrap" title="Show A+ Signals only">🎯 SIGS</button>
              </div>

              <!-- Chart Style Switcher (Clean White Institutional SMC vs Dark Pro) -->
              <button onclick="toggleChartStyle()" id="toggleChartStyleBtn" class="px-2 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-black bg-white text-slate-900 border border-slate-300 shadow-sm transition hover:bg-slate-100 shrink-0 whitespace-nowrap" title="Switch between Clean White Institutional SMC Chart and Dark Pro Theme">
                🤍 Clean SMC
              </button>
              <button onclick="reanalyzeLockedEntry()" id="reanalyzeEntryBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 transition hover:bg-indigo-500/30 shrink-0 whitespace-nowrap" title="Unlock and run fresh structural SMC entry analysis">
                🔄 Re-Analyze
              </button>

              <!-- Quick Zoom Presets -->
              <div class="inline-flex rounded-lg bg-slate-950/90 p-0.5 border border-slate-800 text-[10px] mono shrink-0">
                <button onclick="zoomChartDays(1)" class="px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition" title="Zoom last 24 hours">24H</button>
                <button onclick="zoomChartDays(3)" class="px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition" title="Zoom last 3 days">3D</button>
                <button onclick="zoomChartDays(7)" class="px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition" title="Zoom last 7 days">1W</button>
                <button onclick="zoomChartDays(30)" class="px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition" title="Zoom last 30 days">1Mo</button>
                <button onclick="resetChartZoom()" class="px-1.5 py-0.5 rounded font-black bg-slate-800 text-amber-300 transition">Fit</button>
              </div>

              <!-- Active Chart Strategy Indicator -->
              <span id="chartActiveStrategyBadge" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-black mono bg-amber-400 text-slate-950 shrink-0 whitespace-nowrap shadow-sm">
                CHART: 🎯 ICT + SNR
              </span>
              <!-- Feature Toggles -->
              <button onclick="toggleFvgZones()" id="toggleFvgBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 transition hover:bg-emerald-500/30 shrink-0 whitespace-nowrap" title="Toggle FVG Shaded Zones">
                📦 FVG: ON
              </button>
              <button onclick="toggleObZones()" id="toggleObBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 transition hover:bg-purple-500/30 shrink-0 whitespace-nowrap" title="Toggle Order Block Zones">
                🧱 OB: ON
              </button>
              <button onclick="toggleHeatmap()" id="toggleHeatmapBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 transition hover:bg-amber-500/30 shrink-0 whitespace-nowrap" title="Toggle Liquidity Heatmap & Volume Profile (POC / HVN)">
                🔥 Heatmap: ON
              </button>
              <button onclick="togglePremiumDiscount()" id="togglePdBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 transition hover:bg-rose-500/30 shrink-0 whitespace-nowrap" title="Toggle ICT Premium Zone (Sell), 50% Equilibrium, and Discount Zone (Buy)">
                ⚖️ P/D Zone: ON
              </button>
              <button onclick="toggleRRBox()" id="toggleRRBoxBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 transition hover:bg-emerald-500/30 shrink-0 whitespace-nowrap" title="Toggle TradingView-Style Long/Short Risk:Reward Position Tool">
                📐 R:R Tool: ON
              </button>
              <button onclick="toggleVolume()" id="toggleVolumeBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap" title="Toggle Institutional Volume Sub-Pane">
                📊 Vol: OFF
              </button>
              <button onclick="toggleEmaLines()" id="toggleEmaBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap" title="Toggle 50/200 EMA Lines">
                📈 EMA: OFF
              </button>
              <button onclick="toggleSessions()" id="toggleSessionsBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap" title="Toggle Asian Range & Killzone Bands">
                🌏 Sessions: OFF
              </button>
              <button onclick="togglePriceLines()" id="toggleLinesBtn" class="px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap">
                Lines: OFF
              </button>
            </div>
          </div>

          <!-- Hidden telemetry/confirmation/heatmap bars for ultra-clean chart canvas -->
          <div id="chartSmartMoneyStrip" class="hidden flex overflow-x-auto scrollbar-none gap-1.5 sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:gap-2 text-xs">
            <!-- 1. Liquidity Sweep Telemetry -->
            <div id="chartActiveSweepCard" class="p-1.5 sm:p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5 shrink-0 min-w-[155px] max-w-[225px] sm:min-w-0 sm:max-w-none">
              <div class="flex items-center gap-1 min-w-0">
                <span class="text-amber-400 font-black text-[10px] sm:text-[11px] shrink-0">⚡ SWEEP:</span>
                <span id="chartActiveSweepText" class="mono text-[10px] text-slate-300 truncate">Scanning...</span>
              </div>
              <span id="chartActiveSweepBadge" class="mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-400 shrink-0">--</span>
            </div>

            <!-- 2. Market Structure Shift (MSS) Telemetry -->
            <div id="chartActiveMssCard" class="p-1.5 sm:p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5 shrink-0 min-w-[155px] max-w-[225px] sm:min-w-0 sm:max-w-none">
              <div class="flex items-center gap-1 min-w-0">
                <span class="text-cyan-400 font-black text-[10px] sm:text-[11px] shrink-0">🔄 MSS:</span>
                <span id="chartActiveMssText" class="mono text-[10px] text-slate-300 truncate">Scanning...</span>
              </div>
              <span id="chartActiveMssBadge" class="mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-400 shrink-0">--</span>
            </div>

            <!-- 3. Break of Structure (BOS) Telemetry -->
            <div id="chartActiveBosCard" class="p-1.5 sm:p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5 shrink-0 min-w-[155px] max-w-[225px] sm:min-w-0 sm:max-w-none">
              <div class="flex items-center gap-1 min-w-0">
                <span class="text-blue-400 font-black text-[10px] sm:text-[11px] shrink-0">📈 BOS:</span>
                <span id="chartActiveBosText" class="mono text-[10px] text-slate-300 truncate">Scanning...</span>
              </div>
              <span id="chartActiveBosBadge" class="mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-400 shrink-0">--</span>
            </div>

            <!-- 4. Inversion FVG (iFVG) Telemetry -->
            <div id="chartActiveIfvgCard" class="p-1.5 sm:p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5 shrink-0 min-w-[155px] max-w-[225px] sm:min-w-0 sm:max-w-none">
              <div class="flex items-center gap-1 min-w-0">
                <span class="text-teal-400 font-black text-[10px] sm:text-[11px] shrink-0">🔄 iFVG:</span>
                <span id="chartActiveIfvgText" class="mono text-[10px] text-slate-300 truncate">Scanning...</span>
              </div>
              <span id="chartActiveIfvgBadge" class="mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-400 shrink-0">--</span>
            </div>

            <!-- 5. Change In State of Delivery (CISD) Telemetry -->
            <div id="chartActiveCisdCard" class="p-1.5 sm:p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5 shrink-0 min-w-[155px] max-w-[225px] sm:min-w-0 sm:max-w-none">
              <div class="flex items-center gap-1 min-w-0">
                <span class="text-indigo-400 font-black text-[10px] sm:text-[11px] shrink-0">🚚 CISD:</span>
                <span id="chartActiveCisdText" class="mono text-[10px] text-slate-300 truncate">Scanning...</span>
              </div>
              <span id="chartActiveCisdBadge" class="mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-400 shrink-0">--</span>
            </div>

            <!-- 6. SMT Divergence (XAU vs XAG) Telemetry -->
            <div id="chartActiveSmtCard" class="p-1.5 sm:p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5 shrink-0 min-w-[155px] max-w-[225px] sm:min-w-0 sm:max-w-none">
              <div class="flex items-center gap-1 min-w-0">
                <span class="text-yellow-400 font-black text-[10px] sm:text-[11px] shrink-0">⚖️ SMT:</span>
                <span id="chartActiveSmtText" class="mono text-[10px] text-slate-300 truncate">XAU/XAG Sync</span>
              </div>
              <span id="chartActiveSmtBadge" class="mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-400 shrink-0">--</span>
            </div>
          </div>

          <!-- 5-Point High-Probability Confirmation Strip (ALL SESSIONS 24/7) -->
          <div id="confirmation5Bar" class="hidden flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1 px-2 rounded-lg bg-slate-950/80 border border-slate-800/90 text-[10px] mono shrink-0">
            <span class="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-black shrink-0 whitespace-nowrap">🌐 ALL SESSIONS</span>
            <span id="conf5GradeBadge" class="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black shrink-0 whitespace-nowrap">Scanning 5/5...</span>
            <div id="conf5Pills" class="flex items-center gap-1 shrink-0"></div>
            <span id="conf5HeatmapMeta" class="ml-auto text-slate-400 font-bold shrink-0 whitespace-nowrap pl-2">POC -- • Vol --</span>
          </div>

          <!-- Clear Institutional Liquidity Heatmap Analysis Panel -->
          <div id="heatmapAnalysisBar" class="hidden flex flex-col gap-1 py-1.5 px-2.5 rounded-lg bg-slate-950/90 border border-amber-500/25 text-[10px] mono shrink-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black shrink-0">🔥 HEATMAP</span>
              <span id="hmPosBadge" class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold shrink-0">VALUE AREA</span>
              <span id="hmPocVahVal" class="text-slate-300 font-bold shrink-0">POC -- · VAH -- · VAL --</span>
              <span id="hmSellWallBadge" class="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/35 font-bold shrink-0">🔴 BSL Wall --</span>
              <span id="hmBuyWallBadge" class="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-bold shrink-0">🟢 SSL Wall --</span>
              <span id="hmFlowBadge" class="ml-auto px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold shrink-0">Δ 0%</span>
            </div>
            <div class="flex items-center justify-between gap-2 text-[10px] text-slate-300">
              <span id="hmClearVerdict" class="truncate">Analyzing institutional volume profile & liquidity walls...</span>
              <span id="hmEntryConfluenceBadge" class="px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 font-bold shrink-0 whitespace-nowrap">Heat Check</span>
            </div>
            <!-- Live Buyer vs. Seller Pressure Meter & Volume Breakdown -->
            <div class="flex items-center gap-2 pt-0.5 border-t border-slate-800/80 text-[10px] flex-wrap">
              <span id="hmBuyerPctLabel" class="text-emerald-400 font-black shrink-0 whitespace-nowrap">🟢 BUYERS 50%</span>
              <div class="flex-1 h-2 rounded-full overflow-hidden bg-rose-500/40 flex border border-slate-800 min-w-[90px]">
                <div id="hmBuyerBarFill" class="h-full bg-emerald-400 transition-all duration-300" style="width: 50%"></div>
                <div id="hmSellerBarFill" class="h-full bg-rose-500 transition-all duration-300" style="width: 50%"></div>
              </div>
              <span id="hmSellerPctLabel" class="text-rose-400 font-black shrink-0 whitespace-nowrap">🔴 SELLERS 50%</span>
              <span id="hmDominantBadge" class="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold shrink-0 whitespace-nowrap">BALANCED</span>
            </div>
            <div class="flex items-center gap-2 flex-wrap text-[10px] pt-0.5 border-t border-slate-800/60">
              <span id="hmBuyVolVal" class="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-bold shrink-0">Buy Vol: --</span>
              <span id="hmSellVolVal" class="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/30 font-bold shrink-0">Sell Vol: --</span>
              <span id="hmNetDeltaVol" class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-black shrink-0">Net Δ: --</span>
              <span id="hmPocVolSplit" class="text-slate-400 font-semibold shrink-0 hidden md:inline">POC Vol: --</span>
              <span id="hmVolumeVerdict" class="ml-auto text-amber-300 font-bold truncate">Analyzing volume flow...</span>
            </div>
            <!-- Live Next-Move Prediction Row -->
            <div id="hmPredictionRow" class="flex items-center gap-2 flex-wrap text-[10px] pt-1 border-t border-slate-800/80">
              <span class="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/40 font-black shrink-0">🔮 PREDICTION</span>
              <span id="hmPredHeadline" class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-black shrink-0">Calculating...</span>
              <span id="hmPredConf" class="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 border border-slate-700 font-bold shrink-0">--%</span>
              <span id="hmPredDetail" class="text-slate-300 truncate flex-1 min-w-[160px]">Combining structure, heatmap walls & buyer/seller volume...</span>
            </div>
          </div>

          <!-- Big Pro Clean Chart Canvas -->
          <div id="priceChart" style="touch-action: pan-y;" class="w-full h-[350px] sm:h-[560px] lg:h-[660px] rounded-lg overflow-hidden bg-white border border-slate-200 transition-all relative"></div>
        </div>

        <!-- Strategy Confluence Matrix hidden for clean chart-to-tabs flow -->
        <details id="confluenceDetails" class="hidden panel rounded-xl p-3 border border-slate-800/80 space-y-2 group transition-all">
          <summary class="flex items-center justify-between cursor-pointer list-none select-none">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2 py-0.5 rounded text-[10px] font-black mono bg-amber-400 text-slate-950 uppercase">V3.0 STRATEGY</span>
              <span class="text-xs font-extrabold text-white">4-Confluence V3.0 Checklist & 100-Point Quality Matrix</span>
              <span class="text-[10px] text-slate-400 hidden sm:inline">(A+ 90/100 · 7 Pillars · 0.25% Max Risk)</span>
            </div>
            <div class="flex items-center gap-2">
              <span id="quantScoreBadge" class="mono text-xs font-black px-2 py-0.5 rounded bg-amber-400 text-slate-950">--/100 PTS</span>
              <span class="text-xs text-slate-400 group-open:rotate-180 transition-transform">▼</span>
            </div>
          </summary>
          <div class="pt-2.5 border-t border-slate-800/80 space-y-3">
            <div id="quantVerdictBanner" class="p-2 rounded-lg border text-center font-black mono text-xs bg-slate-900 border-slate-700 text-slate-300">
              EVALUATING 100-POINT MATRIX...
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <!-- 3-Step Strategy Checklist -->
              <div class="space-y-2">
                <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                  🎯 3-Step Strategy Checklist
                </div>
                <div id="m15ChecklistContainer" class="space-y-1.5">
                  <!-- Populated dynamically -->
                </div>
              </div>
              <!-- Quantitative 100-Point Scoring Matrix -->
              <div class="space-y-2">
                <div class="text-[11px] font-extrabold uppercase tracking-wider text-white">
                  ⚖️ Scoring Matrix Pillars
                </div>
                <div id="quantPillarsContainer" class="space-y-1.5">
                  <!-- Populated dynamically -->
                </div>
              </div>
            </div>
          </div>
        </details>

      </div>

      <!-- RIGHT COLUMN: REMOVED / HIDDEN (Replaced by Strategy Tabs) -->
      <div id="mainRightColumn" class="hidden xl:col-span-5 2xl:col-span-4 space-y-3.5 transition-all">

        <section id="heroBanner" class="panel rounded-xl p-3.5 sm:p-4 banner-wait transition-all space-y-3.5 border border-slate-800/90 shadow-lg">
          <!-- Execution Ticket Header -->
          <div class="flex items-center justify-between flex-wrap gap-2 border-b border-slate-800/70 pb-2.5">
            <div class="flex items-center gap-2">
              <span id="gradeBadge" class="px-2 py-0.5 rounded text-xs font-black mono bg-amber-400 text-slate-950 shadow-sm">GRADE --</span>
              <span id="activationBadge" class="px-2 py-0.5 rounded text-xs font-black mono bg-slate-900 text-amber-300 border border-amber-500/40">
                STATUS
              </span>
            </div>
            <span id="structureTag" class="mono text-[11px] font-bold text-slate-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">--</span>
          </div>

          <!-- Big Live Position Status / Floating P&L -->
          <div id="liveLifecycleBox" class="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1.5">
            <div class="flex items-center justify-between">
              <span id="lifecycleTitle" class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">ENTRY EXECUTION STATE</span>
              <span id="lifecycleEntryTag" class="mono text-xs font-bold text-white">Entry: $----.--</span>
            </div>
            <div id="lifecyclePnlBig" class="mono text-2xl sm:text-3xl font-black text-amber-300">--</div>
            <p id="lifecycleSubText" class="text-xs text-slate-300">--</p>

            <!-- Visual Target Progress Bar (Entry -> TP1 -> TP2 / SL) -->
            <div id="tradeProgressBarWrap" class="pt-2 border-t border-slate-800/80 space-y-1.5 hidden">
              <div class="flex items-center justify-between text-[10px] mono">
                <span id="progSlVal" class="text-rose-400 font-bold">SL: $--</span>
                <span id="progEntryVal" class="text-amber-300 font-black">Entry: $--</span>
                <span id="progTp1Val" class="text-emerald-400 font-bold">TP1: $--</span>
                <span id="progTp2Val" class="text-emerald-300 font-extrabold">TP2: $--</span>
              </div>
              <div class="w-full bg-slate-900 rounded-full h-2 overflow-hidden flex border border-slate-800 relative">
                <div id="tradeProgressBar" class="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300" style="width: 0%"></div>
              </div>
              <div class="flex items-center justify-between text-[9px] text-slate-400 font-bold">
                <span id="progDistSl">-- pt to SL</span>
                <span id="progStatusText" class="text-amber-300 font-extrabold">Progress: 0%</span>
                <span id="progDistTp1">-- pt to TP1</span>
              </div>
            </div>
          </div>

          <!-- Live Entry Zone Proximity Meter & 1-Click Order Execution -->
          <div id="entryProximityBox" class="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-2 transition-all">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <span id="entryProximityDot" class="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                <span>Optimal Entry Proximity</span>
              </span>
              <span id="entryProximityBadge" class="mono text-[10px] font-black px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                CALCULATING...
              </span>
            </div>
            <div class="flex items-baseline justify-between">
              <div>
                <span id="entryProximityTitle" class="text-xs sm:text-sm font-black text-white">Distance to CE 50%</span>
                <p id="entryProximitySubtitle" class="text-[10px] text-slate-400 mt-0.5">Optimal limit order positioned at Consequent Encroachment</p>
              </div>
              <div class="text-right">
                <div id="entryProximityDiff" class="mono text-xs sm:text-sm font-extrabold text-amber-300">-- pt</div>
                <div id="entryProximityPct" class="mono text-[9px] text-slate-400">--% from limit</div>
              </div>
            </div>
            <!-- Quick 1-Click Order Execution Bar -->
            <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
              <button id="btnExecMarket" onclick="executeMarketCopy()" class="py-2 px-2.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 transition flex items-center justify-center gap-1 shadow-sm active:scale-[0.98]">
                <span>⚡ Copy Market</span>
              </button>
              <button id="btnExecLimit" onclick="executeLimitCopy()" class="py-2 px-2.5 rounded-lg text-xs font-black bg-amber-400 hover:bg-amber-300 text-slate-950 transition flex items-center justify-center gap-1 shadow-md shadow-amber-400/20 active:scale-[0.98]">
                <span>🎯 Copy CE Limit</span>
              </button>
            </div>
          </div>

          <!-- Dual Entry Options (Option A: Market Price vs Option B: FVG PRO Retest) -->
          <div class="grid grid-cols-2 gap-2">
            <div id="marketEntryCard" onclick="copyValue('marketEntryVal')" class="cursor-pointer p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition">
              <div class="flex items-center justify-between">
                <span id="marketCardTitle" class="text-[9px] font-extrabold uppercase text-slate-400">Option A: Market</span>
                <span id="marketEntryStatusTag" class="px-1 py-0.2 rounded text-[8px] font-black mono bg-slate-800 text-slate-300">--</span>
              </div>
              <div id="marketEntryVal" class="mono text-base sm:text-xl font-black text-white mt-1">$----.--</div>
              <div id="marketEntryNote" class="text-[9px] text-slate-400 mt-0.5 truncate">Live MT5 Spot Price</div>
            </div>

            <div id="waitEntryCard" onclick="copyValue('waitEntryVal')" class="cursor-pointer p-2.5 rounded-lg bg-amber-400/10 border border-amber-400/50 hover:border-amber-400 transition">
              <div class="flex items-center justify-between">
                <span id="waitCardTitle" class="text-[9px] font-extrabold uppercase text-amber-300">Option B: FVG Limit</span>
                <span id="waitOrderTypeTag" class="px-1 py-0.2 rounded text-[8px] font-black mono bg-amber-400 text-slate-950">CE 50%</span>
              </div>
              <div id="waitEntryVal" class="mono text-base sm:text-xl font-black text-amber-300 mt-1">$----.--</div>
              <div id="waitEntryNote" class="text-[9px] text-amber-200/80 mt-0.5 truncate">Retest to CE 50%</div>
            </div>
          </div>

          <!-- Precision Coordinates: Hard SL, TP1 (1:2 R:R), TP2 (1:3 R:R) -->
          <div class="space-y-1.5">
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Execution Coordinates</span>
              <span class="text-[9px] text-slate-500 font-normal">Click any value to copy</span>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <div onclick="copyValue('setupSl')" class="cursor-pointer p-2 rounded-lg bg-rose-950/20 border border-rose-500/30 hover:border-rose-400/60 transition">
                <span class="text-[8px] font-bold uppercase text-rose-300 block truncate">🛑 Hard SL</span>
                <div id="setupSl" class="mono text-xs sm:text-base font-black text-rose-400 mt-0.5">$----.--</div>
                <span id="setupSlPips" class="mono text-[9px] text-rose-300/80 block leading-tight truncate">Risk: -- pt</span>
              </div>

              <div onclick="copyValue('setupTp1')" class="cursor-pointer p-2 rounded-lg bg-emerald-950/20 border border-emerald-500/30 hover:border-emerald-400/60 transition">
                <span class="text-[8px] font-bold uppercase text-emerald-300 block truncate">🎯 TP 1 (1:2)</span>
                <div id="setupTp1" class="mono text-xs sm:text-base font-black text-emerald-400 mt-0.5">$----.--</div>
                <span id="setupTp1Pips" class="mono text-[9px] text-emerald-300/80 block leading-tight truncate">+-- pt (BE)</span>
              </div>

              <div onclick="copyValue('setupTp2')" class="cursor-pointer p-2 rounded-lg bg-emerald-950/30 border border-emerald-400/40 hover:border-emerald-300/60 transition">
                <span class="text-[8px] font-bold uppercase text-emerald-200 block truncate">🏆 TP 2 (1:3)</span>
                <div id="setupTp2" class="mono text-xs sm:text-base font-black text-emerald-300 mt-0.5">$----.--</div>
                <span id="setupTp2Pips" class="mono text-[9px] text-emerald-200/90 block leading-tight truncate">+-- pt (Runner)</span>
              </div>
            </div>
          </div>

          <!-- Strict 1% Risk Calculator (MT5 Lot Size Sizer) -->
          <div class="bg-slate-950/80 p-2.5 sm:p-3 rounded-lg border border-slate-800 space-y-2">
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>⚖️ Strict Risk Calculator</span>
              <span class="text-[9px] text-amber-400 mono font-bold">Rule 4: Never >2%</span>
            </div>
            <div class="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label class="text-[9px] text-slate-400 font-bold block">Account Equity ($)</label>
                <input id="calcBalance" type="number" value="1000" oninput="updateRiskCalc()" class="w-full mt-0.5 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white font-bold mono text-xs" />
              </div>
              <div>
                <label class="text-[9px] text-slate-400 font-bold block">Risk % (Max 2%)</label>
                <input id="calcRiskPct" type="number" value="1.0" max="2.0" step="0.25" oninput="updateRiskCalc()" class="w-full mt-0.5 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold mono text-xs" />
              </div>
            </div>

            <!-- Quick Equity & Risk Presets -->
            <div class="flex items-center flex-wrap gap-1 pt-0.5 text-[10px]">
              <span class="text-[9px] text-slate-500 uppercase font-bold mr-0.5 shrink-0">Preset:</span>
              <button type="button" onclick="setEquityPreset(500)" id="preset-eq-500" class="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold mono border border-slate-800 shrink-0">$500</button>
              <button type="button" onclick="setEquityPreset(1000)" id="preset-eq-1000" class="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-black mono border border-amber-400/40 shrink-0">$1K</button>
              <button type="button" onclick="setEquityPreset(5000)" id="preset-eq-5000" class="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold mono border border-slate-800 shrink-0">$5K</button>
              <button type="button" onclick="setEquityPreset(10000)" id="preset-eq-10000" class="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold mono border border-slate-800 shrink-0">$10K</button>
              <span class="text-slate-700 mx-0.5 shrink-0">|</span>
              <button type="button" onclick="setRiskPreset(0.25)" id="preset-rk-025" class="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black mono border border-amber-400 shrink-0">0.25% (V3.0)</button>
              <button type="button" onclick="setRiskPreset(0.5)" id="preset-rk-05" class="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold mono border border-slate-800 shrink-0">0.5%</button>
              <button type="button" onclick="setRiskPreset(1.0)" id="preset-rk-10" class="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold mono border border-slate-800 shrink-0">1.0%</button>
              <button type="button" onclick="setRiskPreset(2.0)" id="preset-rk-20" class="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-rose-300 font-bold mono border border-slate-800 shrink-0">2.0%</button>
            </div>

            <div class="grid grid-cols-3 gap-1.5 text-center text-xs pt-1">
              <div class="p-1 rounded bg-slate-900 border border-slate-800">
                <span class="text-[8px] text-slate-400 uppercase block">1R Risk</span>
                <span id="calcRiskUsd" class="mono text-[11px] font-bold text-rose-400">-$2.50</span>
              </div>
              <div class="p-1 rounded bg-amber-400/15 border border-amber-400/40">
                <span class="text-[8px] text-amber-300 uppercase block">MT5 Lots</span>
                <span id="calcLots" class="mono text-[11px] font-black text-amber-300">0.01 Lots</span>
              </div>
              <div class="p-1 rounded bg-slate-900 border border-slate-800">
                <span class="text-[8px] text-slate-400 uppercase block">1:2 / Full TP</span>
                <span id="calcRewardUsd" class="mono text-[10px] sm:text-[11px] font-bold text-emerald-400">+$20 / +$50</span>
              </div>
            </div>
          </div>

          <!-- 1-Click Copy & Push to Telegram Actions -->
          <div class="grid grid-cols-3 gap-1.5">
            <button onclick="copyTradeSignal()" class="py-2.5 px-2.5 rounded-lg font-black text-xs sm:text-sm bg-amber-400 hover:bg-amber-300 text-slate-950 transition shadow-md shadow-amber-400/20 active:scale-[0.99] flex items-center justify-center gap-1">
              <span>📋</span><span class="hidden xs:inline">Copy</span><span> Setup</span>
            </button>
            <button onclick="copyFastOrder()" class="py-2.5 px-2.5 rounded-lg font-bold text-xs sm:text-sm bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-800 transition active:scale-[0.99] flex items-center justify-center gap-1" title="Copy compact MT5 order syntax (Hotkey: C)">
              <span>⚡</span><span class="hidden xs:inline">Fast </span><span>MT5</span>
            </button>
            <button onclick="broadcastCurrentToTelegram()" class="py-2.5 px-2.5 rounded-lg font-bold text-xs sm:text-sm bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 transition active:scale-[0.99] flex items-center justify-center gap-1" title="Push this setup to your Telegram Channel">
              <span>📢</span><span class="hidden xs:inline">Telegram</span>
            </button>
          </div>
        </section>

      </div>

    </div>

    <!-- ========================================================================= -->
    <!-- ========================================================================= -->
    <!-- TIER 3: INSTITUTIONAL STRATEGY ANALYSIS HUB (TABBED BY STRATEGY)          -->
    <!-- ICT • SMC • Order Flow • Liquidity Heatmap • Price Action • D1 Journal    -->
    <!-- ========================================================================= -->
    <section class="panel rounded-xl p-3.5 sm:p-4 space-y-3.5 border border-slate-800/80">
      <div class="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800/70 pb-2.5">
        <div>
          <h2 class="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white flex items-center gap-2">
            <span>Institutional Strategy Analysis Hub</span>
          </h2>
          <p class="text-[11px] text-slate-400 mt-0.5">
            Dedicated live strategy tabs across 1M · 5M · 15M · 1H · 4H · 1D — ICT + SNR, SMC, Order Flow, Liquidity Heatmap &amp; Price Action.
          </p>
        </div>

        <div class="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <div class="flex items-center overflow-x-auto flex-nowrap scrollbar-none gap-0.5 p-0.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs w-full sm:w-auto">
            <button id="btnViewActivated" onclick="setMtfView('activated')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-emerald-300 hover:text-white transition">
              ⚡ Activated
            </button>
            <button id="btnViewEntryTable" onclick="setMtfView('entrytable')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-amber-300 hover:text-white transition">
              📋 Entry Table
            </button>
            <button id="btnViewSheetLog" onclick="setMtfView('sheetlog')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-emerald-300 hover:text-white transition">
              📊 Sheet Log
            </button>
            <button id="btnViewIct" onclick="setMtfView('ict')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-black bg-amber-400 text-slate-950 transition shadow-sm">
              🎯 ICT
            </button>
            <button id="btnViewSnr" onclick="setMtfView('snr')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-rose-300 hover:text-white transition">
              🧱 SNR
            </button>
            <button id="btnViewTbs" onclick="setMtfView('tbs')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-cyan-300 hover:text-white transition">
              📐 TBS
            </button>
            <button id="btnViewSilverbullet" onclick="setMtfView('silverbullet')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-slate-200 hover:text-white transition">
              🔫 Silver Bullet
            </button>
            <button id="btnViewSmc" onclick="setMtfView('smc')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-slate-400 hover:text-white transition">
              🏛️ SMC
            </button>
            <button id="btnViewOrderflow" onclick="setMtfView('orderflow')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-slate-400 hover:text-white transition">
              🌊 Order Flow
            </button>
            <button id="btnViewHeatmap" onclick="setMtfView('heatmap')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-amber-300 hover:text-white transition">
              🔥 Heatmap
            </button>
            <button id="btnViewPriceaction" onclick="setMtfView('priceaction')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-slate-400 hover:text-white transition">
              📈 Price Action
            </button>
            <button id="btnViewJournal" onclick="setMtfView('journal')" class="whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md text-xs font-bold text-slate-400 hover:text-white transition">
              📘 D1 Journal
            </button>
          </div>
          <span id="mtfMasterSummary" class="text-xs text-slate-300 font-semibold hidden lg:inline">--</span>
          <span id="mtfMasterBadge" class="px-2.5 py-1 rounded-md text-xs font-black mono bg-slate-800 text-amber-300">--</span>
        </div>
      </div>

      <!-- STRATEGY TAB 0: ⚡ ACTIVATED ENTRIES ONLY (ALL STRATEGIES & 1M–1D) -->
      <div id="tabActivatedContainer" class="space-y-3.5 hidden">
        <div class="text-xs text-slate-400 mono py-3">Scanning all strategies for activated entries...</div>
      </div>

      <!-- STRATEGY TAB 0B: 📋 CLEAN ENTRY TABLE BY STRATEGY ONLY -->
      <div id="tabEntryTableContainer" class="space-y-3 hidden">
        <div class="text-xs text-slate-400 mono py-3">Loading clean strategy entry table...</div>
      </div>

      <!-- STRATEGY TAB 0C: 📊 REAL-TIME GOOGLE SHEET LOG & WIN RATE -->
      <div id="tabSheetLogContainer" class="space-y-3.5 hidden">
        <div class="text-xs text-slate-400 mono py-3">Loading real-time Google Sheet trade log &amp; Win Rate...</div>
      </div>

      <!-- STRATEGY TAB 1: 🎯 ICT (Pure Institutional ICT — 7-Element Checklist + Premium/Discount + FVG/OB) -->
      <div id="tabIctContainer" class="space-y-3.5">
        <div class="text-xs text-slate-400 mono py-3">Loading live ICT institutional analysis...</div>
      </div>

      <!-- STRATEGY TAB 1A: 🧱 SNR (Pure Support & Resistance — R1/S1, PDH/PDL, Asian H/L, S->R / R->S Flips) -->
      <div id="tabSnrContainer" class="space-y-3.5 hidden">
        <div class="text-xs text-slate-400 mono py-3">Loading live SNR (Support &amp; Resistance) analysis...</div>
      </div>

      <!-- STRATEGY TAB 1B: 📐 TBS (Trend, Break of Structure & Supply/Demand Top-Down Workflow) -->
      <div id="tabTbsContainer" class="space-y-3.5 hidden">
        <div class="text-xs text-slate-400 mono py-3">Loading live TBS (Trend, BOS &amp; Supply/Demand) analysis...</div>
      </div>

      <!-- STRATEGY TAB 1C: 🔫 SILVER BULLET BY MANO (UTC+7 SB Sessions + BOS/CHoCH + EQH/EQL + FVG) -->
      <div id="tabSilverbulletContainer" class="space-y-3.5 hidden">
        <div class="text-xs text-slate-400 mono py-3">Loading live Silver Bullet (Mano) analysis...</div>
      </div>

      <!-- STRATEGY TAB 2: 🏛️ SMC (BOS/CHoCH Structure + Order Blocks + Breakers + FVG + BSL/SSL Liquidity) -->
      <div id="tabSmcContainer" class="space-y-3.5 hidden">
        <div class="text-xs text-slate-400 mono py-3">Loading live Smart Money Concepts (SMC) analysis...</div>
      </div>

      <!-- STRATEGY TAB 3: 🌊 Order Flow (Buyer vs Seller Volume + Net Delta + Value Area + Prediction) -->
      <div id="tabOrderflowContainer" class="space-y-3.5 hidden">
        <div class="text-xs text-slate-400 mono py-3">Loading live Order Flow volume &amp; delta analysis...</div>
      </div>

      <!-- STRATEGY TAB 5: 📈 Price Action & EMA (50/200 EMA + RSI + Candle Patterns + 5-Gate Matrix) -->
      <div id="tabPriceactionContainer" class="space-y-3.5 hidden">
        <div class="text-xs text-slate-400 mono py-3">Loading live Price Action &amp; EMA analysis...</div>
      </div>

      <!-- Legacy entry list containers kept hidden for clean zero-error compatibility -->
      <div id="mtfTableContainer" data-scroll-key="mtf-table-wrap" onscroll="onInnerScroll(this)" class="hidden overflow-x-auto rounded-xl border border-slate-800/80">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-800 text-slate-400 uppercase text-[11px] bg-slate-950/70">
              <th class="py-2.5 px-3">Timeframe</th>
              <th class="py-2.5 px-3">Structure & Grade</th>
              <th class="py-2.5 px-3">50 & 200 EMA</th>
              <th class="py-2.5 px-3">Activation Status</th>
              <th class="py-2.5 px-3 bg-slate-900/90 border-x border-slate-800">Live P&L or Wait Distance</th>
              <th class="py-2.5 px-3 text-amber-300 font-extrabold bg-amber-400/10 border-x border-amber-400/20">📍 Entry Price</th>
              <th class="py-2.5 px-3">Structural SL (+0.2x ATR)</th>
              <th class="py-2.5 px-3">TP 1 (1:2 • 50% + BE)</th>
              <th class="py-2.5 px-3">TP 2 (1:3 • Runner)</th>
              <th class="py-2.5 px-3">Win Rate</th>
              <th class="py-2.5 px-3 text-right">Copy</th>
            </tr>
          </thead>
          <tbody id="mtfMatrixBody" class="divide-y divide-slate-800/70 mono">
            <!-- Populated dynamically -->
          </tbody>
        </table>
      </div>

      <!-- Tab Pane 2: 6-Timeframe Responsive Cards Grid -->
      <div id="mtfGridContainer" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3 hidden">
        <!-- Populated dynamically with responsive cards -->
      </div>

      <!-- Tab Pane 3: ⭐ 85%+ High-Confidence Setups per Timeframe -->
      <div id="mtfConfidentContainer" class="space-y-3 hidden">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800 text-xs">
          <span class="text-slate-300 font-bold">⭐ All 85%+ High-Confidence Entries Across 6 Timeframes:</span>
          <div class="flex gap-2">
            <button onclick="toggleAllCollapses(true)" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-bold transition">Expand All</button>
            <button onclick="toggleAllCollapses(false)" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-bold transition">Collapse All</button>
          </div>
        </div>
        <div id="highConfidenceCollapseContainer" class="space-y-3">
          <!-- Populated dynamically with collapsible timeframes -->
        </div>
        <div id="matrixConfidentCardsContainer" class="space-y-2.5 hidden">
          <!-- Backup container populated dynamically -->
        </div>
      </div>

      <!-- Tab Pane: 🔥 Institutional Liquidity Heatmap, Buyer/Seller Volume & Prediction Hub -->
      <div id="tabHeatmapContainer" class="space-y-3.5 hidden">
        <!-- Header & TF Selector -->
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px] mono uppercase">🔥 LIQUIDITY HEATMAP HUB</span>
            <span id="hmTabActiveTfLabel" class="text-xs font-bold text-slate-300">Active Timeframe: --</span>
          </div>
          <div id="hmTabTfPills" class="flex items-center gap-1 flex-wrap mono text-[11px]">
            <button onclick="switchTimeframe('1m')" data-hm-tf="1m" class="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold">1M</button>
            <button onclick="switchTimeframe('5m')" data-hm-tf="5m" class="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold">5M</button>
            <button onclick="switchTimeframe('15m')" data-hm-tf="15m" class="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold">15M</button>
            <button onclick="switchTimeframe('1h')" data-hm-tf="1h" class="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold">1H</button>
            <button onclick="switchTimeframe('4h')" data-hm-tf="4h" class="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold">4H</button>
            <button onclick="switchTimeframe('1d')" data-hm-tf="1d" class="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold">1D</button>
          </div>
        </div>

        <!-- Dedicated Heatmap Strategy Entry Card & 6-TF Entry List -->
        <div id="hmTabEntryCard"></div>
        <div id="hmTabEntryList"></div>

        <!-- 3-Column Summary Cards: Prediction | Buyer vs Seller Volume | Key Liquidity Walls -->
        <div id="hmTabSummaryCards" class="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div class="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs text-slate-400 mono">Loading heatmap summary...</div>
        </div>

        <!-- 30-Level Thermal Liquidity Depth Ladder -->
        <div class="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-2">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-2">
              <span class="text-xs font-black text-amber-300 uppercase mono">🌡️ 30-Level Thermal Liquidity &amp; Buy/Sell Volume Ladder</span>
              <span class="text-[10px] text-slate-400 mono hidden sm:inline">(Sorted High → Low Price · Emerald = Buy Vol · Rose = Sell Vol · Gold = POC)</span>
            </div>
            <span id="hmTabLadderMeta" class="text-[10px] mono text-slate-400">--</span>
          </div>
          <div id="hmTabDepthLadder" class="space-y-1 max-h-[460px] overflow-y-auto pr-1 mono text-[11px]">
            <div class="text-slate-400 py-2">Loading 30-level depth ladder...</div>
          </div>
        </div>

        <!-- All 6 Timeframes Heatmap & Prediction Matrix -->
        <div class="space-y-2">
          <div class="text-xs font-black text-white uppercase mono flex items-center gap-2">
            <span>🌐 Multi-Timeframe Heatmap &amp; Prediction Matrix (1M – 1D)</span>
            <span class="text-[10px] text-slate-400 font-normal">Click any card to inspect its 30-level ladder &amp; chart</span>
          </div>
          <div id="hmTabMtfMatrix" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            <div class="col-span-full text-xs text-slate-400 mono">Loading 6-TF heatmap matrix...</div>
          </div>
        </div>
      </div>

      <!-- Tab Pane 4: Active Timeframe Entry Logs & Real-Time Orders (Execution Flow) -->
      <div id="tabSignalsContainer" class="space-y-3.5 hidden">
        <!-- Flow Header & Toolbar -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-sm font-extrabold uppercase tracking-wider text-white">🌊 Trade Entry Execution Flow</span>
              <span id="entryFlowCountBadge" class="px-2 py-0.5 rounded text-[10px] font-black mono bg-amber-400 text-slate-950">-- SETUPS</span>
            </div>
            <p class="text-[11px] text-slate-400 mt-0.5">
              Visual 4-Stage Lifecycle: Sweep ➔ MSS Displacement ➔ FVG CE 50% Entry ➔ TP1 (+2R & BE) ➔ TP2 Runner (+3R)
            </p>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <!-- View Mode Switch: Flow View vs Table View -->
            <div class="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
              <button id="btnSigViewFlow" onclick="setEntryListViewMode('flow')" class="px-2.5 py-1 rounded-lg text-xs font-black bg-amber-400 text-slate-950 shadow-sm transition">
                🌊 Flow View
              </button>
              <button id="btnSigViewTable" onclick="setEntryListViewMode('table')" class="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition">
                📋 Table View
              </button>
            </div>

            <!-- Timeframe Filter Buttons -->
            <div class="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800 overflow-x-auto scrollbar-none flex-nowrap max-w-full gap-1">
              <button onclick="filterSignalList('90PLUS')" id="flt-90PLUS" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg text-xs font-black bg-amber-400 text-slate-950 shadow-sm">⭐ 90%+ ONLY</button>
              <button onclick="filterSignalList('ALL')" id="flt-ALL" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white">ALL TFs</button>
              <button onclick="filterSignalList('1m')" id="flt-1m" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white">1M</button>
              <button onclick="filterSignalList('5m')" id="flt-5m" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white">5M</button>
              <button onclick="filterSignalList('15m')" id="flt-15m" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white">15M</button>
              <button onclick="filterSignalList('1h')" id="flt-1h" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white">1H</button>
              <button onclick="filterSignalList('4h')" id="flt-4h" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white">4H</button>
              <button onclick="filterSignalList('1d')" id="flt-1d" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white">1D</button>
            </div>
          </div>
        </div>

        <!-- Outcome Filter Chips & Analytical Mini-Metrics Strip -->
        <div class="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs">
          <!-- Outcome Filter Chips -->
          <div class="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-nowrap max-w-full pb-0.5">
            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">Status:</span>
            <button id="flt-st-ALL" onclick="filterSignalOutcome('ALL')" class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-black bg-amber-400 text-slate-950">ALL</button>
            <button id="flt-st-ACTIVE" onclick="filterSignalOutcome('ACTIVE')" class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold text-sky-400 hover:bg-slate-800">⚡ ACTIVE</button>
            <button id="flt-st-TP2" onclick="filterSignalOutcome('TP2')" class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold text-emerald-300 hover:bg-slate-800">🏆 TP2 (+3R)</button>
            <button id="flt-st-TP1" onclick="filterSignalOutcome('TP1')" class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold text-emerald-400 hover:bg-slate-800">✅ TP1 (+2R)</button>
            <button id="flt-st-BE" onclick="filterSignalOutcome('BE')" class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold text-amber-300 hover:bg-slate-800">🛡️ BE EXITS</button>
            <button id="flt-st-SL" onclick="filterSignalOutcome('SL')" class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold text-rose-400 hover:bg-slate-800">❌ SL</button>
          </div>

          <!-- Mini Metrics Summary -->
          <div class="flex items-center gap-3 font-mono text-[11px] text-slate-300">
            <span>Win Rate: <strong id="flowWinRate" class="text-emerald-400 font-black">--%</strong></span>
            <span>Target: <strong class="text-amber-300 font-bold">+2.0R Net</strong></span>
            <span>Risk/Trade: <strong class="text-white font-bold">0.25%</strong></span>
          </div>
        </div>

        <!-- View Pane 1: Flow Cards Pipeline (Default) -->
        <div id="allSignalsFlowContainer" class="space-y-3">
          <!-- Populated dynamically with rich Flow Cards -->
        </div>

        <!-- View Pane 2: High-Density Data Table (Alternative) -->
        <div id="allSignalsTableWrap" data-scroll-key="all-signals-table-wrap" onscroll="onInnerScroll(this)" class="overflow-x-auto rounded-xl border border-slate-800/60 hidden">
          <div class="text-[10px] text-slate-500 block sm:hidden font-mono p-2">← Swipe table sideways on mobile →</div>
          <table class="w-full text-left border-collapse text-xs min-w-[800px] sm:min-w-full">
            <thead>
              <tr class="border-b border-slate-800 text-slate-400 uppercase text-[11px] bg-slate-950/70">
                <th class="py-2.5 px-3">Time</th>
                <th class="py-2.5 px-3">TF</th>
                <th class="py-2.5 px-3">Signal</th>
                <th class="py-2.5 px-3">Grade</th>
                <th class="py-2.5 px-3 text-amber-300 font-extrabold bg-amber-400/10 border-x border-amber-400/20">📍 Entry Price</th>
                <th class="py-2.5 px-3 text-rose-400">Structural SL (+0.2x ATR)</th>
                <th class="py-2.5 px-3 text-emerald-400">TP 1 (1:2 • 50% + BE)</th>
                <th class="py-2.5 px-3 text-emerald-300">TP 2 (1:3 • Runner)</th>
                <th class="py-2.5 px-3">Confluence Trigger</th>
                <th class="py-2.5 px-3">Outcome</th>
                <th class="py-2.5 px-3 text-right">Net Move</th>
                <th class="py-2.5 px-3 text-center">Copy</th>
              </tr>
            </thead>
            <tbody id="allSignalsTableBody" class="divide-y divide-slate-800/60 mono">
              <!-- Populated dynamically -->
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tab Pane 5: Cloudflare D1 Historical Trade Blotter & Rule-Adherence Analytics -->
      <div id="tabJournalContainer" class="space-y-4 hidden">
        <!-- Analytics Performance Strip -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Win Rate</span>
            <div id="d1StatWinRate" class="text-xl font-black text-amber-300 mono mt-1">--%</div>
            <div id="d1StatWinLoss" class="text-[10px] text-slate-400 mt-0.5">-- W / -- L / -- BE</div>
          </div>
          <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Net P&L</span>
            <div id="d1StatNetPnl" class="text-xl font-black text-emerald-400 mono mt-1">+$0.00</div>
            <div id="d1StatPnlSub" class="text-[10px] text-slate-400 mt-0.5">Net points / oz</div>
          </div>
          <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Profit Factor</span>
            <div id="d1StatProfitFactor" class="text-xl font-black text-white mono mt-1">--</div>
            <div class="text-[10px] text-slate-400 mt-0.5">Gross Wins / Losses</div>
          </div>
          <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Average R:R</span>
            <div id="d1StatAvgRr" class="text-xl font-black text-white mono mt-1">--</div>
            <div class="text-[10px] text-slate-400 mt-0.5">Target: 1:2.0+</div>
          </div>
          <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-3 col-span-2 sm:col-span-1">
            <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">D1 Persistence</span>
            <div id="d1StatTotalTrades" class="text-xl font-black text-amber-300 mono mt-1">-- trades</div>
            <div class="text-[10px] text-emerald-400 font-bold mt-0.5 flex items-center gap-1">
              <span class="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Cloudflare D1 Local
            </div>
          </div>
        </div>

        <!-- Multi-Criteria Filter and Action Bar -->
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2.5">
            <!-- Timeframe Chips -->
            <div class="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-nowrap max-w-full">
              <span class="text-[11px] font-bold text-slate-400 uppercase mr-1 shrink-0">Timeframe:</span>
              <div class="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 flex-nowrap gap-0.5">
                <button onclick="setD1HistoryFilter('timeframe', 'ALL')" id="d1flt-tf-ALL" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-black bg-amber-400 text-slate-950">ALL</button>
                <button onclick="setD1HistoryFilter('timeframe', '1m')" id="d1flt-tf-1m" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">1M</button>
                <button onclick="setD1HistoryFilter('timeframe', '5m')" id="d1flt-tf-5m" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">5M</button>
                <button onclick="setD1HistoryFilter('timeframe', '15m')" id="d1flt-tf-15m" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">15M</button>
                <button onclick="setD1HistoryFilter('timeframe', '1h')" id="d1flt-tf-1h" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">1H</button>
                <button onclick="setD1HistoryFilter('timeframe', '4h')" id="d1flt-tf-4h" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">4H</button>
                <button onclick="setD1HistoryFilter('timeframe', '1d')" id="d1flt-tf-1d" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">1D</button>
              </div>
            </div>

            <!-- Grade Filter -->
            <div class="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-nowrap">
              <span class="text-[11px] font-bold text-slate-400 uppercase mr-1 shrink-0">Grade:</span>
              <div class="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 flex-nowrap gap-0.5">
                <button onclick="setD1HistoryFilter('grade', 'ALL')" id="d1flt-gr-ALL" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-black bg-amber-400 text-slate-950">ALL</button>
                <button onclick="setD1HistoryFilter('grade', '90PLUS')" id="d1flt-gr-90PLUS" class="whitespace-nowrap shrink-0 px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">⭐ 90%+ ONLY</button>
              </div>
            </div>

            <!-- Outcome Filter -->
            <div class="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-nowrap max-w-full">
              <span class="text-[11px] font-bold text-slate-400 uppercase mr-1 shrink-0">Outcome:</span>
              <div class="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 flex-nowrap gap-0.5">
                <button onclick="setD1HistoryFilter('outcome', 'ALL')" id="d1flt-oc-ALL" class="whitespace-nowrap shrink-0 px-2 py-1 rounded text-xs font-black bg-amber-400 text-slate-950">ALL</button>
                <button onclick="setD1HistoryFilter('outcome', 'WINS')" id="d1flt-oc-WINS" class="whitespace-nowrap shrink-0 px-2 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">WINS</button>
                <button onclick="setD1HistoryFilter('outcome', 'TP2_HIT')" id="d1flt-oc-TP2_HIT" class="whitespace-nowrap shrink-0 px-2 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">🏆 TP2</button>
                <button onclick="setD1HistoryFilter('outcome', 'TP1_HIT')" id="d1flt-oc-TP1_HIT" class="whitespace-nowrap shrink-0 px-2 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">✅ TP1</button>
                <button onclick="setD1HistoryFilter('outcome', 'BE_EXIT')" id="d1flt-oc-BE_EXIT" class="whitespace-nowrap shrink-0 px-2 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">🛡️ BE</button>
                <button onclick="setD1HistoryFilter('outcome', 'SL_HIT')" id="d1flt-oc-SL_HIT" class="whitespace-nowrap shrink-0 px-2 py-1 rounded text-xs font-bold text-slate-400 hover:text-white">❌ SL</button>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-slate-800/60">
            <!-- Search Filter -->
            <div class="relative flex-1 min-w-[200px]">
              <input type="text" id="d1HistorySearch" oninput="onD1SearchChange(this.value)" placeholder="Search reason, price, or date..." class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 mono">
            </div>

            <!-- Limit and Actions -->
            <div class="flex items-center gap-2 flex-wrap">
              <label class="text-[11px] text-slate-400 font-bold uppercase">Rows:</label>
              <select id="d1HistoryLimitSelect" onchange="setD1HistoryLimit(this.value)" class="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400 mono">
                <option value="50">50 rows</option>
                <option value="100" selected>100 rows</option>
                <option value="250">250 rows</option>
                <option value="500">500 rows</option>
              </select>

              <button onclick="exportHistoryCsv()" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition flex items-center gap-1.5">
                <span>📥 Export CSV</span>
              </button>
              <button onclick="copyHistorySummary()" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition flex items-center gap-1.5">
                <span>📋 Copy Summary</span>
              </button>
              <button onclick="fetchD1History(true)" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40 hover:bg-amber-400/30 transition flex items-center gap-1.5">
                <span>🔄 Refresh</span>
              </button>
            </div>
          </div>
        </div>

        <div class="text-[10px] text-slate-500 block sm:hidden font-mono">← Swipe table sideways on mobile →</div>

        <!-- High Performance History Table -->
        <div data-scroll-key="d1-history-table-wrap" onscroll="onInnerScroll(this)" class="overflow-x-auto rounded-xl border border-slate-800/80">
          <table class="w-full text-left border-collapse text-xs min-w-[850px] sm:min-w-full">
            <thead>
              <tr class="border-b border-slate-800 text-slate-400 uppercase text-[11px] bg-slate-950/80 sticky top-0">
                <th class="py-2.5 px-3">#</th>
                <th class="py-2.5 px-3">Date & Time</th>
                <th class="py-2.5 px-3">TF</th>
                <th class="py-2.5 px-3">Dir</th>
                <th class="py-2.5 px-3 text-amber-300">Grade & Score</th>
                <th class="py-2.5 px-3 text-amber-300 font-extrabold bg-amber-400/10 border-x border-amber-400/20">📍 Entry Price</th>
                <th class="py-2.5 px-3 text-rose-400">Hard SL</th>
                <th class="py-2.5 px-3 text-emerald-400">TP 1 (1:2)</th>
                <th class="py-2.5 px-3 text-emerald-300">TP 2 (1:3)</th>
                <th class="py-2.5 px-3">Outcome</th>
                <th class="py-2.5 px-3">Achieved R:R</th>
                <th class="py-2.5 px-3 text-right">Net P&L</th>
                <th class="py-2.5 px-3">Confluence Reason</th>
              </tr>
            </thead>
            <tbody id="journalTableBody" class="divide-y divide-slate-800/60 mono">
              <!-- Populated dynamically from Cloudflare D1 Local SQLite -->
            </tbody>
          </table>
        </div>
        <div class="flex items-center justify-between text-xs text-slate-500 pt-1 px-1">
          <span id="d1HistoryStatusText">Loading D1 history records...</span>
          <span class="mono text-[11px]">Database: D1 Local SQLite (data/d1_local.sqlite)</span>
        </div>
      </div>

      <!-- Tab Pane 6: Real-Time Institutional Blotter Feed -->
      <div id="tabFeedContainer" class="space-y-3 hidden">
        <div class="flex items-center justify-between border-b border-slate-800 pb-2">
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
            <span class="font-extrabold uppercase text-emerald-400 tracking-wider">⚡ Real-Time Institutional Blotter</span>
            <span class="text-[10px] text-slate-400 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">SSE 0.8s Sub-Second Stream</span>
          </div>
          <div class="flex items-center gap-3 text-[11px] text-slate-400">
            <span id="termStreamStatus" class="text-emerald-400 font-bold">● CONNECTED</span>
            <span id="termTickCounter" class="text-amber-300">Ticks: 0</span>
            <button onclick="clearTerminalLogs()" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition">Clear</button>
          </div>
        </div>
        <div id="realtimeTerminalLogs" class="h-64 overflow-y-auto space-y-1 text-[11px] text-slate-300 select-none scrollbar-thin divide-y divide-slate-900/60 p-2.5 bg-slate-950/70 rounded-xl border border-slate-800/80 mono">
          <div class="text-slate-500 py-0.5">[SYSTEM] Terminal initialized. Subscribed to sub-second tick stream...</div>
        </div>
      </div>

    </section>

    <!-- Real-Time Institutional Stream Status Ticker (Compact Footer) -->
    <div class="panel rounded-xl px-3 py-1.5 border-slate-800 bg-slate-950/80 mono text-[11px] flex items-center justify-between text-slate-400">
      <div class="flex items-center gap-2 overflow-hidden">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0"></span>
        <span class="text-emerald-400 font-bold shrink-0">FEED:</span>
        <span id="latestTickMarquee" class="text-slate-300 truncate">Subscribed to sub-second tick stream...</span>
      </div>
      <div class="flex items-center gap-3 shrink-0 ml-2">
        <button onclick="setMtfView('feed')" class="text-amber-400 hover:text-amber-300 font-bold text-[10px] uppercase">Open Blotter ↗</button>
      </div>
    </div>

  </main>

  <!-- Keyboard Shortcuts Cheatsheet Modal -->
  <div id="hotkeysModal" class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm hidden flex items-center justify-center p-3 sm:p-4" onclick="if(event.target===this) toggleHotkeysModal(false)">
    <div class="panel rounded-2xl max-w-md w-full p-4 sm:p-5 space-y-3 sm:space-y-4 border-amber-500/40 shadow-2xl shadow-amber-500/10 max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2">
          <span class="text-lg">⌨️</span>
          <h3 class="text-sm font-extrabold uppercase text-white tracking-wider">Trading Desk Shortcuts</h3>
        </div>
        <button onclick="toggleHotkeysModal(false)" class="text-slate-400 hover:text-white text-base">✕</button>
      </div>
      <div class="grid grid-cols-2 gap-2 text-xs mono">
        <div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span class="text-slate-300">1 – 5</span>
          <span class="text-amber-300 font-bold">5M – 1D TFs</span>
        </div>
        <div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span class="text-slate-300">C</span>
          <span class="text-amber-300 font-bold">Copy Setup</span>
        </div>
        <div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span class="text-slate-300">T</span>
          <span class="text-amber-300 font-bold">Cycle Tabs</span>
        </div>
        <div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span class="text-slate-300">F</span>
          <span class="text-amber-300 font-bold">Fit Chart</span>
        </div>
        <div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span class="text-slate-300">L</span>
          <span class="text-amber-300 font-bold">SL/TP Lines</span>
        </div>
        <div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span class="text-slate-300">M</span>
          <span class="text-amber-300 font-bold">Mute Audio</span>
        </div>
      </div>
      <p class="text-[11px] text-slate-400 text-center">Press <kbd class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300">ESC</kbd> or click outside to close.</p>
    </div>
  </div>

  <!-- Telegram Channel Broadcast Settings & Test Modal -->
  <div id="telegramModal" class="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm hidden flex items-center justify-center p-3 sm:p-4" onclick="if(event.target===this) toggleTelegramModal(false)">
    <div class="panel rounded-2xl max-w-lg w-full p-4 sm:p-5 space-y-3 sm:space-y-4 border-sky-500/40 shadow-2xl shadow-sky-500/10 max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2">
          <span class="text-xl">📱</span>
          <div>
            <h3 class="text-sm font-extrabold uppercase text-white tracking-wider">Telegram Channel Broadcast Hub</h3>
            <p class="text-[11px] text-slate-400">Stream 4-Confluence V3.0 High-Confidence (A+) setups to your community</p>
          </div>
        </div>
        <button onclick="toggleTelegramModal(false)" class="text-slate-400 hover:text-white text-base">✕</button>
      </div>

      <!-- Current Status Card -->
      <div id="tgStatusCard" class="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Connection Status</span>
          <span id="tgStatusPill" class="px-2 py-0.5 rounded text-[10px] font-black mono bg-slate-800 text-slate-400">Checking...</span>
        </div>
        <div class="flex items-center justify-between text-xs mono">
          <span class="text-slate-400">Target Channel:</span>
          <span id="tgTargetChannel" class="text-white font-bold">Not configured</span>
        </div>
        <div class="flex items-center justify-between text-xs mono">
          <span class="text-slate-400">Filter Level:</span>
          <span class="text-amber-300 font-bold">Grade A+ (Score ≥ 90 PTS • 4/4 Confluences)</span>
        </div>
      </div>

      <!-- Live Configuration Form -->
      <div class="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-amber-300">⚙️ Channel Configuration</span>
          <span id="tgConfigFeedback" class="text-[10px] mono text-slate-400"></span>
        </div>

        <div class="space-y-1">
          <label class="text-[10px] font-bold text-slate-400 uppercase">Bot API Token (from @BotFather)</label>
          <div class="flex gap-1.5">
            <input type="password" id="tgInputBotToken" placeholder="123456789:ABCdefGhIJKlmNo..." class="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-sky-400 mono">
            <button onclick="togglePasswordVisibility('tgInputBotToken', this)" type="button" class="px-2 py-1 bg-slate-800 rounded-lg text-slate-300 hover:text-white text-xs">👁️</button>
          </div>
        </div>

        <div class="space-y-1">
          <label class="text-[10px] font-bold text-slate-400 uppercase">Telegram Channel Username / ID</label>
          <input type="text" id="tgInputChatId" placeholder="@your_channel_name or -1001234567890" class="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-sky-400 mono">
          <span class="text-[9px] text-slate-500">For public channels use <code>@channel_username</code>. Make sure bot is added as Admin!</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <div class="space-y-1">
            <label class="text-[10px] font-bold text-slate-400 uppercase">Confidence Filter</label>
            <select id="tgInputMinScore" class="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400 mono">
              <option value="90">Grade A+ (Score ≥ 90 • Recommended)</option>
              <option value="95">Grade A+ Strict (Score ≥ 95)</option>
              <option value="85">Grade A &amp; B+ (Score ≥ 85)</option>
            </select>
          </div>

          <div class="space-y-1 flex flex-col justify-end">
            <label class="flex items-center gap-2 p-1.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer">
              <input type="checkbox" id="tgInputAutoBroadcast" checked class="w-3.5 h-3.5 accent-sky-400 rounded">
              <span class="text-xs font-bold text-sky-300">Auto-Broadcast 24/7</span>
            </label>
          </div>
        </div>

        <div class="pt-1">
          <button id="tgSaveConfigBtn" onclick="saveTelegramConfiguration()" class="w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs transition flex items-center justify-center gap-1.5 shadow-sm">
            <span>💾 Save &amp; Connect Channel</span>
          </button>
        </div>
      </div>

      <!-- Test Broadcast Action -->
      <div class="space-y-2">
        <label class="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Send Test Alert</label>
        <div class="flex gap-2">
          <input type="text" id="tgCustomChatInput" placeholder="Optional Chat ID / Channel (leave blank for default)" class="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-sky-400 mono">
          <button id="tgSendTestBtn" onclick="sendTelegramTestAlert()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap">
            <span>🚀 Send Test</span>
          </button>
        </div>
        <div class="pt-2 border-t border-slate-800">
          <button id="tgPushNowBtn" onclick="pushRealtimeEntryAlert()" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-[0.98]">
            <span>⚡ Push Live Entry Analysis to Telegram</span>
          </button>
        </div>
        <div id="tgTestResult" class="text-[11px] font-mono hidden p-2 rounded-lg"></div>
      </div>

      <!-- Setup Instructions Accordion -->
      <details class="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-2 group">
        <summary class="cursor-pointer font-bold text-amber-300 flex items-center justify-between select-none">
          <span>📖 How to connect your Telegram Channel (3 Steps)</span>
          <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="pt-2 text-slate-300 space-y-2 leading-relaxed text-[11px]">
          <p><strong>1. Create a Bot:</strong> Open <a href="https://t.me/BotFather" target="_blank" class="text-sky-400 underline">@BotFather</a> on Telegram, send <code>/newbot</code>, and copy your Bot API Token.</p>
          <p><strong>2. Add Bot to Channel:</strong> Create a public or private channel on Telegram, go to Channel Settings ➔ Administrators ➔ Add your bot with <em>"Post Messages"</em> permission.</p>
          <p><strong>3. Save to .env:</strong> Open your project's <code>.env</code> file and add:</p>
          <pre class="p-2 rounded bg-slate-900 border border-slate-800 text-[10px] text-amber-200 mono select-all">TELEGRAM_BOT_TOKEN=123456789:ABCdefGhIJKlmNo...
TELEGRAM_CHAT_ID=@your_channel_username
TELEGRAM_AUTO_BROADCAST=true
TELEGRAM_MIN_SCORE=90</pre>
          <p class="text-slate-400">Restart the server or click <em>Send Test</em> above to confirm!</p>
        </div>
      </details>

      <div class="flex items-center justify-between pt-1">
        <span class="text-[10px] text-slate-500">Only verified 4/4 mandatory A+ setups are broadcasted</span>
        <button onclick="toggleTelegramModal(false)" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition">Close</button>
      </div>
    </div>
  </div>

  <!-- MetaTrader 5 Real-Time Live Bridge Modal -->
  <div id="mt5Modal" class="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm hidden flex items-center justify-center p-3 sm:p-4" onclick="if(event.target===this) toggleMt5Modal(false)">
    <div class="panel rounded-2xl max-w-lg w-full p-4 sm:p-5 space-y-3 sm:space-y-4 border-amber-500/40 shadow-2xl shadow-amber-500/10 max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2">
          <span class="text-xl">⚡</span>
          <div>
            <h3 class="text-sm font-extrabold uppercase text-white tracking-wider">MetaTrader 5 Real-Time Live Bridge</h3>
            <p class="text-[11px] text-slate-400">Stream live broker ticks &amp; candles directly into Indecator</p>
          </div>
        </div>
        <button onclick="toggleMt5Modal(false)" class="text-slate-400 hover:text-white text-base">✕</button>
      </div>

      <!-- Live Diagnostics Status Card -->
      <div id="mt5DiagnosticsBox" class="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="text-slate-400 font-bold uppercase tracking-wider text-[10px]">MT5 Bridge Connection</span>
          <span id="mt5ModalStatusBadge" class="px-2 py-0.5 rounded text-[10px] font-black mono bg-slate-800 text-slate-400">
            AWAITING FEED
          </span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs pt-1">
          <div class="p-2 rounded bg-slate-950 border border-slate-800">
            <span class="text-[9px] text-slate-500 uppercase block">Broker</span>
            <span id="mt5DiagBroker" class="font-bold text-white truncate block">--</span>
          </div>
          <div class="p-2 rounded bg-slate-950 border border-slate-800">
            <span class="text-[9px] text-slate-500 uppercase block">Account</span>
            <span id="mt5DiagAccount" class="font-bold text-amber-300 truncate block">--</span>
          </div>
          <div class="p-2 rounded bg-slate-950 border border-slate-800">
            <span class="text-[9px] text-slate-500 uppercase block">Latency</span>
            <span id="mt5DiagLatency" class="font-bold text-emerald-400 block">-- ms</span>
          </div>
          <div class="p-2 rounded bg-slate-950 border border-slate-800">
            <span class="text-[9px] text-slate-500 uppercase block">Updates</span>
            <span id="mt5DiagUpdates" class="font-bold text-sky-400 block">0</span>
          </div>
        </div>
      </div>

      <!-- Quick 3-Step Setup Instructions -->
      <div class="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-2">
        <div class="font-extrabold text-amber-300 flex items-center justify-between">
          <span>🚀 2-Minute MT5 Setup Instructions</span>
        </div>
        <ol class="space-y-1.5 list-decimal list-inside text-slate-300 text-[11px] leading-relaxed">
          <li>In MT5, click <strong class="text-white">Tools → Options → Expert Advisors</strong>.</li>
          <li>Check <strong class="text-white">&quot;Allow WebRequest for listed URL&quot;</strong> and add: <code class="bg-slate-900 px-1 py-0.5 rounded text-amber-300">http://localhost:3000</code></li>
          <li>Click <strong class="text-white">Download EA (.mq5)</strong> below and save to MT5 <code class="bg-slate-900 px-1 py-0.5 rounded text-slate-300">MQL5/Experts/</code>.</li>
          <li>Compile in MetaEditor and drag onto your Gold or Crypto chart!</li>
        </ol>
      </div>

      <!-- Action Buttons -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-800">
        <a href="/api/mt5/ea" download="IndecatorBridge.mq5" class="py-2.5 px-3 rounded-xl font-black text-xs bg-amber-400 hover:bg-amber-300 text-slate-950 transition flex items-center justify-center gap-1.5 shadow-md">
          <span>📥 Download MQL5 EA (.mq5)</span>
        </a>
        <a href="/api/mt5/python" download="mt5_bridge.py" class="py-2.5 px-3 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 transition flex items-center justify-center gap-1.5">
          <span>🐍 Python MT5 Bridge (.py)</span>
        </a>
      </div>

      <div class="flex items-center justify-between pt-1">
        <button onclick="testMt5Ping()" class="text-xs text-amber-400 hover:underline flex items-center gap-1">
          <span>🔄 Send Ingestion Test Ping</span>
        </button>
        <button onclick="toggleMt5Modal(false)" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition">Close</button>
      </div>
    </div>
  </div>

  <!-- Fixed Mobile Bottom Native App Dock (sm:hidden) -->
  <div id="mobileBottomBar" class="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800/90 px-2 pt-1.5 pb-1.5 safe-pb shadow-2xl sm:hidden">
    <div class="flex items-center justify-between gap-2 pb-1.5 mb-1 border-b border-slate-800/70 px-1">
      <div class="flex items-center gap-1.5 min-w-0">
        <button onclick="switchTimeframe(getNextTimeframe())" class="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-black mono text-[10px] uppercase flex items-center gap-1 active:scale-95 shrink-0">
          <span id="mobTfBadge">15M</span><span class="text-[8px] text-slate-400">▼</span>
        </button>
        <span id="mobSignalType" class="px-1.5 py-0.5 rounded text-[9px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">BUY</span>
        <span id="mobPrice" class="mono text-xs font-black text-white truncate">$----.--</span>
        <span id="mobGradeScore" class="text-[9px] mono text-amber-300 font-bold hidden xs:inline">A+</span>
        <span id="mobPnl" class="text-[9px] mono font-bold text-emerald-400 shrink-0">+$0.00</span>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button onclick="toggleChartFocusMode()" class="px-2 py-1 rounded-md bg-slate-800 border border-amber-400/40 text-amber-300 font-black text-[10px] active:scale-95" title="Fullscreen">⛶</button>
        <button onclick="copyTradeSignal()" class="px-2 py-1 rounded-md bg-amber-400 text-slate-950 font-black text-[10px] active:scale-95">📋 Copy</button>
      </div>
    </div>
    <div class="grid grid-cols-5 gap-1 text-center">
      <button onclick="window.scrollTo({top: 0, behavior: 'smooth'})" class="py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[10px] font-bold text-slate-200 active:scale-95">📈 Chart</button>
      <button onclick="setMtfView('silverbullet'); document.getElementById('tabSilverbulletContainer')?.scrollIntoView({behavior:'smooth', block:'start'});" class="py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[10px] font-bold text-slate-100 active:scale-95">🔫 SB</button>
      <button onclick="setMtfView('tbs'); document.getElementById('tabTbsContainer')?.scrollIntoView({behavior:'smooth', block:'start'});" class="py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[10px] font-bold text-cyan-300 active:scale-95">📐 TBS</button>
      <button onclick="setMtfView('sheetlog'); document.getElementById('tabSheetLogContainer')?.scrollIntoView({behavior:'smooth', block:'start'});" class="py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-black text-emerald-300 active:scale-95">📊 Sheet</button>
      <button onclick="setMtfView('activated'); document.getElementById('tabActivatedContainer')?.scrollIntoView({behavior:'smooth', block:'start'});" class="py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[10px] font-bold text-amber-300 active:scale-95">⚡ Active</button>
    </div>
  </div>

  <div id="copyToast" class="fixed bottom-16 sm:bottom-5 right-5 z-50 hidden px-4 py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-xl">
    Copied!
  </div>

  <script>
    let currentSymbol = 'XAUUSD';
    let currentMarketMode = 'XAU'; // Default strictly to XAU (Gold)
    let lastCryptoSymbol = 'BTCUSD';
    let currentTf = '15m';
    let signalListFilter = 'ALL';
    let chartStyle = localStorage.getItem('chartStyle') || 'clean-white';
    let showPriceLines = chartStyle !== 'clean-white';
    let currentAnalysis = null;
    let latestMtfData = null;
    let lastKnownBid = null;
    let lastCandleBar = null;
    let currentEventSource = null;

    let priceChart, candleSeries, ema50Series, ema200Series, volumeSeries;
    let activePriceLines = [];
    let cleanLivePriceLine = null;
    let showVolume = chartStyle !== 'clean-white';
    let showFvgZones = true;
    let showObZones = true;
    let showHeatmap = true;
    let showPremiumDiscount = true;
    let showEmaLines = chartStyle !== 'clean-white';
    let showSessions = chartStyle !== 'clean-white';
    let lastKnownVolumeData = [];
    let countdownInterval = null;

    // Cross-Market Signal Radar State (Default: XAU Only)
    let radarSignals = [];
    let radarMarketFilter = 'XAU';
    let radarTfFilter = 'ALL';
    let radarFilter = 'ALL';
    let isRadarScanning = false;

    const TF_LABELS = {
      '1m': 'M1 Scalp',
      '1m': 'M1 Scalp',
      '5m': 'M5 Scalp',
      '15m': 'M15 Primary',
      '30m': 'M30 Intraday',
      '1h': 'H1 Filter',
      '4h': 'H4 Structure',
      '1d': '1D Daily'
    };

    function getAssetUnitInfo() {
      if (currentSymbol === 'BTCUSD') return { mult: 1, unit: 'pts', asset: 'BTC', label: 'BTC/USD' };
      if (currentSymbol === 'ETHUSD') return { mult: 10, unit: 'pts', asset: 'ETH', label: 'ETH/USD' };
      if (currentSymbol === 'SOLUSD') return { mult: 10, unit: 'pts', asset: 'SOL', label: 'SOL/USD' };
      return { mult: 10, unit: 'pips', asset: 'oz', label: 'XAU/USD' };
    }

    function switchMarketCategory(mode) {
      currentMarketMode = mode === 'CRYPTO' ? 'CRYPTO' : 'XAU';
      const targetSym = currentMarketMode === 'XAU' ? 'XAUUSD' : (lastCryptoSymbol || 'BTCUSD');
      setRadarMarketFilter(currentMarketMode, true);
      if (currentSymbol !== targetSym) {
        switchSymbol(targetSym);
      } else {
        updateSymbolButtons();
      }
      showToast(currentMarketMode === 'XAU' ? '◆ Filter: XAU (Gold)' : '₿ Filter: Crypto (' + targetSym.replace('USD', '') + ')');
    }

    function switchSymbol(sym) {
      const nextMode = sym === 'XAUUSD' ? 'XAU' : 'CRYPTO';
      currentMarketMode = nextMode;
      if (nextMode === 'CRYPTO') lastCryptoSymbol = sym;
      if (radarMarketFilter !== 'ALL' && radarMarketFilter !== nextMode) {
        setRadarMarketFilter(nextMode, true);
      }
      if (currentSymbol === sym) {
        updateSymbolButtons();
        return;
      }
      currentSymbol = sym;
      updateSymbolButtons();
      lastKnownBid = null;
      lastCandleBar = null;
      lastGridSig = '';
      lastTableSig = '';
      lastHighConfSig = '';
      connectRealtimeTickStream();
      loadSignalData();
    }

    function updateSymbolButtons() {
      const isXau = currentMarketMode === 'XAU';
      const btnXau = document.getElementById('mkt-XAU');
      const btnCrypto = document.getElementById('mkt-CRYPTO');
      const fsXau = document.getElementById('fs-mkt-XAU');
      const fsCrypto = document.getElementById('fs-mkt-CRYPTO');
      const subBox = document.getElementById('cryptoSubSelector');
      const fsSubBox = document.getElementById('fsCryptoSubSelector');

      if (btnXau) {
        btnXau.className = isXau
          ? 'px-2.5 sm:px-3 py-1 rounded-md text-xs font-black transition-all bg-amber-400 text-slate-950 flex items-center gap-1 shadow-sm whitespace-nowrap'
          : 'px-2.5 sm:px-3 py-1 rounded-md text-xs font-bold transition-all text-slate-300 hover:text-white flex items-center gap-1 whitespace-nowrap';
      }
      if (btnCrypto) {
        btnCrypto.className = !isXau
          ? 'px-2.5 sm:px-3 py-1 rounded-md text-xs font-black transition-all bg-indigo-500 text-white flex items-center gap-1 shadow-sm whitespace-nowrap'
          : 'px-2.5 sm:px-3 py-1 rounded-md text-xs font-bold transition-all text-slate-300 hover:text-white flex items-center gap-1 whitespace-nowrap';
      }
      if (fsXau) {
        fsXau.className = isXau ? 'px-2 py-0.5 rounded font-black bg-amber-400 text-slate-950 transition' : 'px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';
      }
      if (fsCrypto) {
        fsCrypto.className = !isXau ? 'px-2 py-0.5 rounded font-black bg-indigo-500 text-white transition' : 'px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';
      }
      if (subBox) {
        if (isXau) subBox.classList.add('hidden');
        else subBox.classList.remove('hidden');
      }
      if (fsSubBox) {
        if (isXau) fsSubBox.classList.add('hidden');
        else fsSubBox.classList.remove('hidden');
      }

      ['BTCUSD', 'ETHUSD', 'SOLUSD'].forEach((s) => {
        const btn = document.getElementById('sym-' + s);
        if (btn) {
          btn.className = s === currentSymbol
            ? 'px-2 py-1 rounded-md text-[11px] font-black transition-all bg-indigo-500 text-white flex items-center gap-0.5 shadow-sm'
            : 'px-2 py-1 rounded-md text-[11px] font-bold transition-all text-slate-400 hover:text-white flex items-center gap-0.5';
        }
        const fsBtn = document.getElementById('fs-sym-' + s);
        if (fsBtn) {
          fsBtn.className = s === currentSymbol
            ? 'px-1.5 py-0.5 rounded font-black bg-indigo-500 text-white transition'
            : 'px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';
        }
      });

      const headerTitle = document.getElementById('headerSymbolTitle');
      if (headerTitle) {
        const map = { XAUUSD: 'XAU/USD', BTCUSD: 'BTC/USD', ETHUSD: 'ETH/USD', SOLUSD: 'SOL/USD' };
        headerTitle.textContent = map[currentSymbol] || currentSymbol;
      }
    }

    function switchSymbolAndTf(sym, tf) {
      let changed = false;
      const nextMode = sym === 'XAUUSD' ? 'XAU' : 'CRYPTO';
      currentMarketMode = nextMode;
      if (nextMode === 'CRYPTO') lastCryptoSymbol = sym;
      if (currentSymbol !== sym) {
        currentSymbol = sym;
        updateSymbolButtons();
        lastKnownBid = null;
        lastCandleBar = null;
        lastGridSig = '';
        lastTableSig = '';
        lastHighConfSig = '';
        connectRealtimeTickStream();
        changed = true;
      }
      if (currentTf !== tf) {
        currentTf = tf;
        lastCandleBar = null;
        ['1m', '5m', '15m', '1h', '4h', '1d'].forEach((id) => {
          const btn = document.getElementById('tf-' + id);
          if (btn) {
            btn.className = id === tf
              ? 'px-2.5 py-1.5 rounded-md text-xs font-bold transition-all bg-amber-400 text-slate-950'
              : 'px-2.5 py-1.5 rounded-md text-xs font-bold transition-all text-slate-400 hover:text-white';
          }
          const cBtn = document.getElementById('chart-tf-' + id);
          if (cBtn) {
            cBtn.className = id === tf
              ? 'px-1.5 py-0.5 rounded font-black bg-amber-400 text-slate-950 transition'
              : 'px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';
          }
        });
        changed = true;
      }
      loadSignalData();
      renderSignalRadar();
      const hero = document.getElementById('heroBanner');
      if (hero) {
        hero.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    function setRadarMarketFilter(mkt, silent) {
      radarMarketFilter = mkt;
      const map = { XAU: 'radarMktXau', CRYPTO: 'radarMktCrypto', ALL: 'radarMktAll' };
      ['XAU', 'CRYPTO', 'ALL'].forEach((k) => {
        const btn = document.getElementById(map[k]);
        if (!btn) return;
        if (k === mkt) {
          btn.className = k === 'CRYPTO'
            ? 'px-2 py-1 rounded font-black bg-indigo-500 text-white transition'
            : 'px-2 py-1 rounded font-black bg-amber-400 text-slate-950 transition';
        } else {
          btn.className = 'px-2 py-1 rounded font-bold text-slate-400 hover:text-white transition';
        }
      });
      renderSignalRadar();
      if (!silent) {
        showToast('🎯 Radar Market: ' + (mkt === 'XAU' ? '◆ XAU Only' : mkt === 'CRYPTO' ? '₿ Crypto Only' : 'All Markets'));
      }
    }

    function setRadarTfFilter(tf) {
      radarTfFilter = tf;
      ['ALL', '1m', '5m', '15m', '1h', '4h', '1d'].forEach((k) => {
        const btn = document.getElementById('radarTf' + k);
        if (!btn) return;
        btn.className = k === tf
          ? 'px-1.5 py-1 rounded font-black bg-amber-400 text-slate-950 transition shrink-0'
          : 'px-1.5 py-1 rounded font-bold text-slate-400 hover:text-white transition shrink-0';
      });
      renderSignalRadar();
      if (tf !== 'ALL') {
        switchTimeframe(tf);
      }
    }

    function setRadarFilter(filter) {
      radarFilter = filter;
      const map = { ALL: 'radarFilterAll', IN_ZONE: 'radarFilterInZone', A_PLUS: 'radarFilterAPlus', ACTIVE: 'radarFilterActive' };
      ['ALL', 'IN_ZONE', 'A_PLUS', 'ACTIVE'].forEach((f) => {
        const btn = document.getElementById(map[f]);
        if (!btn) return;
        if (f === filter) {
          btn.className = 'px-2 py-1 rounded font-black bg-amber-400 text-slate-950 transition';
        } else {
          btn.className = 'px-2 py-1 rounded font-bold text-slate-400 hover:text-white transition';
        }
      });
      renderSignalRadar();
    }

    async function fetchSignalRadar() {
      if (isRadarScanning) return;
      isRadarScanning = true;
      const refreshIcon = document.getElementById('radarRefreshIcon');
      if (refreshIcon) refreshIcon.classList.add('animate-spin');

      try {
        const res = await fetch('/api/radar');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (data.signals && Array.isArray(data.signals)) {
          radarSignals = data.signals;
          renderSignalRadar();
        }
      } catch (err) {
        console.warn('Failed to fetch radar signals:', err);
      } finally {
        isRadarScanning = false;
        if (refreshIcon) refreshIcon.classList.remove('animate-spin');
      }
    }

    function renderSignalRadar() {
      const container = document.getElementById('radarCardsContainer');
      if (!container) return;

      let marketScoped = radarSignals;
      if (radarMarketFilter === 'XAU') {
        marketScoped = radarSignals.filter((s) => s.symbol === 'XAUUSD');
      } else if (radarMarketFilter === 'CRYPTO') {
        marketScoped = radarSignals.filter((s) => s.symbol !== 'XAUUSD');
      }

      if (radarTfFilter !== 'ALL') {
        marketScoped = marketScoped.filter((s) => String(s.timeframe || '').toLowerCase() === radarTfFilter);
      }

      let filtered = marketScoped;
      if (radarFilter === 'IN_ZONE') {
        filtered = marketScoped.filter((s) => s.proximityState === 'IN_ZONE');
      } else if (radarFilter === 'A_PLUS') {
        filtered = marketScoped.filter((s) => s.grade === 'A+' || s.score >= 90);
      } else if (radarFilter === 'ACTIVE') {
        filtered = marketScoped.filter((s) => s.isActivated || s.proximityState === 'ACTIVE');
      }

      const badge = document.getElementById('radarCountBadge');
      if (badge) {
        const inZoneCnt = filtered.filter((s) => s.proximityState === 'IN_ZONE').length;
        const mktTag = radarMarketFilter === 'XAU' ? 'XAU' : radarMarketFilter === 'CRYPTO' ? 'Crypto' : 'All';
        const tfTag = radarTfFilter === 'ALL' ? '' : (' · ' + radarTfFilter.toUpperCase());
        badge.textContent = mktTag + tfTag + ': ' + filtered.length + ' Setups (' + inZoneCnt + ' In Zone)';
      }

      if (filtered.length === 0) {
        container.innerHTML = [
          '<div class="w-full py-5 text-center text-xs text-slate-400 panel rounded-xl border border-dashed border-slate-800">',
          '<span>No <strong class="text-amber-300">' + radarMarketFilter + (radarTfFilter !== 'ALL' ? ' ' + radarTfFilter.toUpperCase() : '') + '</strong> setups matching <strong class="text-amber-300">' + radarFilter + '</strong>. Tap </span>',
          '<button onclick="setRadarTfFilter(\\'ALL\\'); setRadarFilter(\\'ALL\\');" class="text-amber-400 font-bold underline">All Setups</button>',
          '<span> or switch market/timeframe filter.</span>',
          '</div>'
        ].join('');
        return;
      }

      container.innerHTML = filtered.map((s) => {
        const isSelected = s.symbol === currentSymbol && s.timeframe === currentTf;
        const isZone = s.proximityState === 'IN_ZONE';
        const isActive = s.proximityState === 'ACTIVE' || s.isActivated;
        const isApproaching = s.proximityState === 'APPROACHING';
        const isBuy = s.direction === 'BUY';

        let cardBorder = 'border-slate-800/80 hover:border-slate-700';
        let cardBg = 'bg-slate-900/60 hover:bg-slate-900/80';
        if (isSelected) {
          cardBorder = 'border-amber-400/80 shadow-md shadow-amber-400/10';
          cardBg = 'bg-amber-400/10';
        } else if (isZone) {
          cardBorder = 'border-emerald-500/50 shadow-md shadow-emerald-500/10';
          cardBg = 'bg-emerald-950/20';
        } else if (isActive) {
          cardBorder = 'border-sky-500/40 shadow-md shadow-sky-500/10';
          cardBg = 'bg-sky-950/20';
        }

        let proxBadgeHtml = '';
        if (isZone) {
          proxBadgeHtml = '<span class="px-2 py-0.5 rounded text-[9px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>IN ENTRY ZONE</span>';
        } else if (isActive) {
          proxBadgeHtml = '<span class="px-2 py-0.5 rounded text-[9px] font-black mono bg-sky-500/20 text-sky-300 border border-sky-500/40 flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-sky-400"></span>' + s.proximityBadge + '</span>';
        } else if (isApproaching) {
          proxBadgeHtml = '<span class="px-2 py-0.5 rounded text-[9px] font-black mono bg-amber-500/20 text-amber-300 border border-amber-500/40">⏳ SET LIMIT</span>';
        } else {
          proxBadgeHtml = '<span class="px-2 py-0.5 rounded text-[9px] font-black mono bg-slate-800 text-slate-400">' + s.proximityBadge + '</span>';
        }

        const dirBadge = isBuy
          ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">🟢 BUY</span>'
          : '<span class="px-1.5 py-0.5 rounded text-[10px] font-black mono bg-rose-500/20 text-rose-300 border border-rose-500/30">🔴 SELL</span>';

        const gradeBadge = (s.grade === 'A+' || s.score >= 90)
          ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-black mono bg-amber-400 text-slate-950 shadow-sm">⭐ ' + s.grade + ' ' + s.score + 'pts</span>'
          : '<span class="px-1.5 py-0.5 rounded text-[9px] font-black mono bg-slate-800 text-slate-300">' + s.grade + ' ' + s.score + 'pts</span>';

        return [
          '<div onclick="switchSymbolAndTf(\\'' + s.symbol + '\\', \\'' + s.timeframe + '\\')" class="min-w-[260px] sm:min-w-[290px] max-w-[300px] sm:max-w-[310px] shrink-0 p-2.5 sm:p-3 rounded-xl border ' + cardBorder + ' ' + cardBg + ' space-y-2 cursor-pointer transition active:scale-[0.99] snap-start">',
          '<div class="flex items-center justify-between">',
          '<div class="flex items-center gap-1.5">',
          '<span class="text-sm font-black text-amber-400">' + (s.symbol === 'XAUUSD' ? '◆' : s.symbolIcon) + '</span>',
          '<span class="font-extrabold text-xs text-white">' + s.symbolName + '</span>',
          '<span class="px-1.5 py-0.2 rounded text-[10px] font-black mono bg-slate-800 text-amber-300">' + s.timeframe.toUpperCase() + '</span>',
          '</div>',
          '<div class="flex items-center gap-1">',
          dirBadge,
          '</div>',
          '</div>',

          '<div class="flex items-center justify-between text-xs">',
          gradeBadge,
          proxBadgeHtml,
          '</div>',

          '<div class="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80 grid grid-cols-2 gap-1.5 text-[11px] mono">',
          '<div>',
          '<span class="text-[9px] text-slate-500 uppercase block">CE 50% Limit</span>',
          '<span class="font-black text-amber-300">$' + s.pullbackEntry.toFixed(2) + '</span>',
          '</div>',
          '<div class="text-right">',
          '<span class="text-[9px] text-slate-500 uppercase block">Distance</span>',
          '<span class="font-bold ' + (isZone ? 'text-emerald-400' : 'text-slate-300') + '">' + s.distanceLabel + '</span>',
          '</div>',
          '<div class="pt-1 border-t border-slate-800/60">',
          '<span class="text-[9px] text-slate-500 uppercase block">Hard SL</span>',
          '<span class="font-bold text-rose-400">$' + s.stopLoss.toFixed(2) + '</span>',
          '</div>',
          '<div class="pt-1 border-t border-slate-800/60 text-right">',
          '<span class="text-[9px] text-slate-500 uppercase block">Target 1</span>',
          '<span class="font-bold text-emerald-400">$' + s.tp1.toFixed(2) + '</span>',
          '</div>',
          '</div>',

          '<button onclick="event.stopPropagation(); switchSymbolAndTf(\\'' + s.symbol + '\\', \\'' + s.timeframe + '\\')" class="w-full py-1.5 rounded-lg text-xs font-black transition flex items-center justify-center gap-1 ' + (isZone ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-md shadow-emerald-400/20' : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700') + '">',
          '<span>⚡ Inspect & Trade</span>',
          '<span>→</span>',
          '</button>',
          '</div>'
        ].join('');
      }).join('');
    }

    // Scroll Persistence & DOM Stabilization State
    const savedScrollPositions = new Map();
    let lastGridSig = '';
    let lastTableSig = '';
    let lastHighConfSig = '';

    function onInnerScroll(el) {
      if (!el) return;
      const key = el.getAttribute('data-scroll-key') || el.id;
      if (key) {
        savedScrollPositions.set(key, { top: el.scrollTop, left: el.scrollLeft });
      }
    }

    function saveAllScrollStates() {
      savedScrollPositions.set('__window__', { top: window.scrollY, left: window.scrollX });
      document.querySelectorAll('[data-scroll-key]').forEach((el) => {
        const key = el.getAttribute('data-scroll-key');
        if (key) {
          savedScrollPositions.set(key, { top: el.scrollTop, left: el.scrollLeft });
        }
      });
    }

    function restoreAllScrollStates() {
      const win = savedScrollPositions.get('__window__');
      if (win && (window.scrollY !== win.top || window.scrollX !== win.left)) {
        window.scrollTo(win.left, win.top);
      }
      savedScrollPositions.forEach((pos, key) => {
        if (key === '__window__') return;
        const el = document.querySelector(\`[data-scroll-key="\${key}"]\`) || document.getElementById(key);
        if (el) {
          el.scrollTop = pos.top;
          el.scrollLeft = pos.left;
        }
      });
    }

    let mtfViewMode = 'ict';
    let terminalTickCount = 0;

    function appendTerminalLog(type, text) {
      const container = document.getElementById('realtimeTerminalLogs');
      if (!container) return;
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
      const div = document.createElement('div');
      div.className = 'py-0.5 flex items-start gap-2';
      let badgeColor = 'bg-slate-800 text-slate-300';
      if (type.includes('UP')) badgeColor = 'bg-emerald-500/20 text-emerald-400 font-bold';
      else if (type.includes('DN') || type.includes('DOWN')) badgeColor = 'bg-rose-500/20 text-rose-400 font-bold';
      else if (type === 'SIGNAL') badgeColor = 'bg-amber-400/20 text-amber-300 font-bold';
      else if (type === 'STATUS' || type === 'EXEC') badgeColor = 'bg-sky-500/20 text-sky-300 font-bold';

      div.innerHTML = '<span class="text-slate-500">[' + timeStr + ']</span><span class="px-1.5 py-0.2 rounded text-[9px] ' + badgeColor + '">' + type + '</span><span class="text-slate-200">' + text + '</span>';
      container.appendChild(div);
      while (container.childNodes.length > 50) {
        container.removeChild(container.firstChild);
      }
      container.scrollTop = container.scrollHeight;
      terminalTickCount++;
      const countEl = document.getElementById('termTickCounter');
      if (countEl) countEl.textContent = 'Ticks: ' + terminalTickCount;
      const marquee = document.getElementById('latestTickMarquee');
      if (marquee) marquee.textContent = '[' + type + '] ' + text;
    }

    function clearTerminalLogs() {
      const container = document.getElementById('realtimeTerminalLogs');
      if (container) container.innerHTML = '<div class="text-slate-500 py-0.5">[SYSTEM] Terminal logs cleared. Active stream ongoing...</div>';
    }

    try {
      const savedMode = localStorage.getItem('indecator_view_mode');
      if (savedMode && ['activated', 'entrytable', 'sheetlog', 'ict', 'snr', 'tbs', 'silverbullet', 'smc', 'orderflow', 'heatmap', 'priceaction', 'journal'].includes(savedMode)) {
        mtfViewMode = savedMode;
      }
    } catch {}

    function setMtfView(mode) {
      if (!['activated', 'entrytable', 'sheetlog', 'ict', 'snr', 'tbs', 'silverbullet', 'smc', 'orderflow', 'heatmap', 'priceaction', 'journal'].includes(mode)) {
        mode = 'ict';
      }
      mtfViewMode = mode;
      try { localStorage.setItem('indecator_view_mode', mode); } catch {}
      const tabPanes = {
        activated: document.getElementById('tabActivatedContainer'),
        entrytable: document.getElementById('tabEntryTableContainer'),
        sheetlog: document.getElementById('tabSheetLogContainer'),
        ict: document.getElementById('tabIctContainer'),
        snr: document.getElementById('tabSnrContainer'),
        tbs: document.getElementById('tabTbsContainer'),
        silverbullet: document.getElementById('tabSilverbulletContainer'),
        smc: document.getElementById('tabSmcContainer'),
        orderflow: document.getElementById('tabOrderflowContainer'),
        heatmap: document.getElementById('tabHeatmapContainer'),
        priceaction: document.getElementById('tabPriceactionContainer'),
        journal: document.getElementById('tabJournalContainer'),
      };
      const tabBtns = {
        activated: document.getElementById('btnViewActivated'),
        entrytable: document.getElementById('btnViewEntryTable'),
        sheetlog: document.getElementById('btnViewSheetLog'),
        ict: document.getElementById('btnViewIct'),
        snr: document.getElementById('btnViewSnr'),
        tbs: document.getElementById('btnViewTbs'),
        silverbullet: document.getElementById('btnViewSilverbullet'),
        smc: document.getElementById('btnViewSmc'),
        orderflow: document.getElementById('btnViewOrderflow'),
        heatmap: document.getElementById('btnViewHeatmap'),
        priceaction: document.getElementById('btnViewPriceaction'),
        journal: document.getElementById('btnViewJournal'),
      };

      Object.entries(tabPanes).forEach(([k, el]) => {
        if (el) el.classList.toggle('hidden', k !== mode);
      });

      const activeBtnCls = 'whitespace-nowrap shrink-0 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black bg-amber-400 text-slate-950 transition shadow-sm';
      const inactiveBtnCls = 'whitespace-nowrap shrink-0 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition';

      Object.entries(tabBtns).forEach(([k, btn]) => {
        if (btn) btn.className = k === mode ? activeBtnCls : inactiveBtnCls;
      });

      if (mode === 'journal') {
        fetchD1History();
      } else if (mode === 'sheetlog') {
        fetchLiveSheetLog(false);
      }
      if (window.__lastMtfPayload) {
        if (mode === 'heatmap') renderHeatmapTab(window.__lastMtfPayload);
        else if (['activated', 'entrytable', 'ict', 'snr', 'tbs', 'silverbullet', 'smc', 'orderflow', 'priceaction'].includes(mode)) renderStrategyTabs(window.__lastMtfPayload);
      }
      if (['ict', 'snr', 'tbs', 'silverbullet', 'smc', 'orderflow', 'heatmap', 'priceaction'].includes(mode)) {
        window.__activeChartStrategy = mode;
        try { syncChartToActiveStrategy(); } catch (e) {}
      }
    }

    window.__stratEntries = {};

    function copyStrategyEntry(key) {
      const s = window.__stratEntries[key];
      if (!s) return;
      const txt = '[' + s.strat + ' | ' + s.tf.toUpperCase() + '] ' + s.dir + ' (' + s.orderType + ') | Entry: ' + _fmtPx(s.entry) + ' | SL: ' + _fmtPx(s.sl) + ' | TP1 (1:2): ' + _fmtPx(s.tp1) + ' | TP2 (1:3): ' + _fmtPx(s.tp2) + ' | ' + s.reason;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      if (typeof showToast === 'function') showToast('📋 Copied ' + s.strat + ' Entry');
    }

    function _tfRiskByTf(tf, px) {
      const map = { '1m': 1.5, '5m': 2.8, '15m': 4.8, '1h': 7.5, '4h': 11.0, '1d': 16.0 };
      const base = map[tf] || 4.8;
      return px > 50000 ? base * 15 : (px < 100 ? base * 0.05 : base);
    }

    function _calcRecLot(acctUsd, riskDist) {
      if (!riskDist || riskDist <= 0) return '0.01';
      const raw = (acctUsd * 0.01) / (riskDist * 100);
      return Math.max(0.01, Math.floor(raw * 100) / 100).toFixed(2);
    }

    function _buildStrategyEntryCard(key, stratName, tf, px, dir, orderType, entry, sl, tp1, tp2, confPct, reason) {
      const isLong = dir === 'LONG';
      const isShort = dir === 'SHORT';
      const isWait = !isLong && !isShort;
      const risk = (entry && sl) ? Math.abs(entry - sl) : 0;
      const dist = (entry && px) ? (entry - px) : 0;
      const fixedLot = 0.10;
      const slUsd = (risk * fixedLot * 100).toFixed(2);
      const tp1Usd = (risk * 2 * fixedLot * 100).toFixed(2);
      const tp2Usd = (risk * 3 * fixedLot * 100).toFixed(2);
      window.__stratEntries[key] = { strat: stratName, tf, dir, orderType, entry, sl, tp1, tp2, reason, recLot: '0.10' };

      const borderCls = isLong ? 'border-emerald-500/45 bg-emerald-950/25' : (isShort ? 'border-rose-500/45 bg-rose-950/25' : 'border-amber-500/35 bg-slate-950/90');
      const dirBadgeCls = isLong ? 'bg-emerald-400 text-slate-950' : (isShort ? 'bg-rose-400 text-slate-950' : 'bg-amber-400 text-slate-950');
      const dirTxt = isLong ? '🟢 BUY / LONG' : (isShort ? '🔴 SELL / SHORT' : '🟡 WATCHING');

      return '<div class="rounded-xl border ' + borderCls + ' p-3 space-y-2.5">'
        + '<div class="flex flex-wrap items-center justify-between gap-2">'
        + '<div class="flex items-center gap-2 flex-wrap">'
        + '<span class="px-2 py-0.5 rounded font-black text-[10px] mono uppercase ' + dirBadgeCls + '">' + dirTxt + '</span>'
        + '<span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-black mono text-amber-300">' + orderType + '</span>'
        + '<span class="text-xs font-black text-white">' + stratName + ' Entry (' + tf.toUpperCase() + ')</span>'
        + '<span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-black mono text-slate-200">' + Math.round(confPct) + '% CONF</span>'
        + '</div>'
        + '<button onclick="copyStrategyEntry(\\'' + key + '\\')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white text-[10px] font-black mono transition">📋 Copy Entry</button>'
        + '</div>'
        + (isWait
          ? '<div class="text-xs text-slate-300 mono">⏳ ' + reason + '</div>'
          : '<div class="grid grid-cols-2 lg:grid-cols-4 gap-2 mono">'
            + '<div class="p-2 rounded-lg bg-amber-400/10 border border-amber-400/35"><div class="text-[9px] text-amber-300 font-bold">📍 ENTRY (' + (dist >= 0 ? '+$' : '-$') + Math.abs(dist).toFixed(2) + ')</div><div class="text-sm font-black text-amber-200">' + _fmtPx(entry) + '</div></div>'
            + '<div class="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30"><div class="text-[9px] text-rose-300 font-bold">🛑 STOP LOSS (-$' + risk.toFixed(2) + ')</div><div class="text-sm font-black text-rose-200">' + _fmtPx(sl) + '</div></div>'
            + '<div class="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30"><div class="text-[9px] text-emerald-300 font-bold">🎯 TP1 (1:2 • +$' + (risk * 2).toFixed(2) + ')</div><div class="text-sm font-black text-emerald-200">' + _fmtPx(tp1) + '</div></div>'
            + '<div class="p-2 rounded-lg bg-sky-500/10 border border-sky-500/30"><div class="text-[9px] text-sky-300 font-bold">🚀 TP2 (1:3 • +$' + (risk * 3).toFixed(2) + ')</div><div class="text-sm font-black text-sky-200">' + _fmtPx(tp2) + '</div></div>'
            + '</div>'
            + '<div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">'
            + '<span class="px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/30 text-[10px] font-black mono text-amber-200">⚖️ Rec. Lot: 0.10L (Fixed) • SL -$' + slUsd + ' / TP1 +$' + tp1Usd + ' / TP2 +$' + tp2Usd + '</span>'
            + '<span class="text-[10px] text-slate-400 mono">💡 ' + reason + '</span>'
            + '</div>')
        + '</div>';
    }

    function _getSilverBulletWindowUtc7() {
      const now = new Date();
      const h = (now.getUTCHours() + 7) % 24;
      const m = now.getUTCMinutes();
      if (h === 8)  return { active: true,  name: 'Asia Silver Bullet (08:00–09:00 UTC+7)',       cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' };
      if (h === 16) return { active: true,  name: 'London Silver Bullet (16:00–17:00 UTC+7)',     cls: 'bg-amber-400/20 text-amber-300 border-amber-400/40' };
      if (h === 22) return { active: true,  name: 'NY AM Silver Bullet (22:00–23:00 UTC+7)',      cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
      if (h === 3)  return { active: true,  name: 'NY PM Silver Bullet (03:00–04:00 UTC+7)',      cls: 'bg-slate-600/30 text-slate-200 border-slate-500/50' };
      const nextH = [3, 8, 16, 22].find((x) => x > h) ?? 3;
      const nextLbl = nextH === 3 ? 'NY PM 03:00' : (nextH === 8 ? 'Asia 08:00' : (nextH === 16 ? 'London 16:00' : 'NY AM 22:00'));
      return { active: false, name: 'Next SB: ' + nextLbl + ' UTC+7 (' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ')', cls: 'bg-slate-900 text-slate-400 border-slate-700' };
    }

    function _computeStrategyEntry(stratKey, tf, d) {
      if (!d) return null;
      const px = Number(d.price || 0);
      if (!px) return null;
      const risk = _tfRiskByTf(tf, px);
      const ict = d.ictStructure || {};
      const liq = d.liquidityLevels || {};
      const hm = d.volumeHeatmap || {};
      const sm = d.smartMoney || {};
      const c7 = d.ictChecklist7 || { passedCount: 0, totalCount: 7 };
      const c5 = d.confirmation5 || { passedCount: 0, totalCount: 5 };
      const pred = hm.prediction || {};

      let dir = 'LONG';
      let entry = px;
      let orderType = 'BUY LIMIT';
      let conf = 60;
      let reason = '';

      if (stratKey === 'ict') {
        const hi = Number(ict.lastSwingHigh || liq.majorResistance || 0);
        const lo = Number(ict.lastSwingLow || liq.majorSupport || 0);
        const pdPct = (hi > lo) ? Math.max(0, Math.min(100, ((px - lo) / (hi - lo)) * 100)) : 50;
        const majRes = Number(liq.majorResistance || hi || 0);
        const majSup = Number(liq.majorSupport || lo || 0);
        const buyPct = Number(hm.buyerPressurePct != null ? hm.buyerPressurePct : 50);
        const sellPct = 100 - buyPct;
        const struct = String(ict.marketStructure || '');
        const swept = String(liq.sweptLevel || '').toUpperCase();
        const supBroken = majSup > 0 && px < majSup - 0.50;
        const resBroken = majRes > 0 && px > majRes + 0.50;
        const nearSup = majSup > 0 && (px - majSup) >= -0.50 && (px - majSup) <= 3.0;
        const nearRes = majRes > 0 && (majRes - px) >= -0.50 && (majRes - px) <= 3.0;
        const bullSweep = swept.includes('LOW') || swept.includes('SSL') || swept.includes('PDL');
        const bearSweep = swept.includes('HIGH') || swept.includes('BSL') || swept.includes('PDH');
        let snrTag = 'ICT+SNR';

        const isEqBuffer = pdPct > 48 && pdPct < 52;
        if (isEqBuffer || c7.passedCount < 5) {
          dir = 'NO_TRADE';
          orderType = isEqBuffer ? 'NO TRADE (EQ 48%–52% BUFFER)' : 'NO TRADE (ICT < 5/7)';
        } else if (supBroken && (struct.includes('DOWNTREND') || sellPct >= 55)) {
          dir = 'SHORT'; snrTag = 'S→R FLIP';
        } else if (resBroken && (struct.includes('UPTREND') || buyPct >= 55)) {
          dir = 'LONG'; snrTag = 'R→S FLIP';
        } else if (struct.includes('DOWNTREND') && sellPct >= 58 && !bullSweep) {
          dir = 'SHORT'; snrTag = 'BEAR TREND';
        } else if (struct.includes('UPTREND') && buyPct >= 58 && !bearSweep) {
          dir = 'LONG'; snrTag = 'BULL TREND';
        } else if (nearSup && pdPct <= 48 && sellPct < 60) {
          dir = 'LONG'; snrTag = 'SUP+DISC';
        } else if (nearRes && pdPct >= 52 && buyPct < 60) {
          dir = 'SHORT'; snrTag = 'RES+PREM';
        } else {
          dir = (struct.includes('UPTREND') || buyPct >= 52) ? 'LONG' : 'SHORT';
        }

        const maxLim = tf === '1h' ? 3.0 : (tf === '4h' ? 4.5 : (tf === '1d' ? 6.0 : 2.0));
        if (dir !== 'NO_TRADE') orderType = dir === 'LONG' ? 'BUY LIMIT (' + snrTag + ')' : 'SELL LIMIT (' + snrTag + ')';
        if (dir === 'LONG') {
          if (resBroken && buyPct >= 58) entry = px;
          else if (ict.activeFvgZone && ict.activeFvgZone.type === 'BULLISH FVG') {
            const c = (Number(ict.activeFvgZone.top) + Number(ict.activeFvgZone.bottom)) / 2;
            entry = c <= px ? Math.max(c, px - maxLim) : px;
          } else if (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BULLISH OB') {
            const c = Number(ict.activeOrderBlock.top);
            entry = c <= px ? Math.max(c, px - maxLim) : px;
          } else if (majSup > 0 && majSup < px) entry = Math.max(majSup + 0.25, px - maxLim);
          if (Math.abs(entry - px) <= 0.65) orderType = 'BUY MARKET (' + snrTag + ')';
        } else {
          if (supBroken && sellPct >= 58) entry = px;
          else if (ict.activeFvgZone && ict.activeFvgZone.type === 'BEARISH FVG') {
            const c = (Number(ict.activeFvgZone.top) + Number(ict.activeFvgZone.bottom)) / 2;
            entry = c >= px ? Math.min(c, px + maxLim) : px;
          } else if (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BEARISH OB') {
            const c = Number(ict.activeOrderBlock.bottom);
            entry = c >= px ? Math.min(c, px + maxLim) : px;
          } else if (majRes > 0 && majRes > px) entry = Math.min(majRes - 0.25, px + maxLim);
          if (Math.abs(entry - px) <= 0.65) orderType = 'SELL MARKET (' + snrTag + ')';
        }
        const baseConf = Math.round((c7.passedCount / 7) * 100);
        const flowBonus = ((dir === 'LONG' && buyPct >= 56) || (dir === 'SHORT' && sellPct >= 56)) ? 8 : (((dir === 'LONG' && sellPct >= 62) || (dir === 'SHORT' && buyPct >= 62)) ? -10 : 0);
        conf = Math.min(96, Math.max(45, baseConf + flowBonus));
        reason = c7.passedCount + '/7 ICT • ' + snrTag + ' • PD:' + pdPct.toFixed(0) + '% • B:' + buyPct.toFixed(0) + '% • S:' + _fmtPx(majSup) + ' / R:' + _fmtPx(majRes);
      } else if (stratKey === 'snr') {
        // PURE SNR — Support & Resistance (R1 Major Supply, S1 Major Demand, PDH/PDL, Asian H/L, S->R / R->S Flips)
        const majRes = Number(liq.majorResistance || 0);
        const majSup = Number(liq.majorSupport || 0);
        const buyPct = Number(hm.buyerPressurePct != null ? hm.buyerPressurePct : 50);
        const sellPct = 100 - buyPct;
        const struct = String(ict.marketStructure || '');
        const supBroken = majSup > 0 && px < majSup - 0.50;
        const resBroken = majRes > 0 && px > majRes + 0.50;
        const nearSup = majSup > 0 && (px - majSup) >= -0.50 && (px - majSup) <= 3.5;
        const nearRes = majRes > 0 && (majRes - px) >= -0.50 && (majRes - px) <= 3.5;
        let snrTag = 'SNR';
        if (supBroken && (struct.includes('DOWNTREND') || sellPct >= 55)) {
          dir = 'SHORT'; snrTag = 'S→R FLIP';
        } else if (resBroken && (struct.includes('UPTREND') || buyPct >= 55)) {
          dir = 'LONG'; snrTag = 'R→S FLIP';
        } else if (nearSup && sellPct < 60) {
          dir = 'LONG'; snrTag = 'S1 SUPPORT BOUNCE';
        } else if (nearRes && buyPct < 60) {
          dir = 'SHORT'; snrTag = 'R1 RESIST REJECT';
        } else if (majSup > 0 && majRes > 0) {
          dir = (px - majSup) <= (majRes - px) ? 'LONG' : 'SHORT';
          snrTag = dir === 'LONG' ? 'S1 DEMAND LIMIT' : 'R1 SUPPLY LIMIT';
        } else {
          dir = 'NO_TRADE';
          orderType = 'NO TRADE (NO KEY SNR)';
        }
        const maxLim = tf === '1h' ? 3.5 : (tf === '4h' ? 5.0 : 2.2);
        if (dir === 'LONG') {
          orderType = 'BUY LIMIT (' + snrTag + ')';
          entry = (resBroken && buyPct >= 58) ? px : (majSup > 0 && majSup < px ? Math.max(majSup + 0.25, px - maxLim) : px);
          if (Math.abs(entry - px) <= 0.65) orderType = 'BUY MARKET (' + snrTag + ')';
        } else if (dir === 'SHORT') {
          orderType = 'SELL LIMIT (' + snrTag + ')';
          entry = (supBroken && sellPct >= 58) ? px : (majRes > 0 && majRes > px ? Math.min(majRes - 0.25, px + maxLim) : px);
          if (Math.abs(entry - px) <= 0.65) orderType = 'SELL MARKET (' + snrTag + ')';
        }
        conf = dir === 'NO_TRADE' ? 40 : Math.min(96, 62 + ((nearSup || nearRes || supBroken || resBroken) ? 20 : 8) + (((dir === 'LONG' && buyPct >= 55) || (dir === 'SHORT' && sellPct >= 55)) ? 14 : 0));
        reason = snrTag + ' • S1:' + _fmtPx(majSup) + ' / R1:' + _fmtPx(majRes) + ' • PDH:' + _fmtPx(liq.pdh) + ' / PDL:' + _fmtPx(liq.pdl);
      } else if (stratKey === 'tbs') {
        // GOLD PRECISION TBS — Strict H4 Trend + H1 Structure/S&D + M15 Pullback/Sweep/BOS/Retest
        const mtfAll = (window.__lastMtfPayload && window.__lastMtfPayload.timeframes) ? window.__lastMtfPayload.timeframes : {};
        const d4h = mtfAll['4h'] || d;
        const d1h = mtfAll['1h'] || d;
        const d15 = mtfAll['15m'] || d;

        const h4Px = Number(d4h.price || px);
        const h4E50 = Number(d4h.ema50 || 0);
        const h4E200 = Number(d4h.ema200 || 0);
        const h4St = String((d4h.ictStructure && d4h.ictStructure.marketStructure) || '');
        const h4Bull = (h4Px > h4E200 && h4E50 > h4E200 && h4E200 > 0) || h4St.includes('UPTREND');
        const h4Bear = (h4Px < h4E200 && h4E50 < h4E200 && h4E200 > 0) || h4St.includes('DOWNTREND');
        const h4Bias = h4Bull && !h4Bear ? 'BULLISH' : (h4Bear && !h4Bull ? 'BEARISH' : 'SIDEWAYS');

        const h1Px = Number(d1h.price || px);
        const h1E50 = Number(d1h.ema50 || 0);
        const h1E200 = Number(d1h.ema200 || 0);
        const h1St = String((d1h.ictStructure && d1h.ictStructure.marketStructure) || '');
        const h1Bull = (h1Px > h1E200 && h1E50 > h1E200 && h1E200 > 0) || h1St.includes('UPTREND');
        const h1Bear = (h1Px < h1E200 && h1E50 < h1E200 && h1E200 > 0) || h1St.includes('DOWNTREND');
        const h1Bias = h1Bull && !h1Bear ? 'BULLISH' : (h1Bear && !h1Bull ? 'BEARISH' : 'SIDEWAYS');

        const alignedBuy = h4Bias === 'BULLISH' && h1Bias === 'BULLISH';
        const alignedSell = h4Bias === 'BEARISH' && h1Bias === 'BEARISH';
        dir = alignedBuy ? 'LONG' : (alignedSell ? 'SHORT' : 'NO_TRADE');

        const h1Liq = d1h.liquidityLevels || liq;
        const demZone = Number(h1Liq.majorSupport || liq.majorSupport || 0);
        const supZone = Number(h1Liq.majorResistance || liq.majorResistance || 0);
        const m15Sm = d15.smartMoney || sm;
        const m15Bos = m15Sm.activeBos || sm.activeBos || null;
        const m15Swp = (m15Sm.sweeps || []).length > 0 || !!(d15.liquidityLevels && d15.liquidityLevels.sweptLevel);
        const m15Pat = d15.currentCandlePattern || d.currentCandlePattern || {};
        const bosOk = !!(m15Bos && m15Bos.confirmed) || ((m15Sm.bosList || []).length > 0);
        const paOk = (dir === 'LONG' && m15Pat.bias === 'BULLISH') || (dir === 'SHORT' && m15Pat.bias === 'BEARISH');
        const maxLim = tf === '1h' ? 3.5 : (tf === '4h' ? 5.0 : (tf === '1d' ? 7.0 : 2.0));

        if (!alignedBuy && !alignedSell) {
          orderType = 'WAIT (H4/H1 CONFLICT)';
          entry = dir === 'LONG' ? (demZone > 0 && demZone < px ? Math.max(demZone + 0.25, px - maxLim) : px - maxLim * 0.6) : (supZone > 0 && supZone > px ? Math.min(supZone - 0.25, px + maxLim) : px + maxLim * 0.6);
        } else if (dir === 'LONG') {
          orderType = 'BUY LIMIT (H1 DEMAND + RETEST)';
          let cand = (m15Bos && m15Bos.brokenLevel && m15Bos.brokenLevel <= px) ? Number(m15Bos.brokenLevel) : (demZone > 0 && demZone < px ? demZone + 0.25 : px - maxLim * 0.5);
          entry = Math.max(cand, px - maxLim);
          if (bosOk && paOk && Math.abs(entry - px) <= 0.85) { entry = px; orderType = 'BUY MARKET (TBS BOS+RETEST)'; }
        } else {
          orderType = 'SELL LIMIT (H1 SUPPLY + RETEST)';
          let cand = (m15Bos && m15Bos.brokenLevel && m15Bos.brokenLevel >= px) ? Number(m15Bos.brokenLevel) : (supZone > 0 && supZone > px ? supZone - 0.25 : px + maxLim * 0.5);
          entry = Math.min(cand, px + maxLim);
          if (bosOk && paOk && Math.abs(entry - px) <= 0.85) { entry = px; orderType = 'SELL MARKET (TBS BOS+RETEST)'; }
        }

        conf = (alignedBuy || alignedSell)
          ? Math.min(96, 56 + (m15Swp ? 12 : 0) + (bosOk ? 14 : 0) + (paOk ? 10 : 0) + ((demZone > 0 && supZone > 0) ? 4 : 0))
          : 42;
        reason = 'H4:' + h4Bias + ' / H1:' + h1Bias + ' • ' + (m15Swp ? 'Sweep✓' : 'Wait Sweep') + ' • ' + (bosOk ? 'M15 BOS✓' : 'Wait BOS') + ' • ' + (paOk ? 'Retest✓' : 'Wait Retest');
      } else if (stratKey === 'silverbullet') {
        // SILVER BULLET BY MANO — UTC+7 SB Sessions + Internal/Swing BOS/CHoCH + EQH/EQL + FVG CE 50%
        const sbWin = _getSilverBulletWindowUtc7();
        const bos = sm.activeBos || null;
        const hasStruct = !!(bos && bos.confirmed) || (sm.mssList || []).length > 0 || (sm.bosList || []).length > 0;
        const fvg = ict.activeFvgZone || null;
        const hasSwp = (sm.sweeps || []).length > 0 || !!(liq && liq.sweptLevel);
        const structStr = String(ict.marketStructure || '');
        const bullFvg = fvg && fvg.type === 'BULLISH FVG';
        const bearFvg = fvg && fvg.type === 'BEARISH FVG';
        const maxLim = tf === '1h' ? 3.2 : (tf === '4h' ? 4.8 : 2.0);

        if (!hasStruct && !fvg) {
          dir = 'NO_TRADE';
          orderType = 'NO TRADE (WAIT BOS/CHoCH + FVG)';
          conf = 40;
        } else if (bullFvg || (structStr.includes('UPTREND') && !bearFvg)) {
          dir = 'LONG';
          const ce = bullFvg ? (Number(fvg.top) + Number(fvg.bottom)) / 2 : (px - maxLim * 0.45);
          entry = ce <= px ? Math.max(ce, px - maxLim) : px;
          orderType = Math.abs(entry - px) <= 0.55 ? 'BUY MARKET (SB FVG+BOS)' : 'BUY LIMIT (SB FVG CE 50%)';
          conf = Math.min(98, 60 + (sbWin.active ? 14 : 4) + (hasStruct ? 10 : 0) + (bullFvg ? 8 : 0) + (hasSwp ? 6 : 0));
        } else {
          dir = 'SHORT';
          const ce = bearFvg ? (Number(fvg.top) + Number(fvg.bottom)) / 2 : (px + maxLim * 0.45);
          entry = ce >= px ? Math.min(ce, px + maxLim) : px;
          orderType = Math.abs(entry - px) <= 0.55 ? 'SELL MARKET (SB FVG+BOS)' : 'SELL LIMIT (SB FVG CE 50%)';
          conf = Math.min(98, 60 + (sbWin.active ? 14 : 4) + (hasStruct ? 10 : 0) + (bearFvg ? 8 : 0) + (hasSwp ? 6 : 0));
        }
        reason = (sbWin.active ? '🔥 IN SB WINDOW' : sbWin.name) + ' • ' + (hasStruct ? 'BOS/CHoCH✓' : 'Wait Struct') + ' • ' + (fvg ? fvg.type : 'No FVG') + ' • ' + (hasSwp ? 'EQH/EQL Sweep✓' : 'Watching Liq');
      } else if (stratKey === 'smc') {
        const bos = sm.activeBos || null;
        const cisd = sm.activeCisd || null;
        const obCount = (sm.orderBlocks || []).length;
        const fvgCount = (sm.fvgs || []).length;
        const sweepCount = (sm.sweeps || []).length;
        const smcBull = (ict.marketStructure || '').includes('UPTREND') || (cisd && cisd.direction === 'BULLISH') || (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BULLISH OB');
        const smcBear = (ict.marketStructure || '').includes('DOWNTREND') || (cisd && cisd.direction === 'BEARISH') || (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BEARISH OB');
        dir = smcBull && !smcBear ? 'LONG' : (smcBear && !smcBull ? 'SHORT' : (d.direction === 'LONG' ? 'LONG' : 'SHORT'));
        conf = Math.min(98, 58 + (bos && bos.confirmed ? 16 : 0) + (obCount > 0 ? 10 : 0) + (fvgCount > 0 ? 8 : 0) + (sweepCount > 0 ? 6 : 0));
        const maxLim = tf === '1h' ? 3.0 : (tf === '4h' ? 4.5 : (tf === '1d' ? 6.0 : 2.0));
        orderType = dir === 'LONG' ? 'BUY LIMIT (OB/FVG)' : 'SELL LIMIT (OB/FVG)';
        if (dir === 'LONG') {
          let cand = px;
          if (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BULLISH OB') cand = (Number(ict.activeOrderBlock.top) + Number(ict.activeOrderBlock.bottom)) / 2;
          else if (ict.activeFvgZone && ict.activeFvgZone.type === 'BULLISH FVG') cand = Number(ict.activeFvgZone.top);
          else cand = Number(liq.majorSupport || px - maxLim);
          entry = (Math.abs(px - cand) > maxLim && conf >= 80) ? px : Math.max(cand, px - maxLim);
          if (Math.abs(entry - px) <= 0.45) orderType = 'BUY MARKET (SMC BOS)';
        } else {
          let cand = px;
          if (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BEARISH OB') cand = (Number(ict.activeOrderBlock.top) + Number(ict.activeOrderBlock.bottom)) / 2;
          else if (ict.activeFvgZone && ict.activeFvgZone.type === 'BEARISH FVG') cand = Number(ict.activeFvgZone.bottom);
          else cand = Number(liq.majorResistance || px + maxLim);
          entry = (Math.abs(cand - px) > maxLim && conf >= 80) ? px : Math.min(cand, px + maxLim);
          if (Math.abs(entry - px) <= 0.45) orderType = 'SELL MARKET (SMC BOS)';
        }
        reason = 'OB:' + obCount + ' • FVG:' + fvgCount + ' • ' + (liq.sweptLevel || (ict.marketStructure || 'SMC Structure'));
      } else if (stratKey === 'orderflow') {
        const buyPct = Number(hm.buyerPressurePct != null ? hm.buyerPressurePct : (hm.buyVolumePct || 50));
        const sellPct = Number(hm.sellerPressurePct != null ? hm.sellerPressurePct : (100 - buyPct));
        const pocVal = Number(hm.poc != null ? hm.poc : (hm.pocPrice || 0));
        const predDir = pred.bias || pred.direction || 'NEUTRAL';
        dir = (predDir === 'BULLISH' || (predDir === 'NEUTRAL' && buyPct >= 50)) ? 'LONG' : 'SHORT';
        const maxLim = tf === '1h' ? 2.5 : (tf === '4h' ? 3.5 : (tf === '1d' ? 5.0 : 1.5));
        const strongFlow = (dir === 'LONG' && buyPct >= 58) || (dir === 'SHORT' && sellPct >= 58);
        orderType = dir === 'LONG' ? 'BUY LIMIT (BUY WALL/POC)' : 'SELL LIMIT (SELL WALL/POC)';
        if (strongFlow) {
          entry = px;
          orderType = dir === 'LONG' ? 'BUY MARKET (DELTA SURGE)' : 'SELL MARKET (DELTA SURGE)';
        } else if (dir === 'LONG') {
          if (hm.nearestBuyWall && Number(hm.nearestBuyWall.price) > 0 && Number(hm.nearestBuyWall.price) < px) entry = Math.max(Number(hm.nearestBuyWall.price), px - maxLim);
          else if (pocVal > 0 && pocVal < px) entry = Math.max(pocVal, px - maxLim);
          if (Math.abs(entry - px) <= 0.45 && buyPct >= 54) orderType = 'BUY MARKET (DELTA SURGE)';
        } else {
          if (hm.nearestSellWall && Number(hm.nearestSellWall.price) > 0 && Number(hm.nearestSellWall.price) > px) entry = Math.min(Number(hm.nearestSellWall.price), px + maxLim);
          else if (pocVal > 0 && pocVal > px) entry = Math.min(pocVal, px + maxLim);
          if (Math.abs(entry - px) <= 0.45 && sellPct >= 54) orderType = 'SELL MARKET (DELTA SURGE)';
        }
        conf = Math.min(95, Math.max(55, Number(pred.confidencePct != null ? pred.confidencePct : (pred.confidence || Math.round(Math.max(buyPct, sellPct))))));
        reason = 'Buy ' + buyPct.toFixed(0) + '% / Sell ' + sellPct.toFixed(0) + '% • POC ' + _fmtPx(pocVal) + ' • Tgt ' + _fmtPx(pred.targetPrice);
      } else if (stratKey === 'heatmap') {
        const bPct = Number(hm.buyerPressurePct != null ? hm.buyerPressurePct : 50);
        const sPct = 100 - bPct;
        const isBull = pred.bias === 'BULLISH';
        const isBear = pred.bias === 'BEARISH';
        dir = isBull ? 'LONG' : (isBear ? 'SHORT' : (bPct >= 50 ? 'LONG' : 'SHORT'));
        conf = Math.min(95, Math.max(55, Number(pred.confidencePct || 65)));
        const maxLim = tf === '1h' ? 2.5 : (tf === '4h' ? 3.5 : (tf === '1d' ? 5.0 : 1.5));
        orderType = dir === 'LONG' ? 'BUY LIMIT (BUY WALL)' : 'SELL LIMIT (SELL WALL)';
        if (conf >= 70 && ((dir === 'LONG' && bPct >= 58) || (dir === 'SHORT' && sPct >= 58))) {
          entry = px;
        } else if (dir === 'LONG' && hm.nearestBuyWall && Number(hm.nearestBuyWall.price) > 0 && Number(hm.nearestBuyWall.price) < px) {
          entry = Math.max(Number(hm.nearestBuyWall.price), px - maxLim);
        } else if (dir === 'SHORT' && hm.nearestSellWall && Number(hm.nearestSellWall.price) > 0 && Number(hm.nearestSellWall.price) > px) {
          entry = Math.min(Number(hm.nearestSellWall.price), px + maxLim);
        }
        if (Math.abs(entry - px) <= 0.45) orderType = dir === 'LONG' ? 'BUY MARKET (MAGNET)' : 'SELL MARKET (MAGNET)';
        reason = (pred.headline || 'Thermal Wall Magnet') + ' • Tgt ' + _fmtPx(pred.targetPrice);
      } else {
        const ema50 = Number(d.ema50 || 0);
        const ema200 = Number(d.ema200 || 0);
        const rsi = Number(d.rsi14 || 50);
        const curPat = d.currentCandlePattern || {};
        const strongBull = px > ema50 && ema50 > ema200 && ema50 > 0 && rsi >= 50;
        const strongBear = px < ema50 && ema50 < ema200 && ema50 > 0 && rsi <= 50;
        dir = strongBull ? 'LONG' : (strongBear ? 'SHORT' : 'NO_TRADE');
        conf = Math.min(95, Math.max(45, Math.round(((c5.passedCount || 2) / 5) * 90)));
        const maxLim = tf === '1h' ? 2.5 : (tf === '4h' ? 3.5 : (tf === '1d' ? 5.0 : 1.5));
        const patDir = curPat.direction || curPat.bias || 'NEUTRAL';
        if (dir === 'NO_TRADE') {
          orderType = 'NO TRADE (EMA/RSI MIXED)';
        } else {
          orderType = dir === 'LONG' ? 'BUY LIMIT (EMA 50)' : 'SELL LIMIT (EMA 50)';
          if (conf >= 72 && ((dir === 'LONG' && patDir === 'BULLISH') || (dir === 'SHORT' && patDir === 'BEARISH'))) {
            entry = px;
            orderType = dir === 'LONG' ? 'BUY MARKET (EMA+PA)' : 'SELL MARKET (EMA+PA)';
          } else if (dir === 'LONG' && ema50 > 0 && ema50 < px) {
            entry = Math.max(ema50, px - maxLim);
          } else if (dir === 'SHORT' && ema50 > 0 && ema50 > px) {
            entry = Math.min(ema50, px + maxLim);
          }
        }
        reason = 'EMA50 ' + _fmtPx(ema50) + ' • RSI ' + rsi.toFixed(1) + ' • ' + (curPat.name || 'Candle');
      }

      const sl = dir === 'LONG' ? (entry - risk) : (entry + risk);
      const tp1 = dir === 'LONG' ? (entry + risk * 2) : (entry - risk * 2);
      const tp2 = dir === 'LONG' ? (entry + risk * 3) : (entry - risk * 3);
      return { px, dir, orderType, entry, sl, tp1, tp2, risk, conf, reason };
    }

    window.__stratActiveMap = {};
    window.__stratTgPushed = {};
    window.__sbSheetPushed = {};
    window.__sbServerSheetConfigured = false;
    fetch('/api/sheets/silver-bullet/status').then(r => r.json()).then(j => {
      if (j && j.configured) window.__sbServerSheetConfigured = true;
    }).catch(() => {});

    function _getSbSheetUrl() {
      try { return String(localStorage.getItem('sbGoogleSheetUrl') || '').trim(); } catch { return ''; }
    }
    function _isSbAutoSheetOn() {
      try { return localStorage.getItem('sbAutoSheet') !== '0'; } catch { return true; }
    }
    function configureSilverBulletSheetUrl() {
      const cur = _getSbSheetUrl();
      const url = window.prompt(
        'Paste your Google Apps Script Web App URL (from google_sheets_silver_bullet.gs):\\nExample: https://script.google.com/macros/s/AKfycb.../exec',
        cur
      );
      if (url === null) return;
      const trimmed = String(url).trim();
      try {
        if (trimmed) localStorage.setItem('sbGoogleSheetUrl', trimmed);
        else localStorage.removeItem('sbGoogleSheetUrl');
      } catch {}
      const msgEl = document.getElementById('sbSheetStatusMsg');
      if (msgEl) msgEl.textContent = trimmed ? '✅ Sheet URL saved' : 'Cleared local Sheet URL';
      if (window.__lastMtfPayload) renderStrategyTabs(window.__lastMtfPayload);
    }
    function toggleSilverBulletAutoSheet() {
      const next = !_isSbAutoSheetOn();
      try { localStorage.setItem('sbAutoSheet', next ? '1' : '0'); } catch {}
      if (window.__lastMtfPayload) renderStrategyTabs(window.__lastMtfPayload);
    }
    function _loadSbJournal() {
      try {
        const raw = localStorage.getItem('sbTradeJournal');
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch { return []; }
    }
    function _saveSbJournal(arr) {
      try { localStorage.setItem('sbTradeJournal', JSON.stringify(arr.slice(-200))); } catch {}
    }
    function _isSheetTrackedRowKey(rowKey) {
      const rk = String(rowKey || '');
      return rk.startsWith('silverbullet_') || rk.startsWith('tbs_');
    }
    function _sheetStrategyFromRowKey(rowKey) {
      const rk = String(rowKey || '');
      if (rk.startsWith('tbs_')) return { name: 'TBS', prefix: 'TBS' };
      return { name: 'Silver Bullet', prefix: 'SB' };
    }
    function _recordSbJournalTrade(tradeId, strategy, tf, dir, entry, sl, tp1, tp2, result) {
      const list = _loadSbJournal();
      const idx = list.findIndex(x => x.tradeId === tradeId);
      if (idx >= 0) {
        const cur = list[idx].result;
        if (cur === 'TP2' || cur === 'SL') return;
        if (cur === 'TP1' && result === 'ACTIVE') return;
        list[idx].result = result;
        list[idx].updatedAt = Date.now();
      } else {
        list.push({ tradeId, strategy: strategy || 'Silver Bullet', tf, dir, entry, sl, tp1, tp2, result, createdAt: Date.now() });
      }
      _saveSbJournal(list);
    }
    function _getSbWinRateStats() {
      const list = _loadSbJournal();
      let tp1 = 0, tp2 = 0, sl = 0, active = 0, netR = 0;
      for (const t of list) {
        if (t.result === 'TP2') { tp2++; netR += 3; }
        else if (t.result === 'TP1') { tp1++; netR += 2; }
        else if (t.result === 'SL') { sl++; netR -= 1; }
        else active++;
      }
      const wins = tp1 + tp2;
      const closed = wins + sl;
      const wr = closed > 0 ? Math.round((wins / closed) * 1000) / 10 : 0;
      return { total: list.length, active, tp1, tp2, wins, sl, closed, wr, netR };
    }

    async function saveSilverBulletToSheet(mode) {
      const mtf = window.__lastMtfPayload;
      if (!mtf || !mtf.timeframes) return;
      const webhookUrl = _getSbSheetUrl();
      if (!webhookUrl && !window.__sbServerSheetConfigured) {
        configureSilverBulletSheetUrl();
        if (!_getSbSheetUrl()) return;
      }
      const msgEl = document.getElementById('sbSheetStatusMsg');
      const btnEl = document.getElementById('btnSbSaveSheet');
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳ Saving...'; }
      if (msgEl) msgEl.textContent = '';

      const sym = typeof currentSymbol !== 'undefined' ? currentSymbol : 'XAUUSD';
      const sbWin = _getSilverBulletWindowUtc7();
      const tfsToSave = mode === 'all' ? ['15m', '1h', '4h'] : [currentTimeframe || '15m'];
      const sheetStrats = [
        { key: 'silverbullet', label: '🔫 Silver Bullet', name: 'Silver Bullet', prefix: 'SB' },
        { key: 'tbs',          label: '📐 TBS',           name: 'TBS',           prefix: 'TBS' },
      ];
      const rows = [];

      for (const st of sheetStrats) {
        for (const tf of tfsToSave) {
          const d = mtf.timeframes[tf];
          if (!d) continue;
          const e = _computeStrategyEntry(st.key, tf, d);
          if (!e || e.dir === 'NO_TRADE') continue;
          if (Math.round(e.conf || 0) < 95) continue;
          if (st.key === 'silverbullet' && !sbWin.active) continue;
          const rowKey = st.key + '_' + tf;
          const act = _resolveStrategyActivation(rowKey, d, e, st.label, tf);
          // Only insert ACTIVATED / TP1 / TP2 / SL trades (never unactivated WAITING setups)
          if (!act || act.state === 'WAITING' || act.state === 'NO_TRADE') continue;
          const resLabel = act.state === 'TP2_HIT' ? 'TP2' : (act.state === 'TP1_HIT' ? 'TP1' : (act.state === 'SL_HIT' ? 'SL' : 'ACTIVE'));
          const mapEntry = window.__stratActiveMap[rowKey];
          const tradeId = (mapEntry && mapEntry.tradeId) || (st.prefix + '-' + tf.toUpperCase() + '-' + (e.dir === 'LONG' ? 'BUY' : 'SELL') + '-' + Date.now());
          rows.push({
            tradeId,
            strategy: st.name,
            symbol: sym,
            timeframe: tf.toUpperCase(),
            session: sbWin.name,
            direction: e.dir === 'LONG' ? 'BUY' : 'SELL',
            orderType: act.orderType || e.orderType,
            entry: act.entry || e.entry,
            stopLoss: act.sl || e.sl,
            tp1: act.tp1 || e.tp1,
            tp2: act.tp2 || e.tp2,
            risk: e.risk,
            confidence: Math.round(e.conf || 0),
            result: resLabel,
            exitPrice: resLabel !== 'ACTIVE' ? e.px : '',
            reason: e.reason || '',
            source: 'Web Indecator (Manual)',
          });
        }
      }

      if (rows.length === 0) {
        if (msgEl) msgEl.textContent = '⏳ Waiting for Silver Bullet activation (inserts only on ACTIVE / TP1 / TP2 / SL)';
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = '📊 Sync Active'; }
        return;
      }

      try {
        const resp = await fetch('/api/sheets/silver-bullet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rows, webhookUrl: _getSbSheetUrl(), auto: false }),
        });
        const json = await resp.json();
        if (json && json.success) {
          if (msgEl) msgEl.textContent = '✅ Sheet synced (+' + (json.rowsInserted || 0) + ' new / ' + (json.rowsUpdated || 0) + ' updated)';
        } else {
          if (msgEl) msgEl.textContent = '❌ ' + ((json && json.error) || 'Failed to save');
        }
      } catch (err) {
        if (msgEl) msgEl.textContent = '❌ Network error';
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = '📊 Sync Active'; }
      }
    }
    function _syncSilverBulletLifecycleToSheet(rowKey, tf, e, act, resultLabel, exitPx) {
      if (!act || !e || e.dir === 'NO_TRADE') return;
      if (!_isSheetTrackedRowKey(rowKey)) return;
      if (!['15m', '1h', '4h'].includes(String(tf || '').toLowerCase())) return;
      const meta = _sheetStrategyFromRowKey(rowKey);
      const sbWin = _getSilverBulletWindowUtc7();
      // Strictly log ONLY >= 95% confidence (and inside Silver Bullet window for SB activations)
      if (resultLabel === 'ACTIVE') {
        if (Math.round(e.conf || 0) < 95) return;
        if (meta.name === 'Silver Bullet' && !sbWin.active) return;
      }
      const dirBS = act.dir === 'LONG' ? 'BUY' : 'SELL';
      if (!act.tradeId) act.tradeId = meta.prefix + '-' + String(tf).toUpperCase() + '-' + dirBS + '-' + (act.at || Date.now());
      if (act.sheetSentState === resultLabel) return;
      if (act.sheetSentState === 'TP2' || act.sheetSentState === 'SL') return;
      if (act.sheetSentState === 'TP1' && resultLabel === 'ACTIVE') return;

      act.sheetSentState = resultLabel;
      _recordSbJournalTrade(act.tradeId, meta.name, String(tf).toUpperCase(), dirBS, act.entry, act.sl, act.tp1, act.tp2, resultLabel);

      if (!_isSbAutoSheetOn()) return;
      const webhookUrl = _getSbSheetUrl();
      if (!webhookUrl && !window.__sbServerSheetConfigured) return;

      fetch('/api/sheets/silver-bullet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tradeId: act.tradeId,
          strategy: meta.name,
          symbol: typeof currentSymbol !== 'undefined' ? currentSymbol : 'XAUUSD',
          timeframe: String(tf).toUpperCase(),
          session: sbWin.name,
          direction: dirBS,
          orderType: act.orderType || e.orderType,
          entry: act.entry,
          stopLoss: act.sl,
          tp1: act.tp1,
          tp2: act.tp2,
          risk: e.risk,
          confidence: Math.round(e.conf || 0),
          result: resultLabel,
          exitPrice: resultLabel !== 'ACTIVE' ? exitPx : '',
          reason: e.reason || '',
          source: 'Web Indecator (Auto)',
          webhookUrl,
          auto: true,
        }),
      }).catch(() => {});
    }

    function _pushStrategyActiveToTelegram(rowKey, stratName, tf, d, e, act) {
      if (!act || !d || !e || e.dir === 'NO_TRADE') return;
      // Push to Telegram ONLY for Silver Bullet and TBS when activated!
      const rk = String(rowKey || '');
      if (!rk.startsWith('silverbullet_') && !rk.startsWith('tbs_')) return;
      if (!['15m', '1h', '4h'].includes(String(tf || '').toLowerCase())) return;
      if (Number(e.conf || 0) < 96) return;

      const pushKey = rowKey + '_' + act.dir;
      const last = window.__stratTgPushed[pushKey] || 0;
      if (Date.now() - last < 30 * 60 * 1000) return;
      window.__stratTgPushed[pushKey] = Date.now();
      fetch('/api/telegram/strategy-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strategy: stratName,
          symbol: typeof currentSymbol !== 'undefined' ? currentSymbol : 'XAUUSD',
          timeframe: tf,
          direction: act.dir,
          orderType: act.orderType || e.orderType,
          entry: act.entry,
          stopLoss: act.sl,
          tp1: act.tp1,
          tp2: act.tp2,
          confidence: Math.min(98, Math.round(e.conf || 96)),
          confirmed100: true,
          reason: e.reason,
        }),
      }).catch(() => {});
    }

    function _resolveStrategyActivation(rowKey, d, e, stratName, tf) {
      if (!e || e.dir === 'NO_TRADE') {
        return { state: 'NO_TRADE', pnl: 0, waitDist: 0, entry: 0, sl: 0, tp1: 0, tp2: 0, orderType: (e && e.orderType) || 'NO TRADE' };
      }
      const px = e.px;
      const prev = window.__stratActiveMap[rowKey];
      const isMarket = (e.orderType || '').includes('MARKET');
      const touched = Math.abs(px - e.entry) <= 0.45;
      const backendAct = !!(d && d.entryTiming && d.entryTiming.lifecycle && d.entryTiming.lifecycle.isActivated && d.direction === e.dir && Math.abs(px - e.entry) <= 1.50);

      let act = prev;
      if (act && act.dir !== e.dir) {
        delete window.__stratActiveMap[rowKey];
        act = null;
      }
      if (!act && (isMarket || touched || backendAct)) {
        const filledTag = isMarket ? e.orderType : (e.dir === 'LONG' ? 'BUY FILLED (LIMIT)' : 'SELL FILLED (LIMIT)');
        const meta = _sheetStrategyFromRowKey(rowKey);
        const tid = meta.prefix + '-' + String(tf || '15M').toUpperCase() + '-' + (e.dir === 'LONG' ? 'BUY' : 'SELL') + '-' + Date.now();
        act = { tradeId: tid, dir: e.dir, entry: e.entry, sl: e.sl, tp1: e.tp1, tp2: e.tp2, orderType: filledTag, at: Date.now(), sheetSentState: null };
        window.__stratActiveMap[rowKey] = act;
        if (stratName && tf) _pushStrategyActiveToTelegram(rowKey, stratName, tf, d, e, act);
        if (_isSheetTrackedRowKey(rowKey) && tf) _syncSilverBulletLifecycleToSheet(rowKey, tf, e, act, 'ACTIVE', px);
      }

      if (!act) {
        return { state: 'WAITING', pnl: 0, waitDist: Math.abs(e.entry - px), entry: e.entry, sl: e.sl, tp1: e.tp1, tp2: e.tp2, orderType: e.orderType };
      }

      const pnl = act.dir === 'LONG' ? (px - act.entry) : (act.entry - px);
      const hitSl = (act.dir === 'LONG' && px <= act.sl) || (act.dir === 'SHORT' && px >= act.sl);
      const hitTp2 = (act.dir === 'LONG' && px >= act.tp2) || (act.dir === 'SHORT' && px <= act.tp2);
      const hitTp1 = (act.dir === 'LONG' && px >= act.tp1) || (act.dir === 'SHORT' && px <= act.tp1);
      let state = 'ACTIVE';
      if (hitTp2) state = 'TP2_HIT';
      else if (hitSl) state = 'SL_HIT';
      else if (hitTp1) state = 'TP1_HIT';

      if (_isSheetTrackedRowKey(rowKey) && tf && (state === 'TP1_HIT' || state === 'TP2_HIT' || state === 'SL_HIT')) {
        const resLbl = state === 'TP2_HIT' ? 'TP2' : (state === 'TP1_HIT' ? 'TP1' : 'SL');
        _syncSilverBulletLifecycleToSheet(rowKey, tf, e, act, resLbl, px);
      }

      return { state, pnl, waitDist: 0, entry: act.entry, sl: act.sl, tp1: act.tp1, tp2: act.tp2, orderType: act.orderType || e.orderType };
    }

    window.__sheetLogFilter = 'ALL';
    window.__sheetLogData = null;

    function setSheetLogFilter(f) {
      window.__sheetLogFilter = f;
      if (window.__sheetLogData) renderSheetLogTab(window.__sheetLogData);
    }

    async function fetchLiveSheetLog(forceRefresh) {
      const el = document.getElementById('tabSheetLogContainer');
      try {
        const wh = _getSbSheetUrl();
        const qs = '?refresh=' + (forceRefresh ? '1' : '0') + '&_t=' + Date.now() + (wh ? '&webhookUrl=' + encodeURIComponent(wh) : '');
        const resp = await fetch('/api/sheets/live' + qs, { cache: 'no-store' });
        const data = await resp.json();
        if (data && data.ok) {
          window.__sheetLogData = data;
          renderSheetLogTab(data);
          // Update Sheet Log tab badge with live Win Rate
          const btn = document.getElementById('btnViewSheetLog');
          if (btn && data.summary) {
            const s = data.summary;
            btn.innerHTML = '📊 Sheet Log <span class="ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-black ' + (s.winRate >= 60 ? 'bg-emerald-500 text-slate-950' : 'bg-amber-400 text-slate-950') + '">' + s.winRate.toFixed(0) + '%</span>';
          }
        } else if (el) {
          el.innerHTML = '<div class="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300 mono">Failed to load Google Sheet: ' + ((data && data.error) || 'Unknown error') + '</div>';
        }
      } catch (err) {
        if (el) el.innerHTML = '<div class="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300 mono">Network error loading Google Sheet live data.</div>';
      }
    }

    function renderSheetLogTab(data) {
      const el = document.getElementById('tabSheetLogContainer');
      if (!el || !data) return;
      const s = data.summary || { total: 0, active: 0, closed: 0, tp1: 0, tp2: 0, wins: 0, sl: 0, winRate: 0, netR: 0 };
      const filter = window.__sheetLogFilter || 'ALL';
      const allTrades = Array.isArray(data.trades) ? data.trades : [];
      const trades = allTrades.filter((t) => {
        if (filter === 'ALL') return true;
        if (filter === 'SB') return t.strategy === 'Silver Bullet';
        if (filter === 'TBS') return t.strategy === 'TBS';
        if (filter === 'ACTIVE') return t.result === 'ACTIVE' || t.result === 'BE(SET)';
        if (filter === 'WIN') return t.result === 'TP1' || t.result === 'TP2';
        if (filter === 'SL') return t.result === 'SL';
        return true;
      });

      const pill = (key, label) => {
        const on = filter === key;
        return '<button onclick="setSheetLogFilter(\\'' + key + '\\')" class="px-2.5 py-1 rounded-md text-[10px] font-black mono border transition ' + (on ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-slate-500') + '">' + label + '</button>';
      };

      const stratRows = (data.byStrategy || []).map((b) => {
        const icon = b.name === 'TBS' ? '📐 TBS' : '🔫 Silver Bullet';
        return '<tr class="border-t border-slate-800/80 text-xs mono">'
          + '<td class="px-3 py-2 font-black text-slate-100">' + icon + '</td>'
          + '<td class="px-2 py-2 text-center text-slate-300">' + b.total + '</td>'
          + '<td class="px-2 py-2 text-center text-cyan-300 font-bold">' + b.active + '</td>'
          + '<td class="px-2 py-2 text-center text-emerald-300 font-bold">' + b.tp1 + '</td>'
          + '<td class="px-2 py-2 text-center text-emerald-400 font-black">' + b.tp2 + '</td>'
          + '<td class="px-2 py-2 text-center text-rose-400 font-bold">' + b.sl + '</td>'
          + '<td class="px-3 py-2 text-right font-black ' + (b.winRate >= 60 ? 'text-emerald-300' : 'text-amber-300') + '">' + b.winRate.toFixed(1) + '%</td>'
          + '<td class="px-3 py-2 text-right font-black ' + (b.netR >= 0 ? 'text-emerald-300' : 'text-rose-400') + '">' + (b.netR >= 0 ? '+' : '') + b.netR + 'R</td>'
          + '</tr>';
      }).join('');

      const tfRows = (data.byTimeframe || []).map((b) => {
        return '<tr class="border-t border-slate-800/80 text-xs mono">'
          + '<td class="px-3 py-2 font-black text-amber-300">' + b.tf + '</td>'
          + '<td class="px-2 py-2 text-center text-slate-300">' + b.total + '</td>'
          + '<td class="px-2 py-2 text-center text-cyan-300 font-bold">' + b.active + '</td>'
          + '<td class="px-2 py-2 text-center text-emerald-300 font-bold">' + b.tp1 + '</td>'
          + '<td class="px-2 py-2 text-center text-emerald-400 font-black">' + b.tp2 + '</td>'
          + '<td class="px-2 py-2 text-center text-rose-400 font-bold">' + b.sl + '</td>'
          + '<td class="px-3 py-2 text-right font-black ' + (b.winRate >= 60 ? 'text-emerald-300' : 'text-amber-300') + '">' + b.winRate.toFixed(1) + '%</td>'
          + '</tr>';
      }).join('');

      const tradeRows = trades.length === 0
        ? '<tr><td colspan="12" class="px-4 py-6 text-center text-xs text-slate-400 mono">No matching trades in Google Sheet yet.</td></tr>'
        : trades.map((t) => {
            const isBuy = String(t.direction || '').toUpperCase() === 'BUY';
            const dirBadge = isBuy
              ? '<span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black text-[10px]">🟢 BUY</span>'
              : '<span class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black text-[10px]">🔴 SELL</span>';
            const stratBadge = t.strategy === 'TBS'
              ? '<span class="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-black text-[10px]">📐 TBS</span>'
              : '<span class="px-2 py-0.5 rounded bg-slate-200/15 text-slate-100 border border-slate-400/30 font-black text-[10px]">🔫 SB</span>';
            let resBadge = '<span class="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 font-black text-[10px]">⚡ ACTIVE</span>';
            if (t.result === 'TP2') resBadge = '<span class="px-2 py-0.5 rounded bg-emerald-500/30 text-emerald-200 border border-emerald-400/60 font-black text-[10px]">🚀 TP2 (+3R)</span>';
            else if (t.result === 'TP1') resBadge = '<span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black text-[10px]">🎯 TP1 (+2R)</span>';
            else if (t.result === 'BE(SET)') resBadge = '<span class="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 font-black text-[10px]">🛡️ BE(SET)</span>';
            else if (t.result === 'BE(HIT)') resBadge = '<span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/50 font-black text-[10px]">⚖️ BE(HIT) 0R</span>';
            else if (t.result === 'SL') resBadge = '<span class="px-2 py-0.5 rounded bg-rose-500/25 text-rose-300 border border-rose-500/50 font-black text-[10px]">🛑 SL (-1R)</span>';

            const pnlCell = (t.result === 'ACTIVE' || t.result === 'BE(SET)') && t.floatPnl != null
              ? '<span class="font-black ' + (t.floatPnl >= 0 ? 'text-emerald-300' : 'text-rose-400') + '">' + (t.floatPnl >= 0 ? '+' : '') + '$' + Number(t.floatPnl).toFixed(2) + '</span>'
              : (t.exitPrice ? '<span class="text-slate-300">$' + Number(t.exitPrice).toFixed(2) + '</span>' : '<span class="text-slate-500">--</span>');

            const rCell = t.resultR != null
              ? '<span class="font-black ' + (t.resultR > 0 ? 'text-emerald-300' : 'text-rose-400') + '">' + (t.resultR > 0 ? '+' : '') + t.resultR + 'R</span>'
              : '<span class="text-cyan-300">LIVE</span>';

            return '<tr class="border-t border-slate-800/70 hover:bg-slate-900/60 text-[11px] mono">'
              + '<td class="px-2.5 py-2">' + stratBadge + '</td>'
              + '<td class="px-2 py-2 font-black text-amber-300">' + t.timeframe + '</td>'
              + '<td class="px-2 py-2">' + dirBadge + '</td>'
              + '<td class="px-2 py-2">' + resBadge + '</td>'
              + '<td class="px-2 py-2 text-right font-bold text-slate-100">$' + Number(t.entry || 0).toFixed(2) + '</td>'
              + '<td class="px-2 py-2 text-right text-rose-300">$' + Number(t.sl || 0).toFixed(2) + '</td>'
              + '<td class="px-2 py-2 text-right text-emerald-300">$' + Number(t.tp1 || 0).toFixed(2) + '</td>'
              + '<td class="px-2 py-2 text-right text-emerald-400 font-bold">$' + Number(t.tp2 || 0).toFixed(2) + '</td>'
              + '<td class="px-2 py-2 text-right">' + pnlCell + '</td>'
              + '<td class="px-2 py-2 text-right">' + rCell + '</td>'
              + '<td class="px-2 py-2 text-slate-400 text-[10px]">' + (t.activatedAt || '--') + '</td>'
              + '<td class="px-2 py-2 text-slate-400 text-[10px]">' + (t.closedAt || '--') + '</td>'
              + '</tr>';
          }).join('');

      const mobileCards = trades.length === 0
        ? '<div class="p-4 text-center text-xs text-slate-400 mono rounded-xl bg-slate-950/80 border border-slate-800">No matching trades in Google Sheet yet.</div>'
        : trades.map((t) => {
            const isBuy = String(t.direction || '').toUpperCase() === 'BUY';
            const dirBadge = isBuy
              ? '<span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black text-[10px]">🟢 BUY</span>'
              : '<span class="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black text-[10px]">🔴 SELL</span>';
            const stratBadge = t.strategy === 'TBS'
              ? '<span class="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-black text-[10px]">📐 TBS</span>'
              : '<span class="px-1.5 py-0.5 rounded bg-slate-200/15 text-slate-100 border border-slate-400/30 font-black text-[10px]">🔫 SB</span>';
            let resBadge = '<span class="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 font-black text-[10px]">⚡ ACTIVE</span>';
            if (t.result === 'TP2') resBadge = '<span class="px-2 py-0.5 rounded bg-emerald-500/30 text-emerald-200 border border-emerald-400/60 font-black text-[10px]">🚀 TP2 (+3R)</span>';
            else if (t.result === 'TP1') resBadge = '<span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black text-[10px]">🎯 TP1 (+2R)</span>';
            else if (t.result === 'BE(SET)') resBadge = '<span class="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 font-black text-[10px]">🛡️ BE(SET)</span>';
            else if (t.result === 'BE(HIT)') resBadge = '<span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/50 font-black text-[10px]">⚖️ BE(HIT) 0R</span>';
            else if (t.result === 'SL') resBadge = '<span class="px-2 py-0.5 rounded bg-rose-500/25 text-rose-300 border border-rose-500/50 font-black text-[10px]">🛑 SL (-1R)</span>';

            const pnlStr = (t.result === 'ACTIVE' || t.result === 'BE(SET)') && t.floatPnl != null
              ? '<span class="font-black ' + (t.floatPnl >= 0 ? 'text-emerald-300' : 'text-rose-400') + '">' + (t.floatPnl >= 0 ? '+' : '') + '$' + Number(t.floatPnl).toFixed(2) + '</span>'
              : (t.exitPrice ? '<span class="text-slate-300">Exit $' + Number(t.exitPrice).toFixed(2) + '</span>' : '');

            const rDist = Number(t.risk || Math.abs(Number(t.entry || 0) - Number(t.sl || 0)));
            const lotBadge = (t.result === 'ACTIVE' || t.result === 'BE(SET)')
              ? '<div class="px-2 py-1 rounded bg-amber-400/10 border border-amber-400/30 text-[10px] font-black text-amber-200">⚖️ Rec. Lot: 0.10L (Fixed) • SL -$' + (rDist * 10).toFixed(2) + ' / TP2 +$' + (rDist * 30).toFixed(2) + '</div>'
              : '';

            return '<div class="p-3 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-2 mono">'
              + '<div class="flex items-center justify-between gap-1.5">'
              + '<div class="flex items-center gap-1.5">' + stratBadge + '<span class="text-xs font-black text-amber-300">' + t.timeframe + '</span>' + dirBadge + '</div>'
              + resBadge + '</div>'
              + '<div class="grid grid-cols-2 gap-1.5 text-[11px]">'
              + '<div class="p-1.5 rounded bg-slate-900/90 flex justify-between"><span class="text-slate-400">Entry</span><span class="font-black text-white">$' + Number(t.entry || 0).toFixed(2) + '</span></div>'
              + '<div class="p-1.5 rounded bg-slate-900/90 flex justify-between"><span class="text-slate-400">SL</span><span class="font-bold text-rose-300">$' + Number(t.sl || 0).toFixed(2) + '</span></div>'
              + '<div class="p-1.5 rounded bg-slate-900/90 flex justify-between"><span class="text-slate-400">TP1</span><span class="font-bold text-emerald-300">$' + Number(t.tp1 || 0).toFixed(2) + '</span></div>'
              + '<div class="p-1.5 rounded bg-slate-900/90 flex justify-between"><span class="text-slate-400">TP2</span><span class="font-black text-emerald-400">$' + Number(t.tp2 || 0).toFixed(2) + '</span></div>'
              + '</div>'
              + lotBadge
              + '<div class="flex items-center justify-between text-[10px] text-slate-400 pt-0.5 border-t border-slate-800/60">'
              + '<span>' + (t.activatedAt || '--') + '</span>' + pnlStr + '</div></div>';
          }).join('');

      el.innerHTML = ''
        + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
        + '<div class="flex items-center gap-2 flex-wrap">'
        + '<span class="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black text-[10px] mono uppercase">📊 LIVE GOOGLE SHEET JOURNAL</span>'
        + '<span class="text-[10px] text-slate-400 mono">Spot: <b class="text-amber-300">$' + Number(data.spotPrice || 0).toFixed(2) + '</b> • Updated: ' + (data.updatedAt || '--') + ' UTC+7</span>'
        + '</div>'
        + '<div class="flex items-center gap-1.5 flex-wrap">'
        + '<button onclick="fetchLiveSheetLog(true)" class="px-2.5 py-1 rounded text-[10px] font-black mono bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition">🔄 Refresh</button>'
        + '<a href="' + (data.sheetUrl || '#') + '" target="_blank" rel="noopener" class="px-2.5 py-1 rounded text-[10px] font-black mono bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition">Open Google Sheet ↗</a>'
        + '</div></div>'

        + '<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">'
        + '<div class="p-2.5 sm:p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40"><div class="text-[10px] text-emerald-300/80 mono font-bold uppercase">Win Rate</div><div class="text-xl sm:text-2xl font-black mono text-emerald-300 mt-0.5">' + s.winRate.toFixed(1) + '%</div><div class="text-[10px] text-slate-400 mono">' + s.wins + 'W / ' + s.sl + 'L (' + s.closed + ' closed)</div></div>'
        + '<div class="p-2.5 sm:p-3 rounded-xl bg-blue-950/40 border border-blue-500/40"><div class="text-[10px] text-blue-300/80 mono font-bold uppercase">Total Net R</div><div class="text-xl sm:text-2xl font-black mono ' + (s.netR >= 0 ? 'text-emerald-300' : 'text-rose-400') + ' mt-0.5">' + (s.netR >= 0 ? '+' : '') + s.netR + 'R</div><div class="text-[10px] text-slate-400 mono">TP1 +2R • TP2 +3R • SL -1R</div></div>'
        + '<div class="p-2.5 sm:p-3 rounded-xl bg-slate-900/80 border border-slate-800"><div class="text-[10px] text-slate-400 mono font-bold uppercase">Total Trades</div><div class="text-xl sm:text-2xl font-black mono text-white mt-0.5">' + s.total + '</div><div class="text-[10px] text-slate-400 mono">Silver Bullet + TBS</div></div>'
        + '<div class="p-2.5 sm:p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30"><div class="text-[10px] text-cyan-300/80 mono font-bold uppercase">Active Now</div><div class="text-xl sm:text-2xl font-black mono text-cyan-300 mt-0.5">' + s.active + '</div><div class="text-[10px] text-slate-400 mono">Real-time 15s check</div></div>'
        + '<div class="p-2.5 sm:p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/30"><div class="text-[10px] text-emerald-300/80 mono font-bold uppercase">TP1 / TP2 Wins</div><div class="text-xl sm:text-2xl font-black mono text-emerald-400 mt-0.5">' + s.tp1 + ' / ' + s.tp2 + '</div><div class="text-[10px] text-slate-400 mono">' + s.wins + ' Total Wins</div></div>'
        + '<div class="p-2.5 sm:p-3 rounded-xl bg-rose-950/25 border border-rose-500/30"><div class="text-[10px] text-rose-300/80 mono font-bold uppercase">Stop Loss</div><div class="text-xl sm:text-2xl font-black mono text-rose-400 mt-0.5">' + s.sl + '</div><div class="text-[10px] text-slate-400 mono">-1R per SL</div></div>'
        + '</div>'

        + '<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">'
        + '<div class="rounded-xl bg-slate-950/70 border border-slate-800 overflow-x-auto"><div class="px-3 py-2 text-[10px] font-black mono uppercase text-slate-300 bg-slate-900/90 border-b border-slate-800">Strategy Breakdown</div><table class="w-full text-left"><thead><tr class="text-[10px] text-slate-400 mono bg-slate-900/40"><th class="px-3 py-1.5">Strategy</th><th class="px-2 py-1.5 text-center">Tot</th><th class="px-2 py-1.5 text-center">Act</th><th class="px-2 py-1.5 text-center">TP1</th><th class="px-2 py-1.5 text-center">TP2</th><th class="px-2 py-1.5 text-center">SL</th><th class="px-3 py-1.5 text-right">WR</th><th class="px-3 py-1.5 text-right">Net R</th></tr></thead><tbody>' + stratRows + '</tbody></table></div>'
        + '<div class="rounded-xl bg-slate-950/70 border border-slate-800 overflow-x-auto"><div class="px-3 py-2 text-[10px] font-black mono uppercase text-slate-300 bg-slate-900/90 border-b border-slate-800">Timeframe Breakdown</div><table class="w-full text-left"><thead><tr class="text-[10px] text-slate-400 mono bg-slate-900/40"><th class="px-3 py-1.5">TF</th><th class="px-2 py-1.5 text-center">Tot</th><th class="px-2 py-1.5 text-center">Act</th><th class="px-2 py-1.5 text-center">TP1</th><th class="px-2 py-1.5 text-center">TP2</th><th class="px-2 py-1.5 text-center">SL</th><th class="px-3 py-1.5 text-right">WR</th></tr></thead><tbody>' + tfRows + '</tbody></table></div>'
        + '</div>'

        + '<div class="flex items-center gap-1.5 flex-nowrap overflow-x-auto scrollbar-none pb-0.5 sm:flex-wrap">'
        + pill('ALL', 'ALL (' + allTrades.length + ')')
        + pill('SB', '🔫 Silver Bullet')
        + pill('TBS', '📐 TBS')
        + pill('ACTIVE', '⚡ ACTIVE (' + s.active + ')')
        + pill('WIN', '🚀 TP1/TP2 (' + s.wins + ')')
        + pill('SL', '🛑 SL (' + s.sl + ')')
        + '</div>'

        + '<div class="sm:hidden space-y-2">' + mobileCards + '</div>'

        + '<div class="hidden sm:block rounded-xl bg-slate-950/80 border border-slate-800 overflow-x-auto">'
        + '<table class="w-full text-left"><thead><tr class="text-[10px] text-slate-400 mono uppercase bg-slate-900/90">'
        + '<th class="px-2.5 py-2">Strat</th><th class="px-2 py-2">TF</th><th class="px-2 py-2">Dir</th><th class="px-2 py-2">Result</th>'
        + '<th class="px-2 py-2 text-right">Entry</th><th class="px-2 py-2 text-right">SL</th><th class="px-2 py-2 text-right">TP1</th><th class="px-2 py-2 text-right">TP2</th>'
        + '<th class="px-2 py-2 text-right">Exit / Live</th><th class="px-2 py-2 text-right">R</th><th class="px-2 py-2">Activated</th><th class="px-2 py-2">Closed</th>'
        + '</tr></thead><tbody>' + tradeRows + '</tbody></table></div>';
    }

    // Auto-refresh Google Sheet Live UI every 5s with cache-busting (works on Vercel & local!)
    // + Live 1s floating P&L re-render from latest chart spot price
    setTimeout(() => { fetchLiveSheetLog(true); }, 1200);
    setInterval(() => { if (mtfViewMode === 'sheetlog') fetchLiveSheetLog(true); }, 5000);
    setInterval(() => {
      if (mtfViewMode !== 'sheetlog' || !window.__sheetLogData || !Array.isArray(window.__sheetLogData.trades)) return;
      const livePx = Number((window.__lastMtfPayload && window.__lastMtfPayload.spotQuote && (window.__lastMtfPayload.spotQuote.bid || window.__lastMtfPayload.spotQuote.price)) || (typeof currentLivePrice !== 'undefined' ? currentLivePrice : 0) || 0);
      if (!livePx || livePx === window.__sheetLogData.spotPrice) return;
      window.__sheetLogData.spotPrice = livePx;
      window.__sheetLogData.trades.forEach((t) => {
        if ((t.result === 'ACTIVE' || t.result === 'BE(SET)') && t.entry) {
          t.floatPnl = Math.round(((String(t.direction).toUpperCase() === 'BUY' ? (livePx - t.entry) : (t.entry - livePx)) * 100)) / 100;
        }
      });
      renderSheetLogTab(window.__sheetLogData);
    }, 1000);

    window.__activatedFilter = 'ALL';

    function setActivatedStratFilter(f) {
      window.__activatedFilter = f;
      if (window.__lastMtfPayload) renderActivatedTab(window.__lastMtfPayload);
    }

    function renderActivatedTab(mtf) {
      const el = document.getElementById('tabActivatedContainer');
      if (!el || !mtf || !mtf.timeframes) return;
      const order = ['15m', '1h', '4h'];
      const defs = [
        ['ict', '🎯 ICT', 'bg-amber-400/15 text-amber-300 border-amber-400/35'],
        ['snr', '🧱 SNR', 'bg-rose-400/15 text-rose-300 border-rose-400/35'],
        ['tbs', '📐 TBS', 'bg-cyan-400/15 text-cyan-300 border-cyan-400/35'],
        ['silverbullet', '🔫 Silver Bullet', 'bg-slate-200/15 text-slate-200 border-slate-400/40'],
        ['smc', '🏛️ SMC', 'bg-sky-400/15 text-sky-300 border-sky-400/35'],
        ['orderflow', '🌊 Order Flow', 'bg-emerald-400/15 text-emerald-300 border-emerald-400/35'],
        ['heatmap', '🔥 Heatmap', 'bg-orange-400/15 text-orange-300 border-orange-400/35'],
        ['priceaction', '📈 Price Action', 'bg-purple-400/15 text-purple-300 border-purple-400/35'],
      ];

      const activeItems = [];
      defs.forEach(([key, label, badgeCls]) => {
        order.forEach((tf) => {
          const d = mtf.timeframes[tf];
          const e = _computeStrategyEntry(key, tf, d);
          if (!e) return;
          const rowKey = key + '_' + tf;
          const st = _resolveStrategyActivation(rowKey, d, e, label, tf);
          if (st.state === 'ACTIVE' || st.state === 'TP1_HIT' || st.state === 'TP2_HIT') {
            window.__stratEntries[rowKey] = { strat: label, tf, dir: e.dir, orderType: e.orderType, entry: st.entry, sl: st.sl, tp1: st.tp1, tp2: st.tp2, reason: e.reason };
            activeItems.push({ key, label, badgeCls, tf, rowKey, e, st });
          }
        });
      });

      const actBtn = document.getElementById('btnViewActivated');
      if (actBtn) {
        actBtn.innerHTML = '⚡ Activated' + (activeItems.length > 0 ? ' <span class="ml-1 px-1.5 py-0.2 rounded-full bg-emerald-400 text-slate-950 font-black text-[9px] mono">' + activeItems.length + '</span>' : '');
      }

      const curFilter = window.__activatedFilter || 'ALL';
      const filtered = curFilter === 'ALL' ? activeItems : activeItems.filter((x) => x.key === curFilter);
      const totalPnl = filtered.reduce((acc, x) => acc + Number(x.st.pnl || 0), 0);

      const filterPills = [['ALL', 'ALL (' + activeItems.length + ')'], ...defs.map(([k, l]) => [k, l])].map(([k, l]) => {
        const isAct = curFilter === k;
        return '<button onclick="setActivatedStratFilter(\\'' + k + '\\')" class="px-2 py-1 rounded text-[10px] font-black mono transition ' + (isAct ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white') + '">' + l + '</button>';
      }).join('');

      const rowsHtml = filtered.length === 0
        ? '<tr><td colspan="9" class="py-6 text-center text-slate-400 mono text-xs">⏳ No entries have activated yet for this filter. Waiting for live price to touch a strategy entry level...</td></tr>'
        : filtered.map((item) => {
            const { label, badgeCls, tf, rowKey, e, st } = item;
            const isLong = e.dir === 'LONG';
            const pCls = st.pnl >= 0 ? 'text-emerald-300' : 'text-rose-300';
            const stBadge = st.state === 'TP2_HIT'
              ? '<span class="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 font-black text-[9px]">🚀 TP2 HIT</span>'
              : (st.state === 'TP1_HIT'
                ? '<span class="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[9px]">🎯 TP1 (+$' + Math.abs(st.pnl).toFixed(2) + ')</span>'
                : '<div class="flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span><span class="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black text-[9px]">⚡ ACTIVE</span><span class="font-black text-[10px] ' + pCls + '">' + (st.pnl >= 0 ? '+$' : '-$') + Math.abs(st.pnl).toFixed(2) + '</span></div>');

            return '<tr onclick="switchTimeframe(\\'' + tf + '\\')" class="cursor-pointer bg-emerald-500/5 hover:bg-emerald-500/10 border-l-2 border-l-emerald-400 transition">'
              + '<td class="py-2 px-2.5"><span class="px-1.5 py-0.5 rounded border text-[10px] font-black ' + badgeCls + '">' + label + '</span></td>'
              + '<td class="py-2 px-2.5 font-black text-white">' + tf.toUpperCase() + '</td>'
              + '<td class="py-2 px-2.5">' + stBadge + '</td>'
              + '<td class="py-2 px-2.5"><span class="px-1.5 py-0.5 rounded font-black text-[10px] ' + (isLong ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35' : 'bg-rose-500/20 text-rose-300 border border-rose-500/35') + '">' + (isLong ? '🟢 BUY' : '🔴 SELL') + '</span> <span class="text-[10px] text-slate-300 ml-1">' + (st.orderType || e.orderType) + '</span></td>'
              + '<td class="py-2 px-2.5 font-black text-amber-300">' + _fmtPx(st.entry) + '</td>'
              + '<td class="py-2 px-2.5 font-bold text-rose-300">' + _fmtPx(st.sl) + '</td>'
              + '<td class="py-2 px-2.5 font-bold text-emerald-300">' + _fmtPx(st.tp1) + '</td>'
              + '<td class="py-2 px-2.5 font-bold text-sky-300">' + _fmtPx(st.tp2) + '</td>'
              + '<td class="py-2 px-2.5 text-right"><button onclick="event.stopPropagation(); copyStrategyEntry(\\'' + rowKey + '\\')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white text-[10px] font-black transition">📋 Copy</button></td>'
              + '</tr>';
          }).join('');

      el.innerHTML = ''
        + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
        + '<div class="flex items-center gap-2 flex-wrap">'
        + '<span class="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[10px] mono uppercase">⚡ ALL ACTIVATED ENTRIES</span>'
        + '<span class="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black mono">' + filtered.length + ' ACTIVE</span>'
        + '<span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-black mono ' + (totalPnl >= 0 ? 'text-emerald-300' : 'text-rose-300') + '">NET: ' + (totalPnl >= 0 ? '+$' : '-$') + Math.abs(totalPnl).toFixed(2) + '</span>'
        + '</div>'
        + '<div class="flex items-center gap-1 flex-wrap">' + filterPills + '</div>'
        + '</div>'
        + '<div class="rounded-xl border border-slate-800 bg-slate-950/90 overflow-x-auto">'
        + '<table class="w-full text-left border-collapse text-xs mono min-w-[820px]">'
        + '<thead><tr class="border-b border-slate-800 text-[10px] uppercase text-slate-400 bg-slate-950/80">'
        + '<th class="py-2 px-2.5">Strategy</th><th class="py-2 px-2.5">TF</th><th class="py-2 px-2.5 text-emerald-300">⚡ Status / P&amp;L</th><th class="py-2 px-2.5">Signal &amp; Type</th><th class="py-2 px-2.5 text-amber-300">📍 Entry</th><th class="py-2 px-2.5 text-rose-300">🛑 SL</th><th class="py-2 px-2.5 text-emerald-300">🎯 TP1 (1:2)</th><th class="py-2 px-2.5 text-sky-300">🚀 TP2 (1:3)</th><th class="py-2 px-2.5 text-right">Copy</th>'
        + '</tr></thead><tbody class="divide-y divide-slate-800/70">' + rowsHtml + '</tbody></table></div>';
    }

    function _updateStrategyTabBadges(mtf) {
      if (!mtf || !mtf.timeframes) return;
      const order = ['15m', '1h', '4h'];
      const defs = [
        ['ict', 'btnViewIct', '🎯 ICT'],
        ['snr', 'btnViewSnr', '🧱 SNR'],
        ['tbs', 'btnViewTbs', '📐 TBS'],
        ['silverbullet', 'btnViewSilverbullet', '🔫 Silver Bullet'],
        ['smc', 'btnViewSmc', '🏛️ SMC'],
        ['orderflow', 'btnViewOrderflow', '🌊 Order Flow'],
        ['heatmap', 'btnViewHeatmap', '🔥 Heatmap'],
        ['priceaction', 'btnViewPriceaction', '📈 Price Action'],
      ];
      defs.forEach(([key, btnId, label]) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        let actCount = 0;
        order.forEach((tf) => {
          const d = mtf.timeframes[tf];
          const e = _computeStrategyEntry(key, tf, d);
          if (!e) return;
          const st = _resolveStrategyActivation(key + '_' + tf, d, e, label, tf);
          if (st.state === 'ACTIVE' || st.state === 'TP1_HIT') actCount++;
        });
        btn.innerHTML = label + (actCount > 0 ? ' <span class="ml-1 px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950 font-black text-[9px] mono">' + actCount + '</span>' : '');
      });
    }

    function _buildStrategyEntryListTable(stratKey, stratName, mtf, activeTf) {
      const order = ['15m', '1h', '4h'];
      let activeCount = 0;
      let waitingCount = 0;

      const rows = order.map((tf) => {
        const d = mtf.timeframes[tf];
        const e = _computeStrategyEntry(stratKey, tf, d);
        if (!e) return '';
        const rowKey = stratKey + '_' + tf;
        const st = _resolveStrategyActivation(rowKey, d, e, stratName, tf);
        if (st.state === 'ACTIVE' || st.state === 'TP1_HIT') activeCount++;
        else if (st.state === 'WAITING') waitingCount++;

        window.__stratEntries[rowKey] = { strat: stratName, tf, dir: e.dir, orderType: e.orderType, entry: st.entry, sl: st.sl, tp1: st.tp1, tp2: st.tp2, reason: e.reason };
        const isLong = e.dir === 'LONG';
        const isAct = tf === activeTf;
        const isLive = st.state === 'ACTIVE' || st.state === 'TP1_HIT';

        let statusHtml = '';
        if (st.state === 'NO_TRADE') {
          statusHtml = '<span class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 font-black text-[9px]">⛔ NO TRADE</span>';
        } else if (st.state === 'ACTIVE') {
          const pCls = st.pnl >= 0 ? 'text-emerald-300' : 'text-rose-300';
          statusHtml = '<div class="flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span><span class="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black text-[9px]">⚡ ACTIVE</span><span class="font-black text-[10px] ' + pCls + '">' + (st.pnl >= 0 ? '+$' : '-$') + Math.abs(st.pnl).toFixed(2) + '</span></div>';
        } else if (st.state === 'TP1_HIT') {
          statusHtml = '<span class="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[9px]">🎯 TP1 HIT (+$' + Math.abs(st.pnl).toFixed(2) + ')</span>';
        } else if (st.state === 'TP2_HIT') {
          statusHtml = '<span class="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 font-black text-[9px]">🚀 TP2 HIT</span>';
        } else if (st.state === 'SL_HIT') {
          statusHtml = '<span class="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-500/40 text-rose-300 font-black text-[9px]">🛑 SL HIT</span>';
        } else {
          statusHtml = '<div class="flex items-center gap-1"><span class="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-black text-[9px]">⏳ WAIT</span><span class="text-[9px] text-slate-400">$' + st.waitDist.toFixed(2) + ' away</span></div>';
        }

        const rowCls = isAct
          ? 'bg-amber-400/10' + (isLive ? ' border-l-2 border-l-emerald-400' : '')
          : (isLive ? 'bg-emerald-500/5 border-l-2 border-l-emerald-400 hover:bg-emerald-500/10' : 'hover:bg-slate-900/80');

        return '<tr onclick="switchTimeframe(\\'' + tf + '\\')" class="cursor-pointer transition ' + rowCls + '">'
          + '<td class="py-2 px-2.5 font-black text-white">' + tf.toUpperCase() + (isAct ? ' <span class="text-[9px] px-1 py-0.5 rounded bg-amber-400 text-slate-950 ml-1">VIEW</span>' : '') + '</td>'
          + '<td class="py-2 px-2.5">' + statusHtml + '</td>'
          + '<td class="py-2 px-2.5"><span class="px-1.5 py-0.5 rounded font-black text-[10px] ' + (isLong ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35' : 'bg-rose-500/20 text-rose-300 border border-rose-500/35') + '">' + (isLong ? '🟢 BUY' : '🔴 SELL') + '</span> <span class="text-[10px] text-slate-300 ml-1">' + e.orderType + '</span></td>'
          + '<td class="py-2 px-2.5 font-black text-amber-300">' + _fmtPx(st.entry) + '</td>'
          + '<td class="py-2 px-2.5 font-bold text-rose-300">' + _fmtPx(st.sl) + '</td>'
          + '<td class="py-2 px-2.5 font-bold text-emerald-300">' + _fmtPx(st.tp1) + '</td>'
          + '<td class="py-2 px-2.5 font-bold text-sky-300">' + _fmtPx(st.tp2) + '</td>'
          + '<td class="py-2 px-2.5 font-black text-white">' + Math.round(e.conf) + '%</td>'
          + '<td class="py-2 px-2.5 text-right"><button onclick="event.stopPropagation(); copyStrategyEntry(\\'' + rowKey + '\\')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white text-[10px] font-black transition">📋 Copy</button></td>'
          + '</tr>';
      }).join('');

      return '<div class="rounded-xl border border-slate-800 bg-slate-950/90 overflow-hidden">'
        + '<div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-800/80 bg-slate-900/60">'
        + '<div class="flex items-center gap-2 flex-wrap">'
        + '<span class="text-[11px] font-black uppercase tracking-wider text-amber-300 mono">📋 ' + stratName + ' — Live Entry List (15M · 1H · 4H)</span>'
        + '<span class="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black mono">⚡ ' + activeCount + ' ACTIVE</span>'
        + '<span class="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-black mono">⏳ ' + waitingCount + ' WAITING</span>'
        + '</div>'
        + '<span class="text-[10px] text-slate-400 mono">Click any row to switch chart</span>'
        + '</div>'
        + '<div class="overflow-x-auto"><table class="w-full text-left border-collapse text-xs mono min-w-[780px]">'
        + '<thead><tr class="border-b border-slate-800 text-[10px] uppercase text-slate-400 bg-slate-950/80">'
        + '<th class="py-2 px-2.5">TF</th><th class="py-2 px-2.5 text-emerald-300">⚡ Activation / P&amp;L</th><th class="py-2 px-2.5">Signal &amp; Type</th><th class="py-2 px-2.5 text-amber-300">📍 Entry</th><th class="py-2 px-2.5 text-rose-300">🛑 SL</th><th class="py-2 px-2.5 text-emerald-300">🎯 TP1 (1:2)</th><th class="py-2 px-2.5 text-sky-300">🚀 TP2 (1:3)</th><th class="py-2 px-2.5">Conf</th><th class="py-2 px-2.5 text-right">Copy</th>'
        + '</tr></thead><tbody class="divide-y divide-slate-800/70">' + rows + '</tbody></table></div></div>';
    }

    function _fmtPx(v) {
      return (v != null && isFinite(Number(v)) && Number(v) > 0) ? ('$' + Number(v).toFixed(2)) : '--';
    }

    function _buildTfPillsHtml(activeTf) {
      const tfs = ['15m', '1h', '4h'];
      return '<div class="flex items-center gap-1 flex-wrap mono text-[11px]">' + tfs.map((t) => {
        const isAct = t === activeTf;
        const cls = isAct
          ? 'px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-black shadow-sm'
          : 'px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold';
        return '<button onclick="switchTimeframe(\\'' + t + '\\')" class="' + cls + '">' + t.toUpperCase() + '</button>';
      }).join('') + '</div>';
    }

    window.__entryTableStrat = 'ALL';
    window.__entryTableTfs = 'HTF';
    window.__entryTableState = 'ALL';

    function setEntryTableFilter(kind, val) {
      if (kind === 'strat') window.__entryTableStrat = val;
      if (kind === 'tf') window.__entryTableTfs = val;
      if (kind === 'state') window.__entryTableState = val;
      if (window.__lastMtfPayload) renderEntryTableTab(window.__lastMtfPayload);
    }

    function renderEntryTableTab(mtf) {
      const el = document.getElementById('tabEntryTableContainer');
      if (!el || !mtf || !mtf.timeframes) return;
      const tfs = window.__entryTableTfs === 'ALL' ? ['15m', '1h', '4h'] : ['15m', '1h', '4h'];
      const defs = [
        ['ict', '🎯 ICT', 'bg-amber-400/15 text-amber-300 border-amber-400/35'],
        ['snr', '🧱 SNR', 'bg-rose-400/15 text-rose-300 border-rose-400/35'],
        ['tbs', '📐 TBS', 'bg-cyan-400/15 text-cyan-300 border-cyan-400/35'],
        ['silverbullet', '🔫 Silver Bullet', 'bg-slate-200/15 text-slate-200 border-slate-400/40'],
        ['smc', '🏛️ SMC', 'bg-sky-400/15 text-sky-300 border-sky-400/35'],
        ['orderflow', '🌊 Order Flow', 'bg-emerald-400/15 text-emerald-300 border-emerald-400/35'],
        ['heatmap', '🔥 Heatmap', 'bg-orange-400/15 text-orange-300 border-orange-400/35'],
        ['priceaction', '📈 Price Action', 'bg-purple-400/15 text-purple-300 border-purple-400/35'],
      ];

      const items = [];
      defs.forEach(([key, label, badgeCls]) => {
        if (window.__entryTableStrat !== 'ALL' && window.__entryTableStrat !== key) return;
        tfs.forEach((tf) => {
          const d = mtf.timeframes[tf];
          const e = _computeStrategyEntry(key, tf, d);
          if (!e) return;
          const rowKey = key + '_' + tf;
          const st = _resolveStrategyActivation(rowKey, d, e, label, tf);
          const isAct = st.state === 'ACTIVE' || st.state === 'TP1_HIT' || st.state === 'TP2_HIT';
          if (window.__entryTableState === 'ACTIVE' && !isAct) return;
          if (window.__entryTableState === 'WAIT' && st.state !== 'WAITING') return;
          window.__stratEntries[rowKey] = { strat: label, tf, dir: e.dir, orderType: st.orderType || e.orderType, entry: st.entry, sl: st.sl, tp1: st.tp1, tp2: st.tp2, reason: e.reason };
          items.push({ key, label, badgeCls, tf, rowKey, e, st, isAct });
        });
      });

      const stratPills = [['ALL', 'ALL'], ...defs.map(([k, l]) => [k, l])].map(([k, l]) => {
        const act = window.__entryTableStrat === k;
        return '<button onclick="setEntryTableFilter(\\'strat\\',\\'' + k + '\\')" class="px-2 py-1 rounded text-[10px] font-black mono transition ' + (act ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white') + '">' + l + '</button>';
      }).join('');

      const tfPills = [['HTF', '15M · 1H · 4H']].map(([k, l]) => {
        const act = window.__entryTableTfs === k;
        return '<button onclick="setEntryTableFilter(\\'tf\\',\\'' + k + '\\')" class="px-2 py-1 rounded text-[10px] font-black mono transition ' + (act ? 'bg-sky-400 text-slate-950' : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white') + '">' + l + '</button>';
      }).join('');

      const stPills = [['ALL', 'All Status'], ['ACTIVE', '⚡ Active'], ['WAIT', '⏳ Wait']].map(([k, l]) => {
        const act = window.__entryTableState === k;
        return '<button onclick="setEntryTableFilter(\\'state\\',\\'' + k + '\\')" class="px-2 py-1 rounded text-[10px] font-black mono transition ' + (act ? 'bg-emerald-400 text-slate-950' : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white') + '">' + l + '</button>';
      }).join('');

      const rowsHtml = items.length === 0
        ? '<tr><td colspan="10" class="py-6 text-center text-slate-400 mono text-xs">No entries match this filter.</td></tr>'
        : items.map(({ label, badgeCls, tf, rowKey, e, st, isAct }) => {
            const isLong = e.dir === 'LONG';
            const pCls = st.pnl >= 0 ? 'text-emerald-300' : 'text-rose-300';
            let statusHtml = '<div class="flex items-center gap-1"><span class="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-black text-[9px]">⏳ WAIT</span><span class="text-[9px] text-slate-400">$' + st.waitDist.toFixed(2) + '</span></div>';
            if (st.state === 'NO_TRADE') statusHtml = '<span class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 font-black text-[9px]">⛔ NO TRADE</span>';
            else if (st.state === 'ACTIVE') statusHtml = '<div class="flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span><span class="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black text-[9px]">⚡ ACTIVE</span><span class="font-black text-[10px] ' + pCls + '">' + (st.pnl >= 0 ? '+$' : '-$') + Math.abs(st.pnl).toFixed(2) + '</span></div>';
            else if (st.state === 'TP1_HIT') statusHtml = '<span class="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[9px]">🎯 TP1</span>';
            else if (st.state === 'TP2_HIT') statusHtml = '<span class="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 font-black text-[9px]">🚀 TP2</span>';
            else if (st.state === 'SL_HIT') statusHtml = '<span class="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-500/40 text-rose-300 font-black text-[9px]">🛑 SL</span>';

            return '<tr onclick="switchTimeframe(\\'' + tf + '\\')" class="cursor-pointer transition ' + (isAct ? 'bg-emerald-500/5 border-l-2 border-l-emerald-400 hover:bg-emerald-500/10' : 'hover:bg-slate-900/80') + '">'
              + '<td class="py-2 px-2.5"><span class="px-1.5 py-0.5 rounded border text-[10px] font-black ' + badgeCls + '">' + label + '</span></td>'
              + '<td class="py-2 px-2.5 font-black text-white">' + tf.toUpperCase() + '</td>'
              + '<td class="py-2 px-2.5">' + statusHtml + '</td>'
              + '<td class="py-2 px-2.5"><span class="px-1.5 py-0.5 rounded font-black text-[10px] ' + (isLong ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35' : 'bg-rose-500/20 text-rose-300 border border-rose-500/35') + '">' + (isLong ? '🟢 BUY' : '🔴 SELL') + '</span> <span class="text-[10px] text-slate-300 ml-1">' + (st.orderType || e.orderType) + '</span></td>'
              + '<td class="py-2 px-2.5 font-black text-amber-300">' + _fmtPx(st.entry) + '</td>'
              + '<td class="py-2 px-2.5 font-bold text-rose-300">' + _fmtPx(st.sl) + '</td>'
              + '<td class="py-2 px-2.5 font-bold text-emerald-300">' + _fmtPx(st.tp1) + '</td>'
              + '<td class="py-2 px-2.5 font-bold text-sky-300">' + _fmtPx(st.tp2) + '</td>'
              + '<td class="py-2 px-2.5 font-black text-white">' + Math.round(e.conf) + '%</td>'
              + '<td class="py-2 px-2.5 text-right"><button onclick="event.stopPropagation(); copyStrategyEntry(\\'' + rowKey + '\\')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white text-[10px] font-black transition">📋 Copy</button></td>'
              + '</tr>';
          }).join('');

      el.innerHTML = ''
        + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
        + '<div class="flex items-center gap-1.5 flex-wrap">' + stratPills + '</div>'
        + '<div class="flex items-center gap-1.5 flex-wrap">' + tfPills + '<span class="text-slate-700">|</span>' + stPills + '</div>'
        + '</div>'
        + '<div class="rounded-xl border border-slate-800 bg-slate-950/90 overflow-x-auto">'
        + '<table class="w-full text-left border-collapse text-xs mono min-w-[860px]">'
        + '<thead><tr class="border-b border-slate-800 text-[10px] uppercase text-slate-400 bg-slate-950/80">'
        + '<th class="py-2 px-2.5">Strategy</th><th class="py-2 px-2.5">TF</th><th class="py-2 px-2.5 text-emerald-300">⚡ Status / P&amp;L</th><th class="py-2 px-2.5">Signal &amp; Type</th><th class="py-2 px-2.5 text-amber-300">📍 Entry</th><th class="py-2 px-2.5 text-rose-300">🛑 SL</th><th class="py-2 px-2.5 text-emerald-300">🎯 TP1 (1:2)</th><th class="py-2 px-2.5 text-sky-300">🚀 TP2 (1:3)</th><th class="py-2 px-2.5">Conf</th><th class="py-2 px-2.5 text-right">Copy</th>'
        + '</tr></thead><tbody class="divide-y divide-slate-800/70">' + rowsHtml + '</tbody></table></div>';
    }

    function renderStrategyTabs(mtf) {
      if (!mtf || !mtf.timeframes) return;
      window.__lastMtfPayload = mtf;
      _updateStrategyTabBadges(mtf);
      renderActivatedTab(mtf);
      renderEntryTableTab(mtf);
      const order = ['15m', '1h', '4h'];
      const activeTf = ['15m', '1h', '4h'].includes(currentTf) ? currentTf : '15m';
      const r = mtf.timeframes[activeTf] || {};
      const px = Number(r.price || 0);
      const tfBar = _buildTfPillsHtml(activeTf);

      // 1. 🎯 ICT + SNR (SUPPORT & RESISTANCE) STRATEGY TAB
      const ictEl = document.getElementById('tabIctContainer');
      if (ictEl) {
        const c7 = r.ictChecklist7 || { passedCount: 0, totalCount: 7, gradeLabel: 'SCANNING', items: [] };
        const ict = r.ictStructure || {};
        const liq = r.liquidityLevels || {};
        const hm = r.volumeHeatmap || {};
        const hi = Number(ict.lastSwingHigh || liq.majorResistance || 0);
        const lo = Number(ict.lastSwingLow || liq.majorSupport || 0);
        const eq = (hi > lo && hi > 0) ? (hi + lo) / 2 : 0;
        const pdPct = (hi > lo && px > 0) ? Math.max(0, Math.min(100, ((px - lo) / (hi - lo)) * 100)) : 50;
        const pdLabel = pdPct >= 55 ? 'PREMIUM (SELL ZONE)' : (pdPct <= 45 ? 'DISCOUNT (BUY ZONE)' : 'EQUILIBRIUM (50%)');
        const pdCls = pdPct >= 55 ? 'text-rose-300 bg-rose-500/15 border-rose-500/35' : (pdPct <= 45 ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35' : 'text-amber-300 bg-amber-500/15 border-amber-500/35');

        const majRes = Number(liq.majorResistance || hi || 0);
        const majSup = Number(liq.majorSupport || lo || 0);
        const distRes = (majRes > 0 && px > 0) ? (majRes - px) : null;
        const distSup = (majSup > 0 && px > 0) ? (px - majSup) : null;
        const nearSup = distSup !== null && distSup >= -1.5 && distSup <= 4.0;
        const nearRes = distRes !== null && distRes >= -1.5 && distRes <= 4.0;
        const snrVerdict = (nearSup && pdPct <= 50)
          ? '🟢 AT KEY SUPPORT + DISCOUNT (ICT+SNR BUY ZONE)'
          : ((nearRes && pdPct >= 50)
            ? '🔴 AT KEY RESISTANCE + PREMIUM (ICT+SNR SELL ZONE)'
            : (pdPct <= 45 ? '🟢 DISCOUNT — WATCH SUPPORT RETEST' : (pdPct >= 55 ? '🔴 PREMIUM — WATCH RESISTANCE RETEST' : '🟡 MID-RANGE — WAIT FOR SNR + ICT POI')));
        const snrVerdictCls = snrVerdict.includes('BUY') ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35' : (snrVerdict.includes('SELL') ? 'text-rose-300 bg-rose-500/15 border-rose-500/35' : 'text-amber-300 bg-amber-500/15 border-amber-500/35');

        const _distTxt = (lvl) => {
          const n = Number(lvl || 0);
          if (!n || !px) return '--';
          const d = n - px;
          return (d >= 0 ? '+$' : '-$') + Math.abs(d).toFixed(2);
        };

        const itemsHtml = (c7.items || []).map((it, idx) => {
          const ok = !!it.passed;
          return '<div class="rounded-lg border ' + (ok ? 'border-emerald-500/35 bg-emerald-500/10' : 'border-slate-800 bg-slate-900/70') + ' p-2.5 flex items-start justify-between gap-2">'
            + '<div class="min-w-0">'
            + '<div class="text-[11px] font-black ' + (ok ? 'text-emerald-300' : 'text-slate-300') + '">' + (idx + 1) + '. ' + (it.label || it.key || 'ICT Rule') + '</div>'
            + '<div class="text-[10px] text-slate-400 mt-0.5 truncate">' + (it.detail || '--') + '</div>'
            + '</div>'
            + '<span class="px-1.5 py-0.5 rounded text-[9px] font-black mono shrink-0 ' + (ok ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-400') + '">' + (ok ? 'PASS' : 'WAIT') + '</span>'
            + '</div>';
        }).join('');

        const mtfIctHtml = order.map((tf) => {
          const d = mtf.timeframes[tf];
          if (!d) return '';
          const dc7 = d.ictChecklist7 || { passedCount: 0, totalCount: 7 };
          const dLiq = d.liquidityLevels || {};
          const dir = d.direction || 'NONE';
          const dirCls = dir === 'LONG' ? 'text-emerald-300' : (dir === 'SHORT' ? 'text-rose-300' : 'text-slate-400');
          return '<button onclick="switchTimeframe(\\'' + tf + '\\')" class="text-left rounded-lg border ' + (tf === activeTf ? 'border-amber-400 bg-amber-400/10' : 'border-slate-800 bg-slate-950/80 hover:border-slate-700') + ' p-2.5 transition">'
            + '<div class="flex items-center justify-between mono text-[11px] font-black"><span class="text-white">' + tf.toUpperCase() + '</span><span class="' + dirCls + '">' + dir + '</span></div>'
            + '<div class="text-[10px] mono text-amber-300 font-bold mt-1">' + dc7.passedCount + '/' + dc7.totalCount + ' ICT Confluence</div>'
            + '<div class="text-[10px] text-slate-400 mono truncate mt-0.5">R:' + _fmtPx(dLiq.majorResistance) + ' / S:' + _fmtPx(dLiq.majorSupport) + '</div>'
            + '</button>';
        }).join('');

        const ictTop = _computeStrategyEntry('ict', activeTf, r);
        const ictEntryCard = ictTop
          ? _buildStrategyEntryCard('ict', '🎯 ICT', activeTf, px, ictTop.dir, ictTop.orderType, ictTop.entry, ictTop.sl, ictTop.tp1, ictTop.tp2, ictTop.conf, ictTop.reason)
          : '';

        ictEl.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
          + '<div class="flex items-center gap-2 flex-wrap"><span class="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px] mono uppercase">🎯 ICT INSTITUTIONAL STRATEGY</span><span class="text-xs font-bold text-slate-300">Active: ' + activeTf.toUpperCase() + ' • ' + _fmtPx(px) + '</span><span class="px-2 py-0.5 rounded border text-[10px] font-black mono ' + pdCls + '">' + pdLabel + ' (' + pdPct.toFixed(0) + '%)</span></div>'
          + tfBar + '</div>'
          + ictEntryCard
          + _buildStrategyEntryListTable('ict', '🎯 ICT', mtf, activeTf);
      }

      // 1A. 🧱 SNR (PURE SUPPORT & RESISTANCE + S->R / R->S FLIPS) STRATEGY TAB
      const snrEl = document.getElementById('tabSnrContainer');
      if (snrEl) {
        const ictS = r.ictStructure || {};
        const liqS = r.liquidityLevels || {};
        const hmS = r.volumeHeatmap || {};
        const majResS = Number(liqS.majorResistance || ictS.lastSwingHigh || 0);
        const majSupS = Number(liqS.majorSupport || ictS.lastSwingLow || 0);
        const eqS = (majResS > majSupS && majResS > 0) ? (majResS + majSupS) / 2 : 0;
        const pocS = Number(hmS.poc != null ? hmS.poc : (hmS.pocPrice || 0));
        const _distS = (lvl) => {
          const n = Number(lvl || 0);
          if (!n || !px) return '--';
          const d = n - px;
          return (d >= 0 ? '+$' : '-$') + Math.abs(d).toFixed(2);
        };
        const supBroken = majSupS > 0 && px < majSupS - 0.50;
        const resBroken = majResS > 0 && px > majResS + 0.50;
        const snrModeTxt = supBroken ? '🔥 S→R BREAKDOWN FLIP (SELL RETEST)' : (resBroken ? '🔥 R→S BREAKOUT FLIP (BUY RETEST)' : ((px - majSupS) <= (majResS - px) ? '🟢 NEAR S1 MAJOR DEMAND (SUPPORT)' : '🔴 NEAR R1 MAJOR SUPPLY (RESISTANCE)'));
        const snrModeCls = snrModeTxt.includes('BUY') || snrModeTxt.includes('SUPPORT') ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35' : 'text-rose-300 bg-rose-500/15 border-rose-500/35';

        const snrTop = _computeStrategyEntry('snr', activeTf, r);
        const snrEntryCard = snrTop
          ? _buildStrategyEntryCard('snr', '🧱 SNR (Support & Resistance)', activeTf, px, snrTop.dir, snrTop.orderType, snrTop.entry, snrTop.sl, snrTop.tp1, snrTop.tp2, snrTop.conf, snrTop.reason)
          : '';

        snrEl.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
          + '<div class="flex items-center gap-2 flex-wrap"><span class="px-2 py-0.5 rounded bg-rose-400 text-slate-950 font-black text-[10px] mono uppercase">🧱 SNR — SUPPORT &amp; RESISTANCE</span><span class="text-xs font-bold text-slate-300">Active: ' + activeTf.toUpperCase() + ' • ' + _fmtPx(px) + '</span><span class="px-2 py-0.5 rounded border text-[10px] font-black mono ' + snrModeCls + '">' + snrModeTxt + '</span></div>'
          + tfBar + '</div>'
          + snrEntryCard
          + _buildStrategyEntryListTable('snr', '🧱 SNR', mtf, activeTf);
      }

      // 1B. 📐 GOLD PRECISION TBS (H4 Trend + H1 Structure/S&D + M15 Sweep/BOS/Retest + 12-Point Checklist)
      const tbsEl = document.getElementById('tabTbsContainer');
      if (tbsEl) {
        const d4h = mtf.timeframes['4h'] || {};
        const d1h = mtf.timeframes['1h'] || {};
        const d15 = mtf.timeframes['15m'] || {};
        const d5m = mtf.timeframes['5m'] || {};
        const tbsTop = _computeStrategyEntry('tbs', activeTf, r);
        const tbsEntryCard = tbsTop
          ? _buildStrategyEntryCard('tbs', '📐 GOLD PRECISION TBS', activeTf, px, tbsTop.dir, tbsTop.orderType, tbsTop.entry, tbsTop.sl, tbsTop.tp1, tbsTop.tp2, tbsTop.conf, tbsTop.reason)
          : '';

        // Strict H4 & H1 Direction Matrix (Section 2, 3 & 8)
        const h4Px = Number(d4h.price || px);
        const h4E50 = Number(d4h.ema50 || 0), h4E200 = Number(d4h.ema200 || 0);
        const h4Struct = String((d4h.ictStructure && d4h.ictStructure.marketStructure) || 'SIDEWAYS');
        const h4Bull = (h4Px > h4E200 && h4E50 > h4E200 && h4E200 > 0) || h4Struct.includes('UPTREND');
        const h4Bear = (h4Px < h4E200 && h4E50 < h4E200 && h4E200 > 0) || h4Struct.includes('DOWNTREND');
        const h4Dir = h4Bull && !h4Bear ? 'BULLISH' : (h4Bear && !h4Bull ? 'BEARISH' : 'SIDEWAYS');

        const h1Px = Number(d1h.price || px);
        const h1E50 = Number(d1h.ema50 || 0), h1E200 = Number(d1h.ema200 || 0);
        const h1Struct = String((d1h.ictStructure && d1h.ictStructure.marketStructure) || 'SIDEWAYS');
        const h1Bull = (h1Px > h1E200 && h1E50 > h1E200 && h1E200 > 0) || h1Struct.includes('UPTREND');
        const h1Bear = (h1Px < h1E200 && h1E50 < h1E200 && h1E200 > 0) || h1Struct.includes('DOWNTREND');
        const h1Dir = h1Bull && !h1Bear ? 'BULLISH' : (h1Bear && !h1Bull ? 'BEARISH' : 'SIDEWAYS');

        const h1Aligned = (h4Dir === 'BULLISH' && h1Dir === 'BULLISH') || (h4Dir === 'BEARISH' && h1Dir === 'BEARISH');
        const decisionTxt = (h4Dir === 'BULLISH' && h1Dir === 'BULLISH') ? '🟢 LOOK FOR BUY' : ((h4Dir === 'BEARISH' && h1Dir === 'BEARISH') ? '🔴 LOOK FOR SELL' : (h4Dir === 'SIDEWAYS' ? '🟡 AVOID FORCING TRADES (H4 SIDEWAYS)' : '🟡 WAIT (H4 / H1 CONFLICT)'));
        const decisionCls = decisionTxt.includes('BUY') ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : (decisionTxt.includes('SELL') ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-amber-500/15 text-amber-300 border-amber-500/35');

        const h1Liq = d1h.liquidityLevels || {};
        const h1Sup = Number(h1Liq.majorResistance || 0);
        const h1Dem = Number(h1Liq.majorSupport || 0);
        const m15Px = Number(d15.price || px || 0);
        const m15Ema50 = Number(d15.ema50 || 0);
        const m15PullbackOk = (h4Dir === 'BULLISH' && ((h1Dem > 0 && Math.abs(m15Px - h1Dem) <= 6.0) || (m15Ema50 > 0 && Math.abs(m15Px - m15Ema50) <= 4.0)))
          || (h4Dir === 'BEARISH' && ((h1Sup > 0 && Math.abs(h1Sup - m15Px) <= 6.0) || (m15Ema50 > 0 && Math.abs(m15Px - m15Ema50) <= 4.0)));
        const m15Sm = d15.smartMoney || {};
        const m15SwpOk = (m15Sm.sweeps || []).length > 0 || !!(d15.liquidityLevels && d15.liquidityLevels.sweptLevel);
        const m15BosOk = !!((m15Sm.activeBos && m15Sm.activeBos.confirmed) || (m15Sm.bosList || []).length > 0);
        const m15Pat = d15.currentCandlePattern || {};
        const m15RetestOk = (h4Dir === 'BULLISH' && m15Pat.bias === 'BULLISH') || (h4Dir === 'BEARISH' && m15Pat.bias === 'BEARISH');
        const m5Pat = d5m.currentCandlePattern || {};

        // Cambodia Time (UTC+7) Session Check (Section 11)
        const nowUtc = new Date();
        const khHour = (nowUtc.getUTCHours() + 7) % 24;
        let khSess = 'ASIAN (07:00–15:00 UTC+7)';
        let sessPrime = false;
        if (khHour >= 20 && khHour < 24) { khSess = '🔥 LONDON–NY OVERLAP (20:00–00:00 UTC+7)'; sessPrime = true; }
        else if (khHour >= 15 && khHour < 20) { khSess = '🟢 LONDON SESSION (15:00–00:00 UTC+7)'; sessPrime = true; }
        else if (khHour >= 0 && khHour < 5) { khSess = '🟢 NEW YORK SESSION (20:00–05:00 UTC+7)'; sessPrime = true; }
        const newsClear = !(currentAnalysis && currentAnalysis.session && currentAnalysis.session.newsGuardStatus && currentAnalysis.session.newsGuardStatus !== 'CLEAR');

        // Exact Lot Size Formula: Risk Amount ÷ (SL Distance × 100) (Section 10)
        const riskUsd = tbsTop ? tbsTop.risk : 5.0;
        const tbsBal = Number(window.__tbsBalance || 1000);
        const tbsRiskPct = Number(window.__tbsRiskPct || 1.0);
        const riskAmt = tbsBal * (tbsRiskPct / 100);
        const calcLot = Math.max(0.01, Math.round((riskAmt / Math.max(1.0, riskUsd * 100)) * 100) / 100);
        const lot1000 = Math.max(0.01, Math.round((10.0 / Math.max(1.0, riskUsd * 100)) * 100) / 100);
        const lot500 = Math.max(0.01, Math.round((5.0 / Math.max(1.0, riskUsd * 100)) * 100) / 100);
        const bePrice = tbsTop ? (tbsTop.dir === 'LONG' ? (tbsTop.entry + riskUsd) : (tbsTop.entry - riskUsd)) : 0;

        // 12-Point Pre-Trade Checklist (Section 13)
        const pre12 = [
          { n: 1,  t: 'H4 trend is identified',                 ok: h4Dir !== 'SIDEWAYS', v: h4Dir },
          { n: 2,  t: 'H1 direction agrees with H4',            ok: h1Aligned,            v: h1Aligned ? 'ALIGNED' : 'CONFLICT' },
          { n: 3,  t: 'H1 Supply or Demand zone identified',    ok: h1Sup > 0 && h1Dem > 0, v: h4Dir === 'BULLISH' ? ('Dem ' + _fmtPx(h1Dem)) : ('Sup ' + _fmtPx(h1Sup)) },
          { n: 4,  t: 'Price returned to H1 trading zone',      ok: m15PullbackOk,        v: m15PullbackOk ? 'IN ZONE' : 'WAIT' },
          { n: 5,  t: 'M15 liquidity sweep / rejection',        ok: m15SwpOk,             v: m15SwpOk ? 'SWEPT' : 'WAIT' },
          { n: 6,  t: 'M15 BOS confirmed by candle close',      ok: m15BosOk,             v: m15BosOk ? 'BOS✓' : 'WAIT' },
          { n: 7,  t: 'M15 retest confirmed',                   ok: m15RetestOk,          v: m15RetestOk ? (m15Pat.name || 'CONFIRMED') : 'WAIT' },
          { n: 8,  t: 'Entry price identified',                 ok: !!(tbsTop && tbsTop.entry), v: tbsTop ? _fmtPx(tbsTop.entry) : '--' },
          { n: 9,  t: 'SL placed beyond sweep extreme',         ok: !!(tbsTop && tbsTop.sl),    v: tbsTop ? _fmtPx(tbsTop.sl) : '--' },
          { n: 10, t: 'TP & Lot size calculated (1% Rule)',     ok: true,                 v: calcLot.toFixed(2) + 'L ($' + riskAmt.toFixed(0) + ')' },
          { n: 11, t: 'Risk / Reward >= 1:2 acceptable',        ok: true,                 v: '1:2 / 1:3 R:R' },
          { n: 12, t: 'No major news (CPI/NFP/FOMC) imminent',  ok: newsClear,            v: newsClear ? 'CLEAR' : 'RED NEWS' },
        ];
        const pass12 = pre12.filter((x) => x.ok).length;
        const readyToEnter = h1Aligned && m15SwpOk && m15BosOk && m15RetestOk && newsClear;

        // Exact 9-Step Workflow Flowchart
        const wfSteps = [
          { n: '1', tf: '4h',  tag: 'H4',   title: 'Identify major direction',     ok: h4Dir !== 'SIDEWAYS',   val: h4Dir + ' • EMA50 ' + _fmtPx(h4E50) + ' / EMA200 ' + _fmtPx(h4E200) },
          { n: '2', tf: '1h',  tag: 'H1',   title: 'Confirm trend',                ok: h1Aligned,              val: h1Aligned ? ('ALIGNED ' + h1Dir + ' • RSI ' + Number(d1h.rsi14 || 50).toFixed(0)) : ('WAIT — H1 is ' + h1Dir) },
          { n: '3', tf: '1h',  tag: 'H1',   title: 'Mark supply/demand zones',     ok: h1Sup > 0 && h1Dem > 0, val: 'Supply: ' + _fmtPx(h1Sup) + '  |  Demand: ' + _fmtPx(h1Dem) },
          { n: '4', tf: '15m', tag: 'M15',  title: 'Wait for pullback',            ok: m15PullbackOk,          val: m15PullbackOk ? ('IN ZONE @ ' + _fmtPx(m15Px)) : ('Wait retrace to ' + _fmtPx(h4Dir === 'BULLISH' ? (h1Dem || m15Ema50) : (h1Sup || m15Ema50))) },
          { n: '5', tf: '15m', tag: 'M15',  title: 'Confirm Sweep + BOS + Retest', ok: m15SwpOk && m15BosOk && m15RetestOk, val: (m15SwpOk ? 'Sweep✓ ' : 'Sweep… ') + (m15BosOk ? 'BOS✓ ' : 'BOS… ') + (m15RetestOk ? 'Retest✓' : 'Retest…') },
          { n: '6', tf: '5m',  tag: 'M5',   title: 'Refine entry (optional)',      ok: true,                   val: 'M5: ' + (m5Pat.name || 'Live') + ' @ ' + _fmtPx(d5m.price || px) },
          { n: '7', tf: '',    tag: 'RISK', title: 'Calculate lot size',           ok: true,                   val: calcLot.toFixed(2) + ' Lots  ($' + riskAmt.toFixed(2) + ' ÷ ($' + riskUsd.toFixed(2) + ' × 100))' },
          { n: '8', tf: '',    tag: 'EXEC', title: 'Enter BUY / SELL',             ok: readyToEnter,           val: tbsTop ? ((tbsTop.dir === 'LONG' ? '🟢 BUY ' : '🔴 SELL ') + tbsTop.orderType + ' @ ' + _fmtPx(tbsTop.entry)) : 'Waiting Setup' },
          { n: '9', tf: '',    tag: 'MGMT', title: 'Manage SL and TP',             ok: !!tbsTop,               val: tbsTop ? ('SL ' + _fmtPx(tbsTop.sl) + ' • 1R Partial/BE ' + _fmtPx(bePrice) + ' • TP1 ' + _fmtPx(tbsTop.tp1) + ' (2R) • TP2 ' + _fmtPx(tbsTop.tp2) + ' (3R)') : '--' },
        ];
        const wfHtml = wfSteps.map((s, i) => {
          const clickAttr = s.tf ? (' onclick="switchTimeframe(\\'' + s.tf + '\\')"') : '';
          const arrow = i < wfSteps.length - 1 ? '<div class="text-center text-cyan-400/70 font-black text-xs leading-none py-0.5 select-none">↓</div>' : '';
          return '<div' + clickAttr + ' class="' + (s.tf ? 'cursor-pointer ' : '') + 'rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 transition ' + (s.ok ? 'border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/15' : 'border-slate-800 bg-slate-900/75 hover:border-slate-700') + '">'
            + '<div class="flex items-center gap-2 min-w-0">'
            + '<span class="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black mono shrink-0 ' + (s.ok ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-400') + '">' + s.n + '</span>'
            + '<span class="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] font-black mono text-cyan-300 shrink-0">' + s.tag + '</span>'
            + '<span class="text-xs font-black text-white">' + s.title + '</span>'
            + '</div>'
            + '<div class="flex items-center gap-2 mono text-[11px]">'
            + '<span class="text-slate-200 font-bold">' + s.val + '</span>'
            + '<span class="px-1.5 py-0.5 rounded text-[9px] font-black shrink-0 ' + (s.ok ? 'bg-emerald-400 text-slate-950' : 'bg-amber-500/20 text-amber-300 border border-amber-500/35') + '">' + (s.ok ? 'PASS' : 'WAIT') + '</span>'
            + '</div></div>' + arrow;
        }).join('');

        const pre12Html = pre12.map((c) => {
          return '<div class="rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] mono ' + (c.ok ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-slate-800 bg-slate-900/70') + '">'
            + '<span class="' + (c.ok ? 'text-emerald-200 font-bold' : 'text-slate-400') + '">' + c.n + '. ' + c.t + '</span>'
            + '<span class="font-black shrink-0 ' + (c.ok ? 'text-emerald-300' : 'text-amber-300') + '">' + c.v + '</span>'
            + '</div>';
        }).join('');

        const ictA = r.ictStructure || {};
        const smA = r.smartMoney || {};
        const liqA = r.liquidityLevels || {};
        const patA = r.currentCandlePattern || {};

        tbsEl.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
          + '<div class="flex items-center gap-2 flex-wrap">'
          + '<span class="px-2 py-0.5 rounded bg-cyan-400 text-slate-950 font-black text-[10px] mono uppercase">📐 GOLD PRECISION TBS</span>'
          + '<span class="px-2 py-0.5 rounded border text-[10px] font-black mono ' + decisionCls + '">' + decisionTxt + '</span>'
          + '<span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-black mono ' + (sessPrime ? 'text-emerald-300' : 'text-slate-300') + '">' + khSess + '</span>'
          + '</div>'
          + tfBar + '</div>'
          + tbsEntryCard
          + _buildStrategyEntryListTable('tbs', '📐 TBS (Trend + BOS + S/D)', mtf, activeTf);
      }

      // 1C. 🔫 SILVER BULLET BY MANO TAB
      const sbEl = document.getElementById('tabSilverbulletContainer');
      if (sbEl) {
        const sbWin = _getSilverBulletWindowUtc7();
        const sbTop = _computeStrategyEntry('silverbullet', activeTf, r);
        const sbEntryCard = sbTop
          ? _buildStrategyEntryCard('silverbullet', '🔫 Silver Bullet (Mano)', activeTf, px, sbTop.dir, sbTop.orderType, sbTop.entry, sbTop.sl, sbTop.tp1, sbTop.tp2, sbTop.conf, sbTop.reason)
          : '';
        const sbHasSheet = Boolean(_getSbSheetUrl() || window.__sbServerSheetConfigured);
        const sbAutoOn = _isSbAutoSheetOn();
        const sbWr = _getSbWinRateStats();
        const sbWrText = '🏆 WR ' + sbWr.wr.toFixed(1) + '% (' + sbWr.wins + 'W/' + sbWr.sl + 'L • ' + (sbWr.netR >= 0 ? '+' : '') + sbWr.netR + 'R)';
        sbEl.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
          + '<div class="flex items-center gap-2 flex-wrap">'
          + '<span class="px-2 py-0.5 rounded bg-slate-200 text-slate-950 font-black text-[10px] mono uppercase">🔫 SILVER BULLET BY MANO</span>'
          + '<span class="px-2 py-0.5 rounded border text-[10px] font-black mono ' + sbWin.cls + '">' + sbWin.name + '</span>'
          + '<span class="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-black text-[10px] mono">' + sbWrText + '</span>'
          + '</div>'
          + '<div class="flex items-center gap-1.5 flex-wrap">'
          + '<button id="btnSbSaveSheet" onclick="saveSilverBulletToSheet(\\'all\\')" class="px-2.5 py-1 rounded text-[10px] font-black mono bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-colors">📊 Sync Active</button>'
          + '<button onclick="toggleSilverBulletAutoSheet()" class="px-2 py-1 rounded text-[10px] font-bold mono border transition-colors ' + (sbAutoOn ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40' : 'bg-slate-900 text-slate-400 border-slate-700') + '">' + (sbAutoOn ? '⚡ Auto-Log: ON' : 'Auto-Log: OFF') + '</button>'
          + '<button onclick="configureSilverBulletSheetUrl()" class="px-2 py-1 rounded text-[10px] font-bold mono border transition-colors ' + (sbHasSheet ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border-amber-500/40') + '">' + (sbHasSheet ? '⚙️ Sheet Connected' : '⚙️ Set Sheet URL') + '</button>'
          + '<span id="sbSheetStatusMsg" class="text-[10px] mono text-emerald-300"></span>'
          + tfBar + '</div></div>'
          + sbEntryCard
          + _buildStrategyEntryListTable('silverbullet', '🔫 Silver Bullet', mtf, activeTf);
      }

      // 2. 🏛️ SMC (SMART MONEY CONCEPTS) TAB
      const smcEl = document.getElementById('tabSmcContainer');
      if (smcEl) {
        const sm = r.smartMoney || {};
        const ict = r.ictStructure || {};
        const liq = r.liquidityLevels || {};
        const bos = sm.activeBos || null;
        const cisd = sm.activeCisd || null;
        const fvgCount = (sm.fvgs || []).length;
        const ifvgCount = (sm.ifvgs || []).length;
        const obCount = (sm.orderBlocks || []).length;
        const sweepCount = (sm.sweeps || []).length;
        const mssCount = (sm.mssList || []).length;

        const mtfSmcHtml = order.map((tf) => {
          const d = mtf.timeframes[tf];
          if (!d) return '';
          const dsm = d.smartMoney || {};
          const struct = (d.ictStructure && d.ictStructure.marketStructure) || 'TRANSITION';
          const sCls = struct.includes('UPTREND') ? 'text-emerald-300' : (struct.includes('DOWNTREND') ? 'text-rose-300' : 'text-amber-300');
          return '<button onclick="switchTimeframe(\\'' + tf + '\\')" class="text-left rounded-lg border ' + (tf === activeTf ? 'border-amber-400 bg-amber-400/10' : 'border-slate-800 bg-slate-950/80 hover:border-slate-700') + ' p-2.5 transition">'
            + '<div class="flex items-center justify-between mono text-[11px] font-black"><span class="text-white">' + tf.toUpperCase() + '</span><span class="' + sCls + '">' + (struct.includes('UP') ? 'BULL BOS' : (struct.includes('DOWN') ? 'BEAR BOS' : 'RANGE')) + '</span></div>'
            + '<div class="text-[10px] mono text-slate-300 mt-1">OB:' + (dsm.orderBlocks ? dsm.orderBlocks.length : 0) + ' • FVG:' + (dsm.fvgs ? dsm.fvgs.length : 0) + ' • SWP:' + (dsm.sweeps ? dsm.sweeps.length : 0) + '</div>'
            + '<div class="text-[10px] text-slate-400 truncate mt-0.5">' + ((d.liquidityLevels && d.liquidityLevels.sweptLevel) || 'No recent sweep') + '</div>'
            + '</button>';
        }).join('');

        // Dedicated SMC (BOS / OB / FVG / Sweep) Entry Calculation
        const smcRisk = _tfRiskByTf(activeTf, px);
        const smcBull = (ict.marketStructure || '').includes('UPTREND') || (cisd && cisd.direction === 'BULLISH') || (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BULLISH OB');
        const smcBear = (ict.marketStructure || '').includes('DOWNTREND') || (cisd && cisd.direction === 'BEARISH') || (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BEARISH OB');
        const smcDir = smcBull && !smcBear ? 'LONG' : (smcBear && !smcBull ? 'SHORT' : (r.direction === 'LONG' ? 'LONG' : 'SHORT'));
        let smcEntry = px;
        let smcType = smcDir === 'LONG' ? 'BUY LIMIT (OB/FVG)' : 'SELL LIMIT (OB/FVG)';
        if (smcDir === 'LONG') {
          if (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BULLISH OB') smcEntry = (Number(ict.activeOrderBlock.top) + Number(ict.activeOrderBlock.bottom)) / 2;
          else if (ict.activeFvgZone && ict.activeFvgZone.type === 'BULLISH FVG') smcEntry = Number(ict.activeFvgZone.top);
          else smcEntry = Math.max(Number(liq.majorSupport || px - smcRisk), px - smcRisk * 0.55);
          if (Math.abs(smcEntry - px) <= 0.40) smcType = 'BUY MARKET (SMC BOS)';
        } else {
          if (ict.activeOrderBlock && ict.activeOrderBlock.type === 'BEARISH OB') smcEntry = (Number(ict.activeOrderBlock.top) + Number(ict.activeOrderBlock.bottom)) / 2;
          else if (ict.activeFvgZone && ict.activeFvgZone.type === 'BEARISH FVG') smcEntry = Number(ict.activeFvgZone.bottom);
          else smcEntry = Math.min(Number(liq.majorResistance || px + smcRisk), px + smcRisk * 0.55);
          if (Math.abs(smcEntry - px) <= 0.40) smcType = 'SELL MARKET (SMC BOS)';
        }
        const smcSl = smcDir === 'LONG' ? (smcEntry - smcRisk) : (smcEntry + smcRisk);
        const smcTp1 = smcDir === 'LONG' ? (smcEntry + smcRisk * 2) : (smcEntry - smcRisk * 2);
        const smcTp2 = smcDir === 'LONG' ? (smcEntry + smcRisk * 3) : (smcEntry - smcRisk * 3);
        const smcConf = Math.min(95, 58 + (bos && bos.confirmed ? 14 : 0) + (obCount > 0 ? 10 : 0) + (fvgCount > 0 ? 8 : 0) + (sweepCount > 0 ? 5 : 0));
        const smcEntryCard = _buildStrategyEntryCard(
          'smc', '🏛️ SMC (Smart Money)', activeTf, px, smcDir, smcType, smcEntry, smcSl, smcTp1, smcTp2, smcConf,
          (ict.marketStructure || 'SMC Structure') + ' • OB:' + obCount + ' • FVG:' + fvgCount + ' • ' + (liq.sweptLevel || 'Targeting BSL/SSL Liquidity')
        );

        smcEl.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
          + '<div class="flex items-center gap-2 flex-wrap"><span class="px-2 py-0.5 rounded bg-sky-400 text-slate-950 font-black text-[10px] mono uppercase">🏛️ SMART MONEY CONCEPTS (SMC)</span><span class="text-xs font-bold text-slate-300">Active: ' + activeTf.toUpperCase() + ' • ' + _fmtPx(px) + '</span></div>'
          + tfBar + '</div>'
          + smcEntryCard
          + _buildStrategyEntryListTable('smc', '🏛️ SMC (Smart Money)', mtf, activeTf);
      }

      // 3. 🌊 ORDER FLOW TAB
      const ofEl = document.getElementById('tabOrderflowContainer');
      if (ofEl) {
        const hm = r.volumeHeatmap || {};
        const buyPct = Number(hm.buyerPressurePct != null ? hm.buyerPressurePct : (hm.buyVolumePct || 50));
        const sellPct = Number(hm.sellerPressurePct != null ? hm.sellerPressurePct : (100 - buyPct));
        const buyVol = Number(hm.recentBuyVolume != null ? hm.recentBuyVolume : (hm.totalBuyVolume || 0));
        const sellVol = Number(hm.recentSellVolume != null ? hm.recentSellVolume : (hm.totalSellVolume || 0));
        const netDelta = Number(hm.recentNetDeltaVolume != null ? hm.recentNetDeltaVolume : (hm.netDeltaVolume != null ? hm.netDeltaVolume : (buyVol - sellVol)));
        const pocVal = Number(hm.poc != null ? hm.poc : (hm.pocPrice || 0));
        const vahVal = Number(hm.vah != null ? hm.vah : (hm.vahPrice || 0));
        const valVal = Number(hm.val != null ? hm.val : (hm.valPrice || 0));
        const pred = hm.prediction || {};
        const predDir = pred.bias || pred.direction || 'NEUTRAL';
        const predConf = Number(pred.confidencePct != null ? pred.confidencePct : (pred.confidence || 50));
        const predCls = predDir === 'BULLISH' ? 'text-emerald-300' : (predDir === 'BEARISH' ? 'text-rose-300' : 'text-amber-300');

        const mtfOfHtml = order.map((tf) => {
          const d = mtf.timeframes[tf];
          if (!d) return '';
          const dhm = d.volumeHeatmap || {};
          const bp = Number(dhm.buyerPressurePct != null ? dhm.buyerPressurePct : (dhm.buyVolumePct || 50));
          const sp = Number(dhm.sellerPressurePct != null ? dhm.sellerPressurePct : (100 - bp));
          const dpoc = Number(dhm.poc != null ? dhm.poc : (dhm.pocPrice || 0));
          const bDom = bp >= 52;
          const sDom = sp >= 52;
          return '<button onclick="switchTimeframe(\\'' + tf + '\\')" class="text-left rounded-lg border ' + (tf === activeTf ? 'border-amber-400 bg-amber-400/10' : 'border-slate-800 bg-slate-950/80 hover:border-slate-700') + ' p-2.5 transition">'
            + '<div class="flex items-center justify-between mono text-[11px] font-black"><span class="text-white">' + tf.toUpperCase() + '</span><span class="' + (bDom ? 'text-emerald-300' : (sDom ? 'text-rose-300' : 'text-slate-400')) + '">' + bp.toFixed(0) + '% B</span></div>'
            + '<div class="w-full h-1.5 rounded-full bg-rose-500/50 overflow-hidden mt-1.5"><div class="h-full bg-emerald-400" style="width:' + bp.toFixed(0) + '%"></div></div>'
            + '<div class="text-[10px] text-slate-400 mono mt-1 truncate">POC: ' + _fmtPx(dpoc) + '</div>'
            + '</button>';
        }).join('');

        // Dedicated Order Flow (Volume Delta + POC/Wall + Prediction) Entry Calculation
        const ofRisk = _tfRiskByTf(activeTf, px);
        const ofDir = (predDir === 'BULLISH' || (predDir === 'NEUTRAL' && buyPct >= 50)) ? 'LONG' : 'SHORT';
        let ofEntry = px;
        let ofType = ofDir === 'LONG' ? 'BUY LIMIT (BUY WALL / POC)' : 'SELL LIMIT (SELL WALL / POC)';
        if (ofDir === 'LONG') {
          if (hm.nearestBuyWall && Number(hm.nearestBuyWall.price) > 0 && Number(hm.nearestBuyWall.price) < px) {
            ofEntry = Math.max(Number(hm.nearestBuyWall.price), px - ofRisk * 0.75);
          } else if (pocVal > 0 && pocVal < px) {
            ofEntry = Math.max(pocVal, px - ofRisk * 0.60);
          }
          if (Math.abs(ofEntry - px) <= 0.45 && buyPct >= 54) ofType = 'BUY MARKET (DELTA SURGE)';
        } else {
          if (hm.nearestSellWall && Number(hm.nearestSellWall.price) > 0 && Number(hm.nearestSellWall.price) > px) {
            ofEntry = Math.min(Number(hm.nearestSellWall.price), px + ofRisk * 0.75);
          } else if (pocVal > 0 && pocVal > px) {
            ofEntry = Math.min(pocVal, px + ofRisk * 0.60);
          }
          if (Math.abs(ofEntry - px) <= 0.45 && sellPct >= 54) ofType = 'SELL MARKET (DELTA SURGE)';
        }
        const ofSl = ofDir === 'LONG' ? (ofEntry - ofRisk) : (ofEntry + ofRisk);
        const ofTp1 = ofDir === 'LONG' ? (ofEntry + ofRisk * 2) : (ofEntry - ofRisk * 2);
        const ofTp2 = ofDir === 'LONG' ? (ofEntry + ofRisk * 3) : (ofEntry - ofRisk * 3);
        const ofConf = Math.min(95, Math.max(55, predConf));
        const ofEntryCard = _buildStrategyEntryCard(
          'orderflow', '🌊 Order Flow', activeTf, px, ofDir, ofType, ofEntry, ofSl, ofTp1, ofTp2, ofConf,
          'Buy ' + buyPct.toFixed(1) + '% vs Sell ' + sellPct.toFixed(1) + '% • POC ' + _fmtPx(pocVal) + ' • Pred Target ' + _fmtPx(pred.targetPrice)
        );

        ofEl.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
          + '<div class="flex items-center gap-2 flex-wrap"><span class="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[10px] mono uppercase">🌊 INSTITUTIONAL ORDER FLOW &amp; VOLUME DELTA</span><span class="text-xs font-bold text-slate-300">Active: ' + activeTf.toUpperCase() + ' • ' + _fmtPx(px) + '</span></div>'
          + tfBar + '</div>'
          + ofEntryCard
          + _buildStrategyEntryListTable('orderflow', '🌊 Order Flow', mtf, activeTf);
      }

      // 4. 📈 PRICE ACTION & EMA TAB
      const paEl = document.getElementById('tabPriceactionContainer');
      if (paEl) {
        const ema50 = Number(r.ema50 || 0);
        const ema200 = Number(r.ema200 || 0);
        const rsi = Number(r.rsi14 || 50);
        const curPat = r.currentCandlePattern || {};
        const recPats = (r.recentCandlePatterns || []).slice(0, 4);
        const c5 = r.confirmation5 || { passedCount: 0, totalCount: 5, items: [] };
        const emaBias = (px > ema50 && ema50 > ema200) ? 'STRONG BULLISH (Price > 50 > 200)' : ((px < ema50 && ema50 < ema200) ? 'STRONG BEARISH (Price < 50 < 200)' : 'TRANSITION / MIXED');
        const emaCls = emaBias.includes('BULL') ? 'text-emerald-300' : (emaBias.includes('BEAR') ? 'text-rose-300' : 'text-amber-300');

        const patsHtml = recPats.map((p) => {
          const pCls = p.bias === 'BULLISH' ? 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10' : (p.bias === 'BEARISH' ? 'text-rose-300 border-rose-500/30 bg-rose-500/10' : 'text-slate-300 border-slate-800 bg-slate-900');
          return '<div class="rounded-lg border px-2.5 py-1.5 text-[10px] mono flex items-center justify-between ' + pCls + '"><span class="font-black">' + (p.name || 'Candle') + '</span><span>' + (p.bias || 'NEUTRAL') + '</span></div>';
        }).join('');

        const mtfPaHtml = order.map((tf) => {
          const d = mtf.timeframes[tf];
          if (!d) return '';
          const pBull = Number(d.price) > Number(d.ema50) && Number(d.ema50) > Number(d.ema200);
          const pBear = Number(d.price) < Number(d.ema50) && Number(d.ema50) < Number(d.ema200);
          return '<button onclick="switchTimeframe(\\'' + tf + '\\')" class="text-left rounded-lg border ' + (tf === activeTf ? 'border-amber-400 bg-amber-400/10' : 'border-slate-800 bg-slate-950/80 hover:border-slate-700') + ' p-2.5 transition">'
            + '<div class="flex items-center justify-between mono text-[11px] font-black"><span class="text-white">' + tf.toUpperCase() + '</span><span class="' + (pBull ? 'text-emerald-300' : (pBear ? 'text-rose-300' : 'text-amber-300')) + '">' + (pBull ? 'EMA UP' : (pBear ? 'EMA DN' : 'MIXED')) + '</span></div>'
            + '<div class="text-[10px] mono text-slate-300 mt-1">RSI: ' + Number(d.rsi14 || 50).toFixed(1) + ' • WR: ' + Number(d.winRate || 0).toFixed(0) + '%</div>'
            + '<div class="text-[10px] text-slate-400 truncate mt-0.5">' + ((d.currentCandlePattern && d.currentCandlePattern.name) || 'Neutral Bar') + '</div>'
            + '</button>';
        }).join('');

        // Dedicated Price Action & EMA 50/200 Entry Calculation
        const paRisk = _tfRiskByTf(activeTf, px);
        const paDir = (px >= ema50 && ema50 >= ema200) ? 'LONG' : ((px <= ema50 && ema50 <= ema200) ? 'SHORT' : (rsi >= 50 ? 'LONG' : 'SHORT'));
        let paEntry = px;
        let paType = paDir === 'LONG' ? 'BUY LIMIT (EMA 50 PULLBACK)' : 'SELL LIMIT (EMA 50 PULLBACK)';
        if (paDir === 'LONG') {
          if (ema50 > 0 && ema50 < px) paEntry = Math.max(ema50, px - paRisk * 0.70);
          if (curPat.bias === 'BULLISH' || Math.abs(paEntry - px) <= 0.45) paType = 'BUY MARKET (' + (curPat.name || 'EMA TREND') + ')';
        } else {
          if (ema50 > 0 && ema50 > px) paEntry = Math.min(ema50, px + paRisk * 0.70);
          if (curPat.bias === 'BEARISH' || Math.abs(paEntry - px) <= 0.45) paType = 'SELL MARKET (' + (curPat.name || 'EMA TREND') + ')';
        }
        const paSl = paDir === 'LONG' ? (paEntry - paRisk) : (paEntry + paRisk);
        const paTp1 = paDir === 'LONG' ? (paEntry + paRisk * 2) : (paEntry - paRisk * 2);
        const paTp2 = paDir === 'LONG' ? (paEntry + paRisk * 3) : (paEntry - paRisk * 3);
        const paConf = Math.min(95, Math.max(55, Math.round(((c5.passedCount || 2) / 5) * 90)));
        const paEntryCard = _buildStrategyEntryCard(
          'priceaction', '📈 Price Action & EMA', activeTf, px, paDir, paType, paEntry, paSl, paTp1, paTp2, paConf,
          emaBias + ' • RSI ' + rsi.toFixed(1) + ' • Candle: ' + (curPat.name || 'Standard') + ' • ' + (c5.passedCount || 0) + '/5 Gates'
        );

        paEl.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">'
          + '<div class="flex items-center gap-2 flex-wrap"><span class="px-2 py-0.5 rounded bg-purple-400 text-slate-950 font-black text-[10px] mono uppercase">📈 PRICE ACTION, EMA &amp; CANDLESTICK PATTERNS</span><span class="text-xs font-bold text-slate-300">Active: ' + activeTf.toUpperCase() + ' • ' + _fmtPx(px) + '</span></div>'
          + tfBar + '</div>'
          + paEntryCard
          + _buildStrategyEntryListTable('priceaction', '📈 Price Action & EMA', mtf, activeTf);
      }
    }

    function renderHeatmapTab(mtf) {
      if (!mtf || !mtf.timeframes) return;
      window.__lastMtfPayload = mtf;
      const order = ['1m', '5m', '15m', '1h', '4h', '1d'];
      const activeTf = mtf.timeframes[currentTf] ? currentTf : '15m';
      const activeData = mtf.timeframes[activeTf];
      const hm = activeData && activeData.volumeHeatmap ? activeData.volumeHeatmap : (currentAnalysis && currentAnalysis.volumeHeatmap);

      // Update TF pills highlight
      const tfLabel = document.getElementById('hmTabActiveTfLabel');
      if (tfLabel) tfLabel.textContent = 'Active Timeframe: ' + activeTf.toUpperCase() + (activeData && activeData.price ? (' • Live $' + Number(activeData.price).toFixed(2)) : '');
      document.querySelectorAll('#hmTabTfPills [data-hm-tf]').forEach((btn) => {
        const isAct = btn.getAttribute('data-hm-tf') === activeTf;
        btn.className = isAct
          ? 'px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-black shadow-sm'
          : 'px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold';
      });

      // 1. Render 3 Summary Cards
      const cardsEl = document.getElementById('hmTabSummaryCards');
      if (cardsEl && hm) {
        const pred = hm.prediction || { bias: 'RANGE_CHOP', confidencePct: 50, targetPrice: hm.pocPrice || 0, targetLabel: 'POC', invalidationPrice: hm.valPrice || 0, headline: 'Calculating...', detail: '' };
        const isBull = pred.bias === 'BULLISH';
        const isBear = pred.bias === 'BEARISH';
        const predBorder = isBull ? 'border-emerald-500/45 bg-emerald-950/20' : isBear ? 'border-rose-500/45 bg-rose-950/20' : 'border-amber-500/35 bg-amber-950/15';
        const predBadgeCls = isBull ? 'bg-emerald-400 text-slate-950' : isBear ? 'bg-rose-500 text-white' : 'bg-amber-400 text-slate-950';
        const bPct = typeof hm.buyerPressurePct === 'number' ? hm.buyerPressurePct : 50;
        const sPct = typeof hm.sellerPressurePct === 'number' ? hm.sellerPressurePct : (100 - bPct);
        const rBuy = Number(hm.recentBuyVolume || 0);
        const rSell = Number(hm.recentSellVolume || 0);
        const rNet = Number(hm.recentNetDeltaVolume || (rBuy - rSell));
        const sw = hm.nearestSellWall;
        const bw = hm.nearestBuyWall;
        const hmEntryEl = document.getElementById('hmTabEntryCard');
        if (hmEntryEl && activeData) {
          const hpx = Number(activeData.price || 0);
          const hRisk = _tfRiskByTf(activeTf, hpx);
          const hDir = isBull ? 'LONG' : (isBear ? 'SHORT' : (bPct >= 50 ? 'LONG' : 'SHORT'));
          let hEntry = hpx;
          let hType = hDir === 'LONG' ? 'BUY LIMIT (LIQUIDITY WALL)' : 'SELL LIMIT (LIQUIDITY WALL)';
          if (hDir === 'LONG' && bw && Number(bw.price) > 0 && Number(bw.price) < hpx) {
            hEntry = Math.max(Number(bw.price), hpx - hRisk * 0.75);
          } else if (hDir === 'SHORT' && sw && Number(sw.price) > 0 && Number(sw.price) > hpx) {
            hEntry = Math.min(Number(sw.price), hpx + hRisk * 0.75);
          }
          if (Math.abs(hEntry - hpx) <= 0.45) hType = hDir === 'LONG' ? 'BUY MARKET (HEATMAP MAGNET)' : 'SELL MARKET (HEATMAP MAGNET)';
          const hSl = hDir === 'LONG' ? (hEntry - hRisk) : (hEntry + hRisk);
          const hTp1 = hDir === 'LONG' ? (hEntry + hRisk * 2) : (hEntry - hRisk * 2);
          const hTp2 = hDir === 'LONG' ? (hEntry + hRisk * 3) : (hEntry - hRisk * 3);
          hmEntryEl.innerHTML = _buildStrategyEntryCard(
            'heatmap', '🔥 Liquidity Heatmap', activeTf, hpx, hDir, hType, hEntry, hSl, hTp1, hTp2, Number(pred.confidencePct || 65),
            (pred.headline || 'Liquidity Wall Strategy') + ' • Target Magnet: ' + _fmtPx(pred.targetPrice)
          );
          const hmListEl = document.getElementById('hmTabEntryList');
          if (hmListEl) hmListEl.innerHTML = _buildStrategyEntryListTable('heatmap', '🔥 Liquidity Heatmap', mtf, activeTf);
        }

        cardsEl.innerHTML = \`
          <!-- Card 1: Prediction -->
          <div class="rounded-xl border p-3 space-y-2 mono \${predBorder}">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-black uppercase text-violet-300">🔮 NEXT-MOVE PREDICTION (\${activeTf.toUpperCase()})</span>
              <span class="px-2 py-0.5 rounded text-[10px] font-black \${predBadgeCls}">\${pred.confidencePct}% CONF</span>
            </div>
            <div class="text-sm font-black text-white">\${isBull ? '🟢 ' : isBear ? '🔴 ' : '⚖️ '}\${pred.headline}</div>
            <div class="text-[11px] text-slate-300 leading-relaxed">\${pred.detail}</div>
            <div class="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-800/70 text-[10px]">
              <div><span class="text-slate-400 block">TARGET MAGNET</span><span class="text-amber-300 font-black">$\${Number(pred.targetPrice || 0).toFixed(2)} (\${pred.targetLabel})</span></div>
              <div><span class="text-slate-400 block">INVALIDATION</span><span class="text-rose-300 font-bold">$\${Number(pred.invalidationPrice || 0).toFixed(2)}</span></div>
            </div>
          </div>

          <!-- Card 2: Buyer vs Seller Volume -->
          <div class="rounded-xl border border-slate-800 bg-slate-950/85 p-3 space-y-2 mono">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-black uppercase text-sky-300">⚖️ BUYER vs SELLER VOLUME</span>
              <span class="px-1.5 py-0.5 rounded text-[10px] font-black \${hm.dominantSide === 'BUYERS' ? 'bg-emerald-500/20 text-emerald-300' : hm.dominantSide === 'SELLERS' ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-300'}">\${hm.dominantSide || 'BALANCED'}</span>
            </div>
            <div class="flex items-center gap-2 text-[11px]">
              <span class="text-emerald-400 font-black">🟢 \${bPct}%</span>
              <div class="flex-1 h-2.5 rounded-full overflow-hidden bg-slate-800 flex">
                <div class="h-full bg-emerald-400" style="width: \${bPct}%"></div>
                <div class="h-full bg-rose-500" style="width: \${sPct}%"></div>
              </div>
              <span class="text-rose-400 font-black">🔴 \${sPct}%</span>
            </div>
            <div class="grid grid-cols-3 gap-1.5 text-[10px]">
              <div class="p-1.5 rounded bg-emerald-500/10 border border-emerald-500/25"><span class="text-slate-400 block">BUY VOL</span><span class="text-emerald-300 font-black">\${rBuy.toLocaleString()}</span></div>
              <div class="p-1.5 rounded bg-rose-500/10 border border-rose-500/25"><span class="text-slate-400 block">SELL VOL</span><span class="text-rose-300 font-black">\${rSell.toLocaleString()}</span></div>
              <div class="p-1.5 rounded bg-slate-900 border border-slate-700"><span class="text-slate-400 block">NET Δ</span><span class="\${rNet >= 0 ? 'text-emerald-300' : 'text-rose-300'} font-black">\${rNet >= 0 ? '+' : ''}\${rNet.toLocaleString()}</span></div>
            </div>
            <div class="text-[10px] text-amber-300 font-bold truncate">\${hm.volumeVerdict || ''}</div>
          </div>

          <!-- Card 3: Key Liquidity Walls -->
          <div class="rounded-xl border border-slate-800 bg-slate-950/85 p-3 space-y-2 mono">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-black uppercase text-amber-300">🔥 KEY LIQUIDITY WALLS</span>
              <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300">\${(hm.valueAreaPosition || 'IN_VALUE_AREA').replace(/_/g, ' ')}</span>
            </div>
            <div class="grid grid-cols-3 gap-1.5 text-[10px]">
              <div class="p-1.5 rounded bg-amber-500/10 border border-amber-500/30"><span class="text-slate-400 block">POC</span><span class="text-amber-300 font-black">$\${Number(hm.pocPrice || 0).toFixed(2)}</span></div>
              <div class="p-1.5 rounded bg-slate-900 border border-slate-800"><span class="text-slate-400 block">VAH</span><span class="text-slate-200 font-bold">$\${Number(hm.vahPrice || 0).toFixed(2)}</span></div>
              <div class="p-1.5 rounded bg-slate-900 border border-slate-800"><span class="text-slate-400 block">VAL</span><span class="text-slate-200 font-bold">$\${Number(hm.valPrice || 0).toFixed(2)}</span></div>
            </div>
            <div class="space-y-1 text-[10px]">
              <div class="flex items-center justify-between"><span class="text-rose-300 font-bold">🔴 Top Sell Wall (BSL)</span><span class="text-white font-black">\${sw ? ('$' + Number(sw.price).toFixed(2) + ' (' + sw.intensity + '% · +$' + Number(sw.distanceDollars).toFixed(1) + ')') : 'Clear Above'}</span></div>
              <div class="flex items-center justify-between"><span class="text-emerald-300 font-bold">🟢 Top Buy Wall (SSL)</span><span class="text-white font-black">\${bw ? ('$' + Number(bw.price).toFixed(2) + ' (' + bw.intensity + '% · -$' + Number(bw.distanceDollars).toFixed(1) + ')') : 'Clear Below'}</span></div>
            </div>
            <div class="text-[10px] \${hm.entryHeatConfluence ? 'text-amber-300 font-bold' : 'text-slate-400'} truncate">\${hm.entryHeatConfluence ? '✓ ' : '○ '}\${hm.entryHeatNote || ''}</div>
          </div>
        \`;
      }

      // 2. Render 30-Level Thermal Depth Ladder (High -> Low)
      const ladderEl = document.getElementById('hmTabDepthLadder');
      const ladderMeta = document.getElementById('hmTabLadderMeta');
      if (ladderEl && hm && Array.isArray(hm.levels) && hm.levels.length > 0) {
        const livePx = Number((activeData && activeData.price) || (currentAnalysis && currentAnalysis.currentPrice) || 0);
        const lockEntry = Number((activeData && activeData.lockedZone && activeData.lockedZone.entry) || 0);
        const sortedLevels = [...hm.levels].sort((a, b) => b.midPrice - a.midPrice);
        if (ladderMeta) {
          ladderMeta.textContent = sortedLevels.length + ' Levels · Profile ' + (hm.profileBuyerPct || 50) + '% Buy / ' + (hm.profileSellerPct || 50) + '% Sell · RelVol ' + Number(hm.relativeVolume || 1).toFixed(2) + 'x';
        }
        ladderEl.innerHTML = sortedLevels.map((lv) => {
          const isLiveRow = livePx >= lv.priceLow && livePx <= lv.priceHigh;
          const isEntryRow = lockEntry > 0 && lockEntry >= lv.priceLow && lockEntry <= lv.priceHigh;
          const isSellWall = hm.nearestSellWall && Math.abs(lv.midPrice - hm.nearestSellWall.price) <= Math.max(0.5, (lv.priceHigh - lv.priceLow) * 0.6);
          const isBuyWall = hm.nearestBuyWall && Math.abs(lv.midPrice - hm.nearestBuyWall.price) <= Math.max(0.5, (lv.priceHigh - lv.priceLow) * 0.6);
          const totalV = Math.max(1, Number(lv.totalVolume || 1));
          const bShare = Math.round((Number(lv.buyVolume || 0) / totalV) * 100);
          const sShare = 100 - bShare;
          const heat = Math.max(4, Math.min(100, Number(lv.heatIntensity || 0)));
          const isAbove = livePx > 0 && lv.midPrice > livePx;

          const rowBg = isLiveRow
            ? 'bg-sky-500/20 border-sky-400/70'
            : lv.isPoc
            ? 'bg-amber-500/15 border-amber-400/50'
            : isSellWall
            ? 'bg-rose-500/15 border-rose-500/45'
            : isBuyWall
            ? 'bg-emerald-500/15 border-emerald-500/45'
            : 'bg-slate-900/60 border-slate-800/70';

          const badges = [];
          if (isLiveRow) badges.push('<span class="px-1.5 py-0.2 rounded bg-sky-400 text-slate-950 font-black text-[9px]">⚡ LIVE</span>');
          if (isEntryRow) badges.push('<span class="px-1.5 py-0.2 rounded bg-amber-300 text-slate-950 font-black text-[9px]">📍 ENTRY</span>');
          if (lv.isPoc) badges.push('<span class="px-1.5 py-0.2 rounded bg-amber-500/30 text-amber-200 border border-amber-400/50 font-black text-[9px]">🔥 POC</span>');
          if (isSellWall) badges.push('<span class="px-1.5 py-0.2 rounded bg-rose-500/30 text-rose-200 font-black text-[9px]">🔴 BSL WALL</span>');
          if (isBuyWall) badges.push('<span class="px-1.5 py-0.2 rounded bg-emerald-500/30 text-emerald-200 font-black text-[9px]">🟢 SSL WALL</span>');
          if (!lv.isPoc && !isSellWall && !isBuyWall && lv.tag) badges.push('<span class="px-1 py-0.2 rounded bg-slate-800 text-slate-300 text-[9px]">' + lv.tag + '</span>');

          const heatBarColor = lv.isPoc
            ? 'bg-amber-400'
            : isAbove
            ? (heat >= 65 ? 'bg-rose-500' : 'bg-rose-500/50')
            : (heat >= 65 ? 'bg-emerald-400' : 'bg-teal-500/50');

          return \`
            <div class="grid grid-cols-12 items-center gap-2 px-2 py-1 rounded border \${rowBg}">
              <div class="col-span-3 sm:col-span-2 font-bold \${isLiveRow ? 'text-sky-300' : lv.isPoc ? 'text-amber-300' : 'text-slate-200'}">$\${Number(lv.midPrice).toFixed(2)}</div>
              <div class="col-span-4 sm:col-span-4 flex items-center gap-1.5">
                <div class="flex-1 h-2.5 rounded bg-slate-950 overflow-hidden flex border border-slate-800">
                  <div class="h-full \${heatBarColor}" style="width: \${heat}%"></div>
                </div>
                <span class="w-8 text-right text-[10px] font-bold \${heat >= 70 ? 'text-amber-300' : 'text-slate-400'}">\${heat}%</span>
              </div>
              <div class="col-span-3 sm:col-span-3 flex items-center gap-1">
                <div class="flex-1 h-2 rounded bg-slate-950 overflow-hidden flex">
                  <div class="h-full bg-emerald-400" style="width: \${bShare}%"></div>
                  <div class="h-full bg-rose-500" style="width: \${sShare}%"></div>
                </div>
                <span class="text-[9px] text-slate-300 w-14 text-right">B\${bShare}/S\${sShare}</span>
              </div>
              <div class="col-span-2 sm:col-span-3 flex items-center justify-end gap-1 flex-wrap">
                \${badges.join('')}
                <span class="text-[9px] hidden md:inline \${lv.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}">\${lv.delta >= 0 ? '+' : ''}\${Math.round(lv.delta).toLocaleString()}</span>
              </div>
            </div>
          \`;
        }).join('');
      }

      // 3. Render 6-Timeframe Heatmap & Prediction Comparison Matrix
      const matrixEl = document.getElementById('hmTabMtfMatrix');
      if (matrixEl) {
        matrixEl.innerHTML = order.map((tf) => {
          const r = mtf.timeframes[tf];
          const h = r && r.volumeHeatmap;
          if (!h) return '';
          const pred = h.prediction || { bias: 'RANGE_CHOP', confidencePct: 50, targetPrice: h.pocPrice || 0, headline: 'Range' };
          const bPct = typeof h.buyerPressurePct === 'number' ? h.buyerPressurePct : 50;
          const sPct = typeof h.sellerPressurePct === 'number' ? h.sellerPressurePct : (100 - bPct);
          const isSel = tf === activeTf;
          const pCls = pred.bias === 'BULLISH'
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
            : pred.bias === 'BEARISH'
            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            : 'bg-amber-500/15 text-amber-300 border-amber-500/35';

          return \`
            <div onclick="switchTimeframe('\${tf}')" class="cursor-pointer rounded-xl border p-2.5 transition-all mono text-[10px] space-y-1.5 bg-slate-950/85 hover:bg-slate-900 \${isSel ? 'border-amber-400 ring-1 ring-amber-400/50' : 'border-slate-800'}">
              <div class="flex items-center justify-between gap-1.5">
                <div class="flex items-center gap-1.5">
                  <span class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-black">\${tf.toUpperCase()}</span>
                  <span class="text-slate-400 font-bold">\${(h.valueAreaPosition || '').replace(/_/g, ' ')}</span>
                </div>
                <span class="px-1.5 py-0.5 rounded border font-black \${pCls}">\${pred.bias === 'BULLISH' ? '🟢 BULL' : pred.bias === 'BEARISH' ? '🔴 BEAR' : '⚖️ CHOP'} \${pred.confidencePct}%</span>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="text-emerald-400 font-bold">B \${bPct}%</span>
                <div class="flex-1 h-1.5 rounded-full overflow-hidden bg-slate-800 flex">
                  <div class="h-full bg-emerald-400" style="width: \${bPct}%"></div>
                  <div class="h-full bg-rose-500" style="width: \${sPct}%"></div>
                </div>
                <span class="text-rose-400 font-bold">S \${sPct}%</span>
                <span class="text-slate-400">(\${Number(h.relativeVolume || 1).toFixed(2)}x)</span>
              </div>
              <div class="flex items-center justify-between text-slate-300">
                <span>POC <b class="text-amber-300">$\${Number(h.pocPrice || 0).toFixed(2)}</b></span>
                <span class="truncate ml-2 text-right">Target <b class="text-white">$\${Number(pred.targetPrice || 0).toFixed(2)}</b></span>
              </div>
              <div class="flex items-center justify-between text-[9px] text-slate-400 pt-1 border-t border-slate-800/70">
                <span class="text-rose-300 truncate">🔴 \${h.nearestSellWall ? ('$' + Number(h.nearestSellWall.price).toFixed(1) + ' (' + h.nearestSellWall.intensity + '%)') : 'Clear'}</span>
                <span class="text-emerald-300 truncate">🟢 \${h.nearestBuyWall ? ('$' + Number(h.nearestBuyWall.price).toFixed(1) + ' (' + h.nearestBuyWall.intensity + '%)') : 'Clear'}</span>
              </div>
            </div>
          \`;
        }).join('');
      }
    }

    function getResponsiveChartHeight() {
      const w = window.innerWidth;
      const h = (window.visualViewport && window.visualViewport.height) ? window.visualViewport.height : window.innerHeight;
      if (isChartFocusMode) {
        const priceEl = document.getElementById('priceChart');
        if (priceEl) {
          const topOffset = priceEl.getBoundingClientRect().top;
          const avail = Math.floor(h - topOffset - (w < 640 ? 10 : 14));
          if (avail >= 240) return avail;
        }
        return Math.max(320, Math.floor(h - (w < 640 ? 135 : 145)));
      }
      if (w < 640) {
        if (h < 520) return Math.max(260, h - 110); // Mobile landscape
        return Math.max(400, Math.min(480, Math.round(h * 0.54))); // Mobile portrait
      }
      return currentChartHeight;
    }

    let currentChartHeight = window.innerWidth < 640 ? 430 : 620;
    let isChartFocusMode = false;
    let smartMoneyOverlayFilter = 'ALL';

    function syncChartCanvasSize(refit) {
      const priceEl = document.getElementById('priceChart');
      if (!priceEl) return;
      const h = getResponsiveChartHeight();
      priceEl.style.height = h + 'px';
      if (priceChart && priceEl.clientWidth > 0) {
        priceChart.applyOptions({ height: h, width: priceEl.clientWidth });
        if (refit) {
          if (typeof resetChartZoom === 'function') resetChartZoom();
          else priceChart.timeScale().fitContent();
        }
        if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
      }
    }

    function setChartHeight(h, silent) {
      if (!isChartFocusMode) currentChartHeight = h;
      const priceEl = document.getElementById('priceChart');
      if (priceEl) {
        priceEl.style.height = h + 'px';
      }
      if (priceChart && priceEl) {
        priceChart.applyOptions({ height: h, width: priceEl.clientWidth });
        if (typeof resetChartZoom === 'function') resetChartZoom();
        else priceChart.timeScale().fitContent();
        if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
      }
      const b560 = document.getElementById('btnSize560');
      const b680 = document.getElementById('btnSize680');
      const b820 = document.getElementById('btnSize820');
      if (b560) b560.className = h === 560 ? 'px-1.5 py-0.5 rounded font-black bg-slate-800 text-amber-300 transition' : 'px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';
      if (b680) b680.className = h === 680 ? 'px-1.5 py-0.5 rounded font-black bg-slate-800 text-amber-300 transition' : 'px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';
      if (b820) b820.className = h === 820 ? 'px-1.5 py-0.5 rounded font-black bg-slate-800 text-amber-300 transition' : 'px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';
      if (!silent) showToast('📐 Chart Height: ' + h + 'px');
    }

    function syncFullscreenChrome() {
      const strip = document.getElementById('chartSmartMoneyStrip');
      const conf5Bar = document.getElementById('confirmation5Bar');
      const tbWrap = document.getElementById('chartToolbarWrap');
      const tbCtrl = document.getElementById('chartToolbarControls');
      const mobBar = document.getElementById('mobileBottomBar');
      const vh = (window.visualViewport && window.visualViewport.height) ? window.visualViewport.height : window.innerHeight;
      const isCompactLandscapeFs = isChartFocusMode && vh < 560;

      if (mobBar) mobBar.style.display = isChartFocusMode ? 'none' : '';
      if (strip) strip.style.display = isCompactLandscapeFs ? 'none' : '';
      if (conf5Bar) conf5Bar.style.display = isCompactLandscapeFs ? 'none' : '';
      if (tbWrap) {
        if (isCompactLandscapeFs) {
          tbWrap.className = 'flex flex-row flex-nowrap items-center gap-1.5 border-b border-slate-800/80 pb-1.5 overflow-x-auto scrollbar-none shrink-0';
        } else {
          tbWrap.className = 'flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-1.5 sm:gap-2 border-b border-slate-800/80 pb-2 shrink-0';
        }
      }
      if (tbCtrl) {
        if (isCompactLandscapeFs) {
          tbCtrl.className = 'flex items-center gap-1 flex-nowrap shrink-0';
        } else {
          tbCtrl.className = 'flex items-center gap-1.5 flex-nowrap overflow-x-auto scrollbar-none pb-0.5 sm:pb-0 sm:flex-wrap';
        }
      }
    }

    function applyChartFocusModeState(enable, requestNativeFs) {
      isChartFocusMode = Boolean(enable);
      const wrapper = document.getElementById('chartPanelWrapper');
      const fsMarketBar = document.getElementById('fsMarketBar');
      const btn = document.getElementById('btnChartFocus');
      const label = document.getElementById('btnChartFocusLabel');

      if (isChartFocusMode) {
        if (wrapper) {
          wrapper.classList.add('fixed', 'inset-0', 'z-50', 'rounded-none', 'bg-[#07090e]', 'h-[100dvh]', 'w-[100vw]', 'overflow-hidden');
          wrapper.classList.remove('rounded-xl');
        }
        if (fsMarketBar) fsMarketBar.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        if (btn) btn.className = 'px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-black bg-amber-400 text-slate-950 transition flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap';
        if (label) label.textContent = window.innerWidth < 640 ? 'Exit' : 'Exit Fullscreen';
        syncFullscreenChrome();
        if (requestNativeFs && wrapper && typeof wrapper.requestFullscreen === 'function' && !document.fullscreenElement) {
          try {
            const p = wrapper.requestFullscreen();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch {}
        }
        requestAnimationFrame(() => {
          syncChartCanvasSize(true);
          setTimeout(() => syncChartCanvasSize(false), 140);
        });
        showToast('⛶ Chart Fullscreen ON');
      } else {
        if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          try {
            const p = document.exitFullscreen();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch {}
        }
        if (wrapper) {
          wrapper.classList.remove('fixed', 'inset-0', 'z-50', 'rounded-none', 'bg-[#07090e]', 'h-[100dvh]', 'w-[100vw]', 'overflow-hidden');
          wrapper.classList.add('rounded-xl');
        }
        if (fsMarketBar) fsMarketBar.classList.add('hidden');
        document.body.style.overflow = '';
        if (btn) btn.className = 'px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-black bg-amber-400/20 border border-amber-400/50 text-amber-300 hover:bg-amber-400/30 transition flex items-center gap-1 shrink-0 whitespace-nowrap';
        if (label) label.textContent = 'Fullscreen';
        syncFullscreenChrome();
        requestAnimationFrame(() => {
          syncChartCanvasSize(true);
          setTimeout(() => syncChartCanvasSize(false), 120);
        });
        showToast('Standard View');
      }
    }

    function toggleChartFocusMode() {
      applyChartFocusModeState(!isChartFocusMode, true);
    }

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && isChartFocusMode) {
        applyChartFocusModeState(false, false);
      } else if (document.fullscreenElement && isChartFocusMode) {
        setTimeout(() => syncChartCanvasSize(true), 80);
      }
    });

    function setSmartMoneyOverlayFilter(filter) {
      smartMoneyOverlayFilter = filter;
      const btnAll = document.getElementById('smFilterAll');
      const btnFvg = document.getElementById('smFilterFvg');
      const btnOb = document.getElementById('smFilterOb');
      const btnSig = document.getElementById('smFilterSig');

      const activeCls = 'px-2 py-0.5 rounded font-black bg-amber-400 text-slate-950 transition';
      const inactiveCls = 'px-2 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';

      if (btnAll) btnAll.className = filter === 'ALL' ? activeCls : inactiveCls;
      if (btnFvg) btnFvg.className = filter === 'FVG' ? activeCls : inactiveCls;
      if (btnOb) btnOb.className = filter === 'OB' ? activeCls : inactiveCls;
      if (btnSig) btnSig.className = filter === 'SIGNALS' ? activeCls : inactiveCls;

      if (currentAnalysis) {
        updateChartSmartMoneyMarkers(currentAnalysis);
      }
      showToast('🏷️ Overlay: ' + filter);
    }

    function updateChartSmartMoneyMarkers(data) {
      if (!candleSeries || !data) return;
      if (chartStyle === 'clean-white') {
        try { candleSeries.setMarkers([]); } catch {}
        updateSmartMoneyTelemetryStrip(data);
        if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
        return;
      }
      const markers = [];
      const candles = data.series || [];
      const minTime = candles[0]?.time ?? 0;

      // 1. Historical Signals (Strict Stand-Aside filter: Grade A / A+ only)
      if (smartMoneyOverlayFilter === 'ALL' || smartMoneyOverlayFilter === 'SIGNALS') {
        const sigs = (data.historicalSignals || []).filter((s) => s.time >= minTime && (s.grade === 'A+' || s.grade === 'A'));
        for (let i = 0; i < sigs.length; i++) {
          const s = sigs[i];
          markers.push({
            time: s.time,
            position: s.type === 'BUY' ? 'belowBar' : 'aboveBar',
            color: s.type === 'BUY' ? '#10b981' : '#f43f5e',
            shape: s.type === 'BUY' ? 'arrowUp' : 'arrowDown',
            text: (s.grade || 'A') + ' ' + s.type,
          });
        }
      }

      // 2. Fair Value Gaps (FVGs)
      if (data.smartMoney && Array.isArray(data.smartMoney.fvgs)) {
        if (smartMoneyOverlayFilter === 'ALL' || smartMoneyOverlayFilter === 'FVG') {
          const fvgs = data.smartMoney.fvgs.filter((f) => f.time >= minTime);
          for (let i = 0; i < fvgs.length; i++) {
            const f = fvgs[i];
            const isBull = f.direction === 'BULLISH';
            markers.push({
              time: f.time,
              position: isBull ? 'belowBar' : 'aboveBar',
              color: isBull ? '#34d399' : '#fb7185',
              shape: 'circle',
              text: (isBull ? '+FVG' : '-FVG') + (f.isMitigated ? '' : ' 🔥'),
            });
          }
        }
      }

      // 3. Order Blocks (OBs)
      if (data.smartMoney && Array.isArray(data.smartMoney.orderBlocks)) {
        if (smartMoneyOverlayFilter === 'ALL' || smartMoneyOverlayFilter === 'OB') {
          const obs = data.smartMoney.orderBlocks.filter((o) => o.time >= minTime);
          for (let i = 0; i < obs.length; i++) {
            const o = obs[i];
            const isBull = o.direction === 'BULLISH';
            markers.push({
              time: o.time,
              position: isBull ? 'belowBar' : 'aboveBar',
              color: isBull ? '#a855f7' : '#e11d48',
              shape: 'square',
              text: isBull ? 'BULL OB' : 'BEAR OB',
            });
          }
        }
      }

      // 4. Inversion Fair Value Gaps (iFVGs)
      if (data.smartMoney && Array.isArray(data.smartMoney.ifvgs)) {
        if (smartMoneyOverlayFilter === 'ALL' || smartMoneyOverlayFilter === 'FVG') {
          const ifvgs = data.smartMoney.ifvgs.filter((f) => f.time >= minTime);
          for (let i = 0; i < ifvgs.length; i++) {
            const f = ifvgs[i];
            const isBull = f.direction === 'BULLISH';
            markers.push({
              time: f.time,
              position: isBull ? 'belowBar' : 'aboveBar',
              color: isBull ? '#14b8a6' : '#f43f5e',
              shape: 'circle',
              text: isBull ? '+iFVG' : '-iFVG',
            });
          }
        }
      }

      // 5. Liquidity Sweeps
      if (data.smartMoney && Array.isArray(data.smartMoney.sweeps)) {
        if (smartMoneyOverlayFilter === 'ALL') {
          const swps = data.smartMoney.sweeps.filter((w) => w.time >= minTime);
          for (let i = 0; i < swps.length; i++) {
            const w = swps[i];
            markers.push({
              time: w.time,
              position: w.direction === 'BULLISH' ? 'belowBar' : 'aboveBar',
              color: '#fbbf24',
              shape: w.direction === 'BULLISH' ? 'arrowUp' : 'arrowDown',
              text: '⚡ SWEEP',
            });
          }
        }
      }

      // 6. Market Structure Shift (MSS)
      if (data.smartMoney && Array.isArray(data.smartMoney.mssList)) {
        if (smartMoneyOverlayFilter === 'ALL') {
          const mss = data.smartMoney.mssList.filter((m) => m.time >= minTime);
          for (let i = 0; i < mss.length; i++) {
            const m = mss[i];
            const isBull = m.direction === 'BULLISH';
            markers.push({
              time: m.time,
              position: isBull ? 'belowBar' : 'aboveBar',
              color: '#06b6d4',
              shape: isBull ? 'arrowUp' : 'arrowDown',
              text: isBull ? 'MSS ↑' : 'MSS ↓',
            });
          }
        }
      }

      // 7. Break of Structure (BOS)
      if (data.smartMoney && Array.isArray(data.smartMoney.bosList)) {
        if (smartMoneyOverlayFilter === 'ALL') {
          const bos = data.smartMoney.bosList.filter((b) => b.time >= minTime);
          for (let i = 0; i < bos.length; i++) {
            const b = bos[i];
            const isBull = b.direction === 'BULLISH';
            markers.push({
              time: b.time,
              position: isBull ? 'belowBar' : 'aboveBar',
              color: '#3b82f6',
              shape: isBull ? 'arrowUp' : 'arrowDown',
              text: isBull ? 'BOS ↑' : 'BOS ↓',
            });
          }
        }
      }

      // 8. Change In State of Delivery (CISD)
      if (data.smartMoney && Array.isArray(data.smartMoney.cisdList)) {
        if (smartMoneyOverlayFilter === 'ALL') {
          const cisd = data.smartMoney.cisdList.filter((c) => c.time >= minTime);
          for (let i = 0; i < cisd.length; i++) {
            const c = cisd[i];
            const isBull = c.direction === 'BULLISH';
            markers.push({
              time: c.time,
              position: isBull ? 'belowBar' : 'aboveBar',
              color: '#6366f1',
              shape: 'square',
              text: isBull ? 'CISD ↑' : 'CISD ↓',
            });
          }
        }
      }

      // 9. SMT Divergence (XAU vs XAG)
      if (data.smartMoney && Array.isArray(data.smartMoney.smtMarkers)) {
        if (smartMoneyOverlayFilter === 'ALL') {
          const smts = data.smartMoney.smtMarkers.filter((s) => s.time >= minTime);
          for (let i = 0; i < smts.length; i++) {
            const s = smts[i];
            markers.push({
              time: s.time,
              position: s.direction === 'BULLISH' ? 'belowBar' : 'aboveBar',
              color: '#eab308',
              shape: s.direction === 'BULLISH' ? 'arrowUp' : 'arrowDown',
              text: 'SMT DIV',
            });
          }
        }
      }

      markers.sort((a, b) => a.time - b.time);
      try {
        candleSeries.setMarkers(markers);
      } catch (err) {
        console.warn('setMarkers error:', err);
      }

      updateSmartMoneyTelemetryStrip(data);
    }

    function updateSmartMoneyTelemetryStrip(data) {
      if (!data || !data.smartMoney) return;
      const sm = data.smartMoney;

      // 1. Sweep Card
      const swText = document.getElementById('chartActiveSweepText');
      const swBadge = document.getElementById('chartActiveSweepBadge');
      if (sm.sweeps && sm.sweeps.length > 0) {
        const lastSw = sm.sweeps[sm.sweeps.length - 1];
        if (swText) swText.textContent = lastSw.subText || 'Liquidity sweep confirmed';
        if (swBadge) {
          swBadge.textContent = 'PURGED';
          swBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0';
        }
      } else {
        if (swText) swText.textContent = 'Scanning sweeps...';
        if (swBadge) { swBadge.textContent = 'READY'; swBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-500 shrink-0'; }
      }

      // 2. MSS Card
      const mssText = document.getElementById('chartActiveMssText');
      const mssBadge = document.getElementById('chartActiveMssBadge');
      if (sm.mssList && sm.mssList.length > 0) {
        const lastMss = sm.mssList[sm.mssList.length - 1];
        if (mssText) mssText.textContent = lastMss.subText || 'Market Structure Shifted';
        if (mssBadge) {
          mssBadge.textContent = lastMss.direction === 'BULLISH' ? 'BULL MSS' : 'BEAR MSS';
          mssBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shrink-0';
        }
      } else {
        if (mssText) mssText.textContent = 'Scanning MSS...';
        if (mssBadge) { mssBadge.textContent = 'READY'; mssBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-500 shrink-0'; }
      }

      // 3. BOS Card
      const bosText = document.getElementById('chartActiveBosText');
      const bosBadge = document.getElementById('chartActiveBosBadge');
      if (sm.activeBos && sm.activeBos.confirmed) {
        if (bosText) bosText.textContent = sm.activeBos.statusText || 'Trend continuation break';
        if (bosBadge) {
          bosBadge.textContent = 'BOS CONFIRMED';
          bosBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 shrink-0';
        }
      } else if (sm.bosList && sm.bosList.length > 0) {
        const lastBos = sm.bosList[sm.bosList.length - 1];
        if (bosText) bosText.textContent = lastBos.subText || 'Structure Break Confirmed';
        if (bosBadge) {
          bosBadge.textContent = lastBos.direction === 'BULLISH' ? 'BULL BOS' : 'BEAR BOS';
          bosBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 shrink-0';
        }
      } else {
        if (bosText) bosText.textContent = 'Trend continuation';
        if (bosBadge) { bosBadge.textContent = 'READY'; bosBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-500 shrink-0'; }
      }

      // 4. iFVG Card
      const ifvgText = document.getElementById('chartActiveIfvgText');
      const ifvgBadge = document.getElementById('chartActiveIfvgBadge');
      if (sm.activeIfvg) {
        const ai = sm.activeIfvg;
        if (ifvgText) ifvgText.textContent = (ai.direction === 'BULLISH' ? '🟢 Bull iFVG $' : '🔴 Bear iFVG $') + ai.low.toFixed(2) + ' - $' + ai.high.toFixed(2) + ' (CE: $' + ai.cePrice.toFixed(2) + ')';
        if (ifvgBadge) {
          ifvgBadge.textContent = ai.direction === 'BULLISH' ? 'SUPPORT' : 'RESISTANCE';
          ifvgBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-teal-500/20 text-teal-300 border border-teal-500/40 shrink-0';
        }
      } else if (sm.activeFvg) {
        const af = sm.activeFvg;
        if (ifvgText) ifvgText.textContent = (af.direction === 'BULLISH' ? '🟢 FVG ' : '🔴 FVG ') + '$' + af.low.toFixed(1) + '-$' + af.high.toFixed(1) + ' (CE $' + af.cePrice.toFixed(1) + ')';
        if (ifvgBadge) {
          ifvgBadge.textContent = af.isMitigated ? 'MITIGATED' : '🔥 UNFILLED';
          ifvgBadge.className = af.isMitigated ? 'mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-400 shrink-0' : 'mono text-[8px] font-black px-1 py-0.2 rounded bg-amber-400 text-slate-950 shrink-0';
        }
      } else {
        if (ifvgText) ifvgText.textContent = 'No active iFVG';
        if (ifvgBadge) { ifvgBadge.textContent = 'CLEAR'; ifvgBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-500 shrink-0'; }
      }

      // 5. CISD Card
      const cisdText = document.getElementById('chartActiveCisdText');
      const cisdBadge = document.getElementById('chartActiveCisdBadge');
      if (sm.activeCisd && sm.activeCisd.detected) {
        if (cisdText) cisdText.textContent = sm.activeCisd.statusText;
        if (cisdBadge) {
          cisdBadge.textContent = sm.activeCisd.direction === 'BULLISH_CISD' ? 'BULL CISD' : 'BEAR CISD';
          cisdBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shrink-0';
        }
      } else {
        if (cisdText) cisdText.textContent = 'Delivery state steady';
        if (cisdBadge) { cisdBadge.textContent = 'STEADY'; cisdBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-500 shrink-0'; }
      }

      // 6. SMT Divergence Card
      const smtText = document.getElementById('chartActiveSmtText');
      const smtBadge = document.getElementById('chartActiveSmtBadge');
      if (sm.activeSmt && sm.activeSmt.detected) {
        if (smtText) smtText.textContent = sm.activeSmt.statusText;
        if (smtBadge) {
          smtBadge.textContent = sm.activeSmt.type === 'BULLISH_SMT' ? 'BULL SMT 🔥' : 'BEAR SMT ⚡';
          smtBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-yellow-400 text-slate-950 shrink-0';
        }
      } else {
        if (smtText) smtText.textContent = 'XAU & XAG in sync';
        if (smtBadge) { smtBadge.textContent = 'SYNC'; smtBadge.className = 'mono text-[8px] font-black px-1 py-0.2 rounded bg-slate-800 text-slate-500 shrink-0'; }
      }
    }

    function syncChartToolbarButtons() {
      const styleBtn = document.getElementById('toggleChartStyleBtn');
      const isClean = chartStyle === 'clean-white';
      if (styleBtn) {
        styleBtn.textContent = isClean ? '🤍 Clean SMC' : '🌙 Dark Pro';
        styleBtn.className = isClean
          ? 'px-2 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-black bg-white text-slate-900 border border-slate-300 shadow-sm transition hover:bg-slate-100 shrink-0 whitespace-nowrap'
          : 'px-2 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-black bg-slate-900 text-amber-300 border border-amber-400/50 transition hover:bg-slate-800 shrink-0 whitespace-nowrap';
      }
      const priceEl = document.getElementById('priceChart');
      if (priceEl) {
        if (isClean) {
          priceEl.classList.remove('bg-slate-950/80', 'border-slate-900');
          priceEl.classList.add('bg-white', 'border-slate-200');
        } else {
          priceEl.classList.remove('bg-white', 'border-slate-200');
          priceEl.classList.add('bg-slate-950/80', 'border-slate-900');
        }
      }
      const volBtn = document.getElementById('toggleVolumeBtn');
      if (volBtn) {
        volBtn.textContent = '📊 Vol: ' + (showVolume ? 'ON' : 'OFF');
        volBtn.className = showVolume
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/40 transition hover:bg-teal-500/30 shrink-0 whitespace-nowrap'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap';
      }
      const emaBtn = document.getElementById('toggleEmaBtn');
      if (emaBtn) {
        emaBtn.textContent = '📈 EMA: ' + (showEmaLines ? 'ON' : 'OFF');
        emaBtn.className = showEmaLines
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 transition hover:bg-sky-500/30 shrink-0 whitespace-nowrap'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap';
      }
      const sessBtn = document.getElementById('toggleSessionsBtn');
      if (sessBtn) {
        sessBtn.textContent = '🌏 Sessions: ' + (showSessions ? 'ON' : 'OFF');
        sessBtn.className = showSessions
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 transition hover:bg-amber-500/30 shrink-0 whitespace-nowrap'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap';
      }
      const lineBtn = document.getElementById('toggleLinesBtn');
      if (lineBtn) {
        lineBtn.textContent = 'Lines: ' + (showPriceLines ? 'ON' : 'OFF');
        lineBtn.className = showPriceLines
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 transition hover:bg-emerald-500/20 shrink-0 whitespace-nowrap'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap';
      }
    }

    function updateCleanLivePriceLine(price) {
      if (!candleSeries || !price || isNaN(price)) return;
      if (cleanLivePriceLine) {
        try { candleSeries.removePriceLine(cleanLivePriceLine); } catch {}
        cleanLivePriceLine = null;
      }
      if (chartStyle !== 'clean-white') return;
      try {
        cleanLivePriceLine = candleSeries.createPriceLine({
          price: Number(price),
          color: '#0f172a',
          lineWidth: 1,
          lineStyle: LightweightCharts.LineStyle.Dotted,
          axisLabelVisible: true,
          axisLabelColor: '#000000',
          axisLabelTextColor: '#ffffff',
          title: '',
        });
      } catch {}
    }

    function applyChartStyle() {
      syncChartToolbarButtons();
      if (!priceChart || !candleSeries) return;
      const isClean = chartStyle === 'clean-white';
      const isGold = currentSymbol === 'XAUUSD';
      const isMob = window.innerWidth < 640;

      if (isClean) {
        priceChart.applyOptions({
          layout: {
            background: { type: 'solid', color: '#ffffff' },
            textColor: '#334155',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif',
            fontSize: isMob ? 10 : 11,
          },
          grid: {
            vertLines: { visible: false, color: 'transparent' },
            horzLines: { visible: false, color: 'transparent' },
          },
          crosshair: {
            mode: LightweightCharts.CrosshairMode.Normal,
            vertLine: {
              color: 'rgba(15, 23, 42, 0.25)',
              width: 1,
              style: LightweightCharts.LineStyle.Dashed,
              labelBackgroundColor: '#0f172a',
            },
            horzLine: {
              color: 'rgba(15, 23, 42, 0.25)',
              width: 1,
              style: LightweightCharts.LineStyle.Dashed,
              labelBackgroundColor: '#0f172a',
            },
          },
          rightPriceScale: {
            borderVisible: false,
            borderColor: '#f1f5f9',
            scaleMargins: { top: isMob ? 0.16 : 0.12, bottom: 0.08 },
            alignLabels: true,
          },
          timeScale: {
            borderVisible: false,
            borderColor: '#e2e8f0',
            timeVisible: true,
            secondsVisible: false,
            rightOffset: isMob ? 16 : 30,
            barSpacing: isMob ? 6 : 7,
          },
        });
        candleSeries.applyOptions({
          upColor: '#1d3b8b',
          downColor: '#111827',
          borderUpColor: '#1d3b8b',
          borderDownColor: '#111827',
          wickUpColor: '#1d3b8b',
          wickDownColor: '#111827',
          priceLineVisible: false,
          lastValueVisible: false,
          priceFormat: {
            type: 'price',
            precision: isGold ? 3 : 2,
            minMove: isGold ? 0.001 : 0.01,
          },
        });
      } else {
        priceChart.applyOptions({
          layout: {
            background: { type: 'solid', color: '#05070d' },
            textColor: '#94a3b8',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 11,
          },
          grid: {
            vertLines: { visible: true, color: 'rgba(255, 255, 255, 0.035)' },
            horzLines: { visible: true, color: 'rgba(255, 255, 255, 0.035)' },
          },
          crosshair: {
            mode: LightweightCharts.CrosshairMode.Normal,
            vertLine: {
              color: 'rgba(251, 191, 36, 0.45)',
              width: 1,
              style: LightweightCharts.LineStyle.Dashed,
              labelBackgroundColor: '#1e293b',
            },
            horzLine: {
              color: 'rgba(251, 191, 36, 0.45)',
              width: 1,
              style: LightweightCharts.LineStyle.Dashed,
              labelBackgroundColor: '#1e293b',
            },
          },
          rightPriceScale: {
            borderVisible: true,
            borderColor: '#1e293b',
            scaleMargins: { top: 0.08, bottom: 0.18 },
            alignLabels: true,
          },
          timeScale: {
            borderVisible: true,
            borderColor: '#1e293b',
            timeVisible: true,
            secondsVisible: false,
            rightOffset: 12,
            barSpacing: 8,
          },
        });
        candleSeries.applyOptions({
          upColor: '#10b981',
          downColor: '#f43f5e',
          borderUpColor: '#10b981',
          borderDownColor: '#f43f5e',
          wickUpColor: '#10b981',
          wickDownColor: '#f43f5e',
          priceLineVisible: true,
          lastValueVisible: true,
          priceFormat: {
            type: 'price',
            precision: 2,
            minMove: 0.01,
          },
        });
      }

      if (currentAnalysis) {
        const liveP = lastKnownBid || currentAnalysis.currentPrice || (lastCandleBar && lastCandleBar.close);
        updateCleanLivePriceLine(liveP);
        if (volumeSeries) volumeSeries.setData(showVolume ? lastKnownVolumeData : []);
        if (currentAnalysis.series) {
          if (showEmaLines) {
            const e50 = [], e200 = [];
            currentAnalysis.series.forEach((pt) => {
              if (pt.ema50 !== null) e50.push({ time: pt.time, value: pt.ema50 });
              if (pt.ema200 !== null) e200.push({ time: pt.time, value: pt.ema200 });
            });
            if (ema50Series) ema50Series.setData(e50);
            if (ema200Series) ema200Series.setData(e200);
          } else {
            if (ema50Series) ema50Series.setData([]);
            if (ema200Series) ema200Series.setData([]);
          }
        }
        updateChartSmartMoneyMarkers(currentAnalysis);
        drawSetupPriceLines(currentAnalysis.tradeSetup, currentAnalysis.liquidityLevels);
        scheduleRRBoxOverlay();
      }
    }

    function toggleChartStyle() {
      chartStyle = chartStyle === 'clean-white' ? 'dark-pro' : 'clean-white';
      localStorage.setItem('chartStyle', chartStyle);
      const isClean = chartStyle === 'clean-white';
      showVolume = !isClean;
      showEmaLines = !isClean;
      showSessions = !isClean;
      showPriceLines = !isClean;
      applyChartStyle();
      showToast(isClean ? '🤍 Clean White Institutional SMC Chart Activated' : '🌙 Dark Pro Terminal Chart Activated');
    }

    async function reanalyzeLockedEntry() {
      try {
        await fetch('/api/reset-entry?symbol=' + encodeURIComponent(currentSymbol) + '&tf=' + encodeURIComponent(currentTf), { method: 'POST' });
        selectedRRSetup = null;
        showToast('🔄 Re-analyzing locked structural SMC entry...');
        await loadSignalData();
      } catch (e) {
        console.warn('reanalyzeLockedEntry failed:', e);
      }
    }

    function initCharts() {
      const priceEl = document.getElementById('priceChart');
      if (!priceEl) return;
      if (typeof LightweightCharts === 'undefined') {
        console.warn('LightweightCharts not ready yet, retrying in 500ms...');
        setTimeout(initCharts, 500);
        return;
      }
      try {
        const isClean = chartStyle === 'clean-white';
        const isGold = currentSymbol === 'XAUUSD';
        const isMobInit = window.innerWidth < 640;
        const initH = getResponsiveChartHeight();
        priceEl.style.height = initH + 'px';
        priceChart = LightweightCharts.createChart(priceEl, {
          layout: {
            background: { type: 'solid', color: isClean ? '#ffffff' : '#05070d' },
            textColor: isClean ? '#334155' : '#94a3b8',
            fontFamily: isClean ? '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif' : 'JetBrains Mono, monospace',
            fontSize: isMobInit ? 10 : 11,
          },
          grid: {
            vertLines: { visible: !isClean, color: isClean ? 'transparent' : 'rgba(255, 255, 255, 0.035)' },
            horzLines: { visible: !isClean, color: isClean ? 'transparent' : 'rgba(255, 255, 255, 0.035)' },
          },
          crosshair: {
            mode: LightweightCharts.CrosshairMode.Normal,
            vertLine: {
              color: isClean ? 'rgba(15, 23, 42, 0.25)' : 'rgba(251, 191, 36, 0.45)',
              width: 1,
              style: LightweightCharts.LineStyle.Dashed,
              labelBackgroundColor: isClean ? '#0f172a' : '#1e293b',
            },
            horzLine: {
              color: isClean ? 'rgba(15, 23, 42, 0.25)' : 'rgba(251, 191, 36, 0.45)',
              width: 1,
              style: LightweightCharts.LineStyle.Dashed,
              labelBackgroundColor: isClean ? '#0f172a' : '#1e293b',
            },
          },
          rightPriceScale: {
            borderVisible: !isClean,
            borderColor: isClean ? '#f1f5f9' : '#1e293b',
            scaleMargins: {
              top: isClean ? (isMobInit ? 0.16 : 0.12) : 0.08,
              bottom: isClean ? 0.08 : 0.18,
            },
            alignLabels: true,
          },
          timeScale: {
            borderVisible: !isClean,
            borderColor: isClean ? '#e2e8f0' : '#1e293b',
            timeVisible: true,
            secondsVisible: false,
            rightOffset: isClean ? (isMobInit ? 16 : 30) : (isMobInit ? 8 : 12),
            barSpacing: isClean ? (isMobInit ? 6 : 7) : (isMobInit ? 6 : 8),
          },
          handleScroll: {
            mouseWheel: true,
            pressedMouseMove: true,
            horzTouchDrag: true,
            vertTouchDrag: false,
          },
          handleScale: {
            axisPressedMouseMove: true,
            mouseWheel: true,
            pinch: true,
          },
          height: initH,
        });

        candleSeries = priceChart.addCandlestickSeries({
          upColor: isClean ? '#1d3b8b' : '#10b981',
          downColor: isClean ? '#111827' : '#f43f5e',
          borderUpColor: isClean ? '#1d3b8b' : '#10b981',
          borderDownColor: isClean ? '#111827' : '#f43f5e',
          wickUpColor: isClean ? '#1d3b8b' : '#10b981',
          wickDownColor: isClean ? '#111827' : '#f43f5e',
          priceLineVisible: !isClean,
          lastValueVisible: !isClean,
          priceFormat: {
            type: 'price',
            precision: (isClean && isGold) ? 3 : 2,
            minMove: (isClean && isGold) ? 0.001 : 0.01,
          },
        });
        syncChartToolbarButtons();

        // Institutional Volume Histogram Overlay (Bottom 18%)
        volumeSeries = priceChart.addHistogramSeries({
          color: '#26a69a',
          priceFormat: {
            type: 'volume',
          },
          priceScaleId: '',
          scaleMargins: {
            top: 0.82,
            bottom: 0,
          },
        });

        // Clean 2-Indicator Setup: 50 EMA (Purple) & 200 EMA (Sky Blue)
        ema50Series = priceChart.addLineSeries({ color: '#a855f7', lineWidth: 2, priceLineVisible: false, lastValueVisible: false });
        ema200Series = priceChart.addLineSeries({ color: '#38bdf8', lineWidth: 2, priceLineVisible: false, lastValueVisible: false });

        startCandleCountdownTimer();

        priceEl.style.position = 'relative';
        let rrCanvas = document.getElementById('rrBoxOverlay');
        if (!rrCanvas && priceEl) {
          rrCanvas = document.createElement('canvas');
          rrCanvas.id = 'rrBoxOverlay';
          rrCanvas.style.position = 'absolute';
          rrCanvas.style.top = '0';
          rrCanvas.style.left = '0';
          rrCanvas.style.width = '100%';
          rrCanvas.style.height = '100%';
          rrCanvas.style.pointerEvents = 'none';
          rrCanvas.style.zIndex = '5';
          priceEl.appendChild(rrCanvas);
        }

        priceChart.timeScale().subscribeVisibleTimeRangeChange(() => {
          if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
        });
        priceChart.timeScale().subscribeVisibleLogicalRangeChange(() => {
          if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
        });

        priceChart.subscribeCrosshairMove((param) => {
          const inspectPill = document.getElementById('chartInspectText');
          if (!inspectPill) return;
          if (!param || !param.time || !param.seriesPrices) {
            inspectPill.textContent = 'Move cursor over candles to inspect FVG, OB & levels';
            return;
          }
          const priceData = param.seriesPrices.get(candleSeries);
          if (!priceData) return;
          const o = priceData.open != null ? priceData.open.toFixed(2) : '--';
          const h = priceData.high != null ? priceData.high.toFixed(2) : '--';
          const l = priceData.low != null ? priceData.low.toFixed(2) : '--';
          const c = priceData.close != null ? priceData.close.toFixed(2) : '--';
          const diff = (priceData.close - priceData.open).toFixed(2);
          const sign = priceData.close >= priceData.open ? '+' : '';
          inspectPill.textContent = 'O: $' + o + ' H: $' + h + ' L: $' + l + ' C: $' + c + ' (' + sign + diff + ')';
        });

        function handleResponsiveChartResize() {
          if (!priceChart || !priceEl) return;
          if (typeof syncFullscreenChrome === 'function') syncFullscreenChrome();
          const isMob = window.innerWidth < 640;
          const newH = getResponsiveChartHeight();
          priceEl.style.height = newH + 'px';
          priceChart.applyOptions({
            width: priceEl.clientWidth,
            height: newH,
            layout: { fontSize: isMob ? 10 : 11 },
            rightPriceScale: {
              scaleMargins: {
                top: chartStyle === 'clean-white' ? (isMob ? 0.16 : 0.12) : 0.08,
                bottom: chartStyle === 'clean-white' ? 0.08 : 0.18,
              },
            },
          });
          if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
        }
        window.addEventListener('resize', handleResponsiveChartResize);
        window.addEventListener('orientationchange', () => setTimeout(handleResponsiveChartResize, 180));

        if (window.ResizeObserver && priceEl) {
          const ro = new ResizeObserver(() => {
            if (priceChart && priceEl.clientWidth > 0) {
              priceChart.applyOptions({ width: priceEl.clientWidth });
              if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
            }
          });
          ro.observe(priceEl);
        }
      } catch (err) {
        console.warn('initCharts error caught:', err);
      }
    }

    function connectRealtimeTickStream() {
      if (currentEventSource) {
        try { currentEventSource.close(); } catch {}
      }
      const es = new EventSource('/api/stream?symbol=' + currentSymbol);
      currentEventSource = es;
      es.addEventListener('tick', (ev) => {
        try {
          const quote = JSON.parse(ev.data);
          if (quote.symbol && quote.symbol !== currentSymbol) return;
          updateLiveSpotTicker(quote);
        } catch {}
      });
      es.onerror = () => {
        try { es.close(); } catch {}
        setTimeout(connectRealtimeTickStream, 2000);
      };
    }

    function updateLiveSpotTicker(quote) {
      if (!quote || !quote.bid || quote.isLive === false) return;
      if (quote.symbol && quote.symbol !== currentSymbol) return;
      const bid = Number(quote.bid);
      if (!Number.isFinite(bid) || bid <= 0) return;
      const ask = Number(quote.ask) || bid;
      const spread = Number(quote.spreadPips);
      const uInfo = getAssetUnitInfo();

      window._isMt5LiveFeed = String(quote.source || '').includes('MT5 LIVE');
      const liveDec = (currentSymbol === 'XAUUSD' && window._isMt5LiveFeed) ? 3 : 2;
      document.getElementById('livePrice').textContent = '$' + bid.toFixed(liveDec);
      document.getElementById('liveAsk').textContent = '$' + ask.toFixed(liveDec);
      const mobPriceEl = document.getElementById('mobPrice');
      if (mobPriceEl) mobPriceEl.textContent = '$' + bid.toFixed(liveDec);
      const spreadPoints = (spread * uInfo.mult).toFixed(0);
      document.getElementById('liveSpread').textContent = window.innerWidth < 640
        ? spreadPoints + uInfo.unit[0]
        : spreadPoints + ' ' + uInfo.unit + ' (' + spread.toFixed(1) + ')';
      const spBadge = document.getElementById('spreadGuardBadge');
      if (spBadge) {
        const maxSp = currentSymbol === 'BTCUSD' ? 10.0 : currentSymbol === 'ETHUSD' ? 15.0 : 25.0;
        if (spread <= maxSp) {
          spBadge.textContent = window.innerWidth < 640 ? 'OK' : 'SPREAD OK';
          spBadge.className = 'px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 whitespace-nowrap shrink-0';
        } else {
          spBadge.textContent = window.innerWidth < 640 ? 'WIDE' : 'WIDE SPREAD';
          spBadge.className = 'px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-black mono bg-rose-500 text-white animate-pulse whitespace-nowrap shrink-0';
        }
      }

      const boxEl = document.getElementById('priceBox');
      const arrowEl = document.getElementById('priceDirArrow');

      if (lastKnownBid !== null && bid !== lastKnownBid) {
        boxEl.classList.remove('tick-up', 'tick-down');
        void boxEl.offsetWidth;
        if (bid > lastKnownBid) {
          boxEl.classList.add('tick-up');
          arrowEl.textContent = '▲';
          arrowEl.className = 'text-base font-bold text-emerald-400';
          appendTerminalLog('TICK_UP', quote.symbol + ' Bid: $' + bid.toFixed(2) + ' (▲) | Ask: $' + ask.toFixed(2) + ' | Spread: ' + spreadPoints + ' ' + uInfo.unit);
        } else {
          boxEl.classList.add('tick-down');
          arrowEl.textContent = '▼';
          arrowEl.className = 'text-base font-bold text-rose-400';
          appendTerminalLog('TICK_DN', quote.symbol + ' Bid: $' + bid.toFixed(2) + ' (▼) | Ask: $' + ask.toFixed(2) + ' | Spread: ' + spreadPoints + ' ' + uInfo.unit);
        }
      }
      lastKnownBid = bid;

      if (lastCandleBar && candleSeries) {
        const refClose = lastCandleBar.close || lastCandleBar.open || 0;
        // Sanity guard: never allow a stale/rogue >2% instant tick spike to draw a giant vertical wick
        const isValidTick = refClose <= 0 || Math.abs(bid - refClose) / refClose <= 0.02;
        if (isValidTick) {
          const tfStepMap = { '1m': 60, '5m': 300, '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400 };
          const stepSec = tfStepMap[currentTf] || 900;
          const nowSec = Math.floor((quote.timestamp ? quote.timestamp / 1000 : Date.now() / 1000));
          const bucketTime = Math.floor(nowSec / stepSec) * stepSec;
          if (bucketTime > lastCandleBar.time && bucketTime - lastCandleBar.time <= stepSec * 4) {
            lastCandleBar = { time: bucketTime, open: bid, high: bid, low: bid, close: bid };
            if (currentAnalysis && Array.isArray(currentAnalysis.series)) {
              currentAnalysis.series.push({ ...lastCandleBar, volume: 1 });
            }
          } else {
            lastCandleBar.close = bid;
            if (bid > lastCandleBar.high) lastCandleBar.high = bid;
            if (bid < lastCandleBar.low) lastCandleBar.low = bid;
            if (currentAnalysis && Array.isArray(currentAnalysis.series) && currentAnalysis.series.length > 0) {
              const tail = currentAnalysis.series[currentAnalysis.series.length - 1];
              if (tail.time === lastCandleBar.time) {
                tail.close = lastCandleBar.close;
                tail.high = lastCandleBar.high;
                tail.low = lastCandleBar.low;
              }
            }
          }
          try { candleSeries.update(lastCandleBar); } catch {}
          if (chartStyle === 'clean-white') {
            updateCleanLivePriceLine(bid);
            if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
          }
        }
      }

      // Live update the Hero Card P&L on every incoming MT5 sub-second tick
      if (currentAnalysis && currentAnalysis.tradeSetup && currentAnalysis.tradeSetup.entryTiming && currentAnalysis.tradeSetup.entryTiming.lifecycle) {
        const tsCur = currentAnalysis.tradeSetup;
        const saCur = currentAnalysis.standAside;
        const lc = tsCur.entryTiming.lifecycle;
        const bigEl = document.getElementById('lifecyclePnlBig');
        const badgeEl = document.getElementById('activationBadge');
        const isStandAsideCur = tsCur.direction === 'NONE' || !tsCur.lockedZone || !lc.entryPrice || (saCur && !saCur.canTrade);
        if (isStandAsideCur) {
          if (bigEl) {
            bigEl.textContent = '⏳ ' + (saCur?.label || 'WAIT / NO TRADE');
            bigEl.className = 'mono text-xl sm:text-2xl font-black text-amber-300';
          }
          if (badgeEl) {
            badgeEl.textContent = '⏳ STRICT STAND-ASIDE';
            badgeEl.className = 'px-3 py-1 rounded-md text-xs font-black mono uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40';
          }
        } else if (lc.isActivated && !lc.hitTp2 && !lc.hitSl) {
          const diff = lc.direction === 'BUY' ? bid - lc.entryPrice : lc.entryPrice - bid;
          const pips = diff * uInfo.mult;
          const sign = pips >= 0 ? '+' : '';
          const isProf = pips >= 0;
          const pipsStr = pips.toFixed(1);
          const diffStr = Math.abs(diff).toFixed(2);
          bigEl.textContent = (isProf ? '🟢 IN PROFIT: ' : '🔴 IN LOSS: ') + sign + pipsStr + ' ' + uInfo.unit + ' (' + sign + '$' + diffStr + '/' + uInfo.asset + ')';
          bigEl.className = 'mono text-xl sm:text-2xl font-black ' + (isProf ? 'text-emerald-400' : 'text-rose-400');
          if (badgeEl) {
            badgeEl.textContent = isProf ? '🟢 ACTIVATED • IN PROFIT' : '🔴 ACTIVATED • IN LOSS';
            badgeEl.className = 'px-3 py-1 rounded-md text-xs font-black mono uppercase tracking-wider ' +
              (isProf ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50' : 'bg-rose-500/25 text-rose-300 border border-rose-500/50');
          }
          updateTradeProgressBar(lc, currentAnalysis.tradeSetup.entryTiming, bid);
        } else if (!lc.isActivated) {
          const distPips = (Math.abs(bid - lc.entryPrice) * uInfo.mult).toFixed(1);
          const entryStr = lc.entryPrice.toFixed(2);
          bigEl.textContent = '🔒 LOCKED ENTRY: ' + distPips + ' ' + uInfo.unit + ' away ($' + entryStr + ')';
          bigEl.className = 'mono text-xl sm:text-2xl font-black text-amber-300';
          if (badgeEl) {
            badgeEl.textContent = '🔒 ' + (saCur?.label || '1 LOCKED ENTRY');
            badgeEl.className = 'px-3 py-1 rounded-md text-xs font-black mono uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40';
          }
        }
      }

      // Live update ALL All-Timeframe Grid Cards & Table rows on every MT5 sub-second tick
      if (latestMtfData && latestMtfData.timeframes) {
        const order = ['1m', '5m', '15m', '1h', '4h', '1d'];
        order.forEach((tf) => {
          const gridCell = document.getElementById('mtf-grid-pnl-' + tf);
          const tableCell = document.getElementById('mtf-table-pnl-' + tf);
          if (!gridCell && !tableCell) return;
          const r = latestMtfData.timeframes[tf];
          if (!r || !r.entryTiming || !r.entryTiming.lifecycle) return;
          const lc = r.entryTiming.lifecycle;
          const isFlat = r.direction === 'NONE' || !lc.entryPrice || (r.standAside && !r.standAside.canTrade);
          let pnlHtml = '';
          if (isFlat) {
            pnlHtml = '<span class="text-slate-300 font-bold leading-relaxed break-words block w-full text-center">⏳ ' + (r.standAside?.label || 'NO TRADE') + '</span>';
          } else if (lc.isActivated) {
            const diff = lc.direction === 'BUY' ? bid - lc.entryPrice : lc.entryPrice - bid;
            const pips = diff * uInfo.mult;
            const sign = pips >= 0 ? '+' : '';
            const colorClass = pips >= 0 ? 'text-emerald-400' : 'text-rose-400';
            const pipsStr = pips.toFixed(1);
            const diffStr = Math.abs(diff).toFixed(2);
            pnlHtml = '<span class="font-black ' + colorClass + '">' + sign + pipsStr + ' ' + uInfo.unit + ' (' + sign + '$' + diffStr + '/' + uInfo.asset + ')</span>';
          } else {
            const distPips = (Math.abs(bid - lc.entryPrice) * uInfo.mult).toFixed(1);
            const entryStr = lc.entryPrice.toFixed(2);
            const prevMatch = (lc.pnlStatusText || '').match(/Prev:[^→]+/);
            const prevText = prevMatch ? prevMatch[0].trim() : '';
            if (prevText) {
              pnlHtml = '<span class="text-amber-300 font-bold leading-relaxed break-words block w-full text-center">🔒 ' + prevText + ' → Locked @ $' + entryStr + ' (' + distPips + uInfo.unit[0] + ')</span>';
            } else {
              pnlHtml = '<span class="text-amber-300 font-bold leading-relaxed break-words block w-full text-center">🔒 Locked @ $' + entryStr + ' (' + distPips + uInfo.unit[0] + ')</span>';
            }
          }
          if (gridCell) gridCell.innerHTML = pnlHtml;
          if (tableCell) tableCell.innerHTML = pnlHtml;

          const easyCell = document.getElementById('easy-strip-pnl-' + tf);
          if (easyCell) {
            if (isFlat) {
              const shortTag = r.standAside?.decision === 'NO_SETUP' ? 'No Setup' : r.standAside?.decision === 'LOW_CONFIDENCE_WAIT' ? 'Low Conf' : 'No Trade';
              easyCell.innerHTML = '<span class="text-slate-300 font-bold">⏳ ' + shortTag + '</span>';
            } else if (lc.isActivated) {
              const diff = lc.direction === 'BUY' ? bid - lc.entryPrice : lc.entryPrice - bid;
              const pips = diff * uInfo.mult;
              const sign = pips >= 0 ? '+' : '';
              const colorClass = pips >= 0 ? 'text-emerald-400' : 'text-rose-400';
              const pipsStr = pips.toFixed(1);
              const diffStr = Math.abs(diff).toFixed(2);
              easyCell.innerHTML = '<span class="font-black ' + colorClass + '">' + sign + pipsStr + uInfo.unit[0] + ' (' + sign + '$' + diffStr + ')</span>';
            } else {
              easyCell.innerHTML = '<span class="text-amber-300 font-bold">🔒 Locked</span>';
            }
          }
        });
      }

      // Live update Active Running rows in the Signals Log table and Flow Cards on every tick
      if (latestMtfData && latestMtfData.allHighProbSignals) {
        latestMtfData.allHighProbSignals.forEach((s) => {
          if (s.outcome === 'ACTIVE') {
            const diff = s.type === 'BUY' ? bid - s.entry : s.entry - bid;
            s.pnlDollarsPerOz = diff;
            const sign = diff >= 0 ? '+' : '';
            const pips = (diff * uInfo.mult).toFixed(1);
            const pipsStr = (diff >= 0 ? '+' : '') + pips + ' ' + uInfo.unit;
            const isProf = diff >= 0;

            const pnlCell = document.getElementById('sig-pnl-' + s.timeframe + '-' + s.time);
            if (pnlCell) {
              pnlCell.innerHTML = '<span class="px-2 py-0.5 rounded font-black ' +
                (isProf ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'bg-rose-500/20 text-rose-300 border border-rose-400/40') +
                '">' + sign + '$' + diff.toFixed(2) + ' (' + pipsStr + ')</span>';
            }

            const flowPnl = document.getElementById('sig-flow-pnl-' + s.timeframe + '-' + s.time);
            if (flowPnl) {
              flowPnl.className = 'px-2.5 py-1 rounded-md text-xs font-black mono border ' +
                (isProf ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50' : 'bg-rose-500/20 text-rose-300 border-rose-400/50');
              flowPnl.textContent = sign + '$' + Math.abs(diff).toFixed(2) + ' (' + sign + pipsStr + ')';
            }

            const tp1Dist = Math.abs(s.tp1 - s.entry);
            let pct = 0;
            if (tp1Dist > 0) {
              pct = Math.max(0, Math.min(100, Math.round((diff / tp1Dist) * 60)));
            }
            const flowBar = document.getElementById('sig-flow-bar-' + s.timeframe + '-' + s.time);
            if (flowBar) {
              flowBar.style.width = pct + '%';
              flowBar.className = 'h-full rounded-full transition-all duration-300 ' + (isProf ? 'bg-emerald-400' : 'bg-rose-500');
            }
            const flowText = document.getElementById('sig-flow-progtext-' + s.timeframe + '-' + s.time);
            if (flowText) {
              flowText.textContent = pct + '% (' + sign + pipsStr + ')';
            }
          }
        });
      }

      // Live update all Active cards in highConfidenceByTf (both in grid cards and dedicated view)
      if (latestMtfData && latestMtfData.highConfidenceByTf) {
        Object.entries(latestMtfData.highConfidenceByTf).forEach(([tf, sigs]) => {
          (sigs || []).forEach((s) => {
            if (s.outcome === 'ACTIVE') {
              const diff = s.type === 'BUY' ? bid - s.entry : s.entry - bid;
              const pips = diff * uInfo.mult;
              const sign = diff >= 0 ? '+' : '';
              const isProf = diff >= 0;
              const pipsStr = pips.toFixed(1) + uInfo.unit[0];
              const diffStr = Math.abs(diff).toFixed(2);
              const bgCls = isProf ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40';

              const els = document.querySelectorAll('.conf-live-pnl-' + tf + '-' + s.time);
              els.forEach((el) => {
                el.innerHTML = '<span class="px-2 py-0.5 rounded font-black mono text-[10px] border ' + bgCls + '">' +
                  (isProf ? '🟢' : '🔴') + ' RUNNING: ' + sign + '$' + diffStr + '/' + uInfo.asset + ' (' + sign + pipsStr + ')</span>';
              });
            } else if (s.outcome === 'WAIT_CONFIRMATION') {
              const distPips = (Math.abs(bid - s.entry) * 10).toFixed(1);
              const entryStr = s.entry.toFixed(2);
              const els = document.querySelectorAll('.conf-live-pnl-' + tf + '-' + s.time);
              els.forEach((el) => {
                el.innerHTML = '<span class="px-2 py-0.5 rounded font-bold mono text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40">' +
                  '⏳ WAIT: ' + distPips + 'p away ($' + entryStr + ')</span>';
              });
            }
          });
        });
      }

      if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
    }

    window.__activeChartStrategy = 'ict';

    function _addStratLine(price, color, title, style, width) {
      if (!candleSeries || !price || !isFinite(Number(price)) || Number(price) <= 0) return;
      activePriceLines.push(
        candleSeries.createPriceLine({
          price: Number(price),
          color: color,
          lineWidth: width || 1,
          lineStyle: style != null ? style : LightweightCharts.LineStyle.Dotted,
          axisLabelVisible: true,
          title: title,
        })
      );
    }

    function syncChartToActiveStrategy() {
      const strat = window.__activeChartStrategy || 'ict';
      const meta = {
        ict:         { label: '🎯 ICT (Institutional)', cls: 'bg-amber-400 text-slate-950' },
        snr:         { label: '🧱 SNR (Support & Resist)', cls: 'bg-rose-400 text-slate-950' },
        tbs:         { label: '📐 TBS (Trend+BOS+S/D)', cls: 'bg-cyan-400 text-slate-950' },
        silverbullet:{ label: '🔫 Silver Bullet (Mano)', cls: 'bg-slate-200 text-slate-950' },
        smc:         { label: '🏛️ SMC (Smart Money)', cls: 'bg-sky-400 text-slate-950' },
        orderflow:   { label: '🌊 Order Flow',       cls: 'bg-emerald-400 text-slate-950' },
        heatmap:     { label: '🔥 Liquidity Heatmap', cls: 'bg-orange-400 text-slate-950' },
        priceaction: { label: '📈 Price Action & EMA', cls: 'bg-purple-400 text-slate-950' },
      }[strat] || { label: '🎯 ICT (Institutional)', cls: 'bg-amber-400 text-slate-950' };

      const badge = document.getElementById('chartActiveStrategyBadge');
      if (badge) {
        badge.textContent = 'CHART: ' + meta.label;
        badge.className = 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-black mono shrink-0 whitespace-nowrap shadow-sm ' + meta.cls;
      }

      // Sync EMA 50/200 visibility for TBS & Price Action
      const wantEma = (strat === 'tbs' || strat === 'priceaction');
      if (typeof showEmaLines !== 'undefined' && currentAnalysis && currentAnalysis.series && ema50Series && ema200Series) {
        if (wantEma && !showEmaLines) {
          showEmaLines = true;
          if (typeof updateEmaBtnUI === 'function') updateEmaBtnUI();
          const e50 = currentAnalysis.series.ema50 || [];
          const e200 = currentAnalysis.series.ema200 || [];
          ema50Series.setData(e50);
          ema200Series.setData(e200);
        }
      }

      if (!candleSeries || !window.__lastMtfPayload || !window.__lastMtfPayload.timeframes) return;
      const mtf = window.__lastMtfPayload;
      const tf = mtf.timeframes[currentTf] ? currentTf : '15m';
      const d = mtf.timeframes[tf];
      if (!d) return;
      const sig = _computeStrategyEntry(strat, tf, d);
      if (!sig) return;

      clearSetupPriceLines();

      // 1. Core Strategy Entry / SL / TP1 / TP2 Lines (only when valid BUY or SELL — never on NO_TRADE)
      if (sig.dir === 'LONG' || sig.dir === 'SHORT') {
        const dirArrow = sig.dir === 'LONG' ? '🟢 BUY' : '🔴 SELL';
        _addStratLine(sig.entry, '#fbbf24', meta.label + ' ' + dirArrow + ' ENTRY $' + sig.entry.toFixed(2), LightweightCharts.LineStyle.Dashed, 2);
        _addStratLine(sig.sl, '#fb7185', '🛑 SL $' + sig.sl.toFixed(2), LightweightCharts.LineStyle.Solid, 1);
        _addStratLine(sig.tp1, '#34d399', '🎯 TP1 (1:2) $' + sig.tp1.toFixed(2), LightweightCharts.LineStyle.Dashed, 1);
        _addStratLine(sig.tp2, '#38bdf8', '🚀 TP2 (1:3) $' + sig.tp2.toFixed(2), LightweightCharts.LineStyle.Dashed, 1);
      }

      // 2. Strategy-Specific Structural Overlays on Chart
      const ict = d.ictStructure || {};
      const liq = d.liquidityLevels || {};
      const hm = d.volumeHeatmap || {};
      const sm = d.smartMoney || {};
      const d1h = mtf.timeframes['1h'] || d;
      const h1Liq = d1h.liquidityLevels || liq;

      if (strat === 'ict') {
        if (ict.activeFvgZone) _addStratLine((ict.activeFvgZone.top + ict.activeFvgZone.bottom) / 2, 'rgba(251,191,36,0.85)', '🎯 ICT FVG 50%', LightweightCharts.LineStyle.Dashed, 1);
        if (ict.activeOrderBlock) _addStratLine((ict.activeOrderBlock.top + ict.activeOrderBlock.bottom) / 2, '#a855f7', '🎯 ICT OCL OB', LightweightCharts.LineStyle.Dotted, 1);
        _addStratLine(liq.asianHigh, 'rgba(251,191,36,0.5)', 'ASIAN HI', LightweightCharts.LineStyle.Dotted, 1);
        _addStratLine(liq.asianLow, 'rgba(251,191,36,0.5)', 'ASIAN LO', LightweightCharts.LineStyle.Dotted, 1);
      } else if (strat === 'snr') {
        _addStratLine(liq.majorResistance, '#fb7185', '🧱 R1 MAJOR SUPPLY $' + Number(liq.majorResistance || 0).toFixed(2), LightweightCharts.LineStyle.Solid, 2);
        _addStratLine(liq.majorSupport, '#34d399', '🧱 S1 MAJOR DEMAND $' + Number(liq.majorSupport || 0).toFixed(2), LightweightCharts.LineStyle.Solid, 2);
        _addStratLine(liq.pdh, 'rgba(251,113,133,0.65)', 'PDH', LightweightCharts.LineStyle.Dotted, 1);
        _addStratLine(liq.pdl, 'rgba(52,211,153,0.65)', 'PDL', LightweightCharts.LineStyle.Dotted, 1);
      } else if (strat === 'tbs') {
        _addStratLine(h1Liq.majorResistance, 'rgba(251,113,133,0.85)', 'TBS H1 SUPPLY $' + Number(h1Liq.majorResistance || 0).toFixed(2), LightweightCharts.LineStyle.Solid, 1);
        _addStratLine(h1Liq.majorSupport, 'rgba(52,211,153,0.85)', 'TBS H1 DEMAND $' + Number(h1Liq.majorSupport || 0).toFixed(2), LightweightCharts.LineStyle.Solid, 1);
        if (sm.activeBos && sm.activeBos.brokenLevel) _addStratLine(sm.activeBos.brokenLevel, '#22d3ee', '📐 TBS BOS $' + Number(sm.activeBos.brokenLevel).toFixed(2), LightweightCharts.LineStyle.Dashed, 1);
      } else if (strat === 'silverbullet') {
        if (ict.activeFvgZone) _addStratLine((ict.activeFvgZone.top + ict.activeFvgZone.bottom) / 2, '#089981', '🔫 SB FVG CE 50%', LightweightCharts.LineStyle.Dashed, 2);
        _addStratLine(ict.lastSwingHigh, '#f23645', 'STRONG/WEAK HI', LightweightCharts.LineStyle.Solid, 1);
        _addStratLine(ict.lastSwingLow, '#089981', 'STRONG/WEAK LO', LightweightCharts.LineStyle.Solid, 1);
        _addStratLine(liq.pdh, 'rgba(148,163,184,0.65)', 'PDH', LightweightCharts.LineStyle.Dotted, 1);
        _addStratLine(liq.pdl, 'rgba(148,163,184,0.65)', 'PDL', LightweightCharts.LineStyle.Dotted, 1);
      } else if (strat === 'smc') {
        if (ict.activeOrderBlock) _addStratLine((ict.activeOrderBlock.top + ict.activeOrderBlock.bottom) / 2, '#a855f7', '🏛️ SMC OB', LightweightCharts.LineStyle.Solid, 1);
        if (ict.activeFvgZone) _addStratLine((ict.activeFvgZone.top + ict.activeFvgZone.bottom) / 2, '#38bdf8', '🏛️ SMC FVG', LightweightCharts.LineStyle.Dotted, 1);
        _addStratLine(liq.pdh, 'rgba(251,113,133,0.65)', 'BSL (PDH)', LightweightCharts.LineStyle.Dotted, 1);
        _addStratLine(liq.pdl, 'rgba(52,211,153,0.65)', 'SSL (PDL)', LightweightCharts.LineStyle.Dotted, 1);
      } else if (strat === 'orderflow' || strat === 'heatmap') {
        const poc = hm.poc != null ? hm.poc : hm.pocPrice;
        _addStratLine(poc, '#fbbf24', '⚖️ POC $' + Number(poc || 0).toFixed(2), LightweightCharts.LineStyle.Solid, 2);
        if (hm.nearestSellWall && hm.nearestSellWall.price) _addStratLine(hm.nearestSellWall.price, '#fb7185', '🔴 SELL WALL', LightweightCharts.LineStyle.Dotted, 1);
        if (hm.nearestBuyWall && hm.nearestBuyWall.price) _addStratLine(hm.nearestBuyWall.price, '#34d399', '🟢 BUY WALL', LightweightCharts.LineStyle.Dotted, 1);
        if (hm.prediction && hm.prediction.targetPrice) _addStratLine(hm.prediction.targetPrice, '#c084fc', '🔮 TARGET MAGNET', LightweightCharts.LineStyle.Dashed, 1);
      } else if (strat === 'priceaction') {
        _addStratLine(d.ema50, '#a855f7', 'EMA 50', LightweightCharts.LineStyle.Dotted, 1);
        _addStratLine(d.ema200, '#38bdf8', 'EMA 200', LightweightCharts.LineStyle.Dotted, 1);
      }

      // 3. Sync Chart Green/Red Risk:Reward Box to Active Strategy
      selectedRRSetup = {
        direction: sig.dir,
        entry: sig.entry,
        stopLoss: sig.sl,
        tp1: sig.tp1,
        tp2: sig.tp2,
        isLocked: true,
        label: meta.label,
      };
      if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
    }

    function clearSetupPriceLines() {
      if (!candleSeries) return;
      activePriceLines.forEach((l) => { try { candleSeries.removePriceLine(l); } catch {} });
      activePriceLines = [];
    }

    function drawSetupPriceLines(setup, liq) {
      if (!candleSeries) return;
      clearSetupPriceLines();
      if (!showPriceLines || !setup) return;

      const et = setup.entryTiming;
      const lc = et?.lifecycle;
      const entryLinePrice = lc ? lc.entryPrice : setup.entry;
      const hasValidLockedEntry = setup.direction !== 'NONE' && Number(entryLinePrice) > 0 && Boolean(setup.lockedZone || lc?.isActivated);

      if (hasValidLockedEntry) {
        activePriceLines.push(
          candleSeries.createPriceLine({
            price: entryLinePrice,
            color: lc?.isActivated ? '#38bdf8' : '#fbbf24',
            lineWidth: 2,
            lineStyle: LightweightCharts.LineStyle.Dashed,
            axisLabelVisible: true,
            title: (lc?.isActivated ? '⚡ ACTIVE ENTRY $' : '🔒 LOCKED ENTRY $') + entryLinePrice.toFixed(2),
          })
        );
      }

      if (liq) {
        activePriceLines.push(
          candleSeries.createPriceLine({
            price: liq.asianHigh,
            color: 'rgba(251, 191, 36, 0.45)',
            lineWidth: 1,
            lineStyle: LightweightCharts.LineStyle.Dotted,
            axisLabelVisible: true,
            title: 'ASIAN HIGH',
          }),
          candleSeries.createPriceLine({
            price: liq.asianLow,
            color: 'rgba(251, 191, 36, 0.45)',
            lineWidth: 1,
            lineStyle: LightweightCharts.LineStyle.Dotted,
            axisLabelVisible: true,
            title: 'ASIAN LOW',
          })
        );
      }

      if (currentAnalysis && currentAnalysis.smartMoney) {
        const sm = currentAnalysis.smartMoney;
        if (sm.activeFvg && !sm.activeFvg.isMitigated) {
          activePriceLines.push(
            candleSeries.createPriceLine({
              price: sm.activeFvg.cePrice,
              color: sm.activeFvg.direction === 'BULLISH' ? 'rgba(52, 211, 153, 0.8)' : 'rgba(251, 113, 133, 0.8)',
              lineWidth: 1,
              lineStyle: LightweightCharts.LineStyle.Dotted,
              axisLabelVisible: true,
              title: (sm.activeFvg.direction === 'BULLISH' ? '🟢 +FVG CE 50% $' : '🔴 -FVG CE 50% $') + sm.activeFvg.cePrice.toFixed(2),
            })
          );
        }
        if (sm.activeOrderBlock && !sm.activeOrderBlock.isMitigated) {
          activePriceLines.push(
            candleSeries.createPriceLine({
              price: sm.activeOrderBlock.cePrice,
              color: 'rgba(168, 85, 247, 0.8)',
              lineWidth: 1,
              lineStyle: LightweightCharts.LineStyle.Dotted,
              axisLabelVisible: true,
              title: '🧱 OB MEAN $' + sm.activeOrderBlock.cePrice.toFixed(2),
            })
          );
        }
      }
    }

    let showRRBox = true;
    let selectedRRSetup = null;
    let rrAnimFrame = null;

    function scheduleRRBoxOverlay() {
      if (rrAnimFrame) return;
      rrAnimFrame = requestAnimationFrame(() => {
        rrAnimFrame = null;
        renderRRBoxOverlay();
      });
    }

    function toggleRRBox() {
      showRRBox = !showRRBox;
      const btn = document.getElementById('toggleRRBoxBtn');
      if (btn) {
        btn.textContent = '📐 R:R Tool: ' + (showRRBox ? 'ON' : 'OFF');
        btn.className = showRRBox
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 transition hover:bg-emerald-500/30'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700';
      }
      scheduleRRBoxOverlay();
      showToast('📐 TradingView R:R Tool: ' + (showRRBox ? 'ON' : 'OFF'));
    }

    function selectSignalForRR(sig) {
      if (!sig) return;
      selectedRRSetup = sig;
      scheduleRRBoxOverlay();
      showToast('📐 Focused: ' + (sig.type || sig.direction) + ' @ $' + Number(sig.entry).toFixed(2));
    }

    function renderRRBoxOverlay() {
      const priceEl = document.getElementById('priceChart');
      const canvas = document.getElementById('rrBoxOverlay');
      if (!priceEl || !canvas || !candleSeries || !priceChart) return;

      const rect = priceEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dpr = window.devicePixelRatio || 1;
      const canvasW = Math.round(rect.width * dpr);
      const canvasH = Math.round(rect.height * dpr);
      if (canvas.width !== canvasW || canvas.height !== canvasH) {
        canvas.width = canvasW;
        canvas.height = canvasH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      function drawRoundRect(rx, ry, rw, rh, rad) {
        ctx.beginPath();
        ctx.moveTo(rx + rad, ry);
        ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, rad);
        ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, rad);
        ctx.arcTo(rx, ry + rh, rx, ry, rad);
        ctx.arcTo(rx, ry, rx + rw, ry, rad);
        ctx.closePath();
      }

      function resolveY(price) {
        if (price == null || price === 0) return null;
        const y = candleSeries.priceToCoordinate(price);
        if (typeof y === 'number' && !isNaN(y)) return y;
        return null;
      }

      const plotWidth = priceChart.timeScale().width() || (rect.width - 65);
      const plotHeight = Math.max(40, rect.height - 28);

      // --- INSTITUTIONAL CLEAN WHITE SMC RENDERER (TradingView Minimalist Style) ---
      if (chartStyle === 'clean-white') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, plotWidth, plotHeight);
        ctx.clip();

        const candles = (currentAnalysis && currentAnalysis.series) || [];
        if (candles.length >= 15) {
          const tsScale = priceChart.timeScale();
          const resolveX = (t) => {
            const x = tsScale.timeToCoordinate(t);
            return (typeof x === 'number' && !isNaN(x)) ? x : null;
          };

          // Collect visible candles with pixel coordinates
          const vis = [];
          for (let i = 0; i < candles.length; i++) {
            const c = candles[i];
            const x = resolveX(c.time);
            if (x !== null && x >= -20 && x <= plotWidth + 20) {
              vis.push({
                idx: i,
                time: c.time,
                open: c.open,
                high: c.high,
                low: c.low,
                close: c.close,
                x,
                yHigh: resolveY(c.high),
                yLow: resolveY(c.low),
                yOpen: resolveY(c.open),
                yClose: resolveY(c.close),
              });
            }
          }

          if (vis.length >= 10) {
            const lastV = vis[vis.length - 1];
            const prevV = vis[vis.length - 2];
            const barStep = Math.max(4, Math.min(18, Math.abs(lastV.x - prevV.x) || 7));

            // Visible price range
            let visMax = -Infinity, visMin = Infinity;
            let minBar = vis[0], maxBar = vis[0];
            for (let i = 0; i < vis.length; i++) {
              if (vis[i].high > visMax) { visMax = vis[i].high; maxBar = vis[i]; }
              if (vis[i].low < visMin) { visMin = vis[i].low; minBar = vis[i]; }
            }
            const priceSpan = Math.max(0.5, visMax - visMin);

            // Detect clean fractal swing highs & swing lows (window = 3..4)
            const win = vis.length > 50 ? 4 : 3;
            const swingHighs = [];
            const swingLows = [];
            for (let i = win; i < vis.length - win; i++) {
              let isH = true, isL = true;
              for (let j = i - win; j <= i + win; j++) {
                if (j === i) continue;
                if (vis[j].high >= vis[i].high) isH = false;
                if (vis[j].low <= vis[i].low) isL = false;
              }
              if (isH) swingHighs.push({ vIdx: i, ...vis[i] });
              if (isL) swingLows.push({ vIdx: i, ...vis[i] });
            }

            // Helper: draw crisp open-V arrowhead at (x2, y2) coming from (x1, y1)
            function drawOpenArrowHead(x1, y1, x2, y2, size) {
              const ang = Math.atan2(y2 - y1, x2 - x1);
              ctx.beginPath();
              ctx.moveTo(x2 - size * Math.cos(ang - 0.52), y2 - size * Math.sin(ang - 0.52));
              ctx.lineTo(x2, y2);
              ctx.lineTo(x2 - size * Math.cos(ang + 0.52), y2 - size * Math.sin(ang + 0.52));
              ctx.stroke();
            }

            const isMobCanvas = plotWidth < 520;
            const maxObCount = isMobCanvas ? 2 : 4;
            const maxFvgCount = isMobCanvas ? 2 : 3;
            const maxIfvgCount = isMobCanvas ? 1 : 2;
            const circleRad = isMobCanvas ? 7.5 : 9.5;
            const tagPx = isMobCanvas ? '8.5px' : '9.5px';
            const topSafeY = isMobCanvas ? 30 : 22;

            const usedLabels = [];
            function canPlaceLabel(lx, ly, lw, lh) {
              for (let k = 0; k < usedLabels.length; k++) {
                const u = usedLabels[k];
                if (lx < u.x + u.w + 4 && lx + lw + 4 > u.x && ly < u.y + u.h + 3 && ly + lh + 3 > u.y) {
                  return false;
                }
              }
              return true;
            }
            function drawCleanTag(text, x, y, color, align, italic, bold, bgColor) {
              const fontStr = (italic ? 'italic ' : '') + (bold ? '700 ' : '600 ') + tagPx + ' -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
              ctx.font = fontStr;
              const tw = ctx.measureText(text).width;
              const th = isMobCanvas ? 11 : 12;
              const lx = align === 'right' ? (x - tw) : (align === 'center' ? (x - tw / 2) : x);
              const ly = y - th + 2;
              if (lx < 4 || lx + tw > plotWidth - 4 || ly < topSafeY || ly + th > plotHeight - 6) return false;
              if (!canPlaceLabel(lx, ly, tw, th)) return false;
              if (bgColor) {
                ctx.fillStyle = bgColor;
                drawRoundRect(lx - 3, ly - 1, tw + 6, th + 2, 3);
                ctx.fill();
              }
              ctx.fillStyle = color;
              ctx.textAlign = align || 'left';
              ctx.fillText(text, x, y);
              usedLabels.push({ x: lx - 3, y: ly - 1, w: tw + 6, h: th + 2 });
              return true;
            }

            // Determine overall direction from active setup or recent impulse
            const setup = selectedRRSetup || (currentAnalysis && currentAnalysis.tradeSetup);
            const et = setup ? setup.entryTiming : null;
            const lc = et ? et.lifecycle : null;
            const rawDir = setup ? String(setup.direction || setup.type || (lc && lc.direction) || 'BUY').toUpperCase() : (lastV.close >= vis[0].open ? 'BUY' : 'SELL');
            const isLong = rawDir === 'LONG' || rawDir === 'BUY';
            const sm = currentAnalysis && currentAnalysis.smartMoney;
            const fMode = smartMoneyOverlayFilter || 'ALL';
            const allowOb = showObZones && (fMode === 'ALL' || fMode === 'OB');
            const allowFvg = showFvgZones && (fMode === 'ALL' || fMode === 'FVG');
            const allowStruct = fMode === 'ALL' || fMode === 'SIGNALS';

            const activeCounts = { fvg: 0, ifvg: 0, ob: 0, bos: 0, mss: 0, sweep: 0, cisd: 0 };

            // --- LAYER 00: ICT Premium Zone (50%-100% SELL), Equilibrium (50% EQ) & Discount Zone (0%-50% BUY) ---
            if (showPremiumDiscount && maxBar && minBar && maxBar.high > minBar.low) {
              const pdHigh = Number(maxBar.high);
              const pdLow = Number(minBar.low);
              const pdSpan = pdHigh - pdLow;
              const pdEq = pdLow + pdSpan * 0.5;
              const yPdTop = resolveY(pdHigh);
              const yPdEq = resolveY(pdEq);
              const yPdBot = resolveY(pdLow);

              if (yPdTop !== null && yPdEq !== null && yPdBot !== null && pdSpan > 0) {
                const startX = Math.max(6, Math.min(minBar.x, maxBar.x) - barStep * 2);
                const endX = plotWidth - 4;
                const boxW = Math.max(40, endX - startX);
                const clampTop = Math.max(topSafeY, yPdTop);
                const clampEq = Math.max(topSafeY, Math.min(plotHeight - 4, yPdEq));
                const clampBot = Math.min(plotHeight - 4, yPdBot);

                const livePricePd = Number((lastV && lastV.close) || (currentAnalysis && currentAnalysis.currentPrice) || pdEq);
                const pdPct = Math.max(0, Math.min(100, Math.round(((livePricePd - pdLow) / pdSpan) * 100)));
                const inPrem = livePricePd > pdEq;
                const inDisc = livePricePd < pdEq;

                // 1. Premium Zone (Top 50% -> 100% : Soft Rose Sell Zone)
                if (clampEq > clampTop + 4) {
                  ctx.fillStyle = inPrem ? 'rgba(244, 63, 94, 0.075)' : 'rgba(244, 63, 94, 0.045)';
                  ctx.fillRect(startX, clampTop, boxW, clampEq - clampTop);
                  // Top 100% boundary
                  ctx.strokeStyle = 'rgba(225, 29, 72, 0.45)';
                  ctx.lineWidth = 1;
                  ctx.setLineDash([4, 4]);
                  ctx.beginPath();
                  ctx.moveTo(startX, Math.round(clampTop) + 0.5);
                  ctx.lineTo(endX, Math.round(clampTop) + 0.5);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  drawCleanTag(
                    (inPrem ? '🔴 PREMIUM ZONE (SELL • LIVE ' + pdPct + '%)' : '🔴 PREMIUM ZONE (SELL)') + '  $' + pdHigh.toFixed(2),
                    startX + 6,
                    clampTop + 13,
                    '#be123c',
                    'left',
                    false,
                    true,
                    'rgba(255,241,242,0.92)'
                  );
                }

                // 2. Discount Zone (Bottom 0% -> 50% : Soft Emerald Buy Zone)
                if (clampBot > clampEq + 4) {
                  ctx.fillStyle = inDisc ? 'rgba(16, 185, 129, 0.075)' : 'rgba(16, 185, 129, 0.045)';
                  ctx.fillRect(startX, clampEq, boxW, clampBot - clampEq);
                  // Bottom 0% boundary
                  ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
                  ctx.lineWidth = 1;
                  ctx.setLineDash([4, 4]);
                  ctx.beginPath();
                  ctx.moveTo(startX, Math.round(clampBot) + 0.5);
                  ctx.lineTo(endX, Math.round(clampBot) + 0.5);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  drawCleanTag(
                    (inDisc ? '🟢 DISCOUNT ZONE (BUY • LIVE ' + pdPct + '%)' : '🟢 DISCOUNT ZONE (BUY)') + '  $' + pdLow.toFixed(2),
                    startX + 6,
                    clampBot - 5,
                    '#047857',
                    'left',
                    false,
                    true,
                    'rgba(236,253,245,0.92)'
                  );
                }

                // 3. Equilibrium 50% Midline (EQ)
                if (clampEq >= topSafeY + 6 && clampEq <= plotHeight - 8) {
                  const yEqLine = Math.round(clampEq) + 0.5;
                  ctx.strokeStyle = 'rgba(100, 116, 139, 0.65)';
                  ctx.lineWidth = 1.25;
                  ctx.setLineDash([6, 4]);
                  ctx.beginPath();
                  ctx.moveTo(startX, yEqLine);
                  ctx.lineTo(endX, yEqLine);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  drawCleanTag(
                    '⚖️ EQ 50%  $' + pdEq.toFixed(2),
                    startX + 6,
                    yEqLine - 4,
                    '#334155',
                    'left',
                    false,
                    true,
                    'rgba(248,250,252,0.94)'
                  );
                }
              }
            }

            // --- LAYER 0: Institutional Liquidity Heatmap & Volume Profile (POC / VAH-VAL / Thermal BSL-SSL Walls) ---
            const hm = currentAnalysis && currentAnalysis.volumeHeatmap;
            if (showHeatmap && hm && Array.isArray(hm.levels) && hm.levels.length > 0) {
              const maxBarW = Math.min(isMobCanvas ? 62 : 132, Math.round(plotWidth * 0.18));
              const livePx = Number(lastV && lastV.close ? lastV.close : (currentAnalysis && currentAnalysis.currentPrice) || 0);

              // 0A. Subtle Value Area (VAH - VAL) ribbon on right profile margin
              const yVah = hm.vahPrice ? resolveY(hm.vahPrice) : null;
              const yVal = hm.valPrice ? resolveY(hm.valPrice) : null;
              if (yVah !== null && yVal !== null) {
                const vaTop = Math.max(topSafeY, Math.min(yVah, yVal));
                const vaBot = Math.min(plotHeight - 4, Math.max(yVah, yVal));
                if (vaBot > vaTop + 4) {
                  ctx.fillStyle = 'rgba(99, 102, 241, 0.045)';
                  ctx.fillRect(plotWidth - maxBarW - 6, vaTop, maxBarW + 4, vaBot - vaTop);
                }
                if (!isMobCanvas) {
                  ctx.strokeStyle = 'rgba(100, 116, 139, 0.32)';
                  ctx.lineWidth = 1;
                  ctx.setLineDash([2, 4]);
                  if (yVah >= topSafeY && yVah <= plotHeight - 6) {
                    ctx.beginPath();
                    ctx.moveTo(plotWidth - maxBarW - 28, Math.round(yVah) + 0.5);
                    ctx.lineTo(plotWidth - 2, Math.round(yVah) + 0.5);
                    ctx.stroke();
                    drawCleanTag('VAH ' + Number(hm.vahPrice).toFixed(2), plotWidth - maxBarW - 32, yVah + 3, '#64748b', 'right', false, false, 'rgba(255,255,255,0.82)');
                  }
                  if (yVal >= topSafeY && yVal <= plotHeight - 6) {
                    ctx.beginPath();
                    ctx.moveTo(plotWidth - maxBarW - 28, Math.round(yVal) + 0.5);
                    ctx.lineTo(plotWidth - 2, Math.round(yVal) + 0.5);
                    ctx.stroke();
                    drawCleanTag('VAL ' + Number(hm.valPrice).toFixed(2), plotWidth - maxBarW - 32, yVal + 3, '#64748b', 'right', false, false, 'rgba(255,255,255,0.82)');
                  }
                  ctx.setLineDash([]);
                }
              }

              // 0B. Thermal Liquidity Bands + Volume Profile Histogram with Buy/Sell Delta Split
              for (const lv of hm.levels) {
                const yHi = resolveY(lv.priceHigh);
                const yLo = resolveY(lv.priceLow);
                if (yHi === null || yLo === null) continue;
                const yTop = Math.min(yHi, yLo);
                const barH = Math.max(3, Math.abs(yLo - yHi) - 1);
                if (yTop + barH < topSafeY || yTop > plotHeight - 4) continue;

                const intensity = Math.max(0.08, Math.min(1, (lv.heatIntensity || 10) / 100));
                const barW = Math.max(6, Math.round(maxBarW * intensity));
                const barX = plotWidth - barW - 2;
                const isAbovePrice = livePx > 0 && lv.midPrice > livePx;
                const totalVol = Math.max(1, Number(lv.totalVolume || 1));
                const buyFrac = Math.max(0.1, Math.min(0.9, Number(lv.buyVolume || 0) / totalVol));

                // Full-width thermal liquidity glow for major heat walls (>= 65% heat or POC)
                if (lv.isPoc) {
                  ctx.fillStyle = 'rgba(245, 158, 11, 0.13)';
                  ctx.fillRect(6, yTop, plotWidth - 8, barH);
                } else if (lv.heatIntensity >= 65) {
                  const glowAlpha = (0.05 + (intensity - 0.62) * 0.22).toFixed(3);
                  ctx.fillStyle = isAbovePrice
                    ? 'rgba(225, 29, 72, ' + glowAlpha + ')'
                    : 'rgba(13, 148, 136, ' + glowAlpha + ')';
                  ctx.fillRect(6, yTop, plotWidth - 8, barH);
                }

                // Right-side split Buy / Sell Volume Profile bar
                const buyW = Math.max(1, Math.round(barW * buyFrac));
                const sellW = Math.max(1, barW - buyW);
                if (lv.isPoc) {
                  ctx.fillStyle = 'rgba(245, 158, 11, 0.48)';
                  ctx.fillRect(barX, yTop, barW, barH);
                  // Thin Buy/Sell split indicator inside POC
                  ctx.fillStyle = 'rgba(16, 185, 129, 0.55)';
                  ctx.fillRect(barX + sellW, yTop + barH - 2, buyW, 2);
                  ctx.fillStyle = 'rgba(244, 63, 94, 0.55)';
                  ctx.fillRect(barX, yTop + barH - 2, sellW, 2);
                  const yPoc = Math.round(yTop + barH / 2) + 0.5;
                  ctx.strokeStyle = 'rgba(217, 119, 6, 0.65)';
                  ctx.lineWidth = 1.25;
                  ctx.setLineDash([5, 4]);
                  ctx.beginPath();
                  ctx.moveTo(8, yPoc);
                  ctx.lineTo(plotWidth - 2, yPoc);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  if (!isMobCanvas) {
                    const pocBuyPct = Math.round(buyFrac * 100);
                    drawCleanTag(
                      '🔥 POC ' + Number(hm.pocPrice || 0).toFixed(2) + ' (B' + pocBuyPct + '%/S' + (100 - pocBuyPct) + '%)',
                      14,
                      yPoc - 3,
                      '#b45309',
                      'left',
                      false,
                      true,
                      'rgba(255,251,235,0.94)'
                    );
                  }
                } else if (lv.isHvn || lv.heatIntensity >= 65) {
                  // Split Sell Volume (left, rose) + Buy Volume (right, emerald)
                  ctx.fillStyle = 'rgba(225, 29, 72, 0.34)';
                  ctx.fillRect(barX, yTop, sellW, barH);
                  ctx.fillStyle = 'rgba(16, 185, 129, 0.36)';
                  ctx.fillRect(barX + sellW, yTop, buyW, barH);
                } else {
                  ctx.fillStyle = 'rgba(225, 29, 72, 0.14)';
                  ctx.fillRect(barX, yTop, sellW, barH);
                  ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
                  ctx.fillRect(barX + sellW, yTop, buyW, barH);
                }
              }

              // 0C. Crisp Dashed Callouts for Top BSL Sell Wall (Above) & Top SSL Buy Wall (Below)
              if (!isMobCanvas && hm.nearestSellWall && hm.nearestSellWall.price) {
                const ySw = resolveY(hm.nearestSellWall.price);
                if (ySw !== null && ySw >= topSafeY + 6 && ySw <= plotHeight - 10) {
                  const yLine = Math.round(ySw) + 0.5;
                  ctx.strokeStyle = 'rgba(225, 29, 72, 0.52)';
                  ctx.lineWidth = 1;
                  ctx.setLineDash([3, 3]);
                  ctx.beginPath();
                  ctx.moveTo(8, yLine);
                  ctx.lineTo(plotWidth - 2, yLine);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  drawCleanTag(
                    '🔴 ' + hm.nearestSellWall.label + ' ' + Number(hm.nearestSellWall.price).toFixed(2) + ' (' + hm.nearestSellWall.intensity + '% Heat)',
                    14,
                    yLine - 3,
                    '#be123c',
                    'left',
                    false,
                    true,
                    'rgba(255,241,242,0.94)'
                  );
                }
              }
              if (!isMobCanvas && hm.nearestBuyWall && hm.nearestBuyWall.price) {
                const yBw = resolveY(hm.nearestBuyWall.price);
                if (yBw !== null && yBw >= topSafeY + 6 && yBw <= plotHeight - 10) {
                  const yLine = Math.round(yBw) + 0.5;
                  ctx.strokeStyle = 'rgba(13, 148, 136, 0.54)';
                  ctx.lineWidth = 1;
                  ctx.setLineDash([3, 3]);
                  ctx.beginPath();
                  ctx.moveTo(8, yLine);
                  ctx.lineTo(plotWidth - 2, yLine);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  drawCleanTag(
                    '🟢 ' + hm.nearestBuyWall.label + ' ' + Number(hm.nearestBuyWall.price).toFixed(2) + ' (' + hm.nearestBuyWall.intensity + '% Heat)',
                    14,
                    yLine - 3,
                    '#0f766e',
                    'left',
                    false,
                    true,
                    'rgba(240,253,250,0.94)'
                  );
                }
              }

              // 0D. Visual On-Chart Prediction Magnet Arrow & Target Line
              const pred = hm.prediction;
              if (pred && pred.targetPrice && pred.bias !== 'RANGE_CHOP') {
                const yPred = resolveY(pred.targetPrice);
                const yLive = livePx > 0 ? resolveY(livePx) : null;
                if (yPred !== null && yPred >= topSafeY + 8 && yPred <= plotHeight - 10) {
                  const isBullPred = pred.bias === 'BULLISH';
                  const pStroke = isBullPred ? 'rgba(16, 185, 129, 0.78)' : 'rgba(225, 29, 72, 0.78)';
                  const pTextColor = isBullPred ? '#047857' : '#be123c';
                  const pBg = isBullPred ? 'rgba(236, 253, 245, 0.95)' : 'rgba(255, 241, 242, 0.95)';
                  const yPredLine = Math.round(yPred) + 0.5;

                  // Dashed prediction target line
                  ctx.strokeStyle = pStroke;
                  ctx.lineWidth = 1.4;
                  ctx.setLineDash([6, 3]);
                  ctx.beginPath();
                  ctx.moveTo(Math.max(12, lastV.x - 10), yPredLine);
                  ctx.lineTo(plotWidth - 4, yPredLine);
                  ctx.stroke();
                  ctx.setLineDash([]);

                  // Directional arrow from live price to prediction target
                  if (yLive !== null && Math.abs(yPred - yLive) >= 14) {
                    const arrowX = Math.min(plotWidth - maxBarW - 14, lastV.x + Math.max(14, barStep * 2.2));
                    if (arrowX > lastV.x + 4 && arrowX < plotWidth - 20) {
                      ctx.strokeStyle = pStroke;
                      ctx.lineWidth = 1.8;
                      ctx.beginPath();
                      ctx.moveTo(arrowX, yLive);
                      ctx.lineTo(arrowX, yPred);
                      ctx.stroke();
                      const dirSign = yPred < yLive ? 1 : -1;
                      ctx.fillStyle = pStroke;
                      ctx.beginPath();
                      ctx.moveTo(arrowX, yPred);
                      ctx.lineTo(arrowX - 4.5, yPred + dirSign * 7);
                      ctx.lineTo(arrowX + 4.5, yPred + dirSign * 7);
                      ctx.closePath();
                      ctx.fill();
                    }
                  }

                  drawCleanTag(
                    '🔮 ' + (isBullPred ? 'BULL PRED' : 'BEAR PRED') + ' → $' + Number(pred.targetPrice).toFixed(2) + ' (' + pred.confidencePct + '%)',
                    Math.min(plotWidth - 10, Math.max(14, lastV.x + 8)),
                    yPredLine - 4,
                    pTextColor,
                    'left',
                    false,
                    true,
                    pBg
                  );
                }
              }

              // 0E. On-Chart Compact Heatmap Buy/Sell Volume + Prediction HUD Pill (bottom-left)
              if (!isMobCanvas) {
                const bPct = typeof hm.buyerPressurePct === 'number' ? hm.buyerPressurePct : 50;
                const sPct = typeof hm.sellerPressurePct === 'number' ? hm.sellerPressurePct : (100 - bPct);
                const predShort = pred
                  ? (pred.bias === 'BULLISH' ? '🔮 BULL → $' + Number(pred.targetPrice).toFixed(1) : pred.bias === 'BEARISH' ? '🔮 BEAR → $' + Number(pred.targetPrice).toFixed(1) : '🔮 RANGE')
                  : '';
                const hudText = '🔥 HEATMAP  🟢 Buy ' + bPct + '% (' + Number(hm.recentBuyVolume || 0).toLocaleString() + ')  |  🔴 Sell ' + sPct + '% (' + Number(hm.recentSellVolume || 0).toLocaleString() + ')' + (predShort ? '  |  ' + predShort : '');
                drawCleanTag(hudText, 12, plotHeight - 10, '#1e293b', 'left', false, true, 'rgba(248,250,252,0.92)');
              }
            }

            // --- LAYER 1A: Demand & Order Block (OB) Zones ---
            if (allowOb) {
              // Bottom Major Demand Zone (Soft Mint-Teal)
              const demandLow = minBar.low;
              const demandHigh = demandLow + priceSpan * 0.062;
              const yDemTop = resolveY(demandHigh);
              const yDemBot = resolveY(demandLow);
              if (yDemTop !== null && yDemBot !== null) {
                const startX = Math.max(0, Math.min(minBar.x - barStep * 6, vis[0].x));
                const endX = Math.min(plotWidth - 10, Math.max(minBar.x + barStep * 28, lastV.x - barStep * 6));
                const zTopY = Math.min(yDemTop, yDemBot);
                const zH = Math.max(14, Math.abs(yDemBot - yDemTop));
                if (endX > startX + 24) {
                  ctx.fillStyle = 'rgba(104, 210, 186, 0.22)';
                  ctx.fillRect(startX, zTopY, endX - startX, zH);
                  drawCleanTag('Demand OB', startX + 8, zTopY + zH / 2 + 3, '#065f46', 'left', false, true);
                  activeCounts.ob++;
                }
              }

              // Real Order Blocks from smartMoney.orderBlocks (visible, prioritized unmitigated)
              const obs = (sm && Array.isArray(sm.orderBlocks) ? sm.orderBlocks : [])
                .map((o) => ({ ...o, x: resolveX(o.time) }))
                .filter((o) => o.x !== null && o.x >= 4 && o.x <= lastV.x + 10)
                .sort((a, b) => (a.isMitigated === b.isMitigated ? b.time - a.time : (a.isMitigated ? 1 : -1)));

              const placedObYs = [];
              let hasBearOb = false;
              for (let i = 0; i < obs.length && activeCounts.ob < maxObCount; i++) {
                const o = obs[i];
                const topP = Math.max(o.high || 0, o.low || 0);
                const botP = Math.min(o.high || 0, o.low || 0);
                const y1 = resolveY(topP);
                const y2 = resolveY(botP);
                if (y1 === null || y2 === null) continue;
                const yMid = (y1 + y2) / 2;
                if (placedObYs.some((py) => Math.abs(py - yMid) < 28)) continue;
                const isBullOb = String(o.direction || '').toUpperCase().includes('BULL');
                const zY = Math.min(y1, y2);
                const zH = Math.max(15, Math.abs(y2 - y1));
                const zEnd = lastV.x - 2;
                const zStart = Math.max(8, Math.min(o.x, zEnd - 40));
                const zW = Math.max(36, zEnd - zStart);
                ctx.fillStyle = isBullOb ? 'rgba(96, 206, 182, 0.20)' : 'rgba(214, 114, 130, 0.20)';
                ctx.fillRect(zStart, zY, zW, zH);
                const obLabel = isBullOb ? 'Bull OB' : 'Bear OB';
                drawCleanTag(obLabel, zStart + 6, zY + zH / 2 + 3, isBullOb ? '#065f46' : '#881337', 'left', false, true, 'rgba(255,255,255,0.78)');
                placedObYs.push(yMid);
                if (!isBullOb) hasBearOb = true;
                activeCounts.ob++;
              }

              // Fallback Supply OB block ONLY if no Bearish OB was detected at all and no collision
              if (!hasBearOb && activeCounts.ob < 2 && swingHighs.length >= 1) {
                const midSh = swingHighs.find((h) => h.x > plotWidth * 0.20 && h.x < lastV.x - barStep * 6) || swingHighs[swingHighs.length - 1];
                if (midSh) {
                  const y1 = resolveY(midSh.high - priceSpan * 0.02);
                  const y2 = resolveY(midSh.high - priceSpan * 0.10);
                  if (y1 !== null && y2 !== null) {
                    const yMid = (y1 + y2) / 2;
                    const rx2 = Math.min(lastV.x - barStep, midSh.x + barStep * 22);
                    const zY = Math.min(y1, y2);
                    const zH = Math.max(16, Math.abs(y2 - y1));
                    if (rx2 > midSh.x + 28 && !placedObYs.some((py) => Math.abs(py - yMid) < 28)) {
                      ctx.fillStyle = 'rgba(214, 118, 132, 0.20)';
                      ctx.fillRect(midSh.x, zY, rx2 - midSh.x, zH);
                      drawCleanTag('Bear OB', midSh.x + 6, zY + zH / 2 + 3, '#881337', 'left', false, true, 'rgba(255,255,255,0.78)');
                      placedObYs.push(yMid);
                      activeCounts.ob++;
                    }
                  }
                }
              }
            }

            // --- LAYER 1B: Real Fair Value Gaps (FVG) + Inversion FVGs (iFVG) ---
            if (allowFvg) {
              const placedGapYs = [];

              // 1) Fair Value Gaps (+FVG / -FVG) from backend smartMoney.fvgs (+ direct 3-candle scan fallback)
              let fvgList = (sm && Array.isArray(sm.fvgs) ? sm.fvgs : [])
                .map((f) => ({ ...f, x: resolveX(f.time) }))
                .filter((f) => f.x !== null && f.x >= 4 && f.x <= lastV.x + 10)
                .sort((a, b) => (a.isMitigated === b.isMitigated ? b.time - a.time : (a.isMitigated ? 1 : -1)));

              // Direct 3-candle FVG detector fallback on visible bars if none returned
              if (fvgList.length === 0) {
                for (let i = vis.length - 2; i >= 1; i--) {
                  if (vis[i - 1].high < vis[i + 1].low) {
                    fvgList.push({ time: vis[i].time, x: vis[i].x, direction: 'BULLISH', high: vis[i + 1].low, low: vis[i - 1].high, cePrice: (vis[i + 1].low + vis[i - 1].high) / 2, isMitigated: false });
                  } else if (vis[i - 1].low > vis[i + 1].high) {
                    fvgList.push({ time: vis[i].time, x: vis[i].x, direction: 'BEARISH', high: vis[i - 1].low, low: vis[i + 1].high, cePrice: (vis[i - 1].low + vis[i + 1].high) / 2, isMitigated: false });
                  }
                }
              }

              for (let i = 0; i < fvgList.length && activeCounts.fvg < maxFvgCount; i++) {
                const f = fvgList[i];
                const topP = Math.max(f.high || 0, f.low || 0);
                const botP = Math.min(f.high || 0, f.low || 0);
                const y1 = resolveY(topP);
                const y2 = resolveY(botP);
                if (y1 === null || y2 === null) continue;
                const rawH = Math.abs(y2 - y1);
                if (rawH < 6) continue;
                const yMid = (y1 + y2) / 2;
                if (placedGapYs.some((py) => Math.abs(py - yMid) < 20)) continue;

                const isBullFvg = String(f.direction || '').toUpperCase().includes('BULL');
                const zY = Math.min(y1, y2);
                const zH = Math.max(13, rawH);
                const zEnd = lastV.x - 2;
                const zStart = Math.min(f.x, zEnd - 44);
                const zW = Math.max(44, zEnd - zStart);

                // Clean translucent FVG block + subtle 50% CE midline
                ctx.fillStyle = isBullFvg ? 'rgba(62, 198, 170, 0.20)' : 'rgba(220, 110, 128, 0.21)';
                ctx.fillRect(zStart, zY, zW, zH);

                const yCe = Math.round(zY + zH / 2) + 0.5;
                ctx.strokeStyle = isBullFvg ? 'rgba(13, 148, 136, 0.42)' : 'rgba(190, 18, 60, 0.38)';
                ctx.lineWidth = 0.8;
                ctx.setLineDash([2, 3]);
                ctx.beginPath();
                ctx.moveTo(zStart, yCe);
                ctx.lineTo(zStart + zW, yCe);
                ctx.stroke();
                ctx.setLineDash([]);

                const tag = (isBullFvg ? '+FVG' : '-FVG') + (f.isMitigated ? '' : ' •');
                drawCleanTag(tag, zStart + zW - 5, zY + zH / 2 + 3, isBullFvg ? '#0f766e' : '#9f1239', 'right', false, true, 'rgba(255,255,255,0.72)');
                placedGapYs.push(yMid);
                activeCounts.fvg++;
              }

              // 2) Inversion Fair Value Gaps (+iFVG / -iFVG) — Distinct Institutional Indigo Tint + Dashed Edges
              const ifvgList = (sm && Array.isArray(sm.ifvgs) ? sm.ifvgs : [])
                .map((f) => ({ ...f, x: resolveX(f.time) }))
                .filter((f) => f.x !== null && f.x >= 4 && f.x <= lastV.x + 10)
                .sort((a, b) => (a.isMitigated === b.isMitigated ? b.time - a.time : (a.isMitigated ? 1 : -1)));

              for (let i = 0; i < ifvgList.length && activeCounts.ifvg < maxIfvgCount; i++) {
                const f = ifvgList[i];
                const topP = Math.max(f.high || 0, f.low || 0);
                const botP = Math.min(f.high || 0, f.low || 0);
                const y1 = resolveY(topP);
                const y2 = resolveY(botP);
                if (y1 === null || y2 === null) continue;
                const rawH = Math.abs(y2 - y1);
                const yMid = (y1 + y2) / 2;
                if (placedGapYs.some((py) => Math.abs(py - yMid) < 18)) continue;

                const isBullIfvg = String(f.direction || '').toUpperCase().includes('BULL');
                const zY = Math.min(y1, y2);
                const zH = Math.max(13, rawH);
                const zEnd = lastV.x - 2;
                const zStart = Math.min(f.x, zEnd - 48);
                const zW = Math.max(48, zEnd - zStart);

                // Clean translucent indigo/royal tint for iFVG with subtle dashed horizontal boundaries
                ctx.fillStyle = isBullIfvg ? 'rgba(59, 130, 246, 0.16)' : 'rgba(99, 102, 241, 0.18)';
                ctx.fillRect(zStart, zY, zW, zH);

                ctx.strokeStyle = isBullIfvg ? 'rgba(29, 78, 216, 0.50)' : 'rgba(79, 70, 229, 0.55)';
                ctx.lineWidth = 0.85;
                ctx.setLineDash([3, 2]);
                ctx.beginPath();
                ctx.moveTo(zStart, Math.round(zY) + 0.5);
                ctx.lineTo(zStart + zW, Math.round(zY) + 0.5);
                ctx.moveTo(zStart, Math.round(zY + zH) + 0.5);
                ctx.lineTo(zStart + zW, Math.round(zY + zH) + 0.5);
                ctx.stroke();
                ctx.setLineDash([]);

                const ifvgTag = isBullIfvg ? '+iFVG' : '-iFVG';
                drawCleanTag(ifvgTag, zStart + zW - 5, zY + zH / 2 + 3, '#312e81', 'right', false, true, 'rgba(255,255,255,0.78)');
                placedGapYs.push(yMid);
                activeCounts.ifvg++;
              }
            }

            // --- LAYER 2: Crisp BOS & MSS Structural Brackets ---
            let bestBos = null;
            if (allowStruct) {
              function findBos(dir) {
                const list = dir === 'BULL' ? swingHighs : swingLows;
                let best = null;
                for (let i = list.length - 1; i >= 0; i--) {
                  const sw = list[i];
                  if (sw.vIdx > vis.length - 5) continue;
                  for (let j = sw.vIdx + 4; j < vis.length; j++) {
                    const broke = dir === 'BULL' ? (vis[j].close > sw.high) : (vis[j].close < sw.low);
                    if (broke) {
                      const span = vis[j].x - sw.x;
                      if (span >= 36 && (!best || span > (best.x2 - best.x1))) {
                        best = { x1: sw.x, x2: vis[j].x, price: dir === 'BULL' ? sw.high : sw.low, dir, swingBar: sw, breakBar: vis[j] };
                      }
                      break;
                    }
                  }
                }
                return best;
              }
              bestBos = findBos(isLong ? 'BULL' : 'BEAR') || findBos(isLong ? 'BEAR' : 'BULL');

              if (bestBos) {
                const yBos = resolveY(bestBos.price);
                if (yBos !== null && yBos > 18 && yBos < plotHeight - 16) {
                  const tickDir = bestBos.dir === 'BULL' ? 1 : -1;
                  const x1p = Math.round(bestBos.x1) + 0.5;
                  const x2p = Math.round(bestBos.x2) + 0.5;
                  const yLine = Math.round(yBos - tickDir * 5) + 0.5;
                  ctx.strokeStyle = 'rgba(30, 41, 59, 0.85)';
                  ctx.lineWidth = 1;
                  ctx.beginPath();
                  ctx.moveTo(x1p, yLine + tickDir * 7);
                  ctx.lineTo(x1p, yLine);
                  ctx.lineTo(x2p, yLine);
                  ctx.lineTo(x2p, yLine + tickDir * 7);
                  ctx.stroke();

                  drawCleanTag('Bos', (x1p + x2p) / 2, bestBos.dir === 'BULL' ? yLine + 12 : yLine - 4, '#1e293b', 'center', true, false);
                  activeCounts.bos++;
                }
              }

              // Real Market Structure Shift (MSS / CHoCH) from smartMoney.mssList
              const mssArr = (sm && Array.isArray(sm.mssList) ? sm.mssList : [])
                .map((m) => ({ ...m, x: resolveX(m.time) }))
                .filter((m) => m.x !== null && m.x >= 35 && m.x <= lastV.x + 4)
                .slice(-2);

              for (let i = mssArr.length - 1; i >= 0 && activeCounts.mss < 1; i--) {
                const m = mssArr[i];
                const yMss = resolveY(m.cePrice || m.price);
                if (yMss === null || yMss < 20 || yMss > plotHeight - 18) continue;
                const isBullMss = String(m.direction || '').toUpperCase().includes('BULL');
                const mx1 = Math.max(12, m.x - barStep * 14);
                const mx2 = m.x + barStep * 2;
                const yM = Math.round(yMss) + 0.5;

                ctx.strokeStyle = '#1d3b8b';
                ctx.lineWidth = 1;
                ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.moveTo(mx1, yM);
                ctx.lineTo(mx2, yM);
                ctx.stroke();
                ctx.setLineDash([]);

                drawCleanTag(isBullMss ? 'MSS ↑' : 'MSS ↓', (mx1 + mx2) / 2, isBullMss ? yM - 4 : yM + 11, '#1d3b8b', 'center', false, true, 'rgba(255,255,255,0.75)');
                activeCounts.mss++;
              }

              // Change in State of Delivery (CISD) from smartMoney.cisdList (or crisp engulfing shift near last swing)
              const cisdArr = (sm && Array.isArray(sm.cisdList) ? sm.cisdList : [])
                .map((c) => ({ ...c, x: resolveX(c.time) }))
                .filter((c) => c.x !== null && c.x >= 30 && c.x <= lastV.x + 4);
              let cisdItem = cisdArr.length > 0 ? cisdArr[cisdArr.length - 1] : null;
              if (!cisdItem && vis.length > 10) {
                for (let i = vis.length - 2; i >= Math.max(4, vis.length - 18); i--) {
                  const cur = vis[i];
                  const prev = vis[i - 1];
                  if (isLong && cur.close > prev.open && prev.close < prev.open && (cur.close - cur.open) > (prev.open - prev.close) * 1.15) {
                    cisdItem = { x: cur.x, price: prev.open, direction: 'BULLISH' };
                    break;
                  }
                  if (!isLong && cur.close < prev.open && prev.close > prev.open && (cur.open - cur.close) > (prev.close - prev.open) * 1.15) {
                    cisdItem = { x: cur.x, price: prev.open, direction: 'BEARISH' };
                    break;
                  }
                }
              }
              if (cisdItem) {
                const yCisd = resolveY(cisdItem.price || cisdItem.cePrice);
                if (yCisd !== null && yCisd > 22 && yCisd < plotHeight - 18) {
                  const cy = Math.round(yCisd) + 0.5;
                  const cx1 = Math.max(12, cisdItem.x - barStep * 7);
                  const cx2 = Math.min(lastV.x + barStep * 3, cisdItem.x + barStep * 4);
                  ctx.strokeStyle = 'rgba(49, 46, 129, 0.72)';
                  ctx.lineWidth = 1;
                  ctx.setLineDash([2, 2]);
                  ctx.beginPath();
                  ctx.moveTo(cx1, cy);
                  ctx.lineTo(cx2, cy);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  if (drawCleanTag('CISD', cx1, cy - 4, '#312e81', 'left', false, true, 'rgba(255,255,255,0.75)')) {
                    activeCounts.cisd++;
                  }
                }
              }
            }

            // --- LAYER 3: Clean Hollow Swing / Liquidity Sweep Circles (○ + Sweep Tag) ---
            const circlePoints = [];
            const sortedLows = [...swingLows].sort((a, b) => a.low - b.low);
            for (let i = 0; i < sortedLows.length && circlePoints.length < 2; i++) {
              const cand = sortedLows[i];
              if (circlePoints.every((p) => Math.abs(p.x - cand.x) > 36)) {
                circlePoints.push({ x: cand.x, y: cand.yLow, kind: 'LOW', bar: cand });
              }
            }
            const sortedHighs = [...swingHighs].filter((h) => !bestBos || Math.abs(h.x - bestBos.x1) > 25).sort((a, b) => b.high - a.high);
            if (sortedHighs.length > 0) {
              const ch = sortedHighs[0];
              if (circlePoints.every((p) => Math.abs(p.x - ch.x) > 28)) {
                circlePoints.push({ x: ch.x, y: ch.yHigh, kind: 'HIGH', bar: ch });
              }
            }

            if (allowStruct) {
              ctx.strokeStyle = 'rgba(30, 41, 59, 0.74)';
              ctx.lineWidth = 1.05;
              for (let i = 0; i < circlePoints.length; i++) {
                const cp = circlePoints[i];
                if (cp.y !== null && cp.x > 10 && cp.x < plotWidth - 10) {
                  ctx.beginPath();
                  ctx.arc(cp.x, cp.y, circleRad, 0, Math.PI * 2);
                  ctx.stroke();
                  if (i === 0) {
                    const swLabel = cp.kind === 'LOW' ? 'SSL Sweep' : 'BSL Sweep';
                    drawCleanTag(swLabel, cp.x, cp.kind === 'LOW' ? cp.y + 20 : cp.y - 13, '#475569', 'center', true, false);
                  }
                  activeCounts.sweep++;
                }
              }

              // --- LAYER 4: Curved Callout Arrow + Minimal Editorial Annotations ---
              const midSwingCand = swingHighs.find((h) => h.x > plotWidth * 0.18 && h.x < lastV.x - 36 && (!bestBos || Math.abs(h.x - bestBos.x1) > 20))
                || (sortedHighs.length > 0 ? sortedHighs[0] : null);
              if (midSwingCand && midSwingCand.yHigh !== null && midSwingCand.x > 30 && midSwingCand.x < lastV.x - 24) {
                const axStart = midSwingCand.x + 38;
                const ayStart = Math.max(24, midSwingCand.yHigh + 4);
                const axEnd = midSwingCand.x + 16;
                const ayEnd = Math.min(plotHeight - 24, midSwingCand.yHigh + 28);
                ctx.strokeStyle = 'rgba(30, 41, 59, 0.74)';
                ctx.lineWidth = 0.95;
                ctx.beginPath();
                ctx.moveTo(axStart, ayStart);
                ctx.quadraticCurveTo(axStart - 17, ayStart + 2, axEnd, ayEnd);
                ctx.stroke();
                drawOpenArrowHead(axStart - 14, ayStart + 6, axEnd, ayEnd, 4.5);
                drawCleanTag('Failed tp', axStart + 4, ayStart + 3, '#334155', 'left', true, false);
              }

              // If active lifecycle hit SL or TP recently, add clean leader callout like screenshot
              if (lc && (lc.hitSl || lc.hitTp1 || lc.hitTp2)) {
                const calloutText = lc.hitSl ? 'SL 🎯 HIT' : (lc.hitTp2 ? 'TP2 🎯 HIT' : 'TP1 🎯 HIT');
                const targetX = lastV.x - barStep * 2;
                const targetY = isLong ? (lastV.yHigh || 40) : (lastV.yLow || plotHeight - 40);
                const labelX = Math.max(80, targetX - 90);
                const labelY = Math.max(28, targetY - 24);
                ctx.strokeStyle = 'rgba(30, 41, 59, 0.75)';
                ctx.lineWidth = 0.95;
                ctx.beginPath();
                ctx.moveTo(labelX + 26, labelY + 2);
                ctx.lineTo(targetX - 4, targetY - 2);
                ctx.stroke();
                drawCleanTag(calloutText, labelX + 22, labelY + 4, '#1e3a8a', 'right', false, true);
              }
            }

            // --- LAYER 5 & 6: LOCKED Structural POI Zone + Non-Dynamic R:R Box + Exact Levels ---
            // Strict Stand-Aside Mode: draw NO entry box when setup is invalid / standing aside
            const lz = setup && setup.lockedZone ? setup.lockedZone : null;
            const saDecision = currentAnalysis && currentAnalysis.standAside ? currentAnalysis.standAside : null;
            const allowBoxDraw = Boolean(showRRBox && setup && setup.direction !== 'NONE' && (lz || selectedRRSetup));
            if (allowBoxDraw) {
              const dec = currentSymbol === 'XAUUSD' ? 2 : 2;
              const entryPrice = Number(lz ? lz.entry : (setup.entryPrice != null ? setup.entryPrice : (lc ? lc.entryPrice : setup.entry)) || 0);
              const stopLoss = Number(lz ? lz.stopLoss : (setup.stopLoss != null ? setup.stopLoss : (lc ? lc.stopLoss : setup.stopLoss)) || 0);
              const tp1Price = Number(lz ? lz.tp1 : (setup.tp1 || 0));
              const tp2Price = Number(lz ? lz.tp2 : (setup.tp2 || setup.tp1 || 0));
              const isSetupLong = lz ? (lz.direction === 'LONG') : isLong;
              const statusStr = lz ? lz.status : (lc && lc.isActivated ? 'ACTIVE' : 'PENDING');
              const zoneLabel = lz ? lz.zoneType : 'POI';

              if (entryPrice > 0 && stopLoss > 0 && tp2Price > 0) {
                const yEntry = resolveY(entryPrice);
                const ySl = resolveY(stopLoss);
                const yTp1 = tp1Price > 0 ? resolveY(tp1Price) : null;
                const yTp2 = resolveY(tp2Price);

                // Fixed horizontal anchor: locked to the origin candle timestamp (NOT sliding with live ticks!)
                const anchorXRaw = (lz && lz.anchorTime) ? resolveX(lz.anchorTime) : null;
                const xZoneStart = anchorXRaw !== null ? Math.max(8, anchorXRaw) : Math.max(16, lastV.x - barStep * 12);
                const fixedBoxW = isMobCanvas
                  ? Math.max(76, Math.min(112, Math.round(plotWidth * 0.36)))
                  : Math.max(110, Math.min(210, barStep * 24));
                // Position the R:R box starting cleanly at the activation/origin edge without drifting on every tick
                const actXRaw = (lz && lz.activatedTime) ? resolveX(lz.activatedTime) : null;
                let xBoxStart = actXRaw !== null ? actXRaw : Math.max(xZoneStart, lastV.x - barStep * 2);
                const minRightRoom = isMobCanvas ? 74 : 95;
                if (xBoxStart > plotWidth - minRightRoom) xBoxStart = plotWidth - minRightRoom;
                const xBoxEnd = Math.min(plotWidth - 6, xBoxStart + fixedBoxW);
                const boxW = Math.max(54, xBoxEnd - xBoxStart);

                if (yEntry !== null) {
                  // 5A. Exact Structural POI Zone (anchored strictly to real zoneTop / zoneBottom prices!)
                  const zTopP = (lz && lz.zoneTop) ? lz.zoneTop : (entryPrice + Math.abs(entryPrice - stopLoss) * 0.25);
                  const zBotP = (lz && lz.zoneBottom) ? lz.zoneBottom : (entryPrice - Math.abs(entryPrice - stopLoss) * 0.25);
                  const yZt = resolveY(Math.max(zTopP, zBotP));
                  const yZb = resolveY(Math.min(zTopP, zBotP));
                  if (yZt !== null && yZb !== null) {
                    const poiTop = Math.min(yZt, yZb);
                    const poiH = Math.max(10, Math.abs(yZb - yZt));
                    const grayX2 = Math.min(plotWidth - 4, xBoxEnd + 6);
                    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
                    ctx.fillRect(xZoneStart, poiTop, Math.max(24, grayX2 - xZoneStart), poiH);
                    if (!isMobCanvas) {
                      if (xBoxStart - xZoneStart > 55) {
                        drawCleanTag('POI · ' + zoneLabel, xZoneStart + 6, poiTop + poiH / 2 + 3, '#334155', 'left', true, true, 'rgba(255,255,255,0.78)');
                      } else {
                        drawCleanTag('POI · ' + zoneLabel, xBoxStart - 6, poiTop + poiH / 2 + 3, '#334155', 'right', true, true, 'rgba(255,255,255,0.82)');
                      }
                    }
                  }

                  // 5B. Exact Locked Two-Tone Position R:R Box (Exact Entry, Exact SL, Exact TP1/TP2 — ZERO distortion!)
                  const clampedTp2 = yTp2 !== null ? Math.max(topSafeY + 2, Math.min(plotHeight - 6, yTp2)) : (isSetupLong ? topSafeY + 4 : plotHeight - 10);
                  const clampedSl = ySl !== null ? Math.max(topSafeY + 2, Math.min(plotHeight - 6, ySl)) : (isSetupLong ? plotHeight - 10 : topSafeY + 4);

                  // Profit Zone (Mint-Teal: Exact Entry -> Exact TP2)
                  ctx.fillStyle = 'rgba(72, 200, 174, 0.26)';
                  ctx.fillRect(xBoxStart, Math.min(clampedTp2, yEntry), boxW, Math.max(4, Math.abs(yEntry - clampedTp2)));

                  // Risk Zone (Dusty Rose: Exact Entry -> Exact SL)
                  ctx.fillStyle = 'rgba(208, 114, 128, 0.26)';
                  ctx.fillRect(xBoxStart, Math.min(yEntry, clampedSl), boxW, Math.max(4, Math.abs(clampedSl - yEntry)));

                  // Exact Entry Divider Line (Crisp Dark Slate)
                  const yEntSnap = Math.round(yEntry) + 0.5;
                  ctx.strokeStyle = '#0f172a';
                  ctx.lineWidth = 1.1;
                  ctx.setLineDash([4, 3]);
                  ctx.beginPath();
                  ctx.moveTo(xBoxStart, yEntSnap);
                  ctx.lineTo(xBoxEnd, yEntSnap);
                  ctx.stroke();
                  ctx.setLineDash([]);

                  // Exact BE Trigger (+1R) / BE Protected dotted line inside R:R box
                  const bePrice = (lz && lz.beTrigger > 0) ? lz.beTrigger : (isSetupLong ? entryPrice + riskPts : entryPrice - riskPts);
                  const yBe = resolveY(bePrice);
                  if (yBe !== null && yBe > topSafeY + 6 && yBe < plotHeight - 10 && Math.abs(yBe - yEntry) > 12 && (yTp1 === null || Math.abs(yBe - yTp1) > 12)) {
                    const yBeSnap = Math.round(yBe) + 0.5;
                    ctx.strokeStyle = (lz && lz.beLocked) ? 'rgba(2, 132, 199, 0.85)' : 'rgba(56, 189, 248, 0.55)';
                    ctx.lineWidth = 0.85;
                    ctx.setLineDash([2, 3]);
                    ctx.beginPath();
                    ctx.moveTo(xBoxStart, yBeSnap);
                    ctx.lineTo(xBoxEnd, yBeSnap);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    if (!isMobCanvas) {
                      drawCleanTag((lz && lz.beLocked) ? '🛡️ BE LOCKED (+1R)' : 'BE +1R ' + bePrice.toFixed(dec), xBoxEnd - 4, yBeSnap - 3, '#0369a1', 'right', false, true, 'rgba(255,255,255,0.82)');
                    }
                  }

                  // Exact TP1 Intermediate Target Dotted Line (1:2 Primary Target)
                  const riskPts = Math.abs(entryPrice - stopLoss);
                  const tp1Pts = tp1Price > 0 ? Math.abs(tp1Price - entryPrice) : riskPts * 2;
                  const tp2Pts = Math.abs(tp2Price - entryPrice);
                  if (yTp1 !== null && yTp1 > topSafeY + 6 && yTp1 < plotHeight - 10 && Math.abs(yTp1 - yEntry) > 14 && Math.abs(yTp1 - clampedTp2) > 14) {
                    const yT1Snap = Math.round(yTp1) + 0.5;
                    ctx.strokeStyle = 'rgba(13, 148, 136, 0.65)';
                    ctx.lineWidth = 0.9;
                    ctx.setLineDash([3, 3]);
                    ctx.beginPath();
                    ctx.moveTo(xBoxStart, yT1Snap);
                    ctx.lineTo(xBoxEnd, yT1Snap);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    if (!isMobCanvas) {
                      drawCleanTag('TP1 ' + tp1Price.toFixed(dec) + ' (1:2 · +' + tp1Pts.toFixed(1) + ')', xBoxEnd - 4, yT1Snap - 3, '#0f766e', 'right', false, true, 'rgba(255,255,255,0.82)');
                    }
                  }

                  // Exact Price Tags cleanly placed on right edge of Locked Box (TP, TP1, Entry, SL — zero collision!)
                  const rrStr = (tp2Pts / Math.max(0.01, riskPts)).toFixed(1);
                  const tpTxt = isMobCanvas ? ('TP ' + tp2Price.toFixed(1) + ' (+' + tp2Pts.toFixed(0) + ')') : ('TP2 ' + tp2Price.toFixed(dec) + ' (1:' + rrStr + ' · +' + tp2Pts.toFixed(1) + ')');
                  drawCleanTag(tpTxt, xBoxEnd - 3, isSetupLong ? clampedTp2 + 11 : clampedTp2 - 4, '#065f46', 'right', false, true, 'rgba(255,255,255,0.88)');

                  const dirWord = isSetupLong ? 'BUY' : 'SELL';
                  const stLabel = (lz && lz.beLocked) ? 'BE LOCK' : (statusStr === 'PENDING' ? 'LIMIT' : statusStr.replace('_', ' '));
                  const entBadgeColor = (lz && lz.beLocked) ? '#0369a1' : (statusStr === 'SL_HIT' ? '#be123c' : (statusStr === 'TP2_HIT' || statusStr === 'TP1_HIT' ? '#047857' : '#0f172a'));
                  const entTxt = isMobCanvas ? (dirWord + ' ' + entryPrice.toFixed(1) + ((lz && lz.beLocked) ? ' BE' : '')) : (dirWord + ' ' + stLabel + ' ' + entryPrice.toFixed(dec));
                  drawCleanTag(entTxt, xBoxEnd - 3, yEntSnap - 4, entBadgeColor, 'right', false, true, 'rgba(255,255,255,0.92)');

                  const slLabelY = isSetupLong ? Math.min(plotHeight - 6, clampedSl + 11) : Math.max(topSafeY + 10, clampedSl - 4);
                  const slTxt = isMobCanvas ? ('SL ' + stopLoss.toFixed(1) + ' (-' + riskPts.toFixed(0) + ')') : ('SL ' + stopLoss.toFixed(dec) + ' (-' + riskPts.toFixed(1) + ')');
                  drawCleanTag(slTxt, xBoxEnd - 3, slLabelY, '#9f1239', 'right', false, true, 'rgba(255,255,255,0.90)');

                  // 5C. Accurate Projected Path Arrow (ONLY guides from live candle into exact locked Entry -> exact TP2!)
                  const curPrice = (typeof lastKnownBid === 'number' && lastKnownBid > 0) ? lastKnownBid : lastV.close;
                  const yCur = resolveY(curPrice);
                  if (yCur !== null && statusStr === 'PENDING') {
                    const p0x = lastV.x + 3;
                    const p0y = yCur;
                    const pMidX = xBoxStart + boxW * 0.28;
                    const pMidY = yEntry;
                    const pEndX = xBoxStart + boxW * 0.68;
                    const pEndY = clampedTp2 + (isSetupLong ? 12 : -12);

                    ctx.strokeStyle = 'rgba(30, 41, 59, 0.80)';
                    ctx.lineWidth = 1.05;
                    ctx.beginPath();
                    ctx.moveTo(p0x, p0y);
                    // Clean 2-leg pullback into exact locked entry, then straight to TP
                    if (Math.abs(pMidY - p0y) > 16) {
                      const z1x = p0x + (pMidX - p0x) * 0.45;
                      const z1y = p0y + (pMidY - p0y) * 0.55;
                      const z2x = p0x + (pMidX - p0x) * 0.65;
                      const z2y = p0y + (pMidY - p0y) * 0.35;
                      ctx.lineTo(z1x, z1y);
                      ctx.lineTo(z2x, z2y);
                    }
                    ctx.lineTo(pMidX, pMidY);
                    ctx.lineTo(pEndX, pEndY);
                    ctx.stroke();
                    drawOpenArrowHead(pMidX, pMidY, pEndX, pEndY, 7);
                  } else if (yCur !== null && (statusStr === 'ACTIVE' || statusStr === 'TP1_HIT')) {
                    const p0x = lastV.x + 3;
                    const p0y = yCur;
                    const pEndX = xBoxStart + boxW * 0.72;
                    const pEndY = clampedTp2 + (isSetupLong ? 12 : -12);
                    ctx.strokeStyle = 'rgba(15, 118, 110, 0.85)';
                    ctx.lineWidth = 1.1;
                    ctx.beginPath();
                    ctx.moveTo(p0x, p0y);
                    ctx.lineTo(pEndX, pEndY);
                    ctx.stroke();
                    drawOpenArrowHead(p0x, p0y, pEndX, pEndY, 7);
                  } else if (statusStr === 'SL_HIT' || statusStr === 'TP2_HIT') {
                    const resX = (lz && lz.resolvedTime && resolveX(lz.resolvedTime)) || lastV.x;
                    const resY = statusStr === 'SL_HIT' ? clampedSl : clampedTp2;
                    const lblX = Math.max(80, resX - 65);
                    const lblY = Math.max(26, resY - 22);
                    ctx.strokeStyle = 'rgba(30, 41, 59, 0.75)';
                    ctx.lineWidth = 0.95;
                    ctx.beginPath();
                    ctx.moveTo(lblX + 4, lblY + 2);
                    ctx.lineTo(resX - 3, resY);
                    ctx.stroke();
                    drawCleanTag(statusStr === 'SL_HIT' ? 'SL 🎯 HIT' : 'TP 🎯 HIT', lblX, lblY + 4, statusStr === 'SL_HIT' ? '#be123c' : '#047857', 'right', false, true, 'rgba(255,255,255,0.85)');
                  }
                }
              }
            }

            // --- LAYER 7: Crisp Top-Left TradingView Institutional SMC Header Strip ---
            const isMt5Live = Boolean(window._isMt5LiveFeed || (currentAnalysis && String(currentAnalysis.dataSource || '').includes('MT5 LIVE')));
            ctx.textAlign = 'left';
            if (isMobCanvas) {
              // Compact 2-Line Mobile Header (zero right-edge clipping!)
              ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
              ctx.fillRect(0, 0, plotWidth, 29);

              let mx = 8;
              const row1 = [
                { label: currentSymbol + ' · ' + String(currentTf || '15m').toUpperCase(), color: '#0f172a', bold: true },
                { label: isMt5Live ? '● MT5' : '● SPOT', color: isMt5Live ? '#059669' : '#64748b', bold: true },
                { label: 'FVG(' + activeCounts.fvg + ')', color: '#0f766e' },
                { label: 'iFVG(' + activeCounts.ifvg + ')', color: '#312e81' },
                { label: 'OB(' + activeCounts.ob + ')', color: '#881337' },
              ];
              for (let i = 0; i < row1.length; i++) {
                const p = row1[i];
                ctx.font = (p.bold ? '700 ' : '600 ') + '9px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
                const w = ctx.measureText(p.label).width;
                if (mx + w > plotWidth - 4) break;
                ctx.fillStyle = p.color;
                ctx.fillText(p.label, mx, 12);
                mx += w + 7;
              }

              if (lz) {
                const line2 = '🔒 ' + lz.direction + ' @ ' + lz.entry.toFixed(2) + ' · ' + lz.zoneType + ' (1:' + lz.rrRatio.toFixed(1) + ')';
                ctx.font = '700 9px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
                ctx.fillStyle = '#1d3b8b';
                ctx.fillText(line2, 8, 24);
              } else if (saDecision && !saDecision.canTrade) {
                const line2 = '⏳ STAND ASIDE · ' + String(saDecision.label || 'NO TRADE');
                ctx.font = '700 9px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
                ctx.fillStyle = '#b45309';
                ctx.fillText(line2, 8, 24);
              }
            } else {
              const legendParts = [
                { label: currentSymbol + ' · ' + String(currentTf || '15m').toUpperCase(), color: '#0f172a', bold: true },
                { label: isMt5Live ? '● MT5 LIVE' : '● SPOT', color: isMt5Live ? '#059669' : '#64748b', bold: true },
                ...(lz
                  ? [{ label: '🔒 ' + lz.direction + ' @ ' + lz.entry.toFixed(2) + ' (' + lz.zoneType + ')', color: '#1d3b8b', bold: true }]
                  : saDecision && !saDecision.canTrade
                  ? [{ label: '⏳ STAND ASIDE · ' + String(saDecision.label || 'NO TRADE'), color: '#b45309', bold: true }]
                  : []),
                { label: 'FVG (' + activeCounts.fvg + ')', color: '#0f766e', dot: 'rgba(62,198,170,0.85)' },
                { label: 'iFVG (' + activeCounts.ifvg + ')', color: '#312e81', dot: 'rgba(99,102,241,0.85)' },
                { label: 'OB (' + activeCounts.ob + ')', color: '#881337', dot: 'rgba(214,114,130,0.85)' },
                { label: 'BOS', color: '#1e293b' },
                { label: 'MSS', color: '#1d3b8b' },
                { label: 'Sweep', color: '#475569' },
                ...(activeCounts.cisd > 0 ? [{ label: 'CISD', color: '#312e81' }] : []),
              ];
              let lxCursor = 10;
              const lyTop = 16;
              for (let i = 0; i < legendParts.length; i++) {
                const part = legendParts[i];
                if (part.dot) {
                  ctx.fillStyle = part.dot;
                  ctx.fillRect(lxCursor, lyTop - 7, 7, 7);
                  lxCursor += 10;
                }
                ctx.font = (part.bold ? '700 ' : '600 ') + '10px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
                ctx.fillStyle = part.color;
                ctx.fillText(part.label, lxCursor, lyTop);
                lxCursor += ctx.measureText(part.label).width + 11;
              }
            }

            // --- LAYER 8: On-Chart Strict Stand-Aside / Lifecycle Status Card (Top-Right of Plot) ---
            if (saDecision && !selectedRRSetup) {
              const isAllowed = Boolean(saDecision.canTrade && lz);
              const confPassed = saDecision.confirmationsPassed != null ? saDecision.confirmationsPassed : (currentAnalysis?.confirmation5?.passedCount ?? 0);
              const gradeStr = saDecision.setupGrade || currentAnalysis?.setupGrade || '-';
              const stageStr = !isAllowed
                ? ('⏳ STAND ASIDE · ' + String(saDecision.label || 'NO TRADE'))
                : lz.status === 'TP1_HIT'
                ? '🎯 TP1 HIT (1:2) · BE PROTECTED'
                : lz.beLocked
                ? '🛡️ BE PROTECTED · 1 LOCKED'
                : lz.status === 'ACTIVE'
                ? '⚡ ACTIVATED · 1 LOCKED'
                : ('🔒 ' + String(saDecision.label || 'VALID SETUP') + ' · WAITING FILL');
              const subLine = isAllowed
                ? (confPassed + '/5 Conf · Grade ' + gradeStr + ' · ' + lz.zoneType + ' (1:' + lz.rrRatio.toFixed(1) + ')')
                : (confPassed + '/5 Conf · Grade ' + gradeStr + ' · Min 4/5 + A/A+ + POI');

              ctx.save();
              const padX = isMobCanvas ? 7 : 10;
              const cardH = isMobCanvas ? 30 : 36;
              ctx.font = '700 ' + (isMobCanvas ? '9px' : '10px') + ' -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
              const w1 = ctx.measureText(stageStr).width;
              ctx.font = '600 ' + (isMobCanvas ? '8px' : '9px') + ' -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
              const w2 = ctx.measureText(subLine).width;
              const cardW = Math.min(plotWidth - 16, Math.max(w1, w2) + padX * 2);
              const cardX = Math.max(8, plotWidth - cardW - 8);
              const cardY = isMobCanvas ? 32 : 24;

              ctx.fillStyle = isAllowed ? 'rgba(236, 253, 245, 0.94)' : 'rgba(255, 251, 235, 0.95)';
              ctx.strokeStyle = isAllowed ? 'rgba(16, 185, 129, 0.65)' : 'rgba(217, 119, 6, 0.65)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(cardX, cardY, cardW, cardH, 6);
              } else {
                ctx.rect(cardX, cardY, cardW, cardH);
              }
              ctx.fill();
              ctx.stroke();

              ctx.textAlign = 'left';
              ctx.font = '700 ' + (isMobCanvas ? '9px' : '10px') + ' -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
              ctx.fillStyle = isAllowed ? '#065f46' : '#92400e';
              ctx.fillText(stageStr, cardX + padX, cardY + (isMobCanvas ? 12 : 14));

              ctx.font = '600 ' + (isMobCanvas ? '8px' : '9px') + ' -apple-system, BlinkMacSystemFont, "Trebuchet MS", Inter, sans-serif';
              ctx.fillStyle = isAllowed ? '#047857' : '#78350f';
              ctx.fillText(subLine, cardX + padX, cardY + (isMobCanvas ? 23 : 28));
              ctx.restore();
            }
          }
        }

        ctx.restore();
        ctx.restore();
        return;
      }

      // --- 1. Asian Session Range Band ---
      if (showSessions && currentAnalysis && currentAnalysis.liquidityLevels) {
        const aHigh = currentAnalysis.liquidityLevels.asianHigh;
        const aLow = currentAnalysis.liquidityLevels.asianLow;
        if (aHigh && aLow && aHigh > aLow) {
          const yAh = resolveY(aHigh);
          const yAl = resolveY(aLow);
          if (yAh !== null && yAl !== null) {
            const yTop = Math.min(yAh, yAl);
            const bH = Math.max(3, Math.abs(yAl - yAh));
            const sX = 12;
            const sW = Math.max(50, plotWidth - sX);

            ctx.fillStyle = 'rgba(251, 191, 36, 0.05)';
            ctx.fillRect(sX, yTop, sW, bH);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 4]);
            ctx.strokeRect(sX, yTop, sW, bH);
            ctx.setLineDash([]);

            ctx.font = 'bold 8.5px JetBrains Mono, monospace';
            ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
            ctx.textAlign = 'right';
            ctx.fillText('⚡ ASIAN HIGH $' + aHigh.toFixed(2), sX + sW - 8, yAh - 4);
            ctx.fillText('⚡ ASIAN LOW $' + aLow.toFixed(2), sX + sW - 8, yAl + 11);
          }
        }
      }

      // --- 2. Dealing Range (Swing High / Swing Low) Markers ---
      if (currentAnalysis && currentAnalysis.ictStructure) {
        const sh = currentAnalysis.ictStructure.lastSwingHigh;
        const sl = currentAnalysis.ictStructure.lastSwingLow;
        if (sh) {
          const ySh = resolveY(sh);
          if (ySh !== null && ySh > 5 && ySh < rect.height - 5) {
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 4]);
            ctx.beginPath();
            ctx.moveTo(12, ySh);
            ctx.lineTo(plotWidth, ySh);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = 'bold 8.5px JetBrains Mono, monospace';
            ctx.fillStyle = '#f43f5e';
            ctx.textAlign = 'left';
            ctx.fillText('🔴 SWING HIGH $' + sh.toFixed(2), 16, ySh - 4);
          }
        }
        if (sl) {
          const ySl = resolveY(sl);
          if (ySl !== null && ySl > 5 && ySl < rect.height - 5) {
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 4]);
            ctx.beginPath();
            ctx.moveTo(12, ySl);
            ctx.lineTo(plotWidth, ySl);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = 'bold 8.5px JetBrains Mono, monospace';
            ctx.fillStyle = '#10b981';
            ctx.textAlign = 'left';
            ctx.fillText('🟢 SWING LOW $' + sl.toFixed(2), 16, ySl + 11);
          }
        }
      }

      // --- 3. Active Fair Value Gap (FVG) Shaded Zone ---
      if (showFvgZones && currentAnalysis) {
        const fvgPro = currentAnalysis.ictStructure?.sweepBosFvgPro?.fvgPro;
        const activeFvg = currentAnalysis.smartMoney?.activeFvg;
        const fvgZone = currentAnalysis.ictStructure?.activeFvgZone;

        const fTop = fvgZone ? fvgZone.top : (activeFvg ? activeFvg.top : (fvgPro?.detected ? fvgPro.fvgTop : null));
        const fBottom = fvgZone ? fvgZone.bottom : (activeFvg ? activeFvg.bottom : (fvgPro?.detected ? fvgPro.fvgBottom : null));
        const fCe = (fTop != null && fBottom != null) ? (fTop + fBottom) / 2 : (activeFvg ? activeFvg.cePrice : (fvgPro?.consequentEncroachment || null));
        const fType = fvgZone?.type || activeFvg?.direction || fvgPro?.type || 'BULLISH';
        const isBullFvg = String(fType).toUpperCase().includes('BULL');

        if (fTop != null && fBottom != null && fTop > 0 && fBottom > 0) {
          const yFvgTop = resolveY(Math.max(fTop, fBottom));
          const yFvgBottom = resolveY(Math.min(fTop, fBottom));
          const yFvgCe = fCe != null ? resolveY(fCe) : null;

          if (yFvgTop !== null && yFvgBottom !== null) {
            const fH = Math.max(3, Math.abs(yFvgBottom - yFvgTop));
            const fY = Math.min(yFvgTop, yFvgBottom);
            const fvgX = 12;
            const fvgW = Math.max(50, plotWidth - fvgX);

            ctx.fillStyle = isBullFvg ? 'rgba(16, 185, 129, 0.14)' : 'rgba(244, 63, 94, 0.14)';
            ctx.fillRect(fvgX, fY, fvgW, fH);
            ctx.strokeStyle = isBullFvg ? 'rgba(16, 185, 129, 0.55)' : 'rgba(244, 63, 94, 0.55)';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 2]);
            ctx.strokeRect(fvgX, fY, fvgW, fH);
            ctx.setLineDash([]);

            if (yFvgCe !== null && yFvgCe >= fY && yFvgCe <= fY + fH) {
              ctx.strokeStyle = isBullFvg ? '#34d399' : '#fb7185';
              ctx.lineWidth = 1.2;
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(fvgX, yFvgCe);
              ctx.lineTo(fvgX + fvgW, yFvgCe);
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.font = 'bold 9px JetBrains Mono, monospace';
              ctx.fillStyle = isBullFvg ? '#10b981' : '#f43f5e';
              ctx.textAlign = 'left';
              ctx.fillText((isBullFvg ? '🟢 +FVG PRO CE ' : '🔴 -FVG PRO CE ') + '$' + (fCe ? fCe.toFixed(2) : ''), fvgX + 6, yFvgCe - 3);
            }
          }
        }
      }

      // --- 4. Active Order Block (OB) Shaded Zone ---
      if (showObZones && currentAnalysis) {
        const obData = currentAnalysis.smartMoney?.activeOrderBlock || currentAnalysis.ictStructure?.activeOrderBlock;
        if (obData && obData.top && (obData.bottom || obData.low)) {
          const obLow = obData.bottom || obData.low;
          const yObTop = resolveY(Math.max(obData.top, obLow));
          const yObBottom = resolveY(Math.min(obData.top, obLow));
          const obMean = (obData.top + obLow) / 2;
          const yObMean = resolveY(obMean);

          if (yObTop !== null && yObBottom !== null) {
            const obH = Math.max(3, Math.abs(yObBottom - yObTop));
            const obY = Math.min(yObTop, yObBottom);
            const obX = 12;
            const obW = Math.max(50, plotWidth - obX);

            ctx.fillStyle = 'rgba(168, 85, 247, 0.14)';
            ctx.fillRect(obX, obY, obW, obH);
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.6)';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 2]);
            ctx.strokeRect(obX, obY, obW, obH);
            ctx.setLineDash([]);

            if (yObMean !== null) {
              ctx.strokeStyle = '#c084fc';
              ctx.lineWidth = 1;
              ctx.setLineDash([2, 2]);
              ctx.beginPath();
              ctx.moveTo(obX, yObMean);
              ctx.lineTo(obX + obW, yObMean);
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.font = 'bold 9px JetBrains Mono, monospace';
              ctx.fillStyle = '#c084fc';
              ctx.textAlign = 'left';
              ctx.fillText('🧱 ' + (obData.type || 'ORDER BLOCK') + ' MEAN $' + obMean.toFixed(2), obX + 6, yObMean - 3);
            }
          }
        }
      }

      // --- 5. Strict Stand-Aside Status Card + Risk:Reward Position Tool Box (Dark Pro Mode) ---
      const darkSa = currentAnalysis && currentAnalysis.standAside ? currentAnalysis.standAside : null;
      const setup = selectedRRSetup || (currentAnalysis && currentAnalysis.tradeSetup);
      const darkLz = setup && setup.lockedZone ? setup.lockedZone : null;
      const isDarkMob = plotWidth < 460;

      if (darkSa && !selectedRRSetup) {
        const isAllowedDark = Boolean(darkSa.canTrade && darkLz && setup && setup.direction !== 'NONE');
        const cPass = darkSa.confirmationsPassed != null ? darkSa.confirmationsPassed : (currentAnalysis?.confirmation5?.passedCount ?? 0);
        const gStr = darkSa.setupGrade || currentAnalysis?.setupGrade || '-';
        const t1 = !isAllowedDark
          ? ('⏳ STAND ASIDE · ' + String(darkSa.label || 'NO TRADE'))
          : darkLz.status === 'TP1_HIT'
          ? '🎯 TP1 HIT (1:2) · BE PROTECTED'
          : darkLz.beLocked
          ? '🛡️ BE PROTECTED · 1 LOCKED'
          : darkLz.status === 'ACTIVE'
          ? '⚡ ACTIVATED · 1 LOCKED'
          : ('🔒 ' + String(darkSa.label || 'VALID SETUP') + ' · WAITING FILL');
        const t2 = isAllowedDark
          ? (cPass + '/5 Conf · Grade ' + gStr + ' · ' + darkLz.zoneType + ' (1:' + darkLz.rrRatio.toFixed(1) + ')')
          : (cPass + '/5 Conf · Grade ' + gStr + ' · Min 4/5 + A/A+ + POI');

        ctx.save();
        const pad = isDarkMob ? 8 : 11;
        const cH = isDarkMob ? 32 : 38;
        ctx.font = 'bold ' + (isDarkMob ? '9px' : '10px') + ' JetBrains Mono, monospace';
        const mw1 = ctx.measureText(t1).width;
        ctx.font = '600 ' + (isDarkMob ? '8px' : '9px') + ' JetBrains Mono, monospace';
        const mw2 = ctx.measureText(t2).width;
        const cW = Math.min(plotWidth - 16, Math.max(mw1, mw2) + pad * 2);
        const cX = Math.max(8, plotWidth - cW - 10);
        const cY = 10;

        ctx.fillStyle = isAllowedDark ? 'rgba(6, 78, 59, 0.88)' : 'rgba(120, 53, 15, 0.88)';
        ctx.strokeStyle = isAllowedDark ? 'rgba(52, 211, 153, 0.75)' : 'rgba(251, 191, 36, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(cX, cY, cW, cH, 6);
        } else {
          ctx.rect(cX, cY, cW, cH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = 'bold ' + (isDarkMob ? '9px' : '10px') + ' JetBrains Mono, monospace';
        ctx.fillStyle = isAllowedDark ? '#a7f3d0' : '#fde68a';
        ctx.fillText(t1, cX + pad, cY + (isDarkMob ? 13 : 15));
        ctx.font = '600 ' + (isDarkMob ? '8px' : '9px') + ' JetBrains Mono, monospace';
        ctx.fillStyle = isAllowedDark ? '#6ee7b7' : '#fcd34d';
        ctx.fillText(t2, cX + pad, cY + (isDarkMob ? 25 : 29));
        ctx.restore();
      }

      if (!showRRBox) {
        ctx.restore();
        return;
      }

      if (!setup || setup.direction === 'NONE' || (!selectedRRSetup && !setup.lockedZone)) {
        ctx.restore();
        return;
      }

      const et = setup.entryTiming;
      const lc = et ? et.lifecycle : null;
      const entryPrice = Number((setup.entryPrice != null ? setup.entryPrice : (lc ? lc.entryPrice : setup.entry)) || 0);
      const stopLoss = Number((setup.stopLoss != null ? setup.stopLoss : (lc ? lc.stopLoss : setup.stopLoss)) || 0);
      const tp = Number((setup.tp2 != null ? setup.tp2 : (lc ? lc.tp2 : (setup.tp1 || 0))) || 0);
      const tp1 = Number((setup.tp1 != null ? setup.tp1 : (lc ? lc.tp1 : 0)) || 0);

      if (!entryPrice || !stopLoss || !tp) {
        ctx.restore();
        return;
      }

      const rawDir = String(setup.direction || setup.type || (lc && lc.direction) || 'BUY').toUpperCase();
      const isLong = rawDir === 'LONG' || rawDir === 'BUY';

      // Helper to convert price to Y coordinate
      const yEntry = candleSeries.priceToCoordinate(entryPrice);
      if (yEntry === null || typeof yEntry !== 'number' || isNaN(yEntry)) {
        ctx.restore();
        return;
      }

      let yStop = resolveY(stopLoss);
      let yTarget = resolveY(tp);
      const yTp1 = tp1 ? resolveY(tp1) : null;

      if (yStop === null) yStop = isLong ? Math.min(rect.height - 15, yEntry + 100) : Math.max(15, yEntry - 100);
      if (yTarget === null) yTarget = isLong ? Math.max(15, yEntry - 180) : Math.min(rect.height - 15, yEntry + 180);

      const clampedYEntry = Math.max(8, Math.min(rect.height - 8, yEntry));
      const clampedYStop = Math.max(8, Math.min(rect.height - 8, yStop));
      const clampedYTarget = Math.max(8, Math.min(rect.height - 8, yTarget));

      // Calculate horizontal boundaries (X1 and X2)
      const maxX = Math.max(80, plotWidth - 10);

      const candles = (currentAnalysis && currentAnalysis.series) || [];
      const lastBar = candles[candles.length - 1];
      const setupTime = (lc && lc.time) || (et && et.signalTime) || setup.time;

      let x1 = null;
      if (setupTime) {
        x1 = priceChart.timeScale().timeToCoordinate(setupTime);
      }
      if (x1 === null || x1 === undefined || x1 < 10) {
        const barsAgo = (et && et.barsSinceCross) ? Math.max(5, Math.min(45, et.barsSinceCross)) : 14;
        const targetIdx = Math.max(0, candles.length - 1 - barsAgo);
        if (candles[targetIdx]) {
          x1 = priceChart.timeScale().timeToCoordinate(candles[targetIdx].time);
        }
      }
      if (x1 === null || x1 === undefined || x1 < 10) {
        x1 = Math.max(15, maxX - 260);
      }

      const xLatest = lastBar ? (priceChart.timeScale().timeToCoordinate(lastBar.time) || (maxX - 80)) : (maxX - 80);
      let x2 = Math.min(maxX, Math.max(x1 + 140, xLatest + 110));
      if (x1 > xLatest) {
        x1 = Math.max(10, xLatest - 120);
      }
      if (x2 - x1 < 90) {
        x1 = Math.max(10, x2 - 90);
      }

      const boxW = x2 - x1;

      // Calculate vertical boxes
      const targetTop = isLong ? Math.min(clampedYTarget, clampedYEntry) : Math.min(clampedYEntry, clampedYTarget);
      const targetBottom = isLong ? Math.max(clampedYTarget, clampedYEntry) : Math.max(clampedYEntry, clampedYTarget);
      const targetBoxH = Math.max(2, targetBottom - targetTop);

      const stopTop = isLong ? Math.min(clampedYEntry, clampedYStop) : Math.min(clampedYStop, clampedYEntry);
      const stopBottom = isLong ? Math.max(clampedYEntry, clampedYStop) : Math.max(clampedYStop, clampedYEntry);
      const stopBoxH = Math.max(2, stopBottom - stopTop);

      function drawRoundRect(rx, ry, rw, rh, rad) {
        ctx.beginPath();
        ctx.moveTo(rx + rad, ry);
        ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, rad);
        ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, rad);
        ctx.arcTo(rx, ry + rh, rx, ry, rad);
        ctx.arcTo(rx, ry, rx + rw, ry, rad);
        ctx.closePath();
      }

      // 1. Draw Green Target Box (Profit Zone)
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.fillRect(x1, targetTop, boxW, targetBoxH);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1;
      ctx.strokeRect(x1, targetTop, boxW, targetBoxH);

      // 2. Draw Red Stop Box (Risk Zone)
      ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
      ctx.fillRect(x1, stopTop, boxW, stopBoxH);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1;
      ctx.strokeRect(x1, stopTop, boxW, stopBoxH);

      // 3. Draw Entry Divider Line
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x1, clampedYEntry);
      ctx.lineTo(x2, clampedYEntry);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3B. BE +1R trigger / BE Protected dotted line inside target box
      const bePriceDark = (darkLz && darkLz.beTrigger > 0)
        ? darkLz.beTrigger
        : (isLong ? entryPrice + Math.abs(entryPrice - stopLoss) : entryPrice - Math.abs(entryPrice - stopLoss));
      const yBeDark = resolveY(bePriceDark);
      if (yBeDark !== null && yBeDark >= targetTop && yBeDark <= targetBottom && Math.abs(yBeDark - clampedYEntry) > 10 && (yTp1 === null || Math.abs(yBeDark - yTp1) > 10)) {
        ctx.strokeStyle = (darkLz && darkLz.beLocked) ? 'rgba(56, 189, 248, 0.95)' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(x1, yBeDark);
        ctx.lineTo(x2, yBeDark);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'left';
        ctx.fillText((darkLz && darkLz.beLocked) ? '🛡️ BE PROTECTED @ ENTRY' : ('BE +1R $' + bePriceDark.toFixed(2)), x1 + 6, yBeDark - 3);
      }

      // 4. Subtle TP1 intermediate target line if within target box
      if (yTp1 !== null && yTp1 >= targetTop && yTp1 <= targetBottom && Math.abs(yTp1 - clampedYEntry) > 10) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x1, yTp1);
        ctx.lineTo(x2, yTp1);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.fillStyle = '#34d399';
        ctx.textAlign = 'left';
        ctx.fillText('TP1 (1:2) $' + tp1.toFixed(2), x1 + 6, yTp1 - 3);
      }

      // 5. Draw 6 TradingView Corner Handle Anchors [ ]
      function drawHandle(hx, hy) {
        const s = 6;
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(hx - s / 2, hy - s / 2, s, s);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(hx - s / 2, hy - s / 2, s, s);
      }

      drawHandle(x1, isLong ? targetTop : stopTop);
      drawHandle(x2, isLong ? targetTop : stopTop);
      drawHandle(x1, clampedYEntry);
      drawHandle(x2, clampedYEntry);
      drawHandle(x1, isLong ? stopBottom : targetBottom);
      drawHandle(x2, isLong ? stopBottom : targetBottom);

      // 6. Metrics Calculations
      const centerX = (x1 + x2) / 2;
      const curPrice = (typeof lastKnownBid === 'number' && lastKnownBid > 0) ? lastKnownBid : entryPrice;
      const diff = isLong ? (curPrice - entryPrice) : (entryPrice - curPrice);
      const isProf = diff >= 0;
      const sign = isProf ? '+' : '';
      const uInfo = getAssetUnitInfo();
      const pips = (diff * uInfo.mult).toFixed(1);
      const diffDollars = Math.abs(diff).toFixed(2);
      const riskDist = Math.abs(entryPrice - stopLoss);
      const rewardDist = Math.abs(tp - entryPrice);
      const rrRatio = (rewardDist / Math.max(0.01, riskDist)).toFixed(2);
      const qty = (setup.v3Config && setup.v3Config.positionSize ? setup.v3Config.positionSize : 1.0).toFixed(3);

      // 7. Center Floating Info Badge (TradingView Style)
      const badgeW = Math.min(220, boxW - 16);
      const badgeH = 44;
      const badgeX = centerX - badgeW / 2;
      let badgeY = isLong ? (clampedYEntry - badgeH - 12) : (clampedYEntry + 12);
      badgeY = Math.max(8, Math.min(rect.height - badgeH - 8, badgeY));

      ctx.fillStyle = 'rgba(8, 28, 32, 0.94)';
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 1.5;
      drawRoundRect(badgeX, badgeY, badgeW, badgeH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillStyle = isProf ? '#34d399' : '#f87171';
      ctx.textAlign = 'center';
      const pnlLine = (lc && lc.isActivated)
        ? ('Open P&L: ' + sign + diffDollars + ' (' + sign + pips + uInfo.unit[0] + '), Qty: ' + qty)
        : ('Pending: $' + entryPrice.toFixed(2) + ' (' + (isProf ? '+' : '') + pips + uInfo.unit[0] + '), Qty: ' + qty);
      ctx.fillText(pnlLine, centerX, badgeY + 17);

      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillStyle = '#f1f5f9';
      ctx.fillText('Risk/Reward Ratio: ' + rrRatio, centerX, badgeY + 33);

      // 8. Stop Loss Badge at Stop Level
      const slDist = Math.abs(entryPrice - stopLoss);
      const slPct = ((slDist / entryPrice) * 100).toFixed(2);
      const slPips = (slDist * uInfo.mult).toFixed(0);
      const slText = 'Stop: $' + stopLoss.toFixed(2) + ' (' + slPct + '%) -' + slPips + ' ' + uInfo.unit;

      ctx.font = 'bold 10px JetBrains Mono, monospace';
      const slMetrics = ctx.measureText(slText);
      const slPillW = slMetrics.width + 16;
      const slPillH = 20;
      const slPillX = centerX - slPillW / 2;
      const slPillY = isLong ? Math.min(rect.height - 24, clampedYStop + 4) : Math.max(4, clampedYStop - 24);

      ctx.fillStyle = '#ef4444';
      drawRoundRect(slPillX, slPillY, slPillW, slPillH, 4);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(slText, centerX, slPillY + 14);

      // 9. Target Badge at Target Level
      const tpDist = Math.abs(tp - entryPrice);
      const tpPct = ((tpDist / entryPrice) * 100).toFixed(2);
      const tpPips = (tpDist * uInfo.mult).toFixed(0);
      const tpText = 'Target: $' + tp.toFixed(2) + ' (' + tpPct + '%) +' + tpPips + ' ' + uInfo.unit;

      const tpMetrics = ctx.measureText(tpText);
      const tpPillW = tpMetrics.width + 16;
      const tpPillH = 20;
      const tpPillX = centerX - tpPillW / 2;
      const tpPillY = isLong ? Math.max(4, clampedYTarget - 24) : Math.min(rect.height - 24, clampedYTarget + 4);

      ctx.fillStyle = '#10b981';
      drawRoundRect(tpPillX, tpPillY, tpPillW, tpPillH, 4);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(tpText, centerX, tpPillY + 14);

      ctx.restore();
    }

    function activationBadgeStyle(state) {
      if (state === 'TP2_HIT_PROFIT') return 'bg-emerald-400 text-slate-950 font-black';
      if (state === 'TP1_HIT_RUNNING') return 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/50 font-black';
      if (state === 'ACTIVATED_PROFIT') return 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 font-black';
      if (state === 'ACTIVATED_LOSS') return 'bg-rose-500/25 text-rose-300 border border-rose-500/50 font-black';
      return 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold';
    }

    async function loadSignalData() {
      try {
        let [sigRes, mtfRes] = await Promise.all([
          fetch(\`/api/signal?tf=\${currentTf}&symbol=\${currentSymbol}\`),
          fetch(\`/api/mtf?symbol=\${currentSymbol}\`)
        ]);

        if (!sigRes.ok || !mtfRes.ok) {
          const [f1, f2] = await Promise.all([
            fetch(\`/signal?tf=\${currentTf}&symbol=\${currentSymbol}\`),
            fetch(\`/mtf?symbol=\${currentSymbol}\`)
          ]);
          if (f1.ok) sigRes = f1;
          if (f2.ok) mtfRes = f2;
        }

        if (!sigRes.ok || !mtfRes.ok) {
          console.warn('API fetch warning:', sigRes.status, mtfRes.status);
          return;
        }

        const data = await sigRes.json();
        const mtf = await mtfRes.json();
        currentAnalysis = data;
        latestMtfData = mtf;
        renderDashboard(data, mtf);
      } catch (e) {
        console.error('Signal data fetch error:', e);
      }
    }

    function renderDashboard(data, mtf) {
      const uInfo = getAssetUnitInfo();
      saveOpenCollapses();
      saveAllScrollStates();
      if (data.spotQuote) updateLiveSpotTicker(data.spotQuote);

      // Session & Killzone Bar (GMT+7 Phnom Penh & UTC)
      if (data.session) {
        const s = data.session;
        const sBadge = document.getElementById('sessionBadge');
        sBadge.textContent = s.name;
        sBadge.className = 'px-2.5 py-0.5 rounded text-xs font-black mono ' +
          (s.isKillzone ? 'bg-emerald-400 text-slate-950' : 'bg-amber-400 text-slate-950');
        document.getElementById('sessionClock').textContent = \`\${s.gmt7Time} (Phnom Penh) • \${s.utcTime}\`;
        document.getElementById('sessionActionText').textContent = s.behaviorAndAction;

        const nBadge = document.getElementById('newsStatusBadge');
        nBadge.textContent = s.newsGuardStatus === 'CLEAR' ? '✅ CLEAR' : '⚠️ RED FOLDER WINDOW';
        nBadge.className = 'px-2 py-0.5 rounded text-[10px] font-black mono ' +
          (s.newsGuardStatus === 'CLEAR' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500 text-white');
        document.getElementById('newsStatusNote').textContent = s.newsGuardNote;
      }

      // Liquidity Levels (PDH, PDL, Asian High, Asian Low)
      if (data.liquidityLevels) {
        const l = data.liquidityLevels;
        document.getElementById('lvlPdh').textContent = '$' + l.pdh.toFixed(1);
        document.getElementById('lvlPdl').textContent = '$' + l.pdl.toFixed(1);
        document.getElementById('lvlAsianHigh').textContent = '$' + l.asianHigh.toFixed(1);
        document.getElementById('lvlAsianLow').textContent = '$' + l.asianLow.toFixed(1);
      }

      // 2-Loss Daily Circuit Breaker
      const cbPill = document.getElementById('circuitBreakerPill');
      const lossesToday = data.backtest?.consecutiveLossesToday ?? 0;
      if (data.backtest?.circuitBreakerTripped) {
        cbPill.innerHTML = \`<span class="hidden sm:inline">🛑 CIRCUIT BREAKER TRIPPED (\${lossesToday}/2 Losses)</span><span class="sm:hidden">🛑 TRIPPED</span>\`;
        cbPill.className = 'px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-extrabold mono bg-rose-500 text-white';
      } else {
        cbPill.innerHTML = \`<span class="hidden sm:inline">🛡️ Breaker: \${lossesToday}/2 Losses</span><span class="sm:hidden">🛡️ \${lossesToday}/2</span>\`;
        cbPill.className = 'px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-extrabold mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
      }

      // All-Timeframe Matrix (Responsive Grid + Table)
      if (mtf && mtf.timeframes) {
        document.getElementById('mtfMasterSummary').textContent = mtf.alignmentSummary;
        document.getElementById('mtfMasterBadge').textContent = \`MASTER: \${mtf.masterSignal}\`;

        const order = ['1m', '5m', '15m', '1h', '4h', '1d'];
        const uInfo = getAssetUnitInfo();

        // 0. Render Easy View: 6-Timeframe Quick Status Strip (Compact, High-Focus)
        const easyStripContainer = document.getElementById('mtfEasyStripContainer');
        if (easyStripContainer) {
          easyStripContainer.innerHTML = order.map((tf) => {
            const r = mtf.timeframes[tf];
            if (!r || !r.entryTiming?.lifecycle) return '';
            const lc = r.entryTiming.lifecycle;
            const isFlat = r.direction === 'NONE' || !lc.entryPrice || (r.standAside && !r.standAside.canTrade);
            const isSelected = tf === currentTf;
            const cardBorder = isSelected
              ? 'border border-amber-400 bg-amber-400/10 shadow-sm shadow-amber-400/20'
              : 'border border-slate-800/80 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900/80';
            const dirBg = isFlat
              ? 'bg-slate-800 text-amber-300 border-amber-500/30'
              : lc.direction === 'BUY'
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              : 'bg-rose-500/20 text-rose-300 border-rose-500/30';
            const dirLabel = isFlat ? 'WAIT' : lc.direction;
            const pnlHtml = isFlat
              ? '<span class="text-slate-300 font-bold">⏳ ' + (r.standAside?.label || 'NO SETUP') + '</span>'
              : lc.isActivated
              ? (lc.floatingPips >= 0
                  ? '<span class="text-emerald-400 font-black">+' + lc.floatingPips.toFixed(1) + uInfo.unit[0] + ' (+$' + lc.floatingDollarsPerOz.toFixed(2) + ')</span>'
                  : '<span class="text-rose-400 font-black">' + lc.floatingPips.toFixed(1) + uInfo.unit[0] + ' (-$' + Math.abs(lc.floatingDollarsPerOz).toFixed(2) + ')</span>')
              : '<span class="text-amber-300 font-bold">🔒 Locked</span>';

            return \`
              <div onclick="switchTimeframe('\${tf}')" class="rounded-xl p-2 sm:p-2.5 transition-all cursor-pointer flex flex-col justify-between min-w-[125px] sm:min-w-0 snap-start shrink-0 sm:shrink \${cardBorder}">
                <div class="flex items-center justify-between gap-1 mb-1.5">
                  <span class="px-2 py-0.5 rounded text-[11px] font-black mono bg-slate-800 uppercase \${isSelected ? 'text-amber-300' : 'text-white'}">\${TF_LABELS[tf] || tf.toUpperCase()}</span>
                  <div class="flex items-center gap-1">
                    <span class="px-1.5 py-0.2 rounded text-[10px] font-black border \${dirBg}">\${dirLabel}</span>
                    \${isSelected ? '<span class="px-1 py-0.2 rounded text-[8px] font-black bg-amber-400 text-slate-950 uppercase tracking-tighter shadow-sm">ACTIVE</span>' : ''}
                  </div>
                </div>
                <div class="flex items-center justify-between text-xs my-1 bg-slate-950/80 px-2 py-1 rounded border border-slate-800/80">
                  <span class="text-[9px] uppercase font-bold text-slate-400">\${lc.isActivated && !isFlat ? 'P&L' : 'STATE'}</span>
                  <span id="easy-strip-pnl-\${tf}" class="mono text-[11px] font-black truncate">\${pnlHtml}</span>
                </div>
                <div class="text-[10px] mono text-slate-400 flex items-center justify-between pt-1">
                  <span class="text-[9px] uppercase text-slate-500">Entry:</span>
                  <span class="font-extrabold \${isFlat ? 'text-slate-500' : 'text-amber-300'}">\${isFlat ? '--' : '$' + lc.entryPrice.toFixed(2)}</span>
                </div>
              </div>
            \`;
          }).join('');
        }

        // 0. Render Dedicated Strategy Tabs (ICT, SMC, Order Flow, Heatmap, Price Action)
        renderStrategyTabs(mtf);
        renderHeatmapTab(mtf);
        const lockedItemsEl = document.getElementById('lockedActivatedItems');
        const lockedCountsEl = document.getElementById('lockedActivatedCounts');
        if (lockedItemsEl) {
          const activeList = [];
          const pendingList = [];
          let standAsideCount = 0;

          for (const tf of order) {
            const r = mtf.timeframes[tf];
            if (!r || !r.entryTiming || !r.entryTiming.lifecycle) {
              standAsideCount++;
              continue;
            }
            const lc = r.entryTiming.lifecycle;
            const lz = r.lockedZone || null;
            const isFlat = r.direction === 'NONE' || !lc.entryPrice || (r.standAside && !r.standAside.canTrade);
            if (isFlat) {
              standAsideCount++;
              continue;
            }
            const item = { tf, r, lc, lz };
            if (lc.isActivated || (lz && lz.status === 'ACTIVE')) {
              activeList.push(item);
            } else {
              pendingList.push(item);
            }
          }

          if (lockedCountsEl) {
            lockedCountsEl.innerHTML = \`
              <span class="px-2 py-0.5 rounded \${activeList.length > 0 ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50' : 'bg-slate-900 text-slate-400 border-slate-800'} border font-black">⚡ \${activeList.length} ACTIVATED</span>
              <span class="px-2 py-0.5 rounded \${pendingList.length > 0 ? 'bg-amber-500/25 text-amber-300 border-amber-400/50' : 'bg-slate-900 text-slate-400 border-slate-800'} border font-black">🔒 \${pendingList.length} LOCKED</span>
              <span class="px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 font-bold">⏳ \${standAsideCount} FLAT</span>
            \`;
          }

          const combined = [...activeList, ...pendingList];
          if (combined.length === 0) {
            lockedItemsEl.innerHTML = \`
              <div class="col-span-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/70 border border-slate-800 text-xs mono text-slate-400">
                <span>⏳ All \${order.length} timeframes currently in Strict Stand-Aside (0 locked · 0 activated) — waiting for ≥ 4/5 + Grade A/A+ + valid FVG/iFVG/OB POI.</span>
              </div>
            \`;
          } else {
            lockedItemsEl.innerHTML = combined.map(({ tf, r, lc, lz }) => {
              const isAct = Boolean(lc.isActivated || (lz && lz.status === 'ACTIVE'));
              const isBe = Boolean(lz && lz.beLocked);
              const isBuy = lc.direction === 'BUY' || r.direction === 'LONG';
              const isSel = tf === currentTf;
              const statusBadge = isAct
                ? (lc.hitTp1
                  ? '<span class="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[10px]">🎯 TP1 HIT • RUNNER</span>'
                  : isBe
                  ? '<span class="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 font-black text-[10px]">🛡️ BE PROTECTED</span>'
                  : '<span class="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-black text-[10px] animate-pulse">⚡ ACTIVATED • LIVE</span>')
                : '<span class="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 font-black text-[10px]">🔒 LOCKED • PENDING</span>';

              const dirBadge = isBuy
                ? '<span class="text-emerald-400 font-black">🟢 BUY</span>'
                : '<span class="text-rose-400 font-black">🔴 SELL</span>';
              const poiLabel = (lz && lz.zoneType) ? lz.zoneType : 'SMC POI';
              const c5Txt = r.confirmation5 ? (r.confirmation5.passedCount + '/5') : '';
              const hmCard = r.volumeHeatmap || null;
              const bPct = hmCard && typeof hmCard.buyerPressurePct === 'number' ? hmCard.buyerPressurePct : 50;
              const sPct = hmCard && typeof hmCard.sellerPressurePct === 'number' ? hmCard.sellerPressurePct : (100 - bPct);
              const bVol = hmCard && typeof hmCard.recentBuyVolume === 'number' ? hmCard.recentBuyVolume : 0;
              const sVol = hmCard && typeof hmCard.recentSellVolume === 'number' ? hmCard.recentSellVolume : 0;
              const nDelta = hmCard && typeof hmCard.recentNetDeltaVolume === 'number' ? hmCard.recentNetDeltaVolume : (bVol - sVol);
              const domTxt = bPct >= 55 ? ('🟢 Buyers ' + bPct + '%') : sPct >= 55 ? ('🔴 Sellers ' + sPct + '%') : ('⚖️ ' + bPct + '%B/' + sPct + '%S');
              const domCls = bPct >= 55 ? 'text-emerald-300' : sPct >= 55 ? 'text-rose-300' : 'text-slate-300';
              const volSummaryTxt = 'Vol B:' + bVol.toLocaleString() + ' / S:' + sVol.toLocaleString() + ' (Δ ' + (nDelta >= 0 ? '+' : '') + nDelta.toLocaleString() + ')';
              const liveStatusHtml = isAct
                ? \`<span class="font-black \${lc.floatingPips >= 0 ? 'text-emerald-400' : 'text-rose-400'}">\${lc.floatingPips >= 0 ? '+' : ''}\${Number(lc.floatingPips || 0).toFixed(1)}p (\${lc.floatingDollarsPerOz >= 0 ? '+$' : '-$'}\${Math.abs(Number(lc.floatingDollarsPerOz || 0)).toFixed(2)})</span>\`
                : \`<span class="text-amber-300 font-bold">⏳ \${Number(lc.distanceToEntryPips || 0).toFixed(1)}p to activate</span>\`;

              const borderCls = isAct
                ? 'border-emerald-500/50 bg-emerald-950/20 hover:bg-emerald-950/35'
                : 'border-amber-500/40 bg-amber-950/15 hover:bg-amber-950/30';

              return \`
                <div onclick="switchTimeframe('\${tf}')" class="cursor-pointer rounded-lg border p-2.5 transition-all mono text-[11px] space-y-1.5 \${borderCls} \${isSel ? 'ring-1 ring-amber-400' : ''}">
                  <div class="flex items-center justify-between gap-1.5 flex-wrap">
                    <div class="flex items-center gap-1.5">
                      <span class="px-1.5 py-0.5 rounded bg-slate-800 text-white font-black uppercase">\${tf.toUpperCase()}</span>
                      \${dirBadge}
                      <span class="px-1.5 py-0.5 rounded bg-slate-800/90 text-amber-300 font-bold text-[10px]">\${r.grade} \${r.probability}% \${c5Txt}</span>
                    </div>
                    \${statusBadge}
                  </div>
                  <div class="flex items-center justify-between gap-2 text-[10px] text-slate-300">
                    <span class="truncate text-slate-400">\${poiLabel}</span>
                    \${liveStatusHtml}
                  </div>
                  <div class="flex items-center gap-1.5 text-[10px]">
                    <span class="font-bold shrink-0 \${domCls}">\${domTxt}</span>
                    <div class="flex-1 h-1.5 rounded-full overflow-hidden bg-slate-800 flex">
                      <div class="h-full bg-emerald-400" style="width: \${bPct}%"></div>
                      <div class="h-full bg-rose-500" style="width: \${sPct}%"></div>
                    </div>
                    <span class="text-slate-400 shrink-0">\${volSummaryTxt}</span>
                  </div>
                  <div class="grid grid-cols-4 gap-1 pt-1 border-t border-slate-800/80 text-[10px]">
                    <div><span class="text-slate-500 block">ENTRY</span><span class="text-amber-300 font-black">$\${Number(lc.entryPrice || 0).toFixed(2)}</span></div>
                    <div><span class="text-slate-500 block">SL</span><span class="text-rose-400 font-bold">$\${Number(lc.stopLoss || 0).toFixed(2)}</span></div>
                    <div><span class="text-slate-500 block">TP1</span><span class="text-emerald-400 font-bold">$\${Number(lc.tp1 || 0).toFixed(2)}</span></div>
                    <div><span class="text-slate-500 block">TP2</span><span class="text-sky-400 font-bold">$\${Number(lc.tp2 || 0).toFixed(2)}</span></div>
                  </div>
                </div>
              \`;
            }).join('');
          }
        }

        // 1. Render Responsive 6-Timeframe Card Grid (Default View with Scroll Retention)
        const gridContainer = document.getElementById('mtfGridContainer');
        if (gridContainer) {
          const currentGridSig = String(currentTf) + '_' + order.map((tf) => {
            const r = mtf.timeframes[tf];
            const conf = (mtf.highConfidenceByTf && mtf.highConfidenceByTf[tf]) || [];
            const confStr = conf.map((c) => String(c.time) + '_' + String(c.outcome) + '_' + String(c.isLiveCurrent)).join(',');
            return String(tf) + ':' + String(r?.grade) + ':' + String(r?.probability) + ':' + String(r?.entryTiming?.lifecycle?.activationState) + ':' + confStr;
          }).join('|');

          if (currentGridSig !== lastGridSig) {
            lastGridSig = currentGridSig;
            saveAllScrollStates();
            gridContainer.innerHTML = order.map((tf) => {
              const r = mtf.timeframes[tf];
              if (!r || !r.entryTiming?.lifecycle) return '';
              const et = r.entryTiming;
              const lc = et.lifecycle;
              const confSigs = (mtf.highConfidenceByTf && mtf.highConfidenceByTf[tf]) || [];
              const cardDetailId = 'card-conf-' + tf;
              const isCardConfOpen = openedCollapseIds.has(cardDetailId);
              const isSelected = tf === currentTf;
              const cardCls = isSelected
                ? 'border-2 border-amber-400 bg-amber-400/[0.08] shadow-lg shadow-amber-400/10 ring-1 ring-amber-400/30'
                : 'border border-slate-800 bg-slate-900/90 hover:border-slate-700 hover:bg-slate-900/95';

              const isFlat = r.direction === 'NONE' || !lc.entryPrice || (r.standAside && !r.standAside.canTrade);
              const dirColor = isFlat ? 'text-amber-300' : (lc.direction === 'BUY' ? 'text-emerald-400' : 'text-rose-400');
              const dirIcon = isFlat ? '⏳ WAIT / FLAT' : (lc.direction === 'BUY' ? '🟢 BUY' : '🔴 SELL');
              const structShort = r.ictStructure?.marketStructure?.includes('UPTREND') ? 'HH+HL' : 'LH+LL';
              const emaBadge = r.ictStructure?.ema50And200Filter?.includes('BULLISH')
                ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300">Above 50/200</span>'
                : r.ictStructure?.ema50And200Filter?.includes('BEARISH')
                ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-300">Below 50/200</span>'
                : '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300">Transition</span>';

              const pnlCellHtml = isFlat
                ? \`<span class="text-slate-300 font-bold leading-relaxed break-words block w-full text-center">⏳ \${r.standAside?.label || 'NO TRADE'}</span>\`
                : lc.isActivated
                ? \`<span class="font-black \${lc.floatingPips >= 0 ? 'text-emerald-400' : 'text-rose-400'}">\${lc.pnlStatusText}</span>\`
                : \`<span class="text-amber-300 font-bold leading-relaxed break-words block w-full text-center">⏳ \${lc.pnlStatusText}</span>\`;

              return \`
                <div onclick="switchTimeframe('\${tf}')" class="rounded-xl p-3.5 transition-all cursor-pointer flex flex-col justify-between overflow-visible \${cardCls}">
                  <!-- Header -->
                  <div class="flex items-center justify-between gap-1 mb-2">
                    <div class="flex items-center gap-1.5">
                      <span class="px-2 py-0.5 rounded text-xs font-black mono bg-slate-800 text-amber-300 uppercase">\${TF_LABELS[tf] || tf.toUpperCase()}</span>
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950">\${r.grade} \${r.probability}%</span>
                    </div>
                    <span class="text-xs font-black \${dirColor}">\${dirIcon} (\${structShort})</span>
                  </div>

                  <!-- Indicators Sub-Bar -->
                  <div class="flex items-center justify-between gap-1 mb-2 text-xs">
                    \${emaBadge}
                    <span class="px-2 py-0.5 rounded text-[10px] \${activationBadgeStyle(lc.activationState)}">\${lc.statusBadge}</span>
                  </div>

                  <!-- Live P&L or Distance Box (Streamlined & Compact) -->
                  <div class="px-2.5 py-2 rounded-lg bg-slate-950/90 border border-slate-800/80 mb-2.5 flex items-center justify-between shadow-inner">
                    <span class="text-[9px] uppercase font-bold text-slate-400">\${lc.isActivated && !isFlat ? 'LIVE P&L' : 'STATUS'}</span>
                    <div id="mtf-grid-pnl-\${tf}" class="mono text-xs font-black">
                      \${pnlCellHtml}
                    </div>
                  </div>

                  <!-- Key Execution Grid (Entry, Hard SL, TP1, TP2) -->
                  <div class="grid grid-cols-2 gap-1.5 mono mb-3">
                    <div class="p-1.5 rounded-lg bg-amber-400/10 border border-amber-400/20 flex items-center justify-between">
                      <span class="text-[9px] uppercase font-bold text-amber-400/80">📍 Entry</span>
                      <span class="font-black \${isFlat ? 'text-slate-500' : 'text-amber-300'} text-xs">\${isFlat ? '--' : '$' + lc.entryPrice.toFixed(2)}</span>
                    </div>
                    <div class="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-between">
                      <span class="text-[9px] uppercase font-bold text-rose-400/80">🛑 Hard SL</span>
                      <span class="font-bold \${isFlat ? 'text-slate-500' : 'text-rose-400'} text-xs">\${isFlat ? '--' : '$' + lc.stopLoss.toFixed(2)}</span>
                    </div>
                    <div class="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                      <span class="text-[9px] uppercase font-bold text-emerald-400/80">🎯 TP1 (1:2)</span>
                      <span class="font-bold \${isFlat ? 'text-slate-500' : 'text-emerald-400'} text-xs">\${isFlat ? '--' : '$' + lc.tp1.toFixed(2)}</span>
                    </div>
                    <div class="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-between">
                      <span class="text-[9px] uppercase font-bold text-emerald-300/80">🏆 Full TP</span>
                      <span class="font-extrabold \${isFlat ? 'text-slate-500' : 'text-emerald-300'} text-xs">\${isFlat ? '--' : '$' + lc.tp2.toFixed(2)}</span>
                    </div>
                  </div>

                  <!-- Collapsible 85%+ Entries for this Timeframe Card -->
                  <div class="mb-3" onclick="event.stopPropagation();">
                    <details id="card-conf-\${tf}" \${isCardConfOpen ? 'open' : ''} ontoggle="onCollapseToggle(this)" class="group rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden">
                      <summary class="cursor-pointer py-1.5 px-2.5 flex items-center justify-between text-xs select-none hover:bg-slate-800/60 transition">
                        <span class="font-extrabold text-amber-300 text-[11px] flex items-center gap-1.5">
                          <span>⚡ Activations</span>
                          <span class="px-1.5 py-0.2 rounded text-[10px] font-black \${confSigs.length > 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'}">\${confSigs.length}</span>
                        </span>
                        <span class="text-[10px] text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                      </summary>
                      <div data-scroll-key="card-conf-scroll-\${tf}" onscroll="onInnerScroll(this)" class="p-2 border-t border-slate-800/80 bg-slate-950 space-y-2 max-h-[220px] overflow-y-auto">
                        \${(() => {
                          if (confSigs.length === 0) {
                            return '<div class="text-[11px] text-slate-500 text-center py-2 mono">No activations recorded yet</div>';
                          }
                          let cardClosedCounter = 1;
                          return confSigs.map((cs) => {
                            const cIsB = cs.type === 'BUY';
                            const cTypeCls = cIsB ? 'text-emerald-400' : 'text-rose-400';
                            const isAct = cs.outcome === 'ACTIVE';
                            const curBid = lastKnownBid || cs.entry;
                            const diff = cIsB ? curBid - cs.entry : cs.entry - curBid;
                            const pips = diff * uInfo.mult;
                            const isProf = diff >= 0;
                            const sign = isProf ? '+' : '';

                            let outBadge = '';
                            if (isAct) {
                              outBadge = '<span class="px-1.5 py-0.2 rounded text-[9px] font-black bg-sky-500/25 text-sky-300 border border-sky-400/50 animate-pulse">⚡ LIVE ACTIVATED</span>';
                            } else if (cs.outcome === 'TP2_HIT') {
                              outBadge = '<span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300">🏆 TP2 (1:3)</span>';
                            } else if (cs.outcome === 'TP1_HIT') {
                              outBadge = '<span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300">✅ TP1 (1:2)</span>';
                            } else if (cs.outcome === 'BE_EXIT') {
                              outBadge = '<span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300">🛡️ BE</span>';
                            } else {
                              outBadge = '<span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300">❌ SL</span>';
                            }

                            let livePnlHtml = '';
                            if (isAct) {
                              livePnlHtml = '<div class="conf-live-pnl-' + (cs.timeframe || tf) + '-' + cs.time + ' pt-1">' +
                                '<span class="px-2 py-0.5 rounded font-black mono text-[10px] border ' + (isProf ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40') + '">' +
                                (isProf ? '🟢' : '🔴') + ' RUNNING: ' + sign + '$' + Math.abs(diff).toFixed(2) + '/oz (' + sign + pips.toFixed(1) + 'p)' +
                                '</span></div>';
                            } else {
                              livePnlHtml = '<div class="pt-1 text-[10px] font-bold ' + ((cs.pnlDollarsPerOz || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400') + '">Outcome: ' + ((cs.pnlDollarsPerOz || 0) >= 0 ? '+' : '') + '$' + (cs.pnlDollarsPerOz || 0).toFixed(2) + '/oz</div>';
                            }

                            const liveHeaderBadge = isAct
                              ? '<span class="px-1 py-0.2 rounded text-[8px] font-black bg-sky-500 text-slate-950">LIVE</span>'
                              : '';

                            const cardBorder = isAct
                              ? 'border-sky-500/50 bg-sky-950/20 ring-1 ring-sky-500/30'
                              : 'border-slate-800 bg-slate-900/90';

                            const entryNumLabel = isAct
                              ? 'LIVE'
                              : '#' + (cardClosedCounter++);

                            return '<div class="p-2 rounded-lg ' + cardBorder + ' text-xs space-y-1">' +
                              '<div class="flex items-center justify-between text-[11px]">' +
                              '<div class="flex items-center gap-1.5">' +
                              liveHeaderBadge +
                              '<span class="font-black mono ' + cTypeCls + '">' + cs.type + ' ' + entryNumLabel + '</span>' +
                              '<span class="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 font-black text-[9px]">' + cs.grade + ' ' + (cs.probability || cs.confidence) + '%</span>' +
                              '</div>' +
                              outBadge +
                              '</div>' +
                              '<div class="mono text-[11px] space-y-0.5 text-slate-300 pt-0.5">' +
                              '<div class="text-amber-300 font-bold">• <strong>entry</strong>: ' + cs.entry.toFixed(2) + '</div>' +
                              '<div class="text-rose-400">• <strong>stop loss</strong>: ' + cs.stopLoss.toFixed(2) + '</div>' +
                              '<div class="text-emerald-400">• <strong>tp1</strong>: ' + cs.tp1.toFixed(2) + '</div>' +
                              '<div class="text-emerald-300 font-extrabold">• <strong>tp2</strong>: ' + cs.tp2.toFixed(2) + '</div>' +
                              '</div>' +
                              livePnlHtml +
                              '</div>';
                          }).join('');
                        })()}
                      </div>
                    </details>
                  </div>

                  <!-- Footer -->
                  <div class="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                    <span class="text-slate-400 text-[11px]">Win: <strong class="text-emerald-400">\${r.winRate.toFixed(0)}%</strong></span>
                    <button onclick="event.stopPropagation(); copyTfOrder('\${tf}')" class="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shadow-sm transition">
                      Copy MT5
                    </button>
                  </div>
                </div>
              \`;
            }).join('');
            restoreAllScrollStates();
            requestAnimationFrame(restoreAllScrollStates);
          } else {
            // Keep DOM elements intact; update live status & P&L cells without wiping scroll!
            order.forEach((tf) => {
              const r = mtf.timeframes[tf];
              if (!r || !r.entryTiming?.lifecycle) return;
              const lc = r.entryTiming.lifecycle;
              const pnlEl = document.getElementById('mtf-grid-pnl-' + tf);
              if (pnlEl) {
                pnlEl.innerHTML = lc.isActivated
                  ? \`<span class="font-black \${lc.floatingPips >= 0 ? 'text-emerald-400' : 'text-rose-400'}">\${lc.pnlStatusText}</span>\`
                  : \`<span class="text-amber-300 font-bold leading-relaxed break-words block w-full text-center">⏳ \${lc.pnlStatusText}</span>\`;
              }
            });
          }
        }

        // 2. Render Full Table View (Alternative with Signature Comparison)
        const tableBody = document.getElementById('mtfMatrixBody');
        if (tableBody) {
          const currentTableSig = String(currentTf) + '_' + order.map((tf) => {
            const r = mtf.timeframes[tf];
            return String(tf) + ':' + String(r?.grade) + ':' + String(r?.probability) + ':' + String(r?.entryTiming?.lifecycle?.activationState);
          }).join('|');

          if (currentTableSig !== lastTableSig) {
            lastTableSig = currentTableSig;
            tableBody.innerHTML = order.map((tf) => {
              const r = mtf.timeframes[tf];
              if (!r || !r.entryTiming?.lifecycle) return '';
              const et = r.entryTiming;
              const lc = et.lifecycle;
              const isSelected = tf === currentTf;
              const rowBg = isSelected ? 'bg-amber-400/10 border-l-4 border-l-amber-400' : 'hover:bg-slate-900/70';

              const isFlat = r.direction === 'NONE' || !lc.entryPrice || (r.standAside && !r.standAside.canTrade);
              const dirColor = isFlat ? 'text-amber-300' : (lc.direction === 'BUY' ? 'text-emerald-400' : 'text-rose-400');
              const dirIcon = isFlat ? '⏳ WAIT / FLAT' : (lc.direction === 'BUY' ? '🟢 BUY' : '🔴 SELL');
              const structShort = r.ictStructure?.marketStructure?.includes('UPTREND') ? 'HH+HL' : 'LH+LL';
              const emaShort = r.ictStructure?.ema50And200Filter?.includes('BULLISH')
                ? '<span class="text-emerald-400">Above 50/200</span>'
                : r.ictStructure?.ema50And200Filter?.includes('BEARISH')
                ? '<span class="text-rose-400">Below 50/200</span>'
                : '<span class="text-amber-300">Transition</span>';

              const pnlCellHtml = isFlat
                ? \`<span class="text-slate-300 font-bold leading-relaxed break-words">⏳ \${r.standAside?.label || 'NO TRADE'}</span>\`
                : lc.isActivated
                ? \`<span class="font-black \${lc.floatingPips >= 0 ? 'text-emerald-400' : 'text-rose-400'}">\${lc.pnlStatusText}</span>\`
                : \`<span class="text-amber-300 font-bold leading-relaxed break-words">⏳ \${lc.pnlStatusText}</span>\`;

              return \`
                <tr onclick="switchTimeframe('\${tf}')" class="cursor-pointer transition \${rowBg}">
                  <td class="py-2.5 px-2.5 font-extrabold text-white">\${TF_LABELS[tf] || tf.toUpperCase()}</td>
                  <td class="py-2.5 px-2.5">
                    <span class="font-black \${dirColor}">\${dirIcon} (\${structShort})</span>
                    <span class="ml-1 px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950">\${r.grade} \${r.probability}%</span>
                  </td>
                  <td class="py-2.5 px-2.5 font-bold">\${emaShort}</td>
                  <td class="py-2.5 px-2.5"><span class="px-2 py-0.5 rounded text-[10px] \${activationBadgeStyle(lc.activationState)}">\${lc.statusBadge}</span></td>
                  <td id="mtf-table-pnl-\${tf}" class="py-2.5 px-2.5 bg-slate-900/60 border-x border-slate-800/80">\${pnlCellHtml}</td>
                  <td class="py-2.5 px-2.5 font-black \${isFlat ? 'text-slate-500' : 'text-amber-300'} bg-amber-400/10 border-x border-amber-400/20">\${isFlat ? '--' : '$' + lc.entryPrice.toFixed(2)}</td>
                  <td class="py-2.5 px-2.5 \${isFlat ? 'text-slate-500' : 'text-rose-400'} font-bold">\${isFlat ? '--' : '$' + lc.stopLoss.toFixed(2) + ' <span class="text-[10px] text-rose-300/70">($' + et.riskDollars.toFixed(1) + ')</span>'}</td>
                  <td class="py-2.5 px-2.5 \${isFlat ? 'text-slate-500' : 'text-emerald-400'} font-bold">\${isFlat ? '--' : '$' + lc.tp1.toFixed(2) + ' <span class="text-[10px] text-emerald-300/70">(+' + et.rewardTp1Pips.toFixed(0) + 'p)</span>'}</td>
                  <td class="py-2.5 px-2.5 \${isFlat ? 'text-slate-500' : 'text-emerald-300'} font-extrabold">\${isFlat ? '--' : '$' + lc.tp2.toFixed(2) + ' <span class="text-[10px] text-emerald-200/80">(+' + et.rewardTp2Pips.toFixed(0) + 'p)</span>'}</td>
                  <td class="py-2.5 px-2.5"><span class="text-emerald-400 font-bold">\${r.winRate.toFixed(0)}%</span></td>
                  <td class="py-2.5 px-2.5 text-right">
                    <button onclick="event.stopPropagation(); copyTfOrder('\${tf}')" class="px-2.5 py-1 rounded \${isFlat ? 'bg-slate-800 text-slate-400' : 'bg-amber-400 hover:bg-amber-300 text-slate-950'} font-extrabold text-[11px]">\${isFlat ? 'Wait' : 'Copy'}</button>
                  </td>
                </tr>
              \`;
            }).join('');
          } else {
            order.forEach((tf) => {
              const r = mtf.timeframes[tf];
              if (!r || !r.entryTiming?.lifecycle) return;
              const lc = r.entryTiming.lifecycle;
              const isFlat = r.direction === 'NONE' || !lc.entryPrice || (r.standAside && !r.standAside.canTrade);
              const pnlCell = document.getElementById('mtf-table-pnl-' + tf);
              if (pnlCell) {
                pnlCell.innerHTML = isFlat
                  ? \`<span class="text-slate-300 font-bold leading-relaxed break-words">⏳ \${r.standAside?.label || 'NO TRADE'}</span>\`
                  : lc.isActivated
                  ? \`<span class="font-black \${lc.floatingPips >= 0 ? 'text-emerald-400' : 'text-rose-400'}">\${lc.pnlStatusText}</span>\`
                  : \`<span class="text-amber-300 font-bold leading-relaxed break-words">⏳ \${lc.pnlStatusText}</span>\`;
              }
            });
          }
        }

        renderAllHighProbSignalsTable(mtf.allHighProbSignals || []);
        renderHighConfidenceCollapse(mtf.highConfidenceByTf || {});
      }

      // Hero Card & Exact 3-Step M15 Entry Checklist
      const ts = data.tradeSetup;
      const et = ts.entryTiming;
      const lc = et.lifecycle;
      const sa = data.standAside;
      const isStandAside = !ts || ts.direction === 'NONE' || !ts.lockedZone || (sa && !sa.canTrade);

      document.getElementById('gradeBadge').textContent = \`\${data.timeframe.toUpperCase()} • GRADE \${data.setupGrade} (\${data.probability}%)\`;
      document.getElementById('activationBadge').textContent = isStandAside ? ('⏳ ' + (sa?.label || 'WAIT / NO TRADE')) : lc.statusBadge;
      document.getElementById('structureTag').textContent = data.ictStructure?.marketStructure || '';

      document.getElementById('lifecycleEntryTag').textContent = isStandAside
        ? '⏳ WAIT / NO TRADE (STRICT STAND-ASIDE)'
        : \`\${lc.direction} Entry: $\${lc.entryPrice.toFixed(2)}\`;
      document.getElementById('lifecyclePnlBig').textContent = isStandAside
        ? ('⏳ ' + (sa?.label || 'NO TRADE'))
        : lc.pnlStatusText;
      document.getElementById('lifecycleSubText').textContent = isStandAside
        ? (sa?.reason || lc.summaryText)
        : lc.summaryText;

      try { updateMobileBottomBar(data, lc); } catch {}

      // Render 3-Step M15 Checklist
      document.getElementById('m15ChecklistContainer').innerHTML = (data.m15Checklist || []).map((item) => {
        const icon = item.passed ? '✅' : '⏳';
        return \`
          <div class="p-2 rounded-lg bg-slate-900/90 border \${item.passed ? 'border-emerald-500/30' : 'border-slate-800'} flex items-start justify-between gap-2 text-xs">
            <div>
              <div class="font-bold text-white">\${icon} \${item.title}</div>
              <div class="mono text-[11px] text-amber-300 mt-0.5">\${item.valueText}</div>
            </div>
            <span class="px-1.5 py-0.5 rounded text-[10px] font-black mono \${item.passed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">\${item.passed ? 'CONFIRMED' : 'WAIT'}</span>
          </div>
        \`;
      }).join('');

      // Entry Cards & Hard SL (5-10 pts Gold) + 1:2 TP1 + 1:2..1:10 Full TP2 (or WAIT / NO TRADE in Strict Stand-Aside)
      const mktTitle = document.getElementById('marketCardTitle');
      if (isStandAside) {
        if (mktTitle) mktTitle.textContent = 'Live Spot Price (Standing Aside)';
        document.getElementById('marketEntryVal').textContent = '$' + et.marketEntry.toFixed(2);
        document.getElementById('marketEntryStatusTag').textContent = '⏳ STAY FLAT';
        document.getElementById('marketEntryStatusTag').className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-amber-500/20 text-amber-300 border border-amber-500/40';
        document.getElementById('marketEntryNote').textContent = 'Strict Stand-Aside Mode ON — No Market Entry';

        document.getElementById('waitEntryVal').textContent = '--';
        document.getElementById('waitCardTitle').textContent = 'WAIT / NO TRADE (STRICT FILTER)';
        document.getElementById('waitOrderTypeTag').textContent = sa?.label || 'NO TRADE';
        document.getElementById('waitEntryNote').textContent = sa?.reason || 'Requires >=4/5 confirmations + Grade A/A+ + valid FVG/iFVG/OB POI + >=1:2 R:R';

        document.getElementById('setupSl').textContent = '--';
        document.getElementById('setupSlPips').textContent = 'Stand Aside (Flat)';
        document.getElementById('setupTp1').textContent = '--';
        document.getElementById('setupTp1Pips').textContent = 'Min 1:2 R:R Required';
        document.getElementById('setupTp2').textContent = '--';
        document.getElementById('setupTp2Pips').textContent = 'Waiting 4/5 + Grade A/A+';
      } else if (lc.isActivated) {
        if (mktTitle) mktTitle.textContent = 'Active Position (Locked Entry)';
        document.getElementById('marketEntryVal').textContent = '$' + lc.entryPrice.toFixed(2);
        document.getElementById('marketEntryStatusTag').textContent = '🔒 ENTRY LOCKED';
        document.getElementById('marketEntryStatusTag').className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse';
        document.getElementById('marketEntryNote').textContent = 'Locked @ Execution • ' + lc.pnlStatusText;

        document.getElementById('waitEntryVal').textContent = '$' + lc.tp1.toFixed(2);
        document.getElementById('waitCardTitle').textContent = 'TARGET 1: 1:2 R:R (50% PARTIAL + BE)';
        document.getElementById('waitOrderTypeTag').textContent = '1:2 TP1';
        document.getElementById('waitEntryNote').textContent = 'Move SL to Breakeven @ $' + lc.entryPrice.toFixed(2) + ' when hit';

        const slMove = Math.abs(lc.entryPrice - lc.stopLoss);
        const tp1Move = Math.abs(lc.tp1 - lc.entryPrice);
        const tp2Move = Math.abs(lc.tp2 - lc.entryPrice);
        const tp2Rr = (tp2Move / Math.max(0.01, slMove)).toFixed(1);
        document.getElementById('setupSl').textContent = '$' + lc.stopLoss.toFixed(2);
        document.getElementById('setupSlPips').textContent = '-$' + slMove.toFixed(2) + ' (-' + et.riskPips.toFixed(0) + ' ' + uInfo.unit + ')';
        document.getElementById('setupTp1').textContent = '$' + lc.tp1.toFixed(2);
        document.getElementById('setupTp1Pips').textContent = '+$' + tp1Move.toFixed(2) + ' (1:2 • 50% + BE)';
        document.getElementById('setupTp2').textContent = '$' + lc.tp2.toFixed(2);
        document.getElementById('setupTp2Pips').textContent = '+$' + tp2Move.toFixed(2) + ' (1:' + tp2Rr + ' Runner)';
      } else {
        if (mktTitle) mktTitle.textContent = 'Option A: Market Price (Now)';
        document.getElementById('marketEntryVal').textContent = '$' + et.marketEntry.toFixed(2);
        document.getElementById('marketEntryStatusTag').textContent = et.isLate ? '⚠️ LATE CHASE' : 'SPOT NOW';
        document.getElementById('marketEntryStatusTag').className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-slate-800 text-slate-300';
        document.getElementById('marketEntryNote').textContent = 'Live MT5 Spot Price';

        document.getElementById('waitEntryVal').textContent = '$' + lc.entryPrice.toFixed(2);
        document.getElementById('waitCardTitle').textContent = 'Option B: Locked POI (' + (ts.lockedZone?.zoneType || 'FVG/OB') + ')';
        document.getElementById('waitOrderTypeTag').textContent = et.recommendedOrderType;
        document.getElementById('waitEntryNote').textContent = 'Qualified Setup (' + (sa?.label || 'VALID SETUP') + ')';

        const slMove = Math.abs(lc.entryPrice - lc.stopLoss);
        const tp1Move = Math.abs(lc.tp1 - lc.entryPrice);
        const tp2Move = Math.abs(lc.tp2 - lc.entryPrice);
        const tp2Rr = (tp2Move / Math.max(0.01, slMove)).toFixed(1);
        document.getElementById('setupSl').textContent = '$' + lc.stopLoss.toFixed(2);
        document.getElementById('setupSlPips').textContent = '-$' + slMove.toFixed(2) + ' (-' + et.riskPips.toFixed(0) + ' ' + uInfo.unit + ')';
        document.getElementById('setupTp1').textContent = '$' + lc.tp1.toFixed(2);
        document.getElementById('setupTp1Pips').textContent = '+$' + tp1Move.toFixed(2) + ' (1:2 • 50% + BE)';
        document.getElementById('setupTp2').textContent = '$' + lc.tp2.toFixed(2);
        document.getElementById('setupTp2Pips').textContent = '+$' + tp2Move.toFixed(2) + ' (1:' + tp2Rr + ' Runner)';
      }

      updateRiskCalc();
      updateTradeProgressBar(lc, et, data.currentPrice);
      try { updateEntryProximityMeter(data, lc, et); } catch (e) { console.error('proximity err:', e); }
      try { updateLiveCandleIdentifier(data); } catch (e) { console.error('candle identifier err:', e); }

      // Rule 3: Quantitative 100-Point Scoring Matrix
      if (data.scoringMatrix) {
        const qm = data.scoringMatrix;
        const qBadge = document.getElementById('quantScoreBadge');
        qBadge.textContent = qm.totalScore + '/100 PTS';
        qBadge.className = 'mono text-xs font-black px-2.5 py-1 rounded ' +
          (qm.totalScore >= 90 ? 'bg-amber-400 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300');

        const vBanner = document.getElementById('quantVerdictBanner');
        if (qm.allMandatoryConfluencesPassed && (qm.grade === 'A+' || qm.totalScore >= 90)) {
          vBanner.textContent = '🛡️ V3.0 A+ QUALIFIED (4/4 MANDATORY PASSED): ' + qm.actionVerdict;
          vBanner.className = 'p-2.5 rounded-xl border text-center font-black mono text-xs bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm';
        } else if (!qm.allMandatoryConfluencesPassed) {
          vBanner.textContent = '⛔ DISQUALIFIED: MISSING MANDATORY CONFLUENCE (' + qm.actionVerdict + ')';
          vBanner.className = 'p-2.5 rounded-xl border text-center font-black mono text-xs bg-rose-500/20 text-rose-300 border-rose-500/40';
        } else if (qm.grade === 'A') {
          vBanner.textContent = '⚠️ GRADE A (80-89 PTS): DEMO ONLY — ' + qm.actionVerdict;
          vBanner.className = 'p-2.5 rounded-xl border text-center font-black mono text-xs bg-amber-500/20 text-amber-300 border-amber-500/40';
        } else {
          vBanner.textContent = '✋ STAND ASIDE: ' + qm.actionVerdict + ' (' + qm.totalScore + '/100 PTS)';
          vBanner.className = 'p-2.5 rounded-xl border text-center font-black mono text-xs bg-rose-500/20 text-rose-300 border-rose-500/40';
        }

        const pList = qm.v3Pillars ? [
          qm.v3Pillars.liquiditySweep,
          qm.v3Pillars.mssDisplacement,
          qm.v3Pillars.fvgQuality,
          qm.v3Pillars.ema50_200Regime,
          qm.v3Pillars.h4TrendConfirmation,
          qm.v3Pillars.sessionAndNews,
          qm.v3Pillars.executionAndCosts
        ].filter(Boolean) : (qm.pillars ? [qm.pillars.macroNews, qm.pillars.marketStructure, qm.pillars.emaRsiFilter, qm.pillars.killzoneSweep, qm.pillars.m15CandleFvg] : []);

        document.getElementById('quantPillarsContainer').innerHTML = pList.map((item) => {
          const passPill = item.passed
            ? '<span class="px-2 py-0.5 rounded text-[10px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">+' + item.awardedPoints + '/' + item.maxPoints + ' PTS</span>'
            : '<span class="px-2 py-0.5 rounded text-[10px] font-black mono bg-rose-500/20 text-rose-300 border border-rose-500/30">+' + item.awardedPoints + '/' + item.maxPoints + ' PTS</span>';
          const borderClass = item.passed ? 'border-slate-800' : 'border-rose-500/20';
          return '<div class="p-2.5 rounded-xl bg-slate-900/90 border ' + borderClass + ' space-y-1">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<span class="text-xs font-bold text-white">' + item.name + '</span>' +
              passPill +
            '</div>' +
            '<p class="text-[11px] text-slate-400">' + item.notes + '</p>' +
          '</div>';
        }).join('');
      }

      // Rule 5: 20-Trade Rule-Adherence Journal Rendering
      if (data.journal) {
        renderJournalTable(data.journal);
      }

      // Chart Update (Clean 50 EMA & 200 EMA Only)
      const chartTfLabel = document.getElementById('chartTfLabel');
      if (chartTfLabel) chartTfLabel.textContent = data.timeframe.toUpperCase();
      if (candleSeries && ema50Series && ema200Series && data.series) {
        try {
          const candles = [], ema50 = [], ema200 = [], volumes = [];
          data.series.forEach((pt) => {
            candles.push({ time: pt.time, open: pt.open, high: pt.high, low: pt.low, close: pt.close });
            if (pt.ema50 !== null) ema50.push({ time: pt.time, value: pt.ema50 });
            if (pt.ema200 !== null) ema200.push({ time: pt.time, value: pt.ema200 });
            const isUp = pt.close >= pt.open;
            volumes.push({
              time: pt.time,
              value: pt.volume || 100,
              color: isUp ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.35)',
            });
          });

          lastKnownVolumeData = volumes;
          if (chartStyle === 'clean-white') {
            const isGold = currentSymbol === 'XAUUSD';
            candleSeries.applyOptions({
              priceFormat: {
                type: 'price',
                precision: isGold ? 3 : 2,
                minMove: isGold ? 0.001 : 0.01,
              },
            });
          }
          if (priceChart) {
            priceChart.applyOptions({
              timeScale: {
                timeVisible: data.timeframe !== '1d',
              },
            });
          }
          candleSeries.setData(candles);
          const frameKey = currentSymbol + ':' + data.timeframe + ':' + chartStyle;
          if (chartStyle === 'clean-white' && window._lastFramedChartKey !== frameKey && candles.length > 20) {
            window._lastFramedChartKey = frameKey;
            const isMobFrame = window.innerWidth < 640;
            const showBars = Math.min(candles.length, isMobFrame ? 46 : 95);
            priceChart.timeScale().setVisibleLogicalRange({
              from: Math.max(0, candles.length - showBars),
              to: candles.length + (isMobFrame ? 16 : 32),
            });
          }
          if (showEmaLines) {
            ema50Series.setData(ema50);
            ema200Series.setData(ema200);
          } else {
            ema50Series.setData([]);
            ema200Series.setData([]);
          }
          if (volumeSeries) {
            volumeSeries.setData(showVolume ? volumes : []);
          }
          lastCandleBar = candles[candles.length - 1] ? { ...candles[candles.length - 1] } : null;
          if (chartStyle === 'clean-white') {
            updateCleanLivePriceLine(lastKnownBid || data.currentPrice || (lastCandleBar && lastCandleBar.close));
          }

          updateChartSmartMoneyMarkers(data);
          renderConfirmation5Bar(data);
          drawSetupPriceLines(ts, data.liquidityLevels);
          try { syncChartToActiveStrategy(); } catch (e) {}
          if (typeof scheduleRRBoxOverlay === 'function') scheduleRRBoxOverlay();
        } catch (chartErr) {
          console.warn('Chart render error:', chartErr);
        }
      }
      restoreAllScrollStates();
      requestAnimationFrame(restoreAllScrollStates);
    }

    function renderConfirmation5Bar(data) {
      const c5 = data && data.confirmation5;
      const c7 = data && data.ictChecklist7;
      const hm = data && data.volumeHeatmap;
      const gradeEl = document.getElementById('conf5GradeBadge');
      const pillsEl = document.getElementById('conf5Pills');
      const metaEl = document.getElementById('conf5HeatmapMeta');
      if ((!c5 && !c7) || !pillsEl) return;

      const activeItems = (c7 && Array.isArray(c7.items) && c7.items.length > 0) ? c7.items : (c5 ? c5.items : []);
      const passCnt = c7 ? c7.passedCount : (c5 ? c5.passedCount : 0);
      const totCnt = c7 ? c7.totalCount : 5;

      if (gradeEl) {
        const sa = data && data.standAside;
        if (sa && !sa.canTrade) {
          gradeEl.textContent = '⏳ ' + sa.label + ' (' + passCnt + '/' + totCnt + ')';
          gradeEl.className = 'px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black shrink-0 whitespace-nowrap';
        } else {
          gradeEl.textContent = (sa && sa.label) ? ('🔒 ' + sa.label + ' (' + passCnt + '/' + totCnt + ')') : ((c7 && c7.gradeLabel) || (passCnt + '/' + totCnt));
          gradeEl.className = passCnt >= totCnt - 1
            ? 'px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-black shrink-0 whitespace-nowrap'
            : passCnt >= totCnt - 2
            ? 'px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black shrink-0 whitespace-nowrap'
            : 'px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold shrink-0 whitespace-nowrap';
        }
      }

      pillsEl.innerHTML = activeItems.map((item, idx) => {
        const cls = item.passed
          ? 'px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-bold whitespace-nowrap'
          : 'px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 font-semibold whitespace-nowrap';
        const icon = item.passed ? '✓' : '○';
        return '<span class="' + cls + '" title="' + String(item.detail || '').replace(/"/g, '&quot;') + '">' + icon + ' ' + (idx + 1) + '. ' + item.label + '</span>';
      }).join('');

      if (metaEl && hm) {
        const dSign = hm.netDeltaPct >= 0 ? '+' : '';
        metaEl.textContent = 'POC $' + Number(hm.pocPrice || 0).toFixed(2) + ' • Vol ' + Number(hm.relativeVolume || 1).toFixed(2) + 'x • Δ ' + dSign + hm.netDeltaPct + '%';
        metaEl.className = 'ml-auto font-bold shrink-0 whitespace-nowrap pl-2 ' + (hm.volumeSpikeConfirmed ? 'text-amber-300' : 'text-slate-400');
      }

      // Update Clear Institutional Liquidity Heatmap Analysis Panel
      if (hm) {
        const posEl = document.getElementById('hmPosBadge');
        const pvvEl = document.getElementById('hmPocVahVal');
        const swEl = document.getElementById('hmSellWallBadge');
        const bwEl = document.getElementById('hmBuyWallBadge');
        const flEl = document.getElementById('hmFlowBadge');
        const vEl = document.getElementById('hmClearVerdict');
        const ecEl = document.getElementById('hmEntryConfluenceBadge');

        if (posEl) {
          const vp = hm.valueAreaPosition || 'IN_VALUE_AREA';
          if (vp === 'ABOVE_VAH') {
            posEl.textContent = 'ABOVE VAH (PREMIUM)';
            posEl.className = 'px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black shrink-0';
          } else if (vp === 'BELOW_VAL') {
            posEl.textContent = 'BELOW VAL (DISCOUNT)';
            posEl.className = 'px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black shrink-0';
          } else {
            posEl.textContent = 'IN VALUE AREA';
            posEl.className = 'px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-bold shrink-0';
          }
        }
        if (pvvEl) {
          pvvEl.textContent =
            'POC $' + Number(hm.pocPrice || 0).toFixed(2) +
            ' · VAH $' + Number(hm.vahPrice || 0).toFixed(2) +
            ' · VAL $' + Number(hm.valPrice || 0).toFixed(2);
        }
        if (swEl) {
          const sw = hm.nearestSellWall;
          swEl.textContent = sw
            ? '🔴 ' + sw.label + ' $' + Number(sw.price).toFixed(2) + ' (' + sw.intensity + '% · +$' + Number(sw.distanceDollars).toFixed(1) + ')'
            : '🔴 Sell Wall: Clear Above';
        }
        if (bwEl) {
          const bw = hm.nearestBuyWall;
          bwEl.textContent = bw
            ? '🟢 ' + bw.label + ' $' + Number(bw.price).toFixed(2) + ' (' + bw.intensity + '% · -$' + Number(bw.distanceDollars).toFixed(1) + ')'
            : '🟢 Buy Wall: Clear Below';
        }
        if (flEl) {
          const dSign = hm.netDeltaPct >= 0 ? '+' : '';
          const flowLabel =
            hm.deltaBias === 'BULLISH_ABSORPTION'
              ? 'BULL ABSORB'
              : hm.deltaBias === 'BEARISH_ABSORPTION'
              ? 'BEAR ABSORB'
              : 'BALANCED';
          flEl.textContent = flowLabel + ' ' + dSign + hm.netDeltaPct + '% Δ · ' + Number(hm.relativeVolume || 1).toFixed(2) + 'x Vol';
          flEl.className =
            hm.deltaBias === 'BULLISH_ABSORPTION'
              ? 'ml-auto px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black shrink-0'
              : hm.deltaBias === 'BEARISH_ABSORPTION'
              ? 'ml-auto px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black shrink-0'
              : 'ml-auto px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold shrink-0';
        }
        if (vEl) {
          vEl.textContent = hm.clearAnalysis || hm.summaryText || 'Heatmap synced';
        }
        if (ecEl) {
          if (hm.entryHeatConfluence) {
            ecEl.textContent = '✓ ' + (hm.entryHeatNote || 'Entry on Heat Node');
            ecEl.className = 'px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black shrink-0 whitespace-nowrap';
          } else {
            ecEl.textContent = '○ ' + (hm.entryHeatNote || 'Structure Entry');
            ecEl.className = 'px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 font-semibold shrink-0 whitespace-nowrap';
          }
        }

        // Update Live Buyer vs. Seller Pressure Meter
        const bPct = typeof hm.buyerPressurePct === 'number' ? hm.buyerPressurePct : 50;
        const sPct = typeof hm.sellerPressurePct === 'number' ? hm.sellerPressurePct : (100 - bPct);
        const bLbl = document.getElementById('hmBuyerPctLabel');
        const sLbl = document.getElementById('hmSellerPctLabel');
        const bFill = document.getElementById('hmBuyerBarFill');
        const sFill = document.getElementById('hmSellerBarFill');
        const domEl = document.getElementById('hmDominantBadge');
        if (bLbl) bLbl.textContent = '🟢 BUYERS ' + bPct + '%';
        if (sLbl) sLbl.textContent = '🔴 SELLERS ' + sPct + '%';
        if (bFill) bFill.style.width = bPct + '%';
        if (sFill) sFill.style.width = sPct + '%';
        if (domEl) {
          if (hm.dominantSide === 'BUYERS') {
            domEl.textContent = '🟢 BUYERS IN CONTROL';
            domEl.className = 'hidden sm:inline-block px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black shrink-0 whitespace-nowrap';
          } else if (hm.dominantSide === 'SELLERS') {
            domEl.textContent = '🔴 SELLERS IN CONTROL';
            domEl.className = 'hidden sm:inline-block px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black shrink-0 whitespace-nowrap';
          } else {
            domEl.textContent = '⚖️ BALANCED (' + (hm.profileBuyerPct || 50) + '%B/' + (hm.profileSellerPct || 50) + '%S)';
            domEl.className = 'hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold shrink-0 whitespace-nowrap';
          }
        }

        // Update Exact Buy Volume / Sell Volume / Net Delta / Volume Verdict
        const bvEl = document.getElementById('hmBuyVolVal');
        const svEl = document.getElementById('hmSellVolVal');
        const ndEl = document.getElementById('hmNetDeltaVol');
        const pvEl = document.getElementById('hmPocVolSplit');
        const vvEl = document.getElementById('hmVolumeVerdict');
        const rBuy = Number(hm.recentBuyVolume || 0);
        const rSell = Number(hm.recentSellVolume || 0);
        const rNet = Number(hm.recentNetDeltaVolume || (rBuy - rSell));
        if (bvEl) bvEl.textContent = '🟢 Buy Vol: ' + rBuy.toLocaleString();
        if (svEl) svEl.textContent = '🔴 Sell Vol: ' + rSell.toLocaleString();
        if (ndEl) {
          ndEl.textContent = 'Net Δ: ' + (rNet >= 0 ? '+' : '') + rNet.toLocaleString();
          ndEl.className = rNet > 0
            ? 'px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black shrink-0'
            : rNet < 0
            ? 'px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black shrink-0'
            : 'px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-black shrink-0';
        }
        if (pvEl) {
          pvEl.textContent = 'POC Vol: ' + Number(hm.pocBuyVolume || 0).toLocaleString() + 'B / ' + Number(hm.pocSellVolume || 0).toLocaleString() + 'S';
        }
        if (vvEl) {
          vvEl.textContent = hm.volumeVerdict || hm.buyerSellerAnalysis || 'Volume synced';
          vvEl.className = hm.dominantSide === 'BUYERS'
            ? 'ml-auto text-emerald-300 font-bold truncate'
            : hm.dominantSide === 'SELLERS'
            ? 'ml-auto text-rose-300 font-bold truncate'
            : 'ml-auto text-amber-300 font-bold truncate';
        }

        // Update Live Next-Move Prediction Row
        const pred = hm.prediction || null;
        const pHead = document.getElementById('hmPredHeadline');
        const pConf = document.getElementById('hmPredConf');
        const pDet = document.getElementById('hmPredDetail');
        if (pred) {
          if (pHead) {
            pHead.textContent = (pred.bias === 'BULLISH' ? '🟢 ' : pred.bias === 'BEARISH' ? '🔴 ' : '⚖️ ') + pred.headline;
            pHead.className = pred.bias === 'BULLISH'
              ? 'px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black shrink-0'
              : pred.bias === 'BEARISH'
              ? 'px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black shrink-0'
              : 'px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black shrink-0';
          }
          if (pConf) {
            pConf.textContent = pred.confidencePct + '% CONF';
          }
          if (pDet) {
            pDet.textContent = pred.detail || '';
          }
        }
      }
    }

    function updateRiskCalc() {
      if (!currentAnalysis) return;
      const balance = parseFloat(document.getElementById('calcBalance').value) || 1000;
      let riskPct = parseFloat(document.getElementById('calcRiskPct').value) || 1.0;
      if (riskPct > 2.0) {
        riskPct = 2.0;
        document.getElementById('calcRiskPct').value = '2.0';
      }
      const riskUsd = balance * (riskPct / 100);
      const ts = currentAnalysis.tradeSetup;
      const sa = currentAnalysis.standAside;
      const isStandAside = !ts || ts.direction === 'NONE' || !ts.lockedZone || (sa && !sa.canTrade);
      if (isStandAside) {
        document.getElementById('calcRiskUsd').textContent = '$0.00 (Flat)';
        document.getElementById('calcLots').textContent = '-- (NO TRADE)';
        document.getElementById('calcRewardUsd').textContent = 'WAIT / STAND ASIDE';
        updatePresetActiveStyles();
        return;
      }

      const et = ts.entryTiming;
      const slDollars = Math.max(1.0, et.riskDollars || 5.0);

      // 1 Standard Lot = 100 oz ($1 move = $100)
      const lots = Math.max(0.01, Math.round((riskUsd / (slDollars * 100)) * 100) / 100);
      const liveRr = (ts && ts.lockedZone && ts.lockedZone.rrRatio)
        ? Math.max(2.0, Math.min(10.0, Number(ts.lockedZone.rrRatio)))
        : 3.0;
      const tp1Usd = Math.round(riskUsd * 2.0 * 100) / 100;
      const tp2Usd = Math.round(riskUsd * liveRr * 100) / 100;

      document.getElementById('calcRiskUsd').textContent = '-$' + riskUsd.toFixed(2);
      document.getElementById('calcLots').textContent = lots.toFixed(2) + ' Lots';
      document.getElementById('calcRewardUsd').textContent = '+$' + tp1Usd.toFixed(2) + ' / +$' + tp2Usd.toFixed(2) + ' (1:' + liveRr.toFixed(1) + ')';
      updatePresetActiveStyles();
    }

    function setEquityPreset(amt) {
      const el = document.getElementById('calcBalance');
      if (el) {
        el.value = amt;
        updateRiskCalc();
      }
    }

    function setRiskPreset(pct) {
      const el = document.getElementById('calcRiskPct');
      if (el) {
        el.value = pct.toFixed(1);
        updateRiskCalc();
      }
    }

    function updatePresetActiveStyles() {
      const balance = parseFloat(document.getElementById('calcBalance')?.value) || 1000;
      const riskPct = parseFloat(document.getElementById('calcRiskPct')?.value) || 1.0;
      [500, 1000, 5000, 10000].forEach((amt) => {
        const btn = document.getElementById('preset-eq-' + amt);
        if (!btn) return;
        if (balance === amt) {
          btn.className = 'px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-300 font-black mono border border-amber-400/60 shadow-sm';
        } else {
          btn.className = 'px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold mono border border-slate-800';
        }
      });
      [
        { key: '05', val: 0.5 },
        { key: '10', val: 1.0 },
        { key: '15', val: 1.5 },
        { key: '20', val: 2.0 },
      ].forEach(({ key, val }) => {
        const btn = document.getElementById('preset-rk-' + key);
        if (!btn) return;
        if (Math.abs(riskPct - val) < 0.05) {
          btn.className = 'px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-300 font-black mono border border-amber-400/60 shadow-sm';
        } else {
          btn.className = 'px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold mono border border-slate-800';
        }
      });
    }

    function updateTradeProgressBar(lc, et, bid) {
      const wrap = document.getElementById('tradeProgressBarWrap');
      if (!wrap) return;
      if (!lc || !lc.isActivated) {
        wrap.classList.add('hidden');
        return;
      }
      wrap.classList.remove('hidden');

      const entry = lc.entryPrice;
      const sl = lc.stopLoss;
      const tp1 = lc.tp1;
      const tp2 = lc.tp2;
      const isBuy = lc.direction === 'BUY';

      document.getElementById('progSlVal').textContent = 'SL: $' + sl.toFixed(2);
      document.getElementById('progEntryVal').textContent = 'Entry: $' + entry.toFixed(2);
      document.getElementById('progTp1Val').textContent = 'TP1: $' + tp1.toFixed(2);
      document.getElementById('progTp2Val').textContent = 'TP2: $' + tp2.toFixed(2);

      const uInfo = getAssetUnitInfo();
      const totalDistanceToTp1 = Math.abs(tp1 - entry);
      const currentDistanceToEntry = isBuy ? (bid - entry) : (entry - bid);

      let pct = 0;
      if (totalDistanceToTp1 > 0) {
        pct = Math.max(0, Math.min(100, Math.round((currentDistanceToEntry / totalDistanceToTp1) * 100)));
      }

      const bar = document.getElementById('tradeProgressBar');
      if (bar) {
        bar.style.width = pct + '%';
        if (currentDistanceToEntry >= 0) {
          bar.className = 'h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-300';
        } else {
          bar.className = 'h-full bg-rose-500 transition-all duration-300';
        }
      }

      const pipsToSl = (Math.abs(bid - sl) * uInfo.mult).toFixed(0);
      const pipsToTp1 = (Math.abs(tp1 - bid) * uInfo.mult).toFixed(0);
      document.getElementById('progDistSl').textContent = pipsToSl + ' ' + uInfo.unit + ' to SL';
      document.getElementById('progDistTp1').textContent = pipsToTp1 + ' ' + uInfo.unit + ' to TP1';
      document.getElementById('progStatusText').textContent = pct + '% to TP1';
    }

    function updateEntryProximityMeter(data, lc, et) {
      const box = document.getElementById('entryProximityBox');
      const badge = document.getElementById('entryProximityBadge');
      const dot = document.getElementById('entryProximityDot');
      const title = document.getElementById('entryProximityTitle');
      const sub = document.getElementById('entryProximitySubtitle');
      const diffEl = document.getElementById('entryProximityDiff');
      const pctEl = document.getElementById('entryProximityPct');
      if (!box || !badge || !dot || !title || !diffEl) return;

      const sa = data && data.standAside;
      const isStandAside = !data?.tradeSetup || data.tradeSetup.direction === 'NONE' || !data.tradeSetup.lockedZone || (sa && !sa.canTrade);
      if (isStandAside) {
        box.className = 'p-3 rounded-xl bg-slate-900/90 border border-amber-500/40 space-y-2 transition-all';
        badge.className = 'mono text-[10px] font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40';
        badge.textContent = '⏳ STRICT STAND-ASIDE';
        dot.className = 'w-2 h-2 rounded-full bg-amber-400';
        title.textContent = 'WAIT / NO TRADE — ' + (sa?.label || 'NO SETUP');
        title.className = 'text-xs sm:text-sm font-black text-amber-300';
        sub.textContent = sa?.reason || 'Requires >=4/5 confirmations + Grade A/A+ + valid FVG/iFVG/OB POI + >=1:2 R:R.';
        diffEl.textContent = 'FLAT (0)';
        diffEl.className = 'mono text-xs sm:text-sm font-extrabold text-slate-400';
        pctEl.textContent = (sa?.confirmationsPassed ?? 0) + '/5 conf · Grade ' + (sa?.setupGrade || data?.setupGrade || '-');
        return;
      }

      const currentPrice = data.currentPrice;
      const pullbackEntry = (data.tradeSetup && data.tradeSetup.optimalPullbackEntry) || (lc && lc.entryPrice) || (et && et.recommendedEntry) || currentPrice;
      const unitInfo = getAssetUnitInfo();
      const pointsDiff = Math.abs(currentPrice - pullbackEntry);
      const pipsDiff = pointsDiff * (unitInfo.mult || 10);
      const pctDiff = (pointsDiff / (currentPrice || 1)) * 100;

      if (lc && lc.isActivated) {
        box.className = 'p-3 rounded-xl bg-emerald-950/20 border-2 border-emerald-500/50 space-y-2 transition-all shadow-md';
        badge.className = 'mono text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500 text-slate-950 flex items-center gap-1';
        badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>ACTIVE IN FLIGHT';
        dot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
        title.textContent = lc.hitTp1 ? '🏆 Target 1 Hit — SL at Breakeven' : '⚡ Live Position Running';
        title.className = 'text-xs sm:text-sm font-black text-emerald-300';
        sub.textContent = lc.pnlStatusText || 'Targeting TP1 & TP2 runners';
        diffEl.textContent = lc.floatingPips ? (lc.floatingPips >= 0 ? '+' : '') + lc.floatingPips.toFixed(1) + ' ' + unitInfo.unit : '$' + lc.entryPrice.toFixed(2);
        diffEl.className = 'mono text-xs sm:text-sm font-extrabold ' + ((lc.floatingDollarsPerOz || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400');
        pctEl.textContent = 'Active Execution';
      } else if (pctDiff <= 0.08 || (currentSymbol === 'BTCUSD' ? pointsDiff <= 25 : pointsDiff <= 0.35)) {
        box.className = 'p-3 rounded-xl bg-emerald-950/40 border-2 border-emerald-400 space-y-2 transition-all shadow-lg shadow-emerald-500/10';
        badge.className = 'mono text-[10px] font-black px-2.5 py-0.5 rounded bg-emerald-400 text-slate-950 flex items-center gap-1 animate-pulse';
        badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-slate-950"></span>READY TO ENTER NOW';
        dot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-ping';
        title.textContent = '🔥 Price is in Optimal FVG Entry Zone!';
        title.className = 'text-xs sm:text-sm font-black text-emerald-300';
        sub.textContent = 'Spot price is at Consequent Encroachment (CE 50%). Execute Market or Limit order immediately!';
        diffEl.textContent = pointsDiff.toFixed(2) + ' pt (' + pipsDiff.toFixed(0) + ' ' + unitInfo.unit + ')';
        diffEl.className = 'mono text-xs sm:text-sm font-extrabold text-emerald-400';
        pctEl.textContent = pctDiff.toFixed(2) + '% from limit';
      } else if (pctDiff <= 0.35 || (currentSymbol === 'BTCUSD' ? pointsDiff <= 100 : pointsDiff <= 1.8)) {
        box.className = 'p-3 rounded-xl bg-amber-950/30 border-2 border-amber-400/80 space-y-2 transition-all shadow-md';
        badge.className = 'mono text-[10px] font-black px-2 py-0.5 rounded bg-amber-400 text-slate-950';
        badge.textContent = '⏳ PLACE LIMIT ORDER';
        dot.className = 'w-2 h-2 rounded-full bg-amber-400';
        title.textContent = 'Approaching CE 50% Pullback Level';
        title.className = 'text-xs sm:text-sm font-black text-amber-300';
        sub.textContent = 'Setup confirmed! Place pending Limit Order at $' + pullbackEntry.toFixed(2) + ' and wait for fill.';
        diffEl.textContent = pointsDiff.toFixed(2) + ' pt (' + pipsDiff.toFixed(0) + ' ' + unitInfo.unit + ')';
        diffEl.className = 'mono text-xs sm:text-sm font-extrabold text-amber-300';
        pctEl.textContent = pctDiff.toFixed(2) + '% to limit';
      } else if (et && et.isLate) {
        box.className = 'p-3 rounded-xl bg-slate-900/90 border border-slate-700 space-y-2 transition-all';
        badge.className = 'mono text-[10px] font-black px-2 py-0.5 rounded bg-slate-800 text-slate-400';
        badge.textContent = '⚠️ EXTENDED — WAIT RETEST';
        dot.className = 'w-2 h-2 rounded-full bg-slate-500';
        title.textContent = 'Price Extended Beyond Origin';
        title.className = 'text-xs sm:text-sm font-black text-slate-200';
        sub.textContent = 'Do not chase market price! Wait for retest pullback to CE 50% ($' + pullbackEntry.toFixed(2) + ').';
        diffEl.textContent = '+' + pointsDiff.toFixed(2) + ' pt extended';
        diffEl.className = 'mono text-xs sm:text-sm font-extrabold text-slate-400';
        pctEl.textContent = pctDiff.toFixed(2) + '% beyond';
      } else {
        box.className = 'p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2 transition-all';
        badge.className = 'mono text-[10px] font-black px-2 py-0.5 rounded bg-slate-800 text-slate-400';
        badge.textContent = '📋 PENDING PULLBACK';
        dot.className = 'w-2 h-2 rounded-full bg-slate-600';
        title.textContent = 'Awaiting Retest to FVG Midpoint';
        title.className = 'text-xs sm:text-sm font-black text-slate-300';
        sub.textContent = 'Pending CE 50% Limit level positioned at $' + pullbackEntry.toFixed(2);
        diffEl.textContent = pointsDiff.toFixed(2) + ' pt';
        diffEl.className = 'mono text-xs sm:text-sm font-extrabold text-slate-300';
        pctEl.textContent = pctDiff.toFixed(2) + '% away';
      }
    }

    function updateLiveCandleIdentifier(data) {
      if (!data) return;
      const cp = data.currentCandlePattern;
      if (!cp) return;

      const iconEl = document.getElementById('candlePatternIcon');
      const nameEl = document.getElementById('candlePatternName');
      const badgeEl = document.getElementById('candlePatternBadge');
      const ratioEl = document.getElementById('candleRangeRatio');
      const lowerPctEl = document.getElementById('candleLowerWickPct');
      const bodyPctEl = document.getElementById('candleBodyPct');
      const upperPctEl = document.getElementById('candleUpperWickPct');
      const lowerBar = document.getElementById('candleLowerWickBar');
      const bodyBar = document.getElementById('candleBodyBar');
      const upperBar = document.getElementById('candleUpperWickBar');
      const ictMeaningEl = document.getElementById('candleIctMeaning');

      const isBullish = Boolean(cp.isBullish || cp.direction === 'BULLISH');
      const isBearish = Boolean(cp.isBearish || cp.direction === 'BEARISH');

      if (iconEl) iconEl.textContent = cp.icon || '🕯️';
      if (nameEl) {
        const sentiment = isBullish ? ' (Bullish Flow)' : isBearish ? ' (Bearish Flow)' : ' (Consolidation)';
        nameEl.textContent = (cp.name || 'Live Candle') + sentiment;
      }

      if (badgeEl) {
        badgeEl.textContent = cp.badge || (cp.pattern || cp.classification || 'NEUTRAL').toUpperCase().replace('_', ' ');
        if (cp.isDisplacement || cp.pattern === 'MARUBOZU_BULL' || cp.pattern === 'MARUBOZU_BEAR' || cp.pattern === 'ENGULFING_BULL' || cp.pattern === 'ENGULFING_BEAR') {
          badgeEl.className = 'px-2 py-0.5 rounded text-[10px] font-black mono ' + (isBullish ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/50' : 'bg-rose-500/30 text-rose-300 border border-rose-500/50');
        } else if (cp.isSweepWick || cp.pattern === 'PINBAR_BULL_HAMMER' || cp.pattern === 'PINBAR_BEAR_SHOOTING') {
          badgeEl.className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-amber-400 text-slate-950 shadow-sm font-extrabold';
        } else {
          badgeEl.className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-slate-800 text-slate-300 border border-slate-700';
        }
      }

      const ratioVal = cp.atrRatio != null ? cp.atrRatio : (cp.rangeVsAtr != null ? cp.rangeVsAtr : 1.0);
      if (ratioEl) {
        ratioEl.textContent = ratioVal.toFixed(1) + 'x ATR';
        if (ratioVal >= 1.5) {
          ratioEl.className = 'mono text-[10px] font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-600/50 animate-pulse';
        } else {
          ratioEl.className = 'mono text-[10px] font-bold text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800';
        }
      }

      const bodyPct = (cp.bodyPct != null ? cp.bodyPct : 50).toFixed(1);
      const upperPct = (cp.upperWickPct != null ? cp.upperWickPct : 25).toFixed(1);
      const lowerPct = (cp.lowerWickPct != null ? cp.lowerWickPct : 25).toFixed(1);

      if (lowerPctEl) lowerPctEl.textContent = 'Lower Wick: ' + lowerPct + '%';
      if (bodyPctEl) bodyPctEl.textContent = 'Body: ' + bodyPct + '%';
      if (upperPctEl) upperPctEl.textContent = 'Upper Wick: ' + upperPct + '%';

      if (lowerBar) lowerBar.style.width = lowerPct + '%';
      if (bodyBar) {
        bodyBar.style.width = bodyPct + '%';
        bodyBar.className = 'h-full transition-all duration-300 ' + (isBullish ? 'bg-emerald-400' : isBearish ? 'bg-rose-500' : 'bg-amber-400');
      }
      if (upperBar) upperBar.style.width = upperPct + '%';

      if (ictMeaningEl) {
        ictMeaningEl.textContent = cp.ictSignificance || 'Monitoring candle flow for institutional displacement...';
      }

      const flowBox = document.getElementById('recentCandlesFlowContainer');
      if (flowBox && Array.isArray(data.recentCandlePatterns) && data.recentCandlePatterns.length > 0) {
        const chips = [];
        const recents = data.recentCandlePatterns.slice(-7);
        for (let i = 0; i < recents.length; i++) {
          const c = recents[i];
          const isLast = i === recents.length - 1;
          const cBull = Boolean(c.isBullish || c.direction === 'BULLISH');
          const cBear = Boolean(c.isBearish || c.direction === 'BEARISH');
          const bgCol = cBull
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            : cBear
            ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            : 'bg-slate-800/60 border-slate-700 text-slate-400';
          chips.push(
            '<div class="flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] mono shrink-0 ' + bgCol + (isLast ? ' ring-1 ring-amber-400' : '') + '">' +
            '<span>' + (c.icon || '🕯️') + '</span>' +
            '<span class="font-bold">' + (c.name.split(' ')[0] || 'Bar') + '</span>' +
            '<span class="text-[8px] opacity-75">(' + c.bodyPct.toFixed(0) + '%)</span>' +
            (isLast ? '<span class="text-[8px] bg-amber-400 text-slate-950 font-black px-1 rounded ml-0.5">NOW</span>' : '') +
            '</div>'
          );
        }
        flowBox.innerHTML = chips.join('');
      }
    }

    function executeMarketCopy() {
      if (!currentAnalysis || !currentAnalysis.tradeSetup) {
        showToast('⚠️ No active setup to execute');
        return;
      }
      const ts = currentAnalysis.tradeSetup;
      const uInfo = getAssetUnitInfo();
      const dir = ts.direction === 'LONG' ? 'BUY' : 'SELL';
      const price = currentAnalysis.currentPrice;
      const lots = document.getElementById('calcLots')?.textContent || '0.01 Lots';
      const sl = ts.stopLoss.toFixed(2);
      const tp1 = ts.tp1.toFixed(2);
      const tp2 = ts.tp2.toFixed(2);
      const text = uInfo.label + ' ' + dir + ' MARKET @ $' + price.toFixed(2) + ' | SL: $' + sl + ' | TP1: $' + tp1 + ' | TP2: $' + tp2 + ' | Vol: ' + lots;
      navigator.clipboard.writeText(text);
      try { playChime('chime'); } catch {}
      showToast('⚡ Copied Market Order: ' + dir + ' @ $' + price.toFixed(2));
    }

    function executeLimitCopy() {
      if (!currentAnalysis || !currentAnalysis.tradeSetup) {
        showToast('⚠️ No active setup to execute');
        return;
      }
      const ts = currentAnalysis.tradeSetup;
      const uInfo = getAssetUnitInfo();
      const dir = ts.direction === 'LONG' ? 'BUY LIMIT' : 'SELL LIMIT';
      const limitPrice = (ts.optimalPullbackEntry || ts.entry).toFixed(2);
      const lots = document.getElementById('calcLots')?.textContent || '0.01 Lots';
      const sl = ts.stopLoss.toFixed(2);
      const tp1 = ts.tp1.toFixed(2);
      const tp2 = ts.tp2.toFixed(2);
      const text = uInfo.label + ' ' + dir + ' (CE 50% FVG) @ $' + limitPrice + ' | SL: $' + sl + ' | TP1: $' + tp1 + ' | TP2: $' + tp2 + ' | Vol: ' + lots;
      navigator.clipboard.writeText(text);
      try { playChime('chime'); } catch {}
      showToast('🎯 Copied CE Limit Order: ' + dir + ' @ $' + limitPrice);
    }

    function getNextTimeframe() {
      const tfs = ['1m', '5m', '15m', '1h', '4h', '1d'];
      const idx = tfs.indexOf(currentTf || '15m');
      return tfs[(idx + 1) % tfs.length];
    }

    function updateMobileBottomBar(data, lc) {
      const tfEl = document.getElementById('mobTfBadge');
      const typeEl = document.getElementById('mobSignalType');
      const priceEl = document.getElementById('mobPrice');
      const gradeEl = document.getElementById('mobGradeScore');
      const pnlEl = document.getElementById('mobPnl');

      if (tfEl) tfEl.textContent = (currentTf || '15m').toUpperCase();
      const liveVal = Number(lastKnownBid || data?.currentPrice || data?.price || 0);
      const liveDec = (currentSymbol === 'XAUUSD' && window._isMt5LiveFeed) ? 3 : 2;
      if (priceEl && liveVal > 0) priceEl.textContent = '$' + liveVal.toFixed(liveDec);
      const sa = data && data.standAside;
      const isStandAside = !data?.tradeSetup || data.tradeSetup.direction === 'NONE' || !data.tradeSetup.lockedZone || (sa && !sa.canTrade);
      if (typeEl && data) {
        if (isStandAside) {
          typeEl.textContent = 'WAIT';
          typeEl.className = 'px-1.5 py-0.2 rounded text-[10px] font-black mono bg-amber-500/20 text-amber-300 border border-amber-500/30';
        } else {
          const isB = (data.tradeSetup?.direction || 'BUY') === 'LONG' || data.signal === 'BUY';
          typeEl.textContent = isB ? 'BUY' : 'SELL';
          typeEl.className = isB
            ? 'px-1.5 py-0.2 rounded text-[10px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
            : 'px-1.5 py-0.2 rounded text-[10px] font-black mono bg-rose-500/20 text-rose-300 border border-rose-500/30';
        }
      }
      if (gradeEl && data) {
        gradeEl.textContent = (data.setupGrade || 'A+') + ' ' + (data.probability || 95) + '%';
      }
      if (pnlEl && lc) {
        if (isStandAside) {
          pnlEl.textContent = sa?.label || 'NO TRADE';
          pnlEl.className = 'font-bold text-amber-300';
        } else if (lc.isActivated) {
          const isProf = lc.floatingDollarsPerOz >= 0;
          pnlEl.textContent = (isProf ? '+' : '') + '$' + lc.floatingDollarsPerOz.toFixed(2);
          pnlEl.className = 'font-bold ' + (isProf ? 'text-emerald-400' : 'text-rose-400');
        } else {
          pnlEl.textContent = 'Locked';
          pnlEl.className = 'font-bold text-amber-300';
        }
      }
    }

    let openedCollapseIds = new Set(['page-conf-15m', 'matrix-conf-15m']);

    function saveOpenCollapses() {
      document.querySelectorAll('details[id]').forEach((el) => {
        if (el.open) openedCollapseIds.add(el.id);
        else openedCollapseIds.delete(el.id);
      });
    }

    function onCollapseToggle(el) {
      if (!el || !el.id) return;
      if (el.open) openedCollapseIds.add(el.id);
      else openedCollapseIds.delete(el.id);
    }

    function toggleAllCollapses(expand) {
      document.querySelectorAll('details[id]').forEach((el) => {
        el.open = expand;
        if (expand) openedCollapseIds.add(el.id);
        else openedCollapseIds.delete(el.id);
      });
    }

    const TF_COLLAPSE_TITLES = {
      '1m': '1Min (1m)',
      '5m': '5Mins (5m)',
      '15m': '15Mins (15m)',
      '1h': '1Hour (1h)',
      '4h': '4Hours (4h)',
      '1d': '1Day (1D)',
    };

    function renderHighConfidenceCollapse(highConfidenceByTf) {
      const uInfo = getAssetUnitInfo();
      const container = document.getElementById('highConfidenceCollapseContainer');
      const matrixContainer = document.getElementById('matrixConfidentCardsContainer');
      if (!container && !matrixContainer) return;

      const order = ['15m', '1m', '5m', '1h', '4h', '1d'];
      const currentHighConfSig = order.map((tf) => {
        const sigs = highConfidenceByTf[tf] || [];
        const sigsStr = sigs.map((s) => String(s.time) + '_' + String(s.outcome) + '_' + String(s.isLiveCurrent) + '_' + Number(s.pnlDollarsPerOz || 0).toFixed(1)).join(',');
        return String(tf) + ':' + sigsStr;
      }).join('|');

      if (currentHighConfSig === lastHighConfSig) {
        return;
      }
      lastHighConfSig = currentHighConfSig;

      saveAllScrollStates();

      const generateHtmlForPrefix = (prefix) => {
        return order.map((tf, index) => {
          const sigs = highConfidenceByTf[tf] || [];
          const title = TF_COLLAPSE_TITLES[tf] || tf.toUpperCase();
          const detailId = prefix + '-conf-' + tf;
          const isOpen = openedCollapseIds.has(detailId) || (index === 0 && !openedCollapseIds.has('init-done'));

          if (sigs.length === 0) {
            return \`
              <details id="\${detailId}" \${isOpen ? 'open' : ''} ontoggle="onCollapseToggle(this)" class="group rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
                <summary class="cursor-pointer p-3 sm:p-4 flex items-center justify-between gap-2 select-none bg-slate-900/90 group-open:bg-slate-800/80 hover:bg-slate-800/50 transition">
                  <div class="flex items-center gap-2.5">
                    <span class="font-extrabold text-white text-sm mono">\${title}</span>
                    <span class="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-800 text-slate-400">0 Entries (85%+)</span>
                  </div>
                  <span class="text-xs text-slate-500">None Available</span>
                </summary>
                <div class="p-3 text-xs text-slate-500 text-center mono">No 85%+ entries in current window</div>
              </details>
            \`;
          }

          let closedIdx = 1;
          const cards = sigs.slice(0, 10).map((s) => {
            const isLive = Boolean(s.isLiveCurrent);
            const isAct = s.outcome === 'ACTIVE';
            const dt = isLive && isAct
              ? '⚡ LIVE ACTIVATED'
              : new Date(s.time * 1000).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
            const isB = s.type === 'BUY';
            const typeCls = isB ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30';
            const curBid = lastKnownBid || s.entry;
            const diff = isB ? curBid - s.entry : s.entry - curBid;
            const pips = diff * uInfo.mult;
            const isProf = diff >= 0;
            const sign = isProf ? '+' : '';

            let outBadge = '';
            if (isAct) {
              outBadge = '<span class="px-2 py-0.5 rounded text-[10px] font-black bg-sky-500/25 text-sky-300 border border-sky-400/50 animate-pulse">⚡ LIVE ACTIVATED</span>';
            } else if (s.outcome === 'TP2_HIT') {
              outBadge = '<span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/25 text-emerald-300 font-bold">🏆 TP2 (1:3)</span>';
            } else if (s.outcome === 'TP1_HIT') {
              outBadge = '<span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/15 text-emerald-400 font-bold">✅ TP1 (1:2)</span>';
            } else if (s.outcome === 'BE_EXIT') {
              outBadge = '<span class="px-2 py-0.5 rounded text-[10px] bg-amber-500/15 text-amber-300 font-bold">🛡️ BE</span>';
            } else {
              outBadge = '<span class="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-300 font-bold">❌ SL</span>';
            }

            const copyTxt = s.type + ' ' + tf.toUpperCase() + ' @ ' + s.entry.toFixed(2) + ' | SL: ' + s.stopLoss.toFixed(2) + ' | TP1: ' + s.tp1.toFixed(2) + ' | TP2: ' + s.tp2.toFixed(2);

            let pnlDisplayHtml = '';
            if (isAct) {
              pnlDisplayHtml = '<div class="conf-live-pnl-' + tf + '-' + s.time + '">' +
                   '<span class="px-2 py-0.5 rounded font-black mono text-[10px] border ' + (isProf ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40') + '">' +
                     (isProf ? '🟢' : '🔴') + ' RUNNING: ' + sign + '$' + Math.abs(diff).toFixed(2) + '/oz (' + sign + pips.toFixed(1) + 'p)' +
                   '</span>' +
                 '</div>';
            } else {
              pnlDisplayHtml = '<div class="conf-live-pnl-' + tf + '-' + s.time + '"><span class="text-[11px] text-slate-400">P&L: <strong class="' + ((s.pnlDollarsPerOz || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400') + '">' + ((s.pnlDollarsPerOz || 0) >= 0 ? '+' : '') + '$' + (s.pnlDollarsPerOz || 0).toFixed(2) + '</strong></span></div>';
            }

            const cardBorder = isAct
              ? 'border-sky-500/60 bg-sky-950/25 ring-1 ring-sky-500/40'
              : 'border-slate-800/90 bg-slate-950/80';

            const liveBadge = isAct
              ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-black bg-sky-500 text-slate-950">LIVE</span>'
              : '';

            const entryLabel = isAct
              ? 'LIVE'
              : '#' + (closedIdx++);

            return \`
              <div class="p-3 rounded-xl \${cardBorder} hover:border-amber-400/40 transition flex flex-col justify-between">
                <div class="flex items-center justify-between gap-1 mb-2">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    \${liveBadge}
                    <span class="px-1.5 py-0.5 rounded text-[11px] font-black mono \${typeCls}">\${s.type} \${entryLabel}</span>
                    <span class="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px]">\${s.grade} \${s.probability || s.confidence}%</span>
                    <span class="text-[11px] \${isLive ? 'text-amber-300 font-bold' : 'text-slate-400'}">\${dt}</span>
                  </div>
                  \${outBadge}
                </div>

                <div class="mono text-xs space-y-1 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800/80 mb-2">
                  <div class="text-amber-300 font-black">• <strong>entry</strong>: \${s.entry.toFixed(2)}</div>
                  <div class="text-rose-400 font-semibold">• <strong>stop loss</strong>: \${s.stopLoss.toFixed(2)}</div>
                  <div class="text-emerald-400 font-semibold">• <strong>tp1</strong>: \${s.tp1.toFixed(2)}</div>
                  <div class="text-emerald-300 font-extrabold">• <strong>tp2</strong>: \${s.tp2.toFixed(2)}</div>
                </div>

                <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
                  \${pnlDisplayHtml}
                  <button onclick="navigator.clipboard.writeText('\${copyTxt}'); showToast('Copied: \${copyTxt}');" class="px-2 py-0.5 rounded bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border border-amber-400/30 text-[10px] font-bold transition">
                    Copy
                  </button>
                </div>
              </div>
            \`;
          }).join('');

          return \`
            <details id="\${detailId}" \${isOpen ? 'open' : ''} ontoggle="onCollapseToggle(this)" class="group rounded-xl border border-slate-800/80 bg-slate-900/60 overflow-hidden shadow-sm">
              <summary class="cursor-pointer p-3 sm:p-4 flex items-center justify-between gap-2 select-none bg-slate-900/90 group-open:bg-slate-850 hover:bg-slate-800/60 transition">
                <div class="flex items-center gap-2.5">
                  <span class="font-black text-amber-300 text-sm mono uppercase">\${title}</span>
                  <span class="px-2 py-0.5 rounded text-[11px] font-black bg-amber-400 text-slate-950">\${sigs.length} Activations</span>
                  <span class="hidden sm:inline text-xs text-slate-400 font-sans">• Strict 1:2 / 1:3 R:R</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-xs text-amber-400/80 font-bold group-open:hidden">Expand ▶</span>
                  <span class="text-xs text-slate-400 font-bold hidden group-open:inline">Collapse ▼</span>
                </div>
              </summary>
              <div class="p-3 sm:p-4 border-t border-slate-800/80 bg-slate-950/40">
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
                  \${cards}
                </div>
              </div>
            </details>
          \`;
        }).join('');
      };

      if (container) container.innerHTML = generateHtmlForPrefix('page');
      if (matrixContainer) matrixContainer.innerHTML = generateHtmlForPrefix('matrix');
      openedCollapseIds.add('init-done');
      restoreAllScrollStates();
      requestAnimationFrame(restoreAllScrollStates);
    }

    function copySignalOrder(tf, entry, sl, tp1, tp2, dir) {
      const text = currentSymbol + ' ' + dir + ' ' + Number(entry).toFixed(2) + ' SL ' + Number(sl).toFixed(2) + ' TP1 ' + Number(tp1).toFixed(2) + ' TP2 ' + Number(tp2).toFixed(2);
      navigator.clipboard.writeText(text);
      playChime('chime');
      showToast('📋 Copied ' + tf.toUpperCase() + ' ' + dir + ' @ $' + Number(entry).toFixed(2));
    }

    let entryListViewMode = 'flow';
    try {
      const saved = localStorage.getItem('indecator_entry_view');
      if (saved === 'flow' || saved === 'table') entryListViewMode = saved;
    } catch {}
    let entryListStatusFilter = 'ALL';

    function setEntryListViewMode(mode) {
      entryListViewMode = mode;
      try { localStorage.setItem('indecator_entry_view', mode); } catch {}
      const btnFlow = document.getElementById('btnSigViewFlow');
      const btnTable = document.getElementById('btnSigViewTable');
      const flowWrap = document.getElementById('allSignalsFlowContainer');
      const tblWrap = document.getElementById('allSignalsTableWrap');
      if (btnFlow) btnFlow.className = mode === 'flow'
        ? 'px-2.5 py-1 rounded-lg text-xs font-black bg-amber-400 text-slate-950 shadow-sm transition'
        : 'px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition';
      if (btnTable) btnTable.className = mode === 'table'
        ? 'px-2.5 py-1 rounded-lg text-xs font-black bg-amber-400 text-slate-950 shadow-sm transition'
        : 'px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition';
      if (flowWrap) flowWrap.classList.toggle('hidden', mode !== 'flow');
      if (tblWrap) tblWrap.classList.toggle('hidden', mode !== 'table');
    }

    function filterSignalOutcome(outcome) {
      entryListStatusFilter = outcome;
      ['ALL', 'ACTIVE', 'TP2', 'TP1', 'BE', 'SL'].forEach((st) => {
        const btn = document.getElementById('flt-st-' + st);
        if (!btn) return;
        btn.className = st === outcome
          ? 'px-2 py-0.5 rounded text-[11px] font-black bg-amber-400 text-slate-950'
          : 'px-2 py-0.5 rounded text-[11px] font-bold text-slate-400 hover:bg-slate-800';
      });
      if (latestMtfData) renderAllHighProbSignalsTable(latestMtfData.allHighProbSignals || []);
    }

    function renderAllHighProbSignalsTable(allSignals) {
      if (!Array.isArray(allSignals)) return;

      let list = signalListFilter === '90PLUS'
        ? allSignals.filter((s) => s.probability >= 82 || s.grade === 'A+' || s.grade === 'A')
        : signalListFilter === 'ALL'
        ? allSignals
        : allSignals.filter((s) => s.timeframe === signalListFilter);

      if (entryListStatusFilter !== 'ALL') {
        if (entryListStatusFilter === 'ACTIVE') list = list.filter((s) => s.outcome === 'ACTIVE');
        else if (entryListStatusFilter === 'TP2') list = list.filter((s) => s.outcome === 'TP2_HIT');
        else if (entryListStatusFilter === 'TP1') list = list.filter((s) => s.outcome === 'TP1_HIT');
        else if (entryListStatusFilter === 'BE') list = list.filter((s) => s.outcome === 'BE_EXIT');
        else if (entryListStatusFilter === 'SL') list = list.filter((s) => s.outcome === 'SL_HIT');
      }

      const countEl = document.getElementById('entryFlowCountBadge');
      if (countEl) countEl.textContent = list.length + ' SETUPS';

      const closed = list.filter((s) => s.outcome !== 'ACTIVE');
      const wins = closed.filter((s) => s.outcome === 'TP1_HIT' || s.outcome === 'TP2_HIT').length;
      const wr = closed.length > 0 ? ((wins / closed.length) * 100).toFixed(0) : '0';
      const wrEl = document.getElementById('flowWinRate');
      if (wrEl) wrEl.textContent = wr + '% (' + wins + '/' + closed.length + ')';

      const uInfo = getAssetUnitInfo();
      const flowContainer = document.getElementById('allSignalsFlowContainer');
      const tbody = document.getElementById('allSignalsTableBody');

      // 1. Render Step Flow View
      if (flowContainer) {
        if (list.length === 0) {
          flowContainer.innerHTML = '<div class="p-8 text-center text-slate-500 rounded-2xl border border-slate-800/80 bg-slate-900/40 mono text-xs">No trade entry flows matching current filter criteria</div>';
        } else {
          flowContainer.innerHTML = list.map((s) => {
            const dt = new Date(s.time * 1000).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
            const isB = s.type === 'BUY';
            const curBid = lastKnownBid || s.entry;
            const diff = isB ? curBid - s.entry : s.entry - curBid;
            const livePips = (diff * uInfo.mult).toFixed(1);
            const isProf = diff >= 0;
            const sign = isProf ? '+' : '';

            const slDistance = Math.abs(s.entry - s.stopLoss);
            const slPips = (slDistance * uInfo.mult).toFixed(0);
            const tp1Distance = Math.abs(s.tp1 - s.entry);
            const tp1Pips = (tp1Distance * uInfo.mult).toFixed(0);
            const tp2Distance = Math.abs(s.tp2 - s.entry);
            const tp2Pips = (tp2Distance * uInfo.mult).toFixed(0);

            let pct = 0;
            if (s.outcome === 'TP2_HIT') pct = 100;
            else if (s.outcome === 'TP1_HIT') pct = 60;
            else if (s.outcome === 'BE_EXIT') pct = 50;
            else if (s.outcome === 'SL_HIT') pct = 0;
            else if (s.outcome === 'ACTIVE') {
              if (tp1Distance > 0) {
                pct = Math.max(0, Math.min(100, Math.round((diff / tp1Distance) * 60)));
              }
            }

            let outBadge = '';
            let cardBorder = 'border-slate-800';
            if (s.outcome === 'ACTIVE') {
              cardBorder = 'border-sky-500/40 shadow-sky-500/5';
              outBadge = '<span class="px-2.5 py-1 rounded-md text-xs font-black bg-sky-500/20 text-sky-300 border border-sky-400/50 animate-pulse flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-sky-400 animate-ping"></span>⚡ LIVE IN FLIGHT</span>';
            } else if (s.outcome === 'TP2_HIT') {
              cardBorder = 'border-emerald-500/40 shadow-emerald-500/5';
              outBadge = '<span class="px-2.5 py-1 rounded-md text-xs font-black bg-emerald-500/25 text-emerald-300 border border-emerald-500/50">🏆 TP2 RUNNER HIT (+3R)</span>';
            } else if (s.outcome === 'TP1_HIT') {
              cardBorder = 'border-emerald-500/30';
              outBadge = '<span class="px-2.5 py-1 rounded-md text-xs font-black bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">✅ TP1 HIT (+2R • BE LOCKED)</span>';
            } else if (s.outcome === 'BE_EXIT') {
              cardBorder = 'border-amber-500/30';
              outBadge = '<span class="px-2.5 py-1 rounded-md text-xs font-black bg-amber-500/15 text-amber-300 border border-amber-500/30">🛡️ BREAKEVEN EXIT (+$0.00)</span>';
            } else {
              cardBorder = 'border-rose-500/30';
              outBadge = '<span class="px-2.5 py-1 rounded-md text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-500/40">❌ STOP LOSS HIT (-1.0R)</span>';
            }

            let pnlBadge = '';
            if (s.outcome === 'ACTIVE') {
              pnlBadge = '<span id="sig-flow-pnl-' + s.timeframe + '-' + s.time + '" class="px-2.5 py-1 rounded-md text-xs font-black mono border ' +
                (isProf ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50' : 'bg-rose-500/20 text-rose-300 border-rose-400/50') + '">' +
                sign + '$' + Math.abs(diff).toFixed(2) + ' (' + sign + livePips + ' ' + uInfo.unit + ')</span>';
            } else {
              const p = Number(s.pnlDollarsPerOz || 0);
              const isP = p >= 0;
              pnlBadge = '<span class="px-2.5 py-1 rounded-md text-xs font-black mono ' +
                (isP ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20' : 'text-rose-400 bg-rose-500/10 border border-rose-500/20') + '">' +
                (isP ? '+' : '') + '$' + p.toFixed(2) + '</span>';
            }

            const stage1Passed = true;
            const stage3Passed = s.outcome === 'TP1_HIT' || s.outcome === 'TP2_HIT' || s.outcome === 'BE_EXIT';
            const stage4Passed = s.outcome === 'TP2_HIT';

            return '<div data-tf="' + s.timeframe + '" onclick="onEntryFlowCardClick(this)" class="p-3.5 sm:p-4 rounded-2xl bg-slate-900/90 border ' + cardBorder + ' hover:border-amber-400/50 transition cursor-pointer shadow-md space-y-3">' +
              '<div class="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-slate-800/80">' +
                '<div class="flex items-center gap-2 flex-wrap">' +
                  '<span class="px-2.5 py-1 rounded-md text-xs font-black mono bg-slate-800 text-amber-300 uppercase">' + s.timeframe + '</span>' +
                  '<span class="px-2.5 py-1 rounded-md text-xs font-black mono border ' + (isB ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40') + '">' +
                    (isB ? '🟢 BUY' : '🔴 SELL') +
                  '</span>' +
                  '<span class="px-2 py-0.5 rounded text-[10px] font-black mono bg-amber-400 text-slate-950">' + s.grade + ' ' + s.probability + '%</span>' +
                  '<span class="text-xs text-slate-400 font-mono">' + dt + '</span>' +
                  '<span class="text-xs text-slate-400 hidden md:inline">• ' + (s.reason || 'Confluence Confirmed') + '</span>' +
                '</div>' +
                '<div class="flex items-center gap-2">' +
                  outBadge +
                  pnlBadge +
                  '<button data-tf="' + s.timeframe + '" data-entry="' + s.entry + '" data-sl="' + s.stopLoss + '" data-tp1="' + s.tp1 + '" data-tp2="' + s.tp2 + '" data-dir="' + s.type + '" onclick="onEntryCopyBtnClick(this, event)" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white font-bold text-xs transition">📋 Copy</button>' +
                  '<button data-tf="' + s.timeframe + '" onclick="onEntryTelegramBtnClick(this, event)" class="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 hover:border-sky-400 font-bold text-xs transition flex items-center gap-1" title="Push this setup to Telegram Channel">📢 Telegram</button>' +
                '</div>' +
              '</div>' +

              '<div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">' +
                '<div class="p-2.5 rounded-xl bg-slate-950/80 border ' + (stage1Passed ? 'border-emerald-500/30' : 'border-slate-800') + ' space-y-1">' +
                  '<div class="flex items-center justify-between text-[10px] uppercase font-extrabold">' +
                    '<span class="text-slate-400">1. SWEEP & MSS</span>' +
                    '<span class="text-emerald-400 font-bold">✓ PASS</span>' +
                  '</div>' +
                  '<p class="text-xs text-white font-semibold truncate">' + (s.reason || 'Session Liquidity Swept') + '</p>' +
                  '<p class="text-[10px] text-slate-400">Displacement Body Close Confirmed</p>' +
                '</div>' +

                '<div class="p-2.5 rounded-xl bg-slate-950/80 border border-amber-400/30 space-y-1">' +
                  '<div class="flex items-center justify-between text-[10px] uppercase font-extrabold">' +
                    '<span class="text-amber-300">2. CE 50% ENTRY</span>' +
                    '<span class="text-white font-black mono">$' + s.entry.toFixed(2) + '</span>' +
                  '</div>' +
                  '<p class="text-xs text-white font-semibold">Limit FVG Retest Order</p>' +
                  '<div class="flex items-center justify-between text-[10px] text-slate-400">' +
                    '<span>SL: $' + s.stopLoss.toFixed(2) + '</span>' +
                    '<span class="text-rose-400 font-bold">-' + slPips + ' ' + uInfo.unit + ' (0.25% Risk)</span>' +
                  '</div>' +
                '</div>' +

                '<div class="p-2.5 rounded-xl bg-slate-950/80 border ' + (stage3Passed ? 'border-emerald-500/40' : (s.outcome === 'SL_HIT' ? 'border-rose-500/20' : 'border-slate-800')) + ' space-y-1">' +
                  '<div class="flex items-center justify-between text-[10px] uppercase font-extrabold">' +
                    '<span class="text-emerald-400">3. TP1 (+2R) & BE</span>' +
                    '<span class="text-white font-black mono">$' + s.tp1.toFixed(2) + '</span>' +
                  '</div>' +
                  '<p class="text-xs ' + (stage3Passed ? 'text-emerald-300 font-bold' : 'text-slate-300') + '">' +
                    (stage3Passed ? '✓ 50% Trim & SL Moved to BE' : (s.outcome === 'ACTIVE' ? 'Target in flight' : 'Target +2R')) +
                  '</p>' +
                  '<div class="flex items-center justify-between text-[10px] text-slate-400">' +
                    '<span>Reward: +' + tp1Pips + ' ' + uInfo.unit + '</span>' +
                    '<span class="text-emerald-400 font-bold">Risk-Free Lock</span>' +
                  '</div>' +
                '</div>' +

                '<div class="p-2.5 rounded-xl bg-slate-950/80 border ' + (stage4Passed ? 'border-emerald-400/50' : (s.outcome === 'SL_HIT' ? 'border-rose-500/20' : 'border-slate-800')) + ' space-y-1">' +
                  '<div class="flex items-center justify-between text-[10px] uppercase font-extrabold">' +
                    '<span class="text-emerald-300">4. TP2 (+3R RUNNER)</span>' +
                    '<span class="text-white font-black mono">$' + s.tp2.toFixed(2) + '</span>' +
                  '</div>' +
                  '<p class="text-xs ' + (stage4Passed ? 'text-emerald-300 font-black' : (s.outcome === 'BE_EXIT' ? 'text-amber-300' : 'text-slate-300')) + '">' +
                    (stage4Passed ? '🏆 Full Target Hit (+3R)' : (s.outcome === 'BE_EXIT' ? 'Protected @ Breakeven' : 'Opposing Liquidity')) +
                  '</p>' +
                  '<div class="flex items-center justify-between text-[10px] text-slate-400">' +
                    '<span>Reward: +' + tp2Pips + ' ' + uInfo.unit + '</span>' +
                    '<span class="text-emerald-300 font-bold">+2.0R Net Gross</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +

              '<div class="pt-1.5 border-t border-slate-800/60 space-y-1">' +
                '<div class="flex items-center justify-between text-[10px] font-mono text-slate-400">' +
                  '<span>Progress: <strong id="sig-flow-progtext-' + s.timeframe + '-' + s.time + '" class="text-amber-300 font-bold">' + pct + '%</strong></span>' +
                  '<span>Entry $' + s.entry.toFixed(2) + ' ➔ TP1 $' + s.tp1.toFixed(2) + ' ➔ TP2 $' + s.tp2.toFixed(2) + '</span>' +
                '</div>' +
                '<div class="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">' +
                  '<div id="sig-flow-bar-' + s.timeframe + '-' + s.time + '" class="h-full rounded-full transition-all duration-300 ' +
                    (s.outcome === 'TP2_HIT' ? 'bg-emerald-400' : (s.outcome === 'TP1_HIT' ? 'bg-emerald-500' : (s.outcome === 'BE_EXIT' ? 'bg-amber-400' : (s.outcome === 'SL_HIT' ? 'bg-rose-500' : (isProf ? 'bg-emerald-400' : 'bg-rose-500'))))) +
                    '" style="width: ' + pct + '%"></div>' +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('');
        }
      }

      // 2. Render Compact Table View
      if (tbody) {
        if (list.length === 0) {
          tbody.innerHTML = '<tr><td colspan="12" class="py-4 text-center text-slate-500">No active signals found in current scan window</td></tr>';
        } else {
          tbody.innerHTML = list.map((s) => {
            const dt = new Date(s.time * 1000).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
            const isB = s.type === 'BUY';
            const sigCls = isB
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40';
            const outBadge = s.outcome === 'TP2_HIT'
              ? '<span class="px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-300 font-bold">🏆 1:3 RUNNER HIT</span>'
              : s.outcome === 'TP1_HIT'
              ? '<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">✅ 1:2 PARTIAL + BE</span>'
              : s.outcome === 'BE_EXIT'
              ? '<span class="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold">🛡️ BE EXIT</span>'
              : s.outcome === 'SL_HIT'
              ? '<span class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">❌ SL HIT (-1R)</span>'
              : '<span class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">⚡ ACTIVE RUNNING</span>';
            const pnlColor = s.pnlDollarsPerOz >= 0 ? 'text-emerald-400' : 'text-rose-400';
            const pnlHtml = s.outcome === 'ACTIVE'
              ? '<span class="px-2 py-0.5 rounded font-black ' + (s.pnlDollarsPerOz >= 0 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'bg-rose-500/20 text-rose-300 border border-rose-400/40') + '">' + (s.pnlDollarsPerOz >= 0 ? '+' : '') + '$' + s.pnlDollarsPerOz.toFixed(2) + ' (' + (s.pnlDollarsPerOz * 10).toFixed(0) + 'p)</span>'
              : '<span class="font-bold ' + pnlColor + '">' + (s.pnlDollarsPerOz >= 0 ? '+' : '') + '$' + s.pnlDollarsPerOz.toFixed(2) + '</span>';

            return '<tr data-tf="' + s.timeframe + '" onclick="onEntryFlowCardClick(this)" class="hover:bg-slate-900/70 cursor-pointer transition">' +
              '<td class="py-2.5 px-3 text-slate-300">' + dt + '</td>' +
              '<td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-bold uppercase">' + s.timeframe + '</span></td>' +
              '<td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded font-black ' + sigCls + '">' + s.type + '</span></td>' +
              '<td class="py-2.5 px-3"><span class="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px]">' + s.grade + '</span> <span class="text-white font-bold ml-1">' + s.probability + '%</span></td>' +
              '<td class="py-2.5 px-3 font-black text-amber-300 bg-amber-400/10 border-x border-amber-400/20">$' + s.entry.toFixed(2) + '</td>' +
              '<td class="py-2.5 px-3 text-rose-400 font-semibold">$' + s.stopLoss.toFixed(2) + '</td>' +
              '<td class="py-2.5 px-3 text-emerald-400 font-semibold">$' + s.tp1.toFixed(2) + '</td>' +
              '<td class="py-2.5 px-3 text-emerald-300 font-bold">$' + s.tp2.toFixed(2) + '</td>' +
              '<td class="py-2.5 px-3 text-slate-300 font-sans">' + (s.reason || '') + '</td>' +
              '<td class="py-2.5 px-3">' + outBadge + '</td>' +
              '<td id="sig-pnl-' + s.timeframe + '-' + s.time + '" class="py-2.5 px-3 text-right">' + pnlHtml + '</td>' +
              '<td class="py-2.5 px-3 text-center">' +
                '<div class="flex items-center justify-center gap-1">' +
                  '<button data-tf="' + s.timeframe + '" data-entry="' + s.entry + '" data-sl="' + s.stopLoss + '" data-tp1="' + s.tp1 + '" data-tp2="' + s.tp2 + '" data-dir="' + s.type + '" onclick="onEntryCopyBtnClick(this, event)" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white font-bold text-[10px] transition">Copy</button>' +
                  '<button data-tf="' + s.timeframe + '" onclick="onEntryTelegramBtnClick(this, event)" class="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 hover:border-sky-400 font-bold text-[10px] transition" title="Push to Telegram">📢</button>' +
                '</div>' +
              '</td>' +
            '</tr>';
          }).join('');
        }
      }
    }

    function onEntryFlowCardClick(el) {
      const tf = el.getAttribute('data-tf');
      if (tf) switchTimeframe(tf);
    }

    function onEntryCopyBtnClick(btn, e) {
      if (e) e.stopPropagation();
      const tf = btn.getAttribute('data-tf') || '15m';
      const entry = Number(btn.getAttribute('data-entry') || 0);
      const sl = Number(btn.getAttribute('data-sl') || 0);
      const tp1 = Number(btn.getAttribute('data-tp1') || 0);
      const tp2 = Number(btn.getAttribute('data-tp2') || 0);
      const dir = btn.getAttribute('data-dir') || 'BUY';
      copySignalOrder(tf, entry, sl, tp1, tp2, dir);
    }

    function onEntryTelegramBtnClick(btn, e) {
      if (e) e.stopPropagation();
      const tf = btn.getAttribute('data-tf') || '15m';
      broadcastTfToTelegram(tf);
    }

    let telegramConfig = {
      isConfigured: false,
      chatId: '',
      autoBroadcast: true,
      minScore: 90
    };

    function togglePasswordVisibility(id, btn) {
      const input = document.getElementById(id);
      if (!input) return;
      if (input.type === 'password') {
        input.type = 'text';
        btn.textContent = '🔒';
      } else {
        input.type = 'password';
        btn.textContent = '👁️';
      }
    }

    async function fetchTelegramStatus() {
      try {
        const res = await fetch('/api/telegram/status');
        if (!res.ok) return;
        const data = await res.json();
        telegramConfig = data;
        updateTelegramUI();
      } catch (e) {
        console.error('fetchTelegramStatus err:', e);
      }
    }

    function updateTelegramUI() {
      const dot = document.getElementById('telegramStatusDot');
      const pill = document.getElementById('tgStatusPill');
      const target = document.getElementById('tgTargetChannel');
      const chatInput = document.getElementById('tgInputChatId');
      const scoreSelect = document.getElementById('tgInputMinScore');
      const autoBox = document.getElementById('tgInputAutoBroadcast');

      if (chatInput && telegramConfig.chatId && !chatInput.value) {
        chatInput.value = telegramConfig.chatId;
      }
      if (scoreSelect && telegramConfig.minScore) {
        scoreSelect.value = String(telegramConfig.minScore);
      }
      if (autoBox && telegramConfig.autoBroadcast !== undefined) {
        autoBox.checked = Boolean(telegramConfig.autoBroadcast);
      }

      if (telegramConfig.isConfigured || telegramConfig.enabled) {
        if (dot) dot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
        if (pill) {
          pill.className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
          pill.textContent = 'ONLINE (Ready)';
        }
        if (target) {
          target.textContent = telegramConfig.chatIdMasked || telegramConfig.chatId || 'Configured';
          target.className = 'text-emerald-300 font-bold';
        }
      } else {
        if (dot) dot.className = 'w-2 h-2 rounded-full bg-amber-400';
        if (pill) {
          pill.className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-amber-500/20 text-amber-300 border border-amber-500/40';
          pill.textContent = 'NOT CONFIGURED';
        }
        if (target) {
          target.textContent = 'Not configured yet';
          target.className = 'text-amber-300 font-bold';
        }
      }
    }

    async function saveTelegramConfiguration() {
      const tokenInput = document.getElementById('tgInputBotToken');
      const chatInput = document.getElementById('tgInputChatId');
      const scoreSelect = document.getElementById('tgInputMinScore');
      const autoBox = document.getElementById('tgInputAutoBroadcast');
      const feedback = document.getElementById('tgConfigFeedback');
      const saveBtn = document.getElementById('tgSaveConfigBtn');

      const botToken = tokenInput ? tokenInput.value.trim() : '';
      const chatId = chatInput ? chatInput.value.trim() : '';
      const minScore = scoreSelect ? parseInt(scoreSelect.value, 10) : 90;
      const autoBroadcast = autoBox ? autoBox.checked : true;

      if (!botToken && !telegramConfig.isConfigured) {
        if (feedback) {
          feedback.className = 'text-[10px] mono text-rose-400';
          feedback.textContent = 'Bot Token is required';
        }
        return;
      }
      if (!chatId) {
        if (feedback) {
          feedback.className = 'text-[10px] mono text-rose-400';
          feedback.textContent = 'Channel ID is required';
        }
        return;
      }

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span>⏳ Connecting to Telegram...</span>';
      }
      if (feedback) {
        feedback.className = 'text-[10px] mono text-amber-300';
        feedback.textContent = 'Validating credentials with Telegram...';
      }

      try {
        const payload = { chatId: chatId, minScore: minScore, autoBroadcast: autoBroadcast };
        if (botToken) payload.botToken = botToken;

        const res = await fetch('/api/telegram/configure', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          if (feedback) {
            feedback.className = 'text-[10px] mono text-emerald-400 font-bold';
            feedback.textContent = 'Connected: @' + (data.botUsername || 'bot');
          }
          showToast('✅ Telegram Connected: ' + chatId);
          fetchTelegramStatus();
        } else {
          if (feedback) {
            feedback.className = 'text-[10px] mono text-rose-400';
            feedback.textContent = data.error || 'Failed to connect';
          }
          showToast('❌ Telegram: ' + (data.error || 'Error'));
        }
      } catch (err) {
        if (feedback) {
          feedback.className = 'text-[10px] mono text-rose-400';
          feedback.textContent = 'Network error: ' + err.message;
        }
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<span>💾 Save &amp; Connect Channel</span>';
        }
      }
    }

    function toggleTelegramModal(show) {
      const modal = document.getElementById('telegramModal');
      if (!modal) return;
      if (show) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        fetchTelegramStatus();
      } else {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function openTelegramModal() {
      toggleTelegramModal(true);
    }

    async function sendTelegramTestAlert() {
      const input = document.getElementById('tgCustomChatInput');
      const btn = document.getElementById('tgSendTestBtn');
      const resDiv = document.getElementById('tgTestResult');
      const customChatId = input ? input.value.trim() : '';

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>⏳ Sending...</span>';
      }
      if (resDiv) {
        resDiv.className = 'text-[11px] font-mono hidden p-2 rounded-lg';
        resDiv.textContent = '';
      }

      try {
        const res = await fetch('/api/telegram/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chatId: customChatId || undefined })
        });
        const data = await res.json();
        if (resDiv) {
          resDiv.classList.remove('hidden');
          if (data.ok || data.success) {
            resDiv.className = 'text-[11px] font-mono p-2.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
            resDiv.textContent = '✅ ' + (data.message || 'Test broadcast sent successfully to your channel!');
            fetchTelegramStatus();
          } else {
            resDiv.className = 'text-[11px] font-mono p-2.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40';
            resDiv.textContent = '❌ Failed: ' + (data.error || 'Check bot token & channel permissions');
          }
        }
      } catch (err) {
        if (resDiv) {
          resDiv.classList.remove('hidden');
          resDiv.className = 'text-[11px] font-mono p-2.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40';
          resDiv.textContent = '❌ Network Error: ' + err.message;
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>🚀 Send Test</span>';
        }
      }
    }

    async function pushRealtimeEntryAlert() {
      const btn = document.getElementById('tgPushNowBtn');
      const resDiv = document.getElementById('tgTestResult');
      const tf = currentTf || '15m';

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>⏳ Analyzing & Pushing...</span>';
      }
      if (resDiv) {
        resDiv.className = 'text-[11px] font-mono hidden p-2 rounded-lg';
        resDiv.textContent = '';
      }

      try {
        const res = await fetch('/api/telegram/push-now?tf=' + tf, { method: 'POST' });
        const data = await res.json();
        if (resDiv) {
          resDiv.classList.remove('hidden');
          if (data.success) {
            resDiv.className = 'text-[11px] font-mono p-2.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
            resDiv.textContent = '✅ Pushed ' + tf.toUpperCase() + ' ' + (data.orderType || 'ENTRY') + ' @ $' + (data.entry ? data.entry.toFixed(2) : '--') + ' to Telegram!';
            fetchTelegramStatus();
          } else {
            resDiv.className = 'text-[11px] font-mono p-2.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40';
            resDiv.textContent = '❌ Failed: ' + (data.error || 'Check bot permissions');
          }
        }
      } catch (err) {
        if (resDiv) {
          resDiv.classList.remove('hidden');
          resDiv.className = 'text-[11px] font-mono p-2.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40';
          resDiv.textContent = '❌ Network Error: ' + err.message;
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>⚡ Push Live Entry Analysis to Telegram</span>';
        }
      }
    }

    async function broadcastTfToTelegram(tf) {
      const mtf = latestMtfData || currentMtfData;
      if (!mtf || !mtf.timeframes) {
        showToast('⚠️ No active data loaded yet');
        return;
      }
      const tfData = mtf.timeframes[tf];
      if (!tfData) {
        showToast('⚠️ Timeframe ' + tf + ' not found');
        return;
      }
      const ts = tfData.tradeSetup || (currentAnalysis && currentAnalysis.tradeSetup);
      const lc = ts ? (ts.entryTiming ? ts.entryTiming.lifecycle : null) : null;
      const rawDir = lc ? lc.direction : (ts ? ts.direction : tfData.signal);
      if (!rawDir || rawDir === 'WAIT' || rawDir === 'NONE') {
        showToast('⚠️ Timeframe ' + tf + ' currently has no active signal');
        return;
      }
      const isBuy = rawDir === 'BUY' || rawDir === 'LONG';
      const entryPrice = lc ? lc.entryPrice : (ts ? ts.entry : 0);
      const stopLoss = lc ? lc.stopLoss : (ts ? ts.stopLoss : 0);
      const tp1 = lc ? lc.tp1 : (ts ? ts.tp1 : 0);
      const tp2 = lc ? lc.tp2 : (ts ? ts.tp2 : 0);

      showToast('📡 Broadcasting to Telegram...');
      try {
        const res = await fetch('/api/telegram/broadcast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            symbol: currentSymbol || 'XAUUSD',
            timeframe: tf,
            type: isBuy ? 'BUY' : 'SELL',
            grade: tfData.grade || 'A+',
            score: tfData.probability || 95,
            probability: tfData.probability || 95,
            entry: entryPrice,
            stopLoss: stopLoss,
            tp1: tp1,
            tp2: tp2,
            riskPips: (ts && ts.riskPips) || 20,
            rewardTp1Pips: (ts && ts.rewardTp1Pips) || 30,
            rewardTp2Pips: (ts && ts.rewardTp2Pips) || 50,
            reason: tfData.summaryReason || (tf.toUpperCase() + ' 4-Confluence A+ Confirmed'),
            plannedRiskUsd: (ts && ts.v3Config && ts.v3Config.plannedRiskUsd) || 25,
            positionSize: (ts && ts.v3Config && ts.v3Config.positionSize) || 0.1,
            positionUnit: (ts && ts.v3Config && ts.v3Config.positionUnit) || 'lots',
            time: Math.floor(Date.now() / 1000)
          })
        });
        const data = await res.json();
        if (data.success || data.ok) {
          showToast('📢 Broadcasted to Telegram Channel!');
        } else {
          showToast('❌ ' + (data.error || 'Failed to send to Telegram'));
          openTelegramModal();
        }
      } catch (e) {
        showToast('❌ Error: ' + e.message);
      }
    }

    function broadcastCurrentToTelegram() {
      broadcastTfToTelegram(currentTimeframe);
    }

    // Cloudflare D1 Historical Performance & Trade Log Suite
    const d1HistoryState = {
      timeframe: 'ALL',
      grade: 'ALL',
      outcome: 'ALL',
      limit: 100,
      search: '',
      data: null,
      isLoading: false
    };

    function setD1HistoryFilter(type, value) {
      if (type === 'timeframe') {
        d1HistoryState.timeframe = value;
        ['ALL', '1m', '5m', '15m', '1h', '4h', '1d'].forEach((id) => {
          const btn = document.getElementById('d1flt-tf-' + id);
          if (!btn) return;
          btn.className = id === value
            ? 'px-2.5 py-1 rounded text-xs font-black bg-amber-400 text-slate-950'
            : 'px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white';
        });
      } else if (type === 'grade') {
        d1HistoryState.grade = value;
        ['ALL', '90PLUS'].forEach((id) => {
          const btn = document.getElementById('d1flt-gr-' + id);
          if (!btn) return;
          btn.className = id === value
            ? 'px-2.5 py-1 rounded text-xs font-black bg-amber-400 text-slate-950'
            : 'px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white';
        });
      } else if (type === 'outcome') {
        d1HistoryState.outcome = value;
        ['ALL', 'WINS', 'TP2_HIT', 'TP1_HIT', 'BE_EXIT', 'SL_HIT'].forEach((id) => {
          const btn = document.getElementById('d1flt-oc-' + id);
          if (!btn) return;
          btn.className = id === value
            ? 'px-2 py-1 rounded text-xs font-black bg-amber-400 text-slate-950'
            : 'px-2 py-1 rounded text-xs font-bold text-slate-400 hover:text-white';
        });
      }
      fetchD1History(true);
    }

    function setD1HistoryLimit(val) {
      d1HistoryState.limit = parseInt(val, 10) || 100;
      fetchD1History(true);
    }

    function onD1SearchChange(query) {
      d1HistoryState.search = (query || '').toLowerCase().trim();
      if (d1HistoryState.data) {
        renderD1History(d1HistoryState.data);
      }
    }

    async function fetchD1History(force) {
      if (d1HistoryState.isLoading && !force) return;
      d1HistoryState.isLoading = true;
      const statusEl = document.getElementById('d1HistoryStatusText');
      if (statusEl) statusEl.textContent = 'Querying Cloudflare D1 Local database...';

      try {
        const params = new URLSearchParams();
        if (d1HistoryState.timeframe && d1HistoryState.timeframe !== 'ALL') {
          params.append('timeframe', d1HistoryState.timeframe);
        }
        if (d1HistoryState.outcome && d1HistoryState.outcome !== 'ALL') {
          params.append('outcome', d1HistoryState.outcome);
        }
        if (d1HistoryState.grade && d1HistoryState.grade !== 'ALL') {
          params.append('grade', d1HistoryState.grade);
        }
        params.append('limit', String(d1HistoryState.limit || 100));

        const res = await fetch('/api/history?' + params.toString());
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        d1HistoryState.data = json;
        renderD1History(json);
      } catch (err) {
        console.error('fetchD1History error:', err);
        if (statusEl) statusEl.textContent = 'Failed to load D1 history: ' + (err.message || String(err));
      } finally {
        d1HistoryState.isLoading = false;
      }
    }

    function renderD1History(result) {
      if (!result) return;
      const stats = result.stats || {};
      const winRateEl = document.getElementById('d1StatWinRate');
      const winLossEl = document.getElementById('d1StatWinLoss');
      const netPnlEl = document.getElementById('d1StatNetPnl');
      const profitFactorEl = document.getElementById('d1StatProfitFactor');
      const avgRrEl = document.getElementById('d1StatAvgRr');
      const totalTradesEl = document.getElementById('d1StatTotalTrades');
      const statusEl = document.getElementById('d1HistoryStatusText');

      if (winRateEl) winRateEl.textContent = (typeof stats.winRate === 'number' ? stats.winRate.toFixed(1) : '--') + '%';
      if (winLossEl) winLossEl.textContent = (stats.wins || 0) + ' W / ' + (stats.losses || 0) + ' L / ' + (stats.beExits || 0) + ' BE';
      if (netPnlEl) {
        const pnl = stats.totalNetPnl || 0;
        netPnlEl.className = 'text-xl font-black mono mt-1 ' + (pnl >= 0 ? 'text-emerald-400' : 'text-rose-400');
        netPnlEl.textContent = (pnl >= 0 ? '+' : '') + '$' + pnl.toFixed(2);
      }
      if (profitFactorEl) profitFactorEl.textContent = typeof stats.profitFactor === 'number' ? stats.profitFactor.toFixed(2) : '--';
      if (avgRrEl) avgRrEl.textContent = stats.avgRr || '--';
      if (totalTradesEl) totalTradesEl.textContent = (stats.totalTrades || 0).toLocaleString() + ' trades';

      const tbody = document.getElementById('journalTableBody');
      if (!tbody) return;

      let list = result.trades || [];
      if (d1HistoryState.search) {
        const q = d1HistoryState.search;
        list = list.filter((t) => {
          return (t.reason && t.reason.toLowerCase().includes(q))
            || (t.timeframe && t.timeframe.toLowerCase().includes(q))
            || (t.direction && t.direction.toLowerCase().includes(q))
            || (t.dateIso && t.dateIso.toLowerCase().includes(q))
            || String(t.entryPrice).includes(q)
            || String(t.tradeNumber).includes(q);
        });
      }

      if (statusEl) {
        statusEl.textContent = 'Displaying ' + list.length + ' of ' + (stats.totalTrades || list.length) + ' trades (Filter: ' + d1HistoryState.timeframe + ' / ' + d1HistoryState.outcome + ')';
      }

      if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="13" class="py-6 text-center text-slate-500 font-sans">No historical trades found matching filter criteria</td></tr>';
        return;
      }

      tbody.innerHTML = list.map((t) => {
        const dt = t.dateIso ? new Date(t.dateIso).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : (new Date(t.time * 1000).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }));
        const isB = t.direction === 'BUY';
        const dirCls = isB ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold';
        const outStr = String(t.outcome || '').toUpperCase();
        const outBadge = outStr.includes('TP2')
          ? '<span class="px-2 py-0.5 rounded font-black text-[11px] bg-emerald-500/25 text-emerald-300 border border-emerald-500/40">🏆 TP2 (1:3)</span>'
          : outStr.includes('TP1')
          ? '<span class="px-2 py-0.5 rounded font-black text-[11px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">✅ TP1 (1:2)</span>'
          : outStr.includes('BE')
          ? '<span class="px-2 py-0.5 rounded font-black text-[11px] bg-amber-500/15 text-amber-300 border border-amber-500/30">🛡️ BE EXIT</span>'
          : outStr.includes('SL')
          ? '<span class="px-2 py-0.5 rounded font-black text-[11px] bg-rose-500/20 text-rose-300 border border-rose-500/40">❌ SL HIT (-1R)</span>'
          : '<span class="px-2 py-0.5 rounded font-bold text-[11px] bg-sky-500/20 text-sky-300">' + outStr + '</span>';

        const pnl = Number(t.pnlDollars || 0);
        const pnlCls = pnl >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold';

        return \`
          <tr class="hover:bg-slate-900/60 transition">
            <td class="py-2.5 px-3 text-slate-500 font-bold">\${t.tradeNumber}</td>
            <td class="py-2.5 px-3 text-slate-300">\${dt}</td>
            <td class="py-2.5 px-3"><span class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-bold uppercase text-[11px]">\${t.timeframe}</span></td>
            <td class="py-2.5 px-3 \${dirCls}">\${t.direction}</td>
            <td class="py-2.5 px-3"><span class="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px]">\${t.grade || 'A'}</span> <span class="font-bold text-white ml-1">\${t.score}%</span></td>
            <td class="py-2.5 px-3 font-black text-amber-300 bg-amber-400/10 border-x border-amber-400/20">$\${Number(t.entryPrice).toFixed(2)}</td>
            <td class="py-2.5 px-3 text-rose-400">$\${Number(t.stopLoss).toFixed(2)}</td>
            <td class="py-2.5 px-3 text-emerald-400">$\${Number(t.tp1).toFixed(2)}</td>
            <td class="py-2.5 px-3 text-emerald-300 font-bold">$\${Number(t.tp2).toFixed(2)}</td>
            <td class="py-2.5 px-3">\${outBadge}</td>
            <td class="py-2.5 px-3 font-black mono text-white">\${t.achievedRr || '--'}</td>
            <td class="py-2.5 px-3 text-right \${pnlCls}">\${pnl >= 0 ? '+' : ''}$\${pnl.toFixed(2)}</td>
            <td class="py-2.5 px-3 text-slate-300 font-sans truncate max-w-[200px]" title="\${t.reason || ''}">\${t.reason || '--'}</td>
          </tr>
        \`;
      }).join('');
    }

    function exportHistoryCsv() {
      if (!d1HistoryState.data || !d1HistoryState.data.trades || d1HistoryState.data.trades.length === 0) {
        showToast('No trade records to export');
        return;
      }
      const headers = ['Trade_Num', 'Timestamp', 'Date_UTC', 'Timeframe', 'Direction', 'Score', 'Grade', 'Entry_Price', 'Stop_Loss', 'TP1', 'TP2', 'Outcome', 'Achieved_RR', 'Net_PnL_USD', 'Net_Pips', 'Reason'];
      const rows = d1HistoryState.data.trades.map((t) => [
        t.tradeNumber,
        t.time,
        '"' + (t.dateIso || '') + '"',
        t.timeframe,
        t.direction,
        t.score,
        t.grade,
        Number(t.entryPrice).toFixed(2),
        Number(t.stopLoss).toFixed(2),
        Number(t.tp1).toFixed(2),
        Number(t.tp2).toFixed(2),
        t.outcome,
        '"' + (t.achievedRr || '') + '"',
        Number(t.pnlDollars || 0).toFixed(2),
        t.pips || 0,
        '"' + (t.reason || '').replace(/"/g, '""') + '"'
      ].join(','));
      const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent([headers.join(','), ...rows].join('\\n'));
      const link = document.createElement('a');
      link.setAttribute('href', csvContent);
      link.setAttribute('download', 'indecator_d1_history_' + currentSymbol + '_' + new Date().toISOString().slice(0, 10) + '.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('📥 Exported ' + rows.length + ' D1 Trades to CSV');
    }

    function copyHistorySummary() {
      if (!d1HistoryState.data || !d1HistoryState.data.stats) {
        showToast('No statistics loaded yet');
        return;
      }
      const s = d1HistoryState.data.stats;
      const text = '📊 INDECATOR D1 PERFORMANCE JOURNAL [' + currentSymbol + ']\\n'
        + 'Total Stored in D1: ' + s.totalTrades + ' trades\\n'
        + 'Win Rate: ' + s.winRate.toFixed(1) + '% (' + s.wins + 'W / ' + s.losses + 'L / ' + s.beExits + 'BE)\\n'
        + 'Profit Factor: ' + s.profitFactor.toFixed(2) + '\\n'
        + 'Average R:R: ' + s.avgRr + '\\n'
        + 'Total Net P&L: ' + (s.totalNetPnl >= 0 ? '+' : '') + '$' + s.totalNetPnl.toFixed(2) + '\\n'
        + 'Filter: Timeframe=' + d1HistoryState.timeframe + ' | Outcome=' + d1HistoryState.outcome + ' | Grade=' + d1HistoryState.grade;
      navigator.clipboard.writeText(text);
      showToast('📋 Copied D1 Performance Summary');
    }

    function renderJournalTable(journalEntries) {
      if (!d1HistoryState.data) {
        fetchD1History();
      }
    }

    function copyTfOrder(tf) {
      if (!latestMtfData || !latestMtfData.timeframes[tf]) return;
      const uInfo = getAssetUnitInfo();
      const r = latestMtfData.timeframes[tf];
      const et = r.entryTiming;
      const lc = et.lifecycle;
      if (r.direction === 'NONE' || !lc.entryPrice || (r.standAside && !r.standAside.canTrade)) {
        showToast('⏳ Stand Aside (' + (r.standAside?.label || 'NO TRADE') + '): No qualified entry on ' + tf.toUpperCase());
        return;
      }
      const text = (currentSymbol === 'XAUUSD' ? '🪙' : '⚡') + ' ' + uInfo.label + ' [' + tf.toUpperCase() + '] — 4-CONFLUENCE V3.0 (Grade ' + r.grade + ' • ' + r.probability + '%)\\n'
        + '📊 Structure: ' + (r.ictStructure ? r.ictStructure.marketStructure : 'N/A') + ' | ' + lc.statusBadge + '\\n'
        + '📍 Entry (CE 50% FVG): $' + lc.entryPrice.toFixed(2) + ' (' + et.recommendedOrderType + ')\\n'
        + '🛑 Hard Structural SL (+0.2x ATR): $' + lc.stopLoss.toFixed(2) + ' (-' + et.riskPips.toFixed(0) + ' ' + uInfo.unit + ')\\n'
        + '🎯 TP 1 (1:2 RR • Take 50% + Move SL→BE): $' + lc.tp1.toFixed(2) + ' (+' + et.rewardTp1Pips.toFixed(0) + ' ' + uInfo.unit + ')\\n'
        + '🏆 TP 2 (1:3 RR • Runner): $' + lc.tp2.toFixed(2) + ' (+' + et.rewardTp2Pips.toFixed(0) + ' ' + uInfo.unit + ')';
      navigator.clipboard.writeText(text);
      showToast('Copied ' + uInfo.label + ' ' + tf.toUpperCase() + ' Setup!');
    }

    function filterSignalList(tf) {
      signalListFilter = tf;
      ['90PLUS', 'ALL', '1m', '5m', '15m', '1h', '4h', '1d'].forEach((id) => {
        const btn = document.getElementById('flt-' + id);
        if (!btn) return;
        btn.className = id === tf
          ? 'px-2.5 py-1 rounded text-xs font-black bg-amber-400 text-slate-950 shadow-sm'
          : 'px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white';
      });
      if (latestMtfData) renderAllHighProbSignalsTable(latestMtfData.allHighProbSignals || []);
    }

    function switchTimeframe(tf) {
      currentTf = tf;
      lastCandleBar = null;
      selectedRRSetup = null;
      ['1m', '5m', '15m', '1h', '4h', '1d'].forEach((id) => {
        const btn = document.getElementById('tf-' + id);
        if (btn) {
          btn.className = id === tf
            ? 'px-2.5 py-1.5 rounded-md text-xs font-bold transition-all bg-amber-400 text-slate-950'
            : 'px-2.5 py-1.5 rounded-md text-xs font-bold transition-all text-slate-400 hover:text-white';
        }
        const chartBtn = document.getElementById('chart-tf-' + id);
        if (chartBtn) {
          chartBtn.className = id === tf
            ? 'px-1.5 py-0.5 rounded font-black bg-amber-400 text-slate-950 transition'
            : 'px-1.5 py-0.5 rounded font-bold text-slate-400 hover:text-white transition';
        }
      });
      loadSignalData();
    }

    function toggleVolume() {
      showVolume = !showVolume;
      const btn = document.getElementById('toggleVolumeBtn');
      if (btn) {
        btn.textContent = '📊 Vol: ' + (showVolume ? 'ON' : 'OFF');
        btn.className = showVolume
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/40 transition hover:bg-teal-500/30'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700';
      }
      if (volumeSeries) {
        volumeSeries.setData(showVolume ? lastKnownVolumeData : []);
      }
      showToast('📊 Volume Histogram: ' + (showVolume ? 'ON' : 'OFF'));
    }

    function toggleFvgZones() {
      showFvgZones = !showFvgZones;
      const btn = document.getElementById('toggleFvgBtn');
      if (btn) {
        btn.textContent = '📦 FVG: ' + (showFvgZones ? 'ON' : 'OFF');
        btn.className = showFvgZones
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 transition hover:bg-emerald-500/30'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700';
      }
      scheduleRRBoxOverlay();
      showToast('📦 FVG Shaded Zones: ' + (showFvgZones ? 'ON' : 'OFF'));
    }

    function toggleObZones() {
      showObZones = !showObZones;
      const btn = document.getElementById('toggleObBtn');
      if (btn) {
        btn.textContent = '🧱 OB: ' + (showObZones ? 'ON' : 'OFF');
        btn.className = showObZones
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 transition hover:bg-purple-500/30'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700';
      }
      scheduleRRBoxOverlay();
      showToast('🧱 Order Block Zones: ' + (showObZones ? 'ON' : 'OFF'));
    }

    function toggleHeatmap() {
      showHeatmap = !showHeatmap;
      const btn = document.getElementById('toggleHeatmapBtn');
      if (btn) {
        btn.textContent = '🔥 Heatmap: ' + (showHeatmap ? 'ON' : 'OFF');
        btn.className = showHeatmap
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 transition hover:bg-amber-500/30 shrink-0 whitespace-nowrap'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap';
      }
      scheduleRRBoxOverlay();
      showToast('🔥 Liquidity Heatmap & Volume Profile: ' + (showHeatmap ? 'ON' : 'OFF'));
    }

    function togglePremiumDiscount() {
      showPremiumDiscount = !showPremiumDiscount;
      const btn = document.getElementById('togglePdBtn');
      if (btn) {
        btn.textContent = '⚖️ P/D Zone: ' + (showPremiumDiscount ? 'ON' : 'OFF');
        btn.className = showPremiumDiscount
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 transition hover:bg-rose-500/30 shrink-0 whitespace-nowrap'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700 shrink-0 whitespace-nowrap';
      }
      scheduleRRBoxOverlay();
      showToast('⚖️ Premium & Discount Zones: ' + (showPremiumDiscount ? 'ON' : 'OFF'));
    }

    function toggleEmaLines() {
      showEmaLines = !showEmaLines;
      const btn = document.getElementById('toggleEmaBtn');
      if (btn) {
        btn.textContent = '📈 EMA: ' + (showEmaLines ? 'ON' : 'OFF');
        btn.className = showEmaLines
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 transition hover:bg-sky-500/30'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700';
      }
      if (currentAnalysis && currentAnalysis.series) {
        if (showEmaLines) {
          const ema50 = [], ema200 = [];
          currentAnalysis.series.forEach(pt => {
            if (pt.ema50 !== null) ema50.push({ time: pt.time, value: pt.ema50 });
            if (pt.ema200 !== null) ema200.push({ time: pt.time, value: pt.ema200 });
          });
          if (ema50Series) ema50Series.setData(ema50);
          if (ema200Series) ema200Series.setData(ema200);
        } else {
          if (ema50Series) ema50Series.setData([]);
          if (ema200Series) ema200Series.setData([]);
        }
      }
      showToast('📈 50/200 EMA Lines: ' + (showEmaLines ? 'ON' : 'OFF'));
    }

    function toggleSessions() {
      showSessions = !showSessions;
      const btn = document.getElementById('toggleSessionsBtn');
      if (btn) {
        btn.textContent = '🌏 Sessions: ' + (showSessions ? 'ON' : 'OFF');
        btn.className = showSessions
          ? 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 transition hover:bg-amber-500/30'
          : 'px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 transition hover:bg-slate-700';
      }
      scheduleRRBoxOverlay();
      showToast('🌏 Asian / Killzone Sessions: ' + (showSessions ? 'ON' : 'OFF'));
    }

    function zoomChartDays(days) {
      if (!priceChart) return;
      const now = Math.floor(Date.now() / 1000);
      const from = now - days * 86400;
      priceChart.timeScale().setVisibleRange({ from, to: now + 1800 });
      scheduleRRBoxOverlay();
      showToast('🔍 Zoomed: ' + days + ' Day' + (days > 1 ? 's' : ''));
    }

    function startCandleCountdownTimer() {
      if (countdownInterval) clearInterval(countdownInterval);
      function updateTimer() {
        const el = document.getElementById('countdownTimerText');
        if (!el) return;
        const stepSec = currentTf === '1m' ? 60 : currentTf === '5m' ? 300 : currentTf === '15m' ? 900 : currentTf === '1h' ? 3600 : currentTf === '4h' ? 14400 : 86400;
        const nowSec = Math.floor(Date.now() / 1000);
        const secLeft = Math.max(0, stepSec - (nowSec % stepSec));
        const h = Math.floor(secLeft / 3600);
        const m = Math.floor((secLeft % 3600) / 60);
        const s = secLeft % 60;
        const timeStr = h > 0
          ? String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0')
          : String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
        el.textContent = '⏳ ' + currentTf.toUpperCase() + ': ' + timeStr;
      }
      updateTimer();
      countdownInterval = setInterval(updateTimer, 1000);
    }

    function togglePriceLines() {
      showPriceLines = !showPriceLines;
      syncChartToolbarButtons();
      if (currentAnalysis) drawSetupPriceLines(currentAnalysis.tradeSetup, currentAnalysis.liquidityLevels);
    }

    function resetChartZoom() {
      if (!priceChart) return;
      const totalBars = (currentAnalysis && currentAnalysis.series) ? currentAnalysis.series.length : 0;
      if (chartStyle === 'clean-white' && totalBars > 20) {
        const isMobZoom = window.innerWidth < 640;
        const showBars = Math.min(totalBars, isMobZoom ? 46 : 95);
        priceChart.timeScale().setVisibleLogicalRange({
          from: Math.max(0, totalBars - showBars),
          to: totalBars + (isMobZoom ? 16 : 32),
        });
      } else {
        priceChart.timeScale().fitContent();
      }
      scheduleRRBoxOverlay();
    }

    function showToast(msg) {
      const t = document.getElementById('copyToast');
      t.textContent = msg;
      t.classList.remove('hidden');
      setTimeout(() => t.classList.add('hidden'), 2000);
    }

    function copyValue(elId) {
      const txt = document.getElementById(elId).textContent.replace('$', '').trim();
      navigator.clipboard.writeText(txt);
      showToast('Copied: ' + txt);
    }

    function copyTradeSignal() {
      if (!currentAnalysis) return;
      copyTfOrder(currentAnalysis.timeframe);
    }

    function copyFastOrder() {
      if (!currentAnalysis || !currentAnalysis.tradeSetup) return;
      const ts = currentAnalysis.tradeSetup;
      const sa = currentAnalysis.standAside;
      if (ts.direction === 'NONE' || !ts.lockedZone || (sa && !sa.canTrade)) {
        showToast('⏳ Stand Aside (' + (sa?.label || 'NO TRADE') + '): No qualified setup to copy');
        return;
      }
      const uInfo = getAssetUnitInfo();
      const et = ts.entryTiming;
      const lc = et.lifecycle;
      const orderType = lc.direction === 'BUY'
        ? (lc.isActivated ? 'BUY' : 'BUY LIMIT')
        : (lc.isActivated ? 'SELL' : 'SELL LIMIT');
      const text = currentSymbol + ' ' + orderType + ' ' + lc.entryPrice.toFixed(2) + ' SL ' + lc.stopLoss.toFixed(2) + ' TP1 ' + lc.tp1.toFixed(2) + ' TP2 ' + lc.tp2.toFixed(2);
      navigator.clipboard.writeText(text);
      playChime('chime');
      showToast('⚡ Copied Fast Order: ' + orderType + ' @ $' + lc.entryPrice.toFixed(2));
    }

    // Audio Chime Synthesizer via Native Web Audio API
    let audioContext = null;
    let soundEnabled = true;
    try {
      const s = localStorage.getItem('indecator_sound');
      if (s !== null) soundEnabled = s === 'true';
    } catch {}

    function initAudioContext() {
      if (!audioContext && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioContext = new AudioCtx();
      }
      if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
      }
    }

    function toggleAudio() {
      soundEnabled = !soundEnabled;
      try { localStorage.setItem('indecator_sound', soundEnabled); } catch {}
      updateAudioButton();
      if (soundEnabled) {
        initAudioContext();
        playChime('chime');
        showToast('🔊 Audio Alerts Enabled');
      } else {
        showToast('🔇 Audio Alerts Muted');
      }
    }

    function updateAudioButton() {
      const btn = document.getElementById('soundToggleBtn');
      const icon = document.getElementById('soundIcon');
      const iconMob = document.getElementById('soundIconMob');
      const lbl = document.getElementById('soundLabel');
      if (soundEnabled) {
        if (btn) btn.className = 'px-2 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-extrabold mono bg-amber-400/20 text-amber-300 border border-amber-400/40 hover:bg-amber-400/30 transition flex items-center gap-1';
        if (icon) icon.textContent = '🔊';
        if (iconMob) iconMob.textContent = '🔊';
        if (lbl) lbl.textContent = 'Sound ON';
      } else {
        if (btn) btn.className = 'px-2 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-extrabold mono bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-300 transition flex items-center gap-1';
        if (icon) icon.textContent = '🔇';
        if (iconMob) iconMob.textContent = '🔇';
        if (lbl) lbl.textContent = 'Muted';
      }
    }

    function playChime(type) {
      if (!soundEnabled) return;
      try {
        initAudioContext();
        if (!audioContext) return;
        const now = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);

        if (type === 'tp') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.1);
          osc.frequency.setValueAtTime(783.99, now + 0.2);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          osc.start(now);
          osc.stop(now + 0.45);
        } else if (type === 'sl') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
        } else {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.setValueAtTime(1318.51, now + 0.08);
          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.28);
        }
      } catch {}
    }

    function toggleHotkeysModal(show) {
      const modal = document.getElementById('hotkeysModal');
      if (!modal) return;
      if (show === undefined) {
        modal.classList.toggle('hidden');
      } else if (show) {
        modal.classList.remove('hidden');
      } else {
        modal.classList.add('hidden');
      }
    }

    async function fetchMt5Status() {
      try {
        const res = await fetch('/api/mt5/status');
        if (!res.ok) return;
        const st = await res.json();

        const dotDesktop = document.getElementById('mt5StatusDot');
        const dotMob = document.getElementById('mt5StatusDotMob');
        const headerLabel = document.getElementById('mt5HeaderLabel');
        const modalBadge = document.getElementById('mt5ModalStatusBadge');
        const diagBroker = document.getElementById('mt5DiagBroker');
        const diagAccount = document.getElementById('mt5DiagAccount');
        const diagLatency = document.getElementById('mt5DiagLatency');
        const diagUpdates = document.getElementById('mt5DiagUpdates');

        if (st.connected) {
          if (dotDesktop) dotDesktop.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
          if (dotMob) dotMob.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
          if (headerLabel) headerLabel.textContent = (st.broker ? st.broker.slice(0, 10) : 'MT5') + ' (' + (st.latencyMs != null ? st.latencyMs + 'ms' : 'LIVE') + ')';
          if (modalBadge) {
            modalBadge.textContent = 'CONNECTED • ' + (st.latencyMs != null ? st.latencyMs + 'ms' : 'REALTIME');
            modalBadge.className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
          }
          if (diagBroker) diagBroker.textContent = st.broker || 'MT5 Terminal';
          if (diagAccount) diagAccount.textContent = st.account ? '#' + st.account : 'Live Account';
          if (diagLatency) diagLatency.textContent = (st.latencyMs != null ? st.latencyMs : '<1') + ' ms';
          if (diagUpdates) diagUpdates.textContent = String(st.feedCount || 0);
        } else {
          if (dotDesktop) dotDesktop.className = 'w-2 h-2 rounded-full bg-slate-600';
          if (dotMob) dotMob.className = 'w-2 h-2 rounded-full bg-slate-600';
          if (headerLabel) headerLabel.textContent = 'MT5 Offline';
          if (modalBadge) {
            modalBadge.textContent = 'AWAITING FEED';
            modalBadge.className = 'px-2 py-0.5 rounded text-[10px] font-black mono bg-slate-800 text-slate-400 border border-slate-700';
          }
          if (diagBroker) diagBroker.textContent = '--';
          if (diagAccount) diagAccount.textContent = '--';
          if (diagLatency) diagLatency.textContent = '-- ms';
          if (diagUpdates) diagUpdates.textContent = String(st.feedCount || 0);
        }
      } catch (e) {
        console.error('fetchMt5Status err:', e);
      }
    }

    function toggleMt5Modal(show) {
      const modal = document.getElementById('mt5Modal');
      if (!modal) return;
      if (show === undefined) {
        modal.classList.toggle('hidden');
        if (!modal.classList.contains('hidden')) {
          modal.classList.add('flex');
          fetchMt5Status();
        } else {
          modal.classList.remove('flex');
        }
      } else if (show) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        fetchMt5Status();
      } else {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function openMt5Modal() {
      toggleMt5Modal(true);
    }

    async function testMt5Ping() {
      try {
        const price = (currentAnalysis && currentAnalysis.currentPrice) ? currentAnalysis.currentPrice : 2650.0;
        const testPayload = {
          symbol: currentSymbol || 'XAUUSD',
          broker: 'MetaQuotes-Demo',
          account: 8829103,
          bid: price,
          ask: price + 0.25,
          timestamp: Date.now()
        };
        const res = await fetch('/api/mt5/feed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(testPayload)
        });
        const out = await res.json();
        if (out.ok) {
          showToast('⚡ MT5 Ping Received! Feed status updated.');
          fetchMt5Status();
          loadSignalData();
        } else {
          showToast('⚠️ Ping rejected: ' + (out.error || 'Unknown'));
        }
      } catch (err) {
        showToast('❌ Failed to ping MT5 feed: ' + err.message);
      }
    }

    // Keyboard Shortcuts Listener for Pro Traders
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const key = e.key.toUpperCase();
      if (['1', '2', '3', '4', '5'].includes(key)) {
        const tfMap = { '1': '1m', '2': '5m', '3': '15m', '4': '1h', '5': '4h', '6': '1d' };
        if (tfMap[key]) {
          e.preventDefault();
          switchTimeframe(tfMap[key]);
          showToast('⏱️ Timeframe: ' + tfMap[key].toUpperCase());
        }
      } else if (key === 'C') {
        e.preventDefault();
        copyTradeSignal();
      } else if (key === 'F') {
        e.preventDefault();
        resetChartZoom();
        showToast('🔍 Chart Zoom Reset');
      } else if (key === 'L') {
        e.preventDefault();
        togglePriceLines();
      } else if (key === 'T') {
        e.preventDefault();
        const modes = ['activated', 'entrytable', 'ict', 'snr', 'tbs', 'silverbullet', 'smc', 'orderflow', 'heatmap', 'priceaction', 'journal'];
        const nextIdx = (modes.indexOf(mtfViewMode) + 1) % modes.length;
        setMtfView(modes[nextIdx]);
        showToast('📑 Tab: ' + modes[nextIdx].toUpperCase());
      } else if (key === 'M') {
        e.preventDefault();
        toggleAudio();
      } else if (key === 'R') {
        e.preventDefault();
        fetchSignalRadar();
        showToast('🎯 Radar Rescanned');
      } else if (key === '?' || (e.shiftKey && key === '/')) {
        e.preventDefault();
        toggleHotkeysModal();
      } else if (key === 'ESCAPE') {
        if (isChartFocusMode) {
          applyChartFocusModeState(false, false);
        }
        toggleHotkeysModal(false);
        toggleTelegramModal(false);
        toggleMt5Modal(false);
      }
    });

    function startApp() {
      try { updateAudioButton(); } catch (e) { console.error('updateAudioButton err:', e); }
      try { fetchTelegramStatus(); } catch (e) { console.error('fetchTelegramStatus err:', e); }
      try { fetchMt5Status(); } catch (e) { console.error('fetchMt5Status err:', e); }
      try { setMtfView(mtfViewMode); } catch (e) { console.error('setMtfView err:', e); }
      try { setEntryListViewMode(entryListViewMode); } catch (e) { console.error('setEntryListViewMode err:', e); }
      try { updateSymbolButtons(); } catch (e) { console.error('updateSymbolButtons err:', e); }
      try { initCharts(); } catch (e) { console.error('initCharts err:', e); }
      try { connectRealtimeTickStream(); } catch (e) { console.error('stream err:', e); }
      try { fetchD1History(); } catch (e) { console.error('fetchD1History err:', e); }
      loadSignalData();
      setInterval(loadSignalData, 2000);
      setInterval(fetchMt5Status, 3000);
      setInterval(() => {
        if (mtfViewMode === 'journal') fetchD1History();
      }, 10000);
    }

    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', startApp);
    } else {
      startApp();
    }
  </script>
</body>
</html>`;
