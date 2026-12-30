/* 영웅문 · 모바일 웹앱. 시세는 /api에서 불러오고 계좌 변경은 이 브라우저에만 저장한다. */
'use strict';

/* ================= 기본 도구 ================= */
const $ = id => document.getElementById(id);
const F = n => Math.round(n).toLocaleString('ko-KR');
const F2 = n => Number(n).toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cls = n => (n > 0 ? 'up' : n < 0 ? 'dn' : 'flat');
const sign = n => (n > 0 ? '+' : n < 0 ? '-' : '');
const pct = n => sign(n) + Math.abs(n).toFixed(2) + '%';
const arrow = n => (n > 0 ? '▲' : n < 0 ? '▼' : '');
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const FEE = 0.00015, TAX = 0.0023;

const svg = (d, w = 1.8) => `<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
const I = {
  back: svg('<path d="M15 4l-8 8 8 8"/>', 2.2), arrow: svg('<path d="M21 12H3M10 5l-7 7 7 7"/>', 1.6),
  bell: svg('<path d="M18 9a6 6 0 0 0-12 0c0 7-2.5 8-2.5 8h17S18 16 18 9M10 20.5h4"/>'),
  more: svg('<path d="M12 5v.01M12 12v.01M12 19v.01"/>', 3.4), search: svg('<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16 16"/>', 1.6),
  x: svg('<path d="M5 5l14 14M19 5L5 19"/>', 2), next: svg('<path d="M9 5l7 7-7 7"/>', 2), refresh: svg('<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v4.5h-4.5"/>', 2),
  star: svg('<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.1 1.1 6L12 17l-5.3 2.9 1.1-6L3.4 9.8l6-.8z"/>', 1.5),
  starOn: '<span class="ic"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l2.6 5.5 6 .8-4.4 4.1 1.1 6L12 17l-5.3 2.9 1.1-6L3.4 9.8l6-.8z"/></svg></span>',
  memo: svg('<path d="M5 4h14v10l-6 6H5zM13 20v-6h6M8.5 9h7"/>', 1.6), gear: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1"/>'),
  plus: svg('<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16 16M8 11h6M11 8v6"/>', 1.6), minus: svg('<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16 16M8 11h6"/>', 1.6)
};

/* ================= 저장 데이터 ================= */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null || v === '' ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const demo = new URLSearchParams(location.search).get('demo') === '1';
let simple = store.get('hero_simple', false);
let hiddenCards = store.get('hero_hidden', []);
const st = {
  hold: store.get('hls4_holdings', []), cash: store.get('hls4_cash', 10000000), tx: store.get('hls4_tx', []),
  watch: store.get('hls4_watch', []), memos: store.get('hls4_memos', {}),
  user: store.get('onsae_user', '사용자'), recent: store.get('onsae_recent', ['005930', '000660', '005380'])
};
const save = () => { store.set('hls4_holdings', st.hold); store.set('hls4_cash', st.cash); store.set('hls4_tx', st.tx); };

// 기준 잔고와 매수 내역은 같은 원장을 사용한다. 이후의 주문은 새로고침해도 유지된다.
(function seed() {
  const version='holdings_20261229_v1';
  if(store.get(version,false)) return;
  const lots=[
    ['005930','삼성전자',[
      ['03-22',138000,12],['04-24',227000,8],['05-12',279000,8],['06-11',300500,4],
      ['09-02',253000,4],['10-29',226000,2],['12-01',197800,2],['12-29',179100,7]
    ]],
    ['000660','SK하이닉스',[['04-06',1160000,2],['05-12',1835000,2]]]
  ];
  const target=new Set(lots.map(x=>x[0]));
  const old={hold:st.hold.filter(h=>target.has(h.c)),tx:st.tx.filter(t=>target.has(t.code))};
  const backup=version+'_previous';
  if((old.hold.length || old.tx.length) && !store.get(backup,null)) {
    store.set(backup,old);
    if(!store.get(backup,null)) return;
  }
  if(!store.get('hls4_tx_seeded',0) && !st.tx.length) {
    if(!st.watch.length) st.watch=['000660','005930','035420'];
    store.set('hls4_watch',st.watch);
    st.tx.push({code:'CASH',name:'예수금',type:'deposit',price:1,qty:st.cash,date:Date.now()});
  }
  st.tx=st.tx.filter(t=>!target.has(t.code));
  const base=lots.map(([c,n,rows])=>{
    let q=0,cost=0;
    for(const [day,price,qty] of rows){
      const tradeDay='2026-'+day;
      st.tx.push({code:c,name:n,type:'buy',price,qty,tradeDay,date:Date.parse(tradeDay+'T12:00:00+09:00')});
      q+=qty;cost+=qty*price;
    }
    return {c,n,q,ap:cost/q};
  });
  st.hold=base.concat(st.hold.filter(h=>!target.has(h.c)));
  st.tx.sort((a,b)=>a.date-b.date);
  save();
  store.set('hls4_tx_seeded',1);
  store.set(version,true);
})();

/* ================= 시세 ================= */
let S = [], idx = [], news = [], offline = false;
const views = {}, charts = {};
const stock = c => S.find(s => s.code === c);
const getJ = async u => { const r = await fetch(u, typeof AbortSignal.timeout === 'function' ? {signal: AbortSignal.timeout(5000)} : {}); if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); if (j.success === false) throw new Error(j.error); return j; };

async function loadPrices() {
  try { const j = await getJ('/api/prices'); if (!j.data.length) throw new Error('empty'); S = j.data; offline = false; store.set('onsae_prices', S); }
  catch (e) {
    offline = true;
    if (!S.length) S = store.get('onsae_prices', []);
    if (!S.length) try { const d = await (await fetch('/sample.json')).json(); S = d.prices; if (!idx.length) idx = d.indices; } catch (e2) {}
  }
  S.forEach(s => { if (!views[s.code]) views[s.code] = rnd(300, 1500) + ({ '005930': 1500, '000660': 1200 }[s.code] || 0); });
  services.evaluateAlerts();
  live();
}
async function loadIdx() {
  try { const j = await getJ('/api/indices'); if (j.data.length) { idx = j.data.map(i => ({ ...i, value: +i.value, change: +i.change, changeRate: +i.changeRate })); store.set('onsae_idx', idx); } }
  catch (e) { if (!idx.length) idx = store.get('onsae_idx', []); }
  live();
}
async function loadNews() { try { news = (await getJ('/api/news')).data; } catch (e) {} live(); }

async function loadChart(code, period) {
  const k = code + period;
  if (charts[k] && Date.now() - charts[k].t < 60000) return charts[k].d;
  let d = [];
  try {
    d = (await getJ(`/api/chart?symbol=${code}&period=${period}`)).data.filter(r => r.close);
    if (period === 'day') { // 분봉: 종가·누적거래량만 오므로 봉으로 변환
      d.sort((a, b) => a.date.localeCompare(b.date));
      d = d.map((r, i) => { const o = i ? d[i - 1].close : r.close; return { date: r.date, open: o, close: r.close, high: Math.max(o, r.close), low: Math.min(o, r.close), volume: i ? Math.max(0, r.volume - d[i - 1].volume) : r.volume }; });
    }
  } catch (e) {}
  if (!d.length) {
    if (charts[k]) return charts[k].d;
    const fallback = fakeChart(code, period); charts[k] = { t:Date.now(), d:fallback }; return fallback; // 인터넷이 끊긴 경우: 현재가 기준 차트
  }
  charts[k] = { t: Date.now(), d };
  return d;
}
function fakeChart(code, period) {
  const s = stock(code), end = s ? s.price : (idx[0] ? idx[0].value : 5000), out = [], step = { month: 30, week: 7 }[period] || 1;
  let p = end, seed = [...code].reduce((a, c) => a + c.charCodeAt(0), 7);
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 200; i++) {
    const o = p * (1 + (r() - 0.5) * 0.04), t = new Date(Date.now() - i * step * 86400000);
    out.unshift({ date: `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, '0')}${String(t.getDate()).padStart(2, '0')}`, open: o, close: p, high: Math.max(o, p) * (1 + r() * 0.012), low: Math.min(o, p) * (1 - r() * 0.012), volume: 1e6 + r() * 2e7 });
    p = o;
  }
  out.fake = true;
  return out;
}

/* ---- 호가·체결 ---- */
const tickOf = p => p < 2000 ? 1 : p < 5000 ? 5 : p < 20000 ? 10 : p < 50000 ? 50 : p < 200000 ? 100 : p < 500000 ? 500 : 1000;
const book = {};
function getBook(s) {
  let b = book[s.code];
  if (!b || b.price !== s.price) {
    const t = tickOf(s.price), q = () => rnd(40, 900) * (s.price < 50000 ? 60 : s.price < 300000 ? 18 : 2);
    const p0 = Math.round(s.price / t) * t;
    b = book[s.code] = {
      price: s.price, power: b ? b.power : 90 + Math.random() * 25, exe: b ? b.exe : [],
      ask: Array.from({ length: 10 }, (_, i) => ({ p: p0 + t * (i + 1), q: q() })),
      bid: Array.from({ length: 10 }, (_, i) => ({ p: p0 - t * i, q: q() }))
    };
    while (b.exe.length < 30) b.exe.push(mkExe(b, b.exe.length));
  }
  return b;
}
const hhmmss = ms => new Date(ms).toTimeString().slice(0, 8);
const mkExe = (b, ago = 0) => { const buy = Math.random() > 0.48; return { p: buy ? b.ask[0].p : b.bid[0].p, q: Math.random() < 0.15 ? rnd(50, 300) : rnd(1, 30), buy, t: hhmmss(Date.now() - ago * 1700) }; };
function moveBook(b) {
  for (let i = 0; i < 4; i++) { const x = b[Math.random() > 0.5 ? 'ask' : 'bid'][rnd(0, 9)]; x.q = Math.max(1, Math.round(x.q * (0.85 + Math.random() * 0.32))); }
  b.exe.unshift(mkExe(b)); b.exe.length = 30;
  b.power = Math.min(180, Math.max(60, b.power + (Math.random() - 0.5) * 0.4));
}

/* ================= 화면 이동 ================= */
let stack = [{ s: 'home' }], code = st.recent[0] || '005930';
const top_ = () => stack[stack.length - 1];
const cur = () => { for (let i = stack.length - 1; i >= 0; i--) if (stack[i].s) return stack[i]; };
history.replaceState({ d: 1 }, '');
function put(entry, replace) {
  if (replace) { stack[stack.length - 1] = entry; history.replaceState({ d: stack.length }, ''); }
  else { stack.push(entry); history.pushState({ d: stack.length }, ''); }
}
function go(s, p = {}) {
  const home = document.querySelector('[data-keep="home"]');
  if (home) stack[0].scroll = spotlight ? spotlight.origin : home.scrollTop;
  if (s === 'order' && demo) return practicePrompt();
  if (s === 'open' && demo) return open_('trial'); // 기록 깊이: 홈 1 → 화면 2 → 팝업 3
  if (top_().o && (s === 'home' || stack.length > 2)) return backThen(() => go(s, p));
  if (s === 'home') { if (stack.length > 1) back(); return; }
  put({ s, ...p }, stack.length > 1);
  draw(true);
  if (demo && s === 'quote' && !ui.q && stock(code)) {
    if (firstQuote) { firstQuote = false; open_('guide',{i:0}); }
    else quoteNotice();
  }
}
function open_(o, p = {}) { put({ o, ...p }, !!top_().o); drawOv(); }
function back() { if (stack.length > 1) history.back(); }
let afterBack = null;
function backThen(fn) { if (afterBack) return; afterBack = fn; back(); }
addEventListener('popstate', e => {
  const d = (e.state && e.state.d) || 1; let ovOnly = true;
  while (stack.length > Math.max(1, d)) if (!stack.pop().o) ovOnly = false;
  if (ovOnly) { drawOv(); live(); } else draw(true);
  if (afterBack) { const f = afterBack; afterBack = null; f(); }
});
function pick(c) { code = c; st.recent = [c, ...st.recent.filter(x => x !== c)].slice(0, 10); store.set('onsae_recent', st.recent); }
let toastT;
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2000); }

/* ================= 공통 조각 ================= */
const hues = ['#1c6f8c', '#c2563b', '#4d5fb3', '#2f8a63', '#94508f', '#b07d25', '#47667a', '#a8455b'];
const initials = { '005930': ['S','#192799'], '000660': ['SK','#ed5036'], '005380': ['H','#004782'], '035420': ['N','#00bc67'], '035720': ['K','#edbb00'] };
const unavailableLogos = new Set();
document.addEventListener('error',event=>{
  const img=event.target;
  if(img instanceof HTMLImageElement && img.dataset.stock){
    unavailableLogos.add(img.dataset.stock);
    img.remove();
  }
},true);
function av(s){
  const key=String(s.code),abbr=initials[key]?.[0] || s.name.replace(/[^가-힣A-Za-z0-9]/g,'').slice(0,2);
  const col=initials[key]?.[1] || hues[(Number(key)||0)%hues.length];
  const ext=key==='MSFT'?'jpg':'png';
  const logo=/^(?:[0-9]{6}|[A-Z]{1,5})$/.test(key) && !unavailableLogos.has(key)
    ? `<img src="/assets/stocks/${key}.${ext}" data-stock="${key}" alt="" width="36" height="36">` : '';
  return `<span class="av" aria-hidden="true" style="background:${col}">${esc(abbr)}${logo}</span>`;
}
const assetName=(code,name,sub)=>`<span class="asset-name">${av({code,name})}<span><b>${esc(name)}</b><br><small>${esc(sub)}</small></span></span>`;
const srow = (s, rk) => `<button class="srow" data-a="sheet" data-c="${s.code}">${rk ? `<span class="rk">${rk}</span>` : ''}${av(s)}<span class="nm">${esc(s.name)}</span><span class="pr num"><span class="rate ${cls(s.changeRate)}">${pct(s.changeRate)}</span><small>${F(s.price)}원</small></span></button>`;
let tickN = 0;
const tickBar = () => {
  const i = idx[tickN % (idx.length || 1)];
  return `<button class="tick num" data-a="chartIdx"><span class="tg"><b>지수</b><span>뉴스</span></span>${i ? `<span class="a">${esc(i.name)}</span><span class="b ${cls(i.changeRate)}">${F2(i.value)}</span><span class="c ${cls(i.changeRate)}">${arrow(i.changeRate)} ${F2(Math.abs(i.change))}</span><span class="d ${cls(i.changeRate)}">${Math.abs(i.changeRate).toFixed(2)}%</span>` : '<span class="a">지수 수신 중</span>'}</button>`;
};
let bubble = true;
const NAV = [['watch', '관심종목'], ['quote', '현재가'], ['order', '주문'], ['chart', '차트'], ['account', '계좌'], ['news', '뉴스']];
const foot = on => `<div class="foot">${bubble && ['home','watch','quote','chart'].includes(on) ? `<div class="bubble"><em>New</em><span><b>종목명</b>을 눌러 시세를 확인하세요</span><button data-a="bubble" aria-label="닫기">${I.x}</button></div>` : ''}<div id="tick">${tickBar()}</div><nav class="bnav"><button class="menu" data-a="menu"><i></i>메뉴</button><div class="hs" data-keep="bnav">${NAV.map(([s, n]) => `<button class="${s === on ? 'on' : ''}" data-a="go" data-s="${s}">${n}</button>`).join('')}</div></nav></div>`;
const tabsHd = (tabs, on, act) => `<header class="bhd"><div class="r"><button data-a="back" aria-label="뒤로">${I.arrow}</button><div class="hs" data-keep="tabs">${tabs.map((t, i) => !act ? `<strong style="padding:0 9px;font-size:15px">${t}</strong>` : `<button class="${i === on ? 'on' : ''}" data-a="${act}" data-i="${i}">${t}</button>`).join('')}</div><button data-a="${act==='ctab'?'chartMenu':act==='qtab'?'quoteMenu':'menu'}" aria-label="더보기">${I.more}</button></div></header>`;
const stHd = s => `<div class="sthd"><div class="bx"><button class="st ${st.watch.includes(s.code) ? 'on' : ''}" data-a="star" data-c="${s.code}">${st.watch.includes(s.code) ? I.starOn : I.star}관심</button>${av(s)}<button class="nm" data-a="search"><b>${esc(s.name)}</b><small>${s.code} ${s.market === 'KOSDAQ' ? '코스닥' : '코스피'}</small></button><button class="sr" data-a="search" aria-label="종목 검색">${I.search}</button></div><div class="px num ${cls(s.changeRate)}" id="px">${pxHtml(s)}</div></div>`;
const pxHtml = s => `<b>${F(s.price)}</b><small>${arrow(s.change)} ${F(Math.abs(s.change))}&nbsp; ${Math.abs(s.changeRate).toFixed(2)}%</small>`;
const wait = '<div class="empty">시세를 불러오는 중입니다</div>';

/* ================= 화면 ================= */
const ui = { rank: 0, fav: 0, mk: 0, q: 0, ord: 0, acc: 0, ch: 0, per: 0, qty: 0, mt: 1, txf: 0 };
const modes = () => `<div class="seg">${['일반','간편'].map((n,i) => `<button class="${+simple===i?'on':''}" data-a="mode" data-i="${i}">${n}</button>`).join('')}</div>`;
const RANK = ['실시간조회', '거래량상위', '등락률상위', '하락률상위'];
const ranked = () => [...S].sort([(a, b) => views[b.code] - views[a.code], (a, b) => (b.volume || 0) - (a.volume || 0), (a, b) => b.changeRate - a.changeRate, (a, b) => a.changeRate - b.changeRate][ui.rank]);
function totals() {
  let buy = 0, ev = 0;
  st.hold.forEach(h => { const s = stock(h.c); buy += Math.round(h.ap * h.q); ev += (s ? s.price : h.ap) * h.q; });
  return { buy, ev, pl: ev - buy, r: buy ? (ev - buy) / buy * 100 : 0, all: ev + st.cash };
}
function briefing() {
  const k = idx.find(i => i.name === '코스피'), q = idx.find(i => i.name === '코스닥'), n = idx.find(i => i.name === '나스닥');
  if (!k || !S.length) return '<p>시황을 준비하고 있습니다.</p>';
  const w = r => r > 0 ? '상승' : r < 0 ? '하락' : '보합', by = [...S].sort((a, b) => b.changeRate - a.changeRate), hi = by[0], lo = by[by.length - 1];
  return `<p>코스피 ${Math.abs(k.changeRate).toFixed(2)}% ${w(k.changeRate)}${q ? `, 코스닥 ${Math.abs(q.changeRate).toFixed(2)}% ${w(q.changeRate)}` : ''}</p><p>주요 종목 중 ${esc(hi.name)}(${pct(hi.changeRate)})의 등락률이 가장 높고, ${esc(lo.name)}(${pct(lo.changeRate)})이 가장 낮습니다.${n ? ` 나스닥은 직전 거래일 ${pct(n.changeRate)}로 마감했습니다.` : ''}</p>`;
}
let newsN = 0;
const homeCards = { shortcuts:'서비스 바로가기', listings:'주목할 종목', ranking:'랭킹과 주주알림', services:'서비스 둘러보기' };
const shortcuts = [
 ['홈','home','#9270eb','<path d="M3 11l9-8 9 8v10h-7v-6h-4v6H3Z"/>'],
 ['관심종목','watch','#fead27','<path d="m12 2 3.2 6.4 7 .9-5 5 1.1 7-6.3-3.4-6.3 3.4 1.1-7-5-5 7-.9Z"/>'],
 ['계좌','open','#5281eb','<rect x="2" y="5" width="20" height="14" rx="3"/><path stroke="white" stroke-width="2" d="M3 10h18M6 15h5"/>'],
 ['뉴스','news','#e9549b','<path d="M3 3h18v16h-9l-5 3v-3H3Z"/><path stroke="white" stroke-width="2" d="M7 8h10M7 13h7"/>'],
 ['내 자산','account','#28bb93','<path d="M3 8 12 2l9 6v12H3Z"/><path stroke="white" stroke-width="2" d="M7 10v6m5-6v6m5-6v6"/>'],
 ['종목차트','chart','#7762dd','<rect x="2" y="12" width="5" height="9" rx="1"/><rect x="10" y="7" width="5" height="14" rx="1"/><rect x="18" y="2" width="5" height="19" rx="1"/>']
];
function quickLinks(start=0) {
  return `<div class="m-ic hs" data-keep="links">${shortcuts.slice(start).map(([n,s,c,d])=>`<button data-a="go" data-s="${s}"><svg viewBox="0 0 24 24" fill="${c}" aria-hidden="true">${d}</svg>${n}</button>`).join('')}</div>`;
}
function extraHome() {
  const movers=[...S].sort((a,b)=>Math.abs(b.changeRate)-Math.abs(a.changeRate)).slice(0,3);
  const panels = {
    shortcuts: `<div class="c-hd">서비스 바로가기</div>${quickLinks(1)}`,
    listings: `<div class="c-hd">주목할 종목<small>등락폭 기준</small></div>${movers.map(s=>`<button class="listing" data-a="star" data-c="${s.code}" aria-pressed="${st.watch.includes(s.code)}">${av(s)}<div><b>${esc(s.name)}</b><small>${F(s.price)}원　전일 대비　<strong class="${cls(s.changeRate)}">${pct(s.changeRate)}</strong></small></div>${st.watch.includes(s.code)?I.starOn:I.star}</button>`).join('') || wait}`,
    ranking: `<div class="c-hd minor">${['랭킹','주주알림'].map((t,i)=>`<button data-a="ui" data-k="panel" data-i="${i}" class="${(ui.panel||0)===i?'on':''}">${t}</button>`).join('')}</div><div class="tile-row hs" data-keep="tiles">${(ui.panel ? [['보유종목','내 자산 확인','account',0],['관심종목','관심 목록 확인','watch',0]] : [['조회 순위','지금 많이 보는 종목','watch',1],['거래량 순위','거래가 활발한 종목','watch',2],['상승 순위','오늘의 상승 종목','watch',3]]).map(([k,t,a,i])=>`<button data-a="go" data-s="${a}" data-t="${i}"><b>${k}</b>${t} ›</button>`).join('')}</div>`
  };
  return Object.entries(panels).filter(([k])=>!hiddenCards.includes(k)).map(([,v])=>`<section class="card">${v}</section>`).join('');
}

const liveNews = () => {
  const articles=services.articles(),i=newsN%Math.min(10,articles.length||1);
  return `<span class="tag">✦ ${news.length?'실시간':'시황'}</span><span class="n">${i+1}</span><span class="x">${esc(articles[i]?.title || '오늘의 시장')}</span>${I.next}`;
};

const SCREENS = {
  home() {
    const t = totals();
    const fav = (ui.fav ? st.watch : st.recent).map(stock).filter(Boolean).slice(0, 3);
    const up = S.filter(s => s.changeRate > 0).length, dn = S.filter(s => s.changeRate < 0).length;
    return `<div class="scroll home-scroll" data-keep="home"><header class="home-hd"><div class="hd-row"><button data-a="menu" aria-label="메뉴">${I.back}</button><span class="sp"></span><button data-a="service" data-i="알림" aria-label="알림">${I.bell}</button><button data-a="go" data-s="settings" aria-label="설정">${I.more}</button></div>
      <div class="home-tabs"><span class="on">주식</span><button data-a="service" data-i="커뮤니티">커뮤니티</button><button data-a="group" data-i="2">상품</button><button data-a="service" data-i="혜택">혜택</button></div>
      </header><div class="home-search"><button class="sbar" data-a="search" aria-label="종목명, 종목코드 검색">${I.search}</button></div>
    <div class="home-body">
      <div class="mk-row"><span class="tg">🇰🇷</span><span class="dot"></span>${market()}<button class="ev" data-a="trialStart">계좌 종류 알아보기 <b>안내</b></button></div>
      <button class="card asset num" data-a="go" data-s="account">
        <span class="summary">
          <span class="k">내 자산 현황</span>
          <span class="v">${F(t.all)}원</span>
          <span class="p">평가손익 <span class="${cls(t.pl)}">${sign(t.pl)}${F(Math.abs(t.pl))}원 (${pct(t.r)})</span></span>
        </span>
        <span class="wallet" aria-hidden="true"><i></i>${I.search}</span>${I.next}
      </button>
      <button class="live" data-a="news" id="liveNews">${liveNews()}</button>
      <section class="card"><div class="c-hd">지금 이 순간<button class="rt" data-a="reload" aria-label="새로고침">${I.refresh}</button></div>
        <div class="chips hs" data-keep="chips">${RANK.map((r, i) => `<button class="chip ${i === ui.rank ? 'on' : ''}" data-a="ui" data-k="rank" data-i="${i}">${r}</button>`).join('')}</div>
        ${ranked().slice(0, 5).map((s, i) => srow(s, i + 1)).join('') || wait}<button class="more" data-a="go" data-s="watch" data-t="${ui.rank+1}">더보기 ${I.next}</button></section>
      <section class="card"><div class="c-hd">즐겨보는 종목</div><div class="chips hs">${['최근조회', '관심종목'].map((r, i) => `<button class="chip ${i === ui.fav ? 'on' : ''}" data-a="ui" data-k="fav" data-i="${i}">${r}</button>`).join('')}</div>
        ${fav.map(s => srow(s) + `<div class="view">🔥 <span><b class="num">${F(views[s.code])}명</b> 조회중</span></div>`).join('') || '<div class="empty" style="padding:24px 0">등록된 종목이 없습니다</div>'}<button class="more" data-a="go" data-s="watch" data-t="${ui.fav?0:5}">더보기 ${I.next}</button></section>
      <section class="card"><div class="c-hd"><button data-a="service" data-i="시장 동향" class="heading-link">오늘의 시장 ${I.next}</button><button class="rt" data-a="reload" aria-label="새로고침">${I.refresh}</button></div><div class="idx2 num">${idx.slice(0, 2).map((x, i) => `<button class="${i === ui.mk ? 'on' : ''}" data-a="idx" data-i="${i}">${esc(x.name)}<div class="${cls(x.changeRate)}">${F2(x.value)} <small>${pct(x.changeRate)}</small></div></button>`).join('')}</div>
        <div class="mkt num"><span>상승<b class="up">${up}종목</b></span><span>보합<b class="flat">${S.length - up - dn}종목</b></span><span>하락<b class="dn">${dn}종목</b></span></div><div style="margin-top:7px;font-size:11px;color:var(--t3)">주요 ${S.length}종목 기준</div></section>
      <section class="card brief"><button data-a="service" data-i="시황 브리핑" class="c-hd"><span style="color:var(--mint)">✦</span> 시황 브리핑 ${I.next}</button>${briefing()}<small>${offline ? "오프라인" : "주요 종목 기준"}</small></section>
      ${simple ? "" : extraHome()}
      <section class="card" ${simple || hiddenCards.includes("services") ? "hidden" : ""}><div class="c-hd">서비스 둘러보기</div>
        <button class="svc" data-a="go" data-s="order"><span class="em">🧾</span><span><b>간편 주문</b><small>호가를 보면서 한 화면에서 주문해요</small></span></button>
        <button class="svc" data-a="go" data-s="chart"><span class="em">📊</span><span><b>종목 차트</b><small>일·주·분봉과 이동평균선을 확인해요</small></span></button>
        <button class="svc" data-a="go" data-s="open"><span class="em">🐣</span><span><b>계좌 만들기</b><small>원하는 금액으로 새로 시작해요</small></span></button></section>
      <button class="edit-home" data-a="custom">${I.gear} 홈 화면 편집</button>
    </div></div>${foot('home')}`;
  },

  watch() {
    const tabs = ['국내관심', '실시간조회순위', '거래량상위', '상승률상위', '하락률상위', '최근조회'], t = cur().t || 0;
    const keep = ui.rank; if (t && t<5) ui.rank = t - 1;
    const list = (t===5 ? st.recent.map(stock).filter(Boolean) : t ? ranked() : st.watch.map(stock).filter(Boolean)).filter(s=>!ui.market || ui.market===s.market);
    ui.rank = keep;
    if (ui.sort==='name') list.sort((a,b)=>a.name.localeCompare(b.name,'ko'));
    if (ui.sort==='price') list.sort((a,b)=>b.price-a.price);
    if (ui.sort==='rate') list.sort((a,b)=>b.changeRate-a.changeRate);
    const filter=(k,opts)=>`<select data-filter="${k}" aria-label="${k==='sort'?'정렬 기준':'시장 구분'}">${opts.map(([v,n])=>`<option value="${v}" ${ui[k]===v?'selected':''}>${n}</option>`).join('')}</select>`;
    return `${tabsHd(tabs, t, 'wtab')}<div class="filters">${filter('market',[['','전체 시장'],['KOSPI','코스피'],['KOSDAQ','코스닥']])}${filter('sort',[['','기본 순서'],['name','이름순'],['price','현재가순'],['rate','등락률순']])}<button data-a="search">종목 검색</button><button data-a="reload" aria-label="새로고침">${I.refresh}</button></div><div class="scroll work watch-list" data-keep="watch${t}"><table class="tb h num"><tr><th>종목명</th><th>현재가</th><th>등락(대비)</th><th>거래량</th></tr>${list.map(s => `<tr data-a="sheet" data-c="${s.code}"><td class="two">${assetName(s.code,s.name,s.code)}</td><td class="${cls(s.changeRate)}"><b>${F(s.price)}</b></td><td class="two ${cls(s.changeRate)}">${Math.abs(s.changeRate).toFixed(2)}%<br>${arrow(s.change)} ${F(Math.abs(s.change))}</td><td>${F(s.volume || 0)}</td></tr>`).join('')}</table>${list.length ? '' : '<div class="empty">표시할 종목이 없습니다<br>시장 필터나 관심종목을 확인해 주세요</div>'}</div>${foot('watch')}`;
  },

  quote() {
    const s = stock(code); if (!s) return tabsHd(['호가'], 0, 'reload') + `<div class="scroll work">${wait}</div>` + foot('quote');
    const body = [() => `<div id="hoga">${hoga(s)}</div>`,
      () => `<table class="tb num"><tr><th>시간</th><th>체결가</th><th>체결량</th></tr>${getBook(s).exe.map(e => `<tr><td>${e.t}</td><td class="${cls(s.changeRate)}">${F(e.p)}</td><td class="${e.buy ? 'up' : 'dn'}"><b>${F(e.q)}</b></td></tr>`).join('')}</table>`,
      () => { const d = charts[code + '1y']; if (!d) { loadChart(code, '1y').then(r => { charts[code + '1y'] ||= { t: 0, d: r }; draw(); }); return wait; } const L = d.d.slice(-41); return `<table class="tb num"><tr><th>일자</th><th>종가</th><th>등락률</th><th>거래량</th></tr>${L.slice(1).map((r, i) => { const c = (r.close / L[i].close - 1) * 100; return `<tr><td>${r.date.slice(4, 6)}/${r.date.slice(6, 8)}</td><td class="${cls(c)}"><b>${F(r.close)}</b></td><td class="${cls(c)}">${pct(c)}</td><td>${F(r.volume)}</td></tr>`; }).reverse().join('')}</table>`; },
      () => { const b = s.price - s.change; return `<div class="kv num">${[['현재가', F(s.price)], ['전일종가', F(b)], ['시가', F(s.open || b)], ['고가', F(s.high || s.price)], ['저가', F(s.low || s.price)], ['거래량', F(s.volume || 0)], ['시장', s.market], ['종목코드', s.code]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>${st.memos[code] ? `<p class="note" style="font-size:13px;color:var(--t1);white-space:pre-line">📝 ${esc(st.memos[code])}</p>` : ''}`; }][ui.q];
    return `${tabsHd(['호가', '체결', '일별', '종목정보'], ui.q, 'qtab')}${stHd(s)}<div class="scroll work" data-keep="quote${ui.q}">${body()}</div>${foot('quote')}`;
  },

  chart() {
    const tabs = ['종목차트', '월간차트', '지수차트'], s = stock(code), ix = idx[ui.mk] || idx[0];
    const hd = ui.ch === 2 ? `<div class="sthd"><div class="bx"><button class="nm" data-a="swapIdx" style="padding-left:12px"><b>${ix ? esc(ix.name) : '지수'}</b><small>눌러서 코스피·코스닥 전환</small></button></div><div class="px num ${ix ? cls(ix.changeRate) : ''}" id="px">${ix ? `<b>${F2(ix.value)}</b><small>${arrow(ix.change)} ${F2(Math.abs(ix.change))}&nbsp; ${Math.abs(ix.changeRate).toFixed(2)}%</small>` : ''}</div></div>` : s ? stHd(s) : '';
    const pers = ui.ch === 0 ? ['일', '주', '1분'] : ui.ch === 1 ? ['월'] : ['일', '주'];
    return `${tabsHd(tabs, ui.ch, 'ctab')}${hd}<div class="ctool"><button class="b ${showAvg ? 'on' : ''}" data-a="avg">평단선</button><div class="g">${pers.map((p, i) => `<button class="${i === ui.per ? 'on' : ''}" data-a="per" data-i="${i}">${p}</button>`).join('')}</div><div class="z"><button data-a="zoom" data-i="1" aria-label="확대">${I.plus}</button><button data-a="zoom" data-i="-1" aria-label="축소">${I.minus}</button><button data-a="reload" aria-label="새로고침">${I.refresh}</button></div></div>
      <div class="cwrap" id="cwrap"><canvas id="cv"></canvas>${tip ? `<div class="tip"><span>차트에 평균매입가를<br>표시할 수 있어요</span><button data-a="tip" aria-label="닫기">${I.x}</button></div>` : ''}<div class="cload" id="cload">차트를 불러오는 중입니다</div></div>${foot('chart')}`;
  },

  order() {
    const s = stock(code), tabs = ['매수', '매도', '체결내역']; if (!s) return tabsHd(tabs, ui.ord, 'otab') + `<div class="scroll work">${wait}</div>` + foot('order');
    if (ui.ord === 2) return `${tabsHd(tabs, 2, 'otab')}<div class="scroll work" data-keep="otx">${txTable(st.tx.filter(t => t.code !== 'CASH'))}</div>${foot('order')}`;
    return `${tabsHd(tabs, ui.ord, 'otab')}${stHd(s)}<div class="scroll work" data-keep="order"><div class="ord"><div class="lad num" id="lad">${ladder(s)}</div><div class="frm num" id="frm">${orderForm(s)}</div></div></div>${foot('order')}`;
  },

  account() {
    const t = totals(), tabs = ['잔고', '거래내역', '입출금'];
    const head = `<div class="acc num"><div class="no"><span>${esc(st.user)} · 1234-0001</span></div><div class="l">총 자산</div><div class="big">${F(t.all)}원</div><div class="pl ${cls(t.pl)}">${sign(t.pl)}${F(Math.abs(t.pl))}원 (${pct(t.r)})</div>
      <div class="g"><div>매입금액<b>${F(t.buy)}</b></div><div>평가금액<b>${F(t.ev)}</b></div><div>예수금<b>${F(st.cash)}</b></div><div>보유종목<b>${st.hold.length}종목</b></div></div><button class="bt" data-a="cash" data-i="1">예수금 충전</button></div>`;
    const list = `<table class="tb h num"><tr><th>종목명<br>수량</th><th>평가손익<br>수익률</th><th>평균매입가<br>현재가</th></tr>${st.hold.map(h => { const s = stock(h.c), p = s ? s.price : h.ap, pl = (p - h.ap) * h.q; return `<tr data-a="sheet" data-c="${h.c}"><td class="two">${assetName(h.c,h.n,F(h.q)+"주")}</td><td class="two ${cls(pl)}"><b>${sign(pl)}${F(Math.abs(pl))}</b><br>${pct((p / h.ap - 1) * 100)}</td><td class="two">${F(h.ap)}<br>${F(p)}</td></tr>`; }).join('')}</table>${st.hold.length ? '' : '<div class="empty">보유 종목이 없습니다</div>'}`;
    return `${tabsHd(tabs, ui.acc, 'atab')}<div class="scroll work" data-keep="acc${ui.acc}">${ui.acc === 0 ? head + list : ui.acc === 1 ? accountHistory() : txTable(st.tx.filter(x => x.code === 'CASH'))}</div>${foot('account')}`;
  },

  open(trial = false) {
    const it = (e, n, d, v, best) => `<div class="it"><i>${e}</i><div><b>${n}${best ? '<em>기본</em>' : ''}</b><small>${d}${trial?'':'<br>초기 예수금 '+F(v)+'원'}</small></div><button data-a="${trial?'previewAccount':'newAcc'}" data-i="${v}">${trial?'보기':'만들기'}</button></div>`;
    return `<div class="pg-hd" style="background:#f4f5f7"><span></span><button data-a="${trial?'trialExit':'back'}" aria-label="닫기">${I.x}</button></div><div class="scroll" style="background:#f4f5f7" data-keep="open"><div class="opn"><h2>어떤 계좌를 만들까요?</h2><h5>시작하기</h5><div class="card">${it('🗂️', '종합 계좌', '국내주식과 자산을 한곳에서 관리해요', 10000000, 1)}${it('🐣', '첫걸음 계좌', '기본 기능부터 가볍게 시작해요', 5000000)}</div><h5>자산 관리하기</h5><div class="card">${it('📈', '분산투자 계좌', '여러 종목을 나누어 담아요', 50000000)}${it('🏦', '자산관리 계좌', '자산 전체의 흐름을 살펴봐요', 100000000)}</div>${trial?`<h5>목표별로 살펴보기</h5><div class="card">${it('🪙','소액 투자','작은 금액부터 시작해요',1000000)}${it('📅','적립식 투자','일정한 간격으로 나누어 매수해요',3000000)}${it('🧺','나만의 포트폴리오','종목별 비중과 수익률을 비교해요',20000000)}${it('📊','장기 투자','장기적인 자산 구성을 살펴봐요',30000000)}</div>`:''}</div></div>`;
  },

  settings() {
    return `${tabsHd(['설정'], 0, null)}<div class="scroll work set"><button data-a="name">화면에 표시할 이름<span>${esc(st.user)}님 ›</span></button><button data-a="toggleDemo">화면 안내<span>${demo?'켜짐':'꺼짐'} ›</span></button><button data-a="go" data-s="open">계좌 새로 만들기<span>›</span></button><button data-a="replay">시작 화면 다시 보기<span>›</span></button><button data-a="reload">시세 새로고침<span>${offline ? '저장된 시세 사용 중' : '실시간 연결됨'}</span></button><p class="note">영웅문 · 비공식 웹앱<br>계좌와 주문 기록은 이 기기의 브라우저에만 저장됩니다.</p></div>${foot('')}`;
  }
};
function market() {
  const k = new Date(Date.now() + (new Date().getTimezoneOffset() + 540) * 60000), m = k.getHours() * 60 + k.getMinutes(), d = k.getDay();
  return d === 0 || d === 6 ? '휴장' : m < 540 ? '장 시작 전' : m <= 930 ? '정규장' : m < 1200 ? '장 마감 후' : '장 마감';
}
function hoga(s) {
  const b = getBook(s), base = s.price - s.change, t = tickOf(base), mx = Math.max(...b.ask.map(x => x.q), ...b.bid.map(x => x.q));
  const r = p => (p / base - 1) * 100, d = charts[code + '1y'], pv = d && d.d.length > 1 ? d.d[d.d.length - 2].volume : 0;
  const px = (x, k) => `<button class="cell p ${k} ${cls(r(x.p))} ${x.p === s.price ? 'cur' : ''}" data-a="toOrder">${F(x.p)}<small>${pct(r(x.p))}</small></button>`;
  const row = (k, v, c = '') => `<div><span>${k}</span><b class="${c}">${v}</b></div>`, sum = a => a.reduce((n, x) => n + x.q, 0);
  return `<div class="hoga num"><div>${[...b.ask].reverse().map(x => `<div class="cell q ask"><i style="width:${x.q / mx * 92}%"></i>${F(x.q)}</div>`).join('')}</div><div>${[...b.ask].reverse().map(x => px(x, 'ask')).join('')}</div>
    <div class="info">${row('전일거래', pv ? F(pv) : '-')}${row('거래량', F(s.volume || 0))}${row('전일비', pv ? (s.volume / pv * 100).toFixed(2) + '%' : '-', 'dn')}<hr>${row('기준가', F(base))}${row('시가', F(s.open || base), cls((s.open || base) - base))}${row('고가', F(s.high || s.price), cls((s.high || s.price) - base))}${row('저가', F(s.low || s.price), cls((s.low || s.price) - base))}${row('상한가', F(Math.floor(base * 1.3 / t) * t), 'up')}${row('하한가', F(Math.ceil(base * 0.7 / t) * t), 'dn')}<hr>${row('거래비용', F(s.price * (FEE * 2 + TAX)))}</div>
    <div class="exe"><div class="hd"><span>체결강도</span><span class="${b.power >= 100 ? 'up' : 'dn'}">${b.power.toFixed(2)}%</span></div>${b.exe.slice(0, 11).map(e => `<div class="rw"><span class="${cls(r(e.p))}">${F(e.p)}</span><span class="${e.buy ? 'up' : 'dn'}">${F(e.q)}</span></div>`).join('')}</div><div>${b.bid.map(x => px(x, 'bid')).join('')}</div><div>${b.bid.map(x => `<div class="cell q bid"><i style="width:${x.q / mx * 92}%"></i>${F(x.q)}</div>`).join('')}</div></div>
    <div class="tot num"><span class="dn">${F(sum(b.ask))}</span><b>${market()}</b><span class="up">${F(sum(b.bid))}</span></div>`;
}
function ladder(s) {
  const b = getBook(s), base = s.price - s.change;
  const c = (x, k) => { const r = (x.p / base - 1) * 100; return `<div class="p ${k} ${cls(r)} ${x.p === s.price ? 'cur' : ''}">${F(x.p)}<small>${F(x.q)}</small></div>`; };
  return b.ask.slice(0, 6).reverse().map(x => c(x, 'ask')).join('') + b.bid.slice(0, 6).map(x => c(x, 'bid')).join('');
}
function maxQty(s) {
  if(!s || s.price<=0) return 0;
  if(ui.ord!==0) return st.hold.find(h=>h.c===s.code)?.q||0;
  const q=Math.floor(st.cash/(s.price*(1+FEE)));
  const next=(q+1)*s.price;
  return next+Math.round(next*FEE)<=st.cash ? q+1 : q;
}
function calc(s) { const buy = ui.ord === 0, amt = s.price * ui.qty, fee = Math.round(amt * FEE), tax = buy ? 0 : Math.round(amt * TAX); return { buy, amt, fee, tax, net: buy ? amt + fee : amt - fee - tax }; }
const sumHtml = s => { const c = calc(s); return `<div>주문금액<b>${F(c.amt)}원</b></div><div>수수료${c.buy ? '' : '·세금'}<b>${F(c.fee + c.tax)}원</b></div><div class="tt">${c.buy ? '총 매수금액' : '예상 수령액'}<b class="${c.buy ? 'up' : 'dn'}">${F(c.net)}원</b></div>`; };
function orderForm(s) {
  const buy = ui.ord === 0, m = maxQty(s), h = st.hold.find(x => x.c === s.code);
  return `<div class="fl"><span>주문단가</span><b>현재가 체결</b></div><div class="box ro"><input id="oPx" value="${F(s.price)}" readonly tabindex="-1"><span>원</span></div>
    <div class="fl"><span>${buy ? '매수' : '매도'}수량</span><span>최대 <b id="oMax">${F(m)}</b>주</span></div><div class="box"><button data-a="qty" data-i="-1">−</button><input id="oQty" inputmode="numeric" value="${ui.qty || ''}" placeholder="0"><span>주</span><button data-a="qty" data-i="1">＋</button></div>
    <div class="qk">${[10, 25, 50, 100].map(p => `<button data-a="qpct" data-i="${p}">${p === 100 ? '최대' : p + '%'}</button>`).join('')}</div><div class="sum" id="oSum">${sumHtml(s)}</div>
    <div class="fl"><span>${buy ? '예수금' : '평균매입가'}</span><b>${buy ? F(st.cash) + '원' : h ? F(h.ap) + '원' : '-'}</b></div><div class="warn" id="oWarn">${ui.qty > m ? (buy ? '예수금이 부족합니다' : '보유 수량을 넘었습니다') : ''}</div>
    <button class="cta ${buy ? 'buy' : 'sell'}" id="oBtn" data-a="submit" ${ui.qty > 0 && ui.qty <= m ? '' : 'disabled'}>${buy ? '매수' : '매도'}</button>`;
}
function syncOrder(fromInput) {
  const s = stock(code); if (!s || !$('oQty')) return;
  const m = maxQty(s); if (!fromInput) $('oQty').value = ui.qty || '';
  $('oPx').value = F(s.price); $('oMax').textContent = F(m); $('oSum').innerHTML = sumHtml(s);
  $('oWarn').textContent = ui.qty > m ? (ui.ord === 0 ? '예수금이 부족합니다' : '보유 수량을 넘었습니다') : '';
  $('oBtn').disabled = !(ui.qty > 0 && ui.qty <= m);
}
const TX = { buy: ['매수', 'up'], sell: ['매도', 'dn'], deposit: ['충전', 'up'], withdraw: ['차감', 'dn'] };
function accountHistory(){
  const symbols=new Map(st.tx.filter(t=>t.code!=='CASH').map(t=>[t.code,t.name]));
  const key=symbols.has(ui.txf)?ui.txf:'';
  const list=key ? st.tx.filter(t=>t.code===key) : st.tx;
  const holding=st.hold.find(h=>h.c===key);
  const options=[['','전체'],...symbols].map(([c,n])=>
    `<button class="chip ${key===c?'on':''}" data-a="txFilter" data-c="${esc(c)}">${c?av({code:c,name:n}):''}${esc(n)}</button>`).join('');
  const summary=holding ? `<div class="tx-report">보유 <b>${holding.q}주</b>　매입금액 <b>${F(holding.q*holding.ap)}원</b>　평균 <b>${F(holding.ap)}원</b></div>` : '';
  return `<div class="tx-filters hs" data-keep="history-filter">${options}</div>${summary}${txTable(list)}`;
}
function txTable(list){
  if(!list.length) return '<div class="empty">내역이 없습니다</div>';
  const rows=[...list].sort((a,b)=>b.date-a.date).map(t=>{
    const d=new Date(t.date),[label,style]=TX[t.type]||['',''],cash=t.code==='CASH';
    const day=t.tradeDay?t.tradeDay.replaceAll('-','.'):[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('.');
    const item=cash?'<b>예수금</b>':assetName(t.code,t.name,F(t.qty)+'주');
    return `<tr><td class="two"><small>${day}</small><br><b class="${style}">${label}</b>${t.tradeDay?'':' '+d.toTimeString().slice(0,5)}</td><td class="two">${item}</td><td class="two"><b>${F(t.price*t.qty)}원</b>${cash?'':'<br><small>'+F(t.price)+'원</small>'}</td></tr>`;
  }).join('');
  return `<table class="tb h num tx-list"><tr><th>일시<br>구분</th><th>종목명<br>수량</th><th>금액<br>단가</th></tr>${rows}</table>`;
}

/* ================= 차트 그리기 ================= */
let cd = [], cv = { n: 40, off: 0 }, showAvg = true, tip = true, chartKey = '';
async function showChart() {
  const per = ui.ch === 1 ? 'month' : [['1y', 'week', 'day'], [], ['1y', 'week']][ui.ch][ui.per] || '1y';
  const sym = ui.ch === 2 ? (ui.mk === 1 ? 'KOSDAQ' : 'KOSPI') : code, key = sym + per;
  if (key !== chartKey) { cv.off = 0; cd = []; chartKey = key; }
  const d = await loadChart(sym, per); if (key !== chartKey || !$('cv')) return;
  cd = d; paint();
}
const ma = (a, n, i, k) => { if (i < n - 1) return null; let s = 0; for (let j = i - n + 1; j <= i; j++) s += a[j][k]; return s / n; };
function paint() {
  const c = $('cv'); if (!c || !cd.length) return; $('cload').style.display = 'none';
  const W = c.clientWidth, H = c.clientHeight, dp = devicePixelRatio || 1; if (!W || !H) return;
  c.width = W * dp; c.height = H * dp; const x = c.getContext('2d'); x.scale(dp, dp);
  const AX = 60, PW = W - AX, V = Math.max(84, H * 0.25), T = 24, DH = 20, PB = H - V - DH, n = Math.min(cv.n, cd.length), e = cd.length - Math.min(cv.off, cd.length - n), b = e - n, v = cd.slice(b, e);
  const UP = '#c71721', DN = '#245ab2', M = [[5, '#c03ab0'], [10, '#22a0c4'], [20, '#e0a100'], [60, '#2f9e57'], [120, '#8b9493']], isIx = ui.ch === 2, fm = isIx ? F2 : F, font = (s, w = 500) => { x.font = `${w} ${s}px -apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif`; };
  let hi = -Infinity, lo = Infinity, hI = 0, lI = 0;
  v.forEach((r, i) => { if (r.high > hi) { hi = r.high; hI = i; } if (r.low < lo) { lo = r.low; lI = i; } });
  let mx = hi, mn = lo; M.forEach(([p]) => { for (let i = b; i < e; i++) { const m = ma(cd, p, i, 'close'); if (m) { mx = Math.max(mx, m); mn = Math.min(mn, m); } } });
  const pd = (mx - mn || 1) * 0.05; mx += pd; mn -= pd;
  const Y = p => T + 8 + (mx - p) / (mx - mn) * (PB - T - 14), st_ = PW / n, X = i => st_ * (i + 0.5), bw = Math.max(1.5, st_ * 0.64);
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.lineWidth = 1; x.textBaseline = 'middle';
  // 눈금
  font(11); x.strokeStyle = '#dde3e2'; x.setLineDash([3, 3]); x.fillStyle = '#2e3534'; x.textAlign = 'right';
  for (let i = 0; i <= 6; i++) { const p = mx - pd - (mx - mn - pd * 2) * i / 6, y = Y(p); x.beginPath(); x.moveTo(0, y); x.lineTo(PW, y); x.stroke(); x.fillText(isIx ? F2(p) : F(p), W - 4, y); }
  // 날짜
  x.setLineDash([]); x.fillStyle = '#f1f4f3'; x.fillRect(0, PB, W, DH);
  const mt = d => d.length >= 12 ? d.slice(8, 10) + ':' + d.slice(10, 12) : ui.ch === 1 ? d.slice(0, 4) + '/' + d.slice(4, 6) : d.slice(4, 6) + '/' + d.slice(6, 8);
  x.textAlign = 'center'; for (let k = 1; k <= 4; k++) { const i = Math.round(n * k / 4) - Math.ceil(n / 8); if (!v[i]) continue; x.strokeStyle = '#dde3e2'; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(X(i), T); x.lineTo(X(i), PB); x.moveTo(X(i), PB + DH); x.lineTo(X(i), H); x.stroke(); x.fillStyle = '#2e3534'; x.fillText(mt(v[i].date), X(i), PB + DH / 2); }
  x.setLineDash([]);
  // 거래량
  const vt = PB + DH + 20, vm = Math.max(...v.map(r => r.volume), 1), VY = q => H - 2 - q / vm * (H - vt - 6);
  v.forEach((r, i) => { const pc = b + i ? cd[b + i - 1].volume : r.volume; x.fillStyle = r.volume >= pc ? UP : DN; x.fillRect(X(i) - bw / 2, VY(r.volume), bw, H - VY(r.volume)); });
  // 봉
  v.forEach((r, i) => { const col = r.close >= r.open ? UP : DN; x.strokeStyle = x.fillStyle = col; x.beginPath(); x.moveTo(X(i), Y(r.high)); x.lineTo(X(i), Y(r.low)); x.stroke(); const a = Y(Math.max(r.open, r.close)); x.fillRect(X(i) - bw / 2, a, bw, Math.max(1, Y(Math.min(r.open, r.close)) - a)); });
  // 이동평균
  const line = (p, col, key, fy) => { x.strokeStyle = col; x.lineWidth = 1.1; x.beginPath(); let on = 0; for (let i = b; i < e; i++) { const m = ma(cd, p, i, key); if (m === null) continue; on++ ? x.lineTo(X(i - b), fy(m)) : x.moveTo(X(i - b), fy(m)); } x.stroke(); };
  M.forEach(([p, col]) => line(p, col, 'close', Y)); [[5, '#c03ab0'], [20, '#e0a100'], [60, '#2f9e57']].forEach(([p, col]) => line(p, col, 'volume', q => VY(Math.min(q, vm))));
  const leg = (t, y, L) => { x.textAlign = 'left'; font(11, 600); let q = 7; x.fillStyle = '#454e4d'; x.fillText(t, q, y); q += x.measureText(t).width + 6; L.forEach(([p, col]) => { x.fillStyle = col; x.fillText(p, q, y); q += x.measureText(p).width + 6; }); };
  leg('종가 단순', 12, M); leg('거래량', PB + DH + 11, [[5, '#c03ab0'], [20, '#e0a100'], [60, '#2f9e57']]);
  if (cd.fake) { x.textAlign = 'right'; font(11, 600); x.fillStyle = '#8f9998'; x.fillText('오프라인', PW - 6, 12); }
  // 최고·최저
  const last = v[n - 1].close, note = (i, p, t, col, up) => { font(11.5, 700); const s = `${t} ${fm(p)}(${pct((last / p - 1) * 100)}, ${mt(v[i].date)})`, w = x.measureText(s).width, right = X(i) + w + 18 < PW, tx = Math.max(4, Math.min(PW-w-4, right ? X(i)+15 : X(i)-15-w)), y = Y(p) + (up ? -1 : 2); x.fillStyle = 'rgba(255,255,255,.82)'; x.fillRect(tx-1, y - 7, w + 2, 14); x.fillStyle = col; x.textAlign='left'; x.fillText(s, tx, y); x.strokeStyle = col; x.beginPath(); x.moveTo(X(i) + (right ? 3 : -3), y); x.lineTo(X(i) + (right ? 13 : -13), y); x.stroke(); };
  note(hI, hi, '최고', UP, 1); note(lI, lo, '최저', DN, 0);
  // 평균매입가
  const h = !isIx && st.hold.find(q => q.c === code);
  if (showAvg && h && h.ap < mx && h.ap > mn) { x.strokeStyle = '#f0683c'; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(0, Y(h.ap)); x.lineTo(PW, Y(h.ap)); x.stroke(); x.setLineDash([]); font(10.5, 700); x.fillStyle = '#f0683c'; x.textAlign = 'left'; x.fillText('내 평균 ' + F(h.ap), 5, Y(h.ap) - 8); }
  // 현재가 표시
  const pr = n > 1 ? v[n - 2].close : last, live_ = !isIx && ui.ch === 0 && ui.per === 0 && !cv.off && stock(code), ch = live_ ? live_.changeRate : (last / pr - 1) * 100, y = Math.min(PB - 15, Math.max(T + 15, Y(last)));
  x.fillStyle = ch >= 0 ? UP : DN; x.beginPath(); x.moveTo(PW - 5, y); x.lineTo(PW + 3, y - 14); x.lineTo(W, y - 14); x.lineTo(W, y + 14); x.lineTo(PW + 3, y + 14); x.fill();
  x.fillStyle = '#fff'; x.textAlign = 'right'; font(isIx ? 10.5 : 11.5, 700); x.fillText(fm(last), W - 3, y - 6); font(10.5, 600); x.fillText(pct(ch), W - 3, y + 7);
  const K = q => q >= 1e6 ? F(q / 1000) + 'K' : F(q); font(10.5); x.fillStyle = '#2e3534'; [vm, vm / 2].forEach(q => x.fillText(K(q), W - 3, VY(q) + 6)); const lv = v[n - 1].volume, ly = Math.min(H - 9, VY(lv) + 6); x.fillStyle = '#12806a'; x.fillRect(PW, ly - 8, AX, 16); x.fillStyle = '#fff'; x.fillText(K(lv), W - 3, ly);
}
// 한 손가락은 기간 이동, 두 손가락은 보이는 봉의 수를 조절한다.
const pointers = new Map();
let drag = null;
function startGesture() {
  const [a,b]=[...pointers.values()];
  drag = !a ? null : { x:a.x, off:cv.off, n:cv.n, distance:b?Math.hypot(a.x-b.x,a.y-b.y):0 };
}
addEventListener('pointerdown', e => {
  if(e.target.id!=='cv' || pointers.size>=2) return;
  e.target.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  startGesture();
});
addEventListener('pointermove', e => {
  if(!pointers.has(e.pointerId) || !drag || !cd.length || !$('cv')) return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const [a,b]=[...pointers.values()];
  if(b){
    const scale=drag.distance/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
    cv.n=Math.max(20,Math.min(120,Math.round(drag.n*scale)));
    cv.off=Math.min(drag.off,Math.max(0,cd.length-cv.n));
  }else{
    const n=Math.min(cv.n,cd.length), step=($('cv').clientWidth-60)/n;
    cv.off=Math.max(0,Math.min(cd.length-n,drag.off+Math.round((a.x-drag.x)/step)));
  }
  paint();
});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>addEventListener(t,e=>{ if(pointers.delete(e.pointerId)) startGesture(); }));
addEventListener('resize', () => cur().s === 'chart' && paint());

/* ================= 메뉴·팝업 ================= */
const MENU = [
  ['한눈에', [['바로가기', '⭐', [['홈', 'home'], ['관심종목', 'watch'], ['현재가', 'quote'], ['주문', 'order'], ['차트', 'chart'], ['계좌', 'account'], ['뉴스', 'news']]], ['설정', '⚙️', [['환경설정', 'settings'], ['계좌 만들기', 'open']]]]],
  ['주식/파생', [['국내주식', '📈', [['관심종목', 'watch'], ['현재가', 'quote'], ['주문', 'order'], ['차트', 'chart'], ['계좌', 'account'], ['종목검색', '@search']]], ['순위정보', '🏆', [['실시간조회순위', 'watch', { t: 1 }], ['거래량상위', 'watch', { t: 2 }], ['상승률상위', 'watch', { t: 3 }], ['하락률상위', 'watch', { t: 4 }]]], ['시장정보', '🌐', [['지수차트', '@chartIdx'], ['시황 브리핑'], ['시장 동향'], ['주요뉴스', 'news']]], ['ETF/ETN', '🧺', [['ETF 현재가'], ['ETF 순위'], ['ETF 비교']]], ['해외주식', '🌎', [['해외 관심종목'], ['해외 현재가'], ['해외 주문']]], ['투자정보', '📚', [['투자자별 매매'], ['조건검색'], ['투자일지']]]]],
  ['상품', [['펀드', '🌱', [['펀드 찾기'], ['내 펀드']]], ['채권', '📜', [['국내채권'], ['해외채권'], ['내 채권']]], ['ISA', '🧰', [['ISA 소개'], ['ISA 현황']]]]],
  ['연금', [['연금저축', '🐖', [['연금 현황'], ['연금 상품']]], ['퇴직연금', '🏖️', [['IRP 소개'], ['IRP 현황']]]]],
  ['뱅킹/환전', [['예수금', '🏦', [['예수금 충전', '@cash1'], ['예수금 차감', '@cash0'], ['입출금 내역', 'account', null, 2]]], ['환전', '💱', [['환율 조회'], ['환전 신청']]]]],
  ['고객지원', [['안내', '💬', [['공지사항'], ['자주 묻는 질문'], ['화면 표시 이름', '@name']]]]]
];
let spotlight = null;
function positionSheet() {
  if (!spotlight || top_().o !== 'sheet') return;
  const { row, list } = spotlight, sheet = document.querySelector('.ssheet');
  if (!sheet || !row.isConnected) return;
  const phone = $('phone').getBoundingClientRect();
  const limit = phone.top + sheet.offsetTop - 7;
  const head = list.querySelector('.home-search');
  list.classList.toggle('pin-head', !!head && spotlight.origin < 20 && limit - phone.top > 310);
  const min = head ? head.getBoundingClientRect().bottom : list.getBoundingClientRect().top;
  if (!head) list.style.setProperty('--sheet-pad', (sheet.offsetHeight+12)+'px');
  const box = row.getBoundingClientRect();
  list.scrollTop += Math.max(0, box.bottom - limit) + Math.min(0, box.top - min);
  const pos = row.getBoundingClientRect();
  const cut = sheet.previousElementSibling;
  cut.style.top = (pos.top - phone.top) + 'px';
  cut.style.height = pos.height + 'px';
}
addEventListener('resize', positionSheet);
function quoteNotice() {
  ask('호가 정보 안내','현재가를 중심으로 위쪽에는 매도 호가가, 아래쪽에는 매수 호가가 표시됩니다.',()=>open_('trial'),{no:'닫기',yes:'계좌 안내'});
}
function practicePrompt() {
  ask('계좌 개설을 진행할까요?', '계좌 종류와 주요 기능을 먼저 확인하세요.', () => open_('trial'), { no:'닫기', yes:'계좌 둘러보기' });
}
const guideTitles = ['장 종료 후 종가를 확인해 보세요', '호가 설정 열기', '기준가와 현재가 비교하기'];
const guideCopy = ['호가 화면 오른쪽의 기준가는 전 거래일의 종가입니다.', '화면 위쪽의 더보기에서 호가 안내와 종목 정보를 선택할 수 있어요.', '가격 칸의 검은 테두리는 현재가입니다. 붉은색과 파란색은 기준가 대비 등락을 나타냅니다.'];
let firstQuote = true, firstMenu = true;
const OV = {
  trial: () => `<div class="ov full trial">${SCREENS.open(true)}</div>`,
  intro: () => `<div class="ov dim" data-a="back"><section class="sheet intro" data-a="none"><div class="h">메뉴 자동 설정<button data-a="back" aria-label="닫기">${I.x}</button></div><div class="mocktabs"><b>☰</b> 관심종목　현재가　주문　차트　계좌</div><p>일반 화면에서는 종목과 시황을, 간편 화면에서는 자주 보는 정보만 확인할 수 있어요.</p><strong>어떤 화면으로 시작할까요?</strong><div class="pair"><button data-a="mode" data-i="1">간편</button><button data-a="mode" data-i="0">일반</button></div></section></div>`,
  guide: o => `<div class="ov guide"><button aria-label="닫기" data-a="back">${I.x}</button><div><small>호가 안내　${o.i+1} / 3</small><h2>${guideTitles[o.i]}</h2><p>${guideCopy[o.i]}</p><div class="example-box">${o.i===1 ? '⋮　호가 안내' : o.i===0 ? '기준가　'+F(stock(code).price-stock(code).change) : '현재가　'+F(stock(code).price)}</div></div><div class="pair">${o.i ? `<button data-a="step" data-i="${o.i-1}">이전</button>` : ''}<button data-a="step" data-i="${o.i+1}">${o.i===2?'닫기':'다음'}</button></div></div>`,
  picker: o => `<div class="ov dim" data-a="back"><section class="sheet picker" data-a="none"><div class="h">${o.chart?'상단메뉴':'호가 설정'}<button data-a="back" aria-label="닫기">${I.x}</button></div><div>${(o.chart?['종목차트','월간차트','지수차트']:['호가 안내','체결','일별','종목정보']).map((n,i)=>`<button class="${(o.chart?ui.ch:ui.q)===i?'on':''}" data-a="${o.chart?'pickChart':'pickQuote'}" data-i="${i}">${n}</button>`).join('')}</div></section></div>`,
  custom: () => `<div class="ov dim" data-a="back"><section class="sheet customize" data-a="none"><div class="h">홈 화면 편집<button data-a="back" aria-label="닫기">${I.x}</button></div>${Object.entries(homeCards).map(([k,n])=>`<label>${n}<input type="checkbox" value="${k}" ${hiddenCards.includes(k)?'':'checked'}></label>`).join('')}<button class="cta" data-a="saveHome">일반 화면에 저장</button></section></div>`,

  menu: () => `<div class="ov full"><div class="m-hd"><div class="hd-row"><button class="nm" data-a="go" data-s="settings">${esc(st.user)}님 ${I.next}</button><span class="sp"></span>${modes()}<button data-a="service" data-i="알림" aria-label="알림">${I.bell}</button><button data-a="go" data-s="settings" aria-label="설정">${I.gear}</button><button data-a="back" aria-label="닫기">${I.x}</button></div><button class="sbar" data-a="search">메뉴, 종목 검색${I.search}</button></div>
    ${quickLinks()}
    <div class="m-tab hs" data-keep="mtab">${MENU.map((m, i) => `<button class="${i === ui.mt ? 'on' : ''}" data-a="mtab" data-i="${i}">${m[0]}</button>`).join('')}</div>
    <div class="m-bd"><div class="m-l" id="mL">${MENU[ui.mt][1].map((g, i) => `<button class="${i ? '' : 'on'}" data-a="mjump" data-i="${i}">${g[0]}</button>`).join('')}</div><div class="m-r" id="mR">${MENU[ui.mt][1].map((g, i) => `<section data-g="${i}"><h4>${g[1]} ${g[0]}</h4>${g[2].map((m, j) => `<button data-a="mitem" data-i="${i}" data-j="${j}">${m[0]}</button>`).join('')}</section>`).join('')}</div></div></div>`,
  sheet: o => { const s = stock(o.c); if (!s) return OV.search(); const w = st.watch.includes(s.code), h = st.hold.find(x => x.c === s.code); return `<div class="ov dim stock-mask" data-a="back"><div class="spot"></div><div role="dialog" aria-label="종목 정보" class="ssheet num" data-a="none"><div class="t">${av(s)}<div><b>${esc(s.name)}</b><small>${s.code} | ${s.market === 'KOSDAQ' ? '코스닥' : '코스피'}</small></div><div class="pr ${cls(s.changeRate)}">${F(s.price)}<small>${arrow(s.change)} ${F(Math.abs(s.change))} (${pct(s.changeRate)})</small></div></div>
    <div class="a"><div class="g"><button class="${w ? 'on' : ''}" data-a="star" data-c="${s.code}">${w ? I.starOn : I.star}관심</button><button data-a="memo" data-c="${s.code}">${I.memo}메모${st.memos[s.code] ? '•' : ''}</button><button data-a="notice" data-c="${s.code}">${I.bell}알림</button></div><button data-a="qgo" data-c="${s.code}" data-i="3">종목홈</button></div>
    <div class="i"><div><span>시가</span><b>${F(s.open || s.price)}</b></div><div><span>거래량</span><b>${F(s.volume || 0)}</b></div><div><span>고가</span><b>${F(s.high || s.price)}</b></div><div><span>저가</span><b>${F(s.low || s.price)}</b></div></div>
    <button class="e" data-a="${h ? 'holdingHistory' : 'ogo'}" data-c="${s.code}" data-i="0">💡 ${h ? `<span>내 보유 <b>${F(h.q)}주</b> · 수익률 <b class="${cls(s.price - h.ap)}">${pct((s.price / h.ap - 1) * 100)}</b>　거래내역 ›</span>` : '<span><b>매수</b> 가능 수량 확인하기</span>'}</button>
    <div class="f"><button data-a="qgo" data-c="${s.code}" data-i="0">호가</button><button data-a="cgo" data-c="${s.code}">차트</button><button data-a="stockNews" data-c="${s.code}">뉴스</button><button class="s" data-a="ogo" data-c="${s.code}" data-i="1">매도</button><button class="b" data-a="ogo" data-c="${s.code}" data-i="0">매수</button></div></div></div>`; },
  dialog: o => `<div class="ov dim dlg"><div class="d"><h3>${esc(o.h)}</h3>${o.m ? `<p>${esc(o.m)}</p>` : ''}${o.f || ''}<div class="f"><button data-a="back">${o.no || '취소'}</button><button data-a="yes">${o.yes || '확인'}</button></div></div></div>`,
  cash: o => `<div class="ov dim" data-a="back"><div class="sheet num" data-a="none"><div class="h">${o.i ? '예수금 충전' : '예수금 차감'}<button data-a="back" aria-label="닫기">${I.x}</button></div><div class="fl"><span>현재 예수금</span><b>${F(st.cash)}원</b></div><div class="box"><input id="cAmt" inputmode="numeric" placeholder="0"><span>원</span></div><div class="qk">${[[1e5, '+10만'], [1e6, '+100만'], [5e6, '+500만'], [1e7, '+1천만']].map(([v, n]) => `<button data-a="camt" data-i="${v}">${n}</button>`).join('')}</div><button class="cta" data-a="cashOk">${o.i ? '충전하기' : '차감하기'}</button></div></div>`,
  search: () => `<div class="ov full"><div class="m-hd" style="display:flex;align-items:center;gap:12px;padding-bottom:12px"><div class="sbar" style="margin:4px 0 0"><input class="s-in" id="sIn" placeholder="종목명, 코드, 메뉴 검색" autocomplete="off">${I.search}</div><button data-a="back" aria-label="닫기">${I.x}</button></div><div class="scroll" style="padding:0 18px" id="sRes">${searchRes('')}</div></div>`
};
const searchRes = q => { q = q.trim().toLowerCase(); const l = S.filter(s => !q || s.name.toLowerCase().includes(q) || s.code.includes(q)); return services.menuResults(q) + l.map(s => srow(s).replace('data-a="sheet"', 'data-a="qgo" data-i="0"')).join('') || '<div class="empty">검색 결과가 없습니다</div>'; };

/* ================= 그리기 ================= */
function keepScroll(root, fn, reset) {
  const m = {}; root.querySelectorAll('[data-keep]').forEach(e => { m[e.dataset.keep] = [e.scrollTop, e.scrollLeft]; });
  fn(); root.querySelectorAll('[data-keep]').forEach(e => { const p = m[e.dataset.keep]; if (p && (!reset || e.dataset.keep === 'bnav')) { e.scrollTop = p[0]; e.scrollLeft = p[1]; } });
}
function draw(reset) {
  const c = cur(), app = $('app'); keepScroll(app, () => { app.innerHTML = SCREENS[c.s](); }, reset);
  if (reset && c.s==='home' && c.scroll) app.querySelector('.home-scroll').scrollTop=c.scroll;
  const selectedTab=app.querySelector('.bhd [data-keep="tabs"] .on');
  if (reset && selectedTab) selectedTab.scrollIntoView({block:'nearest',inline:'nearest'});
  const on = app.querySelector('.bnav .on'); if (on && reset) { const p = on.parentElement; if (on.offsetLeft + on.offsetWidth > p.scrollLeft + p.clientWidth || on.offsetLeft < p.scrollLeft) p.scrollLeft = on.offsetLeft - 60; }
  if (c.s === 'service') {
    services.estimate();
    const tab=app.querySelector('.svc-tabs .on');
    if (tab) tab.parentNode.scrollLeft=tab.offsetLeft-16;
  }
  if (c.s === 'chart') showChart();
  if (c.s === 'quote' && !charts[code + '1y']) loadChart(code, '1y');
  drawOv();
}
function drawOv() {
  const t = top_(), o = $('overlay');
  if (t.o !== 'sheet' && spotlight) {
    spotlight.list.classList.remove('pin-head');
    spotlight.list.style.removeProperty('--sheet-pad');
    spotlight.list.scrollTop = spotlight.origin;
    spotlight.row.focus({ preventScroll:true });
    spotlight = null;
  }
  $('app').inert = !!t.o;
  o.innerHTML = t.o ? OV[t.o](t) : '';
  if (t.o === 'menu') $('mR').addEventListener('scroll', e => { const r=e.currentTarget; if(!r.isConnected) return; let k = 0; r.querySelectorAll('section').forEach((s, i) => { if (s.offsetTop <= r.scrollTop + 24) k = i; }); [...$('mL').children].forEach((b, i) => b.classList.toggle('on', i === k)); });
  if (t.o === "sheet") positionSheet();
  if (t.o === 'menu' && demo && firstMenu) {
    firstMenu = false;
    o.insertAdjacentHTML('beforeend', `<div id="menuIntro" class="ov dim" data-a="dismissIntro"><div class="sheet intro"><div class="h">메뉴가 새로워졌어요<button data-a="dismissIntro" aria-label="닫기">${I.x}</button></div><p>왼쪽에서 분류를 선택하거나 오른쪽을 스크롤해 원하는 메뉴를 찾으세요.</p><div class="menu-demo"><span>국내주식<br>순위정보<br>시장정보</span><b>관심종목<br>현재가<br>주문</b></div></div></div>`);
  }
  if (t.o === 'search') $('sIn').focus();
  if (t.o === 'menu') {
    const tab=o.querySelector('.m-tab .on'); if(tab)tab.parentNode.scrollLeft=Math.max(0,tab.offsetLeft-80);
  }
}
function live() { // 시세 갱신: 입력 중이거나 주문 화면이면 필요한 부분만
  const c = cur().s; if (drag || spotlight || top_().o === 'trial') return;
  if (c === 'open' || c === 'settings' || c === 'service' || (c==='news' && document.querySelector('.service details[open]'))) return;
  if (c === 'order' && $('oQty')) { const s = stock(code); if(!s) return; $('px').className = 'px num ' + cls(s.changeRate); $('px').innerHTML = pxHtml(s); $('lad').innerHTML = ladder(s); syncOrder(true); return; }
  if (c === 'chart' && $('cv')) { const s = stock(code); if (ui.ch !== 2 && s && $('px')) { $('px').className = 'px num ' + cls(s.changeRate); $('px').innerHTML = pxHtml(s); if (cd.length && ui.ch === 0 && ui.per === 0) { const l = cd[cd.length - 1]; l.close = s.price; l.high = Math.max(l.high, s.price); l.low = Math.min(l.low, s.price); paint(); } if (!cd.length) showChart(); return; } if (s && $('px')) return; }
  const app = $('app'); keepScroll(app, () => { app.innerHTML = SCREENS[c](); });
  if (c === 'chart') showChart();
}

/* ================= 동작 ================= */
let yes = null;
const ask = (h, m, fn, x = {}) => { yes = fn; open_('dialog', { h, m, ...x }); };
function submit() {
  const s = stock(code); if(!s)return; const c = calc(s), q = ui.qty; if (!(q > 0 && q <= maxQty(s))) return;
  ask(`${c.buy ? '매수' : '매도'} 주문`, `${s.name}\n${F(s.price)}원 · ${F(q)}주\n${c.buy ? '총 매수금액' : '예상 수령액'} ${F(c.net)}원\n\n이 기기의 주문 기록에 저장할까요?`, () => {
    const n = c; if (q > maxQty(s) || (c.buy && c.net > st.cash)) return toast('주문 가능 수량을 넘었습니다');
    let h = st.hold.find(x => x.c === s.code);
    if (n.buy) { st.cash -= n.net; if (h) { h.ap = (h.ap * h.q + s.price * q) / (h.q + q); h.q += q; } else st.hold.push({ c: s.code, n: s.name, ap: s.price, q }); }
    else { st.cash += n.net; h.q -= q; if (h.q <= 0) st.hold = st.hold.filter(x => x !== h); }
    st.tx.push({ code: s.code, name: s.name, type: n.buy ? 'buy' : 'sell', price: s.price, qty: q, fee:n.fee, tax:n.tax, net:n.net, date: Date.now() }); save();
    ui.qty = 0; draw(); toast(`${s.name} ${F(q)}주 ${n.buy ? '매수' : '매도'} 체결`);
  }, { yes: c.buy ? '매수하기' : '매도하기' });
}
const A = {
  trialStart: practicePrompt,
  trialExit() {
    if ($('confirmExit')) return;
    $('overlay').insertAdjacentHTML('beforeend', '<div id="confirmExit" class="ov dim dlg"><div class="d"><h3>알림</h3><p>계좌 안내를 종료하시겠습니까?</p><div class="f"><button data-a="stay">취소</button><button data-a="back">확인</button></div></div></div>');
  },
  stay: () => $('confirmExit').remove(),
  previewAccount: (d,b) => {
    const label=b.closest('.it').querySelector('b').firstChild.nodeValue;
    const info=b.closest('.it').querySelector('small').textContent;
    $('overlay').insertAdjacentHTML('beforeend', `<div id="confirmExit" class="ov dim dlg"><div class="d"><h3>${esc(label)}</h3><p>${esc(info)}<br>초기 예수금 ${F(+d.i)}원</p><div class="f"><button data-a="stay">목록</button><button data-a="back">닫기</button></div></div></div>`);
  },
  toggleDemo: () => { const url=new URL(location.href); if(demo) url.searchParams.delete('demo'); else url.searchParams.set('demo','1'); location.replace(url); },
  mode: d => { simple=!!+d.i; store.set('hero_simple',simple); if(top_().o) backThen(()=>draw()); else draw(); },
  group: d => { ui.mt=+d.i; open_('menu'); },
  custom: () => open_('custom'),
  saveHome: () => {
    hiddenCards=Array.from(document.querySelectorAll('.customize input:not(:checked)'),b=>b.value);
    store.set('hero_hidden',hiddenCards); simple=false; store.set('hero_simple',false); backThen(()=>draw());
  },
  chartMenu: () => open_('picker',{chart:true}), quoteMenu: () => open_('picker',{chart:false}),
  pickChart: d => backThen(()=>A.ctab(d)), pickQuote: d => +d.i ? backThen(()=>A.qtab(d)) : open_('guide',{i:0}),
  step: d => +d.i<3 ? open_('guide',{i:+d.i}) : demo ? quoteNotice() : back(),
  dismissIntro: () => $('menuIntro')?.remove(),
  none() {}, back, search: () => open_('search'), menu: () => open_('menu'),
  go: d => { if (d.s === 'order' && demo) return practicePrompt(); if(d.s==='chart' && cur().s==='quote') { ui.ch=0; ui.per=0; } if (d.s === 'order') { ui.ord=0; ui.qty=0; }
    if (d.s === 'account') {ui.acc=+(d.acc||0);ui.txf='';}
    if (d.s === 'watch') {ui.market='';ui.sort='';}
    go(d.s, d.t ? { t: +d.t } : {}); }, news: () => go('news'),
  ui: d => { ui[d.k] = +d.i; draw(); }, bubble: () => { bubble = false; draw(); }, tip: () => { tip = false; draw(); },
  holdingHistory: d => {ui.acc=1;ui.txf=d.c;go('account');},
  txFilter: d => {ui.txf=d.c; draw();},
  sheet: (d,row) => {
    if(!stock(d.c)) return A.search();
    const list=row.closest('.scroll');
    if (list) spotlight={row,list,origin:list.scrollTop};
    pick(d.c); open_('sheet', { c: d.c });
  },
  qgo: d => { pick(d.c); ui.q = +d.i; go('quote'); }, cgo: d => { pick(d.c); ui.ch = 0; ui.per = 0; go('chart'); }, ogo: d => { if (demo) return practicePrompt(); pick(d.c); ui.ord = +d.i; ui.qty = 0; go('order'); }, toOrder: () => { if (demo) return practicePrompt(); ui.ord = 0; ui.qty = 0; go('order'); },
  star: d => { const i = st.watch.indexOf(d.c); i < 0 ? st.watch.push(d.c) : st.watch.splice(i, 1); store.set('hls4_watch', st.watch); toast(i < 0 ? '관심종목에 추가했습니다' : '관심종목에서 뺐습니다'); live(); if (cur().s === 'order' || cur().s === 'chart') draw(); else drawOv(); },
  memo: d => ask('종목 메모', '', () => { const v = memoV.trim(); if (v) st.memos[d.c] = v; else delete st.memos[d.c]; store.set('hls4_memos', st.memos); toast('메모를 저장했습니다'); }, { yes: '저장', f: `<textarea id="memo" maxlength="300" placeholder="메모를 입력하세요">${esc(memoV = st.memos[d.c] || '')}</textarea>` }),
  name: () => ask('화면에 표시할 이름', '', () => { st.user = memoV.trim() || '사용자'; store.set('onsae_user', st.user); draw(); }, { yes: '저장', f: `<input class="in" id="memo" maxlength="12" value="${esc(memoV = st.user)}">` }),
  yes: () => { const f = yes; yes = null; backThen(f || (() => {})); },
  wtab: d => { cur().t = +d.i; draw(true); }, qtab: d => { ui.q = +d.i; draw(true); }, otab: d => { ui.ord = +d.i; ui.qty = 0; draw(true); }, atab: d => { ui.acc = +d.i; ui.txf=''; draw(true); }, ctab: d => { ui.ch = +d.i; ui.per = 0; cd = []; draw(true); },
  per: d => { ui.per = +d.i; cd = []; draw(); }, avg: () => { showAvg = !showAvg; draw(); }, zoom: d => { cv.n = Math.max(20, Math.min(120, cv.n - d.i * 20)); paint(); },
  swapIdx: () => { ui.mk = ui.mk ? 0 : 1; cd = []; draw(); }, idx: d => { ui.mk = +d.i; ui.ch = 2; ui.per = 0; go('chart'); }, chartIdx: () => { ui.ch = 2; ui.per = 0; ui.mk = 0; go('chart'); },
  qty: d => { ui.qty = Math.max(0, ui.qty + +d.i); syncOrder(); }, qpct: d => { ui.qty = Math.floor(maxQty(stock(code)) * d.i / 100); syncOrder(); }, submit,
  cash: d => open_('cash', { i: +d.i }),
  camt: d => {
    const raw=$('cAmt').value.replace(/,/g,'');
    if (!/^\d*$/.test(raw)) return toast('금액은 양의 정수로 입력하세요');
    const v=Number(raw)+Number(d.i);
    if (v>1e12) return toast('한 번에 1조원까지 입력할 수 있습니다');
    $('cAmt').value=F(v);
  },
  cashOk: () => {
    const raw=$('cAmt').value.replace(/,/g,''), v=Number(raw), inn=top_().i;
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(v) || v<=0) return toast('금액은 양의 정수로 입력하세요');
    if (inn && !Number.isSafeInteger(st.cash+v)) return toast('입력 가능한 금액을 초과했습니다');
    if (!inn && v>st.cash) return toast('예수금보다 큰 금액입니다');
    if (v>1e12) return toast('한 번에 1조원까지 입력할 수 있습니다');
    backThen(()=>{
      st.cash+=inn?v:-v;
      st.tx.push({code:'CASH',name:'예수금',type:inn?'deposit':'withdraw',price:1,qty:v,date:Date.now()});
      save();draw();toast(`${F(v)}원 ${inn?'충전':'차감'} 완료`);
    });
  },
  newAcc: d => ask('새 계좌를 만들까요?', `지금의 보유종목, 예수금, 거래내역은 모두 지워지고 되돌릴 수 없습니다.\n초기 예수금 ${F(+d.i)}원으로 새로 시작합니다.`, () => { st.hold = []; st.cash = +d.i; st.tx = [{ code: 'CASH', name: '예수금 충전', type: 'deposit', price: 1, qty: +d.i, date: Date.now() }]; save(); ui.acc = 0; go('account'); toast('새 계좌를 만들었습니다'); }, { yes: '만들기' }),
  mtab: d => { ui.mt = +d.i; const l = document.querySelector('[data-keep=mtab]').scrollLeft; drawOv(); document.querySelector('[data-keep=mtab]').scrollLeft = l; }, mjump: d => { $('mR').scrollTo({ top: $('mR').querySelector(`[data-g="${d.i}"]`).offsetTop, behavior: 'smooth' }); },
  reload: () => { Object.keys(charts).forEach(k => { charts[k].t = 0; }); loadPrices(); loadIdx(); loadNews(); if (cur().s === 'chart') showChart(); toast('새로고침했습니다'); },
  replay: () => location.reload()
};
let memoV = '';
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset,b); });
document.addEventListener('change', e => {
  const k=e.target.dataset.filter;
  if(k==='market' || k==='sort') {ui[k]=e.target.value; draw(true);}
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'oQty') {
    const valid = /^\d{0,9}$/.test(t.value);
    ui.qty = valid ? Number(t.value) : 0;
    syncOrder(true);
    if(!valid) $('oWarn').textContent = '수량은 양의 정수로 입력하세요';
  }
  if (t.id === 'cAmt') {
    const v = t.value.replace(/,/g,'');
    if (/^\d{1,13}$/.test(v)) t.value=F(Number(v));
  }
  if (t.id === 'sIn') $('sRes').innerHTML = searchRes(t.value);
  if (t.id === 'memo') memoV = t.value;
});

/* ================= 시작 ================= */
async function splash() {
  const root=$('splash'), bar=$('spBar'), fill=bar.querySelector('i'), num=bar.querySelector('em');
  const begin=performance.now(), duration=demo?2550:1550;
  const waitFor=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  let target=10, current=0;
  function render(now){
    const capped=Math.min(target,100*(now-begin)/duration);
    current=Math.max(current,Math.min(capped,current+Math.max(1,(capped-current)*.2)));
    const value=Math.floor(current);
    bar.setAttribute('aria-valuenow',String(value));
    fill.style.transform='scaleX('+current/100+')';
    num.textContent=value+'%';
    if(value<100) requestAnimationFrame(render);
    else setTimeout(()=>{
      root.classList.add('hide');
      setTimeout(()=>{root.remove();ready();},330);
    },290);
  }
  requestAnimationFrame(render);
  const step=async (task,weight)=>{
    try { await task; } catch {} finally { target+=weight; }
  };
  const seed=preload();
  const pending=Promise.all([
    step($('spImage').decode(),14),step(seed,26),
    step(seed.then(loadPrices),25),step(loadIdx(),12),step(loadNews(),8)
  ]);
  // 로컬 시세가 있으면 원격 요청이 느려도 홈을 먼저 연다.
  await Promise.race([pending,waitFor(2600)]);
  if(!S.length) await Promise.race([pending,waitFor(3000)]);
  target=100;
}
function ready() {
  if (demo && !top_().o) open_('intro');
}
if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(r => r.forEach(x => x.unregister())).catch(() => {});

async function preload() {
  if (!S.length) S = store.get('onsae_prices', []);
  if (!idx.length) idx = store.get('onsae_idx', []);
  try {
    const sample = await getJ('/sample.json');
    if (!S.length) S=sample.prices;
    if (!idx.length) idx=sample.indices;
  } catch {}
  if (!S.length) return;
  offline=true;
  S.forEach((s,i) => views[s.code] = 2800 - 49*i);
  live();
}
const services = installServices();
draw(true); splash();
setInterval(loadPrices, 7000); setInterval(loadIdx, 30000); setInterval(loadNews, 300000);
setInterval(() => { // 호가·체결 움직임
  const s = stock(code), c = cur().s; if (!s || top_().o) return; moveBook(getBook(s));
  if (c === 'quote' && ui.q === 0 && $('hoga')) $('hoga').innerHTML = hoga(s);
  if (c === 'order' && $('lad')) $('lad').innerHTML = ladder(s);
}, 1200);
setInterval(() => { tickN++; newsN++; if ($('tick')) $('tick').innerHTML = tickBar(); if ($('liveNews')) $('liveNews').innerHTML = liveNews(); }, 4000);
