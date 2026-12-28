/* 樂遊戲平台 防誤觸重整（2026-12-22 使用者核准全平台上）
   完全停用重整不可能（瀏覽器系統層），只擋誤觸：
   1. 下拉重整停用：overscroll-behavior:none
   2. 邊緣滑動返回擋掉：螢幕最邊 16px 起手的橫向滑動攔截（垂直捲動、遊戲內平移縮放不受影響）
   3. 對局中離開警告：beforeunload 只在對局進行中跳，大廳/房間等待/結算後不跳
   遠岸/骰王本體未載入本檔（副手檔案），房間殼與大廳有載入。 */
(function(){
"use strict";
if(window.__leRefreshGuard)return;

/* 1. 下拉重整 / 邊緣 overscroll 停用 */
try{
  var st=document.createElement("style");
  st.textContent="html,body{overscroll-behavior:none!important}";
  (document.head||document.documentElement).appendChild(st);
}catch(e){}

/* 各款對局進行中判定：讀該頁既有權威/快照狀態，不改遊戲邏輯 */
function grab(name){try{return eval(name);}catch(e){return null;}}
function phaseOf(o){return o&&typeof o==="object"?o.phase:null;}
function inGame(){
  var p=(location.pathname||"").split("/").pop();
  try{
    if(p==="qia-pai-dui-zhan.html"){ /* 刃與契 */
      var ph=phaseOf(grab("G"))||phaseOf(grab("view"));
      return !!ph&&ph!=="over";
    }
    if(p==="duan-shai-zhi-lu.html"){ /* 鍛骰之路 */
      var ph2=phaseOf(grab("G"))||phaseOf(grab("view"));
      return !!ph2&&ph2!=="over";
    }
    if(p==="chen-zhong-zhan-xian.html"){ /* 沉鐘戰線 */
      var ph3=phaseOf(grab("S"));
      return ph3==="build"||ph3==="pick"||ph3==="act"; /* story=開頁選角畫面，不跳 */
    }
    if(p==="xia-yi-zhan.html"){ /* 觀光路線規劃師 */
      var ph4=phaseOf(grab("G"));
      return !!ph4&&ph4!=="over";
    }
    if(p==="di-cheng-zui-pao-tuan.html"){ /* 異界冒險團 */
      var ph5=phaseOf(grab("G"));
      return !!ph5&&ph5!=="lobby"&&ph5!=="end";
    }
    if(p==="kai-fang-tan-suo.html"){ /* 遠岸旅人 */
      return grab("screen")==="game";
    }
    if(p==="he-zuo-tao-tuo.html"){ /* 鐘樓公館 */
      return phaseOf(grab("S"))==="playing"||phaseOf(grab("G"))==="playing";
    }
  }catch(e){}
  return false; /* 大廳 index / 房間殼 room-test：不跳警告，對局 iframe 內自有守衛 */
}

/* 3. 對局中離開警告 */
window.addEventListener("beforeunload",function(e){
  if(inGame()){
    e.preventDefault();
    e.returnValue="對局進行中，離開這局就沒了。";
    return e.returnValue;
  }
});
/* 桌面誤按 F5 / Ctrl+R：對局中攔下（瀏覽器按鈕重整擋不住，靠上面警告） */
window.addEventListener("keydown",function(e){
  if(!inGame())return;
  if(e.key==="F5"||((e.ctrlKey||e.metaKey)&&(e.key==="r"||e.key==="R"))){
    e.preventDefault();
  }
},true);

/* 2. 邊緣滑動返回擋掉：只攔最邊 16px 起手、橫向為主的滑動 */
var edgeX=null,edgeY=null;
window.addEventListener("touchstart",function(e){
  if(e.touches&&e.touches.length===1){
    var x=e.touches[0].clientX;
    if(x<=16||x>=window.innerWidth-16){edgeX=x;edgeY=e.touches[0].clientY;}
    else{edgeX=null;}
  }else{edgeX=null;}
},{passive:true});
window.addEventListener("touchmove",function(e){
  if(edgeX===null||!e.touches||e.touches.length!==1)return;
  var dx=e.touches[0].clientX-edgeX,dy=e.touches[0].clientY-edgeY;
  if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.5){
    if(e.cancelable)e.preventDefault();
  }
},{passive:false});
window.addEventListener("touchend",function(){edgeX=null;},{passive:true});
window.addEventListener("touchcancel",function(){edgeX=null;},{passive:true});

window.__leRefreshGuard={version:1,inGame:inGame};
})();
