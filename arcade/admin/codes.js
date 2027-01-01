// 後台：序號製造機。規則由 Google 小程式檢查，這裡只負責填寫和顯示
(() => {
  const AUTO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // 拿掉容易看錯的字
  const random = () => { const a = crypto.getRandomValues(new Uint32Array(12)); return [...a].map((n, i) => (i && i % 4 === 0 ? '-' : '') + AUTO[n % AUTO.length]).join(''); };
  const input = (type, at = {}) => Object.assign(el('input'), { type, autocomplete: 'off', ...at });
  let items = null;
  async function open(box) {
    box.replaceChildren(el('p', 'wait', '讀取中…'));
    try { items ||= (await Admin.api('items')).items; } catch (e) { if (box.isConnected) box.replaceChildren(el('div', 'card empty', el('p', '', e.message), btn('再試一次', 'main', () => open(box)))); return; }
    let mode = 'auto'; const list = el('div', 'scroll'), msg = el('p', 'msg'), made = el('div'), how = el('div'), own = el('textarea'), count = input('number', { min: 1, max: 100, value: 1, required: true }), item = el('select'), n = input('number', { min: 1, value: 1 }), uses = input('number', { min: 1, max: 1000, value: 1, required: true }), end = input('date'), note = input('text', { maxLength: 100 });
    msg.setAttribute('role', 'status'); own.rows = 3; own.placeholder = '一行一組，4 到 30 個字，可以用中文、英文和數字'; item.append(...items.map(([k]) => new Option(k))); end.min = new Date(Date.now() + 288e5).toISOString().slice(0, 10);
    const amount = field('數量', n), fixItem = () => { const max = items[item.selectedIndex][1]; amount.hidden = !max; n.max = max || 1; n.required = !!max; }; item.onchange = fixItem; fixItem();
    const fixMode = () => { how.replaceChildren(seg('序號怎麼來', [['auto', '自動產生'], ['own', '自己輸入']], mode, v => { mode = v; fixMode(); }), mode === 'auto' ? field('要做幾組', count) : field('序號', own)); }; fixMode();
    const go = el('button', 'main', '製造序號'), form = el('form', 'card form', el('h2', '', '製造序號'), how, field('獎勵', item), amount, el('div', 'pair', field('每組可以用幾次', uses), field('到期日（可以不填）', end)), field('備註（可以不填）', note), msg, go, made);
    const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };
    form.onsubmit = async e => {
      e.preventDefault(); if (go.disabled) return; const codes = mode === 'auto' ? Array.from({ length: +count.value }, random) : own.value.split(/\n/).map(s => s.trim()).filter(Boolean); if (!codes.length) { say('請輸入序號。', true); return; }
      go.disabled = true; go.textContent = '製造中…'; say(''); made.replaceChildren();
      try {
        const r = await Admin.api('make', { codes, item: item.value, n: +n.value, uses: +uses.value, end: end.value, note: note.value }); own.value = ''; say(`做好了 ${r.codes.length} 組。`);
        const out = el('pre', '', r.codes.join('\n')), copy = btn('全部複製', 'ghost', async () => { try { await navigator.clipboard.writeText(r.codes.join('\n')); copy.textContent = '已複製'; } catch { getSelection().selectAllChildren(out); copy.textContent = '已選取，請按 Ctrl+C'; } }); made.replaceChildren(out, copy); recent();
      } catch (x) { say(x.message, true); }
      go.disabled = false; go.textContent = '製造序號';
    };
    async function recent() {
      if (!list.children.length) list.replaceChildren(el('p', 'sub', '讀取中…'));
      try {
        const a = (await Admin.api('codes')).list, t = el('table', 'rank', el('thead', '', el('tr', '', el('th', '', '序號'), el('th', '', '獎勵'), el('th', 'n', '已用'), el('th', 'hide', '到期日'), el('th', '', '狀態'))), el('tbody', '', ...a.map(c => el('tr', c.state === '未使用' || c.state === '使用中' ? '' : 'off', el('td', 'code', c.code), el('td', '', c.item + (c.n ? ` × ${(+c.n).toLocaleString()}` : '')), el('td', 'n', `${c.used} / ${c.max}`), el('td', 'hide', c.end || '不限'), el('td', '', c.state)))));
        list.replaceChildren(a.length ? t : el('p', 'sub', '還沒有序號。'));
      } catch (x) { list.replaceChildren(el('p', 'bad', x.message)); }
    }
    box.replaceChildren(el('div', 'two codes', form, el('section', 'card', el('div', 'head', el('h2', '', '最近 50 組'), btn('重新整理', 'ghost', recent)), list))); recent();
  }
  Admin.add({ id: 'codes', name: '序號製造機', open });
})();
