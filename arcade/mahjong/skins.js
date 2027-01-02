// 造型清單。要加新造型只要改這個檔案，再把圖片放進 art 資料夾，不用動遊戲程式。
//
// 【加新角色】複製 chars 裡的一段 { ... }，改 id（英文代號，不能重複）和內容。
//   price 金幣價格，0 是一開始就有
//   outfits 是服裝，第一套是原本的樣子。以後要幫角色加衣服，就在 outfits 多加一行
//     img  去背的直式圖（3:4，建議 864x1152 的 webp），放在 art 資料夾
//     face 頭像要對準的位置：[左右, 上下, 寬度]，都是 0 到 1，整張圖的比例
//   lines 是各種時候說的話
//   voice 是語音。有錄音就寫 files: true，把 mp3 放進 voice/角色id/，檔名和 lines 的名稱一樣，
//     另外還有 callchi 吃、callpon 碰、callkong 槓、sp8 八仙過海、sp7 七搶一。改了台詞要重錄那一句
//     沒有錄音就不要寫 files，會改用裝置內建的語音，pitch 是高低、rate 是快慢，1 是普通
// 【加牌背】backs 加一行，color 是顏色，metal 0 到 1 是金屬感
// 【加桌布】cloths 加一行。pattern 可以用 cloud、wave、lattice、plum，或是改用 img 放一張正方形的圖
// 【加頭像框】frames 加一行，css 是框的顏色（可以用漸層）
// 【加大廳背景】rooms 加一行，img 是橫式 16:9 的圖
// tag 可以不寫，會顯示在右上角，例如「新春」
// 已經上架的 id 不要改也不要刪，不然玩家買過的會不見。
self.SKINS = {
  chars: [
    { id: 'moli', name: '林茉璃', title: '百年茶行的繼承人', price: 0, color: '#2f8f6b', voice: { files: true, pitch: 1.1, rate: .95 },
      intro: '會用一壺茶的時間想好整局牌。說話輕聲細語，胡牌的時候也一樣。',
      lines: { hi: '先喝口茶，不急。', chi: '這張我收下了。', pon: '碰，失禮了。', kong: '槓，請稍候。', ting: '茶泡好了，我聽牌。', hu: '承讓，胡了。', self: '自摸，茶香剛好。', lose: '下一壺會更好。' },
      outfits: [{ id: 'moli', name: '茶行千金', img: 'moli.webp', face: [.5, .2, .36] }, { id: 'moli-ny', name: '紅梅迎春', img: 'moli-ny.webp', face: [.5, .2, .36], price: 500, tag: '新春' }] },
    { id: 'leizhen', name: '雷震', title: '廟會大鼓隊隊長', price: 0, color: '#d9402b', voice: { files: true, pitch: .7, rate: 1.1 },
      intro: '鼓聲一響，全場都會醒過來。打牌很衝，輸了也笑得很大聲。',
      lines: { hi: '來，熱鬧一下！', chi: '吃！', pon: '碰！碰得好！', kong: '槓！再來一張！', ting: '鼓聲響了，我聽牌！', hu: '胡啦！', self: '自摸！全場給錢！', lose: '哈哈，再來一局！' },
      outfits: [{ id: 'leizhen', name: '震天鼓手', img: 'leizhen.webp', face: [.5, .17, .36] }, { id: 'leizhen-ny', name: '金獅賀歲', img: 'leizhen-ny.webp', face: [.5, .2, .36], price: 500, tag: '新春' }] },
    { id: 'ziqing', name: '夏子晴', title: '夜市小吃攤老闆', price: 0, color: '#f08a24', voice: { files: true, pitch: 1.35, rate: 1.15 },
      intro: '白天備料、晚上擺攤，收攤後一定要摸兩圈。記牌跟記客人點餐一樣快。',
      lines: { hi: '今天要來點什麼？', chi: '這個我要吃！', pon: '碰！加大份！', kong: '槓！雙倍加料！', ting: '準備起鍋，我聽了！', hu: '胡了！謝謝光臨！', self: '自摸！全桌買單！', lose: '這局算我請客啦。' },
      outfits: [{ id: 'ziqing', name: '夜市之星', img: 'ziqing.webp', face: [.5, .19, .36] }, { id: 'ziqing-ny', name: '年貨大街', img: 'ziqing-ny.webp', face: [.5, .2, .36], price: 500, tag: '新春' }] },
    { id: 'moyan', name: '顧墨言', title: '舊書店老闆', price: 0, color: '#3f5f9e', voice: { files: true, pitch: .8, rate: .9 },
      intro: '寫得一手好字，也看得穿每一張捨牌。不太說話，開口就是聽牌。',
      lines: { hi: '落筆無悔。', chi: '借一字。', pon: '碰。', kong: '槓，再添一筆。', ting: '只差一筆，聽牌。', hu: '胡，收筆。', self: '自摸，一氣呵成。', lose: '墨還沒乾，再來。' },
      outfits: [{ id: 'moyan', name: '水墨書生', img: 'moyan.webp', face: [.5, .2, .34] }, { id: 'moyan-ny', name: '春聯先生', img: 'moyan-ny.webp', face: [.5, .2, .34], price: 500, tag: '新春' }] },
    { id: 'baishuang', name: '白霜', title: '山裡的狐仙', price: 600, color: '#6fb6e8', voice: { files: true, pitch: 1.2, rate: .85 },
      intro: '活了很久很久，最近才迷上麻將。她說從來沒有用過法術，大家都不太相信。',
      lines: { hi: '呵呵，又見面了。', chi: '這張，歸我了。', pon: '碰，別怕。', kong: '槓，讓風再吹一下。', ting: '月亮出來了，我聽牌。', hu: '胡了，不是法術喔。', self: '自摸，天意如此。', lose: '有意思，再陪我一局。' },
      outfits: [{ id: 'baishuang', name: '月下狐仙', img: 'baishuang.webp', face: [.5, .2, .36] }, { id: 'baishuang-ny', name: '瑞雪紅妝', img: 'baishuang-ny.webp', face: [.5, .2, .36], price: 600, tag: '新春' }] },
    { id: 'wangzhi', name: '許望之', title: '大稻埕洋行老闆', price: 600, color: '#9c2f3f', voice: { files: true, pitch: .55, rate: .9 },
      intro: '年輕時跑遍各地做生意，什麼場面都看過。他的微笑，通常代表你要放槍了。',
      lines: { hi: '年輕人，坐。', chi: '這筆生意我接。', pon: '碰，成交。', kong: '槓，加碼。', ting: '該收網了，聽牌。', hu: '胡，銀貨兩訖。', self: '自摸，連本帶利。', lose: '做生意，有賺有賠。' },
      outfits: [{ id: 'wangzhi', name: '洋行紳士', img: 'wangzhi.webp', face: [.5, .16, .32] }, { id: 'wangzhi-ny', name: '福祿滿堂', img: 'wangzhi-ny.webp', face: [.5, .18, .34], price: 600, tag: '新春' }] },
  ],
  backs: [
    { id: 'amber', name: '琥珀', color: '#d9822b', price: 0 }, { id: 'jade', name: '翠玉', color: '#14624a', price: 0 }, { id: 'navy', name: '靛藍', color: '#23479c', price: 0 },
    { id: 'red', name: '硃砂', color: '#b8231f', price: 150, tag: '新春' }, { id: 'sakura', name: '櫻粉', color: '#e88aa6', price: 150 },
    { id: 'violet', name: '紫藤', color: '#6b46ad', price: 150 }, { id: 'ink', name: '墨黑', color: '#22242c', price: 200 }, { id: 'gold', name: '黃金', color: '#e2ac3a', metal: .85, price: 400 }, { id: 'silver', name: '月銀', color: '#c3cbd8', metal: .85, price: 400 },
  ],
  cloths: [
    { id: 'sea', name: '深海祥雲', color: '#0c1426', color2: '#20304f', pattern: 'cloud', rim: '#1a1c26', price: 0 }, { id: 'pine', name: '松石花窗', color: '#08211f', color2: '#154540', pattern: 'lattice', rim: '#1f1a18', price: 0 },
    { id: 'spring', name: '紅梅迎春', color: '#2e0a12', color2: '#611a24', pattern: 'plum', line: '#ffd9a216', rim: '#1f1518', price: 300, tag: '新春' }, { id: 'night', name: '夜浪', color: '#0c0f24', color2: '#232954', pattern: 'wave', rim: '#20222e', trim: '#bfc9dc', price: 300 }, { id: 'wisteria', name: '紫藤花影', color: '#1a1030', color2: '#3c2862', pattern: 'plum', rim: '#2b1c36', price: 300 }, { id: 'ambertea', name: '琥珀菊席', img: 'cloth-amber.webp', color: '#2a160b', color2: '#56300f', rim: '#2e1a0c', trim: '#d9b380', price: 300 },
  ],
  frames: [
    { id: 'plain', name: '素雅', css: '#8d99b3', price: 0 }, { id: 'flame', name: '烈焰', css: 'linear-gradient(160deg,#ffd257,#f0582d 55%,#a5162b)', price: 200 }, { id: 'tide', name: '潮汐', css: 'linear-gradient(160deg,#c7fff4,#2fb3d6 50%,#2747a8)', price: 200 },
    { id: 'luck', name: '開運金', css: 'conic-gradient(from 40deg,#fff3c0,#d79a28,#fff0b0,#b87616,#ffeeb0,#d79a28,#fff3c0)', price: 400 }, { id: 'aurora', name: '極光', css: 'conic-gradient(#7af0c4,#58a8ff,#c08bff,#ff9ecb,#ffe08a,#7af0c4)', price: 400 },
  ],
  rooms: [{ id: 'tea', name: '山城茶樓', img: 'room-tea.webp', price: 0 }],
  faces: [{ id: 'classic', name: '毛筆', img: 'face-ink.webp', price: 0 }],
};
