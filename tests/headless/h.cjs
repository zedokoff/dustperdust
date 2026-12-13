/* Лёгкий headless-харнесс: загружает index.html в jsdom (с node-canvas), подменяет WebAudio записывающей заглушкой,
   вручную двигает игровое время (update/frame) и подменяет setTimeout на «игровой» таймер. */
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const GAME=process.env.GAME||path.resolve(__dirname,'game.test.html');
function P(){return{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}}}
function mkNode(log,kind){return{kind,_c:[],connect(x){this._c.push(x);return x},disconnect(){this._c.length=0;log.disc++},start(){log.started++},stop(){},
  frequency:P(),gain:P(),Q:P(),detune:P(),pan:P(),threshold:P(),knee:P(),ratio:P(),attack:P(),release:P(),buffer:null,type:'',loop:false};}
exports.GAME=GAME;
exports.load=function(opts={}){
  const html=fs.readFileSync(opts.game||GAME,'utf8');
  const log={created:0,started:0,disc:0,errors:[],byKind:{}};
  const vc=new VirtualConsole();vc.on('jsdomError',e=>log.errors.push(String(e.detail||e.message||e)));
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/?debug',virtualConsole:vc,
    beforeParse(w){
      w.__timers=[];
      w.setTimeout=(fn,ms)=>{w.__timers.push([(w.__now||0)*1000+(ms||0),fn]);return 0;};
      w.AudioContext=function(){
        Object.defineProperty(this,'currentTime',{get:()=>w.__now||0});this.sampleRate=22050;this.state='running';this.destination=mkNode(log,'dest');
        for(const k of ['createGain','createOscillator','createBufferSource','createBiquadFilter','createDynamicsCompressor','createConvolver','createStereoPanner'])
          this[k]=()=>{log.created++;log.byKind[k]=(log.byKind[k]||0)+1;return mkNode(log,k)};
        this.createBuffer=(c,l)=>({getChannelData:()=>new Float32Array(l),length:l});this.resume=()=>{}};
      w.HTMLCanvasElement.prototype.requestPointerLock=function(){};
      w.requestAnimationFrame=()=>0;
      if(opts.prefs)w.localStorage.setItem('dustcircuit.prefs',opts.prefs);
    }});
  const w=dom.window;w.__ev("Object.defineProperty(window,'__now',{get:()=>gameClock})");
  return{dom,w,log,E:c=>w.__ev(c)};
};
/* игровая симуляция без отрисовки */
exports.sim=function(w,secs,hz=60){
  w.__ev(`(function(){const n=${Math.round(secs*hz)};for(let i=0;i<n;i++){update(${1/hz});const now=window.__now*1000;const q=window.__timers;for(let j=q.length-1;j>=0;j--)if(q[j][0]<=now){const f=q[j][1];q.splice(j,1);f();}}})()`);
};
/* симуляция с отрисовкой (frame) — для скриншотов */
exports.frames=function(w,secs,hz=60){
  w.__ev(`(function(){if(typeof __T==='undefined')window.__T=lastT;const n=${Math.round(secs*hz)};for(let i=0;i<n;i++){window.__T+=${1000/hz};frame(window.__T);}})()`);
};
exports.shot=(w,file)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(w.document.getElementById('view').toDataURL('image/png').split(',')[1],'base64'));};
