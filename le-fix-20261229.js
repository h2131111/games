/* 樂遊戲平台補齊模組 2026-12-29：遠岸/鐘樓/異界/沉鐘共用
   一屏、圖鑑入口、觀戰唯讀、斷線提示、久候提醒。
   不改各款本體邏輯；觀戰只擋本機操作，未揭曉秘密仍由各款 snapshot 保密。 */
(function(){
"use strict";
if(window.__leFix20261229)return;window.__leFix20261229=1;
var q=new URLSearchParams(location.search);
var spectate=q.get("spectate")==="1"||q.get("watch")==="1";
var st=document.createElement("style");
st.textContent=
"html,body{max-width:100vw;overflow-x:clip!important}"+
"img,video,canvas,svg{max-width:100%}"+
".modal,.tutbox,.tut-card,[role=dialog]{max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch}"+
"@media (max-width:640px){body{font-size:15px}button{min-height:40px}}"+
"#leFixDex{position:fixed;left:10px;bottom:calc(72px + env(safe-area-inset-bottom));z-index:9988;"+
"background:rgba(43,32,20,.92);color:#f3d894;border:1px solid rgba(232,195,122,.55);border-radius:999px;"+
"padding:7px 13px;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4)}"+
"#leFixBar{position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9995;"+
"background:rgba(20,16,12,.94);color:#ffe9bb;border:1px solid rgba(232,195,122,.6);border-radius:999px;"+
"padding:8px 16px;font-size:13.5px;font-weight:700;max-width:92vw;text-align:center;display:none;box-shadow:0 8px 24px rgba(0,0,0,.45)}"+
"body.le-spectate button:not(#leFixDex),body.le-spectate input,body.le-spectate textarea,body.le-spectate select{pointer-events:none!important;opacity:.75}"+
"body.le-spectate a{pointer-events:auto}";
(document.head||document.documentElement).appendChild(st);
function bar(msg,ms){
 var b=document.getElementById("leFixBar");
 if(!b){b=document.createElement("div");b.id="leFixBar";b.setAttribute("role","status");document.body.appendChild(b);}
 b.textContent=msg;b.style.display="block";
 clearTimeout(bar._t);
 if(ms!==0)bar._t=setTimeout(function(){b.style.display="none";},ms||4200);
}
function ready(fn){if(document.body)fn();else document.addEventListener("DOMContentLoaded",fn);}
ready(function(){
 /* 圖鑑入口：新分頁開啟，不中斷房間/語音/對局 */
 var dex=document.createElement("button");
 dex.id="leFixDex";dex.type="button";dex.textContent="📖 圖鑑";
 dex.title="平台圖鑑（新分頁開啟，不中斷這局）";
 dex.onclick=function(){window.open("tag-team-4p.html?dex=1","_blank","noopener");};
 document.body.appendChild(dex);
 if(spectate){
  document.body.classList.add("le-spectate");
  bar("👀 觀戰中（唯讀）：你看得到公開戰況，看不到未揭曉的秘密牌/答案，也不能操作。",0);
  document.addEventListener("click",function(e){
   var t=e.target.closest?e.target.closest("button,input,textarea,select,a"):null;
   if(!t)return;
   var txt=(t.textContent||"")+(t.id||"");
   if(t.id==="leFixDex"||/規則|教學|圖鑑|音量|聲音|回大廳|首頁/.test(txt))return;
   e.preventDefault();e.stopPropagation();
  },true);
 }
 /* 斷線/恢復提示（各款自己的重連/接手照舊跑） */
 window.addEventListener("offline",function(){bar("📴 網路斷了：先別關頁面，恢復後會自動重連；逾時由 AI/隊友接手。",0);});
 window.addEventListener("online",function(){bar("✅ 網路恢復，正在重連回原座…");});
 /* 久候提醒：3 分鐘沒操作才輕提醒，不扣任何東西 */
 var lastAct=Date.now(),lastNudge=0;
 ["pointerdown","keydown","touchstart"].forEach(function(ev){
  document.addEventListener(ev,function(){lastAct=Date.now();},{passive:true});
 });
 setInterval(function(){
  if(spectate||document.hidden)return;
  var now=Date.now();
  if(now-lastAct>180000&&now-lastNudge>300000){
   lastNudge=now;
   bar("⏳ 等你喔：想好就動一步，隊友在等；卡住可開規則書/教學看。",6000);
  }
 },30000);
});
window.LeFix={spectate:spectate,bar:bar};
})();
