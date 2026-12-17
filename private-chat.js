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
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function isMissing(err){return err&&(/PGRST205|42P01|42703|does not exist|Could not find/.test((err.code||'')+' '+(err.message||'')))}
function totalUnread(){var n=0;for(var k in unread)n+=unread[k];return n}

/* ---------- UI ---------- */
var css=document.createElement('style');
css.textContent=
'#dmPanel{position:fixed;inset:0;z-index:9994;background:rgba(88,64,150,.45);backdrop-filter:blur(3px);display:none;font-family:inherit}'
+'#dmPanel.open{display:block}'
+'.dmSheet{position:absolute;left:0;top:0;height:100dvh;width:min(88vw,420px);background:linear-gradient(180deg,rgba(146,116,199,.97),rgba(104,80,168,.98));border-right:1px solid rgba(240,171,252,.65);box-shadow:18px 0 44px rgba(76,29,149,.45),inset 0 1px 0 rgba(255,255,255,.35);display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 14px calc(76px + env(safe-area-inset-bottom));box-sizing:border-box;color:#fff;animation:dmSlide .25s ease}'
+'@keyframes dmSlide{from{transform:translateX(-40px);opacity:0}}'
+'.dmTabs{display:flex;gap:4px;border-bottom:1px solid rgba(240,171,252,.55);margin-bottom:10px}'
+'.dmTabs button{flex:1;background:none;border:0;border-bottom:3px solid transparent;color:#e9d5ff;font-size:15px;font-weight:800;padding:11px 0;cursor:pointer;position:relative}'
+'.dmTabs button.on{color:#fff;border-bottom-color:#f0abfc;background:linear-gradient(180deg,rgba(217,70,239,.45),transparent)}'
+'.dmTabs .dmX{flex:0 0 40px;font-size:18px}'
+'.dmBadge{position:absolute;top:4px;right:calc(50% - 26px);min-width:17px;height:17px;border-radius:999px;background:#e11d48;color:#fff;font-size:11px;line-height:17px;padding:0 4px;display:none}'
+'#dmBody{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none}'
+'#dmBody::-webkit-scrollbar{display:none}'
+'.dmFriend{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:rgba(255,255,255,.14);border:1px solid rgba(240,171,252,.45);border-radius:14px;padding:11px 12px;margin:8px 0;color:#fff;cursor:pointer;box-sizing:border-box}'
+'.dmFriend:active{opacity:.6}'
+'.dmAva{flex:none;width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,#a855f7,#ec4899);border:1px solid rgba(255,255,255,.45);display:flex;align-items:center;justify-content:center;font-size:20px;position:relative;overflow:hidden}'
+'.dmAva img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}'
+'.dmDot{position:absolute;right:2px;bottom:2px;width:10px;height:10px;border-radius:50%;border:2px solid #8b6fc7;background:#9ca3af;z-index:2}'
+'.dmDot.on{background:#34d399}'
+'.dmName{font-weight:800;font-size:15px}.dmMeta{color:#f5d0fe;font-size:12.5px;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'.dmUnread{flex:none;min-width:20px;height:20px;border-radius:999px;background:#e11d48;color:#fff;font-size:11.5px;font-weight:900;display:flex;align-items:center;justify-content:center;padding:0 6px}'
+'.dmEmpty{color:#fae8ff;text-align:center;padding:26px 10px;font-size:14px;line-height:1.7}'
+'.dmHead{display:flex;align-items:center;gap:10px;padding:2px 0 10px;border-bottom:1px solid rgba(240,171,252,.4);margin-bottom:8px}'
+'.dmBack{background:rgba(255,255,255,.18);border:1px solid rgba(240,171,252,.55);color:#fff;border-radius:10px;padding:7px 12px;font-size:14px;font-weight:800;cursor:pointer}'
+'.dmMsg{display:flex;margin:10px 0}.dmMsg.me{justify-content:flex-end}.dmMsg>div{max-width:78%}'
+'.dmBub{display:inline-block;background:rgba(255,255,255,.22);border:1px solid rgba(240,171,252,.55);border-radius:4px 14px 14px 14px;padding:8px 12px;font-size:15px;line-height:1.45;word-break:break-word;box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}'
+'.dmMsg.me .dmBub{background:linear-gradient(135deg,#a855f7,#ec4899);border-radius:14px 4px 14px 14px}'
+'.dmTime{font-size:11px;color:#f5d0fe;margin:2px 4px 0}'
+'.dmRow{display:none;gap:8px;padding-top:10px}'
+'.dmRow.on{display:flex}'
+'.dmRow input{flex:1;min-width:0;padding:11px 14px;border-radius:12px;border:1px solid rgba(240,171,252,.65);background:rgba(255,255,255,.22);color:#fff;font-size:15px;outline:none}'
+'.dmRow input::placeholder{color:#f5d0fe}'
+'.dmRow button{padding:11px 18px;border-radius:12px;border:1px solid rgba(240,171,252,.65);background:linear-gradient(135deg,#a855f7,#ec4899);color:#fff;font-weight:900;font-size:15px;cursor:pointer}'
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
setInterval(function(){injectRoomTab();paintBadges()},900);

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
 if(TEST){seedTest();paintBadges();return}
 var c=await loadSb();if(!c)return;
 try{var s=await sb.auth.getSession();
  if(s.data.session){me=s.data.session.user;await refreshUnread();subscribe();
   setInterval(refreshUnread,8000);}
 }catch(e){}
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
 if(cur===m.from_id&&panel.classList.contains('open')){pushMsg(m);markRead(m.from_id)}
 else{unread[m.from_id]=(unread[m.from_id]||0)+1;paintBadges();
  if(panel.classList.contains('open')&&!cur)renderList();}
}
async function refreshUnread(){
 if(TEST||!me||setupNeeded)return;
 try{
  var r=await sb.from('private_messages').select('from_id').eq('to_id',me.id).is('read_at',null).limit(500);
  if(r.error){if(isMissing(r.error))setupNeeded=true;return}
  unread={};(r.data||[]).forEach(function(m){unread[m.from_id]=(unread[m.from_id]||0)+1});
  paintBadges();
 }catch(e){}
}
async function loadFriends(){
 if(TEST)return;
 var fs=await sb.from('friendships').select('*').eq('status','accepted')
  .or('requester.eq.'+me.id+',addressee.eq.'+me.id);
 if(fs.error)throw fs.error;
 var ids=(fs.data||[]).map(function(r){return r.requester===me.id?r.addressee:r.requester});
 friends=[];
 if(!ids.length)return;
 var pr=await sb.from('profiles').select('id,display_name,avatar,title').in('id',ids);
 var ps=await sb.from('presence').select('*').in('user_id',ids);
 var pres={};(ps.data||[]).forEach(function(p){pres[p.user_id]=p});
 friends=(pr.data||[]).map(function(p){
  var pr2=pres[p.id];
  p.online=!!(pr2&&(Date.now()-new Date(pr2.last_seen).getTime()<90000));
  return p});
 friends.sort(function(a,b){return (unread[b.id]||0)-(unread[a.id]||0)||(b.online-a.online)});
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
 if(!friends.length){body.innerHTML='<div class="dmEmpty">還沒有好友。<br>先到「好友」加朋友，再回來私聊。</div>';return}
 body.innerHTML=friends.map(function(p){
  var n=unread[p.id]||0;
  return '<button class="dmFriend" data-dm="'+p.id+'"><span class="dmAva">'+avaHTML(p)
   +'<span class="dmDot'+(p.online?' on':'')+'"></span></span>'
   +'<span style="flex:1;min-width:0"><span class="dmName">'+esc(p.display_name||'玩家')+'</span>'
   +'<div class="dmMeta">'+(n?'有 '+n+' 則未讀訊息':(p.online?'在線，點了就能私聊':'離線，訊息會等他上線'))+'</div></span>'
   +(n?'<span class="dmUnread">'+n+'</span>':'')+'</button>'}).join('');
 Array.prototype.forEach.call(body.querySelectorAll('[data-dm]'),function(b){
  b.onclick=function(){openChat(b.dataset.dm)}});
}
async function openChat(fid){
 cur=fid;msgs=[];lastId=0;
 var p=friends.filter(function(f){return f.id===fid})[0]||{display_name:'朋友',avatar:'🎲'};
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
 friends=[{id:'f1',display_name:'冠易',avatar:'🦊',online:true},
          {id:'f2',display_name:'靜婷',avatar:'🌸',online:true},
          {id:'f3',display_name:'阿拓',avatar:'🐺',online:false}];
 unread={f1:2};
 testMsgs=[
  {id:1,from_id:'f1',to_id:'me',body:'今晚開房嗎？',created_at:new Date(Date.now()-600000).toISOString()},
  {id:2,from_id:'f1',to_id:'me',body:'我想玩鍛骰之路',created_at:new Date(Date.now()-540000).toISOString()}];
}
window.LePrivateChat={open:open,close:close,unread:totalUnread,
 _state:function(){return{me:!!me,friends:friends.length,unread:totalUnread(),setupNeeded:setupNeeded,cur:cur,msgs:msgs.length}}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
