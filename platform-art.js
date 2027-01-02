/* platform-art.js 2026-12-19 美術拉齊（平台層）
   範例方向（使用者已確認）：日系低對比場景圖＋半透明深紫面板＋金邊＋四角花紋。
   平台色調保留深紫金（加暖琥珀/深青陰影，不全紫）；各遊戲本體不動。 */
(function(){"use strict";
var BG=(function(){try{return new URL("lobby-img-webp/platform-art-bg.webp?v=20270101e4",document.currentScript.src).href}catch(e){return "lobby-img-webp/platform-art-bg.webp?v=20270101e4"}})();
var css=[
/* ---- 共用金邊花紋框 ---- */
".sheet,#leNavSheet .sheet{position:relative;border:1px solid rgba(216,179,106,.65)!important;",
"background:linear-gradient(180deg,rgba(30,22,52,.90),rgba(22,16,40,.96) 42%,rgba(18,13,34,.98)),url("+BG+") center -40px/cover no-repeat!important;",
"box-shadow:inset 0 0 0 1px rgba(255,230,170,.14),0 18px 44px rgba(0,0,0,.6)!important}",
".sheet::before,#leNavSheet .sheet::before{content:\"\";position:absolute;inset:7px;border:1px solid rgba(216,179,106,.32);border-radius:14px;pointer-events:none;z-index:1}",
".sheet::after,#leNavSheet .sheet::after{content:\"\";position:absolute;inset:7px;pointer-events:none;z-index:1;opacity:.9;background:",
"linear-gradient(#e6c87e,#e6c87e) left top/46px 2px,linear-gradient(#e6c87e,#e6c87e) left top/2px 46px,",
"linear-gradient(#e6c87e,#e6c87e) right top/46px 2px,linear-gradient(#e6c87e,#e6c87e) right top/2px 46px,",
"linear-gradient(#e6c87e,#e6c87e) left bottom/46px 2px,linear-gradient(#e6c87e,#e6c87e) left bottom/2px 46px,",
"linear-gradient(#e6c87e,#e6c87e) right bottom/46px 2px,linear-gradient(#e6c87e,#e6c87e) right bottom/2px 46px;background-repeat:no-repeat}",
".sheet h3,#leNavSheet h3{color:#fff6df;letter-spacing:.08em;text-shadow:0 2px 8px #000;padding-bottom:10px;margin-bottom:14px;",
"border-bottom:1px solid transparent;border-image:linear-gradient(90deg,transparent,rgba(216,179,106,.75),transparent) 1}",
".sheet h4{color:#e8dcc0!important;letter-spacing:.1em}",
".sheet input,.sheet textarea,.sheet select{border-color:rgba(216,179,106,.45)!important;background:rgba(16,12,30,.88)!important;color:#fff!important}",
".sheet input:focus,.sheet textarea:focus{border-color:#d8b36a!important;box-shadow:0 0 0 2px rgba(216,179,106,.25)}",
"#doLogin,#saveProfile,#fbSend,#cropOk{background:linear-gradient(180deg,#a87c3a,#6b4c2a)!important;border:1px solid #e6c87e!important;color:#fff!important;",
"box-shadow:inset 0 1px 0 rgba(255,240,200,.45),0 6px 16px rgba(0,0,0,.4)!important;letter-spacing:.12em}",
"#cancelLogin,#cancelProfile,#shopClose,#fbCancel,#cropCancel{background:rgba(16,12,30,.85)!important;border:1px solid rgba(216,179,106,.45)!important;color:#e8dcc0!important}",
"#leNavSheet .row{background:rgba(24,18,44,.78)!important;border:1px solid rgba(216,179,106,.38)!important;color:#f3ecd9!important}",
"#leNavSheet .row:active{background:rgba(58,45,94,.9)!important}",
".modal{background:rgba(10,8,20,.66)!important;backdrop-filter:blur(3px)}",
/* 註冊頭像：角色圖方框（emoji 圓圈退場） */
".avas{display:grid!important;grid-template-columns:repeat(4,1fr);gap:10px}",
".avas button{width:100%!important;height:auto!important;aspect-ratio:1;border-radius:14px!important;border:2px solid rgba(216,179,106,.35)!important;",
"background:#2f2115!important;padding:0;overflow:hidden;cursor:pointer}",
".avas button img{width:100%;height:100%;object-fit:cover;object-position:center 18%;display:block}",
".avas button.on{border-color:#e6c87e!important;box-shadow:0 0 0 2px rgba(230,200,126,.55),0 6px 16px rgba(0,0,0,.45)}",
".ava-grid button{border:2px solid rgba(216,179,106,.3)!important;background:#2f2115!important}",
".ava-grid button.on{border-color:#e6c87e!important;box-shadow:0 0 0 2px rgba(230,200,126,.5)}",
/* ---- 大廳（index） ---- */
".rlcard{background:linear-gradient(180deg,rgba(34,26,58,.80),rgba(24,18,44,.92)),url("+BG+") center 18%/cover no-repeat!important;",
"border:1px solid rgba(216,179,106,.6)!important;box-shadow:inset 0 0 0 1px rgba(255,230,170,.16),inset 0 0 0 7px rgba(216,179,106,.10),0 14px 34px rgba(0,0,0,.5)!important;backdrop-filter:blur(3px)}",
".rlcard h2{color:#fff6df;letter-spacing:.06em}",
".rlrow input{border-color:rgba(216,179,106,.45)!important;background:rgba(16,12,30,.88)!important}",
".rlbtn{background:linear-gradient(180deg,#a87c3a,#6b4c2a)!important;border:1px solid #e6c87e!important;box-shadow:inset 0 1px 0 rgba(255,240,200,.45),0 6px 16px rgba(0,0,0,.4)!important;letter-spacing:.1em}",
".rlbtn.ghost{background:rgba(16,12,30,.85)!important;border:1px solid rgba(216,179,106,.5)!important;color:#e8dcc0!important}",
".rlbtn:disabled{background:rgba(51,45,71,.85)!important;border-color:rgba(216,179,106,.25)!important;color:#a99ccf!important}",
".cover{border:1px solid rgba(216,179,106,.6)!important;box-shadow:inset 0 0 0 1px rgba(255,230,170,.18),0 20px 48px rgba(0,0,0,.6)!important}",
"#enterBtn,#loginBtn{background:linear-gradient(180deg,#a87c3a,#6b4c2a)!important;border:1px solid #e6c87e!important;",
"box-shadow:inset 0 1px 0 rgba(255,240,200,.45),0 8px 22px rgba(0,0,0,.45)!important}",
".arrow{border-color:rgba(216,179,106,.55)!important;background:rgba(24,18,44,.8)!important;color:#e8dcc0!important}",
".lrRoom{background:linear-gradient(135deg,rgba(38,29,64,.92),rgba(24,18,44,.95))!important;border:1px solid rgba(216,179,106,.45)!important;",
"box-shadow:inset 0 0 0 1px rgba(255,230,170,.10),0 10px 26px rgba(0,0,0,.45)!important}",
".lrRoom>img{border:1px solid rgba(216,179,106,.5)}",
".lrJoin{background:linear-gradient(180deg,#a87c3a,#6b4c2a)!important;border:1px solid #e6c87e!important}",
".lrChip{border-color:rgba(216,179,106,.4)!important;background:rgba(24,18,44,.85)!important}",
".lrChip.on{background:#6b4c2a!important;border-color:#e6c87e!important}",
".search input{border-color:rgba(216,179,106,.4)!important;background:rgba(18,14,34,.82)!important}",
"#shopBtn,#fbBtn{border-color:rgba(216,179,106,.65)!important;background:rgba(30,22,52,.92)!important;color:#e8dcc0!important}",
/* ---- 房間頁（room-test）場景＋金邊 ---- */
"#bgArt{background-image:url("+BG+")!important;background-position:center 22%!important}",
"#bgArt::after{background:linear-gradient(180deg,rgba(20,14,38,.16),rgba(20,14,38,.52) 36%,rgba(16,12,30,.88) 72%,rgba(13,10,22,.97)),",
"radial-gradient(720px 340px at 50% -80px,rgba(216,179,106,.20),transparent 70%),radial-gradient(560px 300px at 88% 108%,rgba(38,84,84,.28),transparent 70%)!important}",
".orb{display:none!important}",
"#scrHome h1{color:#fff6df;letter-spacing:.14em;text-shadow:0 2px 12px #000,0 0 22px rgba(216,179,106,.35)}",
"#scrHome .sub{color:#f0e6cf;text-shadow:0 1px 8px #000}",
".card{background:rgba(34,26,58,.84)!important;border:1px solid rgba(216,179,106,.6)!important;border-radius:18px;",
"box-shadow:inset 0 0 0 1px rgba(255,230,170,.16),inset 0 0 0 7px rgba(216,179,106,.10),0 14px 34px rgba(0,0,0,.5)!important;backdrop-filter:blur(4px)}",
".card label{color:#d8c493;letter-spacing:.12em;font-size:13px}",
".inp{border-color:rgba(216,179,106,.45)!important;background:rgba(16,12,30,.9)!important}",
".inp:focus{border-color:#d8b36a!important;box-shadow:0 0 0 2px rgba(216,179,106,.25)}",
".big{background:linear-gradient(180deg,#a87c3a,#6b4c2a)!important;border:1px solid #e6c87e!important;letter-spacing:.14em;",
"box-shadow:inset 0 1px 0 rgba(255,240,200,.45),0 8px 20px rgba(0,0,0,.45)!important}",
".ghost{background:rgba(16,12,30,.85)!important;border:1px solid rgba(216,179,106,.5)!important;color:#e8dcc0!important}",
".badge{background:rgba(58,45,94,.9)!important;border:1px solid rgba(216,179,106,.6);color:#fff6df!important}",
"#invitePanel{background:linear-gradient(180deg,rgba(30,22,52,.96),rgba(20,15,38,.98))!important;border-left:1px solid rgba(216,179,106,.55)!important}",
".chatSheet{background:linear-gradient(180deg,rgba(28,21,50,.98),rgba(18,14,34,.99))!important;border-right:1px solid rgba(216,179,106,.5)!important}",
"#topbar{background:rgba(24,18,44,.9)!important;border-bottom:1px solid rgba(216,179,106,.4)!important}",
/* 直屏：場景露上半、面板在下（範例構圖） */
"@media (orientation:portrait){#scrHome{padding-top:21dvh}#scrHome .card{margin-bottom:12px}}",
/* ---- 橫屏版面：大廳雙欄、房間雙卡/雙欄，不再上擠下空 ---- */
"@media (orientation:landscape) and (max-height:540px){",
" header{max-width:1180px}.search{max-width:1180px}",
" .rl{float:left;width:44%;max-width:none;margin:8px 0 0;padding:0 8px 0 18px}",
" .stage{margin:8px 0 0 44%;max-width:none;padding:0 18px 0 8px}",
" .slide{padding:2px 8px}.cover{height:calc(100dvh - 196px)!important;min-height:150px}",
" .bar{padding:6px 8px 0}#enterBtn{margin-top:6px;padding:9px 44px}.dots{margin:6px 0 2px}",
" .lobby{clear:both;max-width:1180px}",
" .rlcard{padding:12px 14px}.rlcard h2{font-size:18px}.rlsub{margin-bottom:8px}",
" .wrap{max-width:1120px!important;padding:10px 16px calc(12px + env(safe-area-inset-bottom))}",
" #scrHome{display:grid;grid-template-columns:1fr 1fr;gap:0 14px;align-items:start}",
" #scrHome h1,#scrHome .sub,#scrHome .err{grid-column:1/-1}",
" #scrHome h1{font-size:24px;margin:2px 0}#scrHome .sub{margin:0 0 10px}",
" .card{padding:14px;margin-bottom:0}",
" .sheet{width:min(560px,94vw)}",
" .modal{align-items:center}",
"}",
"/* art-patrol-2026-12-19-pm 房間建房避語音＋好友/私聊/設定/空狀態補美術 */",
"@media (orientation:portrait){#scrHome{padding-top:9dvh!important;padding-bottom:216px}}",
"@media (orientation:landscape) and (max-height:540px){#scrHome{padding-bottom:150px}#scrHome h1{font-size:21px!important}#scrHome .sub{margin:0 0 6px!important;font-size:13px}#scrHome .card{padding:11px 13px}#scrHome .card label{margin:6px 0 4px}#scrHome .inp{padding:9px 12px}#scrHome .big{padding:11px;margin-top:8px}}",
".frSheet{background:linear-gradient(180deg,rgba(30,22,52,.94),rgba(20,15,38,.98)),url("+BG+") center -60px/cover no-repeat!important;border:1px solid rgba(216,179,106,.6)!important;border-bottom:0!important;box-shadow:inset 0 0 0 1px rgba(255,230,170,.14),0 -14px 40px rgba(0,0,0,.55)!important}",
".frSheet h3{color:#fff6df;letter-spacing:.08em;padding-bottom:9px;border-bottom:1px solid transparent;border-image:linear-gradient(90deg,transparent,rgba(216,179,106,.75),transparent) 1}",
".frSheet h4{color:#e8dcc0!important;letter-spacing:.1em}",
".frSub{color:#d9cdb2!important}",
".frItem{background:rgba(24,18,44,.72);border:1px solid rgba(216,179,106,.32)!important;border-radius:14px;margin:8px 0;padding:12px 14px!important}",
".frRow input{border-color:rgba(216,179,106,.45)!important;background:rgba(16,12,30,.88)!important}",
".frBtn2{background:linear-gradient(180deg,#a87c3a,#6b4c2a)!important;border:1px solid #e6c87e!important;color:#fff!important;box-shadow:inset 0 1px 0 rgba(255,240,200,.4)}",
".frBtn2.ghost{background:rgba(16,12,30,.85)!important;border-color:rgba(216,179,106,.5)!important;color:#e8dcc0!important}",
".frEmpty{color:#e6dcc4!important;background:rgba(24,18,44,.66);border:1px dashed rgba(216,179,106,.5);border-radius:14px;padding:22px 14px!important;line-height:1.8}",
"#frInvite{background:linear-gradient(180deg,rgba(34,26,58,.97),rgba(22,16,40,.98))!important;border-color:rgba(216,179,106,.65)!important}",
".dmSheet{border-right:1px solid rgba(216,179,106,.55)!important}",
".dmEmpty{color:#e6dcc4!important;background:rgba(255,255,255,.045);border:1px dashed rgba(216,179,106,.5);border-radius:14px;padding:26px 14px!important;margin-top:14px;line-height:1.85}",
".dmFriend{background:rgba(255,255,255,.055)!important;border-color:rgba(216,179,106,.35)!important}",
".dmTabs{border-bottom-color:rgba(216,179,106,.4)!important}",
"#leNavSheet .row{border-left:3px solid rgba(216,179,106,.75)!important;font-size:15.5px;padding:13px 14px!important}",
"#shopCoins{display:inline-block;background:linear-gradient(180deg,#6b4c2a,#37255e);border:1px solid #e6c87e;border-radius:999px;padding:6px 16px;color:#ffe9bd!important;box-shadow:inset 0 1px 0 rgba(255,240,200,.4)}",
"#shopFrames,#frameGrid,.ava-grid{border:1px solid rgba(216,179,106,.32);border-radius:14px;background:rgba(16,12,30,.55)}",
"#titleGrid button,#shopTitles button,#shopBubbles button{border:1px solid rgba(216,179,106,.45)!important;background:rgba(24,18,44,.85)!important;color:#f3ecd9!important;border-radius:999px;padding:8px 14px}",
"#titleGrid button.on,#shopTitles button.on,#shopBubbles button.on{background:linear-gradient(180deg,#a87c3a,#6b4c2a)!important;border-color:#e6c87e!important;color:#fff!important}",
"#profTitle{background:rgba(216,179,106,.16)!important;color:#f0d49a!important;border:1px solid rgba(216,179,106,.55)}",
"#fbLog:empty::after{content:\"還沒有回饋紀錄\";display:block;text-align:center;color:#e6dcc4;background:rgba(24,18,44,.66);border:1px dashed rgba(216,179,106,.5);border-radius:14px;padding:18px 12px}",
"@media (prefers-reduced-motion:reduce){.sheet::after,#leNavSheet .sheet::after{opacity:.9}}"
].join("\n");
var st=document.createElement("style");st.id="platform-art-2026-12-19";st.textContent=css;
document.head.appendChild(st);

/* 註冊頭像換角色圖（原 emoji 圓圈退場）；selAva 存 hero:N，與個人頁同一套 */
function rebuildRegisterAvas(){
 var box=document.getElementById("avas");
 if(!box||!window.HERO_THUMBS||!HERO_THUMBS.length)return;
 box.innerHTML="";
 var picks=HERO_THUMBS.slice(0,8);
 window.selAva="hero:0";
 picks.forEach(function(src,i){
  var b=document.createElement("button");b.type="button";
  b.setAttribute("aria-label","選頭像 "+(i+1));
  b.innerHTML='<img alt="" src="'+src+'">';
  if(i===0)b.className="on";
  b.onclick=function(){window.selAva="hero:"+i;
   Array.prototype.forEach.call(box.children,function(x){x.className=""});b.className="on"};
  box.appendChild(b);
 });
 var lab=document.createElement("div");
 lab.textContent="選一個頭像（之後可在基本資料換）";
 lab.style.cssText="grid-column:1/-1;color:#d8c493;font-size:13px;letter-spacing:.1em";
 box.insertBefore(lab,box.firstChild);
}
/* 個人頁頭像格：移除 emoji 按鈕，只留角色圖（舊帳號 emoji 頭像仍可顯示） */
function pruneEmojiAvaGrid(){
 var grid=document.getElementById("avaGrid");if(!grid)return;
 Array.prototype.slice.call(grid.children).forEach(function(b){
  if(b.dataset&&b.dataset.v&&b.dataset.v.indexOf("hero:")!==0&&b.dataset.v.indexOf("data:")!==0)b.remove();
 });
}
function init(){rebuildRegisterAvas();pruneEmojiAvaGrid();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.__platformArt={bg:true,version:"2026-12-19"};
})();
