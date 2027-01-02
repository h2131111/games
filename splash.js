/* 樂遊戲平台全屏載入：進站第一秒全屏美術，載完淡出。只留平台名+載入條。 */
(function(){
  if(window.__leyouSplash)return; window.__leyouSplash=1;
  var IMG=(function(){try{return new URL("lobby-img-webp/splash.webp?v=20270101e4",document.currentScript.src).href}catch(e){return "lobby-img-webp/splash.webp?v=20270101e4"}})();
  var css=document.createElement('style');
  css.textContent='#leyou-splash{position:fixed;inset:0;z-index:99999;background:#2a1850;overflow:hidden;transition:opacity .55s ease;font-family:"Noto Serif TC",serif}'
   +'#leyou-splash img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}'
   +'#leyou-splash .shade{position:absolute;inset:0;background:linear-gradient(to bottom,transparent 55%,rgba(38,20,78,.72))}'
   +'#leyou-splash .ui{position:absolute;left:0;right:0;bottom:0;padding:0 44px calc(env(safe-area-inset-bottom) + 54px);text-align:center;color:#fff}'
   +'#leyou-splash h1{margin:0;font-size:clamp(38px,11vw,56px);letter-spacing:.14em;text-shadow:0 3px 24px rgba(60,20,110,.8)}'
   +'#leyou-splash .bar{height:11px;margin:34px 0 16px;border:1px solid rgba(255,255,255,.65);border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden}'
   +'#leyou-splash .bar i{display:block;height:100%;width:18%;border-radius:99px;background:linear-gradient(90deg,#c9a7ff,#ffc4eb);transition:width .3s ease}'
   +'#leyou-splash small{font-size:15px;letter-spacing:.3em;opacity:.92}'
   +'#leyou-splash.done{opacity:0;pointer-events:none}';
  (document.head||document.documentElement).appendChild(css);
  var el=document.createElement('div'); el.id='leyou-splash'; el.setAttribute('aria-label','樂遊戲平台載入中');
  el.innerHTML='<img alt="" src="'+IMG+'"><div class="shade"></div><div class="ui"><h1>樂遊戲平台</h1><div class="bar"><i></i></div><small>18%</small></div>';
  (document.body||document.documentElement).appendChild(el);
  var bar=el.querySelector('.bar i'), pctEl=el.querySelector('small'), t0=Date.now(), pct=18;
  var tick=setInterval(function(){ pct=Math.min(92,pct+Math.random()*14); bar.style.width=pct+'%'; pctEl.textContent=Math.round(pct)+'%'; },180);
  function finish(){
    var wait=Math.max(0,1000-(Date.now()-t0));
    setTimeout(function(){
      clearInterval(tick); bar.style.width='100%'; pctEl.textContent='100%';
      setTimeout(function(){ el.classList.add('done'); setTimeout(function(){ el.remove(); },600); },180);
    },wait);
  }
  if(document.readyState==='complete')finish();
  else{ window.addEventListener('load',finish); setTimeout(finish,3500); }
})();
