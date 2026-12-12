import fs from 'fs'; import zlib from 'zlib';
const src=fs.readFileSync('src/game.js','utf8');
const a=src.indexOf('/* ---------- шум и текстуры'),b=src.indexOf('// ---- небо ----');
const body='const TAU=Math.PI*2;'+src.slice(a,b)+'\nreturn {WT,FL};';
const {WT,FL}=new Function(body)();
const rows=[[15,16,17,18,19,20,21,6].map(i=>WT[i]),[31,32,35,36,46,47,49,51].map(i=>WT[i]),[9,10,11,12,13,14,15,16].map(i=>FL[i])];
const S=2,W=8*64*S,H=rows.length*64*S;const raw=Buffer.alloc((W*4+1)*H);
for(let r=0;r<rows.length;r++)for(let c=0;c<8;c++){const t=rows[r][c];if(!t)continue;
 for(let y=0;y<64*S;y++)for(let x=0;x<64*S;x++){const p=t[((y/S)|0)*64+((x/S)|0)];const o=((r*64*S+y)*(W*4+1))+1+(c*64*S+x)*4;raw[o]=p&255;raw[o+1]=(p>>8)&255;raw[o+2]=(p>>16)&255;raw[o+3]=255;}}
for(let y=0;y<H;y++)raw[y*(W*4+1)]=0;
function crc(buf){let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}let r=0xffffffff;for(const x of buf)r=t[(r^x)&255]^(r>>>8);return(r^0xffffffff)>>>0;}
function chunk(type,data){const l=Buffer.alloc(4);l.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type),data]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(W,0);ihdr.writeUInt32BE(H,4);ihdr[8]=8;ihdr[9]=6;
fs.writeFileSync('/tmp/tex.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
console.log('ok');
