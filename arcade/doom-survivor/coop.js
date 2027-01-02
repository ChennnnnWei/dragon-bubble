// 末日生存者 6 人連線。房主的電腦算整場，朋友送操作、收畫面。介面說明在 tests/doom-coop.md
// 朋友 → 房主：hi 報到　i 走路　k 按鍵　c 蓋東西、選能力　r 準備　h 換角色　ping　bye
// 房主 → 朋友：no 拒絕　room 名單　start 開始　s 這一刻的狀態（文字）和怪物、子彈的位置（二進位）　say 提示　bye
const Net = self.Net = (() => {
  const VER = 1, MAX = 6, PRE = 'tad-doomcoop-v1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', TICK = 90, SEND = 50, GONE = 8000, RETRY = 60000;
  const COL = ['#ffd25a', '#6ac8ff', '#8fe87a', '#ff9ad0', '#c8a0ff', '#ffa060'], FK = Object.keys(D.FOES), BOLT = ['fire', 'ice', 'soul', 'dart', 'arrow', 'dragon'], AK = ['skel', 'golem'];
  const FAIL = '連不上。請檢查網路，或換一個網路再試。', R1 = Object.assign({}, Sim), T2 = Math.PI * 2, now = () => performance.now();
  const N = { state: 'off', host: false, me: 0, code: '', error: '', list: [], set: { mode: 'survivor', hard: 0, map: 0 } };
  let peer = null, up = null, seats = [], name = '', token = '', timer = 0, retryEnd = 0, retryAt = 0, heard = 0, In = [], acc = 0, tLast = 0, tTick = 0, tSend = 0, done = false, tickN = 0, worker = null, fxi = 0; // fxi：G.fx 裡已經交給朋友的有幾個
  const ui = (f, ...a) => { try { self.CoopUI?.[f]?.(...a); } catch (e) { console.error(e); } };
  const num = (v, a, b, d = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d, int = (v, a, b) => Math.floor(num(v, a, b)), r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
  const cleanName = n => String(n ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 8) || '無名倖存者';
  const heroOk = k => typeof k === 'string' && Object.hasOwn(D.HEROES, k) ? k : 'mage';
  // 朋友送來的資料只留認得的，數字不能超過上限
  function profile(o) {
    const q = { name: cleanName(o?.name), hero: heroOk(o?.hero), skin: o?.skin ? 1 : 0, tech: {}, town: {}, gear: {} };
    for (const k in D.TECH) q.tech[k] = int(o?.tech?.[k], 0, D.TECH[k][2]); for (const k in D.TOWN) q.town[k] = int(o?.town?.[k], 0, 3);
    for (const k in D.SLOTS) { const id = o?.gear?.[k]; if (typeof id === 'string' && /^[a-z]+:[012]$/.test(id) && Object.hasOwn(D.GEAR, id.split(':')[0]) && D.GEAR[id.split(':')[0]].slot === k) q.gear[k] = id; } return q;
  }
  const mine = () => profile({ name, hero: S.hero, skin: S.skin[S.hero], tech: S.tech, town: S.town.b, gear: S.gear.on });

  // ---------- 傳送：長的文字切成小段 ----------
  const raw = (c, d) => { try { if (c?.open) c.send(d); } catch {} };
  function post(c, m) { const s = JSON.stringify(m); let i = 0; for (; s.length - i > 12000; i += 12000) raw(c, '+' + s.slice(i, i + 12000)); raw(c, '=' + s.slice(i)); }
  function reader(f, bin) { let buf = ''; return d => { if (typeof d !== 'string') { bin?.(d); return; } buf += d.slice(1); if (buf.length > 3e6) buf = ''; if (d[0] === '+') return; const s = buf; buf = ''; let m; try { m = JSON.parse(s); } catch { return; } if (m && typeof m === 'object') f(m); }; }
  const jam = c => (c?.dataChannel?.bufferedAmount || 0) > 90000; // 對方網路塞住時先不送，免得越積越多
  const all = m => seats.forEach(q => q.c && post(q.c, m));

  // ---------- 開房和加入 ----------
  function open(id) {
    shut(); N.state = 'busy'; N.error = ''; if (typeof Peer === 'undefined') { fail('連線元件沒有載入，請重新整理。'); return null; }
    let p; try { p = peer = new Peer(id, { debug: 0, ...(self.NET_SERVER || {}) }); } catch { fail('這個瀏覽器不支援連線。'); return null; }
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => peer === p && !p.destroyed && p.disconnected && p.reconnect(), 2000); });
    timer = setTimeout(() => { if (peer === p && N.state === 'busy') fail(FAIL); }, 20000); ui('room'); return p;
  }
  function shut() { clearTimeout(timer); const p = peer; peer = up = null; if (p) setTimeout(() => { try { p.destroy(); } catch {} }, 200); }
  function reset() { shut(); seats = []; N.list = []; N.code = ''; N.host = false; N.me = 0; N.state = 'off'; In = []; done = false; stopWorker(); }
  function fail(why) { const play = G && N.state !== 'off' && (N.state === 'play' || N.state === 'retry'); reset(); N.error = why; if (play) { ui('end'); townScreen(); } ui('open'); }
  function create(n) {
    name = cleanName(n); const want = Array.from(crypto.getRandomValues(new Uint8Array(5)), v => ABC[v % ABC.length]).join(''), p = open(PRE + want); if (!p) return; N.host = true; N.me = 0;
    p.on('open', () => { if (peer !== p || N.code) return; clearTimeout(timer); N.code = want; seats = [{ ...mine(), ready: true, off: false }]; N.state = 'lobby'; if (!mapOk(N.set.map)) N.set.map = 0; startWorker(); roster(); });
    p.on('connection', c => { const g = { c, seen: now(), seat: null }, rd = reader(m => peer === p && fromGuest(g, m)); c.on('data', d => { g.seen = now(); rd(d); }); c.on('close', () => gone(g)); c.on('error', () => gone(g)); setTimeout(() => { if (!g.seat) try { c.close(); } catch {} }, 15000); });
    p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id') create(n); else if (!N.code) fail(FAIL); });
  }
  function join(n, code) {
    name = cleanName(n); code = String(code || '').trim().toUpperCase(); if (!/^[A-Z]{5}$/.test(code)) { N.error = '房間代碼是 5 個英文字母。'; ui('room'); return; } token = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join(''); N.code = code; dial(code);
  }
  function dial(code) {
    const again = N.state === 'retry', p = open(); if (!p) return; N.host = false; N.code = code; if (again) { N.state = 'retry'; clearTimeout(timer); }
    p.on('open', () => { if (peer !== p || up) return; const c = up = p.connect(PRE + code, { reliable: true, serialization: 'raw' }), rd = reader(m => up === c && fromHost(m), b => up === c && N.state === 'play' && bodies(b));
      c.on('open', () => { heard = now(); post(c, { t: 'hi', v: VER, tok: token, me: mine() }); }); c.on('data', d => { heard = now(); rd(d); }); c.on('close', () => up === c && lost()); });
    p.on('error', e => { if (peer !== p || N.state === 'retry') return; if (N.state === 'busy') fail(e.type === 'peer-unavailable' ? '找不到這個房間，請確認代碼。' : FAIL); });
  }
  function lost() { // 遊戲中斷線就自動重連 60 秒，其他時候回到入口
    if (N.host || N.state === 'off') return; if (N.state === 'play' && G && !G.over) { N.state = 'retry'; retryEnd = now() + RETRY; retryAt = now() + 800; up = null; waiting(); ui('room'); } else if (N.state === 'retry') { up = null; } else fail('和房主的連線斷了，房間已關閉。');
  }
  function waiting() { const s = el('div', 'sheet mid'), r = el('div', 'row'); s.style.width = 'min(560px,100%)'; r.append(btn('放棄，回城鎮', '', leave)); s.append(el('h2', '', '斷線了，正在連回去'), el('p', '', '你的角色和進度都還在。最多會試 1 分鐘。'), r); mode = 'pause'; show(true, s); }
  function retry() { if (now() > retryEnd) { fail('連不回去，這一局先結束了。'); return; } if (now() > retryAt) { retryAt = now() + 7000; dial(N.code); } }
  function leave() { if (N.host) all({ t: 'bye' }); else post(up, { t: 'bye' }); const play = !!G; ui('end'); reset(); N.error = ''; if (play) { G = null; townScreen(); } else home_(); }

  // ---------- 房間（房主） ----------
  const pub = () => seats.map(q => ({ name: q.name, hero: q.hero, skin: q.skin, ready: !!q.ready, off: !!q.off }));
  function roster() { N.list = pub(); seats.forEach((q, i) => q.c && post(q.c, { t: 'room', list: N.list, me: i, set: N.set })); ui('room'); }
  function gone(g) { // 遊戲中斷線先留位子，等他回來；在房間就直接拿掉
    const q = g.seat; if (!q || q.c !== g.c) return; q.c = null; try { g.c.close(); } catch {} const i = seats.indexOf(q); if (i < 0) return;
    if (N.state === 'play') { q.off = true; if (G && !G.over) { R1.drop(G, i); tell(`${q.name} 斷線了`); } } else seats.splice(i, 1); roster();
  }
  const tell = text => { G?.fx.push({ k: 'note', text }); };
  function fromGuest(g, m) {
    const q = g.seat, i = seats.indexOf(q);
    if (m.t === 'hi' && !q) {
      const old = typeof m.tok === 'string' && m.tok && seats.find(x => x.tok === m.tok), no = m.v !== VER ? '版本不同，請大家都重新整理到最新版。' : old ? '' : N.state === 'play' ? '他們正在玩，等這一局結束再加入。' : seats.length >= MAX ? '房間已經滿 6 人了。' : '';
      if (no) { post(g.c, { t: 'no', why: no }); setTimeout(() => { try { g.c.close(); } catch {} }, 600); return; }
      if (old) { const c0 = old.c; old.c = g.c; old.off = false; old.cache = null; old.pend = []; g.seat = old; if (c0) try { c0.close(); } catch {} if (N.state === 'play' && G) { const j = seats.indexOf(old); post(g.c, startMsg(j)); if (!G.over) { R1.back(G, j); tell(`${old.name} 回來了`); } } return roster(); }
      g.seat = { ...profile(m.me), tok: String(m.tok || '').slice(0, 60), c: g.c, g, ready: false, off: false, cache: null, pend: [] }; seats.push(g.seat); return roster();
    }
    if (!q || i < 0 || q.c !== g.c) return;
    if (m.t === 'bye') { gone(g); if (N.state !== 'play') return; q.tok = ''; return; } if (m.t === 'r') { q.ready = !!m.on; return roster(); } if (m.t === 'h' && N.state === 'lobby') { q.hero = heroOk(m.k); q.skin = m.skin ? 1 : 0; return roster(); }
    if (N.state !== 'play' || !G || G.over) return; const I = In[i] ||= {};
    if (m.t === 'i') { I.x = num(m.x, -1, 1, 0); I.y = num(m.y, -1, 1, 0); if (Number.isFinite(m.px) && Number.isFinite(m.py)) { I.px = m.px; I.py = m.py; I.tp = m.tp; } }
    else if (m.t === 'k') { if (m.d) I.dash = true; if (m.a) I.act = true; } else if (m.t === 'c') { const w = order(i, m); if (w) post(q.c, { t: 'say', x: w }); }
  }
  // 誰按了什麼，就用誰的身分去做
  function order(i, m) {
    const a = Array.isArray(m.a) ? m.a : [], b = Number.isInteger(a[0]) ? G.byId.get(a[0]) : null; G.cur = i;
    try { switch (m.f) {
      case 'build': { const [k, x, y] = a; if (G.surv || typeof k !== 'string' || !Object.hasOwn(G.td ? D.TD.tower : D.BUILD, k) || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= Sim.N || y >= Sim.N) return ''; return R1.build(G, k, x, y); }
      case 'upgrade': return b ? R1.upgrade(G, b) : ''; case 'repair': return b ? R1.repair(G, b) : ''; case 'remove': if (b) R1.remove(G, b); return ''; case 'repairAll': R1.repairAll(G); return ''; case 'eat': R1.eat(G); return '';
      case 'take': { const c = G.choice?.[a[0]]; if (c && c.k === a[1]) { R1.take(G, a[0]); G.P[i].wait = 0; } return ''; } case 'reroll': R1.reroll(G); return ''; case 'pray': return a[0] === 0 || a[0] === 1 || a[0] === 2 ? R1.pray(G, a[0]) : ''; case 'early': early(); return '';
    } } catch (e) { console.error(e); } finally { if (G) G.cur = 0; } return '';
  }
  function early() { if (!N.host) { post(up, { t: 'c', f: 'early' }); return; } if (G.td) { if (G.td.rest > 0) R1.tdWave(G, true); } else if (!G.night && !G.surv) G.clock = Math.min(G.clock, 0.05); }
  // 朋友按的動作送給房主；先在自己這邊檢查，不行就馬上說原因
  const ask = (f, ...a) => post(up, { t: 'c', f, a }), guest = () => N.state === 'play' && !N.host;
  const wrap = (k, f) => { Sim[k] = (...a) => guest() ? f(...a) : R1[k](...a); };
  wrap('build', (G, k, x, y) => { const w = R1.canBuild(G, k, x, y); if (!w) ask('build', k, x, y); return w; });
  wrap('upgrade', (G, b) => { const u = R1.upInfo(G, b), w = !u ? '已經是最高級' : u.why || (R1.afford(G, u.cost) ? '' : '材料不夠'); if (!w) ask('upgrade', b.id); return w; });
  wrap('repair', (G, b) => { const w = G.night && G.fixCd > 0 ? `再等 ${Math.ceil(G.fixCd)} 秒才能修理` : !R1.fixable(G, b) ? '晚上要靠近才能修理' : R1.afford(G, R1.repairCost(b)) ? '' : '材料不夠'; if (!w) ask('repair', b.id); return w; });
  wrap('remove', (G, b) => ask('remove', b.id)); wrap('repairAll', G => { if (G.night && G.fixCd > 0) return 0; const n = G.blds.filter(b => b.hp < b.mhp - 0.5 && R1.fixable(G, b) && R1.afford(G, R1.repairCost(b))).length; if (n) ask('repairAll'); return n; });
  wrap('eat', G => { const ok = !G.p.dead && G.res.food >= 5 && G.p.hp < G.st.hp; if (ok) ask('eat'); return ok; }); wrap('take', (G, i) => { const c = G.choice?.[i]; if (c) { ask('take', i, c.k); G.choice = null; } }); wrap('reroll', () => ask('reroll'));
  wrap('pray', (G, n) => { if (n === 1 && G.res.energy < 8) return '源能不夠'; ask('pray', n); G.altar = null; G.prayed = now() + 1500; return ''; }); wrap('tdWave', () => early()); wrap('end', () => {});

  // ---------- 開始一局 ----------
  const startMsg = i => ({ t: 'start', me: i, set: N.set, K: G.K, list: pub() });
  function start() {
    if (!N.host || N.state !== 'lobby') return '只有房主能開始'; if (seats.length < 2) return '至少要 2 個人'; const w = seats.find((q, i) => i && !q.ready); if (w) return `${w.name} 還沒準備好`;
    Object.assign(seats[0], mine()); const { mode: m, hard, map } = N.set; G = R1.team({ list: seats.map(q => ({ hero: q.hero, tech: q.tech, gear: q.gear, town: q.town })), mode: m, hard, map: m === 'survivor' ? map : 0, seed: (Math.random() * 2 ** 31) | 0 });
    In = seats.map(() => ({})); seats.forEach((q, i) => { q.cache = null; q.pend = []; if (q.c) post(q.c, startMsg(i)); }); go(); N.list = pub(); return '';
  }
  function go() { N.state = 'play'; done = false; acc = 0; tLast = now(); tTick = tSend = fxi = 0; N.over = null; begin(true); ui('begin'); }
  function finishHost() { if (!N.host || !G || G.over) return; R1.end(G, false); }
  const bye = () => { if (N.host) all({ t: 'bye' }); };
  function room() { // 看完結算，回到房間
    ui('end'); G = null; if (N.host) { for (let i = seats.length - 1; i > 0; i--) if (!seats[i].c) seats.splice(i, 1); seats.forEach((q, i) => { q.ready = !i; q.off = false; }); N.state = 'lobby'; townQuiet(); roster(); } else if (up?.open) { N.state = 'lobby'; townQuiet(); post(up, { t: 'r', on: false }); ui('room'); } else fail('和房主的連線斷了，房間已關閉。');
  }
  function townQuiet() { townScreen(); }

  // ---------- 房主：往前算 ----------
  function advance(I) { // 不管是畫面更新還是背景計時叫的，都只補上真正過去的時間
    const t = now(); acc = Math.min(0.12, acc + Math.max(0, t - tLast) / 1000); tLast = t; if (!G || G.over) { tick(t); return; }
    const me0 = In[0] ||= {}; me0.x = I?.x || 0; me0.y = I?.y || 0; if (I?.dash) me0.dash = true; if (I?.act) me0.act = true; 
    while (acc >= 1 / 60) { acc -= 1 / 60; R1.step(G, 1 / 60, In); for (const q of In) if (q) q.dash = q.act = false; }
    for (let i = fxi; i < G.fx.length; i++) for (const q of seats) if (q.c && q.pend.length < 400) q.pend.push(G.fx[i]); fxi = G.fx.length; tick(t);
  }
  function tick(t) { if (t - tTick < TICK || !G) return; tTick = t; tickN++; for (const q of seats) if (q.c && N.state === 'play' && now() - q.g?.seen > GONE) gone(q.g); if (N.state !== 'play' || !G) return; if (!seats.some(q => q.c)) { for (const q of seats) q.pend = []; return; } const W = gather(), B = pack(); seats.forEach((q, i) => { if (!q.c || jam(q.c)) return; post(q.c, diff(q, i, W)); raw(q.c, B); }); }
  // 慢慢變的東西：和上次送的不一樣才送
  const sid = o => o._i ??= ++N.seq; N.seq = 0;
  const LISTS = {
    nodes: o => o._s ??= [JSON.stringify([o.k, o.tx, o.ty]), { k: o.k, tx: o.tx, ty: o.ty, x: r1(o.x), y: r1(o.y), s: r3(o.s), v: o.v }],
    pois: o => { const v = { k: o.k, x: r1(o.x), y: r1(o.y), state: o.state, t: r1(o.t), box: o.box, big: o.big ? 1 : undefined, gift: o.gift }; return [JSON.stringify(v), v]; },
    gems: o => [`${o.k}|${r1(o.n)}|${o.to ?? ''}`, { k: o.k, n: r1(o.n), to: o.to ?? null, id: o.k === 'gear' ? o.id : undefined, x: Math.round(o.x), y: Math.round(o.y) }],
    pools: o => [`${Math.round(o.x / 20)}|${Math.round(o.y / 20)}`, { x: Math.round(o.x), y: Math.round(o.y), r: Math.round(o.r), t: r1(o.t) }], zones: o => ['', { x: Math.round(o.x), y: Math.round(o.y), r: Math.round(o.r), t: r3(o.t), T: r3(o.T), meteor: o.meteor }],
    totems: o => ['', { x: Math.round(o.x), y: Math.round(o.y), t: r1(o.t) }], turrets: o => [Math.cos(o.a) < 0 ? 'l' : 'r', { x: Math.round(o.x), y: Math.round(o.y), t: r1(o.t), a: r1(o.a) }],
    blds: o => { const v = { id: o.id, ow: o.ow, k: o.k, lv: o.lv, x: o.x, y: o.y, tx: o.tx, ty: o.ty, hp: Math.ceil(o.hp), mhp: Math.round(o.mhp), spent: o.spent, off: o.off > 0 ? 1 : 0 }; return [JSON.stringify(v), v]; },
  };
  function gather() { // 每一刻只算一次，再和每個朋友上次收到的比
    const W = { g: {}, l: {}, p: [], f: [] }, s = G.surv, d = G.td, put = (k, v) => { W.g[k] = JSON.stringify(v ?? null); };
    for (const k of ['lv', 'need', 'day', 'night', 'dawn', 'hungry', 'over', 'gates', 'dirs', 'map', 'hard', 'K']) put(k, G[k]); put('xp', r1(G.xp)); put('time', r1(G.time)); put('clock', r1(G.clock)); put('fixCd', r1(G.fixCd || 0)); put('overload', Math.ceil(G.overload || 0)); put('res', Object.fromEntries(Object.entries(G.res).map(([k, v]) => [k, Math.floor(v)])));
    put('seen', G.seen.join('')); put('spawn', G.spawn && { left: G.spawn.left, name: G.spawn.name }); put('td', d && { wave: d.wave, rest: r1(d.rest), leak: d.leak, n: d.q.length }); put('surv', s && { i: s.i, k: s.k, size: s.size, fogs: s.fogs?.map(o => ({ x: Math.round(o.x), y: Math.round(o.y), r: Math.round(o.r), warn: o.warn > 0 ? 1 : 0, t: Math.ceil(o.t) })) });
    if (tickN % 11 === 0 || G.over || !W0) W0 = JSON.stringify({ ...G.stat, dmg: Object.fromEntries(Object.entries(G.stat.dmg).map(([k, v]) => [k, Math.round(v)])) }); W.g.stat = W0;
    for (const k in LISTS) W.l[k] = G[k].map(o => [sid(o), ...LISTS[k](o)]);
    W.p = G.P.map(q => { const p = q.p; return [Math.round(p.x), Math.round(p.y), p.face, r1(p.move), Math.ceil(p.hp), Math.round(q.st.hp), p.shield ? 1 : 0, p.inv > 0.3 ? 1 : 0, p.dash > 0 ? 1 : 0, p.dead ? (p.out || p.off ? 1e9 : r1(p.dead)) : 0, r1(p.save || 0), p.out ? 1 : 0, p.off ? 1 : 0, p.swing > 0 ? 1 : 0, Math.ceil(p.bar || 0), p.tp || 0, r1(Math.max(0, p.cd)), q.lion > 0 ? 1 : 0]; });
    const b = G.foes.find(e => e.k === 'boss'); W.b = b ? { id: b.id & 65535, hp: Math.ceil(b.hp), mhp: Math.ceil(b.mhp), st: b.st, cx: r3(b.cx || 0), cy: r3(b.cy || 0), stun: b.stun > 0 ? 1 : 0 } : null; W.w = G.P.map(q => { const w = q.weapons.find(w => w.k === 'blade' && w.rings); return w ? { n: w.n, rings: w.rings.map(Math.round), evo: w.evo } : 0; }); return W;
  }
  let W0 = '';
  const FAR = { dmg: 9, die: 9, boom: 9, arc: 6, chop: 3, pop: 4, root: 6, build: 6, ice: 5, raise: 3, hurt: 6, xp: 1 }, ANY = { note: 1, phase: 1, roar: 1, win: 1, lose: 1, down: 1, out: 1, story: 1, spoil: 1, leak: 1 };
  function diff(q, i, W) {
    const C = q.cache ||= { g: {}, l: {}, me: {}, w: '' }, m = { t: 's', p: W.p }, P = G.P[i]; for (const k in W.g) if (C.g[k] !== W.g[k]) { (m.g ||= {})[k] = JSON.parse(W.g[k]); C.g[k] = W.g[k]; }
    for (const k in W.l) { const c = C.l[k] ||= new Map(), add = [], seen = new Set(); for (const [id, sig, v] of W.l[k]) { seen.add(id); if (c.get(id) !== sig) { c.set(id, sig); add.push([id, v]); } } const del = []; if (c.size > seen.size) for (const id of c.keys()) if (!seen.has(id)) { del.push(id); c.delete(id); } if (add.length || del.length) (m.l ||= {})[k] = [add, del]; }
    const mePut = (k, v) => { const s = JSON.stringify(v ?? null); if (C.me[k] !== s) { C.me[k] = s; (m.me ||= {})[k] = v ?? null; } }; for (const k of ['hero', 'skills', 'choice', 'rerolls', 'first', 'loot', 'altar', 'picks', 'gear', 'tech', 'town']) mePut(k, P[k]);
    mePut('weapons', P.weapons.map(w => ({ k: w.k, lv: w.lv, evo: w.evo, n: w.n, rings: w.rings?.map(Math.round) }))); mePut('st', Object.fromEntries(Object.entries(P.st).map(([k, v]) => [k, r3(v)]))); mePut('left', P.choice ? Math.ceil(20 - P.wait) : 0); const w = JSON.stringify(W.w); if (C.w !== w) { C.w = w; m.w = W.w; } if (W.b) m.b = W.b;
    const cnt = {}, p = P.p.out ? (G.P.find(x => !x.p.dead) || P).p : P.p; for (const f of q.pend) { if (f.k === 'cast' || (f.k === 'dash' && f.i === i) || ((f.k === 'xp' || f.k === 'level' || f.k === 'gear') && f.i !== i)) continue; if (!ANY[f.k]) { const x = f.pts ? f.pts[0][0] : f.x, y = f.pts ? f.pts[0][1] : f.y; if (x != null && Math.hypot(x - p.x, y - p.y) > 950) continue; if ((cnt[f.k] = (cnt[f.k] || 0) + 1) > (FAR[f.k] || 12)) continue; } const o = {}; for (const k in f) o[k] = k === 'pts' ? f.pts.map(a => a.map(Math.round)) : typeof f[k] === 'number' ? Math.round(f[k]) : f[k]; (m.fx ||= []).push(o); } q.pend = []; return m;
  }
  // 一直在動的東西：怪物 11 格、子彈 8 格、怪物的子彈 8 格、召喚物 8 格
  let bid = 0;
  function pack() {
    const F = G.foes, B = G.bolts.slice(0, 250), H = G.shots.slice(0, 250), A = G.allies.slice(0, 250), b = new ArrayBuffer(8 + F.length * 11 + (B.length + H.length + A.length) * 8), v = new DataView(b); let o = 0; const u8 = n => { v.setUint8(o, n); o++; }, u16 = n => { v.setUint16(o, Math.max(0, Math.min(65535, n))); o += 2; }, id = e => { v.setUint16(o, (e._b ??= ++bid) & 65535); o += 2; };
    u16(F.length); for (const e of F) { v.setUint16(o, e.id & 65535); o += 2; u8(FK.indexOf(e.k)); u8((e.face < 0 ? 1 : 0) | (e.hit > 0 ? 2 : 0) | (e.burnT > 0 ? 4 : 0) | (e.chill > 0 ? 8 : 0) | (e.sh > 0 ? 16 : 0) | (e.lunge > 0 ? 32 : 0) | (e.nest != null ? 64 : 0) | (e.t > (e.k === 'spore' ? 1.85 : 0.5) ? 128 : 0)); u16(e.x * 8); u16(e.y * 8); u8(Math.ceil(Math.max(0, Math.min(1, e.hp / e.mhp)) * 255)); u8(Math.min(255, e.r * 4)); u8(Math.min(255, e.sp / 2)); }
    u16(B.length); for (const e of B) { id(e); u8(Math.max(0, BOLT.indexOf(e.k)) | (e.big ? 16 : 0)); u8(Math.round(((e.a % T2) + T2) % T2 / T2 * 255)); u16(e.x * 8); u16(e.y * 8); } u16(H.length); for (const e of H) { id(e); u8(e.r); u8(e.d > 15 ? 1 : 0); u16(e.x * 8); u16(e.y * 8); } u16(A.length); for (const e of A) { id(e); u8(AK.indexOf(e.k)); u8((e.face < 0 ? 1 : 0) | (e.hitT > 0 ? 2 : 0)); u16(e.x * 8); u16(e.y * 8); } return b;
  }

  // ---------- 朋友：照房主送來的畫 ----------
  let maps = {}, bodiesM = {}, gap = 0.1, lastBody = 0, W1 = [];
  function fromHost(m) {
    if (m.t === 'no') { if (N.state === 'retry') { fail('這一局已經結束了。'); return; } fail(String(m.why).slice(0, 60)); return; } if (m.t === 'bye') { fail('房主離開了，房間已關閉。'); return; }
    if (m.t === 'say') { say(String(m.x).slice(0, 60), true); return; } if (m.t === 'ping') return;
    if (m.t === 'room' && Array.isArray(m.list)) { N.list = m.list.slice(0, MAX).map(q => ({ name: cleanName(q.name), hero: heroOk(q.hero), skin: q.skin ? 1 : 0, ready: !!q.ready, off: !!q.off })); N.me = int(m.me, 0, 5); N.set = { mode: ['survivor', 'td', 'defense'].includes(m.set?.mode) ? m.set.mode : 'survivor', hard: int(m.set?.hard, 0, 2), map: int(m.set?.map, 0, 4) }; if (N.state === 'busy') { clearTimeout(timer); N.state = 'lobby'; startWorker(); } ui('room'); return; }
    if (m.t === 'start') { const back = N.state === 'retry' && G; clearTimeout(timer); N.me = int(m.me, 0, 5); N.set = m.set; N.list = m.list; fresh(m); startWorker(); if (back) { N.state = 'play'; tLast = now(); hudInit(); resume(); ui('room'); } else go(); return; }
    if (m.t === 's' && N.state === 'play' && G) state(m);
  }
  function fresh(m) {
    const { mode: k, hard, map } = m.set, h = heroOk(m.list[m.me]?.hero), G0 = R1.create({ hero: h, mode: 'td', hard, tech: S.tech, town: S.town.b, gear: S.gear.on, seed: 1 }); maps = {}; bodiesM = {}; W1 = [];
    G = { ...G0, K: m.K, map: k === 'survivor' ? map : 0, td: k === 'td' ? { wave: 0, rest: 1, leak: 0, q: [] } : null, surv: k === 'survivor' ? { i: 0, k: 1, size: 1, fogs: [] } : null, night: k !== 'defense', nodes: [], pois: [], gems: [], pools: [], zones: [], totems: [], turrets: [], allies: [], foes: [], shots: [], bolts: [], blds: k === 'survivor' ? [] : G0.blds.slice(0, 1), choice: null, picks: 0, weapons: [], skills: {}, loot: [], seen: new Array(441).fill(0), dirs: [], gates: k === 'td' ? G0.gates : [], spawn: { left: 0, name: '' }, fx: [], mates: m.list.map(() => ({ x: MID, y: MID, face: 1, move: 0, hp: 1, mhp: 1 })), ghost: 1 };
    G.p.tp = -1; R1.link(G); if (G.blds[0]) maps.blds = new Map(); G.blds = []; G.grid.fill(0); G.byId.clear(); if (k !== 'survivor') { G.core0 = { id: 1, k: 'core', lv: 1, x: MID, y: MID, tx: C, ty: C, hp: 1, mhp: 1 }; G.blds = [G.core0]; R1.put(G, G.core0); }
  }
  function state(m) {
    if (m.g) for (const k in m.g) { const v = m.g[k]; if (k === 'seen') G.seen = Array.from(v, Number); else if (k === 'td') { if (v) { v.q = new Array(v.n).fill(0); G.td = v; } } else if (k === 'surv') { if (v) { v.fogs ||= []; G.surv = v; } } else if (k === 'over') N.over = v; else if (k === 'spawn') G.spawn = v || { left: 0, name: '' }; else if (k === 'time') { if (Math.abs(G.time - v) > 0.4) G.time = v; } else G[k] = v; }
    if (m.l) for (const k in m.l) { if (!Object.hasOwn(LISTS, k)) continue; const M = maps[k] ||= new Map(), [add, del] = m.l[k]; for (const [id, v] of add) { const o = M.get(id); if (o) { if (k === 'gems') { delete v.x; delete v.y; } if (k === 'blds' && v.hp < o.hp) o.hit = 0.15; Object.assign(o, v); } else { M.set(id, v); if (k === 'blds') { if (v.k === 'core' && G.core0) { Object.assign(G.core0, v); M.set(id, G.core0); } else R1.put(G, v); } } } for (const id of del) { const o = M.get(id); M.delete(id); if (k === 'blds' && o) { G.byId.delete(o.id); G.grid[o.ty * Sim.N + o.tx] = 0; } } G[k] = [...M.values()]; }
    if (m.me) for (const k in m.me) { const v = m.me[k]; if (k === 'altar') { if (v == null || now() > (G.prayed || 0)) G.altar = v; } else if (k === 'weapons') { for (const w of v) { const o = G.weapons.find(x => x.k === w.k); w.a = o?.a || 0; w.t = 0; } G.weapons = v; hudKit(); } else if (k === 'skills') { G.skills = v || {}; hudKit(); } else if (k === 'loot') G.loot = v || []; else G[k] = v; } if (m.w) W1 = m.w;
    m.p.forEach((a, i) => { const q = G.mates[i]; if (!q) return; const [x, y, face, move, hp, mhp, shield, inv, dash, dead, save, out, off, swing, bar, tp, cd, lion] = a; if (i === N.me) { const p = G.p; if (p.tp !== tp) { p.tp = tp; if (Math.hypot(cam.x - x, cam.y - y) > 300) { cam.x = x; cam.y = y; } p.x = x; p.y = y; p.dash = 0; } Object.assign(p, { hp, shield, dead, save, out, off, bar, cd }); if (swing) p.swing = 0.15; if (inv && p.inv < 0.31) p.inv = 0.4; G.lion = lion; } else { Object.assign(q, { fx: q.x, fy: q.y, tx: x, ty: y, u: 0, face, move, hp, mhp, shield, dash, dead, save, out, off, swing }); if (!q.ok || Math.hypot(q.x - x, q.y - y) > 400) { q.x = q.fx = x; q.y = q.fy = y; q.ok = 1; } } });
    N.boss = m.b || null; if (m.fx) for (const f of m.fx) if (G.fx.length < 500) G.fx.push(f); if (N.over && !G.over) G.over = N.over;
  }
  function bodies(b) {
    if (!G || !G.ghost) return; if (!(b instanceof ArrayBuffer)) { if (!ArrayBuffer.isView(b)) return; b = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } const t = now(); if (lastBody) gap = gap * 0.85 + Math.min(0.4, (t - lastBody) / 1000) * 0.15; lastBody = t; const v = new DataView(b); let o = 0; const u8 = () => v.getUint8(o++), u16 = () => { o += 2; return v.getUint16(o - 2); };
    const read = (k, f) => { const old = bodiesM[k] || new Map(), M = new Map(), n = u16(); for (let i = 0; i < n; i++) { const id = u16(), a = u8(), c = u8(), x = u16() / 8, y = u16() / 8; let e = old.get(id); if (!e || Math.hypot(e.x - x, e.y - y) > 260) e = { id, x, y, wob: Math.random() * 6, w: Math.random() * 6, t: 0, born: 1 }; e.fx = e.x; e.fy = e.y; e.tx = x; e.ty = y; e.u = 0; f(e, a, c); M.set(id, e); } bodiesM[k] = M; G[k] = [...M.values()]; };
    read('foes', (e, a, c) => { e.k = FK[a] || 'slime'; e.face = c & 1 ? -1 : 1; if (c & 2) e.hit = 0.1; e.burnT = c & 4 ? 1 : 0; e.chill = c & 8 ? 1 : 0; e.sh = c & 16 ? 1 : 0; e.lunge = c & 32 ? 0.2 : 0; e.nest = c & 64 ? 1 : null; e.t = c & 128 ? 2 : 0; e.vx = e.face; e.mhp = 255; e.hp = u8(); e.r = u8() / 4; e.sp = u8() * 2; const B = N.boss; if (e.k === 'boss' && B && B.id === e.id) { e.hp = B.hp; e.mhp = B.mhp; e.st = B.st; e.cx = B.cx; e.cy = B.cy; e.stun = B.stun; } });
    read('bolts', (e, a, c) => { e.k = BOLT[a & 15] || 'fire'; e.big = a & 16; e.a = c / 255 * T2; }); read('shots', (e, a, c) => { e.r = a; e.d = c ? 16 : 1; }); read('allies', (e, a, c) => { e.k = AK[a] || 'skel'; e.face = c & 1 ? -1 : 1; e.hitT = c & 2 ? 0.2 : 0; e.t = 1; });
  }
  const glide = (e, dt) => { if (e.tx == null) return; e.u = Math.min(1.3, e.u + dt / Math.max(0.05, gap)); e.x = e.fx + (e.tx - e.fx) * e.u; e.y = e.fy + (e.ty - e.fy) * e.u; };
  function follow(dt, I) {
    if (!G.over) { G.time += dt; if (G.p.tp >= 0) for (let d = dt; d > 0; d -= 1 / 60) { R1.walk(G, Math.min(d, 1 / 60), I); I.dash = false; } }
    G.clock -= dt; G.p.swing = Math.max(0, (G.p.swing || 0) - dt); for (const e of G.foes) { glide(e, dt); e.wob += dt * 6; e.hit -= dt; e.lunge -= dt; } for (const e of G.bolts) glide(e, dt); for (const e of G.shots) glide(e, dt); for (const e of G.allies) { glide(e, dt); e.w += dt * 8; } G.mates.forEach((q, i) => i !== N.me && glide(q, dt));
    for (const k of ['pools', 'zones', 'totems', 'turrets']) for (const o of G[k]) o.t = Math.max(0.01, o.t - dt); for (const b of G.blds) if (b.hit > 0) b.hit -= dt; for (const w of G.weapons) if (w.rings) w.a = (w.a + dt * 3) % T2;
    for (const o of G.gems) if (o.to != null) { const q = o.to === N.me ? G.p : G.mates[o.to]; if (q) { o.v = Math.min(1500, (o.v || 120) + 900 * dt); const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1, k = Math.min(1, o.v * dt / l); o.x += dx * k; o.y += dy * k; } }
  }
  function beat() { const t = now(); if (!up?.open || t - tSend < SEND) return; tSend = t; if (N.state === 'play' && G && !G.over && G.p.tp >= 0) post(up, { t: 'i', x: r1(N.ix || 0), y: r1(N.iy || 0), px: r1(G.p.x), py: r1(G.p.y), tp: G.p.tp }); else if (t - (N.pinged || 0) > 1500) { N.pinged = t; post(up, { t: 'ping' }); } if (t - heard > GONE) { const c = up; up = null; try { c.close(); } catch {} up = c; lost(); } }

  // ---------- 背景計時：分頁切走時瀏覽器會停掉畫面更新，用 Worker 讓遊戲繼續 ----------
  function startWorker() { if (worker) return; try { worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'], { type: 'text/javascript' }))); worker.onmessage = pulse; } catch { worker = { terminate() { clearInterval(this.i); }, i: setInterval(pulse, 40) }; } }
  function stopWorker() { worker?.terminate(); worker = null; }
  function pulse() {
    if (N.state === 'off') { stopWorker(); return; } if (N.state === 'retry') { retry(); return; } if (N.host) { if (N.state === 'play' && G && now() - tLast > 120) { advance(null); if (G) G.fx.length = fxi = 0; } else if (N.state === 'lobby' && now() - (N.pinged || 0) > 1500) { N.pinged = now(); all({ t: 'ping' }); for (const q of [...seats]) if (q.c && now() - q.g.seen > GONE) gone(q.g); } return; }
    if (document.hidden) N.ix = N.iy = 0; beat();
  }

  // ---------- 每一格畫面 ----------
  let look = null;
  function frame(dt) {
    const I = mode === 'play' ? input() : (press = {}, { x: 0, y: 0 }); if (G.p.dead) I.dash = I.act = false;
    if (N.host) { advance(I); if (!G) return; } else { N.ix = I.x; N.iy = I.y; if (I.dash && G.p.dashCd > 0) I.dash = false; if (I.dash || I.act) post(up, { t: 'k', d: I.dash ? 1 : 0, a: I.act ? 1 : 0 }); follow(dt, { ...I }); beat(); if (N.state !== 'play' || !G) return; }
    effects(); fxi = 0; if (mode !== 'end') { hud(dt); if ((N.hudT = (N.hudT || 0) - dt) <= 0) { N.hudT = 0.1; ui('hud'); } Sound.mode(G.foes.some(e => e.k === 'boss') ? 'boss' : G.night ? 'night' : 'day'); } $('ver').hidden = false;
    if (G.over && !done) { done = true; Sound.mode(''); hudT = 0; ui('end'); tool = null; finish(); } else if (G.altar != null && mode === 'play' && !G.p.dead) altar(); else if (mode === 'pick' && G.p.dead) resume();
    cam.s = cam.s > 0.4 ? cam.s * (1 - 7 * dt) : 0; look = G.p; if (G.p.out) { const q = crew().find(q => !q.dead); if (q) look = q; } const k = Math.min(1, dt * 7); cam.x += (look.x - cam.x) * k; cam.y += (look.y - 20 - cam.y) * k; paint(dt, G); if (bigMap && mode === 'play') paintMap();
  }
  // 全隊現在的樣子，房主和朋友的來源不同，這裡整理成一樣
  const crew = () => G.P ? G.P.map((q, i) => ({ i, x: q.p.x, y: q.p.y, face: q.p.face, move: q.p.move, hp: q.p.hp, mhp: q.st.hp, shield: q.p.shield, dash: q.p.dash > 0, dead: q.p.dead, save: q.p.save || 0, out: q.p.out, off: q.p.off, swing: q.p.swing > 0, blade: q.weapons.find(w => w.k === 'blade' && w.rings) })) : G.mates.map((q, i) => i === N.me ? { ...G.p, i, mhp: G.st.hp, save: G.p.save || 0 } : { ...q, i, save: q.save || 0, dash: q.dash, blade: W1[i] || null });
  const team = () => !G ? [] : crew().map(q => ({ i: q.i, name: N.list[q.i]?.name || '', hero: N.list[q.i]?.hero || 'mage', hp: Math.max(0, Math.ceil(q.hp)), max: Math.round(q.mhp), state: q.off ? 'off' : q.out ? 'out' : q.dead ? 'down' : 'ok', left: q.dead && !q.out && !q.off ? Math.ceil(q.dead) : 0, save: Math.min(1, q.save / 3) }));
  const choice = () => G && !G.over && G.choice ? { list: G.choice, left: N.host ? Math.ceil(20 - G.P[0].wait) : G.left || 0, rerolls: G.rerolls, lv: G.lv } : null;
  function pick(i) { const c = G?.choice?.[i]; if (!c || G.over) return; Sim.take(G, i); if (N.host) G.P[0].wait = 0; hudKit(); Sound.play(c.type === 'evo' ? 'evo' : 'up'); ui('hud'); }
  function fx(f, far) { // 回傳 true 表示已經處理，不用再畫
    const who = N.list[f.i]?.name || '隊友'; if (f.k === 'story') { if (Number.isInteger(f.j) && D.NOTES[f.j] && !S.notes.includes(f.j)) { S.notes.push(f.j); save(); } say('在遺跡找到線索，每人多選一次能力'); return true; } if (f.k === 'out') { say(far ? `${who} 出局了，打倒菁英就會回來` : '你先出局了，隊友打倒菁英你就會回來', true); return true; }
    if (f.k === 'down') { if (far) say(`${who} 倒地了，過去站在旁邊 3 秒`, true); else say('你倒地了，等隊友來救', true); return false; } if (!far) return false; if (f.k === 'hurt') { puff(f.x, f.y - 24, 4, ['#ff5a4a', '#a01c2c'], { v: 100, r: 3, g: 200 }); return true; } return f.k === 'xp' || f.k === 'level' || f.k === 'gear' || f.k === 'dash' || f.k === 'shield';
  }
  function dots(m, X, Y, r) { for (const q of crew()) { if (q.i === N.me || q.off || q.out) continue; m.fillStyle = q.dead ? '#ff5a4a' : COL[q.i]; m.strokeStyle = '#000'; m.lineWidth = 2; m.beginPath(); m.arc(X(q.x), Y(q.y), r, 0, TAU); m.fill(); m.stroke(); } }
  function mates(list, L, t, on) {
    for (const q of crew()) { if (q.off || q.out || !on(q, 60)) continue; const me = q.i === N.me; if (me && !q.dead) continue; const k = N.list[q.i]?.hero || 'mage', sk = N.list[q.i]?.skin || 0, c = COL[q.i];
      list.push([q.y, () => { shade(q.x, q.y, 21); g.strokeStyle = c; g.lineWidth = 3; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(q.x, q.y, 24, 10, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
        if (q.dead) { const s = Art.hero(k, 7, sk), u = Math.min(1, q.save / 3); g.setLineDash([10, 8]); g.lineWidth = 3; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(q.x, q.y, 75, 52, 0, 0, TAU); g.stroke(); g.setLineDash([]); if (u > 0) { g.lineWidth = 8; g.strokeStyle = '#8fe87a'; g.beginPath(); g.ellipse(q.x, q.y, 75, 52, 0, -TAU / 4, -TAU / 4 + TAU * u); g.stroke(); } g.globalAlpha = 0.8; draw(s, q.x + q.face * 30, q.y + 4, q.face, 1, -q.face * 1.35); g.globalAlpha = 1; L(q.x, q.y, 150, '#ffe2b0', 0.5); return; }
        const m = q.move > 0.1, st = t * 5.2 + q.i, s = Art.hero(k, q.dash ? 6 : m ? Math.floor(t * 10 + q.i) % 4 : q.swing ? 5 : 4, sk); draw(s, q.x, q.y - (m ? Math.abs(Math.sin(st * Math.PI)) * 1.5 : 0), q.face, 1, (q.dash ? q.face * 0.24 : 0) + (m ? Math.sin(st * Math.PI) * 0.035 : 0), m ? 1 : 1 + Math.sin(t * 2.4 + q.i) * 0.014); L(q.x, q.y - 20, 190, '#ffe2b0', 0.5); if (q.shield) { g.strokeStyle = '#7ae8ffaa'; g.lineWidth = 2; g.beginPath(); g.ellipse(q.x, q.y - 42, 40, 52, 0, 0, TAU); g.stroke(); }
        const w = q.blade; if (w) w.rings.forEach((r, j) => { g.globalAlpha = 0.7 * FA(); for (let i = 0; i < w.n; i++) { const a = t * 3 * (j ? -1 : 1) + i * TAU / w.n, z = w.evo ? 42 : 32; g.save(); g.translate(q.x + Math.cos(a) * r, q.y - 10 + Math.sin(a) * r); g.rotate(t * 16); g.drawImage(Art.icon('blade').c, -z / 2, -z / 2, z, z); g.restore(); } g.globalAlpha = 1; }); }]); }
  }
  function names(t, on) { // 名字、血條；看不到的隊友在畫面邊緣畫箭頭
    const txt = (s, x, y, c, z = 17) => { g.font = `800 ${z}px GoRound,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#0d0a14'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }; if (mode === 'end') return;
    for (const q of crew()) { if (q.off || q.out || (q.i === N.me && !q.dead)) continue; const c = COL[q.i], nm = q.i === N.me ? '你' : N.list[q.i]?.name || ''; if (on(q, -130)) { const y = q.y - (q.dead ? 66 : 104); txt(nm, q.x, y, c); if (q.dead) txt(q.save > 0 ? '救援中' : `${Math.ceil(q.dead)} 秒`, q.x, y + 20, '#ffb0a0'); else hpBar(q.x, y + 6, 44, q.hp / q.mhp, q.hp < q.mhp * 0.35 ? '#ff6a5a' : '#8fdc86'); continue; }
      if (q.i === N.me) continue; const a = Math.atan2(q.y - cam.y, q.x - cam.x), vx = (W / 2 - 56) / Z, vy = (H / 2 - 56) / Z, r = Math.min(vx / Math.max(0.01, Math.abs(Math.cos(a))), vy / Math.max(0.01, Math.abs(Math.sin(a)))), x = cam.x + Math.cos(a) * r, y = cam.y + Math.sin(a) * r, pulse = q.dead ? 1 + 0.25 * Math.sin(t * 8) : 1; g.save(); g.translate(x, y); g.rotate(a); g.scale(pulse, pulse); g.fillStyle = q.dead ? '#ff6a5a' : c; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, 0); g.lineTo(-8, -13); g.lineTo(-8, 13); g.closePath(); g.fill(); g.stroke(); g.restore(); txt(q.dead ? `${nm} 倒地` : nm, x - Math.cos(a) * 34, y - Math.sin(a) * 26 + 6, c); }
  }
  return Object.assign(N, { dots, _cut: () => { try { peer?.destroy(); } catch {} }, create, join, leave, bye, start, end: finishHost, room, team, choice, pick, early, frame, fx, mates, names, COL, reroll: () => { if (G?.choice && G.rerolls > 0) Sim.reroll(G); },
    hero(k) { if (!S.heroes.includes(k) || N.state !== 'lobby') return; S.hero = k; save(); if (N.host) { Object.assign(seats[0], mine()); roster(); } else post(up, { t: 'h', k, skin: S.skin[k] ? 1 : 0 }); },
    ready(on) { if (!N.host) post(up, { t: 'r', on: !!on }); }, setup(o) { if (!N.host || N.state !== 'lobby') return; const s = { ...N.set, ...o }; N.set = { mode: ['survivor', 'td', 'defense'].includes(s.mode) ? s.mode : 'survivor', hard: int(s.hard, 0, 2), map: mapOk(int(s.map, 0, 4)) ? int(s.map, 0, 4) : 0 }; seats.forEach((q, i) => { if (i) q.ready = false; }); roster(); } });
})();
addEventListener('pagehide', () => { if (Net.state !== 'off') Net.bye?.(); });
