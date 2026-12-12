import re
s=open('tools/game.orig.js',encoding='utf8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)>=1, 'NOT FOUND: '+old[:80]
    s=s.replace(old,new,cnt)

# 0. импорт уровней
s="import {LEVELS,Ctx} from './levels/index.js';\n"+s
# 1. вырезаем встроенные уровни
a=s.index('/* ---------- уровни (строятся кодом'); b=s.index('/* ---------- состояние игры ---------- */')
s=s[:a]+s[b:]
# LEXTRA
a=s.index('// где лежат новые стволы'); b=s.index('function updateItems(){')
s=s[:a]+s[b:]
# 2. таблицы символов
rep("const WALLTEX={'#':1,'%':2,'T':3,'A':4,'N':5,'C':6};","const WALLTEX={'#':1,'%':2,'T':3,'A':4,'N':5,'C':6,'R':16,'I':17,'H':18,'E':19,'O':20,'G':21};")
rep("y:'keyY',t:'keyT',x:'keyR'};","y:'keyY',t:'keyT',x:'keyR',m:'mega',d:'quad',e:'god',z:'haste',b:'pack',k:'map',F:'ammo4'};")
rep("const keys={};let mouseDown=false,","Ctx.P=P;Ctx.bossDead=()=>bossDead;\nlet cracks={},secretIdx=-1,teleAt={},nextIdx=0,bossName='ОПЕРАТОР БАШНИ';\nconst HAZ={9:20,10:30};\nconst keys={};let mouseDown=false,")
rep("return{type,d,x,y,hp:d.hp,","return{type,d,x,y,hp:d.hp,mhp:d.hp,")
# 3. loadLevel
rep("levelIdx=i;const def=LEVELS[i]();LV=def;","levelIdx=i;markSeen(i);const def=LEVELS[i].build();def.info=LEVELS[i];LV=def;")
rep("swAt={};exitIdx=-1;bossDead=false;","swAt={};cracks={};secretIdx=-1;teleAt={};exitIdx=-1;bossDead=false;")
rep("    if(WALLTEX[ch]){ct[idx]=1;wtex[idx]=WALLTEX[ch];continue;}",
"""    if(ch==='W'){const bt=WALLTEX[def.sec[x+','+y]||'#']||1;ct[idx]=1;wtex[idx]=CRK[bt]||bt;cracks[idx]=1;stats.totalS++;continue;}
    if(ch==='V'){ct[idx]=1;wtex[idx]=15;secretIdx=idx;stats.totalS++;continue;}
    if(WALLTEX[ch]){ct[idx]=1;wtex[idx]=WALLTEX[ch];continue;}""")
rep("enemies.push(e);stats.totalK++;if(ch==='M')bossRef=e;continue;}","enemies.push(e);stats.totalK++;if(ch==='M'){bossRef=e;if(def.boss&&def.boss.hp){e.hp=e.mhp=Math.round(e.hp*def.boss.hp);}}continue;}")
rep("  P.x=start[0];P.y=start[1];P.a=def.startA||0;",
"""  fixCells(def);for(const t of(def.tele||[]))teleAt[t.y*MW+t.x]=t;
  bossName=(def.boss&&def.boss.name)||'ОПЕРАТОР БАШНИ';{const bl=$('bossLbl');if(bl)bl.textContent=bossName;}
  P.x=start[0];P.y=start[1];P.a=def.startA||0;""")
rep("P.dashT=0;P.dashCD=0;P.inv=0;P.hurt=0;","P.dashT=0;P.dashCD=0;P.inv=0;P.quad=0;P.god=0;P.haste=0;P.teleCD=0;P.hazT=.12;P.hurt=0;")
rep("    if(i>0)P.hp=Math.max(P.hp,60);","    if(def.hpMin)P.hp=Math.max(P.hp,def.hpMin);")
rep("msgBox.innerHTML='';msg(def.name);","msgBox.innerHTML='';msg(def.name);if(stats.totalS)msg('Секретов на уровне: '+stats.totalS);")
# 4. hurt / explode / damage / move
rep("function hurtPlayer(amt,env){\n  if(state!=='play'||P.inv>0||P.hp<=0)return;","function hurtPlayer(amt,env){\n  if(state!=='play'||P.inv>0||P.god>0||P.hp<=0)return;")
rep("  shake=Math.max(shake,Math.max(0,1-Math.hypot(P.x-x,P.y-y)/10));\n  if(src!==0){",
"""  shake=Math.max(shake,Math.max(0,1-Math.hypot(P.x-x,P.y-y)/10));
  for(const k of Object.keys(cracks)){const ci=+k,wx=ci%MW+.5,wy=((ci/MW)|0)+.5;if(Math.hypot(wx-x,wy-y)<rad+.8)crumble(ci);}
  if(src!==0){""")
rep("function damageEnemy(e,amt,opt){\n  if(e.dead)return;","function damageEnemy(e,amt,opt){\n  if(e.dead)return;\n  if(P.quad>0)amt*=4;")
rep("p.vx+=(ix*4.3-p.vx)*k;p.vy+=(iy*4.3-p.vy)*k;","const ms=4.3*(p.haste>0?1.4:1);p.vx+=(ix*ms-p.vx)*k;p.vy+=(iy*ms-p.vy)*k;")
rep("if(i===exitIdx){finishLevel();}","if(i===secretIdx){stats.secrets++;msg('СЕКРЕТНЫЙ ВЫХОД!');sfx('secret');finishLevel(true);return;}\n  if(i===exitIdx){finishLevel();}")
# боссы
rep("const d=e.d,frac=e.hp/d.hp;","const d=e.d,frac=e.hp/e.mhp;")
rep("msg('ОПЕРАТОР ПЕРЕГРУЖЕН — ОСТОРОЖНО!')","msg(bossName+' ПЕРЕГРУЖЕН — ОСТОРОЖНО!')")
rep("msg('ОПЕРАТОР БАШНИ АКТИВИРОВАН!')","msg(bossName+' АКТИВИРОВАН!')")
rep("msg('Оператор вызывает дронов!')","msg('Босс вызывает дронов!')")
rep("msg('ОПЕРАТОР УНИЧТОЖЕН! ВЫХОД НА СЕВЕРЕ ОТКРЫТ')","msg(bossName+' УНИЧТОЖЕН!'+(LV.bossDeadMsg||''))")
rep("Math.max(0,bossRef.hp)/bossRef.d.hp*100","Math.max(0,bossRef.hp)/bossRef.mhp*100")
# 5. триггеры
a=s.index('function checkTriggers(){'); b=s.index('/* ---------- эффекты ---------- */')
s=s[:a]+r"""function openCell(p){const d=doors[dgrid[p[1]*MW+p[0]]];if(d){d.locked=false;d.auto=false;openDoor(d);}}
function checkTriggers(){
  for(const t of triggers){
    if(t.done)continue;
    if(Math.hypot(P.x-t.x-.5,P.y-t.y-.5)<t.r){
      t.done=true;
      if(t.msg)msg(t.msg);
      if(!t.quiet)sfx('alert');else sfx('secret');
      for(const p of t.doors)openCell(p);
      if(!t.quiet)for(const e of enemies)if(!e.dead&&e.state!=='chase'&&Math.hypot(e.x-P.x,e.y-P.y)<16)spot(e);
      if(t.lock)for(const p of t.lock){const d=doors[dgrid[p[1]*MW+p[0]]];if(d){d.locked=true;d.auto=false;if(d.open>0)d.state=3;}}
      if(t.waves){t.act=true;t.wi=0;t.cleared=false;spawnWave(t);}
    }
  }
}
function spawnWave(t){
  const w=t.waves[t.wi];t.list=[];
  if(t.waves.length>1)msg('ВОЛНА '+(t.wi+1)+' / '+t.waves.length);
  for(const q of w){
    const e=mkEnemy(ENEMYCH[q[0]],q[1]+.5,q[2]+.5);enemies.push(e);stats.totalK++;t.list.push(e);
    addFx(SPARKT,e.x,e.y,.5,1.2,.5);spot(e);e.react=.5;
  }
  sfx('tele');
}
function waveUpdate(){
  for(const t of triggers){
    if(!t.act||t.cleared||!t.list)continue;
    for(const e of t.list)if(!e.dead)return;
    t.wi++;
    if(t.wi<t.waves.length){spawnWave(t);continue;}
    t.cleared=true;t.act=false;
    msg(t.clear||'Арена зачищена');sfx('power');
    for(const p of(t.lock||[]))openCell(p);
    for(const p of(t.clearDoors||[]))openCell(p);
    for(const dp of(t.drops||[]))items.push({x:dp[1]+.5,y:dp[2]+.5,type:dp[0],taken:false,drop:true});
  }
}
/* ---- среда: кислота и лава, телепорты, таймеры бонусов, обвал трещин ---- */
function crumble(ci){
  if(!cracks[ci])return;
  delete cracks[ci];ct[ci]=0;wtex[ci]=0;stats.secrets++;
  const x=ci%MW+.5,y=((ci/MW)|0)+.5;
  msg('СЕКРЕТ НАЙДЕН! Стена обрушилась');sfx('secret');sfx('crumble');
  spawnBoom(x,y,.3,1.3);addFx(PUFF,x,y,.4,1.2,.7);shake=Math.max(shake,.7);fcache.clear();computeFlow();
}
function hammerWall(x,y){const ci=Math.floor(y)*MW+Math.floor(x);if(cracks[ci])crumble(ci);}
function envUpdate(dt){
  if(P.quad>0)P.quad-=dt;if(P.god>0)P.god-=dt;if(P.haste>0)P.haste-=dt;if(P.teleCD>0)P.teleCD-=dt;
  const cx=Math.floor(P.x),cy=Math.floor(P.y);
  if(cx>=0&&cy>=0&&cx<MW&&cy<MH){
    const ci=cy*MW+cx,hz=HAZ[flA[ci]];
    if(hz&&P.inv<=0&&!(P.god>0)){P.hazT-=dt;if(P.hazT<=0){P.hazT=.25;hurtPlayer(hz*.25,true);}}
    else P.hazT=.12;
    const T=teleAt[ci];
    if(T&&P.teleCD<=0){
      P.teleCD=1.2;addFx(SPARKT,P.x,P.y,.5,1.2,.4);
      P.x=T.tx+.5;P.y=T.ty+.5;if(T.a)P.a=T.a;P.vx=P.vy=0;P.pick=.45;P.pickCol='#c890ff';
      sfx('tele');shake=Math.max(shake,.3);flowCell=-1;addFx(SPARKT,P.x,P.y,.5,1.2,.4);
    }
  }
  waveUpdate();
}
/* клетки дверей и трещин берут пол/потолок/свет у соседней комнаты (иначе над дверью было бы небо) */
function fixCells(def){
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
    const i=y*MW+x,ch=def.m[y][x];
    if(!(ct[i]===2||ch==='W'||ch==='X'||ch==='S'||ch==='V'))continue;
    let best=-1;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=MW||ny>=MH)continue;
      const ni=ny*MW+nx;if(ct[ni]!==0)continue;
      if(best<0||(def.cl[best]===255&&def.cl[ni]!==255))best=ni;
    }
    if(best>=0){def.fl[i]=def.fl[best];def.cl[i]=def.cl[best];def.lt[i]=def.lt[best];}
  }
}

"""+s[b:]
rep("updateItems();checkTriggers();","updateItems();checkTriggers();envUpdate(dt);")
rep("if(wd<mc.range+.1){m.wall=true;","if(wd<mc.range+.1){m.wall=true;if(m.k===5)hammerWall(p.x+cs*(wd+.1),p.y+sn*(wd+.1));")
# 6. конец уровня и запуск
a=s.index('function finishLevel(){'); b=s.index('/* ---------- рендер (raycasting')
s=s[:a]+r"""function finishLevel(sec){
  if(state!=='play')return;
  sfx('win');mouseDown=false;
  const info=LEVELS[levelIdx],nx=(sec&&info.secret!=null)?info.secret:info.next;nextIdx=nx;
  const tm=Math.floor(stats.time),ts=`Враги: ${stats.kills}/${stats.totalK}\nПредметы: ${stats.items}/${stats.totalI}\nСекреты: ${stats.secrets}/${stats.totalS}\nВремя: ${Math.floor(tm/60)}:${String(tm%60).padStart(2,'0')}`;
  if(document.exitPointerLock)try{document.exitPointerLock();}catch(e){}
  if(nx<0){state='win';$('wStats').textContent=ts;showScr('scWin');}
  else{
    state='inter';markSeen(nx);buildLevelSel();
    $('iTitle').textContent=(sec?'СЕКРЕТНЫЙ ВЫХОД! ':'УРОВЕНЬ ПРОЙДЕН: ')+LV.name;$('iStats').textContent=ts+(stats.totalS&&stats.secrets>=stats.totalS?'\n★ ВСЕ СЕКРЕТЫ НАЙДЕНЫ ★':'');$('iStats').style.whiteSpace='pre-line';
    $('iBrief').textContent=LEVELS[nx].brief;showScr('scInter');
  }
}
/* прогресс: какие уровни игрок уже открывал (секретные появляются в списке миссий только после первого посещения) */
let SEEN=null;
function seenSet(){if(!SEEN){try{SEEN=new Set(JSON.parse(localStorage.getItem('dustcircuit.seen')||'[]'));}catch(e){SEEN=new Set();}}return SEEN;}
function markSeen(i){const q=seenSet();if(!q.has(i)){q.add(i);try{localStorage.setItem('dustcircuit.seen',JSON.stringify([...q]));}catch(e){}}}
function buildLevelSel(){
  const box=$('lsel');if(!box)return;box.innerHTML='';
  LEVELS.forEach((info,i)=>{
    if(info.hidden&&!seenSet().has(i)&&location.search.indexOf('all')<0)return;
    const b=document.createElement('button');b.className='lbtn'+(info.hidden?' sec':'');b.textContent=info.tag;b.title=info.title||'';
    b.onclick=()=>startGame(i);box.appendChild(b);
  });
}

"""+s[b:]
rep("function startGame(){audioInit();resetPlayer();loadLevel(0);","function startGame(i){audioInit();resetPlayer();loadLevel(i||0);")
rep("$('btnStart').onclick=startGame;","$('btnStart').onclick=()=>startGame(0);")
rep("$('btnAgain').onclick=startGame;","$('btnAgain').onclick=()=>startGame(0);")
rep("loadLevel(levelIdx+1);showScr(null);","loadLevel(nextIdx);showScr(null);")
rep("resetPlayer();loadLevel(0);state='menu';","resetPlayer();buildLevelSel();loadLevel(0);state='menu';")
# 7. спрайты/HUD/миникарта
rep("fb:k.indexOf('key')===0||k.indexOf('wp')===0,tint:0","fb:k.indexOf('key')===0||k.indexOf('wp')===0||!!PU[k],tint:0")
rep("const hc={};","const hc={};el.pu=$('pu');el.pv=$('pv');")
rep("  setT('obj',el.obj,LV?LV.obj():'');",
"""  setT('obj',el.obj,LV?LV.obj()+(stats.totalS?'  ·  секреты '+stats.secrets+'/'+stats.totalS:''):'');
  {const pt=[];if(P.quad>0)pt.push('КВАД-УРОН '+Math.ceil(P.quad));if(P.god>0)pt.push('НЕУЯЗВИМОСТЬ '+Math.ceil(P.god));if(P.haste>0)pt.push('ТУРБО '+Math.ceil(P.haste));
   setT('pu',el.pu,pt.join('   '));setC('pv',el.pv,'pv'+(P.god>0?' god':P.quad>0?' quad':P.haste>0?' haste':''));}""")
rep("if(t===0)g.fillStyle='#3a2c1e';","if(t===0){const f=flA[i];g.fillStyle=f===9?'#3ea82e':f===10?'#d4561a':f===11?'#b060ff':'#3a2c1e';}")
# 8. текстуры, спрайты, предметы, звуки
tex=open('tools/tex_insert.js',encoding='utf8').read()
rep("// ---- небо ----",tex+"// ---- небо ----")
rep("Object.assign(ITH,{wp6:.24,wp7:.26,wp8:.28,wp9:.28,wp10:.26,wp11:.28,wp12:.28,wp13:.28,ammo4:.28});",
"""Object.assign(ITH,{wp6:.24,wp7:.26,wp8:.28,wp9:.28,wp10:.26,wp11:.28,wp12:.28,wp13:.28,ammo4:.28});
/* --- бонусы-секреты: сфера, квад, неуязвимость, турбо, рюкзак, карта --- */
const PU={mega:1,quad:1,god:1,haste:1,pack:1,map:1};
function orbSpr(c0,c1,c2,extra){return mkSpr(22,22,g=>{const gr=g.createRadialGradient(11,11,1,11,11,10.5);gr.addColorStop(0,c0);gr.addColorStop(.5,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.beginPath();g.arc(11,11,10.4,0,TAU);g.fill();CI(g,'rgba(255,255,255,.9)',7,7,2.2);if(extra)extra(g);});}
IS.mega=orbSpr('#ffffff','#3ab8ff','#0a2a8a',g=>{R(g,'#fff',10,5,2,12);R(g,'#fff',5,10,12,2);});
IS.god=orbSpr('#fffbd0','#ffc83a','#8a4a00',g=>{g.strokeStyle='#fff6a0';g.lineWidth=1;g.beginPath();g.arc(11,11,7,0,TAU);g.stroke();});
IS.quad=mkSpr(20,20,g=>{BX(g,1,1,18,18,'#7a2ad0','#c890ff','#2a0a5a');R(g,'#fff',5,4,3,7);R(g,'#fff',12,4,3,13);R(g,'#fff',5,10,10,3);R(g,'#ffd0ff',2,2,2,1);});
IS.haste=mkSpr(18,22,g=>{PG(g,'#0a8a84',[11,0,2,12,8,12,5,22,16,8,10,8]);PG(g,'#32f0e0',[10,2,4,11,9,11,7,18,13,9,9,9]);PG(g,'#e6fffd',[10,4,7,10,10,10,9,14,11,9,8,9]);});
IS.pack=mkSpr(22,22,g=>{BX(g,2,5,18,16,'#6a7a3a','#a0b068','#2a3216');R(g,'#3a2a1a',2,11,18,2);BX(g,7,1,8,5,'#4a525e','#8a94a2','#20242c');R(g,'#ffd23a',9,13,4,3);R(g,'#c83a2a',4,7,3,3);R(g,'#32f0e0',15,7,3,3);});
IS.map=mkSpr(22,20,g=>{BX(g,1,2,20,16,'#d8c898','#f4e8bc','#8a7a4a');for(let i=0;i<4;i++)R(g,'#2a8a8a',3,5+i*3,16,1);R(g,'#2a8a8a',8,3,1,13);R(g,'#2a8a8a',14,3,1,13);R(g,'#c83a2a',10,8,3,3);});
Object.assign(ITH,{mega:.34,god:.34,quad:.32,haste:.34,pack:.32,map:.3});""")
rep("  ammo4:{use:()=>addAmmo(4,50,'Топливо'),snd:'pickup',col:'#ffb02e'}\n});",
"""  ammo4:{use:()=>addAmmo(4,50,'Топливо'),snd:'pickup',col:'#ffb02e'}
});
Object.assign(ITEMDEF,{
  mega:{use:()=>{P.hp=Math.max(P.hp,200);P.armor=Math.max(P.armor,200);return 'СУПЕР-СФЕРА! Здоровье и броня — 200';},snd:'power',col:'#5ab8ff'},
  god:{use:()=>{P.god=20;return 'НЕУЯЗВИМОСТЬ на 20 секунд!';},snd:'power',col:'#ffd23a'},
  quad:{use:()=>{P.quad=30;return 'КВАД-УРОН! Урон ×4 на 30 секунд';},snd:'power',col:'#c070ff'},
  haste:{use:()=>{P.haste=30;return 'ТУРБО! Скорость выше на 30 секунд';},snd:'power',col:'#32f0e0'},
  pack:{use:()=>{for(let k=0;k<5;k++)P.ammo[k]=AMMO_MAX[k];fillClips();return 'РЮКЗАК: все боезапасы пополнены';},snd:'power',col:'#ffe27a'},
  map:{use:()=>{explored.fill(1);return 'КАРТА УРОВНЯ получена (TAB — мини-карта)';},snd:'power',col:'#7affb0'}
});""")
rep("const SFXV={","""Object.assign(SFX,{
  tele(){tone('sine',180,1800,.4,.3);tone('triangle',360,2600,.35,.14,.04);noise(.3,.12,6000,1200,'bandpass',.02);},
  crumble(){noise(.7,.6,1400,90);tone('sine',95,28,.6,.55);noise(.4,.3,3000,400,'highpass',.1);},
  power(){tone('triangle',400,400,.08,.2);tone('triangle',600,600,.08,.2,.08);tone('triangle',900,900,.08,.2,.16);tone('sawtooth',1200,2400,.3,.14,.24);}
});
const SFXV={""")
open('src/game.js','w',encoding='utf8').write(s)
print('ok',len(s))
