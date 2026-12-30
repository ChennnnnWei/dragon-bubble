// 平台上的東西都列在這裡。要加新遊戲，複製一段 { ... } 改內容，圖片放進 img 資料夾就會出現。
//   id 英文代號（不能重複）、name 名稱、intro 介紹、tags 特色
//   url 遊戲的 index.html 位置、icon 正方形圖示、cover 橫式大圖
//   cat 放在哪個分頁：不寫是「遊戲」，'card' 是紙牌/益智，'board' 是棋類
//   focus 可以不寫：大圖要對準的位置
//   version 遊戲版本，改了遊戲就要加
//   added 上架日期（7 天內會顯示「新」）
//   progress 可以不寫：讀取玩家在這台電腦上的進度，回傳 [標題, 內容]
//   news 更新消息，新的放最上面
self.VERSION = '1.13'; // 平台版本，每次更新都要改，會顯示在標題旁邊
self.NOTE = '新增「紙牌/益智」分頁：接龍、連環新接龍、新接龍、踩地雷、傷心小棧。'; // 這次更新的一句話，每次都要改，會出現在更新提醒裡
self.PROGRAM_NEW = '1.8'; // 最新的程式（exe）版本，出新程式時要改，v1.6 以前的舊程式會跳提醒，v1.7 以後會自己更新
self.PROGRAM_NOTE = '換成新的 LOGO 圖示，以後程式也能自己更新。'; // 新程式多了什麼
// 紙牌/益智共用的戰績
const wins = id => { const a = Object.values(JSON.parse(localStorage.getItem('cards-' + id) || '{}').stats || {}), n = k => a.reduce((s, x) => s + (x[k] || 0), 0); return ['戰績', n('n') ? `玩 ${n('n')} 局，贏 ${n('w')} 局` : '還沒有']; };
self.GAMES = [
  {
    id: 'doom-survivor', name: '末日生存者', version: '0.2 試玩版', url: 'doom-survivor/index.html',
    icon: 'img/doom-survivor-icon.webp', cover: 'img/doom-survivor-cover.webp', added: '2026-12-31',
    intro: '白天採集資源、蓋牆和砲塔，晚上抵擋怪物潮，守住源能核心。撐過 10 天，打倒腐化鹿王。',
    tags: ['單人', '生存建造', '一局約 30 分鐘'],
    progress() { const s = JSON.parse(localStorage.getItem('doomsurvivor') || 'null'); return s && ['最佳紀錄', s.wins ? `通關 ${s.wins} 次` : s.best ? `第 ${s.best} 天` : '還沒有']; },
    news: [
      { date: '2026-12-31', title: 'v0.2 修正', text: '修好蓋東西時誤選能力、升級按鈕偶爾沒反應、巢穴獎勵出錯，以及小視窗和手機的畫面重疊。' },
      { date: '2026-12-31', title: '單人試玩版上架', text: '3 位角色、6 種武器、10 種建築和 1 隻首領。多人合作之後才會做。' },
    ],
  },
  {
    id: 'dragon-bubble', name: '龍泡大亂鬥', version: '9', url: 'dragon-bubble/index.html',
    icon: 'img/dragon-bubble-icon.webp', cover: 'img/dragon-bubble-cover.webp', added: '2026-12-30',
    intro: '湊滿 4 顆同色龍珠就會消除，接出連鎖把石頭丟給對手。有 100 關劇情、10 位可以召喚的角色，還能和朋友連線。',
    tags: ['1 到 6 人', '可以連線', '100 關劇情'],
    progress() { const s = JSON.parse(localStorage.getItem('dragonbubble') || 'null'); return s && ['劇情進度', `${s.story?.clear || 0} / 100 關`]; },
    news: [
      { date: '2026-12-31', title: 'Q 版換成粉彩果凍貓狗', text: '在遊戲主選單的「畫風」選「Q 版」就看得到。' },
      { date: '2026-12-30', title: '開放 2 到 6 人連線對戰', text: '主選單按「連線對戰」，開房間後把 5 個字母的代碼傳給朋友。' },
      { date: '2026-12-30', title: '100 關劇情上線', text: '打贏每章的大頭目，就會有新角色加入隊伍。' },
    ],
  },
  {
    id: 'solitaire', name: '接龍', version: '1.0', url: 'solitaire/index.html', cat: 'card',
    icon: 'img/solitaire-icon.webp', cover: 'img/solitaire-cover.webp', added: '2026-12-31',
    intro: '把牌從 A 收到 K。一次翻 1 張或 3 張，可以復原、看提示，贏了會有整桌彈跳的牌。',
    tags: ['單人', '紙牌', '一局約 5 分鐘'],
    progress() { return wins('solitaire'); },
    news: [{ date: '2026-12-31', title: '接龍上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'spider', name: '連環新接龍', version: '1.0', url: 'spider/index.html', cat: 'card',
    icon: 'img/spider-icon.webp', cover: 'img/spider-cover.webp', added: '2026-12-31',
    intro: '把同花色從 K 排到 A，收滿 8 組就贏。難度分成 1 種、2 種和 4 種花色。',
    tags: ['單人', '紙牌', '3 種難度'],
    progress() { return wins('spider'); },
    news: [{ date: '2026-12-31', title: '連環新接龍上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'freecell', name: '新接龍', version: '1.0', url: 'freecell/index.html', cat: 'card',
    icon: 'img/freecell-icon.webp', cover: 'img/freecell-cover.webp', added: '2026-12-31',
    intro: '所有牌一開始就看得到，靠四個暫放格慢慢解。選同一個局數，就能和朋友比同一副牌。',
    tags: ['單人', '紙牌', '100 萬種牌局'],
    progress() { return wins('freecell'); },
    news: [{ date: '2026-12-31', title: '新接龍上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'minesweeper', name: '踩地雷', version: '1.0', url: 'minesweeper/index.html', cat: 'card',
    icon: 'img/minesweeper-icon.webp', cover: 'img/minesweeper-cover.webp', added: '2026-12-31',
    intro: '看數字找地雷，第一下一定安全。有初級、中級、高級和自訂，還能換成花園主題。',
    tags: ['單人', '益智', '比速度'],
    progress() { return wins('minesweeper'); },
    news: [{ date: '2026-12-31', title: '踩地雷上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
  },
  {
    id: 'hearts', name: '傷心小棧', version: '1.0', url: 'hearts/index.html', cat: 'card',
    icon: 'img/hearts-icon.webp', cover: 'img/hearts-cover.webp', added: '2026-12-31',
    intro: '和三位電腦對手比誰分數低，小心黑桃 Q。難度有 5 級：幼幼班、小班、中班、大班、園長。',
    tags: ['和電腦對戰', '紙牌', '5 種難度'],
    progress() { return wins('hearts'); },
    news: [{ date: '2026-12-31', title: '傷心小棧上架', text: '玩到一半離開會自動存檔，下次打開接著玩。' }],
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
