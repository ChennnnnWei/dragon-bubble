// 遊玩時數：記在這台裝置，再送到後台統計。平台（app.js）和每款遊戲的 index.html 都會載入這個檔案。
// 在平台裡玩由 app.js 計時；手機是直接打開遊戲頁，就由這裡自己計時。5 分鐘沒有操作就先不算。
self.Play = (() => {
  const API = 'https://script.google.com/macros/s/AKfycbwRqNXiERMhpivWL02u1wzaph8w4rbBJdzpwJj2MstosdYhW1wdRyb3H7hxW688qUj-fQ/exec'; // 跟 games.js 的 FEEDBACK.api 一樣
  const KEY = 'arcade-play', STEP = 10, IDLE = 3e5, EVERY = 6e5, game = document.currentScript?.dataset.game;
  const load = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const day = () => new Date(Date.now() + 288e5).toISOString().slice(0, 10); // 台灣日期
  // days：{ 日期: { 遊戲: 秒數 } }，old 是開始統計以前的時數。sent：後台已經收到的秒數
  function state() {
    const s = load(KEY); if (s.days && s.sent) return s;
    const old = {}; for (const [g, n] of Object.entries(load('arcade').time || {})) if (n > 0) old[g] = Math.floor(n);
    const fresh = { days: { old }, sent: {} }; save(fresh); return fresh;
  }
  function device() { // 跟平台用同一個裝置代號
    const a = load('arcade'); if (!a.dev) { a.dev = Date.now().toString(36) + Math.random().toString(36).slice(2); try { localStorage.setItem('arcade', JSON.stringify(a)); } catch {} } return a;
  }
  let seen = null, last = 0, synced = Date.now(), busy = false;
  const touch = () => { last = Date.now(); };
  function watch(win) { // 換遊戲或重新載入後，要重新掛上去
    let doc; try { doc = win.document; } catch { return; } if (!doc || doc === seen) return; seen = doc; touch();
    for (const t of ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'wheel']) win.addEventListener(t, touch, { capture: true, passive: true });
  }
  function tick(id, win) {
    watch(win); if (document.hidden || Date.now() - last > IDLE) return;
    const s = state(), d = s.days[day()] ||= {}; d[id] = (d[id] || 0) + STEP; save(s);
    if (Date.now() - synced > EVERY) sync();
  }
  const waiting = s => Object.entries(s.days).flatMap(([d, o]) => Object.entries(o).filter(([g, n]) => n > (s.sent[d + '|' + g] || 0)).map(([g, n]) => [d, g, n])).slice(0, 100);
  function body(list) { const a = device(); return JSON.stringify({ act: 'play', dev: a.dev, name: a.nick || '', list }); }
  async function sync(renamed) { // 改暱稱時就算沒有新時數，也送一筆舊的，讓後台換名字
    const s = state(), all = Object.entries(s.days).flatMap(([d, o]) => Object.entries(o).map(([g, n]) => [d, g, n])), wait = waiting(s), list = wait.length || renamed !== true ? wait : all.slice(-1); synced = Date.now(); if (busy || !list.length) return; busy = true;
    try {
      const r = await (await fetch(API, { method: 'POST', body: body(list), signal: AbortSignal.timeout(6e4) })).json();
      if (r.ok) {
        const s = state(), now = day(); for (const [d, g, n] of list) s.sent[d + '|' + g] = n;
        for (const d in s.days) if (d !== 'old' && d < now && Object.entries(s.days[d]).every(([g, n]) => s.sent[d + '|' + g] >= n)) { for (const g in s.days[d]) delete s.sent[d + '|' + g]; delete s.days[d]; } // 送完的舊日子不用留
        save(s);
      }
    } catch {} // 沒有網路，下次再送
    busy = false;
  }
  // 關掉頁面前送最後一次。不知道有沒有收到，所以下次打開會再確認；後台只取最大值，不會重複算
  if (self === top) addEventListener('pagehide', () => { const list = waiting(state()); if (list.length) try { navigator.sendBeacon(API, body(list)); } catch {} });
  if (game && self === top) { watch(self); setInterval(() => tick(game, self), STEP * 1000); }
  if (self === top) setTimeout(() => sync(), 5000);
  // 大字與減少動畫（共用設定，存在平台存檔 'arcade' 的 a11y 欄位；遊戲只能讀）
  const sysMotion = matchMedia('(prefers-reduced-motion:reduce)');
  function a11y() { const a = load('arcade').a11y || {}; return { big: !!a.big, motion: typeof a.motion === 'boolean' ? a.motion : null }; }
  function reduced() { const m = a11y().motion; return m === null ? sysMotion.matches : m; }
  function applyA11y() {
    const { big } = a11y(), r = reduced();
    document.documentElement.dataset.big = big ? '1' : '';
    document.documentElement.dataset.reduced = r ? '1' : '';
    return { big, reduced: r };
  }
  function setA11y(patch) { // 只有平台（沒有 data-game 的載入）可以寫；遊戲頁只讀
    if (game) return a11y();
    const a = load('arcade'); a.a11y = { ...(a.a11y || {}), ...patch }; try { localStorage.setItem('arcade', JSON.stringify(a)); } catch {}
    return applyA11y();
  }
  sysMotion.addEventListener?.('change', () => { if (a11y().motion === null) applyA11y(); });
  applyA11y();
  return { tick, sync, a11y, reduced, big: () => a11y().big, setA11y, applyA11y };
})();
