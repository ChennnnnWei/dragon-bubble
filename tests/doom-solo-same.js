// 單人結果要和舊版一模一樣：node tests/doom-solo-same.js 舊版.html 新版.html
const load=require("./doom-sim"),A=load(process.argv[2]),B=load(process.argv[3]);let bad=0;
function run(S,mode,hero,seed){const G=S.create({mode,hero,hard:seed%3,seed,map:mode==='survivor'?seed%5:0,tech:{arms:1,might:2},gear:{},town:{institute:2}});let r=seed;const rn=()=>(r=r*16807%2147483647)/2147483647;const h=[];
 while(!G.over&&G.time<(mode==='defense'?420:400)){while(S.offer(G))S.take(G,Math.floor(rn()*3)%G.choice.length);if(G.altar!=null)S.pray(G,0);const t=Math.floor(G.time);if(mode!=='survivor'&&Math.round(G.time*60)%90===0){const ks=mode==='td'?['arrow','fire','frost','thunder']:['arrow','wall','lumber','fire','lab'];S.build(G,ks[Math.floor(rn()*ks.length)],S.C+Math.floor(rn()*13)-6,S.C+Math.floor(rn()*13)-6);const b=G.blds[Math.floor(rn()*G.blds.length)];S.upgrade(G,b)}
  if(G.time<200)G.p.hp=G.st.hp;S.step(G,1/60,{x:Math.cos(t*.7),y:Math.sin(t*.9),dash:t%5===0,act:t%9===0});G.fx.length=0;if(Math.round(G.time*60)%600===0)h.push([G.foes.length,Math.round(G.p.x*1e3),G.xp.toFixed(4),G.seed])}
 return JSON.stringify([G.over,G.time,G.stat,G.res,G.lv,G.loot,h])}
for(const mode of ['survivor','td','defense'])for(const hero of ['mage','engineer','necro','lion']){const s=hero.length*7+mode.length;const a=run(A,mode,hero,s),b=run(B,mode,hero,s);if(a!==b){bad++;console.log('不同',mode,hero,a.slice(0,200),b.slice(0,200))}}
console.log(bad?'有差異 '+bad:'12 種組合都一樣');process.exit(bad?1:0)
