const {load,sim}=require('./h.cjs');
const names={6:'revolver',7:'double',8:'minigun',9:'grenade',10:'plasma',11:'rail',12:'flame',13:'tesla',0:'pistol',1:'shotgun',2:'rifle',3:'rocket'};
for(const k of [0,1,2,3,6,7,8,9,10,11,12,13]){
  const g=load();const E=g.E;E('startGame(0)');
  E('enemies.length=0;items.length=0;projs.length=0;blockers.length=0;barrels.length=0;P.hp=1e6;P.x=5.5;P.y=29.5;P.a=0;P.weapons=P.weapons.map(()=>true);P.ammo=[60,24,90,12,100];fillClips();computeFlow()');
  E(`if(isGun(${k}))gunInit(${k});switchTo(${k})`);sim(g.w,1);
  const cur=E('P.cur');if(cur!==k){console.log(names[k],'НЕ ВЫБРАЛОСЬ, cur=',cur);continue;}
  const pool=E(`WEAPONS[${k}].ammo`);const a0=E(`P.ammo[${pool}]`);
  E('mouseDown=true');let maxVoices=0;
  for(let t=0;t<12;t+=.1){sim(g.w,.1);maxVoices=Math.max(maxVoices,E('liveV'));}
  E('mouseDown=false');sim(g.w,1.5);
  const a1=E(`P.ammo[${pool}]`),c=E('P.cur');
  const clip=k>=6&&k<=7?E(`gsOf(${k}).clip`):(k<4?E(`P.clip[${k}]`):'-');
  console.log(names[k].padEnd(9),'пул',pool,a0,'→',a1,'| клип',clip,'| cur после очереди',c,'| макс.голосов',maxVoices,'| ошибки',g.log.errors.length);
  if(a1<0)console.log('   !!! отрицательные патроны');
  // после смены оружия не должно остаться циклов
  E('switchTo(0)');sim(g.w,1);
  const lp=E('Object.keys(LP).filter(k=>LP[k]&&!LP[k].dead).join()');if(lp)console.log('   !!! зацикленные звуки остались:',lp);
  const stuck=E('JSON.stringify({rl:!!P.rl,cyc:!!P.cyc,mel:!!P.mel,swTo:P.swTo,low:P.low,live:liveV})');console.log('   состояние после смены:',stuck);
}
