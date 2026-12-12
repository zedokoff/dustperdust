import {LEVELS,Ctx} from './levels/index.js';
import makeArt,{proj as P3} from './weapons3d.js';
import {installWeaponSfx} from './weaponSfx.js';
let booted=false;
export default function boot(){
if(booted)return;booted=true;
const F3=88;
'use strict';
/* =====================================================================
   DUST CIRCUIT — браузерный шутер в духе классических 2.5D-стрелялок.
   Собственный raycasting на Canvas 2D. Ничего не загружается из сети.
   ===================================================================== */
const W=320,H=200,FOC=180,PLANE=(W/2)/FOC,TAU=Math.PI*2;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- шум и текстуры (процедурные, тайлятся 64x64) ---------- */
function hash(x,y,s){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,2147483629))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
function pn(x,y,px,py,s){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  const x0=((xi%px)+px)%px,x1=(x0+1)%px,y0=((yi%py)+py)%py,y1=(y0+1)%py;
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(x0,y0,s),b=hash(x1,y0,s),c=hash(x0,y1,s),d=hash(x1,y1,s);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function n2(x,y,sc,s){const p=64/sc;return pn(x/sc,y/sc,p,p,s);}
function c255(v){return v<0?0:v>255?255:v|0}
function pk(r,g,b){return(0xFF000000|(c255(b)<<16)|(c255(g)<<8)|c255(r))>>>0}
function mkTex(fn){const t=new Uint32Array(4096);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const c=fn(x,y);t[y*64+x]=pk(c[0],c[1],c[2]);}return t;}

const WT=[null],FL=[];
function concBase(x,y){
  const n=n2(x,y,4,3)*.5+n2(x,y,1,4)*.25+n2(x,y,16,5)*.5;const v=100+n*50;
  const sx=x&31,sy=y&31;let r=v,g=v*.97,b=v*.9;
  if(sx===0||sy===0){r*=.55;g*=.55;b*=.55}else if(sx===1||sy===1){r*=1.15;g*=1.15;b*=1.12}
  if((sx===4||sx===27)&&(sy===4||sy===27)){r=50;g=48;b=46}
  const st=n2(x,y,8,6);if(st>.62&&sy>8){const k=(st-.62)*2.2;r-=k*40;g-=k*50;b-=k*55;}
  return[r,g,b];
}
// 1 ржавая пластина
WT[1]=mkTex((x,y)=>{
  const n=n2(x,y,4,1)*.55+n2(x,y,2,2)*.3+n2(x,y,1,3)*.15;
  let r=150+(n-.5)*80,g=78+(n-.5)*44,b=42+(n-.5)*26;
  const stx=pn(x/2,y/16,32,4,4);if(stx>.6){const k=(stx-.6)*1.8;r*=1-k*.5;g*=1-k*.5;b*=1-k*.45;}
  const sx=x&31,sy=y&31;
  if(sx===0||sy===0){r*=.4;g*=.4;b*=.4}else if(sx===1||sy===1){r*=1.25;g*=1.2;b*=1.12}
  if((sx===4||sx===27)&&(sy===4||sy===27)){r=215;g=150;b=95}else if((sx===5||sx===28)&&(sy===5||sy===28)){r*=.5;g*=.5;b*=.5}
  if(y>=20&&y<=23&&x>=36&&n2(x,y,1,9)>.25){r=30+n*30;g=130+n*40;b=140+n*40}
  return[r,g,b];
});
// 2 песчаник
WT[2]=mkTex((x,y)=>{
  const row=y>>4,off=(row&1)?16:0,xx=(x+off)&63,bx=xx&31,by=y&15,id=(xx>>5)+row*2;
  const k=.82+hash(id,7,5)*.32;const n=n2(x,y,2,11)*.5+n2(x,y,1,12)*.5;
  let r=(206+(n-.5)*50)*k,g=(164+(n-.5)*44)*k,b=(106+(n-.5)*34)*k;
  if(bx<2||by<2){r=104+n*20;g=82+n*16;b=56+n*12}
  else if(bx===2||by===2){r*=1.12;g*=1.1;b*=1.05}
  else if(by===14||bx===30){r*=.85;g*=.85;b*=.85}
  if(n2(x,y,4,13)>.74&&n2(x,y,1,14)>.4){r*=.6;g*=.6;b*=.6}
  return[r,g,b];
});
// 3 бирюзовая техно-панель
WT[3]=mkTex((x,y)=>{
  const px=x&31,py=y&31,n=n2(x,y,2,15)*.5+n2(x,y,1,16)*.5;
  let r=20+n*22,g=76+n*34,b=88+n*34;
  if(px<2||py<2){r*=.4;g*=.4;b*=.4}else if(px===2||py===2){r=50;g=150;b=160}
  if(py>=13&&py<=17&&px>=5&&px<=26){if(py===13||py===17){r=20;g=110;b=115}else{r=110;g=250;b=235}}
  if(py>=21&&py<=28&&px>=6&&px<=25&&(py&1)===0){r=6;g=26;b=32}
  if((px===4||px===27)&&(py===4||py===27)){r=190;g=240;b=240}
  return[r,g,b];
});
// 4 предупреждающие полосы
WT[4]=mkTex((x,y)=>{
  const n=n2(x,y,2,17)*.5+n2(x,y,1,18)*.5;const d=(((x+y)>>3)&1);let r,g,b;
  if(d){r=238;g=188;b=24}else{r=34;g=30;b=28}
  r+=(n-.5)*30;g+=(n-.5)*30;b+=(n-.5)*14;
  if(y<3||y>60||x<3||x>60){r=76;g=70;b=66}
  if(n2(x,y,1,19)>.86){r*=.6;g*=.6;b*=.6}
  return[r,g,b];
});
// 5 скала каньона
WT[5]=mkTex((x,y)=>{
  const warp=n2(x,y,16,20)*2.5;const band=Math.sin((y*3/64+warp*.12)*TAU);
  const n=n2(x,y,8,21)*.5+n2(x,y,4,22)*.3+n2(x,y,1,23)*.2;const t=.5+.5*band;
  let r=138+t*52+(n-.5)*70,g=88+t*38+(n-.5)*44,b=52+t*20+(n-.5)*30;
  if(n2(x,y,2,24)>.72&&n2(x,y,8,25)>.5){r*=.55;g*=.55;b*=.55}
  return[r,g,b];
});
// 6 бетон
WT[6]=mkTex(concBase);
function swTex(on){return mkTex((x,y)=>{
  let c=concBase(x,y);
  if(x>=20&&x<=43&&y>=10&&y<=53){c=[40,44,50];if(x===20||y===10)c=[96,102,110];if(x===43||y===53)c=[18,20,24];}
  if(x>=30&&x<=33&&y>=18&&y<=44)c=[10,10,14];
  const ly=on?37:20;
  if(x>=28&&x<=35&&y>=ly&&y<=ly+7){c=on?[60,240,225]:[235,190,40];if(y===ly)c=[255,255,230];}
  const dx=x-32,dy=y-48;
  if(dx*dx+dy*dy<=10)c=on?[60,255,200]:[255,50,40];
  return c;});}
WT[7]=swTex(false);WT[8]=swTex(true);
// 9 выход
WT[9]=mkTex((x,y)=>{
  const n=n2(x,y,2,26)*.5;let r=18+n*20,g=64+n*30,b=74+n*30;
  if(x<3||x>60||y<3||y>60){r=60;g=150;b=160}
  if(x>=7&&x<=56&&y>=9&&y<=44){r=5;g=22;b=30;
    for(let i=0;i<3;i++){const cx=18+i*14,dy=Math.abs(y-27);if(dy<=13&&Math.abs(x-(cx-dy*.6))<2.6){r=70;g=255;b=240}}}
  if(y>=49&&y<=57&&x>=7&&x<=56){const d=((x+y)>>2)&1;if(d){r=238;g=188;b=24}else{r=30;g=28;b=26}}
  return[r,g,b];
});
function doorTex(band,lamp){return mkTex((x,y)=>{
  const n=n2(x,y,2,21)*.3+n2(x,y,1,22)*.2;const v=108+n*60;let r=v*.95,g=v,b=v*1.08;
  if(x===31||x===32){r=18;g=18;b=22}else if(x===30||x===33){r*=1.3;g*=1.3;b*=1.3}
  if(y<3||y>60){r*=.5;g*=.5;b*=.5}
  if(y===16||y===47){r*=.6;g*=.6;b*=.6}
  if(y>=4&&y<=9){const d=((x+y)>>2)&1;if(d){r=235;g=185;b=20}else{r=30;g=28;b=26}}
  if(band&&y>=24&&y<=39){const k=.75+n*.8;r=band[0]*k;g=band[1]*k;b=band[2]*k;if(y===24||y===39){r*=.55;g*=.55;b*=.55}}
  if(lamp){for(const lx of [14,50]){const dx=x-lx,dy=y-32;if(dx*dx+dy*dy<=7){r=lamp[0];g=lamp[1];b=lamp[2]}}}
  return[r,g,b];});}
WT[10]=doorTex(null,null);
WT[11]=doorTex([240,190,40],[255,230,120]);
WT[12]=doorTex([40,220,210],[140,255,250]);
WT[13]=doorTex([220,50,60],[255,120,120]);
WT[14]=mkTex((x,y)=>{
  const n=n2(x,y,2,41)*.3+n2(x,y,1,42)*.2;const v=70+n*50;let r=v*1.1,g=v*.8,b=v*.8;
  if(x===31||x===32){r=10;g=6;b=6}
  if(y<3||y>60){r*=.5;g*=.5;b*=.5}
  const d=((x+y)>>3)&1;if(y>=22&&y<=41&&d){r=180;g=26;b=30}else if(y>=22&&y<=41){r=24;g=14;b=14}
  const dx=x-31.5,dy=y-12;if(dx*dx+dy*dy<=9){r=255;g=70;b=50}
  return[r,g,b];
});
// ---- полы и потолки ----
FL[0]=mkTex((x,y)=>{const n=n2(x,y,8,30)*.4+n2(x,y,2,31)*.3+n2(x,y,1,32)*.3;let r=196+(n-.5)*60,g=156+(n-.5)*50,b=100+(n-.5)*40;
  const h=hash(x,y,34);if(h>.97){r*=.7;g*=.65;b*=.6}else if(h<.02){r*=1.15;g*=1.12;b*=1.1}return[r,g,b];});
FL[1]=mkTex((x,y)=>{const gx=x&7,gy=y&7,n=n2(x,y,2,35)*.4;let r,g,b;
  if(gx<2||gy<2){const v=108+n*40;r=v;g=v+4;b=v+12;if(gx===0||gy===0){r*=.7;g*=.7;b*=.7}}else{r=16;g=16;b=22+gx+gy}return[r,g,b];});
FL[2]=mkTex((x,y)=>{const c=concBase(x,y);return[c[0]*.95,c[1]*.93,c[2]*.88];});
FL[3]=mkTex((x,y)=>{const n=n2(x,y,4,36)*.55+n2(x,y,1,37)*.3;let r=110+(n-.5)*60,g=58+(n-.5)*34,b=34+(n-.5)*20;
  const sx=x&31,sy=y&31;if(sx===0||sy===0){r*=.4;g*=.4;b*=.4}if((sx===3||sx===28)&&(sy===3||sy===28)){r=190;g=130;b=80}return[r,g,b];});
FL[4]=mkTex((x,y)=>{const n=n2(x,y,2,38)*.5;let r=8+n*16,g=34+n*22,b=44+n*22;const sx=x&31,sy=y&31;
  if((sy===8||sy===24)&&sx>2&&sx<30){r=40;g=190;b=190}
  if((sx===16||sx===6)&&sy>8&&sy<24){r=30;g=150;b=160}
  if(Math.abs(sx-16)<=1&&Math.abs(sy-8)<=1){r=150;g=255;b=250}
  if(sx===0||sy===0){r=3;g=14;b=18}return[r,g,b];});
FL[5]=mkTex((x,y)=>{const n=n2(x,y,2,39)*.5+n2(x,y,1,40)*.5;let r=64+(n-.5)*40,g=60+(n-.5)*38,b=62+(n-.5)*34;
  if(y>=30&&y<=33&&(x&31)<20){r=226;g=176;b=34}if(n2(x,y,2,43)>.8&&n2(x,y,8,44)>.45){r*=.5;g*=.5;b*=.5}return[r,g,b];});
FL[6]=mkTex((x,y)=>{const n=n2(x,y,2,45)*.5+n2(x,y,1,46)*.3;let r=62+n*30,g=66+n*30,b=76+n*30;const sx=x&31,sy=y&31;
  if(sx===0||sy===0){r*=.4;g*=.4;b*=.4}else if(sx===1||sy===1){r*=1.2;g*=1.2;b*=1.2}if((sx===4||sx===27)&&(sy===4||sy===27)){r=140;g=146;b=156}return[r,g,b];});
FL[7]=mkTex((x,y)=>{const n=n2(x,y,2,47)*.4;let r=56+n*26,g=48+n*22,b=48+n*22;
  for(const y0 of [6,38]){if(y>=y0&&y<y0+12){const t=(y-y0)/11,v=.35+.65*Math.sin(t*Math.PI);r=130*v+n*20;g=90*v+n*14;b=66*v+n*10;if((x&15)===0){r*=.4;g*=.4;b*=.4}}}return[r,g,b];});
FL[8]=mkTex((x,y)=>{const n=n2(x,y,2,48)*.5;let r=44+n*22,g=48+n*22,b=58+n*22;const sx=x&31,sy=y&31;
  if(sx===0||sy===0){r*=.5;g*=.5;b*=.5}
  if(y>=26&&y<=37&&x>=6&&x<=57){if(y===26||y===37||x===6||x===57){r=60;g=140;b=140}else{r=210;g=255;b=248}}return[r,g,b];});
// ---- НОВЫЕ СТЕНЫ (15–21) и их «потрескавшиеся» версии (30+n) ----
// 15 секретный выход: фиолетовый портал
WT[15]=mkTex((x,y)=>{
  const n=n2(x,y,2,50)*.5;let r=30+n*20,g=14+n*12,b=56+n*28;
  if(x<3||x>60||y<3||y>60){r=150;g=70;b=230}
  const dx=x-32,dy=y-30,d=Math.sqrt(dx*dx+dy*dy);
  if(d<24){const a=Math.atan2(dy,dx)+d*.22,s=.5+.5*Math.sin(a*3);r=40+s*150;g=10+s*40;b=90+s*160;if(d<5){r=255;g=240;b=255}}
  if(d>=22&&d<25){r=230;g=140;b=255}
  if(y>=52&&y<=58){const k=((x+y)>>2)&1;if(k){r=200;g=90;b=255}else{r=24;g=12;b=40}}
  return[r,g,b];});
// 16 магма-базальт: тёмная порода с жилами лавы
WT[16]=mkTex((x,y)=>{
  const n=n2(x,y,8,51)*.5+n2(x,y,4,52)*.3+n2(x,y,1,53)*.2;
  let r=48+n*50,g=34+n*34,b=32+n*28;
  const v=Math.abs(n2(x,y,16,54)-.5),v2=Math.abs(n2(x,y,8,55)-.5);
  if(v<.035||v2<.025){r=255;g=120+n*90;b=24}
  else if(v<.07||v2<.05){r+=80;g+=26}
  if((y&31)<2){r*=.6;g*=.6;b*=.6}
  return[r,g,b];});
// 17 кристалл: фиолетовые грани
WT[17]=mkTex((x,y)=>{
  const n=n2(x,y,4,56)*.5+n2(x,y,2,57)*.5;
  const u=((x+y)%32+32)%32,v=((x-y)%32+32)%32,fct=Math.min(u,31-u,v,31-v);
  let r=60+n*60,g=30+n*30,b=130+n*90;
  const side=(((x+y)>>5)+((x-y+64)>>5))&1;if(side){r*=.72;g*=.72;b*=.88}
  if(fct<2){r=190;g=150;b=255}else if(fct<4){r+=30;g+=20;b+=40}
  if(n2(x,y,1,58)>.84){r=230;g=220;b=255}
  return[r,g,b];});
// 18 тёмная сталь с красными индикаторами (цитадель)
WT[18]=mkTex((x,y)=>{
  const n=n2(x,y,2,59)*.4+n2(x,y,1,60)*.3,v=40+n*40;let r=v*.95,g=v*.98,b=v*1.2;
  const px=x&31,py=y&31;
  if(px<2||py<2){r*=.4;g*=.4;b*=.45}else if(px===2||py===2){r*=1.5;g*=1.5;b*=1.7}
  if(px>=4&&px<=27){if(py>=13&&py<=15){r=255;g=40+n*30;b=36}else if(py===12||py===16){r*=.5;g*=.5;b*=.5}}
  if((px===4||px===27)&&(py===4||py===27)){r=150;g=150;b=170}
  return[r,g,b];});
// 19 старый кирпич руин
WT[19]=mkTex((x,y)=>{
  const row=y>>3,off=(row&1)?8:0,xx=(x+off)&63,bx=xx&15,by=y&7,id=(xx>>4)+row*4;
  const k=.78+hash(id,3,61)*.4,n=n2(x,y,2,62)*.5+n2(x,y,1,63)*.5;
  let r=(176+(n-.5)*50)*k,g=(130+(n-.5)*40)*k,b=(96+(n-.5)*34)*k;
  if(bx===0||by===0){r=70+n*14;g=54+n*10;b=40+n*8}else if(bx===1||by===1){r*=1.12;g*=1.1;b*=1.08}
  if(n2(x,y,8,64)>.7){r*=.65;g*=.68;b*=.7}
  return[r,g,b];});
// 20 реакторная панель со светящимся ядром
WT[20]=mkTex((x,y)=>{
  const n=n2(x,y,2,65)*.5+n2(x,y,1,66)*.3;let r=30+n*30,g=70+n*40,b=48+n*26;
  const px=x&31,py=y&31;
  if(px<2||py<2){r*=.35;g*=.35;b*=.35}else if(px===2||py===2){r+=40;g+=70;b+=40}
  const dx=px-15.5,dy=py-15.5,d=Math.sqrt(dx*dx+dy*dy);
  if(d<11&&d>9){r=70;g=255;b=140}
  if(d<5){const a=Math.atan2(dy,dx);if(Math.sin(a*3+.5)>.45||d<1.8){r=240;g=255;b=120}}
  return[r,g,b];});
// 21 золотое хранилище
WT[21]=mkTex((x,y)=>{
  const n=n2(x,y,2,67)*.4+n2(x,y,1,68)*.3;let r=210+(n-.5)*60,g=160+(n-.5)*50,b=40+(n-.5)*30;
  const px=x&31,py=y&31;
  if(px<2||py<2){r*=.45;g*=.4;b*=.3}else if(px===2||py===2){r=255;g=230;b=140}
  if(px>=8&&px<=23&&py>=8&&py<=23){const e=Math.min(px-8,23-px,py-8,23-py);if(e<1){r*=.55;g*=.5;b*=.4}else{r*=.88+e*.012;g*=.88+e*.012;b*=.8}}
  if((px===4||px===27)&&(py===4||py===27)){r=255;g=250;b=210}
  return[r,g,b];});
// трещины: общий рисунок поверх любой стены
const CRK={};
for(const bt of [1,2,3,4,5,6,16,17,18,19,20,21]){
  CRK[bt]=30+bt;const src=WT[bt];
  WT[30+bt]=mkTex((x,y)=>{
    const c=src[y*64+x];let r=c&255,g=(c>>8)&255,b=(c>>16)&255;
    const v=Math.abs(n2(x,y,8,72)-.5),u=Math.abs(n2(x,y,16,73)-.5);
    if(v<.017||u<.012){r=12;g=8;b=7}
    else if(v<.032||u<.024){r*=.5;g*=.5;b*=.5}
    else if(v<.045||u<.034){r+=28;g+=24;b+=20}
    if(n2(x,y,4,74)>.82&&v<.14){r*=.72;g*=.72;b*=.72}
    return[r,g,b];});
}
// ---- НОВЫЕ ПОЛЫ ----
FL[9]=mkTex((x,y)=>{const n=n2(x,y,8,80)*.5+n2(x,y,4,81)*.3+n2(x,y,2,82)*.2;const s=Math.sin((x/64+n*.6)*TAU*2)*.5+.5;
  let r=30+n*50+s*30,g=170+n*60+s*50,b=30+n*30;if(n2(x,y,2,83)>.76){r=190;g=255;b=120}return[r,g,b];});            // кислота
FL[10]=mkTex((x,y)=>{const n=n2(x,y,8,84)*.5+n2(x,y,4,85)*.3+n2(x,y,2,86)*.2,v=Math.abs(n2(x,y,16,87)-.5);
  let r=170+n*70,g=40+n*50,b=8;if(v<.06){r=255;g=210;b=60}else if(n>.62){r=255;g=120+n*60;b=20}
  if(n<.3){r=90+n*100;g=14;b=6}return[r,g,b];});                                                                      // лава
FL[11]=mkTex((x,y)=>{const dx=x-31.5,dy=y-31.5,d=Math.sqrt(dx*dx+dy*dy);let r=22+n2(x,y,2,88)*6,g=14,b=38;
  if(d<30&&d>27){r=170;g=90;b=255}else if(d<22&&d>20){r=90;g=200;b=255}else if(d<13){const a=Math.atan2(dy,dx),s=Math.sin(a*4+d*.3)*.5+.5;r=80+s*170;g=30+s*120;b=200+s*55}
  if(d<4){r=255;g=255;b=255}return[r,g,b];});                                                                         // телепорт
FL[12]=mkTex((x,y)=>{const n=n2(x,y,4,89)*.4,v=22+n*26;let r=v,g=v,b=v*1.2;const sx=x&31,sy=y&31;
  if(sx<2||sy<2){r=110;g=14;b=20}else if(sx===2||sy===2){r*=.4;g*=.4;b*=.4}
  if(sx>8&&sx<23&&sy>8&&sy<23&&((sx+sy)&7)===0){r=70;g=24;b=30}return[r,g,b];});                                       // чёрная плитка цитадели
FL[13]=mkTex((x,y)=>{const n=n2(x,y,4,90)*.5+n2(x,y,2,91)*.4;let r=44+n*40,g=26+n*26,b=96+n*70;
  if(((x+y)&31)<2){r+=50;g+=40;b+=80}if(hash(x,y,92)>.985){r=230;g=220;b=255}return[r,g,b];});                         // кристалл
FL[14]=mkTex((x,y)=>{const n=n2(x,y,2,93)*.4;let r=216+(n-.5)*40,g=168+(n-.5)*36,b=52+(n-.5)*20;const sx=x&31,sy=y&31;
  if(sx<2||sy<2){r=120;g=84;b=24}else if(((x>>5)+(y>>5))&1){r*=.88;g*=.86;b*=.8}
  if(sx>=14&&sx<=17&&sy>=14&&sy<=17){r=255;g=240;b=170}return[r,g,b];});                                               // золото
FL[15]=mkTex((x,y)=>{const sx=x&15,sy=y&15;let r,g,b;
  if(sx<3||sy<3){const v=70+n2(x,y,2,94)*30;r=v*.8;g=v;b=v*.9;if(sx===0||sy===0){r*=.6;g*=.6;b*=.6}}
  else{r=8;g=90+n2(x,y,4,95)*120;b=40;}return[r,g,b];});                                                              // решётка над реактором
FL[16]=mkTex((x,y)=>{const row=y>>4,off=(row&1)?16:0,xx=(x+off)&63,bx=xx&31,by=y&15,id=(xx>>5)+row*2;const k=.85+hash(id,9,96)*.3,n=n2(x,y,2,97)*.4;
  let r=(170+n*50)*k,g=(136+n*40)*k,b=(96+n*30)*k;if(bx<2||by<2){r=84;g=66;b=46}return[r,g,b];});                       // брусчатка
// ---- небо ----
const SKW=512,SKH=100,SKY=new Uint32Array(SKW*SKH);
(function(){
  for(let v=0;v<SKH;v++)for(let u=0;u<SKW;u++){
    const t=v/(SKH-1),tt=Math.pow(t,1.5);
    let r=22+(246-22)*tt,g=74+(166-74)*tt,b=118+(96-118)*tt;
    const cl=pn(u/32,v/10,16,10,31)*.6+pn(u/10,v/5,51,20,32)*.4;
    if(cl>.55){const k=Math.min(1,(cl-.55)*3.2)*(.35+t*.65);r+=(255-r)*k*.55;g+=(206-g)*k*.5;b+=(150-b)*k*.4;}
    const sdx=u-380,sdy=v-72,sd=Math.sqrt(sdx*sdx+sdy*sdy);
    if(sd<15){r=255;g=240;b=190}else if(sd<44){const k=(44-sd)/29*.4;r+=(255-r)*k;g+=(200-g)*k;b+=(120-b)*k;}
    let h1=5+pn(u/20,0,26,1,40)*10+(hash(Math.floor(u/18),0,41)>.9?24:0);
    let h2=4+pn(u/9,0,57,1,42)*9;
    if(v>SKH-1-h1){r=118;g=62;b=44}
    else if(v>SKH-1-h1-8-h2*.2&&pn(u/6,0,85,1,43)>.62){r=150;g=86;b=58}
    SKY[v*SKW+u]=pk(r,g,b);
  }
})();

/* ---------- спрайты (рисуются кодом, режимы: 0 — обычный, 1 — сложение, 2 — полупрозрачный) ---------- */
function mkSpr(w,h,fn,mode){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  fn(g,w,h);
  const id=g.getImageData(0,0,w,h);const d=id.data;
  if(!mode){for(let i=3;i<d.length;i+=4)d[i]=d[i]>100?255:0;g.putImageData(id,0,0);}
  return{w,h,c,d:new Uint32Array(id.data.buffer),mode:mode||0};
}
const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const PG=(g,c,p)=>{g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
const CI=(g,c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const EL=(g,c,x,y,rx,ry)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()};
const BX=(g,x,y,w,h,base,hi,lo)=>{R(g,base,x,y,w,h);R(g,hi,x,y,w,1);R(g,hi,x,y,1,h);R(g,lo,x,y+h-1,w,1);R(g,lo,x+w-1,y,1,h)};
function glowSpr(sz,stops,mode){return mkSpr(sz,sz,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);for(const s of stops)gr.addColorStop(s[0],s[1]);g.fillStyle=gr;g.fillRect(0,0,w,h);},mode||1);}

/* --- враги --- */
function saw(g,cx,cy,r){
  CI(g,'#d8dce0',cx,cy,r);CI(g,'#6a7078',cx,cy,r-2);CI(g,'#1c1c20',cx,cy,1.5);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;R(g,'#f4f4f4',Math.round(cx+Math.cos(a)*(r+1))-1,Math.round(cy+Math.sin(a)*(r+1))-1,2,2);}
}
function drawRunner(g,pose){
  const rust='#b8531f',rustL='#e8863a',rustD='#6e2d12',dk='#241a1a',steel='#9aa0a8',steelD='#565c66';
  const w=pose===0?-2:pose===1?2:0;
  R(g,dk,12+w,25,4,10);R(g,dk,24-w,25,4,10);
  R(g,steel,12+w,29,4,2);R(g,steel,24-w,29,4,2);
  R(g,dk,9+w,35,9,3);R(g,dk,22-w,35,9,3);R(g,steelD,9+w,35,9,1);R(g,steelD,22-w,35,9,1);
  PG(g,rust,[8,12,32,12,29,28,11,28]);
  R(g,rustL,9,12,22,2);R(g,rustD,11,26,18,2);R(g,'#8f3d17',9,14,2,12);
  R(g,dk,15,17,10,6);R(g,rust,16,18,8,1);R(g,rust,16,20,8,1);R(g,rust,16,22,8,1);
  BX(g,14,3,12,9,'#3a3030','#6a5a52','#1a1414');
  R(g,pose===2?'#ffe14a':'#ff3322',16,6,8,3);R(g,'#fff2a0',19,7,2,1);
  if(pose===2){R(g,steelD,5,10,4,10);R(g,steelD,31,10,4,10);saw(g,6,8,6);saw(g,34,8,6);}
  else{R(g,steelD,4,14,4,10);R(g,steelD,32,14,4,10);saw(g,6,26+(pose?1:0),5);saw(g,34,26+(pose?0:1),5);}
}
function drawGunner(g,pose){
  const sand='#c9a468',sandL='#ead08a',sandD='#7d6238',dk='#25222b',teal='#38e8dc',tealD='#137a80',steel='#8a929c';
  const w=pose===0?-2:pose===1?2:0;
  R(g,sandD,13,35,6,15);R(g,sand,14,35,2,15);R(g,sandD,22,35,6,15);R(g,sand,23,35,2,15);
  R(g,steel,13,41,6,2);R(g,steel,22,41,6,2);
  R(g,dk,12+w,50,8,4);R(g,dk,21-w,50,8,4);
  BX(g,12,30,16,6,sandD,sand,dk);
  BX(g,9,14,22,17,sand,sandL,sandD);
  R(g,dk,16,17,8,10);R(g,tealD,17,18,6,8);R(g,teal,18,19,4,2);R(g,teal,18,22,4,2);
  BX(g,4,11,9,8,'#a8501f','#e08a45','#5a260e');BX(g,27,11,9,8,'#a8501f','#e08a45','#5a260e');
  BX(g,14,2,12,10,steel,'#c4cad2','#464b55');R(g,dk,15,5,10,4);R(g,teal,16,6,8,2);R(g,'#ffffff',17,6,2,1);
  R(g,dk,25,0,2,3);R(g,'#ff3322',25,0,2,1);
  R(g,sandD,5,19,4,13);R(g,dk,5,31,4,4);
  if(pose===2){
    R(g,sandD,31,17,4,8);BX(g,26,17,12,10,dk,'#5a5a66','#0e0e12');
    CI(g,'#ff9a20',32,22,5);CI(g,'#ffe070',32,22,3.5);CI(g,'#ffffff',32,22,1.5);
    R(g,'#ffe070',30,12,4,3);R(g,'#ffe070',37,20,3,4);
  }else{
    R(g,sandD,31,19,4,10);BX(g,27,24,11,9,dk,'#5a5a66','#0e0e12');CI(g,'#111',32,28,2.5);R(g,'#c9a030',30,26,5,1);
  }
}
function drawDrone(g,pose){
  const dk='#2a2e3a',st='#6e7890',stL='#aab4cc';
  if(pose!==1){R(g,'#9aa2b4',3,7,34,2);R(g,'#d8def0',8,7,24,1);}else{R(g,'#9aa2b4',9,7,22,2);R(g,'#d8def0',12,7,16,1);}
  R(g,dk,19,9,2,5);
  R(g,dk,10,22,4,3);R(g,dk,26,22,4,3);
  BX(g,3,18,8,10,st,stL,dk);BX(g,29,18,8,10,st,stL,dk);
  R(g,'#32f0e0',5,28,4,3);R(g,'#32f0e0',31,28,4,3);R(g,'#c8fffb',6,28,2,1);R(g,'#c8fffb',32,28,2,1);
  CI(g,dk,20,22,11);CI(g,st,20,22,10);CI(g,stL,16,17,3.5);CI(g,dk,20,22,6.5);
  CI(g,pose===2?'#fff2a0':'#ff3a30',20,22,5);CI(g,'#ffe14a',20,22,pose===2?3.6:2.2);
  R(g,dk,15,32,2,5);R(g,dk,23,32,2,5);R(g,st,14,36,4,1);R(g,st,22,36,4,1);
}
function drawHeavy(g,pose){
  const red='#b23a24',redL='#e56a42',redD='#5e1a10',dk='#221a1c',yel='#f0b81c',steel='#8b929b',steelD='#4b515b';
  const w=pose===0?-2:pose===1?2:0;
  BX(g,12,42,12,15,steelD,steel,dk);BX(g,32,42,12,15,steelD,steel,dk);
  BX(g,10+w,57,16,6,dk,'#555a64',dk);BX(g,30-w,57,16,6,dk,'#555a64',dk);
  BX(g,14,38,28,7,redD,red,dk);
  BX(g,8,16,40,24,red,redL,redD);
  R(g,dk,16,32,24,6);for(let i=0;i<6;i++)PG(g,yel,[16+i*4,38,19+i*4,32,21+i*4,32,18+i*4,38]);
  BX(g,22,20,12,9,dk,'#3a3236','#100c0e');R(g,'#ff8a1a',24,22,8,2);R(g,'#ffd060',24,25,8,2);
  BX(g,21,5,14,12,steelD,steel,dk);R(g,dk,23,9,10,4);R(g,pose===2?'#ffffff':yel,25,10,6,2);
  BX(g,0,12,13,14,red,redL,redD);BX(g,43,12,13,14,red,redL,redD);R(g,yel,2,14,9,2);R(g,yel,45,14,9,2);
  BX(g,1,28,11,14,steelD,steel,dk);
  BX(g,42,26,14,16,dk,'#555a64','#0a0a0a');CI(g,'#0b0b0b',49,34,5);CI(g,pose===2?'#ffd060':'#e8601a',49,34,pose===2?4.5:2.5);if(pose===2)CI(g,'#fff4c0',49,34,2);
}
function drawBoss(g,pose){
  const navy='#232a50',navyL='#3c4a86',navyD='#10142a',teal='#38f0e0',yel='#ffd23a',red='#ff3a46';
  const fl=pose===1?8:4;
  for(const fx of [30,48,66]){PG(g,'#1fb7c8',[fx-5,74,fx+5,74,fx,76+fl+6]);PG(g,'#e8ffff',[fx-2,74,fx+2,74,fx,74+fl]);}
  const ay=pose===2?26:30;
  BX(g,2,ay,20,38,navy,navyL,navyD);BX(g,74,ay,20,38,navy,navyL,navyD);
  R(g,yel,4,ay+4,16,3);R(g,yel,4,ay+10,16,3);R(g,yel,76,ay+4,16,3);R(g,yel,76,ay+10,16,3);
  CI(g,'#05060c',12,ay+31,6);CI(g,'#05060c',84,ay+31,6);
  CI(g,pose===2?'#ffffff':teal,12,ay+31,pose===2?5:3);CI(g,pose===2?'#ffffff':teal,84,ay+31,pose===2?5:3);
  PG(g,navyD,[28,20,68,20,80,48,68,76,28,76,16,48]);
  PG(g,navy,[31,23,65,23,76,48,65,73,31,73,20,48]);
  PG(g,navyL,[31,23,65,23,62,28,34,28]);
  R(g,'#14182e',34,62,28,10);for(let i=0;i<6;i++)PG(g,yel,[34+i*4,72,37+i*4,62,39+i*4,62,36+i*4,72]);
  CI(g,teal,48,46,15);CI(g,'#0a0c1a',48,46,13);CI(g,red,48,46,10.5);CI(g,yel,48,46,pose===2?9.5:6);CI(g,'#ffffff',48,46,pose===2?6.5:2.5);
  R(g,teal,24,34,3,10);R(g,teal,69,34,3,10);
  EL(g,navyD,48,14,23,9.5);EL(g,'#6d7cb8',48,13,21,7.5);EL(g,navy,48,15,16,5);CI(g,pose===2?'#ffffff':red,48,13,4);
  g.strokeStyle=yel;g.lineWidth=2;
  for(const a of [[30,10,24,1],[39,6,36,1],[57,6,60,1],[66,10,72,1]]){g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.stroke();}
  R(g,red,47,0,2,4);
}
function deathFrames(b){
  const w=b.w,h=b.h,out=[];
  out.push(mkSpr(w,h,g=>{g.translate(w/2,h);g.rotate(.22);g.drawImage(b.c,-w/2,-h+1);g.setTransform(1,0,0,1,0,0);
    CI(g,'#ffe070',w*.4,h*.35,3);CI(g,'#ffffff',w*.4,h*.35,1.5);CI(g,'#ff7a1a',w*.66,h*.5,2.5);}));
  out.push(mkSpr(w,h,g=>{g.translate(w/2,h);g.rotate(.55);g.scale(1,.72);g.drawImage(b.c,-w/2,-h*.92);g.setTransform(1,0,0,1,0,0);
    g.globalCompositeOperation='source-atop';g.fillStyle='rgba(20,10,5,.38)';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
    CI(g,'#ff9a2a',w*.5,h*.62,3);CI(g,'#ffe070',w*.5,h*.62,1.5);}));
  out.push(mkSpr(w,h,g=>{g.drawImage(b.c,0,0,w,h,0,h*.68,w,h*.32);
    g.globalCompositeOperation='source-atop';g.fillStyle='rgba(15,8,4,.5)';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
    const cols=['#5a3a2a','#3a3a40','#8a8f98','#b8531f','#26262c'];
    for(let k=0;k<16;k++){R(g,cols[k%5],Math.floor(w*.08+hash(k,1,77)*w*.84),Math.floor(h*.78+hash(k,2,77)*h*.2),2+Math.floor(hash(k,3,77)*3),1+Math.floor(hash(k,4,77)*2));}
    R(g,'#ff8a1a',Math.floor(w*.4),Math.floor(h*.72),2,2);R(g,'#ffe070',Math.floor(w*.4),Math.floor(h*.72),1,1);R(g,'#ff5a1a',Math.floor(w*.62),Math.floor(h*.75),2,1);}));
  return out;
}
function drawSniper(g,pose){
  const ol='#6a7d58',olL='#98ad82',olD='#2a3322',dk='#1c1f1a',red='#ff3322',steel='#8a929c';
  const w=pose===0?-2:pose===1?2:0;
  R(g,olD,13,35,6,15);R(g,ol,14,35,2,15);R(g,olD,22,35,6,15);R(g,ol,23,35,2,15);
  R(g,steel,13,41,6,2);R(g,steel,22,41,6,2);R(g,dk,12+w,50,8,4);R(g,dk,21-w,50,8,4);
  BX(g,12,30,16,6,olD,ol,dk);BX(g,10,14,20,17,ol,olL,olD);
  R(g,dk,17,17,6,9);R(g,'#5a1a14',18,18,4,7);R(g,red,19,20,2,2);
  BX(g,5,14,6,8,ol,olL,olD);R(g,olD,5,22,4,10);R(g,dk,5,31,4,4);
  BX(g,13,1,14,12,'#3a4034','#6a7260','#161814');R(g,dk,14,4,12,6);
  R(g,pose===2?'#ffffff':red,15,5,4,4);R(g,pose===2?'#ff8a7a':'#8a1a14',16,6,2,2);R(g,dk,24,0,2,3);
  // длинная винтовка с прицелом
  R(g,dk,20,20,19,4);R(g,steel,22,20,17,1);R(g,dk,36,18,4,8);R(g,'#5a5a66',20,24,8,3);
  R(g,dk,23,15,10,4);R(g,pose===2?'#ff8a7a':'#c02a22',33,16,2,2);R(g,steel,24,15,8,1);
  if(pose===2){R(g,'#ff3322',39,21,1,1);R(g,'#ff9a8a',38,21,1,1);}
}
function drawCommander(g,pose){
  const bl='#2a2f4a',blL='#6a7ac0',blD='#12142a',mag='#ff4adf',yel='#ffd23a',cy='#32f0e0',dk='#0a0c18';
  R(g,blD,19,6,2,9);CI(g,pose===2?'#ffffff':mag,20,4,pose===2?4:2.6);if(pose===2){CI(g,mag,20,4,5.5);CI(g,'#ffffff',20,4,3);}
  PG(g,blL,[9,14,31,14,36,18,4,18]);R(g,blD,9,18,22,1);
  EL(g,blD,20,28,17,10);EL(g,bl,20,27,16,9);EL(g,blL,20,24,12,3.5);
  R(g,dk,8,26,24,6);R(g,pose===2?yel:cy,10,27,20,3);R(g,'#ffffff',12,27,4,1);
  for(let i=0;i<4;i++)PG(g,yel,[8+i*6,36,11+i*6,36,13+i*6,39,10+i*6,39]);
  R(g,yel,4,29,3,2);R(g,yel,33,29,3,2);
  R(g,blD,13,37,5,3);R(g,blD,22,37,5,3);R(g,cy,14,40,3,3);R(g,cy,23,40,3,3);
}
function mkEnemySet(w,h,fn){const f=[0,1,2].map(p=>mkSpr(w,h,g=>fn(g,p)));return{w:[f[0],f[1]],a:f[2],d:deathFrames(f[0])};}
const ES={
  runner:mkEnemySet(40,40,drawRunner),
  gunner:mkEnemySet(40,56,drawGunner),
  drone:mkEnemySet(40,40,drawDrone),
  heavy:mkEnemySet(56,64,drawHeavy),
  boss:mkEnemySet(96,88,drawBoss),
  sniper:mkEnemySet(40,56,drawSniper),
  commander:mkEnemySet(40,44,drawCommander)
};
// значки над головой врага: «?» — подозревает/ищет, «!» — заметил игрока
const IC={
  q:mkSpr(8,12,g=>{R(g,'#000',1,0,6,2);R(g,'#ffd23a',2,1,4,1);R(g,'#ffd23a',5,2,2,3);R(g,'#ffd23a',3,5,3,2);R(g,'#ffd23a',3,7,2,2);R(g,'#ffd23a',3,10,2,2);R(g,'#000',2,9,4,1);}),
  ex:mkSpr(8,12,g=>{R(g,'#000',2,0,4,9);R(g,'#ff3a2a',3,1,2,7);R(g,'#000',2,10,4,2);R(g,'#ff3a2a',3,10,2,2);})
};

/* --- предметы и декор --- */
const IS={};
IS.med=mkSpr(20,18,g=>{BX(g,1,3,18,14,'#e8e8e8','#ffffff','#9a9a9a');R(g,'#d02a2a',8,5,4,10);R(g,'#d02a2a',5,8,10,4);BX(g,6,0,8,4,'#3a3a3a','#666','#111');R(g,'#2a2a2a',1,15,18,3);});
IS.armor=mkSpr(20,22,g=>{PG(g,'#0b6f78',[1,1,19,1,19,13,10,21,1,13]);PG(g,'#1ad0c8',[3,3,17,3,17,12,10,18,3,12]);PG(g,'#8ffff5',[3,3,10,3,10,18,3,12]);R(g,'#ffd23a',9,5,2,9);R(g,'#ffd23a',6,8,8,2);});
IS.ammo0=mkSpr(18,13,g=>{BX(g,0,4,18,9,'#d8b030','#ffe27a','#7a5a10');for(let i=0;i<4;i++){R(g,'#e8e0c0',2+i*4,0,3,5);R(g,'#a05a20',2+i*4,0,3,1);}R(g,'#222',3,8,12,1);});
IS.ammo1=mkSpr(20,14,g=>{for(let i=0;i<3;i++){R(g,'#c83a2a',1+i*6,0,5,10);R(g,'#ff8a70',2+i*6,1,1,8);R(g,'#e8a030',1+i*6,10,5,4);}});
IS.ammo2=mkSpr(14,18,g=>{BX(g,1,3,12,15,'#2a3a46','#5a7a8a','#10181e');R(g,'#32f0e0',3,6,8,9);R(g,'#bffff8',4,7,2,7);R(g,'#aab',4,0,6,3);});
IS.ammo3=mkSpr(24,12,g=>{BX(g,3,3,16,6,'#7a8a44','#aab868','#343e1c');PG(g,'#d8452a',[19,3,24,6,19,9]);PG(g,'#444',[3,0,8,3,3,3]);PG(g,'#444',[3,12,8,9,3,9]);R(g,'#f0b81c',9,3,2,6);});
IS.wp1=mkSpr(32,12,g=>{R(g,'#6e7682',0,2,22,3);R(g,'#c4ccd8',0,2,22,1);R(g,'#2c3038',0,4,22,1);BX(g,8,5,11,4,'#8a4a24','#c9783c','#4a220e');BX(g,12,1,10,5,'#4a525e','#8a94a2','#20242c');PG(g,'#8a4a24',[20,3,32,6,30,11,20,8]);});
IS.wp2=mkSpr(30,14,g=>{BX(g,2,3,22,8,'#c9a468','#ead08a','#7d6238');R(g,'#32f0e0',7,5,10,4);R(g,'#bffff8',8,5,3,1);R(g,'#566474',24,5,6,4);R(g,'#2a2f3a',8,10,6,4);});
IS.wp3=mkSpr(32,14,g=>{BX(g,1,2,28,9,'#5d6b3a','#9aaa66','#27301a');R(g,'#f0b81c',6,2,3,9);R(g,'#f0b81c',17,2,3,9);EL(g,'#0a0a0a',29,6,2,4);R(g,'#2a2f3a',10,11,6,3);});
IS.wp5=mkSpr(32,16,g=>{BX(g,2,6,26,4,'#6a4a2a','#a07a4a','#2a1a0a');BX(g,18,0,12,14,'#6e7682','#cfd8e4','#2c3038');R(g,'#ffd23a',20,2,8,2);R(g,'#ffd23a',20,9,8,2);R(g,'#32f0e0',14,5,3,6);});
function keySpr(c,l,d){return mkSpr(14,20,g=>{BX(g,1,1,12,18,c,l,d);R(g,'#222',4,3,6,5);R(g,'#d8b030',5,4,4,3);R(g,'#ffffff',3,12,8,2);R(g,'#222',3,15,8,1);});}
IS.keyY=keySpr('#ffd23a','#fff0a0','#8a6a10');IS.keyT=keySpr('#32e0d0','#b0fff8','#0a6a64');IS.keyR=keySpr('#ff3a46','#ffa0a8','#7a0a14');
IS.barrel=mkSpr(22,28,g=>{
  EL(g,'#4a2210',11,25,10,3);R(g,'#8a3c18',1,5,20,20);R(g,'#c0602a',2,5,3,20);R(g,'#5a260e',17,5,4,20);
  R(g,'#3a1a0c',1,9,20,2);R(g,'#3a1a0c',1,20,20,2);EL(g,'#6a3014',11,5,10,3.5);EL(g,'#a85a2a',11,5,8,2.4);R(g,'#222',9,4,4,2);
  R(g,'#f0b81c',6,12,10,7);R(g,'#1a1a1a',10,13,2,3);R(g,'#1a1a1a',10,17,2,1);});
IS.pylon=mkSpr(16,44,g=>{
  R(g,'#262a34',1,40,14,4);BX(g,3,7,10,34,'#3a4252','#7a86a0','#161a22');
  R(g,'#32f0e0',6,12,4,3);R(g,'#32f0e0',6,20,4,3);R(g,'#32f0e0',6,28,4,3);R(g,'#c8fffb',7,12,1,3);R(g,'#c8fffb',7,20,1,3);R(g,'#c8fffb',7,28,1,3);
  CI(g,'#18a8a0',8,5,5);CI(g,'#8ffff5',8,5,3.4);CI(g,'#ffffff',8,5,1.5);});
const ITH={med:.28,armor:.34,ammo0:.2,ammo1:.22,ammo2:.28,ammo3:.22,wp1:.24,wp2:.26,wp3:.28,wp5:.3,keyY:.36,keyT:.36,keyR:.36,barrel:.55,pylon:.92};

/* --- снаряды и эффекты --- */
const SP={
  bolt:glowSpr(16,[[0,'rgba(255,255,255,1)'],[.3,'rgba(255,230,80,1)'],[.7,'rgba(255,140,20,.5)'],[1,'rgba(255,100,0,0)']]),
  plasma:glowSpr(20,[[0,'rgba(255,255,255,1)'],[.3,'rgba(255,150,170,1)'],[.65,'rgba(255,30,60,.65)'],[1,'rgba(255,0,40,0)']]),
  erocket:glowSpr(20,[[0,'rgba(255,255,230,1)'],[.3,'rgba(255,190,60,1)'],[.7,'rgba(255,70,10,.6)'],[1,'rgba(255,40,0,0)']]),
  prock:glowSpr(16,[[0,'rgba(255,255,255,1)'],[.3,'rgba(255,210,90,1)'],[.7,'rgba(255,90,20,.5)'],[1,'rgba(255,60,0,0)']]),
  snipe:glowSpr(18,[[0,'rgba(255,255,255,1)'],[.25,'rgba(255,230,230,1)'],[.6,'rgba(255,60,50,.7)'],[1,'rgba(255,0,0,0)']]),
  pulse:glowSpr(16,[[0,'rgba(255,255,255,1)'],[.3,'rgba(255,120,240,1)'],[.7,'rgba(230,40,200,.55)'],[1,'rgba(200,0,160,0)']])
};
const BOOM=[];
for(let i=0;i<6;i++){const t=i/5;BOOM.push(mkSpr(64,64,(g,w,h)=>{
  const r=15+t*17,a=1-t*.78,gr=g.createRadialGradient(32,32,0,32,32,r);
  gr.addColorStop(0,'rgba(255,255,230,'+a+')');gr.addColorStop(.35,'rgba(255,200,60,'+a+')');gr.addColorStop(.7,'rgba(230,80,20,'+(a*.8)+')');gr.addColorStop(1,'rgba(120,20,0,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  for(let k=0;k<7;k++){const ang=k*.9+i,rr=r*.55;g.fillStyle='rgba(255,'+(120+((k*37)%90))+',30,'+(a*.6)+')';g.beginPath();g.arc(32+Math.cos(ang)*rr,32+Math.sin(ang)*rr*.8,r*.32,0,TAU);g.fill();}
},1));}
function sparkSet(c0,c1){const a=[];for(let i=0;i<3;i++)a.push(mkSpr(14,14,(g,w,h)=>{const r=3+i*2,gr=g.createRadialGradient(7,7,0,7,7,r+2);gr.addColorStop(0,'rgba(255,255,255,'+(1-i*.25)+')');gr.addColorStop(.5,c0);gr.addColorStop(1,c1);g.fillStyle=gr;g.fillRect(0,0,14,14);
  g.fillStyle='rgba(255,255,255,.8)';g.fillRect(7-r-1,7,(r+1)*2,1);g.fillRect(7,7-r-1,1,(r+1)*2);},1));return a;}
const SPARK=sparkSet('rgba(255,210,60,.8)','rgba(255,120,0,0)');
const SPARKT=sparkSet('rgba(50,240,225,.8)','rgba(0,160,170,0)');
const PUFF=[0,1,2].map(i=>mkSpr(16,16,(g,w,h)=>{const r=3+i*2.2,gr=g.createRadialGradient(8,8,0,8,8,r+1);gr.addColorStop(0,'rgba(200,170,130,'+(.85-i*.22)+')');gr.addColorStop(1,'rgba(150,120,90,0)');g.fillStyle=gr;g.fillRect(0,0,16,16);},2));
const SMOKE=[0,1,2].map(i=>mkSpr(24,24,(g,w,h)=>{const r=5+i*3,gr=g.createRadialGradient(12,12,0,12,12,r+2);gr.addColorStop(0,'rgba(60,50,46,'+(.7-i*.2)+')');gr.addColorStop(1,'rgba(40,34,30,0)');g.fillStyle=gr;g.fillRect(0,0,24,24);},2));

/* --- оружие от первого лица: раздельные детали (пиксель-арт, кадр 112x96) ---
   Каждое оружие собрано из слоёв (корпус, затвор/цевьё, магазин-ячейка, руки), которые двигаются отдельно.
   Нижние ~30 строк кадра перекрыты панелью HUD, поэтому всё важное (ствол, затвор, ячейка) живёт в верхних ~65 строках. */
const OL='#0a0d12';
const PGO=(g,c,p)=>{g.lineJoin='miter';g.strokeStyle=OL;g.lineWidth=2;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.stroke();PG(g,c,p);};
const OB=(g,x,y,w,h,b,hi,lo)=>{R(g,OL,x-1,y-1,w+2,h+2);BX(g,x,y,w,h,b,hi,lo);};
const C={s0:'#2c3038',s1:'#4a525e',s2:'#6e7682',s3:'#9aa4b2',s4:'#cfd8e4',t0:'#0e5a5e',t1:'#18a8a0',t2:'#32f0e0',t3:'#bffff8',
  y0:'#a07a10',y1:'#ffd23a',y2:'#fff2a0',d0:'#7d6238',d1:'#c9a468',d2:'#ead08a',g0:'#0c0d10',g1:'#1d1e24',g2:'#3a3c46',g3:'#565966',sl0:'#7a4424',sl1:'#a9693c'};
const part=(fn,w)=>mkSpr(w||112,96,fn);

/* правая рука с рукавом (общая для пистолета, винтовки, дробовика) */
function artHandR(g){
  PGO(g,C.sl0,[56,96,112,96,112,78,94,62,76,66]);PG(g,C.sl1,[62,96,100,96,100,80,92,68,80,72]);R(g,C.t2,92,82,3,14);
  PGO(g,C.g1,[28,66,50,56,70,58,80,70,80,96,20,96]);PG(g,C.g2,[30,68,48,60,52,60,46,96,24,96]);
  R(g,C.g0,26,76,52,1);R(g,C.g0,26,82,52,1);R(g,C.g0,26,88,52,1);
  PGO(g,C.g2,[26,62,40,56,48,60,40,70,28,72]);R(g,C.g3,30,62,10,1);
}
/* левая рука сбоку: держит ячейку (cr — правый край предмета, y0 — верх перчатки) */
function artSideHand(g,cr,y0){
  R(g,OL,cr+24,y0+3,70,26);R(g,C.sl0,cr+25,y0+4,68,24);R(g,C.sl1,cr+25,y0+4,68,3);R(g,C.t2,cr+44,y0+9,3,14);R(g,C.t3,cr+44,y0+9,1,14);
  PGO(g,C.g1,[cr+28,y0,cr+4,y0+1,cr-1,y0+6,cr,y0+14,cr+2,y0+24,cr+10,y0+28,cr+28,y0+29]);
  PG(g,C.g2,[cr+26,y0+2,cr+5,y0+3,cr+2,y0+7,cr+4,y0+9,cr+26,y0+9]);
  R(g,C.g0,cr+3,y0+11,17,1);R(g,C.g0,cr+3,y0+17,17,1);R(g,C.g0,cr+4,y0+23,15,1);R(g,C.g0,cr+24,y0+5,1,22);
}

/* ===== ПУЛЬС-ПИСТОЛЕТ ===== */
function pstFrame(g){
  PGO(g,C.d1,[40,38,72,38,78,66,34,66]);PG(g,C.d2,[41,39,47,39,43,66,36,66]);PG(g,C.d0,[67,39,72,39,78,66,71,66]);
  R(g,OL,47,39,18,21);R(g,'#10181e',48,40,16,19);
  R(g,C.t1,42,62,28,2);R(g,C.t3,42,62,28,1);R(g,C.d0,41,42,2,2);R(g,C.d0,69,42,2,2);
}
function pstCell(g){
  OB(g,49,37,14,22,'#2a3a46','#5a7a8a','#10181e');R(g,C.y1,49,37,14,3);R(g,C.y0,49,39,14,1);R(g,C.y2,50,37,5,1);R(g,'#0a2a30',52,42,8,14);
}
function pstSlide(g){
  const tx=y=>[50-(y-5)*4/25,62+(y-5)*4/25];
  PGO(g,C.s2,[50,5,62,5,66,30,46,30]);PG(g,C.s4,[51,5,53,5,50,30,47,30]);PG(g,C.s0,[60,5,62,5,66,30,64,30]);R(g,C.s1,55,8,2,20);
  for(const y of [11,17,23]){const l=Math.round(tx(y)[0]),r=Math.round(tx(y)[1]);R(g,C.y1,l+1,y,r-l-2,3);R(g,C.y0,l+1,y+2,r-l-2,1);R(g,C.y2,l+1,y,2,1);}
  OB(g,50,2,12,5,C.s1,C.s3,C.s0);R(g,'#06060a',53,3,6,3);R(g,C.t2,53,6,6,1);
  R(g,OL,55,0,2,3);R(g,C.t2,55,0,2,1);
  OB(g,45,30,22,6,C.s1,C.s3,C.s0);for(let x=47;x<65;x+=3)R(g,OL,x,31,1,4);
  R(g,OL,47,27,4,3);R(g,OL,61,27,4,3);R(g,'#fff',48,27,2,1);R(g,'#fff',62,27,2,1);
}
/* ===== ЭНЕРГО-ВИНТОВКА ===== */
function rifBody(g){
  PGO(g,C.d1,[36,34,76,34,84,62,28,62]);PG(g,C.d2,[38,35,46,35,38,62,30,62]);PG(g,C.d0,[68,35,76,35,84,62,76,62]);
  R(g,OL,43,35,26,25);R(g,'#0b1418',44,36,24,23);
  EL(g,OL,56,31,9,5);EL(g,C.s1,56,31,8,4);EL(g,C.s0,56,31,5,3);EL(g,C.t1,56,31,3.5,2.2);R(g,C.t3,54,30,2,1);
}
function rifBarrel(g){
  OB(g,48,0,16,30,'#37424f','#7a8a9c','#12161c');
  OB(g,46,0,20,7,C.s1,C.s3,C.s0);R(g,'#06080c',50,1,12,3);R(g,OL,53,0,1,5);R(g,OL,58,0,1,5);
  for(const x of [40,66]){OB(g,x,6,7,22,'#1c2229','#3a4652','#0a0d11');for(let y=8;y<26;y+=4){R(g,C.t1,x+1,y,5,2);R(g,C.t3,x+1,y,5,1);}}
  R(g,C.t2,55,9,2,16);R(g,C.t3,55,9,1,16);
}
function rifHeat(g){for(const x of [40,66])for(let y=8;y<26;y+=4)R(g,'#ff8a1a',x+1,y,5,2);R(g,'#ffd070',55,9,2,16);}
function rifCell(g){OB(g,45,36,22,22,'#10242c','#2a6a74','#04080a');R(g,C.y1,45,36,22,3);R(g,C.y0,45,38,22,1);R(g,C.y2,46,36,6,1);}
function rifBolt(g){OB(g,72,34,8,9,C.s2,C.s4,C.s0);R(g,C.t2,73,35,6,2);R(g,OL,74,39,4,1);}
/* ===== ДРОБОВИК «ШРАПНЕЛЬ» (помповый, вид сзади-сверху) =====
   Слои: hand — приклад и правая рука, bar — ствол с мушкой, recv — ствольная коробка с окном выброса, pump — цевьё с левой рукой (ходит назад-вперёд). */
const LGx=(g,x0,x1,st)=>{const gr=g.createLinearGradient(x0,0,x1,0);for(const s of st)gr.addColorStop(s[0],s[1]);return gr;};
const LGy=(g,y0,y1,st)=>{const gr=g.createLinearGradient(0,y0,0,y1);for(const s of st)gr.addColorStop(s[0],s[1]);return gr;};
const STEELG=[[0,'#0c0f14'],[.12,'#2c3542'],[.32,'#7a8aa0'],[.44,'#b4c2d4'],[.58,'#5a6878'],[.82,'#232b36'],[1,'#080a0e']];
const WOODG=[[0,'#2c150a'],[.18,'#6e3815'],[.42,'#b8702e'],[.62,'#92501f'],[.86,'#4e2710'],[1,'#25120a']];
/* древесные волокна: тонкие тёмные линии вдоль направления (x0,y0)->(x1,y1) со смещением по ширине */
function grain(g,pts,col,al){g.save();g.strokeStyle=col;g.globalAlpha=al;g.lineWidth=.7;for(const p of pts){g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.stroke();}g.restore();}
function shHand(g){
  // приклад (гребень) — уходит к стрелку, правая рука обхватывает шейку приклада
  PGO(g,LGx(g,28,86,WOODG),[47,58,66,58,88,96,26,96]);
  grain(g,[[52,60,44,96],[56,60,52,96],[60,60,62,96],[64,60,72,96]],'#1c0d06',.55);
  // левый рукав к цевью
  PGO(g,C.sl0,[0,96,34,96,38,74,24,52,0,60]);PG(g,C.sl1,[4,96,28,96,30,76,20,60,4,66]);R(g,C.t2,8,82,3,14);
  // правая перчатка — большой палец сверху шейки, пальцы снизу
  PGO(g,LGx(g,62,94,[[0,C.g0],[.4,C.g2],[1,C.g1]]),[66,60,80,58,92,66,94,80,88,96,64,96,60,74]);
  PG(g,C.g3,[70,61,80,60,84,63,72,66]);
  R(g,C.g0,64,76,26,1);R(g,C.g0,66,82,24,1);R(g,C.g0,68,88,22,1);
  PGO(g,C.sl0,[84,96,112,96,112,74,100,66,92,74]);PG(g,C.sl1,[92,96,108,96,108,78,98,72]);R(g,C.t2,102,82,3,14);
}
function shBarrels(g){
  // ствол: сужается к дулу (перспектива), воронёная сталь с бликом по центру
  PGO(g,LGx(g,47,65,STEELG),[50,0,62,0,66,46,46,46]);
  // дульный срез
  PG(g,'#030406',[50.4,0.4,61.6,0.4,61.9,3.2,50.1,3.2]);R(g,'#9aa8ba',51,3,10,1);
  // вентилируемая планка: яркая линия по оси, поперечная насечка
  PG(g,'rgba(225,235,250,.5)',[55.3,4,56.7,4,57.1,45,54.9,45]);
  for(let y=6;y<44;y+=3)R(g,'rgba(10,14,20,.45)',55,y,2,1);
  // хомут магазинной трубки и антабка
  OB(g,47,16,18,5,'#3e4856','#9aa8ba','#10141a');R(g,OL,55,16,2,5);R(g,'#c8d4e4',48,17,3,1);
  // латунная мушка
  R(g,OL,54,-1,4,4);R(g,'#ffd870',55,0,2,2);R(g,'#fff6c0',55,0,1,1);
}
function shRecv(g){
  // ствольная коробка: плечи расширяются к стрелку
  PGO(g,LGx(g,34,78,[[0,'#0d1116'],[.1,'#323c4a'],[.32,'#6f7e92'],[.5,'#5b697c'],[.8,'#2a323d'],[1,'#0a0c10']]),[43,38,69,38,72,46,77,66,35,66,40,46]);
  // верхняя матовая дорожка с насечкой против бликов
  PG(g,'#161b22',[48,40,64,40,66,47,46,47]);for(let x=49;x<64;x+=2)R(g,'#2e3846',x,41,1,5);
  R(g,'#aebccc',46,39,20,1);
  // окно выброса справа: внутри виден латунный патрон
  PGO(g,'#05070a',[63,47,71,50,76,60,66,59]);PG(g,'#c8962a',[65,50,69,52,71,56,66,55]);PG(g,'#ffe08a',[65,50,67,51,67,53,65,52]);
  // левая щека: гравировка и винт
  R(g,'#8d9cb0',38,60,1,4);R(g,'#8d9cb0',44,52,1,8);CI(g,'#10141a',41,56,1.4);CI(g,'#9aa8ba',41,55.6,.8);
  // поперечный предохранитель (красная кнопка) и тыльная мушка-визир
  OB(g,55,56,6,4,'#2a313b','#6a788c','#0a0c10');R(g,'#d8452a',57,57,2,2);
  R(g,OL,52,43,12,1);
}
function shPump(g){
  // цевьё: орех, поперечное рифление
  PGO(g,LGx(g,38,74,WOODG),[44,19,68,19,74,40,38,40]);
  for(let y=22;y<40;y+=3){R(g,'#24110a',41+(y-19)*.1,y,32,1);R(g,'rgba(240,170,100,.35)',41+(y-19)*.1,y+1,30,1);}
  // стальной торец цевья
  OB(g,43,16,26,4,'#3e4856','#9aa8ba','#10141a');
  // левая рука снизу цевья: видны большой палец слева и загнутые на правый край кончики пальцев
  PGO(g,LGx(g,18,52,[[0,C.g0],[.4,C.g2],[1,C.g1]]),[24,36,42,34,50,42,46,50,30,52,20,44]);
  for(const y of [40,46])R(g,C.g0,24,y,22,1);
  PGO(g,C.g2,[30,19,42,17,46,24,42,35,32,31]);PG(g,C.g3,[32,20,40,19,43,24,34,27]);R(g,C.g0,34,30,8,1);
  for(let i=0;i<3;i++){const y=22+i*7;PGO(g,C.g1,[64,y,72,y+1,77,y+3,72,y+7,64,y+6]);PG(g,C.g2,[65,y+1,71,y+1,74,y+2,65,y+3]);}
  // рукав
  PGO(g,C.sl0,[0,96,26,96,30,66,26,50,14,50,0,62]);PG(g,C.sl1,[4,96,22,96,24,68,12,58,4,66]);
}
/* ===== РАКЕТНИЦА «ГРОМ» ===== */
function rkInner(g){EL(g,'#050505',56,9,21,5.5);}
function rkTip(g){
  PGO(g,'#d8452a',[48,44,64,44,62,18,59,6,53,6,50,18]);PG(g,'#f07a5a',[49,44,53,44,52,18,52,7,51,18]);
  R(g,C.y1,50,18,12,3);R(g,C.y0,50,20,12,1);R(g,'#8a2a18',59,22,4,22);
}
function rkTube(g){
  PGO(g,'#5d6b3a',[34,9,78,9,78,70,34,70]);
  R(g,'#9aaa66',35,10,5,60);R(g,'#7c8b4c',40,10,3,60);R(g,'#3a4526',70,10,3,60);R(g,'#27301a',73,10,5,60);
  // стальные кольца и жёлтые шевроны
  for(const y of [15,53]){R(g,OL,34,y-1,44,7);R(g,C.s1,34,y,44,5);R(g,C.s3,34,y,44,1);R(g,C.s0,34,y+4,44,1);R(g,C.s4,36,y,3,5);}
  for(let i=0;i<4;i++)PG(g,C.y1,[36+i*10,31,44+i*10,31,40+i*10,41,32+i*10,41]);
  R(g,OL,34,29,44,1);R(g,OL,34,41,44,1);
  EL(g,OL,56,9,25,9);EL(g,C.s3,56,9,24,8);EL(g,C.s1,56,9,22,7);
  g.globalCompositeOperation='destination-out';EL(g,'#000',56,9,20,5.5);g.globalCompositeOperation='source-over';
  // прицельный блок справа и мушка
  OB(g,79,22,9,26,C.s1,C.s3,C.s0);R(g,C.t2,81,25,5,3);R(g,C.t3,81,25,5,1);R(g,C.y1,81,40,5,2);
  R(g,OL,37,1,3,6);R(g,C.t2,37,1,3,1);
  BX(g,44,66,24,14,'#3a3a44','#6a6a78','#16161c');
}
function rkHands(g){
  PGO(g,C.sl0,[50,96,112,96,108,82,92,70,70,76]);
  // левая рука хватает рукоять под трубой
  OB(g,22,44,12,22,C.s1,C.s3,C.s0);
  PGO(g,C.g1,[10,40,34,36,40,46,40,62,30,70,6,72]);PG(g,C.g2,[12,42,32,38,36,44,18,48,12,50]);
  R(g,C.g0,12,52,24,1);R(g,C.g0,12,58,24,1);R(g,C.g0,12,64,22,1);
  PGO(g,C.g1,[68,82,88,76,94,96,62,96]);PG(g,C.g2,[70,84,82,80,84,96,68,96]);
}

/* ===== ШОК-НОЖ (слот 5) и ГИДРО-МОЛОТ (слот 6): рука + оружие одним слоем, качается вокруг запястья ===== */
function knifeArm(g){
  PGO(g,C.sl0,[62,96,112,96,112,74,88,58,66,70]);PG(g,C.sl1,[70,96,106,96,106,76,88,64,70,74]);R(g,C.t2,98,80,3,16);
  PGO(g,C.s3,[58,0,65,9,65,52,51,52,51,9]);
  PG(g,C.s4,[58,2,58,52,52,52,52,10]);PG(g,C.s1,[59,4,64,10,64,52,59,52]);
  R(g,C.t2,57,10,2,38);R(g,C.t3,57,10,1,38);
  for(const y of [14,24,34]){R(g,C.t2,48,y,3,2);R(g,C.t2,66,y+4,3,2);}
  OB(g,44,52,28,6,C.s1,C.s3,C.s0);R(g,C.y1,46,54,24,2);
  OB(g,53,58,10,16,'#2a2f38','#4a525e','#0a0d11');
  PGO(g,C.g1,[44,62,70,60,78,70,76,86,52,90,42,78]);PG(g,C.g2,[46,64,68,62,70,68,48,70]);
  R(g,C.g0,46,72,28,1);R(g,C.g0,46,78,26,1);R(g,C.g0,48,84,24,1);
  PGO(g,C.g2,[68,62,80,64,82,72,74,72]);
}
function knifeBlade(g){PG(g,'#bffff8',[58,0,65,9,65,52,51,52,51,9]);}
function hammerArm(g){
  OB(g,64,16,10,76,C.s2,C.s4,C.s0);R(g,C.s1,70,18,2,72);
  for(let y=30;y<84;y+=12){R(g,C.y1,64,y,10,3);R(g,C.y0,64,y+2,10,1);}
  OB(g,24,0,70,22,C.s2,C.s4,C.s0);R(g,C.s1,26,16,66,4);R(g,C.y1,34,4,50,3);R(g,C.y0,34,6,50,1);
  OB(g,13,2,12,18,C.s1,C.s3,C.s0);OB(g,93,2,12,18,C.s1,C.s3,C.s0);
  OB(g,56,22,6,20,C.t0,C.t2,'#04080a');R(g,C.t3,58,24,1,16);
  PGO(g,C.g1,[46,38,78,36,82,50,78,62,48,64,42,52]);PG(g,C.g2,[48,40,76,38,78,44,50,46]);R(g,C.g0,48,52,32,1);R(g,C.g0,48,58,30,1);
  PGO(g,C.sl0,[60,96,112,96,112,70,90,60,76,70]);PG(g,C.sl1,[70,96,106,96,106,72,90,66,78,74]);R(g,C.t2,100,78,3,18);
  PGO(g,C.g1,[56,66,86,64,92,76,88,90,60,92,52,80]);PG(g,C.g2,[58,68,84,66,86,72,60,74]);R(g,C.g0,58,78,30,1);R(g,C.g0,58,84,28,1);
}
function hammerHead(g){PG(g,'#ffd070',[13,2,105,2,105,22,13,22]);}
/* модели оружия — настоящая перспектива, см. weapons3d.js */
const ART=makeArt(mkSpr);
const WP=ART.WP,WG=ART.WG,WS=ART.WS,MZ=ART.MZ;
const rz2=a=>[Math.round(a[0]),Math.round(a[1])];
const WMUZ=[rz2(MZ[0]),rz2(MZ[1]),rz2(MZ[2]),rz2(MZ[3])];   // дульный срез в координатах кадра
const WEJ=[rz2(P3(11.8,-13.5,41)),rz2(P3(11.2,-13,44))];     // окна выброса гильзы: пистолет, дробовик

/* вспышки: 4 оружия × 3 формы × 2 фазы (крупная, затухающая) — пиксельные «звёзды» */
function burst(g,cx,cy,Rr,n,seed,cols,xs){
  for(let li=0;li<cols.length;li++){
    const sc=1-li*.32;g.fillStyle=cols[li];g.beginPath();
    for(let i=0;i<n*2;i++){
      const a=i*Math.PI/n+seed*.37,lg=i%2===0,rr=(lg?.62+hash(i,(seed*10)|0,9)*.38:.28)*Rr*sc;
      const px=cx+Math.cos(a)*rr*xs,py=cy+Math.sin(a)*rr*.9;i?g.lineTo(px,py):g.moveTo(px,py);
    }
    g.closePath();g.fill();
  }
}
const FLCOL=[['#ff8a1a','#ffd23a','#fff6c0'],['#ff5a10','#ffb02e','#fff0a0'],['#18a8a0','#32f0e0','#e6fffd'],['#d8452a','#ff9a20','#ffe9a0']];
const FLSZ=[34,56,36,60],FLXS=[1.1,1.5,1.1,1.25];
const FLS=FLCOL.map((cols,k)=>[0,1,2].map(v=>[1,.58].map(sc=>mkSpr(FLSZ[k],FLSZ[k],g=>burst(g,FLSZ[k]/2,FLSZ[k]/2,FLSZ[k]*.47*sc,5+v+(k===1?2:0),v*2.1+k,cols,FLXS[k])))));

/* ===== параметры: магазины, перезарядка, отдача, смена оружия, ближний бой ===== */
// размер магазина-ячейки (0 — без магазина: дробовик и ракетница работают от общего запаса, как и раньше; 4–5 — ближний бой)
const CLIP=[18,0,50,0,0,0];
// сценарии перезарядки: время событий, ход руки/затвора (общие для пистолета и винтовки)
const CFG={
  0:{dur:1.0,dip:[.15,.88],eject:.16,fly:.34,fx:48,fy:62,hx:80,handIn:[.18,.46],up:[.5,.6],upDY:-11,pullT:[.62,.7],rel:[.76,.81],handOut:[.82,1.0],pull:7,fire:7,
     ev:[[.16,'cellOut'],[.5,'cellIn','ins'],[.62,'rackBack','ne'],[.76,'rackFwd']]},
  2:{dur:1.4,dip:[.18,1.2],eject:.18,fly:.4,fx:56,fy:66,hx:84,handIn:[.22,.7],up:[.76,.88],upDY:-5,pullT:[.92,1.02],rel:[1.08,1.14],handOut:[1.15,1.38],pull:9,fire:3,
     ev:[[.18,'cellOut'],[.75,'cellIn','ins'],[.92,'rackBack','ne'],[1.08,'rackFwd']]}
};
// цикл после выстрела (дробовик — перезатвор цевьём, ракетница — досылка ракеты); укладывается в скорострельность .85 с.
// Звук «цевьё вперёд» привязан к концу хода цевья (.54–.56 с), а не к его середине.
const CYC={
  1:{dur:.62,ev:[[.14,'pumpBack'],[.28,'pumpShell'],[.54,'pumpFwd']]},
  3:{dur:.7,ev:[[.2,'rocketLoad','am'],[.62,'rocketLatch','am']]}
};
// ВИЗУАЛЬНАЯ отдача оружия — у каждого оружия своя пружина [жёсткость ω², затухание c, импульс]
//   пистолет: резкая и короткая; дробовик: сильный медленный откат; винтовка: лёгкая и частая; ракетница: тяжёлая, долго возвращается
const RSP=[[420,26,42],[230,17,40],[560,32,32],[170,14,40]];
const RK=[[7,.8],[18,2],[4.2,.5],[22,2.4]];      // откат оружия (px по вертикали, px по горизонтали)
// ОТДАЧА КАМЕРЫ — отдельная критически-демпфированная пружина (вертикальный сдвиг картинки): [пик px от одного выстрела, предел px при очереди]
const CAMK=[[1.4,3],[3.6,5],[.6,2.2],[4.2,5]];
const CAM_W=24;                                   // ω пружины камеры (1/с)
const XH=[.35,.8,.16,.9],SHK=[.05,.45,.04,.8];    // толчок прицела, тряска камеры (плавная, не белый шум)
const TRC=[['#fff2a0','#ffb02e',.07],['#ffd070','#ff8a2a',.06],['#e6fffd','#32f0e0',.06]];
// смена оружия: время убирания / доставания (с) — тяжёлое оружие тяжелее выхватывается
const HOLS=[.17,.22,.18,.26,.12,.22],DRAWT=[.2,.3,.22,.34,.15,.34];
/* ближний бой: фазы замаха (wind), активная (act, урон), восстановление (rec). hf — доля активной фазы, с которой засчитываются попадания */
const MEL={
  4:{name:'ШОК-НОЖ «ЖАЛО»',wind:.13,act:.11,rec:.3,range:1.35,arc:1.15,dmg:24,kb:.35,stun:.2,hs:.05,hf:.3,noise:3.2,cam:.9,shake:0,barrel:.3,swing:'swingK',hit:'hitK',wall:'wallK',windSnd:'knifeWind'},
  5:{name:'БОЕВОЙ ТОПОР «ТИТАН»',wind:.42,act:.13,rec:.62,range:1.75,arc:1.7,dmg:85,kb:1.0,stun:.55,hs:.11,hf:.7,noise:5.5,cam:3.4,shake:.5,barrel:1,swing:'swingH',hit:'hitH',wall:'wallH',windSnd:'hammerWind'}
};
// ключевые позы руки: [x,y,поворот(рад, по часовой)] относительно базового положения; s = ±1 — сторона замаха
const MELK={
  4:{idle:[0,0,0],wind:s=>[s*30,-2,s*.95],end:s=>[-s*32,2,-s*1.05],arc:-7},
  5:{idle:[0,0,0],wind:()=>[10,5,-1.07],end:()=>[-10,-2,.43],arc:0}
};
const WY0=H-96-8;   // оружие приподнято к центру экрана
const ss=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t);};
const pts=[],tracers=[];
const lerp3=(A,B,t)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];

/* поза ближнего оружия по фазе (ph 0 замах, 1 удар, 2 восстановление, 3 отмена) и прогрессу u∈[0,1] — без скачков между фазами */
function melKey(m,ph,u){
  const k=m.k,K=MELK[k],s=m.side,id=K.idle,wi=K.wind(s),en=K.end(s);
  if(ph===0){const p=lerp3(id,wi,ss(0,1,u));if(k===5&&u<.3)p[1]+=Math.sin(u/.3*Math.PI)*3;return p;}
  if(ph===1){const e=k===4?1-Math.pow(1-u,2.2):Math.pow(u,2.4),p=lerp3(wi,en,e);p[1]+=K.arc*Math.sin(e*Math.PI);return p;}
  if(ph===2)return lerp3(en,id,k===5?ss(.18,1,u):ss(0,1,u));
  return lerp3(m.from,id,ss(0,1,u));
}
function meleeSway(){const k=P.cur,id=MELK[k].idle,p=P;
  return [Math.sin(gameClock*1.3)*1.2+Math.sin(p.bobT)*3*p.bobA,Math.sin(gameClock*1.9)*1+Math.abs(Math.cos(p.bobT))*3*p.bobA,Math.sin(gameClock*1.1)*.012];}
function melPose(){
  const m=P.mel,k=P.cur,sw=meleeSway();let p,w=1,trail=null;
  if(!m)p=MELK[k].idle.slice();
  else{
    const mc=MEL[m.k],dur=m.ph===0?mc.wind:m.ph===1?mc.act:m.ph===2?mc.rec:.14,u=clamp(m.t/dur,0,1);
    p=melKey(m,m.ph,u);
    w=m.ph===0?1-u:m.ph===2?u:m.ph===3?u:0;
    if(m.ph===1){trail=[];for(let i=1;i<=3;i++){const q=melKey(m,1,Math.max(0,u-.15*i));trail.push({x:q[0],y:q[1],r:q[2],a:.42/i});}}
    if(m.hs>0){p[0]+=(Math.random()-.5)*2;p[1]+=(Math.random()-.5)*2;}
  }
  return{x:p[0]+sw[0]*w,y:p[1]+sw[1]*w,r:p[2]+sw[2]*w,trail};
}

/* поза оружия: покачивание, ход, отдача, перезарядка, смена — считается из состояния P, не из случайных чисел */
function wposeRaw(){
  const p=P,k=p.cur,o={gx:0,gy:0,rot:0,d:{}},d=o.d,idle=1-clamp(p.bobA,0,1),lowE=ss(0,1,p.low);
  o.gx=Math.sin(p.bobT)*5*p.bobA+Math.sin(gameClock*1.1)*1.1*idle;
  o.gy=Math.abs(Math.cos(p.bobT))*4*p.bobA+Math.sin(gameClock*1.7+.6)*1*idle;
  // рывок: оружие плавно опускается и уходит в сторону; урон: короткий «нырок»
  o.gy+=p.dashV*6+Math.min(1,Math.max(0,p.hurt)/.3)*2;o.gx-=p.dashV*5;
  // убирание/доставание: непрерывная величина low (0 — в руках, 1 — убрано), сглаженная кривая, лёгкий снос вправо-вниз
  o.gy+=lowE*94;o.gx+=lowE*10;
  if(isMel(k)){o.mel=melPose();return o;}
  if(isSaw(k))return sawPose(o);
  if(isGun(k)){o.rot=0;return gunPose(o);}
  o.gy+=p.rec*RK[k][0];o.gx+=p.rec*RK[k][1]*p.rs;o.rot-=p.rec*[.05,.085,.02,.1][k]*p.rs*.35+p.rec*[.05,.085,.02,.1][k]*.65;
  if(p.dry>0)o.gy+=1.5*Math.sin(p.dry/.14*Math.PI);
  const ft=gameClock-p.lastShot,f=ft<0?0:ft<.02?ft/.02:1-ss(.02,.13,ft);
  const rl=p.rl||p.rlG,cy=p.cyc;   // rlG — «замороженная» перезарядка при смене оружия (чтобы рука/ячейка не исчезали рывком)
  if(k===0||k===2){
    const c=CFG[k];let sl=c.fire*f;
    d.cell=[0,0];d.frac=p.clip[k]/CLIP[k];d.handX=-1;
    if(!rl&&p.clip[k]<1)sl=Math.max(sl,c.pull);   // пустой магазин: затвор остаётся отведён назад
    if(rl){
      const t=rl.t,dip=ss(0,c.dip[0],t)-ss(c.dip[1],c.dur,t);
      o.gx-=4*dip;o.gy+=5*dip;o.rot-=.14*dip;
      if(t>=c.eject&&!rl.ins)d.cell=null;
      if(t>=c.eject&&t<c.eject+c.fly){const e=(t-c.eject)/c.fly;d.old=[-c.fx*e,-14*e+c.fy*e*e];d.oldFrac=rl.f0;}
      const hx=c.hx*(1-ss(c.handIn[0],c.handIn[1],t))+c.hx*ss(c.handOut[0],c.handOut[1],t);
      if(hx<c.hx-.5){d.handX=hx;d.held=!rl.ins;}
      sl=rl.wasEmpty?c.pull*(1-ss(c.rel[0],c.rel[1],t)):c.pull*(ss(c.pullT[0],c.pullT[1],t)-ss(c.rel[0],c.rel[1],t));
      d.handY=c.upDY*(ss(c.up[0],c.up[1],t)-ss(c.rel[1],c.rel[1]+.08,t))+sl*ss(c.up[0],c.up[1],t)*(1-ss(c.rel[1],c.rel[1]+.03,t));
    }
    d.sl=sl;
    if(k===2){d.heat=p.heat;}
  }else if(k===1){
    d.pump=0;
    if(cy){const t=cy.t;d.pump=9*(ss(.12,.3,t)-ss(.4,.56,t));o.gy+=1.5*d.pump/9;}
  }else{
    const have=p.ammo[3]>0;d.tip=have?(cy?16*(1-ss(.2,.62,cy.t)):0):16;
    if(cy){const t=cy.t;o.gy+=3*(ss(.1,.25,t)-ss(.6,.8,t));}
  }
  return o;
}
/* ---- инерция оружия: пружины следуют за поворотом и боковым шагом, а механические события оружия дают толчок ----
   Каждый звук механики (затвор, магазин, цевьё, смена оружия, удар) одновременно «пинает» оружие — картинка и звук совпадают по времени. */
const SW={x:0,y:0,r:0,vx:0,vy:0,vr:0,pa:null,px:0,py:0,trs:0};
const KICKS={
  cellOut:[-60,-70,-.5],cellIn:[40,120,.7],rackBack:[30,-50,.3],rackFwd:[-20,130,-.5],pumpBack:[-20,-70,.4],pumpFwd:[30,160,-.7],pumpShell:[0,0,0],
  rocketLoad:[0,-50,.25],rocketLatch:[10,150,-.4],revOpen:[-40,-60,-.7],revEject:[0,-110,.4],revLoad:[20,70,.4],revClose:[30,160,-.8],revSpin:[0,40,.2],
  dblOpen:[40,-90,.6],dblEject:[0,-80,.2],dblLoad:[-10,70,.2],dblClose:[-30,190,-.9],drumTick:[0,30,.2],gclink:[0,50,.2],
  holster:[40,200,.9],ready0:[0,70,-.3],ready1:[0,90,-.3],ready2:[0,70,-.3],ready3:[0,110,-.4],ready4:[0,60,-.2],ready5:[0,100,-.3],
  ready6:[0,70,-.3],ready7:[0,100,-.3],ready8:[0,110,-.3],ready9:[0,110,-.3],ready10:[0,70,-.3],ready11:[0,100,-.3],ready12:[0,80,-.3],ready13:[0,70,-.3],ready14:[0,110,-.4],
  hitK:[-70,70,-.7],hitH:[0,190,-1.1],wallK:[-40,60,-.5],wallH:[0,170,-.9],empty:[0,40,.15],empty1:[0,60,.2],empty2:[0,40,.15],empty3:[0,80,.2],miniClick:[0,30,.1],
  sawPull:[40,90,.5],sawStart:[0,120,.5]
};
function swKick(n){const k=KICKS[n];if(k){SW.vx+=k[0]*.38;SW.vy+=k[1]*.38;SW.vr+=k[2]*.25;}}
function swayUpdate(dt){
  const p=P;if(!(dt>0))return;dt=Math.min(dt,.05);
  if(SW.pa===null||Math.abs(angDiff(p.a,SW.pa))>1.2||Math.hypot(p.x-SW.px,p.y-SW.py)>1.5){SW.pa=p.a;SW.px=p.x;SW.py=p.y;SW.trs=0;}
  const c=Math.cos(p.a),sn=Math.sin(p.a),tr=angDiff(p.a,SW.pa)/dt,vx=(p.x-SW.px)/dt,vy=(p.y-SW.py)/dt,lat=-sn*vx+c*vy;
  SW.pa=p.a;SW.px=p.x;SW.py=p.y;SW.trs+=(tr-SW.trs)*Math.min(1,dt*14);
  const tx=clamp(-SW.trs*1.5-lat*.9,-9,9),ty=clamp(Math.abs(SW.trs)*.35,0,2.4),tr2=clamp(-tx*.005,-.05,.05);
  const K=210,Cd=15;
  SW.vx+=(-K*(SW.x-tx)-Cd*SW.vx)*dt;SW.x=clamp(SW.x+SW.vx*dt,-13,13);
  SW.vy+=(-K*(SW.y-ty)-Cd*SW.vy)*dt;SW.y=clamp(SW.y+SW.vy*dt,-7,9);
  SW.vr+=(-K*(SW.r-tr2)-Cd*.8*SW.vr)*dt;SW.r=clamp(SW.r+SW.vr*dt,-.12,.12);
}
function wpose(){
  const o=wposeRaw(),p=P;
  const lowE=ss(0,1,p.low);
  o.gx+=SW.x;o.gy+=SW.y;
  o.rot=(o.rot||0)+SW.r+lowE*.38+Math.sin(p.bobT)*.011*p.bobA;
  return o;
}
function muzzleXY(o){const m=WMUZ[P.cur]||WMUZ[0];return [Math.round((W-112)/2+o.gx)+m[0],Math.round(WY0+o.gy)+m[1]];}

function glass(x,y,w,h,frac,col,hi){
  const n=Math.round(h*clamp(frac,0,1));if(n<1)return;
  cx2.fillStyle=col;cx2.fillRect(x,y+h-n,w,n);cx2.fillStyle=hi;cx2.fillRect(x,y+h-n,1,n);cx2.fillRect(x,y+h-n,w,1);
}
/* ближнее оружие: рука+оружие поворачиваются вокруг запястья; на фазе удара — шлейф из прошлых положений */
function drawMelee(o,X,Y){
  const k=P.cur,m=o.mel,S=k===4?WP.kn:WP.hm,pv=S.piv;
  const draw=(spr,x,y,r,al,add)=>{
    cx2.save();cx2.translate(Math.round(X+pv[0]+x),Math.round(Y+pv[1]+y));cx2.rotate(r);
    if(add)cx2.globalCompositeOperation='lighter';cx2.globalAlpha=al;cx2.drawImage(spr.c,-pv[0]-(spr.ox||0),-pv[1]);cx2.restore();
  };
  if(m.trail)for(const t of m.trail)draw(S.blade,t.x,t.y,t.r,t.a,true);
  draw(S.arm,m.x,m.y,m.r,1,false);
}
function drawWeapon(){
  const p=P,k=p.cur,o=wpose(),d=o.d,X=Math.round((W-112)/2+o.gx),Y=Math.round(WY0+o.gy);
  const put=(s,dx,dy)=>{const ax=X+Math.round(dx||0),ay=Y+Math.round(dy||0);cx2.drawImage(s.c,ax-(s.ox||0),ay);return [ax,ay];};
  const rotOld=!isMel(k)&&!isGun(k)&&!isSaw(k)&&o.rot;
  if(rotOld){cx2.save();cx2.translate(X+56,Y+96);cx2.rotate(o.rot);cx2.translate(-(X+56),-(Y+96));}
  if(isMel(k)){drawMelee(o,X,Y);}
  else if(isGun(k)){drawGun(o,X,Y);}
  else if(isSaw(k)){drawSaw(o,X,Y);}
  else if(k===0){
    const S=WP.pst,lvl=f=>clamp(Math.ceil(f*4-1e-6),0,4);
    put(S.hand);put(S.frame);put(S.slide,0,d.sl);
    if(d.cell)put(S.cell[lvl(d.frac)],d.cell[0],d.cell[1]);
    if(d.old)put(S.cell[lvl(d.oldFrac)],d.old[0],d.old[1]);
    if(d.handX>=0)put(d.held?S.hc:S.he,-d.handX,d.handY);   // подаёт патроны левая рука — приходит слева
  }else if(k===1){
    const S=WP.sh;put(S.hand);put(S.bar);put(S.recv);put(S.pump,0,d.pump);
  }else if(k===2){
    const S=WP.rif,lvl=f=>clamp(Math.ceil(f*3-1e-6),0,3);
    put(S.hand);put(S.barrel);
    if(d.heat>.02){cx2.globalAlpha=clamp(d.heat,0,.85);cx2.globalCompositeOperation='lighter';put(S.heat);cx2.globalCompositeOperation='source-over';cx2.globalAlpha=1;}
    put(S.body);put(S.bolt,0,d.sl);
    if(d.cell)put(S.cell[lvl(d.frac)],d.cell[0],d.cell[1]);
    if(d.old)put(S.cell[lvl(d.oldFrac)],d.old[0],d.old[1]);
    if(d.handX>=0)put(d.held?S.hc:S.he,-d.handX,d.handY);   // подаёт патроны левая рука — приходит слева
  }else{
    const S=WP.rk;put(S.tube);put(S.inner);
    if(d.tip<14)put(S.tip,0,Math.round(d.tip*.5));
    put(S.hands);
  }
  if(rotOld)cx2.restore();
  // трассеры: летят от ствола к точке прицеливания
  for(const t of tracers){
    const h=clamp(t.t/t.life,0,1),h0=Math.max(0,h-.45);
    for(let i=0;i<=6;i++){
      const u=h0+(h-h0)*i/6,x=Math.round(t.x0+(t.x1-t.x0)*u),y=Math.round(t.y0+(t.y1-t.y0)*u);
      cx2.fillStyle=i>4?t.c0:t.c1;cx2.globalAlpha=1-h*.55;cx2.fillRect(x,y,t.big?2:1,t.big?2:1);
    }
    cx2.globalAlpha=1;
  }
  // вспышка у дульного среза (один из трёх вариантов, две фазы)
  if(k<4&&p.flash>0&&p.low<.5){
    const m=muzzleXY(o),s=FLS[k][p.fv][p.flash>.045?0:1];
    cx2.globalCompositeOperation='lighter';cx2.globalAlpha=.6;cx2.drawImage(FLASH[k].c,m[0]-24,m[1]-24);cx2.globalAlpha=1;cx2.globalCompositeOperation='source-over';
    cx2.drawImage(s.c,m[0]-(s.w>>1),m[1]-(s.h>>1));
  }
  // гильзы и дым
  for(const q of pts){
    const x=Math.round(q.x),y=Math.round(q.y);
    if(q.k==='case'){
      const fr=Math.floor(q.t*18)&1;
      if(q.s===0){cx2.fillStyle=C.y1;if(fr)cx2.fillRect(x,y,2,4);else cx2.fillRect(x,y,4,2);cx2.fillStyle=C.y0;if(fr)cx2.fillRect(x,y+3,2,1);else cx2.fillRect(x+3,y,1,2);}
      else{cx2.fillStyle='#c83a2a';if(fr){cx2.fillRect(x,y,3,5);cx2.fillStyle='#e8a030';cx2.fillRect(x,y+4,3,2);}else{cx2.fillRect(x,y,5,3);cx2.fillStyle='#e8a030';cx2.fillRect(x+4,y,2,3);}}
    }else{
      const a=Math.max(0,.5*(1-q.t/q.life)),r=Math.round(q.r);cx2.globalAlpha=a;cx2.fillStyle='#a79e94';
      cx2.fillRect(x-r,y-(r>>1),r*2,r);cx2.fillRect(x-(r>>1),y-r,r,r*2);cx2.globalAlpha=1;
    }
  }
}
function addPt(o){pts.push(o);if(pts.length>48)pts.shift();}
function spawnCase(kind){
  const o=wpose(),e=WEJ[kind],X=Math.round((W-112)/2+o.gx),Y=Math.round(WY0+o.gy);
  addPt({k:'case',s:kind,x:X+e[0],y:Y+e[1],vx:(kind?55:42)+Math.random()*34,vy:-(62+Math.random()*40),t:0,life:1.6});
}
function spawnSmoke(n,big){
  const o=wpose(),m=muzzleXY(o);
  for(let i=0;i<n;i++)addPt({k:'smoke',x:m[0]+(Math.random()-.5)*8,y:m[1]-2,vx:(Math.random()-.5)*14,vy:-(8+Math.random()*16),r:big?3:2,t:0,life:.45+Math.random()*.35,gr:big?9:5});
}
function spawnTracer(ang){
  const k=P.cur,tc=TRC[k];if(!tc)return;
  const m=muzzleXY(wpose());
  tracers.push({x0:m[0],y0:m[1],x1:W/2+Math.tan(ang-P.a)*FOC,y1:H/2+(Math.random()-.5)*2,t:0,life:tc[2],c0:tc[0],c1:tc[1],big:k!==1});
}
function updatePts(dt){
  for(let i=pts.length-1;i>=0;i--){
    const q=pts[i];q.t+=dt;
    if(q.k==='case'){
      q.vy+=330*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;
      if(q.y>H-30||q.t>q.life){if(q.y>H-30)sfx(q.s?'shellDrop':'casing');pts.splice(i,1);}
    }else{q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.gr*dt;if(q.t>q.life)pts.splice(i,1);}
  }
  for(let i=tracers.length-1;i>=0;i--){tracers[i].t+=dt;if(tracers[i].t>tracers[i].life)tracers.splice(i,1);}
}

function flashSpr(c1){return mkSpr(48,48,(g,w,h)=>{const gr=g.createRadialGradient(24,24,0,24,24,24);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,c1);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,48,48);
  g.fillStyle=c1;for(let i=0;i<4;i++){g.save();g.translate(24,24);g.rotate(i*Math.PI/2+.4);g.beginPath();g.moveTo(-3,0);g.lineTo(0,-23);g.lineTo(3,0);g.fill();g.restore();}},1);}
const FLASH=[flashSpr('rgba(255,220,80,.95)'),flashSpr('rgba(255,170,60,.95)'),flashSpr('rgba(60,255,240,.95)'),flashSpr('rgba(255,140,40,.95)')];

/* ---------- сложность: ВСЕ параметры в одном месте ----------
   dmg — множитель урона по игроку; hp — «живучесть» врагов (урон по ним делится на hp, поэтому смена сложности на паузе безопасна);
   react — множитель времени реакции и телеграфа атак (но не короче MIN_TELE); aim — разброс прицела врагов; sight/hear — дальность зрения/слуха;
   cd — множитель пауз между атаками; spd — скорость врагов; lose — сколько секунд враг ищет игрока по последнему известному месту;
   tact — склонность к тактике (обход с фланга, укрытия снайпера, усиленное маневрирование); share — оповещение соседей при обнаружении;
   pick — множитель подбираемых аптечек/патронов; projSpd — скорость вражеских снарядов. Нормальный = базовый баланс игры. */
const DIFFS=[
  {id:'easy',name:'ЛЁГКИЙ',desc:'Враги слабее бьют, дольше реагируют, хуже видят и слышат, быстро теряют след. Больше аптечек и патронов.',
    dmg:.6,hp:.8,react:1.45,aim:1.7,sight:.8,hear:.7,cd:1.3,spd:.9,lose:3.5,tact:0,pick:1.35,share:0,projSpd:.85},
  {id:'normal',name:'НОРМАЛЬНЫЙ',desc:'Базовый баланс. Враги идут на звук, ищут тебя после потери цели, бегуны иногда заходят с фланга.',
    dmg:1,hp:1,react:1,aim:1,sight:1,hear:1,cd:1,spd:1,lose:6,tact:.35,pick:1,share:0,projSpd:1},
  {id:'hard',name:'СЛОЖНЫЙ',desc:'Быстрее замечают и точнее целятся, чаще обходят и прячутся за укрытиями, дольше ищут. Ресурсов меньше.',
    dmg:1.25,hp:1.15,react:.8,aim:.7,sight:1.1,hear:1.2,cd:.85,spd:1.08,lose:8,tact:.7,pick:.9,share:.5,projSpd:1.1},
  {id:'nightmare',name:'КОШМАР',desc:'Враги бьют на 75% больнее, живучие, быстрые и точные, слышат и видят дальше, почти не дают передышки. На уровнях на треть больше противников. Ресурсов мало.',
    dmg:1.75,hp:1.55,react:.5,aim:.38,sight:1.3,hear:1.6,cd:.6,spd:1.25,lose:14,tact:1,pick:.65,share:1,projSpd:1.3,extra:3}
];
let D=DIFFS[1];
const MIN_TELE=.22;                                  // ни при какой сложности телеграф атаки не короче этого (честность)
const tele=t=>Math.max(MIN_TELE,t*D.react);

/* ---------- звук (Web Audio, процедурный; контекст создаётся после первого действия игрока) ----------
   master → компрессор → лимитер → выход;  sfxBus (громкость эффектов, настраивается) → master;  музыка идёт в master напрямую.
   Каждый звук — «голос»: gain → [панорама] → [lowpass: расстояние / стена] → sfxBus  + отправки в две реверберации
   (короткая «комната» и длинное «открытое пространство»). Голос создаётся один раз на звук и отключается по окончании.
   Число одновременных голосов ограничено, менее важные звуки отбрасываются первыми. */
let AC=null,master=null,sfxBus=null,rvIn=null,rvIn2=null,noiseBuf=null,muted=false,vm=1,pm=1,RV=0,RV2=0,sfxVol=.8,shakeOn=true;
let curV=null,vEnd=0,liveV=0,shotN=0;const VP={pan:0,lp:22000,rv:1};
function audioInit(){
  if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{
    AC=new(window.AudioContext||window.webkitAudioContext)();
    master=AC.createGain();master.gain.value=muted?0:.5;
    const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.2;
    const lim=AC.createDynamicsCompressor();lim.threshold.value=-3;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;   // «потолок» против клиппинга
    master.connect(comp);comp.connect(lim);lim.connect(AC.destination);
    sfxBus=AC.createGain();sfxBus.gain.value=sfxVol;sfxBus.connect(master);
    const len=AC.sampleRate;noiseBuf=AC.createBuffer(1,len,AC.sampleRate);const d=noiseBuf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    const sr=AC.sampleRate;
    // «комната»: ранние отражения + затухающий шум (~0.7 с)
    const rl=Math.floor(sr*.7),ir=AC.createBuffer(2,rl,sr);
    for(let c=0;c<2;c++){const ch=ir.getChannelData(c);for(let i=0;i<rl;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/rl,2.8);
      for(const [ms,g] of [[11+c*3,.7],[23-c*4,.5],[37+c*5,.35]]){const k=Math.floor(sr*ms/1000);if(k<rl)ch[k]+=g*(c?-1:1);}}
    const cv=AC.createConvolver();cv.buffer=ir;rvIn=AC.createGain();rvIn.gain.value=1;
    const rvOut=AC.createGain();rvOut.gain.value=.55;rvIn.connect(cv);cv.connect(rvOut);rvOut.connect(sfxBus);
    // «открытое пространство»: длинный тёмный хвост (~1.8 с), приглушённые верха
    const hl=Math.floor(sr*1.8),hr=AC.createBuffer(2,hl,sr);
    for(let c=0;c<2;c++){const ch=hr.getChannelData(c);let lp=0;for(let i=0;i<hl;i++){lp+=((Math.random()*2-1)-lp)*(.25+.5*(1-i/hl));ch[i]=lp*Math.pow(1-i/hl,2.2)*1.6;}}
    const cv2=AC.createConvolver();cv2.buffer=hr;rvIn2=AC.createGain();rvIn2.gain.value=1;
    const rvOut2=AC.createGain();rvOut2.gain.value=.5;rvIn2.connect(cv2);cv2.connect(rvOut2);rvOut2.connect(sfxBus);
  }catch(e){AC=null;}
  syncAudioUI();
}
function mkVoice(){
  const v=AC.createGain();v.gain.value=1;const ch=[v];let last=v;
  if(VP.pan&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=VP.pan;last.connect(p);last=p;ch.push(p);}
  if(VP.lp<20000){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=VP.lp;last.connect(f);last=f;ch.push(f);}
  last.connect(sfxBus);
  if(RV>0&&rvIn){const s=AC.createGain();s.gain.value=Math.min(1.2,RV*VP.rv);last.connect(s);s.connect(rvIn);ch.push(s);}
  if(RV2>0&&rvIn2){const s=AC.createGain();s.gain.value=Math.min(1.2,RV2*VP.rv);last.connect(s);s.connect(rvIn2);ch.push(s);}
  v._ch=ch;return v;
}
function killVoice(v){try{for(const n of v._ch)n.disconnect();}catch(e){}}
function outTo(g){if(!curV)curV=mkVoice();g.connect(curV);}
function tone(type,f0,f1,dur,vol,delay){
  if(!AC||muted)return;const t=AC.currentTime+(delay||0);
  const o=AC.createOscillator(),g=AC.createGain();o.type=type;
  o.frequency.setValueAtTime(f0*pm,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1*pm),t+dur);
  g.gain.setValueAtTime(Math.max(.0002,vol*vm),t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);
  o.connect(g);outTo(g);o.start(t);o.stop(t+dur+.03);if(t+dur+.05>vEnd)vEnd=t+dur+.05;
}
function noise(dur,vol,f0,f1,type,delay,q){
  if(!AC||muted)return;const t=AC.currentTime+(delay||0);
  const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;
  const fl=AC.createBiquadFilter();fl.type=type||'lowpass';if(q)fl.Q.value=q;
  fl.frequency.setValueAtTime(f0*pm,t);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1*pm),t+dur);
  const g=AC.createGain();g.gain.setValueAtTime(Math.max(.0002,vol*vm),t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);
  s.connect(fl);fl.connect(g);outTo(g);s.start(t,Math.random()*.5);s.stop(t+dur+.03);if(t+dur+.05>vEnd)vEnd=t+dur+.05;
}
const SFX={
  // --- выстрелы: атака (щелчок) + тело + механика + хвост (хвост — реверберация, см. RVT/RVT2) ---
  // пульс-пистолет: плотный «тук» среднего регистра, слышен лязг затвора
  pistol(){noise(.012,.42,11000,4000,'highpass');tone('sawtooth',2600,320,.05,.16);tone('square',1100,160,.05,.07);
    tone('sine',250,62,.15,.36);noise(.1,.16,2600,420,'bandpass',.008);
    tone('square',620,280,.02,.05,.07);noise(.02,.07,5200,2600,'highpass',.075);noise(.24,.06,1800,260,'bandpass',.03);},
  // дробовик: широкий низкий удар, треск картечи сверху, длинный хвост
  shotgun(){noise(.008,.55,12000,5000,'highpass');noise(.06,.5,6500,1800,'highpass');noise(.34,.62,3000,150);
    tone('sine',104,30,.46,.78);tone('sawtooth',190,46,.2,.28);tone('square',70,40,.3,.18,.01);tone('triangle',2400,900,.07,.06,.03);noise(.8,.14,1100,140,'bandpass',.06);},
  // энерго-винтовка: тонкий высокий «пью» — короткий, без глубокого низа (при очереди не превращается в гул); тело только на каждом втором выстреле
  rifle(){noise(.008,.26,11000,5000,'highpass');tone('sawtooth',3000,420,.05,.1);tone('square',1500,240,.05,.08);
    if(!(shotN&1))tone('sine',190,80,.07,.2);tone('triangle',3800,2000,.03,.04);noise(.05,.07,6000,2500,'highpass',.012);},
  // ракетница: пуск — хлопок + нарастающий свист реактивной струи + низкий удар
  rocket(){noise(.02,.55,9000,3000,'highpass');noise(.9,.42,2400,90);tone('sine',80,26,.6,.7);tone('sawtooth',300,50,.45,.22);
    noise(.7,.2,500,2600,'bandpass',.04,1.5);noise(1.1,.16,700,160,'bandpass',.05,2);tone('square',140,90,.08,.12,.02);},
  // --- сухой щелчок: у каждого оружия свой ---
  empty(){noise(.012,.26,6500,3000,'highpass');tone('triangle',1500,700,.02,.12);noise(.012,.12,4000,2000,'highpass',.04);tone('triangle',900,500,.02,.06,.04);},
  empty1(){noise(.02,.26,3500,1200,'highpass');tone('square',320,200,.03,.12);tone('square',240,150,.04,.1,.07);},
  empty2(){noise(.02,.18,7000,3000,'highpass');tone('sine',2600,1800,.05,.07);noise(.03,.08,5000,2000,'highpass',.03);},
  empty3(){tone('square',260,140,.05,.15);noise(.03,.2,2500,900,'highpass');tone('sine',90,60,.08,.2,.01);},
  // --- механика оружия ---
  cellOut(){noise(.03,.2,5000,1500,'highpass');tone('square',300,150,.04,.12);noise(.16,.1,2200,700,'bandpass',.03);tone('triangle',520,260,.06,.08,.12);},
  cellIn(){noise(.1,.12,700,1800,'bandpass');tone('sine',160,70,.1,.36,.08);noise(.025,.22,5000,2000,'highpass',.09);tone('square',1100,900,.025,.08,.09);},
  rackBack(){noise(.09,.2,3000,1000,'bandpass');tone('square',420,260,.06,.08,.04);tone('triangle',700,400,.03,.1,.08);},
  rackFwd(){noise(.03,.32,6500,1800,'highpass');tone('square',260,90,.07,.18);tone('sine',140,60,.09,.25);},
  pumpBack(){noise(.12,.22,1800,500,'bandpass');tone('square',160,100,.09,.14);noise(.03,.2,4500,1500,'highpass',.1);},
  pumpFwd(){noise(.035,.36,5500,1600,'highpass');tone('square',220,70,.09,.2);tone('sine',110,50,.12,.3);},
  rocketLoad(){noise(.3,.18,1200,500,'bandpass',0,3);tone('triangle',180,120,.25,.1);tone('square',900,500,.03,.08,.26);},
  rocketLatch(){tone('square',380,160,.05,.18);noise(.03,.3,3500,1200,'highpass');tone('sine',100,50,.1,.3);},
  // --- убирание/доставание и «готово» у каждого оружия ---
  wswitch(){noise(.04,.2,3500,1000,'highpass');tone('square',300,160,.05,.1);tone('sine',120,70,.08,.15,.03);},
  holster(){noise(.06,.13,2500,800,'bandpass');tone('sine',140,80,.07,.1);},
  draw0(){noise(.06,.16,3500,1200,'bandpass');tone('square',300,180,.04,.08);tone('sine',120,70,.08,.14,.03);},
  draw1(){noise(.1,.2,1800,600,'bandpass');tone('square',150,90,.07,.12);tone('sine',90,50,.1,.2,.05);},
  draw2(){noise(.05,.16,4000,1500,'highpass');tone('triangle',500,260,.06,.1);tone('sine',110,70,.08,.15,.03);},
  draw3(){noise(.14,.2,1500,500,'bandpass');tone('sine',80,50,.15,.22,.02);tone('square',200,120,.05,.1,.06);},
  draw4(){noise(.14,.14,3000,9000,'highpass');tone('sine',2400,3400,.12,.05);tone('triangle',1800,2600,.1,.04,.02);},
  draw5(){tone('sawtooth',90,160,.2,.1);noise(.1,.15,800,300,'bandpass');tone('sine',70,45,.12,.25,.08);},
  ready0(){tone('square',260,100,.04,.08);noise(.02,.12,5000,2000,'highpass');},
  ready1(){tone('square',220,90,.05,.1);tone('sine',120,60,.07,.14);},
  ready2(){tone('sine',900,1500,.08,.06);noise(.02,.1,6000,2500,'highpass');},
  ready3(){tone('square',380,200,.04,.1);noise(.02,.12,3000,1200,'highpass');},
  ready4(){tone('sine',1200,2200,.1,.05);},
  ready5(){tone('sine',100,60,.12,.15);},
  casing(){tone('triangle',3400,2900,.06,.06);tone('triangle',5100,4500,.04,.03,.05);},
  shellDrop(){tone('sine',420,200,.07,.12);noise(.05,.1,1500,500,'bandpass');tone('sine',500,230,.05,.06,.09);},
  // --- ближний бой ---
  knifeWind(){noise(.05,.08,1800,900,'bandpass');},
  hammerWind(){tone('sawtooth',70,200,.4,.1);noise(.4,.1,500,1800,'bandpass',0,2);tone('sine',1000,1500,.38,.03);},   // гидравлика заряжается
  swingK(){noise(.12,.28,2500,8000,'bandpass',0,1.5);tone('sawtooth',900,2200,.08,.05);tone('sine',3000,1400,.09,.04);},
  swingH(){noise(.28,.4,350,1800,'bandpass',0,1);noise(.2,.18,1500,300);tone('sine',110,50,.25,.3);},
  hitK(){noise(.03,.4,6000,1500,'highpass');tone('square',1400,500,.05,.14);for(let i=0;i<4;i++)tone('square',2200+Math.random()*1500,900,.015,.07,i*.02);},
  hitH(){tone('sine',75,28,.35,.9);noise(.2,.5,1800,200);tone('square',340,300,.2,.1);tone('triangle',510,480,.25,.08);noise(.012,.5,9000,3000,'highpass');},
  wallK(){tone('square',1200,900,.06,.1);noise(.05,.15,5000,2000,'highpass');tone('triangle',2400,2200,.1,.05);},
  wallH(){tone('sine',90,40,.3,.5);noise(.12,.4,1400,300);tone('square',420,380,.15,.1);},
  // --- попадания ---
  hitmark(){tone('triangle',1900,1500,.035,.09);},
  killmark(){tone('triangle',1500,1300,.04,.1);tone('triangle',2200,1900,.05,.1,.045);},
  metal(){tone('square',520,330,.06,.1);noise(.08,.14,3500,900,'bandpass');},
  hit(){tone('square',280,120,.06,.1);noise(.04,.14,3000,800,'bandpass');},
  // --- прочее ---
  boom(){noise(.9,.75,1600,50);tone('sine',95,24,.65,.55);noise(.02,.5,9000,2500,'highpass');},
  hurt(){tone('sawtooth',220,70,.22,.3);noise(.15,.25,1200,300);},
  pickup(){tone('square',600,900,.07,.12);tone('square',900,1300,.09,.12,.07);},
  key(){tone('triangle',500,1000,.12,.2);tone('triangle',750,1500,.14,.2,.1);tone('triangle',1000,2000,.2,.2,.2);},
  door(){tone('sawtooth',110,60,.35,.15);noise(.3,.12,700,200,'bandpass');},
  sw(){tone('square',300,120,.08,.2);tone('square',150,80,.12,.2,.08);noise(.1,.15,2000,500);},
  deny(){tone('square',160,110,.18,.15);},
  alert(){tone('square',420,620,.08,.07);},
  eshot(){tone('square',700,220,.14,.1);noise(.06,.06,4000,2000,'highpass');},
  slash(){noise(.14,.25,3500,700,'bandpass');tone('sawtooth',420,150,.1,.1);},
  death(){noise(.5,.4,2400,120);tone('sawtooth',300,40,.45,.2);},
  dash(){noise(.22,.25,600,3000,'bandpass');},
  die(){tone('sawtooth',300,30,1.1,.35);noise(1,.4,1800,60);},
  secret(){tone('triangle',500,500,.08,.2);tone('triangle',700,700,.08,.2,.1);tone('triangle',1000,1000,.14,.2,.2);},
  win(){[500,630,750,1000].forEach((f,i)=>tone('square',f,f,.2,.16,i*.14));},
  bossroar(){tone('sawtooth',90,40,.9,.35);noise(.8,.3,600,90);},
  // --- враги: у каждого типа свой голос, телеграф и звук атаки ---
  suspect(){tone('triangle',420,520,.09,.05);},
  alertR(){tone('sawtooth',500,1500,.16,.12);noise(.12,.1,3000,6000,'bandpass');},
  alertG(){tone('square',700,700,.05,.08);tone('square',1000,1000,.07,.08,.07);},
  alertD(){tone('sawtooth',300,900,.14,.09);tone('square',1500,1500,.04,.05,.12);},
  alertH(){tone('sawtooth',62,48,.5,.22);noise(.4,.15,300,100);tone('square',31,28,.5,.2);},
  alertS(){tone('sine',2400,2400,.06,.07);tone('sine',1800,1800,.08,.06,.08);},
  alertC(){tone('square',500,500,.1,.07);tone('square',750,750,.1,.07,.11);tone('square',500,500,.1,.07,.22);},
  sawRev(){noise(.34,.16,700,3200,'bandpass',0,3);tone('sawtooth',160,520,.32,.1);},
  gunCharge(){tone('sine',380,1250,.38,.07);tone('triangle',760,2400,.36,.03);},
  droneCharge(){tone('square',900,1900,.28,.05);tone('sine',1800,2400,.28,.03);},
  slamWind(){tone('sawtooth',55,150,.6,.14);noise(.55,.1,200,900);},
  rocketWind(){tone('sawtooth',130,330,.65,.09);noise(.6,.09,500,2200,'bandpass',0,2);},
  bossCharge(){tone('sawtooth',80,320,.55,.12);noise(.5,.1,400,2400,'bandpass',0,2);},
  snipeLock(){tone('triangle',900,3200,.9,.07);tone('sine',1800,1800,.05,.06,.9);},
  rallyWind(){tone('sine',300,1400,.6,.1);tone('triangle',450,2100,.6,.06);},
  rallyPulse(){tone('sine',700,300,.5,.25);tone('square',350,350,.12,.1);tone('square',525,525,.12,.1,.12);noise(.4,.12,3000,800,'bandpass');},
  slam(){tone('sine',65,26,.4,.8);noise(.25,.45,1600,150);tone('square',160,60,.12,.15);},
  stomp(){tone('sine',70,34,.14,.35);noise(.06,.18,700,200);},
  snipe(){noise(.01,.6,12000,5000,'highpass');noise(.1,.4,5000,1500,'highpass');tone('sine',540,90,.3,.5);tone('sawtooth',1800,200,.1,.2);noise(.6,.12,900,200,'bandpass',.04);},
  eshotD(){tone('square',1400,500,.09,.08);noise(.04,.06,6000,3000,'highpass');},
  eshotB(){tone('sawtooth',400,90,.2,.14);tone('sine',120,50,.2,.25);noise(.08,.15,3000,900,'bandpass');},
  eshotC(){tone('sine',900,300,.16,.1);tone('triangle',1800,600,.12,.05);},
  rocketE(){noise(.03,.3,5000,1500,'highpass');noise(.4,.22,1200,200);tone('sine',90,34,.3,.4);},
  deathD(){noise(.35,.3,6000,400,'bandpass');tone('sawtooth',900,60,.4,.12);tone('square',300,40,.35,.1);},
  deathH(){noise(.8,.5,1800,60);tone('sine',90,24,.7,.6);tone('sawtooth',160,30,.6,.2);}
};
// вариация [громкость, высота] — небольшая, без скачков; реверберация (комната / простор); минимальный интервал; приоритет голоса
Object.assign(SFX,{
  tele(){tone('sine',180,1800,.4,.3);tone('triangle',360,2600,.35,.14,.04);noise(.3,.12,6000,1200,'bandpass',.02);},
  crumble(){noise(.7,.6,1400,90);tone('sine',95,28,.6,.55);noise(.4,.3,3000,400,'highpass',.1);},
  power(){tone('triangle',400,400,.08,.2);tone('triangle',600,600,.08,.2,.08);tone('triangle',900,900,.08,.2,.16);tone('sawtooth',1200,2400,.3,.14,.24);}
});
const SFXV={pistol:[.08,.045],shotgun:[.06,.03],rifle:[.07,.05],rocket:[.05,.03],hit:[.15,.08],casing:[.2,.1],shellDrop:[.2,.08],cellOut:[.06,.03],cellIn:[.06,.03],rackBack:[.06,.03],rackFwd:[.06,.03],pumpBack:[.06,.03],pumpFwd:[.06,.03],metal:[.12,.08],hitmark:[.06,.04],
  swingK:[.08,.07],swingH:[.06,.05],hitK:[.1,.06],hitH:[.06,.04],eshot:[.1,.05],eshotD:[.1,.06],slash:[.1,.06],stomp:[.12,.06],death:[.08,.08]};
const RVT={pistol:.22,shotgun:.35,rifle:.1,rocket:.3,boom:.25,snipe:.3,hitH:.12,slam:.2,wallH:.15,eshot:.1,rocketE:.2,bossroar:.2};
const RVT2={pistol:.08,shotgun:.3,rifle:.04,rocket:.4,boom:.45,snipe:.35,rallyPulse:.12,bossroar:.3,slam:.15,rocketE:.2};
const SFXMIN={hit:.05,hitmark:.06,killmark:.1,empty:.08,empty1:.08,empty2:.08,empty3:.08,casing:.07,shellDrop:.08,death:.06,eshot:.05,eshotD:.05,alert:.12,alertR:.12,alertG:.12,alertD:.12,alertH:.12,alertS:.12,alertC:.12,suspect:.2,rifle:.05,metal:.06,hurt:.1,stomp:.15,swingK:.1,hitK:.06,hitH:.1};
const PRI={pistol:3,shotgun:3,rifle:3,rocket:3,boom:3,hurt:3,die:3,snipe:3,hitH:3,slam:3,bossroar:3,win:3,casing:1,shellDrop:1,hitmark:1,killmark:1,suspect:1,stomp:1,eshot:2,eshotD:2,metal:1};
const lastSfx={};
function sfx(n){
  if(KICKS[n])swKick(n);
  if(!SFX[n]||!AC||muted)return;
  const now=AC.currentTime,mi=SFXMIN[n];
  if(mi&&now-(lastSfx[n]||-9)<mi)return;
  const pr=PRI[n]||2;
  if(pr<3&&liveV>=(pr<2?14:26))return;      // бюджет голосов: сначала отбрасываются фоновые звуки, затем средние; выстрелы — только в крайнем случае
  if(liveV>=44)return;
  lastSfx[n]=now;
  const v=SFXV[n],base=vm;
  if(v){vm=base*(1+(Math.random()*2-1)*v[0]);pm=1+(Math.random()*2-1)*v[1];}
  RV=RVT[n]||0;RV2=RVT2[n]||0;curV=null;vEnd=now;
  try{SFX[n]();}catch(e){}finally{vm=base;pm=1;RV=0;RV2=0;}
  if(curV){const cv0=curV;curV=null;liveV++;setTimeout(()=>{liveV--;killVoice(cv0);},Math.max(80,(vEnd-AC.currentTime)*1000+150));}
}
// пространственный звук: громкость по расстоянию, панорама по углу, lowpass по дальности, глухой звук «за стеной», больше реверберации вдали
const RNG={boom:36,bossroar:50,snipe:44,rocketE:30,eshot:26,eshotB:30,slam:28,stomp:16,alert:18,suspect:10};
function sfxAt(n,x,y){
  const dx=x-P.x,dy=y-P.y,d=Math.hypot(dx,dy),mx=RNG[n]||22;if(d>mx)return;
  let g=Math.pow(1-d/mx,1.3);
  const lat=d>.01?(-Math.sin(P.a)*dx+Math.cos(P.a)*dy)/d:0;
  VP.pan=clamp(lat*clamp(d/1.8,0,1)*.9,-.9,.9);
  let lp=clamp(16000/(1+d*.35),1300,16000);
  if(d>2&&!hasLOS(P.x,P.y,x,y)){lp=Math.min(lp,900);g*=.55;}
  VP.lp=lp;VP.rv=1+d/mx*1.2;
  vm=Math.max(.1,g);sfx(n);vm=1;VP.pan=0;VP.lp=22000;VP.rv=1;
}
/* настройки звука, тряски и сложности сохраняются в браузере */
function loadPrefs(){try{const s=JSON.parse(localStorage.getItem('dustcircuit.prefs')||'{}');if(typeof s.vol==='number')sfxVol=Math.min(1,Math.max(0,s.vol));if(typeof s.muted==='boolean')muted=s.muted;if(typeof s.shake==='boolean')shakeOn=s.shake;
  if(typeof s.diff==='string'){const f=DIFFS.find(x=>x.id===s.diff);if(f)D=f;}}catch(e){}}
function savePrefs(){try{localStorage.setItem('dustcircuit.prefs',JSON.stringify({vol:sfxVol,muted,shake:shakeOn,diff:D.id}));}catch(e){}}
function syncAudioUI(){
  document.querySelectorAll('.avol').forEach(i=>{i.value=Math.round(sfxVol*100);});
  document.querySelectorAll('.amute').forEach(b=>{b.textContent=muted?'ЗВУК: ВЫКЛ':'ЗВУК: ВКЛ';});
  document.querySelectorAll('.ashk').forEach(b=>{b.textContent=shakeOn?'ТРЯСКА: ВКЛ':'ТРЯСКА: ВЫКЛ';});
  document.querySelectorAll('.dbtn').forEach(b=>b.classList.toggle('on',b.dataset.d===D.id));
  document.querySelectorAll('.ddesc').forEach(d=>{d.textContent=D.desc;});
  if(sfxBus)sfxBus.gain.value=sfxVol;if(master)master.gain.value=muted?0:.5;
}
function setDiff(id){
  const f=DIFFS.find(x=>x.id===id);if(!f)return;
  D=f;savePrefs();syncAudioUI();
  if(typeof state!=='undefined'&&state==='pause')msg('Сложность: '+f.name);
}
loadPrefs();
// музыка: короткий бодрый секвенсер на осцилляторах
const BASSP=[
  [55,0,55,0,65.4,0,55,0,82.4,0,73.4,0,65.4,0,61.7,0],
  [49,0,49,98,0,49,0,55,58.3,0,58.3,116.5,0,58.3,0,65.4],
  [41.2,0,82.4,0,41.2,0,82.4,41.2,49,0,98,0,49,0,98,55]
];
let musT=0,musStep=0,musPat=0;
function musNote(f,t,len){const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.setValueAtTime(900,t);fl.frequency.exponentialRampToValueAtTime(180,t+len);
  g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(fl);fl.connect(g);g.connect(master);o.start(t);o.stop(t+len+.02);}
function musKick(t){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g);g.connect(master);o.start(t);o.stop(t+.16);}
function musHat(t,v){const s=AC.createBufferSource();s.buffer=noiseBuf;const fl=AC.createBiquadFilter();fl.type='highpass';fl.frequency.value=7000;const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.04);s.connect(fl);fl.connect(g);g.connect(master);s.start(t,Math.random()*.5);s.stop(t+.05);}
function musicTick(){
  if(!AC||muted)return;
  if(state!=='play'){musT=AC.currentTime+.05;return;}
  const step=musPat===2?.125:.15;
  if(musT<AC.currentTime)musT=AC.currentTime+.02;
  while(musT<AC.currentTime+.2){
    const i=musStep%16,b=BASSP[musPat][i];
    if(b)musNote(b,musT,step*1.7);
    if(i%4===0)musKick(musT);
    if(i%2===1)musHat(musT,.05);
    if(i===4||i===12)musHat(musT,.09);
    musT+=step;musStep++;
  }
}

/* ---------- состояние игры ---------- */
const WEAPONS=[
  {name:'ПУЛЬС-ПИСТОЛЕТ «КОЛИБРИ»',ammo:0,rate:.3,dmg:14,pellets:1,spread:.012,snd:'pistol'},
  {name:'ДРОБОВИК «ШРАПНЕЛЬ»',ammo:1,rate:.85,dmg:10,pellets:8,spread:.08,snd:'shotgun'},
  {name:'ЭНЕРГО-ВИНТОВКА «ЗАРЯ»',ammo:2,rate:.09,dmg:8,pellets:1,spread:.022,snd:'rifle'},
  {name:'РАКЕТНИЦА «ГРОМ»',ammo:3,rate:.85,dmg:110,pellets:1,spread:0,snd:'rocket'},
  {name:'ШОК-НОЖ «ЖАЛО»',ammo:-1,melee:true},
  {name:'БОЕВОЙ ТОПОР «ТИТАН»',ammo:-1,melee:true}
];
const NW=15,NR=4;   // всего слотов / дальнобойных (слоты 5–6 — ближний бой, без патронов)
const NOISE=[11,17,13,19];   // громкость выстрела для врагов: радиус слышимости в клетках пути (до множителя сложности)
const poolOf=k=>k===4||k===5||k===14?Infinity:P.ammo[WEAPONS[k].ammo];
const AMMO_MAX=[200,50,200,30,200];
const ET={
  runner:{hp:35,spd:3.5,r:.26,sc:.62,sight:16,pc:.5,alert:'alertR'},
  gunner:{hp:50,spd:1.8,r:.28,sc:.82,sight:18,pc:.4,aim:.12,snd:'eshot',alert:'alertG'},
  drone:{hp:30,spd:2.4,r:.26,sc:.5,sight:18,pc:.5,fly:true,lift:.26,aim:.1,snd:'eshotD',alert:'alertD',dsnd:'deathD'},
  heavy:{hp:300,spd:1.05,r:.45,sc:.96,sight:18,pc:.12,aim:.06,snd:'rocketE',alert:'alertH',dsnd:'deathH',sentry:true,stomp:true},
  boss:{hp:1800,spd:1.6,r:.72,sc:1.05,sight:40,pc:0,aim:.05,snd:'eshotB',alert:'alertH'},
  // новые роли: снайпер (стреляет из укрытия, долгий телеграф с красным предупреждением) и диспетчер (созывает и усиливает союзников)
  sniper:{hp:40,spd:1.5,r:.27,sc:.84,sight:28,pc:.3,aim:.03,snd:'snipe',alert:'alertS',sentry:true},
  commander:{hp:45,spd:2.0,r:.27,sc:.55,sight:20,pc:.6,aim:.08,fly:true,lift:.34,snd:'eshotC',alert:'alertC',dsnd:'deathD',sentry:true}
};
const WALLTEX={'#':1,'%':2,'T':3,'A':4,'N':5,'C':6,'R':16,'I':17,'H':18,'E':19,'O':20,'G':21};
const DOORCH={D:{tex:10},Y:{tex:11,key:'y'},B:{tex:12,key:'t'},K:{tex:13,key:'r'},L:{tex:14,locked:true},Z:{secret:true}};
const ENEMYCH={r:'runner',g:'gunner',f:'drone',j:'heavy',M:'boss',q:'sniper',u:'commander'};
const ITEMCH={v:'wp14',h:'med',a:'armor',i:'ammo0',s:'ammo1',c:'ammo2',o:'ammo3','2':'wp1','3':'wp2','4':'wp3',w:'wp5',y:'keyY',t:'keyT',x:'keyR',m:'mega',d:'quad',e:'god',z:'haste',b:'pack',k:'map',F:'ammo4'};
const KEYN={y:'жёлтая',t:'бирюзовая',r:'красная'};
const INF=9999;
const DX8=[1,-1,0,0,1,1,-1,-1],DY8=[0,0,1,-1,1,-1,1,-1];

let state='menu',levelIdx=0,LV=null,MW=0,MH=0,ct,wtex,dgrid,doors=[],ltA,flA,clA,fogRGB=[8,6,10],fogK=.08;
let enemies=[],items=[],projs=[],fxs=[],blockers=[],barrels=[],switches=[],triggers=[],swAt={},exitIdx=-1,explored,flow,flowCell=-1,flowT=0;
let stats={kills:0,totalK:0,items:0,totalI:0,secrets:0,totalS:0,time:0};
let bossDead=false,bossRef=null,snap=null,shake=0,dyingT=0,lastDoorMsg=-9,gameClock=0,fcT=0;
const P={x:2.5,y:2.5,a:0,vx:0,vy:0,hp:100,armor:0,weapons:[true,false,false,false,true,false,false,false,false,false,false,false,false,false,false],found:[true,false,false,false,true,false,false,false,false,false,false,false,false,false,false],newTag:-1,ammo:[50,0,0,0,0],cur:0,swTo:-1,low:0,drawing:false,pendSw:-1,rlG:null,mel:null,msd:1,melBuf:0,cam:0,camV:0,camCap:5,dashV:0,autoT:0,lockT:0,cool:0,flash:0,kick:0,beam:0,
  keys:{y:false,t:false,r:false},dashT:0,dashCD:0,dx:1,dy:0,inv:0,bobT:0,bobA:0,hurt:0,pick:0,pickCol:'#ffe27a',hurtFace:0,
  clip:[0,0,0,0],rl:null,cyc:null,rec:0,recv:0,rs:1,fv:0,lastShot:-9,heat:0,xh:0,hitT:0,hitK:false,dry:0,dryHeld:false};
Ctx.P=P;Ctx.bossDead=()=>bossDead;
let cracks={},secretIdx=-1,teleAt={},nextIdx=0,bossName='ОПЕРАТОР БАШНИ';
const HAZ={9:20,10:30};
const keys={};let mouseDown=false,locked=false,lockWas=false,mouseNX=.5;

const msgBox=$('msgs');
function msg(t){const d=document.createElement('div');d.textContent=t;msgBox.appendChild(d);while(msgBox.children.length>4)msgBox.removeChild(msgBox.firstChild);setTimeout(()=>{if(d.parentNode)d.parentNode.removeChild(d);},4300);}
const wbn=$('wbn');
function weaponBanner(name,sub){if(!wbn)return;wbn.innerHTML=(sub?'<small>'+sub+'</small>':'')+name;wbn.classList.remove('on');void wbn.offsetWidth;wbn.classList.add('on');}
function doorMsg(t){if(gameClock-lastDoorMsg>1.4){lastDoorMsg=gameClock;msg(t);}}

/* КОШМАР: каждому третьему обычному врагу добавляется напарник рядом (подкрепление) */
function reinforce(){
  if(!D.extra)return;
  let n=0;const base=enemies.slice();
  for(const e of base){
    if(e.dead||e.type==='boss'||e.type==='commander')continue;
    if(++n%D.extra!==0)continue;
    const type=e.type==='heavy'?'gunner':e.type;
    for(let t=0;t<14;t++){
      const a=Math.random()*TAU,r=1+Math.random()*1.6,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;
      if(Math.hypot(x-P.x,y-P.y)<5)continue;
      if(!canStand(x,y,.3,0,!!ET[type].fly)||!hasLOS(e.x,e.y,x,y))continue;
      enemies.push(mkEnemy(type,x,y));stats.totalK++;break;
    }
  }
}
function mkEnemy(type,x,y){
  const d=ET[type];
  return{type,d,x,y,hp:d.hp,mhp:d.hp,state:'idle',t:Math.random()*6,cd:.8+Math.random(),pain:0,stun:0,atk:0,wind:0,dead:false,deathT:0,los:false,losT:Math.random()*.2,
    strafe:Math.random()<.5?1:-1,strafeT:0,walk:0,zig:Math.random()*6,burst:0,burstT:0,r:d.r,sumT:6,fxT:0,ph2:false,done:false,
    // ИИ: направление взгляда, шкала внимания, последнее известное место игрока, пост, патруль, поиск, роли
    face:Math.random()*TAU,aw:0,lk:null,seenT:0,react:0,hx:x,hy:y,wp:null,wpT:Math.random()*2,wpS:0,sT:0,sw:0,sTotal:0,sWp:null,sPts:0,invT:0,hes:0,
    fl:Math.random()<.5?1:-1,kx:0,ky:0,slam:0,rally:0,rcd:3+Math.random()*3,cs:'peek',cover:null,hideT:0,aimA:0,pat:null,stp:0};
}
function loadLevel(i,restore){
  levelIdx=i;markSeen(i);const def=LEVELS[i].build();def.info=LEVELS[i];LV=def;MW=def.w;MH=def.h;
  ct=new Uint8Array(MW*MH);wtex=new Uint8Array(MW*MH);dgrid=new Int16Array(MW*MH).fill(-1);doors=[];
  ltA=def.lt;flA=def.fl;clA=def.cl;fogRGB=def.fog;fogK=def.fogK;
  enemies=[];items=[];projs=[];fxs=[];blockers=[];barrels=[];swAt={};cracks={};secretIdx=-1;teleAt={};exitIdx=-1;bossDead=false;bossRef=null;fcache.clear();
  switches=def.switches;for(const s of switches)s.on=false;
  triggers=def.triggers;for(const t of triggers)t.done=false;
  stats={kills:0,totalK:0,items:0,totalI:0,secrets:0,totalS:0,time:0};
  flow=new Int16Array(MW*MH);flowCell=-1;flowT=0;explored=new Uint8Array(MW*MH);
  let start=[2.5,2.5];
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
    const ch=def.m[y][x],idx=y*MW+x,cx=x+.5,cy=y+.5;
    if(ch==='.')continue;
    if(ch==='W'){const bt=WALLTEX[def.sec[x+','+y]||'#']||1;ct[idx]=1;wtex[idx]=CRK[bt]||bt;cracks[idx]=1;stats.totalS++;continue;}
    if(ch==='V'){ct[idx]=1;wtex[idx]=15;secretIdx=idx;stats.totalS++;continue;}
    if(WALLTEX[ch]){ct[idx]=1;wtex[idx]=WALLTEX[ch];continue;}
    if(ch==='S'){ct[idx]=1;wtex[idx]=7;const s=switches.find(q=>q.x===x&&q.y===y);if(s)swAt[idx]=s;continue;}
    if(ch==='X'){ct[idx]=1;wtex[idx]=9;exitIdx=idx;continue;}
    if(DOORCH[ch]){
      const dd=DOORCH[ch];let tex=dd.tex;if(dd.secret){tex=WALLTEX[def.sec[x+','+y]||'#']||1;stats.totalS++;}
      ct[idx]=2;wtex[idx]=tex;dgrid[idx]=doors.length;
      doors.push({x,y,ch,tex,key:dd.key||null,locked:!!dd.locked,secret:!!dd.secret,auto:ch==='D',open:0,state:0,t:0,found:false});
      continue;
    }
    if(ch==='p'){start=[cx,cy];continue;}
    if(ENEMYCH[ch]){const e=mkEnemy(ENEMYCH[ch],cx,cy);enemies.push(e);stats.totalK++;if(ch==='M'){bossRef=e;if(def.boss&&def.boss.hp){e.hp=e.mhp=Math.round(e.hp*def.boss.hp);}}continue;}
    if(ITEMCH[ch]){const type=ITEMCH[ch];items.push({x:cx,y:cy,type,taken:false});if(type.indexOf('key')!==0)stats.totalI++;continue;}
    if(ch==='n'){const b={x:cx,y:cy,hp:12,dead:false,r:.3,barrel:true};barrels.push(b);blockers.push(b);continue;}
    if(ch==='l'){blockers.push({x:cx,y:cy,r:.3,dead:false,pylon:true});continue;}
    ct[idx]=1;wtex[idx]=1;
  }
  fixCells(def);for(const t of(def.tele||[]))teleAt[t.y*MW+t.x]=t;
  bossName=(def.boss&&def.boss.name)||'ОПЕРАТОР БАШНИ';{const bl=$('bossLbl');if(bl)bl.textContent=bossName;}
  P.x=start[0];P.y=start[1];P.a=def.startA||0;P.vx=P.vy=0;P.keys={y:false,t:false,r:false};
  gunReset();sawReset(false);P.rl=null;P.cyc=null;P.rec=0;P.recv=0;P.dry=0;P.dryHeld=false;P.xh=0;P.hitT=0;P.heat=0;P.lastShot=-9;pts.length=0;tracers.length=0;
  P.cool=0;P.flash=0;P.kick=0;P.beam=0;P.low=0;P.swTo=-1;P.mel=null;P.rlG=null;P.pendSw=-1;P.cam=0;P.camV=0;P.dashV=0;P.autoT=0;P.lockT=0;P.drawing=false;P.melBuf=0;P.dashT=0;P.dashCD=0;P.inv=0;P.quad=0;P.god=0;P.haste=0;P.teleCD=0;P.hazT=.12;P.hurt=0;P.pick=0;P.hurtFace=0;
  if(restore){P.hp=restore.hp;P.armor=restore.armor;P.weapons=restore.weapons.slice();if(restore.found)P.found=restore.found.slice();P.ammo=restore.ammo.slice();P.cur=restore.cur;}
  else{
    for(let k=0;k<NW;k++){if(def.loadout.w[k])P.weapons[k]=true;if(k<NR&&P.weapons[k])P.ammo[k]=Math.max(P.ammo[k],def.loadout.ammo[k]);}
    if(def.loadout.ammo[4])P.ammo[4]=Math.max(P.ammo[4],def.loadout.ammo[4]);
    if(def.hpMin)P.hp=Math.max(P.hp,def.hpMin);
    if(!P.weapons[P.cur])P.cur=0;
  }
  fillClips();placeExtras(def);reinforce();
  snap={hp:P.hp,armor:P.armor,weapons:P.weapons.slice(),found:P.found.slice(),ammo:P.ammo.slice(),cur:P.cur};
  musPat=def.mus;musStep=0;
  const mc=$('mini');mc.width=MW*3;mc.height=MH*3;
  $('boss').style.display='none';
  msgBox.innerHTML='';msg(def.name);if(stats.totalS)msg('Секретов на уровне: '+stats.totalS);
  computeFlow();
}

/* ---------- клетки, коллизии, лучи ---------- */
function solidQ(cx,cy){
  if(cx<0||cy<0||cx>=MW||cy>=MH)return true;
  const i=cy*MW+cx,t=ct[i];if(t===0)return false;if(t===1)return true;
  return doors[dgrid[i]].open<.75;
}
function solidCell(cx,cy,who){
  if(cx<0||cy<0||cx>=MW||cy>=MH)return true;
  const i=cy*MW+cx,t=ct[i];if(t===0)return false;if(t===1)return true;
  const d=doors[dgrid[i]];if(d.open>=.75)return false;
  if(who===1)useDoor(d,'bump');else if(who===2&&d.auto)useDoor(d,'enemy');
  return true;
}
function canStand(x,y,r,who,fly){
  const x0=Math.floor(x-r),x1=Math.floor(x+r),y0=Math.floor(y-r),y1=Math.floor(y+r);
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)if(solidCell(cx,cy,who))return false;
  if(!fly)for(const b of blockers){if(b.dead)continue;const dx=x-b.x,dy=y-b.y,rr=r+b.r;if(dx*dx+dy*dy<rr*rr)return false;}
  return true;
}
function moveBy(o,dx,dy,r,who,fly){
  const nx=o.x+dx;if(canStand(nx,o.y,r,who,fly))o.x=nx;
  const ny=o.y+dy;if(canStand(o.x,ny,r,who,fly))o.y=ny;
}
function hasLOS(x1,y1,x2,y2){
  const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy),n=Math.ceil(d/.25);
  for(let i=1;i<n;i++){const t=i/n;if(solidQ(Math.floor(x1+dx*t),Math.floor(y1+dy*t)))return false;}
  return true;
}
function rayCell(ox,oy,dx,dy,max,thr){
  let mx=Math.floor(ox),my=Math.floor(oy);
  const ddx=dx===0?1e30:Math.abs(1/dx),ddy=dy===0?1e30:Math.abs(1/dy);
  let sx,sy,sdx,sdy;
  if(dx<0){sx=-1;sdx=(ox-mx)*ddx}else{sx=1;sdx=(mx+1-ox)*ddx}
  if(dy<0){sy=-1;sdy=(oy-my)*ddy}else{sy=1;sdy=(my+1-oy)*ddy}
  for(let g=0;g<120;g++){
    let d;
    if(sdx<sdy){d=sdx;sdx+=ddx;mx+=sx}else{d=sdy;sdy+=ddy;my+=sy}
    if(d>max)return null;
    if(mx<0||my<0||mx>=MW||my>=MH)return{dist:d,idx:-1};
    const i=my*MW+mx,t=ct[i];
    if(t===1)return{dist:d,idx:i};
    if(t===2&&doors[dgrid[i]].open<thr)return{dist:d,idx:i};
  }
  return null;
}
function rayDist(ox,oy,dx,dy,max){const h=rayCell(ox,oy,dx,dy,max,.75);return h?h.dist:max;}
function walkCell(cx,cy){
  if(cx<0||cy<0||cx>=MW||cy>=MH)return false;
  const i=cy*MW+cx,t=ct[i];if(t===0)return true;if(t===1)return false;
  const d=doors[dgrid[i]];return d.auto||d.open>.5;
}
function computeFlow(){
  flow.fill(INF);
  const sx=Math.floor(P.x),sy=Math.floor(P.y);if(sx<0||sy<0||sx>=MW||sy>=MH)return;
  const q=new Int32Array(MW*MH);let h=0,t=0;const s=sy*MW+sx;flow[s]=0;q[t++]=s;
  while(h<t){
    const c=q[h++],cx=c%MW,cy=(c/MW)|0,d=flow[c]+1;if(d>70)continue;
    for(let k=0;k<8;k++){
      const nx=cx+DX8[k],ny=cy+DY8[k];if(!walkCell(nx,ny))continue;
      if(k>=4&&(!walkCell(cx+DX8[k],cy)||!walkCell(cx,cy+DY8[k])))continue;
      const ni=ny*MW+nx;if(flow[ni]<=d)continue;flow[ni]=d;q[t++]=ni;
    }
  }
}

/* ---------- двери, переключатели, использование ---------- */
function openDoor(d){
  if(d.state===1||d.open>=.99)return;
  d.state=1;sfx('door');
  if(d.secret&&!d.found){d.found=true;stats.secrets++;msg('СЕКРЕТ НАЙДЕН!');sfx('secret');}
}
function useDoor(d,how){
  if(d.state===1||d.open>=.99)return;
  if(d.secret){if(how==='use')openDoor(d);return;}
  if(d.locked){if(how!=='enemy')doorMsg('Шлюз заблокирован — найди рычаг.');return;}
  if(d.key){
    if(how==='enemy')return;
    if(!P.keys[d.key]){doorMsg('Нужна '+KEYN[d.key]+' ключ-карта');sfx('deny');return;}
    d.auto=false;openDoor(d);return;
  }
  openDoor(d);
}
function occupied(d){
  const cx=d.x+.5,cy=d.y+.5;
  if(Math.hypot(P.x-cx,P.y-cy)<.85)return true;
  for(const e of enemies)if(!e.dead&&Math.hypot(e.x-cx,e.y-cy)<.85)return true;
  return false;
}
function updateDoors(dt){
  for(const d of doors){
    if(d.state===1){d.open+=dt*1.7;if(d.open>=1){d.open=1;d.state=2;d.t=0;}}
    else if(d.state===2&&d.auto){d.t+=dt;if(d.t>4&&!occupied(d)){d.state=3;}}
    else if(d.state===3){
      if(occupied(d)){d.state=1;}
      else{d.open-=dt*1.7;if(d.open<=0){d.open=0;d.state=0;}}
    }
  }
}
function useKey(){
  const dx=Math.cos(P.a),dy=Math.sin(P.a),h=rayCell(P.x,P.y,dx,dy,1.9,.99);
  if(!h||h.idx<0)return;
  const i=h.idx;
  if(ct[i]===2){useDoor(doors[dgrid[i]],'use');return;}
  if(swAt[i]){
    const s=swAt[i];if(s.on){msg('Переключатель уже активирован.');return;}
    s.on=true;wtex[i]=8;sfx('sw');msg(s.msg);
    for(const p of s.doors){const d=doors[dgrid[p[1]*MW+p[0]]];if(d){d.locked=false;d.auto=false;openDoor(d);}}
    return;
  }
  if(i===secretIdx){stats.secrets++;msg('СЕКРЕТНЫЙ ВЫХОД!');sfx('secret');finishLevel(true);return;}
  if(i===exitIdx){finishLevel();}
}
function openCell(p){const d=doors[dgrid[p[1]*MW+p[0]]];if(d){d.locked=false;d.auto=false;openDoor(d);}}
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

/* ---------- эффекты ---------- */
function addFx(frames,x,y,lift,h,life,fb){fxs.push({frames,x,y,lift,h,life,t:0});}
function spawnBoom(x,y,lift,h){addFx(BOOM,x,y,lift,h,.6);}
function hurtPlayer(amt,env){
  if(state!=='play'||P.inv>0||P.god>0||P.hp<=0)return;
  if(!env)amt*=D.dmg;
  const ab=Math.min(P.armor,amt*.5);P.armor-=ab;P.hp-=(amt-ab);
  P.hurt=Math.min(.7,.22+amt/50);P.hurtFace=.7;sfx('hurt');
  if(P.hp<=0){P.hp=0;die();}
}
function die(){
  loopsOff();P.rl=null;P.rlG=null;P.cyc=null;P.mel=null;P.pendSw=-1;
  state='dying';dyingT=0;sfx('die');mouseDown=false;
  if(document.exitPointerLock)try{document.exitPointerLock();}catch(e){}
}
function explode(x,y,rad,dmg,src){
  spawnBoom(x,y,.25,Math.min(2.6,rad*.9+.5));sfxAt('boom',x,y);emitNoise(x,y,16,false);
  shake=Math.max(shake,Math.max(0,1-Math.hypot(P.x-x,P.y-y)/10));
  for(const k of Object.keys(cracks)){const ci=+k,wx=ci%MW+.5,wy=((ci/MW)|0)+.5;if(Math.hypot(wx-x,wy-y)<rad+.8)crumble(ci);}
  if(src!==0){
    for(const e of enemies){
      if(e.dead)continue;const d=Math.hypot(e.x-x,e.y-y)-e.r;
      if(d<rad&&hasLOS(x,y,e.x,e.y))damageEnemy(e,dmg*(1-Math.max(d,0)/rad)*(e.type==='boss'?.8:1));
    }
    for(const b of barrels){if(b.dead)continue;const d=Math.hypot(b.x-x,b.y-y);if(d<rad)damageBarrel(b,dmg*(1-d/rad)+4);}
  }
  const d=Math.hypot(P.x-x,P.y-y)-.2;
  if(d<rad&&hasLOS(x,y,P.x,P.y))hurtPlayer(dmg*(1-Math.max(d,0)/rad)*(src===1?.5:1),src!==0);
}
function damageBarrel(b,amt){if(b.dead)return;b.hp-=amt;if(b.hp<=0){b.dead=true;explode(b.x,b.y,2.3,90,2);}}
/* ---- реакции врагов: обнаружение, слух, урон, смерть ----
   Состояния: idle (патруль/пост) → investigate (идёт к источнику шума) → chase (знает, где игрок; бой)
   → search (потерял цель: осматривает последнее известное место и окрестности) → idle (возвращается на пост). */
function spot(e){
  if(e.dead)return;const boss=e.type==='boss';
  e.state='chase';e.aw=1;e.lk=[P.x,P.y];e.seenT=0;e.react=boss?0:tele(.3);e.wind=0;e.slam=0;
  if(e.type==='sniper'){e.cs='peek';e.cover=null;}
  sfxAt(boss?'alert':(e.d.alert||'alert'),e.x,e.y);
  if(boss){msg(bossName+' АКТИВИРОВАН!');sfx('bossroar');}
  else if(D.share>0){   // сложные режимы: сосед слышит крик, но узнаёт лишь примерное направление
    for(const q of enemies){
      if(q===e||q.dead||q.type==='boss'||q.state==='chase')continue;
      if(Math.hypot(q.x-e.x,q.y-e.y)>6+4*D.share)continue;
      if(Math.random()<D.share)hear(q,P.x,P.y,2.2);
    }
  }
}
function wake(e){if(e.dead||e.state==='chase')return;spot(e);}
function hear(e,x,y,err){
  if(e.dead||e.type==='boss')return;
  const s=snapWalk(x+(Math.random()-.5)*2*err,y+(Math.random()-.5)*2*err);   // враг не знает точного места — только примерное
  if(e.state==='chase'){if(!e.los){e.lk=s;e.seenT=Math.min(e.seenT,D.lose*.5);}return;}
  e.lk=s;e.aw=Math.max(e.aw,.45);e.invT=0;
  if(e.state!=='investigate'){e.state='investigate';e.hes=tele(.35);e.wp=null;e.sWp=null;sfxAt('suspect',e.x,e.y);}
}
/* громкий звук (выстрел, удар, взрыв): слышат враги в радиусе по ДЛИНЕ ПУТИ (стены и закрытые двери глушат), радиус зависит от сложности */
function emitNoise(x,y,rad,fromPlayer){
  if(fromPlayer===undefined)fromPlayer=true;
  const R0=rad*D.hear;
  for(const e of enemies){
    if(e.dead)continue;
    let dd;
    if(fromPlayer){const ci=Math.floor(e.y)*MW+Math.floor(e.x);dd=(ci>=0&&ci<flow.length)?flow[ci]:INF;if(dd>=INF)continue;}
    else dd=Math.hypot(e.x-x,e.y-y)*(hasLOS(x,y,e.x,e.y)?1:1.7);
    if(dd>R0)continue;
    if(e.type==='boss'){if(e.state==='idle'&&dd<14)wake(e);continue;}
    hear(e,x,y,Math.min(3.2,dd*.16));
  }
}
function dropItem(x,y,type){items.push({x,y,type,taken:false,drop:true});}
function damageEnemy(e,amt,opt){
  if(e.dead)return;
  if(P.quad>0)amt*=4;
  e.hp-=amt/D.hp;e.pain=.12;
  if(e.type==='boss'){if(e.state==='idle')wake(e);}
  else if(e.state!=='chase'){if(e.los||Math.hypot(e.x-P.x,e.y-P.y)<3)spot(e);else hear(e,P.x,P.y,1.2);}
  if(e.hp<=0){killEnemy(e);return;}
  if(!(opt&&opt.quiet))sfxAt('hit',e.x,e.y);
  if(opt&&!opt.quiet){   // удар ближнего боя: гарантированная реакция — оглушение, отбрасывание, срыв атаки (кроме босса)
    if(e.type!=='boss'){
      e.stun=Math.max(e.stun,opt.stun*(e.d.hp>200?.5:1));e.atk=0;e.wind=0;e.slam=0;e.burst=0;
      e.kx=opt.ux*opt.kb*7;e.ky=opt.uy*opt.kb*7;
    }
  }else if(e.d.pc&&Math.random()<e.d.pc*Math.min(1,amt/12)){e.stun=.22;e.atk=0;e.wind=0;e.slam=0;e.burst=0;}
}
function killEnemy(e){
  e.dead=true;e.deathT=0;e.state='dead';stats.kills++;sfxAt(e.d.dsnd||'death',e.x,e.y);
  if(e.type==='gunner'&&Math.random()<.5)dropItem(e.x,e.y,'ammo0');
  else if(e.type==='sniper'&&Math.random()<.5)dropItem(e.x,e.y,P.weapons[2]?'ammo2':'ammo0');
  else if(e.type==='commander'){if(Math.random()<.5)dropItem(e.x,e.y,'med');msg('Диспетчер уничтожен — отряд без координации');}
  else if(e.type==='drone'&&Math.random()<.3)dropItem(e.x,e.y,P.weapons[2]?'ammo2':'ammo0');
  else if(e.type==='heavy')dropItem(e.x,e.y,Math.random()<.5?'med':(P.weapons[3]?'ammo3':'ammo1'));
  else if(e.type==='runner'&&Math.random()<.2)dropItem(e.x,e.y,'med');
  if(e.type==='boss'){e.fxT=0;$('boss').style.display='none';}
}

/* ---------- игрок: движение, оружие ---------- */
function updatePlayer(dt){
  const p=P;
  let turn=0;if(keys.ArrowLeft)turn-=1;if(keys.ArrowRight)turn+=1;
  p.a+=turn*2.7*dt;
  if(!locked){const nx=mouseNX-.5;if(Math.abs(nx)>.17)p.a+=Math.sign(nx)*(Math.abs(nx)-.17)*5*dt;}
  let fw=0,st=0;
  if(keys.KeyW||keys.ArrowUp)fw+=1;if(keys.KeyS||keys.ArrowDown)fw-=1;if(keys.KeyD)st+=1;if(keys.KeyA)st-=1;
  const cs=Math.cos(p.a),sn=Math.sin(p.a);
  let ix=cs*fw-sn*st,iy=sn*fw+cs*st;const il=Math.hypot(ix,iy);if(il>0){ix/=il;iy/=il;}
  const k=Math.min(1,dt*12);
  const ms=4.3*(p.haste>0?1.4:1)*(p.cur===SAW_K?SAW_SPEED:1);   // «Дружба» в руках: бегаем на 15% быстрее
  p.vx+=(ix*ms-p.vx)*k;p.vy+=(iy*ms-p.vy)*k;
  if(p.dashCD>0)p.dashCD-=dt;
  if(p.inv>0)p.inv-=dt;
  let vx=p.vx,vy=p.vy;
  if(p.dashT>0){p.dashT-=dt;vx=p.dx*13;vy=p.dy*13;p.vx=p.dx*5;p.vy=p.dy*5;}
  const steps=Math.max(1,Math.ceil(Math.hypot(vx,vy)*dt/.2));
  for(let s=0;s<steps;s++)moveBy(p,vx*dt/steps,vy*dt/steps,.25,1,false);
  const spd=Math.hypot(p.vx,p.vy);
  p.bobA+=((spd>.5?clamp(spd/4.3,.35,1.1):0)-p.bobA)*Math.min(1,dt*8);
  p.bobT+=dt*spd*1.9;
}
function tryDash(){
  if(state!=='play'||P.dashCD>0)return;
  let fw=0,st=0;if(keys.KeyW||keys.ArrowUp)fw+=1;if(keys.KeyS||keys.ArrowDown)fw-=1;if(keys.KeyD)st+=1;if(keys.KeyA)st-=1;
  if(!fw&&!st)fw=1;
  const cs=Math.cos(P.a),sn=Math.sin(P.a);let ix=cs*fw-sn*st,iy=sn*fw+cs*st;const l=Math.hypot(ix,iy)||1;
  P.dx=ix/l;P.dy=iy/l;P.dashT=.17;P.dashCD=1.5;P.inv=.2;sfx('dash');emitNoise(P.x,P.y,3);
}
/* ---- оружие: состояния, магазины, перезарядка, смена, ближний бой ----
   Запас патронов P.ammo[тип] — общий пул, как и раньше (он же показывается в слотах).
   У пистолета и винтовки добавлен магазин-ячейка P.clip[k] ≤ пула: выстрел тратит ровно 1 из обоих счётчиков,
   перезарядка ничего не создаёт и не удаляет — в момент «ячейка вставлена» магазин просто добирается из пула.
   Дробовик и ракетница магазина не имеют: после каждого выстрела идёт цикл (цевьё / досылка ракеты) внутри существующей скорострельности.
   Смена оружия — непрерывная величина P.low (0 — в руках, 1 — убрано): повторное нажатие в любой момент меняет цель БЕЗ скачка позы. */
function fillClips(){for(let k=0;k<NR;k++)P.clip[k]=(CLIP[k]&&P.weapons[k])?Math.min(CLIP[k],P.ammo[WEAPONS[k].ammo]):0;}
function switchTo(k){
  const p=P;if(k<0||k>=NW||!p.weapons[k])return;
  if(p.swTo>=0){                       // оружие уже убирается
    if(k===p.swTo)return;
    if(k===p.cur){                      // передумали: оружие плавно поднимается обратно, прерванная перезарядка продолжается с того же места
      p.swTo=-1;if(p.rlG&&p.rlG.k===p.cur)p.rl=p.rlG;p.rlG=null;return;}
    p.swTo=k;return;                    // просто меняем цель — позиция не прыгает
  }
  if(k===p.cur)return;
  if(p.mel&&p.mel.ph===1){p.pendSw=k;return;}    // активная фаза удара не прерывается — смена начнётся сразу после неё
  if(p.rl){p.rlG=p.rl;p.rl=null;}      // перезарядка «замораживается» для отрисовки (патроны не меняются)
  if(p.mel&&p.mel.ph===0)abortMelee();  // замах отменяется плавно, урона нет
  p.swTo=k;p.pendSw=-1;p.drawing=false;sfx('holster');
}
function autoSwitch(){
  for(const k of AUTOPRI)if(P.weapons[k]&&k!==P.cur&&!outOfAmmo(k)){switchTo(k);return;}
  if(!isMel(P.cur)&&P.weapons[4]&&P.swTo<0)switchTo(4);   // патронов нет совсем — достаём нож
}
function startReload(){
  if(isGun(P.cur))return gunReload(P.cur);
  const p=P,k=p.cur,cs=CLIP[k];
  if(state!=='play'||!cs||p.rl||p.cyc||p.low>0||p.swTo>=0)return false;
  if(p.clip[k]>=cs||p.ammo[WEAPONS[k].ammo]<=p.clip[k])return false;
  p.rl={k,t:0,e:0,dur:CFG[k].dur,ins:false,wasEmpty:p.clip[k]<1,f0:p.clip[k]/cs};
  return true;
}
function doInsert(r){
  if(r.ins)return;r.ins=true;const k=r.k;
  const n=Math.min(CLIP[k]-P.clip[k],P.ammo[WEAPONS[k].ammo]-P.clip[k]);if(n>0)P.clip[k]+=n;
}
function updateWeapon(dt){
  const p=P;swayUpdate(dt);
  if(p.cool>0)p.cool-=dt;
  // --- убирание / доставание ---
  if(p.swTo>=0){
    p.low=Math.min(1,p.low+dt/HOLS[p.cur]);
    if(p.low>=1){   // оружие полностью опущено (за краем экрана) — безопасный момент для смены
      gunOnSwitch();p.prevW=p.cur;p.cur=p.swTo;p.swTo=-1;p.rl=null;p.rlG=null;p.cyc=null;p.mel=null;p.rec=0;p.recv=0;p.flash=0;p.drawing=true;sfx('draw'+p.cur);p.found[p.cur]=true;weaponBanner(WEAPONS[p.cur].name,p.newTag===p.cur?'НОВОЕ ОРУЖИЕ':'');if(p.newTag===p.cur)p.newTag=-1;
    }
  }else if(p.low>0){
    p.low=Math.max(0,p.low-dt/DRAWT[p.cur]);
    if(p.low<=0&&p.drawing){p.drawing=false;sfx('ready'+p.cur);}
  }
  if(p.flash>0)p.flash-=dt;
  // пружина отдачи оружия (у каждого оружия своя); импульсы при очереди складываются, но размах ограничен
  const sp=isGun(p.cur)?GUNS[p.cur].rsp:RSP[Math.min(p.cur,3)];
  p.recv+=(-sp[0]*p.rec-sp[1]*p.recv)*dt;p.rec=clamp(p.rec+p.recv*dt,-.5,1.7);
  // отдача камеры — отдельная критически демпфированная пружина (без перерегулирования)
  p.camV+=(-CAM_W*CAM_W*p.cam-2*CAM_W*p.camV)*dt;p.cam=clamp(p.cam+p.camV*dt,-p.camCap,p.camCap);
  p.dashV+=((p.dashT>0?1:0)-p.dashV)*Math.min(1,dt*14);
  p.xh=Math.max(0,p.xh-dt*5);p.dry=Math.max(0,p.dry-dt);p.heat=Math.max(0,p.heat-dt*.6);if(p.hitT>0)p.hitT-=dt;
  if(p.melBuf>0)p.melBuf-=dt;
  if(p.autoT>0){p.autoT-=dt;if(p.autoT<=0&&state==='play'&&!isMel(p.cur)&&outOfAmmo(p.cur))autoSwitch();}
  // цикл после выстрела (цевьё дробовика / досылка ракеты)
  if(p.cyc){
    const c=p.cyc,tab=CYC[c.k];c.t+=dt;
    while(c.e<tab.ev.length&&c.t>=tab.ev[c.e][0]){const E=tab.ev[c.e++];if(p.swTo>=0)continue;if(E[1]==='pumpShell')spawnCase(1);else if(E[2]==='am'&&p.ammo[3]<1){}else sfx(E[1]);}
    if(c.t>=tab.dur||c.k!==p.cur)p.cyc=null;
  }
  // перезарядка: события привязаны ко времени сценария, а не к кадрам
  if(p.rl){
    const r=p.rl,cfg=CFG[r.k];r.t+=dt;
    while(r.e<cfg.ev.length&&r.t>=cfg.ev[r.e][0]){
      const E=cfg.ev[r.e++];if(E[2]==='ne'&&r.wasEmpty)continue;
      if(E[2]==='ins')doInsert(r);sfx(E[1]);
    }
    if(r.t>=r.dur||r.k!==p.cur){doInsert(r);p.rl=null;}
  }else if(CLIP[p.cur]&&p.cool<=0&&p.low<=0&&p.swTo<0&&!p.cyc&&p.clip[p.cur]<1&&poolOf(p.cur)>0)startReload();   // автоперезарядка — один раз, как только магазин пуст
  if(p.mel)updateMelee(dt);
  updatePts(dt);
  const held=mouseDown||keys.Space;
  sawUpdate(dt,held);
  if(isSaw(p.cur)){p.dryHeld=false;}
  else if(isGun(p.cur))gunUpdate(dt,held);
  else if(held||(p.melBuf>0&&isMel(p.cur)))tryFire();else p.dryHeld=false;
}
function tryFire(){
  const p=P;if(p.low>0||p.swTo>=0)return;
  if(isMel(p.cur)){tryMelee();return;}
  if(p.cool>0||p.rl)return;
  const k=p.cur,w=WEAPONS[k],cs=CLIP[k],pool=p.ammo[w.ammo];
  if(cs&&p.clip[k]<1&&pool>0){startReload();return;}
  if(pool<1){
    // пустой выстрел: сухой щелчок (свой у каждого оружия) только на новое нажатие, без вспышки, пули и отдачи
    if(!p.dryHeld){sfx(['empty','empty1','empty2','empty3'][k]);p.dry=.14;}
    p.dryHeld=true;p.cool=.2;autoSwitch();return;
  }
  p.ammo[w.ammo]--;if(cs)p.clip[k]--;
  p.cool=w.rate;p.flash=.08;p.kick=1;p.lastShot=gameClock;shotN++;
  p.fv=(p.fv+1+(Math.random()<.5?1:0))%3;p.rs=Math.random()<.5?-1:1;
  p.recv+=RSP[k][2];p.xh=Math.min(1,p.xh+XH[k]);
  if(shakeOn){shake=Math.max(shake,SHK[k]);p.camV+=CAMK[k][0]*CAM_W*2.718;p.camCap=CAMK[k][1];}
  sfx(w.snd);emitNoise(p.x,p.y,NOISE[k]);
  if(k===3){
    const c=Math.cos(p.a),s=Math.sin(p.a);
    projs.push({x:p.x+c*.4,y:p.y+s*.4,vx:c*14,vy:s*14,own:1,kind:'prock',dmg:110,splash:2.4,life:3,r:.15,trail:'rk'});
    spawnSmoke(5,true);
  }else hitscan(w);
  if(k===0)spawnCase(0);
  if(k===1)spawnSmoke(3,false);
  if(k===2)p.heat=Math.min(1,p.heat+.13);
  if(CYC[k])p.cyc={k,t:0,e:0};
  muzzleFx(k,muzzleXY(wpose()));
  if(p.ammo[w.ammo]<1&&p.cur!==0)p.autoT=.25;
}
/* ---- ближний бой ----
   Замах (wind, телеграф для анимации) → удар (act: урон засчитывается с доли hf, каждая цель — не более одного раза за взмах) → восстановление (rec).
   Зона: расстояние до края цели ≤ range, угол в пределах arc (с поправкой на радиус цели), прямая видимость без стен и закрытых дверей. */
function tryMelee(){
  const p=P;if(p.mel)return;
  const k=p.cur,mc=MEL[k];
  p.mel={k,ph:0,t:0,hit:[],side:p.msd,hs:0,landed:false,wall:false,from:null};p.msd=-p.msd;
  sfx(mc.windSnd);
}
function abortMelee(){const m=P.mel;if(!m||m.ph>=2)return;const mp=melPose();m.from=[mp.x,mp.y,mp.r];m.ph=3;m.t=0;}
function updateMelee(dt){
  const p=P,m=p.mel;if(!m)return;
  if(m.k!==p.cur){p.mel=null;return;}
  const mc=MEL[m.k];let step=dt;
  if(m.hs>0){m.hs-=dt;step=0;}            // «стоп-кадр» при попадании: удар ощущается весомо
  m.t+=step;
  if(m.ph===0){if(m.t>=mc.wind){m.ph=1;m.t=0;sfx(mc.swing);emitNoise(p.x,p.y,mc.noise);}}
  else if(m.ph===1){
    if(m.t>=mc.act*mc.hf)meleeHits(m,mc);
    if(m.t>=mc.act){m.ph=2;m.t=0;if(p.pendSw>=0){const k=p.pendSw;p.pendSw=-1;switchTo(k);}}
  }else if(m.ph===2){if(m.t>=mc.rec)p.mel=null;}
  else if(m.t>=.14)p.mel=null;
}
function meleeHits(m,mc){
  const p=P,cs=Math.cos(p.a),sn=Math.sin(p.a);let any=false;
  const inZone=(o)=>{
    const dx=o.x-p.x,dy=o.y-p.y,dist=Math.hypot(dx,dy)||.001;
    if(dist-o.r>mc.range)return null;
    if(Math.abs(angDiff(Math.atan2(dy,dx),p.a))>mc.arc/2+Math.atan2(o.r,Math.max(dist,.25)))return null;
    if(!hasLOS(p.x,p.y,o.x,o.y)||rayDist(p.x,p.y,dx/dist,dy/dist,dist)<dist-o.r-.05)return null;   // не бьём сквозь стены и закрытые двери
    return [dx/dist,dy/dist];
  };
  for(const e of enemies){
    if(e.dead||m.hit.indexOf(e)>=0)continue;
    const u=inZone(e);if(!u)continue;
    m.hit.push(e);any=true;
    damageEnemy(e,mc.dmg*(.95+Math.random()*.1),{kb:mc.kb,stun:mc.stun,ux:u[0],uy:u[1]});
    addFx(m.k===4?SPARKT:SPARK,e.x-u[0]*e.r,e.y-u[1]*e.r,.4,.22,.2);
    p.hitK=e.dead;p.hitT=.16;sfx(mc.hit);sfx(e.dead?'killmark':'hitmark');
  }
  for(const b of barrels){
    if(b.dead||m.hit.indexOf(b)>=0)continue;
    const u=inZone(b);if(!u)continue;
    m.hit.push(b);any=true;damageBarrel(b,mc.dmg*mc.barrel);addFx(SPARK,b.x-u[0]*b.r,b.y-u[1]*b.r,.3,.2,.2);sfxAt('metal',b.x,b.y);
  }
  if(any&&!m.landed){
    m.landed=true;m.hs=mc.hs;
    if(shakeOn){shake=Math.max(shake,mc.shake);p.camV+=mc.cam*CAM_W*2.718;p.camCap=5;}
  }
  if(!any&&!m.landed&&!m.wall){      // удар в стену: искры, лязг, небольшая отдача
    const wd=rayDist(p.x,p.y,cs,sn,mc.range+.15);
    if(wd<mc.range+.1){m.wall=true;if(m.k===5)hammerWall(p.x+cs*(wd+.1),p.y+sn*(wd+.1));m.hs=mc.hs*.6;addFx(SPARK,p.x+cs*(wd-.05),p.y+sn*(wd-.05),.4,.2,.2);sfx(mc.wall);if(shakeOn){p.camV+=mc.cam*.5*CAM_W*2.718;p.camCap=5;}}
  }
}
function hitscan(w){
  const p=P;
  for(let k=0;k<w.pellets;k++){
    const ang=p.a+(Math.random()*2-1)*w.spread,dx=Math.cos(ang),dy=Math.sin(ang);
    let bt=rayDist(p.x,p.y,dx,dy,40),best=null,kind=0;
    for(const e of enemies){
      if(e.dead)continue;const ex=e.x-p.x,ey=e.y-p.y,t=ex*dx+ey*dy;
      if(t<=0||t>=bt)continue;if(Math.abs(ex*dy-ey*dx)<e.r+.07){bt=t;best=e;kind=1;}
    }
    for(const b of barrels){
      if(b.dead)continue;const ex=b.x-p.x,ey=b.y-p.y,t=ex*dx+ey*dy;
      if(t<=0||t>=bt)continue;if(Math.abs(ex*dy-ey*dx)<b.r+.05){bt=t;best=b;kind=2;}
    }
    const hx=p.x+dx*bt,hy=p.y+dy*bt;
    const fall=p.cur===1?clamp(1.15-bt/14,.35,1):1;
    spawnTracer(ang);
    if(kind===1){
      damageEnemy(best,w.dmg*fall*(.9+Math.random()*.2));addFx(p.cur===2?SPARKT:SPARK,hx-dx*.2,hy-dy*.2,.4,.2,.2);
      if(p.hitT<=0)p.hitK=false;if(best.dead)p.hitK=true;p.hitT=.16;sfx(p.hitK?'killmark':'hitmark');
    }
    else if(kind===2){damageBarrel(best,w.dmg*fall);addFx(SPARK,hx-dx*.2,hy-dy*.2,.3,.2,.2);sfxAt('metal',best.x,best.y);}
    else addFx(p.cur===2?SPARKT:PUFF,hx-dx*.12,hy-dy*.12,.35,.22,.3);
  }
}

/* =====================================================================
   НОВОЕ ОРУЖИЕ · ЧАСТЬ 1 — «сок»: экранные частицы, лучи, свет от вспышек,
   «удар» зумом, зацикленные звуки (раскрутка, огонь, разряд), трассировка
   ===================================================================== */
const rnd=Math.random,rr=(a,b)=>a+(b-a)*Math.random();
const isMel=k=>k===4||k===5,isGun=k=>k>=6&&k<14;
const jp=[],jb=[],jl={r:255,g:200,b:100,a:0};
let zoom=0,zoomV=0;
const GLOW={};
function glowC(n,rgb){GLOW[n]=mkSpr(32,32,(g)=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.22,'rgba('+rgb+',.95)');gr.addColorStop(.55,'rgba('+rgb+',.32)');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(0,0,32,32);},1);}
glowC('o','255,130,30');glowC('y','255,220,90');glowC('c','50,240,225');glowC('v','170,80,255');glowC('m','255,70,220');glowC('r','255,50,30');glowC('w','255,255,255');
const SMK=mkSpr(32,32,(g)=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(70,62,58,.75)');gr.addColorStop(.6,'rgba(50,44,40,.35)');gr.addColorStop(1,'rgba(40,36,32,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);},2);

/* --- частицы экранного пространства --- */
function jAdd(o){o.t=0;if(jp.length>560)jp.shift();jp.push(o);return o;}
function jSpark(x,y,n,spd,col,life,grav,w){for(let i=0;i<n;i++){const a=rnd()*TAU,v=spd*(.3+rnd()*.9);jAdd({k:'st',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:life*(.6+rnd()*.7),c:Array.isArray(col)?col[i%col.length]:col,len:.035,w:w||1,g:grav||0,dr:1.8,add:1});}}
function jDir(x,y,n,ang,spread,spd,col,life,grav,w){for(let i=0;i<n;i++){const a=ang+(rnd()*2-1)*spread,v=spd*(.35+rnd()*.8);jAdd({k:'st',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:life*(.6+rnd()*.7),c:Array.isArray(col)?col[i%col.length]:col,len:.03,w:w||1,g:grav||0,dr:1.4,add:1});}}
function jSmoke(x,y,n,vx,vy,s0,s1,life,al){for(let i=0;i<n;i++)jAdd({k:'sm',x:x+(rnd()-.5)*5,y:y+(rnd()-.5)*3,vx:vx+(rnd()-.5)*14,vy:vy-rnd()*10,s0,s1,life:life*(.7+rnd()*.6),dr:.9,a:al||.8});}
function jGlow(x,y,c,s0,s1,life,vx,vy){return jAdd({k:'gl',x,y,vx:vx||0,vy:vy||0,c,s0,s1,life,add:1,a:1});}
function jRing(x,y,r0,r1,life,c,w){jAdd({k:'rg',x,y,vx:0,vy:0,s0:r0,s1:r1,life,c,w:w||2,add:1});}
function jBloom(r,g,b,a){jl.r=r;jl.g=g;jl.b=b;jl.a=Math.max(jl.a,a);}
function jPunch(z){if(shakeOn)zoomV+=z;}
const easeO=u=>1-(1-u)*(1-u);
function updateJuice(dt){
  for(let i=jp.length-1;i>=0;i--){
    const q=jp[i];q.t+=dt;if(q.t>=q.life){jp.splice(i,1);continue;}
    if(q.g)q.vy+=q.g*dt;if(q.dr){const f=Math.max(0,1-q.dr*dt);q.vx*=f;q.vy*=f;}
    q.x+=q.vx*dt;q.y+=q.vy*dt;
  }
  for(let i=jb.length-1;i>=0;i--){jb[i].t+=dt;if(jb[i].t>=jb[i].life)jb.splice(i,1);}
  jl.a=Math.max(0,jl.a-dt*3.6);
  zoomV+=(-zoom*300-zoomV*30)*dt;zoom=clamp(zoom+zoomV*dt,-.03,.08);
}
function jReset(){jp.length=0;jb.length=0;jl.a=0;zoom=0;zoomV=0;}
function drawBloom(){
  if(jl.a<.015)return;const g=cx2,a=Math.min(.7,jl.a);
  const gr=g.createRadialGradient(W/2,H*.4,4,W/2,H*.4,W*.75);
  const c=jl.r+','+jl.g+','+jl.b;gr.addColorStop(0,'rgba('+c+','+(a*.7).toFixed(3)+')');gr.addColorStop(.5,'rgba('+c+','+(a*.28).toFixed(3)+')');gr.addColorStop(1,'rgba('+c+',0)');
  g.save();g.globalCompositeOperation='lighter';g.fillStyle=gr;g.fillRect(0,0,W,H);g.restore();
}
function drawParticles(){
  const g=cx2;g.save();g.imageSmoothingEnabled=true;
  for(const q of jp){
    const u=q.t/q.life,k=q.k;
    g.globalCompositeOperation=q.add?'lighter':'source-over';
    if(k==='sq'){const s=Math.max(1,q.s0+(q.s1-q.s0)*u);g.globalAlpha=1-u*u;g.fillStyle=q.c;g.fillRect(Math.round(q.x-s/2),Math.round(q.y-s/2),Math.round(s),Math.round(s));}
    else if(k==='st'){g.globalAlpha=Math.min(1,(1-u)*1.4);g.strokeStyle=q.c;g.lineWidth=q.w;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*q.len,q.y-q.vy*q.len);g.stroke();}
    else if(k==='gl'){const s=q.s0+(q.s1-q.s0)*u;g.globalAlpha=Math.min(1,q.a*(1-u)*1.2);g.drawImage(GLOW[q.c].c,q.x-s/2,q.y-s/2,s,s);}
    else if(k==='rg'){const r=q.s0+(q.s1-q.s0)*easeO(u);g.globalAlpha=(1-u)*.9;g.strokeStyle=q.c;g.lineWidth=Math.max(.5,q.w*(1-u));g.beginPath();g.ellipse(q.x,q.y,r,r*(q.ey||1),0,0,TAU);g.stroke();}
    else if(k==='sm'){const s=q.s0+(q.s1-q.s0)*easeO(u);g.globalAlpha=q.a*(1-u)*(u<.1?u*10:1);g.drawImage(SMK.c,q.x-s/2,q.y-s/2,s,s);}
    else if(k==='fl'){   // огненная частица: белый → жёлтый → оранжевый → красный → дым
      const s=q.s0+(q.s1-q.s0)*Math.pow(u,.7),c=u<.18?'y':u<.55?'o':'r';
      g.globalAlpha=Math.min(1,(1-u)*q.a*1.6);g.drawImage(GLOW[c].c,q.x-s/2,q.y-s/2,s,s);
      if(u<.3){g.globalAlpha=(.3-u)*3*q.a;g.drawImage(GLOW.w.c,q.x-s*.2,q.y-s*.2,s*.4,s*.4);}
    }
  }
  g.restore();
}
/* --- лучи: рельсотрон (живёт в jb) --- */
function drawBeams(){
  const g=cx2;g.save();g.imageSmoothingEnabled=true;g.globalCompositeOperation='lighter';g.lineCap='round';
  for(const b of jb){
    const u=b.t/b.life,w=Math.pow(1-u,.55),dx=b.x1-b.x0,dy=b.y1-b.y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
    const line=(lw,col,al)=>{g.globalAlpha=al*w;g.strokeStyle=col;g.lineWidth=lw*w;g.beginPath();g.moveTo(b.x0,b.y0);g.lineTo(b.x1,b.y1);g.stroke();};
    line(22,'#1fb8d8',.14);line(12,'#4fe6ff',.28);line(6,'#bffcff',.55);line(2.4,'#ffffff',1);
    // двойная спираль вокруг луча
    for(let h=0;h<2;h++){
      g.globalAlpha=.85*w;g.strokeStyle=h?'#ff9cf0':'#7ff6ff';g.lineWidth=1.2;g.beginPath();
      for(let i=0;i<=48;i++){const s=i/48,amp=(1-s)*10*w+1.2,ph=s*46-b.t*70+h*Math.PI,o=Math.sin(ph)*amp;
        const x=b.x0+dx*s+nx*o,y=b.y0+dy*s+ny*o;i?g.lineTo(x,y):g.moveTo(x,y);}
      g.stroke();
    }
    // кольца-«рябь», бегущие от дула к цели
    for(let i=0;i<9;i++){
      const s=((i/9)+b.t*2.2)%1,x=b.x0+dx*s,y=b.y0+dy*s,r=Math.max(1.5,15*Math.pow(1-s,1.4));
      g.globalAlpha=.5*w*(1-s);g.strokeStyle='#cffcff';g.lineWidth=1;g.beginPath();g.ellipse(x,y,r,r*.55,Math.atan2(dy,dx)+Math.PI/2*0,0,TAU);g.stroke();
    }
    // вспышка в точке попадания
    g.globalAlpha=.9*w;const s=34*w+6;g.drawImage(GLOW.c.c,b.x1-s/2,b.y1-s/2,s,s);g.globalAlpha=w;const s2=s*.5;g.drawImage(GLOW.w.c,b.x1-s2/2,b.y1-s2/2,s2,s2);
  }
  g.restore();
}
/* --- молния «Тесла»: рваная ломаная, перерисовывается каждый кадр --- */
function bolt(g,x0,y0,x1,y1,seg,jit,w,al,cols){
  cols=cols||['#2a9bff','#7fe8ff','#ffffff'];
  const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  const pts=[[x0,y0]];
  for(let i=1;i<seg;i++){const s=i/seg,o=(rnd()*2-1)*jit*Math.min(1,s*4,(1-s)*4+.15);pts.push([x0+dx*s+nx*o,y0+dy*s+ny*o]);}
  pts.push([x1,y1]);
  const path=()=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();};
  g.strokeStyle=cols[0];g.globalAlpha=.22*al;g.lineWidth=w*4.5;path();
  g.strokeStyle=cols[1];g.globalAlpha=.6*al;g.lineWidth=w*2;path();
  g.strokeStyle=cols[2];g.globalAlpha=al;g.lineWidth=Math.max(.8,w*.8);path();
  return pts;
}
function drawZap(){
  const S=P.gs[13];if(!S||!S.zap||S.zap.length<2||P.cur!==13||P.low>.6)return;
  const g=cx2;g.save();g.imageSmoothingEnabled=true;g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
  const vy=shakeOn?clamp(Math.round(P.cam),-5,5):0;
  const pts=[];
  const m=gunMuzzle(wpose());pts.push([m[0],m[1]]);
  for(let i=1;i<S.zap.length;i++){const q=S.zap[i],sc=toScr(q.x,q.y,q.z);if(sc)pts.push([sc[0],sc[1]+vy,q.chain]);else if(q.end)pts.push([W/2,H/2+vy,q.chain]);}
  if(pts.length<2)return;
  const flick=.75+.25*Math.sin(gameClock*90);
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],main=!b[2];
    const n=main?3:2;
    for(let s=0;s<n;s++){
      const p=bolt(g,a[0]+(s?rr(-2,2):0),a[1]+(s?rr(-2,2):0),b[0],b[1],main?9:6,(main?7:5)*(s?1.5:1),main?(s?1.1:1.8):1.2,flick*(s?.55:1));
      if(main&&s===0&&rnd()<.7){   // боковая ветка
        const q=p[2+Math.floor(rnd()*(p.length-4))];if(q)bolt(g,q[0],q[1],q[0]+rr(-18,18),q[1]+rr(-12,16),5,4,.8,.65*flick);
      }
    }
    g.globalAlpha=.9*flick;const sz=16+rnd()*8;g.drawImage(GLOW.c.c,b[0]-sz/2,b[1]-sz/2,sz,sz);
  }
  g.restore();
}
function drawJuiceBack(){drawBloom();}
function drawJuiceFront(){drawBeams();drawZap();drawParticles();}

/* --- проекция точки мира на экран (как в drawSpr) --- */
function toScr(x,y,lift){
  const dx=x-P.x,dy=y-P.y,c=Math.cos(P.a),s=Math.sin(P.a),depth=dx*c+dy*s;
  if(depth<.15)return null;const lat=-s*dx+c*dy;
  return[W/2+lat/depth*FOC,H/2+FOC*(.5-lift)/depth,depth];
}
/* --- трассировка луча: стены, враги, бочки (по порядку расстояния) --- */
function traceRay(ang,maxD){
  const dx=Math.cos(ang),dy=Math.sin(ang),wall=rayDist(P.x,P.y,dx,dy,maxD),hits=[];
  for(const e of enemies){if(e.dead)continue;const ex=e.x-P.x,ey=e.y-P.y,t=ex*dx+ey*dy;if(t<=0||t>=wall)continue;if(Math.abs(ex*dy-ey*dx)<e.r+.07)hits.push({kind:1,o:e,t});}
  for(const b of barrels){if(b.dead)continue;const ex=b.x-P.x,ey=b.y-P.y,t=ex*dx+ey*dy;if(t<=0||t>=wall)continue;if(Math.abs(ex*dy-ey*dx)<b.r+.05)hits.push({kind:2,o:b,t});}
  hits.sort((a,b)=>a.t-b.t);
  return{dx,dy,wall,hits};
}
function hitMark(e){const p=P;if(p.hitT<=0)p.hitK=false;if(e.dead)p.hitK=true;p.hitT=.16;sfx(p.hitK?'killmark':'hitmark');}
const aimAng=(spread)=>P.a+(rnd()*2-1)*(spread||0);
/* дальность до точки на экране: точка прицеливания по горизонту */
function aimScreen(ang){return[W/2+Math.tan(ang-P.a)*FOC,H/2];}

/* --- зацикленные звуки (раскрутка, пламя, разряд, зарядка) --- */
const LP={};
function loopStart(id){
  if(!AC||!sfxBus||muted)return null;
  let L=LP[id];if(L&&!L.dead)return L;
  const g=AC.createGain();g.gain.value=0;g.connect(sfxBus);
  if(rvIn){const s=AC.createGain();s.gain.value=.22;g.connect(s);s.connect(rvIn);L={s}}else L={};
  L.g=g;L.nodes=[];L.dead=false;L.id=id;
  const osc=(type,f,dest)=>{const o=AC.createOscillator();o.type=type;o.frequency.value=f;if(dest)o.connect(dest);L.nodes.push(o);return o;};
  const nz=(dest,type,f,q)=>{const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;if(q)fl.Q.value=q;s.connect(fl);fl.connect(dest);L.nodes.push(s);return fl;};
  const gn=(v,dest)=>{const x=AC.createGain();x.gain.value=v;if(dest)x.connect(dest);return x;};
  if(id==='mini'){
    // раскрутка: мягкий низкий гул мотора (через фильтр — без пронзительного воя) + шелест стволов + тихая трещотка шестерён
    L.mf=AC.createBiquadFilter();L.mf.type='lowpass';L.mf.frequency.value=200;L.mf.Q.value=.6;L.mf.connect(g);
    L.wg=gn(0,L.mf);L.a=osc('triangle',34,L.wg);L.b=osc('sine',17,gn(.7,L.wg));
    L.ng=gn(0,g);L.nb=nz(L.ng,'bandpass',320,.9);
    L.rg=gn(0,g);{const gt=gn(.5,L.rg);L.rl=osc('square',5,gn(.5,gt.gain));nz(gt,'bandpass',1500,1.1);}
    L.fg=gn(0,g);const gate=gn(.5,L.fg);L.lfo=osc('square',20,gn(.5,gate.gain));          // стрельба: шум, «рубленый» частотой очереди
    L.nf=nz(gate,'bandpass',1500,.8);const t2=gn(.5,L.fg);L.thump=osc('sine',55,t2);
  }else if(id==='saw'){
    // двухтактный двигатель: пульсирующий низкий рык (амплитудная модуляция) + шорох цепи + грызня пилы по цели
    L.lp=AC.createBiquadFilter();L.lp.type='lowpass';L.lp.frequency.value=650;L.lp.Q.value=.8;L.lp.connect(g);
    L.ag=gn(.55,L.lp);L.o1=osc('sawtooth',50,L.ag);L.o2=osc('square',100,gn(.28,L.ag));L.lfo=osc('triangle',19,gn(.4,L.ag.gain));
    L.cg=gn(0,g);nz(L.cg,'bandpass',2600,.9);
    L.kg=gn(0,g);L.kn=nz(L.kg,'bandpass',1100,1.2);
  }else if(id==='flame'){
    L.nf=nz(g,'lowpass',900,.6);const hi=gn(.5,g);const gate=gn(.6,hi);L.lfo=osc('square',13,gn(.5,gate.gain));nz(gate,'highpass',2500);
    const lo=gn(.6,g);L.rum=osc('sawtooth',48,lo);
  }else if(id==='tesla'){
    const am=gn(.6,g);L.o1=osc('sawtooth',110,am);L.o2=osc('square',221,gn(.5,am));L.lfo=osc('square',50,gn(.4,am.gain));
    const cr=gn(.5,g);const gate=gn(.5,cr);L.l2=osc('square',23,gn(.5,gate.gain));nz(gate,'highpass',4000);
  }else if(id==='rail'){
    L.a=osc('sawtooth',90,gn(.5,g));L.b=osc('sine',45,gn(.9,g));L.c=osc('square',180,gn(.12,g));nz(g,'bandpass',2600,3);
  }
  L.nodes.forEach(n=>{try{n.start();}catch(e){}});
  LP[id]=L;return L;
}
function loopSet(L,vol,tc){if(L&&!L.dead)L.g.gain.setTargetAtTime(Math.max(0,vol),AC.currentTime,tc||.04);}
function loopP(param,v,tc){if(param)param.setTargetAtTime(v,AC.currentTime,tc||.05);}
function loopStop(id,fade){
  const L=LP[id];if(!L||L.dead)return;L.dead=true;delete LP[id];
  try{L.g.gain.setTargetAtTime(0,AC.currentTime,fade||.05);}catch(e){}
  setTimeout(()=>{L.nodes.forEach(n=>{try{n.stop();}catch(e){}});try{L.g.disconnect();if(L.s)L.s.disconnect();}catch(e){}},500);
}
function loopsOff(){for(const id of Object.keys(LP))loopStop(id,.03);}

/* --- звуки нового оружия --- */
Object.assign(SFX,{
  revolver(){noise(.01,.75,12000,4500,'highpass');noise(.08,.6,6500,1400,'highpass');noise(.34,.6,2600,110);tone('sine',160,36,.42,.9);tone('sawtooth',460,70,.12,.3);tone('square',95,40,.26,.2,.01);
    noise(.9,.2,900,110,'bandpass',.05);tone('triangle',2400,700,.06,.06,.03);},
  revOpen(){noise(.04,.22,4500,1500,'highpass');tone('square',520,260,.05,.12);tone('triangle',760,380,.05,.08,.05);noise(.1,.1,1800,700,'bandpass',.05);},
  revEject(){noise(.05,.25,3500,1200,'highpass');for(let i=0;i<6;i++)tone('triangle',3200+Math.random()*1800,2500,.05,.05,.08+i*.045);},
  revLoad(){noise(.08,.18,1500,500,'bandpass');tone('square',620,300,.04,.1,.03);tone('sine',140,70,.1,.28,.06);tone('triangle',2600,2000,.04,.05,.11);},
  revClose(){noise(.03,.32,5000,1800,'highpass');tone('square',420,150,.06,.2);tone('sine',120,50,.12,.35);},
  revSpin(){for(let i=0;i<9;i++)tone('square',1900-i*90,1500-i*80,.012,.05,i*(.02+i*.006));},
  double(){noise(.01,.8,12000,4000,'highpass');noise(.09,.7,6000,1500,'highpass');noise(.42,.75,2800,120);tone('sine',92,24,.6,1);tone('sawtooth',210,40,.26,.38);tone('square',60,30,.4,.25,.01);noise(1,.2,1000,110,'bandpass',.06);},
  dblOpen(){tone('square',200,120,.09,.14);noise(.1,.22,2200,700,'bandpass');tone('sine',110,70,.1,.2,.06);noise(.03,.2,4500,1500,'highpass',.1);},
  dblEject(){tone('sine',380,190,.07,.12);noise(.06,.2,2500,800,'bandpass');tone('sine',460,210,.06,.08,.1);tone('sine',300,150,.08,.07,.19);},
  dblLoad(){noise(.06,.2,1800,600,'bandpass');tone('sine',150,80,.1,.3,.02);tone('square',300,160,.04,.1,.06);tone('sine',140,70,.1,.28,.16);},
  dblClose(){noise(.04,.4,5000,1500,'highpass');tone('square',260,80,.09,.3);tone('sine',90,40,.2,.6);noise(.12,.25,1200,300,'bandpass');},
  miniShot(){noise(.012,.28,9000,3000,'highpass');tone('sine',140,60,.05,.16);},
  miniClick(){tone('square',200,120,.03,.1);noise(.03,.15,3000,900,'highpass');},
  miniWind(){tone('square',150,80,.04,.05);tone('triangle',30,95,.7,.07);noise(.55,.035,250,750,'bandpass',.05,1);},
  gren(){noise(.02,.45,5000,1200,'highpass');tone('sine',210,45,.3,.85);tone('triangle',520,130,.22,.3);noise(.3,.35,1800,200);tone('square',110,50,.12,.2,.02);noise(.8,.14,700,120,'bandpass',.05);},
  drumTick(){tone('square',900,500,.025,.09);noise(.02,.15,5000,2000,'highpass');tone('square',700,380,.02,.06,.07);},
  gclink(){tone('triangle',1500,800,.05,.1);noise(.04,.12,3500,1200,'bandpass');tone('sine',200,110,.06,.12);},
  plasma(){tone('sawtooth',2200,180,.2,.22);tone('sine',1000,90,.26,.4);noise(.12,.22,6500,700,'bandpass');tone('square',3400,500,.05,.08);tone('triangle',420,60,.2,.2,.02);noise(.4,.1,3000,500,'bandpass',.05,2);},
  plasmaHit(){noise(.18,.4,4000,300,'bandpass',0,1.4);tone('sine',300,60,.2,.38);tone('sawtooth',1400,200,.12,.14);},
  overheat(){noise(.9,.34,6500,2200,'highpass');tone('sawtooth',900,120,.5,.14);tone('sine',70,40,.4,.35);},
  vent(){noise(.8,.3,7000,2500,'highpass');noise(.8,.14,1500,500,'bandpass');tone('sine',55,35,.5,.2);},
  railFire(){noise(.01,.8,13000,5000,'highpass');noise(.9,.55,7000,260,'bandpass',0,1);tone('sine',62,20,1,1);tone('sawtooth',2800,70,.6,.3);tone('triangle',4200,420,.5,.2,.01);tone('square',180,40,.5,.2,.02);noise(1.4,.22,1200,100,'bandpass',.08);tone('sine',1200,3000,.3,.08,.05);},
  railAbort(){tone('sawtooth',1200,150,.3,.1);noise(.3,.12,5000,800,'bandpass');},
  railVent(){noise(1.1,.32,6000,1800,'highpass');tone('square',320,200,.04,.1,.1);tone('square',280,180,.04,.1,.3);tone('sine',60,40,.5,.3);noise(.3,.14,900,300,'bandpass',.5);},
  flameStart(){noise(.35,.5,300,2400,'bandpass',0,1);tone('sine',75,38,.35,.5);noise(.02,.4,6000,1500,'highpass');},
  flameEnd(){noise(.25,.25,2000,250,'bandpass');tone('sine',90,45,.2,.2);},
  teslaStart(){noise(.12,.3,7000,2000,'highpass');tone('sawtooth',140,900,.14,.14);tone('square',3000,1200,.05,.08);},
  teslaEnd(){noise(.2,.15,5000,800,'highpass');tone('sawtooth',500,80,.2,.1);},
  burn(){noise(.2,.12,2500,600,'bandpass');}
});
{ // доставание/«готово» для новых слотов
  const dr=[()=>{noise(.07,.18,3000,1000,'bandpass');tone('square',260,150,.05,.1);tone('sine',120,70,.09,.2,.03);},
    ()=>{noise(.12,.22,1800,500,'bandpass');tone('square',140,80,.08,.14);tone('sine',80,45,.12,.26,.06);},
    ()=>{tone('sawtooth',80,160,.25,.1);noise(.18,.15,900,300,'bandpass');tone('sine',65,40,.14,.28,.1);},
    ()=>{noise(.14,.2,1500,500,'bandpass');tone('sine',75,45,.16,.26,.02);tone('square',190,110,.06,.1,.07);},
    ()=>{tone('sine',500,1100,.14,.07);noise(.06,.14,4500,1800,'highpass');tone('sine',100,60,.1,.16,.04);},
    ()=>{tone('sawtooth',100,400,.3,.08);noise(.1,.18,2200,700,'bandpass');tone('sine',60,35,.16,.3,.06);},
    ()=>{noise(.16,.2,1200,400,'bandpass');tone('triangle',150,100,.14,.1);tone('sine',70,40,.14,.2,.05);},
    ()=>{tone('sine',700,1800,.16,.06);tone('triangle',1400,2600,.12,.04,.03);noise(.1,.12,6000,2500,'highpass');}];
  const rd=[()=>{tone('square',240,90,.04,.09);noise(.02,.12,5000,2000,'highpass');},()=>{tone('square',210,80,.05,.12);tone('sine',110,55,.08,.18);},
    ()=>{tone('sine',120,70,.08,.15);noise(.03,.1,2500,900,'highpass');},()=>{tone('square',350,190,.04,.1);tone('sine',90,45,.1,.2);},
    ()=>{tone('sine',900,1700,.09,.07);tone('sine',1800,1800,.04,.04,.08);},()=>{tone('sine',500,2200,.2,.07);tone('sine',90,60,.12,.15,.1);},
    ()=>{tone('square',150,80,.05,.1);noise(.04,.1,1500,500,'bandpass');},()=>{tone('sine',1200,2400,.1,.06);noise(.03,.1,5000,2000,'highpass');}];
  for(let i=0;i<8;i++){SFX['draw'+(6+i)]=dr[i];SFX['ready'+(6+i)]=rd[i];}
}
Object.assign(SFXV,{revolver:[.06,.03],double:[.05,.03],miniShot:[.15,.1],gren:[.05,.03],plasma:[.1,.07],gclink:[.2,.1],plasmaHit:[.15,.08],revEject:[.05,.03]});
Object.assign(RVT,{revolver:.3,double:.4,gren:.3,plasma:.2,railFire:.45,plasmaHit:.15,overheat:.1});
Object.assign(RVT2,{revolver:.3,double:.4,gren:.35,plasma:.12,railFire:.55});
Object.assign(SFXMIN,{miniShot:.045,gclink:.08,plasmaHit:.04,burn:.2,miniClick:.06});
Object.assign(PRI,{revolver:3,double:3,gren:3,plasma:3,railFire:3,plasmaHit:2,flameStart:3});

/* =====================================================================
   НОВОЕ ОРУЖИЕ · ЧАСТЬ 2 — пиксель-арт: слои спрайтов (кадр 112×96), предметы, спрайты эффектов
   ===================================================================== */
const C2={w0:'#2e170a',w1:'#5e3016',w2:'#8c4c24',w3:'#c07a3c',v0:'#1e0836',v1:'#4a1c8c',v2:'#a24cf0',v3:'#ecc8ff',
  b0:'#6a4a10',b1:'#c8962a',b2:'#ffd870',b3:'#fff0b0',rd0:'#7a1a12',rd1:'#c83a2a',rd2:'#ff7a60',cu0:'#5a2a10',cu1:'#b8642a',cu2:'#f0a060',
  gr0:'#27301a',gr1:'#5d6b3a',gr2:'#9aaa66',or1:'#ff8a1a',or2:'#ffd070'};
const ELO=(g,c,x,y,rx,ry)=>{EL(g,OL,x,y,rx+1,ry+1);EL(g,c,x,y,rx,ry);};
const glove=(g,pts,hi)=>{PGO(g,C.g1,pts);if(hi)PG(g,C.g2,hi);};
/* рукава двух рук для двуручного оружия */
function twoHands(g,lx){   // lx — положение левой кисти
  PGO(g,C.sl0,[56,96,112,96,112,78,94,62,76,66]);PG(g,C.sl1,[62,96,100,96,100,80,92,68,80,72]);R(g,C.t2,92,82,3,14);
  PGO(g,C.g1,[60,70,84,62,94,68,88,96,56,96]);PG(g,C.g2,[64,74,80,66,86,68,66,76]);R(g,C.g0,62,82,28,1);R(g,C.g0,62,88,26,1);
}
/* ===== 6. РЕВОЛЬВЕР «ШЕРИФ» ===== */
function rvFrame(g){
  OB(g,51,0,10,34,C.s2,C.s4,C.s0);R(g,C.s1,58,2,2,30);R(g,'#06080c',53,0,6,3);R(g,C.s3,53,6,1,24);R(g,OL,55,0,2,2);R(g,C.y1,55,0,2,1);
  OB(g,53,30,6,16,C.s1,C.s3,C.s0);
  PGO(g,C.s2,[34,48,78,48,82,58,82,72,30,72,30,58]);PG(g,C.s4,[36,49,50,49,40,60,32,60]);PG(g,C.s0,[70,49,78,49,82,58,82,72,74,72]);
  R(g,C.s1,32,62,48,2);R(g,C.y1,36,67,40,1);R(g,C.y0,36,68,40,1);
  OB(g,49,43,14,6,C.s1,C.s3,C.s0);R(g,'#06080c',54,44,4,4);
  R(g,OL,44,72,24,2);
}
function rvHam(g){PGO(g,C.s1,[50,72,62,72,63,62,60,54,52,54,49,62]);R(g,C.s3,52,55,8,1);for(let x=52;x<61;x+=2)R(g,OL,x,56,1,3);PG(g,C.s3,[51,64,55,64,53,72,50,72]);}
function rvLoader(g){   // скоростной заряжатель: диск + 6 патронов
  OB(g,46,30,20,8,C.s1,C.s3,C.s0);R(g,C.y1,48,33,16,2);
  for(let i=0;i<5;i++){const x=47+i*4;R(g,OL,x,38,4,15);R(g,C2.b1,x+1,38,2,13);R(g,C2.b2,x+1,38,1,13);R(g,C2.or1,x+1,50,2,3);}
}
/* ===== 7. ДВУСТВОЛКА «ДУПЛЕТ» (горизонтальная, вид сзади-сверху) =====
   Слои: hand — приклад и правая рука, bar — два ствола с планкой и цевьём (откидываются при перезарядке), recv — колодка с рычагом,
   hl — левая рука на цевье, shell/hs — патроны. Оси стволов x=47 и x=65 (дульный срез и вспышка берутся оттуда). */
function dbBarrels(g){
  // деревянное цевьё (под стволами, выступает по бокам)
  PGO(g,LGx(g,32,80,WOODG),[38,28,74,28,80,52,32,52]);
  grain(g,[[42,30,38,52],[47,30,44,52],[66,30,69,52],[71,30,75,52]],'#1c0d06',.5);
  // левый и правый стволы — воронёные цилиндры, к казённику расходятся
  PGO(g,LGx(g,39,54,STEELG),[41,0,53,0,52.5,52,36,52]);
  PGO(g,LGx(g,58,73,STEELG),[59,0,71,0,76,52,59.5,52]);
  // дульные срезы
  for(const x of [41,59]){PG(g,'#030406',[x+.4,.4,x+11.6,.4,x+11.9,3.2,x+.1,3.2]);R(g,'#9aa8ba',x+1,3,10,1);}
  // межствольная планка: матовая, с насечкой
  PGO(g,LGx(g,52,60,[[0,'#2a323d'],[.3,'#aab8ca'],[.5,'#d6e0ee'],[.7,'#8a98ac'],[1,'#222a34']]),[53,0,59,0,60,52,52,52]);
  for(let y=5;y<50;y+=3)R(g,'rgba(10,14,20,.5)',54,y,4,1);
  // мушка (латунь)
  R(g,OL,54.5,-1,3,3);R(g,'#ffd870',55,0,2,2);R(g,'#fff6c0',55,0,1,1);
  // соединительные хомуты
  for(const y of [14,34]){OB(g,48,y,16,4,'#3e4856','#9aa8ba','#10141a');}
  // стальная пятка цевья
  OB(g,36,26,40,3,'#3e4856','#aebccc','#10141a');
  // блики по стволам
  PG(g,'rgba(225,235,250,.45)',[44,4,45.2,4,44,50,42.6,50]);PG(g,'rgba(225,235,250,.45)',[62,4,63.2,4,64,50,62.6,50]);
}
function dbRecv(g){
  // колодка: узорная «цветная закалка», расширяется к стрелку
  PGO(g,LGx(g,22,90,[[0,'#10161c'],[.12,'#3b4a5e'],[.3,'#7586a0'],[.5,'#56667e'],[.75,'#3a4658'],[1,'#0a0d12']]),[34,48,78,48,90,60,92,72,20,72,22,60]);
  // боковые замковые доски с гравировкой
  for(const sx of [0,1]){
    const x=sx?64:26,w=22;PG(g,'rgba(210,222,240,.22)',[x+2,56,x+w-2,56,x+w,66,x,66]);
    g.save();g.strokeStyle='rgba(215,225,240,.55)';g.lineWidth=.7;g.beginPath();g.moveTo(x+3,58);g.bezierCurveTo(x+8,53,x+14,62,x+19,57);g.stroke();g.beginPath();g.moveTo(x+3,63);g.bezierCurveTo(x+8,59,x+14,67,x+19,62);g.stroke();g.restore();
  }
  // верхний рычаг-ключ (латунь)
  PGO(g,LGx(g,50,62,[[0,'#6a4a10'],[.4,'#ffe08a'],[.7,'#c8962a'],[1,'#5a3a08']]),[54,52,58,52,61,66,51,66]);
  R(g,'#fff6c0',55,53,1,10);
  // хвостовик с предохранителем и мушка-канавка
  PGO(g,LGx(g,46,66,STEELG),[50,64,62,64,64,72,48,72]);R(g,'#d8452a',55,67,2,2);
  // стыки колодки со стволами (шарнир)
  R(g,OL,36,48,40,1);R(g,'#aebccc',36,49,40,1);
  for(const x of [30,82]){CI(g,OL,x,66,2.2);CI(g,'#aab6c6',x,65.6,1.4);}
}
function dbHandL(g){   // левая рука: ладонь под цевьём, пальцы загнуты на правый край, большой палец сверху слева
  PGO(g,C.sl0,[0,96,34,96,38,76,18,60,0,66]);PG(g,C.sl1,[4,96,26,96,28,80,14,68,4,72]);R(g,C.t2,6,84,3,12);
  PGO(g,LGx(g,10,52,[[0,C.g0],[.35,C.g2],[1,C.g1]]),[14,56,26,46,46,46,54,58,48,70,30,74,14,68]);
  PG(g,C.g3,[18,55,28,48,44,48,30,54]);
  for(const y of [60,66])R(g,C.g0,18,y,28,1);
  // большой палец вдоль левого края цевья
  PGO(g,C.g2,[28,26,40,22,46,28,40,42,30,40]);PG(g,C.g3,[30,27,38,24,42,28,34,32]);R(g,C.g0,32,36,8,1);
  // загнутые пальцы на правой части цевья
  for(let i=0;i<4;i++){const y=34+i*6;PGO(g,C.g1,[50,y,66,y+1,72,y+3,66,y+7,50,y+6]);PG(g,C.g2,[52,y+1,64,y+1,68,y+2,52,y+3]);}
}
function dbShell(g){
  // красная гильза с латунным донцем и закруткой
  R(g,OL,-1,-1,12,24);
  PG(g,LGx(g,0,10,[[0,C2.rd0],[.35,C2.rd2],[.7,C2.rd1],[1,C2.rd0]]),[0,0,10,0,10,15,0,15]);
  R(g,C2.rd0,1,1,8,1);R(g,OL,2,0,6,1);
  PG(g,LGx(g,0,10,[[0,C2.b0],[.35,C2.b3],[.7,C2.b1],[1,C2.b0]]),[0,15,10,15,10,22,0,22]);R(g,C2.b0,0,15,10,1);R(g,OL,4,19,2,2);
}
function dbHandShells(g){   // левая рука с двумя патронами (приходит справа)
  artSideHand(g,62,38);
  for(const x of [40,53]){OB(g,x+8,16,10,22,C2.rd1,C2.rd2,C2.rd0);R(g,C2.b1,x+8,30,10,8);R(g,C2.b2,x+8,30,10,1);R(g,C2.b0,x+8,37,10,1);R(g,C2.rd0,x+8,16,10,2);}
}
/* ===== 8. МИНИГАН «УРАГАН» ===== */
function mgBody(g){
  PGO(g,C.s1,[22,34,90,34,98,46,98,70,14,70,14,46]);PG(g,C.s3,[24,35,52,35,40,46,16,46]);PG(g,C.s0,[80,35,90,35,98,46,98,70,86,70]);
  for(let i=0;i<9;i++)PG(g,i&1?OL:C.y1,[22+i*8,70,30+i*8,70,34+i*8,60,26+i*8,60]);
  R(g,OL,38,42,36,12);R(g,'#0b1418',39,43,34,10);R(g,C.t2,41,45,12,2);R(g,C.t1,41,49,22,2);R(g,C.y1,66,45,4,6);
  OB(g,76,22,28,26,C2.gr1,C2.gr2,C2.gr0);R(g,C.y1,82,28,16,3);R(g,C.y0,82,30,16,1);R(g,OL,80,38,20,3);    // патронный бокс
}
function mgHands(g){
  PGO(g,C.sl0,[0,96,30,96,34,74,14,64,0,70]);PG(g,C.sl1,[4,96,24,96,28,78,12,70,4,74]);R(g,C.t2,6,82,3,14);
  PGO(g,C.g1,[10,48,30,42,42,50,40,72,28,80,8,74]);PG(g,C.g2,[12,50,28,44,32,48,16,54]);R(g,C.g0,14,58,24,1);R(g,C.g0,14,66,22,1);
  PGO(g,C.sl0,[64,96,112,96,112,80,98,66,82,74]);PG(g,C.sl1,[72,96,108,96,108,82,96,72,84,78]);R(g,C.t2,100,84,3,12);
  PGO(g,C.g1,[70,62,92,56,100,64,98,88,86,96,66,92]);PG(g,C.g2,[72,64,90,58,94,62,76,68]);R(g,C.g0,72,74,24,1);R(g,C.g0,72,82,22,1);
  OB(g,92,50,8,12,C.s1,C.s3,C.s0);
}
/* ===== 9. ГРАНАТОМЁТ «БАРАБАН» ===== */
function glBarrel(g){
  OB(g,38,0,36,30,C.s2,C.s4,C.s0);R(g,C.s1,66,2,6,26);R(g,C.s3,42,3,1,24);
  EL(g,OL,56,2,17,5);EL(g,'#050508',56,2,15,3.6);R(g,C.y1,40,16,32,3);R(g,C.y0,40,18,32,1);
  for(let x=44;x<70;x+=6)R(g,OL,x,22,2,6);
  OB(g,53,-2,6,5,C.s1,C.s3,C.s0);
}
function glFrame(g){
  PGO(g,C.s1,[26,56,86,56,92,66,92,76,20,76,20,66]);PG(g,C.s3,[28,57,52,57,40,66,22,66]);PG(g,C.s0,[78,57,86,57,92,66,92,76,82,76]);
  R(g,C.y1,28,70,56,2);R(g,C.y0,28,72,56,1);
  OB(g,46,48,20,8,C.s2,C.s4,C.s0);R(g,'#06080c',50,50,12,4);R(g,C.t2,52,50,8,1);
}
function glHands(g){
  PGO(g,C.sl0,[60,96,112,96,112,76,96,62,76,70]);PG(g,C.sl1,[68,96,106,96,106,78,94,68,80,74]);R(g,C.t2,98,82,3,14);
  PGO(g,C.g1,[58,72,86,64,94,72,88,96,56,96]);PG(g,C.g2,[62,76,82,68,88,72,66,80]);R(g,C.g0,60,84,28,1);
  PGO(g,C.sl0,[0,96,30,96,34,78,14,68,0,74]);PG(g,C.sl1,[4,96,24,96,28,82,12,74,4,78]);R(g,C.t2,6,84,3,12);
  PGO(g,C.g1,[8,52,30,46,40,54,38,80,24,86,6,80]);PG(g,C.g2,[10,54,28,48,32,52,14,58]);R(g,C.g0,12,62,24,1);R(g,C.g0,12,70,22,1);
}
/* ===== 10. ПЛАЗМАГАН «НОВА» ===== */
function plBody(g){
  for(const x of [38,66]){OB(g,x,0,8,34,C2.v1,C2.v2,C2.v0);R(g,C2.v3,x+1,2,1,30);R(g,C.s3,x,0,8,3);}
  PGO(g,C.s1,[28,30,84,30,92,48,92,70,20,70,20,48]);PG(g,C.s3,[30,31,56,31,42,40,24,46]);PG(g,C.s0,[78,31,84,31,92,48,92,70,82,70]);
  R(g,C2.v2,26,54,60,2);R(g,C2.v1,26,56,60,1);
  R(g,OL,43,35,26,24);R(g,'#08031a',44,36,24,22);
  for(const x of [24,80])for(let i=0;i<4;i++){OB(g,x,36+i*7,8,5,C.s0,C.s2,OL);}
}
function plVent(g){for(const x of [24,80])for(let i=0;i<4;i++)R(g,'#ff7a1a',x+1,37+i*7,6,3);}
/* ===== 11. РЕЛЬСОТРОН «ЛОНГИНУС» ===== */
function rlRails(g){
  R(g,'#06101a',50,0,12,52);for(let y=6;y<50;y+=6)R(g,'#0c2a3a',51,y,10,1);
  for(const x of [41,63]){OB(g,x,0,8,52,C.s2,C.s4,C.s0);R(g,C.s1,x+5,2,2,48);R(g,C.s3,x+2,2,1,48);}
  for(const y of [8,19,30,41])for(const x of [39,61]){OB(g,x,y,12,6,C2.cu1,C2.cu2,C2.cu0);R(g,C2.cu0,x+1,y+3,10,1);}
  OB(g,49,0,14,4,C.s1,C.s3,C.s0);
}
function rlCoilGlow(g){for(const y of [8,19,30,41])for(const x of [39,61]){R(g,'#7ff6ff',x+1,y+1,10,4);R(g,'#ffffff',x+3,y+2,6,2);}R(g,'#aaf8ff',51,0,10,52);}
function rlBody(g){
  PGO(g,C.s1,[30,50,82,50,90,60,90,72,22,72,22,60]);PG(g,C.s3,[32,51,56,51,42,60,24,60]);PG(g,C.s0,[74,51,82,51,90,60,90,72,80,72]);
  ELO(g,'#17323c',33,62,6,6);ELO(g,'#17323c',79,62,6,6);R(g,C.t1,31,60,4,4);R(g,C.t1,77,60,4,4);R(g,C.t3,32,61,2,1);R(g,C.t3,78,61,2,1);
  R(g,C.y1,42,64,28,2);R(g,C.y0,42,66,28,1);OB(g,48,45,16,6,C.s2,C.s4,C.s0);
}
function rlPlate(g){OB(g,0,0,10,26,C.s2,C.s4,C.s0);R(g,C.y1,1,4,8,2);R(g,C.y1,1,12,8,2);R(g,C.s1,6,2,2,22);}
/* ===== 12. ОГНЕМЁТ «ВУЛКАН» ===== */
function fnNozzle(g){
  OB(g,48,6,16,44,'#5a5f68','#8c929c','#22262c');R(g,C.s3,51,8,1,40);R(g,C.s0,60,8,2,40);
  for(const y of [10,26,42]){R(g,OL,45,y-1,22,6);R(g,C.y1,46,y,20,4);R(g,C.y0,46,y+3,20,1);R(g,C.y2,47,y,6,1);}
  EL(g,OL,56,6,10,3.5);EL(g,'#0a0505',56,6,8,2.5);
  R(g,OL,70,4,3,34);R(g,'#8a929c',71,5,1,32);R(g,OL,66,34,8,3);R(g,C.s3,67,35,6,1);   // трубка запальника
}
function fnBody(g){
  PGO(g,C.s1,[34,50,78,50,84,58,84,70,28,70,28,58]);PG(g,C.s3,[36,51,52,51,42,58,30,58]);PG(g,C.s0,[72,51,78,51,84,58,84,70,76,70]);
  OB(g,50,44,12,7,C.y1,C.y2,C.y0);R(g,OL,54,46,4,3);
  // бак слева
  OB(g,6,24,26,44,'#a83a1a','#e0603a','#4a1208');R(g,OL,12,32,14,26);R(g,'#1a0a06',13,33,12,24);
  for(const y of [28,62]){R(g,OL,5,y,28,4);R(g,C.s2,6,y+1,26,2);}
  R(g,C.y1,8,50,2,2);
  // шланг
  g.strokeStyle=OL;g.lineWidth=5;g.beginPath();g.moveTo(30,40);g.quadraticCurveTo(44,30,52,44);g.stroke();
  g.strokeStyle='#3a4048';g.lineWidth=3;g.beginPath();g.moveTo(30,40);g.quadraticCurveTo(44,30,52,44);g.stroke();
}
/* ===== 13. ТЕСЛА-ПУШКА «ГРОЗА» ===== */
function tsRod(g){
  OB(g,52,10,8,48,C.s3,C.s4,C.s1);R(g,C.t2,55,12,2,44);R(g,C.t3,55,12,1,44);
}
function tsCoils(g){
  for(const y of [14,26,38]){const w=15-(y-14)/12*2;
    EL(g,OL,56,y,w+1,5);EL(g,C2.cu1,56,y,w,4);EL(g,C2.cu0,56,y+1,w-2,2.4);EL(g,C2.cu2,56,y-1,w-3,1.2);
    R(g,C.t2,56-w+1,y,2,1);R(g,C.t2,56+w-3,y,2,1);}
}
function tsBody(g){
  PGO(g,C.s1,[30,52,82,52,90,60,90,72,22,72,22,60]);PG(g,C.s3,[32,53,56,53,42,60,24,60]);PG(g,C.s0,[74,53,82,53,90,60,90,72,80,72]);
  for(const x of [34,74]){OB(g,x,44,5,10,C.t0,C.t2,'#04080a');}
  R(g,C.t2,44,60,24,2);R(g,C.t3,44,60,24,1);OB(g,46,48,20,5,C.s2,C.s4,C.s0);
}
/* ===== собираем слои ===== */
/* (слои новых моделей — в weapons3d.js) */
/* ---- предметы на полу ---- */
IS.wp6=mkSpr(30,14,g=>{R(g,'#6e7682',0,3,18,3);R(g,'#c4ccd8',0,3,18,1);EL(g,'#4a525e',14,7,5,4);EL(g,'#8a94a2',14,6,3,2);PG(g,'#8c4c24',[18,5,26,8,24,13,17,10]);R(g,'#2c3038',0,5,18,1);});
IS.wp7=mkSpr(32,14,g=>{R(g,'#6e7682',0,2,22,3);R(g,'#6e7682',0,6,22,3);R(g,'#c4ccd8',0,2,22,1);R(g,'#2c3038',0,5,22,1);BX(g,18,3,8,8,'#4a525e','#8a94a2','#20242c');PG(g,'#8c4c24',[26,4,32,6,30,12,26,10]);R(g,'#c83a2a',6,10,4,3);});
IS.wp8=mkSpr(32,16,g=>{BX(g,6,3,18,10,'#4a525e','#8a94a2','#20242c');for(let i=0;i<6;i++)R(g,i&1?'#6e7682':'#9aa4b2',0,3+i*2,8,1);BX(g,22,1,10,8,'#5d6b3a','#9aaa66','#27301a');R(g,'#ffd23a',10,6,8,2);R(g,'#2a2f3a',12,12,6,4);});
IS.wp9=mkSpr(32,16,g=>{BX(g,0,2,14,6,'#5a5f68','#8c929c','#22262c');EL(g,'#4a525e',17,9,7,5);EL(g,'#7a8a44',17,9,4,3);BX(g,22,5,8,6,'#4a525e','#8a94a2','#20242c');R(g,'#ffd23a',3,5,8,1);});
IS.wp10=mkSpr(32,14,g=>{BX(g,4,3,22,9,'#2a2f3a','#6a7080','#12141a');R(g,'#a24cf0',9,5,12,5);R(g,'#ecc8ff',10,6,4,1);R(g,'#4a1c8c',0,1,3,8);R(g,'#4a1c8c',0,5,4,2);R(g,'#a24cf0',27,5,5,4);});
IS.wp11=mkSpr(34,14,g=>{R(g,'#8a94a2',0,2,28,2);R(g,'#8a94a2',0,8,28,2);for(const x of [4,10,16,22])R(g,'#b8642a',x,1,3,10);BX(g,24,3,10,8,'#4a525e','#8a94a2','#20242c');R(g,'#7ff6ff',4,5,20,2);});
IS.wp12=mkSpr(32,16,g=>{BX(g,0,4,22,6,'#5a5f68','#8c929c','#22262c');R(g,'#ffd23a',4,4,3,6);R(g,'#ffd23a',12,4,3,6);BX(g,18,2,12,13,'#a83a1a','#e0603a','#4a1208');R(g,'#ffb02e',1,2,3,2);R(g,'#ff5a10',2,0,1,2);});
IS.wp13=mkSpr(30,16,g=>{R(g,'#cfd8e4',14,0,3,14);for(const y of [3,6,9])EL(g,'#b8642a',15.5,y,7,2);CI(g,'#32f0e0',15.5,1,3);CI(g,'#ffffff',15.5,1,1.4);BX(g,6,12,18,4,'#4a525e','#8a94a2','#20242c');});
IS.ammo4=mkSpr(16,18,g=>{BX(g,1,2,14,16,'#a83a1a','#e0603a','#4a1208');R(g,'#ffd23a',1,7,14,2);R(g,'#222',5,0,6,3);R(g,'#ffb02e',6,10,4,5);R(g,'#ff5a10',7,12,2,3);});
Object.assign(ITH,{wp6:.24,wp7:.26,wp8:.28,wp9:.28,wp10:.26,wp11:.28,wp12:.28,wp13:.28,ammo4:.28});
/* --- бонусы-секреты: сфера, квад, неуязвимость, турбо, рюкзак, карта --- */
const PU={mega:1,quad:1,god:1,haste:1,pack:1,map:1};
function orbSpr(c0,c1,c2,extra){return mkSpr(22,22,g=>{const gr=g.createRadialGradient(11,11,1,11,11,10.5);gr.addColorStop(0,c0);gr.addColorStop(.5,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.beginPath();g.arc(11,11,10.4,0,TAU);g.fill();CI(g,'rgba(255,255,255,.9)',7,7,2.2);if(extra)extra(g);});}
IS.mega=orbSpr('#ffffff','#3ab8ff','#0a2a8a',g=>{R(g,'#fff',10,5,2,12);R(g,'#fff',5,10,12,2);});
IS.god=orbSpr('#fffbd0','#ffc83a','#8a4a00',g=>{g.strokeStyle='#fff6a0';g.lineWidth=1;g.beginPath();g.arc(11,11,7,0,TAU);g.stroke();});
IS.quad=mkSpr(20,20,g=>{BX(g,1,1,18,18,'#7a2ad0','#c890ff','#2a0a5a');R(g,'#fff',5,4,3,7);R(g,'#fff',12,4,3,13);R(g,'#fff',5,10,10,3);R(g,'#ffd0ff',2,2,2,1);});
IS.haste=mkSpr(18,22,g=>{PG(g,'#0a8a84',[11,0,2,12,8,12,5,22,16,8,10,8]);PG(g,'#32f0e0',[10,2,4,11,9,11,7,18,13,9,9,9]);PG(g,'#e6fffd',[10,4,7,10,10,10,9,14,11,9,8,9]);});
IS.pack=mkSpr(22,22,g=>{BX(g,2,5,18,16,'#6a7a3a','#a0b068','#2a3216');R(g,'#3a2a1a',2,11,18,2);BX(g,7,1,8,5,'#4a525e','#8a94a2','#20242c');R(g,'#ffd23a',9,13,4,3);R(g,'#c83a2a',4,7,3,3);R(g,'#32f0e0',15,7,3,3);});
IS.map=mkSpr(22,20,g=>{BX(g,1,2,20,16,'#d8c898','#f4e8bc','#8a7a4a');for(let i=0;i<4;i++)R(g,'#2a8a8a',3,5+i*3,16,1);R(g,'#2a8a8a',8,3,1,13);R(g,'#2a8a8a',14,3,1,13);R(g,'#c83a2a',10,8,3,3);});
Object.assign(ITH,{mega:.34,god:.34,quad:.32,haste:.34,pack:.32,map:.3});
/* ---- снаряды и их спрайты ---- */
SP.pball=glowSpr(24,[[0,'rgba(255,255,255,1)'],[.25,'rgba(240,190,255,1)'],[.55,'rgba(190,80,255,.7)'],[1,'rgba(150,30,255,0)']]);
SP.gren=mkSpr(16,16,g=>{CI(g,OL,8,8,7);CI(g,'#5d6b3a',8,8,6);CI(g,'#9aaa66',6,6,2.4);R(g,'#27301a',2,8,12,1);R(g,'#ffd23a',6,2,4,2);R(g,'#3a3f46',6,0,4,3);R(g,'#ff2a1a',7,5,2,2);});
SP.grenOn=mkSpr(16,16,g=>{CI(g,OL,8,8,7);CI(g,'#5d6b3a',8,8,6);CI(g,'#9aaa66',6,6,2.4);R(g,'#27301a',2,8,12,1);R(g,'#ffd23a',6,2,4,2);R(g,'#3a3f46',6,0,4,3);R(g,'#ffffff',6,4,4,4);R(g,'#ff5a4a',7,5,2,2);});
function fireSpr(i,s){return mkSpr(32,32,(g,w,h)=>{
  for(let k=0;k<4;k++){const ox=(hash(k,i,31)-.5)*7*s,oy=(hash(k,i,32)-.5)*7*s,r=(7+hash(k,i,33)*4)*(.8+s*.3),gr=g.createRadialGradient(16+ox,16+oy,0,16+ox,16+oy,r);
    gr.addColorStop(0,'rgba(255,250,200,'+(.9-s*.25)+')');gr.addColorStop(.35,'rgba(255,190,50,'+(.85-s*.3)+')');gr.addColorStop(.7,'rgba(240,70,10,'+(.5-s*.2)+')');gr.addColorStop(1,'rgba(150,20,0,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);}
},1);}
const FIREB=[0,1,2,3,4,5].map(i=>fireSpr(i,i/5));
function burstFrames(n,size,cols,ring,spk){const a=[];for(let i=0;i<n;i++){const t=i/(n-1);a.push(mkSpr(size,size,(g,w,h)=>{
  const r=size*(.16+t*.26),al=1-t*.88,gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,r*1.5);
  gr.addColorStop(0,'rgba('+cols[0]+','+al+')');gr.addColorStop(.4,'rgba('+cols[1]+','+al*.8+')');gr.addColorStop(1,'rgba('+cols[2]+',0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba('+cols[0]+','+al+')';g.lineWidth=1.2;
  for(let s=0;s<(spk||9);s++){const a0=s*.7+t*.5,l=r*(1.1+hash(s,i,5)*.9)*(.6+t);g.beginPath();g.moveTo(w/2+Math.cos(a0)*r*.5,h/2+Math.sin(a0)*r*.5);g.lineTo(w/2+Math.cos(a0)*l,h/2+Math.sin(a0)*l);g.stroke();}
  g.strokeStyle='rgba('+ring+','+al*.85+')';g.lineWidth=1.6;g.beginPath();g.arc(w/2,h/2,r*(.9+t*1.2),0,TAU);g.stroke();
},1));}return a;}
const FXPL=burstFrames(6,48,['255,255,255','230,150,255','150,40,255'],'255,170,255',10);
const FXRAIL=burstFrames(7,64,['255,255,255','140,250,255','30,150,230'],'200,255,255',14);
const FXELEC=burstFrames(4,32,['255,255,255','120,230,255','30,130,255'],'180,240,255',7);
const FXRING=[0,1,2,3,4].map(i=>mkSpr(64,64,g=>{const t=i/4;g.strokeStyle='rgba(255,230,200,'+(.8-t*.75)+')';g.lineWidth=3-t*2;g.beginPath();g.ellipse(32,32,8+t*23,(8+t*23)*.55,0,0,TAU);g.stroke();
  const gr=g.createRadialGradient(32,32,0,32,32,10+t*18);gr.addColorStop(0,'rgba(255,200,120,'+(.5-t*.45)+')');gr.addColorStop(1,'rgba(255,100,20,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);},1));
const FXBURN=[0,1,2,3].map(i=>mkSpr(24,24,g=>{const t=i/3;for(let k=0;k<3;k++){const ox=(hash(k,i,41)-.5)*5,oy=-t*5-k*2,r=4.5-t*2.2,gr=g.createRadialGradient(12+ox,16+oy,0,12+ox,16+oy,r+1);
  gr.addColorStop(0,'rgba(255,240,170,'+(.95-t*.3)+')');gr.addColorStop(.5,'rgba(255,120,20,'+(.8-t*.4)+')');gr.addColorStop(1,'rgba(200,30,0,0)');g.fillStyle=gr;g.fillRect(0,0,24,24);}},1));
const FXSMK=[0,1,2,3].map(i=>mkSpr(24,24,(g)=>{const r=4+i*2.6,gr=g.createRadialGradient(12,12,0,12,12,r+2);gr.addColorStop(0,'rgba(90,80,74,'+(.55-i*.12)+')');gr.addColorStop(1,'rgba(60,54,50,0)');g.fillStyle=gr;g.fillRect(0,0,24,24);},2));
const FXSPARKP=[0,1,2].map(i=>mkSpr(14,14,(g)=>{const r=2+i*1.5,gr=g.createRadialGradient(7,7,0,7,7,r+2);gr.addColorStop(0,'rgba(255,255,255,'+(1-i*.25)+')');gr.addColorStop(.5,'rgba(220,120,255,.7)');gr.addColorStop(1,'rgba(150,40,255,0)');g.fillStyle=gr;g.fillRect(0,0,14,14);},1));

/* =====================================================================
   НОВОЕ ОРУЖИЕ · ЧАСТЬ 3 — таблицы, состояния, стрельба, перезарядка, снаряды, поза
   Слоты 7–14: 6 револьвер · 7 двустволка · 8 минигун · 9 гранатомёт · 10 плазмаган · 11 рельсотрон · 12 огнемёт · 13 тесла
   ===================================================================== */
WEAPONS.push(
  {name:'РЕВОЛЬВЕР «ШЕРИФ»',ammo:0,rate:.4,dmg:48,pellets:1,spread:.004,snd:'revolver'},
  {name:'ДВУСТВОЛКА «ДУПЛЕТ»',ammo:1,rate:.22,dmg:11,pellets:10,spread:.075,snd:'double'},
  {name:'МИНИГАН «УРАГАН»',ammo:0,rate:.05,dmg:9,pellets:1,spread:.05,snd:'miniShot'},
  {name:'ГРАНАТОМЁТ «БАРАБАН»',ammo:3,rate:.72,dmg:105,pellets:1,spread:0,snd:'gren'},
  {name:'ПЛАЗМАГАН «НОВА»',ammo:2,rate:.115,dmg:24,pellets:1,spread:.012,snd:'plasma'},
  {name:'РЕЛЬСОТРОН «ЛОНГИНУС»',ammo:2,rate:1,dmg:170,pellets:1,spread:0,snd:'railFire'},
  {name:'ОГНЕМЁТ «ВУЛКАН»',ammo:4,rate:.045,dmg:5,pellets:1,spread:.07,snd:'flameStart'},
  {name:'ТЕСЛА-ПУШКА «ГРОЗА»',ammo:2,rate:.07,dmg:6,pellets:1,spread:0,snd:'teslaStart'}
);
HOLS.push(.2,.24,.26,.28,.22,.26,.24,.22);DRAWT.push(.28,.34,.4,.4,.3,.4,.36,.3);
const SLOTG={1:[0,6],2:[1,7],3:[2,8],4:[3,9],5:[4],6:[5],7:[10,11],8:[12,13]};
const SLOTORD=[0,6,1,7,2,8,3,9,4,5,10,11,12,13];
const SLOTKEY=[1,2,3,4,5,6,1,2,3,4,7,7,8,8];
const SLOTTAG=['','','','','НОЖ','ТОП','','','','','','','',''];
const AUTOPRI=[0,2,1,6,10,7,8,3,9,11,13,12];
/* параметры: clip — магазин; cost — патронов на выстрел; rsp — пружина отдачи [ω², затухание, импульс]; rk — откат [px вверх, px вбок, поворот ствола рад];
   cam — [пик, предел] отдачи камеры; shk — тряска; xh — раскрытие прицела; noise — слышимость для врагов; pz — «удар» зумом */
const GUNS={
  6:{clip:6,cost:1,rsp:[420,26,40],rk:[11,1.2,.085],cam:[2.8,5],shk:.35,xh:.55,noise:15},
  7:{clip:2,cost:1,rsp:[210,16,46],rk:[20,2.6,.075],cam:[3.8,5],shk:.55,xh:.75,noise:18},
  8:{clip:0,cost:.5,rsp:[700,40,9],rk:[1.8,.7,.014],cam:[.32,2.2],shk:.1,xh:.08,noise:19},
  9:{clip:0,cost:1,rsp:[150,12,44],rk:[26,2,.09],cam:[4.4,5],shk:.55,xh:.85,noise:17},
  10:{clip:0,cost:1.4,rsp:[520,30,20],rk:[5,.8,.035],cam:[.9,2.4],shk:.08,xh:.25,noise:13},
  11:{clip:0,cost:5,rsp:[120,11,80],rk:[32,2,.11],cam:[7,5],shk:1,xh:1,noise:22},
  12:{clip:0,cost:.4,rsp:[600,40,3],rk:[1.2,.6,.008],cam:[.15,1.2],shk:.06,xh:.05,noise:9},
  13:{clip:0,cost:.3,rsp:[600,40,3],rk:[.8,.5,.006],cam:[.1,1],shk:.05,xh:.04,noise:8}
};
const GMZ={};for(const k of [6,7,8,9,10,11,12,13])GMZ[k]=MZ[k];
const GPV=[56,96];

/* =====================================================================
   СЕКРЕТНОЕ ОРУЖИЕ · 14. БЕНЗОПИЛА «ДРУЖБА»
   Спрятана в тайной комнате за стартовым лагерем первого уровня.
   • Чтобы начать резать, пилу нужно ЗАВЕСТИ: кликнуть мышью по показанной на экране комбинации (ЛКМ/ПКМ), персонаж при каждом
     клике дёргает ручку стартера. Комбинация каждый раз новая.
   • После заводки пила работает SAW_FUEL секунд — таймер идёт, даже если ты достал другое оружие; потом глохнет и её нужно заводить заново.
   • Заведённая пила режет ближний бой на ЛКМ без патронов.
   ===================================================================== */
const SAW_K=14,SAW_FUEL=15,SAW_SPEED=1.15,SAW_DMG=11,SAW_STUN=.55;   // скорость ×1.15, урон за тик 11 (был 8), оглушение при каждом ударе
const SAW={fuel:0,combo:[0,0,0,2,2,2],prog:0,pull:0,cutT:0,cutting:false,hitT:0,noiseT:0,smokeT:0,fresh:true};
const isSaw=k=>k===14;
/* новая комбинация: 2–3 серии кликов одной кнопкой (ЛКМ=0, ПКМ=2), кнопки чередуются, всего 4–7 кликов; не повторяет предыдущую */
function sawNewCombo(){
  const prev=SAW.combo.join('');
  for(let tries=0;tries<30;tries++){
    const ng=2+((rnd()*2)|0);let b=rnd()<.5?0:2;const c=[];
    for(let i=0;i<ng;i++){const n=1+((rnd()*3)|0);for(let j=0;j<n;j++)c.push(b);b=b===0?2:0;}
    if(c.length>=4&&c.length<=7&&c.join('')!==prev){SAW.combo=c;SAW.prog=0;return;}
  }
  SAW.combo=[2,2,0,0,0,2];SAW.prog=0;
}
function sawReset(full){SAW.fuel=0;SAW.prog=0;SAW.pull=0;SAW.cutting=false;SAW.hitT=0;SAW.cutT=0;if(full)SAW.combo=[0,0,0,2,2,2];}
const sawReady=()=>P.cur===SAW_K&&P.low<=0&&P.swTo<0;
function sawClick(btn){
  const p=P,S=SAW;
  if(state!=='play'||!sawReady()||S.fuel>0)return;
  S.pull=1;
  if(btn===S.combo[S.prog]){
    S.prog++;sfx('sawPull');
    if(shakeOn){p.camV+=1.1*CAM_W*2.718;p.camCap=3;}
    if(S.prog>=S.combo.length)sawStart();
  }else{
    S.prog=btn===S.combo[0]?1:0;sfx(S.prog?'sawPull':'sawFail');
    if(!S.prog)msg('Не схватилась! Комбинация заново');
  }
}
function sawStart(){
  const S=SAW,p=P;S.fuel=SAW_FUEL;S.prog=0;S.fresh=false;
  sfx('sawStart');msg('«ДРУЖБА» ЗАВЕДЕНА — работает '+SAW_FUEL+' секунд');
  emitNoise(p.x,p.y,17);jPunch(.14);jBloom(255,170,70,.35);
  if(shakeOn){shake=Math.max(shake,.5);p.camV+=2.4*CAM_W*2.718;p.camCap=4;}
  const m=gunMuzzle(wpose());jSmoke(m[0]-44,m[1]+42,4,-8,-16,4,14,.9,.5);
}
function sawStall(wield){
  sawNewCombo();SAW.cutting=false;SAW.hitT=0;
  if(wield){sfx('sawStall');msg('«ДРУЖБА» заглохла — заведи её снова');}
  else msg('Бензопила «ДРУЖБА» заглохла');
  loopStop('saw',.15);
}
/* один «зуб» пилы: урон всем в узкой зоне перед игроком (как у ближнего боя, но очередью) */
function sawCutTick(){
  const p=P,cs=Math.cos(p.a),sn=Math.sin(p.a),range=1.5,arc=1.05,dmg=SAW_DMG;let any=false;
  const inZone=(o)=>{
    const dx=o.x-p.x,dy=o.y-p.y,dist=Math.hypot(dx,dy)||.001;
    if(dist-o.r>range)return null;
    if(Math.abs(angDiff(Math.atan2(dy,dx),p.a))>arc/2+Math.atan2(o.r,Math.max(dist,.25)))return null;
    if(!hasLOS(p.x,p.y,o.x,o.y)||rayDist(p.x,p.y,dx/dist,dy/dist,dist)<dist-o.r-.05)return null;
    return[dx/dist,dy/dist];
  };
  for(const e of enemies){
    if(e.dead)continue;const u=inZone(e);if(!u)continue;
    damageEnemy(e,dmg*(.9+rnd()*.2),{kb:.08,stun:SAW_STUN,ux:u[0],uy:u[1]});any=true;
    if(!e.dead&&e.type!=='boss'&&rnd()<.35)addFx(SPARKT,e.x,e.y,.55+rnd()*.3,.35,.25);   // искры оглушения над врагом
    addFx(SPARK,e.x-u[0]*e.r,e.y-u[1]*e.r,.3+rnd()*.3,.2,.2);
    p.hitK=e.dead;p.hitT=.16;if(e.dead)sfx('killmark');
  }
  for(const b of barrels){
    if(b.dead)continue;const u=inZone(b);if(!u)continue;
    damageBarrel(b,dmg*.7);any=true;addFx(SPARK,b.x-u[0]*b.r,b.y-u[1]*b.r,.3,.2,.2);
  }
  let wall=false;
  if(!any){const wd=rayDist(p.x,p.y,cs,sn,range+.1);if(wd<range){wall=true;addFx(SPARK,p.x+cs*(wd-.05),p.y+sn*(wd-.05),.4,.2,.2);if(rnd()<.2)hammerWall(p.x+cs*(wd+.1),p.y+sn*(wd+.1));}}
  if(any||wall){
    SAW.hitT=.16;
    const m=gunMuzzle(wpose());
    jSpark(m[0],m[1]+3,any?5:3,any?190:150,['#fff2a0','#ffb02e','#ff7a1a'],.3,200,1);
    if(any&&rnd()<.5)jSpark(m[0],m[1],2,120,['#c83a2a','#ff5a46'],.35,260,1);
    if(shakeOn){shake=Math.max(shake,any?.28:.14);}
  }
}
function sawUpdate(dt,held){
  const S=SAW,p=P,wield=p.cur===SAW_K&&p.swTo<0,ready=sawReady(),run=S.fuel>0;
  if(S.pull>0)S.pull=Math.max(0,S.pull-dt/.34);
  if(S.hitT>0)S.hitT-=dt;
  if(run){
    S.fuel-=dt;
    if(S.fuel<=0){S.fuel=0;sawStall(wield);}
  }
  const live=S.fuel>0;
  S.cutting=live&&ready&&held;
  if(S.cutting){S.cutT-=dt;let n=0;while(S.cutT<=0&&n++<3){S.cutT+=.1;sawCutTick();}}else S.cutT=Math.min(S.cutT,0);
  // шум для врагов и дым из глушителя
  if(live&&wield){
    S.noiseT-=dt;if(S.noiseT<=0){S.noiseT=S.cutting?.35:.9;emitNoise(p.x,p.y,S.cutting?15:9);}
    S.smokeT-=dt;if(S.smokeT<=0&&p.low<.5){S.smokeT=S.cutting?.05:.12;const o=wpose(),X=Math.round((W-112)/2+o.gx),Y=Math.round(WY0+o.gy);jSmoke(X+52,Y+22,1,-10,-22,3,12,.8,.45);}
  }
  // звук двигателя (только когда пила в руках)
  if(AC&&!muted){
    if(live&&wield){
      const L=loopStart('saw');
      if(L){const th=S.cutting?1:0;
        loopSet(L,.26+th*.07,.06);loopP(L.o1.frequency,50+th*44,.07);loopP(L.o2.frequency,100+th*88,.07);loopP(L.lfo.frequency,19+th*19,.08);
        loopP(L.lp.frequency,650+th*900,.08);loopP(L.cg.gain,.12+th*.22,.06);loopP(L.kg.gain,S.hitT>0?.5:0,.03);}
    }else loopStop('saw',.1);
  }
}
/* ---- поза и отрисовка ---- */
function sawPose(o){
  const S=SAW,d=o.d,run=S.fuel>0;
  d.run=run;d.cut=S.cutting;d.pull=S.pull;
  const a=run?(S.cutting?1.5:.7):0;
  o.gx+=(rnd()-.5)*2*a;o.gy+=(rnd()-.5)*1.6*a+(S.cutting?1.2:0);
  const e=sawPullE();o.gx+=e*2.2;o.gy+=e*2.6;o.rot=-e*.03;
  return o;
}
function sawPullE(){const t=1-SAW.pull;if(SAW.pull<=0)return 0;return t<.45?ss(0,.45,t):1-ss(.45,1,t);}
const ORG=[[0,'#3c1204'],[.12,'#8a2e0c'],[.32,'#ff9a48'],[.46,'#f06a22'],[.74,'#b2400f'],[1,'#34100a']];
function sawBar(g){
  // шина: сталь с канавкой и скруглённым носом
  PGO(g,LGx(g,43,69,STEELG),[48,6,64,6,69,48,43,48]);
  EL(g,OL,56,6,9.5,6);EL(g,LGx(g,47,65,STEELG),56,6,8.6,5.1);
  PG(g,'#101318',[46.5,6,51,6,52.5,48,44.5,48]);PG(g,'#101318',[61,6,65.5,6,67.5,48,59.5,48]);
  g.strokeStyle='#101318';g.lineWidth=3.4;g.beginPath();g.ellipse(56,6,7.6,4.3,0,Math.PI,TAU);g.stroke();
  PG(g,'#05070a',[54.6,8,57.4,8,58,48,54,48]);
  // крышка сцепления с гайками
  PGO(g,LGx(g,40,72,STEELG),[44,35,68,35,73,47,39,47]);
  for(const x of [48,64])CI(g,OL,x,41,2.4),CI(g,'#aab6c6',x,40.6,1.6),R(g,OL,x-1,41,2,.6);
}
function sawBody(g){
  // глушитель слева (перфорированный кожух)
  PGO(g,LGx(g,6,30,[[0,'#16181c'],[.4,'#6a727e'],[1,'#1c1f24']]),[8,48,28,45,31,62,10,65]);
  for(let y=50;y<63;y+=4)for(let x=11;x<28;x+=4)R(g,'#0a0b0d',x,y+((x/4)&1)*2,2,1.4);
  // оранжевый корпус
  PGO(g,LGx(g,18,94,ORG),[32,42,80,42,90,52,94,70,18,70,22,52]);
  PG(g,'rgba(0,0,0,.3)',[38,46,74,46,80,53,30,53]);
  for(let x=37;x<77;x+=4)R(g,'rgba(0,0,0,.38)',x,47,2,5);
  PG(g,C.y1,[33,43,79,43,81,45,31,45]);PG(g,C.y0,[31,45,81,45,82,46,30,46]);
  // крышка бака
  EL(g,OL,44,60,8.4,5.6);EL(g,'#23262c',44,60,7.4,4.7);EL(g,'#59606c',44,59.2,5.2,2.8);R(g,'#d8452a',42,57,4,1);
  // воздушный фильтр
  EL(g,OL,68,60,9.4,6.2);EL(g,LGx(g,59,77,STEELG),68,60,8.4,5.2);EL(g,'#4a525e',68,60.4,5,3);R(g,OL,66,59,4,2);
  // кожух стартера справа
  EL(g,OL,89,50,6,7);EL(g,'#3a3f48',89,50,5,6);EL(g,'#8a929c',88,48,2.4,3);EL(g,'#0c0e12',89,51,2.4,3);
  // табличка «ДРУЖБА»
  R(g,OL,50,64,12,4);R(g,'#e8e0c8',51,65,10,2);R(g,'#c83a2a',52,65,2,2);R(g,'#2a2f38',55,65,5,1);
}
function sawLeft(g){
  // рукав
  PGO(g,C.sl0,[0,96,28,96,32,70,16,56,0,66]);PG(g,C.sl1,[4,96,22,96,24,72,12,62,4,70]);R(g,C.t2,8,84,3,12);
  // передняя рукоять-дуга
  g.save();g.lineCap='round';g.lineJoin='round';
  for(const [w,c] of [[8,OL],[5.6,'#262930'],[1.4,'#6a7280']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(12,68);g.quadraticCurveTo(8,46,30,44);g.lineTo(46,43);g.stroke();}
  g.restore();
  // левая перчатка: кулак сверху на дуге, пальцы поперёк
  PGO(g,LGx(g,4,42,[[0,C.g0],[.4,C.g2],[1,C.g1]]),[6,50,14,40,36,38,42,46,38,58,22,64,8,60]);
  PG(g,C.g3,[10,47,16,42,34,40,22,45]);
  for(const y of [47,52,57])R(g,C.g0,9,y,31,1);
  PGO(g,C.g2,[30,38,40,36,45,40,40,46,32,46]);
}
function sawRear(g){   // задняя рукоять (без руки)
  g.save();g.lineCap='round';
  for(const [w,c] of [[8,OL],[5.6,'#262930'],[1.4,'#6a7280']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(76,60);g.quadraticCurveTo(90,62,92,84);g.stroke();}
  g.restore();
}
function sawGlove(g){   // правая рука на задней рукояти, указательный на курке
  PGO(g,C.sl0,[84,96,112,96,112,74,100,66,92,72]);PG(g,C.sl1,[94,96,108,96,108,78,100,72]);R(g,C.t2,102,82,3,14);
  PGO(g,LGx(g,64,98,[[0,C.g0],[.4,C.g2],[1,C.g1]]),[66,62,82,56,94,62,97,78,90,92,70,90,62,76]);
  PG(g,C.g3,[70,62,82,58,88,61,74,66]);
  for(const y of [70,76,82])R(g,C.g0,66,y,28,1);
  PGO(g,C.g2,[60,64,70,62,72,70,64,74]);
}
IS.wp14=mkSpr(34,16,g=>{
  PGO(g,'#aab4c2',[0,5,16,5,16,9,0,9]);R(g,'#101318',0,5,16,1);R(g,'#101318',0,8,16,1);for(let x=1;x<16;x+=3)R(g,'#cfd8e4',x,4,1,1);
  PGO(g,LGx(g,14,32,ORG),[14,2,30,2,33,8,32,14,14,14]);R(g,C.y1,15,3,15,1);CI(g,'#23262c',20,9,2.4);EL(g,'#8a929c',27,9,3,2.4);
  R(g,'#262930',16,0,8,2);R(g,'#c8301f',30,12,3,3);
});
Object.assign(ITH,{wp14:.3});
function drawSaw(o,X,Y){
  const d=o.d,g=cx2,run=d.run,e=sawPullE();
  g.save();
  if(o.rot){const px=X+56,py=Y+96;g.translate(px,py);g.rotate(o.rot);g.translate(-px,-py);}
  const put=(s,dx,dy)=>{g.drawImage(s.c,X+Math.round(dx||0)-(s.ox||0),Y+Math.round(dy||0));};
  put(WS.bar);
  // цепь: зубья бегут вдоль верхней кромки шины (в перспективе); пока двигатель молчит — стоит
  const ph=run?(gameClock*(d.cut?60:36))%4:0;
  for(let z=109-ph;z>58;z-=4){
    const p=P3(8,-8.5,z),w=Math.max(1.6,F3*1.9/z);
    g.fillStyle=OL;g.fillRect(Math.round(X+p[0]-w/2-.5),Math.round(Y+p[1]-1),Math.round(w+1),3);g.fillStyle='#c4ceda';g.fillRect(Math.round(X+p[0]-w/2),Math.round(Y+p[1]-.5),Math.round(w),2);
  }
  if(run&&d.cut){const n=P3(8,-11,112);glowAt(g,'o',X+n[0],Y+n[1]+2,26,.55);}
  put(WS.body);
  put(WS.left);
  // стартер: шнур и красная рукоять; во время рывка правая рука отпускает рукоять и тянет шнур
  const st=P3(15.6,-12.2,36),sx=X+st[0],sy=Y+st[1],hx=sx+9+e*20,hy=sy+6+e*12;
  g.save();g.lineCap='round';
  g.strokeStyle=OL;g.lineWidth=2.4;g.beginPath();g.moveTo(sx,sy);g.lineTo(hx,hy);g.stroke();
  g.strokeStyle='#e8dcc0';g.lineWidth=1.1;g.beginPath();g.moveTo(sx,sy);g.lineTo(hx,hy);g.stroke();
  g.restore();
  if(e>.02){
    put(WS.rear);
    PGO(g,C.sl0,[hx+4,hy+6,hx+14,hy+3,hx+44,hy+70,hx-6,hy+70]);PG(g,C.sl1,[hx+6,hy+10,hx+12,hy+8,hx+30,hy+50,hx+4,hy+50]);
    PGO(g,C.g1,[hx-5,hy-6,hx+8,hy-7,hx+12,hy+2,hx+8,hy+10,hx-4,hy+9,hx-8,hy+1]);PG(g,C.g2,[hx-3,hy-5,hx+6,hy-6,hx+8,hy-2,hx-4,hy-1]);
    R(g,C.g0,hx-6,hy+2,16,1);R(g,C.g0,hx-5,hy+6,14,1);
    R(g,OL,hx-3,hy-3,2,8);R(g,'#e83a2a',hx-3,hy-2,2,6);
  }else{
    put(WS.rear);put(WS.glove);
    PGO(g,'#c8301f',[hx-1.5,hy-3.5,hx+2.5,hy-3.5,hx+2.5,hy+4.5,hx-1.5,hy+4.5]);R(g,'#ff7a60',hx-1,hy-3,1,7);
  }
  g.restore();
}
/* ---- звуки пилы ---- */
Object.assign(SFX,{
  sawPull(){const k=SAW.combo.length?SAW.prog/SAW.combo.length:0;
    noise(.2,.2,3200,500,'bandpass',0,1.3);for(let i=0;i<5;i++)tone('square',1400-i*120,900,.012,.05,i*.03);
    tone('sawtooth',46+k*44,32,.15,.07+k*.1,.05);noise(.1,.04+k*.14,500,150,'bandpass',.06);},
  sawFail(){noise(.22,.16,3000,500,'bandpass');tone('sawtooth',70,34,.3,.1,.06);noise(.3,.07,700,160,'bandpass',.08);tone('sine',48,30,.25,.12,.1);},
  sawStart(){noise(.5,.18,300,2600,'bandpass',0,1);tone('sawtooth',38,115,.45,.2);tone('square',57,150,.35,.09,.03);
    for(let i=0;i<5;i++)tone('square',100+i*14,50,.035,.12,i*.05);tone('sawtooth',95,60,.4,.11,.28);},
  sawStall(){tone('sawtooth',96,30,.8,.15);for(let i=0;i<6;i++)tone('square',70-i*5,34,.05,.11,.12+i*(.09+i*.03));noise(.7,.09,900,120,'bandpass');},
  draw14(){noise(.12,.2,1400,500,'bandpass');tone('sine',70,42,.14,.25,.02);tone('square',180,100,.06,.1,.06);},
  ready14(){tone('sine',90,55,.1,.15);noise(.03,.1,3000,1200,'highpass');}
});
Object.assign(PRI,{sawStart:3,sawStall:3});Object.assign(SFXMIN,{sawPull:.05,sawFail:.1});
/* высококачественный синтез звуков оружия (слои: транзиент, треск, тело, удар, гул, модальный металл) */
installWeaponSfx(SFX,{AC:()=>AC,nb:()=>noiseBuf,muted:()=>muted,vm:()=>vm,pm:()=>pm,out:outTo,end:t=>{if(t>vEnd)vEnd=t;},shotN:()=>shotN},{SFXV,RVT,RVT2,SFXMIN,PRI});
/* ---- таблицы ---- */
WEAPONS.push({name:'БЕНЗОПИЛА «ДРУЖБА»',ammo:-1,melee:true});
HOLS.push(.24);DRAWT.push(.42);
SLOTG[9]=[14];SLOTORD.push(14);SLOTKEY.push(9);SLOTTAG.push('ПИЛА');
GMZ[14]=MZ[14];
// звуки и события перезарядки для оружия с магазином
const GREL={
  6:{dur:1.8,ev:[[.12,'revOpen'],[.4,'revEject','eject'],[.9,'revLoad','ins'],[1.42,'revClose','close'],[1.5,'revSpin']]},
  7:{dur:1.45,ev:[[.2,'dblOpen'],[.36,'dblEject','eject'],[.82,'dblLoad','ins'],[1.2,'dblClose','close']]}
};
// свет, искры, дым, кольцо, «удар» камеры у дульного среза — по оружию
const FXC={
  0:{bl:[255,190,90,.35],sp:[6,170,['#fff2a0','#ffb02e'],1.2,.3,120]},
  1:{bl:[255,160,60,.7],sp:[16,230,['#ffd070','#ff8a2a','#fff2a0'],1.3,.45,160],sm:3,rg:[4,26,.28,'#ffd9a0'],pz:.12},
  2:{bl:[60,255,240,.3],sp:[3,150,['#e6fffd','#32f0e0'],1,.25,60]},
  3:{bl:[255,150,50,.85],sp:[14,200,['#ffd070','#ff7a1a','#fff6c0'],1.6,.5,110],sm:6,rg:[5,34,.34,'#ffc880'],pz:.16},
  6:{bl:[255,180,80,.6],sp:[12,240,['#fff2a0','#ffb02e','#ffffff'],1.1,.35,170],sm:2,rg:[3,22,.24,'#ffe0a0'],pz:.12,gl:['y',42]},
  7:{bl:[255,150,50,.95],sp:[18,250,['#ffd070','#ff8a2a','#fff2a0'],1.5,.5,180],sm:5,rg:[4,34,.32,'#ffd9a0'],pz:.2,gl:['o',54]},
  8:{bl:[255,190,90,.38],sp:[3,200,['#fff2a0','#ffb02e'],.9,.22,120]},
  9:{bl:[255,170,60,.85],sp:[10,150,['#ffd070','#ff9a3a'],1.4,.5,100],sm:8,rg:[6,40,.4,'#ffe0b0'],pz:.18,gl:['o',50]},
  10:{bl:[190,90,255,.6],sp:[8,190,['#ecc8ff','#a24cf0','#ff4adf'],1.2,.35,40],rg:[3,20,.22,'#d890ff'],gl:['v',44]},
  11:{bl:[120,240,255,1],sp:[26,300,['#ffffff','#7ff6ff','#ff9cf0'],1.7,.6,100],sm:4,rg:[6,54,.5,'#cffcff'],pz:.5,gl:['c',80]}
};
function muzzleFx(k,m,sc){
  const c=FXC[k];if(!c)return;sc=sc||1;
  jBloom(c.bl[0],c.bl[1],c.bl[2],c.bl[3]*sc);
  if(c.sp)jDir(m[0],m[1],c.sp[0],-Math.PI/2,c.sp[3],c.sp[1],c.sp[2],c.sp[4],c.sp[5],1);
  if(c.sm)jSmoke(m[0],m[1],c.sm,0,-16,6,20,.9,.75);
  if(c.rg)jRing(m[0],m[1],c.rg[0],c.rg[1],c.rg[2],c.rg[3],2.2);
  if(c.gl)jGlow(m[0],m[1],c.gl[0],c.gl[1],c.gl[1]*.35,.12);
  if(c.pz)jPunch(c.pz);
}

/* --- состояния --- */
P.gs=[];P.prevW=0;
const newGS=k=>({clip:GUNS[k].clip?Math.min(GUNS[k].clip,P.ammo[WEAPONS[k].ammo]):0,rl:null,spin:0,ang:0,charge:0,charging:false,fired:false,heat:0,vent:0,alt:0,cyl:0,cylA:0,cylV:0,acc:0,shotT:9,
  live:[1,1,1,1,1,1],on:false,fa:0,ft:0,tt:0,zap:null,bT:[9,9],lastB:0,firing:false,seed:0,t:0,coolT:0,nz:0});
const gsOf=k=>P.gs[k]||(P.gs[k]=newGS(k));
if(typeof location!=='undefined'&&location.hash==='#dbg')window.__dbg={P,sfx,switchTo,SFX,get state(){return state;},fill(){for(let k=0;k<15;k++){P.weapons[k]=true;P.found[k]=true;}for(let i=0;i<5;i++)P.ammo[i]=AMMO_MAX[i];fillClips();P.hp=100;P.god=999;}};
function gunReset(){loopsOff();P.gs=[];jReset();}
function gunInit(k){P.gs[k]=newGS(k);}
function take(S,pool,c){S.acc+=c;const n=Math.floor(S.acc);if(n>0){S.acc-=n;P.ammo[pool]=Math.max(0,P.ammo[pool]-n);}}
function dryFire(k){const p=P;if(!p.dryHeld){sfx(['empty','empty1','empty2','empty3'][k&3]);p.dry=.14;}p.dryHeld=true;p.cool=.22;autoSwitch();}
function gunKick(k,w){
  const p=P,G=GUNS[k];p.flash=.09;p.kick=1;p.lastShot=gameClock;shotN++;p.rs=rnd()<.5?-1:1;
  p.recv+=G.rsp[2];p.xh=Math.min(1,p.xh+G.xh);
  if(shakeOn){shake=Math.max(shake,G.shk);p.camV+=G.cam[0]*CAM_W*2.718;p.camCap=G.cam[1];}
  if(w)sfx(w);
  emitNoise(p.x,p.y,G.noise);
}
const gcase=(x,y,vx,vy,s)=>addPt({k:'case',s,x,y,vx,vy,t:0,life:1.6});
function gunTracer(ang,c0,c1,life,big){
  const m=gunMuzzle(wpose());
  tracers.push({x0:m[0],y0:m[1],x1:W/2+Math.tan(ang-P.a)*FOC,y1:H/2+(rnd()-.5)*2,t:0,life,c0,c1,big});
}
function gunBullet(ang,dmg,fall){
  const R=traceRay(ang,40),h=R.hits[0],bt=h?h.t:R.wall,hx=P.x+R.dx*bt,hy=P.y+R.dy*bt,f=fall?clamp(1.15-bt/fall,.35,1):1;
  if(h&&h.kind===1){damageEnemy(h.o,dmg*f*(.9+rnd()*.2));addFx(SPARK,hx-R.dx*.2,hy-R.dy*.2,.4,.2,.2);hitMark(h.o);}
  else if(h){damageBarrel(h.o,dmg*f);addFx(SPARK,hx-R.dx*.2,hy-R.dy*.2,.3,.2,.2);sfxAt('metal',h.o.x,h.o.y);}
  else addFx(PUFF,hx-R.dx*.12,hy-R.dy*.12,.35,.22,.3);
  return{bt,hit:h};
}
function splashDmg(x,y,rad,dmg){
  for(const e of enemies){if(e.dead)continue;const d=Math.hypot(e.x-x,e.y-y)-e.r;if(d<rad&&hasLOS(x,y,e.x,e.y))damageEnemy(e,dmg*(1-Math.max(d,0)/rad),{quiet:1});}
  for(const b of barrels){if(b.dead)continue;const d=Math.hypot(b.x-x,b.y-y);if(d<rad)damageBarrel(b,dmg*(1-d/rad)+2);}
}
function spawnProj(o){projs.push(o);return o;}

/* --- перезарядка (револьвер, двустволка) --- */
function gunReload(k){
  const p=P,S=gsOf(k),G=GUNS[k];
  if(state!=='play'||S.rl||p.low>0||p.swTo>=0||!G.clip)return false;
  const pool=p.ammo[WEAPONS[k].ammo];
  if(S.clip>=G.clip||pool<=S.clip)return false;
  S.rl={t:0,e:0,dur:GREL[k].dur,ins:false,ej:false,wasEmpty:S.clip<1};return true;
}
function gunRelStep(k,S,dt){
  const r=S.rl,cfg=GREL[k];r.t+=dt;
  while(r.e<cfg.ev.length&&r.t>=cfg.ev[r.e][0]){
    const E=cfg.ev[r.e++];sfx(E[1]);
    if(E[2]==='eject'){
      r.ej=true;S.live.fill(0);
      const m=Math.round((W-112)/2)+56,y=WY0+60;
      if(k===6){const n=6;for(let i=0;i<n;i++)gcase(m-26+rr(-4,4),y-6,rr(-70,-10),-rr(30,90),0);}
      else{const o=wpose(),bx=Math.round((W-112)/2+o.gx),by=Math.round(WY0+o.gy);for(const sg of[-1,1]){const c=P3(8+sg*2.3,-12.6,52);gcase(bx+c[0],by+c[1]-3,sg*rr(18,46)+rr(-8,8),-rr(110,160),1);}}
      if(k===7)jSmoke(m+14,y-24,3,0,-14,4,12,.6,.5);
      if(k===7)jSpark(m+14,y-22,6,70,['#ffd070','#ff8a2a'],.3,120);
    }else if(E[2]==='ins'){
      r.ins=true;const pool=P.ammo[WEAPONS[k].ammo],n=Math.min(GUNS[k].clip,pool);S.clip=n;
      for(let i=0;i<6;i++)S.live[i]=i<n?1:0;
    }else if(E[2]==='close'){
      if(shakeOn){P.camV+=(k===7?2.2:1)*CAM_W*2.718;P.camCap=4;shake=Math.max(shake,k===7?.3:.12);}
      if(k===7)jPunch(.1);
    }
  }
  if(r.t>=r.dur){if(!r.ins){r.ins=true;}S.rl=null;}
}
function gunCancelReload(S){if(S.rl&&S.rl.ej&&!S.rl.ins){S.clip=0;}S.rl=null;}

/* --- револьвер --- */
function shoot6(S){
  const p=P,w=WEAPONS[6];
  S.clip--;p.ammo[0]--;p.cool=w.rate;S.shotT=0;
  const idx=((S.cyl%6)+6)%6;S.live[idx]=0;S.cyl++;
  gunKick(6,'revolver');
  const ang=aimAng(w.spread);gunBullet(ang,w.dmg,0);gunTracer(ang,'#ffffff','#ffd070',.09,true);
  muzzleFx(6,gunMuzzle(wpose()));
  if(p.ammo[0]<1)p.autoT=.3;
}
/* --- двустволка --- */
function shoot7(S){
  const p=P,w=WEAPONS[7],b=S.clip>=2?0:1;
  S.clip--;p.ammo[1]--;p.cool=w.rate;S.shotT=0;S.lastB=b;S.bT[b]=0;
  gunKick(7,'double');
  for(let i=0;i<w.pellets;i++){const ang=aimAng(w.spread);gunBullet(ang,w.dmg,14);if(i<4)gunTracer(ang,'#ffd070','#ff8a2a',.07,false);}
  muzzleFx(7,gunMuzzle(wpose()));
  if(p.ammo[1]<1)p.autoT=.45;
}
/* --- минигун --- */
function shoot8(S){
  const p=P,w=WEAPONS[8];
  take(S,0,GUNS[8].cost);S.shotT=0;S.nz++;S.heat=Math.min(1,S.heat+.011);p.flash=.05;p.lastShot=gameClock;p.recv+=GUNS[8].rsp[2];p.rs=rnd()<.5?-1:1;
  p.xh=Math.min(.45,p.xh+.05);
  if(shakeOn){shake=Math.max(shake,.12);p.camV+=.3*CAM_W*2.718;p.camCap=2;}
  const ang=aimAng(w.spread*(.7+.6*rnd()));gunBullet(ang,w.dmg,0);
  if(S.nz%2===0)gunTracer(ang,'#fff2a0','#ffb02e',.05,false);
  if(S.nz%6===0)emitNoise(p.x,p.y,GUNS[8].noise);
  const m=gunMuzzle(wpose());
  if(S.nz%2===0){jDir(m[0],m[1],1+(S.nz%3===0?1:0),-Math.PI/2,1.3,150,['#fff2a0','#ffb02e'],.22,100,1);}
  if(S.nz%2===1){const X=Math.round((W-112)/2+wpose().gx);gcase(X+84,WY0+36,rr(60,120),-rr(40,100),0);}
  if(S.nz%3===0)sfx('miniShot');
  jBloom(255,190,90,.22);
  if(p.ammo[0]<1)p.autoT=.3;
}
/* --- гранатомёт --- */
function shoot9(S){
  const p=P,c=Math.cos(p.a),s=Math.sin(p.a);
  p.ammo[3]--;p.cool=WEAPONS[9].rate;S.shotT=0;S.cyl++;
  gunKick(9,'gren');
  spawnProj({x:p.x+c*.45,y:p.y+s*.45,vx:c*11.5,vy:s*11.5,z:.38,vz:3.1,own:1,kind:'gren',dmg:105,splash:2.6,life:1.9,r:.13,bounce:0,gren:1,trail:'sm'});
  muzzleFx(9,gunMuzzle(wpose()));
  if(p.ammo[3]<1)p.autoT=.4;
}
function updateGren(q,dt){
  const steps=Math.max(1,Math.ceil(Math.hypot(q.vx,q.vy)*dt/.12)),sdt=dt/steps;
  for(let s=0;s<steps;s++){
    q.life-=sdt;
    let nx=q.x+q.vx*sdt,ny=q.y+q.vy*sdt;
    if(solidQ(Math.floor(nx),Math.floor(ny))){
      const sx=solidQ(Math.floor(nx),Math.floor(q.y)),sy=solidQ(Math.floor(q.x),Math.floor(ny));
      if(sx||!sy)q.vx*=-.55;if(sy||!sx)q.vy*=-.55;q.vz*=.8;nx=q.x;ny=q.y;sfxAt('gclink',q.x,q.y);q.bounce++;
    }
    q.x=nx;q.y=ny;q.vz-=10*sdt;q.z+=q.vz*sdt;
    if(q.z<=.06){q.z=.06;if(Math.abs(q.vz)>1.2){sfxAt('gclink',q.x,q.y);q.bounce++;}q.vz=Math.abs(q.vz)*.52;q.vx*=.78;q.vy*=.78;if(q.vz<.8)q.vz=0;}
    for(const e of enemies){if(!e.dead&&q.z<.9&&Math.hypot(e.x-q.x,e.y-q.y)<e.r+q.r+.05){q.dead=true;grenBoom(q);return;}}
    if(q.life<=0){q.dead=true;grenBoom(q);return;}
  }
}
function grenBoom(q){
  explode(q.x,q.y,q.splash,q.dmg,1);
  addFx(FXRING,q.x,q.y,.1,2.8,.5);
  const d=Math.hypot(P.x-q.x,P.y-q.y);
  if(d<12){const a=1-d/12;jBloom(255,170,70,.9*a);jPunch(.25*a);}
}
/* --- плазмаган --- */
function plasmaHit(q,target){
  if(target&&target!=='player'&&target.hp!==undefined){damageEnemy(target,q.dmg);hitMark(target);}
  splashDmg(q.x,q.y,.95,18);
  addFx(FXPL,q.x,q.y,.4,1.1,.38);addFx(FXSPARKP,q.x,q.y,.4,.3,.3);sfxAt('plasmaHit',q.x,q.y);
  const d=Math.hypot(P.x-q.x,P.y-q.y);if(d<8)jBloom(190,90,255,.4*(1-d/8));
}
function shoot10(S){
  const p=P,a=aimAng(.012),c=Math.cos(a),s=Math.sin(a);
  take(S,2,GUNS[10].cost);p.cool=WEAPONS[10].rate;S.shotT=0;S.heat+=.068;
  gunKick(10,'plasma');
  spawnProj({x:p.x+c*.4,y:p.y+s*.4,vx:c*17,vy:s*17,own:1,kind:'pball',dmg:24,life:2.4,r:.14,trail:'pl',onHit:plasmaHit});
  muzzleFx(10,gunMuzzle(wpose()));
  if(S.heat>=1){S.heat=1;S.vent=1.7;sfx('overheat');}
  if(p.ammo[2]<1)p.autoT=.3;
}
/* --- рельсотрон --- */
function fire11(S){
  const p=P,w=WEAPONS[11];
  take(S,2,GUNS[11].cost);S.charge=0;S.charging=false;S.fired=true;S.shotT=0;p.cool=1.1;S.coolT=1.5;S.vent=1.6;S.heat=1;
  loopStop('rail',.02);gunKick(11,'railFire');
  const R=traceRay(p.a,40);let last=null;
  for(const h of R.hits){
    const hx=p.x+R.dx*h.t,hy=p.y+R.dy*h.t;
    if(h.kind===1){damageEnemy(h.o,w.dmg);last=h.o;addFx(FXRAIL,hx,hy,.42,1.3,.5);}
    else{damageBarrel(h.o,w.dmg);addFx(FXRAIL,hx,hy,.35,1,.4);}
  }
  if(last)hitMark(last);
  const wx=p.x+R.dx*(R.wall-.12),wy=p.y+R.dy*(R.wall-.12);
  addFx(FXRAIL,wx,wy,.45,2.1,.6);addFx(FXRING,wx,wy,.45,2.4,.5);
  const m=gunMuzzle(wpose());jb.push({t:0,life:.55,x0:m[0],y0:m[1],x1:W/2,y1:H/2});
  muzzleFx(11,m);jSpark(W/2,H/2,16,180,['#ffffff','#7ff6ff'],.45,60);jRing(W/2,H/2,3,40,.35,'#cffcff',2);
  jBloom(140,240,255,1.1);jPunch(.5);
  if(shakeOn)shake=Math.max(shake,.9);
}
/* --- огнемёт --- */
function shoot12(S){
  const p=P,a=aimAng(.075),c=Math.cos(a),s=Math.sin(a),v=6.6+rnd()*1.6;
  take(S,4,GUNS[12].cost);S.nz++;p.lastShot=gameClock;p.flash=.06;
  spawnProj({x:p.x+c*.35,y:p.y+s*.35,vx:c*v,vy:s*v,own:1,kind:'fire',fire:1,dmg:4.5,life:.62,age:0,r:.14,hit:new Set(),seed:rnd()*9});
  if(S.nz%5===0)emitNoise(p.x,p.y,GUNS[12].noise);
  const m=gunMuzzle(wpose());
  for(let i=0;i<2;i++){const sp=rr(-.5,.5),sp2=rr(-.18,.1);
    jAdd({k:'fl',x:m[0]+rr(-2,2),y:m[1],vx:(W/2-m[0])*rr(.5,1.1)+sp*60,vy:(H/2-m[1])*rr(.6,1.2)+sp2*60-8,s0:10,s1:rr(40,70),life:rr(.38,.62),a:.9,add:1,dr:.4});}
  if(S.nz%2===0)jAdd({k:'sm',x:m[0],y:m[1]-4,vx:(W/2-m[0])*.7+rr(-20,20),vy:-rr(30,70),s0:8,s1:rr(40,64),life:rr(.7,1.1),a:.55,dr:.5});
  if(rnd()<.35)jAdd({k:'st',x:m[0],y:m[1],vx:rr(-80,80),vy:-rr(60,160),life:rr(.4,.9),c:'#ffb02e',len:.04,w:1,g:90,dr:.4,add:1});
  jBloom(255,120,30,.34+.1*Math.sin(gameClock*40));
  if(p.ammo[4]<1)p.autoT=.2;
}
function updateFire(q,dt){
  const steps=Math.max(1,Math.ceil(Math.hypot(q.vx,q.vy)*dt/.14)),sdt=dt/steps;
  for(let s=0;s<steps;s++){
    q.age+=sdt;q.life-=sdt;q.r=.14+q.age*.5;const dr=Math.max(0,1-1.5*sdt);q.vx*=dr;q.vy*=dr;
    q.x+=q.vx*sdt;q.y+=q.vy*sdt;
    if(solidQ(Math.floor(q.x),Math.floor(q.y))||q.life<=0){q.dead=true;if(q.life>0)addFx(FXBURN,q.x-q.vx*.04,q.y-q.vy*.04,.3,.6,.4);return;}
    for(const e of enemies){if(e.dead)continue;if(Math.hypot(e.x-q.x,e.y-q.y)<e.r+q.r){
      if(!q.hit.has(e)){q.hit.add(e);damageEnemy(e,q.dmg,{quiet:1});}e.burn=Math.max(e.burn||0,2.4);}}
    for(const b of barrels){if(!b.dead&&!q.hit.has(b)&&Math.hypot(b.x-q.x,b.y-q.y)<b.r+q.r){q.hit.add(b);damageBarrel(b,5);}}
  }
}
function burnTick(dt){
  for(const e of enemies){
    if(!(e.burn>0))continue;
    if(e.dead){e.burn=0;continue;}
    e.burn-=dt;e.burnT=(e.burnT||0)+dt;
    if(e.burnT>=.22){e.burnT=0;damageEnemy(e,4.4,{quiet:1});addFx(FXBURN,e.x+rr(-.12,.12),e.y+rr(-.12,.12),.25+rnd()*.4,.55,.45);if(rnd()<.3)sfxAt('burn',e.x,e.y);}
  }
}
/* --- тесла --- */
function tick13(S){
  const p=P,ca=Math.cos(p.a),sa=Math.sin(p.a);
  take(S,2,GUNS[13].cost);p.lastShot=gameClock;
  // цель: ближайший враг в узком конусе с прямой видимостью (лёгкая помощь прицеливания) — иначе стена
  let best=null,bd=1e9;
  for(const e of enemies){
    if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);if(d>8||d<.1)continue;
    const da=Math.abs(angDiff(Math.atan2(dy,dx),p.a));if(da>.11+.25/d)continue;
    if(!hasLOS(p.x,p.y,e.x,e.y))continue;if(d<bd){bd=d;best=e;}
  }
  const zap=[{x:p.x,y:p.y,z:0}];
  const ez=e=>(e.d.fly?e.d.lift:0)+e.d.sc*.5;
  if(best){
    const hit=new Set([best]);zap.push({x:best.x,y:best.y,z:ez(best)});
    damageEnemy(best,WEAPONS[13].dmg,{quiet:1});if(best.type!=='boss')best.stun=Math.max(best.stun||0,.16);hitMark(best);
    let cur=best,dmg=4;
    for(let n=0;n<3;n++){
      let nx=null,nd=3.6;
      for(const e of enemies){if(e.dead||hit.has(e))continue;const d=Math.hypot(e.x-cur.x,e.y-cur.y);if(d<nd&&hasLOS(cur.x,cur.y,e.x,e.y)){nd=d;nx=e;}}
      if(!nx)break;hit.add(nx);zap.push({x:nx.x,y:nx.y,z:ez(nx),chain:1});damageEnemy(nx,dmg,{quiet:1});if(nx.type!=='boss')nx.stun=Math.max(nx.stun||0,.12);dmg*=.75;cur=nx;
    }
    for(const q of zap.slice(1))if(rnd()<.5)addFx(FXELEC,q.x,q.y,q.z,.5,.18);
  }else{
    const R=traceRay(p.a,7.5);let t=R.wall,bh=R.hits[0];
    if(bh){t=bh.t;if(bh.kind===2)damageBarrel(bh.o,3);}
    zap.push({x:p.x+R.dx*t,y:p.y+R.dy*t,z:.4,end:1});
    if(rnd()<.4)addFx(FXELEC,p.x+R.dx*(t-.1),p.y+R.dy*(t-.1),.4,.5,.18);
  }
  S.zap=zap;
}
/* --- обновление состояния по оружиям --- */
const GU={};
GU[6]=(S,dt,held,ready,pool)=>{
  const p=P;
  S.cylV+=((S.cyl*1.0472-S.cylA)*1100-S.cylV*42)*dt;S.cylA+=S.cylV*dt;
  if(S.rl)gunRelStep(6,S,dt);else S.clip=Math.min(S.clip,pool);
  if(!S.rl&&ready&&p.cool<=0){
    if(S.clip<1&&pool>0)gunReload(6);
    else if(held){if(S.clip<1)dryFire(6);else shoot6(S);}
  }
};
GU[7]=(S,dt,held,ready,pool)=>{
  const p=P;S.bT[0]+=dt;S.bT[1]+=dt;
  if(S.rl)gunRelStep(7,S,dt);else S.clip=Math.min(S.clip,pool);
  if(!S.rl&&ready&&p.cool<=0){
    if(S.clip<1&&pool>0)gunReload(7);
    else if(held){if(S.clip<1)dryFire(7);else shoot7(S);}
  }
};
GU[8]=(S,dt,held,ready,pool)=>{
  const p=P,want=held&&ready&&pool>0;
  const was=S.spin;S.spin=want?Math.min(1,S.spin+dt/.7):Math.max(0,S.spin-dt/1.6);S.ang+=S.spin*dt*36;
  if(want&&was<=0)sfx('miniWind');
  S.firing=want&&S.spin>.86;
  if(S.firing){S.fa+=dt;let n=0;while(S.fa>=.05&&n++<3){S.fa-=.05;if(P.ammo[0]>=1)shoot8(S);}}else S.fa=0;
  if(held&&ready&&pool<1)dryFire(8);
  if(S.heat>.55&&rnd()<dt*S.heat*14){const m=gunMuzzle(wpose());jSmoke(m[0]+rr(-12,12),m[1]+rr(-4,6),1,0,-22,4,13,.9,.4);}
  // звук: вой раскрутки + «рубленый» огонь
  if(AC&&!muted){
    if(S.spin>.01){const L=loopStart('mini');if(L){loopSet(L,1);{const sp=S.spin;loopP(L.wg.gain,sp*.12,.08);loopP(L.a.frequency,34+sp*72,.08);loopP(L.b.frequency,17+sp*36,.08);loopP(L.mf.frequency,200+sp*420,.08);loopP(L.ng.gain,sp*sp*.05,.08);loopP(L.nb.frequency,320+sp*700,.08);loopP(L.rg.gain,sp*.04,.08);loopP(L.rl.frequency,5+sp*20,.1);}loopP(L.fg.gain,S.firing?.5:0,.03);loopP(L.lfo.frequency,20,.1);}}
    else loopStop('mini',.12);
  }
};
GU[9]=(S,dt,held,ready,pool)=>{
  const p=P;S.cylV+=((S.cyl*1.0472-S.cylA)*260-S.cylV*18)*dt;S.cylA+=S.cylV*dt;
  if(S.shotT<.36&&S.shotT+dt>=.36)sfx('drumTick');
  if(ready&&p.cool<=0&&held){if(pool<1)dryFire(9);else shoot9(S);}
};
GU[10]=(S,dt,held,ready,pool)=>{
  const p=P;
  if(S.vent>0){
    S.vent-=dt;S.heat=Math.max(0,S.heat-dt*.62);
    if(rnd()<dt*40){const m=Math.round((W-112)/2+wpose().gx);for(const sx of[-1,1])jAdd({k:'sm',x:m+56+sx*40,y:WY0+rr(38,60),vx:sx*rr(14,40),vy:-rr(10,50),s0:3,s1:rr(12,24),life:rr(.45,.9),a:.55,dr:.6,add:0});}
    if(S.vent<=0){S.heat=0;sfx('vent');}
    return;
  }
  if(S.shotT>.3)S.heat=Math.max(0,S.heat-dt*.32);
  if(ready&&p.cool<=0&&held){if(pool<2)dryFire(10);else shoot10(S);}
};
GU[11]=(S,dt,held,ready,pool)=>{
  const p=P;
  if(S.coolT>0){
    S.coolT-=dt;S.heat=Math.max(0,S.heat-dt*.7);
    if(S.vent>0){S.vent-=dt;if(rnd()<dt*50){const X=Math.round((W-112)/2+wpose().gx);for(const sx of[-1,1])jAdd({k:'sm',x:X+56+sx*30,y:WY0+rr(10,50),vx:sx*rr(14,44),vy:-rr(20,60),s0:3,s1:rr(12,26),life:rr(.5,1),a:.6,dr:.6});}}
    if(S.coolT<=0)sfx('railVent');
  }
  if(!held)S.fired=false;
  const can=ready&&S.coolT<=0&&!S.fired&&p.cool<=0;
  if(held&&can){
    if(pool<5){dryFire(11);return;}
    if(!S.charging){S.charging=true;if(AC)loopStart('rail');}
    S.charge=Math.min(1,S.charge+dt/.95);
    if(S.charge>=1){fire11(S);return;}
  }else if(S.charging){S.charging=false;if(S.charge>.15)sfx('railAbort');loopStop('rail',.05);}
  if(!S.charging)S.charge=Math.max(0,S.charge-dt*2.2);
  if(S.charging){   // искры на катушках, свет нарастает
    const m=gunMuzzle(wpose());
    if(rnd()<dt*(10+S.charge*60))jSpark(m[0]+rr(-12,12),m[1]+rr(0,34),1,90,['#7ff6ff','#ffffff'],.2,0);
    jBloom(100,230,255,.12+S.charge*.38);
    const L=LP.rail;if(L){loopSet(L,.35+S.charge*.5);loopP(L.a.frequency,90+S.charge*S.charge*1900,.05);loopP(L.b.frequency,45+S.charge*140,.05);loopP(L.c.frequency,180+S.charge*S.charge*1500,.05);}
  }
};
GU[12]=(S,dt,held,ready,pool)=>{
  const p=P,want=held&&ready&&pool>0;
  if(want&&!S.on){S.on=true;S.ft=0;sfx('flameStart');if(AC){const L=loopStart('flame');loopSet(L,.7,.1);}}
  if(!want&&S.on){S.on=false;sfx('flameEnd');loopStop('flame',.12);}
  if(S.on){S.ft+=dt;let n=0;while(S.ft>=.045&&n++<3){S.ft-=.045;if(P.ammo[4]>=1)shoot12(S);}
    const L=LP.flame;if(L){loopP(L.nf.frequency,700+rnd()*900,.05);loopP(L.rum.frequency,42+rnd()*12,.05);}
    if(shakeOn)shake=Math.max(shake,.05);}
  else{   // дежурный огонёк
    if(rnd()<dt*14){const m=gunMuzzle(wpose());jAdd({k:'fl',x:m[0]+rr(-1,1),y:m[1]-1,vx:rr(-5,5),vy:-rr(14,30),s0:4,s1:rr(8,13),life:rr(.2,.4),a:.8,add:1});}
  }
  if(held&&ready&&pool<1)dryFire(12);
};
GU[13]=(S,dt,held,ready,pool)=>{
  const p=P,want=held&&ready&&pool>0;
  if(want&&!S.on){S.on=true;S.tt=0;sfx('teslaStart');if(AC)loopSet(loopStart('tesla'),.5,.04);}
  if(!want&&S.on){S.on=false;S.zap=null;sfx('teslaEnd');loopStop('tesla',.08);}
  if(S.on){
    S.tt+=dt;let n=0;while(S.tt>=.07&&n++<2){S.tt-=.07;if(P.ammo[2]>=1)tick13(S);}
    jBloom(70,190,255,.3+.12*Math.sin(gameClock*70));if(shakeOn)shake=Math.max(shake,.07);
    const L=LP.tesla;if(L){loopP(L.o1.frequency,100+rnd()*40,.03);loopP(L.lfo.frequency,40+rnd()*40,.03);}
    const m=gunMuzzle(wpose());
    if(rnd()<dt*40)jSpark(m[0],m[1],2,110,['#ffffff','#7fe8ff'],.18,0);
  }
  if(held&&ready&&pool<1)dryFire(13);
};
const GUNMIN=k=>GUNS[k].cost;
function gunUpdate(dt,held){
  const p=P,k=p.cur,S=gsOf(k),ready=p.low<=0&&p.swTo<0,pool=p.ammo[WEAPONS[k].ammo];
  S.t+=dt;S.shotT+=dt;
  if(!held)p.dryHeld=false;
  GU[k](S,dt,held,ready,pool);
  if(k!==8)S.heat=k===10||k===11?S.heat:Math.max(0,S.heat-dt*.3);else S.heat=Math.max(0,S.heat-dt*.18);
}
function gunWorldUpdate(dt){updateJuice(dt);burnTick(dt);}
function gunOnSwitch(){   // оружие убрано: гасим циклы, раскрутку, заряд
  const S=P.gs[P.cur];loopsOff();
  if(S){gunCancelReload(S);S.spin=0;S.on=false;S.charging=false;S.charge=0;S.zap=null;S.fa=0;S.firing=false;if(S.vent>0&&P.cur===10)S.vent=0;}
}
/* --- поза (вызывается из wpose) --- */
const GP={};
GP[6]=(o,d,S)=>{
  const r=S.rl,t=r?r.t:0,dip=r?ss(0,.2,t)-ss(1.55,1.8,t):0;
  o.gx-=4*dip;o.gy+=5*dip;o.rot-=.1*dip;
  d.hamm=1-ss(.06,.3,S.shotT);d.cyl=S.cylA+(r&&t>1.5?4*Math.PI*(1-Math.pow(1-clamp((t-1.5)/.3,0,1),2)):0);
  d.open=r?ss(.12,.34,t)-ss(1.22,1.45,t):0;d.live=S.live;
  d.hx=null;
  if(r&&t>.45&&t<1.32){d.hx=-80+56*ss(.48,.82,t)-56*ss(1.0,1.28,t);d.hy=11*(ss(.48,.82,t)-ss(1.0,1.28,t));d.held=!r.ins;}
};
GP[7]=(o,d,S)=>{
  const r=S.rl,t=r?r.t:0,dip=r?ss(0,.24,t)-ss(1.25,1.45,t):0;
  o.gx+=3*dip;o.gy+=4*dip;
  d.open=r?ss(.14,.36,t)-ss(1.04,1.26,t):0;d.hx=null;d.bT=S.bT;d.mz=S.lastB?rz2(P3(10.3,-12.6,99)):rz2(P3(5.7,-12.6,99));
  d.sh=r&&d.open>.15&&(t<.36||t>.84);d.shUp=ss(.2,.36,t)*(t<.36?1:0)+ss(.82,.92,t)*(t>.84?1:0)*0;
  if(r&&t>.42&&t<1.18){d.hx=-80*(1-ss(.46,.82,t))-80*ss(.92,1.14,t);d.hy=-4*ss(.46,.82,t);d.held=!r.ins;}   // патроны несёт левая рука
};
GP[8]=(o,d,S)=>{
  d.ang=S.ang;d.spin=S.spin;d.heat=S.heat;d.firing=S.firing;d.shotT=S.shotT;
  if(S.spin>.05){o.gx+=(rnd()-.5)*S.spin*1.2+(S.firing?(rnd()-.5)*2:0);o.gy+=(rnd()-.5)*S.spin*.8+(S.firing?rnd()*1.4:0);}
};
GP[9]=(o,d,S)=>{d.cyl=S.cylA;d.shotT=S.shotT;o.gy+=2*Math.sin(clamp(S.shotT/.3,0,1)*Math.PI);};
GP[10]=(o,d,S)=>{d.heat=S.heat;d.vent=S.vent>0?Math.min(1,S.vent/.35)*(S.vent>1.45?1:1):0;d.shotT=S.shotT;d.venting=S.vent>0;d.ventOpen=S.vent>0?ss(0,.15,1.7-S.vent)*(1-ss(1.5,1.7,1.7-S.vent)):0;
  if(S.vent>0)o.gy+=1.5*Math.sin(gameClock*60);};
GP[11]=(o,d,S)=>{
  d.charge=S.charge;d.heat=S.heat;d.shotT=S.shotT;d.vent=S.vent>0;d.plate=S.coolT>0?ss(0,.2,1.5-S.coolT)*(1-ss(1.2,1.5,1.5-S.coolT)):0;
  if(S.charge>0){o.gx+=Math.sin(gameClock*90)*S.charge*S.charge*1.2;o.gy+=Math.cos(gameClock*77)*S.charge*S.charge*.9;o.gy+=S.charge*2;}
};
GP[12]=(o,d,S)=>{d.on=S.on;d.t=S.t;d.shotT=S.shotT;if(S.on){o.gx+=(rnd()-.5)*1.4;o.gy+=(rnd()-.5)*1.2;}};
GP[13]=(o,d,S)=>{d.on=S.on;d.t=S.t;if(S.on){o.gx+=(rnd()-.5)*1.6;o.gy+=(rnd()-.5)*1.2;}};
function gunPose(o){
  const p=P,k=p.cur,S=gsOf(k),G=GUNS[k],d=o.d;
  o.gy+=p.rec*G.rk[0];o.gx+=p.rec*G.rk[1]*p.rs;o.rot=-p.rec*G.rk[2];
  if(p.dry>0)o.gy+=1.5*Math.sin(p.dry/.14*Math.PI);
  GP[k](o,d,S);
  return o;
}
function gunMuzzle(o){
  const k=P.cur,m=(o.d&&o.d.mz)||GMZ[k]||[56,3],X=Math.round((W-112)/2+o.gx),Y=Math.round(WY0+o.gy),r=o.rot||0,c=Math.cos(r),s=Math.sin(r),dx=m[0]-GPV[0],dy=m[1]-GPV[1];
  return[X+GPV[0]+dx*c-dy*s,Y+GPV[1]+dx*s+dy*c];
}
function hudWeapon(){
  const k=P.cur,w=WEAPONS[k];
  if(isSaw(k)){const r=SAW.fuel>0;return{name:w.name,main:r?Math.ceil(SAW.fuel):'—',res:r?'сек':'',empty:!r,prog:r?SAW.fuel/SAW_FUEL:(SAW.prog>0?SAW.prog/SAW.combo.length:-1)};}
  if(isMel(k))return{name:w.name,main:'∞',res:'',empty:false,prog:-1};
  const pool=P.ammo[w.ammo];
  if(isGun(k)){
    const S=gsOf(k),G=GUNS[k];let main=G.clip?S.clip:Math.floor(pool),prog=-1,name=w.name;
    if(S.rl){prog=clamp(S.rl.t/S.rl.dur,0,1);name='ПЕРЕЗАРЯДКА';}
    else if(k===11&&S.charge>0)prog=S.charge;
    if(k===10&&S.vent>0){name='ПЕРЕГРЕВ!';prog=1-S.vent/1.7;}
    if(k===11&&S.coolT>0){name='ОХЛАЖДЕНИЕ';prog=1-S.coolT/1.5;}
    return{name,main,res:G.clip?'/ '+Math.max(0,pool-S.clip):'',empty:main<1,prog};
  }
  const cs=CLIP[k],main=cs?P.clip[k]:pool;
  return{name:P.rl?'ПЕРЕЗАРЯДКА':w.name,main,res:cs?'/ '+(pool-P.clip[k]):'',empty:main<1,prog:P.rl?clamp(P.rl.t/P.rl.dur,0,1):-1};
}
function slotKey(n){
  const g=SLOTG[n];if(!g)return;const cur=P.swTo>=0?P.swTo:P.cur,own=g.filter(k=>P.weapons[k]);if(!own.length)return;
  const i=own.indexOf(cur);switchTo(own[(i+1)%own.length]);
}
const outOfAmmo=k=>isMel(k)||isSaw(k)?false:P.ammo[WEAPONS[k].ammo]<(GUNS[k]?Math.max(.5,Math.min(1,GUNS[k].cost)):1);
/* --- спрайты снарядов в мире --- */
function projSprite(q){
  if(q.kind==='fire'){const i=Math.min(5,Math.floor(q.age/.62*6));return{spr:FIREB[i],h:.28+q.age*1.1,lift:.28-q.age*.2+q.age*.3};}
  if(q.kind==='gren')return{spr:(Math.floor(gameClock*8+q.x)&1)||q.life<.5?SP.grenOn:SP.gren,h:.2,lift:Math.max(0,q.z-.1)};
  if(q.kind==='pball')return{spr:SP.pball,h:.42,lift:.2};
  return null;
}
function projTrail(q,dt){
  if(!q.trail)return;
  q.tt=(q.tt||0)-dt;if(q.tt>0)return;
  if(q.trail==='pl'){q.tt=.03;addFx(FXSPARKP,q.x,q.y,.2+rnd()*.1,.2,.28);}
  else if(q.trail==='sm'){q.tt=.045;addFx(FXSMK,q.x,q.y,Math.max(0,q.z-.05),.28,.6);}
  else if(q.trail==='rk'){q.tt=.03;addFx(FXSMK,q.x,q.y,.3,.34,.7);addFx(FXBURN,q.x,q.y,.28,.3,.2);}
}

/* =====================================================================
   НОВОЕ ОРУЖИЕ · ЧАСТЬ 4 — отрисовка: слои, динамические детали (барабаны, стволы, катушки), вспышки
   ===================================================================== */
const hexRGB=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function mixC(a,b,t){const A=hexRGB(a),B=hexRGB(b);return'rgb('+Math.round(A[0]+(B[0]-A[0])*t)+','+Math.round(A[1]+(B[1]-A[1])*t)+','+Math.round(A[2]+(B[2]-A[2])*t)+')';}
function E(g,c,x,y,rx,ry){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();}
function glowAt(g,n,x,y,s,a){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,a);g.imageSmoothingEnabled=true;g.drawImage(GLOW[n].c,x-s/2,y-s/2,s,s);g.restore();}
function starFlash(g,x,y,R,cols,n,seed,xs){
  for(let li=0;li<cols.length;li++){
    const sc=1-li*.3;g.fillStyle=cols[li];g.beginPath();
    for(let i=0;i<n*2;i++){const a=i*Math.PI/n+seed,lg=i%2===0,r=(lg?.62+hash(i,(seed*10)|0,9)*.38:.26)*R*sc;const px=x+Math.cos(a)*r*(xs||1.2),py=y+Math.sin(a)*r*.9;i?g.lineTo(px,py):g.moveTo(px,py);}
    g.closePath();g.fill();
  }
}
/* барабан револьвера/гранатомёта: вид сзади, камеры вращаются */
function cylDraw(g,cx,cy,ang,live,rx,ry,nch,gren){
  E(g,OL,cx,cy,rx+1.6,ry+1.6);E(g,C.s1,cx,cy,rx,ry);
  g.fillStyle=C.s3;g.beginPath();g.ellipse(cx,cy-1,rx-1.5,ry-2,0,Math.PI*1.08,Math.PI*1.92);g.fill();
  E(g,C.s2,cx,cy+1,rx-3.5,ry-4);
  for(let i=0;i<nch;i++){
    const a=ang+i*TAU/nch-Math.PI/2,x=cx+Math.cos(a)*rx*.62,y=cy+Math.sin(a)*ry*.62,r1=gren?5.6:3.9,r2=gren?4.7:3.1,fr=y<cy-ry*.2?1:0;
    E(g,OL,x,y,r1,r1*.88);E(g,'#080a0e',x,y,r2,r2*.86);
    if(live[i]){
      if(gren){E(g,C2.gr1,x,y,r2-.3,(r2-.3)*.86);E(g,C2.gr2,x-1,y-1,r2*.45,r2*.4);R(g,C.y1,Math.round(x-r2+1),Math.round(y),Math.round(r2*2-2),1);}
      else{E(g,C2.b1,x,y,2.5,2.2);E(g,C2.b2,x-.5,y-.5,1.4,1.1);E(g,C2.b0,x,y,.9,.8);}
    }else if(!gren){E(g,C.s0,x,y,2.2,1.9);E(g,'#020304',x,y,1.2,1);}
  }
  E(g,OL,cx,cy,3.8,3.2);E(g,C.s3,cx,cy,2.9,2.3);E(g,C.s1,cx+.4,cy+.4,1.4,1.1);
}
/* задний срез барабана (виден, когда он откинут): R — радиус в пикселях */
function cylRear(g,cx,cy,ang,live,R,nch){
  E(g,OL,cx,cy,R+1.2,R+1.2);E(g,C.s1,cx,cy,R,R);E(g,C.s2,cx,cy+.5,R-1.5,R-1.5);
  const cr=R*.27;
  for(let i=0;i<nch;i++){
    const a=ang+i*TAU/nch-Math.PI/2,x=cx+Math.cos(a)*R*.6,y=cy+Math.sin(a)*R*.6;
    E(g,OL,x,y,cr+.8,cr+.8);E(g,'#080a0e',x,y,cr,cr);
    if(live&&live[i]){E(g,C2.b1,x,y,cr*.72,cr*.72);E(g,C2.b2,x-.4,y-.4,cr*.35,cr*.35);}
  }
  E(g,OL,cx,cy,1.9,1.9);E(g,C.s3,cx,cy,1.2,1.2);
}
const cylPh=a=>{const t=(((a/(TAU/6))%1)+1)%1;return Math.min(3,Math.floor(t*4));};
const DG={};
/* ---- 6. РЕВОЛЬВЕР ---- */
DG[6]=(o,d,X,Y,put,g)=>{
  const S=WG.rv,op=d.open;
  put(S.hand);
  if(op>.04){
    const c=P3(9,-15.8,40),ox=Math.round(-26*op),oy=Math.round(12*op);
    put(S.frame);
    g.strokeStyle=OL;g.lineWidth=5;g.beginPath();g.moveTo(X+c[0]-2,Y+c[1]+3);g.lineTo(X+c[0]+ox,Y+c[1]+oy);g.stroke();
    g.strokeStyle=C.s2;g.lineWidth=2.4;g.beginPath();g.moveTo(X+c[0]-2,Y+c[1]+3);g.lineTo(X+c[0]+ox,Y+c[1]+oy);g.stroke();
    put(S.cyl[cylPh(d.cyl)],ox,oy);
    cylRear(g,X+c[0]+ox,Y+c[1]+oy,d.cyl,d.live,9.5,6);
  }else{
    put(S.cyl[cylPh(d.cyl)]);put(S.frame);
  }
  put(S.ham,0,-Math.round(6*d.hamm));
  if(d.hx!==null)put(d.held?S.hc:S.he,d.hx,d.hy);
};
/* ---- 7. ДВУСТВОЛКА ---- */
DG[7]=(o,d,X,Y,put,g)=>{
  const S=WG.db,op=d.open;
  put(S.hand);
  // ствольный блок «переламывается» на шарнире у казённика: готовые кадры поворота вниз
  if(op>.02){
    put(S.barA[clamp(Math.round(op*(S.barA.length-1)),0,S.barA.length-1)]);
  }else{
    const k0=Math.round(7*Math.exp(-d.bT[0]*14)*(1-ss(0,.18,d.bT[0]))),k1=Math.round(7*Math.exp(-d.bT[1]*14)*(1-ss(0,.18,d.bT[1])));
    put(S.bar,0,Math.max(k0,k1)>0?Math.round((k0+k1)/2):0);
  }
  put(S.recv);
  if(op>.08){   // открытые казённики: гильзы выталкиваются экстракторами вверх
    for(const sg of[-1,1]){const c=P3(8+sg*2.3,-12.6,52),x=X+c[0],y=Y+c[1]+1;E(g,OL,x,y,4.4,3);E(g,'#0a0d12',x,y,3.6,2.4);E(g,C2.b1,x,y,2.6,1.7);E(g,'#171c24',x,y,1.5,1);
      if(d.sh){const lift=d.shUp*5;E(g,OL,x,y-3-lift,3,2.2);E(g,C2.rd1,x,y-3-lift,2.4,1.7);E(g,C2.b1,x,y-3.6-lift,1.6,1);}}
  }
  put(S.hl,Math.round(-52*op),Math.round(30*op));
  if(d.hx!==null)put(S.hs,d.hx-4,d.hy+4);
};
/* ---- 8. МИНИГАН (стволы — динамика в перспективе) ---- */
function clusterDraw(g,X,Y,ang,spin,heat){
  const cx=5,cy=-14,R=5.4,z0=54,z1=92,N=6;
  const steel=mixC(C.s3,'#ff7a1a',Math.min(1,heat*1.25)),dark=mixC(C.s1,'#a01e08',Math.min(1,heat*1.1));
  const ring=(z,rr,w,col)=>{const c=P3(cx,cy,z),r=F3*rr/z;g.strokeStyle=OL;g.lineWidth=w+1.6;g.beginPath();g.arc(X+c[0],Y+c[1],r,0,TAU);g.stroke();g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(X+c[0],Y+c[1],r,0,TAU);g.stroke();};
  const c0=P3(cx,cy,z0),r0=F3*(R+2.6)/z0;E(g,OL,X+c0[0],Y+c0[1],r0+1,r0+1);E(g,C.s0,X+c0[0],Y+c0[1],r0,r0);
  const blur=spin>.45?Math.min(3,Math.ceil(spin*3.4)):1;
  for(let j=blur-1;j>=0;j--){
    const a0=ang-j*.17*spin,al=blur===1?1:(j===0?.9:.38/j);g.globalAlpha=al*(spin>.8&&j>0?.8:1);
    const order=[];for(let i=0;i<N;i++)order.push(a0+i*TAU/N);
    order.sort((a,b)=>Math.sin(a)-Math.sin(b));
    for(const a of order){
      const sa=Math.sin(a),n=P3(cx+Math.cos(a)*R,cy+sa*R,z0),f=P3(cx+Math.cos(a)*R,cy+sa*R,z1);
      const wn=F3*1.5/z0,wf=F3*1.15/z1,ax=f[0]-n[0],ay=f[1]-n[1],l=Math.hypot(ax,ay)||1,nx=-ay/l,ny=ax/l;
      const sh=mixC(dark,steel,.35+.65*(sa*.5+.5));
      g.fillStyle=OL;g.beginPath();g.moveTo(X+n[0]+nx*(wn+.9),Y+n[1]+ny*(wn+.9));g.lineTo(X+f[0]+nx*(wf+.9),Y+f[1]+ny*(wf+.9));g.lineTo(X+f[0]-nx*(wf+.9),Y+f[1]-ny*(wf+.9));g.lineTo(X+n[0]-nx*(wn+.9),Y+n[1]-ny*(wn+.9));g.closePath();g.fill();
      g.fillStyle=sh;g.beginPath();g.moveTo(X+n[0]+nx*wn,Y+n[1]+ny*wn);g.lineTo(X+f[0]+nx*wf,Y+f[1]+ny*wf);g.lineTo(X+f[0]-nx*wf,Y+f[1]-ny*wf);g.lineTo(X+n[0]-nx*wn,Y+n[1]-ny*wn);g.closePath();g.fill();
      E(g,OL,X+f[0],Y+f[1],wf+.8,wf+.8);E(g,'#050608',X+f[0],Y+f[1],wf*.6,wf*.6);
    }
  }
  g.globalAlpha=1;
  ring(66,R+1.6,1.6,C.s2);ring(82,R+1.6,1.6,C.s2);
  if(spin>.55){g.globalAlpha=(spin-.5)*.4;const c=P3(cx,cy,74),r=F3*R/74;g.strokeStyle=C.s4;g.lineWidth=6;g.beginPath();g.arc(X+c[0],Y+c[1],r,0,TAU);g.stroke();g.globalAlpha=1;}
  if(heat>.1){const f=P3(cx,cy,z1);glowAt(g,'o',X+f[0],Y+f[1],20+heat*18,heat*.6);}
}
DG[8]=(o,d,X,Y,put,g)=>{
  const S=WG.mg;
  clusterDraw(g,X,Y,d.ang,d.spin,d.heat);
  if(d.firing&&d.shotT<.05){const f=P3(5,-14,93);glowAt(g,'o',X+f[0],Y+f[1],26,.55);}
  put(S.body);
  // лента патронов от бокса к механизму
  const ph=(d.ang/TAU)*.9,a=P3(12,-8,36),b=P3(7,-10.5,42);
  for(let i=0;i<6;i++){const u=((i/6)+ph)%1,x=Math.round(X+a[0]+(b[0]-a[0])*u),y=Math.round(Y+a[1]+(b[1]-a[1])*u-3*Math.sin(u*Math.PI));
    g.fillStyle=OL;g.fillRect(x-1,y-1,5,4);g.fillStyle=C2.b1;g.fillRect(x,y,3,2);g.fillStyle=C2.b2;g.fillRect(x,y,3,1);}
  put(S.hands);
};
/* ---- 9. ГРАНАТОМЁТ ---- */
DG[9]=(o,d,X,Y,put,g)=>{
  const S=WG.gl;
  put(S.frame);put(S.cyl[cylPh(d.cyl)]);put(S.hands);
};
/* ---- 10. ПЛАЗМАГАН ---- */
function lite(g,pts,w,al,c1,c2,c3){g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';bolt(g,pts[0],pts[1],pts[2],pts[3],pts[4]||5,pts[5]||3,w,al,[c1,c2,c3]);g.restore();}
DG[10]=(o,d,X,Y,put,g)=>{
  const S=WG.pl,hot=d.heat,pulse=.5+.5*Math.sin(gameClock*6);
  put(S.prongs);put(S.body);
  const flare=d.shotT<.16?1-d.shotT/.16:0,core=P3(8,-10.6,42),cx=X+core[0],cy=Y+core[1];
  const rad=11+pulse*2.5+flare*9+hot*4;
  glowAt(g,hot>.55?'o':'v',cx,cy,rad*2,.9);glowAt(g,'w',cx,cy,rad*.7+flare*6,.7+flare*.3);
  const tl=P3(2.8,-12,91.5),tr=P3(13.2,-12,91.5);
  lite(g,[X+tl[0],Y+tl[1],X+tr[0],Y+tr[1],6,2+flare*3],.8,.5+.4*pulse+flare,'#8a30ff','#d890ff','#ffffff');
  glowAt(g,'v',X+tl[0],Y+tl[1],9+flare*8,.9);glowAt(g,'v',X+tr[0],Y+tr[1],9+flare*8,.9);
  if(hot>.2){g.save();g.globalAlpha=Math.min(.95,hot);g.globalCompositeOperation='lighter';const vo=Math.round(d.ventOpen*3);put(S.vent,-vo,0);put(S.vent,vo,0);g.restore();}
  if(d.venting){const a=P3(1.4,-14.6,38),b=P3(14.6,-14.6,38);glowAt(g,'o',X+a[0],Y+a[1],26,.5);glowAt(g,'o',X+b[0],Y+b[1],26,.5);}
  if(flare>0){const f=flare,a=P3(2.8,-12,60+(1-f)*30),b=P3(13.2,-12,60+(1-f)*30);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=f*.8;g.strokeStyle='#e8b8ff';g.lineWidth=1.5;g.beginPath();g.moveTo(X+a[0],Y+a[1]);g.lineTo(X+b[0],Y+b[1]);g.stroke();g.restore();}
  put(S.hands);
};
/* ---- 11. РЕЛЬСОТРОН ---- */
DG[11]=(o,d,X,Y,put,g)=>{
  const S=WG.rl,ch=d.charge,hot=d.heat,pl=Math.round(d.plate*8);
  put(S.pl,-pl,0);put(S.pr,pl,0);
  const slide=d.shotT<.25?Math.round(5*Math.exp(-d.shotT*16)):0;
  put(S.rails,0,slide);
  const zs=[52,64,76,88];
  for(let i=0;i<4;i++){
    const a=clamp(ch*4.6-i,0,1);if(a<=0)continue;
    const yt=P3(8,-8.9,zs[i]+2.3)[1],yb=P3(8,-15.7,zs[i]-2.3)[1];
    g.save();g.beginPath();g.rect(X,Y+yt+slide-1,112,yb-yt+2);g.clip();g.globalAlpha=a*(.75+.25*Math.sin(gameClock*60+i));g.globalCompositeOperation='lighter';put(S.glow,0,slide);g.restore();
    if(a>.5&&rnd()<.6){const p=P3(6.6,-10.4,zs[i]),q=P3(9.4,-10.4,zs[i]);lite(g,[X+p[0],Y+p[1]+slide,X+q[0],Y+q[1]+slide,4,2],.7,.8,'#2a9bff','#7fe8ff','#ffffff');}
  }
  const mz=P3(8,-12.4,106);
  if(ch>.05){const c=P3(8,-12.3,70);glowAt(g,'c',X+c[0],Y+c[1]+slide,16+ch*34,ch*.7);glowAt(g,'c',X+mz[0],Y+mz[1],12+ch*26,ch*.9);}
  if(hot>.02){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(.75,hot*.8);put(S.heat,0,slide);g.restore();}
  put(S.body);
  if(ch>.3){const a=P3(.9,-13,36),b=P3(15.1,-13,36);glowAt(g,'c',X+a[0],Y+a[1],8+ch*12,ch*.8);glowAt(g,'c',X+b[0],Y+b[1],8+ch*12,ch*.8);}
  put(S.hands);
};
/* ---- 12. ОГНЕМЁТ ---- */
DG[12]=(o,d,X,Y,put,g)=>{
  const S=WG.fn,fuel=clamp(P.ammo[4]/200,0,1);
  put(S.noz);put(S.body);
  const a=P3(-5.9,-10,27.9),b=P3(-1.1,-14.8,27.9);
  glass(Math.round(X+a[0]),Math.round(Y+a[1]),Math.round(b[0]-a[0]),Math.round(b[1]-a[1]),fuel,'#ff8a1a','#ffd070');
  put(S.hands);
  const fl=Math.sin(gameClock*31)*.5+.5,m=P3(8,-12.6,90);
  if(d.on){
    glowAt(g,'o',X+m[0],Y+m[1],46+fl*10,.95);glowAt(g,'y',X+m[0],Y+m[1]+1,26+fl*8,.95);glowAt(g,'w',X+m[0],Y+m[1]+1,12,.9);
  }else{
    const p=P3(12.2,-13.6,89),x=X+p[0],y=Y+p[1];glowAt(g,'o',x,y,10+fl*3,.9);glowAt(g,'y',x,y,5+fl*2,1);
    g.fillStyle='#fff6c0';g.fillRect(Math.round(x-1),Math.round(y-1+fl),2,2);
  }
};
/* ---- 13. ТЕСЛА ---- */
DG[13]=(o,d,X,Y,put,g)=>{
  const S=WG.ts,on=d.on,t=gameClock,pulse=.5+.5*Math.sin(t*9);
  put(S.rod);put(S.coils);
  const tip=P3(8,-11.5,103),ox=X+tip[0],oy=Y+tip[1];
  for(let i=0;i<3;i++){const c=P3(8,-11.5,62+i*12),a=on?.55+.4*Math.sin(t*50+i*2):.12+.1*Math.sin(t*4+i*1.5);glowAt(g,'c',X+c[0],Y+c[1],24-i*4,a);}
  put(S.body);
  const r=on?15+rnd()*6:9+pulse*2.5;
  glowAt(g,'c',ox,oy,r*2.2,.9);glowAt(g,'w',ox,oy,r*.8,.95);
  const n=on?4:(rnd()<.35?1:0);
  for(let i=0;i<n;i++){const a=rnd()*TAU,L=rr(8,18),c=P3(8,-11.5,62+Math.floor(rnd()*3)*12);
    lite(g,[ox,oy,Math.max(X+4,Math.min(X+108,ox+Math.cos(a)*L*1.2)),Math.min(Y+40,oy+Math.abs(Math.sin(a))*L+(on?6:0)),5,3],.7,on?.9:.55,'#2a9bff','#7fe8ff','#ffffff');}
  put(S.hands);
};
/* ---- общий ввод ---- */
function drawGun(o,X,Y){
  const k=P.cur,d=o.d,g=cx2;
  g.save();
  if(o.rot){const px=X+GPV[0],py=Y+GPV[1];g.translate(px,py);g.rotate(o.rot);g.translate(-px,-py);}
  const put=(s,dx,dy)=>{const ax=X+Math.round(dx||0),ay=Y+Math.round(dy||0);g.drawImage(s.c,ax-(s.ox||0),ay);return[ax,ay];};
  DG[k](o,d,X,Y,put,g);
  g.restore();
  gunFlash(k,o);
}
function gunFlash(k,o){
  const p=P,g=cx2;if(p.flash<=0||p.low>.5)return;
  const f=p.flash,big=f>.045,seed=(shotN*2.37)%6.28,m=gunMuzzle(o),x=m[0],y=m[1];
  g.save();
  if(k===6){g.globalCompositeOperation='lighter';g.globalAlpha=.55;g.drawImage(FLASH[0].c,x-32,y-32,64,64);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    starFlash(g,x,y-2,big?34:20,['#ff8a1a','#ffd23a','#fff6c0'],6,seed,1.2);g.fillStyle='#fff6c0';g.fillRect(Math.round(x-1),Math.round(y-(big?46:28)),2,big?44:26);}
  else if(k===7){const dm=1;g.globalCompositeOperation='lighter';g.globalAlpha=.7;g.drawImage(FLASH[1].c,x-40,y-40,80,80);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    starFlash(g,x,y-4,big?46:26,['#ff5a10','#ffb02e','#fff0a0'],7,seed,1.4);}
  else if(k===8){g.globalCompositeOperation='lighter';g.globalAlpha=.8;g.drawImage(FLASH[0].c,x-22,y-22,44,44);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    starFlash(g,x+rr(-6,6),y+rr(-5,2),12+rnd()*10,['#ff8a1a','#ffd23a','#ffffff'],5,seed,1.1);}
  else if(k===9){g.globalCompositeOperation='lighter';g.globalAlpha=.7;g.drawImage(FLASH[3].c,x-40,y-40,80,80);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    starFlash(g,x,y-4,big?42:24,['#d8452a','#ff9a20','#ffe9a0'],8,seed,1.5);}
  else if(k===10){const s=(big?58:34)*(f/.09+.4);glowAt(g,'v',x,y-2,s*1.6,.9);glowAt(g,'m',x,y-2,s,.8);glowAt(g,'w',x,y-2,s*.5,1);
    g.save();g.globalCompositeOperation='lighter';g.fillStyle='#ecc8ff';starFlash(g,x,y-2,big?22:12,['#a24cf0','#e8b8ff','#ffffff'],4,seed,1);g.restore();}
  else if(k===11){const s=(big?120:70)*(f/.14+.3);glowAt(g,'c',x,y,s*1.5,.9);glowAt(g,'w',x,y,s*.6,1);
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.9;g.fillStyle='#bffcff';g.fillRect(Math.round(x-1.5),0,3,Math.round(y));g.globalAlpha=.4;g.fillRect(Math.round(x-5),0,10,Math.round(y));
    g.restore();starFlash(g,x,y,big?50:28,['#1fb8d8','#bffcff','#ffffff'],8,seed,1.1);}
  g.restore();
}

/* ---------- снаряды ---------- */
function projImpact(q,target){
  if(q.onHit){q.onHit(q,target);return;}
  if(q.splash){explode(q.x,q.y,q.splash,q.dmg,q.own?1:0);return;}
  if(target==='player')hurtPlayer(q.dmg);
  else if(target&&target.hp!==undefined)damageEnemy(target,q.dmg);
  else addFx(SPARK,q.x,q.y,.4,.2,.2);
}
function updateProjs(dt){
  for(let i=projs.length-1;i>=0;i--){
    const q=projs[i];
    if(q.gren){updateGren(q,dt);if(q.dead)projs.splice(i,1);continue;}
    if(q.fire){updateFire(q,dt);if(q.dead)projs.splice(i,1);continue;}
    projTrail(q,dt);
    const steps=Math.max(1,Math.ceil(Math.hypot(q.vx,q.vy)*dt/.18)),sdt=dt/steps;let dead=false;
    for(let s=0;s<steps&&!dead;s++){
      q.x+=q.vx*sdt;q.y+=q.vy*sdt;q.life-=sdt;
      if(solidQ(Math.floor(q.x),Math.floor(q.y))){dead=true;projImpact(q,null);break;}
      if(q.own){
        for(const e of enemies){if(e.dead)continue;if(Math.hypot(e.x-q.x,e.y-q.y)<e.r+q.r){dead=true;projImpact(q,e);break;}}
        if(!dead)for(const b of barrels){if(!b.dead&&Math.hypot(b.x-q.x,b.y-q.y)<b.r+q.r){dead=true;projImpact(q,null);break;}}
      }else if(Math.hypot(P.x-q.x,P.y-q.y)<.28+q.r){dead=true;projImpact(q,'player');}
      if(!dead&&q.life<=0){dead=true;projImpact(q,null);}
    }
    if(dead)projs.splice(i,1);
  }
}
function updateFx(dt){for(let i=fxs.length-1;i>=0;i--){const f=fxs[i];f.t+=dt;if(f.t>=f.life)fxs.splice(i,1);}}

/* ---------- враги ---------- */
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;return d;};
const turnTo=(a,t,m)=>{const d=angDiff(t,a);return Math.abs(d)<=m?t:a+Math.sign(d)*m;};
function standOK(e,x,y){
  if(!canStand(x,y,e.r,2,e.d.fly))return false;
  const nd=Math.hypot(x-P.x,y-P.y),od=Math.hypot(e.x-P.x,e.y-P.y);
  if(nd<e.r+.3&&nd<od)return false;
  return true;
}
function enemyMove(e,dx,dy){
  const l=Math.hypot(dx,dy);const steps=Math.max(1,Math.ceil(l/.15));
  for(let s=0;s<steps;s++){
    const sx=dx/steps,sy=dy/steps;
    if(standOK(e,e.x+sx,e.y))e.x+=sx;
    if(standOK(e,e.x,e.y+sy))e.y+=sy;
  }
}
/* поиск пути: поле расстояний от ЛЮБОЙ клетки (а не только от игрока). Враг идёт к известной ему точке, а не к реальному положению игрока */
let bq=null;const fcache=new Map();
function bfsInto(out,sx,sy,maxd){
  out.fill(INF);if(sx<0||sy<0||sx>=MW||sy>=MH)return;
  if(!bq||bq.length<MW*MH)bq=new Int32Array(MW*MH);
  let h=0,t=0;const s=sy*MW+sx;out[s]=0;bq[t++]=s;
  while(h<t){
    const c=bq[h++],cx=c%MW,cy=(c/MW)|0,d=out[c]+1;if(d>maxd)continue;
    for(let k=0;k<8;k++){
      const nx=cx+DX8[k],ny=cy+DY8[k];if(!walkCell(nx,ny))continue;
      if(k>=4&&(!walkCell(cx+DX8[k],cy)||!walkCell(cx,cy+DY8[k])))continue;
      const ni=ny*MW+nx;if(out[ni]<=d)continue;out[ni]=d;bq[t++]=ni;
    }
  }
}
function fieldAt(cx,cy){
  const key=cy*MW+cx;let f=fcache.get(key);if(f)return f;
  if(fcache.size>=64)fcache.clear();
  f=new Int16Array(MW*MH);bfsInto(f,cx,cy,90);fcache.set(key,f);return f;
}
function nextFromField(e,f){
  const cx=Math.floor(e.x),cy=Math.floor(e.y);
  if(cx<0||cy<0||cx>=MW||cy>=MH)return null;
  let best=f[cy*MW+cx],bx=-1,by=-1;
  if(best>=INF)return null;
  for(let k=0;k<8;k++){
    const nx=cx+DX8[k],ny=cy+DY8[k];if(nx<0||ny<0||nx>=MW||ny>=MH)continue;
    const nv=f[ny*MW+nx];if(nv>=best)continue;
    if(k>=4&&(!walkCell(cx+DX8[k],cy)||!walkCell(cx,cy+DY8[k])))continue;
    best=nv;bx=nx;by=ny;
  }
  return bx<0?null:[bx+.5,by+.5];
}
function walkTo(e,tx,ty,sp,dt){steerDir(e,tx-e.x,ty-e.y,sp,dt);}
/* ближайшая проходимая клетка к точке (для неточных «звуковых» целей) */
function snapWalk(x,y){
  const cx=Math.floor(x),cy=Math.floor(y);
  if(walkCell(cx,cy)&&ct[cy*MW+cx]===0)return[x,y];
  for(let r=1;r<=3;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
    const nx=cx+dx,ny=cy+dy;if(walkCell(nx,ny)&&ct[ny*MW+nx]===0)return[nx+.5,ny+.5];
  }
  return[P.x,P.y];
}
/* идти к точке по полю расстояний; true — пришёл */
function goTo(e,tx,ty,sp,dt){
  const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy);
  if(d<.3)return true;
  let mx=tx,my=ty;
  if(!(d<2.2&&wideLOS(e,tx,ty))){const c=nextFromField(e,fieldAt(Math.floor(tx),Math.floor(ty)));if(c){mx=c[0];my=c[1];}}
  walkTo(e,mx,my,sp,dt);e.face=turnTo(e.face,Math.atan2(my-e.y,mx-e.x),6*dt);
  return false;
}
/* в бою, но игрока не видно: идти к ПОСЛЕДНЕМУ ИЗВЕСТНОМУ месту, осмотреться; если долго не видно — перейти к поиску */
function moveNoLOS(e,dt,sp){
  if(!e.lk)e.lk=[P.x,P.y];
  if(goTo(e,e.lk[0],e.lk[1],sp,dt))e.face+=Math.sin(e.t*2.4)*dt*1.6;
  if(e.seenT>D.lose*(e.d.fly?.8:1)){e.state='search';e.sT=0;e.sw=0;e.sWp=null;e.aw=.15;sfxAt('suspect',e.x,e.y);}
}
function patrolStep(e,dt){
  const d=e.d;
  if(!e.wp){
    e.face+=Math.sin(e.t*.8+e.zig)*dt*.7;           // «пост»: медленно осматривается
    e.wpT-=dt;if(e.wpT>0)return;
    const far=Math.hypot(e.x-e.hx,e.y-e.hy);
    let tx,ty;
    if(far>(d.sentry?.8:2.6)){tx=e.hx;ty=e.hy;}      // вернуться на пост
    else if(d.sentry){e.wpT=3+Math.random()*3;return;}
    else{
      const a=Math.random()*TAU,r=1.5+Math.random()*2.2;tx=e.hx+Math.cos(a)*r;ty=e.hy+Math.sin(a)*r;
      const cx=Math.floor(tx),cy=Math.floor(ty);
      if(!walkCell(cx,cy)||ct[cy*MW+cx]!==0||!hasLOS(e.hx,e.hy,tx,ty)){e.wpT=1;return;}
    }
    e.wp=[tx,ty];e.wpS=e.t;
  }
  if(goTo(e,e.wp[0],e.wp[1],d.spd*.4,dt)||e.t-e.wpS>9){e.wp=null;e.wpT=1.5+Math.random()*3;}
}
function searchStep(e,dt){
  const d=e.d;e.sT+=dt;
  if(!e.sw){e.sw=1;e.sTotal=2.5+D.lose*.35;e.sPts=2;e.sWp=null;}
  if(e.sWp){
    if(goTo(e,e.sWp[0],e.sWp[1],d.spd*.6,dt)||e.sT>e.sTotal+4)e.sWp=null;
  }else{
    e.face+=Math.sin(e.sT*2.2)*dt*1.8;               // осматривается
    if(e.sPts>0&&e.sT>(3-e.sPts)*1.3){
      e.sPts--;const a=Math.random()*TAU,r=1.5+Math.random()*2,tx=e.lk[0]+Math.cos(a)*r,ty=e.lk[1]+Math.sin(a)*r,cx=Math.floor(tx),cy=Math.floor(ty);
      if(walkCell(cx,cy)&&ct[cy*MW+cx]===0)e.sWp=[tx,ty];
    }
  }
  if(e.sT>e.sTotal&&!e.sWp){e.state='idle';e.aw=0;e.wp=null;e.wpT=.4;e.sw=0;}
}
/* шкала внимания: растёт, пока игрок в поле зрения (конус, дальность, прямая видимость), быстрее вблизи; со временем затухает */
function perceive(e,dt,dist,dx,dy){
  let gain=0;
  if(e.los){
    const rel=Math.abs(angDiff(Math.atan2(dy,dx),e.face)),cone=rel<(e.state==='idle'?.95:1.25);
    const rng=e.d.sight*D.sight*(cone?1:.3);
    if(dist<rng){gain=(.6+1.8*(1-dist/rng))*(cone?1:.5);if(e.state==='search')gain*=1.6;}
  }
  if(gain>0)e.aw=Math.min(1,e.aw+dt*gain/(.55*D.react));else e.aw=Math.max(0,e.aw-dt*.35);
  return e.aw>=1;
}
function senseUnaware(e,dt,dist,dx,dy){
  const d=e.d;
  if(e.type==='boss'){if(e.state==='idle'&&e.los&&dist<d.sight*D.sight)wake(e);return;}
  if(perceive(e,dt,dist,dx,dy)){spot(e);return;}
  if(e.state==='idle')patrolStep(e,dt);
  else if(e.state==='investigate'){
    if(!e.lk){e.state='idle';return;}
    e.invT+=dt;
    if(e.hes>0){e.hes-=dt;e.face=turnTo(e.face,Math.atan2(e.lk[1]-e.y,e.lk[0]-e.x),5*dt);return;}
    if(goTo(e,e.lk[0],e.lk[1],d.spd*.7*D.spd,dt)||e.invT>10){e.state='search';e.sT=0;e.sw=0;e.sWp=null;}
  }else searchStep(e,dt);
}

/* ---- снаряды врагов ---- */
function shootAng(e,a,speed,dmg,kind,splash,snd){
  speed*=D.projSpd;
  projs.push({x:e.x+Math.cos(a)*.45,y:e.y+Math.sin(a)*.45,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,own:0,kind,dmg,r:.1,life:6,splash:splash||0});
  sfxAt(snd||e.d.snd||'eshot',e.x,e.y);
}
function shootAt(e,speed,dmg,kind,off,splash){
  let t=e.los?[P.x,P.y]:(e.lk||[P.x,P.y]);   // без прямой видимости целится в последнее известное место, а не в реального игрока
  if(e.los){   // упреждение: чем выше сложность, тем точнее ведёт движущегося игрока
    const ft=Math.min(.9,Math.hypot(t[0]-e.x,t[1]-e.y)/(speed*D.projSpd)),kl=.2+.55*D.tact;
    t=[t[0]+(P.vx||0)*ft*kl,t[1]+(P.vy||0)*ft*kl];
  }
  const a=Math.atan2(t[1]-e.y,t[0]-e.x)+(off||0)+(Math.random()-.5)*(e.d.aim||.1)*D.aim;
  shootAng(e,a,speed,dmg,kind,splash);
}

/* =====================================================================
   ТАКТИЧЕСКИЙ СЛОЙ ИИ: обход стен, расталкивание союзников, «слоты» вокруг игрока (окружение), выход из застревания
   ===================================================================== */
const STEER_OFF=[0,.38,-.38,.78,-.78,1.15,-1.15,1.6,-1.6];
const freeAt=(e,x,y,pad)=>canStand(x,y,e.r+pad,2,e.d.fly);
/* «широкая» видимость: коридор шириной с тело врага — иначе враг видит игрока за углом, идёт напрямик и упирается в стену */
function wideLOS(e,tx,ty){
  const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy);
  if(d<.01)return true;
  const nx=-dy/d*e.r*.9,ny=dx/d*e.r*.9;
  return hasLOS(e.x,e.y,tx,ty)&&hasLOS(e.x+nx,e.y+ny,tx+nx,ty+ny)&&hasLOS(e.x-nx,e.y-ny,tx-nx,ty-ny);
}
/* отталкивание от союзников: чем ближе, тем сильнее — не даёт кучковаться */
function sepVec(e){
  let sx=0,sy=0;
  for(const b of enemies){
    if(b===e||b.dead||!!b.d.fly!==!!e.d.fly)continue;
    const dx=e.x-b.x,dy=e.y-b.y,rr=e.r+b.r+.7,d2=dx*dx+dy*dy;
    if(d2>=rr*rr||d2<1e-6)continue;
    const d=Math.sqrt(d2),w=(rr-d)/rr;sx+=dx/d*w;sy+=dy/d*w;
  }
  return[sx,sy];
}
/* шаг в желаемую сторону (mx,my): + расталкивание союзников, + выбор из веера курсов того, что не упирается в стену, + детектор застревания */
function steerDir(e,mx,my,sp,dt){
  const sv=sepVec(e),ml=Math.hypot(mx,my);
  if(ml>.001){mx/=ml;my/=ml;}else{
    if(Math.hypot(sv[0],sv[1])<.12){e.stk=Math.max(0,(e.stk||0)-dt*2);return false;}
    mx=my=0;sp*=.55;   // стоит на месте — только расходится с соседями
  }
  const vx=mx+sv[0]*1.1,vy=my+sv[1]*1.1;
  if(Math.hypot(vx,vy)<.001)return false;
  const base=Math.atan2(vy,vx);
  let best=0,bs=-1e9;
  for(const off of STEER_OFF){
    const a=base+off,cx=Math.cos(a),cy=Math.sin(a);
    let sc=Math.cos(off)*1.4-Math.abs(off)*.05;
    if(!freeAt(e,e.x+cx*.35,e.y+cy*.35,.02))sc-=4;
    else if(!freeAt(e,e.x+cx*.8,e.y+cy*.8,.08))sc-=1.6;
    else if(!freeAt(e,e.x+cx*1.3,e.y+cy*1.3,.1))sc-=.6;
    if(e.so!==undefined&&Math.abs(off-e.so)<.01)sc+=.25;                // гистерезис — без дёрганья
    if((e.stk||0)>.35&&off!==0&&Math.sign(off)===e.fl)sc+=.6;            // застрял — обходим в «свою» сторону
    if(sc>bs){bs=sc;best=off;}
  }
  e.so=best;const a=base+best,ox=e.x,oy=e.y;
  enemyMove(e,Math.cos(a)*sp*dt,Math.sin(a)*sp*dt);
  const mv=Math.hypot(e.x-ox,e.y-oy);e.walk+=mv*1.3;
  if(mv<sp*dt*.25){e.stk=(e.stk||0)+dt;if(e.stk>1){e.fl=-e.fl;e.stk=.4;}}else e.stk=Math.max(0,(e.stk||0)-dt*2);
  return true;
}
/* вектор к цели: напрямик, если коридор свободен, иначе — по полю расстояний (огибает углы и стены) */
function approachDir(e,tx,ty){
  let gx=tx,gy=ty;
  if(Math.hypot(tx-e.x,ty-e.y)>.6&&((e.stk||0)>.3||!wideLOS(e,tx,ty))){
    const c=nextFromField(e,fieldAt(Math.floor(tx),Math.floor(ty)));
    if(c){gx=c[0];gy=c[1];}
  }
  return[gx-e.x,gy-e.y];
}
/* слоты окружения: все преследующие враги делят круг вокруг игрока, сохраняя порядок по углу (чтобы не пересекаться) */
let slotT=0;
function assignSlots(dt){
  slotT-=dt;if(slotT>0)return;slotT=.2;
  const L=[];
  for(const e of enemies){
    e.slotA=undefined;
    if(e.dead||e.state!=='chase'||e.type==='boss'||e.type==='sniper'||e.type==='commander')continue;
    if(!(e.los||e.seenT<2)||Math.hypot(e.x-P.x,e.y-P.y)>26)continue;
    e.bA=Math.atan2(e.y-P.y,e.x-P.x);L.push(e);
  }
  const n=L.length;if(!n)return;
  if(n===1){L[0].slotA=L[0].bA;return;}
  let sx=0,sy=0;for(const e of L){sx+=Math.cos(e.bA);sy+=Math.sin(e.bA);}
  const c=Math.hypot(sx,sy)<.05?L[0].bA:Math.atan2(sy,sx);
  L.sort((a,b)=>angDiff(a.bA,c)-angDiff(b.bA,c));
  const gap=Math.min(TAU/n,1.15);
  for(let i=0;i<n;i++)L[i].slotA=c+(i-(n-1)/2)*gap;
}
/* точка слота на кольце радиуса R вокруг игрока: проходимая и видимая игроку; иначе null (идём прямо на игрока) */
function slotTarget(e,R){
  if(e.slotA===undefined)return null;
  for(const k of[1,.82,.64,.46]){
    const x=P.x+Math.cos(e.slotA)*R*k,y=P.y+Math.sin(e.slotA)*R*k,cx=Math.floor(x),cy=Math.floor(y);
    if(!walkCell(cx,cy)||ct[cy*MW+cx]!==0||!canStand(x,y,e.r+.05,2,e.d.fly)||!hasLOS(P.x,P.y,x,y))continue;
    if(!wideLOS(e,x,y)){   // слишком длинный обход ради слота не делаем
      const f=fieldAt(cx,cy),v=f[Math.floor(e.y)*MW+Math.floor(e.x)],dd=Math.hypot(x-e.x,y-e.y);
      if(v>=INF||v>dd*2.2+6)return null;
    }
    return[x,y];
  }
  return null;
}
/* путь к слоту по дуге, а не по хорде: иначе враг на другой стороне кольца пробежит прямо через игрока */
function slotGo(e,q){
  const R=Math.hypot(q[0]-P.x,q[1]-P.y),de=Math.hypot(e.x-P.x,e.y-P.y),th=Math.atan2(e.y-P.y,e.x-P.x),dl=angDiff(Math.atan2(q[1]-P.y,q[0]-P.x),th);
  if(Math.abs(dl)<.5)return q;
  const a=th+Math.sign(dl)*.5,rw=Math.max(R,de*.85),x=P.x+Math.cos(a)*rw,y=P.y+Math.sin(a)*rw,cx=Math.floor(x),cy=Math.floor(y);
  if(walkCell(cx,cy)&&ct[cy*MW+cx]===0&&canStand(x,y,e.r+.03,2,e.d.fly)&&hasLOS(P.x,P.y,x,y))return[x,y];
  return q;
}
/* ---- роли ---- */
// БЕГУН: быстрый, заходит с фланга дугой, перед укусом останавливается и визжит пилами (телеграф), урон — в конце замаха и только при прямой видимости
function aiRunner(e,dt,dist,ux,uy,sp){
  if(e.wind>0){
    e.wind-=dt;e.atk=Math.max(e.atk,.08);
    if(e.wind<=0){e.cd=.75*D.cd;if(dist<1.55&&e.los){hurtPlayer(9);sfxAt('slash',e.x,e.y);}}
  }
  if(!e.los){if(e.wind<=0)moveNoLOS(e,dt,sp);return;}
  if(dist>.8){
    let tx=P.x,ty=P.y,sl=false;
    if(dist>2.2){const q=slotTarget(e,1.3);if(q){const w=slotGo(e,q);tx=w[0];ty=w[1];sl=true;}}   // каждый бегун заходит со «своей» стороны
    let[mx,my]=approachDir(e,tx,ty);const l=Math.hypot(mx,my)||1;mx/=l;my/=l;
    if(dist>2.5){
      const z=Math.sin(e.t*5+e.zig)*.35,px=-my*z,py=mx*z;mx+=px;my+=py;
      if(!sl){const fb=D.tact*.6*e.fl*clamp((dist-3)/6,0,1);mx+=-uy*fb;my+=ux*fb;}   // нет слота — обход с фланга
    }
    steerDir(e,mx,my,sp*(e.wind>0?.15:(e.atk>0?.3:1)),dt);
  }
  if(dist<1.25&&e.cd<=0&&e.wind<=0){e.wind=tele(.3);e.atk=e.wind+.12;sfxAt('sawRev',e.x,e.y);}
}
// СТРЕЛОК: зарядка перед выстрелом; на сложных режимах активнее маневрирует
function aiGunner(e,dt,dist,ux,uy,sp){
  if(e.wind>0){e.wind-=dt;if(e.wind<=0){shootAt(e,8.5,9,'bolt',0);e.cd=(1.1+Math.random()*1.0)*D.cd;}}
  if(e.los&&dist<15){
    e.strafeT-=dt;if(e.strafeT<=0){e.strafeT=1+Math.random()*1.6;e.strafe=-e.strafe;}
    let mx=0,my=0;const sk=.7*(1+D.tact*.35),q=slotTarget(e,6.4);
    const dq=q?Math.hypot(q[0]-e.x,q[1]-e.y):0;
    if(dist<3.8){mx=-ux;my=-uy;}                                   // слишком близко — отходит
    else if(q&&dq>2){const w=slotGo(e,q);[mx,my]=approachDir(e,w[0],w[1]);const l=Math.hypot(mx,my)||1;mx/=l;my/=l;}   // занимает свою позицию в кольце
    else if(!q&&dist>9){[mx,my]=approachDir(e,P.x,P.y);const l=Math.hypot(mx,my)||1;mx/=l;my/=l;}
    const k=(q&&dq>2)||dist<3.8?.3:1;mx+=-uy*e.strafe*sk*k;my+=ux*e.strafe*sk*k;
    steerDir(e,mx,my,sp*(e.wind>0?.15:.8),dt);
    if(e.cd<=0&&e.wind<=0){e.wind=tele(.4);e.atk=e.wind;sfxAt('gunCharge',e.x,e.y);}
  }else moveNoLOS(e,dt,sp);
}
// ДРОН: летает кругами; перед очередью из двух выстрелов — писк зарядки и свечение
function aiDrone(e,dt,dist,ux,uy,sp){
  if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.burst=2;e.burstT=0;e.cd=(2+Math.random()*.8)*D.cd;}}
  if(e.burst>0){e.burstT-=dt;if(e.burstT<=0){shootAt(e,9,6,'bolt',0);e.burst--;e.burstT=.17;e.atk=.16;}}
  if(e.los&&dist<16){
    let mx=0,my=0;const q=slotTarget(e,5),dq=q?Math.hypot(q[0]-e.x,q[1]-e.y):0;
    if(dist<3.2){mx=-ux;my=-uy;}
    else if(q&&dq>1.6){const w=slotGo(e,q);[mx,my]=approachDir(e,w[0],w[1]);const l=Math.hypot(mx,my)||1;mx/=l;my/=l;}
    else if(!q&&dist>6){[mx,my]=approachDir(e,P.x,P.y);const l=Math.hypot(mx,my)||1;mx/=l;my/=l;}
    const s=Math.sin(e.t*1.7+e.zig);mx+=-uy*s*.9;my+=ux*s*.9;
    steerDir(e,mx,my,sp,dt);
    if(e.cd<=0&&e.burst<=0&&e.wind<=0){e.wind=tele(.3);e.atk=e.wind;sfxAt('droneCharge',e.x,e.y);}
  }else moveNoLOS(e,dt,sp);
}
// ТЯЖЁЛЫЙ: медленный; удар кулаком — с долгим замахом и звуком гидравлики (бей раньше или отойди), ракеты — тоже с телеграфом
function aiHeavy(e,dt,dist,ux,uy,sp){
  const busy=()=>e.wind>0||e.slam>0;
  if(e.wind>0){
    e.wind-=dt;
    if(e.wind<=0){
      shootAt(e,5.5,26,'erocket',0,1.7);
      if(e.hp<e.d.hp*.5){shootAt(e,5.5,26,'erocket',.22,1.7);shootAt(e,5.5,26,'erocket',-.22,1.7);}
      e.cd=2.3*D.cd;
    }
  }
  if(e.slam>0){
    e.slam-=dt;
    if(e.slam<=0){
      e.cd=1.2*D.cd;sfxAt('slam',e.x,e.y);addFx(PUFF,e.x+ux*.8,e.y+uy*.8,.2,.5,.4);
      if(dist<2.2&&e.los)hurtPlayer(22);
      shake=Math.max(shake,Math.max(0,1-dist/10)*.5);
    }
  }
  if(!e.los){if(!busy())moveNoLOS(e,dt,sp);return;}
  if(dist<1.8&&e.cd<=0&&!busy()){e.slam=tele(.65);e.atk=e.slam;sfxAt('slamWind',e.x,e.y);}
  else if(dist<14){
    if(dist>5&&!busy()){const[mx,my]=approachDir(e,P.x,P.y);steerDir(e,mx,my,sp,dt);}
    if(e.cd<=0&&!busy()&&dist>2){e.wind=tele(.7);e.atk=e.wind;sfxAt('rocketWind',e.x,e.y);}
  }else if(!busy())moveNoLOS(e,dt,sp);
}
// СНАЙПЕР: прячется в укрытие (не видно игроку), выглядывает, долго целится (красная рамка на экране + нарастающий писк), последние 0.3 с наводка заморожена — можно уклониться
function findCover(e){
  const f=fieldAt(Math.floor(e.x),Math.floor(e.y));let best=null,bs=1e9;
  for(let n=0;n<28;n++){
    const a=Math.random()*TAU,r=2+Math.random()*6,cx=Math.floor(e.x+Math.cos(a)*r),cy=Math.floor(e.y+Math.sin(a)*r);
    if(cx<0||cy<0||cx>=MW||cy>=MH)continue;
    const i=cy*MW+cx;if(ct[i]!==0||f[i]>=14)continue;
    const px=cx+.5,py=cy+.5;if(!canStand(px,py,e.r,0,false))continue;
    if(hasLOS(P.x,P.y,px,py))continue;                      // укрытие — место, невидимое игроку
    const dp=Math.hypot(px-P.x,py-P.y);if(dp<4||dp>22)continue;
    const sc=f[i]+Math.abs(dp-11)*.3+(e.cover&&Math.hypot(px-e.cover[0],py-e.cover[1])<2?3:0);
    if(sc<bs){bs=sc;best=[px,py];}
  }
  return best;
}
function aiSniper(e,dt,dist,ux,uy,sp){
  if(e.wind>0){
    e.wind-=dt;e.atk=Math.max(e.atk,.1);
    if(e.los){P.lockT=.15;if(e.wind>.3)e.aimA=Math.atan2(uy,ux);}
    if(e.wind<=0){
      shootAng(e,e.aimA+(Math.random()-.5)*e.d.aim*D.aim,15,22,'snipe',0);
      e.cd=2.2*D.cd;
      if(Math.random()<.35+D.tact*.65){e.cs='hide';e.cover=null;e.hideT=(1.1+Math.random()*1.3)*D.cd;}else e.cs='peek';
    }
    return;
  }
  if(e.cs==='hide'){
    if(!e.cover){e.cover=findCover(e);if(!e.cover){e.cs='peek';return;}}
    const arrived=goTo(e,e.cover[0],e.cover[1],sp*1.15,dt);
    e.hideT-=dt*(arrived?1:.3);
    if(arrived)e.face=turnTo(e.face,Math.atan2(e.lk[1]-e.y,e.lk[0]-e.x),3*dt);
    if(e.hideT<=0||(e.los&&dist<5))e.cs='peek';
    return;
  }
  if(e.los){
    if(dist<4.5)steerDir(e,-ux,-uy,sp,dt);   // не подпускает вплотную
    if(e.cd<=0){e.wind=tele(.95);e.atk=e.wind;e.aimA=Math.atan2(uy,ux);sfxAt('snipeLock',e.x,e.y);}
  }else moveNoLOS(e,dt,sp);
}
// ДИСПЕТЧЕР: держится позади, при виде игрока подаёт сигнал (телеграф ~0.7 с) — союзники получают точку цели и ускорение на 7 с; слабый обстрел
function rally(e){
  sfxAt('rallyPulse',e.x,e.y);addFx(SPARKT,e.x,e.y,.45,1.1,.4);
  const tgt=e.los?[P.x,P.y]:e.lk;let n=0;
  for(const q of enemies){
    if(q===e||q.dead||q.type==='boss'||Math.hypot(q.x-e.x,q.y-e.y)>15)continue;
    q.rally=7;n++;
    if(q.state!=='chase'){q.state='chase';q.aw=1;q.react=tele(.3);}
    q.lk=[tgt[0],tgt[1]];q.seenT=0;
  }
  if(n)msg('Диспетчер созывает врагов!');
}
function aiCommander(e,dt,dist,ux,uy,sp){
  e.rcd-=dt;
  if(e.wind>0){e.wind-=dt;e.atk=Math.max(e.atk,.1);if(e.wind<=0){rally(e);e.rcd=9*D.cd;}}
  if(e.burst>0){e.burstT-=dt;if(e.burstT<=0){shootAt(e,7,6,'pulse',0);e.burst=0;e.cd=2.4*D.cd;}}
  if(!e.los){if(e.wind<=0)moveNoLOS(e,dt,sp*.9);return;}
  let mx=0,my=0;if(dist<6){mx=-ux;my=-uy;}else if(dist>11){mx=ux;my=uy;}
  e.strafeT-=dt;if(e.strafeT<=0){e.strafeT=1.2+Math.random()*1.5;e.strafe=-e.strafe;}
  mx+=-uy*e.strafe*.6;my+=ux*e.strafe*.6;
  const s=sp*(e.wind>0?.2:1);steerDir(e,mx,my,s,dt);
  if(e.rcd<=0&&e.wind<=0&&e.burst<=0){e.wind=tele(.7);e.atk=e.wind;sfxAt('rallyWind',e.x,e.y);}
  else if(e.cd<=0&&e.wind<=0&&e.burst<=0&&dist>3){e.burst=1;e.burstT=tele(.5);e.atk=e.burstT;sfxAt('droneCharge',e.x,e.y);}
}
// БОСС: каждая атака — с телеграфом (заряд, свечение ядра)
function bossFire(e){
  if(e.pat==='sum'){
    e.sumT=11;msg('Босс вызывает дронов!');
    for(let k=0;k<2;k++){
      const a=Math.random()*TAU,sx=e.x+Math.cos(a)*1.6,sy=e.y+Math.sin(a)*1.6;
      if(canStand(sx,sy,.3,0,true)&&Math.hypot(sx-P.x,sy-P.y)>1.6){const q=mkEnemy('drone',sx,sy);q.state='chase';q.lk=[P.x,P.y];q.react=.4;enemies.push(q);stats.totalK++;spawnBoom(sx,sy,.3,.6);}
    }
    e.cd=1.3*D.cd;
  }else if(e.pat==='ring'){
    for(let k=0;k<16;k++){const a=k/16*TAU+e.t,v=4.6*D.projSpd;projs.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,own:0,kind:'plasma',dmg:9,r:.1,life:6,splash:0});}
    sfxAt('eshotB',e.x,e.y);e.cd=1.5*D.cd;
  }else{
    const n=e.ph2?7:5,sp=e.ph2?.62:.5;
    for(let k=0;k<n;k++)shootAt(e,6.6,11,'plasma',(k-(n-1)/2)*(sp/(n-1)));
    e.cd=(e.ph2?1.3:1.9)*D.cd;
  }
}
function aiBoss(e,dt,dist,ux,uy,sp0){
  const d=e.d,frac=e.hp/e.mhp;
  if(frac<.5&&!e.ph2){e.ph2=true;msg(bossName+' ПЕРЕГРУЖЕН — ОСТОРОЖНО!');sfx('bossroar');e.cd=.6;}
  if(e.wind>0){e.wind-=dt;e.atk=Math.max(e.atk,.1);if(e.wind<=0)bossFire(e);}
  e.strafeT-=dt;if(e.strafeT<=0){e.strafeT=1.4+Math.random()*2;e.strafe=-e.strafe;}
  let mx=0,my=0;if(dist>9){mx=ux;my=uy;}else if(dist<5){mx=-ux;my=-uy;}
  mx+=-uy*e.strafe*.8;my+=ux*e.strafe*.8;
  if(e.los||dist<12){steerDir(e,mx,my,sp0*(e.ph2?1.5:1),dt);}
  else moveNoLOS(e,dt,sp0);
  e.sumT-=dt;
  if(e.cd<=0&&e.los&&e.wind<=0){
    const alive=enemies.filter(q=>!q.dead&&q.type==='drone').length;
    if(e.ph2&&e.sumT<=0&&alive<4){e.pat='sum';e.wind=tele(.8);}
    else if(e.ph2&&Math.random()<.4){e.pat='ring';e.wind=tele(.55);}
    else{e.pat='fan';e.wind=tele(.5);}
    e.atk=e.wind;sfxAt('bossCharge',e.x,e.y);
  }
}
function updateEnemy(e,dt){
  updateEnemyCore(e,dt);
  if(!e.dead&&e.d.stomp&&e.walk>0){const s=Math.floor(e.walk/1.5);if(s!==e.stp){e.stp=s;sfxAt('stomp',e.x,e.y);}}   // шаги тяжёлого слышно
}
function updateEnemyCore(e,dt){
  const d=e.d;
  if(e.dead){
    e.deathT+=dt;
    if(e.type==='boss'){
      e.fxT-=dt;if(e.fxT<=0&&e.deathT<2.4){e.fxT=.14;spawnBoom(e.x+(Math.random()-.5)*1.4,e.y+(Math.random()-.5)*1.4,.2+Math.random()*.6,.8+Math.random()*.8);shake=Math.max(shake,.5);}
      if(e.deathT>=2.4&&!e.done){e.done=true;bossDead=true;for(const p of LV.bossDoors){const dd=doors[dgrid[p[1]*MW+p[0]]];if(dd){dd.locked=false;dd.auto=false;openDoor(dd);}}msg(bossName+' УНИЧТОЖЕН!'+(LV.bossDeadMsg||''));sfx('win');}
    }
    return;
  }
  e.t+=dt;e.cd-=dt*(e.rally>0?1.25:1);e.pain-=dt;e.stun-=dt;e.atk-=dt;e.react-=dt;if(e.rally>0)e.rally-=dt;
  if(e.kx||e.ky){   // отброс после удара: короткий и затухающий, не телепорт
    enemyMove(e,e.kx*dt,e.ky*dt);const f=Math.max(0,1-9*dt);e.kx*=f;e.ky*=f;if(Math.abs(e.kx)+Math.abs(e.ky)<.15)e.kx=e.ky=0;
  }
  const dx=P.x-e.x,dy=P.y-e.y,dist=Math.hypot(dx,dy)||.001;
  e.losT-=dt;if(e.losT<=0){e.losT=.12+Math.random()*.08;e.los=dist<40&&P.hp>0&&hasLOS(e.x,e.y,P.x,P.y);}
  if(state!=='play'&&state!=='dying')return;
  if(e.stun>0)return;
  if(e.state!=='chase'){senseUnaware(e,dt,dist,dx,dy);if(e.state!=='chase')return;}
  const ux=dx/dist,uy=dy/dist;
  if(e.los){e.lk=[P.x,P.y];e.seenT=0;e.face=turnTo(e.face,Math.atan2(dy,dx),8*dt);}else e.seenT+=dt;
  if(e.react>0)return;                           // короткое замешательство после обнаружения — враг не атакует мгновенно
  const sp=d.spd*D.spd*(e.rally>0?1.2:1);
  switch(e.type){
    case 'runner':aiRunner(e,dt,dist,ux,uy,sp);break;
    case 'gunner':aiGunner(e,dt,dist,ux,uy,sp);break;
    case 'drone':aiDrone(e,dt,dist,ux,uy,sp);break;
    case 'heavy':aiHeavy(e,dt,dist,ux,uy,sp);break;
    case 'sniper':aiSniper(e,dt,dist,ux,uy,sp);break;
    case 'commander':aiCommander(e,dt,dist,ux,uy,sp);break;
    case 'boss':aiBoss(e,dt,dist,ux,uy,sp);break;
  }
}
function separateEnemies(){
  for(let i=0;i<enemies.length;i++){
    const a=enemies[i];if(a.dead||a.state==='idle')continue;
    for(let j=i+1;j<enemies.length;j++){
      const b=enemies[j];if(b.dead||b.state==='idle')continue;
      if(a.d.fly!==b.d.fly)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),rr=a.r+b.r;
      if(d<rr&&d>.001){const push=(rr-d)*.5,ux=dx/d,uy=dy/d;
        if(canStand(b.x+ux*push,b.y+uy*push,b.r,0,b.d.fly)){b.x+=ux*push;b.y+=uy*push;}
        if(canStand(a.x-ux*push,a.y-uy*push,a.r,0,a.d.fly)){a.x-=ux*push;a.y-=uy*push;}}
    }
  }
}

/* ---------- предметы ---------- */
function addAmmo(k,n,name){if(P.ammo[k]>=AMMO_MAX[k])return false;n=Math.max(1,Math.round(n*D.pick));P.ammo[k]=Math.min(AMMO_MAX[k],P.ammo[k]+n);return name+' +'+n;}
/* оружие, найденное впервые, сразу берётся в руки (даже если оно уже лежало в стартовом наборе уровня, но игрок его ещё не находил) */
function equipNew(k){
  const p=P;p.newTag=k;p.pendSw=-1;
  if(p.cur===k&&p.swTo<0){weaponBanner(WEAPONS[k].name,'НОВОЕ ОРУЖИЕ');p.newTag=-1;return;}
  switchTo(k);
}
function giveWeapon(k,n,name){
  const had=P.weapons[k],a=WEAPONS[k].ammo,fresh=!P.found[k];
  if(had&&!fresh&&P.ammo[a]>=AMMO_MAX[a])return false;
  P.weapons[k]=true;P.found[k]=true;P.ammo[a]=Math.min(AMMO_MAX[a],P.ammo[a]+n);
  if(!had){if(CLIP[k])P.clip[k]=Math.min(CLIP[k],P.ammo[a]);if(isGun(k))gunInit(k);}
  if(fresh)equipNew(k);
  return fresh?'ПОЛУЧЕНО: '+name:name+': боезапас +'+n;
}
const ITEMDEF={
  med:{use:()=>{if(P.hp>=100)return false;const n=Math.round(30*D.pick);P.hp=Math.min(100,P.hp+n);return 'Ремкомплект +'+n;},snd:'pickup',col:'#7affb0'},
  armor:{use:()=>{if(P.armor>=100)return false;P.armor=Math.min(100,P.armor+50);return 'Броня +50';},snd:'pickup',col:'#32f0e0'},
  ammo0:{use:()=>addAmmo(0,24,'Пульс-заряды'),snd:'pickup',col:'#ffe27a'},
  ammo1:{use:()=>addAmmo(1,8,'Картечь'),snd:'pickup',col:'#ffe27a'},
  ammo2:{use:()=>addAmmo(2,40,'Энергоячейки'),snd:'pickup',col:'#ffe27a'},
  ammo3:{use:()=>addAmmo(3,5,'Ракеты'),snd:'pickup',col:'#ffe27a'},
  wp1:{use:()=>giveWeapon(1,10,'ДРОБОВИК «ШРАПНЕЛЬ»'),snd:'key',col:'#ffe27a'},
  wp2:{use:()=>giveWeapon(2,50,'ЭНЕРГО-ВИНТОВКА «ЗАРЯ»'),snd:'key',col:'#ffe27a'},
  wp3:{use:()=>giveWeapon(3,6,'РАКЕТНИЦА «ГРОМ»'),snd:'key',col:'#ffe27a'},
  wp5:{use:()=>{if(P.weapons[5]&&P.found[5])return false;P.weapons[5]=true;P.found[5]=true;equipNew(5);return 'ПОЛУЧЕНО: БОЕВОЙ ТОПОР «ТИТАН» (медленный, мощный удар)';},snd:'key',col:'#ffe27a'},
  keyY:{use:()=>{P.keys.y=true;return 'Получена жёлтая ключ-карта';},snd:'key',col:'#ffd23a'},
  keyT:{use:()=>{P.keys.t=true;return 'Получена бирюзовая ключ-карта';},snd:'key',col:'#32f0e0'},
  keyR:{use:()=>{P.keys.r=true;return 'Получена красная ключ-карта';},snd:'key',col:'#ff5a5a'}
};
/* =====================================================================
   НОВОЕ ОРУЖИЕ · ЧАСТЬ 5 — предметы (подбор оружия, топливо) и расстановка по уровням
   ===================================================================== */
Object.assign(ITEMDEF,{
  wp6:{use:()=>giveWeapon(6,24,'РЕВОЛЬВЕР «ШЕРИФ»'),snd:'key',col:'#ffe27a'},
  wp7:{use:()=>giveWeapon(7,12,'ДВУСТВОЛКА «ДУПЛЕТ»'),snd:'key',col:'#ffe27a'},
  wp8:{use:()=>giveWeapon(8,100,'МИНИГАН «УРАГАН»'),snd:'key',col:'#ffe27a'},
  wp9:{use:()=>giveWeapon(9,6,'ГРАНАТОМЁТ «БАРАБАН»'),snd:'key',col:'#ffe27a'},
  wp10:{use:()=>giveWeapon(10,60,'ПЛАЗМАГАН «НОВА»'),snd:'key',col:'#d890ff'},
  wp11:{use:()=>giveWeapon(11,35,'РЕЛЬСОТРОН «ЛОНГИНУС»'),snd:'key',col:'#7ff6ff'},
  wp12:{use:()=>giveWeapon(12,90,'ОГНЕМЁТ «ВУЛКАН»'),snd:'key',col:'#ffb02e'},
  wp13:{use:()=>giveWeapon(13,60,'ТЕСЛА-ПУШКА «ГРОЗА»'),snd:'key',col:'#7fe8ff'},
  ammo4:{use:()=>addAmmo(4,50,'Топливо'),snd:'pickup',col:'#ffb02e'},
  wp14:{use:()=>{if(P.weapons[14]&&P.found[14])return false;P.weapons[14]=true;P.found[14]=true;equipNew(14);return 'ПОЛУЧЕНО: БЕНЗОПИЛА «ДРУЖБА» — заведи её кликами мыши (комбинация на экране)';},snd:'key',col:'#ffb02e'}
});
Object.assign(ITEMDEF,{
  mega:{use:()=>{P.hp=Math.max(P.hp,200);P.armor=Math.max(P.armor,200);return 'СУПЕР-СФЕРА! Здоровье и броня — 200';},snd:'power',col:'#5ab8ff'},
  god:{use:()=>{P.god=20;return 'НЕУЯЗВИМОСТЬ на 20 секунд!';},snd:'power',col:'#ffd23a'},
  quad:{use:()=>{P.quad=30;return 'КВАД-УРОН! Урон ×4 на 30 секунд';},snd:'power',col:'#c070ff'},
  haste:{use:()=>{P.haste=30;return 'ТУРБО! Скорость выше на 30 секунд';},snd:'power',col:'#32f0e0'},
  pack:{use:()=>{for(let k=0;k<5;k++)P.ammo[k]=AMMO_MAX[k];fillClips();return 'РЮКЗАК: все боезапасы пополнены';},snd:'power',col:'#ffe27a'},
  map:{use:()=>{explored.fill(1);return 'КАРТА УРОВНЯ получена (TAB — мини-карта)';},snd:'power',col:'#7affb0'}
});
const extraTaken=new Set();
function freeCell(cx,cy){
  for(let r=0;r<7;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
    const x=cx+dx,y=cy+dy;if(x<1||y<1||x>=MW-1||y>=MH-1)continue;
    if(LV.m[y][x]==='.'&&!extraTaken.has(y*MW+x)){extraTaken.add(y*MW+x);return[x,y];}
  }
  return null;
}
function placeExtras(def){
  extraTaken.clear();
  for(const x of(def.extra||[])){
    const c=freeCell(x[1],x[2]);if(!c)continue;
    items.push({x:c[0]+.5,y:c[1]+.5,type:x[0],taken:false});stats.totalI++;
  }
}
function updateItems(){
  for(const it of items){
    if(it.taken)continue;
    if(Math.hypot(it.x-P.x,it.y-P.y)<.55){
      const def=ITEMDEF[it.type],r=def.use();
      if(r){it.taken=true;msg(r);sfx(def.snd);P.pick=.25;P.pickCol=def.col;if(!it.drop&&it.type.indexOf('key')!==0)stats.items++;}
    }
  }
}

/* ---------- обновление кадра ---------- */
function update(dt){
  gameClock+=dt;
  if(state==='play'){
    stats.time+=dt;
    fcT-=dt;if(fcT<=0){fcT=.5;fcache.clear();}
    updatePlayer(dt);updateWeapon(dt);
    const pc=Math.floor(P.y)*MW+Math.floor(P.x);
    flowT-=dt;if(pc!==flowCell||flowT<=0){flowCell=pc;flowT=.5;computeFlow();}
    updateItems();checkTriggers();envUpdate(dt);
    const px=Math.floor(P.x),py=Math.floor(P.y);
    for(let y=py-3;y<=py+3;y++)for(let x=px-3;x<=px+3;x++)if(x>=0&&y>=0&&x<MW&&y<MH)explored[y*MW+x]=1;
  }else if(state==='dying'){
    dyingT+=dt;if(dyingT>1.5){state='dead';showScr('scDead');}
  }
  updateDoors(dt);
  assignSlots(dt);
  for(const e of enemies)updateEnemy(e,dt);
  separateEnemies();
  updateProjs(dt);updateFx(dt);gunWorldUpdate(dt);
  if(P.hurt>0)P.hurt-=dt;if(P.pick>0)P.pick-=dt;if(P.hurtFace>0)P.hurtFace-=dt;if(P.lockT>0)P.lockT-=dt;
  shake=Math.max(0,shake-dt*1.6);
}
function finishLevel(sec){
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

/* ---------- рендер (raycasting на Canvas 2D, 320x200) ---------- */
const stage=$('stage'),cv=$('view');cv.width=W;cv.height=H;
const cx2=cv.getContext('2d',{alpha:false});cx2.imageSmoothingEnabled=false;
const img=cx2.createImageData(W,H),buf=new Uint32Array(img.data.buffer);
const wcv=document.createElement('canvas');wcv.width=W;wcv.height=H;const wcx=wcv.getContext('2d');
const zbuf=new Float32Array(W),skyU=new Int32Array(W),sprList=[];
let rpx=0,rpy=0,rcos=1,rsin=0;

function drawSpr(s){
  const dx=s.x-rpx,dy=s.y-rpy,depth=dx*rcos+dy*rsin;
  if(depth<.12)return;
  const lat=-rsin*dx+rcos*dy,sxc=W/2+lat/depth*FOC;
  const spr=s.spr,sh=FOC*s.h/depth,sw=sh*spr.w/spr.h;
  const bottom=H/2+FOC*(.5-s.lift)/depth,top=bottom-sh,left=sxc-sw/2;
  const x0=Math.max(0,Math.floor(left)),x1=Math.min(W-1,Math.ceil(left+sw)-1);
  if(x0>x1)return;
  const y0=Math.max(0,Math.floor(top)),y1=Math.min(H-1,Math.ceil(bottom)-1);
  if(y0>y1)return;
  let fi=256;
  if(!s.fb){
    const cxl=Math.floor(s.x),cyl=Math.floor(s.y);
    const lv=(cxl>=0&&cyl>=0&&cxl<MW&&cyl<MH)?ltA[cyl*MW+cxl]:.5;
    fi=clamp(((1.08-depth*fogK)*lv+(P.flash>0?.16:0))*256,28,256)|0;
  }
  const fiv=256-fi,fR=fogRGB[0]*fiv,fG=fogRGB[1]*fiv,fB=fogRGB[2]*fiv;
  const stX=spr.w/sw,stY=spr.h/sh,pd=spr.d,mode=spr.mode,tint=s.tint|0,spw=spr.w,sph=spr.h;
  for(let x=x0;x<=x1;x++){
    if(depth>=zbuf[x])continue;
    let tx=((x+.5-left)*stX)|0;if(tx<0)tx=0;if(tx>=spw)tx=spw-1;
    for(let y=y0;y<=y1;y++){
      let ty=((y+.5-top)*stY)|0;if(ty<0)ty=0;if(ty>=sph)ty=sph-1;
      const c=pd[ty*spw+tx],al=c>>>24;if(al===0)continue;
      const bi=y*W+x;
      if(mode===0){
        let r=((c&255)*fi+fR)>>8,g=(((c>>8)&255)*fi+fG)>>8,b=(((c>>16)&255)*fi+fB)>>8;
        if(tint){r+=tint;g+=tint;b+=tint;if(r>255)r=255;if(g>255)g=255;if(b>255)b=255;}
        buf[bi]=0xFF000000|(b<<16)|(g<<8)|r;
      }else if(mode===1){
        const dd=buf[bi];
        let r=(dd&255)+(((c&255)*al)>>8),g=((dd>>8)&255)+((((c>>8)&255)*al)>>8),b=((dd>>16)&255)+((((c>>16)&255)*al)>>8);
        if(r>255)r=255;if(g>255)g=255;if(b>255)b=255;
        buf[bi]=0xFF000000|(b<<16)|(g<<8)|r;
      }else{
        const dd=buf[bi],dr=dd&255,dg=(dd>>8)&255,db=(dd>>16)&255;
        const r=dr+((((c&255)-dr)*al)>>8),g=dg+(((((c>>8)&255)-dg)*al)>>8),b=db+(((((c>>16)&255)-db)*al)>>8);
        buf[bi]=0xFF000000|(b<<16)|(g<<8)|r;
      }
    }
  }
}
function collectSprites(){
  sprList.length=0;
  for(const it of items){
    if(it.taken)continue;
    const k=it.type;
    sprList.push({x:it.x,y:it.y,spr:IS[k],h:ITH[k],lift:.03+Math.sin(gameClock*3+it.x*2)*.015,fb:k.indexOf('key')===0||k.indexOf('wp')===0||!!PU[k],tint:0});
  }
  for(const b of blockers){
    if(b.dead)continue;
    sprList.push({x:b.x,y:b.y,spr:b.pylon?IS.pylon:IS.barrel,h:b.pylon?ITH.pylon:ITH.barrel,lift:0,fb:false,tint:0});
  }
  for(const e of enemies){
    const set=ES[e.type],d=e.d;let spr;
    if(e.dead){const t=e.deathT;spr=t<.14?set.d[0]:t<.35?set.d[1]:set.d[2];}
    else if(e.atk>0)spr=set.a;
    else if(e.type==='drone'||e.type==='boss')spr=set.w[Math.floor(e.t*8)&1];
    else spr=set.w[Math.floor(e.walk*1.6)&1];
    let lift=0;
    if(d.fly)lift=e.dead?Math.max(0,d.lift-e.deathT*.8):d.lift+Math.sin(e.t*2.5)*.03;
    else if(e.type==='boss'&&!e.dead)lift=.1+Math.sin(e.t*2)*.04;
    sprList.push({x:e.x,y:e.y,spr,h:d.sc,lift,fb:false,tint:e.pain>0?95*Math.min(1,e.pain/.12):(e.burn>0?30+24*Math.sin(gameClock*30):0)});
    if(!e.dead&&(e.state==='investigate'||e.state==='search'||(e.state==='chase'&&e.react>0)))sprList.push({x:e.x,y:e.y,spr:e.state==='chase'?IC.ex:IC.q,h:.2,lift:lift+d.sc+.04,fb:true,tint:0});
  }
  for(const q of projs){
    const ps=projSprite(q);if(ps){sprList.push({x:q.x,y:q.y,spr:ps.spr,h:ps.h,lift:ps.lift,fb:true,tint:0});continue;}
    const spr=SP[q.kind],h=q.kind==='plasma'?.32:q.kind==='bolt'?.24:q.kind==='snipe'?.3:q.kind==='pulse'?.28:.34;
    sprList.push({x:q.x,y:q.y,spr,h,lift:.4-h/2,fb:true,tint:0});
  }
  for(const f of fxs){
    const n=f.frames.length,i=Math.min(n-1,Math.floor(f.t/f.life*n));
    sprList.push({x:f.x,y:f.y,spr:f.frames[i],h:f.h,lift:f.lift-f.h/2,fb:true,tint:0});
  }
  for(const s of sprList){const dx=s.x-rpx,dy=s.y-rpy;s.d=dx*rcos+dy*rsin;}
  sprList.sort((a,b)=>b.d-a.d);
}
function render(){
  const sh=shake>0&&shakeOn?shake:0;
  const a=P.a+(sh?(Math.sin(gameClock*83)*.6+Math.sin(gameClock*121+1.3)*.4)*sh*.04:0);
  const dirX=Math.cos(a),dirY=Math.sin(a),plX=-dirY*PLANE,plY=dirX*PLANE,px=P.x,py=P.y;
  rpx=px;rpy=py;rcos=dirX;rsin=dirY;
  const boost=P.flash>0?.16:0;
  const fr=fogRGB[0],fg=fogRGB[1],fb=fogRGB[2],half=H>>1;
  for(let x=0;x<W;x++){const camX=2*x/W-1;let u=Math.floor((a+Math.atan(camX*PLANE))/TAU*SKW);skyU[x]=((u%SKW)+SKW)%SKW;}
  // --- пол и потолок ---
  for(let y=half;y<H;y++){
    const p=y+.5-half,rd=.5*FOC/p,rowF=Math.max(0,1.08-rd*fogK);
    let fx=px+rd*(dirX-plX),fy=py+rd*(dirY-plY);
    const sx=rd*2*plX/W,sy=rd*2*plY/W,ro=y*W,yc=H-1-y,rco=yc*W;
    for(let x=0;x<W;x++){
      const ffx=fx,ffy=fy;fx+=sx;fy+=sy;
      const cxl=Math.floor(ffx),cyl=Math.floor(ffy);
      let ci=-1;if(cxl>=0&&cyl>=0&&cxl<MW&&cyl<MH)ci=cyl*MW+cxl;
      const lv=ci>=0?ltA[ci]:.4;
      let fi=((rowF*lv+boost)*256)|0;if(fi>256)fi=256;if(fi<16)fi=16;
      const fiv=256-fi,tI=(((ffy*64)&63)<<6)|((ffx*64)&63);
      let c=FL[ci>=0?flA[ci]:0][tI];
      buf[ro+x]=0xFF000000|(((((c>>16)&255)*fi+fb*fiv)>>8)<<16)|(((((c>>8)&255)*fi+fg*fiv)>>8)<<8)|(((c&255)*fi+fr*fiv)>>8);
      const cc=ci>=0?clA[ci]:255;
      if(cc===255)buf[rco+x]=SKY[yc*SKW+skyU[x]];
      else{
        const f2=(fi*.85)|0,f2v=256-f2;c=FL[cc][tI];
        buf[rco+x]=0xFF000000|(((((c>>16)&255)*f2+fb*f2v)>>8)<<16)|(((((c>>8)&255)*f2+fg*f2v)>>8)<<8)|(((c&255)*f2+fr*f2v)>>8);
      }
    }
  }
  // --- стены ---
  for(let x=0;x<W;x++){
    const camX=2*x/W-1,rdx=dirX+plX*camX,rdy=dirY+plY*camX;
    let mx=Math.floor(px),my=Math.floor(py);
    const ddx=rdx===0?1e30:Math.abs(1/rdx),ddy=rdy===0?1e30:Math.abs(1/rdy);
    let stx,sty,sdx,sdy;
    if(rdx<0){stx=-1;sdx=(px-mx)*ddx}else{stx=1;sdx=(mx+1-px)*ddx}
    if(rdy<0){sty=-1;sdy=(py-my)*ddy}else{sty=1;sdy=(my+1-py)*ddy}
    let side=0,hidx=-1,hit=false,ov=null,ovDist=0,ovSide=0,ovMx=0,ovMy=0;
    for(let g=0;g<100&&!hit;g++){
      if(sdx<sdy){sdx+=ddx;mx+=stx;side=0}else{sdy+=ddy;my+=sty;side=1}
      if(mx<0||my<0||mx>=MW||my>=MH){hit=true;hidx=-1;break;}
      const idx=my*MW+mx,t=ct[idx];
      if(t===1){hit=true;hidx=idx;}
      else if(t===2){
        const d=doors[dgrid[idx]];
        if(d.open<=.001){hit=true;hidx=idx;}
        else if(d.open<.999&&!ov){ov=d;ovSide=side;ovDist=side===0?sdx-ddx:sdy-ddy;ovMx=mx;ovMy=my;}
      }
    }
    if(!hit){zbuf[x]=1e9;continue;}
    let perp=side===0?sdx-ddx:sdy-ddy;if(perp<.02)perp=.02;
    const tex=hidx>=0?WT[wtex[hidx]]:WT[5];
    let wx=side===0?py+perp*rdy:px+perp*rdx;wx-=Math.floor(wx);
    let tx=(wx*64)|0;if((side===0&&rdx>0)||(side===1&&rdy<0))tx=63-tx;
    const pmx=side===0?mx-stx:mx,pmy=side===0?my:my-sty;
    const lv=(pmx>=0&&pmy>=0&&pmx<MW&&pmy<MH)?ltA[pmy*MW+pmx]:.5;
    let f=(1.08-perp*fogK)*lv*(side?.8:1)+boost;f=f<.06?.06:f>1?1:f;
    const fi=(f*256)|0,fiv=256-fi,fR=fr*fiv,fG=fg*fiv,fB=fb*fiv;
    const lineH=FOC/perp,top=half-lineH/2;
    const y0=Math.max(0,Math.floor(top)),y1=Math.min(H-1,Math.ceil(top+lineH)-1);
    const step=64/lineH;let tp=(y0-top)*step;
    for(let y=y0;y<=y1;y++){
      const c=tex[(((tp|0)&63)<<6)|tx];tp+=step;
      buf[y*W+x]=0xFF000000|(((((c>>16)&255)*fi+fB)>>8)<<16)|(((((c>>8)&255)*fi+fG)>>8)<<8)|((((c&255)*fi+fR)>>8));
    }
    zbuf[x]=perp;
    if(ov){
      const dP=Math.max(.02,ovDist);
      let wx2=ovSide===0?py+dP*rdy:px+dP*rdx;wx2-=Math.floor(wx2);
      let tx2=(wx2*64)|0;if((ovSide===0&&rdx>0)||(ovSide===1&&rdy<0))tx2=63-tx2;
      const qx=ovSide===0?ovMx-stx:ovMx,qy=ovSide===0?ovMy:ovMy-sty;
      const lv2=(qx>=0&&qy>=0&&qx<MW&&qy<MH)?ltA[qy*MW+qx]:.5;
      let f2=(1.08-dP*fogK)*lv2*(ovSide?.8:1)+boost;f2=f2<.06?.06:f2>1?1:f2;
      const fi2=(f2*256)|0,fv2=256-fi2,tex2=WT[wtex[ovMy*MW+ovMx]];
      const lh=FOC/dP,tp0=half-lh/2,visH=lh*(1-ov.open);
      const ys0=Math.max(0,Math.floor(tp0)),ys1=Math.min(H-1,Math.ceil(tp0+visH)-1),st2=64/lh;
      for(let y=ys0;y<=ys1;y++){
        const v=((y-tp0+ov.open*lh)*st2)|0,c=tex2[((v&63)<<6)|tx2];
        buf[y*W+x]=0xFF000000|(((((c>>16)&255)*fi2+fb*fv2)>>8)<<16)|(((((c>>8)&255)*fi2+fg*fv2)>>8)<<8)|((((c&255)*fi2+fr*fv2)>>8));
      }
      zbuf[x]=ov.open>.5?perp:dP;
    }
  }
  collectSprites();
  for(const s of sprList)drawSpr(s);
  const vy=shakeOn&&state==='play'?Math.max(-5,Math.min(5,Math.round(P.cam+(sh?Math.sin(gameClock*97+.7)*sh*1.2:0)))):0;
  if(!vy)cx2.putImageData(img,0,0);
  else{   // отдача камеры: сдвигаем картинку мира, край дублируем; оружие рисуется отдельно поверх
    wcx.putImageData(img,0,0);cx2.drawImage(wcv,0,vy);
    if(vy>0)cx2.drawImage(wcv,0,0,W,1,0,0,W,vy);else cx2.drawImage(wcv,0,H-1,W,1,0,H+vy,W,-vy);
  }
  if(Math.abs(zoom)>.003&&state==='play'){const s=1-zoom,sw=W*s,sh=H*s;wcx.drawImage(cv,0,0);cx2.imageSmoothingEnabled=true;cx2.drawImage(wcv,(W-sw)/2,(H-sh)/2,sw,sh,0,0,W,H);cx2.imageSmoothingEnabled=false;}
  if(state==='play'||state==='pause'){drawJuiceBack();drawWeapon();drawJuiceFront();}
}
/* ---------- HUD ---------- */
const el={saw:$('sawHud'),rs:$('vRs'),amw:$('vAmW'),rb:$('rbar'),rbf:$('rbF'),xh:$('xh'),hm:$('hm'),hp:$('vHp'),ar:$('vAr'),am:$('vAm'),wn:$('wName'),dash:$('dashF'),kY:$('kY'),kT:$('kT'),kR:$('kR'),obj:$('objT'),hpF:$('hpF'),arF:$('arF'),rHp:$('rHp'),dsh:$('dsh'),fl:$('fl'),fl2:$('fl2'),boss:$('boss'),bossF:$('bossF'),slots:Array.from({length:15},(_,i)=>$('s'+i)),lock:$('lock'),hud:$('hud')};
const hc={};el.pu=$('pu');el.pv=$('pv');
function setT(k,e,v){if(hc[k]!==v){hc[k]=v;e.textContent=v;}}
function setC(k,e,v){if(hc[k]!==v){hc[k]=v;e.className=v;}}
function updateHUD(){
  {const show=state==='play'&&sawReady()&&SAW.fuel<=0&&P.low<=0;
    const key=show?SAW.combo.join('')+':'+SAW.prog:'';
    if(hc.sawk!==key){hc.sawk=key;
      if(show)el.saw.innerHTML='<div class="st">ЗАВЕДИ «ДРУЖБУ»: кликай мышью по порядку — персонаж дёргает стартер</div><div class="seq">'+SAW.combo.map((b,i)=>'<i class="'+(b===0?'l':'r')+(i<SAW.prog?' ok':i===SAW.prog?' nx':'')+'">'+(b===0?'ЛКМ':'ПКМ')+'</i>').join('')+'</div>';
      el.saw.style.display=show?'block':'none';}}
  setT('hp',el.hp,Math.max(0,Math.ceil(P.hp)));setT('ar',el.ar,Math.ceil(P.armor));
  const hw=hudWeapon();
  setT('wn',el.wn,hw.name);setT('am',el.am,hw.main);setT('rs',el.rs,hw.res);
  setC('amw',el.amw,'vl'+(hw.empty?'':' yel'));
  setC('rb',el.rb,'rbar'+(hw.prog>=0?' on':''));el.rbf.style.width=hw.prog>=0?(hw.prog*100).toFixed(0)+'%':'0%';
  if(state==='play'){el.xh.style.transform='scale('+(1+P.xh*.9).toFixed(2)+')';}
  if(P.hitT>0&&state==='play'){el.hm.style.opacity=clamp(P.hitT/.1,0,1).toFixed(2);el.hm.className=P.hitK?'k':'';}else el.hm.style.opacity=0;
  for(let i=0;i<NW;i++){
    setT('st'+i,el.slots[i],SLOTKEY[i]+(isGun(i)?'+':'')+(P.weapons[i]?' '+(i===14?(SAW.fuel>0?Math.ceil(SAW.fuel)+'с':SLOTTAG[i]):isMel(i)?SLOTTAG[i]:Math.floor(P.ammo[WEAPONS[i].ammo])):' —'));
    setC('sc'+i,el.slots[i],'slot'+(P.weapons[i]?' own':'')+(isGun(i)?' alt':'')+(P.cur===i?' act':''));
  }
  setC('kY',el.kY,'key y'+(P.keys.y?' on':''));setC('kT',el.kT,'key t'+(P.keys.t?' on':''));setC('kR',el.kR,'key r'+(P.keys.r?' on':''));
  el.dash.style.width=((1-clamp(P.dashCD/1.5,0,1))*100).toFixed(0)+'%';setC('dsc',el.dsh,P.dashCD<=0?'ready':'');
  el.hpF.style.width=clamp(P.hp,0,100).toFixed(0)+'%';el.arF.style.width=clamp(P.armor,0,100).toFixed(0)+'%';setC('hpr',el.rHp,'vrow hp'+(P.hp>100?' over':P.hp<=30?' low':''));
  setT('obj',el.obj,LV?LV.obj()+(stats.totalS?'  ·  секреты '+stats.secrets+'/'+stats.totalS:''):'');
  {const pt=[];if(P.quad>0)pt.push('КВАД-УРОН '+Math.ceil(P.quad));if(P.god>0)pt.push('НЕУЯЗВИМОСТЬ '+Math.ceil(P.god));if(P.haste>0)pt.push('ТУРБО '+Math.ceil(P.haste));
   setT('pu',el.pu,pt.join('   '));setC('pv',el.pv,'pv'+(P.god>0?' god':P.quad>0?' quad':P.haste>0?' haste':''));}
  el.fl.style.opacity=clamp(P.hurt*1.5,0,.9).toFixed(2);
  el.lock.style.opacity=P.lockT>0&&state==='play'?(.45+.4*Math.sin(gameClock*28)).toFixed(2):'0';   // снайпер целится в игрока
  if(P.pick>0){el.fl2.style.background=P.pickCol;el.fl2.style.opacity=(P.pick*.55).toFixed(2);}else el.fl2.style.opacity=0;
  if(bossRef&&!bossRef.dead&&bossRef.state!=='idle'){el.boss.style.display='block';el.bossF.style.width=(Math.max(0,bossRef.hp)/bossRef.mhp*100).toFixed(1)+'%';}
  else if(!bossRef||bossRef.dead)el.boss.style.display='none';
}
const faceG=$('face').getContext('2d');faceG.imageSmoothingEnabled=false;
let faceT=0;
function drawFace(){
  const g=faceG,hp=P.hp,hurt=P.hurtFace>0;
  g.clearRect(0,0,24,24);R(g,'#1a1210',0,0,24,24);
  BX(g,3,3,18,18,'#8a929c','#c4cad2','#464b55');R(g,'#555a64',11,0,2,3);R(g,hp>0?'#ff3a2a':'#444',11,0,2,1);
  const col=hurt?'#ff3a2a':hp>66?'#32f0e0':hp>33?'#ffd23a':'#ff5a3a';
  R(g,'#06090c',5,8,14,6);
  const sh=Math.round(Math.sin(gameClock*1.3)*1);
  if(hp>0){R(g,col,6+sh,9,5,4);R(g,col,13+sh,9,5,4);R(g,'#fff',7+sh,9,1,1);R(g,'#fff',14+sh,9,1,1);}
  else{R(g,'#555',6,9,5,1);R(g,'#555',13,9,5,1);}
  R(g,'#262a32',7,16,10,3);for(let i=0;i<5;i++)R(g,'#7a808a',8+i*2,16,1,3);
  if(hp<=66){R(g,'#14161a',4,4,1,4);R(g,'#14161a',5,7,2,1);}
  if(hp<=33){R(g,'#14161a',17,15,1,5);R(g,'#14161a',15,19,2,1);R(g,'#ff8a1a',17,12,1,2);}
}
let showMini=true;
function drawMini(){
  const mc=$('mini'),g=mc.getContext('2d');
  if(!showMini){mc.style.display='none';return;}mc.style.display='block';
  g.fillStyle='#050302';g.fillRect(0,0,mc.width,mc.height);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
    const i=y*MW+x;if(!explored[i])continue;const t=ct[i];
    if(t===0){const f=flA[i];g.fillStyle=f===9?'#3ea82e':f===10?'#d4561a':f===11?'#b060ff':'#3a2c1e';}
    else if(t===1)g.fillStyle=i===exitIdx?'#32f0e0':swAt[i]?(swAt[i].on?'#3af0a0':'#ffd23a'):'#8a6a44';
    else{const d=doors[dgrid[i]];g.fillStyle=d.key==='y'?'#ffd23a':d.key==='t'?'#32f0e0':d.key==='r'?'#ff3a46':d.locked?'#aa3a3a':'#c0c0c0';}
    g.fillRect(x*3,y*3,3,3);
  }
  g.fillStyle='#ff4a3a';
  for(const e of enemies){if(e.dead)continue;const ci=Math.floor(e.y)*MW+Math.floor(e.x);if(explored[ci]&&e.state!=='idle')g.fillRect(Math.floor(e.x*3)-1,Math.floor(e.y*3)-1,3,3);}
  g.fillStyle='#ffffff';g.fillRect(Math.floor(P.x*3)-1,Math.floor(P.y*3)-1,3,3);
  g.strokeStyle='#ffffff';g.beginPath();g.moveTo(P.x*3,P.y*3);g.lineTo(P.x*3+Math.cos(P.a)*6,P.y*3+Math.sin(P.a)*6);g.stroke();
}

/* ---------- экраны, ввод, запуск ---------- */
function showScr(id){
  document.querySelectorAll('.scr').forEach(s=>s.classList.remove('show'));
  if(id)$(id).classList.add('show');
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
}
function requestLock(){if(!cv.requestPointerLock)return;try{const r=cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function exitLock(){if(document.exitPointerLock&&document.pointerLockElement)try{document.exitPointerLock();}catch(e){}}
function resetPlayer(){P.hp=100;P.armor=0;P.weapons=[true,false,false,false,true,false,false,false,false,false,false,false,false,false,false];P.found=[true,false,false,false,true,false,false,false,false,false,false,false,false,false,false];P.newTag=-1;sawReset(true);P.ammo=[50,0,0,0,0];P.clip=[0,0,0,0];P.cur=0;P.prevW=0;gunReset();P.rl=null;P.rlG=null;P.cyc=null;P.mel=null;P.low=0;P.swTo=-1;}
function startGame(i){audioInit();resetPlayer();loadLevel(i||0);showScr(null);state='play';requestLock();}
function pause(){if(state!=='play')return;state='pause';loopsOff();mouseDown=false;exitLock();showScr('scPause');}
function resume(){if(state!=='pause')return;showScr(null);state='play';audioInit();requestLock();}
function retry(){audioInit();const s=snap;loadLevel(levelIdx,s);showScr(null);state='play';requestLock();}
function toggleMute(){muted=!muted;savePrefs();syncAudioUI();if(state==='play')msg(muted?'Звук выключен':'Звук включён');}
// настройки звука/тряски (меню и пауза) и активация аудио после первого действия игрока
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>audioInit(),{passive:true}));
document.querySelectorAll('.amute').forEach(b=>b.onclick=toggleMute);
document.querySelectorAll('.ashk').forEach(b=>b.onclick=()=>{shakeOn=!shakeOn;savePrefs();syncAudioUI();});
document.querySelectorAll('.avol').forEach(i=>{
  i.oninput=()=>{sfxVol=i.value/100;savePrefs();syncAudioUI();};
  i.onchange=()=>{audioInit();if(!muted)sfx('pistol');};
});
document.querySelectorAll('.dbtn').forEach(b=>b.onclick=()=>setDiff(b.dataset.d));
syncAudioUI();

$('btnStart').onclick=()=>startGame(0);
$('btnResume').onclick=resume;
$('btnRestart').onclick=retry;
$('btnRetry').onclick=retry;
$('btnNext').onclick=()=>{audioInit();loadLevel(nextIdx);showScr(null);state='play';requestLock();};
$('btnAgain').onclick=()=>startGame(0);

document.addEventListener('pointerlockchange',()=>{
  locked=document.pointerLockElement===cv;
  if(!locked&&lockWas&&state==='play')pause();
  lockWas=locked;
});
document.addEventListener('pointerlockerror',()=>{locked=false;lockWas=false;});
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].indexOf(e.code)>=0)e.preventDefault();
  if(e.code==='KeyM'&&!e.repeat)toggleMute();
  if(state==='play'){
    if(e.repeat)return;
    if(e.code==='KeyE')useKey();
    else if(/^Digit[1-9]$/.test(e.code))slotKey(+e.code.slice(5));
    else if(e.code==='KeyQ'){if(P.weapons[P.prevW])switchTo(P.prevW);}
    else if(e.code==='Space')P.melBuf=.25;
    else if(e.code==='KeyR')startReload();
    else if(e.code==='ShiftLeft'||e.code==='ShiftRight')tryDash();
    else if(e.code==='Escape'||e.code==='KeyP')pause();
    else if(e.code==='Tab')showMini=!showMini;
  }else if(state==='pause'&&!e.repeat&&(e.code==='Escape'||e.code==='KeyP'))resume();
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouseDown=false;if(state==='play')pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause();});
stage.addEventListener('mousedown',e=>{
  if(e.button===2){if(state==='play'){sawClick(2);if(!locked)requestLock();}return;}
  if(e.button!==0)return;if(state==='play'){mouseDown=true;P.melBuf=.25;sawClick(0);if(!locked)requestLock();}});
addEventListener('mouseup',e=>{if(e.button===0)mouseDown=false;});
addEventListener('mousemove',e=>{
  if(locked&&state==='play')P.a+=clamp(e.movementX||0,-250,250)*.0022;
  const r=stage.getBoundingClientRect();mouseNX=(e.clientX-r.left)/r.width;
});
stage.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{
  if(state!=='play')return;
  const dir=e.deltaY>0?1:-1;let k=P.swTo>=0?P.swTo:P.cur;
  for(let n=0;n<NW;n++){k=(k+dir+NW)%NW;if(P.weapons[k]){switchTo(k);break;}}
},{passive:true});
function resize(){
  const vw=innerWidth,vh=innerHeight;let w=vw,h=w/1.6;if(h>vh){h=vh;w=h*1.6;}
  w=Math.max(320,Math.floor(w));h=Math.floor(w/1.6);
  stage.style.width=w+'px';stage.style.height=h+'px';stage.style.setProperty('--u',(w/320)+'px');
}
addEventListener('resize',resize);resize();

/* ---------- главный цикл ---------- */
resetPlayer();buildLevelSel();loadLevel(0);state='menu';
let lastT=performance.now(),miniT=0,faceTm=0;
function frame(now){
  requestAnimationFrame(frame);
  let dt=(now-lastT)/1000;lastT=now;if(!(dt>0))dt=0;if(dt>.05)dt=.05;
  if(state==='play'||state==='dying')update(dt);
  else if(state==='menu'){P.a+=dt*.12;gameClock+=dt;}
  render();
  const showHud=state==='play'||state==='pause'||state==='dying'||state==='dead'||state==='inter';
  el.hud.classList.toggle('on',showHud);
  stage.classList.toggle('play',state==='play');
  if(showHud){
    updateHUD();
    faceTm-=dt;if(faceTm<=0){faceTm=.1;drawFace();}
    miniT-=dt;if(miniT<=0){miniT=.15;drawMini();}
  }
  musicTick();
}
requestAnimationFrame(frame);

if(location.search.indexOf('debug')>=0)window.__ev=s=>eval(s);
}
