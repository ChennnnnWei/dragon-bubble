// 平台上的東西都列在這裡。要加新遊戲，複製一段 { ... } 改內容，圖片放進 img 資料夾就會出現。
//   id 英文代號（不能重複）、name 名稱、intro 介紹、tags 特色
//   url 遊戲的 index.html 位置、icon 正方形圖示、cover 橫式大圖
//   focus 可以不寫：大圖要對準的位置
//   version 遊戲版本，改了遊戲就要加
//   added 上架日期（7 天內會顯示「新」）
//   progress 可以不寫：讀取玩家在這台電腦上的進度，回傳 [標題, 內容]
//   news 更新消息，新的放最上面
self.VERSION = '1.11'; // 平台版本，每次更新都要改，會顯示在標題旁邊
self.NOTE = 'Windows 會換掉暫存的舊草帽圖示。'; // 這次更新的一句話，每次都要改，會出現在更新提醒裡
self.PROGRAM_NEW = '1.8'; // 最新的程式（exe）版本，出新程式時要改，v1.6 以前的舊程式會跳提醒，v1.7 以後會自己更新
self.PROGRAM_NOTE = '換成新的 LOGO 圖示，以後程式也能自己更新。'; // 新程式多了什麼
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
];
// 小工具是電腦上的程式，由桌面版平台負責尋找、打開和更新
self.TOOLS = [
  {
    id: 'tad-helper', name: 'TAD 小幫手', icon: 'img/tad-helper-icon.webp', cover: 'img/tad-helper-cover.webp', focus: '100% 85%', added: '2026-12-30',
    intro: '幫 TASK BAR & DRAGONS 自動收蛋、開寶箱和融合寵物。更新時會保留你的設定和紀錄。',
    tags: ['Windows 程式', '需要 Steam 版遊戲'], news: [],
  },
];
