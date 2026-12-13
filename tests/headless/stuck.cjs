const {load,sim}=require('./h.cjs');
const g=load();const E=g.E;E('startGame(2)');
// L3: телепорт на (54,19) → старт-комната; и принудительно в пилон (8.5,6.5)
E('P.x=8.5;P.y=6.5');sim(g.w,.1);
console.log('после попадания в пилон:',E('P.x.toFixed(2)+","+P.y.toFixed(2)'),'свободен:',E('canStand(P.x,P.y,.25,0,false)'));
E('P.x=54.5;P.y=19.5;P.teleCD=0');sim(g.w,.2);
console.log('после телепорта (54,19):',E('P.x.toFixed(2)+","+P.y.toFixed(2)'),'свободен:',E('canStand(P.x,P.y,.25,0,false)'),'движется:');
E('keys.KeyW=true;P.a=0');const x0=E('P.x');sim(g.w,.8);console.log('  сдвиг по X за .8 с:',(E('P.x')-x0).toFixed(2));
// волна в стене
const g2=load();const E2=g2.E;E2('startGame(5)');
E2('triggers[2].done=false;P.x=38.5;P.y=36.5');sim(g2.w,.2);
console.log('L6 засада: тяжёлый в точке',E2("enemies.filter(e=>e.type==='heavy').map(e=>e.x.toFixed(1)+','+e.y.toFixed(1)).join(' ')"),'клетка ct=',E2("enemies.filter(e=>e.type==='heavy').map(e=>ct[Math.floor(e.y)*MW+Math.floor(e.x)]).join()"));
