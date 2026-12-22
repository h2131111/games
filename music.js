/* 樂遊戲平台共用背景音樂：Scott Buckley 三首（CC-BY 4.0，署名見聲音設定面板）
   大廳/房間咖啡廳藍調爵士 Backbay Lounge（Kevin MacLeod CC-BY 4.0）；沉鐘第一章 Balefire（Scott Buckley CC-BY 4.0）/ 遊戲大廳 Escape Velocity / 選角 Vanguard / 戰鬥 Ignis，72 秒無縫循環、交叉淡化切換。
   結算 LeMusic.settle(win)：先停音樂播輸贏音效（勝利凱旋號角+歡呼／失敗沉重鋼琴低音，CC0），
   音效播完才進結算曲（勝利 Ignis／失敗大廳曲），不疊音；音效音量跟聲音細項（LeSound sfx）。
   音量跟聲音細項（LeSound music），切背景暫停、回前景續播；首次觸碰才解鎖播放。 */
(function(){
"use strict";
if(window.LeMusic)return;
/* 各曲 vol 依實測整合響度（-15.4~-18.4 LUFS）逐首校準：
   預設滑桿 80% 時每首約 -27.5 LUFS，背景音量一致、不蓋人聲溝通；
   玩家仍可在聲音設定自行調高/調低/關閉。 */
var TRACKS={casual:{file:'music-casual.js',title:'Wallpaper',vol:0.41},
 lobby:{file:'music-lobby.js',title:'Escape Velocity',vol:0.31},
 select:{file:'music-select.js',title:'Vanguard',vol:0.30},
 battle:{file:'music-battle.js',title:'Ignis',vol:0.31},
 jazz1:{file:'music-jazz1.js',title:'I Knew a Guy',vol:0.37},
 jazz2:{file:'music-jazz-loop.js',title:'Backbay Lounge',vol:0.30},
 chen1:{file:'music-chen1.js',title:'Balefire',vol:0.29}};
var SFX={win:{file:'sfx-win.js',fallbackMs:6000,vol:1},
 lose:{file:'sfx-lose.js',fallbackMs:11000,vol:0.45}}; /* 失敗鋼琴原響度比勝利號角高約6LU，壓低對齊 */
var BASE_VOL=0.31;
var cur=null,curEl=null,els={},loading={},unlocked=false,wantPlay=false,fadeTimer=null;
var settleSt=null,sfxEl=null,sfxTimer=null,sfxLoading={};
var audioCtx=null; /* iOS Safari 忽略 audio.volume，必須用 WebAudio gain 才能真的調大小 */
function ensureGain(el){try{if(el._gain)return el._gain;var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')audioCtx.resume().catch(function(){});var src=audioCtx.createMediaElementSource(el);var g=audioCtx.createGain();g.gain.value=el.volume||0;src.connect(g);g.connect(audioCtx.destination);el._gain=g;el.volume=1;return g}catch(e){return null}}
function getVol(el){return el._gain?el._gain.gain.value:el.volume}
function setVol(el,v){v=Math.max(0,Math.min(1.5,v));var g=ensureGain(el);if(g){g.gain.value=v;el.volume=1}else el.volume=Math.min(1,v)}
function eff(){return window.LeSound?LeSound.eff('music'):0.8;}
function sfxEff(){var base=window.LeSound?LeSound.eff('sfx'):0.8;
 var f=(settleSt&&SFX[settleSt.win?'win':'lose'].vol)||1;return base*f;}
function targetVol(){var f=(cur&&TRACKS[cur]&&TRACKS[cur].vol)||BASE_VOL;return f*eff()*2;}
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
 var from=getVol(el),t0=Date.now();
 if(el._fade)clearInterval(el._fade);
 el._fade=setInterval(function(){
  var k=Math.min(1,(Date.now()-t0)/ms);
  setVol(el,from+(to-from)*k);
  if(k>=1){clearInterval(el._fade);el._fade=null;if(done)done();}
 },40);
}
function applyVol(){
 if(settleSt&&settleSt.phase==='sfx'){
  if(sfxEl&&!sfxEl.paused)setVol(sfxEl,sfxEff());
  if(sfxEff()<=0)finishSettle(settleSt.token); /* 音效被關掉：直接進結算曲 */
  return;
 }
 if(curEl&&!curEl.paused)fadeTo(curEl,targetVol(),80);
 if(targetVol()<=0&&curEl)curEl.pause();
 else if(targetVol()>0&&cur&&wantPlay&&unlocked&&!document.hidden&&(!curEl||curEl.paused))start(cur);
}
function start(key){
 load(key,function(ok){
  if(!ok||cur!==key||!wantPlay)return;
  var el=els[key]||makeEl(key);
  if(!el.src)el.src=window.__leMusicData[key];
  ensureGain(el);
  var old=curEl;
  curEl=el;
  if(document.hidden||targetVol()<=0||!unlocked)return;
  var p=el.play();if(p&&p.catch)p.catch(function(){
   /* pointerdown 當下還不算使用者啟用，play 會被拒；解鎖旗標退回，
      等 pointerup/click 真正啟用後下一個手勢事件重試，不要一次失敗就永遠無聲 */
   if(cur===key&&el.paused)unlocked=false;});
  fadeTo(el,targetVol(),1400);
  if(old&&old!==el){(function(o){fadeTo(o,0,1400,function(){o.pause();});})(old);}
 });
}
function playInternal(key){
 if(!TRACKS[key])return;
 wantPlay=true;
 if(cur===key&&curEl&&!curEl.paused){applyVol();return;}
 cur=key;start(key);
}
function play(key){
 /* 一般場景切換離開結算：取消未播完的結算音效 */
 if(settleSt)cancelSettle();
 playInternal(key);
}
function stopMusicEls(ms){
 Object.keys(els).forEach(function(k){var el=els[k];
  fadeTo(el,0,ms,function(){el.pause();});});
 curEl=null;
}
function stop(){
 cancelSettle();
 wantPlay=false;cur=null;
 stopMusicEls(600);
}
/* ---- 結算輸贏音效 ---- */
function cancelSettle(){
 settleSt=null;
 if(sfxTimer){clearTimeout(sfxTimer);sfxTimer=null;}
 if(sfxEl){try{sfxEl.pause();}catch(e){}}
}
function loadSfx(kind,cb){
 if(window.__leSfxData&&window.__leSfxData[kind])return cb(true);
 if(sfxLoading[kind]){sfxLoading[kind].push(cb);return;}
 sfxLoading[kind]=[cb];
 var s=document.createElement('script');s.src=SFX[kind].file;
 s.onload=function(){var q=sfxLoading[kind];delete sfxLoading[kind];
  var ok=!!(window.__leSfxData&&window.__leSfxData[kind]);
  q.forEach(function(f){f(ok)});};
 s.onerror=function(){var q=sfxLoading[kind];delete sfxLoading[kind];
  q.forEach(function(f){f(false)});};
 document.head.appendChild(s);
}
function finishSettle(token){
 if(!settleSt||settleSt.token!==token||settleSt.phase!=='sfx')return;
 if(sfxTimer){clearTimeout(sfxTimer);sfxTimer=null;}
 if(sfxEl){try{sfxEl.pause();}catch(e){}}
 settleSt.phase='music';
 playInternal(settleSt.win?'battle':'lobby');
}
function startSettleSfx(){
 if(!settleSt||settleSt.phase!=='sfx')return;
 var token=settleSt.token,kind=settleSt.win?'win':'lose';
 if(sfxEff()<=0){finishSettle(token);return;}
 loadSfx(kind,function(ok){
  if(!settleSt||settleSt.token!==token||settleSt.phase!=='sfx')return;
  if(!ok){finishSettle(token);return;}
  if(!sfxEl){
   sfxEl=document.createElement('audio');
   sfxEl.preload='auto';sfxEl.setAttribute('data-le-sfx','settle');
   sfxEl.setAttribute('aria-hidden','true');
   document.body.appendChild(sfxEl);
  }
  sfxEl.onended=function(){finishSettle(token);};
  sfxEl.onerror=function(){finishSettle(token);};
  sfxEl.src=window.__leSfxData[kind];ensureGain(sfxEl);
  setVol(sfxEl,sfxEff());
  if(document.hidden||!unlocked)return; /* 回前景/解鎖後由事件續播 */
  var p=sfxEl.play();
  if(p&&p.catch)p.catch(function(){finishSettle(token);});
  if(sfxTimer)clearTimeout(sfxTimer);
  sfxTimer=setTimeout(function(){finishSettle(token);},SFX[kind].fallbackMs);
 });
}
function settle(win){
 win=!!win;
 if(settleSt&&settleSt.win===win){
  if(settleSt.phase==='music')playInternal(win?'battle':'lobby');
  return; /* 同一結算重複呼叫不重播音效 */
 }
 cancelSettle();
 settleSt={win:win,phase:'sfx',token:Date.now()+Math.random()};
 wantPlay=false;cur=null;
 stopMusicEls(350); /* 音效期間音樂停，不疊音 */
 startSettleSfx();
}
function unlock(){
 if(unlocked&&curEl&&!curEl.paused)return; /* 已真的在播才不用重試 */
 unlocked=true;
 if(settleSt&&settleSt.phase==='sfx')startSettleSfx();
 else if(cur&&wantPlay&&!document.hidden)start(cur);
}
['pointerdown','pointerup','click','touchend','keydown'].forEach(function(ev){
 document.addEventListener(ev,unlock,true);});
document.addEventListener('le-sound-change',applyVol);
document.addEventListener('le-sound-hidden',function(){
 Object.keys(els).forEach(function(k){els[k].pause();});
 if(sfxEl&&!sfxEl.paused)sfxEl.pause();});
document.addEventListener('le-sound-visible',function(){
 if(settleSt&&settleSt.phase==='sfx'&&unlocked&&sfxEl&&sfxEl.src){
  var p=sfxEl.play();if(p&&p.catch)p.catch(function(){});}
 else if(cur&&wantPlay&&unlocked)start(cur);});
window.LeMusic={play:play,stop:stop,unlock:unlock,settle:settle,
 state:function(){return{track:cur,wantPlay:wantPlay,unlocked:unlocked,
  playing:!!(curEl&&!curEl.paused),volume:curEl?getVol(curEl):0,
  currentTime:curEl?curEl.currentTime:0,duration:curEl?curEl.duration:0,
  title:cur?TRACKS[cur].title:null,
  settle:settleSt?{win:settleSt.win,phase:settleSt.phase,
   sfxPlaying:!!(sfxEl&&!sfxEl.paused),sfxVolume:sfxEl?getVol(sfxEl):0,
   sfxTime:sfxEl?sfxEl.currentTime:0,sfxDuration:sfxEl?sfxEl.duration:0}:null};}};
})();
