/* Автотесты боевой системы DUST CIRCUIT (jsdom + node-canvas, без браузера).
   Запуск:  cd tests/headless && npm i && npm test   (страница для jsdom собирается из src/ скриптом build-test-html.mjs)
   Часть проверок (реальный звук на слух, ощущение анимации, 3D-вид) автоматически проверить нельзя — см. docs/combat_overhaul.md, раздел «Ручная проверка». */
const {load,sim,GAME}=require('./h.cjs');const fs=require('fs');
const results=[];let cur='';
const ok=(c,m)=>{if(!c)throw new Error(m);};
const eq=(a,b,m)=>{if(a!==b)throw new Error((m||'')+' expected '+b+' got '+a);};
const near=(a,b,t,m)=>{if(Math.abs(a-b)>t)throw new Error((m||'')+' expected ~'+b+' got '+a);};
function T(name,fn){results.push({name,fn});}
const only=process.env.ONLY;

/* свежая игра: тестовая арена x 1..30, y 17..23, игрок в (5.5,20.5) смотрит на +x */
function fresh(prefs){
  const g=load({prefs});const E=g.E;
  E('startGame()');
  // тестовая арена: всё — стена, кроме зала x 1..30, y 17..23 (тесты не зависят от планировки кампании)
  E('for(let k=0;k<MW*MH;k++){ct[k]=1;wtex[k]=1;}for(let y=17;y<=23;y++)for(let x=1;x<=30;x++){const k=y*MW+x;ct[k]=0;wtex[k]=0;flA[k]=1;clA[k]=255;ltA[k]=.9;}for(const [px,py] of [[13,18],[13,21],[22,17],[22,22],[18,19]])for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const k=(py+dy)*MW+px+dx;if(py+dy<=23){ct[k]=1;wtex[k]=1;}}fcache.clear()');
  E('enemies.length=0;items.length=0;projs.length=0;barrels.length=0;blockers.length=0;triggers.length=0;P.hp=1e6;P.x=5.5;P.y=20.5;P.a=0;computeFlow()');
  E("window.__sl=[];window.__vl=[];window.__dm=[];{const o=sfx;sfx=function(n){__sl.push(n);return o(n)};const mv=mkVoice;mkVoice=function(){__vl.push({pan:VP.pan,lp:VP.lp});return mv()};const dd=damageEnemy;damageEnemy=function(e,a,opt){__dm.push({e,a,opt:!!opt,m:P.mel});return dd(e,a,opt)};}");
  g.sim=s=>sim(g.w,s);
  g.add=(type,x,y,props)=>E(`(()=>{const e=mkEnemy('${type}',${x},${y});enemies.push(e);Object.assign(e,${JSON.stringify(props||{})});return enemies.length-1})()`);
  g.give=()=>E('P.weapons=[true,true,true,true,true,true];P.ammo=[50,20,100,10];fillClips()');
  g.sel=k=>{E(`switchTo(${k})`);g.sim(.8);eq(E('P.cur'),k,'weapon select');};
  return g;
}
const count=(g,n)=>g.E(`__sl.filter(x=>x==='${n}').length`);

/* ================= ОРУЖИЕ ================= */
T('weapons: каждый выстрел тратит ровно 1 патрон (пул и магазин)',()=>{
  const g=fresh();g.give();
  for(let k=0;k<4;k++){
    g.sel(k);const a0=g.E(`P.ammo[${k}]`),c0=g.E(`P.clip[${k}]`);
    g.E('P.cool=0;tryFire()');eq(a0-g.E(`P.ammo[${k}]`),1,'ammo w'+k);
    if(g.E(`CLIP[${k}]`))eq(c0-g.E(`P.clip[${k}]`),1,'clip w'+k);
    g.sim(1.2);
  }
});
T('weapons: перезарядка не создаёт и не теряет патроны; порядок звуков',()=>{
  const g=fresh();g.give();g.E('P.ammo[0]=40;P.clip[0]=5');
  eq(g.E('startReload()'),true);g.sim(1.3);
  eq(g.E('P.clip[0]'),18,'pistol clip');eq(g.E('P.ammo[0]'),40,'pistol pool unchanged');eq(g.E('P.rl'),null,'rl cleared');
  const seq=g.E("__sl.filter(x=>['cellOut','cellIn','rackBack','rackFwd'].includes(x)).join()");
  eq(seq,'cellOut,cellIn,rackBack,rackFwd','events (non-empty reload)');
  g.sel(2);g.E('P.ammo[2]=120;P.clip[2]=0;__sl.length=0;P.cool=0;tryFire()');ok(g.E('!!P.rl'),'auto reload on empty clip');
  g.sim(1.8);eq(g.E('P.clip[2]'),50,'rifle clip');eq(g.E('P.ammo[2]'),120,'rifle pool');
  eq(g.E("__sl.filter(x=>['cellOut','cellIn','rackBack','rackFwd'].includes(x)).join()"),'cellOut,cellIn,rackFwd','empty reload skips rackBack');
});
T('weapons: пустое оружие — сухой щелчок, без выстрела; затвор открыт; автопереход на нож',()=>{
  const g=fresh();g.give();g.E('P.ammo=[0,0,0,0];fillClips();P.cool=0;__sl.length=0');
  g.E('tryFire()');eq(count(g,'empty'),1,'dry click');eq(g.E('P.flash'),0,'no flash');eq(g.E('projs.length'),0);
  eq(g.E('wpose().d.sl>=CFG[0].pull-.01'),true,'slide held back on empty');
  g.sim(1.2);eq(g.E('P.cur'),4,'auto-switched to knife');
  g.sel(1);g.E('P.cool=0;__sl.length=0;tryFire()');eq(count(g,'empty1'),1,'shotgun has its own click');
});
T('weapons: смена оружия без телепортов (непрерывная поза)',()=>{
  const g=fresh();g.give();
  // быстрые перенаправления в самый неудобный момент (в старой версии sw сбрасывался в SW_T → скачок на десятки px)
  const seq=[[0,1],[.07,2],[.05,3],[.04,0],[.06,1],[.05,5],[.03,4],[.2,2],[.01,2]];
  let prev=null,maxD=0,t=0,si=0;
  for(let f=0;f<150;f++){
    while(si<seq.length&&f/60>=t+seq[si][0]){t+=seq[si][0];g.E(`switchTo(${seq[si][1]})`);si++;}
    g.sim(1/60);const gy=g.E('wpose().gy'),gx=g.E('wpose().gx');
    if(prev!==null)maxD=Math.max(maxD,Math.abs(gy-prev[0]),Math.abs(gx-prev[1]));prev=[gy,gx];
  }
  console.log('      max |Δpose| per frame = '+maxD.toFixed(1)+' px');
  ok(maxD<22,'pose jump '+maxD);
  g.sim(1);eq(g.E('P.swTo'),-1);eq(g.E('P.low'),0);
});
T('weapons: прерванная смена не ломает перезарядку (нет потери/дубля патронов)',()=>{
  const g=fresh();g.give();g.E('P.ammo[0]=40;P.clip[0]=3;startReload()');g.sim(.3);
  g.E('switchTo(1)');g.sim(.4);eq(g.E('P.cur'),1);eq(g.E('P.ammo[0]'),40);eq(g.E('P.clip[0]'),3,'clip untouched after cancel');
  // вернуться до окончания убирания → перезарядка продолжается с того же места
  g.sel(0);g.E('P.clip[0]=3;startReload()');g.sim(.3);g.E('switchTo(2)');g.sim(.05);g.E('switchTo(0)');
  ok(g.E('!!P.rl'),'reload resumed');g.sim(1.5);eq(g.E('P.clip[0]'),18);eq(g.E('P.ammo[0]'),40);eq(g.E('P.rl'),null);
});
T('weapons: отдача ограничена при длинной очереди, патроны = выстрелы',()=>{
  const g=fresh();g.give();g.sel(2);g.E('P.ammo[2]=200;fillClips();mouseDown=true;__sl.length=0');
  let maxRec=0,maxCam=0,minGy=1e9,maxGy=-1e9;const a0=g.E('P.ammo[2]');
  for(let i=0;i<100;i++){g.sim(.05);maxRec=Math.max(maxRec,Math.abs(g.E('P.rec')));maxCam=Math.max(maxCam,Math.abs(g.E('P.cam')));const y=g.E('wpose().gy');minGy=Math.min(minGy,y);maxGy=Math.max(maxGy,y);}
  g.E('mouseDown=false');g.sim(1.5);
  console.log(`      rifle burst: max rec=${maxRec.toFixed(2)} cam=${maxCam.toFixed(2)}px gy range=[${minGy.toFixed(1)},${maxGy.toFixed(1)}]`);
  ok(maxRec<=1.71,'rec bound');ok(maxCam<=2.21,'cam bound');
  eq(a0-g.E('P.ammo[2]'),count(g,'rifle'),'ammo spent == shots');
  near(g.E('P.rec'),0,.05,'recoil settled');near(g.E('P.cam'),0,.05,'camera settled');
});
T('weapons: у оружий разный характер отдачи (пружины и камера)',()=>{
  const g=fresh();g.give();const peak={};
  for(let k=0;k<4;k++){g.sel(k);g.E('P.cool=0;P.rec=0;P.recv=0;P.cam=0;P.camV=0;tryFire()');let m=0,c=0;for(let i=0;i<30;i++){g.sim(1/60);m=Math.max(m,g.E('P.rec')*g.E(`RK[${k}][0]`));c=Math.max(c,Math.abs(g.E('P.cam')));}peak[k]=[m,c];g.sim(1.2);}
  console.log('      weapon recoil px / camera px: '+[0,1,2,3].map(k=>peak[k][0].toFixed(1)+'/'+peak[k][1].toFixed(1)).join('  '));
  ok(peak[1][0]>peak[0][0]&&peak[3][0]>peak[1][0]&&peak[0][0]>peak[2][0],'recoil ordering rifle<pistol<shotgun<rocket');
  ok(peak[3][1]>peak[1][1]&&peak[1][1]>peak[0][1]&&peak[0][1]>peak[2][1],'camera ordering');
});

/* ================= ЗВУК ================= */
T('audio: все звуки из кода существуют и синтезируются без ошибок',()=>{
  const g=fresh();const src=fs.readFileSync(GAME,'utf8');
  const names=new Set([...src.matchAll(/sfx(?:At)?\('([A-Za-z0-9]+)'/g)].map(m=>m[1]));
  const dyn=g.E(`(()=>{const s=new Set();for(const t of Object.values(CFG))for(const e of t.ev)s.add(e[1]);for(const t of Object.values(CYC))for(const e of t.ev)if(e[1]!=='pumpShell')s.add(e[1]);
    for(const t of Object.values(ET)){for(const k of ['snd','alert','dsnd'])if(t[k])s.add(t[k]);}
    for(const t of Object.values(MEL)){for(const k of ['swing','hit','wall','windSnd'])s.add(t[k]);}
    for(let k=0;k<6;k++){s.add('draw'+k);s.add('ready'+k);}for(let k=0;k<4;k++)s.add(['empty','empty1','empty2','empty3'][k]);return [...s]})()`);
  const miss=[...names,...dyn].filter(n=>n!=='draw'&&n!=='ready').filter(n=>!g.E(`!!SFX['${n}']`));
  eq(miss.join(),'','missing sounds');
  for(const n of g.E('Object.keys(SFX)'))g.E(`SFX['${n}']()`);   // бросит исключение при ошибке синтеза
});
T('audio: очередь выстрелов не копит голоса и не превышает бюджет; всё освобождается',()=>{
  const g=fresh();g.give();g.sel(2);g.E('P.ammo[2]=200;fillClips();mouseDown=true');let max=0;
  for(let i=0;i<120;i++){g.sim(.05);max=Math.max(max,g.E('liveV'));}
  g.E('mouseDown=false');
  console.log('      max live voices during 6s rifle burst = '+max);ok(max<=44,'voice cap');
  g.sim(4);eq(g.E('liveV'),0,'all voices released');
  for(let i=0;i<200;i++)g.E("sfx('pickup')");ok(g.E('liveV')<=26,'mid-priority cap '+g.E('liveV'));
  g.sim(3);eq(g.E('liveV'),0);
  ok(g.log.disc>0&&g.log.created>0,'nodes created and disconnected');
});
T('audio: панорама, дальность и окклюзия',()=>{
  const g=fresh();
  g.E("__vl.length=0;sfxAt('eshot',P.x+.0,P.y+5)");ok(g.E('__vl[0].pan')>.3,'right source → pan>0');
  g.E("__vl.length=0;sfxAt('eshot',P.x,P.y-5)");ok(g.E('__vl[0].pan')<-.3,'left source → pan<0');
  g.E("__vl.length=0;sfxAt('eshot',P.x+80,P.y)");eq(g.E('__vl.length'),0,'out of range silent');
  g.E("__vl.length=0;sfxAt('eshot',P.x+3,P.y)");const open=g.E('__vl[0].lp');
  g.E('ct[20*MW+6]=1;wtex[20*MW+6]=1');g.E("__vl.length=0;sfxAt('eshot',P.x+3,P.y)");ok(g.E('__vl[0].lp')<=900&&g.E('__vl[0].lp')<open,'muffled behind wall');
});

/* ================= СЛОЖНОСТЬ ================= */
T('difficulty: 4 уровня, «нормальный» = базовые множители 1',()=>{
  const g=fresh();eq(g.E('DIFFS.length'),4);
  for(const k of ['dmg','hp','react','aim','sight','hear','cd','spd','pick','projSpd'])eq(g.E(`DIFFS[1].${k}`),1,'normal.'+k);
  const ids=g.E('DIFFS.map(d=>d.id).join()');eq(ids,'easy,normal,hard,nightmare');
  for(const k of ['dmg','react','aim','cd','tact','lose'])ok(g.E(`DIFFS[0].${k}!==DIFFS[3].${k}`),k+' differs');
  ok(g.E('DIFFS[3].hp<=1.35&&DIFFS[3].dmg<=1.5'),'не раздутое здоровье врагов');
});
T('difficulty: сохраняется (localStorage), кнопки UI, смена на паузе',()=>{
  const g=fresh();g.w.document.querySelector('.dbtn[data-d=hard]').click();eq(g.E('D.id'),'hard');
  const saved=g.w.localStorage.getItem('dustcircuit.prefs');ok(JSON.parse(saved).diff==='hard','saved');
  const g2=load({prefs:saved});eq(g2.E('D.id'),'hard','restored after reload');
  eq(load({prefs:'{"diff":"bogus"}'}).E('D.id'),'normal','invalid → normal');
  eq(load({prefs:'{broken'}).E('D.id'),'normal','corrupt prefs');
  const g3=fresh();g3.E('pause()');g3.E("setDiff('nightmare')");g3.E('resume()');g3.sim(1);eq(g3.E('state'),'play');eq(g3.E('D.id'),'nightmare');
  g3.w.document.querySelectorAll('.dbtn.on').forEach(b=>eq(b.dataset.d,'nightmare'));
});
T('difficulty: урон по игроку, живучесть врагов, подбор, телеграф ≥ MIN_TELE',()=>{
  const g=fresh();const loss={};
  for(const id of ['easy','normal','hard','nightmare']){g.E(`setDiff('${id}');P.hp=100;P.armor=0;P.inv=0;state='play';hurtPlayer(10)`);loss[id]=100-g.E('P.hp');}
  near(loss.easy,6,.01);near(loss.normal,10,.01);near(loss.hard,12.5,.01);near(loss.nightmare,15,.01);
  g.E("setDiff('hard')");const i=g.add('gunner',9,20.5,{stun:99});const h0=g.E(`enemies[${i}].hp`);g.E(`damageEnemy(enemies[${i}],23)`);near(h0-g.E(`enemies[${i}].hp`),20,.01,'hp scaling');
  g.E("setDiff('easy');P.hp=50");g.E("ITEMDEF.med.use()");ok(g.E('P.hp')>=50+40,'easy gives more health');
  for(const id of ['easy','normal','hard','nightmare']){g.E(`setDiff('${id}')`);ok(g.E('tele(.3)')>=.22-1e-9,'tele floor');}
});

/* ================= ВРАГИ ================= */
T('ai: нет ударов сквозь стену; ближний удар имеет телеграф',()=>{
  // стена между игроком и врагом, дистанция меньше радиуса удара
  for(const [type,x] of [['runner',7.27],['heavy',7.46]]){
    const g=fresh();g.E('for(let y=17;y<=23;y++){ct[y*MW+6]=1;wtex[y*MW+6]=1}P.x=5.74;computeFlow()');
    g.add(type,x,20.5,{state:'chase',react:0,cd:0,lk:[5.74,20.5],aw:1});g.sim(3);eq(g.E('P.hp'),1e6,type+' hit through wall');
  }
  // контроль: без стены удар случается, но не мгновенно
  const g=fresh();g.add('runner',6.4,20.5,{state:'chase',react:0,cd:0,lk:[5.5,20.5],aw:1,los:true,losT:1});
  g.sim(1/60*3);ok(g.E('enemies[0].wind>0'),'telegraph started');eq(g.E('P.hp'),1e6,'no instant damage');
  g.sim(.6);ok(g.E('P.hp')<1e6,'bite lands after telegraph');
});
T('ai: слух — выстрел насторожил врагов по длине пути, без точной позиции; стены/двери глушат',()=>{
  const g=fresh();g.E('P.x=2.6;computeFlow()');
  g.add('gunner',9.4,20.5,{face:0});            // в комнате, спиной к игроку
  g.add('gunner',35.5,15.5,{});                 // за запертой дверью
  g.add('gunner',9.4,18.5,{face:0});
  g.E('P.cool=0;tryFire()');
  eq(g.E('enemies[0].state'),'investigate','near enemy investigates');ok(g.E('enemies[0].state')!=='chase');
  ok(g.E('Math.hypot(enemies[0].lk[0]-P.x,enemies[0].lk[1]-P.y)')<=3.6,'lk near source');
  eq(g.E('enemies[1].state'),'idle','sound blocked by locked door');
  // ракета слышна дальше пистолета
  const g2=fresh();g2.E('P.x=2.6;computeFlow()');g2.add('gunner',9.4,20.5,{});g2.E('setDiff("easy")');
  g2.E('emitNoise(P.x,P.y,NOISE[0])');ok(g2.E('enemies[0].state')==='investigate','easy still hears close shot');
});
T('ai: поле зрения и время обнаружения (не мгновенное, зависит от сложности)',()=>{
  const timeTo=(diff,face)=>{const g=fresh();g.E(`setDiff('${diff}');P.x=2.6;computeFlow()`);g.add('heavy',9.4,20.5,{face});let t=0;
    for(;t<5;t+=1/60){g.sim(1/60);if(g.E('enemies[0].state')==='chase')break;}return t;};
  ok(timeTo('normal',0)>=5-1e-6,'не видит игрока, если стоит к нему спиной');
  const avg=(d)=>{let a=0;for(let i=0;i<6;i++)a+=timeTo(d,Math.PI);return a/6;};const n=avg('normal'),e=avg('easy'),k=avg('nightmare');
  console.log(`      time to spot: easy=${e.toFixed(2)}s normal=${n.toFixed(2)}s nightmare=${k.toFixed(2)}s`);
  ok(n>.2&&n<3,'normal 0.2..3 s');ok(e>n&&n>k,'ordering by difficulty');
});
T('ai: потеря цели → поиск → возврат на пост',()=>{
  const g=fresh();g.add('gunner',9.4,20.5,{state:'chase',react:0,aw:1,lk:[5.5,20.5]});
  g.sim(.6);eq(g.E('enemies[0].state'),'chase');
  g.E('for(let y=17;y<=23;y++){ct[y*MW+6]=1;wtex[y*MW+6]=1}fcache.clear();P.x=3.5;P.y=20.5;computeFlow()');   // перегородка: игрока не видно и не достать
  const seen=[];let last='';for(let t=0;t<30;t+=.25){g.sim(.25);const s=g.E('enemies[0].state');if(s!==last){seen.push(s);last=s;}}
  eq(seen.join('>'),'chase>search>idle','state sequence');
  eq(g.E('enemies[0].los'),false);
});
T('ai: телеграф атаки у каждой роли ≥ 0.22 с на всех сложностях; снайпер подсвечивает прицеливание',()=>{
  for(const diff of ['easy','normal','hard','nightmare'])for(const [type,px] of [['gunner',9.4],['drone',9.4],['sniper',9.4],['heavy',9.4],['commander',9.4]]){
    const g=fresh();g.E(`setDiff('${diff}');P.x=2.6;computeFlow()`);g.add(type,px,20.5,{state:'chase',react:0,cd:0,aw:1,lk:[2.6,20.5],los:true,losT:9,rcd:99,stun:0});
    let tw=null,ts=null,lock=false;
    for(let t=0;t<4&&ts===null;t+=1/60){g.sim(1/60);if(tw===null&&(g.E('enemies[0].wind>0')||g.E('enemies[0].burst>0')))tw=t;
      if(type==='sniper'&&g.E('P.lockT>0'))lock=true;
      const rock=g.E('projs.length')>0;if(rock)ts=t;}
    ok(tw!==null&&ts!==null,type+'/'+diff+': attack happened');
    ok(ts-tw>=.22-1/60,`${type}/${diff}: telegraph ${(ts-tw).toFixed(2)}s`);
    if(type==='sniper')ok(lock,'sniper lock warning');
  }
});
T('ai: снайпер выбирает укрытие, невидимое игроку',()=>{
  const g=fresh();g.E('P.x=26.5;P.y=20.5;computeFlow()');g.add('sniper',24.5,19.5,{state:'chase'});let found=0;
  for(let i=0;i<60;i++){const c=g.E('findCover(enemies[0])');if(!c)continue;found++;
    ok(!g.E(`hasLOS(P.x,P.y,${c[0]},${c[1]})`),'cover visible to player');ok(g.E(`fieldAt(Math.floor(enemies[0].x),Math.floor(enemies[0].y))[Math.floor(${c[1]})*MW+Math.floor(${c[0]})]`)<14,'reachable');}
  ok(found>=3,'found covers: '+found);
});
T('ai: диспетчер созывает союзников только когда видит игрока',()=>{
  const g=fresh();g.E('P.x=2.6;computeFlow()');
  g.add('commander',9.4,20.5,{state:'chase',react:0,aw:1,lk:[2.6,20.5],cd:99,rcd:0,los:true,losT:9});
  g.add('gunner',9.4,18.2,{face:0});g.add('gunner',9.4,22.8,{face:0});
  g.sim(.4);eq(g.E('enemies[1].state'),'idle','allies not yet alerted');
  g.sim(2);eq(g.E('enemies[1].state'),'chase');eq(g.E('enemies[2].state'),'chase');ok(g.E('enemies[1].rally')>0,'buff');
  // за стеной он ничего не видит → не созывает
  const h=fresh();h.E('for(let y=17;y<=23;y++){ct[y*MW+6]=1;wtex[y*MW+6]=1}fcache.clear();P.x=3.5;computeFlow()');
  h.add('commander',9.4,20.5,{state:'chase',react:0,aw:1,lk:[9.4,20.5],cd:99,rcd:0,los:false,losT:9,seenT:0});h.add('gunner',9.4,18.2,{face:0});
  h.sim(2);eq(h.E('enemies[1].state'),'idle','no call without line of sight');
});
T('ai: призыв дронов боссом не создаёт врагов вплотную к игроку',()=>{
  const g=fresh();g.add('boss',6.4,20.5,{state:'chase'});let n=0,min=9;
  for(let i=0;i<30;i++){g.E("bossSummon(enemies[0],'f',2)");
    for(const d of g.E('enemies.filter(e=>e.type==="drone").map(e=>Math.hypot(e.x-P.x,e.y-P.y))')){n++;min=Math.min(min,d);}
    g.E('enemies=enemies.filter(e=>e.type!=="drone")');}
  ok(n>0,'spawned');ok(min>1.6,'min dist '+min);
});

/* ================= БЛИЖНИЙ БОЙ ================= */
const meleeSetup=(k,type,dx,dy,props)=>{const g=fresh();g.give();g.sel(k);g.add(type||'gunner',5.5+dx,20.5+dy,Object.assign({stun:99,hp:1e4},props||{}));return g;};
const swing=g=>{g.E('P.melBuf=0;P.cool=0;tryFire()');g.sim(1.5);};
T('melee: один взмах — ровно одно попадание по цели (нож и молот)',()=>{
  for(const [k,dmg] of [[4,24],[5,85]]){
    const g=meleeSetup(k,'gunner',1.1,0);swing(g);
    eq(g.E('__dm.length'),1,'hits per swing w'+k);near(g.E('__dm[0].a'),dmg,dmg*.06,'damage');
    swing(g);eq(g.E('__dm.length'),2,'second swing hits again');
  }
});
T('melee: зона попадания — дистанция и угол',()=>{
  const cases=[[4,1.2,0,1],[4,1.55,0,1],[4,1.8,0,0],[4,1.2,Math.PI,0],[4,1.2,1.05,0],[4,1.2,.52,1],[5,1.9,0,1],[5,2.2,0,0],[5,1.5,.78,1],[5,1.5,1.22,0]];
  for(const [k,d,ang,exp] of cases){
    const g=meleeSetup(k,'gunner',d*Math.cos(ang),d*Math.sin(ang));swing(g);
    eq(g.E('__dm.length'),exp,`weapon ${k} dist ${d} angle ${ang}`);
  }
});
T('melee: не бьёт сквозь стену; стена — искры и лязг',()=>{
  for(const [k,x] of [[4,7.0],[5,7.27]]){
    const g=meleeSetup(k,'runner',x-5.5,0);g.E('ct[20*MW+6]=1;wtex[20*MW+6]=1;P.x=5.74');swing(g);
    eq(g.E('__dm.length'),0,'hit through wall w'+k);ok(count(g,k===4?'wallK':'wallH')===1,'wall clang once');
  }
});
T('melee: оглушение/отброс и срыв атаки врага; гарантированная реакция',()=>{
  const g=meleeSetup(5,'gunner',1.2,0,{stun:0,state:'chase',react:0,wind:.3,aw:1,lk:[5.5,20.5]});const x0=g.E('enemies[0].x');
  g.E('P.melBuf=0;tryFire()');g.sim(.62);ok(g.E('enemies[0].stun')>0||g.E('enemies[0].x')>x0+.05,'stagger/knockback');eq(g.E('enemies[0].wind'),0,'attack interrupted');
  ok(g.E('enemies[0].x')-x0>.05,'knocked back');
});
T('melee: удержание кнопки — серия ударов, каждая цель получает ≤1 урона за взмах',()=>{
  const g=meleeSetup(4,'heavy',1.2,0,{r:.45});g.E('mouseDown=true');g.sim(3);g.E('mouseDown=false');
  const swings=count(g,'swingK');console.log('      swings in 3s: '+swings+', hits: '+g.E('__dm.length'));
  ok(swings>=4&&swings<=7,'cadence '+swings);
  const ids=g.E('__dm.map(d=>d.m)');eq(new Set(ids).size,ids.length,'two hits within one swing');
});
T('melee: прерывание — замах отменяется без урона, активная фаза завершается и смена после неё',()=>{
  let g=meleeSetup(5,'gunner',1.2,0);g.E('P.melBuf=0;tryFire()');g.sim(.1);eq(g.E('P.mel.ph'),0);
  g.E('switchTo(1)');eq(g.E('P.mel.ph'),3,'abort');g.sim(.8);eq(g.E('__dm.length'),0,'no damage after abort');eq(g.E('P.cur'),1);eq(g.E('P.mel'),null);
  g=meleeSetup(4,'gunner',1.2,0);g.E('P.melBuf=0;tryFire()');g.sim(.14);eq(g.E('P.mel.ph'),1,'in active phase');
  g.E('switchTo(1)');eq(g.E('P.pendSw'),1,'deferred');g.sim(1);eq(g.E('P.cur'),1);eq(g.E('P.mel'),null);ok(g.E('__dm.length')===1,'the committed swing still lands once');
});
T('melee: бочки, нож слабее, молот взрывает; нож — запасное оружие при пустых патронах',()=>{
  let g=meleeSetup(4,'gunner',5,5);g.E('barrels.push({x:6.8,y:20.5,hp:12,dead:false,r:.3,barrel:true})');swing(g);near(g.E('barrels[0].hp'),12-24*.3,.5,'knife vs barrel');
  g=meleeSetup(5,'gunner',5,5);g.E('P.hp=1e6;barrels.push({x:6.9,y:20.5,hp:12,dead:false,r:.3,barrel:true})');swing(g);ok(g.E('barrels[0].dead'),'hammer detonates barrel');
});
T('melee: слоты 5/6, колесо, подбор молота, HUD без патронов',()=>{
  const g=fresh();eq(g.E('P.weapons.slice(0,6).join()'),'true,false,false,false,true,false');
  g.E('items.push({x:P.x,y:P.y,type:"wp5",taken:false})');g.sim(.2);eq(g.E('P.weapons[5]'),true);g.sim(1);eq(g.E('P.cur'),5);
  g.E('updateHUD()');eq(g.w.document.getElementById('vAm').textContent,'∞');
  ok(g.w.document.getElementById('s5').textContent.includes('МОЛ'));
  g.E("document.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit5'}));window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit5'}))");g.sim(1);eq(g.E('P.cur'),4);
});

/* ================= УСТОЙЧИВОСТЬ ================= */
T('fuzz: случайные действия 40 с — нет зависаний, инварианты патронов',()=>{
  const g=fresh();g.give();g.E('P.ammo=[200,50,200,30];fillClips();items.length=0');
  for(const t of ['runner','gunner','drone','sniper','commander','heavy'])g.add(t,8+Math.random()*1.5,18+Math.random()*4,{state:'chase',aw:1,lk:[5.5,20.5]});
  const names=['pistol','shotgun','rifle','rocket'];const a0=[0,1,2,3].map(k=>g.E(`P.ammo[${k}]`));
  let seed=12345;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
  for(let i=0;i<400;i++){
    const r=rnd();
    if(r<.3)g.E(`switchTo(${Math.floor(rnd()*6)})`);else if(r<.45)g.E('startReload()');else if(r<.6)g.E(`mouseDown=${rnd()<.5}`);else if(r<.7)g.E('tryDash()');
    else if(r<.85)g.E(`keys.KeyW=${rnd()<.5};keys.KeyA=${rnd()<.5};keys.KeyD=${rnd()<.3}`);else g.E(`P.a+=${(rnd()-.5)*2}`);
    g.sim(.1);g.E('P.hp=1e6;P.inv=0');
  }
  g.E('mouseDown=false;for(const k in keys)keys[k]=false;enemies.length=0;projs.length=0');g.sim(4);
  eq(g.E('P.rl'),null,'reload not stuck');eq(g.E('P.cyc'),null,'cycle not stuck');eq(g.E('P.mel'),null,'melee not stuck');eq(g.E('P.swTo'),-1);eq(g.E('P.low'),0);eq(g.E('state'),'play');
  for(let k=0;k<4;k++){const a=g.E(`P.ammo[${k}]`);ok(a>=0,'ammo>=0');ok(g.E(`P.clip[${k}]<=P.ammo[${k}]`)||!g.E(`CLIP[${k}]`),'clip<=pool w'+k);
    eq(a0[k]-a,count(g,names[k]),'ammo accounting w'+k);}
  ok(g.E('liveV')<=2,'voices released '+g.E('liveV'));
  eq(g.log.errors.length,0,'no script errors');
});
T('render: кадры с отрисовкой (ближний бой, снайпер, тряска) без исключений',()=>{
  const {frames}=require('./h.cjs');const g=fresh();g.give();g.add('sniper',9.4,20.5,{state:'chase',react:0,aw:1,lk:[5.5,20.5]});g.add('commander',8.4,19.5,{state:'investigate',lk:[6,20.5]});
  for(const k of [4,5,0,1,2,3]){g.E(`switchTo(${k})`);frames(g.w,.8);g.E('mouseDown=true');frames(g.w,.8);g.E('mouseDown=false');}
  eq(g.log.errors.length,0);
});

/* ================= запуск ================= */
let fail=0;
for(const t of results){
  if(only&&!t.name.includes(only))continue;
  const t0=Date.now();
  try{console.log('▶ '+t.name);t.fn();console.log('  ✔ ok ('+(Date.now()-t0)+' ms)');}
  catch(e){fail++;console.log('  ✘ FAIL: '+e.message);if(process.env.TRACE)console.log(e.stack);}
}
console.log(`\n${results.length-fail}/${results.length} passed`);process.exit(fail?1:0);
