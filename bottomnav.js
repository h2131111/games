/* 樂遊戲平台底部固定導覽列：首頁/好友/圖鑑/聊天/設定，旁側半透明箭頭可收起（記住狀態）。
   進遊戲後自動隱藏；浮動按鈕（好友/回饋/商店）收進欄內，不再散落擋畫面。 */
(function(){
"use strict";
if(window.__bottomNav)return;window.__bottomNav=1;
var css='#leNav{position:fixed;left:0;right:0;bottom:0;z-index:9990;display:flex;background:rgba(90,64,40,.97);border-top:1px solid rgba(232,195,122,.35);padding-bottom:env(safe-area-inset-bottom);backdrop-filter:blur(8px);transition:transform .25s ease;font-family:inherit}'
+'#leNav.hide{transform:translateY(110%)}'
+'#leNav button{flex:1;background:none;border:none;color:#e8dcc0;font-size:12px;padding:8px 0 7px;cursor:pointer;-webkit-tap-highlight-color:transparent;position:relative}'
+'#leNav button:active{opacity:.55}'
+'#leNav .ic{display:block;font-size:21px;line-height:1.15}'
+'#leNav .ic svg{width:28px;height:28px;display:block;margin:0 auto}'
+'#leNavBadge{position:absolute;top:4px;right:calc(50% - 22px);min-width:17px;height:17px;border-radius:999px;background:#e11d48;color:#fff;font-size:11px;line-height:17px;padding:0 4px;display:none}'
+'#leNavArrow{position:fixed;right:0;bottom:calc(64px + env(safe-area-inset-bottom));z-index:9991;width:26px;height:34px;border:1px solid rgba(232,195,122,.4);border-right:none;border-radius:12px 0 0 12px;background:rgba(90,64,40,.92);color:#f3d894;font-size:15px;cursor:pointer;opacity:.95;-webkit-tap-highlight-color:transparent;transition:bottom .25s ease}'
+'#leNavArrow:active{opacity:.4}'
+'body.leNavCollapsed #leNavArrow{bottom:calc(10px + env(safe-area-inset-bottom))}'
+'body.leNavOn{padding-bottom:calc(62px + env(safe-area-inset-bottom))}'
+'body.leNavOn #frBtn,body.leNavOn #fbBtn,body.leNavOn #shopBtn,body.leNavOn #chatFab,body.leNavCollapsed #frBtn,body.leNavCollapsed #fbBtn,body.leNavCollapsed #shopBtn,body.leNavCollapsed #chatFab{display:none!important}' /* 2026-12-28 箭頭收起時右邊浮動鈕也全藏，不重現 */
+'body.leInGame #frBtn{display:none!important}'
+'#leNavSheet{position:fixed;inset:0;z-index:9993;background:rgba(8,6,14,.6);display:none;align-items:flex-end;justify-content:center}'
+'#leNavSheet .sheet{background:#241a10;color:#fdf6e3;width:min(94vw,430px);border-radius:18px 18px 0 0;padding:18px;margin-bottom:calc(58px + env(safe-area-inset-bottom));box-sizing:border-box;max-height:calc(100dvh - 76px - env(safe-area-inset-bottom));overflow-y:auto;scrollbar-width:none}'
+'#leNavSheet h3{margin:0 0 12px;font-size:17px}'
+'#leNavSheet .row{display:block;width:100%;text-align:left;background:rgba(255,255,255,.06);border:1px solid rgba(168,127,63,.45);color:#fdf6e3;border-radius:12px;padding:13px 14px;margin:8px 0;font-size:15px;cursor:pointer}'
+'#leNavSheet .row:active{opacity:.55}'
+'#leNav.leNavRoom{background:rgba(22,20,28,.88)}#leNav.leNavRoom button{padding:5px 0 4px}#leNav.leNavRoom .ic{font-size:17px}'
+'body.leInRoom #frBtn{display:none!important}'
/* 房間殼 #roomFrameWrap z-index:9996 蓋住導覽列：房間開啟時導覽列浮到殼上層，房間畫面縮出底欄高度不被擋 */
+'body.leRoomShellOpen #leNav{z-index:10001}body.leRoomShellOpen #leNavArrow{z-index:10002}body.leRoomShellOpen #leNavSheet{z-index:10003}'
+'body.leRoomShellOpen .frModal,body.leRoomShellOpen #dmPanel,body.leRoomShellOpen #leSoundBack,body.leRoomShellOpen .modal{z-index:10003!important}'
+'body.leRoomShellOpen.leNavOn #roomFrameWrap{bottom:calc(62px + env(safe-area-inset-bottom))}body.leRoomShellOpen.leNavCollapsed #roomFrameWrap{bottom:0}body.leRoomShellOpen #leFsBtn{display:none!important}'
/*landscape-fix*/+'@media (orientation:landscape) and (max-height:540px){#leNav button{padding:4px 0 3px;font-size:11px}#leNav .ic{display:inline;font-size:15px;margin-right:5px}#leNav .ic svg{display:inline-block;width:20px;height:20px;vertical-align:-5px;margin:0}body.leNavOn{padding-bottom:calc(34px + env(safe-area-inset-bottom))}#leNavArrow{bottom:calc(40px + env(safe-area-inset-bottom))}body.leRoomShellOpen.leNavOn #roomFrameWrap{bottom:calc(34px + env(safe-area-inset-bottom))}}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var nav=document.createElement('nav');nav.id='leNav';nav.setAttribute('aria-label','底部導覽');
/* 素色線條圖標統一：同色 #eec987、同線寬，不用彩色 emoji（2026-12-17 使用者：太繽紛不能接受） */
function leIc(p){return '<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="#eec987" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg></span>'}
nav.innerHTML='<button id="leNavHome" aria-label="首頁">'+leIc('<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>')+'首頁</button>'
+'<button id="leNavFriends" aria-label="好友">'+leIc('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.1 2.7-4.7 5.5-4.7S13.9 15.9 14.5 19"/><circle cx="16.8" cy="9" r="2.6"/><path d="M16.2 14.5c2.3.2 3.8 1.7 4.3 4.5"/>')+'好友<span id="leNavBadge"></span></button>'
+'<button id="leNavDex" aria-label="圖鑑">'+leIc('<path d="M5 4h13a1 1 0 0 1 1 1v15H6a2 2 0 0 1-2-2z"/><path d="M4 18a2 2 0 0 1 2-2h13"/>')+'圖鑑</button>'
+'<button id="leNavChat" aria-label="聊天">'+leIc('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>')+'聊天</button>'
+'<button id="leNavSettings" aria-label="設定">'+leIc('<path d="M10.2 3h3.6l.7 3.2 3-1.2 2.5 2.5-1.2 3 3.2.7v3.6l-3.2.7 1.2 3-2.5 2.5-3-1.2-.7 3.2h-3.6l-.7-3.2-3 1.2L3.9 18l1.2-3-3.2-.7v-3.6l3.2-.7-1.2-3L6.4 5l3 1.2z"/><circle cx="12" cy="12" r="3"/>')+'設定</button>';
var arrow=document.createElement('button');arrow.id='leNavArrow';arrow.setAttribute('aria-label','收起或展開底部欄');
var sheet=document.createElement('div');sheet.id='leNavSheet';
function collapsed(){try{return localStorage.getItem('leyou-nav-collapsed')==='1'}catch(e){return false}}
function setCollapsed(v){try{localStorage.setItem('leyou-nav-collapsed',v?'1':'0')}catch(e){}
 document.body.classList.toggle('leNavCollapsed',v);arrow.textContent=v?'▲':'▼';apply();}
var tempExpand=false;
function autoCollapse(){try{if(window.__leNavAutoCollapse&&window.__leNavAutoCollapse())return true;var fw=document.getElementById('frameWrap');return !!(fw&&fw.style.display==='block')}catch(e){return false}} /* online27-43 房間頁進遊戲底欄自動收起，不蓋遊戲底部56px；箭頭可展開 */
function roomShellOpen(){var w=document.getElementById('roomFrameWrap');return !!(w&&w.classList.contains('open'))}
function shellGame(){ /* 房間殼裡已進遊戲：維持遊戲中自動收起 */
 if(!roomShellOpen())return false;
 try{var f=document.getElementById('roomFrame'),d=f&&f.contentDocument,fw=d&&d.getElementById('frameWrap');
  return !!(fw&&fw.style.display==='block')}catch(e){return false}}
function isLobbyOrRoomPage(){return /(^|\/)(index\.html|room-test\.html)?$/.test(location.pathname)}
arrow.onclick=function(){if(autoCollapse()||shellGame()){tempExpand=!tempExpand;apply();}else setCollapsed(!collapsed())};
function visible(el){return el&&el.getClientRects().length>0&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden'}
var ROOM_IDS=['scrRoom','scrLobby','scrGame','scrEnd','screen-lobby','screen-game','scr-lobby','frameWrap','hintBtn','btnBackRoom','leaveRoomBtn','rlRoom'];
function inRoom(){ /* 已進房間或遊戲中：底欄只能開覆蓋面板，不可跳走 */
 if(window.__leInRoom===true||roomShellOpen())return true;
 for(var i=0;i<ROOM_IDS.length;i++){if(visible(document.getElementById(ROOM_IDS[i])))return true}
 return false;}
function inGame(){return inRoom()}
window.LeNavGuard={inRoom:inRoom,
 confirmLeave:function(msg){return !inRoom()||confirm(msg||'你還在房間裡，離開會斷掉語音。確定要離開房間嗎？')}};
var fsBtn=null;
function findFs(){var byId=document.getElementById('leFsBtn');if(byId)return byId;if(fsBtn)return fsBtn;var bs=document.querySelectorAll('button');
 for(var i=0;i<bs.length;i++){if(/⤢ 全螢幕|⤡ 退出/.test(bs[i].textContent)){fsBtn=bs[i];break}}return fsBtn}
var prevRoomShell=false;
function apply(){
 var rso=roomShellOpen();
 if(rso&&!prevRoomShell){try{localStorage.setItem('leyou-nav-collapsed','0')}catch(e){}} /* 進房間預設顯示導覽列，不被舊收起狀態藏掉 */
 prevRoomShell=rso;
 document.body.classList.toggle('leRoomShellOpen',rso);
 var ig=inRoom(),framed=window.parent!==window;
 var auto=autoCollapse()||shellGame();if(!auto)tempExpand=false;
 var effCollapsed=auto?!tempExpand:collapsed();
 document.body.classList.toggle('leNavCollapsed',effCollapsed);arrow.textContent=effCollapsed?'\u25B2':'\u25BC';
 var show=!framed&&!effCollapsed;
 nav.classList.toggle('hide',!show);
 nav.classList.toggle('leNavRoom',ig);
 if(!/room-test\.html$/.test(location.pathname))document.body.classList.toggle('leInGame',ig); /*2026-12-29 房間頁 leInGame=已進遊戲由房間自己管;底欄誤切會藏#mainWrap造成700ms閃爍*/
 document.body.classList.toggle('leInRoom',ig);
 window.__leProtectedRoom=ig;
 arrow.style.display=framed?'none':'block';
 document.body.classList.toggle('leNavOn',show);
 var f=findFs();if(f)f.style.display=show?'none':'';
 var badge=document.getElementById('frBadge'),mine=document.getElementById('leNavBadge');
 if(badge&&mine){var t=(badge.textContent||'').trim();
  mine.textContent=t;mine.style.display=(t&&badge.style.display!=='none')?'block':'none';}
}
function clickId(id){var el=document.getElementById(id);if(el){el.click();return true}return false}
function clickVisible(id){var el=document.getElementById(id);if(el&&visible(el)&&!el.classList.contains('hidden')){el.click();return true}return false}
function openSheet(title,rows){
 sheet.innerHTML='<div class="sheet" style="position:relative"><button aria-label="關閉" onclick="this.closest(\'#leNavSheet\').style.display=\'none\'" style="position:absolute;top:6px;right:6px;z-index:5;width:40px;height:40px;border-radius:0;border:none;background:transparent;box-shadow:none;color:#eadfc6;font-size:18px;cursor:pointer;line-height:1">✕</button><h3>'+title+'</h3>'+rows.map(function(r,i){
  return '<button class="row" data-i="'+i+'">'+r[0]+'</button>'}).join('')
  +'<button class="row" data-i="-1">關閉</button></div>';
 sheet.style.display='flex';
 sheet.querySelectorAll('.row').forEach(function(b){b.onclick=function(){
  sheet.style.display='none';var i=+b.getAttribute('data-i');if(i>=0&&rows[i][1])rows[i][1]();}});
 sheet.onclick=function(e){if(e.target===sheet)sheet.style.display='none'};
}
document.getElementById&&0;
function init(){
 document.body.appendChild(nav);document.body.appendChild(arrow);document.body.appendChild(sheet);
 document.getElementById('leNavHome').onclick=function(){
  if(inRoom()){openSheet('你還在房間裡',[['↩ 留在房間（語音不斷）',null],
   ['🏠 離開房間，回平台首頁',function(){location.href='index.html'}]]);return;}
  if(/index\.html$|\/games\/?$/.test(location.pathname))window.scrollTo({top:0,behavior:'smooth'});
  else location.href='index.html';};
 document.getElementById('leNavFriends').onclick=function(){ /* 覆蓋面板，關閉回房間 */
  if(!clickId('frBtn'))openSheet('好友',[['好友功能載入中，稍等一下再點',null]]);};
 document.getElementById('leNavDex').onclick=function(){ /* 圖鑑跟首頁好友同一區，底部按 */
  if(typeof window.showDex==='function'){window.showDex();return;}
  if(inRoom()){openSheet('你還在房間裡',[['↩ 留在房間（語音不斷）',null],
   ['📖 離開房間，看雙星之契圖鑑',function(){location.href='tag-team-4p.html?dex=1'}]]);return;}
  location.href='tag-team-4p.html?dex=1';};
 document.getElementById('leNavChat').onclick=function(){
  try{var rf=document.getElementById('roomFrame');if(rf&&rf.contentWindow&&typeof rf.contentWindow.openChatHistory==='function'&&document.body.classList.contains('leRoomShellOpen')){rf.contentWindow.openChatHistory();return;}}catch(e){}
  if(clickVisible('chatBar'))return; /* 房間聊天覆蓋面板 */
  if(window.LePrivateChat){LePrivateChat.open();return;} /* 私聊面板（全部/房間/私聊/系統） */
  if(clickVisible('fbBtn')||clickVisible('chatFab')||clickVisible('chatBtn'))return;
  openSheet('聊天',inRoom()?[['💬 房間聊天在房間畫面下方',null],['👥 打開好友',function(){clickId('frBtn')}]]
   :[['進房後就能跟朋友聊天',null],['👥 打開好友，邀朋友進房',function(){clickId('frBtn')}]]);};
 document.getElementById('leNavSettings').onclick=function(){
  /* 底欄設定一律開共用設定表；遊戲內自己的設定入口（如異界 btnSettings）保留，由遊戲畫面進入 */
  var fsOn=window.LeFullscreen?LeFullscreen.isOn():(document.fullscreenElement||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches));
  var rows=[[fsOn?'⤡ 退出全螢幕（恢復網址列）':'⤢ 全螢幕',function(){
   if(window.LeFullscreen){LeFullscreen.toggle()}
   else{var f=findFs();if(f){f.style.display='';f.click()}}
   setTimeout(apply,300)}]];
  if(document.getElementById('shopBtn'))rows.push(['🛒 樂幣商店',function(){clickId('shopBtn')}]);
  else if(!inRoom())rows.push(['🛒 樂幣商店',function(){location.href='index.html#shop'}]); /* 商店本體在大廳，導回自動開 */
  rows.push(['🔊 聲音',function(){if(window.LeSound)LeSound.openPanel();}]);
  rows.push(['💬 客服（LINE）',function(){
   var pid='';try{var lp=JSON.parse(localStorage.getItem('leyou-profile')||'{}');pid=String(lp.id||lp.uid||'').slice(0,8)}catch(e){}
   var msg='您好，我在樂遊戲平台遇到問題：'+(pid?'（平台ID：'+pid+'）':'（尚未登入）');
   location.href='https://line.me/R/oaMessage/%40193tfhuc/?'+encodeURIComponent(msg);}]);
  var nst=window.LeNotify?LeNotify.status():null;
  var nlabel=!nst?'🔔 通知與桌面紅點（載入中）'
   :nst.permission==='granted'?'🔔 通知已開啟'+(nst.badge?(nst.standalone?'・桌面紅點支援':'・加入桌面後顯示紅點'):'・此裝置不支援紅點')
   :nst.permission==='denied'?'🔔 通知被封鎖（到瀏覽器設定允許）'
   :'🔔 開啟通知與桌面紅點';
  rows.push([nlabel,function(){
   if(window.LeNotify)LeNotify.request().then(function(st){
    openSheet('通知與桌面紅點',[[
     st.permission==='granted'?'通知已開啟，有私聊/客服訊息會跳通知。桌面圖標紅點'+(st.badge?(st.standalone?'會顯示未讀數。':'要先把平台加入桌面（安裝）才會顯示。'):'這台裝置不支援。')
     :st.permission==='denied'?'通知被封鎖了，要到瀏覽器網站設定重新允許。'
     :'還沒開啟通知。',null]]);});
  }]);
  if(inRoom())rows.push(['↩ 還在房間裡，關閉回房間（語音不斷）',null]);
  else rows.push(['🏠 回平台首頁',function(){location.href='index.html'}]);
  openSheet('設定',rows);};
 if(location.hash==='#shop'&&document.getElementById('shopBtn'))setTimeout(function(){clickId('shopBtn');try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}},400);
 setCollapsed(isLobbyOrRoomPage()?false:collapsed()); /* 大廳/房間預設顯示，不被舊收起記憶藏掉；遊戲頁維持既有規則 */
 setInterval(apply,700);apply();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
