const {load}=require('./h.cjs');const g=load();const E=g.E;
console.log('FL.length',E('FL.length'),'WT.length',E('WT.length'),'SKY?',E('typeof SKY'),'CRK',E('JSON.stringify(Object.keys(CRK))'));
console.log('WT holes',E('WT.map((t,i)=>t?null:i).filter(x=>x!==null).join()'),' FL holes',E('FL.map((t,i)=>t?null:i).filter(x=>x!==null).join()'));
for(let i=0;i<10;i++){E(`startGame(${i})`);
 const r=E(`(()=>{const o=[];const fl=new Set(),cl=new Set(),wt=new Set();for(let k=0;k<MW*MH;k++){if(ct[k]===0){fl.add(flA[k]);if(clA[k]!==255)cl.add(clA[k]);}else wt.add(wtex[k]);}
  for(const f of fl)if(!FL[f])o.push('floor '+f);for(const c of cl)if(!FL[c])o.push('ceil '+c);for(const w of wt)if(!WT[w])o.push('wall '+w);
  for(const k in teleAt){} for(const it of items){if(!IS[it.type])o.push('item sprite '+it.type);if(!ITEMDEF[it.type])o.push('item def '+it.type);if(ITH[it.type]===undefined)o.push('ITH '+it.type)}
  for(const e of enemies){const set=ES[e.skin||e.type];if(!set)o.push('enemy sprites '+e.type)}
  return o})()`);
 console.log('L'+i,r.length?r.join('; '):'ok');}
