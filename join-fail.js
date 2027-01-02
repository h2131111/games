/* 樂遊戲平台共用：加入房間失敗訊息（2026-12-31 C組）
   三種分清楚：房號不存在 / 連線失敗 / 等候逾時（15 秒），各有重試與返回大廳。
   用法：開始加入時 LeJoinFail.arm(key, retryFn)；連上時 LeJoinFail.clear()；
   peer 錯誤時 LeJoinFail.note('notfound'|'network')；確定失敗時 LeJoinFail.show(kind, retryFn)。 */
(function(){'use strict';
var timer=null,armedKey=null,retryFn=null,kind=null;
var MSG={
 notfound:['房號不存在','這個房號找不到房間：房號打錯，或房主已經離開／關閉房間。請確認房號，或請朋友重新開房。'],
 network:['連線失敗','房間可能還在，但這台裝置的網路連不上（訊號、Wi-Fi 或行動網路擋住連線）。換個網路或稍後再試。'],
 timeout:['等候逾時','等了 15 秒房主都沒有回應：房主可能切到背景、網路不穩，或房間已關閉。可以再試一次，或返回大廳。']};
function overlay(){var o=document.getElementById('leJoinFail');if(o)return o;
 o=document.createElement('div');o.id='leJoinFail';
 o.style.cssText='position:fixed;inset:0;z-index:100050;background:rgba(8,6,16,.78);display:flex;align-items:center;justify-content:center;padding:20px';
 o.innerHTML='<div style="background:#241a3d;border:1.5px solid #a87f3f;border-radius:18px;padding:22px;max-width:420px;width:100%;color:#f3f0ff;text-align:center">'
 +'<h3 id="leJoinFailT" style="margin:0 0 10px;font-size:22px"></h3><p id="leJoinFailB" style="line-height:1.7;margin:0 0 18px"></p>'
 +'<div style="display:flex;gap:12px"><button id="leJoinFailRetry" style="flex:1;padding:14px;border:0;border-radius:14px;background:#f59e0b;color:#221100;font-size:17px;font-weight:800;cursor:pointer">重試</button>'
 +'<button id="leJoinFailHome" style="flex:1;padding:14px;border:1.5px solid #a87f3f;border-radius:14px;background:transparent;color:#f0d49a;font-size:17px;font-weight:800;cursor:pointer">返回大廳</button></div></div>';
 document.body.appendChild(o);
 o.querySelector('#leJoinFailRetry').onclick=function(){var f=retryFn;clear();if(f)f();else location.reload();};
 o.querySelector('#leJoinFailHome').onclick=function(){location.href='index.html';};
 return o;}
function show(k,retry){if(retry)retryFn=retry;var m=MSG[k]||MSG.timeout;var o=overlay();
 o.querySelector('#leJoinFailT').textContent=m[0];o.querySelector('#leJoinFailB').textContent=m[1];o.style.display='flex';}
function clear(){if(timer){clearTimeout(timer);timer=null;}armedKey=null;kind=null;
 var o=document.getElementById('leJoinFail');if(o)o.style.display='none';}
function arm(key,retry,ms){if(armedKey===key&&timer){if(retry)retryFn=retry;return;}
 clear();armedKey=key;retryFn=retry||null;
 timer=setTimeout(function(){timer=null;show(kind||'timeout');},ms||15000);}
function note(k){kind=k;}
window.LeJoinFail={arm:arm,clear:clear,show:show,note:note};
})();
