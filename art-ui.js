/* 樂遊戲平台共用美術層 2026-12-18：深色底金/銅邊單色線小圖標（依 color-icon-audit REPORT），去三色漸層高光白框、按鈕亮面 overlay 與粉邊；選中態深底金邊；✕✖❌ 豁免圖標系統、素色線條無底框圈。
   原 emoji 保留為視覺隱藏文字，textContent 不變，不破壞遊戲邏輯比對。
   只處理按鈕/標題/分頁/標籤/底欄，不動劇情文字、聊天、表情、骰面。 */
(function(){
"use strict";
if(window.__leArtUi)return;window.__leArtUi=1;
/* 主題色語意：--le-a 金/銅線、--le-b 銅邊、--le-c 圖標深底、--le-deep 陰影、--le-panel 面板深底（各遊戲調性） */
var THEMES={
'index.html':['#d8b36a','#a87f3f','#1c1826','rgba(0,0,0,.32)','rgba(36,26,56,.93)'],
'di-cheng-zui-pao-tuan.html':['#e0b45c','#9a6b2f','#2b1a0e','rgba(0,0,0,.34)','rgba(52,33,27,.94)'],
'he-zuo-tao-tuo.html':['#c9b98a','#8a7a4a','#101826','rgba(0,0,0,.36)','rgba(22,30,54,.94)'],
'qia-pai-dui-zhan.html':['#d9b36c','#9c7434','#1d1420','rgba(0,0,0,.34)','rgba(50,23,43,.94)'],
'duan-shai-zhi-lu.html':['#e0a35c','#a86a32','#2b1a0e','rgba(0,0,0,.34)','rgba(54,35,30,.87)'],
'room-test.html':['#d8b36a','#a87f3f','#1c1826','rgba(0,0,0,.32)','rgba(29,25,52,.94)']};
var _th=THEMES[(location.pathname.split('/').pop()||'index.html')]||THEMES['index.html'];
document.documentElement.classList.add('le-'+((location.pathname.split('/').pop()||'index').replace('.html','')));
['--le-a','--le-b','--le-c','--le-deep','--le-panel'].forEach(function(k,i){document.documentElement.style.setProperty(k,_th[i]);});
var css=''
+'::-webkit-scrollbar{width:0;height:0}*{scrollbar-width:none}'
+'.le-ic{display:inline-flex;align-items:center;justify-content:center;width:1.22em;height:1.22em;border-radius:28%;vertical-align:-.28em;margin-right:.32em;color:var(--le-a);box-sizing:border-box;'
+'background:var(--le-c);border:1px solid var(--le-b);'
+'box-shadow:0 1px 3px rgba(0,0,0,.35);flex:none}'
+'.le-ic svg{width:.74em;height:.74em;display:block}'
+'.le-ic .le-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
+'button,a[role=button],[role=button]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--le-b) 55%,transparent),0 3px 10px rgba(0,0,0,.28)}'
+'button:active,[role=button]:active{box-shadow:inset 0 0 0 1px var(--le-a),0 1px 5px rgba(0,0,0,.35)}'
+'button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--le-a);outline-offset:2px}'
+'input,select,textarea{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--le-b) 55%,transparent)}'
+'[class*=card],[class*=panel],[class*=sheet],[class*=modal],[class*=dialog],[class*=cover]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--le-b) 45%,transparent),0 8px 24px rgba(0,0,0,.30)}'
+'.selected,[aria-selected=true],[class*=active][class*=tab]{box-shadow:inset 0 0 0 1.5px var(--le-a)}'
+'h1,h2,h3{text-shadow:0 2px 10px rgba(0,0,0,.55)}'
+'hr{border:none;height:1px;background:linear-gradient(90deg,transparent,var(--le-b),transparent)}'
+'progress,input[type=range]{accent-color:#c9a45c}'

+'body{font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}'
+'h1,h2{letter-spacing:.06em;font-weight:900}h3{letter-spacing:.04em;font-weight:800}'
+'.le-ic{background:var(--le-c);border:1px solid var(--le-b);color:var(--le-a);box-shadow:0 1px 3px rgba(0,0,0,.35)}'
+'button,[role=button]{border-radius:14px;transition:transform .12s ease,filter .12s ease,box-shadow .12s ease}'
+'button:not(#leNav button):not(#rbBtn){background-image:none;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--le-b) 60%,transparent),0 3px 10px rgba(0,0,0,.28)}'
+'button:not(#leNav button):hover{filter:brightness(1.07)}button:not(#leNav button):active{transform:translateY(1px) scale(.99)}'
+'[class*=card],[class*=panel],[class*=sheet],[class*=modal],[class*=dialog]{border-radius:20px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--le-b) 45%,transparent),0 14px 34px rgba(0,0,0,.38)}'
+'img{border-radius:14px}'
+'input,select,textarea{border-radius:12px!important;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--le-b) 55%,transparent)!important}'
+'.selected,[aria-selected=true]{box-shadow:inset 0 0 0 1.5px var(--le-a)!important}'
+'#rbBtn{z-index:9980!important;padding:8px 5px!important;font-size:12px!important;border-radius:0 12px 12px 0!important;background:var(--le-c)!important;background-image:none!important;color:var(--le-a)!important;border:1px solid var(--le-b)!important;border-left:none!important;box-shadow:0 4px 14px rgba(0,0,0,.45)!important}'
+'html.le-room-test body{background:radial-gradient(90% 55% at 50% 0%,#6d4aa8 0%,#3b2a63 42%,#1d1836 100%)!important}'
+'@media (prefers-reduced-motion:reduce){button{transition:none}}'
/* 鍛骰方形骰面磚 2026-12-17：資源/小偷/皇冠圖標方形，因為是骰子面 */
+'html.le-duan-shai-zhi-lu .le-ic.le-real:not([data-name=coin]){background:linear-gradient(155deg,#5a3719,#38200f 70%)!important;border:2px solid #e0a35c;border-radius:18%;box-shadow:inset 0 2px 0 rgba(255,225,180,.45),inset 0 -5px 8px rgba(0,0,0,.45)!important;padding:.14em}'
+'html.le-duan-shai-zhi-lu .le-ic.le-real[data-name=thief]{background:linear-gradient(155deg,#fff8ec,#f3dfba 75%)!important}'
+'html.le-duan-shai-zhi-lu .tile .bigIc .le-ic.le-real{width:1.55em;height:1.55em;margin:0}'
/* 骰面區圖示放大填滿格子 2026-12-17 使用者：裡面的圖示不要縮小 */
+'html.le-duan-shai-zhi-lu .faces{container-type:inline-size}'
+'html.le-duan-shai-zhi-lu .face{position:relative;font-size:20px;font-size:11.5cqw;gap:2px;padding:0;line-height:1}'
+'html.le-duan-shai-zhi-lu .face .le-ic.le-real{width:96%;height:auto;aspect-ratio:1;margin:0;padding:2px;flex:none}'
+'html.le-duan-shai-zhi-lu .face .fNum{position:absolute;right:2px;bottom:2px;z-index:2;min-width:1.2em;height:1.2em;padding:0 .16em;display:flex;align-items:center;justify-content:center;background:rgba(20,10,4,.9);border:1.5px solid #e0a35c;border-radius:999px;font-size:.85em;line-height:1;color:#fff}'
+'html.le-duan-shai-zhi-lu .face.combo{font-size:14px;font-size:8cqw}'
+'html.le-duan-shai-zhi-lu .face.combo .le-ic.le-real{width:32%}'
+'html.le-duan-shai-zhi-lu .face.combo .fNum{position:static;min-width:0;height:auto;padding:0;background:none;border:none;font-size:1em}'
/* 空白面粗紅叉 2026-12-17 使用者：叉再粗一點 */
+'html.le-duan-shai-zhi-lu .face .blankX{width:94%;height:94%;display:block;flex:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))}'
/* 市場骰面數字徽章 2026-12-17 使用者核准修正版：數字放磚內右下角銅邊徽章，同自己骰子；組合面兩磚並排、小偷面補數量 */
+'html.le-duan-shai-zhi-lu .tile .bigIc{display:flex;align-items:center;justify-content:center;gap:4px;min-height:68px}'
+'html.le-duan-shai-zhi-lu .tile .bigIc .mFace{position:relative;display:inline-flex;flex:none;line-height:1}'
+'html.le-duan-shai-zhi-lu .tile .bigIc .mFace .le-ic.le-real{width:64px;height:64px;margin:0}'
+'html.le-duan-shai-zhi-lu .tile .bigIc.combo .mFace .le-ic.le-real{width:46px;height:46px}'
+'html.le-duan-shai-zhi-lu .tile .bigIc .mFace .fNum{position:absolute;right:2px;bottom:2px;z-index:2;min-width:20px;height:20px;padding:0 4px;display:flex;align-items:center;justify-content:center;background:rgba(20,10,4,.92);border:1.5px solid #e0a35c;border-radius:999px;font-size:13px;font-weight:900;line-height:1;color:#fff}'
/* 組合面融合圖 2026-12-17 使用者核准：礦火/礦星/火星一格一個融合圖，數量收下方膠囊，不再兩圖擠一格 */
+'html.le-duan-shai-zhi-lu .comboPill{position:absolute;left:50%;transform:translateX(-50%);bottom:3px;z-index:3;display:flex;align-items:center;gap:.22em;background:rgba(20,10,4,.92);border:1.5px solid #e0a35c;border-radius:999px;padding:.1em .42em;font-weight:900;line-height:1;color:#fff;white-space:nowrap}'
+'html.le-duan-shai-zhi-lu .comboPill .plus{color:#f2c48d;font-size:.85em}'
+'html.le-duan-shai-zhi-lu .comboPill .le-ic.le-real{width:1.05em!important;height:1.05em!important;padding:0!important;border:1px solid #e0a35c;margin:0!important}'
+'html.le-duan-shai-zhi-lu .face.fused{font-size:10px;font-size:5cqw}'
+'html.le-duan-shai-zhi-lu .face.fused>.le-ic.le-real{width:96%}'
+'html.le-duan-shai-zhi-lu .tile .bigIc.combo.fused .mFace>.le-ic.le-real{width:64px;height:64px}'
+'html.le-duan-shai-zhi-lu .tile .bigIc .comboPill{font-size:11px}'


/* 對比層 2026-12-17：字清楚、泡泡裝飾全刪、面板照各款調性 */
+'#stars,.bg-sparkles,.deco-div{display:none!important}'
+'body{color:#ffffff}'
+'h1,h2,h3,h4{color:#ffffff!important;text-shadow:0 2px 10px rgba(0,0,0,.75)}'
+'p,li,label,small,.small,.mut,.muted,.sub,.desc,.hint,[class*=desc],[class*=subtitle]{color:#f4f0ff!important;text-shadow:0 1px 4px rgba(0,0,0,.65)}'
+'[class*=card],[class*=panel],[class*=sheet],[class*=modal],[class*=dialog]{background-color:var(--le-panel)!important;color:#ffffff}'
+'button:not(#accountHint):not(#leNav button):not(#rbBtn):not(.on):not(.selected):not([aria-selected=true]){color:#ffffff!important;text-shadow:0 1px 4px rgba(0,0,0,.7);font-weight:700}'
+'button:not(#leNav button):not(#rbBtn):not(.on):not(.selected):not([aria-selected=true]){background-color:var(--le-panel)!important}'
+'button:disabled{opacity:.82!important;color:#f1ebff!important}'
+'input,select,textarea{color:#ffffff!important;background-color:rgba(16,12,28,.92)!important}'
+'input::placeholder,textarea::placeholder{color:#ddd5f5!important;opacity:1!important}'
+'.sec-title span,.coin-chip,[class*=chip]{color:#ffffff!important;text-shadow:0 1px 4px rgba(0,0,0,.7)}'
+'.mineBox,.topbar,.bottombar{background-color:var(--le-panel)!important;color:#ffffff}'
+'a{color:#fcd34d}'
+'.le-ic{border-radius:28%;background:var(--le-c);border:1px solid var(--le-b);color:var(--le-a)}'
/* 選中態深底金邊（不用亮紫滿版）＋購買/會員/設定共用面：黃橫幅降級深底金邊、商店與登入面板金邊 */
+'button.on,.selected,[aria-selected=true]{background-color:var(--le-c)!important;background-image:none!important;color:var(--le-a)!important;border-color:var(--le-a)!important;box-shadow:inset 0 0 0 1.5px var(--le-a),0 3px 10px rgba(0,0,0,.30)!important}'
+'#accountHint{background:var(--le-c)!important;background-image:none!important;color:#f0d49a!important;border:1px solid var(--le-b)!important;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--le-b) 45%,transparent)!important}'
+'#shopBtn{border-color:var(--le-b)!important;color:var(--le-a)!important}'
/* 關閉叉叉素色線條：無底、無框、無圈，按下只變透明度（✕✖❌ 已移出圖標對照表） */
+'html body #rbX#rbX,html body #frX#frX,html body #dmClose#dmClose,html body .dmX.dmX.dmX,html body .skin-close.skin-close.skin-close,html body .sheet-x.sheet-x.sheet-x,html body .skinmodal-close.skinmodal-close.skinmodal-close,html body #chatClose#chatClose,html body #dockSheetClose#dockSheetClose,html body #pwaHintClose#pwaHintClose,html body #nameCancel#nameCancel,html body .kickBtn.kickBtn.kickBtn,html body button[aria-label="關閉"][aria-label="關閉"][aria-label="關閉"]{background:transparent!important;background-image:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;color:#eadfc6!important;min-width:36px;min-height:36px;text-shadow:none!important}'
+'html body #rbX#rbX:active,html body #frX#frX:active,html body #dmClose#dmClose:active,html body .dmX.dmX.dmX:active,html body .skin-close.skin-close.skin-close:active,html body .sheet-x.sheet-x.sheet-x:active,html body .skinmodal-close.skinmodal-close.skinmodal-close:active,html body #chatClose#chatClose:active,html body #dockSheetClose#dockSheetClose:active,html body #pwaHintClose#pwaHintClose:active,html body #nameCancel#nameCancel:active,html body .kickBtn.kickBtn.kickBtn:active,html body button[aria-label="關閉"][aria-label="關閉"][aria-label="關閉"]:active{opacity:.55}'
/* 底欄素色線條（2026-12-17 使用者：圖標太繽紛不能接受）：無漸層徽章、無彩底，四圖標同色線條 */
+'#leNav{background:rgba(62,52,88,.97)!important;border-top:1px solid rgba(167,139,250,.35)!important;box-shadow:none}'
+'#leNav button{box-shadow:none;color:#d8d2ea!important}'
+'#leNav .ic{margin:0 auto 1px}'
+'#leNav .ic .le-ic{width:28px;height:28px;margin:0;font-size:19px;background:none;box-shadow:none;border:none;color:#d8b4fe;border-radius:0}'
+'#leNav .ic>svg{width:28px;height:28px;margin:0 auto;padding:0;box-sizing:border-box;border-radius:0;stroke:#d8b4fe;stroke-width:2;background:none;box-shadow:none}'
+'#leNavArrow{background:rgba(62,52,88,.92)!important;border-color:rgba(167,139,250,.4)!important;color:#c4b5fd!important}'
+'.le-ic.le-real{background:none!important;box-shadow:none!important;border:none;border-radius:0;width:1.45em;height:1.45em;margin-right:.22em}'+'.le-ic.le-real svg{width:100%;height:100%}'+'@media (orientation:landscape) and (max-height:540px){#leNav .ic .le-ic{width:20px;height:20px;font-size:14px}#leNav .ic>svg{width:20px;height:20px;padding:0}}'
/* 名字旁筆 C款 2026-12-18 使用者選：簡單實心筆＋底線，無圈無紫徽章，不吃美術層按鈕底 */
+'#chipPencil#chipPencil#chipPencil,#namePencil#namePencil#namePencil{background:transparent!important;background-image:none!important;box-shadow:none!important;border:0!important;border-radius:0!important;color:#e9d5ff!important;text-shadow:none!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:2px}'
+'#chipPencil>svg,#namePencil>svg{width:18px;height:18px;fill:#e9d5ff;display:block;flex:none}'
+'#chipPencil>i,#namePencil>i{display:block;width:20px;height:2.5px;border-radius:2px;background:#e9d5ff;flex:none}'
+'#chipPencil .le-ic,#namePencil .le-ic{background:none!important;box-shadow:none!important;border:none;width:auto;height:auto;margin:0;border-radius:0;color:#e9d5ff}';
var st=document.createElement('style');st.id='le-art-ui';st.textContent=css;
(document.head||document.documentElement).appendChild(st);

/* 原創線條圖標（24x24 stroke） */
var P={
home:'<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
users:'<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.1 2.7-4.7 5.5-4.7s4.9 1.6 5.5 4.7"/><circle cx="16.8" cy="9" r="2.6"/><path d="M16.2 14.5c2.3.2 3.8 1.7 4.3 4.5"/>',
chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>',
gear:'<path d="M10.2 3h3.6l.7 3.2 3-1.2 2.5 2.5-1.2 3 3.2.7v3.6l-3.2.7 1.2 3-2.5 2.5-3-1.2-.7 3.2h-3.6l-.7-3.2-3 1.2L3.9 18l1.2-3-3.2-.7v-3.6l3.2-.7-1.2-3L6.4 5l3 1.2z"/><circle cx="12" cy="12" r="3"/>',
dice:'<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.3" fill="currentColor"/><circle cx="15" cy="15" r="1.3" fill="currentColor"/><circle cx="15" cy="9" r="1.3" fill="currentColor"/><circle cx="9" cy="15" r="1.3" fill="currentColor"/>',
coin:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2"/>',
star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
crown:'<path d="M4 18h16M4 18L3 8l6 4 3-7 3 7 6-4-1 10z"/>',
sword:'<path d="M6 18L17.5 6.5M15 3.5l5.5 5.5-2 2L13 5.5zM4 14l6 6M14.5 12.5l-3 3"/>',
shield:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
heart:'<path d="M12 20s-7-4.3-9-9c-1.2-2.9.6-6 3.6-6C9 5 11 6.6 12 8c1-1.4 3-3 5.4-3 3 0 4.8 3.1 3.6 6-2 4.7-9 9-9 9z"/>',
book:'<path d="M5 4h13v16H5z"/><path d="M5 4v16M9 8h6M9 12h6"/>',
mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
vol:'<path d="M4 10v4h4l5 4V6l-5 4z"/><path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor"/>',
key:'<circle cx="8" cy="15" r="4.5"/><path d="M11.5 11.5L20 3M16 7l3 3M13.5 9.5l2.5 2.5"/>',
clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4a3 3 0 0 0 3.4 5M17 5h3a3 3 0 0 1-3.4 5M12 14v4M8 21h8M10 18h4l.7 3H9.3z"/>',
gift:'<rect x="4" y="10" width="16" height="10"/><path d="M12 10v10M4 14h16M12 10a3 3 0 1 1 3-3c0 2-3 3-3 3zM12 10a3 3 0 1 0-3-3c0 2 3 3 3 3z"/>',
bag:'<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
compass:'<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
flame:'<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.5 8 13 5 12 3z"/>',
moon:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
card:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M12 8l1.2 2.4L16 11l-2 2 .5 2.8L12 14.5 9.5 15.8 10 13 8 11l2.8-.6z"/>',
hammer:'<path d="M14 4l6 6M11 7l6 6-7.5 7.5a2.1 2.1 0 0 1-3-3zM13 5l3-2 5 5-2 3"/>',
gem:'<path d="M7 4h10l3 5-8 11L4 9z"/><path d="M4 9h16M12 20L9 9l2-5M12 20l3-11-2-5"/>',
skull:'<path d="M6 11a6 6 0 1 1 12 0c0 3-1.5 4-2 6H8c-.5-2-2-3-2-6z"/><circle cx="9.5" cy="12" r="1.2" fill="currentColor"/><circle cx="14.5" cy="12" r="1.2" fill="currentColor"/>',
check:'<path d="M4.5 12.5l5 5L19.5 7"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
play:'<path d="M7 5l12 7-12 7z"/>',
refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/>',
trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
pencil:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/>',
save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
shop:'<path d="M4 9l1.2-4h13.6L20 9c0 1.7-1.3 3-3 3-1.2 0-2.2-.7-2.7-1.7-.5 1-1.5 1.7-2.8 1.7S9.2 11.3 8.7 10.3C8.2 11.3 7.2 12 6 12 4.3 12 3 10.7 3 9z"/><path d="M5.5 14.5V20h13v-5.5M9.5 20v-4h5v4"/>',
music:'<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>',
eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
zap:'<path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5z"/>',
snow:'<path d="M12 3v18M5 7l14 10M19 7L5 17M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5"/>',
leaf:'<path d="M5 19C5 10 11 4.5 20 4c.5 9-5 15-14 15z"/><path d="M5 19c3-6 7-10 12-12"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/>',
flag:'<path d="M5 21V4"/><path d="M5 5c4-2.5 7 2.5 12 0v8c-5 2.5-8-2.5-12 0"/>',
target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
ghost:'<path d="M6 20V11a6 6 0 0 1 12 0v9l-3-2.5L12 20l-3-2.5z"/><circle cx="9.5" cy="11" r="1.1" fill="currentColor"/><circle cx="14.5" cy="11" r="1.1" fill="currentColor"/>',
paw:'<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6.5" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M12 12c3 0 5.5 2.2 5.5 4.7 0 1.8-1.4 2.8-3 2.4-1.6-.4-3.4-.4-5 0-1.6.4-3-.6-3-2.4C6.5 14.2 9 12 12 12z"/>',
bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
pin:'<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>',
back:'<path d="M9 6L4 12l5 6M4 12h11a5 5 0 0 1 0 10h-3"/>',
info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r="1.2" fill="currentColor"/>',
warn:'<path d="M12 4L21 20H3z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r="1.1" fill="currentColor"/>',
smile:'<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10" r="1.1" fill="currentColor"/><circle cx="15" cy="10" r="1.1" fill="currentColor"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/>',
hand:'<path d="M8 12V6a1.6 1.6 0 0 1 3.2 0V5a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3.2 0v6c0 5-3 9-7.6 9S5 17.5 4 14l-1.2-3.6A1.7 1.7 0 0 1 6 9.4L8 12z"/>',
wand:'<path d="M5 19L16 8"/><path d="M17 3l.9 2.4L20.5 6l-2.6.9L17 9.5l-.9-2.6L13.5 6l2.6-.6zM20 12l.6 1.7L22.3 14l-1.7.6L20 16.3l-.6-1.7L17.7 14l1.7-.3z"/>',
shirt:'<path d="M8 4L3.5 8 6 11l2-1.5V20h8V9.5L18 11l2.5-3L16 4a4 4 0 0 1-8 0z"/>',
pick:'<path d="M2.5 9.5C7 4 17 4 21.5 9.5c-2.8-1.4-5.8-1.7-8.7-.8L9.5 6.2C7.2 7.9 4.8 9 2.5 9.5z"/><path d="M11.5 8.5L5 20.5" stroke-width="2.8"/>',
castle:'<path d="M5 21V9l3 2V6h3v3h2V6h3v5l3-2v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
cat:'<path d="M6 10L5 4l5 3h4l5-3-1 6a7 7 0 1 1-12 0z"/><circle cx="9.5" cy="13" r="1" fill="currentColor"/><circle cx="14.5" cy="13" r="1" fill="currentColor"/>',
robot:'<rect x="5" y="9" width="14" height="10" rx="2.5"/><path d="M12 9V5M12 5h.01"/><circle cx="9.5" cy="14" r="1.1" fill="currentColor"/><circle cx="14.5" cy="14" r="1.1" fill="currentColor"/><path d="M9.5 17h5"/>',
drop:'<path d="M12 3.5s6 6.8 6 11a6 6 0 1 1-12 0c0-4.2 6-11 6-11z"/>',
bolt2:'<circle cx="12" cy="12" r="8.5"/><path d="M13 6l-4 6h3l-1.5 6L15 12h-3z"/>'
};

/* 真圖案圖標 2026-12-17 使用者核准：礦石石頭/神火火焰/星屑星星/樂幣金$，無紫標無泡泡 */
var FULL={
coin:'<circle cx="50" cy="50" r="46" fill="#c9b458"/><circle cx="50" cy="50" r="46" fill="none" stroke="#a8933f" stroke-width="3"/><text x="50" y="71" font-size="60" font-weight="900" fill="#fff" text-anchor="middle" font-family="Arial">$</text>',
ore:'<polygon points="8,84 16,54 36,40 64,38 90,60 82,86 28,88" fill="#8d7a68" stroke="#241207" stroke-width="4" stroke-linejoin="round"/><polygon points="16,54 36,40 44,64 28,88 8,84" fill="#a8927c"/><polygon points="36,40 64,38 60,64 44,64" fill="#c4ae94"/><polygon points="44,64 60,64 82,86 28,88" fill="#6f5946"/><polygon points="60,64 90,60 82,86" fill="#594636"/><polygon points="36,42 45,16 55,42 45,52" fill="#ff9a3c" stroke="#7a3c08" stroke-width="2.5" stroke-linejoin="round"/><polygon points="45,16 55,42 45,52" fill="#ffc46b"/><polygon points="58,40 68,22 74,42 64,50" fill="#ff7a2e" stroke="#7a3c08" stroke-width="2.5" stroke-linejoin="round"/><circle cx="34" cy="74" r="4" fill="#ffb066"/><circle cx="58" cy="78" r="3" fill="#ffcf8a"/>',
godfire:'<path d="M52 4 C56 20 78 34 78 58 A28 30 0 1 1 22 58 C22 43 31 34 38 23 C40 32 44 37 49 39 C46 27 47 14 52 4 Z" fill="#ff7a1e" stroke="#8a2a06" stroke-width="3" stroke-linejoin="round"/><path d="M51 38 C55 48 66 54 66 68 A16 17 0 1 1 34 68 C34 57 41 51 45 44 C46 50 49 53 52 54 C50 48 50 43 51 38 Z" fill="#ffc93c"/><path d="M50 60 C53 65 58 68 58 75 A8 9 0 1 1 42 75 C42 68 47 65 50 60 Z" fill="#fff3c4"/>',
stardust:'<path d="M46 4 C50 32 58 42 88 47 C58 52 50 62 46 92 C42 62 34 52 4 47 C34 42 42 32 46 4 Z" fill="#ffe9a8" stroke="#e8a13c" stroke-width="2" stroke-linejoin="round"/><path d="M80 62 l2 5.5 L87.5 69.5 L82 71.5 L80 77 l-2-5.5 L72.5 69.5 L78 67.5 Z" fill="#ffd76b"/>',
score:'<path d="M50 6 L62 38 L96 39 L69 60 L79 93 L50 73 L21 93 L31 60 L4 39 L38 38 Z" fill="#ffc93c" stroke="#e08a1e" stroke-width="4" stroke-linejoin="round"/>',
thief:'<g fill="#161616"><path d="M32 8 L68 8 L74 40 L26 40 Z"/><ellipse cx="50" cy="42" rx="40" ry="7"/><path d="M30 44 L70 44 L70 62 L80 58 L74 74 L86 78 C94 82 97 90 97 96 L3 96 C3 90 6 82 14 78 L26 74 L20 58 L30 62 Z"/></g><path d="M33 53 Q40 48 46 54 Q39 57 33 53Z" fill="#fff"/><path d="M67 53 Q60 48 54 54 Q61 57 67 53Z" fill="#fff"/>',
crownReal:'<path d="M8 78 L14 34 L34 56 L50 22 L66 56 L86 34 L92 78 Z" fill="#ffc93c" stroke="#b57608" stroke-width="4" stroke-linejoin="round"/><rect x="8" y="78" width="84" height="10" rx="4" fill="#e8a81c" stroke="#b57608" stroke-width="3"/><circle cx="14" cy="28" r="7" fill="#ffd76b" stroke="#b57608" stroke-width="3"/><circle cx="50" cy="16" r="8" fill="#ffd76b" stroke="#b57608" stroke-width="3"/><circle cx="86" cy="28" r="7" fill="#ffd76b" stroke="#b57608" stroke-width="3"/><circle cx="50" cy="62" r="7" fill="#e04a3a"/><circle cx="28" cy="66" r="5" fill="#3a7bd5"/><circle cx="72" cy="66" r="5" fill="#3a7bd5"/>',
orefire:'<circle cx="50" cy="42" r="34" fill="#ff7a1e" opacity=".22"/><path d="M52 2 C57 17 76 29 76 49 A26 26 0 1 1 24 49 C24 36 32 28 38 18 C40 26 44 31 48 32 C46 21 47 10 52 2 Z" fill="#ff7a1e" stroke="#8a2a06" stroke-width="3" stroke-linejoin="round"/><path d="M51 26 C55 35 65 40 65 52 A15 15 0 1 1 35 52 C35 43 41 37 45 31 C46 36 49 39 52 40 C50 35 50 30 51 26 Z" fill="#ffc93c"/><polygon points="6,88 13,60 34,48 66,46 92,64 85,90 26,92" fill="#8d7a68" stroke="#241207" stroke-width="4" stroke-linejoin="round"/><polygon points="13,60 34,48 42,70 26,92 6,88" fill="#a8927c"/><polygon points="34,48 66,46 61,70 42,70" fill="#c4ae94"/><polygon points="42,70 61,70 85,90 26,92" fill="#6f5946"/><polygon points="61,70 92,64 85,90" fill="#594636"/><path d="M30 62 L42 70 L36 82 M58 58 L61 70 L72 78 M48 52 L50 64" stroke="#ffb03a" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="36" cy="82" r="3.5" fill="#ffc46b"/><circle cx="72" cy="78" r="3" fill="#ff9a3c"/>',
orestar:'<circle cx="50" cy="46" r="32" fill="#ffe9a8" opacity=".18"/><polygon points="6,88 13,56 34,42 66,40 92,62 85,90 26,92" fill="#8d7a68" stroke="#241207" stroke-width="4" stroke-linejoin="round"/><polygon points="13,56 34,42 42,68 26,92 6,88" fill="#a8927c"/><polygon points="34,42 66,40 61,68 42,68" fill="#c4ae94"/><polygon points="42,68 61,68 85,90 26,92" fill="#6f5946"/><polygon points="61,68 92,62 85,90" fill="#594636"/><polygon points="24,46 31,26 39,46 31,54" fill="#ff9a3c" stroke="#7a3c08" stroke-width="2.5" stroke-linejoin="round"/><polygon points="66,44 73,28 79,46 71,52" fill="#ff7a2e" stroke="#7a3c08" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 18 C53 36 58 42 76 45 C58 48 53 54 50 72 C47 54 42 48 24 45 C42 42 47 36 50 18 Z" fill="#ffe9a8" stroke="#e8a13c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="45" r="5" fill="#fff6d8"/><path d="M84 20 l1.6 4.4 L90 26 l-4.4 1.6 L84 32 l-1.6-4.4 L78 26 l4.4-1.6 Z" fill="#ffd76b"/><circle cx="34" cy="78" r="3.5" fill="#ffb066"/><circle cx="64" cy="80" r="3" fill="#ffe9a8"/>',
firestar:'<circle cx="50" cy="50" r="36" fill="#ff7a1e" opacity=".20"/><path d="M52 4 C56 20 78 34 78 58 A28 30 0 1 1 22 58 C22 43 31 34 38 23 C40 32 44 37 49 39 C46 27 47 14 52 4 Z" fill="#ff7a1e" stroke="#8a2a06" stroke-width="3" stroke-linejoin="round"/><path d="M51 34 C55 45 67 51 67 66 A17 18 0 1 1 33 66 C33 54 40 47 45 40 C46 46 49 50 53 51 C51 45 50 39 51 34 Z" fill="#ffc93c"/><path d="M50 46 C52 57 56 61 67 63 C56 65 52 69 50 80 C48 69 44 65 33 63 C44 61 48 57 50 46 Z" fill="#fff3c4" stroke="#e8a13c" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="63" r="4" fill="#fff"/><path d="M84 14 l1.8 5 L91 20.8 L85.8 22.6 L84 27.6 L82.2 22.6 L77 20.8 L82.2 19 Z" fill="#ffd76b"/><path d="M16 30 l1.4 3.8 L21.2 35 l-3.8 1.4 L16 40.2 L14.6 36.4 L10.8 35 l3.8-1.2 Z" fill="#ffe9a8"/>'};
var M={'🏠':'home','👥':'users','👤':'users','🤝':'hand','💬':'chat','🗨':'chat','⚙':'gear','🎲':'dice','🪙':'coin','💰':'coin','◉':'coin','⭐':'star','🌟':'star','★':'star','✦':'spark','✧':'spark','✨':'spark','👑':'crown','⚔':'sword','🗡':'sword','🛡':'shield','❤':'heart','💖':'heart','📚':'book','📖':'book','📕':'book','🎤':'mic','🎙':'mic','🔊':'vol','🔈':'vol','🔇':'vol','🎧':'vol','🔒':'lock','🔓':'lock','🔑':'key','🗝':'key','⏰':'clock','🕰':'clock','⌛':'clock','🏆':'trophy','🎁':'gift','🎒':'bag','👜':'bag','🔍':'search','🧭':'compass','🔥':'flame','🌙':'moon','☾':'moon','🃏':'card','♠':'card','♣':'card','♦':'card','♥':'heart','🔨':'hammer','⛏':'pick','💎':'gem','☠':'skull','💀':'skull','✓':'check','✔':'check','✅':'check','➕':'plus','▶':'play','🔄':'refresh','🔁':'refresh','🗑':'trash','✎':'pencil','✏':'pencil','💾':'save','🛒':'shop','🏪':'shop','🎵':'music','🎶':'music','👀':'eye','👁':'eye','⚡':'zap','❄':'snow','❅':'snow','🌿':'leaf','🍃':'leaf','☀':'sun','⚑':'flag','🚩':'flag','🎯':'target','👻':'ghost','🐾':'paw','🔔':'bell','📍':'pin','↩':'back','❓':'info','❗':'warn','⚠':'warn','😀':'smile','😊':'smile','👋':'hand','🪄':'wand','👗':'shirt','🏰':'castle','🦊':'cat','🐱':'cat','🤖':'robot','💧':'drop','🌀':'refresh','💥':'zap','🧩':'spark','🎭':'smile','📣':'vol','💤':'moon','🛟':'shield','🏴':'flag','🎮':'dice','🗳':'check','🎨':'spark','🕘':'clock','📝':'pencil','🧰':'bag','🔢':'dice','🧮':'dice','👆':'hand','🕯':'flame','🔦':'search','🦇':'moon','🦉':'eye','🌸':'leaf','🌹':'leaf','🌲':'leaf','🍄':'leaf','🪨':'gem','🪟':'eye','🗿':'castle','♨':'flame','✿':'leaf','❧':'leaf','♛':'crown','♆':'spark','✚':'plus','⤢':'eye','⤡':'eye','▲':'play','▼':'play','●':'star','○':'star','🟢':'check','🔵':'star','🔴':'star'};
if(/duan-shai-zhi-lu/.test(location.pathname)){M['⛏']='ore';M['🌙']='godfire';M['✨']='stardust';M['⭐']='score';M['🪨']='ore';M['🥷']='thief';M['⚔']='thief';M['👑']='crownReal';}
var RE=/^(\s*)([\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\u25C9])(\uFE0F)?(\s*)/u;
function iconSpan(emoji,name){
 var s=document.createElement('span');s.setAttribute('aria-hidden','true');
 if(FULL[name]){s.className='le-ic le-real';s.setAttribute('data-name',name);
  s.innerHTML='<svg viewBox="0 0 100 100">'+FULL[name]+'</svg><span class="le-sr">'+emoji+'</span>';}
 else{s.className='le-ic';
  s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+P[name]+'</svg><span class="le-sr">'+emoji+'</span>';}
 return s;
}
var REg=/([\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\u25C9])(\uFE0F)?/gu;
function processAll(node){
 var v=node.nodeValue;if(!v||v.trim().length>80)return false;
 var parts=v.split(REg); /* [text,emoji,vs,text,...] */
 if(parts.length<3)return false;
 var any=false;for(var i=1;i<parts.length;i+=3)if(M[parts[i]])any=true;
 if(!any)return false;
 var parent=node.parentNode;if(!parent||parent.closest('.le-ic'))return false;
 var frag=document.createDocumentFragment();
 for(var j=0;j<parts.length;j++){
  if(j%3===1&&M[parts[j]]){frag.appendChild(iconSpan(parts[j]+(parts[j+1]||''),M[parts[j]]));j++;}
  else if(parts[j])frag.appendChild(document.createTextNode(parts[j]));
 }
 parent.replaceChild(frag,node);return true;
}
function processText(node){
 if(processAll(node))return;
 var v=node.nodeValue,m=v.match(RE);
 if(!m)return;
 var name=M[m[2]];if(!name)return;
 var parent=node.parentNode;if(!parent||parent.closest('.le-ic'))return;
 var frag=document.createDocumentFragment();
 if(m[1])frag.appendChild(document.createTextNode(m[1]));
 frag.appendChild(iconSpan(m[2]+(m[3]||''),name));
 var rest=v.slice(m[0].length);
 /* 後段若以 emoji 開頭（連續圖標）遞迴處理 */
 if(rest){var t=document.createTextNode(m[4]+rest);frag.appendChild(t);}
 parent.replaceChild(frag,node);
 if(rest){var nodes=parent.childNodes;for(var i=0;i<nodes.length;i++){if(nodes[i].nodeType===3&&RE.test(nodes[i].nodeValue)&&M[nodes[i].nodeValue.match(RE)[2]])processText(nodes[i]);}}
}
/* 組合面融合：市場卡與自己骰子的兩圖標組合面，換成單一融合圖＋數量膠囊（範例核准版） */
var FUSED={'ore+godfire':'orefire','ore+stardust':'orestar','godfire+stardust':'firestar'};
function fuseOne(el){
 if(!el||el.classList.contains('fused'))return;
 var icons=el.querySelectorAll('.le-ic.le-real');if(icons.length!==2)return;
 var fused=FUSED[icons[0].getAttribute('data-name')+'+'+icons[1].getAttribute('data-name')];if(!fused)return;
 var nums=el.querySelectorAll('.fNum');if(nums.length!==2)return;
 var pill=document.createElement('span');pill.className='comboPill';
 for(var i=0;i<2;i++){
  if(i){var pl=document.createElement('span');pl.className='plus';pl.textContent='+';pill.appendChild(pl);}
  pill.appendChild(icons[i].cloneNode(true));
  var n=document.createElement('span');n.textContent=nums[i].textContent.trim();pill.appendChild(n);
 }
 var big=iconSpan('',fused);
 el.innerHTML='';
 if(el.classList.contains('bigIc')){var mf=document.createElement('span');mf.className='mFace';mf.appendChild(big);mf.appendChild(pill);el.appendChild(mf);}
 else{el.appendChild(big);el.appendChild(pill);}
 el.classList.add('fused');
}
function fuseCombos(root){
 if(!/duan-shai-zhi-lu/.test(location.pathname))return;
 var list=[];
 if(root.matches&&root.matches('.face.combo,.tile .bigIc.combo'))list.push(root);
 if(root.querySelectorAll)root.querySelectorAll('.face.combo,.tile .bigIc.combo').forEach(function(e){list.push(e);});
 if(root.closest){var a=root.closest('.face.combo,.tile .bigIc.combo');if(a)list.push(a);}
 list.forEach(fuseOne);
}
var SEL='button,a,h1,h2,h3,summary,label,[role=button],.ic,[class*=tab],[class*=btn],[class*=chip],[class*=badge],[class*=tag],.res,.st,.zoneT,.tile .cost,.coin-chip,.dt,.phase,.hotline,.log,.rank,.sub';
function process(root){
 if(!root||root.nodeType!==1)return;
 var els=[];
 if(root.matches&&root.matches(SEL))els.push(root);
 if(root.querySelectorAll)root.querySelectorAll(SEL).forEach(function(e){els.push(e)});
 if(root.querySelectorAll)root.querySelectorAll('div,span,p,li,td').forEach(function(e){
  if(e.closest('.le-ic')||e.querySelector('img,svg,button'))return;
  var idc=((e.id||'')+' '+(e.className&&e.className.baseVal!==undefined?'':e.className||'')).toLowerCase();
  var anc=e.closest('[class*=chat],[class*=msg],[class*=message],[class*=expr],[class*=sticker],[class*=story],[id*=chat],[id*=msg],[id*=story]');
  if(anc)return;
  var txt=(e.textContent||'').trim();
  if(txt.length&&txt.length<=16&&RE.test(txt)&&M[txt.match(RE)[2]])els.push(e);
 });
 els.forEach(function(el){
  if(el.id==='chipPencil'||el.id==='namePencil'||el.id==='rlTitle')return; /* 筆C款與先進房🏠保持原本，不換紫徽章（使用者2026-12-18） */
  if(el.tagName==='H1'&&el.id!=='overTitle'){Array.prototype.slice.call(el.childNodes).forEach(function(n){if(n.nodeType===3){var mm=n.nodeValue.match(RE);if(mm&&M[mm[2]])n.nodeValue=n.nodeValue.slice(mm[0].length);}});return;}
  if(el.closest('.le-ic,#stars,.bg-sparkles,.deco-div,[aria-hidden=true]'))return;
  /* 只處理直接文字節點，避免動到內層劇情/卡面 */
  Array.prototype.slice.call(el.childNodes).forEach(function(n){
   if(n.nodeType===3)processText(n);
   else if(n.nodeType===1&&n.childNodes.length&&/^(SPAN|B|STRONG|I|EM|SMALL)$/.test(n.tagName)&&!n.querySelector('img,svg')){
    Array.prototype.slice.call(n.childNodes).forEach(function(c){if(c.nodeType===3)processText(c)});
   }
  });
 });
 fuseCombos(root);
}
var timer=null,pending=[];
function schedule(node){pending.push(node);clearTimeout(timer);timer=setTimeout(function(){
 var list=pending;pending=[];obs.disconnect();
 list.forEach(process);
 obs.observe(document.body,{childList:true,subtree:true});
},90);}
var obs=new MutationObserver(function(muts){
 for(var i=0;i<muts.length;i++){
  var t=muts[i].target;
  if(t&&t.nodeType===1&&t.closest&&t.closest('.le-ic'))continue;
  muts[i].addedNodes.forEach(function(n){if(n.nodeType===1&&!(n.classList&&n.classList.contains('le-ic')))schedule(n);});
 }
});
function init(){process(document.body);obs.observe(document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
