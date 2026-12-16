/* 樂遊戲平台全螢幕切換（共用）：按一次全螢幕，再按一次退出、恢復網址列。
   - 瀏覽器：requestFullscreen / exitFullscreen 真切換。
   - 主畫面 App（standalone）沒有網址列也無法用程式叫回來：
     再按一次改用瀏覽器開啟同一頁，網址列就回來了。 */
(function(){
"use strict";
if(window.LeFullscreen)return;
function standalone(){
 try{return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}catch(e){return false}
}
function isOn(){return !!(document.fullscreenElement||document.webkitFullscreenElement||standalone())}
var btn=document.createElement('button');
btn.id='leFsBtn';btn.type='button';
btn.style.cssText='position:fixed;left:calc(10px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));z-index:99999;background:rgba(20,18,28,.55);color:#ddd6fe;border:1px solid rgba(167,139,250,.4);border-radius:999px;padding:6px 12px;font-size:.78rem;opacity:.75;cursor:pointer;backdrop-filter:blur(4px);-webkit-tap-highlight-color:transparent';
function sync(){
 var on=isOn();
 btn.textContent=on?'⤡ 退出':'⤢ 全螢幕';
 btn.setAttribute('aria-label',on?'退出全螢幕，恢復網址列':'進入全螢幕');
 btn.title=on?'退出全螢幕（恢復網址列）':'全螢幕';
}
function toggle(){
 /* 已是瀏覽器全螢幕：再按一次退出，網址列回來 */
 if(document.fullscreenElement||document.webkitFullscreenElement){
  var ex=document.exitFullscreen||document.webkitExitFullscreen;
  if(ex){try{var p=ex.call(document);if(p&&p.catch)p.catch(function(){})}catch(e){}}
  return;
 }
 /* 主畫面 App 模式：用瀏覽器開啟同一頁，恢復網址列 */
 if(standalone()){
  var w=null;
  try{w=window.open(location.href,'_blank')}catch(e){}
  if(!w)alert('用瀏覽器開啟這個網址就有網址列了：\n'+location.href);
  return;
 }
 var el=document.documentElement,req=el.requestFullscreen||el.webkitRequestFullscreen;
 function fail(){alert('這個瀏覽器不支援全螢幕：把平台「加到主畫面」，點桌面圖標就是全螢幕。')}
 if(!req){fail();return}
 try{var p2=req.call(el);if(p2&&p2.catch)p2.catch(fail)}catch(e){fail()}
}
btn.onclick=toggle;
document.addEventListener('fullscreenchange',sync);
document.addEventListener('webkitfullscreenchange',sync);
function mount(){if(document.body&&!btn.parentNode)document.body.appendChild(btn);sync()}
if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);
sync();
window.LeFullscreen={toggle:toggle,isOn:isOn,standalone:standalone,sync:sync,button:btn};
})();
