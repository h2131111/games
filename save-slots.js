/* 五儲存格共用：每款遊戲 5 格，團名＋上次遊玩＋成員帳號ID對角色。
   異界冒險團沿用它自己的 dczpt_* 槽鍵（這裡只讀寫顯示與選格）；
   其他三款存 leyou-slots-v1，data 欄放該款快照（鐘樓 G／遠岸存檔／刃團設定）。 */
(function(){
'use strict';
var KEY='leyou-slots-v1';
var GAMES={dnd:'異界冒險團',escape:'鐘樓公館',card:'刃與契',yuanan:'遠岸旅人',shop:'桌遊店爭霸戰',dice:'鍛骰之路',bell:'沉鐘戰線',nextstation:'觀光路線規劃師'};
function parse(s,d){try{var v=JSON.parse(s);return v==null?d:v}catch(e){return d}}
function store(){var s=parse(localStorage.getItem(KEY),{});return (s&&typeof s==='object')?s:{}}
function saveStore(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
function norm(n){n=parseInt(n,10);return (n>=1&&n<=5)?n:1}
function accountId(){try{var p=parse(localStorage.getItem('leyou-profile'),null);var id=p&&String(p.id||p.uid||'').trim();if(id)return id}catch(e){}
  try{var g=localStorage.getItem('leyou-guest-id');if(!g){g='guest-'+Math.random().toString(36).slice(2,10);localStorage.setItem('leyou-guest-id',g)}return g}catch(e){return ''}}
function fmtTime(ts){if(!ts)return '';var d=new Date(ts),p=function(x){return (x<10?'0':'')+x};
  return d.getFullYear()+'/'+p(d.getMonth()+1)+'/'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
/* ---- 異界：讀它自己的槽 ---- */
function dndSlots(){
  var meta=parse(localStorage.getItem('dczpt_slot_meta_v1'),{}),camp=parse(localStorage.getItem('dczpt_campaign_slots_v1'),{});
  var out={};
  for(var i=1;i<=5;i++){var m=meta[String(i)]||{},sv=camp[String(i)];
    out[i]={teamName:m.teamName||(sv&&sv.teamName)||'',lastPlayed:m.lastPlayed||(sv&&sv.savedAt)||0,
      summary:sv?((sv.advName||'冒險')+' · 場景 '+(((sv.resumeIdx||0)+1))+'/'+((sv.scenes||[]).length||'?')):'',
      players:(sv&&sv.players||[]).map(function(p){return{acct:p.acct||null,name:p.name,char:p.hero}})}}
  return out;
}
function slots(game){
  if(game==='dnd')return dndSlots();
  var s=store()[game]||{};return s.slots||{};
}
function active(game){
  if(game==='dnd')return norm(localStorage.getItem('dczpt_active_slot_v1'));
  var s=store()[game]||{};return norm(s.active);
}
function setActive(game,n){
  n=norm(n);
  if(game==='dnd'){try{localStorage.setItem('dczpt_active_slot_v1',String(n))}catch(e){} }
  var s=store();s[game]=s[game]||{slots:{}};s[game].active=n;saveStore(s);
  try{localStorage.setItem('leyou-slot-choice',JSON.stringify({game:game,slot:n,at:Date.now()}))}catch(e){}
  return n;
}
function update(game,n,patch){
  n=norm(n);var s=store();s[game]=s[game]||{slots:{}};s[game].slots=s[game].slots||{};
  var cur=s[game].slots[String(n)]||{};
  Object.keys(patch||{}).forEach(function(k){cur[k]=patch[k]});
  s[game].slots[String(n)]=cur;saveStore(s);
  if(game==='dnd'&&(patch.teamName!=null||patch.lastPlayed!=null)){
    var meta=parse(localStorage.getItem('dczpt_slot_meta_v1'),{});
    meta[String(n)]=Object.assign({},meta[String(n)]||{},
      patch.teamName!=null?{teamName:patch.teamName}:{},
      patch.lastPlayed!=null?{lastPlayed:patch.lastPlayed}:{});
    try{localStorage.setItem('dczpt_slot_meta_v1',JSON.stringify(meta))}catch(e){}
  }
  return cur;
}
function clear(game,n){
  n=norm(n);var s=store();
  if(s[game]&&s[game].slots){delete s[game].slots[String(n)];saveStore(s)}
  if(game==='dnd'){
    var camp=parse(localStorage.getItem('dczpt_campaign_slots_v1'),{});delete camp[String(n)];
    var meta=parse(localStorage.getItem('dczpt_slot_meta_v1'),{});delete meta[String(n)];
    try{localStorage.setItem('dczpt_campaign_slots_v1',JSON.stringify(camp));
        localStorage.setItem('dczpt_slot_meta_v1',JSON.stringify(meta));
        if(n===1)localStorage.removeItem('dczpt_campaign_v1')}catch(e){}
  }
}
function slot(game,n){return slots(game)[String(norm(n))]||{}}
function recordPlayers(game,n,players){
  var clean=(players||[]).filter(function(p){return p&&p.char}).map(function(p){
    return{acct:p.acct||null,name:p.name||'',char:p.char}});
  if(clean.length)update(game,n,{players:clean,lastPlayed:Date.now()});
}
/* 依帳號 ID 對角色：存檔有 ID 就只認 ID（改名/同名不接錯）；舊存檔無 ID 才退回名字 */
function charFor(game,n,acct,name){
  var list=slot(game,n).players||[],found=null;
  if(acct){list.forEach(function(p){if(p.acct&&p.acct===acct)found=p});
    if(found)return found.char;
    if(list.some(function(p){return p.acct}))return null;}
  list.forEach(function(p){if(!p.acct&&name&&p.name===name)found=p});
  return found?found.char:null;
}
/* ---- 選格彈窗（說明最少） ---- */
var cssDone=false;
function css(){if(cssDone)return;cssDone=true;var st=document.createElement('style');st.textContent=
 '.lsMask{position:fixed;inset:0;z-index:99990;background:rgba(6,4,14,.72);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box}'+
 '.lsBox{width:min(460px,100%);max-height:92vh;overflow:auto;background:#17132a;border:1.5px solid #6b5b95;border-radius:16px;padding:14px;color:#f3efff;box-sizing:border-box;font-family:inherit}'+
 '.lsBox h3{margin:0 0 10px;font-size:1.05rem}'+
 '.lsRow{display:flex;align-items:center;gap:10px;width:100%;text-align:left;cursor:pointer;color:inherit;font:inherit;background:rgba(20,16,34,.55);border:1.5px solid #554a7a;border-radius:12px;padding:9px 11px;margin:0 0 8px;box-sizing:border-box}'+
 '.lsRow.sel{border-color:#b79cff;background:rgba(139,92,246,.30);box-shadow:0 0 0 1px #b79cff inset}'+
 '.lsNo{flex:0 0 auto;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;background:#3a3350;color:#d9cffb;border:1.5px solid #6b5b95}'+
 '.lsRow.sel .lsNo{background:#7c5cd6;color:#fff}'+
 '.lsMain{flex:1;min-width:0}.lsMain b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
 '.lsMain small{display:block;opacity:.82;margin-top:2px;font-size:.82rem;line-height:1.35}'+
 '.lsTeam{display:flex;align-items:center;gap:8px;margin:2px 0 10px}'+
 '.lsTeam input{flex:1;min-width:0;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1.5px solid #554a7a;background:rgba(20,16,34,.55);color:inherit;font:inherit}'+
 '.lsBtns{display:grid;gap:8px}.lsBtns button{padding:12px;border-radius:12px;border:1.5px solid #6b5b95;background:#241d40;color:#f3efff;font:inherit;font-weight:800;cursor:pointer}'+
 '.lsBtns .go{background:#7c5cd6;border-color:#b79cff;color:#fff}'+
 '.lsBar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}'+
 '.lsBar button{padding:8px 12px;border-radius:99px;border:1.5px solid #6b5b95;background:rgba(36,29,64,.85);color:#f3efff;font:inherit;font-weight:800;cursor:pointer}';
 document.head.appendChild(st)}
function openPicker(game,opts){
  opts=opts||{};css();
  var sel=active(game),delArm=0;
  var mask=document.createElement('div');mask.className='lsMask';mask.id='lsMask';
  function close(){if(mask.parentNode)mask.parentNode.removeChild(mask)}
  function render(){
    var all=slots(game),cur=all[String(sel)]||{};
    var html='<div class="lsBox" role="dialog" aria-label="儲存格"><h3>💾 '+(GAMES[game]||game)+' · 儲存格</h3>';
    for(var i=1;i<=5;i++){var m=all[String(i)]||{};
      var title=m.teamName||(m.summary?'第 '+i+' 格':'空格');
      var sub=(m.lastPlayed?'上次 '+fmtTime(m.lastPlayed)+' · ':'')+(m.summary||'開新團');
      html+='<button type="button" class="lsRow'+(i===sel?' sel':'')+'" data-ls-slot="'+i+'"><span class="lsNo">'+i+'</span>'+
        '<span class="lsMain"><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span>'+
        '<span>'+(i===sel?'✓':'')+'</span></button>';}
    html+='<div class="lsTeam"><span>✎ 團名</span><input id="lsTeamIn" maxlength="16" placeholder="選填" value="'+esc(cur.teamName||'')+'"></div>';
    html+='<div class="lsBtns"><button type="button" class="go" id="lsGo">▶ '+(cur.summary?'繼續':'用')+'第 '+sel+' 格</button>';
    if(cur.summary||cur.teamName)html+='<button type="button" id="lsDel">'+(delArm===sel?'確定刪除第 '+sel+' 格？':'🗑 刪除第 '+sel+' 格')+'</button>';
    html+='<button type="button" id="lsCancel">取消</button></div></div>';
    mask.innerHTML=html;
    mask.querySelectorAll('[data-ls-slot]').forEach(function(b){b.onclick=function(){
      sel=norm(b.getAttribute('data-ls-slot'));delArm=0;render();}});
    var go=mask.querySelector('#lsGo');
    go.onclick=function(){
      var team=(mask.querySelector('#lsTeamIn').value||'').trim().slice(0,16);
      update(game,sel,{teamName:team});
      setActive(game,sel);close();
      if(opts.onPick)opts.onPick(sel,slot(game,sel));
    };
    var del=mask.querySelector('#lsDel');
    if(del)del.onclick=function(){if(delArm!==sel){delArm=sel;render();return}
      clear(game,sel);delArm=0;render();if(opts.onClear)opts.onClear(sel)};
    mask.querySelector('#lsCancel').onclick=function(){close();if(opts.onCancel)opts.onCancel()};
  }
  mask.onclick=function(e){if(e.target===mask){close();if(opts.onCancel)opts.onCancel()}};
  document.body.appendChild(mask);render();
  return mask;
}
/* 遊戲首頁小條：💾 第 X 格「團名」 [換格] */
function mountBar(el,game,opts){
  if(!el)return;css();opts=opts||{};
  function render(){
    var n=active(game),m=slot(game,n);
    el.className=(el.className||'')+' lsBar';
    el.innerHTML='<span style="background:rgba(10,8,20,.72);padding:6px 10px;border-radius:99px">💾 第 '+n+' 格'+(m.teamName?'「'+esc(m.teamName)+'」':'')+
      (m.lastPlayed?' · 上次 '+fmtTime(m.lastPlayed):'')+'</span>'+
      '<button type="button" data-ls-open>儲存格</button>';
    el.querySelector('[data-ls-open]').onclick=function(){
      openPicker(game,{onPick:function(s,meta){render();if(opts.onPick)opts.onPick(s,meta)},
                       onClear:function(){render()}});};
  }
  render();return render;
}
window.LeSlots={GAMES:GAMES,slots:slots,slot:slot,active:active,setActive:setActive,update:update,
  clear:clear,recordPlayers:recordPlayers,charFor:charFor,accountId:accountId,fmtTime:fmtTime,
  openPicker:openPicker,mountBar:mountBar};
})();
