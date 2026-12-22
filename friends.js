/* 樂遊戲平台好友功能：加好友 / 好友列表(presence) / 邀請進房
   共用於首頁與各遊戲頁。Supabase 動態載入，失敗不影響遊戲。 */
(function(){
'use strict';
var SB_URL='https://ymrephnutyrljqnpuutr.supabase.co';
var SB_KEY='sb_publishable_5BczBPF0DKF0OEUzUcg5fA_AjlmMA_Q';
var GAMES={hub:{name:'樂遊戲平台',file:'index.html'},
  dnd:{name:'異界冒險團',file:'di-cheng-zui-pao-tuan.html'},
  escape:{name:'《鐘樓公館》',file:'he-zuo-tao-tuo.html'},
  card:{name:'《刃與契》',file:'qia-pai-dui-zhan.html'},room:{name:'樂遊戲平台房間',file:'index.html'},nextstation:{name:'《觀光路線規劃師》',file:'xia-yi-zhan.html'},dice:{name:'《鍛骰之路》',file:'duan-shai-zhi-lu.html'},bell:{name:'《沉鐘戰線》',file:'chen-zhong-zhan-xian.html'},yuanan:{name:'《遠岸旅人》',file:'kai-fang-tan-suo.html'}};
var path=location.pathname;
var GAME=/room-test/.test(path)?'room':/di-cheng/.test(path)?'dnd':/he-zuo/.test(path)?'escape':/qia-pai/.test(path)?'card':/xia-yi-zhan/.test(path)?'nextstation':/duan-shai/.test(path)?'dice':/chen-zhong/.test(path)?'bell':/kai-fang/.test(path)?'yuanan':/shai-wang/.test(path)?'room':'hub';
var sb=null,me=null,myProfile=null,setupNeeded=false,pollTimer=null,beatTimer=null,lastInviteId=0;
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function visibleEl(el){return !!(el&&el.getClientRects&&el.getClientRects().length)}
function shellFrame(){try{var f=$('roomFrame');return (f&&f.contentWindow&&f.contentDocument)?f:null}catch(e){return null}}
function roomCode(){
  if(window.roomCode&&/^\d{4}$/.test(window.roomCode))return window.roomCode;
  var ids=['roomCodeBig','roomCodeShow','lobbyCode','tbCode'];
  for(var i=0;i<ids.length;i++){var el=$(ids[i]);
    if(visibleEl(el)){var mm=/(\d{4})/.exec(el.textContent);if(mm)return mm[1]}}
  var cb=document.querySelector('.codebig');
  if(visibleEl(cb)&&/^\d{4}$/.test(cb.textContent.trim()))return cb.textContent.trim();
  /* 大廳母頁：房間在 iframe 裡，讀殼裡的房號（底欄好友也要能邀進房） */
  var f=shellFrame();
  if(f){try{
    if(f.contentWindow.roomCode&&/^\d{4}$/.test(f.contentWindow.roomCode))return f.contentWindow.roomCode;
    var se=f.contentDocument.getElementById('roomCodeShow');
    if(se&&se.getClientRects().length){var m2=/(\d{4})/.exec(se.textContent);if(m2)return m2[1]}
  }catch(e){}}
  return '';
}
function roomInviteState(){
  if(window.__roomInviteState)return window.__roomInviteState;
  var f=shellFrame();
  if(f){try{return f.contentWindow.__roomInviteState||{}}catch(e){}}
  return {};
}
function inviteGame(){ /* 在平台房間裡邀請一律 game=room，接受端直達 index?join= */
  return (GAME==='hub'&&roomCode())?'room':GAME;
}
function topNav(url){try{(window.top||window).location.href=url}catch(e){location.href=url}}
function leaveGuard(){return !(window.LeNavGuard&&LeNavGuard.inRoom())||confirm('你還在房間裡，離開會斷掉語音。確定要離開房間嗎？')}
/* ---------- UI ---------- */
var css=document.createElement('style');
css.textContent=
'#frBtn{position:fixed;right:16px;bottom:152px;z-index:9990;width:56px;height:56px;border-radius:50%;border:1px solid rgba(168,127,63,.75);background:rgba(28,22,16,.92);color:#e8c476;font-size:24px;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.45)}'+
'#frBadge{position:absolute;top:-2px;right:-2px;min-width:20px;height:20px;border-radius:999px;background:#ef4444;color:#fff;font-size:12px;font-weight:800;display:none;align-items:center;justify-content:center;padding:0 5px}'+
'.frModal{position:fixed;inset:0;z-index:9991;background:rgba(8,6,14,.72);display:none;align-items:flex-end;justify-content:center}'+
'.frModal.open{display:flex}'+
'.frSheet{background:#1a1626;color:#eceaf4;width:100%;max-width:520px;max-height:86dvh;overflow-y:auto;border-radius:20px 20px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));box-sizing:border-box;border-top:1px solid rgba(168,127,63,.5);font-family:inherit}'+
'.frSheet h3{margin:0 0 4px;font-size:20px}.frSheet h4{margin:18px 0 8px;color:#c4b5fd;font-size:15px}'+
'.frSub{color:#a8a8b8;font-size:13px;margin:0 0 12px}'+
'.frRow{display:flex;gap:8px}.frRow input{flex:1;min-width:0;padding:11px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:#12101c;color:#fff;font-size:15px}'+
'.frBtn2{padding:11px 16px;border-radius:12px;border:1px solid #a87f3f;background:#2e2113;color:#f0d49a;font-weight:700;cursor:pointer;white-space:nowrap}'+
'.frBtn2.ghost{background:transparent;color:#ecd9ac}.frBtn2:disabled{opacity:.45}'+
'.frItem{display:flex;align-items:center;gap:20px;padding:16px 4px 16px 16px;border-bottom:1px solid rgba(255,255,255,.07)}'+
'.frAva{width:44px;height:44px;border-radius:12px;background:#262038;display:flex;align-items:center;justify-content:center;font-size:22px;overflow:visible;flex:none;position:relative}'+'.frAva.hasFrame{background:transparent}'+'.frAva>img.frPhoto{width:84%;height:84%;object-fit:cover;border-radius:12px}'+'.frAva>img.frFrame{position:absolute;left:50%;top:50%;width:160%;height:160%;max-width:none;transform:translate(-50%,-50%);pointer-events:none;z-index:2}'+
'.frAva img{width:100%;height:100%;object-fit:cover}'+
'.frDot{position:absolute;right:2px;bottom:2px;width:11px;height:11px;border-radius:50%;border:2px solid #1a1626;background:#6b7280}'+
'.frDot.on{background:#38bdf8}'+
'.frName{font-weight:800}.frMeta{color:#a8a8b8;font-size:12.5px;margin-top:1px}'+
'.frTitle{display:inline-block;padding:1px 8px;border-radius:999px;background:rgba(201,164,92,.16);color:#ecd9ac;font-size:11.5px;font-weight:700;margin-left:6px;vertical-align:1px}'+
'.frEmpty{color:#77778a;font-size:13.5px;text-align:center;padding:16px 0}'+
'.frMsg{min-height:1.3em;font-size:13.5px;margin:8px 0 0;color:#c4b5fd}'+
'#frInvite{position:fixed;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top));z-index:9992;width:min(92vw,420px);background:#221b36;border:1px solid rgba(168,127,63,.65);border-radius:16px;padding:16px;color:#eceaf4;box-shadow:0 10px 34px rgba(0,0,0,.55);display:none;box-sizing:border-box}';
document.head.appendChild(css);
var btn=document.createElement('button');btn.id='frBtn';btn.title='好友';
btn.innerHTML='<span style="font-size:20px;line-height:1">👥</span><span style="font-size:11px;font-weight:800;line-height:1">好友</span><span id="frBadge"></span>';btn.style.display='flex';btn.style.flexDirection='column';btn.style.alignItems='center';btn.style.justifyContent='center';btn.style.gap='2px';document.body.appendChild(btn);
var modal=document.createElement('div');modal.className='frModal';modal.id='frModal';
modal.innerHTML='<div class="frSheet" style="position:relative"><button id="frX" aria-label="關閉" style="position:absolute;top:6px;right:6px;z-index:5;width:40px;height:40px;border-radius:0;border:none;background:transparent;box-shadow:none;color:#eadfc6;font-size:18px;cursor:pointer;line-height:1">✕</button><h3>好友</h3><p class="frSub">你想體驗不同的人生嗎？揪朋友一起玩。</p><div id="frBody"></div>'+
'<div class="frRow" style="margin-top:18px"><button class="frBtn2 ghost" id="frClose" style="flex:1">關閉</button></div></div>';
document.body.appendChild(modal);
var invBox=document.createElement('div');invBox.id='frInvite';document.body.appendChild(invBox);
$('frClose').onclick=function(){modal.className='frModal'};
$('frX').onclick=function(){modal.className='frModal'};
modal.addEventListener('click',function(e){if(e.target===modal)modal.className='frModal'});
btn.onclick=function(){modal.className='frModal open';render()};
function setBadge(n){var b=$('frBadge');b.textContent=n;b.style.display=n?'flex':'none'}
var frame15Loading=false;
function avaHTML(a){
  var parts=(a||'🎲').split('|'),v=parts[0],fr=(parts[1]||'none').split('~');
  var inner;
  if(v.indexOf('data:')===0)inner='<img class="frPhoto" alt="" src="'+v+'">';
  else if(v.indexOf('hero:')===0)inner='🎲';
  else inner=esc(v||'🎲');
  if(fr[0]&&fr[0]!=='none'){
    if(window.FRAME15&&FRAME15[fr[0]]){
      var hue=fr[1]==='off'?0:(parseFloat(fr[1])||0);
      var glow=fr[1]==='off'?'':'filter:hue-rotate('+hue+'deg) drop-shadow(0 0 5px hsla('+hue+',85%,65%,.8));';
      if(fr[1]==='off')glow='filter:hue-rotate(0deg);';
      return {html:inner+'<img class="frFrame" alt="" aria-hidden="true" src="'+FRAME15[fr[0]]+'" style="'+glow+'">',hasFrame:true};
    }
    if(!window.FRAME15&&!frame15Loading){frame15Loading=true;
      var sc=document.createElement('script');sc.src='frames15.js';
      sc.onload=function(){if(modal.className.indexOf('open')>=0)render()};
      document.head.appendChild(sc);}
  }
  return {html:inner,hasFrame:false};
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
function isMissing(err){return err&&(/PGRST205|42P01|42703|does not exist|Could not find/.test((err.code||'')+' '+(err.message||'')))}
async function onSession(user){
  if(user&&(!me||me.id!==user.id)){
    me=user;setupNeeded=false;myProfile=null;
    await loadMe();startLoops();
    if(modal.className.indexOf('open')>=0)render();
  }else if(!user&&me){
    me=null;myProfile=null;setBadge(0);
    clearInterval(beatTimer);clearInterval(pollTimer);
    if(modal.className.indexOf('open')>=0)render();
  }
}
async function init(){
  var c=await loadSb();if(!c)return;
  try{
    var s=await sb.auth.getSession();
    if(s.data.session)await onSession(s.data.session.user);
  }catch(e){}
  /* 登入 modal 登入/註冊成功不會重整頁面：監聽 auth 變化，
     不然剛登入的人 presence 不打、邀請不 poll，好友看他永遠離線不可邀 */
  try{if(sb.auth&&sb.auth.onAuthStateChange)
    sb.auth.onAuthStateChange(function(ev,session){onSession(session?session.user:null)})}catch(e){}
  /* 首頁登入用的是另一個 Supabase client，auth 事件不保證傳到這裡：
     每 4 秒重查 session，剛登入/登出最多 4 秒就同步（presence+邀請 poll 跟著啟動） */
  setInterval(async function(){
    try{var s2=await sb.auth.getSession();
      await onSession(s2.data.session?s2.data.session.user:null)}catch(e){}
  },4000);
  document.addEventListener('visibilitychange',function(){
    if(!document.hidden&&me){beat();poll()}});
  autoJoin();
}
async function loadMe(){
  var r=await sb.from('profiles').select('*').eq('id',me.id).maybeSingle();
  if(r.error&&isMissing(r.error))setupNeeded=true;
  myProfile=r.data||{display_name:(me.email||'玩家').split('@')[0],avatar:'🎲'};
  /* 稱號同步：本機 leyou-title（上下段組合）與雲端 profiles.title 不一致時，以本機最新儲存為準，
     好友列表讀 profiles.title，兩邊顯示同一個稱號。 */
  try{var lt=localStorage.getItem('leyou-title');
   if(lt&&myProfile.title!==lt&&!setupNeeded){
    var tu=await sb.from('profiles').update({title:lt}).eq('id',me.id).select().maybeSingle();
    if(!tu.error&&tu.data)myProfile=tu.data; else if(tu.error&&isMissing(tu.error))setupNeeded=true;
   }}catch(e){}
  if(myProfile&&!myProfile.friend_code&&!setupNeeded){
    for(var i=0;i<5;i++){
      var code='';var chars='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
      for(var j=0;j<6;j++)code+=chars[Math.floor(Math.random()*chars.length)];
      var u=await sb.from('profiles').update({friend_code:code,title:localStorage.getItem('leyou-title')||'樂遊戲玩家'}).eq('id',me.id).select().maybeSingle();
      if(!u.error&&u.data){myProfile=u.data;break}
      if(u.error&&isMissing(u.error)){setupNeeded=true;break}
    }
  }
}
function startLoops(){
  beat();poll();
  clearInterval(beatTimer);beatTimer=setInterval(beat,30000);
  clearInterval(pollTimer);pollTimer=setInterval(poll,5000);
}
async function beat(){
  if(!me||setupNeeded)return;
  try{await sb.from('presence').upsert({user_id:me.id,game:inviteGame(),room_code:roomCode()||null,last_seen:new Date().toISOString()})}catch(e){}
}
async function poll(){
  if(!me||setupNeeded)return;
  try{
    var rq=await sb.from('friendships').select('*').eq('addressee',me.id).eq('status','pending');
    var iv=await sb.from('invites').select('*').eq('to_id',me.id).eq('status','pending')
      .gt('created_at',new Date(Date.now()-10*60000).toISOString()).order('id',{ascending:false}).limit(1);
    if(rq.error&&isMissing(rq.error)){setupNeeded=true;return}
    setBadge((rq.data?rq.data.length:0)+(iv.data&&iv.data.length?1:0));
    if(iv.data&&iv.data.length&&iv.data[0].id!==lastInviteId){lastInviteId=iv.data[0].id;showInvite(iv.data[0])}
  }catch(e){}
}
async function showInvite(iv){
  var name='朋友';
  try{var p=await sb.from('profiles').select('display_name').eq('id',iv.from_id).maybeSingle();
    if(p.data)name=p.data.display_name}catch(e){}
  var g=GAMES[iv.game]||GAMES.hub;
  invBox.innerHTML='<div style="font-weight:800;font-size:16px">🎮 '+esc(name)+' 邀請你玩 '+esc(g.name)+'</div>'+
    '<div style="color:#a8a8b8;font-size:13px;margin:4px 0 12px">房號 '+esc(iv.room_code)+'，點接受直接進房</div>'+
    '<div class="frRow"><button class="frBtn2 ghost" id="frInvNo" style="flex:1">拒絕</button>'+
    '<button class="frBtn2" id="frInvYes" style="flex:1">接受進房</button></div>';
  invBox.style.display='block';
  $('frInvNo').onclick=async function(){invBox.style.display='none';
    try{await sb.from('invites').update({status:'declined'}).eq('id',iv.id)}catch(e){}poll()};
  $('frInvYes').onclick=async function(){if(!leaveGuard())return;
    try{await sb.from('invites').update({status:'accepted'}).eq('id',iv.id)}catch(e){}
    topNav((iv.game==='room'||iv.game==='hub')?('index.html?join='+encodeURIComponent(iv.room_code)+'&auto=1'+(iv.room_pw?'&pw='+encodeURIComponent(iv.room_pw):'')):(g.file+'?room='+encodeURIComponent(iv.room_code)));
  };
}
/* ---------- 邀請連結自動進房 ---------- */
function autoJoin(){
  var m=/[?&]room=(\d{4})/.exec(location.search);if(!m||GAME==='hub')return;
  var code=m[1],tries=0;
  var name=(myProfile&&myProfile.display_name)||'';
  try{var lp=JSON.parse(localStorage.getItem('leyou-profile')||'null');if(!name&&lp)name=lp.name||''}catch(e){}
  var iv=setInterval(function(){
    tries++;if(tries>20){clearInterval(iv);return}
    if(GAME==='dnd'){
      var ni=$('nameInput'),ci=$('codeInput'),bj=$('btnJoin');
      if(ni&&ci&&bj){clearInterval(iv);
        if(name&&!ni.value){ni.value=name;ni.dispatchEvent(new Event('input',{bubbles:true}))}
        ci.value=code;ci.dispatchEvent(new Event('input',{bubbles:true}));
        setTimeout(function(){bj.click()},350);}
    }else if(GAME==='card'){
      var cn=$('inp-name'),cc=$('inp-code'),cb=$('btn-join');
      if(cc&&cb){clearInterval(iv);
        if(name&&cn&&(!cn.value||cn.value==='旅人')){cn.value=name;cn.dispatchEvent(new Event('input',{bubbles:true}))}
        cc.value=code;cc.dispatchEvent(new Event('input',{bubbles:true}));
        setTimeout(function(){cb.click()},350);}
    }else if(GAME==='escape'){
      var nn=$('nameIn'),ji=$('joinIn'),jb=$('joinBtn');
      if(nn&&ji&&jb){clearInterval(iv);
        if(name&&!nn.value){nn.value=name;nn.dispatchEvent(new Event('input',{bubbles:true}))}
        ji.value=code;ji.dispatchEvent(new Event('input',{bubbles:true}));
        setTimeout(function(){jb.click()},350);}
    }
  },400);
}
/* ---------- 好友抽屜 ---------- */
async function render(){
  var body=$('frBody');
  if(!me&&sb){try{var _s=await sb.auth.getSession();
    if(_s.data.session)await onSession(_s.data.session.user)}catch(e){}}
  if(!me){
    body.innerHTML='<div class="frEmpty">先登入才能用好友功能。<br>登入後加朋友、看誰在線、一鍵邀進房。</div>'+
      ((window.LeNavGuard&&LeNavGuard.inRoom())?'<p class="frSub">你還在房間裡，關閉就回房間，語音不斷。登入請回大廳再登。</p>'
       :GAME==='hub'?'<div class="frRow"><button class="frBtn2" id="frLogin" style="flex:1">去登入</button></div>'
                   :'<div class="frRow"><button class="frBtn2" id="frLogin" style="flex:1">回首頁登入</button></div>');
    if($('frLogin'))$('frLogin').onclick=function(){modal.className='frModal';
      if(GAME==='hub'){var lb=$('loginBtn');if(lb)lb.click()}else if(leaveGuard())topNav('index.html')};
    return;
  }
  if(setupNeeded){
    body.innerHTML='<div class="frEmpty">好友功能準備中，資料庫還沒開通。<br>開通後重新整理就能用。</div>';return;
  }
  body.innerHTML='<div class="frEmpty">載入中…</div>';
  try{
    if(!myProfile)await loadMe();
    var fs=await sb.from('friendships').select('*')
      .or('requester.eq.'+me.id+',addressee.eq.'+me.id);
    if(fs.error){if(isMissing(fs.error))setupNeeded=true;throw fs.error}
    var rows=fs.data||[];
    var ids={};rows.forEach(function(r){ids[r.requester]=1;ids[r.addressee]=1});delete ids[me.id];
    var profs={},pres={};
    var idList=Object.keys(ids);
    if(idList.length){
      var pr=await sb.from('profiles').select('id,display_name,avatar,title,friend_code').in('id',idList);
      (pr.data||[]).forEach(function(p){profs[p.id]=p});
      var ps=await sb.from('presence').select('*').in('user_id',idList);
      (ps.data||[]).forEach(function(p){pres[p.user_id]=p});
    }
    var pendingIn=rows.filter(function(r){return r.status==='pending'&&r.addressee===me.id});
    var pendingOut=rows.filter(function(r){return r.status==='pending'&&r.requester===me.id});
    var friends=rows.filter(function(r){return r.status==='accepted'});
    var myRoom=roomCode();
    function item(p,meta,actions,online){
      var av=avaHTML(p&&p.avatar);
      return '<div class="frItem"><div class="frAva'+(av.hasFrame?' hasFrame':'')+'">'+av.html+
        '<span class="frDot'+(online?' on':'')+'"></span></div>'+
        '<div style="flex:1;min-width:0"><div class="frName">'+esc((p&&p.display_name)||'玩家')+
        (p&&p.title?'<span class="frTitle">'+esc(p.title)+'</span>':'')+'</div>'+
        '<div class="frMeta">'+meta+'</div></div>'+actions+'</div>';
    }
    var h='';
    h+='<p class="frSub" style="margin:0">你的好友碼：<b style="color:#e9d5ff;font-size:17px;letter-spacing:.12em">'+
       esc((myProfile&&myProfile.friend_code)||'—')+'</b>（把這組碼給朋友就能加你）</p>';
    h+='<h4>加好友</h4><div class="frRow"><input id="frCode" maxlength="24" placeholder="輸入好友碼或名字">'
      +'<button class="frBtn2" id="frAdd">送出申請</button></div><p class="frMsg" id="frMsg"></p>';
    if(pendingIn.length){
      h+='<h4>好友申請（'+pendingIn.length+'）</h4>';
      pendingIn.forEach(function(r){
        h+=item(profs[r.requester],'想加你為好友',
          '<button class="frBtn2" data-acc="'+r.requester+'">接受</button>'+
          '<button class="frBtn2 ghost" data-dec="'+r.requester+'">拒絕</button>',false);
      });
    }
    h+='<h4>好友（'+friends.length+'）</h4>';
    if(!friends.length)h+='<div class="frEmpty">還沒有好友，把好友碼傳給朋友吧。</div>';
    friends.forEach(function(r){
      var fid=r.requester===me.id?r.addressee:r.requester;
      var p=profs[fid],pr=pres[fid];
      var online=pr&&(Date.now()-new Date(pr.last_seen).getTime()<150000);
      var meta=online?('🟢 在線 · '+(GAMES[pr.game]?GAMES[pr.game].name:'樂遊戲平台')+(pr.room_code?'（房號 '+esc(pr.room_code)+'）':''))
        :(pr?('離線 · 上次上線 '+new Date(pr.last_seen).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})):'離線');
      var act='<button class="frBtn2 ghost" data-dm="'+fid+'">私聊</button>';
      if(myRoom){var _st=roomInviteState();var _full=_st.max&&_st.count>=_st.max;act+='<button class="frBtn2" data-invite="'+fid+'"'+(_full?' disabled':'')+'>'+(_full?'房間已滿':'邀進房')+'</button>'}
      else if(online&&pr.room_code&&pr.game)
        act+='<button class="frBtn2" data-join="'+esc(pr.game)+':'+esc(pr.room_code)+'">加入</button>';
      h+=item(p,meta,act,online);
    });
    try{var _inv=await sb.from('profiles').select('id,display_name,avatar,invited_at').eq('invited_by',me.id);
    if(_inv.data&&_inv.data.length){h+='<h4>我邀請的人（'+_inv.data.length+'）</h4>';
     _inv.data.forEach(function(p){h+=item(p,'帳號 '+esc(String(p.id).slice(0,8))+'… · '+(_inv&&p.invited_at?new Date(p.invited_at).toLocaleString('zh-TW'):'')+' · 已發 500 樂幣','',false)})}}catch(e){}
    if(pendingOut.length){
      h+='<h4>已送出申請</h4>';
      pendingOut.forEach(function(r){h+=item(profs[r.addressee],'等待對方接受','',false)});
    }
    if(!myRoom)h+='<p class="frSub" style="margin-top:14px">開好房間後，這裡會出現「邀進房」按鈕。好友顯示離線也能邀，他上線 10 分鐘內會收到。</p>';else{var _st2=roomInviteState();if(_st2.max)h+='<p class="frSub" style="margin-top:14px">目前房間 '+(_st2.count||0)+'/'+_st2.max+' 人'+(_st2.count>=_st2.max?'，已滿不可再邀。':'，點在線好友的「邀進房」即可。')+'</p>'}
    body.innerHTML=h;
    $('frAdd').onclick=addFriend;
    $('frCode').addEventListener('keydown',function(e){if(e.key==='Enter')addFriend()});
    Array.prototype.forEach.call(body.querySelectorAll('[data-acc]'),function(b){
      b.onclick=async function(){b.disabled=true;
        await sb.from('friendships').update({status:'accepted'})
          .eq('requester',b.dataset.acc).eq('addressee',me.id);poll();render()};});
    Array.prototype.forEach.call(body.querySelectorAll('[data-dec]'),function(b){
      b.onclick=async function(){b.disabled=true;
        await sb.from('friendships').delete()
          .eq('requester',b.dataset.dec).eq('addressee',me.id);poll();render()};});
    Array.prototype.forEach.call(body.querySelectorAll('[data-dm]'),function(b){
      b.onclick=function(){modal.className='frModal';
        if(window.LePrivateChat)LePrivateChat.open(b.dataset.dm)};});
    Array.prototype.forEach.call(body.querySelectorAll('[data-invite]'),function(b){
      b.onclick=async function(){b.disabled=true;b.textContent='已邀請';
        var _pw=roomInviteState().pw||null;var _g=inviteGame();
        var r=await sb.from('invites').insert({from_id:me.id,to_id:b.dataset.invite,game:_g,room_code:myRoom,room_pw:_pw});
        if(r.error)r=await sb.from('invites').insert({from_id:me.id,to_id:b.dataset.invite,game:_g,room_code:myRoom});
        if(r.error){b.disabled=false;b.textContent='邀進房';alert('邀請失敗：'+(r.error.message||'稍後再試'))}};});
    Array.prototype.forEach.call(body.querySelectorAll('[data-join]'),function(b){
      b.onclick=function(){if(!leaveGuard())return;var p=b.dataset.join.split(':');
        topNav(p[0]==='room'?('index.html?join='+encodeURIComponent(p[1])+'&auto=1'):((GAMES[p[0]]||GAMES.hub).file+'?room='+encodeURIComponent(p[1])))};});
  }catch(e){
    body.innerHTML='<div class="frEmpty">'+(setupNeeded?'好友功能準備中，資料庫還沒開通。':'載入失敗，稍後再試。')+'</div>';
  }
  /* 面板開著時每 8 秒刷新在線狀態（好友剛上線不用關掉重開）；
     正在輸入好友碼就不刷，避免打到一半被清掉 */
  clearTimeout(render._t);
  var again=function(){
    if(modal.className.indexOf('open')<0)return;
    var fc=$('frCode');
    if(fc&&(document.activeElement===fc||fc.value.trim())){render._t=setTimeout(again,8000);return}
    render();
  };
  render._t=setTimeout(again,8000);
}
async function addFriend(){
  var q=$('frCode').value.trim(),msg=$('frMsg');
  if(!q){msg.textContent='先輸入好友碼或名字';return}
  msg.textContent='搜尋中…';
  try{
    var r=await sb.from('profiles').select('id,display_name,friend_code')
      .or('friend_code.eq.'+q.toUpperCase()+',display_name.eq.'+q.replace(/[,()]/g,'')).limit(5);
    if(r.error)throw r.error;
    var list=(r.data||[]).filter(function(p){return p.id!==me.id});
    if(!list.length){msg.textContent='找不到這個人，確認好友碼或名字';return}
    var target=list[0];
    var exist=await sb.from('friendships').select('*')
      .or('and(requester.eq.'+me.id+',addressee.eq.'+target.id+'),and(requester.eq.'+target.id+',addressee.eq.'+me.id+')');
    if(exist.data&&exist.data.length){
      var e0=exist.data[0];
      if(e0.status==='accepted'){msg.textContent='你們已經是好友了';return}
      if(e0.requester===me.id){msg.textContent='已經送出申請，等對方接受';return}
      await sb.from('friendships').update({status:'accepted'})
        .eq('requester',target.id).eq('addressee',me.id);
      msg.textContent='對方也申請過你，直接成為好友！';render();return;
    }
    var ins=await sb.from('friendships').insert({requester:me.id,addressee:target.id,status:'pending'});
    if(ins.error)throw ins.error;
    msg.textContent='已送出申請給 '+target.display_name+'，等對方接受';
    setTimeout(render,600);
  }catch(e){
    msg.textContent=isMissing(e)?'好友功能準備中，資料庫還沒開通':'失敗了，稍後再試';
  }
}
window.LeFriends={open:function(){modal.className='frModal open';render()}};
window.LeSyncTitle=function(title){
 if(!me||!sb||setupNeeded)return;
 try{sb.from('profiles').update({title:title}).eq('id',me.id).then(function(r){
  if(!r.error&&myProfile)myProfile.title=title;},function(){});}catch(e){}
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
