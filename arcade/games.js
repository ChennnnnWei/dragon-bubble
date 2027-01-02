// 平台上的東西都列在這裡。要加新遊戲，複製一段 { ... } 改內容，圖片放進 img 資料夾就會出現。
//   id 英文代號（不能重複）、name 名稱、intro 介紹、tags 特色
//   url 遊戲的 index.html 位置、icon 正方形圖示、cover 橫式大圖
//   cat 放在哪個分頁：不寫是「遊戲」，'card' 是紙牌/益智，'board' 是棋類
//   tab 遊戲自己要用 TAB 鍵的寫 true，平台就不會搶走
//   online 可以和朋友連線的遊戲寫 true，不寫就是單人，左邊的篩選會用到
//   focus 可以不寫：大圖要對準的位置
//   version 遊戲版本，改了遊戲就要加
//   added 上架日期（7 天內會顯示「新」）
//   progress 可以不寫：讀取玩家在這台電腦上的進度，回傳 [標題, 內容]
//   news 更新消息，新的放最上面。title 開頭一定要寫版本號（例如「v1.2 修正」），text 每句用「。」分開，會變成一條一條
self.VERSION = '1.71'; // 平台版本，每次更新都要改，會顯示在標題旁邊
self.NOTE = '新增「大字」和「減少動畫」開關，放在頁面最下方；五款遊戲跟著共用設定。'; // 這次更新的一句話，每次都要改，會出現在更新提醒裡
self.PROGRAM_NEW = '1.8'; // 最新的程式（exe）版本，出新程式時要改，v1.6 以前的舊程式會跳提醒，v1.7 以後會自己更新
self.PROGRAM_NOTE = '換成新的 LOGO 圖示，以後程式也能自己更新。'; // 新程式多了什麼
// 意見回饋&BUG：api 是 Google 小程式的網址，負責把回報寫進表格。form 是表格，玩家只能看
self.FEEDBACK = { api: 'https://script.google.com/macros/s/AKfycbwRqNXiERMhpivWL02u1wzaph8w4rbBJdzpwJj2MstosdYhW1wdRyb3H7hxW688qUj-fQ/exec', form: 'https://docs.google.com/spreadsheets/d/1ribMD__GvC2VnYjpQHfoJqTlxWBMqGT3uuD15X-6PMc/edit' };
// 紙牌/益智共用的戰績
const wins = id => { const a = Object.values(JSON.parse(localStorage.getItem('cards-' + id) || '{}').stats || {}), n = k => a.reduce((s, x) => s + (x[k] || 0), 0); return ['戰績', n('n') ? `玩 ${n('n')} 局，贏 ${n('w')} 局` : '還沒有']; };
// 棋類共用的戰績：打贏過最高哪一級的電腦
const beat = id => { const r = JSON.parse(localStorage.getItem('board-' + id) || '{}').rec || [], n = r.findLastIndex(x => x[0] > 0); return ['打贏過', n < 0 ? '還沒有' : ['幼幼班', '小班', '中班', '大班', '園長'][n]]; };
self.GAMES = [
  {
    id: 'plush-expedition', name: '桌邊毛絨探險隊', version: '1.7', url: 'plush-expedition/index.html',
    icon: 'img/plush-expedition-icon.webp', cover: 'img/plush-expedition-cover.webp', focus: '100% 90%', added: '2026-12-31',
    intro: '帶著毛絨夥伴逛台灣夜市、爬山路，慢慢走完 170 里。選 3 位夥伴出發，他們會自己探索和打怪，回來再挑一張新卡。新加入會送新手大禮包，沒有體力，也沒有每日任務。',
    tags: ['單人', '放置卡牌', '6 位夥伴、18 張卡'],
    progress() { const s = JSON.parse(localStorage.getItem('plush-expedition-save-v1') || 'null'); return s && ['夜行旅程', s.finaleDone ? '已走完' : `${Math.round((s.miles || 0) * 10) / 10} / 170 里`]; },
    news: [
      { date: '2027-01-01', title: 'v1.7 音量改成滑桿', text: '按上方的「音量」，可以分開調整音樂和音效，拉到最左邊就是靜音。設定會記住，下次打開不用重調。' },
      { date: '2026-12-31', title: 'v1.6 Boss 變強了', text: 'Boss 的血量和攻擊都是原本的 2.5 倍，打起來更有挑戰。第一次打夜市 Boss 還是有新手保護。' },
      { date: '2026-12-31', title: 'v1.5 新年限定夥伴「團團」', text: '招財綿羊團團會發紅包，撿到金幣也幫全隊補體力。領取序號：團團賀歲G9VJ。按平台上方的「輸入序號」就能領，到 1 月 31 日為止，限前 100 位，領到後永久使用。' },
      { date: '2026-12-31', title: 'v1.4 一鍵升級', text: '按一下就把出發中的夥伴一起升級，會先升等級最低的，花費和單獨升級一樣。' },
      { date: '2026-12-31', title: 'v1.3 稀有度有差別了', text: '三選一每格的機率改成普通 50%、稀有 35%、史詩 15%，史詩卡也變強。穩穩前進、雨夜慢行和山路捷徑升星後會變強。' },
      { date: '2026-12-31', title: 'v1.2 修正玩家回報', text: '第二隻以後的敵人會正常出現。升級按鈕、星號和稀有度不再擠在一起。射氣球會演出有沒有中 3 倍。開著自動續走時，射氣球和三選一會倒數後自動選，也可以按「我自己選」。' },
      { date: '2026-12-31', title: 'v1.1 開場換成新手大禮包', text: '打開就看得到實際拿到的夥伴、卡片、金幣和星星棉花。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '每趟可以選短程、中程或長程，路上會遇到要你決定的小插曲。打贏 Boss 有新夥伴加入，走完終章會收到一篇夜行旅記。每日禮物留在信箱，晚點領也不會過期。' },
    ],
  },
  {
    id: 'doom-survivor', name: '末日生存者', version: '1.6 試玩版', url: 'doom-survivor/index.html', tab: true,
    icon: 'img/doom-survivor-icon.webp', cover: 'img/doom-survivor-cover.webp', added: '2026-12-31',
    intro: '帶回物資，把破敗的城鎮一棟一棟修好。可以在怪潮裡走位升級，也可以蓋基地守住核心，最後打倒腐化鹿王。',
    tags: ['單人', '三種模式', '一局約 12 或 30 分鐘'],
    progress() { const s = JSON.parse(localStorage.getItem('doomsurvivor') || 'null'); return s && ['最佳紀錄', s.wins ? `通關 ${s.wins} 次` : s.best ? `第 ${s.best} 天` : s.rec && s.rec.s[0] ? `${Math.floor(s.rec.s[0] / 60)} 分鐘` : '還沒有']; },
    news: [
      { date: '2027-01-03', title: 'v1.6 新增塔防模式', text: '怪物沿著路走向核心，在路邊蓋塔，守住 10 波，一局約 12 分鐘。共有箭塔、火焰塔、雷電塔、冰霜塔 4 種，每種可以升到 3 級，蓋在石台上射程比較遠。打怪就會拿到材料，英雄也能一起打，第 10 波是腐化鹿王。守城模式、倖存者模式和原本的存檔都不變。' },
      { date: '2027-01-02', title: 'v1.5 倖存者模式技能池調整', text: '倖存者模式升級三選一不再出現工程學，塔台校準只在機械工程師或擁有召喚圖騰時出現。堅固防線在倖存者模式改名為護身屏障，歸類為防禦技能，效果不變。豐收保留，補給箱效果不變。守城模式不受影響。' },
      { date: '2027-01-01', title: 'v1.4 TAB 大地圖', text: '遊戲中按 TAB 會打開半透明的大地圖，再按一次關掉，遊戲不會暫停。大補給箱會標出方向和距離，能力寶箱、裝備和腐化鹿王也看得到。手機點小地圖就能打開。' },
      { date: '2027-01-01', title: 'v1.3 看清楚技能', text: '毒霧瓶的顏色調暗，不再蓋住怪物。設定新增「技能透明度」，往右拉，自己的技能特效就會變淡，怪物的攻擊不會變淡。暫停時可以看到已選的武器和技能、等級、每次傷害和累計傷害。遊戲數值沒有變。' },
      { date: '2027-01-01', title: 'v1.2 美術全面重畫', text: '怪物、地面和四位主角都重新畫過，氣氛更陰暗，怪物會在黑暗中發光。角色跑步、站立、出招、衝刺和受傷都有新動作。每位主角有兩套衣服，在選角色畫面按「換裝」就能換，不用花錢，也不影響強弱。城鎮換成新地圖，越繁榮越明亮。遊戲數值沒有變。' },
      { date: '2027-01-01', title: 'v1.1 亡靈術士變強', text: '亡靈術士在倖存者模式不再那麼容易一開始就倒下。開局有 6 個骷髏兵，不夠會慢慢補回來。骷髏兵的傷害提高，生命多 20。其他角色和守城模式沒有變。' },
      { date: '2027-01-01', title: 'v1.0 倖存者模式湊齊 5 關', text: '第 4 關「月蝕荒原」的狼和幽影蝠又快又多，常從兩邊包抄。第 5 關「鹿王巢穴」的枯木巨人加倍，腐化鹿王一登場就狂暴。這兩關的怪物會在前 6 分鐘慢慢變強，獎勵是 1.6 倍和 1.8 倍。選關畫面改成 5 張小卡。前 3 關的難度沒變，原本的進度會保留。' },
      { date: '2027-01-01', title: 'v0.9 倖存者模式新增 2 關', text: '第 2 關「毒霧沼澤」地上會冒毒霧，會遠攻的怪物也更早出現。第 3 關「廢棄礦坑」甲蟲和自爆囊很多，被甲蟲圍住時要從缺口衝出去。任何難度贏一次就開放下一關，以前贏過倖存者模式的人，第 2 關直接開放。越後面的關卡越難，獎勵也越多，更容易掉好裝備。第 1 關的難度和以前一樣，原本的進度會保留。' },
      { date: '2026-12-31', title: 'v0.8 新增裝備', text: '打倒枯木巨人和腐化鹿王會掉裝備，走過去撿，輸了也能帶回來。共有徽章、護甲、靴子、飾品 4 格，每格 3 種，分成普通、稀有、史詩。在城鎮按「裝備」穿上，兩種模式都有效。3 件一樣的可以合成高一級，不要的可以分解成源晶。穿得越好，怪物也會跟著強一點，沒穿裝備的難度和以前一樣。原本的進度會保留。' },
      { date: '2026-12-31', title: 'v0.7 城鎮和倖存者模式', text: '新增城鎮：10 棟破敗的建築，用帶回來的物資一棟一棟修復，每棟 3 級，居民會變多，也會給戰鬥加成。新增倖存者模式：約 12 分鐘，不用蓋東西，專心走位和升級，怪物會成群包抄。守城模式的怪物變多、分批從不同方向進場，比以前難。怪物多了護盾、撲擊和分裂。贏過一次會開放噩夢難度。舊的源晶、科技、角色和守到一半的進度都會保留，玩過的人另外送修復物資。' },
      { date: '2026-12-31', title: 'v0.6 新增銅礦場', text: '新建築「銅礦場」會自動產生銅塊，一開始就能蓋，升級後更快。圖示是銅塊，之前卻寫成鐵礦，現在全部改叫銅塊。建築快捷鍵往後移一格：7 是銅礦場，8 是火焰塔，9 是研究所，0 是維修站，減號鍵是雷電塔。' },
      { date: '2026-12-31', title: 'v0.5 新年限定角色「爆竹獅王」', text: '主動技能是跳 5 秒舞獅，不會受傷，還會邊跑邊放鞭炮。領取序號：獅王賀歲QWWJ。按平台上方的「輸入序號」就能領，到 1 月 31 日為止，限前 100 位，領到後永久使用。' },
      { date: '2026-12-31', title: 'v0.4 照玩家意見調整', text: '旋刃範圍變大，圈內的怪物都會掃到。採礦場 1 級就會產生鐵礦。孢子菇射程變短，砲塔和城牆更耐打，火焰塔射得更遠。維修站修得更快；晚上手動修理只能修身邊的，每 10 秒一次。' },
      { date: '2026-12-31', title: 'v0.3 畫面重畫', text: '角色、怪物、建築、圖示和標題畫面全部換成新的手繪圖，介面改成圓潤大字，晚上也亮一點。原本的進度會保留。' },
      { date: '2026-12-31', title: 'v0.2 修正', text: '修好蓋東西時誤選能力、升級按鈕偶爾沒反應、巢穴獎勵出錯，以及小視窗和手機的畫面重疊。' },
      { date: '2026-12-31', title: 'v0.1 單人試玩版上架', text: '3 位角色、6 種武器、10 種建築和 1 隻首領。多人合作之後才會做。' },
    ],
  },
  {
    // 網頁版的遊戲放在儲存庫最外層，桌面版才在 dragon-bubble 資料夾
    id: 'dragon-bubble', name: '龍泡大亂鬥', version: '12', online: true, url: self.chrome?.webview ? 'dragon-bubble/index.html' : '../index.html',
    icon: 'img/dragon-bubble-icon.webp', cover: 'img/dragon-bubble-cover.webp', added: '2026-12-30',
    intro: '湊滿 4 顆同色龍珠就會消除，接出連鎖把石頭丟給對手。有 100 關劇情、10 位可以召喚的角色，還能和朋友連線。',
    tags: ['1 到 6 人', '可以連線', '100 關劇情'],
    progress() { const s = JSON.parse(localStorage.getItem('dragonbubble') || 'null'); return s && ['劇情進度', `${s.story?.clear || 0} / 100 關`]; },
    news: [
      { date: '2027-01-01', title: 'v12 音量改成滑桿', text: '按右上角的「音量」，可以分開調整音樂和音效，拉到最左邊就是靜音。對戰中也能調。' },
      { date: '2026-12-31', title: 'v11 新年限定角色「瑞羊女帝」', text: '技能會炸光自己盤面的石頭，再送給對手至少 6 顆。領取序號：瑞羊賀歲DFQK。按平台上方的「輸入序號」就能領，到 1 月 31 日為止，限前 100 位，領到後永久使用。連線對戰要大家都更新才能一起玩。' },
      { date: '2026-12-31', title: 'v10 換成圓潤大字', text: '選單、對戰畫面和劇情對白的字都變大、變圓，更容易看清楚。' },
      { date: '2026-12-31', title: 'v9 Q 版換成粉彩果凍貓狗', text: '在遊戲主選單的「畫風」選「Q 版」就看得到。' },
      { date: '2026-12-30', title: 'v8 上架', text: '開放 2 到 6 人連線對戰，主選單按「連線對戰」，開房間後把 5 個字母的代碼傳給朋友。100 關劇情上線，打贏每章的大頭目，就會有新角色加入隊伍。' },
    ],
  },
  {
    id: 'mahjong', name: '雀友茶樓', version: '1.5', online: true, url: 'mahjong/index.html',
    icon: 'img/mahjong-icon.webp', cover: 'img/mahjong-cover.webp', focus: '50% 20%', added: '2027-01-01',
    intro: '台灣 16 張麻將。挑一位雀士上桌，和電腦打，或開房間把代碼傳給朋友一起打。',
    tags: ['可以連線，1 到 4 人', '電腦 5 級難度', '造型可以換'],
    progress() { const s = JSON.parse(localStorage.getItem('mahjong') || '{}').stats; return ['戰績', s?.n ? `打 ${s.n} 場，第一名 ${s.rank[0]} 次` : '還沒有']; },
    news: [
      { date: '2027-01-02', title: 'v1.5 新增桌布', text: '新增桌布「琥珀菊席」，深咖啡底透著琥珀光，四角是淡金色菊花。300 金幣，在「造型」的「桌布」就能換。' },
      { date: '2027-01-01', title: 'v1.4 手機版碰牌看得到了', text: '手機直拿時，四家碰的牌都完整留在畫面裡，不會再被切掉或被頭像蓋住。聽牌提示移到右下角，不再蓋住自己丟出去的牌。' },
      { date: '2027-01-01', title: 'v1.3 提示更明顯', text: '輪到你出牌時，手牌上方會跳出提示，手牌和桌面會發光，也會響一聲。可以吃碰槓或胡牌時也有提示。連線房間的倒數數字變大，外圈會跟著時間變短，最後 5 秒變紅。' },
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '「設定」裡的音效、角色語音和背景音樂，都能左右拉動調整大小，拉到最左邊就是靜音。' },
      { date: '2027-01-01', title: 'v1.1 配音和新牌桌', text: '六位雀士都有自己的聲音，吃碰槓、聽牌和胡牌時會說話，設定裡可以關掉（聲音由 AI 產生，不是模仿真人）。牌桌改成深色，牌面換成毛筆字，預設牌背改成琥珀色，想用原本的綠色可以在「造型」換回來。' },
      { date: '2027-01-01', title: 'v1.0 上架', text: '台灣 16 張規則，有花牌、報聽、連莊拉莊和完整台數表。開房間就能和朋友連線，人不夠由電腦補。6 位雀士各有平常和新春兩套服裝，還有牌背、桌布和頭像框可以換。斷線會自動連回來，單人打到一半離開可以接著打。' }],
  },
  {
    id: 'autochess', name: '剪紙棋陣', version: '1.0', url: 'autochess/index.html',
    icon: 'img/autochess-icon.webp', cover: 'img/autochess-cover.webp', added: '2027-01-02',
    intro: '剪紙風格的自走棋。招募盾、輸出、輔助三類動物棋子，排好前中後排，開戰後自動對打，看你能不能撐過 20 回合。',
    tags: ['單人', '自走棋', '20 種棋子'],
    progress() { const b = JSON.parse(localStorage.getItem('papercut-best') || 'null'); return ['最高紀錄', !b ? '還沒有' : b.win ? '通關' : `第 ${b.round} 回合`]; },
    news: [
      { date: '2027-01-02', title: 'v1.0 上架', text: '20 種動物棋子，每種都有自己的技能。三顆一樣的會自動合成升星，最高 3 星。戰鬥速度可以調到 3 倍。玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'merge', name: '幼稚園合併樂', version: '1.0', url: 'merge/index.html', cat: 'card',
    icon: 'img/merge-icon.webp', cover: 'img/merge-cover.webp', added: '2027-01-01',
    intro: '滑動棋盤，讓兩隻一樣的小動物合成新的一隻。數字會一直加倍，沒有上限，看你能合到多大。',
    tags: ['單人', '益智', '沒有上限'],
    progress() { return ['最高分', JSON.parse(localStorage.getItem('km-best') || '0') || '還沒有']; },
    news: [
      { date: '2027-01-01', title: 'v1.0 上架', text: '手機用滑的，電腦用方向鍵、WASD 或滑鼠拖曳。六種小動物輪流登場，合完一輪會多一朵花。有輕柔的背景音樂，音樂和音效可以分開調整。玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'sudoku', name: '數獨', version: '1.2', url: 'sudoku/index.html', cat: 'card',
    icon: 'img/sudoku-icon.webp', cover: 'img/sudoku-cover.webp', added: '2026-12-31',
    intro: '每排、每宮的數字都不能重複，把空格填滿就贏。卡住了按提示，會告訴你下一格填什麼，還有為什麼。',
    tags: ['單人', '益智', '5 種難度'],
    progress() { return wins('sudoku'); },
    news: [
      { date: '2027-01-02', title: 'v1.2 大字與減少動畫', text: '平台頁尾可以開「大字」放大字，也可以開「減少動畫」。設定會跟平台共用，數獨格子裡的數字大小不變。' },
      { date: '2027-01-01', title: 'v1.1 音量改成滑桿', text: '選單「遊戲」裡的「音量」可以左右拉動調整大小，拉到最左邊就是靜音。紙牌和益智遊戲共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班是 6×6 的小盤面，小班到園長是 9×9。每一題都只有一個答案，不用猜就解得開。可以寫筆記、復原和看提示，提示會說明理由。玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'solitaire', name: '接龍', version: '1.6', url: 'solitaire/index.html', cat: 'card',
    icon: 'img/solitaire-icon.webp', cover: 'img/solitaire-cover.webp', added: '2026-12-31',
    intro: '把牌從 A 收到 K。一次翻 1 張或 3 張，可以復原、看提示，贏了會有整桌彈跳的牌。',
    tags: ['單人', '紙牌', '一局約 5 分鐘'],
    progress() { return wins('solitaire'); },
    news: [
      { date: '2027-01-02', title: 'v1.6 大字與減少動畫', text: '平台頁尾可以開「大字」放大字，也可以開「減少動畫」。設定會跟平台共用，撲克牌面大小不變。' },
      { date: '2027-01-01', title: 'v1.5 音樂和音效都有滑桿', text: '選單「遊戲」裡的「音量」可以分開調整音樂和音效，拉到最左邊就是靜音。' },
      { date: '2026-12-31', title: 'v1.4 變更外觀更好找', text: '「變更外觀」移到最上面，在「遊戲」和「說明」中間，按一下就能換背景、牌背和音樂大小聲。F7 一樣可以用。' },
      { date: '2026-12-31', title: 'v1.3 古箏音樂和古風背景', text: '選單「遊戲」可以播放古箏和洞簫的背景音樂，跟音效分開開關。按 F7「變更外觀」可以換成雲海仙山、竹林月夜、荷塘晨霧、雪山紅梅四張背景，也能調音樂大小聲。預設還是原本的桌面，音樂要自己打開。' },
      { date: '2026-12-31', title: 'v1.2 不會再發無解的牌', text: '每副牌發出來之前都先試過，一定有辦法贏。太簡單的牌會跳過，要動點腦。提示會照著能贏的走法帶你。想要什麼牌都發，可以到「選項」改成完全隨機。' },
      { date: '2026-12-31', title: 'v1.1 牌面和字體重做', text: '換成傳統撲克牌圖案和圓潤的大字，按鈕也變大了。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'spider', name: '連環新接龍', version: '1.5', url: 'spider/index.html', cat: 'card',
    icon: 'img/spider-icon.webp', cover: 'img/spider-cover.webp', added: '2026-12-31',
    intro: '把同花色從 K 排到 A，收滿 8 組就贏。難度分成 1 種、2 種和 4 種花色。',
    tags: ['單人', '紙牌', '3 種難度'],
    progress() { return wins('spider'); },
    news: [
      { date: '2027-01-02', title: 'v1.5 大字與減少動畫', text: '平台頁尾可以開「大字」放大字，也可以開「減少動畫」。設定會跟平台共用，撲克牌面大小不變。' },
      { date: '2027-01-01', title: 'v1.4 音量改成滑桿', text: '選單「遊戲」裡的「音量」可以左右拉動調整大小，拉到最左邊就是靜音。紙牌和益智遊戲共用同一個設定。' },
      { date: '2027-01-01', title: 'v1.3 不會再發無解的牌', text: '三種難度平常發的牌都一定有解。提示會照著能贏的走法帶你，走岔了會重新找路，找不到就建議你按「復原」。想要什麼牌都發，可以到「選項」改成完全隨機。' },
      { date: '2026-12-31', title: 'v1.2 手機視窗修正', text: '說明、外觀這些比較長的視窗，在手機上不會再超出畫面，最下面的按鈕按得到了。' },
      { date: '2026-12-31', title: 'v1.1 牌面和字體重做', text: '換成傳統撲克牌圖案和圓潤的大字，按鈕也變大了。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'freecell', name: '新接龍', version: '1.4', url: 'freecell/index.html', cat: 'card',
    icon: 'img/freecell-icon.webp', cover: 'img/freecell-cover.webp', added: '2026-12-31',
    intro: '所有牌一開始就看得到，靠四個暫放格慢慢解。選同一個局數，就能和朋友比同一副牌。',
    tags: ['單人', '紙牌', '100 萬種牌局'],
    progress() { return wins('freecell'); },
    news: [
      { date: '2027-01-02', title: 'v1.4 大字與減少動畫', text: '平台頁尾可以開「大字」放大字，也可以開「減少動畫」。設定會跟平台共用，撲克牌面大小不變。' },
      { date: '2027-01-01', title: 'v1.3 音量改成滑桿', text: '選單「遊戲」裡的「音量」可以左右拉動調整大小，拉到最左邊就是靜音。紙牌和益智遊戲共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.2 手機視窗修正', text: '說明、外觀這些比較長的視窗，在手機上不會再超出畫面，最下面的按鈕按得到了。' },
      { date: '2026-12-31', title: 'v1.1 牌面和字體重做', text: '換成傳統撲克牌圖案和圓潤的大字，按鈕也變大了。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'minesweeper', name: '踩地雷', version: '1.4', url: 'minesweeper/index.html', cat: 'card',
    icon: 'img/minesweeper-icon.webp', cover: 'img/minesweeper-cover.webp', added: '2026-12-31',
    intro: '看數字找地雷，第一下一定安全。有初級、中級、高級和自訂，還能換成花園主題。',
    tags: ['單人', '益智', '比速度'],
    progress() { return wins('minesweeper'); },
    news: [
      { date: '2027-01-02', title: 'v1.4 大字與減少動畫', text: '平台頁尾可以開「大字」放大字，也可以開「減少動畫」。設定會跟平台共用，棋盤大小不變。' },
      { date: '2027-01-01', title: 'v1.3 音量改成滑桿', text: '選單「遊戲」裡的「音量」可以左右拉動調整大小，拉到最左邊就是靜音。紙牌和益智遊戲共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.2 手機視窗修正', text: '說明、外觀這些比較長的視窗，在手機上不會再超出畫面，最下面的按鈕按得到了。' },
      { date: '2026-12-31', title: 'v1.1 牌面和字體重做', text: '換成傳統撲克牌圖案和圓潤的大字，按鈕也變大了。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'big2', name: '大老二', version: '1.0', url: 'big2/index.html', cat: 'card',
    icon: 'img/big2-icon.webp', cover: 'img/big2-cover.webp', added: '2027-01-01',
    intro: '和三位電腦對手比誰先把 13 張牌出完，2 最大。難度有 5 級：幼幼班、小班、中班、大班、園長。',
    tags: ['和電腦對戰', '紙牌', '5 種難度'],
    progress() { return wins('big2'); },
    news: [
      { date: '2027-01-01', title: 'v1.0 上架', text: '單張、對子、順子、葫蘆、鐵支、同花順都能出。可以按提示，也可以照大小、花色或牌型整理手牌。一場可以選 1 局、4 局或 8 局。玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'hearts', name: '傷心小棧', version: '1.3', url: 'hearts/index.html', cat: 'card',
    icon: 'img/hearts-icon.webp', cover: 'img/hearts-cover.webp', added: '2026-12-31',
    intro: '和三位電腦對手比誰分數低，小心黑桃 Q。難度有 5 級：幼幼班、小班、中班、大班、園長。',
    tags: ['和電腦對戰', '紙牌', '5 種難度'],
    progress() { return wins('hearts'); },
    news: [
      { date: '2027-01-01', title: 'v1.3 音量改成滑桿', text: '選單「遊戲」裡的「音量」可以左右拉動調整大小，拉到最左邊就是靜音。紙牌和益智遊戲共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.2 手機視窗修正', text: '說明、外觀這些比較長的視窗，在手機上不會再超出畫面，最下面的按鈕按得到了。' },
      { date: '2026-12-31', title: 'v1.1 牌面和字體重做', text: '換成傳統撲克牌圖案和圓潤的大字，按鈕也變大了。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'blackjack', name: '21 點', version: '1.0', url: 'blackjack/index.html', cat: 'card',
    icon: 'img/blackjack-icon.webp', cover: 'img/blackjack-cover.webp', added: '2027-01-02',
    intro: '同一張桌一次下 1 到 3 門，對同一個莊家。美式、英式、西班牙、免加註四種規則可以換。',
    tags: ['單人', '紙牌', '四種規則'],
    progress() { const s = JSON.parse(localStorage.getItem('blackjack-save-v1') || 'null'); return s && s.stats ? [`籌碼 ${s.bank}`, `玩 ${s.stats.played} 局，贏 ${s.stats.won} 局`] : ['籌碼 1000', '還沒有']; },
    news: [
      { date: '2027-01-02', title: 'v1.0 上架', text: '美式、英式、西班牙、免加註四種規則，同一張桌可以同時開 1 到 3 門。籌碼共用，輸光可以補領。打到一半離開，下次打開接著玩。' }],
  },
  {
    id: 'xiangqi', name: '象棋', version: '1.2', url: 'xiangqi/index.html', cat: 'board',
    icon: 'img/xiangqi-icon.webp', cover: 'img/xiangqi-cover.webp', added: '2026-12-31',
    intro: '將死對方的將就贏。車馬砲一起進攻，也要顧好自己的帥。',
    tags: ['跟電腦下，5 級難度', '也能跟朋友下'],
    progress() { return beat('xiangqi'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'banqi', name: '暗棋', version: '1.2', url: 'banqi/index.html', cat: 'board',
    icon: 'img/banqi-icon.webp', cover: 'img/banqi-cover.webp', added: '2026-12-31',
    intro: '棋子全部蓋著，翻到什麼就用什麼。台灣規則，大的吃小的，卒可以吃將。',
    tags: ['跟電腦下，5 級難度', '一局約 10 分鐘'],
    progress() { return beat('banqi'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'gomoku', name: '五子棋', version: '1.2', url: 'gomoku/index.html', cat: 'board',
    icon: 'img/gomoku-icon.webp', cover: 'img/gomoku-cover.webp', added: '2026-12-31',
    intro: '輪流放棋子，先連成 5 顆就贏。規則簡單，但要一直算對方的下一步。',
    tags: ['跟電腦下，5 級難度', '一局約 5 分鐘'],
    progress() { return beat('gomoku'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'go', name: '圍棋', version: '1.2', url: 'go/index.html', cat: 'board',
    icon: 'img/go-icon.webp', cover: 'img/go-cover.webp', added: '2026-12-31',
    intro: '圍住比較多地盤的人贏。有 9 路、13 路和 19 路棋盤，結束時電腦會幫忙數子。',
    tags: ['跟電腦下，5 級難度', '3 種棋盤'],
    progress() { return beat('go'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'chess', name: '西洋棋', version: '1.2', url: 'chess/index.html', cat: 'board',
    icon: 'img/chess-icon.webp', cover: 'img/chess-cover.webp', added: '2026-12-31',
    intro: '將死國王就贏。王車易位、吃過路兵和升變都有，兵走到底還能選要變成什麼。',
    tags: ['跟電腦下，5 級難度', '也能跟朋友下'],
    progress() { return beat('chess'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'othello', name: '黑白棋', version: '1.2', url: 'othello/index.html', cat: 'board',
    icon: 'img/othello-icon.webp', cover: 'img/othello-cover.webp', added: '2026-12-31',
    intro: '把對方的棋夾在中間，全部翻成你的顏色。最後棋子多的人贏。',
    tags: ['跟電腦下，5 級難度', '一局約 5 分鐘'],
    progress() { return beat('othello'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'chinese-checkers', name: '跳棋', version: '1.2', url: 'chinese-checkers/index.html', cat: 'board',
    icon: 'img/chinese-checkers-icon.webp', cover: 'img/chinese-checkers-cover.webp', added: '2026-12-31',
    intro: '一路連跳，把 10 顆彈珠送到對面。可以 2 人、3 人或 6 人一起玩，空位由電腦補。',
    tags: ['跟電腦下，5 級難度', '2、3 或 6 人', '一局約 10 分鐘'],
    progress() { return beat('chinese-checkers'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'checkers', name: '西洋跳棋', version: '1.2', url: 'checkers/index.html', cat: 'board',
    icon: 'img/checkers-icon.webp', cover: 'img/checkers-cover.webp', added: '2026-12-31',
    intro: '斜著走，跳過去就吃掉。能吃一定要吃，走到底會變成王。',
    tags: ['跟電腦下，5 級難度', '一局約 10 分鐘'],
    progress() { return beat('checkers'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'jungle', name: '鬥獸棋', version: '1.2', url: 'jungle/index.html', cat: 'board',
    icon: 'img/jungle-icon.webp', cover: 'img/jungle-cover.webp', added: '2026-12-31',
    intro: '大象吃獅子，老鼠吃大象。跳過河、閃開陷阱，先走進對方獸穴就贏。',
    tags: ['跟電腦下，5 級難度', '一局約 10 分鐘'],
    progress() { return beat('jungle'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
  {
    id: 'connect4', name: '四子棋', version: '1.2', url: 'connect4/index.html', cat: 'board',
    icon: 'img/connect4-icon.webp', cover: 'img/connect4-cover.webp', added: '2026-12-31',
    intro: '棋子從上面掉下來，先連成 4 顆就贏。',
    tags: ['跟電腦下，5 級難度', '一局約 3 分鐘'],
    progress() { return beat('connect4'); },
    news: [
      { date: '2027-01-01', title: 'v1.2 音量改成滑桿', text: '按「音量」就能左右拉動調整大小，拉到最左邊就是靜音。10 款棋類共用同一個設定。' },
      { date: '2026-12-31', title: 'v1.1 重畫棋盤和棋子', text: '字換成圓潤大字，棋子和按鈕都更大更清楚。' },
      { date: '2026-12-31', title: 'v1.0 上架', text: '5 級難度：幼幼班、小班、中班、大班、園長。下到一半離開會自動存檔。' }],
  },
];
// 小工具是電腦上的程式，由桌面版平台負責尋找、打開和更新
self.TOOLS = [
  {
    id: 'tad-helper', name: 'TAD 小幫手', icon: 'img/tad-helper-icon.webp', cover: 'img/tad-helper-cover.webp', focus: '100% 85%', added: '2026-12-30',
    intro: '幫 TASK BAR & DRAGONS 自動收蛋、開寶箱和融合寵物。更新時會保留你的設定和紀錄。',
    tags: ['Windows 程式', '需要 Steam 版遊戲'], news: [],
  },
];
