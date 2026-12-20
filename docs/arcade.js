// Common history contract. Scores are integer milliseconds, smaller is faster.
const Arcade = (() => {
  const key = 'focus-arcade:history:v1';
  const shapes = ['经典方格','不规则','鹅卵石','蜂巢','圆环'];
  const orders = ['顺序','倒序','奇数','偶数','漂移'];
  const games = {
    schulte: {
      title: '舒尔特方格', intro: '依次找出数字，练习视觉搜索。', category: '视觉搜索',
      unit: '秒', score: ms => (ms/1000).toFixed(3), label: '完成用时',
      mode: r => [r.n,r.shape,r.order,r.color].join('-'),
      describe: r => [r.n+'×'+r.n,shapes[r.shape],orders[r.order],r.color?'多色':'单色'].join(' · '),
      validate(r) {
        if (!int(r.n,4,9)||!int(r.shape,0,4)||!int(r.order,0,4)||!int(r.color,0,1)||
            !Number.isFinite(r.cm)||r.cm<=0||r.cm>500||typeof r.calibrated!=='boolean') throw Error('方格记录无效');
        const {n,shape,order,color,cm,calibrated}=r;
        return {n,shape,order,color,cm,calibrated};
      }
    },
    reaction: {
      title:'反应速度', intro:'看到绿色就点击，测测反应速度。', category:'即时反应',
      unit:'毫秒', score:ms=>String(Math.round(ms)), label:'反应用时',
      mode:r=>r.input, describe:r=>'5 次中位数 · '+({mouse:'鼠标',touch:'触屏',keyboard:'键盘',pen:'触控笔',mixed:'混合输入'})[r.input],
      validate(r) {
        if (!['mouse','touch','pen','keyboard','mixed'].includes(r.input)||!Array.isArray(r.trials)||
            r.trials.length!==5||!r.trials.every(v=>int(v,1,86400000))||median(r.trials)!==r.ms) throw Error('反应记录无效');
        return {input:r.input,trials:r.trials.slice()};
      }
    }
  };
  function int(x,min,max){return Number.isSafeInteger(x)&&x>=min&&x<=max}
  function median(a){const s=a.slice().sort((x,y)=>x-y),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2}
  function clean(r) {
    if (!r || typeof r.game!=='string'|| !Object.hasOwn(games,r.game) || !int(r.ms,1,864000000) ||
        !int(r.date,1,8640000000000000)||!int(r.errors,0,1e7)) throw Error('训练记录格式无效');
    const {game,ms,date,errors}=r;
    return {game,date,ms,errors,...games[game].validate(r)};
  }
  let fallback=null;
  function read(){
    if (fallback) return fallback;
    const raw=JSON.parse(localStorage.getItem(key)||'[]');
    return raw.map(clean).sort((a,b)=>b.date-a.date);
  }
  function warn(){
    let note=document.getElementById('notice');
    if(!note){ note=document.createElement('p');document.body.prepend(note) }
    note.hidden=false;
    note.textContent='无法保存到浏览器，当前新增记录只在本页有效。请检查浏览器的存储设置。';
  }
  function all(game) {
    try {
      const rows=read();
      return game?rows.filter(r=>r.game===game):rows;
    } catch {warn();return []}
  }
  function merge(newRows){
    const rows=read(), index=new Set(rows.map(r=>JSON.stringify(r)));
    const fresh=newRows.map(clean).filter(r=>{
      const id=JSON.stringify(r);
      if(index.has(id))return false;
      index.add(id);return true;
    });
    if(fresh.length) localStorage.setItem(key,JSON.stringify([...fresh,...rows]));
    fallback=null;
    return fresh.length;
  }
  function add(game,row) {
    const record=clean({...row,game});
    try {merge([record])} catch {fallback=[record,...all()];warn()}
    return record;
  }
  function backup(){
    const data={format:'focus-arcade',version:1,records:read()};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;a.download='focus-arcade-'+new Date().toISOString().slice(0,10)+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function restore(text){
    const data=JSON.parse(text);
    if(data?.version!==1||data.format!=='focus-arcade'||!Array.isArray(data.records))throw Error('备份文件格式不匹配');
    return merge(data.records);
  }
  return {games,all,add,backup,restore,median,key};
})();
