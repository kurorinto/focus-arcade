'use strict';
// Self-contained UI effects. Only files explicitly selected by the player can
// override the factory effects. They stay in this browser's IndexedDB.
const GridSound = (() => {
 const labels={right:'点对',error:'点错',finish:'完成'};
 const factory=new Map(), clips=new Map(), rows=new Map();
 let engine,active,db;
 const el=id=>document.getElementById(id);
 const report=text=>{el('soundStatus').textContent=text};
 const tau=2*Math.PI;
 const fade=(t,from,to)=>Math.max(0,Math.min(1,(t-from)/(to-from)));
 const decay=(t,attack,tail)=>t<0?0:Math.min(t/attack,1)*Math.exp(-t/tail);

 // A glass contact with a quick attack and a softer resonant tail.
 function glass(t,complete){
  const u=t-(complete ? .012 : .046);
  const strike=decay(t,.002,.014)*(.075*Math.sin(tau*1580*t)+.053*Math.sin(tau*2325*t));
  const shell=(.107*decay(t,.005,.055)+.234*decay(u,.018,.057))*Math.sin(tau*882*t+.64*Math.sin(155*t)*Math.exp(-t*39));
  const ring=decay(u,.026,complete ? .16 : .052)*.47+.078*decay(u-.14,.021,.068);
  const rim=ring*(Math.sin(tau*1046*t+.8*Math.sin(87*t)*Math.exp(-t*18))+.08*Math.sin(tau*2110*t));
  const glint=complete ? .11*decay(t,.004,.14)*Math.sin(tau*2697*t):0;
  return strike+shell+rim+glint;
 }
 // A short, low, slightly rough buzzer. Motion comes from the changing
 // resonance of the buzz rather than a continuous oscillator sweep.
 function buzz(t){
  const a=tau*130.5*t,b=tau*87.6*t;
  const change=fade(t,.075,.142),edge=1-fade(t,.294,.34);
  const low=.24*Math.sin(a)+.28*Math.sin(3*a)+.066*Math.sin(5*a)+.042*Math.sin(6*a);
  const rough=.28*Math.sin(2*b)+.154*Math.sin(5*b)+.056*Math.sin(7*b)+.04*Math.sin(8*b);
  const core=.258*Math.sin(2*a+.16*Math.sin(t*107));
  const release=(.065+.093*fade(t,.27,.33))*Math.exp(-Math.max(0,t-.335)*31);
  return fade(t,0,.0025)*(edge*(core+low*(1-change)+rough*change)+release*Math.sin(b));
 }
 function synth(kind){
  if(factory.has(kind))return factory.get(kind);
  const seconds={right:.32,error:.65,finish:.56}[kind],rate=engine.sampleRate;
  const clip=engine.createBuffer(1,Math.round(seconds*rate),rate),pcm=clip.getChannelData(0);
  for(let i=0;i<pcm.length;i++){
   const t=i/rate,raw=kind==='error'?buzz(t):glass(t,kind==='finish');
   pcm[i]=raw*(1-fade(t,seconds-.014,seconds));
  }
  factory.set(kind,clip);
  return clip;
 }
 function enable(){
  try{
   if(!engine||engine.state==='closed'){
    const AudioEngine=window.AudioContext||window.webkitAudioContext;
    engine=new AudioEngine({latencyHint:'interactive'});
   }
   if(engine.state!=='running')engine.resume().catch(()=>{});
   return true;
  }catch{return false}
 }
 function stop(){
  if(!active)return;
  const {source,level}=active,now=engine.currentTime;
  level.gain.setTargetAtTime(0,now,.0007);
  source.stop(now+.004);
  active=null;
 }
 function play(kind){
  if(!enable()){report('当前浏览器无法使用 Web Audio。');return}
  try{
   // Retrigger a single voice on every tap, even on repeated mistakes.
   const clip=clips.get(kind)?.buffer||synth(kind);
   stop();
   const source=engine.createBufferSource(),level=engine.createGain();
   source.buffer=clip;
   source.connect(level).connect(engine.destination);
   active={source,level};
   source.onended=()=>{
    source.disconnect();level.disconnect();
    if(active?.source===source)active=null;
   };
   source.start();
  }catch{report('播放失败，请检查浏览器音频设置。')}
 }
 function update(kind){
  const {name,reset}=rows.get(kind),clip=clips.get(kind);
  name.textContent=clip?.name||'内置提示音';
  name.title=name.textContent;
  reset.hidden=!clip;
 }
 function openDB(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('focus-arcade-schulte-sounds',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('sounds');
   req.onsuccess=()=>resolve(req.result);
   req.onerror=req.onblocked=()=>reject(Error('storage'));
  });
 }
 async function store(kind,file){
  if(!db)throw Error('storage');
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('sounds','readwrite'),table=tx.objectStore('sounds');
   if(file)table.put(file,kind);else table.delete(kind);
   tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(Error('write'));
  });
 }
 async function decode(file){
  // Decode without opening the speaker until a user gesture.
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const decoder=new Offline(1,1,44100);
  const buffer=await decoder.decodeAudioData(await file.arrayBuffer());
  return {name:file.name,buffer};
 }
 async function load(){
  try{
   db=await openDB();
   const table=db.transaction('sounds').objectStore('sounds');
   await Promise.all(Object.keys(labels).map(kind=>new Promise(resolve=>{
    const req=table.get(kind);
    req.onerror=()=>resolve();
    req.onsuccess=async()=>{
     try{
      if(req.result)clips.set(kind,await decode(req.result));
     }catch{report('部分自选文件无法读取，已使用内置提示音。')}
     update(kind);resolve();
    };
   })));
  }catch{report('浏览器存储不可用，换音效仅对本次打开有效。')}
 }
 async function change(kind,file){
  const row=rows.get(kind);
  row.pick.disabled=row.reset.disabled=true;
  try{
   if(file){
    const clip=await decode(file);
    clips.set(kind,clip);
   }else clips.delete(kind);
   update(kind);
   report(labels[kind]+(file?'音效已更换。':'已恢复内置音效。'));
   await store(kind,file).catch(()=>report('音效已切换，当前浏览器无法保存。'));
  }catch{report('无法读取这个音频文件，原音效已保留。')}
  finally{row.pick.disabled=row.reset.disabled=false}
 }
 for(const [kind,label] of Object.entries(labels)){
  const row=document.createElement('div');
  row.className='soundRow';row.dataset.kind=kind;
  row.innerHTML='<div><b>'+label+'</b><small></small></div><button class="outlined preview">试听</button><button class="outlined pick">导入</button><button class="link restore" hidden>恢复</button><input type="file" accept="audio/*,.wav,.mp3,.m4a,.ogg" hidden>';
  const input=row.querySelector('input'),pick=row.querySelector('.pick'),reset=row.querySelector('.restore');
  rows.set(kind,{name:row.querySelector('small'),reset,pick});
  row.querySelector('.preview').onclick=()=>play(kind);
  pick.onclick=()=>input.click();
  input.onchange=async()=>{
   const file=input.files[0];input.value='';
   if(file){await ready;await change(kind,file)}
  };
  reset.onclick=()=>change(kind,null);
  el('soundsList').append(row);update(kind);
 }
 const ready=load();
 el('soundOptions').onclick=()=>el('soundPanel').showModal();
 el('soundPanel').addEventListener('close',stop);
 return {enable,play,stop};
})();
