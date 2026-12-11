/* Скриншоты ключевых фаз анимации (PNG) для визуальной проверки: node shots.cjs <папка> */
const {load,sim,frames,shot}=require('./h.cjs');const out=process.argv[2]||'shots';
const g=load({});const E=g.E,w=g.w;E('startGame()');
E('enemies.length=0;barrels.length=0;blockers.length=0;items.length=0;P.hp=1e6;P.x=5.5;P.y=20.5;P.a=0;computeFlow();P.weapons=[true,true,true,true,true,true];P.ammo=[50,20,100,10];fillClips()');
const f=(n)=>`${out}/${n}.png`;
E("(()=>{const e=mkEnemy('gunner',7.2,20.5);enemies.push(e);e.stun=99;e.hp=1e5;const b=mkEnemy('runner',7.6,21.8);enemies.push(b);b.stun=99;})()");
for(const k of [4,5]){
  E(`switchTo(${k})`);frames(w,.9);shot(w,f(`w${k}_idle`));
  E('P.melBuf=0;tryFire()');const m=MELn=k===4?{wind:.13,act:.11}:{wind:.42,act:.13};
  frames(w,m.wind*.6);shot(w,f(`w${k}_wind`));
  frames(w,m.wind*.4+m.act*.55);shot(w,f(`w${k}_act`));
  frames(w,.12);shot(w,f(`w${k}_hit_or_rec`));
  frames(w,.2);shot(w,f(`w${k}_rec`));
  frames(w,1);
}
// переключение: кадр в середине
E('switchTo(0)');frames(w,.09);shot(w,f('switch_mid'));frames(w,1);
// стрельба
E('P.cool=0;tryFire()');frames(w,.03);shot(w,f('pistol_fire'));
E("switchTo(1)");frames(w,.9);E('P.cool=0;tryFire()');frames(w,.03);shot(w,f('shotgun_fire'));frames(w,.3);shot(w,f('shotgun_pump'));
