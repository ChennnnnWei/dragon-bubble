// 從末日生存者的網頁取出規則，讓 node 可以直接跑。用法：require('./doom-sim')(網頁路徑)
const fs = require('fs'), path = require('path');
module.exports = (file = path.join(__dirname, '../arcade/doom-survivor/index.html')) => {
  const s = fs.readFileSync(file, 'utf8'), cut = k => { const i = s.lastIndexOf('<script>', s.indexOf(k)) + 8; return s.slice(i, s.indexOf('</script>', i)); };
  return new Function('module', cut('const Data = ') + ';' + cut('const Sim = (()') + ';return Sim;')(undefined);
};
