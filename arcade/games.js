// 遊戲清單。要加新遊戲，複製一段 { ... } 改內容，圖片放進 img 資料夾就會出現在平台上。
//   id 英文代號（不能重複）、name 名稱、type 分類（新的分類會自動出現在左邊）
//   url 遊戲的 index.html 位置、icon 正方形圖示、cover 橫式大圖
//   added 上架日期、updated 最近更新日期（7 天內會顯示「新」或「更新」）
//   progress 可以不寫：讀取玩家在這台裝置上的進度，回傳一句話
self.GAMES = [
  {
    id: 'dragon-bubble', name: '龍泡大亂鬥', type: '益智對戰',
    url: 'dragon-bubble/index.html', icon: 'img/dragon-bubble-icon.webp', cover: 'img/dragon-bubble-cover.webp',
    intro: '湊滿 4 顆同色龍珠就會消除，接出連鎖把石頭丟給對手。有 100 關劇情、10 位可以召喚的角色，還能和朋友連線。',
    tags: ['1 到 6 人', '可以連線', '電腦和手機'],
    added: '2026-12-30', updated: '2026-12-30',
    progress() { const s = JSON.parse(localStorage.getItem('dragonbubble') || 'null'); return s && `劇情過了 ${s.story?.clear || 0} 關，${s.coins ?? 300} 枚龍幣`; },
  },
];
// 更新消息，新的放最上面
self.NEWS = [
  { date: '2026-12-30', game: 'dragon-bubble', title: 'Q 版換成黃昏木屋的手繪風', text: '在遊戲主選單的「畫風」選「Q 版」就看得到。' },
  { date: '2026-12-30', game: 'dragon-bubble', title: '開放 2 到 6 人連線對戰', text: '主選單按「連線對戰」，開房間後把 5 個字母的代碼傳給朋友。' },
  { date: '2026-12-30', game: 'dragon-bubble', title: '100 關劇情上線', text: '打贏每章的大頭目，就會有新角色加入隊伍。' },
];
