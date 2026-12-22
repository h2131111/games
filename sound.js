/* 樂遊戲平台共用聲音設定：聲音總開關 + 音樂/音效/語音（各自開關+音量），
   首頁與各遊戲共用同一份 localStorage；切到背景麥克風釋放、所有聲音全停，回前景恢復。
   音樂預設開：新玩家 master/music 預設 true、音量 80%；舊存檔若被存成關閉，
   一次性遷移強制打開（之後玩家自己關閉仍尊重，不再強制）。 */
(function(){
"use strict";
if(window.LeSound)return;
var KEY='leyou-sound-v1';
var MUSIC_DEFAULT_ON_KEY='leyou-sound-music-default-on-v1';
var DEF={master:true,
 music:{on:true,vol:0.8},sfx:{on:true,vol:0.8},voice:{on:true,vol:0.9}};
function clone(o){return JSON.parse(JSON.stringify(o))}
var state=clone(DEF),hasStored=false;
try{var raw=localStorage.getItem(KEY);
 if(raw){var s=JSON.parse(raw);hasStored=true;
  if(s&&typeof s==='object'){if(typeof s.master==='boolean')state.master=s.master;
   ['music','sfx','voice'].forEach(function(c){
    if(s[c]&&typeof s[c]==='object'){
     if(typeof s[c].on==='boolean')state[c].on=s[c].on;
     if(typeof s[c].vol==='number')state[c].vol=Math.min(1,Math.max(0,s[c].vol));}});}}
}catch(e){}
/* 一次性遷移：舊存檔把音樂（或總開關）存成關閉、或音樂音量存成 0 的裝置，
   打開一次讓預設生效；遷移旗標寫入後，玩家再自己關閉就照玩家的意思。 */
try{
 if(!localStorage.getItem(MUSIC_DEFAULT_ON_KEY)){
  state.master=true;
  state.music.on=true;
  if(!(state.music.vol>0))state.music.vol=DEF.music.vol;
  localStorage.setItem(KEY,JSON.stringify(state));hasStored=true;
  localStorage.setItem(MUSIC_DEFAULT_ON_KEY,'1');
 }
}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));hasStored=true}catch(e){}}
function eff(cat){var c=state[cat];if(!c||!state.master||!c.on)return 0;return c.vol}
function emit(){try{document.dispatchEvent(new CustomEvent('le-sound-change',{detail:clone(state)}))}catch(e){}}
function set(patch){
 if(!patch)return clone(state);
 var before=JSON.stringify(state);
 if(typeof patch.master==='boolean')state.master=patch.master;
 ['music','sfx','voice'].forEach(function(c){
  if(patch[c]&&typeof patch[c]==='object'){
   if(typeof patch[c].on==='boolean')state[c].on=patch[c].on;
   if(typeof patch[c].vol==='number')state[c].vol=Math.min(1,Math.max(0,patch[c].vol));}});
 if(JSON.stringify(state)!==before){save();emit();refreshPanel();}
 return clone(state);
}
/* ---- 背景暫停 / 前景續播：標記 data-le-pause 的 <audio> 與各遊戲 WebAudio（監聽事件） ---- */
var pausedAudios=[],bgHidden=false;
function onHidden(){
 if(bgHidden)return;bgHidden=true;
 pausedAudios=[];
 /* 後台所有聲音全停：音樂/結算音效由 music.js 自己管，其餘（朋友語音、角色台詞、音效）
    全部暫停並記下，回前景才續播使用者原本聽著的。 */
 document.querySelectorAll('audio').forEach(function(el){
  if(el.hasAttribute('data-le-music')||el.hasAttribute('data-le-sfx'))return;
  if(!el.paused){try{el.pause();pausedAudios.push(el)}catch(e){}}});
 try{if(window.speechSynthesis&&speechSynthesis.speaking)speechSynthesis.pause();}catch(e){}
 try{document.dispatchEvent(new CustomEvent('le-sound-hidden'))}catch(e){}
}
function onVisible(){
 if(!bgHidden)return;bgHidden=false;
 pausedAudios.forEach(function(el){
  if(!el.isConnected)return;
  try{var p=el.play();if(p&&p.catch)p.catch(function(){})}catch(e){}});
 pausedAudios=[];
 try{if(window.speechSynthesis&&speechSynthesis.paused)speechSynthesis.resume();}catch(e){}
 try{document.dispatchEvent(new CustomEvent('le-sound-visible'))}catch(e){}
}
window.addEventListener('storage',function(e){if(e.key!==KEY||!e.newValue)return;try{var s=JSON.parse(e.newValue);if(s&&typeof s==='object'){state=s;emit();refreshPanel();}}catch(err){}});
document.addEventListener('visibilitychange',function(){
 if(document.hidden)onHidden();else onVisible();});
window.addEventListener('pagehide',function(){onHidden()});
window.addEventListener('pageshow',function(){if(!document.hidden)onVisible()});
/* ---- 設定面板 ---- */
var panel=null;
var CATS=[['music','🎵 音樂'],['sfx','🔔 音效'],['voice','🎙️ 語音']];
function buildPanel(){
 if(panel)return panel;
 var css='#leSoundBack{position:fixed;inset:0;z-index:9995;background:rgba(8,6,14,.62);display:none;align-items:flex-end;justify-content:center}'
 +'#leSoundBack .sheet{background:#221b36;color:#eceaf4;width:min(94vw,430px);border-radius:18px 18px 0 0;padding:18px;margin-bottom:calc(58px + env(safe-area-inset-bottom));box-sizing:border-box;font-family:inherit}'
 +'#leSoundBack h3{margin:0 0 6px;font-size:17px}'
 +'#leSoundBack .note{color:#b7aed6;font-size:12px;margin:0 0 10px}'
 +'#leSoundBack .srow{display:flex;align-items:center;gap:10px;padding:11px 2px;border-top:1px solid rgba(167,139,250,.22)}'
 +'#leSoundBack .srow .lab{flex:0 0 74px;font-size:15px}'
 +'#leSoundBack .srow input[type=range]{flex:1;accent-color:#a78bfa;min-width:0}'
 +'#leSoundBack .srow .pct{flex:0 0 42px;text-align:right;color:#c4b5fd;font-size:13px}'
 +'#leSoundBack .tgl{flex:0 0 auto;border:1px solid rgba(167,139,250,.5);background:rgba(255,255,255,.06);color:#eceaf4;border-radius:999px;padding:6px 14px;font-size:13px;cursor:pointer}'
 +'#leSoundBack .tgl.on{background:#7c3aed;border-color:#a78bfa;color:#fff}'
 +'#leSoundBack .tgl:active{opacity:.6}'
 +'#leSoundBack .close{display:block;width:100%;margin-top:12px;background:rgba(255,255,255,.06);border:1px solid rgba(167,139,250,.3);color:#eceaf4;border-radius:12px;padding:12px;font-size:15px;cursor:pointer}';
 var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 panel=document.createElement('div');panel.id='leSoundBack';
 panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','聲音設定');
 var rows='<div class="srow"><span class="lab">🔊 聲音</span>'
  +'<span style="flex:1;color:#b7aed6;font-size:12px">總開關，統管音樂與音效</span>'
  +'<button class="tgl" data-cat="master" aria-label="聲音總開關"></button></div>';
 CATS.forEach(function(c){
  rows+='<div class="srow"><span class="lab">'+c[1]+'</span>'
   +'<input type="range" min="0" max="100" step="1" data-vol="'+c[0]+'" aria-label="'+c[1]+'音量">'
   +'<span class="pct" data-pct="'+c[0]+'"></span>'
   +'<button class="tgl" data-cat="'+c[0]+'" aria-label="'+c[1]+'開關"></button></div>';});
 panel.innerHTML='<div class="sheet"><h3>🔊 聲音</h3>'
  +'<p class="note">音樂預設開；音樂、音效、語音各自開關與音量，背景音樂音量壓低不蓋人聲；切到背景麥克風與所有聲音全停，回來自動恢復。</p>'
  +rows+'<p class="note" style="margin:12px 0 0">背景音樂：Scott Buckley — Escape Velocity／Vanguard／Ignis（CC-BY 4.0，scottbuckley.com.au）；大廳／房間：Kevin MacLeod — Backbay Lounge（CC-BY 4.0，incompetech.com）；沉鐘戰線第一章：Scott Buckley — Balefire（CC-BY 4.0，scottbuckley.com.au）</p>'
  +'<button class="close">關閉</button></div>';
 document.body.appendChild(panel);
 panel.addEventListener('click',function(e){if(e.target===panel)closePanel()});
 panel.querySelector('.close').onclick=closePanel;
 panel.querySelectorAll('.tgl').forEach(function(b){
  b.onclick=function(){var cat=b.getAttribute('data-cat');
   if(cat==='master')set({master:!state.master});
   else{var p={};p[cat]={on:!state[cat].on};set(p);}};});
 panel.querySelectorAll('input[type=range]').forEach(function(r){
  r.addEventListener('input',function(){var cat=r.getAttribute('data-vol');
   var p={};p[cat]={vol:(+r.value)/100};set(p);});});
 return panel;
}
function refreshPanel(){
 if(!panel||panel.style.display==='none')return;
 panel.querySelectorAll('.tgl').forEach(function(b){
  var cat=b.getAttribute('data-cat');
  var on=cat==='master'?state.master:state[cat].on;
  b.textContent=on?'開':'關';b.classList.toggle('on',on);
  b.setAttribute('aria-checked',on?'true':'false');});
 CATS.forEach(function(c){
  var r=panel.querySelector('input[data-vol="'+c[0]+'"]');
  var pct=panel.querySelector('[data-pct="'+c[0]+'"]');
  if(r&&document.activeElement!==r)r.value=Math.round(state[c[0]].vol*100);
  if(pct)pct.textContent=Math.round(state[c[0]].vol*100)+'%';});
}
function openPanel(){buildPanel();panel.style.display='flex';refreshPanel();}
function closePanel(){if(panel)panel.style.display='none';}
window.LeSound={get:function(){return clone(state)},set:set,eff:eff,
 hasStored:function(){return hasStored},openPanel:openPanel,closePanel:closePanel};
})();
