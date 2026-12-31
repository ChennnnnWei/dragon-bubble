// 平台的畫面和流程，收藏庫是大圖示，操作方式像 Steam：點一下看介紹，點兩下直接打開，右鍵有選單。
// 遊戲清單在 games.js，平常加遊戲不用改這個檔案。
const VER = new URL(document.currentScript.src).search; // 內容版本，接在網址後面，更新後才不會讀到暫存的舊檔
const $ = id => document.getElementById(id), KEY = 'arcade';
let S = {}; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
S.fav = Array.isArray(S.fav) ? S.fav : []; for (const k of ['last', 'time']) S[k] = S[k] && typeof S[k] === 'object' ? S[k] : {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const pic = (src, cls = '') => { const i = el('img', cls); i.src = src + VER; i.alt = ''; return i; };
const button = (text, cls, fn, off = false) => { const b = el('button', cls, text); b.type = 'button'; b.disabled = off; b.onclick = fn; return b; };
const DESKTOP = window.chrome?.webview, HOST = DESKTOP ? Number(new URLSearchParams(location.search).get('host')) || 1 : 0; // 桌面版程式的版本，0 是一般瀏覽器
// 程式（exe）的版本：1.3 以後會自己報，之前的從網址分辨
const ARGS = new URLSearchParams(location.search), PROGRAM = !DESKTOP ? '' : ARGS.get('app') || (HOST < 2 ? '1.0' : ARGS.has('t') ? '1.2' : '1.1'), TITLE = `幼稚園遊戲站 v${VERSION}`;

// ---------- 亮色和暗色：沒選過就跟著電腦的設定，index.html 開頭會先套用，畫面才不會閃 ----------
const DARK = matchMedia('(prefers-color-scheme:dark)');
function theme() { const t = S.theme || (DARK.matches ? 'dark' : 'light'), b = $('theme'); document.documentElement.dataset.theme = t; b.setAttribute('aria-checked', t === 'dark'); b.title = t === 'dark' ? '換成亮色' : '換成暗色'; }
$('theme').onclick = () => { S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; save(); theme(); }; DARK.addEventListener('change', theme); theme();

// ---------- LOGO：5 種風格輪流漸變。打開桌面版時先在中間放大漸變一次 ----------
function logos(box, wait, fade, n) {
  const im = [1, 2, 3, 4, 5].map(i => pic(`img/logo-${i}.webp`)); im[n].classList.add('on'); box.append(...im);
  setInterval(() => {
    n = (n + 1) % 5; const old = box.querySelector('.on'), now = im[n]; old.classList.remove('on'); old.classList.add('old'); now.classList.add('on'); // 新的疊在舊的上面變清楚，中間才不會變暗
    now.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, easing: 'ease-in-out' }).onfinish = () => old.classList.remove('old');
  }, wait);
}
logos(document.querySelector('#logo .logos'), 4000, 1600, 2);
if (DESKTOP && !location.hash && !sessionStorage.getItem('intro')) { // 開場全部 0.5 秒：漸變一次，然後淡出
  const d = $('intro'), im = [2, 3].map(i => pic(`img/logo-${i}.webp`, 'on')); sessionStorage.setItem('intro', 1); d.firstChild.append(...im); d.hidden = false; d.onclick = () => d.remove();
  im[1].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-in-out' }); d.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 370, duration: 130, fill: 'forwards' }).onfinish = () => d.remove();
} else $('intro').remove();
const SELF = !!PROGRAM && !newer('1.7', PROGRAM); // v1.7 以後的程式會自己更新
$('ver').textContent = 'v' + VERSION; $('foot').textContent = `平台 v${VERSION}` + (PROGRAM ? `　程式 v${PROGRAM}` : '') + (oldProgram() ? `（有新程式 v${PROGRAM_NEW}）` : '');
const kind = g => TOOLS.includes(g) ? 'tools' : g.cat || 'games'; // 遊戲放在哪個分頁：games.js 的 cat，不寫就是一般遊戲
const TABS = { games: GAMES.filter(g => !g.cat), card: GAMES.filter(g => g.cat === 'card'), board: GAMES.filter(g => g.cat === 'board'), tools: TOOLS }, HEAD = { games: '我的遊戲', card: '紙牌與益智', board: '棋類遊戲', tools: '我的小工具' };
const find = id => [...GAMES, ...TOOLS].find(x => x.id === id);
let tab = 'games', picked = {}, helper = null, playing = null;

// ---------- 收藏庫：最愛在最前面，再來是最近玩過的 ----------
const sorted = t => [...TABS[t]].sort((a, b) => S.fav.includes(b.id) - S.fav.includes(a.id) || (S.last[b.id] || 0) - (S.last[a.id] || 0));
const current = () => find(picked[tab]) || sorted(tab)[0];
const isNew = g => (Date.now() - new Date(g.added + 'T00:00:00')) / 864e5 < 7 && !S.last[g.id];
const isGame = g => GAMES.includes(g);
function pick(g) { if (current() === g) return; picked[tab] = g.id; for (const b of document.querySelectorAll('.tile')) b.setAttribute('aria-current', b.dataset.id === g.id); page(); }
function open_(g) { pick(g); if (isGame(g)) play(g); else { const m = tool().main; if (m && !m.disabled) m.click(); } }
function like(g) { S.fav = S.fav.includes(g.id) ? S.fav.filter(i => i !== g.id) : [...S.fav, g.id]; save(); draw(); }
function list() {
  const q = $('q').value.trim().toLowerCase(), now = current(), a = sorted(tab).filter(g => !q || [g.name, ...g.tags].join(' ').toLowerCase().includes(q));
  $('heading').textContent = HEAD[tab]; $('find').hidden = TABS[tab].length < 8;
  $('list').replaceChildren(...a.map(g => {
    const li = el('li'), b = button('', 'tile', () => pick(g)), box = el('span', 'pic'), tag = g.id === 'tad-helper' && outdated() ? '需要更新' : isNew(g) ? '新' : '';
    box.append(pic(g.icon)); if (tag) box.append(el('i', tag === '新' ? 'tag new' : 'tag', tag)); if (S.fav.includes(g.id)) box.append(el('i', 'heart', '★'));
    b.append(box, el('b', '', g.name)); b.dataset.id = g.id; b.setAttribute('aria-current', g === now); b.ondblclick = () => open_(g);
    b.oncontextmenu = e => { e.preventDefault(); pick(g); menu(g, e.clientX, e.clientY); }; li.append(b); return li;
  }));
  if (!a.length) $('list').append(el('li', 'none', '找不到，換個字試試。'));
}

// ---------- 右鍵選單 ----------
function menu(g, x, y) {
  const t = isGame(g) ? null : tool(), main = t ? t.main : button(S.last[g.id] ? '繼續玩' : '開始玩', '', () => play(g)), items = [main, ...(t ? [...t.more, ...t.extra] : []), button(S.fav.includes(g.id) ? '取消最愛' : '加入最愛', '', () => like(g))].filter(Boolean);
  for (const b of items) { b.className = ''; b.setAttribute('role', 'menuitem'); b.addEventListener('click', shut); }
  const m = $('menu'); m.replaceChildren(...items); m.hidden = false; m.style.left = Math.max(4, Math.min(x, innerWidth - m.offsetWidth - 4)) + 'px'; m.style.top = Math.max(4, Math.min(y, innerHeight - m.offsetHeight - 4)) + 'px'; m.querySelector('button:enabled')?.focus();
}
function shut() { $('menu').hidden = true; }
addEventListener('pointerdown', e => { if (!$('menu').contains(e.target)) shut(); }); addEventListener('blur', shut); addEventListener('resize', shut);
$('menu').onkeydown = e => {
  if (e.key === 'Escape') { shut(); document.querySelector('.tile[aria-current=true]')?.focus(); return; }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); const b = [...$('menu').querySelectorAll('button:enabled')]; b[(b.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : b.length - 1)) % b.length].focus();
};

// ---------- 上面的大圖和大按鈕 ----------
function ago(t) { if (!t) return '還沒玩過'; const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d < 1 ? '今天' : d < 2 ? '昨天' : d < 30 ? `${d} 天前` : new Date(t).toLocaleDateString('zh-TW'); }
function spent(s = 0) { return s < 60 ? '不到 1 分鐘' : s < 3600 ? `${Math.floor(s / 60)} 分鐘` : `${(s / 3600).toFixed(1)} 小時`; }
function page() {
  const g = current(), game = isGame(g), hero = el('div', 'hero'), act = el('div', 'act'), facts = el('dl'), txt = el('div', 'txt'), tags = el('ul', 'tags'), on = S.fav.includes(g.id);
  g.tags.forEach(t => tags.append(el('li', '', t))); txt.append(el('h1', '', g.name), el('p', '', g.intro), tags); const cover = pic(g.cover); if (g.focus) cover.style.objectPosition = g.focus; const shot = el('div', 'shot'); shot.append(cover); hero.append(txt, shot);
  let main, more = [], rows = [], note = '', bad = '';
  if (game) {
    let p = null; try { p = g.progress?.(); } catch {}
    main = button(S.last[g.id] ? '繼續玩' : '開始玩', 'go', () => play(g)); rows = [['上次玩', ago(S.last[g.id])], ['遊玩時間', S.last[g.id] ? spent(S.time[g.id]) : '0 分鐘'], ...(p ? [p] : []), ['版本', 'v' + g.version]];
  } else ({ main, more, rows, note, bad } = tool());
  for (const [k, v] of rows) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); facts.append(d); }
  const star = button('★', 'star', () => { like(g); document.querySelector('.star').focus(); }); star.setAttribute('aria-pressed', on); star.title = on ? '取消最愛' : '加入最愛'; star.setAttribute('aria-label', star.title);
  if (main) act.append(main); act.append(facts, star); const m = el('div', 'more'); m.append(...more);
  $('page').replaceChildren(hero, act, ...(note ? [el('p', 'note', note)] : []), ...(bad ? [el('p', 'note bad', bad)] : []), ...(more.length ? [m] : []));
  $('newsBox').hidden = !g.news.length; $('news').replaceChildren(...g.news.map(x => { const li = el('li'); li.append(el('time', '', x.date.replaceAll('-', '/')), el('b', '', x.title), el('p', '', x.text)); return li; }));
}
// ---------- 意見回饋&BUG：表格和截圖都在 Google 雲端，網址在 games.js ----------
function feedback() {
  const txt = el('div', 'txt'), steps = el('ol', 'steps'), act = el('div', 'act'), facts = el('dl'), link = (text, url, cls) => { const a = el('a', cls, text); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
  for (const [t, d] of [['打開表格，填一列', '選「意見回饋」或「BUG」，再選是哪一款遊戲或平台問題，然後寫下內容。'], ['有截圖就上傳', '把圖片拖進截圖資料夾，需要登入 Google 帳號。'], ['填上截圖的檔名', '回到表格，把檔名填進「截圖」欄。處理進度也會寫在同一列。']]) { const li = el('li'); li.append(el('b', '', t), el('p', '', d)); steps.append(li); }
  for (const [k, v] of [['平台版本', 'v' + VERSION], ...(PROGRAM ? [['程式版本', 'v' + PROGRAM]] : [])]) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); facts.append(d); }
  txt.append(el('h1', '', '意見回饋&BUG'), el('p', '', '想到什麼建議，或是遇到什麼問題，都寫在這裡。表格是公開的，請不要填個人資料。'), steps);
  act.append(link('打開表格', FEEDBACK.form, 'go'), link('上傳截圖', FEEDBACK.shots, 'go second'), facts); $('page').replaceChildren(txt, act);
}
function draw() {
  const fb = tab === 'feedback'; $('shelf').hidden = fb;
  for (const a of document.querySelectorAll('nav a')) { a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'); a.hidden = a.dataset.tab !== 'feedback' && !TABS[a.dataset.tab].length; } // 還沒有東西的分頁先不顯示
  $('toolDot').hidden = !outdated(); if (fb) { $('newsBox').hidden = true; feedback(); return; } list(); page();
}

// ---------- 小幫手：找檔案、查版本和更新由桌面版程式做，這裡只負責顯示 ----------
const askTool = () => HOST >= 2 && DESKTOP.postMessage('tool-status');
function oldProgram() { return !!PROGRAM && !SELF && newer(PROGRAM_NEW, PROGRAM); }
function newer(a, b) { const [x, y] = [a, b].map(v => v.split('.').map(Number)); return (x[0] - y[0] || x[1] - y[1]) > 0; }
function outdated() { return !!(helper?.have && helper.latest && newer(helper.latest, helper.have)); }
function tool() {
  const t = helper, old = outdated(), b = (name, cmd, cls = 'plain', off = false) => button(name, cls, () => DESKTOP.postMessage(cmd), off);
  if (HOST < 2) return { rows: [], more: [], extra: [], note: HOST ? `你的程式是 v${PROGRAM}，要換成 v1.2 以上才能用小工具。` : '小工具要用桌面版平台才能打開。' };
  if (!t) return { main: b('尋找中…', '', 'go', true), rows: [], more: [], extra: [] };
  const rows = [['你的版本', t.have ? 'v' + t.have : '還沒安裝'], ['最新版本', t.latest ? 'v' + t.latest : t.checking ? '檢查中…' : '查不到']];
  const main = t.busy ? b(t.have ? '更新中…' : '安裝中…', '', 'go', true) : !t.have ? b('安裝', 'tool-install', 'go') : old ? b('更新', 'tool-install', 'go warn') : t.running ? b('執行中', '', 'go', true) : b('打開', 'tool-open', 'go');
  const more = t.busy ? [] : t.have ? old && !t.running ? [b('先不更新，直接打開', 'tool-open')] : [] : [b('我已經有了，選位置', 'tool-pick')];
  const extra = t.have && !t.busy ? [b('打開資料夾', 'tool-folder'), b('換位置', 'tool-pick')] : []; // 只放在右鍵選單
  return { main, more, extra, rows, note: old && !t.busy ? `小幫手需要更新：v${t.have} 可以更新到 v${t.latest}。` : '', bad: t.trouble || '' };
}
DESKTOP?.addEventListener('message', e => {
  const m = String(e.data); if (m === 'update-ready') { ready = true; notice(); return; }
  if (m.startsWith('program-ready:')) { program = m.slice(14); notice(); return; }
  if (m.startsWith('program-failed:')) { program = ''; trouble = m.slice(15); notice(); return; }
  if (m === 'update-failed') return; // 下次檢查會再試
  if (!m.startsWith('tool:') || m === 'tool:' + JSON.stringify(helper)) return;
  helper = JSON.parse(m.slice(5)); $('toolDot').hidden = !outdated(); if (tab === 'tools') draw();
});

// ---------- 更新提醒：開著時每 5 分鐘檢查一次，從別的視窗切回來也會檢查 ----------
// 程式 v1.4 以後能直接下載，舊程式只在打開時下載，所以請使用者重開
const NOW = Number(VER.slice(3)) || 0, PULL = !!PROGRAM && !newer('1.4', PROGRAM), FEED = 'https://chennnnnwei.github.io/dragon-bubble/arcade/update.json';
let program = '', trouble = '', ready = false, latest = null, later = '', looked = 0;
async function look() {
  if (!DESKTOP || !NOW || Date.now() - looked < 6e4) return; looked = Date.now(); if (SELF) DESKTOP.postMessage('check-update'); // 程式會一起查平台和程式
  try {
    const m = await (await fetch(`${FEED}?t=${looked}`, { cache: 'no-store' })).json(); if (!(m.version > NOW)) return;
    latest = m; if (SELF) notice(); else if (PULL) DESKTOP.postMessage('check-update'); else notice();
  } catch {} // 沒有網路，下次再試
}
function notice() {
  if (trouble) {
    $('noticeTitle').textContent = '程式沒有更新成功'; $('noticeText').textContent = trouble; $('noticeGo').hidden = true; $('noticeNo').textContent = '知道了'; $('notice').hidden = !!playing;
    $('noticeNo').onclick = () => { trouble = ''; $('notice').hidden = true; notice(); }; return;
  }
  const any = ready || !!program;
  if (!any && !(latest && !PULL)) { // 平台沒有新版，再看程式是不是舊的
    if (!oldProgram() || playing || S.program === PROGRAM_NEW) { $('notice').hidden = true; return; }
    $('noticeTitle').textContent = `程式有新版 v${PROGRAM_NEW}`; $('noticeText').textContent = `${PROGRAM_NOTE}你的程式是 v${PROGRAM}，要重新下載才會換。下載檔在雲端的「幼稚園遊戲站」資料夾。`;
    $('noticeGo').hidden = true; $('noticeNo').textContent = '知道了'; $('notice').hidden = false; $('noticeNo').onclick = () => { S.program = PROGRAM_NEW; save(); $('notice').hidden = true; }; return;
  }
  const id = `${ready}${latest?.version || ''}${program}`; $('update').hidden = !any; $('playNew').hidden = false;
  $('noticeTitle').textContent = !ready && program ? `程式有新版 v${program}` : latest?.app ? `平台有新版 v${latest.app}` : '平台有新版'; $('noticeText').textContent = [ready || !program ? latest?.note : '', program ? '按更新後，平台會自動關掉再打開。' : ready ? '' : '請關掉平台再打開，就會下載新版。'].filter(Boolean).join(' ');
  $('noticeGo').hidden = !any; $('noticeNo').textContent = any ? '晚點' : '知道了'; $('notice').hidden = !!playing || later === id; $('noticeNo').onclick = () => { later = id; $('notice').hidden = true; };
}
$('update').onclick = $('noticeGo').onclick = () => DESKTOP?.postMessage('apply-update');
if (DESKTOP) { setTimeout(look, PULL ? 3000 : 9e4); setInterval(look, 3e5); addEventListener('focus', () => looked && look()); }

const watch = () => { if (tab === 'tools' && !playing) askTool(); };
setInterval(watch, 15000); setInterval(askTool, 18e5); addEventListener('focus', watch);

// ---------- 開遊戲：電腦在平台裡玩，手機瀏覽器直接打開遊戲頁，畫面比較大 ----------
function play(g) {
  if (!DESKTOP && (innerWidth <= 700 || innerHeight <= 500)) { S.last[g.id] = Date.now(); save(); location.href = g.url + VER; } else location.hash = 'play=' + g.id;
}
setInterval(() => { if (playing && !document.hidden) { S.time[playing] = (S.time[playing] || 0) + 10; S.last[playing] = Date.now(); save(); } }, 10000);
function route() {
  const h = location.hash.slice(1), g = h.startsWith('play=') && GAMES.find(g => g.id === h.slice(5));
  $('play').hidden = !g; if (g) $('notice').hidden = true; $('body').inert = document.querySelector('header').inert = !!g; playing = g ? g.id : null;
  if (g) { S.last[g.id] = Date.now(); save(); tab = kind(g); picked[tab] = g.id; $('playName').textContent = g.name; document.title = `${g.name}｜${TITLE}`; $('frame').src = g.url + VER; $('frame').focus(); $('frame').onload = () => $('frame').contentWindow?.focus(); return; }
  if ($('frame').getAttribute('src')) $('frame').removeAttribute('src'), $('frame').replaceWith($('frame').cloneNode()); // 離開就關掉遊戲，音樂也會停
  document.title = TITLE; const to = h === 'feedback' || TABS[h]?.length ? h : 'games'; if (to !== tab) $('q').value = ''; tab = to; draw(); watch(); notice();
}
$('back').onclick = () => { location.hash = tab; };
$('full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : $('play').requestFullscreen?.(); };
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? '離開全螢幕' : '全螢幕'; });
$('q').oninput = list; $('q').onkeydown = e => { if (e.key === 'Enter') document.querySelector('.tile')?.click(); };
addEventListener('keydown', e => { if (e.key === 'F11' && DESKTOP) { e.preventDefault(); if (playing) $('full').click(); } });
addEventListener('hashchange', route); addEventListener('pageshow', e => e.persisted && route());
route(); askTool();
