/* 樂幣跨裝置同步：profiles.coins / register_bonus_claimed
   本機 leyou-coins 為即時顯示；登入後以雲端為準，之後每次本機變動推回雲端。
   遊戲頁直接 localStorage.setItem('leyou-coins') 也會被攔截同步。 */
(function(){
'use strict';
var SB_URL='https://ymrephnutyrljqnpuutr.supabase.co';
var SB_KEY='sb_publishable_5BczBPF0DKF0OEUzUcg5fA_AjlmMA_Q';
var sb=null,userId=null,ready=false,suppress=false,pushTimer=null,lastPushed=null;
var origSet=Storage.prototype.setItem;
function localCoins(){var v=parseInt(localStorage.getItem('leyou-coins')||'300',10);return isNaN(v)?300:v}
function setLocal(n){suppress=true;try{origSet.call(localStorage,'leyou-coins',String(n))}finally{suppress=false}
  var sc=document.getElementById('shopCoins');if(sc)sc.textContent='🪙 '+n+' 樂幣';}
function toast(msg){var t=document.createElement('div');t.textContent=msg;
  t.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9999;background:rgba(76,29,149,.95);color:#fff;border:1px solid rgba(196,181,253,.6);border-radius:999px;padding:12px 20px;font-weight:800;box-shadow:0 12px 32px rgba(0,0,0,.45);white-space:nowrap';
  document.body.appendChild(t);setTimeout(function(){t.remove()},3600);}
async function pushNow(){
  if(!sb||!userId||!ready)return false;
  var n=localCoins();if(n===lastPushed)return true;
  try{var r=await sb.from('profiles').update({coins:n}).eq('id',userId).select('coins').maybeSingle();
    if(!r.error&&r.data){lastPushed=r.data.coins;return true}}catch(e){}
  return false;
}
function schedulePush(){if(!ready||!userId)return;clearTimeout(pushTimer);pushTimer=setTimeout(pushNow,600)}
Storage.prototype.setItem=function(k,v){origSet.call(this,k,v);
  if(k==='leyou-coins'&&this===localStorage&&!suppress)schedulePush();};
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
    if(profile&&profile.coins!=null){
      var cloud=profile.coins;
      if(dailyPending){cloud+=100;localStorage.removeItem('leyou-daily-pending');
        await sb.from('profiles').update({coins:cloud}).eq('id',user.id).select('coins').maybeSingle();}
      setLocal(cloud);lastPushed=cloud;ready=true;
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
window.LeCoins={syncProfile:syncProfile,grantBonus:grantBonus,pushNow:pushNow,
  _state:function(){return{userId:userId,ready:ready,lastPushed:lastPushed,local:localCoins()}}};
setTimeout(init,400);
})();
