/* Фаззинг всех уровней: случайный ввод + все оружия + все сложности + отрисовка. Ловит исключения, NaN и застревание. */
const {load,sim,frames}=require('./h.cjs');
const only=process.argv[2];
let seed=+process.env.SEED||777;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
let total=0;const issues=[];
const nLevels=10;
for(let lv=0;lv<nLevels;lv++){
  if(only!==undefined&&+only!==lv)continue;
  const diff=['easy','normal','hard','nightmare'][lv%4];
  const g=load();const E=g.E;
  try{
    E(`setDiff('${diff}');startGame(${lv})`);
    E('P.weapons=[true,true,true,true,true,true,true,true,true,true,true,true,true,true,true];P.ammo=[200,50,200,30,200];fillClips();P.keys={y:true,t:true,r:true}');
    // телепортируем игрока по точкам: старт, враги, предметы
    const pts=E('(()=>{const a=[[P.x,P.y]];for(const e of enemies)a.push([e.x,e.y]);for(const it of items)a.push([it.x,it.y]);return a})()');
    let t0=Date.now(),errs=0,stuck=0;
    for(let step=0;step<260;step++){
      const r=rnd();
      try{
        if(step%12===0){const p=pts[Math.floor(rnd()*pts.length)];E(`P.x=${p[0]+(rnd()-.5)*2};P.y=${p[1]+(rnd()-.5)*2};if(!canStand(P.x,P.y,.25,0,false)){P.x=${p[0]};P.y=${p[1]}}P.vx=P.vy=0;computeFlow()`);}
        if(r<.25)E(`switchTo(${Math.floor(rnd()*15)})`);
        else if(r<.35)E('startReload()');
        else if(r<.5)E(`mouseDown=${rnd()<.7}`);
        else if(r<.55)E('tryDash()');
        else if(r<.6)E('useKey()');
        else if(r<.62)E(`sawClick(${rnd()<.5?0:2})`);
        else if(r<.8)E(`keys.KeyW=${rnd()<.6};keys.KeyA=${rnd()<.3};keys.KeyD=${rnd()<.3};keys.KeyS=${rnd()<.1}`);
        else E(`P.a+=${(rnd()-.5)*3}`);
        E('P.hp=1e6;P.ammo=P.ammo.map(a=>Math.max(a,5))');
        if(step%5===0)frames(g.w,.15,30);else sim(g.w,.15,30);
        // инварианты
        const bad=E(`(()=>{const o=[];if(!isFinite(P.x)||!isFinite(P.y)||!isFinite(P.a))o.push('P NaN');
          const cx=Math.floor(P.x),cy=Math.floor(P.y);if(cx<0||cy<0||cx>=MW||cy>=MH||ct[cy*MW+cx]===1)o.push('player in wall '+P.x.toFixed(2)+','+P.y.toFixed(2));
          for(const e of enemies){if(!isFinite(e.x)||!isFinite(e.y)||!isFinite(e.hp))o.push('enemy NaN '+e.type);else if(!e.dead&&e.type!=='boss'&&ct[Math.floor(e.y)*MW+Math.floor(e.x)]===1)o.push('enemy in wall '+e.type+' '+e.x.toFixed(1)+','+e.y.toFixed(1));}
          for(let k=0;k<5;k++)if(!(P.ammo[k]>=0))o.push('ammo<0 '+k+' '+P.ammo[k]);
          if(state!=='play')o.push('state='+state);return o})()`);
        for(const b of bad){if(b.startsWith('enemy in wall')&&!global.__d){global.__d=1;console.log('DUMP',E(`(()=>{const e=enemies.find(e=>!e.dead&&ct[Math.floor(e.y)*MW+Math.floor(e.x)]===1);const cx=Math.floor(e.x),cy=Math.floor(e.y);let s=JSON.stringify({t:e.type,x:e.x,y:e.y,st:e.state,kx:e.kx,ky:e.ky,mm:LV.m[cy][cx]})+'\\n';for(let y=cy-3;y<=cy+3;y++){for(let x=cx-4;x<=cx+4;x++)s+=ct[y*MW+x]+(dgrid[y*MW+x]>=0?'d':' ');s+='\\n'}return s})()`));}issues.push(`L${lv}(${diff}) step${step}: ${b}`);if(b.startsWith('state='))E("state='play'");}
      }catch(e){errs++;issues.push(`L${lv}(${diff}) step${step} EXC: ${String(e.stack||e).split('\n').slice(0,4).join(' | ')}`);if(errs>5)break;}
    }
    if(g.log.errors.length)issues.push(`L${lv} jsdom errors: ${g.log.errors.slice(0,3).join(' || ')}`);
    console.log(`L${lv} ${diff}: ok (${Date.now()-t0} ms) kills=${E('stats.kills')}/${E('stats.totalK')} state=${E('state')}`);
  }catch(e){issues.push(`L${lv} FATAL: ${String(e.stack||e).split('\n').slice(0,4).join(' | ')}`);}
}
console.log(issues.filter(s=>s.includes('in wall')).slice(0,3));const uniq=[...new Set(issues.map(s=>s.replace(/step\d+/,'').replace(/-?\d+\.\d+/g,'#')))];
console.log('\nПроблем:',issues.length,'уникальных:',uniq.length);for(const u of uniq.slice(0,40))console.log(' -',u);
process.exit(0);
