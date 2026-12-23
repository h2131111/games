/* 樂遊戲平台共用語音按鍵（2026-12-19 改版，照 MOBA 左下兩顆圓鈕）
   房間 / 遊戲中左下語音可收式：平常只露左緣小拉環（耳機＋麥克風小圖示），點開展開兩顆圓鈕，選定或點收起自動收回，不擋遊戲畫面；大廳入口頁不顯示。
   每顆點開選單三選一：關閉／全體／團隊，選定後自動收起；同時間每顆只有一種狀態，
   不會全體＋團隊同時開造成聲音重疊。按鈕下方小標籤顯示目前狀態。
   狀態仍存 localStorage 共用鍵，路由沿用 hearAll/micAll/hearTeam/micTeam：
   全體＝All+Team 開、團隊＝只 Team 開、關閉＝都關。切換派 leyou-voice-channels 事件。 */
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
  /* 每顆記住關閉前的模式（全體/團隊）：頂欄開關關再開回原模式，不要變全體 */
  var LAST_KEY='leyou-voice-lastmode';
  var lastMode={hear:'all',mic:'all'};
  try{var lm=JSON.parse(localStorage.getItem(LAST_KEY)||'null');
    if(lm){['hear','mic'].forEach(function(k){if(lm[k]==='all'||lm[k]==='team')lastMode[k]=lm[k]})}}catch(e){}
  ['hear','mic'].forEach(function(k){
    var k2={hear:['hearAll','hearTeam'],mic:['micAll','micTeam']}[k];
    if(state[k2[0]])lastMode[k]='all';else if(state[k2[1]])lastMode[k]='team';});
  function saveLast(){try{localStorage.setItem(LAST_KEY,JSON.stringify(lastMode))}catch(e){}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));
    localStorage.setItem('leyou-room-mic',(state.micAll||state.micTeam)?'1':'0');
    localStorage.setItem('leyou-room-hear',(state.hearAll||state.hearTeam)?'1':'0');}catch(e){}}
  var HEADSET='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-2.5a8 8 0 0 1 16 0V15"/><rect x="3" y="14" width="4.4" height="6.4" rx="2.1" fill="currentColor" stroke="none"/><rect x="16.6" y="14" width="4.4" height="6.4" rx="2.1" fill="currentColor" stroke="none"/><path d="M20.8 20.4a3.4 3.4 0 0 1-3.4 2.1h-3.2"/><circle cx="12.2" cy="22.4" r="1.15" fill="currentColor" stroke="none"/><line class="slash" x1="4.5" y1="20.5" x2="19.5" y2="4.5" stroke="#fb7185" stroke-width="2.4"/></svg>';
  var MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2.6" width="6" height="11.4" rx="3" fill="currentColor" stroke="none"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/><line class="slash" x1="4.5" y1="20.5" x2="19.5" y2="4.5" stroke="#fb7185" stroke-width="2.4"/></svg>';
  var css=''
   +'#leVoicePanel{position:fixed;left:0;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:9990;'
   +'display:flex;gap:10px;align-items:flex-end;color:#f2eefc;transition:transform .18s ease,opacity .18s ease;'
   +'font-family:-apple-system,"PingFang TC","Microsoft JhengHei",sans-serif;user-select:none;-webkit-user-select:none}'
   +'#leVoicePanel *{box-sizing:border-box}'
   +'#leVoicePanel .lvp-body{display:flex;gap:10px;align-items:flex-end;margin-left:10px}'
   +'#leVoicePanel.collapsed{transform:translateX(calc(-100% + 25px))}'
   +'#leVoicePanel .lvp-handle{width:25px;min-height:54px;opacity:.92;padding:5px 3px;border-radius:0 16px 16px 0;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;background:rgba(20,16,38,.92);border:1.5px solid rgba(216,179,106,.65);border-left:none;color:#f4e3bb;padding:5px 3px;box-shadow:0 8px 22px rgba(0,0,0,.5)}'
   +'#leVoicePanel .lvp-handle svg{width:14px;height:14px;display:block}'
   +'#leVoicePanel .lvp-handle .slash{display:none}'
   +'#leVoicePanel .lvp-handle .lvp-arrow{font-size:15px;font-weight:900;line-height:1;transition:transform .18s}'
   +'#leVoicePanel:not(.collapsed) .lvp-handle .lvp-arrow{transform:rotate(180deg)}'
   +'#leVoicePanel .lvp-handle[data-off="1"]{opacity:.65}'
   +'#leVoicePanel .lvp-cell{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px}'
   +'#leVoicePanel .lvp-btn{width:52px;height:52px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;cursor:pointer;'
   +'background:rgba(20,16,38,.88);border:1.5px solid rgba(216,179,106,.65);color:#f4e3bb;padding:12px;'
   +'box-shadow:0 8px 22px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.12);transition:transform .08s,opacity .15s}'
   +'#leVoicePanel .lvp-btn:active{transform:scale(.93)}'
   +'#leVoicePanel .lvp-btn svg{width:100%;height:100%;display:block}'
   +'#leVoicePanel .lvp-btn .slash{display:none}'
   +'#leVoicePanel .lvp-cell[data-mode="off"] .lvp-btn{opacity:.55;color:#9d97b8;border-color:rgba(157,151,184,.45)}'
   +'#leVoicePanel .lvp-cell[data-mode="off"] .lvp-btn .slash{display:block}'
   +'#leVoicePanel .lvp-cell[data-mode="team"] .lvp-btn{border-color:rgba(127,212,255,.75);color:#cdeaff}'
   +'#leVoicePanel .lvp-tag{font-size:10px;font-weight:900;letter-spacing:.1em;line-height:1;padding:3px 7px;border-radius:999px;'
   +'background:rgba(20,16,38,.85);border:1px solid rgba(216,179,106,.45);color:#f4e3bb;white-space:nowrap}'
   +'#leVoicePanel .lvp-cell[data-mode="team"] .lvp-tag{border-color:rgba(127,212,255,.6);color:#cdeaff}'
   +'#leVoicePanel .lvp-cell[data-mode="off"] .lvp-tag{border-color:rgba(157,151,184,.4);color:#9d97b8}'
   +'#leVoicePanel .lvp-menu{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%) translateY(6px);'
   +'display:flex;flex-direction:column;gap:4px;padding:6px;border-radius:14px;min-width:92px;'
   +'background:rgba(20,14,38,.94);border:1px solid rgba(216,179,106,.55);box-shadow:0 12px 30px rgba(0,0,0,.55);'
   +'opacity:0;pointer-events:none;transition:opacity .14s,transform .14s}'
   +'#leVoicePanel .lvp-cell.open .lvp-menu{opacity:1;pointer-events:auto;transform:translateX(-50%) translateY(0)}'
   +'#leVoicePanel .lvp-opt{border:1px solid transparent;background:rgba(255,255,255,.05);color:#ece7fa;border-radius:9px;'
   +'padding:8px 10px;font-size:13px;font-weight:900;letter-spacing:.12em;cursor:pointer;text-align:center;white-space:nowrap}'
   +'#leVoicePanel .lvp-opt:active{transform:scale(.96)}'
   +'#leVoicePanel .lvp-opt.sel{background:rgba(216,179,106,.22);border-color:rgba(216,179,106,.75);color:#ffe9b8}'
   +'#leVoicePanel .lvp-opt.sel[data-m="team"]{background:rgba(127,212,255,.18);border-color:rgba(127,212,255,.75);color:#d6f0ff}'
   +'#leVoicePanel .lvp-opt.sel[data-m="off"]{background:rgba(157,151,184,.2);border-color:rgba(157,151,184,.6);color:#cfcadd}'
   +'@media (orientation:landscape) and (max-height:560px){#leVoicePanel{bottom:calc(72px + env(safe-area-inset-bottom,0px))}'
   +'#leVoicePanel .lvp-btn{width:44px;height:44px;padding:10px}}';
  var el=null;
  var KINDS={
    hear:{all:'hearAll',team:'hearTeam',icon:HEADSET,name:'耳機'},
    mic:{all:'micAll',team:'micTeam',icon:MIC,name:'麥克風'}
  };
  var MODES=[['off','關閉'],['all','全體'],['team','團隊']];
  function modeOf(kind){
    var k=KINDS[kind];
    if(state[k.all])return 'all';
    if(state[k.team])return 'team';
    return 'off';
  }
  function setMode(kind,mode){
    var k=KINDS[kind];
    state[k.all]=(mode==='all');
    state[k.team]=(mode==='all'||mode==='team');
    if(mode==='all'||mode==='team'){lastMode[kind]=mode;saveLast()}
    emit();
  }
  /* 頂欄開關：開著就關，關著就回關閉前的模式（全體/團隊） */
  function toggle(kind){
    setMode(kind,modeOf(kind)==='off'?lastMode[kind]:'off');
    return modeOf(kind);
  }
  function render(){
    if(!el)return;
    Object.keys(KINDS).forEach(function(kind){
      var cell=el.querySelector('[data-kind="'+kind+'"]');if(!cell)return;
      var mode=modeOf(kind);
      cell.setAttribute('data-mode',mode);
      var lab=mode==='all'?'全體':(mode==='team'?'團隊':'關閉');
      cell.querySelector('.lvp-tag').textContent=lab;
      var btn=cell.querySelector('.lvp-btn');
      btn.setAttribute('aria-label',KINDS[kind].name+'：'+lab+'（點一下切換）');
      btn.title=KINDS[kind].name+'：'+lab;
      cell.querySelectorAll('.lvp-opt').forEach(function(o){
        var sel=o.getAttribute('data-m')===mode;
        o.classList.toggle('sel',sel);
        o.setAttribute('aria-checked',sel?'true':'false');
      });
    });
    var h=el.querySelector('.lvp-handle');
    if(h){
      var hm=modeOf('hear'),mm=modeOf('mic');
      var lab=function(m){return m==='all'?'全體':(m==='team'?'團隊':'關閉')};
      h.setAttribute('data-off',(hm==='off'&&mm==='off')?'1':'0');
      var open=!el.classList.contains('collapsed');
      h.setAttribute('aria-expanded',open?'true':'false');
      h.setAttribute('aria-label',(open?'收起語音按鍵':'展開語音按鍵')+'（耳機'+lab(hm)+'、麥克風'+lab(mm)+'）');
      h.title='語音：耳機'+lab(hm)+'・麥克風'+lab(mm);
    }
  }
  function emit(){
    save();render();
    try{window.dispatchEvent(new CustomEvent('leyou-voice-channels',{detail:Object.assign({},state)}))}catch(e){}
    if(typeof window.onVoiceChannels==='function'){try{window.onVoiceChannels(Object.assign({},state))}catch(e){}}
  }
  function closeMenus(){
    if(el)el.querySelectorAll('.lvp-cell.open').forEach(function(c){c.classList.remove('open')});
  }
  function mount(){
    if(el||!document.body)return;
    var st=document.createElement('style');st.id='leVoicePanelCss';st.textContent=css;document.head.appendChild(st);
    el=document.createElement('div');el.id='leVoicePanel';el.className='collapsed';el.setAttribute('role','group');el.setAttribute('aria-label','語音');
    el.innerHTML='<div class="lvp-body">'+Object.keys(KINDS).map(function(kind){
      return '<div class="lvp-cell" data-kind="'+kind+'" data-mode="all">'
        +'<div class="lvp-menu" role="radiogroup" aria-label="'+KINDS[kind].name+'範圍">'
        +MODES.map(function(m){return '<button type="button" class="lvp-opt" role="radio" data-m="'+m[0]+'">'+m[1]+'</button>'}).join('')
        +'</div>'
        +'<button type="button" class="lvp-btn" aria-haspopup="true">'+KINDS[kind].icon+'</button>'
        +'<div class="lvp-tag">全體</div></div>';
    }).join('')+'</div><button type="button" class="lvp-handle" aria-expanded="false">'+HEADSET+MIC+'<span class="lvp-arrow">›</span></button>';
    document.body.appendChild(el);
    el.querySelector('.lvp-handle').addEventListener('click',function(ev){
      ev.stopPropagation();
      closeMenus();
      el.classList.toggle('collapsed');
      render();
    });
    el.querySelectorAll('.lvp-cell').forEach(function(cell){
      var kind=cell.getAttribute('data-kind');
      cell.querySelector('.lvp-btn').addEventListener('click',function(ev){
        ev.stopPropagation();
        var was=cell.classList.contains('open');
        closeMenus();
        if(!was)cell.classList.add('open');
      });
      cell.querySelectorAll('.lvp-opt').forEach(function(o){
        o.addEventListener('click',function(ev){
          ev.stopPropagation();
          setMode(kind,o.getAttribute('data-m'));
          closeMenus();
          setTimeout(function(){if(el){el.classList.add('collapsed');render()}},350);
        });
      });
    });
    document.addEventListener('click',function(ev){
      if(el&&!el.contains(ev.target)){closeMenus();if(!el.classList.contains('collapsed')){el.classList.add('collapsed');render()}}
    });
    render();
  }
  window.LeVoicePanel={
    state:function(){return Object.assign({},state)},
    mode:modeOf,
    setMode:setMode,
    toggle:toggle,
    lastMode:function(kind){return lastMode[kind]},
    set:function(patch){Object.keys(patch||{}).forEach(function(k){if(k in state)state[k]=!!patch[k]});
      ['hear','mic'].forEach(function(k){var m=modeOf(k);if(m!=='off')lastMode[k]=m});saveLast();emit()},
    mount:mount,
    show:function(){mount();if(el)el.style.display='flex'},
    hide:function(){if(el)el.style.display='none'},
    expand:function(){mount();if(el){el.classList.remove('collapsed');render()}},
    collapse:function(){if(el){closeMenus();el.classList.add('collapsed');render()}}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
