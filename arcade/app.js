// 平台的畫面和流程。遊戲清單在 games.js，平常加遊戲不用改這個檔案。
const $ = id => document.getElementById(id), KEY = 'arcade';
let S = {}; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
S.fav = Array.isArray(S.fav) ? S.fav : []; S.last = S.last && typeof S.last === 'object' ? S.last : {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const days = d => (Date.now() - new Date(d + 'T00:00:00')) / 864e5, badge = g => days(g.added) < 7 ? '新' : days(g.updated) < 7 ? '更新' : '';
const progress = g => { try { return g.progress?.() || ''; } catch { return ''; } };
const DESKTOP = window.chrome?.webview; // 桌面版程式才有
let type = 'all', slide = 0, timer = 0;

function when(t) { const m = (Date.now() - t) / 6e4; return m < 60 ? '剛剛玩過' : m < 1440 ? `${Math.floor(m / 60)} 小時前玩過` : `${Math.floor(m / 1440)} 天前玩過`; }
function list() {
  const q = $('q').value.trim().toLowerCase();
  let a = GAMES.filter(g => !q || [g.name, g.type, ...g.tags].join(' ').toLowerCase().includes(q));
  if (q) return a;
  if (type === 'recent') return a.filter(g => S.last[g.id]).sort((x, y) => S.last[y.id] - S.last[x.id]);
  if (type === 'fav') return a.filter(g => S.fav.includes(g.id));
  return type === 'all' ? a : a.filter(g => g.type === type);
}
function types() {
  const count = {}; for (const g of GAMES) count[g.type] = (count[g.type] || 0) + 1;
  const rows = [['all', '全部遊戲', GAMES.length], ['recent', '最近玩過', GAMES.filter(g => S.last[g.id]).length], ['fav', '我的最愛', GAMES.filter(g => S.fav.includes(g.id)).length], ...Object.entries(count).map(([t, n]) => [t, t, n])];
  $('types').replaceChildren(...rows.map(([id, name, n]) => { const b = el('button', '', name); b.type = 'button'; b.append(el('i', '', n)); b.setAttribute('aria-pressed', id === type && !$('q').value.trim()); b.onclick = () => { type = id; $('q').value = ''; location.hash = ''; draw(); }; return b; }));
}
function draw() {
  types(); const q = $('q').value.trim(), a = list();
  $('heading').textContent = q ? `搜尋「${q}」` : { all: '全部遊戲', recent: '最近玩過', fav: '我的最愛' }[type] || type;
  $('banner').hidden = !!q || type !== 'all';
  const tiles = a.map(g => {
    const li = el('li'), b = el('button', 'tile'), im = el('img'), pic = el('span', 'pic'), s = el('button', 'star', '★'), on = S.fav.includes(g.id);
    b.type = s.type = 'button'; im.src = g.icon; im.alt = ''; pic.append(im); const t = badge(g); if (t) pic.append(el('em', '', t));
    b.append(pic, el('b', '', g.name), el('small', '', S.last[g.id] ? when(S.last[g.id]) : g.type)); b.onclick = () => play(g);
    s.setAttribute('aria-pressed', on); s.setAttribute('aria-label', (on ? '取消最愛：' : '加入最愛：') + g.name);
    s.onclick = () => { S.fav = on ? S.fav.filter(i => i !== g.id) : [...S.fav, g.id]; save(); draw(); document.querySelector(`[data-star="${g.id}"]`)?.focus(); }; s.dataset.star = g.id;
    li.append(b, s); return li;
  });
  if (type === 'all' && !q) { const li = el('li', 'soon'); li.append(el('span', 'pic', '＋'), el('b', '', '下一款遊戲'), el('small', '', '開發中')); tiles.push(li); }
  $('grid').replaceChildren(...tiles);
  $('empty').hidden = tiles.length > 0; $('empty').textContent = q ? '找不到這個遊戲，換個字試試。' : type === 'fav' ? '按遊戲右上角的星星，就會收在這裡。' : '還沒有玩過的遊戲。';
}
function banner() {
  const g = GAMES[slide % GAMES.length], box = $('banner'), im = el('img'), d = el('div', 'txt'), go = el('button', 'go', S.last[g.id] ? '繼續玩' : '開始玩'), p = progress(g), tags = el('p', 'tags');
  im.src = g.cover; im.alt = ''; go.type = 'button'; go.onclick = () => play(g); g.tags.forEach(t => tags.append(el('span', '', t)));
  d.append(el('h1', '', g.name), el('p', '', g.intro), tags); if (p) d.append(el('p', 'prog', p)); d.append(go);
  const dots = el('div', 'dots'); if (GAMES.length > 1) GAMES.forEach((x, i) => { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', x.name); b.setAttribute('aria-current', i === slide % GAMES.length); b.onclick = () => { slide = i; banner(); }; dots.append(b); });
  box.replaceChildren(im, d, dots); clearTimeout(timer);
  if (GAMES.length > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) timer = setTimeout(() => { if (!box.matches(':hover,:focus-within')) slide++; banner(); }, 7000);
}
function news() {
  $('newsList').replaceChildren(...NEWS.map(n => { const li = el('li'), g = GAMES.find(g => g.id === n.game), d = el('div'); if (g) { const im = el('img'); im.src = g.icon; im.alt = ''; li.append(im); } d.append(el('b', '', n.title), el('p', '', n.text), el('small', '', `${n.date.replaceAll('-', '/')}${g ? '　' + g.name : ''}`)); li.append(d); return li; }));
}

// ---------- 開遊戲：電腦在平台裡玩，手機直接打開遊戲頁，畫面比較大 ----------
function play(g) {
  S.last[g.id] = Date.now(); save();
  if (!DESKTOP && (innerWidth <= 700 || innerHeight <= 500)) location.href = g.url; else location.hash = 'play=' + g.id;
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1)), g = h.startsWith('play=') && GAMES.find(g => g.id === h.slice(5));
  $('play').hidden = !g; $('body').inert = document.querySelector('header').inert = !!g;
  if (g) { S.last[g.id] = Date.now(); save(); $('playName').textContent = document.title = g.name; $('frame').src = g.url; $('frame').onload = () => $('frame').contentWindow?.focus(); return; }
  if ($('frame').getAttribute('src')) $('frame').removeAttribute('src'), $('frame').replaceWith($('frame').cloneNode()); // 離開就關掉遊戲，音樂也會停
  document.title = '幼稚園遊戲站'; const n = h === 'news'; $('newsView').hidden = !n; $('lobby').hidden = n;
  for (const a of document.querySelectorAll('nav a')) a.setAttribute('aria-current', (a.dataset.tab === 'news') === n ? 'page' : 'false');
  draw(); banner();
}
$('back').onclick = () => { location.hash = ''; };
$('full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : $('play').requestFullscreen?.(); };
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? '離開全螢幕' : '全螢幕'; });
$('q').oninput = () => { if (location.hash) location.hash = ''; draw(); };
DESKTOP?.addEventListener('message', e => { if (e.data === 'update-ready') $('update').hidden = false; });
$('update').onclick = () => DESKTOP?.postMessage('apply-update');
addEventListener('keydown', e => { if (e.key === 'F11' && DESKTOP) { e.preventDefault(); if (!$('play').hidden) $('full').click(); } });
addEventListener('hashchange', route); addEventListener('pageshow', e => e.persisted && route());
news(); route();
