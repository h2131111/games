/* 造型/存檔/戰績跨裝置同步：profiles.save_data (jsonb)
   本機 localStorage 為即時狀態；登入後與雲端合併，之後每次本機變動推回雲端。
   合併原則：擁有清單取聯集（買到的不消失）、戰績取較大值、每日紀錄取較新日期、
   其餘以最後修改時間為準（無時間紀錄時雲端為準，換手機以帳號為準）。 */
(function(){
'use strict';
var SB_URL='https://ymrephnutyrljqnpuutr.supabase.co';
var SB_KEY='sb_publishable_5BczBPF0DKF0OEUzUcg5fA_AjlmMA_Q';
var KEYS=[
 /* 大廳：頭像框/皮膚/氣泡/稱號/相簿 */
 'leyou-owned-frames','leyou-owned-skins','leyou-owned-bubbles',
 'leyou-bubble-style','leyou-bubble-text','leyou-title','leyou-title-combo','leyou-album',
 /* 三遊戲造型擁有+穿戴 */
 'dnd-outfits','leyou-skins-hezuo','leyou-skin-sel-hezuo','leyou-card-skins','leyou-card-skin-sel','leyou-dice-skins','leyou-dice-skin-sel',
 /* 異界冒險團存檔/進度/通關 */
 'dczpt_save_v1','dczpt_campaign_v1','dczpt_cleared_v1',
 'dczpt_hero_slots_v1','dczpt_campaign_slots_v1','dczpt_active_slot_v1','dczpt_slot_meta_v1',
 /* 刃與契戰績/連勝/AI難度 */
 'leyou-card-hero-stats','leyou-card-streak','leyou-card-ai-diff',
 /* 每日登入/遊玩/獎勵去重（防換裝置重領） */
 'leyou-daily','leyou-coins-daily-v1','leyou-plays','leyou-coins-awarded','leyou-coins-awards-hezuo','leyou-coins-awards-shop',
 'leyou-coins-awards-qiangdeng','leyou-coins-awards-qiangda','leyou-coins-awards-shuangxing-solo',
 'leyou-coins-awards-wugang','leyou-coins-awards-dice','leyou-coins-awards-chenzhong','leyou-coins-awards-planner','leyou-card-daily-coins','leyou-shuangxing-last-award','leyou-shuangxing-unlock',
 /* 五儲存格（四款團名/時間/成員ID/快照）＋遠岸存檔 */
 'leyou-slots-v1','leyou-yuanan-save-v1','leyou-yuanan-unlock','leyou-yuanan-skins','leyou-yuanan-skin-sel',
 /* 名字 */
 'leyou-room-name','dczpt_name'
];
var UNION={'leyou-owned-frames':1,'leyou-owned-skins':1,'leyou-owned-bubbles':1,
 'leyou-skins-hezuo':1,'leyou-card-skins':1,'leyou-dice-skins':1,'dczpt_cleared_v1':1,
 'leyou-shuangxing-unlock':1,'leyou-coins-awarded':1,'leyou-coins-awards-hezuo':1,'leyou-coins-awards-shop':1,
 'leyou-coins-awards-wugang':1,'leyou-coins-awards-dice':1,'leyou-coins-awards-chenzhong':1,'leyou-coins-awards-planner':1};
var META_KEY='leyou-save-meta';
var sb=null,userId=null,ready=false,suppress=false,pushTimer=null,lastPushedJson=null,syncing=false;
var origSet=Storage.prototype.setItem,origRemove=Storage.prototype.removeItem;
function meta(){try{return JSON.parse(localStorage.getItem(META_KEY)||'{}')}catch(e){return{}}}
function setMeta(m){suppress=true;try{origSet.call(localStorage,META_KEY,JSON.stringify(m))}finally{suppress=false}}
function touch(k){var m=meta();m[k]=Date.now();setMeta(m)}
function parse(s){try{return JSON.parse(s)}catch(e){return undefined}}
function unionVal(a,b){
  var x=parse(a),y=parse(b);
  if(Array.isArray(x)&&Array.isArray(y)){
    var seen={},out=[];x.concat(y).forEach(function(v){var s=JSON.stringify(v);if(!seen[s]){seen[s]=1;out.push(v)}});
    return JSON.stringify(out);}
  if(x&&y&&typeof x==='object'&&typeof y==='object'){
    var o={};Object.keys(y).forEach(function(k){o[k]=y[k]});
    Object.keys(x).forEach(function(k){if(x[k])o[k]=x[k];else if(!(k in o))o[k]=x[k]});
    return JSON.stringify(o);}
  return b!=null?b:a;
}
function maxDeep(a,b){
  var x=parse(a),y=parse(b);
  function mg(p,q){
    if(typeof p==='number'&&typeof q==='number')return Math.max(p,q);
    if(p&&q&&typeof p==='object'&&typeof q==='object'){
      var o={};Object.keys(q).forEach(function(k){o[k]=q[k]});
      Object.keys(p).forEach(function(k){o[k]=(k in o)?mg(p[k],o[k]):p[k]});return o;}
    return q!=null?q:p;}
  if(x===undefined||y===undefined)return b!=null?b:a;
  return JSON.stringify(mg(x,y));
}
function mergeKey(k,local,lt,cloud,ct){
  if(local==null)return{v:cloud,t:ct};
  if(cloud==null)return{v:local,t:lt};
  if(local===cloud)return{v:local,t:Math.max(lt||0,ct||0)};
  if(k==='dnd-outfits'){
    var x=parse(local)||{},y=parse(cloud)||{};
    var unlocked={};[y.unlocked||{},x.unlocked||{}].forEach(function(u){
      Object.keys(u).forEach(function(h){if(u[h])unlocked[h]=u[h]})});
    var sel={};[((lt||0)>(ct||0))?(y.sel||{}):(x.sel||{}),((lt||0)>(ct||0))?(x.sel||{}):(y.sel||{})]
      .forEach(function(s){Object.keys(s).forEach(function(h){sel[h]=s[h]})});
    return{v:JSON.stringify({unlocked:unlocked,sel:sel}),t:Math.max(lt||0,ct||0)};}
  if(UNION[k])return{v:unionVal(local,cloud),t:Math.max(lt||0,ct||0)};
  if(k==='leyou-card-hero-stats'||k==='leyou-plays')return{v:maxDeep(local,cloud),t:Math.max(lt||0,ct||0)};
  if(k==='leyou-coins-daily-v1'||k==='leyou-card-daily-coins'||/^leyou-coins-awards-/.test(k)){
    var x=parse(local),y=parse(cloud);
    if(x&&y&&typeof x==='object'&&typeof y==='object'&&x.date&&y.date){
      if(x.date!==y.date)return x.date>y.date?{v:local,t:lt}:{v:cloud,t:ct};
      var o={};Object.keys(y).forEach(function(f){o[f]=y[f]});Object.keys(x).forEach(function(f){o[f]=x[f]});
      ['claimed','got','count'].forEach(function(f){if(typeof x[f]==='number'||typeof y[f]==='number')o[f]=Math.max(x[f]||0,y[f]||0)});
      ['keys','claimed'].forEach(function(f){if(Array.isArray(x[f])||Array.isArray(y[f])){
        var seen={},arr=[];([].concat(y[f]||[],x[f]||[])).forEach(function(v){if(!seen[v]){seen[v]=1;arr.push(v)}});o[f]=arr;}});
      if(x.loginDate===x.date||y.loginDate===y.date)o.loginDate=x.date;
      return{v:JSON.stringify(o),t:Math.max(lt||0,ct||0)};}}
  if(k==='leyou-daily'){
    var dl=Date.parse(local),dc=Date.parse(cloud);
    if(!isNaN(dl)&&!isNaN(dc))return dl>=dc?{v:local,t:lt}:{v:cloud,t:ct};}
  if(k==='leyou-album'){
    var al=parse(local),ac=parse(cloud);
    if(Array.isArray(al)&&Array.isArray(ac)){
      var seen={},out=[];ac.concat(al).forEach(function(v){var s=String(v).slice(0,200);if(!seen[s]){seen[s]=1;out.push(v)}});
      return{v:JSON.stringify(out.slice(0,9)),t:Math.max(lt||0,ct||0)};}}
  return ((lt||0)>(ct||0))?{v:local,t:lt}:{v:cloud,t:ct};
}
function snapshot(){
  var m=meta(),keys={};
  KEYS.forEach(function(k){var v=localStorage.getItem(k);
    if(v!=null)keys[k]={v:v,t:m[k]||0};});
  /* 相簿太大時不推相簿，避免整包失敗拖垮造型同步 */
  if(keys['leyou-album']&&keys['leyou-album'].v.length>2000000)delete keys['leyou-album'];
  return{v:1,updated_at:Date.now(),keys:keys};
}
async function pushNow(){
  if(!sb||!userId||!ready)return false;
  var data=snapshot(),json=JSON.stringify(data.keys);
  if(json===lastPushedJson)return true;
  try{var r=await sb.from('profiles').update({save_data:data}).eq('id',userId).select('save_data').maybeSingle();
    if(!r.error&&r.data){lastPushedJson=json;return true}}catch(e){}
  return false;
}
function schedulePush(){if(!ready||!userId)return;clearTimeout(pushTimer);pushTimer=setTimeout(pushNow,800)}
Storage.prototype.setItem=function(k,v){origSet.call(this,k,v);
  if(this===localStorage&&!suppress&&KEYS.indexOf(k)>=0){touch(k);schedulePush();}};
Storage.prototype.removeItem=function(k){origRemove.call(this,k);
  if(this===localStorage&&!suppress&&KEYS.indexOf(k)>=0){touch(k);schedulePush();}};
window.addEventListener('pagehide',function(){pushNow()});
document.addEventListener('visibilitychange',function(){if(document.hidden)pushNow()});

async function syncNow(client,user){
  if(client)sb=client;if(user)userId=user.id;
  if(!sb||!userId||syncing)return null;syncing=true;
  try{
    var q=await sb.from('profiles').select('save_data').eq('id',userId).maybeSingle();
    if(q.error){ready=true;return null}
    var cloud=(q.data&&q.data.save_data&&q.data.save_data.keys)?q.data.save_data.keys:{};
    var m=meta(),changed=[];
    KEYS.forEach(function(k){
      var local=localStorage.getItem(k),c=cloud[k];
      if(!c)return;
      var merged=mergeKey(k,local,m[k]||0,c.v,c.t||0);
      if(merged.v!==local){
        suppress=true;
        try{if(merged.v==null)origRemove.call(localStorage,k);else origSet.call(localStorage,k,merged.v);}
        finally{suppress=false}
        changed.push(k);
      }
      if(merged.t)m[k]=merged.t;
    });
    setMeta(m);ready=true;
    /* 合併結果與雲端不同（本機有新東西/聯集變大）就推回 */
    var nowJson=JSON.stringify(snapshot().keys);
    if(nowJson!==JSON.stringify(cloud))await pushNow();else lastPushedJson=nowJson;
    if(changed.length){
      try{window.dispatchEvent(new CustomEvent('leyou-save-synced',{detail:{changed:changed}}))}catch(e){}
      try{if(typeof window.scan==='function')window.scan()}catch(e){}
      try{if(typeof window.renderAlbum==='function')window.renderAlbum()}catch(e){}
    }
    return{changed:changed};
  }catch(e){ready=true;return null}
  finally{syncing=false}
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
    if(s.data.session)await syncNow(sb,s.data.session.user);
    sb.auth.onAuthStateChange(function(ev,session){
      if(ev==='SIGNED_OUT'){userId=null;ready=false;lastPushedJson=null}
      else if(session&&session.user&&session.user.id!==userId)syncNow(sb,session.user);
    });
  }catch(e){}
}
window.LeSave={syncNow:syncNow,pushNow:pushNow,KEYS:KEYS,
  _state:function(){return{userId:userId,ready:ready}}};
setTimeout(init,500);
})();
