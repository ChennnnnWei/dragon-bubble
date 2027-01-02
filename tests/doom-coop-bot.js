// 自動試玩多人：node tests/doom-coop-bot.js 模式(survivor|td|defense) 人數 場數 難度(0 普通 1 困難 2 噩夢) [關卡 0-4]。人數 0 = 單人
const S=require("./doom-sim")(),[,,mode,N,runs,hard=0,map=0]=process.argv,n=+N,T=48,HS=['mage','engineer','necro','lion','mage','necro'];
const meta={tech:{body:2,might:2,wise:1,supply:1,turret:1},gear:{},town:{}},out=[];let ms=0,steps=0,worst=0,fm=0;
for(let r=0;r<runs;r++){const seed=r*977+13,G=n?S.team({list:Array.from({length:n},(_,i)=>({hero:HS[(i+r)%6],...meta})),mode,hard:+hard,map:+map,seed}):S.create({mode,hero:HS[r%4],hard:+hard,map:+map,seed,...meta});
 const M=n||1,mem=Array.from({length:M},(_,i)=>({a:i,x:0,y:0,t:0}));let rs=seed;const rn=()=>(rs=rs*16807%2147483647)/2147483647;let downs=0,tb=0;
 const spots=[];if(mode==='td')for(let y=-8;y<=8;y++)for(let x=-13;x<=13;x++){let c=0;for(const i of S.ROAD){const rx=i%S.N-S.C,ry=(i/S.N|0)-S.C;if(Math.hypot(rx-x,ry-y)<3.6)c++}spots.push([x,y,c])}spots.sort((a,b)=>b[2]-a[2]);
 while(!G.over&&G.time<2600){const I=[];
  for(let i=0;i<M;i++){if(n)G.cur=i;const p=G.p,m=mem[i];if(!n)S.offer(G);if(G.choice){let b=0,v=-1;G.choice.forEach((o,j)=>{const q=(o.type==='evo'?99:o.type==='weapon'?30-o.lv:{power:25,haste:24,area:20,vital:18,armor:19,regen:17}[o.k]||10)+rn();if(q>v){v=q;b=j}});S.take(G,b)}
   if(G.altar!=null)S.pray(G,2);if(p.dead){I[i]={};continue}
   if((m.t-=1/60)<=0){m.t=.12+.06*rn(); // 走位：躲開近的怪，往隊友和經驗靠
    let x=0,y=0,near=0;for(const e of G.foes){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<190){near++;const w=(190-d)/190/d*(e.r>25?3:1);x+=dx*w;y+=dy*w}}for(const s of G.shots){const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy)||1;if(d<90){x+=dx/d;y+=dy/d}}for(const z of G.zones){if(z.meteor)continue;const dx=p.x-z.x,dy=p.y-z.y,d=Math.hypot(dx,dy)||1;if(d<z.r+20){x+=dx/d*2;y+=dy/d*2}}
    let g=null,q0=300**2;for(const o of G.gems){const q=(o.x-p.x)**2+(o.y-p.y)**2;if(q<q0){q0=q;g=o}}if(g){const l=Math.sqrt(q0)||1;x+=(g.x-p.x)/l*.5;y+=(g.y-p.y)/l*.5}
    if(n){const d=G.P.find(q=>q.p.dead&&!q.p.out&&!q.p.off);if(d){const l=Math.hypot(d.p.x-p.x,d.p.y-p.y)||1;if(l<900&&l>30){x+=(d.p.x-p.x)/l*1.1;y+=(d.p.y-p.y)/l*1.1}}else{let cx=0,cy=0,k=0;for(const q of G.P)if(!q.p.dead){cx+=q.p.x;cy+=q.p.y;k++}cx/=k;cy/=k;const l=Math.hypot(cx-p.x,cy-p.y)||1;if(l>350){x+=(cx-p.x)/l*.6;y+=(cy-p.y)/l*.6}}}
    for(const o of G.pois)if(o.box&&o.state<2){const l=Math.hypot(o.x-p.x,o.y-p.y)||1;if(l<600&&l>30){x+=(o.x-p.x)/l*.4;y+=(o.y-p.y)/l*.4}}
    const C=S.MID;if(mode!=='survivor'){const l=Math.hypot(C-p.x,C-p.y);const R=mode==='td'?330:G.night?300:700;if(l>R){x+=(C-p.x)/l*1.5;y+=(C-p.y)/l*1.5}if(mode==='defense'&&!G.night&&!near){let b=null,k0=1e9;for(const o of G.nodes){const q=Math.hypot(o.x-p.x,o.y-p.y)+(i%3&&o.k==='tree'?120:0);if(q<k0){k0=q;b=o}}if(b&&k0>40){x+=(b.x-p.x)/k0;y+=(b.y-p.y)/k0}else if(b){x=y=0}}}
    else{const b=250;if(p.x<b)x+=1;if(p.y<b)y+=1;if(p.x>S.SIZE-b)x-=1;if(p.y>S.SIZE-b)y-=1;if(Math.hypot(x,y)<.15){m.a+=.3;x=Math.cos(m.a);y=Math.sin(m.a)}}
    const l=Math.hypot(x,y);m.x=l>.05?x/l:0;m.y=l>.05?y/l:0;m.near=near}
   I[i]={x:m.x,y:m.y,act:m.near>6,dash:m.near>9}}
  if(n)G.cur=0;
  if(mode!=='survivor'&&(tb-=1/60)<=0){tb=.5;if(n)G.cur=Math.floor(rn()*n);const bl=G.blds.slice(1);if(mode==='td'){const k=['arrow','fire','frost','thunder'][bl.length%4],avg=bl.reduce((a,b)=>a+b.lv,0)/(bl.length||1);if(bl.length>=5&&avg<1+(bl.length-4)*.2){const b=bl.filter(b=>b.lv<3)[0];if(b)S.upgrade(G,b)}else{const s=spots.find(s=>!S.canBuild(G,k,S.C+s[0],S.C+s[1]));if(s)S.build(G,k,S.C+s[0],S.C+s[1])}}
   else{S.repairAll(G);if(S.core(G).lv<4)S.upgrade(G,S.core(G));const want=['arrow','arrow','lumber','arrow','farm','fire','quarry','arrow','repair','lab','fire','thunder','mine'],k=want[Math.min(want.length-1,bl.filter(b=>b.k!=='wall').length)]||'arrow';for(let t=0;t<25;t++){const a=rn()*6.28,d=2.5+rn()*2.5;if(!S.build(G,bl.length>12?['arrow','fire','thunder'][Math.floor(rn()*3)]:k,S.C+Math.round(Math.cos(a)*d),S.C+Math.round(Math.sin(a)*d)))break}if(bl.length){const b=bl[Math.floor(rn()*bl.length)];if(G.res.wood>120)S.upgrade(G,b)}}if(n)G.cur=0}
  const q=process.hrtime.bigint();S.step(G,1/60,n?I:I[0]);const t=Number(process.hrtime.bigint()-q)/1e6;ms+=t;steps++;worst=Math.max(worst,t);fm=Math.max(fm,G.foes.length);for(const f of G.fx)if(f.k==='down')downs++;G.fx.length=0;
  if(!Number.isFinite(G.p.x+G.res.wood+G.xp))throw Error('NaN')}
 out.push([G.over,(G.time/60).toFixed(1),G.td?'波'+G.td.wave:G.surv?'':'天'+G.day,'lv'+G.lv,'倒'+downs])}
const w=out.filter(o=>o[0]==='win').length;console.log(`${mode} ${n||'單'}人 難${hard} 贏${w}/${runs} 平均${(out.reduce((a,o)=>a+ +o[1],0)/runs).toFixed(1)}分 怪${fm} 每步${(ms/steps).toFixed(2)}ms 最久${worst.toFixed(0)}`,out.slice(0,4).map(o=>o.join(' ')).join(' | '));
