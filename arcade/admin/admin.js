// 後台的外框：登入、分頁、跟 Google 小程式連線。這裡是公開的檔案，鑰匙和數據都不可以寫進來。
// 要加新功能：新增一個 js 檔，呼叫 Admin.add({ id, name, open(box) })，再到 index.html 加一行 script。
const $ = id => document.getElementById(id);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
const svg = (tag, at = {}, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; return e; };
const btn = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
// 一排按鈕選一個。list 是 [[值, 名稱]]
const seg = (label, list, now, pick) => { const d = el('div', 'seg'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', label); for (const [v, t] of list) { const b = btn(t, '', () => pick(v)); b.setAttribute('aria-pressed', v === now); d.append(b); } return d; };
const field = (label, input) => el('label', 'field', el('span', '', label), input);
const Admin = (() => {
  const KEY = 'arcade-admin', tools = []; let key = '';
  try { key = localStorage.getItem(KEY) || ''; } catch {}
  const keep = k => { key = k; try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); } catch {} };
  async function api(act, data = {}) {
    let r; try { r = await (await fetch(FEEDBACK.api, { method: 'POST', body: JSON.stringify({ act, key, ...data }), signal: AbortSignal.timeout(6e4) })).json(); } catch { throw Error('連不上 Google，請檢查網路再試一次。'); }
    if (r.ok) return r;
    if (r.error === '鑰匙不對。') { keep(''); login('鑰匙不對，請再試一次。'); }
    throw Error(/^類型、/.test(r.error) ? 'Google 小程式還沒更新，更新後就能用。' : r.error || '沒有成功，請再試一次。');
  }
  function login(msg = '') {
    $('tabs').hidden = $('out').hidden = true;
    const i = el('input'), f = el('form', 'card login', el('h1', '', '登入後台'), field('鑰匙', i), el('p', 'bad', msg), el('button', 'main', '登入')); i.type = 'password'; i.required = true; i.autocomplete = 'current-password';
    f.onsubmit = e => { e.preventDefault(); keep(i.value.trim()); route(); }; $('main').replaceChildren(f); i.focus();
  }
  function route() {
    const m = location.hash.match(/^#key=([\w-]+)$/); if (m) { keep(m[1]); history.replaceState(null, '', location.pathname); } // 專用連結：記住鑰匙，馬上從網址拿掉
    if (!key) return login();
    const t = tools.find(t => '#' + t.id === location.hash) || tools[0], box = el('div'); $('tabs').hidden = $('out').hidden = false; $('tip').hidden = true;
    $('tabs').replaceChildren(...tools.map(x => { const a = el('a', '', x.name); a.href = '#' + x.id; if (x === t) a.setAttribute('aria-current', 'page'); return a; }));
    $('main').replaceChildren(box); t.open(box);
  }
  $('out').onclick = () => { keep(''); login(); };
  return { add: t => tools.push(t), start() { addEventListener('hashchange', route); route(); }, api };
})();
