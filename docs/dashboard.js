'use strict';
const $=id=>document.getElementById(id);
const {games}=Arcade;
const pad=n=>String(n).padStart(2,'0');
function when(t,full=false) {
  const d=new Date(t);
  return (full?d.getFullYear()+'/':'')+pad(d.getMonth()+1)+'/'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes());
}
function day(t){const d=new Date(t);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()}
let days=30, metric='ms', page=0, rows=[], all=[];
const pageSize=10;
const game=()=>games[$('game').value];
const current=()=>all.filter(r=>r.game===$('game').value);
const fmt=n=>metric==='ms'?game().score(n):String(+n.toFixed(2));
const unit=()=>metric==='ms'?game().unit:'次';
const avg=a=>a.reduce((sum,n)=>sum+n,0)/a.length;
const play='<svg aria-hidden="true" viewBox="0 0 16 16"><path d="M2 2Q2 0 4 1L15 7Q16 8 15 9L4 15Q2 16 2 14Z"/></svg>';
for(const [id,g] of Object.entries(games)){
  $('games').insertAdjacentHTML('beforeend','<a class="game '+id+'" href="'+id+'/"><img src="'+id+'.svg" alt=""><h3>'+g.title+'</h3><p>'+g.intro+'</p><strong>'+play+'开始训练</strong></a>');
  $('game').add(new Option(g.title,id));
}
function refresh(preferred){
  all=Arcade.all();
  const count=all.filter(r=>day(r.date)===day(Date.now())).length;
  $('count').innerHTML='今天 <b>'+count+'</b> 局　累计 <b>'+new Set(all.map(r=>day(r.date))).size+'</b> 天';
  $('stored').textContent='当前浏览器共保存了 '+all.length+' 条训练记录。';
  $('export').disabled=!all.length;
  if(preferred&&Object.hasOwn(games,preferred))$('game').value=preferred;
  setModes();
}
function setModes(){
  const g=game(), modes=new Map(), old=$('mode').value;
  for(const r of current())modes.set(g.mode(r),g.describe(r));
  $('mode').replaceChildren();
  if(!modes.size)$('mode').add(new Option('暂无训练模式',''));
  for(const [id,name] of modes)$('mode').add(new Option(name,id));
  if(modes.has(old))$('mode').value=old;
  $('mode').disabled=modes.size<2;
  render();
}
function render(){
  page=0;
  const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-days+1);
  const g=game();
  rows=current().filter(r=>g.mode(r)===$('mode').value&&(!days||r.date>=+start));
  const values=rows.map(r=>r[metric]), n=rows.length;
  const best=n?fmt(Math.min(...values)):'—';
  const title=metric==='ms'?g.label:'误点次数';
  const stats=[['训练次数',n,'局'],['最佳'+title,best,unit()],['平均'+title,n?fmt(avg(values)):'—',unit()],['零误点比例',n?Math.round(rows.filter(r=>!r.errors).length*100/n):'—','%']];
  $('stats').innerHTML=stats.map(([label,v,u])=>'<div class="stat"><span>'+label+'</span><b>'+v+'<small>'+u+'</small></b></div>').join('');
  let trend=n<5?'完成 5 局后显示滚动均值':'完成 10 局后对比两个阶段';
  $('trend').className='';
  if(n>=10){
    const a=avg(values.slice(0,5)),b=avg(values.slice(-5));
    const diff=Math.abs(b-a);
    const sign=a===b?'持平':(metric==='ms'?(a<b?'快':'慢'):(a<b?'少':'多'));
    trend='最近 5 局比最初 5 局'+sign+(diff>0?(metric==='ms'?(diff/b*100).toFixed(1)+'%':' '+Number(diff.toFixed(2))+' 次'):'');
    if(a<b)$('trend').className='good';
  }
  $('trend').textContent=n?trend:'按相同模式比较，数值越低越好';
  $('total').textContent='共 '+n+' 条';
  draw();table();
}
function draw(){
  const el=$('plot'),w=el.clientWidth,h=el.clientHeight;
  $('hint').hidden=true;
  if(!rows.length){
    el.onpointermove=el.onpointerdown=el.onpointerleave=null;
    el.innerHTML='<div class="empty"><div><b>'+(current().length?'所选时间内没有记录':'从第一局开始记录')+'</b><p>'+(current().length?'切换到全部时间，查看过去的成绩。':'完成训练后，这里会显示你的成绩变化。')+'</p><a href="'+$('game').value+'/">去练习'+game().title+' →</a></div></div>';
    return;
  }
  if(!w)return;
  const timeline=rows.slice().reverse(), vals=timeline.map(r=>r[metric]), n=vals.length;
  const left=w<500?48:62,right=w-18,top=14,bottom=h-30;
  const min=Math.min(...vals),max=Math.max(...vals);
  const padding=Math.max(metric==='errors'?1:Math.min(max*.05,500),(max-min)*.13);
  const lo=Math.max(0,min-padding),hi=max+padding;
  const x=i=>left+(right-left)*(n===1?.5:i/(n-1)),y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
  const pt=(v,i)=>x(i).toFixed(2)+','+y(v).toFixed(2);
  let svg='<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" aria-label="按训练顺序排列的成绩" role="img" font-size="11" fill="#787976"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#fb7d46" stop-opacity=".19"/><stop offset="1" stop-color="#fb7d46" stop-opacity="0"/></linearGradient></defs>';
  for(let i=0;i<=4;i++){
    const v=lo+(hi-lo)*i/4,yy=y(v);
    const label=metric==='errors'?Number(v.toFixed(2)):game().unit==='秒'?Number((v/1000).toFixed(hi-lo<500?3:2)):Number(v.toFixed(1));
    svg+='<path stroke="#ebebe7" stroke-dasharray="4 4" d="M'+left+' '+yy+'H'+right+'"/><text text-anchor="end" x="'+(left-10)+'" y="'+(yy+4)+'">'+label+'</text>';
  }
  const labels=Math.min(n,Math.max(2,Math.floor(w/(w<500?135:110))));
  for(let j=0;j<labels;j++){
    const i=labels===1?0:Math.round(j*(n-1)/(labels-1));
    svg+='<text x="'+x(i)+'" y="'+(h-5)+'" text-anchor="'+(labels>1&&j===labels-1?'end':'middle')+'">'+when(timeline[i].date).slice(0,5)+' · #'+(i+1)+'</text>';
  }
  const points=vals.map(pt).join(' ');
  if(n>1)svg+='<polygon points="'+x(0)+','+bottom+' '+points+' '+x(n-1)+','+bottom+'" fill="url(#fade)"/><polyline fill="none" stroke="#ed5927" stroke-width="2.4" stroke-linejoin="round" points="'+points+'"/>';
  if(n>=5){
    const smooth=vals.slice(4).map((v,i)=>pt(avg(vals.slice(i,i+5)),i+4));
    svg+='<polyline fill="none" stroke="#7862c8" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="5 5" points="'+smooth.join(' ')+'"/>';
    if(n===5)svg+='<circle cx="'+x(4)+'" cy="'+y(avg(vals))+'" r="4" fill="#7862c8"/>';
  }
  vals.forEach((v,i)=>{
    if(n<65||i===n-1)svg+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4.2" fill="#ed5927" stroke="white" stroke-width="1.7"/>';
  });
  el.innerHTML=svg+'<g id="cursor" visibility="hidden"><line y1="'+top+'" y2="'+bottom+'" stroke="#97988e"/><circle r="5" fill="#ed5927" stroke="white" stroke-width="2"/></g></svg>';
  el.onpointermove=el.onpointerdown=e=>{
    const i=Math.max(0,Math.min(n-1,Math.round((e.clientX-el.getBoundingClientRect().left-left)/(right-left)*(n-1))));
    const r=timeline[i],hint=$('hint'),cursor=$('cursor');
    cursor.setAttribute('transform','translate('+x(i)+' 0)');cursor.setAttribute('visibility','visible');
    cursor.lastElementChild.setAttribute('cy',y(r[metric]));
    hint.innerHTML=when(r.date,true)+' · #'+(i+1)+'<br><b>'+game().score(r.ms)+' '+game().unit+'</b>　误点 '+r.errors+' 次'+(i>=4?'<br>近 5 局均值 '+fmt(avg(vals.slice(i-4,i+1)))+' '+unit():'');
    hint.hidden=false;
    hint.style.left=Math.max(0,x(i)+hint.offsetWidth+16<w?x(i)+12:x(i)-hint.offsetWidth-12)+'px';hint.style.top='8px';
  };
  el.onpointerleave=e=>{if(e.pointerType==='mouse')hideHint()};
  el.onpointercancel=hideHint;
}
function hideHint(){
  $('hint').hidden=true;
  $('cursor')?.setAttribute('visibility','hidden');
}
document.addEventListener('pointerdown',e=>{
  if(!$('graph').contains(e.target))hideHint();
});
function table(){
  const g=game(),begin=page*pageSize;
  $('head').innerHTML='<tr><th>时间</th><th>模式</th><th>训练详情</th><th>误点</th><th>'+g.label+'</th></tr>';
  $('rows').innerHTML=rows.slice(begin,begin+pageSize).map(r=>{
    const info=r.game==='schulte'?(r.calibrated?'':'约 ')+r.cm.toFixed(1)+' cm':r.trials.join(' / ')+' ms';
    return '<tr><td class="date">'+when(r.date,true)+'</td><td class="mode">'+g.describe(r)+'</td><td class="info">'+info+'</td><td class="errors">'+r.errors+'</td><td class="score"><b>'+g.score(r.ms)+' '+g.unit+'</b></td></tr>';
  }).join('')||'<tr><td colspan="5">暂无记录</td></tr>';
  $('pages').hidden=rows.length<=pageSize;
  $('page').textContent=(page+1)+' / '+Math.ceil(rows.length/pageSize);
  $('prev').disabled=!page;$('next').disabled=begin+pageSize>=rows.length;
}
$('prev').onclick=()=>{page--;table()};$('next').onclick=()=>{page++;table()};
$('game').onchange=setModes;$('mode').onchange=render;
for(const id of ['ranges','metric'])for(const b of $(id).children)b.onclick=()=>{
  for(const item of $(id).children)item.setAttribute('aria-pressed',item===b);
  if(id==='ranges')days=+b.dataset.d;else metric=b.dataset.m;
  render();
};
$('manage').onclick=$('shortcut').onclick=e=>{e.preventDefault();$('status').textContent='';$('backup').showModal()};
$('export').onclick=()=>{try{Arcade.backup()}catch{$('status').textContent='导出失败，请检查浏览器是否允许本地存储。'}};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>12*1024*1024)throw Error('文件太大');
    const n=Arcade.restore(await file.text());
    refresh(Arcade.all()[0]?.game);
    $('status').textContent='已导入 '+n+' 条新记录。重复记录已跳过。';
  }catch{$('status').textContent='导入失败，请检查备份格式和浏览器存储空间。原记录已保留。'}
  e.target.value='';
};
window.addEventListener('storage',e=>{if(e.key===Arcade.key)refresh()});
window.addEventListener('pageshow',e=>{if(e.persisted)refresh(Arcade.all()[0]?.game)});
const requested=new URLSearchParams(location.search).get('game');
refresh(requested||Arcade.all()[0]?.game);
new ResizeObserver(draw).observe($('plot'));
