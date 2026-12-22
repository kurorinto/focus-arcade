'use strict';
// Published active areas in millimetres. Match the *model*, not a panel diagonal.
// https://www.asus.com/displays-desktops/monitors/tuf-gaming/tuf-gaming-vg27aqml1a/techspec/
// https://www.asus.com/displays-desktops/monitors/tuf-gaming/tuf-gaming-vg27aq/techspec/
// https://www.asus.com/uk/displays-desktops/monitors/tuf-gaming/tuf-gaming-vg249q1a/techspec/
const ScreenScale=(()=>{
 const panels=[
  ['VG27AQML1A',2560,1440,596.736,335.664],
  ['VG27AQ',2560,1440,596.74,335.66],
  ['VG249Q1A',1920,1080,527.04,296.46]
 ];
 const key='focus-arcade:schulte:display:v1';
 let details=null;
 const signature=()=>[Math.max(screen.width,screen.height),Math.min(screen.width,screen.height),!!screen.isExtended].join('/');
 const normalZoom=()=>Math.abs((window.visualViewport?.scale??1)-1)<.01;
 function identify({label,width,height,devicePixelRatio:scale}){
  const names=String(label||'').toUpperCase().split(/[^A-Z0-9]+/);
  const matches=panels.filter(([name])=>names.includes(name));
  if(matches.length!==1||![width,height,scale].every(v=>Number.isFinite(v)&&v>0))return null;
  const [model,w,h,mmX,mmY]=matches[0];
  const dx=Math.abs(Math.max(width,height)*scale-w),dy=Math.abs(Math.min(width,height)*scale-h);
  if(dx>2||dy>2)return null;
  const x=w*10/mmX,y=h*10/mmY;
  if(Math.abs(x/y-1)>.005)return null;
  return {model,dots:x,signature:signature()};
 }
 function local(){
  if(screen.isExtended!==false)return null;
  try{
   // Optional device-local profile supplied from the operating system. It
   // contains no serial number and is never sent to a server.
   const saved=JSON.parse(localStorage.getItem(key));
   if(!saved||saved.width!==screen.width||saved.height!==screen.height)return null;
   return identify(saved);
  }catch{return null}
 }
 function current(){
  if(details){
   const display=details.currentScreen;
   if(!display||display.width!==screen.width||display.height!==screen.height)return null;
   return identify(display);
  }
  return local();
 }
 async function detect(onChange){
  if(!normalZoom())throw Error('请先恢复页面的双指缩放比例。');
  if(!details&&!local()&&typeof window.getScreenDetails==='function'){
   try{
    details=await window.getScreenDetails();
    details.addEventListener('currentscreenchange',onChange);
    details.addEventListener('screenschange',onChange);
   }catch{throw Error('浏览器未提供当前显示器的信息。')}
  }
  const match=current();
  if(!match)throw Error('无法确认屏幕的实际尺寸，或分辨率与型号不匹配。');
  return match;
 }
 return {identify,detect,current,signature,normalZoom,key};
})();
