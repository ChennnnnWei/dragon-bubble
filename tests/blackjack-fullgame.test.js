'use strict';
/* 21 點整局自動測試：用遊戲本體的純流程函式（PURE 區段）隨機玩完整局，
   每局檢查「籌碼變化 = 各手輸贏加總」「戰績局數 = 門數」「莊家黑傑克時保險賠 2:1」。
   執行方式：node tests/blackjack-fullgame.test.js */
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'arcade', 'blackjack', 'index.html'), 'utf8');
const m = html.match(/\/\*PURE-START\*\/([\s\S]*?)\/\*PURE-END\*\//);
if (!m) { console.error('找不到 PURE 區段'); process.exit(1); }
const pure = new Function(m[1] + '\nreturn { RULES, buildShoe, handValue, isBlackjack, cardValue, makeHand, settleHand, flowCanDouble, flowCanSplit, flowDouble, flowSplit, flowAdvance, flowDealerTurn, flowSettle };');
const P = pure();
const { RULES, buildShoe, handValue, isBlackjack, makeHand, flowCanDouble, flowCanSplit, flowDouble, flowSplit, flowAdvance, flowDealerTurn, flowSettle } = P;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let failures = 0;
function check(cond, msg) {
  if (!cond) { failures++; console.log('FAIL ' + msg); }
}

const ROUNDS_PER_RULE = 400;
const summary = {};

for (const key of Object.keys(RULES)) {
  const rule = RULES[key];
  const rng = mulberry32(20270102 + key.length * 7919 + ROUNDS_PER_RULE);
  let splits = 0, doubles = 0, insurances = 0, dealerBJIns = 0, threeSpot = 0, multiHand = 0;

  for (let round = 0; round < ROUNDS_PER_RULE; round++) {
    const nSpots = 1 + Math.floor(rng() * 3);
    if (nSpots === 3) threeSpot++;
    let bank = 100000;
    const bankBefore = bank;
    const bets = [];
    for (let i = 0; i < nSpots; i++) {
      const b = [10, 50, 100, 500][Math.floor(rng() * 4)];
      bets.push(b); bank -= b;
    }
    let shoe = buildShoe(rule, rng);
    const draw = () => { if (shoe.length < 10) shoe = shoe.concat(buildShoe(rule, rng)); return shoe.pop(); };

    const spots = bets.map(b => ({ bet: b, hands: [makeHand(b)], activeIdx: 0 }));
    for (const sp of spots) { sp.hands[0].cards.push(draw(), draw()); }
    const dealer = { cards: [draw()], revealed: false };
    if (rule.holeCard) dealer.cards.push(draw());

    const state = { spots, curSpot: 0, phase: 'playing', bank, stats: { played: 0, won: 0, best: 100000 }, dealer, anyWin: false, anyLose: false };
    const playedBefore = state.stats.played;
    const up = dealer.cards[0];
    let settledEarly = false;

    /* 保險：明牌 A 先問，買/不買後才看暗牌（與畫面流程一致） */
    if (rule.insurance && up.r === 1) {
      if (rng() < 0.7) {
        const costs = spots.map(sp => Math.floor(sp.hands[0].bet / 2));
        const total = costs.reduce((a, b) => a + b, 0);
        if (total > 0 && state.bank >= total) {
          state.bank -= total;
          spots.forEach((sp, i) => { sp.hands[0].insuranceBet = costs[i]; if (costs[i] > 0) insurances++; });
        }
      }
      if (isBlackjack(dealer.cards)) settledEarly = true;
    } else if (rule.holeCard && (up.r === 1 || P.cardValue(up.r) === 10) && isBlackjack(dealer.cards)) {
      settledEarly = true;
    }

    if (settledEarly) {
      flowSettle(state, rule);
    } else {
      /* 玩家輪流操作：隨機分牌 / 加倍 / 要牌 / 停牌 */
      let guard = 0;
      while (state.phase === 'playing' && guard++ < 500) {
        flowAdvance(state);
        if (state.phase !== 'playing') break;
        const sp = state.spots[state.curSpot];
        const h = sp.hands[sp.activeIdx];
        if (!h) continue;
        if (flowCanSplit(h, rule, sp.hands, state.bank) && rng() < 0.35) {
          const res = flowSplit(h, rule, sp.hands, sp.activeIdx, state.bank, draw);
          state.bank = res.bank; sp.hands = res.hands; sp.activeIdx = res.activeIdx;
          splits++;
        } else if (flowCanDouble(h, rule, state.bank) && rng() < 0.3) {
          state.bank = flowDouble(h, rule, state.bank, draw);
          doubles++; sp.activeIdx++;
        } else if (handValue(h.cards).total < 15) {
          h.cards.push(draw());
          if (handValue(h.cards).total >= 21) { h.done = true; h.busted = handValue(h.cards).total > 21; }
        } else {
          h.done = true; sp.activeIdx++;
        }
      }
      flowAdvance(state);
      flowDealerTurn(state, rule, draw);
      flowSettle(state, rule);
      /* 只結算一次：再呼叫一次不應改變籌碼與戰績 */
      const bankAfterFirst = state.bank, playedAfterFirst = state.stats.played;
      flowSettle(state, rule);
      check(state.bank === bankAfterFirst && state.stats.played === playedAfterFirst,
        `${key} 第${round}局 重複結算改變結果 bank=${state.bank} vs ${bankAfterFirst}`);
    }

    /* 每局檢查 1：籌碼變化 = 各手輸贏加總 */
    let netSum = 0, handsCount = 0;
    for (const sp of spots) for (const h of sp.hands) { netSum += h.net; handsCount++; }
    check(state.bank - bankBefore === netSum,
      `${key} 第${round}局 籌碼帳不符：變化=${state.bank - bankBefore} 各手加總=${netSum} 門=${nSpots}`);

    /* 每局檢查 2：戰績增加局數 = 門數 */
    check(state.stats.played - playedBefore === nSpots,
      `${key} 第${round}局 戰績增加=${state.stats.played - playedBefore} 門數=${nSpots}`);

    /* 每局檢查 3：莊家黑傑克時，有買保險的拿到 2:1 */
    if (isBlackjack(dealer.cards)) {
      for (const sp of spots) for (const h of sp.hands) {
        if (h.insuranceBet > 0) {
          dealerBJIns++;
          check(h.result && h.result.insurancePayout === h.insuranceBet * 3,
            `${key} 第${round}局 保險賠付=${h.result && h.result.insurancePayout} 期望=${h.insuranceBet * 3}`);
        }
      }
    }
    if (spots.some(sp => sp.hands.length > 1)) multiHand++;
  }

  summary[key] = { splits, doubles, insurances, dealerBJIns, threeSpot, multiHand };
  console.log(`${rule.name}（${key}）：${ROUNDS_PER_RULE} 局完成，分牌=${splits} 加倍=${doubles} 保險=${insurances} 莊家黑傑克保險手=${dealerBJIns} 三門局=${threeSpot} 多手局=${multiHand}`);
  check(splits > 0, `${key} 測試期間沒有發生分牌，覆蓋不足`);
  check(doubles > 0, `${key} 測試期間沒有發生加倍，覆蓋不足`);
  if (rule.insurance) check(insurances > 0, `${key} 測試期間沒有買保險，覆蓋不足`);
}

console.log(failures === 0 ? '\n整局測試：全部 PASS（每規則 ' + ROUNDS_PER_RULE + ' 局）' : `\n整局測試：${failures} 項 FAIL`);
process.exit(failures ? 1 : 0);
