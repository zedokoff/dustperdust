// Проверка данных уровней: связность, достижимость, телепорты, рычаги, ключи, волны.  node tools/validate-levels.mjs
import {LEVELS} from '../src/levels/index.js';import {WARN} from '../src/levels/util.js';
const DOORS='DYBKLZW',WALLS='#%TANCRIHEOGSXV';
const ITEMS='haisco234wytxmdezbkF',ENEM='rgfjMqu';
let bad=0;const P=(...a)=>{bad++;console.log('  ✘',...a)};
LEVELS.forEach((lv,idx)=>{
  const L=lv.build(),{w,h,m}=L;console.log(`\n== ${idx} ${lv.tag} ${L.nm} ${w}x${h}`);
  const at=(x,y)=>(x<0||y<0||x>=w||y>=h)?'#':m[y][x];
  const solid=c=>WALLS.includes(c)||c==='l'||c==='n'&&false;
  let start=null,exit=null,secExit=null;const cnt={};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=m[y][x];if(c==='p')start=[x,y];if(c==='X')exit=[x,y];if(c==='V')secExit=[x,y];cnt[c]=(cnt[c]||0)+1;
    if(c!=='.'&&!WALLS.includes(c)&&!DOORS.includes(c)&&!'plnpl'.includes(c)&&!ITEMS.includes(c)&&!ENEM.includes(c)&&c!==L.base)P('неизвестный символ',JSON.stringify(c),x,y);}
  for(const wmsg of WARN.filter(s=>s.startsWith(L.nm+':')))P(wmsg);
  if(!start){P('нет старта');return;} if(!exit&&lv.next!==undefined&&!secExit)P('нет выхода');
  // flood: passable = '.', items, enemies, p, doors (opt)
  const pass=(c,doors)=>c==='.'||c==='n'||(c==='l'&&!global.__noPylon)||ITEMS.includes(c)||ENEM.includes(c)||c==='p'||(doors&&(doors==='nosecret'?'DYBKL':DOORS).includes(c));
  const flood=(doors,teles)=>{const seen=new Uint8Array(w*h);const q=[start[1]*w+start[0]];seen[q[0]]=1;
    const tmap={};if(teles)for(const t of L.tele)tmap[t.y*w+t.x]=t.ty*w+t.tx;
    while(q.length){const c=q.pop(),x=c%w,y=(c/w)|0;
      const nb=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
      for(const [dx,dy] of nb){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const ni=ny*w+nx;if(seen[ni])continue;if(!pass(m[ny][nx],doors))continue;
        if(dx&&dy&&(!pass(m[y][nx],doors)||!pass(m[ny][x],doors)))continue;seen[ni]=1;q.push(ni);}
      if(tmap[c]!==undefined&&!seen[tmap[c]]){seen[tmap[c]]=1;q.push(tmap[c]);}}
    return seen;};
  const full=flood(true,true);const main=flood('nosecret',true);
  // пилоны неразрушимы: путь не должен зависеть от клетки, занятой пилоном
  global.__noPylon=true;const noP=flood(true,true);global.__noPylon=false;
  {const lost=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=m[y][x];if(c==='l')continue;if((ITEMS.includes(c)||ENEM.includes(c)||c==='X'||c==='V')&&full[y*w+x]&&!noP[y*w+x]&&c!=='X'&&c!=='V')lost.push(c+'@'+x+','+y);}
    if(lost.length)P('пилон перекрывает проход к:',lost.join(' '));
    if(exit&&![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>noP[(exit[1]+dy)*w+exit[0]+dx]))P('пилон перекрывает путь к выходу');}
  const adj=(p)=>p&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>full[(p[1]+dy)*w+p[0]+dx]);
  if(exit&&!adj(exit))P('выход недостижим даже с открытыми дверями',exit);
  if(exit&&![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>main[(exit[1]+dy)*w+exit[0]+dx]))P('выход недостижим БЕЗ секретов (основной путь оборван)',exit);
  if(secExit&&!adj(secExit))P('секретный выход недостижим',secExit);
  // сущности в недостижимых местах
  const unreach=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=m[y][x];if((ITEMS.includes(c)||ENEM.includes(c))&&!full[y*w+x])unreach.push(c+'@'+x+','+y);}
  if(unreach.length)P('недостижимые сущности:',unreach.join(' '));
  // телепорты
  for(const t of L.tele){if(at(t.tx,t.ty)==='#'||!pass(at(t.tx,t.ty),true)&&at(t.tx,t.ty)!=='.')P('цель телепорта в стене',t);
    if(!(L.fl[t.ty*w+t.tx]===11)&&L.tele.some(u=>u.x===t.tx&&u.y===t.ty))P('цель телепорта — другая площадка (цикл)',t);}
  // рычаги
  for(const s of L.switches){if(at(s.x,s.y)!=='S')P('рычаг не на клетке S',s);for(const d of s.doors||[])if(!DOORS.includes(at(d[0],d[1])))P('рычаг указывает на не-дверь',s.msg,d,at(d[0],d[1]));}
  let sCount=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y][x]==='S')sCount++;
  if(sCount!==L.switches.length)P('число S',sCount,'≠ switches',L.switches.length);
  for(const [ci,t] of (L.triggers||[]).entries()){
    for(const k of ['doors','lock','clearDoors'])for(const d of t[k]||[])if(!DOORS.includes(at(d[0],d[1])))P(`триггер ${ci}.${k}: не дверь`,d,at(d[0],d[1]));
    for(const wv of t.waves||[])for(const q of wv){if(!ENEM.includes(q[0]))P('волна: неизвестный враг',q);else if(WALLS.includes(at(q[1],q[2]))||DOORS.includes(at(q[1],q[2])))P(`волна ${ci}: спавн '${q[0]}' на (${q[1]},${q[2]}) в клетке '${at(q[1],q[2])}'`);}
    for(const dp of t.drops||[])if(at(dp[1],dp[2])!=='.')P('drop не в проходимой клетке',dp,at(dp[1],dp[2]));
  }
  // у каждой запертой двери L должен быть «открыватель»
  {const openers=new Set();const add=l=>{for(const d of l||[])openers.add(d[0]+','+d[1])};
   for(const sw of L.switches)add(sw.doors);for(const t of L.triggers||[]){add(t.doors);add(t.lock);add(t.clearDoors);}add(L.bossDoors);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y][x]==='L'&&!openers.has(x+','+y))P("дверь L без открывателя (рычаг/триггер/босс)",x,y);
   // триггер lock закрывает дверь — должна открываться при зачистке (lock) — см. waveUpdate
  }
  // ключи
  const need={Y:'y',B:'t',K:'x'};for(const [d,k] of Object.entries(need))if(cnt[d]&&!cnt[k])P(`есть дверь ${d}, но нет карты ${k}`);
  for(const [d,k] of Object.entries(need))if(cnt[k]&&!cnt[d])console.log(`  · (инфо) карта ${k} без двери ${d}`);
  if(L.extra&&L.extra.length)for(const e of L.extra){if(e.x!==undefined&&at(Math.floor(e.x),Math.floor(e.y))!=='.')P('extra в стене',JSON.stringify(e));}
  console.log('  символы:',Object.entries(cnt).filter(([c])=>ENEM.includes(c)||'XVSM'.includes(c)).map(([c,n])=>c+n).join(' '));
});
console.log(bad?`\nПроблем: ${bad}`:'\nВсё чисто');
