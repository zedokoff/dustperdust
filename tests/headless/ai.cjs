const {load,sim}=require('./h.cjs');
function fresh(diff){const g=load();const E=g.E;E(`setDiff('${diff||'normal'}');startGame(0)`);
  E('enemies.length=0;items.length=0;projs.length=0;P.hp=1e6;P.a=0;');
  g.add=(type,x,y,props)=>E(`(()=>{const e=mkEnemy('${type}',${x},${y});enemies.push(e);Object.assign(e,${JSON.stringify(props||{})});return enemies.length-1})()`);return g;}
// лагерь: x 2..12, y 26..34
const wallOff=`for(let y=26;y<=34;y++){ct[y*MW+7]=1;wtex[y*MW+7]=1}fcache.clear();`;
for(const type of ['gunner','runner','drone','heavy','sniper','commander']){
  const g=fresh();const E=g.E;E('P.x=3.5;P.y=30.5;computeFlow()');
  g.add(type,10.5,30.5,{state:'chase',react:0,aw:1,lk:[3.5,30.5],hx:10.5,hy:30.5});
  sim(g.w,.6);const s0=E('enemies[0].state');
  E(wallOff+'computeFlow()');
  const seen=[s0];let last=s0;let t=0;
  for(;t<40;t+=.25){sim(g.w,.25);const s=E('enemies[0].state');if(s!==last){seen.push(s);last=s;}}
  console.log(type.padEnd(10),seen.join('>'),' los=',E('enemies[0].los'),' pos=',E('enemies[0].x.toFixed(1)+","+enemies[0].y.toFixed(1)'));
}
// время обнаружения: враг спиной / лицом
for(const diff of ['easy','normal','hard','nightmare']){
  const g=fresh(diff);const E=g.E;E('P.x=3.5;P.y=30.5;computeFlow()');
  g.add('gunner',9.5,30.5,{face:Math.PI});let t=0;
  for(;t<8;t+=1/30){sim(g.w,1/30,30);if(E('enemies[0].state')==='chase')break;}
  console.log('spot facing player',diff,t.toFixed(2),'s');
}
{const g=fresh();const E=g.E;E('P.x=3.5;P.y=30.5;computeFlow()');g.add('gunner',9.5,30.5,{face:0});let t=0;
 for(;t<8;t+=1/30){sim(g.w,1/30,30);if(E('enemies[0].state')==='chase')break;}console.log('spot facing AWAY',t.toFixed(2),'s (8 = не заметил)');}
