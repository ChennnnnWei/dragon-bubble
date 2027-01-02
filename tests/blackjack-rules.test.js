'use strict';
/* 21 點規則自動測試：載入遊戲本體的純函式區段（PURE-START ~ PURE-END）執行。
   執行方式：node tests/blackjack-rules.test.js */
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'arcade', 'blackjack', 'index.html'), 'utf8');
const m = html.match(/\/\*PURE-START\*\/([\s\S]*?)\/\*PURE-END\*\//);
if (!m) { console.error('找不到 PURE 區段'); process.exit(1); }
const pure = new Function(m[1] + '\nreturn { RULES, buildShoe, handValue, isBlackjack, isPair, canDouble, doubleCost, canSplit, splitCost, dealerShouldHit, settleHand, cardValue };');
const { RULES, buildShoe, handValue, isBlackjack, isPair, canDouble, doubleCost, canSplit, splitCost, dealerShouldHit, settleHand } = pure();

let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + ' got=' + JSON.stringify(got) + ' want=' + JSON.stringify(want)); }
}
function C(r, s) { return { r, s: s || 0 }; }   // r: 1=A 11=J 12=Q 13=K
function H(cards, extra) { return Object.assign({ cards, bet: 100, extraBet: 0, freeBet: 0, insuranceBet: 0, fromSplit: false, splitAce: false, done: false, doubled: false }, extra || {}); }

const AM = RULES.american, BR = RULES.british, ES = RULES.spanish, FB = RULES.freebet;

/* ---- 軟硬點數 ---- */
eq('A+6 = 軟17', handValue([C(1), C(6)]), { total: 17, soft: true });
eq('A+6+9 = 硬16', handValue([C(1), C(6), C(9)]), { total: 16, soft: false });
eq('A+A = 軟12', handValue([C(1), C(1)]), { total: 12, soft: true });
eq('A+A+9 = 軟21', handValue([C(1), C(1), C(9)]), { total: 21, soft: true });
eq('K+Q+2 = 22 爆掉', handValue([C(13), C(12), C(2)]).total, 22);
eq('黑傑克判定 A+K', isBlackjack([C(1), C(13)]), true);
eq('三張21不是黑傑克', isBlackjack([C(7), C(7), C(7)]), false);

/* ---- 牌組組成 ---- */
eq('美式 6 副 = 312 張', buildShoe(AM, Math.random).length, 312);
const es = buildShoe(ES, Math.random);
eq('西班牙拿掉數字10 = 288 張', es.length, 288);
eq('西班牙沒有數字10', es.some(c => c.r === 10), false);
eq('西班牙保留 J/Q/K', [11, 12, 13].every(r => es.some(c => c.r === r)), true);

/* ---- 莊家補牌 ---- */
eq('美式軟17停牌', dealerShouldHit([C(1), C(6)], AM), false);
eq('免加註軟17要牌', dealerShouldHit([C(1), C(6)], FB), true);
eq('硬17停牌', dealerShouldHit([C(10), C(7)], FB), false);
eq('16要牌', dealerShouldHit([C(10), C(6)], AM), true);

/* ---- 加倍規則 ---- */
eq('美式前兩張可加倍', canDouble(H([C(5), C(6)]), AM), true);
eq('美式三張不可加倍', canDouble(H([C(2), C(3), C(6)]), AM), false);
eq('英式硬11可加倍', canDouble(H([C(5), C(6)], {}), BR), true);
eq('英式硬12不可加倍', canDouble(H([C(5), C(7)]), BR), false);
eq('英式軟18不可加倍', canDouble(H([C(1), C(7)]), BR), false);
eq('西班牙任意張數可加倍', canDouble(H([C(2), C(3), C(6)]), ES), true);
eq('免加註硬10免費加倍 cost=0', doubleCost(H([C(4), C(6)]), FB), 0);
eq('免加註硬12要自己出 cost=bet', doubleCost(H([C(5), C(7)]), FB), 100);
eq('免加註三張不可加倍', canDouble(H([C(2), C(3), C(5)]), FB), false);

/* ---- 分牌 ---- */
eq('對8可分（美式）', canSplit(H([C(8), C(8)]), AM, [H([])]), true);
eq('10+J 可分（同點對子，美式）', canSplit(H([C(10), C(11)]), AM, [H([])]), true);
eq('免加註對8免費分 cost=0', splitCost(H([C(8), C(8)]), FB), 0);
eq('免加註 10+J 不可分', canSplit(H([C(10), C(11)]), FB, [H([])]), false);
eq('免加註 10+10 不可分', canSplit(H([C(10), C(10)]), FB, [H([])]), false);
eq('已分4手不可再分', canSplit(H([C(8), C(8)]), AM, [H([]), H([]), H([]), H([])]), false);
eq('分A來的手不可再分（canSplit 看 splitAce）', canSplit(H([C(1), C(9)], { splitAce: true }), AM, [H([])]), false);

/* ---- 結算：各規則賠率 ---- */
// 黑傑克賠 3:2：下100，payout=250，net=+150（四規則皆然）
for (const [nm, R] of [['美式', AM], ['英式', BR], ['西班牙', ES], ['免加註', FB]]) {
  const r = settleHand(H([C(1), C(13)]), [C(10), C(7)], R);
  eq(nm + ' 黑傑克賠3:2 payout=250', [r.payout, r.net], [250, 150]);
}
// 普通贏 / 輸 / 平
eq('20點贏17 payout=200', settleHand(H([C(10), C(12)]), [C(10), C(7)], AM).payout, 200);
eq('18點輸20 payout=0', settleHand(H([C(10), C(8)]), [C(10), C(13)], AM).payout, 0);
eq('平手退注 payout=100', settleHand(H([C(10), C(8)]), [C(9), C(9)], AM).payout, 100);
eq('爆掉 payout=0', settleHand(H([C(10), C(9), C(5)]), [C(10), C(7)], AM).payout, 0);
eq('雙方黑傑克平手 payout=100', settleHand(H([C(1), C(13)]), [C(1), C(12)], AM).payout, 100);

// 莊家黑傑克：一般規則只輸注金（加倍退回）；英式全輸
eq('美式莊家黑傑克：加倍退回 payout=100',
  settleHand(H([C(5), C(6), C(9)], { extraBet: 100 }), [C(1), C(13)], AM).payout, 100);
eq('英式莊家黑傑克（en noir）：加倍也輸 payout=0',
  settleHand(H([C(5), C(6), C(9)], { extraBet: 100 }), [C(1), C(13)], BR).payout, 0);
eq('英式莊家黑傑克：分牌來的手 payout=0',
  settleHand(H([C(8), C(3)], { fromSplit: true, freeBet: 0 }), [C(1), C(13)], BR).payout, 0);

// 西班牙：玩家21點一定贏（連莊家21點也贏）；玩家爆掉還是輸
eq('西班牙玩家21贏莊家21 payout=200',
  settleHand(H([C(7), C(7), C(7)]), [C(10), C(9), C(2)], ES).payout, 200);
eq('西班牙玩家黑傑克對莊家黑傑克：玩家贏賠3:2 payout=250',
  settleHand(H([C(1), C(13)]), [C(1), C(12)], ES).payout, 250);
eq('西班牙玩家爆掉 payout=0',
  settleHand(H([C(10), C(9), C(5)]), [C(10), C(7)], ES).payout, 0);

// 免加註：莊家22點平手退注；免費加倍贏照賠、輸只輸自己出的
eq('免加註莊家22平手 payout=100',
  settleHand(H([C(10), C(8)]), [C(10), C(9), C(3)], FB).payout, 100);
eq('美式莊家22算贏 payout=200',
  settleHand(H([C(10), C(8)]), [C(10), C(9), C(3)], AM).payout, 200);
eq('免加註免費加倍贏：自己出100+免費100 payout=300（贏2份）',
  settleHand(H([C(4), C(6), C(9)], { freeBet: 100 }), [C(10), C(7)], FB).payout, 300);
eq('免加註免費加倍輸：只輸自己出100 payout=0 net=-100',
  (() => { const r = settleHand(H([C(4), C(6), C(2)], { freeBet: 100 }), [C(10), C(9)], FB); return [r.payout, r.net]; })(), [0, -100]);
eq('免加註免費分牌贏：免費份全額賠 payout=100、net=+100',
  (() => { const r = settleHand(H([C(10), C(13)], { fromSplit: true, bet: 0, freeBet: 100 }), [C(10), C(7)], FB); return [r.payout, r.net]; })(), [100, 100]);

// 保險：莊家黑傑克賠2:1；沒有黑傑克保險金沒收
eq('保險賠2:1（下50，莊家黑傑克）payout含150',
  settleHand(H([C(10), C(7)], { insuranceBet: 50 }), [C(1), C(13)], AM).insurancePayout, 150);
eq('保險沒收（莊家沒黑傑克）insurancePayout=0',
  settleHand(H([C(10), C(7)], { insuranceBet: 50 }), [C(10), C(8)], AM).insurancePayout, 0);

console.log('\n結果：' + pass + ' PASS，' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
