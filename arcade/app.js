// 平台的畫面和流程，收藏庫是大圖示，操作方式像 Steam：點一下看介紹，點兩下直接打開，右鍵有選單。
// 遊戲清單在 games.js，平常加遊戲不用改這個檔案。
const VER = new URL(document.currentScript.src).search; // 內容版本，接在網址後面，更新後才不會讀到暫存的舊檔
const $ = id => document.getElementById(id), KEY = 'arcade';
let S = {}; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
S.fav = Array.isArray(S.fav) ? S.fav : []; S.wish = S.wish?.until > 0 ? S.wish : null; S.dev ||= Date.now().toString(36) + Math.random().toString(36).slice(2); S.claim = S.claim && typeof S.claim === 'object' ? S.claim : {}; // wish 是用序號開啟的許願池，dev 是這台裝置的代號，claim 是還沒領完的序號
 for (const k of ['last', 'time']) S[k] = S[k] && typeof S[k] === 'object' ? S[k] : {};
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
// ---------- 大字與減少動畫開關（放在頁尾，手機找得到；標題列已滿不加新按鈕） ----------
function a11yNow() { const a = S.a11y || {}; return { big: !!a.big, motion: typeof a.motion === 'boolean' ? a.motion : null }; }
function applyA11yUI() {
  const a = a11yNow(), r = a.motion === null ? matchMedia('(prefers-reduced-motion:reduce)').matches : a.motion;
  document.documentElement.dataset.big = a.big ? '1' : ''; document.documentElement.dataset.reduced = r ? '1' : '';
  const b = $('bigToggle'), m = $('motionToggle');
  if (b) { b.setAttribute('aria-checked', a.big); b.classList.toggle('on', a.big); b.querySelector('.st').textContent = a.big ? '已打開' : '已關閉'; }
  if (m) { m.setAttribute('aria-checked', r); m.classList.toggle('on', r); m.querySelector('.st').textContent = a.motion === null ? (r ? '跟隨系統：開' : '跟隨系統：關') : (r ? '已打開' : '已關閉'); }
}
{
  const wrap = el('span', 'ftoggles'); wrap.style.cssText = 'display:inline-flex;flex-wrap:wrap;gap:10px;justify-content:center';
  const mk = (id, label) => { const b = el('button', 'ftoggle', ''); b.type = 'button'; b.id = id; b.setAttribute('role', 'switch'); b.append(el('span', '', label), el('span', 'st', '')); return b; };
  const bBig = mk('bigToggle', '大字'), bMot = mk('motionToggle', '減少動畫');
  bBig.onclick = () => { S.a11y = { ...(S.a11y || {}), big: !a11yNow().big }; save(); self.Play?.setA11y({ big: S.a11y.big }); applyA11yUI(); };
  bMot.onclick = () => { const cur = a11yNow().motion === null ? matchMedia('(prefers-reduced-motion:reduce)').matches : a11yNow().motion; S.a11y = { ...(S.a11y || {}), motion: !cur }; save(); self.Play?.setA11y({ motion: S.a11y.motion }); applyA11yUI(); };
  wrap.append(bBig, bMot); $('foot').append(wrap); applyA11yUI();
  matchMedia('(prefers-reduced-motion:reduce)').addEventListener?.('change', () => { if (a11yNow().motion === null) applyA11yUI(); });
}
const kind = g => TOOLS.includes(g) ? 'tools' : g.cat || 'games'; // 遊戲放在哪個分頁：games.js 的 cat，不寫就是一般遊戲
const TABS = { games: GAMES.filter(g => !g.cat), card: GAMES.filter(g => g.cat === 'card'), board: GAMES.filter(g => g.cat === 'board'), tools: TOOLS }, HEAD = { games: '我的遊戲', card: '紙牌與益智', board: '棋類遊戲', tools: '我的小工具' };
const shown = t => t === 'wish' ? S.wish?.until > Date.now() : !!TABS[t]?.length; // 許願池要用序號開啟，24 小時內才看得到
const find = id => [...GAMES, ...TOOLS].find(x => x.id === id);
let tab = 'games', picked = {}, helper = null, playing = null;

// ---------- 收藏庫：最愛在最前面，再來是最近玩過的 ----------
const sorted = t => [...TABS[t]].sort((a, b) => S.fav.includes(b.id) - S.fav.includes(a.id) || (S.last[b.id] || 0) - (S.last[a.id] || 0));
const current = () => { const a = sorted(tab).filter(x => fits(x)), g = find(picked[tab]); return a.includes(g) ? g : a[0]; };
// 左邊的篩選：games.js 有寫 online 的是連線遊戲，其他是單人遊戲。每個分頁各選各的，重開平台會回到全部
const MODES = [['all', '全部'], ['solo', '單人遊戲'], ['online', '連線遊戲']], mode = {};
const fits = (g, m = mode[tab]) => m === 'solo' ? !g.online : m === 'online' ? !!g.online : true;
function modes() {
  const now = mode[tab] || 'all'; $('filter').hidden = !['games', 'card', 'board'].includes(tab); if ($('filter').hidden) return;
  $('modes').replaceChildren(...MODES.map(([id, name]) => {
    const n = TABS[tab].filter(g => fits(g, id)).length, b = button(name, '', () => { mode[tab] = id; $('q').value = ''; draw(); $('modes').querySelector('[aria-pressed=true]').focus(); }, !n);
    b.append(el('small', '', n)); b.setAttribute('aria-pressed', id === now); return b;
  }));
}
const isNew = g => (Date.now() - new Date(g.added + 'T00:00:00')) / 864e5 < 7 && !S.last[g.id];
const isGame = g => GAMES.includes(g);
function pick(g) { if (current() === g) return; picked[tab] = g.id; for (const b of document.querySelectorAll('.tile')) b.setAttribute('aria-current', b.dataset.id === g.id); page(); }
function open_(g) { pick(g); if (isGame(g)) play(g); else { const m = tool().main; if (m && !m.disabled) m.click(); } }
function like(g) { S.fav = S.fav.includes(g.id) ? S.fav.filter(i => i !== g.id) : [...S.fav, g.id]; save(); draw(); }
function list() {
  const q = $('q').value.trim().toLowerCase(), now = current(), a = sorted(tab).filter(g => fits(g) && (!q || [g.name, ...g.tags].join(' ').toLowerCase().includes(q)));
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
  $('newsBox').hidden = !g.news.length; $('news').replaceChildren(...g.news.map(x => newsCard(g, x)));
}
// 更新消息：一則一張卡片，標題是版本號和日期，點一下展開內容。版本號取自 title 開頭的「v1.2」
const opened = new Set(); // 重畫頁面時，展開的不要收起來
function newsCard(g, x) {
  const [, v, name] = x.title.match(/^(v[\d.]+)?\s*(.*)$/), key = g.id + x.date + x.title, li = el('li'), d = el('details'), s = el('summary'), box = el('div'), h = el('b', '', v || name), ul = el('ul'), img = pic(g.cover);
  if (g.focus) img.style.objectPosition = g.focus; h.append(el('time', '', x.date.replaceAll('-', '/'))); box.append(h); if (v && name) box.append(el('span', '', name)); s.append(img, box);
  ul.append(...x.text.split(/(?<=。)/).map(t => el('li', '', t))); d.open = opened.has(key); d.ontoggle = () => opened[d.open ? 'add' : 'delete'](key); d.append(s, ul); li.append(d); return li;
}
// ---------- 意見回饋&BUG：在平台裡填，送給 Google 小程式寫進表格，玩家碰不到表格 ----------
let sending = false, reportId = '', lastBody = '';
function feedback() {
  const txt = el('div', 'txt'), act = el('div', 'act'), see = el('a', 'go second', '看處理進度'); see.href = FEEDBACK.form; see.target = '_blank'; see.rel = 'noopener';
  txt.append(el('h1', '', '意見回饋&BUG'), el('p', '', '想到什麼建議，或是遇到什麼問題，都可以告訴我們。送出的內容和截圖大家都看得到，請不要放個人資料。'));
  act.append(button('填寫回報', 'go', () => report()), see); $('page').replaceChildren(txt, act);
}
function report(g) { // g 是正在玩的遊戲，會先幫忙選好
  if (!$('rGame').options.length) $('rGame').append(new Option('請選擇', ''), ...['平台問題', ...[...GAMES, ...TOOLS].map(x => x.name)].map(n => new Option(n)));
  if (g) $('rGame').value = g.name; if (!$('rName').value) $('rName').value = S.nick || '';
  if (!sending) say(''); $('report').showModal(); $('rType').focus();
}
function say(t, bad = false) { $('rMsg').textContent = t; $('rMsg').classList.toggle('bad', bad); if (t) $('rMsg').scrollIntoView({ block: 'nearest' }); }
function aboutVersion(name) { // 版本自動帶入，玩家不用查
  const g = [...GAMES, ...TOOLS].find(x => x.name === name), v = !g ? '' : isGame(g) ? g.version : helper?.have || '';
  return [v && 'v' + v, '平台 v' + VERSION, PROGRAM ? '程式 v' + PROGRAM : '網頁版'].filter(Boolean).join('，');
}
// 選圖片：回報和許願池共用。p 是欄位代號的開頭，name 是怎麼稱呼圖片
function pictures(p, name, say, busy) {
  const box = { list: [], clear() { box.list = []; show(); }, async add(files) {
    if (busy()) return; say('');
    for (const f of files) {
      if (!f.type.startsWith('image/')) { say('只能加圖片。', true); continue; } if (box.list.length >= 3) { say(name + '最多 3 張。', true); break; }
      try { // 縮到長邊 2000 以內再轉成 JPG，傳得比較快，照片裡的位置資料也會去掉
        const b = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = el('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); if (box.list.length < 3) box.list.push(c.toDataURL('image/jpeg', .85));
      } catch { say('這張圖片打不開，請換一張。', true); }
    }
    show();
  } };
  const show = () => $(p + 'Shots').replaceChildren(...box.list.map((s, i) => { const li = el('li'), im = el('img'), x = button('移除', '', () => { if (busy()) return; box.list.splice(i, 1); show(); $(p + 'Pick').focus(); }); im.src = s; im.alt = name + ' ' + (i + 1); x.setAttribute('aria-label', '移除' + name + ' ' + (i + 1)); li.append(im, x); return li; }));
  $(p + 'Pick').onclick = () => $(p + 'File').click(); $(p + 'File').onchange = () => { box.add([...$(p + 'File').files]); $(p + 'File').value = ''; };
  box.on = (target, ok = () => true) => { // 直接貼上或拖進來
    target.addEventListener('paste', e => { const f = [...e.clipboardData.files]; if (ok() && f.length) { e.preventDefault(); box.add(f); } });
    target.addEventListener('dragover', e => { if (ok()) e.preventDefault(); }); target.addEventListener('drop', e => { if (ok() && e.dataTransfer.files.length) { e.preventDefault(); box.add([...e.dataTransfer.files]); } });
  };
  return box;
}
const shots = pictures('r', '截圖', say, () => sending); shots.on($('report'));
$('reportForm').onsubmit = async e => {
  e.preventDefault(); if (sending) return; const text = $('rText').value.trim(); if (!text) { say('請寫一下內容。', true); $('rText').focus(); return; }
  sending = true; $('rSend').disabled = true; $('rSend').textContent = '傳送中…'; say(''); S.nick = $('rName').value.trim(); save(); nickname();
  const d = { type: $('rType').value, game: $('rGame').value, text, name: S.nick, version: aboutVersion($('rGame').value), shots: shots.list.map(s => s.split(',')[1]) };
  const now = JSON.stringify(d); if (now !== lastBody) { lastBody = now; reportId = Date.now().toString(36) + Math.random().toString(36).slice(2); } // 沒收到結果又原封不動重送，用同一個代號就不會重複
  try {
    const r = await (await fetch(FEEDBACK.api, { method: 'POST', body: JSON.stringify({ id: reportId, ...d }), signal: AbortSignal.timeout(9e4) })).json();
    if (r.ok) { lastBody = ''; shots.clear(); $('rText').value = ''; $('rType').value = ''; say('已送出，謝謝你！'); } else say(r.error || '沒有送成功，請再試一次。', true);
  } catch { say('沒有送成功，請檢查網路再試一次。內容還在。', true); }
  sending = false; $('rSend').disabled = false; $('rSend').textContent = '送出';
};
$('reportNo').onclick = () => $('report').close(); $('report').addEventListener('close', () => { if (playing) $('frame').focus(); });
$('playReport').onclick = () => report(find(playing));
// ---------- 許願池：用序號開啟，24 小時內可以許願，寫進只有站長看得到的表格 ----------
let wishing = false, wishId = '', wishBody = '';
function wishSay(t, bad = false) { $('wMsg').textContent = t; $('wMsg').classList.toggle('bad', bad); if (t) $('wMsg').scrollIntoView({ block: 'nearest' }); }
const wishPics = pictures('w', '圖片', wishSay, () => wishing); wishPics.on(document, () => tab === 'wish' && !playing && !document.querySelector('dialog[open]'));
function wishLeft() {
  const m = Math.ceil((S.wish.until - Date.now()) / 6e4); $('wLeft').textContent = m >= 60 ? `還可以許願 ${Math.floor(m / 60)} 小時 ${m % 60} 分` : `還可以許願 ${m} 分鐘`;
}
function wishOver(t) { S.wish = null; save(); nav(); $('wLeft').textContent = '許願池已經關閉'; $('wSend').disabled = true; wishSay(t, true); } // 寫到一半的字留著，讓人可以複製
$('wishForm').onsubmit = async e => {
  e.preventDefault(); if (wishing) return; if (!shown('wish')) { wishOver('許願池的時間到了。'); return; }
  const text = $('wText').value.trim(); if (!text) { wishSay('請寫下願望。', true); $('wText').focus(); return; }
  wishing = true; $('wSend').disabled = true; $('wSend').textContent = '傳送中…'; wishSay(''); S.nick = $('wName').value.trim(); save(); nickname();
  const d = { code: S.wish.code, pass: S.wish.pass, text, name: S.nick, shots: wishPics.list.map(s => s.split(',')[1]) }, now = JSON.stringify(d); let over = '';
  if (now !== wishBody) { wishBody = now; wishId = Date.now().toString(36) + Math.random().toString(36).slice(2); }
  try {
    const r = await (await fetch(FEEDBACK.api, { method: 'POST', body: JSON.stringify({ act: 'wish', id: wishId, ...d }), signal: AbortSignal.timeout(9e4) })).json();
    if (r.ok) { wishBody = ''; $('wText').value = ''; wishing = false; wishPics.clear(); wishSay('願望已經丟進許願池了！'); } else if (r.over) over = r.error; else wishSay(r.error || '沒有送成功，請再試一次。', true);
  } catch { wishSay('沒有送成功，請檢查網路再試一次。內容還在。', true); }
  wishing = false; $('wSend').disabled = false; $('wSend').textContent = '許願'; if (over) wishOver(over);
};
// ---------- 暱稱：第一次打開問一次，可以跳過，之後點右上角的暱稱改。後台用暱稱認玩家 ----------
function nickname() { // 有暱稱就放在右上角，點一下能改；還沒有的話，最下面可以設定
  $('me').textContent = S.nick || ''; $('me').hidden = !S.nick; $('nickSet')?.remove(); if (S.nick) return; const b = button('設定暱稱', '', askNick); b.id = 'nickSet'; $('foot').append(b);
}
$('me').onclick = askNick;
function askNick() { $('nName').value = S.nick || ''; $('nick').showModal(); $('nName').focus(); }
$('nickNo').onclick = () => $('nick').close(); $('nick').addEventListener('close', () => { S.asked = true; save(); });
$('nickForm').onsubmit = e => { e.preventDefault(); const n = $('nName').value.trim(); if (!n) { $('nName').value = ''; $('nName').reportValidity(); return; } S.nick = n; S.asked = true; save(); $('nick').close(); nickname(); self.Play?.sync(true); };
// ---------- 輸入序號：Google 小程式檢查序號、標成已使用，這裡把東西加進遊戲的存檔 ----------
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, num = (v, d) => v >= 0 ? Math.floor(v) : d;
function add(key, field, n, base = 0, extra) { const s = load(key); s[field] = num(s[field], base) + n; if (extra) for (const k in extra) s[k] ??= extra[k]; localStorage.setItem(key, JSON.stringify(s)); }
const HERO = ['炎龍騎士', '海龍騎士', '森龍射手', '聖龍騎士', '冥龍領主', '炎龍女帝', '冰龍魔導', '森龍戰王', '雷龍劍聖', '影龍刺客', '瑞羊女帝'];
// 代號要跟 Google 小程式的 ITEMS 一樣。發完回傳要給玩家看的話
const OWN = '你已經有了，換成'; // 新年限定角色用序號領，重複領就換成遊戲裡的錢
const GIFTS = {
  'plush-hero-tuantuan': () => {
    const k = 'plush-expedition-save-v1', s = load(k); if (s.unlocked?.includes('tuantuan')) { add(k, 'coins', 500, 0, { miles: 0 }); return `金幣 500 枚（團團${OWN}金幣）`; }
    s.miles ??= 0; s.unlocked = [...(s.unlocked || ['adeng', 'mochi']), 'tuantuan']; const top = s.unlocked.map(i => s.levels?.[i] || 1).sort((a, b) => b - a).slice(0, 3); // 等級跟最強的三位平均一樣，拿到就能用
    s.levels = { ...s.levels, tuantuan: Math.max(1, Math.floor(top.reduce((a, b) => a + b, 0) / top.length)) }; s.cards = { ...s.cards, c_tuantuan: 1 }; localStorage.setItem(k, JSON.stringify(s)); return '桌邊毛絨探險隊的新年限定夥伴「團團」';
  },
  'doom-hero-lion': () => {
    const s = load('doomsurvivor'), own = s.heroes || ['mage']; if (own.includes('lion')) { add('doomsurvivor', 'crystal', 10); return `源晶 10 個（爆竹獅王${OWN}源晶）`; }
    s.heroes = [...own, 'lion']; localStorage.setItem('doomsurvivor', JSON.stringify(s)); return '末日生存者的新年限定角色「爆竹獅王」';
  },
  'dragon-coin': n => { add('dragonbubble', 'coins', n, 300); return `龍泡大亂鬥的龍幣 ${n.toLocaleString()} 枚`; },
  'plush-coin': n => { add('plush-expedition-save-v1', 'coins', n, 0, { miles: 0 }); return `桌邊毛絨探險隊的金幣 ${n.toLocaleString()} 枚`; },
  'plush-cotton': n => { add('plush-expedition-save-v1', 'cotton', n, 0, { miles: 0 }); return `桌邊毛絨探險隊的星星棉花 ${n.toLocaleString()} 個`; },
  'doom-crystal': n => { add('doomsurvivor', 'crystal', n); return `末日生存者的源晶 ${n.toLocaleString()} 個`; },
  'area-wish': (n, r, code, id) => { S.wish = { code, pass: id, until: Date.now() + r.left }; return '許願池開啟了，24 小時內都可以許願'; },
};
HERO.forEach((name, i) => { if (i) GIFTS['dragon-hero-' + i] = () => {
  const s = load('dragonbubble'), own = Array.isArray(s.owned) ? s.owned : []; if (own.includes(i) || s.hero === i) { add('dragonbubble', 'coins', 100, 300); return `龍幣 100 枚（你已經有${name}了）`; }
  s.owned = [...own, i]; localStorage.setItem('dragonbubble', JSON.stringify(s)); return `龍泡大亂鬥的角色「${name}」`;
}; });
let redeeming = false;
function codeSay(t, bad = false) { $('cMsg').textContent = t; $('cMsg').classList.toggle('bad', bad); }
$('redeem').onclick = () => { if (!redeeming) codeSay(''); if (!$('cName').value) $('cName').value = S.nick || ''; $('code').showModal(); $('cCode').focus(); };
$('codeNo').onclick = () => $('code').close();
$('codeForm').onsubmit = async e => {
  e.preventDefault(); if (redeeming) return; const code = $('cCode').value.normalize('NFKC').toUpperCase().replace(/[\s-]/g, ''); if (!code) { codeSay('請輸入序號。', true); return; }
  redeeming = true; $('cSend').disabled = true; $('cSend').textContent = '檢查中…'; codeSay(''); S.nick = $('cName').value.trim(); nickname();
  const id = S.claim[code] ||= Date.now().toString(36) + Math.random().toString(36).slice(2); save(); // 領到一半斷線，用同一個代號重試就領得回來
  try {
    const r = await (await fetch(FEEDBACK.api, { method: 'POST', body: JSON.stringify({ act: 'redeem', id, code, dev: S.dev, name: S.nick, can: Object.keys(GIFTS) }), signal: AbortSignal.timeout(6e4) })).json();
    if (r.ok && GIFTS[r.item]) { const got = GIFTS[r.item](r.n, r, code, id), wish = r.item === 'area-wish'; delete S.claim[code]; save(); $('cCode').value = ''; codeSay(`領到了！${got}。`);
      if (wish) { $('wSend').disabled = false; wishSay(''); $('code').close(); if (location.hash === '#wish') route(); else location.hash = 'wish'; } else if (!playing) draw(); }
    else { if (/沒有這組|已經用過|已經領過|不能用了|過期|時間已經到了/.test(r.error)) { delete S.claim[code]; save(); } codeSay(r.error || '沒有領成功，請再試一次。', true); }
  } catch { codeSay('沒有領成功，請檢查網路再按一次。序號不會白白用掉。', true); }
  redeeming = false; $('cSend').disabled = false; $('cSend').textContent = '領取';
};
function nav() { for (const a of document.querySelectorAll('nav a')) { a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'); a.hidden = a.dataset.tab !== 'feedback' && !shown(a.dataset.tab); } } // 還沒有東西或沒開啟的分頁先不顯示
function draw() {
  const fb = tab === 'feedback', wish = tab === 'wish'; $('shelf').hidden = fb || wish; $('page').hidden = wish; $('wishForm').hidden = !wish; nav(); modes();
  $('toolDot').hidden = !outdated(); if (fb || wish) { $('newsBox').hidden = true; if (fb) feedback(); else { wishLeft(); if (!$('wName').value) $('wName').value = S.nick || ''; } return; }
  list(); page();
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
setInterval(() => { if (playing && !document.hidden) { S.time[playing] = (S.time[playing] || 0) + 10; S.last[playing] = Date.now(); save(); self.Play?.tick(playing, $('frame').contentWindow); } }, 10000);
setInterval(() => { if (!S.wish) return; if (S.wish.until > Date.now()) { if (tab === 'wish') wishLeft(); } else if (tab === 'wish' && !playing) wishOver('許願池的時間到了。'); else { S.wish = null; save(); nav(); } }, 10000);
function route() {
  const h = location.hash.slice(1), g = h.startsWith('play=') && GAMES.find(g => g.id === h.slice(5));
  $('play').hidden = !g; if (g) $('notice').hidden = true; $('body').inert = document.querySelector('header').inert = !!g; playing = g ? g.id : null;
  if (g) { S.last[g.id] = Date.now(); save(); tab = kind(g); picked[tab] = g.id; $('playName').textContent = g.name; document.title = `${g.name}｜${TITLE}`; $('frame').src = g.url + VER; $('frame').focus(); $('frame').onload = () => $('frame').contentWindow?.focus(); return; }
  if ($('frame').getAttribute('src')) self.Play?.sync(), $('frame').removeAttribute('src'), $('frame').replaceWith($('frame').cloneNode()); // 離開就關掉遊戲，音樂也會停
  document.title = TITLE; const to = h === 'feedback' || shown(h) ? h : 'games'; if (to !== tab) $('q').value = ''; tab = to; draw(); watch(); notice(); nickname();
  if (!S.nick && !S.asked && !document.querySelector('dialog[open]')) setTimeout(() => { if (!playing && !S.nick && !S.asked && !document.querySelector('dialog[open]')) askNick(); }, DESKTOP ? 700 : 0); // 等開場動畫播完
}
$('back').onclick = () => { location.hash = tab; };
$('full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : $('play').requestFullscreen?.(); $('frame').focus(); };
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? '離開全螢幕' : '全螢幕'; });
// ---------- 我的存檔：只讀總覽。打開、排序、顯示都不寫 localStorage；點一列進遊戲時，平台原本就會記的上次玩時間不算在內 ----------
// 每款 progress() 分開接錯誤：壞掉的那款顯示「存檔讀不到」，其他款照常顯示。工具（TOOLS）不列。
let saveGo = null; // 從總覽點了哪一款，等退回剛才那一筆歷史再進去
function saveRows() {
  return GAMES.map(g => {
    const last = S.last[g.id] || 0;
    let prog = null, bad = false;
    try { prog = g.progress?.() || null; } catch { bad = true; }
    const progText = bad ? '存檔讀不到' : prog && (last || prog[1] !== '還沒有') ? `${prog[0]}：${prog[1]}` : '還沒有紀錄';
    return { g, last, bad, progText, timeText: last ? spent(S.time[g.id]) : '0 分鐘' };
  }).sort((a, b) => (b.last || 0) - (a.last || 0));
}
function savesList() {
  const box = $('saveList');
  box.replaceChildren(...saveRows().map(({ g, last, bad, progText, timeText }) => {
    const li = el('li');
    const b = button('', 'saveRow', () => { saveGo = g; history.back(); });
    b.setAttribute('aria-label', last ? `${g.name}，上次玩 ${ago(last)}，遊玩時間 ${timeText}，${progText}` : `${g.name}，還沒有紀錄`);
    const mid = el('span', '', undefined); mid.append(el('span', 'sName', g.name), el('br'), el('span', bad ? 'sProg bad' : 'sProg', progText));
    const meta = el('span', 'sMeta', undefined);
    if (last) meta.append(el('b', '', ago(last)), el('span', '', `玩了 ${timeText}`));
    b.append(pic(g.icon), mid, meta); li.append(b); return li;
  }));
}
function openSaves() { savesList(); if (!$('saves').open) { history.pushState(null, '', location.href); $('saves').showModal(); } $('savesNo').focus(); }
$('savesBtn').onclick = openSaves;
$('savesNo').onclick = () => history.back();
$('saves').addEventListener('cancel', e => { e.preventDefault(); history.back(); });
// 開視窗時多記一筆歷史。返回鍵、關閉、Escape 都退回那一筆再關，所以不會離開平台，也不會留下多餘的歷史。
addEventListener('popstate', () => { const g = saveGo; saveGo = null; if ($('saves').open) $('saves').close(); if (g) open_(g); });
$('saves').addEventListener('close', () => { $('savesBtn')?.focus(); });
$('q').oninput = list; $('q').onkeydown = e => { if (e.key === 'Enter') document.querySelector('.tile')?.click(); };
addEventListener('keydown', e => { if (e.key === 'F11' && DESKTOP) { e.preventDefault(); if (playing) $('full').click(); } });
addEventListener('keydown', e => { // 遊戲自己要用 TAB 的（games.js 寫 tab: true），就不讓平台的按鈕搶走
  if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey || !playing || document.querySelector('dialog[open]') || !GAMES.find(g => g.id === playing)?.tab) return;
  e.preventDefault(); $('frame').focus(); try { const w = $('frame').contentWindow; w.focus(); w.dispatchEvent(new w.KeyboardEvent('keydown', { code: 'Tab', key: 'Tab', shiftKey: e.shiftKey, repeat: e.repeat, bubbles: true, cancelable: true })); } catch {}
});
addEventListener('hashchange', route); addEventListener('pageshow', e => e.persisted && route());
{ const s = el('script'); s.src = 'play.js' + VER; document.head.append(s); } // 遊玩時數統計
route(); askTool();
