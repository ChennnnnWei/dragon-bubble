// 後台：遊玩時數。數據一次抓下來，篩選都在這裡算
(() => {
  const DAY = 864e5, COLORS = 5, S = { range: 30, game: '', who: -1, by: 'sum', view: 'chart' }; let box, D, order, more = false;
  const today = () => new Date(Date.now() + 288e5).toISOString().slice(0, 10), shift = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10), md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
  const info = id => GAMES.find(g => g.id === id), gname = id => info(id)?.name || id, pname = i => D.players[i].name || `沒留名字 ${D.players[i].id}`;
  const span = s => { const m = Math.floor(s / 60); return m < 1 ? (s > 0 ? '不到 1 分' : '0') : m < 60 ? `${m} 分` : `${Math.floor(m / 60).toLocaleString()} 小時` + (m % 60 ? ` ${m % 60} 分` : ''); };
  const group = (rows, k) => { const m = new Map(); for (const r of rows) m.set(r[k], (m.get(r[k]) || 0) + r[3]); return m; }, total = rows => rows.reduce((a, r) => a + r[3], 0);
  const color = id => { const i = order.indexOf(id); return i >= 0 && i < COLORS ? `var(--s${i + 1})` : 'var(--other)'; }; // 顏色跟著遊戲走，換篩選不會變色

  async function open(b) {
    box = b; box.replaceChildren(el('p', 'wait', '讀取中…'));
    try { D = await Admin.api('stats'); } catch (e) { if (box.isConnected) box.replaceChildren(el('div', 'card empty', el('p', '', e.message), btn('再試一次', 'main', () => open(b)))); return; }
    const all = group(D.rows, 2); order = [...all.keys()].sort((x, y) => all.get(y) - all.get(x)); if (S.who >= D.players.length) S.who = -1; draw();
  }
  const set = o => { Object.assign(S, o); draw(); };

  function draw() {
    if (!D.rows.length) { box.replaceChildren(el('div', 'card empty', el('h2', '', '還沒有資料'), el('p', '', '玩家更新平台並開始玩以後，這裡就會出現數據。'))); return; }
    const end = today(), first = D.rows.reduce((a, r) => r[0] !== 'old' && r[0] < a ? r[0] : a, end), wide = S.range ? shift(end, 1 - S.range) : first;
    let start = wide < first ? first : wide; if (start > shift(end, -6)) start = shift(end, -6); // 剛開始統計時不畫一大段空白，最少 7 天
    const days = []; for (let d = start; d <= end; d = shift(d, 1)) days.push(d);
    const inRange = D.rows.filter(r => r[0] === 'old' ? !S.range : r[0] >= start), fit = (r, g, w) => (!g || !S.game || r[2] === S.game) && (!w || S.who < 0 || r[1] === S.who), rows = inRange.filter(r => fit(r, 1, 1));
    const pick = el('select'); pick.append(new Option('全部遊戲', ''), ...order.map(g => new Option(gname(g), g))); pick.value = S.game; pick.onchange = () => set({ game: pick.value }); pick.setAttribute('aria-label', '遊戲');
    const bar = el('div', 'bar', seg('期間', [[7, '7 天'], [30, '30 天'], [90, '90 天'], [0, '全部']], S.range, v => set({ range: v })), pick, S.who >= 0 ? btn(`玩家：${pname(S.who)}　✕`, 'chip', () => set({ who: -1 })) : null, btn('重新整理', 'ghost end', () => open(box)));
    const sum = total(rows), people = new Set(rows.map(r => r[1])).size, now = total(rows.filter(r => r[0] === end)), old = total(rows.filter(r => r[0] === 'old'));
    const tile = (k, v) => el('div', 'tile', el('span', '', k), el('b', '', v));
    box.replaceChildren(bar, el('section', 'tiles', tile('總遊玩時數', span(sum)), tile('今天', span(now)), tile('玩家', `${people} 位`), tile('平均每人', span(people ? sum / people : 0))),
      chartCard(rows, days, old), el('div', 'two', games(inRange.filter(r => fit(r, 0, 1)), days), players(inRange.filter(r => fit(r, 1, 0)), days)),
      el('p', 'note', '5 分鐘沒有操作就不算時數。玩家是用裝置分的，同一個人換裝置會算成另一位。', D.sheet ? el('a', '', '打開原始表格，可以幫玩家取名字') : ''));
    const a = box.querySelector('.note a'); if (a) { a.href = D.sheet; a.target = '_blank'; a.rel = 'noopener'; }
  }

  // ---------- 曲線圖和每天的數據 ----------
  function chartCard(rows, days, old) {
    const dated = rows.filter(r => r[0] !== 'old'), at = Object.fromEntries(days.map((d, i) => [d, i])), line = rs => { const a = days.map(() => 0); for (const r of rs) if (r[0] in at) a[at[r[0]]] += r[3]; return a; };
    const split = S.by === 'game' && !S.game; let list;
    if (!split) list = [{ name: S.game ? gname(S.game) : '合計', color: S.game ? color(S.game) : 'var(--s1)', v: line(dated) }];
    else {
      const top = order.slice(0, COLORS); list = top.map(g => ({ name: gname(g), color: color(g), v: line(dated.filter(r => r[2] === g)) }));
      list.push({ name: '其他', color: 'var(--other)', v: line(dated.filter(r => !top.includes(r[2]))) }); list = list.filter(s => s.v.some(Boolean)); if (!list.length) list = [{ name: '合計', color: 'var(--s1)', v: days.map(() => 0) }];
    }
    const card = el('section', 'card'), body = el('div'), tools = el('div', 'tools', S.game ? null : seg('怎麼分', [['sum', '合計'], ['game', '各遊戲']], S.by, v => set({ by: v })), seg('顯示方式', [['chart', '曲線圖'], ['table', '數據']], S.view, v => set({ view: v })));
    card.append(el('div', 'head', el('h2', '', '每天遊玩時數'), tools), body);
    if (S.view === 'table') {
      const t = el('table', 'daily'), multi = list.length > 1; t.append(el('thead', '', el('tr', '', el('th', '', '日期'), ...list.map(s => el('th', 'n', s.name)), multi ? el('th', 'n', '合計') : null)));
      t.append(el('tbody', '', ...days.map((d, i) => el('tr', '', el('td', '', d.replaceAll('-', '/')), ...list.map(s => el('td', 'n', span(s.v[i]))), multi ? el('td', 'n strong', span(list.reduce((a, s) => a + s.v[i], 0))) : null)).reverse())); body.append(el('div', 'scroll', t));
    } else {
      if (list.length > 1) body.append(el('ul', 'legend', ...list.map(s => { const k = el('i'); k.style.background = s.color; return el('li', '', k, s.name); })));
      const hold = el('div', 'plot'); body.append(hold); requestAnimationFrame(() => plot(hold, list, days)); new ResizeObserver((_, o) => hold.isConnected ? hold.clientWidth !== hold.w && plot(hold, list, days) : o.disconnect()).observe(hold);
    }
    if (old) body.append(el('p', 'sub', `另外有 ${span(old)}是開始統計以前玩的，沒有日期，所以不在${S.view === 'table' ? '這張表' : '曲線'}裡。`));
    return card;
  }
  // 平滑曲線，不會凸出實際數值（單調三次內插）
  function curve(p) {
    const n = p.length; if (n < 2) return ''; const s = [], m = []; for (let i = 0; i < n - 1; i++) s.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
    let d = `M${p[0]}`; for (let i = 0; i < n - 1; i++) { const h = (p[i + 1][0] - p[i][0]) / 3; d += `C${[p[i][0] + h, p[i][1] + m[i] * h, p[i + 1][0] - h, p[i + 1][1] - m[i + 1] * h, ...p[i + 1]].map(x => +x.toFixed(2))}`; } return d;
  }
  function plot(hold, list, days) {
    const W = hold.w = hold.clientWidth, H = 280, L = 46, R = 18, T = 14, B = 30, top = Math.max(60, ...list.flatMap(s => s.v)), unit = top >= 3600 ? 3600 : 60, raw = top / unit / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = Math.max([1, 2, 2.5, 5, 10].find(k => k * mag >= raw) * mag, unit === 60 ? 1 : .5), high = Math.ceil(top / unit / step) * step;
    const x = i => L + (W - L - R) * i / (days.length - 1), y = v => T + (H - T - B) * (1 - v / unit / high), g = svg('svg', { width: W, height: H, role: 'img', 'aria-label': `每天遊玩時數曲線圖，${days[0]} 到 ${days.at(-1)}。切到「數據」可以看數字。` });
    for (let v = 0; v <= high + 1e-9; v += step) { const yy = y(v * unit); g.append(svg('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: v ? 'grid' : 'base' }), svg('text', { x: L - 8, y: yy + 4, 'text-anchor': 'end' }, +v.toFixed(2))); }
    g.append(svg('text', { x: W - R, y: T - 2, 'text-anchor': 'end', class: 'unit' }, unit === 3600 ? '單位：小時' : '單位：分鐘'));
    const every = Math.ceil(days.length / Math.max(2, Math.floor((W - L - R) / 64))); days.forEach((d, i) => { if ((days.length - 1 - i) % every === 0) g.append(svg('text', { x: x(i), y: H - 8, 'text-anchor': i === days.length - 1 ? 'end' : 'middle' }, md(d))); });
    for (const s of list) {
      const p = s.v.map((v, i) => [x(i), y(v)]), d = curve(p); if (list.length === 1) { const a = svg('path', { d: `${d}L${x(days.length - 1)},${y(0)}L${L},${y(0)}Z`, class: 'area' }); a.style.fill = s.color; g.append(a); }
      const l = svg('path', { d, class: 'line' }); l.style.stroke = s.color; g.append(l); if (list.length === 1) { const c = svg('circle', { cx: p.at(-1)[0], cy: p.at(-1)[1], r: 4.5, class: 'dot' }); c.style.fill = s.color; g.append(c); }
    }
    const hair = svg('line', { y1: T, y2: H - B, class: 'hair', visibility: 'hidden' }), dots = list.map(s => { const c = svg('circle', { r: 4.5, class: 'dot', visibility: 'hidden' }); c.style.fill = s.color; return c; }); g.append(hair, ...dots); hold.replaceChildren(g); hold.tabIndex = 0;
    let at = days.length - 1; const hide = () => { $('tip').hidden = true; for (const e of [hair, ...dots]) e.setAttribute('visibility', 'hidden'); };
    const show = i => {
      at = Math.max(0, Math.min(days.length - 1, i)); const X = x(at); hair.setAttribute('x1', X); hair.setAttribute('x2', X); hair.setAttribute('visibility', 'visible'); dots.forEach((c, k) => { c.setAttribute('cx', X); c.setAttribute('cy', y(list[k].v[at])); c.setAttribute('visibility', 'visible'); });
      const tip = $('tip'), r = hold.getBoundingClientRect(); tip.replaceChildren(el('span', 'day', days[at].replaceAll('-', '/')), ...[...list].sort((a, b) => b.v[at] - a.v[at]).map(s => { const k = el('i'); k.style.background = s.color; return el('div', '', k, el('b', '', span(s.v[at])), el('span', '', s.name)); }));
      tip.hidden = false; const w = tip.offsetWidth, l = r.left + X + 14; tip.style.left = Math.max(8, l + w > innerWidth - 8 ? r.left + X - w - 14 : l) + 'px'; tip.style.top = Math.max(8, r.top + 20) + 'px';
    };
    hold.onpointermove = hold.onpointerdown = e => show(Math.round((e.clientX - hold.getBoundingClientRect().left - L) / (W - L - R) * (days.length - 1))); hold.onpointerleave = hold.onblur = hide;
    hold.onfocus = () => { if (hold.matches(':focus-visible')) show(at); }; hold.onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); show(at + k); } };
  }
  function spark(v) {
    const W = 84, H = 26, top = Math.max(...v, 1), g = svg('svg', { width: W, height: H, 'aria-hidden': true, class: 'spark' }); g.append(svg('path', { d: curve(v.map((n, i) => [2 + (W - 4) * i / (v.length - 1), 3 + (H - 6) * (1 - n / top)])) })); return g;
  }
  const trend = (rows, days) => { const m = group(rows, 0); return spark(days.map(d => m.get(d) || 0)); };

  // ---------- 兩張列表：點一列就篩選 ----------
  function table(title, heads, rows, hint) { const t = el('table', 'rank', el('thead', '', el('tr', '', ...heads.map(([h, c]) => el('th', c, h)))), el('tbody', '', ...rows)); return el('section', 'card', el('div', 'head', el('h2', '', title), el('span', 'sub', hint)), el('div', 'scroll', t)); }
  function row(on, pick, label, ...cells) { const t = el('tr', on ? 'on' : '', ...cells); t.onclick = pick; const b = t.querySelector('.name'); b.onclick = e => { e.stopPropagation(); pick(); }; b.setAttribute('aria-pressed', on); b.title = label; return t; }
  function games(rows, days) {
    const sum = total(rows), m = group(rows, 2), ids = [...m.keys()].sort((a, b) => m.get(b) - m.get(a));
    return table('遊戲', [['#', 'n no'], ['遊戲', ''], ['走勢', 'trend'], ['玩家', 'n'], ['占比', 'n hide'], ['時數', 'n']], ids.map((g, i) => {
      const mine = rows.filter(r => r[2] === g), on = S.game === g, name = btn('', 'name'); const im = el('img'); im.alt = ''; if (info(g)) { im.src = '../' + info(g).icon; name.append(im); } name.append(el('span', '', gname(g)));
      return row(on, () => set({ game: on ? '' : g }), on ? '取消篩選' : '只看這款', el('td', 'n no', i + 1 + ''), el('td', '', name), el('td', 'trend', trend(mine, days)), el('td', 'n', new Set(mine.map(r => r[1])).size + ''), el('td', 'n hide', (100 * m.get(g) / (sum || 1)).toFixed(0) + '%'), el('td', 'n strong', span(m.get(g))));
    }), '點一款看它的曲線');
  }
  function players(rows, days) {
    const m = group(rows, 1), ids = [...m.keys()].sort((a, b) => m.get(b) - m.get(a)).slice(0, 50);
    const card = table('玩家前 50 名', [['#', 'n no'], ['玩家', ''], ['走勢', 'trend'], ['最常玩', 'hide'], ['最近', 'n hide'], ['時數', 'n']], ids.slice(0, more ? 50 : 10).map((p, i) => {
      const mine = rows.filter(r => r[1] === p), fav = [...group(mine, 2)].sort((a, b) => b[1] - a[1])[0][0], on = S.who === p;
      return row(on, () => set({ who: on ? -1 : p }), on ? '取消篩選' : '只看這位', el('td', 'n no' + (i < 3 ? ' top' : ''), i + 1 + ''), el('td', '', btn(pname(p), D.players[p].name ? 'name' : 'name anon')), el('td', 'trend', trend(mine, days)), el('td', 'hide', gname(fav)), el('td', 'n hide', md(D.players[p].last)), el('td', 'n strong', span(m.get(p))));
    }), '點一位看這位的曲線');
    if (ids.length > 10) card.append(btn(more ? '收起來' : `顯示全部 ${ids.length} 位`, 'ghost full', () => { more = !more; draw(); })); return card;
  }
  Admin.add({ id: 'stats', name: '遊玩時數', open });
})();
