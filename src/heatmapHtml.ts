export function renderHeatmapHtml(): string {
  return `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>🔥 Institutional Liquidity Heatmap — XAU/USD Terminal</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { background: #020617; color: #e2e8f0; font-family: Inter, system-ui, -apple-system, sans-serif; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .panel { background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(51, 65, 85, 0.7); }
  </style>
</head>
<body class="min-h-screen flex flex-col">
  <!-- Top Bar -->
  <header class="sticky top-0 z-30 bg-slate-950/95 backdrop-blur border-b border-slate-800 px-3 sm:px-5 py-2.5">
    <div class="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
      <div class="flex items-center gap-2.5">
        <a href="/" class="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition">← Main Chart</a>
        <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-xs mono">🔥 LIQUIDITY HEATMAP</span>
        <span id="hmLivePrice" class="mono text-base sm:text-lg font-black text-white">$----.--</span>
        <span id="hmSyncDot" class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span id="hmLastUpdate" class="text-[11px] mono text-slate-400 hidden sm:inline">Syncing...</span>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <div id="hmSymPills" class="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] mono">
          <button onclick="setSym('XAUUSD')" data-sym="XAUUSD" class="px-2.5 py-1 rounded font-black bg-amber-400 text-slate-950">XAUUSD</button>
          <button onclick="setSym('BTCUSD')" data-sym="BTCUSD" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white">BTCUSD</button>
          <button onclick="setSym('ETHUSD')" data-sym="ETHUSD" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white">ETHUSD</button>
        </div>
        <div id="hmTfPills" class="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] mono">
          <button onclick="setTf('1m')" data-tf="1m" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white">1M</button>
          <button onclick="setTf('5m')" data-tf="5m" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white">5M</button>
          <button onclick="setTf('15m')" data-tf="15m" class="px-2 py-1 rounded font-black bg-amber-400 text-slate-950">15M</button>
          <button onclick="setTf('1h')" data-tf="1h" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white">1H</button>
          <button onclick="setTf('4h')" data-tf="4h" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white">4H</button>
          <button onclick="setTf('1d')" data-tf="1d" class="px-2 py-1 rounded font-bold text-slate-400 hover:text-white">1D</button>
        </div>
      </div>
    </div>
  </header>

  <main class="max-w-[1600px] w-full mx-auto px-3 sm:px-5 py-4 space-y-4 flex-1">
    <!-- Top 3 Institutional Summary Cards -->
    <section id="hmSummaryCards" class="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <div class="panel rounded-xl p-4 mono text-xs text-slate-400">Loading live Heatmap &amp; Prediction...</div>
    </section>

    <!-- Main 2-Column Layout: 30-Level Thermal Ladder + 6-TF Comparison Matrix -->
    <section class="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <!-- Left: 30-Level Thermal Liquidity & Buy/Sell Volume Depth Ladder -->
      <div class="xl:col-span-7 panel rounded-xl p-3.5 space-y-2.5">
        <div class="flex items-center justify-between gap-2 flex-wrap border-b border-slate-800 pb-2">
          <div>
            <h2 class="text-xs sm:text-sm font-black text-amber-300 uppercase mono">🌡️ 30-Level Thermal Liquidity &amp; Buy/Sell Volume Ladder</h2>
            <p class="text-[11px] text-slate-400 mono">High → Low Price · Emerald = Buy Vol · Rose = Sell Vol · Gold = POC</p>
          </div>
          <span id="hmLadderMeta" class="text-[11px] mono text-slate-300 font-bold">--</span>
        </div>
        <div id="hmDepthLadder" class="space-y-1 max-h-[680px] overflow-y-auto pr-1 mono text-[11px]">
          <div class="text-slate-400 py-4">Loading 30-level depth ladder...</div>
        </div>
      </div>

      <!-- Right: All 6 Timeframes Heatmap, Volume & Prediction Matrix -->
      <div class="xl:col-span-5 panel rounded-xl p-3.5 space-y-2.5">
        <div class="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div>
            <h2 class="text-xs sm:text-sm font-black text-white uppercase mono">🌐 6-Timeframe Heatmap &amp; Prediction Matrix</h2>
            <p class="text-[11px] text-slate-400 mono">Click any timeframe to inspect its 30-level thermal ladder</p>
          </div>
        </div>
        <div id="hmMtfMatrix" class="space-y-2.5">
          <div class="text-xs text-slate-400 mono py-4">Loading 6-TF matrix...</div>
        </div>
      </div>
    </section>
  </main>

  <script>
    const params = new URLSearchParams(window.location.search);
    let currentSymbol = (params.get('symbol') || 'XAUUSD').toUpperCase();
    let currentTf = (params.get('tf') || '15m').toLowerCase();
    let lastMtf = null;

    function updatePills() {
      document.querySelectorAll('#hmSymPills [data-sym]').forEach((b) => {
        const act = b.getAttribute('data-sym') === currentSymbol;
        b.className = act
          ? 'px-2.5 py-1 rounded font-black bg-amber-400 text-slate-950'
          : 'px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white';
      });
      document.querySelectorAll('#hmTfPills [data-tf]').forEach((b) => {
        const act = b.getAttribute('data-tf') === currentTf;
        b.className = act
          ? 'px-2 py-1 rounded font-black bg-amber-400 text-slate-950'
          : 'px-2 py-1 rounded font-bold text-slate-400 hover:text-white';
      });
    }

    function setSym(sym) {
      currentSymbol = sym;
      updatePills();
      fetchHeatmapData();
    }

    function setTf(tf) {
      currentTf = tf;
      updatePills();
      if (lastMtf) renderAll(lastMtf);
      else fetchHeatmapData();
    }

    function renderAll(mtf) {
      if (!mtf || !mtf.timeframes) return;
      const order = ['1m', '5m', '15m', '1h', '4h', '1d'];
      const activeData = mtf.timeframes[currentTf] || mtf.timeframes['15m'];
      if (!activeData || !activeData.volumeHeatmap) return;
      const hm = activeData.volumeHeatmap;
      const livePx = Number(activeData.price || 0);

      document.getElementById('hmLivePrice').textContent = currentSymbol + ' $' + livePx.toFixed(2);
      document.getElementById('hmLastUpdate').textContent = 'Updated ' + new Date().toLocaleTimeString();

      // 1. Summary Cards
      const pred = hm.prediction || { bias: 'RANGE_CHOP', confidencePct: 50, targetPrice: hm.pocPrice || 0, targetLabel: 'POC', invalidationPrice: hm.valPrice || 0, headline: 'Range', detail: '' };
      const isBull = pred.bias === 'BULLISH';
      const isBear = pred.bias === 'BEARISH';
      const predBorder = isBull ? 'border-emerald-500/50 bg-emerald-950/25' : isBear ? 'border-rose-500/50 bg-rose-950/25' : 'border-amber-500/40 bg-amber-950/20';
      const predBadge = isBull ? 'bg-emerald-400 text-slate-950' : isBear ? 'bg-rose-500 text-white' : 'bg-amber-400 text-slate-950';
      const bPct = typeof hm.buyerPressurePct === 'number' ? hm.buyerPressurePct : 50;
      const sPct = typeof hm.sellerPressurePct === 'number' ? hm.sellerPressurePct : (100 - bPct);
      const rBuy = Number(hm.recentBuyVolume || 0);
      const rSell = Number(hm.recentSellVolume || 0);
      const rNet = Number(hm.recentNetDeltaVolume || (rBuy - rSell));
      const sw = hm.nearestSellWall;
      const bw = hm.nearestBuyWall;

      document.getElementById('hmSummaryCards').innerHTML = \`
        <div class="rounded-xl border p-3.5 space-y-2 mono \${predBorder}">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-black uppercase text-violet-300">🔮 NEXT-MOVE PREDICTION (\${currentTf.toUpperCase()})</span>
            <span class="px-2 py-0.5 rounded text-[11px] font-black \${predBadge}">\${pred.confidencePct}% CONF</span>
          </div>
          <div class="text-base font-black text-white">\${isBull ? '🟢 ' : isBear ? '🔴 ' : '⚖️ '}\${pred.headline}</div>
          <div class="text-xs text-slate-300 leading-relaxed">\${pred.detail}</div>
          <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
            <div><span class="text-slate-400 block">TARGET MAGNET</span><span class="text-amber-300 font-black">$\${Number(pred.targetPrice || 0).toFixed(2)} (\${pred.targetLabel})</span></div>
            <div><span class="text-slate-400 block">INVALIDATION</span><span class="text-rose-300 font-bold">$\${Number(pred.invalidationPrice || 0).toFixed(2)}</span></div>
          </div>
        </div>

        <div class="panel rounded-xl p-3.5 space-y-2 mono">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-black uppercase text-sky-300">⚖️ BUYER vs SELLER VOLUME</span>
            <span class="px-2 py-0.5 rounded text-[10px] font-black \${hm.dominantSide === 'BUYERS' ? 'bg-emerald-500/20 text-emerald-300' : hm.dominantSide === 'SELLERS' ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-300'}">\${hm.dominantSide || 'BALANCED'}</span>
          </div>
          <div class="flex items-center gap-2 text-xs">
            <span class="text-emerald-400 font-black">🟢 \${bPct}%</span>
            <div class="flex-1 h-3 rounded-full overflow-hidden bg-slate-800 flex">
              <div class="h-full bg-emerald-400" style="width: \${bPct}%"></div>
              <div class="h-full bg-rose-500" style="width: \${sPct}%"></div>
            </div>
            <span class="text-rose-400 font-black">🔴 \${sPct}%</span>
          </div>
          <div class="grid grid-cols-3 gap-2 text-[11px]">
            <div class="p-2 rounded bg-emerald-500/10 border border-emerald-500/30"><span class="text-slate-400 block text-[10px]">BUY VOL</span><span class="text-emerald-300 font-black">\${rBuy.toLocaleString()}</span></div>
            <div class="p-2 rounded bg-rose-500/10 border border-rose-500/30"><span class="text-slate-400 block text-[10px]">SELL VOL</span><span class="text-rose-300 font-black">\${rSell.toLocaleString()}</span></div>
            <div class="p-2 rounded bg-slate-900 border border-slate-700"><span class="text-slate-400 block text-[10px]">NET Δ</span><span class="\${rNet >= 0 ? 'text-emerald-300' : 'text-rose-300'} font-black">\${rNet >= 0 ? '+' : ''}\${rNet.toLocaleString()}</span></div>
          </div>
          <div class="text-[11px] text-amber-300 font-bold">\${hm.volumeVerdict || ''}</div>
        </div>

        <div class="panel rounded-xl p-3.5 space-y-2 mono">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-black uppercase text-amber-300">🔥 KEY LIQUIDITY WALLS</span>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300">\${(hm.valueAreaPosition || '').replace(/_/g, ' ')}</span>
          </div>
          <div class="grid grid-cols-3 gap-2 text-[11px]">
            <div class="p-2 rounded bg-amber-500/10 border border-amber-500/35"><span class="text-slate-400 block text-[10px]">POC</span><span class="text-amber-300 font-black">$\${Number(hm.pocPrice || 0).toFixed(2)}</span></div>
            <div class="p-2 rounded bg-slate-900 border border-slate-800"><span class="text-slate-400 block text-[10px]">VAH</span><span class="text-slate-200 font-bold">$\${Number(hm.vahPrice || 0).toFixed(2)}</span></div>
            <div class="p-2 rounded bg-slate-900 border border-slate-800"><span class="text-slate-400 block text-[10px]">VAL</span><span class="text-slate-200 font-bold">$\${Number(hm.valPrice || 0).toFixed(2)}</span></div>
          </div>
          <div class="space-y-1 text-[11px]">
            <div class="flex items-center justify-between"><span class="text-rose-300 font-bold">🔴 Sell Wall (BSL)</span><span class="text-white font-black">\${sw ? ('$' + Number(sw.price).toFixed(2) + ' (' + sw.intensity + '% · +$' + Number(sw.distanceDollars).toFixed(1) + ')') : 'Clear Above'}</span></div>
            <div class="flex items-center justify-between"><span class="text-emerald-300 font-bold">🟢 Buy Wall (SSL)</span><span class="text-white font-black">\${bw ? ('$' + Number(bw.price).toFixed(2) + ' (' + bw.intensity + '% · -$' + Number(bw.distanceDollars).toFixed(1) + ')') : 'Clear Below'}</span></div>
          </div>
          <div class="text-[11px] \${hm.entryHeatConfluence ? 'text-amber-300 font-bold' : 'text-slate-400'}">\${hm.entryHeatConfluence ? '✓ ' : '○ '}\${hm.entryHeatNote || ''}</div>
        </div>
      \`;

      // 2. 30-Level Thermal Depth Ladder
      const lockEntry = Number((activeData.lockedZone && activeData.lockedZone.entry) || 0);
      const levels = [...(hm.levels || [])].sort((a, b) => b.midPrice - a.midPrice);
      document.getElementById('hmLadderMeta').textContent = levels.length + ' Levels · Profile ' + (hm.profileBuyerPct || 50) + '%B / ' + (hm.profileSellerPct || 50) + '%S · RelVol ' + Number(hm.relativeVolume || 1).toFixed(2) + 'x';
      document.getElementById('hmDepthLadder').innerHTML = levels.map((lv) => {
        const isLive = livePx >= lv.priceLow && livePx <= lv.priceHigh;
        const isEntry = lockEntry > 0 && lockEntry >= lv.priceLow && lockEntry <= lv.priceHigh;
        const isSW = sw && Math.abs(lv.midPrice - sw.price) <= Math.max(0.5, (lv.priceHigh - lv.priceLow) * 0.6);
        const isBW = bw && Math.abs(lv.midPrice - bw.price) <= Math.max(0.5, (lv.priceHigh - lv.priceLow) * 0.6);
        const tot = Math.max(1, Number(lv.totalVolume || 1));
        const bSh = Math.round((Number(lv.buyVolume || 0) / tot) * 100);
        const sSh = 100 - bSh;
        const heat = Math.max(4, Math.min(100, Number(lv.heatIntensity || 0)));
        const isAbove = livePx > 0 && lv.midPrice > livePx;

        const rowBg = isLive
          ? 'bg-sky-500/25 border-sky-400'
          : lv.isPoc
          ? 'bg-amber-500/15 border-amber-400/60'
          : isSW
          ? 'bg-rose-500/15 border-rose-500/50'
          : isBW
          ? 'bg-emerald-500/15 border-emerald-500/50'
          : 'bg-slate-900/70 border-slate-800/80';

        const badges = [];
        if (isLive) badges.push('<span class="px-1.5 py-0.2 rounded bg-sky-400 text-slate-950 font-black text-[9px]">⚡ LIVE</span>');
        if (isEntry) badges.push('<span class="px-1.5 py-0.2 rounded bg-amber-300 text-slate-950 font-black text-[9px]">📍 ENTRY</span>');
        if (lv.isPoc) badges.push('<span class="px-1.5 py-0.2 rounded bg-amber-500/30 text-amber-200 border border-amber-400/50 font-black text-[9px]">🔥 POC</span>');
        if (isSW) badges.push('<span class="px-1.5 py-0.2 rounded bg-rose-500/30 text-rose-200 font-black text-[9px]">🔴 BSL</span>');
        if (isBW) badges.push('<span class="px-1.5 py-0.2 rounded bg-emerald-500/30 text-emerald-200 font-black text-[9px]">🟢 SSL</span>');
        if (!lv.isPoc && !isSW && !isBW && lv.tag) badges.push('<span class="px-1 py-0.2 rounded bg-slate-800 text-slate-300 text-[9px]">' + lv.tag + '</span>');

        const heatClr = lv.isPoc ? 'bg-amber-400' : isAbove ? (heat >= 65 ? 'bg-rose-500' : 'bg-rose-500/50') : (heat >= 65 ? 'bg-emerald-400' : 'bg-teal-500/50');
        return \`
          <div class="grid grid-cols-12 items-center gap-2 px-2.5 py-1.5 rounded border \${rowBg}">
            <div class="col-span-3 sm:col-span-2 font-black \${isLive ? 'text-sky-300' : lv.isPoc ? 'text-amber-300' : 'text-slate-200'}">$\${Number(lv.midPrice).toFixed(2)}</div>
            <div class="col-span-4 flex items-center gap-1.5">
              <div class="flex-1 h-2.5 rounded bg-slate-950 overflow-hidden border border-slate-800"><div class="h-full \${heatClr}" style="width:\${heat}%"></div></div>
              <span class="w-8 text-right text-[10px] font-bold \${heat >= 70 ? 'text-amber-300' : 'text-slate-400'}">\${heat}%</span>
            </div>
            <div class="col-span-3 flex items-center gap-1">
              <div class="flex-1 h-2 rounded bg-slate-950 overflow-hidden flex"><div class="h-full bg-emerald-400" style="width:\${bSh}%"></div><div class="h-full bg-rose-500" style="width:\${sSh}%"></div></div>
              <span class="text-[10px] text-slate-300 w-14 text-right">B\${bSh}/S\${sSh}</span>
            </div>
            <div class="col-span-2 sm:col-span-3 flex items-center justify-end gap-1 flex-wrap">
              \${badges.join('')}
              <span class="text-[10px] hidden sm:inline \${lv.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}">\${lv.delta >= 0 ? '+' : ''}\${Math.round(lv.delta).toLocaleString()}</span>
            </div>
          </div>
        \`;
      }).join('');

      // 3. 6-TF Matrix
      document.getElementById('hmMtfMatrix').innerHTML = order.map((tf) => {
        const r = mtf.timeframes[tf];
        const h = r && r.volumeHeatmap;
        if (!h) return '';
        const p = h.prediction || { bias: 'RANGE_CHOP', confidencePct: 50, targetPrice: h.pocPrice || 0 };
        const bp = typeof h.buyerPressurePct === 'number' ? h.buyerPressurePct : 50;
        const sp = typeof h.sellerPressurePct === 'number' ? h.sellerPressurePct : (100 - bp);
        const sel = tf === currentTf;
        const pCls = p.bias === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : p.bias === 'BEARISH' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-amber-500/15 text-amber-300 border-amber-500/35';
        return \`
          <div onclick="setTf('\${tf}')" class="cursor-pointer rounded-xl border p-3 transition mono text-[11px] space-y-1.5 bg-slate-950/85 hover:bg-slate-900 \${sel ? 'border-amber-400 ring-1 ring-amber-400/50' : 'border-slate-800'}">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-black">\${tf.toUpperCase()}</span>
                <span class="text-slate-400 text-[10px] font-bold">\${(h.valueAreaPosition || '').replace(/_/g, ' ')}</span>
              </div>
              <span class="px-2 py-0.5 rounded border text-[10px] font-black \${pCls}">\${p.bias === 'BULLISH' ? '🟢 BULL' : p.bias === 'BEARISH' ? '🔴 BEAR' : '⚖️ CHOP'} \${p.confidencePct}%</span>
            </div>
            <div class="flex items-center gap-2 text-[10px]">
              <span class="text-emerald-400 font-bold">B \${bp}%</span>
              <div class="flex-1 h-2 rounded-full overflow-hidden bg-slate-800 flex"><div class="h-full bg-emerald-400" style="width:\${bp}%"></div><div class="h-full bg-rose-500" style="width:\${sp}%"></div></div>
              <span class="text-rose-400 font-bold">S \${sp}%</span>
              <span class="text-slate-400">(\${Number(h.relativeVolume || 1).toFixed(2)}x)</span>
            </div>
            <div class="flex items-center justify-between text-[10px] text-slate-300">
              <span>POC <b class="text-amber-300">$\${Number(h.pocPrice || 0).toFixed(2)}</b></span>
              <span>Target <b class="text-white">$\${Number(p.targetPrice || 0).toFixed(2)}</b></span>
            </div>
            <div class="flex items-center justify-between text-[10px] pt-1 border-t border-slate-800/80">
              <span class="text-rose-300">🔴 \${h.nearestSellWall ? ('$' + Number(h.nearestSellWall.price).toFixed(1) + ' (' + h.nearestSellWall.intensity + '%)') : 'Clear'}</span>
              <span class="text-emerald-300">🟢 \${h.nearestBuyWall ? ('$' + Number(h.nearestBuyWall.price).toFixed(1) + ' (' + h.nearestBuyWall.intensity + '%)') : 'Clear'}</span>
            </div>
          </div>
        \`;
      }).join('');
    }

    async function fetchHeatmapData() {
      try {
        const res = await fetch('/api/mtf?symbol=' + encodeURIComponent(currentSymbol));
        if (!res.ok) return;
        lastMtf = await res.json();
        renderAll(lastMtf);
      } catch (e) {
        console.warn('Heatmap fetch error:', e);
      }
    }

    updatePills();
    fetchHeatmapData();
    setInterval(fetchHeatmapData, 3000);
  </script>
</body>
</html>`;
}
