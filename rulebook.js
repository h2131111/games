/* 樂遊戲平台共用規則書：桌遊規則書形式（目標/準備/流程/勝利/常見問題）
   新遊戲比照：載入本檔後 LeRulebook.register('id',{title,pages}) 或加進下方 DATA。 */
(function(){
"use strict";
var DATA={
"di-cheng-zui-pao-tuan":{title:"異界冒險團",sub:"👥 6–8 人（少人也可）　⏱ 30 分–3 小時",pages:[
 {t:"🎯 目標",rows:[["📖","跟隊友跑完一本劇本"],["🎭","選擇會被記住，結局跟著變"],["🏆","拚好結局，也可能苦結局"]]},
 {t:"🧰 準備",rows:[["💾","選儲存格（5 格，不同團分開）"],["🔢","房主建房，把房號給朋友"],["🗺️","選劇本 → 選英雄"],["👗","造型純外觀，不影響數值"]]},
 {t:"🔄 回合流程",rows:[["👀","先看這一幕的故事"],["✋","大家同時選行動，也可自由打字"],["🎲","擲骰判定，成功失敗都有戲"],["⚔️","戰鬥／探索 → 戰利品三選一"],["➡️","進下一幕，直到結局"]]},
 {t:"🏆 勝利條件",rows:[["🏁","跑到劇本結局"],["⭐","線索拿越多、選擇越對，好結局"],["💰","等級／金幣／裝備保留在該格"]]},
 {t:"❓ 常見問題",rows:[["⏸️","中途停？同格繼續，依帳號 ID 接回角色"],["✏️","改名沒關係，ID 不變不會接錯"],["🪙","金幣是遊戲內；樂幣是平台幣"],["👥","人少也能玩，難度依人數調整"]]}]},
"he-zuo-tao-tuo":{title:"鐘樓公館",sub:"👥 2–8 人（單人可）　⏱ 45–70 分鐘",pages:[
 {t:"🎯 目標",rows:[["🏰","合作解謎，在時間內逃出公館"],["🧩","九段真相拼齊，知道秘密"]]},
 {t:"🧰 準備",rows:[["💾","選儲存格（5 格，不同團分開）"],["🔢","房主建房，把 4 位房號給朋友"],["🎚️","選難度：入門／標準／專家"],["🎭","選角色，能力強但有代價"]]},
 {t:"🔄 回合流程",rows:[["🔍","各房間搜查，拿物品"],["🗣️","線索唸出來，交叉排除"],["🧩","兩件物品可組合（背包點兩件）"],["🔵","藍墨水是假線索，別被騙"],["🤝","最後同步機關，全員配合"]]},
 {t:"🏆 勝利條件",rows:[["🚪","時間內逃出＝勝利"],["🪙","剩越多時間，樂幣越多"],["⏰","時間到沒逃出＝失敗"]]},
 {t:"❓ 常見問題",rows:[["🗝️","有些道具沒用，廢鑰匙也撿得到"],["💡","卡住可用提示，扣時間"],["👥","人少自動補時"],["🎒","隊友看不到你的背包，拿到要說"],["⏸️","中途停？同格接續，依 ID 接回角色"]]}]},
"qia-pai-dui-zhan":{title:"刃與契",sub:"👥 2–4 人　⏱ 約 15 分鐘",pages:[
 {t:"🎯 目標",rows:[["⚔️","把對手生命打到 0"],["👑","混戰：最後存活者贏"],["🤝","2v2：滅掉對方全隊贏"]]},
 {t:"🧰 準備",rows:[["💾","選儲存格（存團設定）"],["🎭","選牌手，每人 26 張專屬牌"],["🔀","選混戰或 2v2（房間點「換隊」選隊）"],["🤖","AI 可加：弱／中／強"]]},
 {t:"🔄 回合流程",rows:[["🃏","回合開始抽 2 張，能量 +1 回滿"],["👆","點手牌先預覽，按「打出」才出"],["🐺","有召喚物擋著，先清隨從才能打英雄"],["🔥","一回合出第 3 張起，連鎖 +2"],["🌋","場地每 3 輪自動換，先看預告"],["⏭️","按「結束回合」換人"]]},
 {t:"🏆 勝利條件",rows:[["👑","混戰最後存活"],["🤝","2v2 對方全倒"],["🪙","贏得樂幣，對手越多越多"]]},
 {t:"❓ 常見問題",rows:[["🛡️","護盾上限 15"],["🎯","寫「直接攻擊英雄」的牌可越過隨從"],["🧲","嘲諷隨從在場，必須先打它"],["📚","牌庫抽完會受疲勞傷害"],["👗","造型純外觀，不影響數值"]]}]},
"kai-fang-tan-suo":{title:"遠岸旅人",sub:"👥 1–6 人合作探索",pages:[
 {t:"🎯 目標",rows:[["🧭","在異世界自由探索"],["🏆","完成任務／命運／史詩任一勝利"],["🌍","一層一世界，往下一層前進"]]},
 {t:"🧰 準備",rows:[["💾","選儲存格（5 格，不同團分開）"],["🔢","房主建房，把房號給朋友"],["🎭","選旅人（無造型，專心探索）"],["🤖","人不夠可加 AI 隊友"]]},
 {t:"🔄 回合流程",rows:[["🖼️","看地點圖，點右邊 6 個行動"],["🧭","點羅盤 N／E／S／W 直接移動"],["🎲","挑戰骰放進影響格，隊友可幫忙"],["🃏","卡牌吸收骰子變強，可花增幅觸發技能"],["🎒","點左上數值開裝備頁"]]},
 {t:"🏆 勝利條件",rows:[["✅","任務勝利／命運勝利／史詩勝利"],["➡️","贏了可選：下一層／停留／結算"]]},
 {t:"❓ 常見問題",rows:[["🩸","血／士氣／時間歸零，女神先救一次"],["💀","第二次歸零還沒贏＝敗北"],["🌀","異界口袋全隊共用，隔空傳物資"],["❔","沒去過的城市只顯示「？？？」"],["⏸️","中途停？同格繼續，依 ID 接回角色"]]}]}
};
var cur=null,page=0;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function css(){
 if(document.getElementById("rbCss"))return;
 var st=document.createElement("style");st.id="rbCss";
 st.textContent=
 "#rbBtn{position:fixed;left:0;top:42%;z-index:99990;background:rgba(24,20,38,.92);color:#e9e4ff;border:1px solid #7c5cff;border-left:none;border-radius:0 14px 14px 0;padding:10px 8px;font-size:14px;font-weight:800;writing-mode:vertical-rl;letter-spacing:.2em;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.5)}"+
 "#rbMask{position:fixed;inset:0;z-index:99991;background:rgba(5,4,12,.72);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box}"+
 "#rbCard{background:#171423;color:#f2efff;border:1px solid #7c5cff;border-radius:18px;width:min(440px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.6);overflow:hidden}"+
 "#rbHead{padding:14px 16px 8px;position:relative}#rbHead h3{margin:0;font-size:21px}#rbHead p{margin:4px 0 0;color:#b9b0d9;font-size:14px}"+
 "#rbX{position:absolute;right:10px;top:10px;background:none;border:none;color:#cfc6ff;font-size:22px;cursor:pointer;padding:6px}"+
 "#rbTabs{display:flex;gap:6px;padding:6px 12px;flex-wrap:wrap}#rbTabs button{flex:1;background:#241e3d;color:#cfc6ff;border:1px solid #463a75;border-radius:10px;padding:8px 2px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}"+
 "#rbTabs button.on{background:#7c5cff;color:#fff;border-color:#7c5cff}"+
 "#rbBody{padding:8px 16px 4px;overflow-y:auto}#rbBody h4{margin:4px 0 10px;font-size:18px}"+
 ".rbRow{display:flex;gap:10px;align-items:flex-start;background:#201a36;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:16px;line-height:1.45}"+
 ".rbRow span:first-child{font-size:20px;line-height:1.2}"+
 "#rbFoot{display:flex;align-items:center;gap:10px;padding:10px 14px 14px}"+
 "#rbFoot button{background:#2a2247;color:#fff;border:1px solid #7c5cff;border-radius:12px;padding:10px 18px;font-size:16px;font-weight:800;cursor:pointer}"+
 "#rbFoot button:disabled{opacity:.35}#rbDots{flex:1;text-align:center;color:#8f84bd;letter-spacing:.35em;font-size:13px}";
 document.head.appendChild(st);
}
function render(){
 var m=document.getElementById("rbMask");if(!m||!cur)return;
 var p=cur.pages[page];
 m.querySelector("#rbTabs").innerHTML=cur.pages.map(function(x,i){
  return '<button data-rb-tab="'+i+'" class="'+(i===page?"on":"")+'">'+esc(x.t)+"</button>"}).join("");
 m.querySelector("#rbBody").innerHTML="<h4>"+esc(p.t)+"</h4>"+p.rows.map(function(r){
  return '<div class="rbRow"><span>'+esc(r[0])+"</span><span>"+esc(r[1])+"</span></div>"}).join("");
 m.querySelector("#rbPrev").disabled=page===0;
 m.querySelector("#rbNext").disabled=page===cur.pages.length-1;
 m.querySelector("#rbDots").textContent=cur.pages.map(function(_,i){return i===page?"●":"○"}).join("");
 m.querySelectorAll("[data-rb-tab]").forEach(function(b){b.onclick=function(){page=+b.dataset.rbTab;render()}});
}
function open(id){
 var d=DATA[id]||cur;if(!d)return;cur=d;page=0;css();
 close();
 var m=document.createElement("div");m.id="rbMask";
 m.innerHTML='<div id="rbCard"><div id="rbHead"><h3>📖 《'+esc(d.title)+'》規則書</h3><p>'+esc(d.sub||"")+'</p><button id="rbX" aria-label="關閉">✕</button></div>'+
 '<div id="rbTabs"></div><div id="rbBody"></div>'+
 '<div id="rbFoot"><button id="rbPrev">‹ 上一頁</button><div id="rbDots"></div><button id="rbNext">下一頁 ›</button></div></div>';
 document.body.appendChild(m);
 m.querySelector("#rbX").onclick=close;
 m.onclick=function(e){if(e.target===m)close()};
 m.querySelector("#rbPrev").onclick=function(){if(page>0){page--;render()}};
 m.querySelector("#rbNext").onclick=function(){if(page<cur.pages.length-1){page++;render()}};
 var sx=null;
 m.addEventListener("touchstart",function(e){sx=e.touches[0].clientX},{passive:true});
 m.addEventListener("touchend",function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;sx=null;
  if(dx<-45&&page<cur.pages.length-1){page++;render()}else if(dx>45&&page>0){page--;render()}},{passive:true});
 render();
}
function close(){var m=document.getElementById("rbMask");if(m)m.remove()}
function mount(id){
 if(!DATA[id]||document.getElementById("rbBtn"))return;css();
 var b=document.createElement("button");b.id="rbBtn";b.textContent="📖 規則書";
 b.setAttribute("aria-label","開啟遊戲規則書");
 b.onclick=function(){open(id)};
 document.body.appendChild(b);
}
window.LeRulebook={register:function(id,d){DATA[id]=d;mount(id)},open:open,close:close,data:DATA};
function auto(){
 var f=(location.pathname.split("/").pop()||"").replace(/\.html$/,"");
 if(DATA[f])mount(f);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",auto);else auto();
})();
