const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../docs/arcade.js'),'utf8');
function setup(){
  const db=new Map();
  const localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
  return vm.runInNewContext(src+'\nArcade',{localStorage});
}
const sample={game:'schulte',ms:15000,errors:1,date:123,n:5,order:0,shape:0,color:0,cm:12,calibrated:true};
const backup=records=>JSON.stringify({format:'focus-arcade',version:1,records});
test('keeps game and mode results separate',()=>{
  const a=setup();
  a.add('schulte',sample);
  a.add('reaction',{ms:205,trials:[202,210,200,205,220],date:456,errors:0,input:'mouse'});
  assert.equal(a.all()[0].game,'reaction');
  assert.equal(a.all('schulte').length,1);
  assert.notEqual(a.games.schulte.mode(sample),a.games.schulte.mode({...sample,n:6}));
});
test('merges backups without duplicating records',()=>{
  const a=setup();
  assert.equal(a.restore(backup([sample,sample])),1);
  assert.equal(a.restore(backup([sample])),0);
  assert.equal(a.restore(backup([{...sample,date:342}])),1);
  assert.equal(a.all().length,2);
});
test('rejects malformed backups without partial writes',()=>{
  const a=setup();
  a.add('schulte',sample);
  for (const bad of [{n:12},{ms:0},{game:'constructor'},{shape:'<b>'},{errors:-1}]){
    assert.throws(()=>a.restore(backup([{...sample,date:999},{...sample,...bad}])));
  }
  assert.equal(a.all().length,1);
});
test('requires five valid trials and the correct median',()=>{
  const a=setup();
  assert.equal(a.median([4,9,5,1,2]),4);
  assert.throws(()=>a.restore(backup([{game:'reaction',ms:4,date:100,errors:0,input:'touch',trials:[1,2,3,4,5]}])));
});
