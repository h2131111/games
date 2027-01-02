/* 樂遊戲平台 遊戲大廳房間列表（2026-12-16 正式版）
   登記方式：Supabase Realtime Presence 心跳——房主在 room-test.html 建房後
   每 10 秒 track 一次（房號/房主/遊戲/人數/狀態/是否鎖碼），房主離開或斷線
   Presence 自動下架，不需要另外建資料表、不用貼 SQL。
   大廳 index.html 訂閱同一頻道即時顯示；沒鎖碼點加入直接進房，鎖碼先問密碼
   （密碼只在進房 hello 時由房主驗證，不寫進公開清單）。
   備援：同源 BroadcastChannel 心跳（Supabase 連不上時，同裝置分頁仍看得到）。 */
(function(){
'use strict';
var SB_URL='https://ymrephnutyrljqnpuutr.supabase.co';
var SB_KEY='sb_publishable_5BczBPF0DKF0OEUzUcg5fA_AjlmMA_Q';
var CH='leyou-public-rooms';
var GAMES={dnd:{name:'異界冒險團',icon:'🐉',max:8,coverIdx:0},
  escape:{name:'鐘樓公館',icon:'🕰️',max:8,coverIdx:1},
  card:{name:'刃與契',icon:'🗡️',max:4,coverIdx:2},
  yuanan:{name:'遠岸旅人',icon:'🧭',max:6,coverIdx:3},
  dice:{name:'鍛骰之路',icon:'🎲',max:4,coverIdx:4},
  chen:{name:'沉鐘戰線',icon:'🔔',max:6,coverIdx:5},
  nextstation:{name:'觀光路線規劃師',icon:'🚇',max:6,coverIdx:6},
  diceking:{name:'骰王爭霸',icon:'👑',max:6,coverIdx:7},
  tag:{name:'雙星之契',icon:'⭐',max:1,coverIdx:8},
  tag4:{name:'雙星之契・四人連線',icon:'⭐',max:4,coverIdx:9},
  qiangda:{name:'搶答祭',icon:'🔔',max:1,coverIdx:12},
  wugang:{name:'霧港拍賣夜',icon:'🔨',max:8,coverIdx:10},
  qiang:{name:'搶燈祭',icon:'🏮',max:1,coverIdx:11}};
var rooms={};        /* code -> {code,host,game,players,max,status,locked,seen,src} */
var filter='all';
var sb=null,channel=null,channelState='init',trackedKey='',lastTrackJson='';
var lastHostCode='';
var bc=null;try{bc=new BroadcastChannel(CH)}catch(e){}
var state={channel:'init',rooms:0,hosting:false,lastSync:0};
window.__lobbyRooms=state;
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function norm(r,src){
  if(!r||!/^\d{4}$/.test(String(r.code||'')))return null;
  var g=r.game;
  if(g==='tag'&&(+r.players>1||+r.max>1))g='tag4'; /* 雙星四人共用 tag id，靠人數分 */
  if(!GAMES[g])return null; /* 未知遊戲不顯示，絕不冒充異界冒險團 */
  return {code:String(r.code),host:String(r.host||'玩家').slice(0,12),game:g,
    players:Math.max(1,Math.min(8,+r.players||1)),max:GAMES[g].max,
    status:r.status==='playing'?'playing':'waiting',locked:!!r.locked,
    seen:Date.now(),src:src};
}
function upsert(r,src){var n=norm(r,src);if(n)rooms[n.code]=n;render()}
function prune(){
  var now=Date.now(),changed=false;
  Object.keys(rooms).forEach(function(k){
    /* Presence 來源靠 sync 全量覆蓋；BroadcastChannel 來源 7 秒沒心跳就下架 */
    if(rooms[k].src==='bc'&&now-rooms[k].seen>7000){delete rooms[k];changed=true}
  });
  if(changed)render();
}
setInterval(prune,2000);

/* ---------- 大廳列表 UI（index.html 有 #lobbyRooms 才啟用） ---------- */
function coverSrc(game){
  try{
    var g=window.GAMES&&window.GAMES[GAMES[game].coverIdx];
    if(g&&g.cover)return g.cover;
  }catch(e){}
  return '';
}
function joinRoom(code,locked){
  var pw='';
  if(locked){
    pw=prompt('這間房有鎖碼，輸入密碼：','');
    if(pw===null)return;
    pw=pw.trim();
    if(!pw){alert('要輸入密碼才能進這間房');return}
  }
  location.href='room-test.html?auto=1&join='+encodeURIComponent(code)+(pw?'&pw='+encodeURIComponent(pw):'');
}
function render(){
  var box=$('lobbyRooms');if(!box)return;
  var list=Object.keys(rooms).map(function(k){return rooms[k]})
    .sort(function(a,b){return (a.status===b.status?0:a.status==='waiting'?-1:1)||a.code.localeCompare(b.code)});
  state.rooms=list.length;
  var cnt=$('lobbyCount');if(cnt)cnt.textContent='● '+list.length+' 間房';
  var shown=list.filter(function(r){
    if(filter==='waiting')return r.status==='waiting';
    if(filter==='joinable')return r.players<r.max;
    return true;
  });
  if(!shown.length){
    box.innerHTML='<div class="lrEmpty">'+(list.length?'這個分類目前沒有房間':'目前沒有公開房間，開一間等朋友來')+
      '<br><a class="lrCreate" href="room-test.html">＋ 建立房間</a></div>';
    return;
  }
  box.innerHTML=shown.map(function(r){
    var g=GAMES[r.game],full=r.players>=r.max,cover=coverSrc(r.game);
    var dots='';for(var i=0;i<r.max;i++)dots+='<i class="'+(i<r.players?'on':'')+'"></i>';
    var badge=full?'<span class="lrBadge full">已滿</span>'
      :(r.status==='playing'?'<span class="lrBadge play">遊戲中</span>':'<span class="lrBadge wait">等待中</span>');
    return '<div class="lrRoom" data-code="'+r.code+'">'+
      (cover?'<img alt="" src="'+cover+'" onerror="if(this.src.indexOf(\'games-yuanan\')>-1&&!this.dataset.fb){this.dataset.fb=1;this.src=\'img/cover.jpg\'}else this.style.opacity=0">':'<div class="lrIcon">'+g.icon+'</div>')+
      '<div class="lrInfo"><div class="lrName">'+esc(g.name)+(r.locked?' 🔒':'')+'</div>'+
      '<div class="lrMeta">房號 '+r.code+' · '+r.players+'/'+r.max+' 人</div>'+
      '<div class="lrHost">👑 '+esc(r.host)+' 的房間</div>'+
      '<div class="lrPeople">'+dots+'</div></div>'+
      '<div class="lrSide">'+badge+
      '<button class="lrJoin" data-join="'+r.code+'" data-locked="'+(r.locked?'1':'')+'"'+(full?' disabled':'')+'>'+
      (full?'已滿':(r.locked?'輸入密碼':'加入'))+'</button></div></div>';
  }).join('');
  Array.prototype.forEach.call(box.querySelectorAll('[data-join]'),function(b){
    b.onclick=function(){joinRoom(b.dataset.join,b.dataset.locked==='1')};
  });
}
function mountUI(){
  var sec=$('lobbySection');if(!sec)return;
  if(!document.getElementById('lrGoldCss')){var st=document.createElement('style');st.id='lrGoldCss';
    st.textContent='#lobbySection .lrChip.on{background:#1c1826;color:#d8b36a;border-color:#d8b36a;box-shadow:inset 0 0 0 1px #d8b36a}'
    +'#lobbySection .lrJoin{background:#2e2113;color:#f0d49a;border:1px solid #a87f3f}'
    +'#lobbySection .lrBadge.wait{background:rgba(46,33,19,.92);color:#e8c476;border:1px solid #a87f3f}'
    +'#lobbySection .lrBadge.play{background:rgba(56,34,15,.92);color:#f5cf8a;border:1px solid #e0a35c}';
    document.head.appendChild(st);}
  Array.prototype.forEach.call(sec.querySelectorAll('[data-lr-filter]'),function(b){
    b.onclick=function(){
      filter=b.dataset.lrFilter;
      Array.prototype.forEach.call(sec.querySelectorAll('[data-lr-filter]'),function(x){
        x.classList.toggle('on',x===b)});
      render();
    };
  });
  var rf=$('lobbyRefresh');
  if(rf)rf.onclick=function(){prune();render();syncFromPresence();};
  render();
}

/* ---------- Supabase Presence ---------- */
function loadSb(){
  return new Promise(function(res){
    if(sb)return res(sb);
    function make(){try{sb=window.__leyouSb||(window.__leyouSb=window.supabase.createClient(SB_URL,SB_KEY))}catch(e){sb=null}res(sb)}
    if(window.supabase&&window.supabase.createClient)return make();
    var sc=document.createElement('script');
    sc.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';sc.async=true;
    var done=false,to=setTimeout(function(){if(!done){done=true;res(null)}},12000);
    sc.onload=function(){clearTimeout(to);if(!done){done=true;make()}};
    sc.onerror=function(){clearTimeout(to);if(!done){done=true;res(null)}};
    document.head.appendChild(sc);
  });
}
function syncFromPresence(){
  if(!channel)return;
  try{
    var ps=channel.presenceState(),seen={};
    Object.keys(ps).forEach(function(key){
      (ps[key]||[]).forEach(function(meta){
        var n=norm(meta,'sb');if(n){rooms[n.code]=n;seen[n.code]=1}
      });
    });
    Object.keys(rooms).forEach(function(k){
      if(rooms[k].src==='sb'&&!seen[k])delete rooms[k];
    });
    state.lastSync=Date.now();
    render();
  }catch(e){}
}
function myRoomState(){
  /* room-test.html 房主狀態（__roomTest 出口）；不是房主/不公開就回 null */
  try{
    if(typeof window.__roomTest!=='function')return null;
    var s=window.__roomTest();
    if(!s.isHost||!/^\d{4}$/.test(s.roomCode||'')||!(s.roster&&s.roster.length))return null;
    if(window.roomPublic===false)return null;
    var game=s.curGame||s.pickedGame||null;
    if(!game)return null; /* 還沒選遊戲不登記公開房，不冒充異界冒險團 */
    return {code:s.roomCode,host:(s.roster&&s.roster[0])||'玩家',game:game,
      players:(s.roster||[]).length||1,max:s.curHumans||undefined,status:s.curGame?'playing':'waiting',
      locked:!!window.roomPw,updated:Date.now()};
  }catch(e){return null}
}
function heartbeat(){
  var mine=myRoomState();
  state.hosting=!!mine;
  if(mine)lastHostCode=mine.code;
  if(bc){try{bc.postMessage(mine?{type:'room',room:mine}:{type:'bye',code:lastHostCode})}catch(e){}}
  if(!mine&&lastHostCode&&(!channel||channelState!=='SUBSCRIBED'))lastHostCode='';
  if(!channel||channelState!=='SUBSCRIBED')return;
  if(mine){
    var key='room-'+mine.code,json=JSON.stringify([mine.host,mine.game,mine.players,mine.status,mine.locked]);
    /* 狀態變了立刻 track；沒變每 10 秒心跳一次（heartbeat 計數器） */
    heartbeat.n=(heartbeat.n||0)+1;
    if(key!==trackedKey||json!==lastTrackJson||heartbeat.n%5===0){
      trackedKey=key;lastTrackJson=json;
      try{channel.track(mine)}catch(e){}
    }
  }else if(trackedKey){
    trackedKey='';lastTrackJson='';lastHostCode='';
    try{channel.untrack()}catch(e){}
  }
}
async function init(){
  mountUI();
  if(bc)bc.onmessage=function(e){
    var m=e.data||{};
    if(m.type==='room')upsert(m.room,'bc');
    else if(m.type==='bye'&&rooms[m.code]&&rooms[m.code].src==='bc'){delete rooms[m.code];render()}
  };
  var c=await loadSb();
  if(!c){channelState='no-sdk';state.channel=channelState;setInterval(heartbeat,2000);heartbeat();return}
  var mine=myRoomState();
  channel=c.channel(CH,{config:{presence:{key:mine?('room-'+mine.code):('watch-'+Math.random().toString(36).slice(2,9))}}});
  channel.on('presence',{event:'sync'},syncFromPresence);
  channel.on('presence',{event:'join'},syncFromPresence);
  channel.on('presence',{event:'leave'},syncFromPresence);
  channel.subscribe(function(status){
    channelState=status;state.channel=status;
    if(status==='SUBSCRIBED'){heartbeat();syncFromPresence()}
  });
  setInterval(heartbeat,2000);
  heartbeat();
  window.addEventListener('pagehide',function(){
    if(bc){try{bc.postMessage({type:'bye',code:lastHostCode||trackedKey.replace('room-','')})}catch(e){}}
    if(channel){try{channel.untrack()}catch(e){}}
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
