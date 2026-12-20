'use strict';
const $=id=>document.getElementById(id);
let state, startTime, delay, frame, errors, trials, inputs;
function view(next,symbol,title,sub){
  state=next;$('pad').dataset.state=state;
  $('symbol').textContent=symbol;$('title').textContent=title;$('sub').textContent=sub;
  $('trials').innerHTML=Array.from({length:5},(_,i)=>'<div class="'+(trials.length===i?'active':'')+'"><span>第 '+(i+1)+' 次</span><b>'+(trials[i]||'—')+'</b><span>毫秒</span></div>').join('');
}
function cancel(){clearTimeout(delay);cancelAnimationFrame(frame)}
function reset(){
  cancel();errors=0;trials=[];inputs=new Set();
  view('idle','ϟ','点击开始','等待绿色出现，再次点击');
}
function prepare(){
  view('wait','···','等待变绿','第 '+(trials.length+1)+' / 5 次');
  delay=setTimeout(()=>{
    frame=requestAnimationFrame(()=>{
      view('go','!','现在点击','第 '+(trials.length+1)+' / 5 次');
      startTime=performance.now();
    });
  },1200+Math.random()*3000);
}
function press(input){
  const now=performance.now();
  if(state==='wait'){
    cancel();errors++;view('early','!','点早了','点击重试本次 · 误点 '+errors+' 次');return;
  }
  if(state==='go'){
    const time=Math.max(1,Math.round(now-startTime));
    inputs.add(input);trials.push(time);
    if(trials.length===5){
      const ms=Arcade.median(trials);
      Arcade.add('reaction',{ms,date:Date.now(),trials,errors,input:inputs.size>1?'mixed':[...inputs][0]});
      view('done','✓',ms+' 毫秒','本局中位数 · 误点 '+errors+' 次 · 点击再来一局');
    }else view('next','✓',time+' 毫秒','点击开始下一次');
    return;
  }
  if(state==='done')reset();
  prepare();
}
let pendingTap;
$('pad').addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  // Only wait for release on the resting screen, so a swipe can scroll.
  pendingTap=null;
  if(e.pointerType==='touch'&&!['wait','go'].includes(state)){
    pendingTap={id:e.pointerId,x:e.clientX,y:e.clientY};
    return;
  }
  e.preventDefault();press(e.pointerType||'mouse');
});
$('pad').addEventListener('pointerup',e=>{
  if(pendingTap?.id!==e.pointerId)return;
  const {x,y}=pendingTap;
  pendingTap=null;
  if(Math.hypot(e.clientX-x,e.clientY-y)<14)press('touch');
});
$('pad').addEventListener('pointercancel',()=>{pendingTap=null});
document.addEventListener('keydown',e=>{
  if(e.code==='Space'||(e.code==='Enter'&&e.target===$('pad'))){
    e.preventDefault();if(!e.repeat)press('keyboard');
  }
});
$('reset').onclick=reset;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&['wait','go'].includes(state)){
    cancel();view('paused','Ⅱ','本次已暂停','点击重新开始本次测试');
  }
});
reset();
