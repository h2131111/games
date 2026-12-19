/* 樂遊戲平台共用語音面板（2026-12-19）
   房間 / 遊戲中同一組按鍵（大廳入口頁不顯示）：全體、團隊各一顆耳機（聽）＋一顆麥克風（說）。
   狀態存 localStorage，房間與遊戲中共用；切換時派 leyou-voice-channels 事件給房間殼做路由。
   聽：全體耳機開＝聽所有人；只開團隊耳機＝只聽隊友（沒分隊時同房都是隊友）；都關＝聽不到。
   說：全體麥開＝所有人聽到我；只開團隊麥＝只有隊友聽到我；都關＝沒人聽到我。 */
(function(){
  if(window.LeVoicePanel)return;
  var KEY='leyou-voice-channels';
  function load(){
    var s=null;try{s=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
    if(!s||typeof s!=='object'){
      var mic=true,hear=true;
      try{mic=localStorage.getItem('leyou-room-mic')!=='0';hear=localStorage.getItem('leyou-room-hear')!=='0'}catch(e){}
      s={hearAll:hear,micAll:mic,hearTeam:true,micTeam:true};
    }
    ['hearAll','micAll','hearTeam','micTeam'].forEach(function(k){s[k]=s[k]!==false});
    return s;
  }
  var state=load();
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));
    localStorage.setItem('leyou-room-mic',(state.micAll||state.micTeam)?'1':'0');
    localStorage.setItem('leyou-room-hear',(state.hearAll||state.hearTeam)?'1':'0');}catch(e){}}
  var HEADSET='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-2.5a8 8 0 0 1 16 0V15"/><rect x="3" y="14" width="4.4" height="6.4" rx="2.1" fill="currentColor" stroke="none"/><rect x="16.6" y="14" width="4.4" height="6.4" rx="2.1" fill="currentColor" stroke="none"/><path d="M20.8 20.4a3.4 3.4 0 0 1-3.4 2.1h-3.2"/><circle cx="12.2" cy="22.4" r="1.15" fill="currentColor" stroke="none"/><line class="slash" x1="4.5" y1="20.5" x2="19.5" y2="4.5" stroke="#fb7185" stroke-width="2.4"/></svg>';
  var MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2.6" width="6" height="11.4" rx="3" fill="currentColor" stroke="none"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/><line class="slash" x1="4.5" y1="20.5" x2="19.5" y2="4.5" stroke="#fb7185" stroke-width="2.4"/></svg>';
  var css=''
   +'#leVoicePanel{position:fixed;left:10px;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:9990;'
   +'background:rgba(20,14,38,.82);border:1px solid rgba(216,179,106,.5);border-radius:16px;padding:8px 9px 9px;'
   +'backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);box-shadow:0 10px 28px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.1);'
   +'color:#f2eefc;font-family:-apple-system,"PingFang TC","Microsoft JhengHei",sans-serif;user-select:none;-webkit-user-select:none}'
   +'#leVoicePanel .lvp-head{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:900;letter-spacing:.18em;color:#d8b36a;margin:0 2px 6px}'
   +'#leVoicePanel .lvp-head button{margin-left:auto;background:none;border:0;color:#cfc4ee;font-size:13px;font-weight:900;padding:0 2px;cursor:pointer;line-height:1}'
   +'#leVoicePanel .lvp-row{display:flex;align-items:center;gap:7px;margin-top:6px}'
   +'#leVoicePanel .lvp-row:first-of-type{margin-top:0}'
   +'#leVoicePanel .lvp-lab{font-size:13px;font-weight:900;letter-spacing:.08em;width:34px;text-align:center;flex:none}'
   +'#leVoicePanel .lvp-row.all .lvp-lab{color:#f4e3bb}'
   +'#leVoicePanel .lvp-row.team .lvp-lab{color:#bfe3ff}'
   +'#leVoicePanel .lvp-btn{width:46px;height:46px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;cursor:pointer;'
   +'background:rgba(43,37,66,.9);border:1.5px solid rgba(216,179,106,.55);color:#f4e3bb;padding:10px;transition:transform .08s,opacity .15s}'
   +'#leVoicePanel .lvp-row.team .lvp-btn{border-color:rgba(127,212,255,.6);color:#cdeaff}'
   +'#leVoicePanel .lvp-btn:active{transform:scale(.93)}'
   +'#leVoicePanel .lvp-btn svg{width:100%;height:100%;display:block}'
   +'#leVoicePanel .lvp-btn .slash{display:none}'
   +'#leVoicePanel .lvp-btn.off{opacity:.45;color:#9d97b8;border-color:rgba(157,151,184,.4)}'
   +'#leVoicePanel .lvp-btn.off .slash{display:block}'
   +'#leVoicePanel .lvp-cap{font-size:10px;font-weight:800;color:#a8a3c0;text-align:center;margin-top:2px}'
   +'#leVoicePanel .lvp-cell{display:flex;flex-direction:column;align-items:center}'
   +'#leVoicePanel.min .lvp-body{display:none}'
   +'#leVoicePanel.min{padding:7px 10px}'
   +'@media (orientation:landscape) and (max-height:560px){#leVoicePanel{bottom:calc(72px + env(safe-area-inset-bottom,0px));padding:6px 8px 7px}'
   +'#leVoicePanel .lvp-btn{width:38px;height:38px;padding:8px}#leVoicePanel .lvp-cap{display:none}'
   +'#leVoicePanel .lvp-head{margin-bottom:4px}#leVoicePanel .lvp-row{margin-top:5px}}';
  var el=null;
  function btn(key,icon,label){
    return '<div class="lvp-cell"><button type="button" class="lvp-btn" data-vk="'+key+'" aria-label="'+label+'" title="'+label+'">'+icon+'</button>'
      +'<div class="lvp-cap">'+label+'</div></div>';
  }
  function render(){
    if(!el)return;
    el.querySelectorAll('[data-vk]').forEach(function(b){
      var k=b.getAttribute('data-vk'),on=!!state[k];
      b.classList.toggle('off',!on);
      b.setAttribute('aria-pressed',on?'true':'false');
      var base=b.getAttribute('aria-label').replace(/（.*）$/,'');
      b.title=base+(on?'：開（點一下關）':'：關（點一下開）');
    });
  }
  function emit(){
    save();render();
    try{window.dispatchEvent(new CustomEvent('leyou-voice-channels',{detail:Object.assign({},state)}))}catch(e){}
    if(typeof window.onVoiceChannels==='function'){try{window.onVoiceChannels(Object.assign({},state))}catch(e){}}
  }
  function mount(){
    if(el||!document.body)return;
    var st=document.createElement('style');st.id='leVoicePanelCss';st.textContent=css;document.head.appendChild(st);
    el=document.createElement('div');el.id='leVoicePanel';el.setAttribute('role','group');el.setAttribute('aria-label','語音頻道');
    el.innerHTML='<div class="lvp-head">語音<button type="button" id="lvpMin" aria-label="收起語音面板">－</button></div>'
      +'<div class="lvp-body">'
      +'<div class="lvp-row all"><div class="lvp-lab">全體</div>'+btn('hearAll',HEADSET,'全體耳機')+btn('micAll',MIC,'全體麥克風')+'</div>'
      +'<div class="lvp-row team"><div class="lvp-lab">團隊</div>'+btn('hearTeam',HEADSET,'團隊耳機')+btn('micTeam',MIC,'團隊麥克風')+'</div>'
      +'</div>';
    document.body.appendChild(el);
    el.querySelectorAll('[data-vk]').forEach(function(b){
      b.addEventListener('click',function(){var k=b.getAttribute('data-vk');state[k]=!state[k];emit()});
    });
    el.querySelector('#lvpMin').addEventListener('click',function(){
      el.classList.toggle('min');
      this.textContent=el.classList.contains('min')?'＋':'－';
    });
    render();
  }
  window.LeVoicePanel={
    state:function(){return Object.assign({},state)},
    set:function(patch){Object.keys(patch||{}).forEach(function(k){if(k in state)state[k]=!!patch[k]});emit()},
    mount:mount,
    show:function(){mount();if(el)el.style.display=''},
    hide:function(){if(el)el.style.display='none'}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
