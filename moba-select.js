/* 樂遊戲平台共用 MOBA 選角 + 稱號自由組合（2026-12-16 UI 線）
   選角邏輯（範例 demo-select 已驗證）：卡片牆點角色 → 全屏詳情左右滑造型大圖
   （便宜到貴、活動限定標籤）→ 按「穿戴」套用。下方不放小預覽圖列。
   穿戴按鈕五狀態：✓已穿戴 / 穿戴「X」 / 購買 N 樂幣 / 樂幣不足（需 N）/ 活動限定・尚未解鎖。
   購買與穿戴分開：買完留在詳情，按鈕變「穿戴」再按才套用（同範例）。
   各遊戲用 adapter 提供 getState/onBuy/onWear，存檔鍵與選角函式仍用各遊戲原本的，
   本檔不碰任何遊戲數值；造型純外觀。 */
(function(){
"use strict";
if(window.LeMoba)return;
function esc(s){return String(s==null?"":s).replace(/[&<>\"']/g,function(c){
 return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}

/* ---------- 共用樣式（卡片牆 + 詳情 + 稱號） ---------- */
var css=[
".lm-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px}",
".lm-tools .lm-sp{flex:1}",
".lm-coin{background:#1d1b28;border:1px solid #4a3f78;border-radius:999px;padding:6px 14px;font-weight:700;color:#cdbfff;font-size:14px;white-space:nowrap}",
".lm-toggle{border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:7px 14px;color:#b9b4d0;background:rgba(255,255,255,.04);cursor:pointer;font:inherit;font-size:14px;white-space:nowrap}",
".lm-toggle.on{background:#5b3df0;color:#fff;border-color:#5b3df0;font-weight:700}",
".lm-search{flex:1 1 160px;min-width:0;padding:10px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#eceaf2;font:inherit;font-size:15px}",
".lm-cats{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 12px}",
".lm-cat{border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:7px 15px;color:#a49ec0;background:rgba(255,255,255,.04);cursor:pointer;font:inherit;font-size:14px}",
".lm-cat.on{background:linear-gradient(90deg,#5b3df0,#7a52ff);color:#fff;font-weight:700;border-color:#7a52ff;box-shadow:0 4px 16px rgba(91,61,240,.45)}",
".lm-wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:14px;align-content:start}",
"@media(max-width:640px){.lm-wall{grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:11px}}",
".lm-card{position:relative;border-radius:14px;overflow:hidden;background:#1a1924;border:2px solid rgba(255,255,255,.09);padding:0;text-align:left;cursor:pointer;color:#eceaf2;font:inherit;transition:transform .15s,border-color .15s;width:100%}",
".lm-card:hover{transform:translateY(-3px)}",
".lm-card.sel{border-color:#8b6cff;box-shadow:0 0 0 2px rgba(139,108,255,.5),0 10px 26px rgba(0,0,0,.5)}",
".lm-card>img{width:100%;aspect-ratio:3/4.1;object-fit:cover;object-position:50% 18%;display:block;background:#232130}",
".lm-card .lm-meta{padding:9px 11px 11px;background:linear-gradient(180deg,#211e30,#171622)}",
".lm-card .lm-nm{font-weight:800;font-size:16px;line-height:1.3}",
".lm-card .lm-tag{color:#b7aef0;font-size:12px;margin-top:2px;line-height:1.45}",
".lm-card .lm-skin{color:#8f8aa8;font-size:12px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
".lm-badge{position:absolute;top:8px;right:8px;z-index:2;font-size:11px;font-weight:800;letter-spacing:.06em;padding:3px 9px;border-radius:6px;background:rgba(20,16,40,.85);border:1px solid #8b6cff;color:#d9ceff}",
".lm-badge.event{color:#ffd9a8;border-color:#c98a3d;background:rgba(70,42,8,.88)}",
".lm-selmark{position:absolute;top:8px;left:8px;z-index:2;background:#5b3df0;color:#fff;font-weight:800;font-size:12px;padding:4px 10px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.45)}",
".lm-ownedn{position:absolute;left:8px;bottom:88px;z-index:2;font-size:11px;background:rgba(0,0,0,.6);padding:2px 8px;border-radius:999px;color:#d8d3ee}",
".lm-empty{color:#a49ec0;padding:26px 6px;text-align:center;grid-column:1/-1}",
/* 詳情全屏 */
"#lmDetail{position:fixed;inset:0;z-index:9985;background:#0c0c11;color:#eceaf2;display:none;flex-direction:column;font-family:inherit}",
"#lmDetail.open{display:flex}",
"#lmDetail .lm-dtop{display:flex;align-items:center;gap:14px;padding:calc(12px + env(safe-area-inset-top)) 18px 8px;max-width:1080px;width:100%;margin:0 auto;box-sizing:border-box}",
"#lmDetail .lm-back{font:inherit;font-size:15px;color:#cdbfff;border:1px solid #4a3f78;border-radius:999px;padding:7px 16px;background:none;cursor:pointer;white-space:nowrap}",
"#lmDetail h2{margin:0;font-size:21px;line-height:1.25}",
"#lmDetail .lm-role{color:#a49ec0;font-size:13px;line-height:1.45}",
"#lmDetail .lm-stage{flex:1;width:100%;max-width:1080px;margin:0 auto;display:flex;align-items:center;gap:8px;min-height:0;padding:0 6px;box-sizing:border-box}",
"#lmDetail .lm-arrow{flex:none;width:44px;height:64px;border-radius:12px;background:#1d1b28;border:1px solid rgba(255,255,255,.14);font-size:24px;color:#cdbfff;cursor:pointer;font-family:inherit}",
"#lmDetail .lm-arrow:disabled{opacity:.25;cursor:default}",
"#lmDetail .lm-carousel{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;height:100%;align-items:center;min-width:0}",
"#lmDetail .lm-carousel::-webkit-scrollbar{display:none}",
"#lmDetail .lm-slide{flex:0 0 100%;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;gap:9px;padding:4px 10px;box-sizing:border-box;max-height:100%}",
"#lmDetail .lm-slide img{height:min(54dvh,560px);max-width:92%;aspect-ratio:3/4;object-fit:cover;object-position:50% 15%;border-radius:16px;border:2px solid rgba(255,255,255,.14);background:#171622}",
"#lmDetail .lm-slide.locked img{filter:saturate(.55) brightness(.82)}",
"#lmDetail .lm-sname{font-size:19px;font-weight:800;text-align:center;line-height:1.35}",
"#lmDetail .lm-tier{font-size:12px;color:#cdbfff;border:1px solid #8b6cff;border-radius:6px;padding:2px 8px;margin-left:8px;vertical-align:2px;white-space:nowrap}",
"#lmDetail .lm-tier.event{color:#ffd9a8;border-color:#c98a3d;background:rgba(90,55,10,.35)}",
"#lmDetail .lm-sstat{color:#a49ec0;font-size:14px;text-align:center;line-height:1.5;max-width:640px}",
"#lmDetail .lm-sstat b{color:#eceaf2}",
"#lmDetail .lm-dots{display:flex;gap:7px;justify-content:center;padding:7px}",
"#lmDetail .lm-dots i{width:8px;height:8px;border-radius:50%;background:#3a3750}",
"#lmDetail .lm-dots i.on{background:#8b6cff;width:22px;border-radius:99px}",
"#lmDetail .lm-dact{display:flex;gap:12px;justify-content:center;align-items:center;flex-wrap:wrap;padding:8px 16px calc(74px + env(safe-area-inset-bottom))}",
"#lmDetail .lm-wear{min-width:min(340px,72vw);padding:15px 26px;border-radius:14px;font-size:17px;font-weight:800;background:linear-gradient(90deg,#5b3df0,#7a52ff);color:#fff;box-shadow:0 8px 24px rgba(91,61,240,.5);border:0;cursor:pointer;font-family:inherit}",
"#lmDetail .lm-wear.buy{background:linear-gradient(90deg,#8a4df0,#c04df0)}",
"#lmDetail .lm-wear:disabled{background:#2a2838;color:#8f8aa8;box-shadow:none;cursor:default}",
"#lmDetail .lm-extra{padding:14px 20px;border-radius:14px;font-size:15px;font-weight:700;background:rgba(255,255,255,.06);color:#d8ccff;border:1px solid rgba(167,139,250,.45);cursor:pointer;font-family:inherit}",
"#lmToast{position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(16px);background:#241f3d;border:1px solid #8b6cff;color:#fff;padding:11px 20px;border-radius:999px;font-weight:700;opacity:0;pointer-events:none;transition:.25s;z-index:9986;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}",
"#lmToast.show{opacity:1;transform:translateX(-50%)}",
"@media(max-height:560px){#lmDetail .lm-slide img{height:min(35dvh,420px)}#lmDetail .lm-slide{gap:5px}#lmDetail .lm-sname{font-size:16px}#lmDetail .lm-sstat{font-size:12.5px}#lmDetail .lm-dots{padding:3px}#lmDetail .lm-dact{padding-bottom:calc(64px + env(safe-area-inset-bottom))}#lmDetail .lm-wear{padding:11px 22px}}",

"#lmDetail .lm-titlebox{min-width:0;flex:1 1 auto}",
"#lmDetail .lm-spacer{flex:1 1 0;min-width:0}",
"#lmDetail .lm-role{overflow-wrap:anywhere}",
"body:has(#lmDetail.open) #frBtn{display:none!important}",
"@media(max-width:640px){"
+"#lmDetail{height:100dvh;overflow:hidden}"
+"#lmDetail .lm-dtop{display:grid;grid-template-columns:auto 1fr auto;grid-template-areas:'back spacer coin' 'title title title';gap:6px 10px;padding:calc(10px + env(safe-area-inset-top)) 12px 6px}"
+"#lmDetail .lm-back{grid-area:back}"
+"#lmDetail .lm-spacer{grid-area:spacer}"
+"#lmDetail .lm-dtop .lm-coin{grid-area:coin;justify-self:end;white-space:nowrap}"
+"#lmDetail .lm-titlebox{grid-area:title;min-width:0}"
+"#lmDetail h2{font-size:20px}"
+"#lmDetail .lm-role{font-size:12.5px;line-height:1.5;white-space:normal}"
+"#lmDetail .lm-stage{padding:0 8px 0 52px;gap:6px}"
+"#lmDetail .lm-arrow{width:38px;height:58px;flex:none}"
+"#lmDetail .lm-slide{padding:2px 4px;gap:7px}"
+"#lmDetail .lm-slide img{height:min(44dvh,520px);max-width:100%}"
+"#lmDetail .lm-sname{font-size:18px}"
+"#lmDetail .lm-sstat{font-size:13px;padding:0 4px;overflow-wrap:anywhere}"
+"#lmDetail .lm-dots{padding:5px}"
+"#lmDetail .lm-dact{padding:6px 12px calc(88px + env(safe-area-inset-bottom))}"
+"#lmDetail .lm-wear{min-width:min(340px,86vw);padding:14px 20px}"
+"}",
/* 稱號組合 */
".lm-title-preview{text-align:center;margin:4px 0 12px}",
".lm-title-pill{display:inline-block;padding:7px 18px;border-radius:999px;background:rgba(167,139,250,.22);border:1px solid #a78bfa;color:#e9d5ff;font-size:17px;font-weight:800}",
".lm-title-combo{color:#a49db5;font-size:13px;margin-top:8px}",
".lm-title-lab{font-size:13px;color:#c4b5fd;font-weight:700;letter-spacing:.08em;margin:12px 0 8px}",
".lm-chips{display:flex;flex-wrap:wrap;gap:8px}",
".lm-chip{padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:#262233;color:#eceaf2;font-size:15px;cursor:pointer;font-family:inherit}",
".lm-chip.on{border-color:#a78bfa;background:rgba(167,139,250,.28);color:#fff;font-weight:700}",
".lm-title-row{display:flex;gap:10px;justify-content:center;margin-top:16px;flex-wrap:wrap}",
".lm-title-save{padding:11px 24px;border-radius:12px;border:1px solid #a78bfa;background:#7c5cd6;color:#fff;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit}",
".lm-title-ghost{padding:11px 20px;border-radius:12px;border:1px solid rgba(167,139,250,.55);background:transparent;color:#d8ccff;font-size:15px;cursor:pointer;font-family:inherit}",
".lm-title-saved{color:#fcd34d;font-size:13px;min-height:18px;margin-top:10px;text-align:center}"
].join("\n");
var st=document.createElement("style");st.id="lmStyle";st.textContent=css;
(document.head||document.documentElement).appendChild(st);

function toast(t){
 var e=document.getElementById("lmToast");
 if(!e){e=document.createElement("div");e.id="lmToast";document.body.appendChild(e);}
 e.textContent=t;e.classList.add("show");
 clearTimeout(e._t);e._t=setTimeout(function(){e.classList.remove("show");},2300);
}

/* ---------- MOBA 詳情（左右滑造型 + 穿戴五狀態） ---------- */
var cur=null,curSkin=0,detailEl=null,lastFocus=null;
function buildDetail(){
 if(detailEl)return detailEl;
 detailEl=document.createElement("section");
 detailEl.id="lmDetail";detailEl.dataset.ab="1";detailEl.setAttribute("role","dialog");
 detailEl.setAttribute("aria-modal","true");detailEl.setAttribute("aria-label","角色造型");
 detailEl.innerHTML=
  '<div class="lm-dtop"><button class="lm-back" id="lmBack">← 返回</button>'
  +'<div class="lm-titlebox"><h2 id="lmName"></h2><div class="lm-role" id="lmRole"></div></div>'
  +'<div class="lm-spacer"></div><div class="lm-coin">◉ <span id="lmCoins">0</span> 樂幣</div></div>'
  +'<div class="lm-stage"><button class="lm-arrow" id="lmPrev" aria-label="上一套造型">‹</button>'
  +'<div class="lm-carousel" id="lmCarousel"></div>'
  +'<button class="lm-arrow" id="lmNext" aria-label="下一套造型">›</button></div>'
  +'<div class="lm-dots" id="lmDots"></div>'
  +'<div class="lm-dact" id="lmAct"><button class="lm-wear" id="lmWear"></button></div>';
 document.body.appendChild(detailEl);
 var car=detailEl.querySelector("#lmCarousel");
 car.addEventListener("scroll",function(){
  if(!cur||!car.clientWidth)return;
  var i=Math.round(car.scrollLeft/car.clientWidth);
  if(i!==curSkin&&i>=0&&i<state().skins.length){curSkin=i;sync();if(cur.onSkinChange)cur.onSkinChange(curSkin);}
 },{passive:true});
 detailEl.querySelector("#lmPrev").onclick=function(){go(curSkin-1,true);};
 detailEl.querySelector("#lmNext").onclick=function(){go(curSkin+1,true);};
 detailEl.querySelector("#lmBack").onclick=closeDetail;
 detailEl.querySelector("#lmWear").onclick=onWearClick;
 return detailEl;
}
function state(){return cur.getState();}
function statText(s,i,g){
 if(g.wornIdx===i&&g.isSelected)return "<b>穿戴中</b>・目前選用的造型";
 if(s.owned)return "<b>已擁有</b>・可直接穿戴";
 if(s.event)return "<b>活動限定</b>・尚未解鎖（活動期間取得）";
 return "未解鎖・<b>"+s.price+" 樂幣</b>・購買後才能穿戴";
}
function sync(){
 if(!cur)return;
 var g=state(),s=g.skins[curSkin];
 if(!s)return;
 detailEl.querySelector("#lmCoins").textContent=g.coins;
 detailEl.querySelector("#lmDots").innerHTML=g.skins.map(function(_,i){
  return '<i class="'+(i===curSkin?"on":"")+'"></i>';}).join("");
 Array.prototype.forEach.call(detailEl.querySelectorAll(".lm-slide"),function(el,i){
  var sk=g.skins[i];if(!sk)return;
  el.classList.toggle("locked",!sk.owned);
  el.querySelector(".lm-sstat").innerHTML=statText(sk,i,g)
   +(sk.quote?'<br>「'+esc(sk.quote)+'」':"");
 });
 detailEl.querySelector("#lmPrev").disabled=curSkin===0;
 detailEl.querySelector("#lmNext").disabled=curSkin===g.skins.length-1;
 var w=detailEl.querySelector("#lmWear");
 w.className="lm-wear";w.disabled=false;
 if(g.wornIdx===curSkin&&g.isSelected){w.textContent="✓ 已穿戴";w.disabled=true;w.dataset.state="worn";}
 else if(g.blocked){w.textContent=g.blocked;w.disabled=true;w.dataset.state="blocked";}
 else if(s.owned){w.textContent="穿戴「"+s.name+"」";w.dataset.state="wear";}
 else if(s.event){w.textContent="活動限定・尚未解鎖";w.disabled=true;w.dataset.state="event";}
 else if(g.coins<s.price){w.textContent="樂幣不足（需 "+s.price+"）";w.disabled=true;w.dataset.state="poor";}
 else{w.textContent="購買 "+s.price+" 樂幣";w.className="lm-wear buy";w.dataset.state="buy";}
}
function go(i,smooth){
 var g=state(),oldSkin=curSkin;
 curSkin=Math.max(0,Math.min(g.skins.length-1,i));
 var car=detailEl.querySelector("#lmCarousel");
 car.scrollTo({left:curSkin*car.clientWidth,behavior:smooth?"smooth":"auto"});
 sync();
 if(smooth&&curSkin!==oldSkin&&cur.onSkinChange)cur.onSkinChange(curSkin);
}
function onWearClick(){
 if(!cur)return;
 var g=state(),s=g.skins[curSkin];
 if(!s.owned){
  if(s.event||g.coins<s.price)return;
  if(cur.onBuy&&cur.onBuy(curSkin)===false){sync();return;}
  toast("已購買「"+s.name+"」，現在可以穿戴");
  sync();return;
 }
 var name=s.name,charName=cur.name;
 if(cur.onWear)cur.onWear(curSkin);
 closeDetail();
 toast("已穿戴「"+name+"」・選用 "+charName);
}
function openDetail(cfg){
 buildDetail();
 cur=cfg;lastFocus=document.activeElement;
 var g=state();
 curSkin=Math.max(0,Math.min(g.skins.length-1,
  cfg.startSkin!=null?cfg.startSkin:g.wornIdx));
 detailEl.querySelector("#lmName").textContent=cfg.name;
 detailEl.querySelector("#lmRole").textContent=cfg.sub||"";
 detailEl.querySelector("#lmCarousel").innerHTML=g.skins.map(function(s,i){
  return '<div class="lm-slide'+(s.owned?"":" locked")+'" data-lm-skin="'+i+'">'
   +'<img src="'+s.img+'" alt="'+esc(cfg.name)+"「"+esc(s.name)+'」造型大圖" decoding="async">'
   +'<div class="lm-sname">'+esc(s.name)
   +(s.tier?'<span class="lm-tier'+(s.event?" event":"")+'">'+esc(s.tier)+"</span>":"")
   +'</div><div class="lm-sstat"></div></div>';
 }).join("");
 var act=detailEl.querySelector("#lmAct");
 Array.prototype.forEach.call(act.querySelectorAll(".lm-extra"),function(b){b.remove();});
 (cfg.extraButtons||[]).forEach(function(x){
  var b=document.createElement("button");b.className="lm-extra";b.textContent=x.label;
  b.onclick=function(){closeDetail();x.fn();};act.appendChild(b);
 });
 detailEl.classList.add("open");
 try{document.dispatchEvent(new CustomEvent("le-moba-detail",{detail:{open:true}}));}catch(e){}
 if(cfg.onSlide)Array.prototype.forEach.call(
  detailEl.querySelectorAll(".lm-slide img"),function(img,i){cfg.onSlide(img,i);});
 requestAnimationFrame(function(){go(curSkin,false);});
 var back=detailEl.querySelector("#lmBack");if(back)back.focus();
}
function closeDetail(){
 if(detailEl)detailEl.classList.remove("open");
 cur=null; /* 先清狀態再發事件，音樂切換讀 isOpen() 才正確 */
 try{document.dispatchEvent(new CustomEvent("le-moba-detail",{detail:{open:false}}));}catch(e){}
 if(lastFocus&&document.contains(lastFocus)&&lastFocus.focus)lastFocus.focus();
}
document.addEventListener("keydown",function(e){
 if(!cur)return;
 if(e.key==="Escape")closeDetail();
 else if(e.key==="ArrowLeft")go(curSkin-1,true);
 else if(e.key==="ArrowRight")go(curSkin+1,true);
});

/* ---------- 稱號自由組合（上 12 × 下 12，免費） ---------- */
var UPPER=["經過巷口的","路過的","傳說中的","半夜不睡的","骰運爆棚的","北爛的",
 "被隊友賣的","剛吃飽的","一本正經的","深藏不露的","只差一骰的","看起來很強的"];
var LOWER=["菜市場大哥","桌遊店長","骰子殺手","夜貓冒險者","傳說勇者","北爛大師",
 "地城征服者","便利商店常客","規則守護者","翻桌藝術家","補刀專家","氣氛組組長"];
function parseTitle(t){
 t=String(t||"");
 for(var i=0;i<UPPER.length;i++)if(t.indexOf(UPPER[i])===0){
  var rest=t.slice(UPPER[i].length),j=LOWER.indexOf(rest);
  if(j>=0)return{u:i,l:j};}
 return null;
}
function savedCombo(){
 try{var c=JSON.parse(localStorage.getItem("leyou-title-combo")||"null");
  if(c&&UPPER[c.u]&&LOWER[c.l])return{u:c.u,l:c.l};}catch(e){}
 return parseTitle(localStorage.getItem("leyou-title"))||{u:0,l:0};
}
/* mount(el,{onSave(title)}): 即時預覽；儲存寫 leyou-title + leyou-title-combo，
   再呼叫 onSave（首頁用來同步 profiles.title 與個人頁顯示）。 */
function mountTitle(el,opts){
 opts=opts||{};
 var sel=savedCombo();
 el.innerHTML=
  '<div class="lm-title-preview"><span class="lm-title-pill" data-lm="pill"></span>'
  +'<div class="lm-title-combo" data-lm="combo"></div></div>'
  +'<div class="lm-title-lab">上段（選一個）</div><div class="lm-chips" data-lm="upper"></div>'
  +'<div class="lm-title-lab">下段（選一個）</div><div class="lm-chips" data-lm="lower"></div>'
  +'<div class="lm-title-row"><button class="lm-title-ghost" data-lm="random">🎲 隨機一組</button>'
  +'<button class="lm-title-save" data-lm="save">儲存稱號（免費）</button></div>'
  +'<div class="lm-title-saved" data-lm="saved"></div>';
 function chips(key,list,curI,fn){
  var g=el.querySelector('[data-lm="'+key+'"]');g.innerHTML="";
  list.forEach(function(t,i){
   var b=document.createElement("button");
   b.className="lm-chip"+(i===curI?" on":"");b.textContent=t;
   b.setAttribute("aria-pressed",i===curI?"true":"false");
   b.onclick=function(){fn(i);};g.appendChild(b);});
 }
 function update(msg,preview){
  chips("upper",UPPER,sel.u,function(i){sel.u=i;update();});
  chips("lower",LOWER,sel.l,function(i){sel.l=i;update();});
  var full=UPPER[sel.u]+LOWER[sel.l];
  el.querySelector('[data-lm="pill"]').textContent=full;
  el.querySelector('[data-lm="combo"]').textContent=
   "上段「"+UPPER[sel.u]+"」＋下段「"+LOWER[sel.l]+"」・共 144 種組合，免費配";
  el.querySelector('[data-lm="saved"]').textContent=msg||"";
  if(preview!==false&&opts.onPreview)opts.onPreview(full);
 }
 el.querySelector('[data-lm="random"]').onclick=function(){
  sel.u=Math.floor(Math.random()*UPPER.length);
  sel.l=Math.floor(Math.random()*LOWER.length);update();};
 el.querySelector('[data-lm="save"]').onclick=function(){
  var full=UPPER[sel.u]+LOWER[sel.l];
  try{
   localStorage.setItem("leyou-title",full);
   localStorage.setItem("leyou-title-combo",JSON.stringify(sel));
  }catch(e){}
  update("✓ 已儲存「"+full+"」");
  if(opts.onSave)opts.onSave(full);
 };
 update(null,false);
 return{get:function(){return UPPER[sel.u]+LOWER[sel.l];},refresh:function(){sel=savedCombo();update();}};
}

window.LeMoba={
 openDetail:openDetail,closeDetail:closeDetail,
 isOpen:function(){return !!cur;},
 toast:toast,esc:esc,
 title:{UPPER:UPPER,LOWER:LOWER,parse:parseTitle,mount:mountTitle}
};
})();
