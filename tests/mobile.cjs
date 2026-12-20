// Optional browser regression test. Serve docs/ over HTTP before running.
const {chromium, webkit}=require('playwright-core');
const assert=require('node:assert/strict');
const test=require('node:test');
const url=process.env.APP_URL||'http://127.0.0.1:8000/';
for(const engine of [chromium,webkit]){
  test('touch layout and play through on '+engine.name(),async t=>{
    const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
    t.after(()=>b.close());
    const p=await b.newPage({
      isMobile:true,hasTouch:true,viewport:{width:375,height:667},locale:'zh-CN',deviceScaleFactor:2
    });
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const wait=t=>p.waitForTimeout(t);
    const go=async(path='')=>{await p.goto(url+path);await wait(200)};
    const tap=async s=>{await p.locator(s).tap({timeout:3500});await wait(70)};
    const size=async(width,height)=>{await p.setViewportSize({width,height});await wait(180)};
    const box=s=>p.locator(s).boundingBox();
    const fmt=()=>p.evaluate(()=>({width:innerWidth,html:document.documentElement.scrollWidth}));
    const within=async sel=>{
     const r=await box(sel),{width,height}=p.viewportSize();
     assert(r&&r.x>=-1&&r.x+r.width<=width+1&&r.y>=-1&&r.y+r.height<=height+1,sel+': '+JSON.stringify({width,height,r}));
    };
    const dims=[[320,568],[360,640],[390,844],[430,932],[568,320],[667,375],[844,390],[932,430],[768,1024]];
    for(const [path,sel] of [['','header'],['schulte/','#board'],['reaction/','#pad']]){
     await go(path);
     for(const [w,h] of dims){
      await size(w,h);
      const f=await fmt();assert(f.width===w&&f.html<=w,JSON.stringify(f));await within(sel);
      if(sel==='#board')await within('#mobileStart');
     }
    }

    await size(375,667);await go('schulte/');await tap('#n button:first-child');
    const stage=await box('#stage');
    await p.touchscreen.tap(stage.x+14,stage.y+14);
    assert.equal(await p.locator('#board text').count(),0);
    assert.equal(await p.locator('#time').innerText(),'00:00.000');
    await tap('#readyStart');await within('#board');
    const numbers=await p.locator('#board text').allTextContents();
    assert.equal(numbers.length,16);
    // Monitor only generated feedback in this fresh browser context.
    const hasSound=await p.evaluate(()=>{
     if(!window.AudioBufferSourceNode)return false;
     window.clickSounds=[];
     const proto=AudioBufferSourceNode.prototype,play=proto.start;
     proto.start=function(...args){
      window.clickSounds.push(this.buffer.duration);
      return play.apply(this,args);
     };
     return true;
    });
    const tapNumber=async i=>{
     const r=await box('#board g[aria-label="'+i+'"] text');await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    };
    await tapNumber(3);
    await tapNumber(1);
    assert.deepEqual(await p.locator('#board text').allTextContents(),numbers);
    await tap('#expand');await wait(300);
    assert(await p.locator('#expand').evaluate(el=>getComputedStyle(el).opacity==='1'));
    await size(667,375);await within('#board');await within('#expand');await tapNumber(2);
    await tap('#expand');await wait(320);await size(375,667);await within('#board');
    for(let i=3;i<=16;i++)await tapNumber(i);
    await p.waitForSelector('#result[open]',{timeout:2500});
    if(hasSound){
     const durations=await p.evaluate(()=>window.clickSounds.map(d=>Math.round(1000*d)));
     assert.deepEqual(durations,[650,...Array(15).fill(320),560]);
    }
    await go('reaction/');await tap('#pad');await tap('#pad');const state=()=>p.locator('#pad').getAttribute('data-state');
    assert.equal(await state(),'early');
    for(let i=0;i<5;i++){
     await tap('#pad');assert.equal(await state(),'wait');await p.waitForSelector('#pad[data-state=go]',{timeout:5500});await tap('#pad');assert.equal(await state(),i<4?'next':'done');
    }
    await go();assert.equal(await p.evaluate(()=>Arcade.all().length),2);await tap('#plot');await wait(200);assert(await p.locator('#hint').isVisible());
    await tap('.caption');assert(!await p.locator('#hint').isVisible());await tap('#metric button:nth-child(2)');await p.selectOption('#game','schulte');
    assert.equal(await p.locator('#rows .errors').innerText(),'1');assert(await p.locator('.overflow').evaluate(el=>el.scrollWidth===el.clientWidth));assert.deepEqual(errors,[]);
  });
}
