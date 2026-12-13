const {load,sim,frames}=require('./h.cjs');
const res=[];const T=(n,f)=>{try{f();res.push('✔ '+n)}catch(e){res.push('✘ '+n+' — '+e.message.split('\n')[0])}};
const ok=(c,m)=>{if(!c)throw new Error(m)};
const mk=()=>{const g=load();g.E('startGame(0)');return g};
T('смерть → экран → retry восстанавливает состояние',()=>{
  const g=mk();const E=g.E;
  E('P.hp=100;hurtPlayer(500)');ok(E('state')==='dying','dying');sim(g.w,2);ok(E('state')==='dead','dead '+E('state'));
  ok(E("document.getElementById('scDead').classList.contains('show')"),'экран смерти');
  E('retry()');ok(E('state')==='play','play after retry');ok(E('P.hp')>0,'hp>0 '+E('P.hp'));
  ok(E("!document.getElementById('scDead').classList.contains('show')"),'экран скрыт');
});
T('проход всех уровней через finishLevel → btnNext',()=>{
  const g=mk();const E=g.E;
  for(let i=0;i<10;i++){
    E(`startGame(${i})`);E('P.hp=100');
    E('finishLevel()');const st=E('state');
    const nx=E('LEVELS['+i+'].next');
    if(nx<0)ok(st==='win','win на последнем, state='+st);else{ok(st==='inter','inter '+i+' '+st);ok(E('nextIdx')===nx,'nextIdx');E("document.getElementById('btnNext').onclick()");ok(E('state')==='play'&&E('levelIdx')===nx,'next level loaded '+i+'→'+nx);}
  }
});
T('секретные выходы ведут на секретные уровни',()=>{
  const g=mk();const E=g.E;
  for(const [i,to] of [[1,8],[4,9]]){E(`startGame(${i})`);E('finishLevel(true)');ok(E('nextIdx')===to,`L${i} secret→${to} got ${E('nextIdx')}`);}
});
T('ключевые двери: без ключа закрыта, с ключом открывается по E',()=>{
  const g=mk();const E=g.E;
  const r=E(`(()=>{const d=doors.find(d=>d.key);if(!d)return 'нет';P.keys={y:false,t:false,r:false};useDoor(d,'use');const a=d.state;P.keys[d.key]=true;useDoor(d,'use');return [a,d.state].join()})()`);
  ok(r==='0,1','ключевая дверь: '+r);
});
T('подбор всех предметов на уровнях не бросает исключений и не уходит в минус',()=>{
  const g=mk();const E=g.E;
  for(let i=0;i<10;i++){E(`startGame(${i})`);E('for(const it of items){P.x=it.x;P.y=it.y;updateItems()}');
    ok(E('P.ammo.every(a=>a>=0&&a<=200)'),'ammo range L'+i+' '+E('JSON.stringify(P.ammo)'));ok(E('P.hp<=200&&P.hp>0'),'hp L'+i);}
});
T('счётчик предметов не превышает totalI',()=>{
  const g=mk();const E=g.E;
  for(let i=0;i<10;i++){E(`startGame(${i})`);E('P.hp=100;for(const it of items){P.x=it.x;P.y=it.y;P.hp=50;P.armor=0;P.ammo=[0,0,0,0,0];updateItems()}');
    ok(E('stats.items<=stats.totalI'),`L${i} items ${E('stats.items')}/${E('stats.totalI')}`);}
});
T('меню: смена сложности на паузе/сохранение',()=>{
  const g=mk();const E=g.E;E('pause()');E("document.querySelector('.dbtn[data-d=hard]').click()");ok(E('D.id')==='hard','hard');
  ok(JSON.parse(g.w.localStorage.getItem('dustcircuit.prefs')).diff==='hard','saved');
});
T('рендер меню и HUD без исключений на всех уровнях',()=>{
  const g=load();const E=g.E;
  for(let i=0;i<10;i++){E(`startGame(${i})`);frames(g.w,.4,30);E('pause()');frames(g.w,.2,30);E('resume()');}
  ok(g.log.errors.length===0,'jsdom errors '+g.log.errors[0]);
});
console.log(res.join('\n'));
