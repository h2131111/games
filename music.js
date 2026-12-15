/* 樂遊戲平台共用背景音樂：Scott Buckley 三首（CC-BY 4.0，署名見聲音設定面板）
   大廳 Escape Velocity / 選角 Vanguard / 戰鬥 Ignis，72 秒無縫循環、交叉淡化切換。
   音量跟聲音細項（LeSound music），切背景暫停、回前景續播；首次觸碰才解鎖播放。 */
(function(){
"use strict";
if(window.LeMusic)return;
var TRACKS={lobby:{file:'music-lobby.js',title:'Escape Velocity'},
 select:{file:'music-select.js',title:'Vanguard'},
 battle:{file:'music-battle.js',title:'Ignis'}};
var BASE_VOL=0.55; /* 三首已 loudnorm -16 LUFS 平衡，這裡只做整體壓低不蓋音效/語音 */
var cur=null,curEl=null,els={},loading={},unlocked=false,wantPlay=false,fadeTimer=null;
function eff(){return window.LeSound?LeSound.eff('music'):0.8;}
function targetVol(){return Math.min(1,BASE_VOL*eff());}
function makeEl(key){
 var el=document.createElement('audio');
 el.loop=true;el.preload='auto';el.volume=0;
 el.setAttribute('data-le-music',key);
 el.setAttribute('aria-hidden','true');
 document.body.appendChild(el);
 els[key]=el;return el;
}
function load(key,cb){
 if(window.__leMusicData&&window.__leMusicData[key])return cb(true);
 if(loading[key]){loading[key].push(cb);return;}
 loading[key]=[cb];
 var s=document.createElement('script');s.src=TRACKS[key].file;
 s.onload=function(){var q=loading[key];delete loading[key];
  var ok=!!(window.__leMusicData&&window.__leMusicData[key]);
  q.forEach(function(f){f(ok)});};
 s.onerror=function(){var q=loading[key];delete loading[key];
  q.forEach(function(f){f(false)});};
 document.head.appendChild(s);
}
function fadeTo(el,to,ms,done){
 var from=el.volume,t0=Date.now();
 if(el._fade)clearInterval(el._fade);
 el._fade=setInterval(function(){
  var k=Math.min(1,(Date.now()-t0)/ms);
  el.volume=Math.max(0,Math.min(1,from+(to-from)*k));
  if(k>=1){clearInterval(el._fade);el._fade=null;if(done)done();}
 },40);
}
function applyVol(){
 if(curEl&&!curEl.paused)fadeTo(curEl,targetVol(),250);
 if(targetVol()<=0&&curEl)curEl.pause();
 else if(targetVol()>0&&cur&&wantPlay&&unlocked&&!document.hidden)start(cur);
}
function start(key){
 load(key,function(ok){
  if(!ok||cur!==key||!wantPlay)return;
  var el=els[key]||makeEl(key);
  if(!el.src)el.src=window.__leMusicData[key];
  var old=curEl;
  curEl=el;
  if(document.hidden||targetVol()<=0||!unlocked)return;
  var p=el.play();if(p&&p.catch)p.catch(function(){});
  fadeTo(el,targetVol(),1400);
  if(old&&old!==el){(function(o){fadeTo(o,0,1400,function(){o.pause();});})(old);}
 });
}
function play(key){
 if(!TRACKS[key])return;
 wantPlay=true;
 if(cur===key&&curEl&&!curEl.paused){applyVol();return;}
 cur=key;start(key);
}
function stop(){
 wantPlay=false;cur=null;
 Object.keys(els).forEach(function(k){var el=els[k];
  fadeTo(el,0,600,function(){el.pause();});});
 curEl=null;
}
function unlock(){
 if(unlocked)return;unlocked=true;
 if(cur&&wantPlay&&!document.hidden)start(cur);
}
document.addEventListener('pointerdown',unlock,true);
document.addEventListener('keydown',unlock,true);
document.addEventListener('le-sound-change',applyVol);
document.addEventListener('le-sound-hidden',function(){
 Object.keys(els).forEach(function(k){els[k].pause();});});
document.addEventListener('le-sound-visible',function(){
 if(cur&&wantPlay&&unlocked)start(cur);});
window.LeMusic={play:play,stop:stop,unlock:unlock,
 state:function(){return{track:cur,wantPlay:wantPlay,unlocked:unlocked,
  playing:!!(curEl&&!curEl.paused),volume:curEl?curEl.volume:0,
  currentTime:curEl?curEl.currentTime:0,duration:curEl?curEl.duration:0,
  title:cur?TRACKS[cur].title:null};}};
})();
