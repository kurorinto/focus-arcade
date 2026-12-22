'use strict';
const $=id=>document.getElementById(id);
const paths={
 cup:'M7 4h10v5c0 9-10 9-10 0ZM7 6H3c0 4 1 6 5 6m9-6h4c0 4-1 6-5 6m-4 4v4m-4 0h8',
 history:'M3 5v5h5M3.5 10a9 9 0 1 1 .8 6M12 7v5l3 2',
 clock:'M9 2h6M12 2v3m6 2 2-2M12 9v5M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 sound:'M11 4 5.5 9H2v6h3.5l5.5 5ZM15 9q3 3 0 6m3-9q6 6 0 12',
 muted:'M11 4 5.5 9H2v6h3.5l5.5 5ZM16 10l5 5m0-5-5 5',
 moon:'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
 help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 2.83q-1 .5-1 2.17m0 3h.01',
 ruler:'M3 15 15 3l6 6L9 21ZM7 11l3 3m0-6 2 2m1-5 3 3',
 x:'M6 6l12 12M6 18 18 6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 play:'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
 repeat:'M3 5v6h6M3 11a9 9 0 1 1 1 6',
 target:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 12h.01'
};
function icon(name){return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'" '+(name==='play'?'fill="currentColor" stroke="none"':'')+'/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d&&!d.matches(':hover'))d.close()});

const shapes=['经典方格','不规则','鹅卵石','蜂巢','圆环'],orders=['顺序','倒序','奇数','偶数','漂移'],colors=['单色','多色'];
const signs=[
'M3 3H25V25H3ZM3 14H25M14 3V25',
'M3 3H25V25H3ZM10 3L16 12L12 25M3 16L16 12L25 16',
'M3 6Q3 3 7 3L11 4Q13 4 12 8L11 11Q10 13 7 13Q3 13 3 10ZM15 8Q14 3 19 3Q25 2 25 7Q26 14 22 13L17 12Q15 12 15 8ZM3 19Q3 15 8 15Q13 14 14 20Q15 25 9 25Q3 26 3 22ZM16 19Q15 14 20 15Q25 15 25 19Q26 25 21 25Q17 26 16 19Z',
'M14 2 20 5.5V12.5L14 16 8 12.5V5.5ZM8 12.5 2 16v7l6 3.5 6-3.5v-7m6-3.5 6 3.5v7l-6 3.5-6-3.5',
'M26 14a12 12 0 1 1-24 0 12 12 0 1 1 24 0ZM20 14a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM14 2v6m0 12v6M2 14h6m12 0h6M5.5 5.5l4.3 4.3m8.4 8.4 4.3 4.3m0-17-4.3 4.3m-8.4 8.4-4.3 4.3'];
const defaults={n:5,shape:0,order:0,color:0,cm:12,pxPerCm:0,dpr:1,dark:false,sound:true};
const prefix='focus-arcade:schulte:v1:';
function warn(){ $('notice').hidden=false;$('notice').textContent='无法访问本地存储，数据仅在本次打开时有效。' }
function read(key,otherwise){try{return JSON.parse(localStorage.getItem(prefix+key))??otherwise}catch{warn();return otherwise}}
function save(key,value){try{localStorage.setItem(prefix+key,JSON.stringify(value))}catch{warn()}}
const cfg={...defaults,...read('settings',{})};
let records=Arcade.all('schulte'),playing=false,focus=false,sequence=[],values=[],tiles=[],pos=0,errors=0,started=0,timerId=0,finished=false,shownCm=12,focusCm=12;
const persist=()=>save('settings',cfg);
const range=n=>Array.from({length:n},(_,i)=>i),clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function shuffle(list){
 const a=list.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function targets(){
 const nums=range(cfg.n**2).map(i=>cfg.order===2?2*i+1:cfg.order===3?2*i+2:i+1);
 return cfg.order===1?nums.reverse():nums;
}
function group(id,labels){
 const el=$(id);
 labels.forEach((name,i)=>{
  const b=document.createElement('button'),v=id==='n'?i+4:i;
  if(id==='shape')b.innerHTML='<svg aria-hidden="true" viewBox="0 0 28 28"><path d="'+signs[i]+'"/></svg>';
  if(id==='color')b.innerHTML='<span class="dots '+(i?'multi':'')+'"><i></i><i></i><i></i></span>';
  b.append(name);b.dataset.v=v;
  b.onclick=()=>{if(cfg[id]===v)return;cfg[id]=v;persist();reset()};
  el.append(b);
 });
}
group('n',range(6).map(i=>(i+4)+'×'+(i+4)));group('shape',shapes);group('order',orders);group('color',colors);
function options(){
 for(const id of ['n','shape','order','color'])for(const b of $(id).children)b.setAttribute('aria-pressed',+b.dataset.v===cfg[id]);
}
function showToggle(id,svg,desc){
 const b=$(id);b.innerHTML=icon(svg);b.title=desc;b.setAttribute('aria-label',desc);
}
function appearance(){
 document.documentElement.classList.toggle('dark',cfg.dark);
 showToggle('theme',cfg.dark?'sun':'moon',cfg.dark?'切换浅色':'切换深色');
 showToggle('sound',cfg.sound?'sound':'muted',cfg.sound?'关闭音效':'开启音效');
}
$('theme').onclick=()=>{cfg.dark=!cfg.dark;appearance();paint();persist()};
$('sound').onclick=()=>{cfg.sound=!cfg.sound;appearance();persist();if(cfg.sound)tick(true);else GridSound.stop()};
$('help').onclick=()=>$('guide').showModal();
function enableAudio(){if(cfg.sound)GridSound.enable()}
function tick(ok,last=false){
 if(cfg.sound)GridSound.play(last?'finish':ok?'right':'error');
}
// The ruler converts physical length into CSS pixels for the current display.
// Hardware density is measured in panel pixels per centimetre.
// The browser's DPR also includes desktop page zoom.
function hasScale(){
 if(!(cfg.pxPerCm>0&&cfg.dpr>0&&ScreenScale.normalZoom()))return false;
 if(cfg.screenKey&&cfg.screenKey!==ScreenScale.signature())return false;
 return !cfg.autoModel||ScreenScale.current()?.model===cfg.autoModel;
}
const density=()=>hasScale()?cfg.pxPerCm*cfg.dpr/devicePixelRatio:96/2.54;
function fillRange(el){el.style.setProperty('--pct',100*(+el.value- +el.min)/(+el.max- +el.min)+'%')}
function sizeLayout(){
 const wide=matchMedia('(orientation:landscape) and (min-width:500px) and (max-height:540px)').matches;
 const mobile=innerWidth<=900||wide,compact=innerHeight<=805;
 // Keep the middle of a short landscape display free for the board.
 const available=wide
  ? Math.min(innerWidth-(focus?278:265),innerHeight-(focus?28:96))
  : focus?Math.min(innerWidth-26,innerHeight-144)
  : mobile?Math.min(innerWidth-48,Math.max(225,innerHeight-234))
  : Math.min(innerWidth-514,Math.max(300,innerHeight-(compact?218:264)));
 const limit=Math.max(1,Math.floor(available/density()*10)/10);
 const slider=$('scale');
 slider.max=limit;slider.min=Math.min(limit,Math.max(5,Math.ceil(235/density()*10)/10));slider.value=focus?focusCm:cfg.cm;
 shownCm=+slider.value;fillRange(slider);
 const side=Math.round(shownCm*density()),style=document.documentElement.style;
 style.setProperty('--side',side+'px');
 style.setProperty('--frame',Math.min(innerWidth-(mobile?24:460),Math.max(mobile?0:Math.min(534,innerWidth-460),side+(mobile?32:76)))+'px');
 const verified=hasScale();
 const label=(verified?'':'约 ')+shownCm.toFixed(1)+' 厘米';
 $('length').textContent=$('focusSize').textContent=label;
 const state=verified?(cfg.autoModel?'已自动校准':'已手动校准'):(cfg.pxPerCm?'请重新校准':'尺寸为估算值');
 $('sizeNote').textContent=state+(cfg.cm>limit?' · 已适应窗口':'');
 $('sizeNote').title=verified?((cfg.autoModel||'直尺校准')+' · '+side+' CSS px'):'';
 $('sizeNote').classList.toggle('verified',verified);
 $('minus').disabled=shownCm<=+slider.min;$('plus').disabled=shownCm>=limit;
}
function resizeBoard(v){
 cfg.cm=+clamp(v,+$('scale').min,+$('scale').max).toFixed(1);
 if(focus)focusCm=cfg.cm;
 sizeLayout();persist();
}
// Keep the slider under the pointer while the left panel grows.
let dragWidth=0;
const main=document.querySelector('main');
$('scale').addEventListener('pointerdown',()=>{if(innerWidth>900&&innerHeight>540)dragWidth=main.offsetWidth});
$('scale').addEventListener('input',()=>{
 if(!dragWidth)return;
 requestAnimationFrame(()=>{
  if(!dragWidth)return;
  const room=Math.max(0,(innerWidth-main.offsetWidth)/2-10);
  main.style.transform='translateX('+clamp((dragWidth-main.offsetWidth)/2,-room,room)+'px)';
 });
});
function releaseSlider(){dragWidth=0;main.style.transform=''}
window.addEventListener('pointerup',releaseSlider);
window.addEventListener('pointercancel',releaseSlider);
$('scale').oninput=e=>resizeBoard(+e.target.value);
$('minus').onclick=()=>resizeBoard(shownCm-.5);$('plus').onclick=()=>resizeBoard(shownCm+.5);
const ruler=$('rulerSize');
let cmOnRuler=5;
function measure(){
 fillRange(ruler);
 $('ruler').style.width=ruler.value+'px';
}
function manual(reason=''){
 $('calError').hidden=!reason;
 $('calReason').textContent=reason;
 $('cal').showModal();
 const max=$('cal').clientWidth-52;
 const px=density();
 cmOnRuler=[5,3,2,1].find(cm=>cm*px<=max*.94)||1;
 // A shorter reference line remains adjustable on narrow phones.
 if(max<320)cmOnRuler=Math.min(3,cmOnRuler);
 $('rulerText').textContent=$('rulerLabel').textContent=cmOnRuler+' 厘米';
 $('ruler').style.backgroundSize=100/cmOnRuler+'% 60%';
 ruler.min=10;ruler.max=max;ruler.value=cmOnRuler*px;
 $('saveScale').disabled=!ScreenScale.normalZoom();
 $('zoomHint').hidden=!$('saveScale').disabled;
 measure();
}
$('calibrate').onclick=()=>manual();
ruler.oninput=measure;
$('shorter').onclick=()=>{ruler.stepDown();measure()};
$('longer').onclick=()=>{ruler.stepUp();measure()};
function applyScale(px,model=''){
 $('scaleFeedback').hidden=true;
 cfg.pxPerCm=px;
 cfg.dpr=devicePixelRatio;
 cfg.screenKey=px?ScreenScale.signature():'';
 cfg.autoModel=model;
 sizeLayout();
}
$('saveScale').onclick=()=>{
 if(!ScreenScale.normalZoom())return;
 applyScale(+ruler.value/cmOnRuler);persist();$('cal').close();
};
$('estimate').onclick=()=>{applyScale(0);persist();$('cal').close()};
function refreshScale(){
 sizeLayout();
 if(!hasScale())$('scaleFeedback').hidden=true;
 if($('cal').open){
  $('saveScale').disabled=!ScreenScale.normalZoom();
  $('zoomHint').hidden=!$('saveScale').disabled;
 }
}
$('autoCalibrate').onclick=async()=>{
 const btn=$('autoCalibrate');
 btn.disabled=true;
 btn.setAttribute('aria-busy','true');
 let previous;
 try{
  const match=await ScreenScale.detect(refreshScale);
  if(match.signature!==ScreenScale.signature()||!ScreenScale.normalZoom())throw Error('屏幕或缩放已变化。');
  previous={pxPerCm:cfg.pxPerCm,dpr:cfg.dpr,autoModel:cfg.autoModel,screenKey:cfg.screenKey};
  applyScale(match.dots/devicePixelRatio,match.model);
  const rect=$('board').getBoundingClientRect();
  const pxExpected=shownCm*match.dots;
  const tolerance=Math.max(2,devicePixelRatio);
  if(!hasScale()||![rect.width,rect.height].every(size=>Math.abs(size*devicePixelRatio-pxExpected)<=tolerance)){
   throw Error('页面实际显示大小与计算结果不符。');
  }
  persist();
  $('scaleFeedback').textContent='自动校准成功 · '+match.model+' · 每厘米 '+match.dots.toFixed(1)+' 像素';
  $('scaleFeedback').hidden=false;
 }catch(error){
  if(previous){Object.assign(cfg,previous);sizeLayout()}
  $('scaleFeedback').hidden=true;
  if(!$('cal').open)manual(error.message||'无法读取屏幕尺寸。');
 }finally{
  btn.disabled=false;
  btn.removeAttribute('aria-busy');
 }
};
window.addEventListener('resize',refreshScale);
window.addEventListener('pageshow',refreshScale);
window.visualViewport?.addEventListener('resize',refreshScale);
screen.addEventListener?.('change',refreshScale);
if(cfg.autoModel&&!ScreenScale.current()&&navigator.permissions?.query){
 navigator.permissions.query({name:'window-management'}).then(async access=>{
  if(access.state==='granted'){await ScreenScale.detect(refreshScale);refreshScale()}
 }).catch(()=>{});
}
function setFocus(on){
 if(on&&!focus)focusCm=matchMedia('(pointer: coarse)').matches?cfg.cm:shownCm;
 focus=on;document.body.classList.toggle('focus',on);
 $('expand').innerHTML=icon(on?'shrink':'expand')+(on?'退出全屏':'专注全屏');
 sizeLayout();
 if(on)window.scrollTo(0,0);
}
async function exitFocus(){
 setFocus(false);
 if(document.fullscreenElement)try{await document.exitFullscreen()}catch{}
}
$('expand').onclick=async()=>{
 if(focus)return exitFocus();
 setFocus(true);
 try{await document.documentElement.requestFullscreen()}catch{/* Keep the in-page focus view. */}
};
document.addEventListener('fullscreenchange',()=>setFocus(!!document.fullscreenElement));
// Each SVG path is the actual hit region of its cell.
const board=$('board'),tau=Math.PI*2;
function interpolate(a,b,f){return a.map((v,i)=>v+(b[i]-v)*f)}
function polygon(points,round){
 if(!round)return 'M'+points.join('L')+'Z';
 const center=points.reduce((a,b)=>a.map((v,i)=>v+b[i]/points.length),[0,0]);
 const v=points.map(p=>interpolate(p,center,.065));
 return v.map((p,i)=>(i?'L':'M')+interpolate(p,v[(i+v.length-1)%v.length],.27)+'Q'+p+' '+interpolate(p,v[(i+1)%v.length],.27)).join('')+'Z';
}
function layout(n,type){
 const cells=[],step=996/n;
 if(type<=2){
  const offset=k=>k===0||k===n||!type?0:(Math.random()-.5)*.35;
  const mesh=range(n+1).map(j=>range(n+1).map(i=>[2+(i+offset(i))*step,2+(j+offset(j))*step]));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const corners=[mesh[j][i],mesh[j][i+1],mesh[j+1][i+1],mesh[j+1][i]];
   const [x,y]=interpolate(interpolate(corners[0],corners[2],.5),interpolate(corners[1],corners[3],.5),.5);
   cells.push({x,y,path:polygon(corners,type===2),unit:step*(type?.86:1)});
  }
 }else if(type===3){
  const w=996/(n+.5),r=w/Math.sqrt(3),top=(1000-r*(1.5*n+.5))/2;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=2+w*(i+.5+j%2*.5),y=top+r*(1+1.5*j);
   const corners=range(6).map(k=>[x+Math.sin(k*tau/6)*r,y-Math.cos(k*tau/6)*r]);
   cells.push({x,y,path:polygon(corners),unit:w*.95});
  }
 }else{
  const layers=Math.ceil(n/2),unit=498/(layers+.5);
  let placed=0;
  for(let j=1;j<=layers;j++){
   const cumulative=Math.round(n*n*j*(j+1)/(layers*(layers+1))),count=cumulative-placed;
   const outer=(j+.5)*unit,inner=outer-unit,angle=tau/count;
   const at=(r,a)=>[500+Math.sin(a)*r,500-Math.cos(a)*r];
   for(let k=0;k<count;k++){
    const a=k*angle,b=a+angle,[x,y]=at(unit*j,(a+b)/2);
    const path='M'+at(outer,a)+'A'+outer+' '+outer+' 0 0 1 '+at(outer,b)+'L'+at(inner,b)+'A'+inner+' '+inner+' 0 0 0 '+at(inner,a)+'Z';
    cells.push({x,y,path,unit:unit*Math.min(.96,angle*j*.95)});
   }
   placed=cumulative;
  }
 }
 return cells;
}
function paint(){
 const rock=cfg.dark?['#443833','#2f403d','#43364b','#343c50','#42402d']:['#f9e4d2','#d9eee5','#eee1f5','#dae9fa','#f8efc7'];
 const palette=cfg.dark?['#ffa083','#9fc6ff','#8de5c4','#ebadfa','#f7e18d']:['#bb391e','#245fa7','#09624d','#803a9e','#834516'];
 board.setAttribute('aria-hidden',String(!playing));
 board.classList.toggle('pebbles',cfg.shape===2);
 board.innerHTML=tiles.map(({x,y,unit,path},i)=>{
  const rockColor=rock[(i*3+Math.floor(i/cfg.n)*2)%5];
  if(!playing)return '<path style="--rock:'+rockColor+'" d="'+path+'"/>';
  const v=values[i],fill=cfg.color?palette[(v*13+Math.floor(v/4))%5]:'var(--ink)';
  const fs=unit*(v>99?.339:.41);
  return '<g data-i="'+i+'" aria-label="'+v+'" style="--rock:'+rockColor+'"><path d="'+path+'"/><text x="'+x+'" y="'+(y+fs*.353)+'" font-size="'+fs+'" fill="'+fill+'">'+v+'</text></g>';
 }).join('');
}
function randomBoard(){
 values=shuffle(sequence);paint();
}
function displayTime(ms){
 const digits=(v,length=2)=>String(v).padStart(length,'0');
 $('time').innerHTML=digits(Math.floor(ms/60000))+':'+digits(Math.floor(ms/1000)%60)+'<small>.'+digits(ms%1000,3)+'</small>';
}
function updateTime(){
 if(!playing)return;
 if(!focus)displayTime(Math.floor(performance.now()-started));
 timerId=requestAnimationFrame(updateTime);
}
function controls(){
 document.body.classList.toggle('playing',playing);
 let desc='按顺序点击',numbers=sequence[0]+' → '+sequence.at(-1);
 if(cfg.order===1)desc='按倒序点击';
 if(cfg.order===2||cfg.order===3){desc='依次点击'+orders[cfg.order];numbers=sequence.slice(0,3).join('、')+' … '+sequence.at(-1)}
 if(cfg.order===4)desc='点对后数字会换位，依次点击';
 $('readyStart').title=finished?'再来一局':'开始训练';
 $('readyStart').setAttribute('aria-label',$('readyStart').title);
 $('rule').innerHTML=icon('target')+'<span>'+desc+' <b>'+numbers+'</b></span>';
 const repeat=playing||finished;
 for(const id of ['start','mobileStart','focusStart'])$(id).innerHTML=icon(repeat?'repeat':'play')+(repeat?'重新开始':'开始训练')+(id==='start'?'<kbd>空格</kbd>':'');
}
function reset(){
 playing=finished=false;cancelAnimationFrame(timerId);displayTime(0);
 pos=errors=0;sequence=targets();values=[];tiles=layout(cfg.n,cfg.shape);options();paint();controls();
}
function start(){
 cancelAnimationFrame(timerId);if($('result').open)$('result').close();
 if(focus)document.activeElement.blur();
 else if(innerWidth<=900||innerHeight<=540)$('arena').scrollIntoView({block:'center',behavior:'instant'});
 enableAudio();
 if(playing||finished)tiles=layout(cfg.n,cfg.shape);
 pos=errors=0;finished=false;playing=true;randomBoard();controls();started=performance.now();updateTime();
}
for(const id of ['start','mobileStart','focusStart','readyStart','again'])$(id).onclick=start;
$('back').onclick=()=>{$('result').close();if(focus)exitFocus();reset()};
function selectCell(group){
 if(!playing||!group)return;
 const index=+group.dataset.i;
 const ok=values[index]===sequence[pos];
 const stamp=performance.now();
 tick(ok,ok&&pos===sequence.length-1);
 if(!ok)errors++;
 if(ok&&++pos===sequence.length){finish(Math.max(1,Math.round(stamp-started)));return}
 if(ok&&cfg.order===4){values=shuffle(values);paint();return}
 group.classList.remove('hit','miss');group.classList.add(ok?'hit':'miss');
 clearTimeout(group.feedback);group.feedback=setTimeout(()=>group.classList.remove('hit','miss'),ok?110:190);
}
board.addEventListener('pointerdown',e=>{
 if(!playing||e.button!==0||!e.isPrimary)return;
 e.preventDefault();selectCell(e.target.closest('g'));
});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(document.querySelector('dialog[open]')){
  if($('result').open&&e.code==='Space'&&document.activeElement!==$('back')){e.preventDefault();start()}
  return;
 }
 if(e.key==='Escape'&&focus){exitFocus();return}
 if(e.code==='Space'){e.preventDefault();start()}
});
function same(a,b){return ['n','shape','order','color'].every(key=>a[key]===b[key])}
function modeLabel(r){return [r.n+'×'+r.n,shapes[r.shape],orders[r.order],colors[r.color]].join(' · ')}
function seconds(ms){return (ms/1000).toFixed(3)}
function finish(ms){
 playing=false;finished=true;cancelAnimationFrame(timerId);displayTime(ms);values=[];paint();controls();
 const {n,shape,order,color}=cfg;
 const result={n,shape,order,color,ms,errors,cm:shownCm,calibrated:hasScale(),date:Date.now()};
 records=Arcade.all('schulte');
 const previous=records.filter(r=>same(r,result));
 const faster=previous.filter(r=>ms<r.ms).length;
 $('score').innerHTML=seconds(ms)+'<span>秒</span>';
 $('achievement').textContent=!previous.length?'首次完成该模式':faster===previous.length?'刷新该模式个人最佳':'快于自己 '+Math.round(faster*100/previous.length)+'% 的同模式记录';
 $('mistakes').textContent='完成 '+sequence.length+' 个数字 · 误点 '+errors+' 次';
 $('details').textContent=modeLabel(result);
 Arcade.add('schulte',result);records=Arcade.all('schulte');
 $('result').showModal();
}

let ranking=false,chart=true;
function dateText(d){const t=new Date(d),pad=v=>String(v).padStart(2,'0');return (t.getFullYear()+'').slice(-2)+'/'+pad(t.getMonth()+1)+'/'+pad(t.getDate())+' '+pad(t.getHours())+':'+pad(t.getMinutes())}
function showRecords(rank){
 records=Arcade.all('schulte');
 ranking=rank;chart=!rank;
 $('recordTitle').textContent=rank?'本机排行榜':'历史记录';
 $('original').hidden=!rank;
 $('filter').innerHTML='<option value="mode">当前模式</option><option value="all">全部模式</option>'+range(6).map(i=>'<option value="'+(i+4)+'">'+(i+4)+'×'+(i+4)+'</option>').join('');
 $('tabs').hidden=rank;renderData();$('records').showModal();
}
function plot(rows){
 const recent=rows.slice(0,30).reverse(),max=Math.max(...recent.map(r=>r.ms)),min=Math.min(...recent.map(r=>r.ms));
 const high=max+Math.max(100,(max-min)*.1),low=Math.max(0,min-Math.max(100,(max-min)*.1));
 const pts=recent.map((r,i)=>[recent.length===1?275:74+i*410/(recent.length-1),20+155*(high-r.ms)/(high-low)]);
 const grid=range(5).map(i=>'<path stroke="var(--line)" d="M70 '+(20+i*38.75)+'h425"/><text x="61" text-anchor="end" y="'+(24+i*38.75)+'">'+((high-i*(high-low)/4)/1000).toFixed(2)+'s</text>').join('');
 const dots=pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="var(--accent)" stroke="var(--paper)"><title>'+dateText(recent[i].date)+' · '+seconds(recent[i].ms)+' 秒</title></circle>').join('');
 return '<svg viewBox="0 0 510 211" role="img" aria-label="最近训练用时趋势" font-size="12" fill="var(--dim)">'+grid+'<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="'+pts.join(' ')+'"/>'+dots+'<text x="70" y="202">最近 '+recent.length+' 局</text><text x="495" text-anchor="end" y="202">最新 '+seconds(recent.at(-1).ms)+' 秒</text></svg>';
}
function renderData(){
 const filter=$('filter').value;
 let rows=records.filter(r=>filter==='all'||(filter==='mode'?same(cfg,r):r.n===+filter));
 if(ranking)rows.sort((a,b)=>a.ms-b.ms||a.errors-b.errors);
 $('plot').classList.toggle('active',chart);$('list').classList.toggle('active',!chart);
 $('footnote').textContent=(filter==='mode'?modeLabel(cfg)+'。':'不同模式的成绩仅供参考。')+'共 '+rows.length+' 局，仅保存在本机此浏览器。';
 if(!rows.length){$('data').innerHTML='<div class="empty">还没有训练记录，完成一局后会自动保存。</div>';return}
 if(chart){$('data').innerHTML=plot(rows);return}
 const head=ranking?'<th>名次</th>':'';
 $('data').innerHTML='<table><thead><tr>'+head+'<th>时间</th><th>模式</th><th>边长</th><th>误点</th><th>用时</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+(ranking?'<td>'+(i+1)+'</td>':'')+'<td>'+dateText(r.date)+'</td><td>'+modeLabel(r).replace(' · ','<br>')+'</td><td>'+(r.calibrated?'':'≈')+Number(r.cm).toFixed(1)+' cm</td><td>'+Number(r.errors)+'</td><td><b>'+seconds(r.ms)+' s</b></td></tr>').join('')+'</tbody></table>';
}
$('filter').onchange=renderData;
$('rank').onclick=()=>showRecords(true);$('history').onclick=()=>showRecords(false);
$('list').onclick=()=>{chart=false;renderData()};$('plot').onclick=()=>{chart=true;renderData()};
appearance();setFocus(false);reset();
