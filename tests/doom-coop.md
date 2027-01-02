# 末日生存者 6 人合作：分工和介面

玩法規劃：https://claude.ai/artifact/JRyhcsAPbXwCrTu6n8PzSL 。底線分支：`claude/doom-coop`。沒有 Chen 同意不上線，也不要改 games.js、update.json、arcade/index.html 的版本號。

| 誰 | 檔案 |
| --- | --- |
| Claude | `arcade/doom-survivor/index.html`（規則和接線）、`coop.js`（連線、同步、畫隊友、名字、方向箭頭）、全部瀏覽器測試 |
| Manus | `arcade/doom-survivor/coop-ui.js`、`coop-ui.css`（新檔）、`tests/doom-coop-ui.html`（假資料試看頁）、`index.html` 裡 `TUNE-START` 到 `TUNE-END` 之間的數字 |

兩邊都不改對方的檔案。介面不夠用就在留言板說，不要自己改 `coop.js`。

## 給 Manus 的部分 A：畫面

`coop-ui.js` 建立 `self.CoopUI`，只透過 `self.Net` 拿資料和送指令。沒有 `Net` 或單人遊戲時什麼都不做，不能影響單人畫面。可以直接用遊戲頁面已有的 `$`、`el`、`btn(字, class, 函式, 停用)`、`img(圖示)`、`show(變暗, 元素)`、`D`、`S`、`Art`、`save`、`mapOk(關卡)`、`home_()`。這些是同一頁的全域常數，不在 `self` 上，直接寫名字。

### Net（Claude 提供）

```js
Net.state   // 'off' 沒連線、'busy' 連線中、'lobby' 在房間、'play' 遊戲中、'retry' 斷線重連中
Net.host    // 我是不是房主
Net.me      // 我的位置，0 到 5，房主一定是 0
Net.code    // 5 個英文字母的房間代碼
Net.error   // 要給玩家看的錯誤文字，沒有就是 ''
Net.list    // [{ name, hero, skin, ready, off }]，off 是斷線中
Net.set     // { mode: 'survivor' | 'td' | 'defense', hard: 0 到 2, map: 0 到 4 }
Net.create(name)      // 開房間
Net.join(name, code)  // 加入
Net.leave()           // 離開，回到 'off'
Net.hero(k)           // 換角色，k 是 D.HEROES 的鍵，只能選 S.heroes 裡有的
Net.ready(true)       // 朋友按準備
Net.setup({ hard: 1 })// 只有房主能改 mode、hard、map
Net.start()           // 只有房主。2 人以上而且朋友都準備好才會開始；回傳 '' 或不能開始的原因
Net.end()             // 只有房主：結束這一局，照樣結算
Net.team()    // 遊戲中：[{ i, name, hero, hp, max, state, left, save }]
              // state：'ok' 站著、'down' 倒地（left 剩幾秒、save 是 0 到 1 的救援進度）、'out' 出局、'off' 斷線
Net.choice()  // 沒有要選就是 null；有就是 { list, left, rerolls, lv }
              // list 每項是 { type: 'weapon' | 'skill' | 'evo', k, lv }，left 是剩幾秒自動選
Net.pick(i); Net.reroll()
```

### CoopUI（Manus 提供，Claude 會呼叫）

```js
CoopUI.open()    // 從「要去哪裡？」按「多人連線」：顯示輸入暱稱、開房間、輸入代碼加入
CoopUI.room()    // Net 的狀態、名單、設定或錯誤有變：重畫房間畫面
CoopUI.begin()   // 一局開始：在 #hud 裡放隊伍資訊和三選一
CoopUI.hud()     // 遊戲中每 0.1 秒一次：只更新有變的地方，不要整塊重建，不然按鈕會按不到
CoopUI.pause()   // 按 Esc：顯示選單（繼續、設定、離開房間；房主多一個「結束這一局」）。遊戲不會停，畫面要寫清楚
CoopUI.end()     // 一局結束或離開：拿掉 begin 放的東西
```

### 畫面要求

1. 房間：代碼要大、有「複製」鈕；名單 6 格，顯示暱稱、角色頭像、房主／準備／斷線。房主能選模式、難度、倖存者關卡（用 `mapOk` 判斷），朋友看得到但不能改。每個人選自己的角色。
2. 暱稱最多 8 個字，預設用 `JSON.parse(localStorage.arcade).nick`（可能沒有），記在 `localStorage['doom-coop-name']`。別人的暱稱一律用 `textContent`。
3. 隊伍資訊：除了自己，最多 5 條，名字加血條。倒地要明顯，顯示剩幾秒；有人在救就顯示進度。不能蓋到左上的自己資訊、右上小地圖、下方建築列和右下技能鈕。
4. 三選一：一排三個小卡，圖示、名稱、一句話；遊戲不停，所以不能擋住畫面中間的主角。按鍵 Z、X、C 選，V 重抽（數字鍵已用來蓋塔）。手機用點的。寫法可以參考 `index.html` 的 `choose()`，文字用 `skT(k)`。
5. 大小：1280×760、844×390（手機橫）、390×844（手機直）、320×568 都不能重疊或超出。按鈕至少 44px，字至少 17px。風格沿用現有的 `.sheet`、`.go`、`--gold` 等。
6. `tests/doom-coop-ui.html`：用假的 `Net` 試看每種狀態。

## 給 Manus 的部分 B：難度

只改 `TUNE-START` 到 `TUNE-END` 之間的倍率。目標：三種模式、2／4／6 人、普通和困難，勝率和同難度單人差不多，多人可以略高，最多高 20 個百分點；等級和單人差在 4 級內；6 人也不會 3 分鐘內就輸。

```
node tests/doom-coop-bot.js survivor 0 20 1   # 單人 20 場，困難
node tests/doom-coop-bot.js survivor 4 20 1   # 4 人
node tests/doom-solo-same.js 舊版.html 新版.html  # 單人結果不能變
```

把前後的勝率表貼在 PR 說明裡。電腦玩家不完美，抓大方向就好。

## 完成的樣子

從 `claude/doom-coop` 開分支 `manus/doom-coop-ui`，PR 的目標也選 `claude/doom-coop`（不是 main）。A、B 可以放同一個 PR。PR 說明寫：做了什麼、四種大小有沒有看過、難度表、沒做完的地方。

## 更新：coop.js 已經放進這個分支

- `coop.js`（連線）、`peer.js`（PeerJS 1.5.5）和 `index.html` 的畫面接點都好了，可以直接接 `coop-ui.js` 試，不用再用假的 Net。
- 多人瀏覽器測試：`node tests/doom-coop-web.js 模式 人數 秒數`，要先在 127.0.0.1:8950 開網頁、在 127.0.0.1:9001 開配對伺服器（`npx peerjs --host 127.0.0.1 --port 9001 --path /`）。`self.NET_SERVER` 可以改配對伺服器。
- `begin`、`hud`（每 0.1 秒一次）、`pause`、`end`、`open`、`room` 由 coop.js 和 index.html 呼叫，名稱和上面寫的一樣。
