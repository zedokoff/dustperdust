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
