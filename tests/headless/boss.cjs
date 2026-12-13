const {load,sim,frames}=require('./h.cjs');
for(const lv of [6,7,9]){
  const g=load();const E=g.E;E('setDiff("normal");startGame('+lv+')');
  E('P.hp=1e6;P.weapons=P.weapons.map(()=>true);P.ammo=[200,50,200,30,200];fillClips()');
  const info=E('JSON.stringify({boss:bossRef&&[bossRef.x,bossRef.y,bossRef.hp,bossRef.bk&&bossRef.bk.name],doors:LV.bossDoors})');
  // игрок рядом с боссом
  E('(()=>{const f=findFree(bossRef.x-5,bossRef.y+3,.25,false);P.x=f[0];P.y=f[1];computeFlow();})()');
  let t=0,phase=[],last='';let errs=[];
  try{
  for(;t<400;t+=.2){
    E('P.hp=1e6;P.inv=0');
    // бьём босса, добиваем миньонов
    E('if(!bossRef.dead){damageEnemy(bossRef,bossRef.mhp*0.01)}');
    E('for(const q of enemies)if(q.minion&&!q.dead&&Math.random()<.5)damageEnemy(q,1e5,{quiet:1})');
    // держим игрока на дистанции видимости
    sim(g.w,.2,30);
    const m=E('bossRef.bm?bossRef.bm.mode+":"+bossRef.bm.st:"-"');if(m!==last){last=m;phase.push(Math.round(t)+'s '+m);}
    if(E('bossRef.dead&&bossRef.done'))break;
  }}catch(e){errs.push(String(e.stack).split('\n').slice(0,3).join('|'))}
  console.log(`L${lv}`,info);
  console.log(' фазы:',phase.join(' → '));
  console.log(' босс мёртв:',E('bossRef.dead'),'done:',E('bossRef.done'),'bossDead:',E('bossDead'),'t=',t.toFixed(0),'hp=',E('Math.round(bossRef.hp)'));
  console.log(' двери босса открыты:',E('JSON.stringify(LV.bossDoors.map(p=>{const d=doors[dgrid[p[1]*MW+p[0]]];return d&&[d.locked,d.state,d.open]}))'));
  console.log(' ошибки:',errs.concat(g.log.errors).join(' ;; ')||'нет');
}
