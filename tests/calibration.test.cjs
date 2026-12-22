const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../docs/schulte/screen-scale.js'),'utf8');
const panel={label:'ASUS VG27AQML1A',width:2560,height:1440,devicePixelRatio:1};
function setup(saved=null){
 const screen={width:2560,height:1440,isExtended:false};
 const window={visualViewport:{scale:1}};
 const localStorage={getItem:()=>JSON.stringify(saved)};
 const api=vm.runInNewContext(source+'\nScreenScale',{screen,window,localStorage});
 return {screen,window,api};
}
test('does not infer centimetres from resolution or a similar product name',async()=>{
 const {api}=setup();
 await assert.rejects(api.detect(),/无法确认/);
 for(const label of ['Display 1','VG27AQML1A2','VG27AQ-OTHER VG27AQML1A','VG27AQ1A']){
  assert.equal(api.identify({...panel,label}),null);
 }
 assert.equal(api.identify({...panel,width:1920,height:1080}),null);
});
test('matches native pixels after OS scaling and orientation changes',()=>{
 const {api}=setup();
 const scaled=api.identify({...panel,width:2048,height:1152,devicePixelRatio:1.25});
 assert.equal(Math.round(scaled.dots*10),429);
 assert.equal(Math.round(scaled.dots*12),515);
 assert.equal(api.identify({...panel,width:1440,height:2560}).dots,scaled.dots);
});
test('a stored profile is scoped to its screen and disabled on extended desktops',async()=>{
 const {screen,api}=setup(panel);
 assert.equal((await api.detect()).model,'VG27AQML1A');
 screen.isExtended=true;
 assert.equal(api.current(),null);
 screen.isExtended=false;screen.width=1920;
 assert.equal(api.current(),null);
});
test('denied permission and pinch zoom return an error without guessing',async()=>{
 const {window,api}=setup();
 window.getScreenDetails=async()=>{throw Error('denied')};
 await assert.rejects(api.detect(),/浏览器/);
 window.visualViewport.scale=1.3;
 await assert.rejects(api.detect(),/缩放/);
});
test('a changed display is checked again',async()=>{
 const {window,api}=setup();
 const details={currentScreen:panel,addEventListener(){}};
 window.getScreenDetails=async()=>details;
 assert.equal((await api.detect()).model,'VG27AQML1A');
 details.currentScreen={...panel,label:'Unidentified'};
 assert.equal(api.current(),null);
});
