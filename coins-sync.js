/* 樂幣帳號雲端為準：profiles.coins（餘額）/ profiles.save_data（每日已領紀錄）
   本機 leyou-coins 只是快取；登入後以雲端為準，之後每次入帳/扣款推回雲端。
   所有遊戲共用每日紀錄 leyou-coins-daily-v1（台北日期/今日已領/次數/每日登入日），
   攔截 leyou-coins 增加自動記帳；合併取大不取小，換手機不可重領。 */
(function(){
'use strict';
var SB_URL='https://ymrephnutyrljqnpuutr.supabase.co';
var SB_KEY='sb_publishable_5BczBPF0DKF0OEUzUcg5fA_AjlmMA_Q';
var sb=null,userId=null,ready=false,suppress=false,pushTimer=null,lastPushed=null;
var origSet=Storage.prototype.setItem;
function localCoins(){var v=parseInt(localStorage.getItem('leyou-coins')||'300',10);return isNaN(v)?300:v}
function setLocal(n){suppress=true;try{origSet.call(localStorage,'leyou-coins',String(n))}finally{suppress=false}
  var sc=document.getElementById('shopCoins');if(sc)sc.textContent='🪙 '+n+' 樂幣';}
var DAILY_KEY='leyou-coins-daily-v1';
function taipeiToday(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei'}).format(new Date())}catch(e){return new Date().toISOString().slice(0,10)}}
function dailyRec(){try{var r=JSON.parse(localStorage.getItem(DAILY_KEY)||'null');if(r&&r.date===taipeiToday())return r}catch(e){}
  return{date:taipeiToday(),claimed:0,count:0,loginDate:null}}
function setDailyRec(r){suppress=true;try{origSet.call(localStorage,DAILY_KEY,JSON.stringify(r))}finally{suppress=false}}
function mergeDaily(a,b){ /* 同日取大不取小；新日期重置舊日 */
  if(!a)return b;if(!b)return a;
  if(a.date!==b.date)return a.date>b.date?a:b;
  return{date:a.date,claimed:Math.max(a.claimed||0,b.claimed||0),count:Math.max(a.count||0,b.count||0),
    loginDate:(a.loginDate===a.date||b.loginDate===b.date)?a.date:null};}
function noteAward(delta){if(!(delta>0))return;var r=dailyRec();r.claimed+=delta;r.count++;setDailyRec(r)}
async function pushDaily(){
  if(!sb||!userId||!ready)return false;
  try{var q=await sb.from('profiles').select('save_data').eq('id',userId).maybeSingle();
    var data=(q.data&&q.data.save_data&&q.data.save_data.keys)?q.data.save_data:{v:1,keys:{}};
    var cloudRec=null;try{cloudRec=JSON.parse((data.keys[DAILY_KEY]||{}).v||'null')}catch(e){}
    var merged=mergeDaily(dailyRec(),cloudRec);setDailyRec(merged);
    data.keys[DAILY_KEY]={v:JSON.stringify(merged),t:Date.now()};
    if(merged.loginDate)data.keys['leyou-daily']={v:new Date().toDateString(),t:Date.now()};
    data.updated_at=Date.now();
    var r=await sb.from('profiles').update({save_data:data}).eq('id',userId).select('save_data').maybeSingle();
    return !r.error&&!!r.data;}catch(e){return false}
}
function toast(msg){var t=document.createElement('div');t.textContent=msg;
  t.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9999;background:rgba(76,29,149,.95);color:#fff;border:1px solid rgba(196,181,253,.6);border-radius:999px;padding:12px 20px;font-weight:800;box-shadow:0 12px 32px rgba(0,0,0,.45);white-space:nowrap';
  document.body.appendChild(t);setTimeout(function(){t.remove()},3600);}
async function pushNow(){
  if(!sb||!userId||!ready)return false;
  var n=localCoins();if(n===lastPushed){pushDaily();return true}
  try{var r=await sb.from('profiles').update({coins:n}).eq('id',userId).select('coins').maybeSingle();
    if(!r.error&&r.data){lastPushed=r.data.coins;pushDaily();return true}}catch(e){}
  return false;
}
function schedulePush(){if(!ready||!userId)return;clearTimeout(pushTimer);pushTimer=setTimeout(pushNow,600)}
Storage.prototype.setItem=function(k,v){
  var before=(k==='leyou-coins'&&this===localStorage&&!suppress)?localCoins():null;
  origSet.call(this,k,v);
  if(before!=null){noteAward(localCoins()-before);schedulePush();}};
window.addEventListener('pagehide',function(){pushNow()});
document.addEventListener('visibilitychange',function(){if(document.hidden)pushNow()});

/* 登入後對帳：profile 為 profiles 列（可為 null=剛建立）。
   opts.isNewProfile=true 表示首次登入建檔（信箱驗證後），可領註冊禮。 */
async function syncProfile(client,user,profile,opts){
  opts=opts||{};if(client)sb=client;if(!sb||!user)return null;
  userId=user.id;
  try{
    if(!profile){
      var q=await sb.from('profiles').select('coins,register_bonus_claimed').eq('id',user.id).maybeSingle();
      profile=q.data||null;
    }
    var today=new Date().toDateString();
    var dailyPending=localStorage.getItem('leyou-daily-pending')===today;
    /* 每日紀錄以帳號雲端為準：別台今天領過每日登入，這台不重發 */
    var cloudDaily=null,cloudLoginToday=false;
    try{var dq=await sb.from('profiles').select('save_data').eq('id',user.id).maybeSingle();
      var dk=(dq.data&&dq.data.save_data&&dq.data.save_data.keys)||{};
      try{cloudDaily=JSON.parse((dk[DAILY_KEY]||{}).v||'null')}catch(e){}
      cloudLoginToday=(cloudDaily&&cloudDaily.loginDate===taipeiToday())||((dk['leyou-daily']||{}).v===today);
    }catch(e){}
    var mergedDaily=mergeDaily(dailyRec(),cloudDaily);
    if(cloudLoginToday){mergedDaily.loginDate=taipeiToday();
      suppress=true;try{origSet.call(localStorage,'leyou-daily',today)}finally{suppress=false}}
    setDailyRec(mergedDaily);
    if(profile&&profile.coins!=null){
      var cloud=profile.coins;
      if(dailyPending&&!cloudLoginToday){cloud+=100;
        var dr=dailyRec();dr.loginDate=taipeiToday();if(dr.claimed<100)dr.claimed=100;setDailyRec(dr);
        await sb.from('profiles').update({coins:cloud}).eq('id',user.id).select('coins').maybeSingle();}
      localStorage.removeItem('leyou-daily-pending');
      setLocal(cloud);lastPushed=cloud;ready=true;await pushDaily();
      return {coins:cloud,claimed:!!profile.register_bonus_claimed};
    }
    /* 雲端還沒幣：用本機初始化（舊帳號遷移／剛註冊），不重複發註冊禮 */
    var init=localCoins();
    var claimed=profile?!!profile.register_bonus_claimed:false;
    if(opts.isNewProfile&&!claimed){
      return await grantBonus(client,user,init);
    }
    var up=await sb.from('profiles').update({coins:init,register_bonus_claimed:true}).eq('id',user.id).select('coins,register_bonus_claimed').maybeSingle();
    if(up.data){setLocal(up.data.coins);lastPushed=up.data.coins;ready=true;
      localStorage.removeItem('leyou-daily-pending');
      return {coins:up.data.coins,claimed:true};}
    ready=true;lastPushed=init;return {coins:init,claimed:claimed};
  }catch(e){ready=true;return null}
}
/* 註冊禮 1500：雲端原子領取，claimed=false 才成功，跨裝置不重複 */
async function grantBonus(client,user,baseCoins){
  if(client)sb=client;if(!sb||!user)return null;userId=user.id;
  var base=(baseCoins!=null)?baseCoins:localCoins();
  try{
    var r=await sb.from('profiles').update({coins:base+1500,register_bonus_claimed:true})
      .eq('id',user.id).eq('register_bonus_claimed',false).select('coins').maybeSingle();
    if(r.data){
      setLocal(r.data.coins);lastPushed=r.data.coins;ready=true;
      localStorage.setItem('leyou-register-bonus-'+user.id,'1');
      localStorage.removeItem('leyou-daily-pending');
      toast('🎁 註冊成功，送你 1500 樂幣！');
      return {coins:r.data.coins,claimed:true,granted:true};
    }
    /* 已領過（別台領的）：拉雲端餘額 */
    var q=await sb.from('profiles').select('coins,register_bonus_claimed').eq('id',user.id).maybeSingle();
    if(q.data&&q.data.coins!=null){setLocal(q.data.coins);lastPushed=q.data.coins;}
    ready=true;return {coins:localCoins(),claimed:true,granted:false};
  }catch(e){
    /* 雲端失敗退回本機舊邏輯，避免註冊禮消失 */
    var k='leyou-register-bonus-'+user.id;
    if(!localStorage.getItem(k)){localStorage.setItem(k,'1');setLocal(localCoins()+1500);toast('🎁 註冊成功，送你 1500 樂幣！');}
    ready=true;schedulePush();return {coins:localCoins(),claimed:true,granted:true};
  }
}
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
  var c=await loadSb();if(!c)return;
  try{
    var s=await sb.auth.getSession();
    if(s.data.session){userId=s.data.session.user.id;
      /* 首頁 loadProfile 會自己呼叫 syncProfile；遊戲頁靠這裡 */
      if(!document.getElementById('accountHint'))await syncProfile(sb,s.data.session.user,null);
      else{ready=false;}
    }
    sb.auth.onAuthStateChange(function(ev,session){
      if(ev==='SIGNED_OUT'){userId=null;ready=false;lastPushed=null}
      else if(session&&session.user&&session.user.id!==userId){
        userId=session.user.id;
        if(!document.getElementById('accountHint'))syncProfile(sb,session.user,null);
      }
    });
  }catch(e){}
}
window.LeCoins={syncProfile:syncProfile,grantBonus:grantBonus,pushNow:pushNow,pushDaily:pushDaily,dailyRec:dailyRec,mergeDaily:mergeDaily,taipeiToday:taipeiToday,
  _state:function(){return{userId:userId,ready:ready,lastPushed:lastPushed,local:localCoins()}}};
setTimeout(init,400);
})();
