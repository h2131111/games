/* 《遠岸旅人》音樂接線（2026-12-16 音樂巡檢）：
   接上平台共用 sound.js / music.js，取代遊戲中 WebAudio 合成旋律與 lobby.mp3 單曲循環。
   場景：大廳/入口 casual Wallpaper（休閒低音量）、探索白天 lobby Escape Velocity、
   夜晚 select Vanguard（懸疑）、勝敗 LeMusic.settle（凱旋/沉重鋼琴音效→結算曲，不廉價合成）。
   聲音設定音樂/音效/語音開關音量、切背景全停回前景續播由 sound.js/music.js 統一處理；
   原 🔊 鈕改開共用聲音面板。
   用法（在 kai-fang-tan-suo.html </body> 前依序加）：
   <script src="sound.js"></script><script src="music.js"></script><script src="yuanan-music.js"></script> */
(function(){
"use strict";
if(window.__yuananMusic)return;window.__yuananMusic=true;
function track(){
 try{
  var y=window.__yuanan,g=y&&y.game,s=y&&y.screen;
  if(g&&g.status==="playing"&&s==="game")return g.phase==="night"?"select":"lobby";
  return "casual";
 }catch(e){return "casual";}
}
function apply(){
 if(!window.LeMusic)return;
 var a=document.getElementById("lobbyBgm");
 if(a&&!a.paused)a.pause(); /* 舊單曲停用，避免與成品曲疊音 */
 var st=LeMusic.state();
 if(st.settle)return; /* 結算音效/結算曲期間不搶播 */
 LeMusic.play(track());
}
window.startMusic=function(){apply();};   /* 停用合成旋律 */
window.updateBgm=function(){apply();};    /* 停用 lobby.mp3 音量邏輯 */
var origSfx=window.sfx;
if(typeof origSfx==="function"){
 window.sfx=function(kind){
  if(kind==="win"||kind==="lose"){if(window.LeMusic)LeMusic.settle(kind==="win");return;}
  if(document.hidden)return;
  if(window.LeSound&&LeSound.eff("sfx")<=0)return;
  return origSfx(kind);
 };
}
var origTone=window.tone;
if(typeof origTone==="function"){
 window.tone=function(freq,dur,type,vol,when){
  if(document.hidden)return;
  var e=window.LeSound?LeSound.eff("sfx"):0.8;
  if(e<=0)return;
  return origTone(freq,dur,type,(vol||.08)*(e/0.8),when);
 };
}
var b=document.getElementById("muteBtn");
if(b){b.title="聲音";b.setAttribute("aria-label","聲音設定");
 b.onclick=function(){if(window.LeSound)LeSound.openPanel();};}
document.addEventListener("pointerdown",function(){
 if(window.LeMusic)LeMusic.unlock();apply();
});
setInterval(apply,1500);
apply();
})();
