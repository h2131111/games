/* 樂遊戲平台私聊：聊天面板「私聊」分頁＋好友列表點選私聊。
   資料表 public.private_messages（見 private-chat-setup.sql，未開通時顯示準備中）。
   即時：Supabase Realtime postgres_changes（SQL 有加 publication）＋ 3 秒輪詢備援。
   未讀：底欄聊天紅點＋私聊分頁紅點＋好友列未讀數。 */
(function(){
'use strict';
if(window.LePrivateChat)return;
var SB_URL='https://ymrephnutyrljqnpuutr.supabase.co';
var SB_KEY='sb_publishable_5BczBPF0DKF0OEUzUcg5fA_AjlmMA_Q';
var TEST=/[?&]dmtest=1/.test(location.search);
var sb=null,me=null,friends=[],unread={},cur=null,msgs=[],setupNeeded=false,pollT=null,chan=null,lastId=0;
var ADMIN_NAME='h2131111',ADMIN_PREFIX='24174eae',adminProfile=null,extraProfiles={},seenUnread={},unreadSeeded=false;
function isAdminId(id){return !!id&&String(id).toLowerCase().indexOf(ADMIN_PREFIX)===0}
function isMeAdmin(){return !!me&&(isAdminId(me.id)||(adminProfile&&adminProfile.id===me.id))}
function profileOf(id){if(adminProfile&&adminProfile.id===id)return adminProfile;
 return friends.filter(function(f){return f.id===id})[0]||extraProfiles[id]||null}
function nameOf(id){var p=profileOf(id);if(isAdminId(id))return '客服';return (p&&p.display_name)||'朋友'}
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function isMissing(err){return err&&(/PGRST205|42P01|42703|does not exist|Could not find/.test((err.code||'')+' '+(err.message||'')))}
function totalUnread(){var n=0;for(var k in unread)n+=unread[k];return n}


/* ---------- 桌面紅點（Badging API）＋通知 ----------
   誠實限制：setAppBadge 只在「已安裝到桌面」的 PWA、且瀏覽器支援時有效
   （Chrome 桌面/Android 已安裝版多半支援，iOS 需 16.4+ 已安裝；一般分頁無效）。
   通知：頁面開著（含切到背景）時新私聊會跳系統通知；頁面完全關閉要靠
   Web Push 推播伺服器，目前沒有，所以關閉後不會跳（sw.js 已備 push 接收）。 */
var swReg=null;
function badgeSupported(){return 'setAppBadge' in navigator}
function notifSupported(){return 'Notification' in window}
function standalone(){return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}
function setBadge(n){
 try{
  if(n>0){if(badgeSupported())navigator.setAppBadge(n).catch(function(){});}
  else if('clearAppBadge' in navigator)navigator.clearAppBadge().catch(function(){});
 }catch(e){}
 try{if(!window.__leOrigTitle)window.__leOrigTitle=document.title.replace(/^\(\d+\)\s*/,'');
  document.title=n>0?'('+n+') '+window.__leOrigTitle:window.__leOrigTitle}catch(e){}
}
function registerSW(){
 if(!('serviceWorker' in navigator))return Promise.resolve(null);
 if(location.protocol!=='https:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1')return Promise.resolve(null);
 return navigator.serviceWorker.register('sw.js').then(function(r){swReg=r;return r}).catch(function(){return null});
}
function notify(title,body){
 if(!notifSupported()||Notification.permission!=='granted')return;
 var opts={body:body,icon:'icon-v4.svg',badge:'icon-v4.svg',tag:'le-dm',renotify:true,data:{url:'./'}};
 if(swReg&&swReg.showNotification){swReg.showNotification(title,opts).catch(function(){try{new Notification(title,opts)}catch(e){}})}
 else{try{var n=new Notification(title,opts);n.onclick=function(){window.focus();open();n.close()}}catch(e){}}
}
function notifyStatus(){
 return {badge:badgeSupported(),notification:notifSupported(),
  permission:notifSupported()?Notification.permission:'unsupported',
  standalone:standalone(),sw:!!swReg};
}
function requestNotify(){
 return registerSW().then(function(){
  if(!notifSupported())return notifyStatus();
  if(Notification.permission==='granted'){notify('樂遊戲平台','通知已開啟，有私聊會通知你');return notifyStatus()}
  return Notification.requestPermission().then(function(){
   if(Notification.permission==='granted')notify('樂遊戲平台','通知已開啟，有私聊會通知你');
   setBadge(totalUnread());
   return notifyStatus();
  }).catch(function(){return notifyStatus()});
 });
}
if('serviceWorker' in navigator){
 navigator.serviceWorker.addEventListener('message',function(e){
  if(e.data&&e.data.type==='le-open-dm')open();
 });
}

/* ---------- UI ---------- */
var css=document.createElement('style');
css.textContent=
'#dmPanel{position:fixed;inset:0;z-index:9994;background:rgba(0,0,0,.55);backdrop-filter:blur(3px);display:none;font-family:inherit}'
+'#dmPanel.open{display:block}'
+'.dmSheet{position:absolute;left:0;top:0;height:100dvh;width:min(88vw,420px);background:linear-gradient(180deg,#0b0b0e,#000);border-right:1px solid rgba(255,255,255,.18);box-shadow:18px 0 44px rgba(0,0,0,.65);display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 14px calc(76px + env(safe-area-inset-bottom));box-sizing:border-box;color:#fff;animation:dmSlide .25s ease}'
+'@keyframes dmSlide{from{transform:translateX(-40px);opacity:0}}'
+'.dmTabs{display:flex;gap:4px;border-bottom:1px solid rgba(255,255,255,.16);margin-bottom:10px}'
+'.dmTabs button{flex:1;background:none;border:0;border-bottom:3px solid transparent;color:#b8b3c7;font-size:15px;font-weight:800;padding:11px 0;cursor:pointer;position:relative}'
+'#dmPanel#dmPanel#dmPanel .dmTabs button{background:transparent!important;background-image:none!important;border-radius:0!important;box-shadow:none!important}'
+'.dmTabs button.on{color:#f0d49a!important;border-bottom:3px solid #c9a45c!important;background:transparent!important;box-shadow:none!important}'
+'.dmTabs .dmX{flex:0 0 40px;font-size:18px;background:transparent;border:0;border-radius:0;box-shadow:none;color:#eadfc6;cursor:pointer}.dmTabs .dmX:active{opacity:.55}'
+'.dmBadge{position:absolute;top:4px;right:calc(50% - 26px);min-width:17px;height:17px;border-radius:999px;background:#e11d48;color:#fff;font-size:11px;line-height:17px;padding:0 4px;display:none}'
+'#dmBody{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none}'
+'#dmBody::-webkit-scrollbar{display:none}'
+'.dmFriend{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:11px 12px;margin:8px 0;color:#fff;cursor:pointer;box-sizing:border-box}'
+'.dmFriend:active{opacity:.6}'
+'.dmAva{flex:none;width:42px;height:42px;border-radius:12px;background:#241a10;border:1px solid #a87f3f;display:flex;align-items:center;justify-content:center;font-size:20px;position:relative;overflow:hidden}'
+'.dmAva img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}'
+'.dmDot{position:absolute;right:2px;bottom:2px;width:10px;height:10px;border-radius:50%;border:2px solid #111;background:#9ca3af;z-index:2}'
+'.dmDot.on{background:#38bdf8}'
+'.dmName{font-weight:800;font-size:15px}.dmMeta{color:#b8b3c7;font-size:12.5px;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'.dmUnread{flex:none;min-width:20px;height:20px;border-radius:999px;background:#e11d48;color:#fff;font-size:11.5px;font-weight:900;display:flex;align-items:center;justify-content:center;padding:0 6px}'
+'.dmEmpty{color:#cfc9e8;text-align:center;padding:26px 10px;font-size:14px;line-height:1.7}'
+'.dmHead{display:flex;align-items:center;gap:10px;padding:2px 0 10px;border-bottom:1px solid rgba(255,255,255,.16);margin-bottom:8px}'
+'.dmBack{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:10px;padding:7px 12px;font-size:14px;font-weight:800;cursor:pointer}'
+'.dmMsg{display:flex;margin:10px 0}.dmMsg.me{justify-content:flex-end}.dmMsg>div{max-width:78%}'
+'.dmBub{display:inline-block;background:#26232e!important;border:1px solid rgba(255,255,255,.14);color:#fff;border-radius:4px 14px 14px 14px;padding:8px 12px;font-size:15px;line-height:1.45;word-break:break-word;box-shadow:none}'
+'.dmMsg.me .dmBub{background:#3a2a16!important;border-color:rgba(201,164,92,.55);border-radius:14px 4px 14px 14px}'
+'.dmTime{font-size:11px;color:#9d97ad;margin:2px 4px 0}'
+'.dmRow{display:none;gap:8px;padding-top:10px}'
+'.dmRow.on{display:flex}'
+'.dmRow input{flex:1;min-width:0;padding:11px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:#1c1a22!important;color:#fff;font-size:15px;outline:none}'
+'.dmRow input::placeholder{color:#9d97ad}'
+'.dmRow button{padding:11px 18px;border-radius:12px;border:1px solid #c9a45c;background:#2e2113;color:#f0d49a;font-weight:900;font-size:15px;cursor:pointer}'
+'#leNavChatBadge{position:absolute;top:4px;right:calc(50% - 22px);min-width:17px;height:17px;border-radius:999px;background:#e11d48;color:#fff;font-size:11px;line-height:17px;padding:0 4px;display:none}'
+'@media (orientation:landscape) and (max-height:540px){.dmSheet{padding-bottom:calc(48px + env(safe-area-inset-bottom))}.dmTabs button{padding:7px 0}}';
document.head.appendChild(css);
var panel=document.createElement('div');panel.id='dmPanel';
panel.innerHTML='<div class="dmSheet"><div class="dmTabs">'
 +'<button data-dmtab="all">全部</button><button data-dmtab="room">房間</button>'
 +'<button data-dmtab="dm" class="on">私聊<span class="dmBadge" id="dmTabBadge"></span></button>'
 +'<button data-dmtab="sys">系統</button><button class="dmX" id="dmClose" title="關閉">✕</button></div>'
 +'<div id="dmBody"></div>'
 +'<div class="dmRow" id="dmRow"><input id="dmIn" maxlength="200" placeholder="私聊訊息…"><button id="dmSend">送出</button></div></div>';
document.body.appendChild(panel);
panel.addEventListener('click',function(e){if(e.target===panel)close()});
$('dmClose').onclick=close;
Array.prototype.forEach.call(panel.querySelectorAll('[data-dmtab]'),function(b){
 b.onclick=function(){
  if(b.dataset.dmtab==='dm')return;
  close();
  var bar=$('chatBar'); /* 房間頁：切回房間聊天面板對應分頁 */
  if(bar){bar.click();
   var t=document.querySelector('#chatTabs button[data-tab="'+b.dataset.dmtab+'"]');
   if(t)t.click();}
 };});
function open(fid){panel.classList.add('open');cur=null;renderList();
 if(fid)openChat(fid);else refresh();}
function close(){panel.classList.remove('open');cur=null;stopPoll()}
function paintBadges(){
 var n=totalUnread();
 var tb=$('dmTabBadge');if(tb){tb.textContent=n;tb.style.display=n?'block':'none'}
 var rt=$('dmRoomTabBadge');if(rt){rt.textContent=n;rt.style.display=n?'inline-block':'none'}
 var nav=$('leNavChat');
 if(nav&&!$('leNavChatBadge')){var s=document.createElement('span');s.id='leNavChatBadge';nav.appendChild(s)}
 var nb=$('leNavChatBadge');if(nb){nb.textContent=n;nb.style.display=n?'block':'none'}
 setBadge(n);
}
/* 房間聊天面板注入「私聊」分頁 */
function injectRoomTab(){
 var tabs=$('chatTabs');if(!tabs||$('dmRoomTab'))return;
 var b=document.createElement('button');b.id='dmRoomTab';b.type='button';
 b.innerHTML='私聊<span id="dmRoomTabBadge" style="display:none;min-width:17px;height:17px;border-radius:999px;background:#e11d48;color:#fff;font-size:11px;line-height:17px;padding:0 4px;margin-left:4px;vertical-align:2px"></span>';
 b.onclick=function(){var p=$('chatPanel');if(p)p.classList.remove('open');open()};
 var sysBtn=tabs.querySelector('button[data-tab="sys"]');
 if(sysBtn)tabs.insertBefore(b,sysBtn);else tabs.appendChild(b);
 paintBadges();
}
setInterval(function(){injectRoomTab();injectSettingsSupport();paintBadges()},900);
/* 異界冒險團自己的設定面板：注入客服＋通知列（其他頁走底欄設定） */
function injectSettingsSupport(){
 var back=$('settingsBack');if(!back||$('dmSettingsSupport'))return;
 var modal=back.querySelector('.modal');if(!modal)return;
 var sec=document.createElement('div');sec.className='set-sec';sec.id='dmSettingsSupport';
 sec.innerHTML='<h3>💬 客服與通知</h3>'
  +'<div class="set-row"><div><div class="lab">客服（LINE）</div><div class="desc">有問題用 LINE 聯絡客服，通知走 LINE。</div></div>'
  +'<button class="iconbtn" id="dmSupportBtn">LINE 客服</button></div>'
  +'<div class="set-row"><div><div class="lab">通知與桌面紅點</div><div class="desc" id="dmNotifyDesc"></div></div>'
  +'<button class="iconbtn" id="dmNotifyBtn">開啟通知</button></div>';
 modal.appendChild(sec);
 $('dmNotifyDesc').textContent=notifyDesc();
 $('dmSupportBtn').onclick=function(){var pid='';try{var lp=JSON.parse(localStorage.getItem('leyou-profile')||'{}');pid=String(lp.id||lp.uid||'').slice(0,8)}catch(e){}
  location.href='https://line.me/R/oaMessage/%40193tfhuc/?'+encodeURIComponent('您好，我在樂遊戲平台遇到問題：'+(pid?'（平台ID：'+pid+'）':'（尚未登入）'));};
 $('dmNotifyBtn').onclick=function(){requestNotify().then(function(){$('dmNotifyDesc').textContent=notifyDesc()})};
}
function notifyDesc(){
 var st=notifyStatus();
 if(!st.notification)return '這台裝置不支援通知。';
 if(st.permission==='granted')return '通知已開啟；桌面圖標紅點'+(st.badge?(st.standalone?'已支援，未讀數會顯示在圖標上。':'需先把平台加入桌面（安裝）才會顯示。'):'這台裝置不支援。');
 if(st.permission==='denied')return '通知被封鎖了，要到瀏覽器網站設定重新允許。';
 return '開啟後，有私聊/客服訊息會跳通知；加入桌面後圖標會顯示未讀紅點。';
}

/* ---------- Supabase ---------- */
function loadSb(){
 return new Promise(function(res){
  if(sb)return res(sb);
  function make(){try{sb=window.__leyouSb||(window.__leyouSb=window.supabase.createClient(SB_URL,SB_KEY))}catch(e){sb=null}res(sb)}
  if(window.supabase&&window.supabase.createClient)return make();
  var sc=document.createElement('script');
  sc.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';sc.async=true;
  var done=false,to=setTimeout(function(){if(!done){done=true;res(null)}},10000);
  sc.onload=function(){clearTimeout(to);if(!done){done=true;make()}};
  sc.onerror=function(){clearTimeout(to);if(!done){done=true;res(null)}};
  document.head.appendChild(sc);
 });
}
async function init(){
 registerSW();
 if(TEST){seedTest();paintBadges();return}
 var c=await loadSb();if(!c)return;
 try{var s=await sb.auth.getSession();
  if(s.data.session)await onSession(s.data.session.user);
  /* 剛登入（不重整）也要生效：監聽登入/登出變化 */
  if(sb.auth&&sb.auth.onAuthStateChange)sb.auth.onAuthStateChange(function(ev,session){
   onSession(session?session.user:null)});
 }catch(e){}
}
var unreadTimer=null;
async function onSession(user){
 if(user&&me&&user.id===me.id)return;
 me=user||null;
 if(chan){try{sb.removeChannel(chan)}catch(e){}chan=null}
 if(unreadTimer){clearInterval(unreadTimer);unreadTimer=null}
 unread={};seenUnread={};unreadSeeded=false;cur=null;msgs=[];friends=[];
 if(me){await refreshUnread();subscribe();unreadTimer=setInterval(refreshUnread,8000);
  if(panel.classList.contains('open'))refresh()}
 paintBadges();
}
function subscribe(){
 try{
  chan=sb.channel('dm-'+me.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'private_messages',filter:'to_id=eq.'+me.id},
    function(p){onIncoming(p.new)})
   .subscribe();
 }catch(e){}
}
function onIncoming(m){
 if(!m||m.from_id===me.id)return;
 if(m.id)seenUnread[m.id]=1;
 var viewing=cur===m.from_id&&panel.classList.contains('open')&&!document.hidden;
 if(viewing){pushMsg(m);markRead(m.from_id)}
 else{unread[m.from_id]=(unread[m.from_id]||0)+1;paintBadges();
  notify(isAdminId(m.from_id)?'客服回覆':nameOf(m.from_id)+' 傳來私聊',String(m.body||'').slice(0,80));
  if(panel.classList.contains('open')&&!cur)renderList();}
}
async function refreshUnread(){
 if(TEST||!me||setupNeeded)return;
 try{
  var r=await sb.from('private_messages').select('id,from_id,body').eq('to_id',me.id).is('read_at',null).limit(500);
  if(r.error){if(isMissing(r.error))setupNeeded=true;return}
  var fresh=[];
  unread={};(r.data||[]).forEach(function(m){if(m.from_id===me.id)return;unread[m.from_id]=(unread[m.from_id]||0)+1;
   if(unreadSeeded&&m.id&&!seenUnread[m.id])fresh.push(m);
   if(m.id)seenUnread[m.id]=1;});
  unreadSeeded=true;
  paintBadges();
  if(fresh.length&&document.hidden){
   var m=fresh[fresh.length-1];
   notify(isAdminId(m.from_id)?'客服回覆':nameOf(m.from_id)+' 傳來私聊',String(m.body||'').slice(0,80));
  }
 }catch(e){}
}
async function loadFriends(){
 if(TEST)return;
 var fs=await sb.from('friendships').select('*').eq('status','accepted')
  .or('requester.eq.'+me.id+',addressee.eq.'+me.id);
 if(fs.error)throw fs.error;
 var ids=(fs.data||[]).map(function(r){return r.requester===me.id?r.addressee:r.requester});
 friends=[];
 if(!ids.length){await loadAdminAndExtras();return}
 var pr=await sb.from('profiles').select('id,display_name,avatar,title').in('id',ids);
 var ps=await sb.from('presence').select('*').in('user_id',ids);
 var pres={};(ps.data||[]).forEach(function(p){pres[p.user_id]=p});
 friends=(pr.data||[]).map(function(p){
  var pr2=pres[p.id];
  p.online=!!(pr2&&(Date.now()-new Date(pr2.last_seen).getTime()<90000));
  return p});
 friends.sort(function(a,b){return (unread[b.id]||0)-(unread[a.id]||0)||(b.online-a.online)});
 await loadAdminAndExtras();
}
async function loadAdminAndExtras(){
 if(TEST||!me)return;
 try{
  if(!adminProfile){
   var ar=await sb.from('profiles').select('id,display_name,avatar,title').eq('display_name',ADMIN_NAME).limit(1);
   if(ar.data&&ar.data[0])adminProfile=ar.data[0];
  }
  var want=Object.keys(unread).filter(function(id){
   return !friends.some(function(f){return f.id===id})&&!(adminProfile&&adminProfile.id===id)&&!extraProfiles[id]});
  if(want.length){
   var er=await sb.from('profiles').select('id,display_name,avatar,title').in('id',want);
   (er.data||[]).forEach(function(p){extraProfiles[p.id]=p});
  }
 }catch(e){}
}
async function openSupport(){
 panel.classList.add('open');
 if(TEST){openChat('admin');return}
 if(!me){cur=null;renderList();return}
 if(isMeAdmin()){cur=null;await refresh();return}
 try{await loadAdminAndExtras()}catch(e){}
 if(adminProfile){openChat(adminProfile.id);return}
 cur=null;
 $('dmRow').className='dmRow';
 $('dmBody').innerHTML='<div class="dmEmpty">找不到客服帳號，先用「好友」或回饋聯絡管理者。</div>';
}
async function refresh(){
 if(TEST){renderList();return}
 if(!me){renderList();return}
 try{await loadFriends();await refreshUnread()}catch(e){if(isMissing(e))setupNeeded=true}
 renderList();
}
function avaHTML(p){
 var v=((p&&p.avatar)||'🎲').split('|')[0];
 if(v.indexOf('data:')===0)return '<img alt="" src="'+v+'">';
 return esc(v.indexOf('hero:')===0?'🎲':(v||'🎲'));
}
function renderList(){
 var body=$('dmBody');$('dmRow').className='dmRow';
 if(!me){body.innerHTML='<div class="dmEmpty">先登入才能私聊。<br>登入後點好友就能傳訊息。</div>';return}
 if(setupNeeded){body.innerHTML='<div class="dmEmpty">私聊準備中，資料庫還沒開通。<br>開通後重新整理就能用。</div>';return}
 var supportRow='';
 if(isMeAdmin()){
  var tn=totalUnread();
  supportRow='<button class="dmFriend" data-dm-support="1" style="border-color:rgba(168,85,247,.55)"><span class="dmAva">🛎️</span>'
   +'<span style="flex:1;min-width:0"><span class="dmName">客服收件</span>'
   +'<div class="dmMeta">'+(tn?'有 '+tn+' 則未讀，玩家私聊都在下面':'玩家找客服的訊息會出現在下面')+'</div></span>'
   +(tn?'<span class="dmUnread">'+tn+'</span>':'')+'</button>';
 }else if(adminProfile){
  var an=unread[adminProfile.id]||0;
  supportRow='<button class="dmFriend" data-dm="'+adminProfile.id+'" style="border-color:rgba(168,85,247,.55)"><span class="dmAva">🛎️</span>'
   +'<span style="flex:1;min-width:0"><span class="dmName">客服</span>'
   +'<div class="dmMeta">'+(an?'客服回覆了，有 '+an+' 則未讀':'有問題點這裡，私聊管理者')+'</div></span>'
   +(an?'<span class="dmUnread">'+an+'</span>':'')+'</button>';
 }
 var extras=Object.keys(unread).filter(function(id){return unread[id]>0
  &&!friends.some(function(f){return f.id===id})&&!(adminProfile&&adminProfile.id===id)})
  .map(function(id){return extraProfiles[id]||{id:id,display_name:'玩家',avatar:'🎲'}});
 var list=friends.concat(extras);
 if(!list.length&&!supportRow){body.innerHTML='<div class="dmEmpty">還沒有好友。<br>先到「好友」加朋友，再回來私聊。</div>';return}
 body.innerHTML=supportRow+list.map(function(p){
  var n=unread[p.id]||0;
  return '<button class="dmFriend" data-dm="'+p.id+'"><span class="dmAva">'+avaHTML(p)
   +'<span class="dmDot'+(p.online?' on':'')+'"></span></span>'
   +'<span style="flex:1;min-width:0"><span class="dmName">'+esc(p.display_name||'玩家')+'</span>'
   +'<div class="dmMeta">'+(n?'有 '+n+' 則未讀訊息':(p.online?'在線，點了就能私聊':'離線，訊息會等他上線'))+'</div></span>'
   +(n?'<span class="dmUnread">'+n+'</span>':'')+'</button>'}).join('');
 Array.prototype.forEach.call(body.querySelectorAll('[data-dm]'),function(b){
  b.onclick=function(){openChat(b.dataset.dm)}});
 var sb2=body.querySelector('[data-dm-support]');
 if(sb2)sb2.onclick=function(){refresh()};
}
async function openChat(fid){
 cur=fid;msgs=[];lastId=0;
 var p=profileOf(fid)||{display_name:isAdminId(fid)?'客服':'朋友',avatar:isAdminId(fid)?'🛎️':'🎲'};
 if(isAdminId(fid)||(adminProfile&&adminProfile.id===fid))p=Object.assign({},p,{display_name:'客服',avatar:'🛎️'});
 var body=$('dmBody');
 body.innerHTML='<div class="dmHead"><button class="dmBack" id="dmBack">‹ 好友</button>'
  +'<span class="dmAva" style="width:36px;height:36px">'+avaHTML(p)+'</span>'
  +'<span class="dmName">'+esc(p.display_name||'朋友')+'</span></div>'
  +'<div id="dmMsgs"><div class="dmEmpty">載入中…</div></div>';
 $('dmBack').onclick=function(){cur=null;stopPoll();refresh()};
 $('dmRow').className='dmRow on';
 if(TEST){msgs=testMsgs.filter(function(m){return m.from_id===fid||m.to_id===fid});
  unread[fid]=0;paintBadges();paintMsgs();return}
 try{
  var r=await sb.from('private_messages').select('*')
   .or('and(from_id.eq.'+me.id+',to_id.eq.'+fid+'),and(from_id.eq.'+fid+',to_id.eq.'+me.id+')')
   .order('id',{ascending:true}).limit(100);
  if(r.error)throw r.error;
  msgs=r.data||[];lastId=msgs.length?msgs[msgs.length-1].id:0;
  paintMsgs();markRead(fid);startPoll();
 }catch(e){
  if(isMissing(e))setupNeeded=true;
  $('dmMsgs').innerHTML='<div class="dmEmpty">'+(setupNeeded?'私聊準備中，資料庫還沒開通。':'載入失敗，稍後再試。')+'</div>';
 }
}
function paintMsgs(){
 var box=$('dmMsgs');if(!box)return;
 if(!msgs.length){box.innerHTML='<div class="dmEmpty">還沒有訊息，打聲招呼吧。</div>';return}
 box.innerHTML=msgs.map(function(m){
  var mine=m.from_id===me.id;
  var t=new Date(m.created_at).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'});
  return '<div class="dmMsg'+(mine?' me':'')+'"><div><div class="dmBub">'+esc(m.body)+'</div>'
   +'<div class="dmTime" style="text-align:'+(mine?'right':'left')+'">'+t+'</div></div></div>'}).join('');
 var body=$('dmBody');body.scrollTop=body.scrollHeight;
}
function pushMsg(m){
 if(msgs.some(function(x){return x.id===m.id}))return;
 msgs.push(m);lastId=Math.max(lastId,m.id||0);paintMsgs();
}
async function markRead(fid){
 unread[fid]=0;paintBadges();
 if(TEST)return;
 try{await sb.from('private_messages').update({read_at:new Date().toISOString()})
  .eq('from_id',fid).eq('to_id',me.id).is('read_at',null)}catch(e){}
}
function startPoll(){
 stopPoll();
 pollT=setInterval(async function(){
  if(!cur||!panel.classList.contains('open'))return;
  try{
   var r=await sb.from('private_messages').select('*')
    .or('and(from_id.eq.'+me.id+',to_id.eq.'+cur+'),and(from_id.eq.'+cur+',to_id.eq.'+me.id+')')
    .gt('id',lastId).order('id',{ascending:true}).limit(50);
   (r.data||[]).forEach(pushMsg);
   if((r.data||[]).some(function(m){return m.from_id===cur}))markRead(cur);
  }catch(e){}
 },3000);
}
function stopPoll(){if(pollT){clearInterval(pollT);pollT=null}}
async function send(){
 var inp=$('dmIn'),text=inp.value.trim();
 if(!text||!cur)return;
 inp.value='';
 if(TEST){
  var m={id:++testSeq,from_id:me.id,to_id:cur,body:text,created_at:new Date().toISOString()};
  testMsgs.push(m);pushMsg(m);
  setTimeout(function(){var r={id:++testSeq,from_id:cur,to_id:me.id,body:'收到！等下開房揪我 🎲',created_at:new Date().toISOString()};
   testMsgs.push(r);onIncoming(r)},700);
  return;
 }
 try{
  var r=await sb.from('private_messages').insert({from_id:me.id,to_id:cur,body:text}).select().single();
  if(r.error)throw r.error;
  pushMsg(r.data);
 }catch(e){
  if(isMissing(e))setupNeeded=true;
  inp.value=text;
  alert(setupNeeded?'私聊準備中，資料庫還沒開通':'送出失敗，稍後再試');
 }
}
$('dmSend').onclick=send;
$('dmIn').addEventListener('keydown',function(e){if(e.key==='Enter')send()});

/* ---------- 測試種子（?dmtest=1 才啟用，正式版不影響） ---------- */
var testMsgs=[],testSeq=100;
function seedTest(){
 me={id:'me'};
 adminProfile={id:'admin',display_name:'h2131111',avatar:'🛎️'};
 friends=[{id:'f1',display_name:'冠易',avatar:'🦊',online:true},
          {id:'f2',display_name:'靜婷',avatar:'🌸',online:true},
          {id:'f3',display_name:'阿拓',avatar:'🐺',online:false}];
 unread={f1:2};
 testMsgs=[
  {id:3,from_id:'me',to_id:'admin',body:'客服你好，我的樂幣沒入帳',created_at:new Date(Date.now()-900000).toISOString()},
  {id:4,from_id:'admin',to_id:'me',body:'收到，我幫你查，稍等一下',created_at:new Date(Date.now()-840000).toISOString()},
  {id:1,from_id:'f1',to_id:'me',body:'今晚開房嗎？',created_at:new Date(Date.now()-600000).toISOString()},
  {id:2,from_id:'f1',to_id:'me',body:'我想玩鍛骰之路',created_at:new Date(Date.now()-540000).toISOString()}];
}
window.LePrivateChat={open:open,close:close,unread:totalUnread,openSupport:openSupport,
 _state2:function(){return{admin:!!adminProfile,meAdmin:isMeAdmin(),notify:notifyStatus()}},

 _state:function(){return{me:!!me,friends:friends.length,unread:totalUnread(),setupNeeded:setupNeeded,cur:cur,msgs:msgs.length}}};
window.LeNotify={request:requestNotify,status:notifyStatus,desc:notifyDesc,setBadge:setBadge};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
