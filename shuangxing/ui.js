/* 《雙星之契》二十位橫版 — 畫面。規則都在 engine.js */
{
const $=s=>document.querySelector(s),{D,IDS,def}=C,TOP={goro:0,bell:8,dice:2,market:4,shadow:0,rin:7,yuu:6,zero:0,wave:0,light:3,crow:0,guide:7,detective:6,cat:8,traveler:4,auction:2,star:3,drum:0,druid:5,chef:6},CX={goro:.42,bell:.38,dice:.38,market:.42,shadow:.37,rin:.40,yuu:.5,zero:.42,wave:.34,light:.36,crow:.42,guide:.38,detective:.44,cat:.40,traveler:.40,auction:.42,star:.36,drum:.40,druid:.44,chef:.44};
const IMG=window.IMGDATA||{},pic=(id,i)=>`<img src="${IMG[id+String(i).padStart(2,'0')]||''}" alt="" draggable="false">`,cp=c=>pic(c.id,c.i),face=id=>`<img src="${IMG['f-'+id]||''}" alt="" draggable="false">`;
const BELL='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3a4 4 0 0 1 4 4c7 2 10 9 10 16 0 6 2 10 6 13H4c4-3 6-7 6-13 0-7 3-14 10-16a4 4 0 0 1 4-4Z" fill="#ffcf4a"/><path d="M4 36h40v4H4z" fill="#b87a1e"/><circle cx="24" cy="43" r="4" fill="#b87a1e"/></svg>';
const PIP={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const die=n=>`<svg class="dv" viewBox="0 0 30 30" role="img" aria-label="${n} 點"><rect x="1" y="1" width="28" height="28" rx="6" fill="#fff6e4"/>${PIP[n].map(k=>`<circle cx="${7+k%3*8}" cy="${7+(k/3|0)*8}" r="3" fill="${n===6?'#c4281b':'#251600'}"/>`).join('')}</svg>`;
const ARW='<svg viewBox="0 0 22 14" aria-hidden="true"><path d="M1 5h11V1l9 6-9 6V9H1z" fill="currentColor"/></svg>';
const HOLD=3200,SP=[.5,1,2],KEY='shuangxing-twenty-land-1';
let basic=false;try{basic=localStorage.getItem('shuangxing-basic')==='1';const _bq=new URLSearchParams(location.search).get('basic');if(_bq!==null)basic=_bq==='1'}catch(e){}
let sel=[],foe=[],G=null,S=[],i=0,shown='',phase='home',res={},seen={},dr=[],plan=null,pick=null,pos=null,dieAt=null,mode='',auto=false,speed=1,timer=0,coach=false,back=[],over=false,intro=null,foc='goro',done={};
const sfx=n=>{try{window.LeSfx&&LeSfx.play(n)}catch(e){}};
/* 聲音 */
let mute=false,bgm=null;try{mute=localStorage.getItem('leyou-sfx-off')==='1'}catch(e){}
function music(on){if(!on||mute){bgm&&bgm.pause();return}if(bgm){bgm.play().catch(()=>{});return}
 if(window.TAG_MUSIC_BATTLE){bgm=new Audio(TAG_MUSIC_BATTLE);window.__sxBgm=bgm;bgm.loop=true;bgm.volume=.22;bgm.play().catch(()=>{});return}
 if(!$('#mus')){const s=document.createElement('script');s.id='mus';s.src='shuangxing/music.js?v=20270102sx';s.onload=()=>music(true);document.head.append(s)}}
/* 存檔：關掉再開可以接著打 */
function save(){try{localStorage.setItem(KEY,JSON.stringify({v:1,G,S,i,phase,res,seen,dr,plan,auto,speed,sel}))}catch(e){}}
function load(){try{const o=JSON.parse(localStorage.getItem(KEY));return o&&o.v===1&&o.G&&(o.phase==='fight'||o.phase==='pick')?o:null}catch(e){return null}}
/* 隊伍列 */
const cur=()=>phase==='pick'||!S[i]?C.view(G):S[i];
const nextUp=()=>(G.round+1)%2===1,starTxt=f=>f.stars.map(k=>k?'★':'☆').join('');
function badge(f,s){if(G&&G.basic)return'';const T=cur().t[s],n=phase==='pick'?-1:i,u=(t,c)=>t?`<u class="${c||''}">${t}</u>`:'';switch(f.id){
 case'goro':return u('不倒',f.undy?'gone':'');case'dice':return`<u>${f.dice.map(die).join('')}</u>`;case'market':return u(f.coin<0?'欠 '+-f.coin:f.coin+' 金',f.coin<0?'bad':'');case'shadow':return u(f.memo&&'有記住');
 case'rin':return u(f.st?'拔刀':'收刀',f.st?'':'dimx');case'zero':return u(f.jam?'過熱':`熱 ${f.heat}`,f.jam?'bad':'');case'yuu':return u(T.marks&&`附身 ${T.marks}`);case'wave':return u((phase==='pick'?nextUp():T.up)?'漲潮':'退潮',(phase==='pick'?nextUp():T.up)?'':'dimx');
 case'light':return u(n>=0&&T.lits.includes(n)&&'照亮');case'guide':return u(T.boost&&`帶路 ${T.boost}`);case'detective':return u(`線索 ${f.clue}`);case'cat':return u(n>=0&&f.combo>1&&`連擊 ${f.combo}`);case'traveler':return u(f.road.length>2?'走完了':`${f.mile}/4 里`);
 case'auction':return u(n>=0&&T.won&&'得標');case'star':return u(starTxt(f));case'drum':return u(n>=0&&(n+1)%3===0&&'強拍');case'druid':{const m=Object.keys(T.mush).length;return u(m&&`菇 ${m}`)}case'chef':return u(`肉${f.meat} 菜${f.veg}`)}return''}
const team=(s,on)=>`<div class="team ${s?'op':'me'}">${cur().t[s].f.map((f,k)=>{const v=phase==='fight'&&S[i]&&S[i].lost?S[i].lost[s][k]:0;return `<button class="f ${f.id===on?'on':''} ${v?'hurt':''} ${f.hp<=0?'dead':''}" data-f="${f.id}" aria-label="看${D[f.id].n}的說明">${face(f.id)}${v?`<mark>-${v}</mark>`:''}${f.fea?`<s aria-label="${f.fea} 根羽毛">羽${f.fea}</s>`:''}<span><b>${D[f.id].s}${badge(f,s)}</b><i><span style="width:${f.hp/f.max*100}%"></span></i><small>${f.hp>0?`${f.hp}/${f.max}　力 ${f.p}`:'倒下了'}</small></span></button>`}).join('')}</div>`;
/* 小牌上的記號：對手的菇、照亮、強拍 */
const has=(s,id)=>G.t[s].f.some(f=>f.id===id);
const mark=(s,n,V,lits)=>{if(G.basic)return'';const m=V.t[1-s].mush[n],A=[];if(m)A.push(['sh','菇'+m]);if(!s&&has(s,'light')&&(lits||V.t[s].lits).includes(n))A.push(['li','照亮']);if(has(s,'drum')&&(n+1)%3===0)A.push(['dr','強拍']);return A.map(([c,t],k)=>`<s class="${c}" ${k?`style="top:${k*15}px"`:''}>${t}</s>`).join('')};
const mid=(n,t,ring)=>`<div id="mid">${G.has?`<div class="bell ${n<2||ring?'near':''}">${BELL}<b>${ring?'響':n}</b></div>`:`<div class="bell none">${phase==='pick'?`第 ${G.round+1} 輪`:'VS'}</div>`}<p>${t}</p></div>`;
/* 選角 */
function home(){phase='home';back=[];for(const x of['fight','pick','over','panel','sheet','first'])$('#'+x).hidden=true;$('#home').hidden=false;music(true);clearTimeout(timer);
 $('#snd').textContent=mute?'聲音：關':'聲音：開';$('#resume').hidden=!load();
 $('#five').innerHTML=IDS.map(id=>`<button class="hero ${sel.includes(id)?'on':''} ${foc===id?'foc':''}" data-h="${id}" aria-pressed="${sel.includes(id)}" aria-label="${D[id].n}"><img src="${IMG[id+String(TOP[id]).padStart(2,'0')]||''}" alt="" draggable="false" style="object-position:${Math.max(0,Math.min(100,(CX[id]-.25)*200))}% 25%"><span><b>${D[id].s}</b><small>${basic?'基礎規則':D[id].tag}</small></span>${sel.includes(id)?`<em>${sel.indexOf(id)+1}</em>`:''}</button>`).join('');
 const d=D[foc];$('#lineup').innerHTML=`<p><strong>${d.n}</strong>　${basic?'基礎規則：大家同一套基礎牌':'難度 '+'●'.repeat(d.lv)+'○'.repeat(4-d.lv)}<br>${basic?'攻擊、重擊、格擋、回復、連打、破防、反擊、力量提升、大回復、終結。血量力量照角色，專屬機制不開。':d.line}</p><button class="btn ${basic?'go':''}" data-go="basic" aria-pressed="${basic}">基礎規則：${basic?'開':'關'}</button><button class="btn" data-go="basicInfo">基礎規則詳情</button><button class="btn" data-f="${foc}">說明</button><button class="btn" data-go="dice2">隨機</button><button class="btn go" data-go="first" ${sel.length<2?'disabled':''}>${sel.length<2?`還要選 ${2-sel.length} 位`:'選好了'}</button>`}
/* 選完角色才排起始牌：左邊先翻 */
function first(){phase='home';$('#home').hidden=$('#over').hidden=true;$('#first').hidden=false;
 $('#first').innerHTML=`<header><h1>誰先出手？<small>攻擊會打同一步翻牌的對手</small></h1><span class="vsf">對手${foe.map(id=>`<button data-f="${id}" aria-label="看${D[id].n}的說明">${face(id)}<b>${D[id].s}</b></button>`).join('')}</span></header>
 <div class="duo">${sel.map((id,k)=>{const c=basic?C.BASIC[0]:D[id].c[0];return `${k?'<button class="btn go" data-go="flip" aria-label="兩張對調">⇄<br>對調</button>':''}<button class="st" data-w="0-${id}-0-0">${pic(id,0)}<em>第 ${k+1} 步</em><span><small>${D[id].n}</small><b>${c.n}</b>${c.t}</span></button>`}).join('')}</div>
 <footer><button class="btn" data-go="home">重選角色</button><p>點牌看大圖。之後每輪的新牌，會放在這兩張的最前或最後</p><button class="btn go" data-go="start">開戰</button></footer>`}

/* VS 對決畫面：我方藍左、對方紅右，關門對撞跳 VS */
let vsTimer=0;
function vsShow(done){let v=$('#vs');if(!v){v=document.createElement('div');v.id='vs';document.body.append(v)}
 const side=(ids,cls,tag)=>`<div class="side ${cls}"><span class="tag">${tag}</span>${ids.map(id=>`<div class="who"><img src="${IMG[id+String(TOP[id]).padStart(2,'0')]||''}" alt="" draggable="false"><b>${D[id].n}</b></div>`).join('')}</div>`;
 v.className='shake';v.innerHTML=side(sel,'L','我方')+side(foe,'R','對方')+'<div class="flash"></div><div class="vsmark">VS</div><div class="skip">點一下跳過</div>';v.hidden=false;
 setTimeout(()=>sfx('ko'),620);
 const end=()=>{clearTimeout(vsTimer);v.hidden=true;v.onclick=null;done()};
 v.onclick=end;vsTimer=setTimeout(end,2300)}
const toFirst=()=>{foe=C.shuffle(IDS.filter(x=>!sel.includes(x)),{seed:(Date.now()^Math.random()*1e9)|0}).slice(0,2);vsShow(first)};
function start(){G=C.newMatch(sel,foe,(Date.now()^Math.random()*1e9)|0,basic);S=[];res={};seen={};over=false;$('#first').hidden=true;G.t.forEach(t=>t.f.forEach(f=>D[f.id].c.forEach((c,k)=>{new Image().src=IMG[f.id+String(k).padStart(2,'0')]||'' })));battle();ask();music(true)}
/* 一輪戰鬥 */
function battle(pre){S.forEach(x=>x.x.forEach(y=>{if(y.c){res[y.c.u]={r:G.round-1,L:x.L};seen[y.c.u]=1}}));S=C.run(G);const P=[...(pre||[]),...(S[0].open||[])];if(P.length)S[0].pre=P;intro=P.length?P:null;i=0;shown='';show('fight');save()}
function show(p){phase=p;for(const x of['fight','pick','over'])$('#'+x).hidden=x!==p;$('#panel').hidden=true;p==='fight'?fight():p==='pick'?choose():finish()}
function hit(s,x){const a=[],m=x.hurt?['-'+x.hurt,'d']:x.got?['+'+x.got,'h']:x.note?[x.note,'s']:null;if(x.hurt&&x.got)a.push('回復 '+x.got+(x.top?'，補滿':''));else if(x.top)a.push('血滿了');if(m&&m[0]!==x.note&&x.note)a.push(x.note);
 if(x.tolled)a.push(`鐘響 -${C.TOLL}${x.tolled>1?'，兩人都中':''}`);if(x.pay)a.push(`自付 ${x.pay} 血`);if(x.gold)a.push(`+${x.gold} 金${x.full?'，袋滿':''}`);if(x.up)a.push('力量 +1');if(x.weak)a.push('力量 -1');if(x.undy)a.push(`不倒！回到 ${C.RISE} 血`);a.push(...x.tg);if(a.length>4)a.length=4;
 return m||a.length?`<div class="hit ${s?'op':'me'} ${m?m[1]:'s'}">${m?m[0]:''}${a.map(t=>`<small>${t}</small>`).join('')}</div>`:''}
const last=()=>S.length-1;
/* 影戲抄到的實際效果（只抄基本的） */
const took=(x,p)=>{const e=C.copyEff(x.c,x.from);return e.k==='a'?`照抄這一招，用自己的力量打${e.pierce?'，擋不住':''}`:e.k==='b'?'只抄到格擋，沒有附加效果':e.heal?`抄到回復 ${e.heal}`:`抄到對手力量 -${e.drain}`};
function fight(){const s=S[i],an=shown!==G.round+'-'+i?'in':'',X=s.x;if(an){shown=G.round+'-'+i;const hurt=Math.max(X[0].hurt,X[1].hurt);sfx(s.rang?'bell':hurt>5||X.some(x=>x.tg.includes('連星！'))?'heavy':hurt?'hit':X.some(x=>x.note==='擋下')?'shield':X.some(x=>x.got)?'heal':'card')}
 const half=k=>{const x=X[k];return `<div class="half ${k?'op':'me'} ${an} ${x.off||!x.c?'off':''}">${x.c?cp(x.c):pic(x.hurtId||s.t[k].f[0].id,TOP[x.hurtId||s.t[k].f[0].id])}</div>`};
 const play=k=>{const x=X[k],d=x.c&&def(x.c);return `<div class="play ${k?'op':'me'}">${x.from?`<span class="cp">${cp(x.from)}${x.rep?`${D[x.from.id].s}再打一次`:'變成'}「${def(x.from).n}」</span>`:''}<h2>${d?d.n:'沒有牌'}</h2><p>${d?(x.from&&!x.rep?took(x,s.t[k].f.find(f=>f.id==='shadow').p):d.t):`${S.some(y=>y.x[1-k].c&&y.x[1-k].c.tmp)?`${k?'我方':'對方'}市集花錢多打一張`:`${k?'我方':'對方'}的牌比較多`}，這一步只有${k?'我方':'對方'}出手${x.hurtId?`，打中${D[x.hurtId].s}`:''}`}</p></div>`};
 const strip=k=>`<div class="row ${k?'op':'me'}">${S.map((y,n)=>{const c=y.x[k].c;return k&&n>i?`<span class="c x">?${mark(k,n,s)}</span>`:!c?'<span class="c x">空</span>':`<button class="c ${n<i?'past':n===i?'now':''}" data-c="${k}-${n}" aria-label="看${def(c).n}">${cp(c)}<em>${c.tmp?'多打':n+1}</em>${n>=i?mark(k,n,s):''}</button>`}).join('')}</div>`;
 const calc=[0,1].map(k=>{const x=X[k],to=x.aim||x.tid;if(!x.c||!to)return'';const own=x.rep?s.t[k].f.find(f=>f.id!==x.c.id).id:x.c.id,v=x.calc?String(x.calc).split(/[＝→]/).pop().trim():'',t=v&&v!=='0'?`<b>-${v}</b>${x.calc.length>v.length&&x.calc.length<11?`<small>${x.calc}</small>`:''}`:`<b>${x.blocked?'被擋下':'沒傷害'}</b>`,nm=(k?'對方':'我方')+D[own].s;
  return x.self?`<div class="ln op" role="img" aria-label="${nm}打自己">${face(own)}<span>打自己</span>${t}</div>`:`<div class="ln ${k?'op':'me'}" role="img" aria-label="${nm}打${D[to].s}">${k?face(to):face(own)}${ARW}${k?face(own):face(to)}${t}</div>`}).join(''),end=i>=last();
 $('#fight').innerHTML=half(0)+half(1)+'<div id="cut"></div>'+team(0,X[0].c?X[0].c.id:X[0].hurtId)+team(1,X[1].c?X[1].c.id:X[1].hurtId)+mid(s.bell,s.rang?`第 ${i+1} 步鐘響！`:`第 ${G.round} 輪・第 ${i+1} 步`,s.rang)+play(0)+play(1)+hit(0,X[0])+hit(1,X[1])+(calc?`<div id="calc">${calc}</div>`:'')
 +(X.some(x=>x.undy)?'<div id="undy">格羅不倒！站起來了</div>':'')+(intro&&!i?`<div id="intro"><h2>第 ${G.round} 輪開場</h2>${intro.map(t=>`<p>${t}</p>`).join('')}<button class="btn go" data-go="next">看戰鬥</button></div>`:'')
 +`${coach?'<div id="tip"></div>':''}<div id="bar" class="${coach?'coach':''}">${strip(0)}<div class="ctl"><button class="btn" data-go="log">紀錄</button><button class="btn" data-go="prev" ${i?'':'disabled'}>上一步</button>${auto&&!end?`<button class="btn" data-go="speed">${speed}×</button><button class="btn go" data-go="mode" data-tip="想自己慢慢按，點這裡改手動\n點一下畫面開始">改手動</button>`:`${end?'':'<button class="btn" data-go="mode" data-tip="想讓它自己播，點這裡改自動\n點一下畫面開始">改自動</button>'}<button class="btn go" data-go="next">${!end?'下一步':over?'看結果':G.win!==null?'看結果':'去選牌'}</button>`}</div>${strip(1)}</div>`;
 document.querySelectorAll('#bar .row').forEach(r=>{const n=r.children[i];if(n)r.scrollLeft=n.offsetLeft-r.offsetLeft-r.clientWidth/2+19});tick()}
const free=()=>!coach&&$('#sheet').hidden&&$('#panel').hidden&&phase==='fight';
/* 自動播放：看說明或紀錄時會停住，關掉才繼續；最後一步停住等玩家 */
function tick(){clearTimeout(timer);if(auto&&intro&&!i&&free()){timer=setTimeout(()=>{if(auto&&free()){intro=null;fight()}},(1600+intro.length*900)/speed);return}if(auto&&i<last()&&free())timer=setTimeout(()=>{if(auto&&free()&&i<last()){i++;fight()}},(HOLD+(S[i].rang?700:0)+(S[i].x.some(x=>x.tg.length>1)?600:0))/speed)}
/* 說明頁：back 記住上一頁 */
const sheet=(h,fn)=>{$('#sheet').innerHTML=h;$('#sheet').hidden=false;$('#sheet').scrollTop=0;clearTimeout(timer)};
const top=()=>`<div class="top">${back.length>1?'<button class="btn" data-go="ret">返回</button>':''}<button class="btn" data-go="shut">關閉</button></div>`;
const open=(fn,...a)=>{back.push([fn,a]);fn(...a)};
function ask(){sheet(`<div class="ask"><h2>這場戰鬥要怎麼看？</h2><p>對手是${G.t[1].f.map(f=>D[f.id].s).join('和')}。看法在戰鬥中隨時可以改</p><div class="sp">${SP.map(v=>`<button class="btn ${v===speed?'on':''}" data-sp="${v}">${v}×</button>`).join('')}</div><div class="two"><button class="btn go" data-go="auto">自動播放</button><button class="btn" data-go="hand">手動，自己按</button></div></div>`)}
function order(){const len=S.length,cnt=k=>S.filter(x=>x.x[k].c).length,Mu=C.view(G),row=k=>S.map((x,n)=>x.x[k].c?`<button class="big ${k?'op':'me'}" data-c="${k}-${n}">${cp(x.x[k].c)}<span>${def(x.x[k].c).n}</span>${G.t[k].deck.some(c=>c.u===x.x[k].c.u&&c.poss)?'<s class="po">下次附身發作</s>':''}${x.x[k].c.tmp?'<s class="li r">只打這輪</s>':Mu.t[1-k].mush[n]?`<s class="sh r">菇${Mu.t[1-k].mush[n]}</s>`:''}</button>`:'<span class="nil">沒有牌</span>').join('');
 sheet(`${top()}<button class="btn" style="float:right" data-go="replay">重看戰鬥</button><button class="btn" style="float:right;margin-right:8px" data-go="rules">怎麼玩</button><h2>第 ${G.round} 輪的出牌順序</h2><div class="vs" style="grid-template-columns:36px repeat(${len},minmax(76px,1fr))"><b>我方<br>${cnt(0)} 張</b>${row(0)}<span></span>${S.map((x,n)=>`<span>第 ${n+1} 步${x.rang?'・鐘響':''}</span>`).join('')}<b>對方<br>${cnt(1)} 張</b>${row(1)}</div>`)}
/* 選牌時的牌序，包含剛選好位置的那張 */
const mine=()=>{const d=G.t[0].deck.slice();if(pick!==null&&pos!==null)d.splice(pos?d.length:0,0,dr[pick]);return d};
const find=u=>G.t[0].deck.find(c=>c.u===u)||dr.find(c=>c.u===u);
function guess(c){const dk=mine(),k=dk.indexOf(c),d=def(c),nm=x=>x?C.baseOf(x)?`「${def(x).n}」`:`「${def(x).n}」（不能抄，變普通攻擊）`:'';if(k<0)return'選好放最前或最後，就會顯示它可能變成什麼。';
 const m=G.t[0].f.find(f=>f.id!=='shadow'),src=d.only||c.src||'foe',memo=dk.slice(0,k).some(x=>def(x).memo)?'前面有會「記住」的牌，記到了就先用那張。':'';
 if(src==='mate'){let l=m.last;dk.slice(0,k).forEach(x=>{if(x.id===m.id)l=x});return`下一輪會變成${nm(l)}。${memo}`}
 const f=G.t[1];if(!k)return`下一輪會變成${nm(f.last)}。${memo}`;const a=f.deck[k-1]||f.deck[f.deck.length-1],b=k>1?nm(f.deck[k-2]):'對手的新牌';return`對手新牌放最後的話，變成${nm(a)}；放最前的話，變成${b}。${memo}`}
/* 這張牌下一輪會碰到對手哪張：對手的新牌還不知道放前面還是後面，兩種都寫 */
const kd=c=>{const d=def(c),dk=mine(),k=dk.indexOf(c),fl=dk.slice(0,Math.max(0,k)).filter(x=>x.id==='wave'&&x.i===7).length;return d.lo&&d.lo.k&&nextUp()===(fl%2===1)?d.lo.k:d.k};
function meet(c){const dk=mine(),k=dk.indexOf(c),F=G.t[1].deck,atk=kd(c)==='a',nm=x=>`${atk?'打':'碰到'}<img class="fi" src="${IMG['f-'+x.id]||''}" alt="">${D[x.id].s}「${def(x).n}」`,no=atk?'對手沒牌，打他上一個翻牌的人':'對手沒牌',nw=`${atk?'打到':'碰到'}那張新牌`;
 if(k<0)return'選好放最前或最後，就會顯示這一步碰到誰。';
 const a=k<F.length?nm(F[k]):k===F.length?nw:no,b=!k?nw:k-1<F.length?nm(F[k-1]):no;
 return a===b?`這一步${a}。`:`他新牌放最後：${a}。放最前：${b}。`}
const RULE='攻擊打對手同一步翻牌的那個人。他那一步沒有牌，就打他上一個翻牌的人。';
function rules(){sheet(`${top()}<h2>怎麼玩${(phase==='home'?basic:G&&G.basic)?'・基礎規則':''}</h2><div class="who" style="display:block"><h3>打誰</h3><p>${RULE}</p><h3>一輪怎麼走</h3><p>雙方的牌從第 1 步開始，一步各翻一張，同時出手。打完抽 3 張，選 1 張放進牌序最前或最後，下一輪整副再翻一次。所以兩邊的牌每輪都會各多 1 張。${(phase==='home'?basic:G&&G.basic)?'':'只有市集能花 4 金再多打 1 張，而且打完那一輪就收回。'}</p><h3>格擋</h3><p>對手同一步出攻擊，就擋掉整張，羈絆 +1。寫「擋不住」的牌照樣會中。羈絆滿 3 可以把相鄰兩張牌換位置。</p><h3>力量</h3><p>力量加減整場都有效，最低剩 1，最多比開場多 3。</p><h3>勝負</h3><p>任何一人倒下，那一隊就輸。同時倒下，比搭檔剩的血。打滿 ${C.LIMIT} 輪就比總傷害。</p>${(phase==='home'?basic:G&&G.basic)?'<h3>基礎規則</h3><p>二十位共用同一套十張基礎牌：攻擊、重擊、格擋、回復、連打、破防、格擋反擊、力量提升、大回復、終結。血量和力量照角色，鐘、拍賣、商店、骰子這些專屬機制都不開。羈絆照常，格擋成功 +1，滿 3 換位。想打完整角色機制，回選角把「基礎規則」關掉。</p>':'<h3>角色的決定</h3><p>有些角色選牌時要多做一個決定，例如照亮哪一步、猜對手的牌、出價。按黃框的按鈕就能改。沒按的話，猜牌和照亮照上次的選擇，出價固定出 1 血。</p>'}<h3>同一步的先後</h3><p>先取消，再付血付錢（被取消的牌還是要付），雙方傷害一起算，然後才回血${(phase==='home'?basic:G&&G.basic)?'':'，最後鐘倒數'}。所以血先歸零的人，同一步的回復救不回來。</p>${phase==='home'?'':'<div class="sp" style="margin-top:12px"><button class="btn" data-go="home">離開這場</button></div><p>這場會自動存著，可以回來繼續。</p>'}</div>`)}
function card(o){const d=def(o.c),s=o.s,live=o.u&&phase==='pick'&&!s?find(o.u):null;let extra='';
 if(live){const f=C.fof(G.t[0],live.id),inDeck=mine().includes(live);
  if(d.slot){const ok=f.dice.filter(n=>d.slot!==6||n===6);extra=`<p><strong>${live.die?'已塞進':'塞骰子'}</strong>${!inDeck?'：先選好放最前或最後':live.die||ok.length?'':d.slot===6?'：還沒有 6 點':'：還沒有存骰'}</p><div class="sp">${live.die?`<button class="btn" data-take="${live.u}">${live.die} 點，收回</button>`:inDeck?f.dice.map((n,k)=>d.slot===6&&n!==6?'':`<button class="btn" data-put="${live.u}-${k}">${n} 點</button>`).join(''):''}</div>`}
  if(d.opt){const v=live.pay===undefined?d.opt:live.pay,L=d.all?[0,d.opt]:[...Array(d.opt+1).keys()];extra=`<p><strong>翻到時要花多少</strong></p><div class="sp">${L.map(n=>`<button class="btn ${v===n?'on':''}" data-pay="${live.u}-${n}">${n?`花 ${n} 金`:'不花'}</button>`).join('')}</div>`}
  if(d.src)extra=`<p><strong>要抄誰的上一張</strong></p><div class="sp">${[['foe','抄對手'],['mate','抄搭檔']].map(([k,t])=>`<button class="btn ${(live.src||'foe')===k?'on':''}" data-src="${live.u}-${k}">${t}</button>`).join('')}</div>`;
  if(d.k==='c')extra+=`<p class="res">${guess(live)}</p>`;if(d.k!=='c')extra+=`<p class="res"><strong>${kd(live)==='a'?'會打誰':'會碰到誰'}</strong>　${meet(live)}</p>`}
 let r=null;const n=S.findIndex(x=>x.x.some(y=>y.c&&y.c.u===o.u));if(o.u&&n>=0&&(phase!=='fight'||n<=i||over))r={r:G.round,L:S[n].L,n};else if(o.u&&res[o.u])r=res[o.u];
 sheet(`${top()}<div class="one ${s?'op':'me'}">${cp(o.c)}<div><small>${o.w||(s?'對方':'我方')}・${D[o.c.id].n}</small><h2>${d.n}</h2><p>${d.t}</p><p class="res" style="color:#cfc4dd">${d.x}</p>${extra}${r?`<p class="res"><strong>第 ${r.r} 輪的結果</strong><br>${r.L.join('。')||'沒有效果'}。</p>`:o.u?'<p class="res" style="color:#cfc4dd">還沒打過，沒有上一輪的結果。</p>':''}</div></div>`)}
/* 點頭像：玩法重點、被動、目前狀態、整副牌 */
function who(id){const bm=phase==='home'?basic:G&&G.basic,d=D[id],inG=phase!=='home',s=inG&&G.t[1].f.some(f=>f.id===id)?1:0,V=inG?cur():null,f=V&&V.t[s].f.find(x=>x.id===id),T=inG&&G.t[s];let st=[];
 if(f){st=[`生命 ${f.hp}/${f.max}`,`力量 ${f.p}${f.p!==d.p?`（開場 ${d.p}）`:''}`];
  if(!bm&&id==='goro')st.push(f.undy?'不倒用掉了':'不倒還沒用',...(phase==='fight'&&f.paid?[`本輪付了 ${f.paid} 血`]:[]),...(f.roar?['咆哮中：下一張攻擊 +2']:[]),...(f.boil?['沸騰中：扣血牌免費']:[]));
  if(!bm&&id==='bell')st.push(`鐘倒數 ${V.bell}`);if(!bm&&id==='dice')st.push(f.dice.length?'存骰 '+f.dice.map(die).join(''):'沒有存骰');
  if(!bm&&id==='market'){const w=phase==='pick'?C.shopWhy(T):'';st.push(f.coin<0?`欠 ${-f.coin} 金`:`${f.coin} 金`,...(phase==='pick'?[w?`商店：${w}`:'商店可以買一次']:[]))}
  if(!bm&&id==='shadow')st.push(f.memo?`記住「${def(f.memo).n}」`:'沒有記住的牌');const T2=V.t[s],mu=Object.entries(T2.mush);if(!bm&&id==='rin')st.push(f.st?'拔刀：下一張攻擊更強':'收刀');if(!bm&&id==='zero')st.push(`熱量 ${f.heat}`,...(f.jam?['過熱，下一張會當機']:[]));if(!bm&&id==='wave')st.push(phase==='pick'?`下一輪${nextUp()?'漲潮':'退潮'}`:`現在${T2.up?'漲潮':'退潮'}`);if(!bm&&id==='yuu')st.push(phase==='pick'?(G.t[1-s].deck.filter(c=>c.poss).map(c=>`已附身「${def(c).n}」`).join('、')||'沒有附身中的牌'):`附身中 ${T2.marks} 張`);if(id==='light'&&phase==='fight')st.push(`已照亮第 ${T2.lits.filter(n=>!s||n<=i).map(n=>n+1).join('、')||'？'} 步`);if(!bm&&id==='guide')st.push(`帶路 ${T2.boost}`);if(!bm&&id==='detective')st.push(`線索 ${f.clue}/3`);if(id==='cat'&&phase==='fight')st.push(`連擊 ${f.combo}`);if(!bm&&id==='traveler')st.push(`${f.mile}/4 里`,...(f.road.length?f.road.map(k=>C.ROAD[k][0]+'：'+C.ROAD[k][1]):['還沒到過站']));if(!bm&&id==='auction')st.push(phase==='pick'?`下一輪拍「${C.LOT[G.lot]?C.LOT[G.lot][0]:''}」`:T2.won?`本輪得標，出 ${T2.bid} 血`:'本輪沒得標');if(!bm&&id==='star')st.push(`星 ${starTxt(f)}（頭中尾）`,`連星過 ${f.nova} 次`);if(!bm&&id==='druid')st.push(...(mu.length?mu.map(([n,z])=>`第 ${+n+1} 步：${z} 級菇`):['場上沒有菇']));if(!bm&&id==='chef')st.push(`肉 ${f.meat}`,`菜 ${f.veg}`);if(f.fea)st.push(`身上有 ${f.fea} 根羽毛`);st.push(`羈絆 ${V.t[s].bond}/3`)}
 else st=[`生命 ${d.hp}`,`力量 ${d.p}`,...(bm?['基礎規則']:id==='market'?['2 金']:id==='bell'?['鐘從 6 開始']:[])];
 const has=k=>{if(inG&&(T.gone||[]).some(c=>c.id===id&&c.i===k))return'永久消失';if(!inG)return k?'':'起始牌';if(!s){const c=(phase==='pick'?mine():T.deck).find(c=>c.id===id&&c.i===k);return c?'在牌序裡':''}
  const c=T.deck.find(c=>c.id===id&&c.i===k),on=S.some((x,n)=>(phase!=='fight'||n<=i)&&x.x[1].c&&x.x[1].c.id===id&&x.x[1].c.i===k);return on||(c&&seen[c.u])?'亮過了':''};
 const uid=k=>{if(!inG||!has(k))return 0;const c=(s||phase!=='pick'?T.deck:mine()).find(c=>c.id===id&&c.i===k);return c?c.u:0};
 sheet(`${top()}<div class="${s?'op':'me'}"><div class="who">${pic(id,TOP[id])}<div><h2>${d.n}${inG?`<small style="font-size:14px;font-weight:500">　${s?'對方':'我方'}</small>`:''}</h2><h3>玩法重點</h3><ul>${bm?'<li>基礎規則：大家同一套基礎牌</li><li>血量力量照角色，專屬機制不開</li>':d.how.map(t=>`<li>${t}</li>`).join('')}</ul></div></div><div class="who" style="display:block">${bm?'<h3>基礎規則</h3><p>沒有專屬被動。格擋成功羈絆 +1，滿 3 可以換位。</p>':`<h3>被動「${d.pn}」</h3><p>${d.pt}</p>`}<h3>${inG?'目前狀態':'開場狀態'}</h3><div class="now5">${st.map(t=>`<span>${t}</span>`).join('')}</div><h3>整副牌</h3></div><div class="ten">${(bm?C.BASIC:d.c).map((c,k)=>{const h=has(k);return `<button class="${h?'has':''}" data-w="${s}-${id}-${k}-${uid(k)}">${pic(id,k)}<span><b>${c.n}</b>${h?`<em>${h}</em><br>`:''}${c.t}</span></button>`}).join('')}</div></div>`)}
/* 選牌 */
function enter(){done={};{const o=G.t[0].ord,f=C.fof(G.t[0],'chef');delete o.bid;if(f&&o.dish&&!C.canCook(f,o.dish))delete o.dish;if(f&&!Object.keys(C.DISH).some(d=>C.canCook(f,d)))done.dish=1}dr=C.draw(G.t[0]);plan=C.plan(G,1);pick=pos=dieAt=null;mode='';show('pick');save()}
const giveBack=c=>{if(c&&c.die){C.fof(G.t[0],'dice').dice.push(c.die);delete c.die}};
function foresee(){const g=C.clone(G);g.seed^=77;g.t[0].deck=C.clone(mine());g.round=G.round+1;const r=C.run(g),k=r.findIndex(x=>x.x[0].undy);const lose=g.win===1&&!g.time?g.t[0].f.find(f=>f.hp<=0):null;return{lose:lose&&D[lose.id].s,ring:r.map((x,n)=>x.rang?n:-1).filter(n=>n>=0),r,k}}
function choose(){const t=G.t[0],dk=mine(),F=foresee(),dF=G.basic?null:C.fof(t,'dice'),mk=G.basic?null:C.fof(t,'market'),why=C.shopWhy(t),pend=pick!==null&&pos!==null?dr[pick]:null,was=$('#line .row')?$('#line .row').scrollLeft:0;
 if(dieAt!==null&&(!dF||dF.dice[dieAt]===undefined))dieAt=null;
 const O=C.orders(G,0,dk),Vn=C.view(G),oL=O.find(o=>o.key==='light'),litN=oL?[t.ord.light===undefined?oL.def:t.ord.light]:[];
 const tag=c=>{const d=def(c);return d.slot?`<em>${c.die?die(c.die):'骰孔'}</em>`:d.opt?`<em>${(c.pay===undefined?d.opt:c.pay)?'花 '+(c.pay===undefined?d.opt:c.pay):'不花'}</em>`:d.k==='c'?`<em>抄${(d.only||c.src||'foe')==='foe'?'對手':'搭檔'}</em>`:d.blood?`<em>扣 ${d.blood}</em>`:c.tmp?'<em>這輪</em>':''};
 const can=c=>mode==='remove'?c.id==='market'&&c.i&&c!==pend:mode==='swap'?dk.indexOf(c)<dk.length-1:dieAt!==null?def(c).slot&&!c.die&&(def(c).slot!==6||dF.dice[dieAt]===6):null;
 const ring=F.ring[0],tol=ring===undefined?'':`第 ${ring+1} 步鐘響，我方 ${F.r[ring].x[0].tolled?F.r[ring].x[0].tolled+' 人挨打':'<b>沒事</b>'}（估算）`;
 const say=mode==='remove'?'點一張市集的牌，把它移除':mode==='swap'?'點一張牌，和右邊那張互換':dieAt!==null?`要把 ${dF.dice[dieAt]} 點塞進哪張牌？`:!dr.length?'牌抽完了，直接開打':pick===null?`<b>第 ${G.round+1} 輪</b>　先點一張新牌，點下方小牌看效果`:pos===null?'再選放「最前」或「最後」':pend.id==='shadow'&&def(pend).k==='c'?guess(pend):tol&&F.ring[0]===dk.indexOf(pend)?tol:F.lose?`<b>小心</b>　照對手上一輪的牌打，第 ${F.r.length} 步${F.lose}會倒下（估算）`:F.k>=0?`照這樣打，第 ${F.k+1} 步格羅會被打倒，用掉不倒（估算）`:'asb'.includes(kd(pend))?meet(pend):tol||meet(pend);
 $('#pick').innerHTML=team(0)+team(1)+mid(G.bell,'')+`<div id="cards">${dr.map((c,n)=>{const d=def(c);return `<div class="k ${pick===n?'sel':''}"><button data-k="${n}" aria-pressed="${pick===n}">${cp(c)}<span><small>${D[c.id].s}的牌</small><b>${d.n}</b><q>${d.t}</q></span></button><button class="info" data-look="${c.u}" aria-label="看${d.n}大圖"><i>大圖</i></button></div>`}).join('')}</div>
 <div id="tool" class="${dF||mk||O.length?'many':''} ${O.length+(mk?2:0)+(dF?1:0)>3?'tight':''}"><div id="say">${say}</div>${O.map(o=>{const v=o.list.find(l=>l[0]===t.ord[o.key])||o.list.find(l=>l[0]===o.def);return `<button class="t ord ${done[o.key]?'':'todo'}" data-ord="${o.key}">${o.name}：${o.key==='dish'&&!C.canCook(C.fof(t,'chef'),v[0])?'材料不夠':v?v[1]:''}</button>`}).join('')}${dF?(dF.dice.length?dF.dice.map((n,k)=>`<button class="dd ${dieAt===k?'on':''}" data-die="${k}" aria-label="${n} 點骰子">${die(n)}</button>`).join(''):'<span class="purse" style="color:#cfc4dd">沒有存骰</span>'):''}${mk?`<span class="purse ${mk.coin<0?'bad':''}">${mk.coin<0?'欠 '+-mk.coin:mk.coin} 金</span>${why?`<span class="purse" style="color:#cfc4dd;font-weight:500">${why}</span>`:`<button class="t" data-buy="reroll" ${mk.coin<1||dr.length<3?'disabled':''}>重抽 1 金</button><button class="t ${mode==='remove'?'on':''}" data-buy="remove" ${mk.coin<2||!t.deck.some(c=>c.id==='market'&&c.i)?'disabled':''}>移除 2 金</button><button class="t" data-buy="extra" ${mk.coin<4||dr.length<2?'disabled':''}>多打 4 金</button>`}`:''}${t.bond>=3?`<button class="t ${mode==='swap'?'on':''}" data-go="swap">羈絆換位</button>`:`<button class="t" data-go="bond" style="background:none;color:#cfc4dd;padding:0 4px">羈絆 ${t.bond}/3</button>`}</div>
 <div id="line"><button class="slot ${pos===0?'sel':''}" data-pos="0" ${pick===null?'disabled':''}>放<br>最前</button><div class="row me">${dk.map((c,n)=>{const w=can(c);return `<button class="c ${c===pend?'new':''} ${w===true||w?'want':w===null?'':'dim'}" data-d="${c.u}" aria-label="第 ${n+1} 張 ${def(c).n}">${cp(c)}${c.poss?'<s class="po">附身</s>':mark(0,n,Vn,litN)}${F.ring.includes(n)?BELL:''}${tag(c)}</button>`}).join('')}</div><button class="slot ${pos===1?'sel':''}" data-pos="1" ${pick===null?'disabled':''}>放<br>最後</button><button class="btn" data-go="order">雙方順序</button><button class="btn go" data-go="send" ${dr.length&&(pick===null||pos===null)?'disabled':''}>送出</button></div>`;
 const r=$('#line .row');r.scrollLeft=pend?(pos?1e5:0):was}
/* 角色的決定：照哪步、猜什麼、出多少、上什麼菜、走哪條路 */
function decide(key){const o=C.orders(G,0,mine()).find(o=>o.key===key);if(!o)return go.shut();const v=G.t[0].ord[key]===undefined?o.def:G.t[0].ord[key],d=D[o.id];done[key]=1;
 sheet(`${top()}<div class="dec"><h2>${o.id==='auction'&&!has(0,'auction')?'對手的拍賣師開拍':d.n+'・'+d.tag}</h2><p>${o.q}</p><div class="opts ${o.list.length>4?'lots':''}">${o.list.map(l=>`<button class="${l[0]===v?'on':''}" data-set="${key}|${l[0]}"><b>${l[1]}</b><span>${l[2]}</span></button>`).join('')}</div></div>`)}
function send(){if(phase!=='pick'||(dr.length&&(pick===null||pos===null)))return;const t=G.t[0];if(dr.length){dr.forEach((c,n)=>n!==pick&&giveBack(c));const[c]=dr.splice(pick,1);t.deck.splice(pos?t.deck.length:0,0,c);t.add={id:c.id,i:c.i};t.pool.push(...dr)}dr=[];
 G.t[1]=plan.t;G.round++;sfx('connect');const log=plan.log;plan=null;battle(log)}
/* 結果 */
function finish(){const w=G.win,out=s=>G.t[s].f.filter(f=>f.hp<=0).map(f=>D[f.id].s).join('和'),a=out(0),b=out(1);if(!over){over=true;sfx(w===0?'victory':w===1?'fail':'ko');save()}
 $('#over').innerHTML=`${pic(G.t[0].f[0].id,TOP[G.t[0].f[0].id])}${pic(G.t[1].f[0].id,TOP[G.t[1].f[0].id])}<div class="o"><h2>${w==='draw'?'平手':w?'輸了':'贏了'}</h2><p>${G.time?`打滿 ${C.LIMIT} 輪，比總傷害`:G.both?`雙方同時倒下，比搭檔剩的血：我方 ${G.both[0]}，對方 ${G.both[1]}`:a?`我方${a}倒下`:`對方${b}倒下`}</p><p>第 ${G.round} 輪結束・我方打出 ${G.dmg[0]} 傷害，對方 ${G.dmg[1]}</p><div class="two"><button class="btn go" data-go="again">再來一場</button><button class="btn" data-go="home">換角色</button><button class="btn" data-go="replay">重看最後一輪</button></div></div>`}
const panel=h=>{$('#panel').innerHTML=`<button class="btn" data-go="close">關閉</button>${h}`;$('#panel').hidden=false;clearTimeout(timer)};
const go={basicInfo(){open(()=>sheet(`${top()}<h2>基礎規則詳情</h2><div class="who" style="display:block">
<h3>怎麼打</h3><p>選兩位上場，任一人倒下就輸。雙方牌序從第 1 步一步各翻一張同時出手，攻擊打對手同一步翻牌的人，他沒牌就打上一個翻牌的人。打完抽 3 張選 1 張放牌序最前或最後，下一輪整副再翻，牌每輪各多 1 張。</p>
<h3>基礎牌（二十位共用同一套十張）</h3><p>攻擊（傷害等於力量）、重擊（力量 +2）、格擋（擋掉整張攻擊、羈絆 +1）、回復 3、連打（打力量再打 1，格擋只擋第一下）、破防（打 3 擋不住）、格擋反擊（擋下反擊 2）、力量提升（力量 +1 整場有效，最多比開場多 3）、大回復 5、終結（力量 +4）。</p>
<h3>跟完整規則差在哪</h3><p>血量和力量照角色，但每位角色的專屬牌、被動和核心機制都不開：沒有鐘響、拍賣、商店金幣、骰子、羽毛、菇、料理這些。羈絆照常，格擋成功 +1，滿 3 可以把相鄰兩張牌換位置。適合第一次玩、先學會放頭尾和猜格擋。</p>
<h3>在哪裡選</h3><p>選角頁按「基礎規則：開／關」自己選；在房間裡由房主在遊戲設定選，全房照房主設定打。選擇會記住。</p></div>`))},basic(){basic=!basic;try{localStorage.setItem('shuangxing-basic',basic?'1':'0')}catch(e){}sfx('card');home()},start,again:()=>toFirst(),first:()=>toFirst(),home,flip(){sel.reverse();sfx('card');first()},sound(){mute=!mute;try{localStorage.setItem('leyou-sfx-off',mute?'1':'0')}catch(e){}phase==='home'?(home(),music(!mute)):(music(!mute),go.log())},
 dice2(){sel=C.shuffle(IDS.slice(),{seed:(Date.now()^Math.random()*1e9)|0}).slice(0,2);foc=sel[1];sfx('card');home()},resume(){const o=load();if(!o)return home();({G,S,i,res,seen,dr,plan,auto,speed,sel}=o);basic=!!G.basic;over=false;intro=null;shown='';pick=pos=dieAt=null;mode='';$('#home').hidden=true;show(o.phase);music(true)},
 auto(){auto=coach=true;go.shut()},hand(){auto=false;coach=true;go.shut()},
 shut(){back=[];$('#sheet').hidden=true;phase==='fight'?fight():phase==='pick'&&choose()},ret(){back.pop();const[f,a]=back[back.length-1];f(...a)},order(){open(order)},rules(){open(rules)},
 mode(){auto=!auto;fight()},speed(){speed=SP[(SP.indexOf(speed)+1)%3];fight()},
 prev(){auto=false;intro=null;i--;fight()},next(){if(intro&&!i){intro=null;fight()}else if(i<last()){i++;fight()}else if(G.win!==null)show('over');else if(dr.length||plan)show('pick');else enter()},
 close(){$('#panel').hidden=true;tick()},replay(){back=[];$('#sheet').hidden=true;i=0;auto=false;shown='';intro=S[0].pre||null;show('fight')},
 log(){panel(`<h2>第 ${G.round} 輪紀錄</h2><p style="color:#cfc4dd">${RULE}</p>${S[0].pre?`<p>${S[0].pre.join('<br>')}</p>`:''}${S.slice(0,i+1).map((x,n)=>`<p><strong>第 ${n+1} 步</strong><br>${x.L.join('<br>')||'沒有效果'}</p>`).join('')}<div class="sp"><button class="btn" data-go="sound">${mute?'聲音：關':'聲音：開'}</button><button class="btn" data-go="rules">怎麼玩</button><button class="btn" data-go="home">離開這場</button></div><p style="font-size:12px;color:#cfc4dd;margin-top:8px">音樂：Ignis／Scott Buckley（CC BY 4.0）<br>這場會自動存著，可以回來繼續</p>`)},
 bond(){panel('<h2>羈絆</h2><p>格擋成功就 +1。滿 3 時，選牌可以把相鄰兩張牌互換位置，用掉就歸零。</p>')},
 swap(){mode=mode==='swap'?'':'swap';dieAt=null;if(pick!==null&&pos!==null)giveBack(dr[pick]);pos=null;choose()},send};
/* 點牌序裡的小牌 */
function tap(u){const c=find(u),t=G.t[0];if(mode==='remove'){if(c.id==='market'&&c.i&&t.deck.includes(c)&&C.buy(t,'remove')){t.deck.splice(t.deck.indexOf(c),1);(t.gone=t.gone||[]).push({id:c.id,i:c.i});mode='';sfx('cancel');choose();save()}return}
 if(mode==='swap'){if(C.swap(t,t.deck.indexOf(c))){mode='';sfx('connect');choose();save()}return}
 if(dieAt!==null){put(c,dieAt);return}open(card,{c,s:0,u:c.u})}
function put(c,k){const f=C.fof(G.t[0],'dice'),d=def(c);if(!d.slot||c.die||f.dice[k]===undefined||(d.slot===6&&f.dice[k]!==6))return;c.die=f.dice.splice(k,1)[0];dieAt=null;sfx('card');choose();save()}
function buy(k){const t=G.t[0];if(k==='remove'){mode=mode==='remove'?'':'remove';dieAt=null;choose();return}
 if(k==='extra'&&(pick===null||pos===null)){panel('<h2>這一輪多打一張</h2><p>先選一張新牌，再選放最前或最後，然後按「多打 4 金」。那張只打這一輪，打完就收回。買完還可以照常再放一張。</p>');return}
 if(!C.buy(t,k))return;if(k==='reroll'){dr.forEach(giveBack);t.pool.push(...dr);dr=C.draw(t)}else{const[c]=dr.splice(pick,1);c.tmp=1;t.deck.splice(pos?t.deck.length:0,0,c)}pick=pos=null;sfx('connect');choose();save()}
const again=()=>{const[f,a]=back[back.length-1];f(...a)};
$('#g').addEventListener('click',e=>{if(coach&&$('#sheet').hidden){coach=false;fight();return}const b=e.target.closest('button');if(!b){if(!$('#panel').hidden&&!e.target.closest('#panel'))go.close();return}
 const d=b.dataset;if(d.go){go[d.go]();return}
 if(d.f)open(who,d.f);else if(d.ord)open(decide,d.ord);else if(d.set){const[k,v]=d.set.split('|');G.t[0].ord[k]=k==='light'||k==='bid'?+v:v;sfx('card');go.shut();save()}else if(d.h){const h=d.h;foc=h;sel=sel.includes(h)?sel.filter(x=>x!==h):[...sel.slice(-1),h];home()}
 else if(d.sp){speed=+d.sp;ask()}
 else if(d.c){const[s,n]=d.c.split('-').map(Number),c=S[n].x[s].c;open(card,{c,s,u:c.u,w:`${s?'對方':'我方'}・第 ${n+1} 張`})}
 else if(d.w){const[s,id,k,u]=d.w.split('-');open(card,{c:{id,i:+k,...((phase==='home'?basic:G&&G.basic)?{basic:1}:{})},s:+s,u:+u,w:phase==='home'?'整副牌':''})}
 else if(d.look){const c=dr.find(c=>c.u===+d.look);open(card,{c,s:0,u:c.u,w:'新牌'})}
 else if(d.k){const n=+d.k;if(pick!==null&&pick!==n)giveBack(dr[pick]);if(pick===n){giveBack(dr[n]);pick=pos=null}else pick=n;mode='';choose()}
 else if(d.pos){pos=+d.pos;mode='';choose()}else if(d.die){dieAt=dieAt===+d.die?null:+d.die;mode='';choose()}else if(d.buy)buy(d.buy);else if(d.d)tap(+d.d);
 else if(d.put){const[u,k]=d.put.split('-').map(Number);put(find(u),k);again()}else if(d.take){giveBack(find(+d.take));again()}
 else if(d.pay){const[u,n]=d.pay.split('-').map(Number);find(u).pay=n;again();save()}else if(d.src){const[u,k]=d.src.split('-');find(+u).src=k;again();save()}});
document.addEventListener('visibilitychange',()=>document.hidden?bgm&&bgm.pause():music(true));
/* 選角就播音樂：第一次點擊/觸碰解鎖自動播放 */
for(const ev of['pointerdown','touchstart','keydown'])document.addEventListener(ev,()=>music(true),{passive:true});
home();
}
