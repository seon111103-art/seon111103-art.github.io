/* 꿀단지 공통 스크립트: 테마, 하단 탭, 전체 앱 시트, 토스트, 주가 조회 */
(function () {
  const root = document.documentElement;
  const KEY = 'site-theme';
  let saved = localStorage.getItem(KEY);
  if (!saved && ['theme', 'coin-theme', 'stock-theme', 'game-theme', 'gift-theme'].some(k => localStorage.getItem(k) === 'dark')) saved = 'dark';
  if (saved === 'dark') root.classList.add('dark');

  const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M9.5 7.5v9M9.5 7.5h3.7a2.2 2.2 0 0 1 0 4.5H9.5h4.2a2.2 2.2 0 0 1 0 4.5H9.5"/>',
    stock: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
    exchange: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
    all: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  };
  const APPS = [['coin', '코인'], ['stock', '주식'], ['exchange', '환율'], ['realestate', '부동산'], ['game', '게임 뉴스'], ['gift', '여행 선물']];

  function paintTheme() {
    const dark = root.classList.contains('dark');
    const btn = document.getElementById('theme-btn');
    if (btn) { btn.innerHTML = svg(dark ? ICON.sun : ICON.moon); btn.setAttribute('aria-label', dark ? '라이트 모드로 전환' : '다크 모드로 전환'); }
  }
  window.toggleTheme = function () {
    const dark = root.classList.toggle('dark');
    localStorage.setItem(KEY, dark ? 'dark' : 'light');
    paintTheme();
    document.dispatchEvent(new Event('themechange'));
  };

  let toastTimer;
  window.toast = function (msg) {
    let el = document.getElementById('g-toast');
    if (!el) { el = document.createElement('div'); el.id = 'g-toast'; el.className = 'g-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg;
    requestAnimationFrame(() => el.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  };

  window.cssVar = n => getComputedStyle(root).getPropertyValue(n).trim();

  /* Yahoo Finance 차트 조회. 브라우저에서 바로 부를 수 없어 중계 서비스를 순서대로 시도한다. */
  const RELAYS = [
    u => `https://r.jina.ai/${u}`,
    u => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`,
    u => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  ];
  window.fetchYahoo = async function (symbol, params, ttl = 60000) {
    const target = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?${params}`;
    const key = 'yh:' + symbol + '|' + params;
    try {
      const hit = JSON.parse(sessionStorage.getItem(key));
      if (hit && Date.now() - hit.t < ttl) return hit.d;
    } catch (e) {}
    let lastErr;
    for (const relay of RELAYS) {
      try {
        const res = await fetch(relay(target), { headers: relay === RELAYS[0] ? { 'x-no-cache': 'true' } : {}, signal: AbortSignal.timeout(10000) });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await res.text();
        const start = text.indexOf('{"chart"');
        if (start < 0) throw new Error('no json');
        const result = JSON.parse(text.slice(start).trim()).chart?.result?.[0];
        if (!result?.timestamp?.length) throw new Error('no data');
        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: result })); } catch (e) {}
        return result;
      } catch (e) { lastErr = e; }
    }
    throw lastErr;
  };
  /* 일봉 결과에서 현재가와 전일 종가를 구한다 */
  window.dailyQuote = function (result) {
    const closes = result.indicators.quote[0].close;
    const rows = result.timestamp.map((t, i) => [t, closes[i]]).filter(r => r[1] != null);
    const off = result.meta.gmtoffset || 0;
    const day = t => Math.floor((t + off) / 86400);
    const price = result.meta.regularMarketPrice;
    const today = day(result.meta.regularMarketTime);
    const before = rows.filter(r => day(r[0]) < today);
    const prev = before.length ? before[before.length - 1][1] : result.meta.chartPreviousClose;
    return { price, prev, change: price - prev, pct: (price - prev) / prev * 100 };
  };

  document.addEventListener('DOMContentLoaded', () => {
    const app = root.dataset.app;
    paintTheme();
    const tab = (id, href, label) => `<a class="g-tab ${app === id ? 'active' : ''}" href="${href}"${app === id ? ' aria-current="page"' : ''}>${svg(ICON[id])}${label}</a>`;
    const inMore = ['realestate', 'game', 'gift'].includes(app);
    document.body.insertAdjacentHTML('beforeend', `
      <div class="g-tabbar" role="navigation" aria-label="하단 메뉴"><div>
        ${tab('home', '/', '홈')}${tab('coin', '/coin/', '코인')}${tab('stock', '/stock/', '주식')}${tab('exchange', '/exchange/', '환율')}
        <button class="g-tab ${inMore ? 'active' : ''}" id="g-all" aria-haspopup="dialog">${svg(ICON.all)}전체</button>
      </div></div>
      <div class="g-sheet" id="g-sheet" role="dialog" aria-label="전체 앱"><div>
        <h2>전체 앱 <button class="modal-close" id="g-close" aria-label="닫기">✕</button></h2>
        <div class="all-apps">${APPS.map(([id, n]) => `<a href="/${id}/"><img src="/${id}/char.webp" alt="" loading="lazy">${n}</a>`).join('')}</div>
      </div></div>`);
    const sheet = document.getElementById('g-sheet');
    const close = () => { sheet.classList.remove('open'); document.getElementById('g-all').focus(); };
    document.getElementById('g-all').onclick = () => { sheet.classList.add('open'); document.getElementById('g-close').focus(); };
    document.getElementById('g-close').onclick = close;
    sheet.onclick = e => { if (e.target === sheet) close(); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('open')) close(); });
  });
})();
