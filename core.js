// 《雙星擂台》範例核心邏輯（原創角色/卡名；機制借鑒+原創改動，見 REPORT.md）
// UMD: browser window.TagCore / node module.exports
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.TagCore = factory(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
// kind: atk(傷害=力量) heavy(傷害=力量+val) direct(固定傷害不可擋) block(擋atk/heavy,bonus) power(力量+val) heal drain(對手力量-val) cancel(取消對手本張)
const FIGHTERS = [
 { id:'goro', name:'獠牙・格羅', race:'獸人拳手', route:'快攻', hp:26, power:3, color:'#c2543a', color2:'#7a2e1d', desc:'拳拳到肉，力量天生高，但幾乎不防守。', passive:{name:'血怒',desc:'血量低於一半時，力量 +2'}, active:{name:'狂亂連拳',desc:'怒氣滿時在構築階段發動蓄勢：下一次攻擊打中時，連打兩次（被格擋不消耗）'},
   cards:[
    {n:'開場重拳',k:'atk',start:1},{n:'連環直拳',k:'atk'},{n:'野性咆哮',k:'power',v:1},{n:'勾拳破防',k:'direct',v:2},
    {n:'猛撲',k:'heavy',v:1},{n:'獸血沸騰',k:'power',v:2},{n:'雙拳連打',k:'atk'},{n:'咬碎',k:'direct',v:3},
    {n:'狂暴終結',k:'heavy',v:2},{n:'喘口氣',k:'heal',v:3}]},
 { id:'rin', name:'緋羽・凜', race:'精靈劍士', route:'防反', hp:35, power:2, color:'#3a7ca5', color2:'#1d4257', desc:'格擋後反擊，擋得越準，劍越快。', passive:{name:'鏡心',desc:'格擋成功時，羈絆額外 +1（一次共 +2）'}, active:{name:'燕返・極',desc:'怒氣滿時在構築階段發動蓄勢：下一次格擋成功時，額外反擊等於對手目前力量 +2 的傷害'},
   cards:[
    {n:'起手式・燕返',k:'block',b:'direct2',start:1},{n:'緋羽斬',k:'atk'},{n:'鏡水格擋',k:'block',b:'power2'},
    {n:'挑劍',k:'direct',v:2},{n:'流羽步',k:'power',v:2},{n:'千羽散華',k:'heavy',v:2},{n:'回風劍',k:'block',b:'heal2'},
    {n:'刺心',k:'direct',v:3},{n:'緋月斬',k:'heavy',v:2},{n:'靜心調息',k:'heal',v:5}]},
 { id:'zero', name:'鐵心・零式', race:'機器人', route:'蓄力', hp:21, power:2, color:'#8a6d3b', color2:'#4a3a1d', desc:'血厚、越蓄力越恐怖，怕被打斷節奏。', passive:{name:'裝甲',desc:'每輪受到的第一下傷害 -2（最低 0）'}, active:{name:'過載炮',desc:'怒氣滿時在構築階段發動蓄勢：下一輪戰鬥開始時，造成目前力量兩倍的傷害（最多 6），之後自己力量歸零'},
   cards:[
    {n:'系統啟動',k:'power',v:1,start:1},{n:'液壓重擊',k:'atk'},{n:'過載充能',k:'power',v:2},{n:'裝甲展開',k:'block',b:'power1'},
    {n:'電磁脈衝',k:'drain',v:1},{n:'鐵拳',k:'heavy',v:1},{n:'自我修復',k:'heal',v:4},{n:'超頻',k:'power',v:1},
    {n:'殲滅炮',k:'heavy',v:2},{n:'冷卻液',k:'heal',v:3}]},
 { id:'yuu', name:'霧隱・幽', race:'幽靈', route:'干擾', hp:26, power:2, color:'#6b5b95', color2:'#372e52', desc:'取消、削力量、穿透傷害，專門弄亂對手節奏。', passive:{name:'虛影',desc:'受到的直接傷害（穿透與反擊）減半，向下取整'}, active:{name:'奪魂',desc:'怒氣滿時在構築階段發動蓄勢：下一輪戰鬥開始時，偷對手上場鬥士 2 點力量給自己'},
   cards:[
    {n:'霧中現身',k:'direct',v:2,start:1},{n:'幻影爪',k:'atk'},{n:'奪魂低語',k:'drain',v:2},{n:'虛化',k:'block',b:'drain1'},
    {n:'詛咒之觸',k:'direct',v:2},{n:'霧散',k:'cancel'},{n:'吸魂',k:'heal',v:3},{n:'夢魘',k:'drain',v:1},
    {n:'幽冥一擊',k:'heavy',v:2},{n:'附身',k:'power',v:2}]},
];
FIGHTERS.push({id:'wave',name:'潮浪拳手',race:'潮浪拳手',route:'連段',hp:28,power:3,color:'#555',color2:'#222',desc:'連段型，獨有機制：浪勢。',passive:{name:'浪勢',desc:'搭檔上一張打中時，自己攻擊 +1（浪勢連段）'},active:{name:'巨浪連拳',desc:'怒氣滿時發動：巨浪連拳'},cards:[{n:'起浪拳',k:'atk',start:1},{n:'疊浪',k:'power',v:1},{n:'浪花拳',k:'atk'},{n:'退潮勾',k:'direct',v:2},{n:'拍岸',k:'heavy',v:1},{n:'水牆',k:'block',b:'power1'},{n:'深呼吸',k:'heal',v:3},{n:'捲浪',k:'drain',v:1},{n:'海嘯拳',k:'heavy',v:3},{n:'回潮',k:'heal',v:5}]});
FIGHTERS.push({id:'light',name:'燈塔守衛',race:'燈塔守衛',route:'守護',hp:34,power:2,color:'#555',color2:'#222',desc:'守護型，獨有機制：光盾。',passive:{name:'光盾',desc:'格擋成功時，搭檔回復 2'},active:{name:'燈塔全照',desc:'怒氣滿時發動：燈塔全照'},cards:[{n:'守燈',k:'block',b:'heal2',start:1},{n:'光矛',k:'direct',v:2},{n:'聚光',k:'power',v:2},{n:'盾擊',k:'atk'},{n:'霧中燈',k:'heal',v:4},{n:'光牆',k:'block',b:'power2'},{n:'照破',k:'direct',v:3},{n:'守夜',k:'heal',v:3},{n:'晨光炮',k:'heavy',v:3},{n:'長明',k:'power',v:1}]});
FIGHTERS.push({id:'market',name:'市集商人',race:'市集商人',route:'資源',hp:18,power:2,color:'#555',color2:'#222',desc:'資源型，獨有機制：算盤。',passive:{name:'算盤',desc:'金幣累積：力量提升金幣+1並回復1，金幣滿3自動穿透3'},active:{name:'全場清倉',desc:'怒氣滿時發動：全場清倉'},cards:[{n:'開攤',k:'power',v:1,start:1},{n:'算盤珠',k:'direct',v:2},{n:'討價',k:'drain',v:2},{n:'貨箱盾',k:'block',b:'power1'},{n:'招財拳',k:'atk'},{n:'進貨',k:'heal',v:4},{n:'抬價',k:'power',v:2},{n:'暗器銅錢',k:'direct',v:3},{n:'砸攤',k:'heavy',v:2},{n:'收攤休息',k:'heal',v:5}]});
FIGHTERS.push({id:'crow',name:'夜鴉刺客',race:'夜鴉刺客',route:'穿透',hp:28,power:3,color:'#555',color2:'#222',desc:'穿透型，獨有機制：黑羽。',passive:{name:'黑羽',desc:'穿透傷害 +1（黑羽破防）'},active:{name:'百羽夜襲',desc:'怒氣滿時發動：百羽夜襲'},cards:[{n:'羽刃',k:'direct',v:2,start:1},{n:'夜襲',k:'atk'},{n:'黑羽遁',k:'block',b:'drain1'},{n:'啄眼',k:'direct',v:2},{n:'蓄羽',k:'power',v:1},{n:'鴉爪',k:'heavy',v:1},{n:'飲血',k:'heal',v:3},{n:'奪羽',k:'drain',v:2},{n:'千羽殺',k:'heavy',v:3},{n:'歸巢',k:'heal',v:4}]});
FIGHTERS.push({id:'bell',name:'沉鐘騎士',race:'沉鐘騎士',route:'重裝',hp:25,power:2,color:'#555',color2:'#222',desc:'重裝型，獨有機制：鐘甲。',passive:{name:'鐘甲',desc:'每輪第一下傷害 -1（鐘甲）'},active:{name:'沉鐘轟鳴',desc:'怒氣滿時發動：沉鐘轟鳴'},cards:[{n:'鐘盾',k:'block',b:'power1',start:1},{n:'重劍',k:'heavy',v:1},{n:'敲鐘',k:'power',v:1},{n:'鐘聲震',k:'direct',v:2},{n:'騎士衝鋒',k:'atk'},{n:'鐵壁',k:'block',b:'heal2'},{n:'修甲',k:'heal',v:4},{n:'破甲斬',k:'heavy',v:2},{n:'末鐘',k:'heavy',v:3},{n:'祈禱',k:'heal',v:5}]});
FIGHTERS.push({id:'dice',name:'鍛骰矮人',race:'鍛骰矮人',route:'爆發',hp:31,power:2,color:'#555',color2:'#222',desc:'爆發型，獨有機制：鍛造。',passive:{name:'鍛造',desc:'力量提升額外 +1（鍛造）'},active:{name:'六面全開',desc:'怒氣滿時發動：六面全開'},cards:[{n:'擲骰',k:'direct',v:2,start:1},{n:'鍛打',k:'power',v:2},{n:'鐵錘',k:'atk'},{n:'骰盾',k:'block',b:'power1'},{n:'重鍛',k:'power',v:1},{n:'爆骰',k:'heavy',v:2},{n:'喝酒',k:'heal',v:4},{n:'碎骰片',k:'direct',v:3},{n:'滿點一擊',k:'heavy',v:3},{n:'休息',k:'heal',v:4}]});
FIGHTERS.push({id:'guide',name:'觀光導遊',race:'觀光導遊',route:'支援',hp:21,power:2,color:'#555',color2:'#222',desc:'支援型，獨有機制：帶路。',passive:{name:'帶路',desc:'回復時搭檔也回復 2（帶路補給）'},active:{name:'全團集合',desc:'怒氣滿時發動：全團集合'},cards:[{n:'舉旗',k:'power',v:1,start:1},{n:'導覽拳',k:'atk'},{n:'抄近路',k:'direct',v:2},{n:'雨傘盾',k:'block',b:'heal2'},{n:'拍照閃光',k:'drain',v:1},{n:'補給',k:'heal',v:5},{n:'喊集合',k:'power',v:2},{n:'地圖拍',k:'direct',v:2},{n:'全團衝刺',k:'heavy',v:2},{n:'休息站',k:'heal',v:4}]});
FIGHTERS.push({id:'detective',name:'鐘樓偵探',race:'鐘樓偵探',route:'干擾',hp:16,power:2,color:'#555',color2:'#222',desc:'干擾型，獨有機制：線索。',passive:{name:'線索',desc:'埋伏計謀：削力量時羈絆+1並埋計謀，下輪開始穿透2'},active:{name:'真相揭曉',desc:'怒氣滿時發動：真相揭曉'},cards:[{n:'觀察',k:'drain',v:1,start:1},{n:'手杖擊',k:'atk'},{n:'煙霧彈',k:'block',b:'drain1'},{n:'推理',k:'power',v:2},{n:'暗器',k:'direct',v:2},{n:'取消不在場',k:'cancel'},{n:'喝咖啡',k:'heal',v:4},{n:'揭穿',k:'direct',v:3},{n:'真相一擊',k:'heavy',v:3},{n:'整理線索',k:'heal',v:3}]});
FIGHTERS.push({id:'cat',name:'貓耳雙匕',race:'貓耳雙匕',route:'連打',hp:28,power:3,color:'#555',color2:'#222',desc:'連打型，獨有機制：咒寶石。',passive:{name:'咒寶石',desc:'雙面：血量低於一半翻面成咒貓型，力量 +2'},active:{name:'燃血連斬',desc:'怒氣滿時發動：燃血連斬'},cards:[{n:'雙匕起手',k:'atk',start:1},{n:'貓爪',k:'direct',v:2},{n:'燃血',k:'power',v:2},{n:'閃身',k:'block',b:'power1'},{n:'連斬',k:'atk'},{n:'紫電',k:'direct',v:3},{n:'舔傷',k:'heal',v:3},{n:'奪勢',k:'drain',v:1},{n:'咒刃終結',k:'heavy',v:3},{n:'打盹',k:'heal',v:4}]});
FIGHTERS.push({id:'traveler',name:'遠岸旅人',race:'遠岸旅人',route:'均衡',hp:33,power:2,color:'#555',color2:'#222',desc:'均衡型，獨有機制：斗篷。',passive:{name:'斗篷',desc:'回復量 +2（斗篷遠行）'},active:{name:'遠岸之門',desc:'怒氣滿時發動：遠岸之門'},cards:[{n:'旅人杖',k:'atk',start:1},{n:'斗篷護身',k:'block',b:'heal2'},{n:'遠望',k:'power',v:1},{n:'渡船撞',k:'heavy',v:1},{n:'舊票',k:'direct',v:2},{n:'紮營',k:'heal',v:5},{n:'順風',k:'power',v:2},{n:'岸邊石',k:'direct',v:2},{n:'歸途斬',k:'heavy',v:3},{n:'吃飯',k:'heal',v:4}]});
FIGHTERS.push({id:'auction',name:'霧港拍賣師',race:'霧港拍賣師',route:'心理',hp:16,power:2,color:'#555',color2:'#222',desc:'心理型，獨有機制：落槌。',passive:{name:'落槌',desc:'削力量改偷力量（落槌壓價）'},active:{name:'一槌定音',desc:'怒氣滿時發動：一槌定音'},cards:[{n:'喊價',k:'drain',v:1,start:1},{n:'槌擊',k:'atk'},{n:'抬價陷阱',k:'power',v:2},{n:'展示櫃盾',k:'block',b:'power1'},{n:'暗標飛牌',k:'direct',v:3},{n:'落槌',k:'heavy',v:2},{n:'喝茶',k:'heal',v:4},{n:'壓價',k:'drain',v:2},{n:'天價成交',k:'heavy',v:3},{n:'收槌',k:'heal',v:4}]});
FIGHTERS.push({id:'shadow',name:'影戲燈守',race:'影戲燈守',route:'幻影',hp:21,power:2,color:'#555',color2:'#222',desc:'幻影型，獨有機制：影子。',passive:{name:'影子',desc:'多重影子：取消追加穿透 2，每輪開始影子追加穿透 1'},active:{name:'百影戲',desc:'怒氣滿時發動：百影戲'},cards:[{n:'影拳',k:'direct',v:2,start:1},{n:'燈影',k:'block',b:'drain1'},{n:'操影',k:'power',v:2},{n:'影刃',k:'atk'},{n:'換影',k:'cancel'},{n:'影縫',k:'drain',v:2},{n:'燈下休息',k:'heal',v:4},{n:'影刺',k:'direct',v:3},{n:'巨影壓',k:'heavy',v:3},{n:'熄燈',k:'heal',v:4}]});
FIGHTERS.push({id:'star',name:'星圖占星師',race:'星圖占星師',route:'預判',hp:33,power:2,color:'#555',color2:'#222',desc:'預判型，獨有機制：星象。',passive:{name:'星象',desc:'預判：力量提升若羈絆>=1額外+1，格擋成功羈絆額外+1'},active:{name:'星圖全開',desc:'怒氣滿時發動：星圖全開'},cards:[{n:'星塵',k:'direct',v:2,start:1},{n:'觀星',k:'power',v:2},{n:'星盾',k:'block',b:'power2'},{n:'隕石小',k:'heavy',v:1},{n:'逆位',k:'drain',v:2},{n:'占卜回復',k:'heal',v:4},{n:'連星',k:'atk'},{n:'彗星',k:'direct',v:3},{n:'超新星',k:'heavy',v:3},{n:'冥想',k:'heal',v:4}]});
FIGHTERS.push({id:'drum',name:'夜市鼓手',race:'夜市鼓手',route:'節奏',hp:30,power:3,color:'#555',color2:'#222',desc:'節奏型，獨有機制：鼓點。',passive:{name:'鼓點',desc:'力量>=5時攻擊+1（鼓點沸騰）'},active:{name:'全場沸騰',desc:'怒氣滿時發動：全場沸騰'},cards:[{n:'開鼓',k:'atk',start:1},{n:'鼓點加速',k:'power',v:1},{n:'鼓棒飛',k:'direct',v:2},{n:'鼓面盾',k:'block',b:'power1'},{n:'連打鼓',k:'atk'},{n:'重鼓',k:'heavy',v:2},{n:'喝珍奶',k:'heal',v:4},{n:'亂拍',k:'drain',v:1},{n:'沸騰終曲',k:'heavy',v:3},{n:'休息',k:'heal',v:4}]});
FIGHTERS.push({id:'druid',name:'菇傘老德魯伊',race:'菇傘老德魯伊',route:'回復',hp:16,power:2,color:'#555',color2:'#222',desc:'回復型，獨有機制：孢子。',passive:{name:'孢子',desc:'召喚菇傘小弟：每輪開始追加穿透 1，回復時搭檔回復 2'},active:{name:'菇林復甦',desc:'怒氣滿時發動：菇林復甦'},cards:[{n:'孢子粉',k:'drain',v:1,start:1},{n:'菇傘盾',k:'block',b:'heal2'},{n:'生長',k:'power',v:1},{n:'木杖',k:'atk'},{n:'毒菇',k:'direct',v:3},{n:'大回復菇',k:'heal',v:5},{n:'根鬚纏',k:'drain',v:2},{n:'菇爆',k:'heavy',v:2},{n:'古樹拳',k:'heavy',v:3},{n:'午睡',k:'heal',v:4}]});
FIGHTERS.push({id:'chef',name:'食堂廚師',race:'食堂廚師',route:'回復',hp:21,power:2,color:'#555',color2:'#222',desc:'回復型，獨有機制：鍋氣。',passive:{name:'鍋氣',desc:'回復時力量 +1（鍋氣）'},active:{name:'深夜全席',desc:'怒氣滿時發動：深夜全席'},cards:[{n:'炒鍋拍',k:'atk',start:1},{n:'試吃',k:'heal',v:3},{n:'辣椒粉',k:'direct',v:2},{n:'鍋蓋盾',k:'block',b:'heal2'},{n:'大火',k:'power',v:2},{n:'上菜衝刺',k:'heavy',v:1},{n:'補湯',k:'heal',v:5},{n:'油煙',k:'drain',v:1},{n:'滿漢全席',k:'heavy',v:3},{n:'收店',k:'heal',v:4}]});
const SUPPORT = [
 {n:'支援・遞水',k:'heal',v:3,support:1},{n:'支援・喊聲',k:'power',v:2,support:1},{n:'支援・絆倒',k:'direct',v:2,support:1},
];
const ARENAS = [
 {id:'heat',name:'熱浪擂台',desc:'力量增益效果 +1（雙方）'},
 {id:'wet',name:'濕滑地板',desc:'防禦成功時，防禦者額外回復 2 生命'},
 {id:'crowd',name:'觀眾起鬨',desc:'連段命中（連續兩步造成傷害）時，傷害 +1'},
];
function mulberry(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function shuffle(arr,rng){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeTeam(fighterIds, orderFirst, rng){
  const fighters = fighterIds.map(id=>{const f=FIGHTERS.find(x=>x.id===id);return{id:f.id,name:f.name,hp:f.hp,maxhp:f.hp,power:f.power,rage:0,ragePool:0,armed:false,armorUsed:false};});
  const startCards = fighterIds.map(id=>{const f=FIGHTERS.find(x=>x.id===id);const c=f.cards.find(x=>x.start);return{...c,owner:id,img:'https://h2131111.github.io/games-shuangxing/cards/'+id+'/'+String(f.cards.indexOf(c)+1).padStart(2,'0')+'.png'};});
  if(orderFirst===1) startCards.reverse();
  let pool=[]; fighterIds.forEach(id=>{const f=FIGHTERS.find(x=>x.id===id);f.cards.filter(c=>!c.start).forEach(c=>pool.push({...c,owner:id,img:'https://h2131111.github.io/games-shuangxing/cards/'+id+'/'+String(f.cards.indexOf(c)+1).padStart(2,'0')+'.png'}));});
  return {fighters, deck:startCards, pool:shuffle(pool,rng), bond:0, lastHitOwner:null};
}
function activeOf(team, card, idx){
  if(card.owner) return team.fighters.find(f=>f.id===card.owner);
  // 支援牌：由前一張牌的鬥士執行；若在第一張，由第一位鬥士執行
  for(let i=idx-1;i>=0;i--){ if(team.deck[i].owner) return team.fighters.find(f=>f.id===team.deck[i].owner); }
  return team.fighters[0];
}
const isAtk = c => c.k==='atk'||c.k==='heavy';
const fighterDef = id => FIGHTERS.find(f=>f.id===id);
// 有效力量：格羅被動「血怒」血量低於一半時 +2
function effPower(f){ return f.power + (f.id==='goro'&&f.hp*2<f.maxhp?2:0) + (f.id==='cat'&&f.hp*2<f.maxhp?2:0) + (f.id==='drum'&&f.power>=5?1:0); }
function startRound(state){ state.teams.forEach(t=>{ t.lastHitOwner=null; t.fighters.forEach(f=>f.armorUsed=false); }); state.roundActivesDone=false; }
// 統一傷害結算：被動減傷（零式裝甲/幽虛影）＋受傷累積怒氣（每受 3 點 +1，上限 3，餘數保留）
function dealDamage(state,srcTeam,srcF,dstTeam,dstF,raw,kind,ev,verb){
  const nm=(t,f)=>`${t.label||''}的${f.name}`;
  let dmg=raw; const notes=[];
  if(kind==='direct'||kind==='counter'){ if(dstF.id==='yuu'&&dmg>0){ dmg=Math.floor(dmg/2); notes.push('被動「虛影」直接傷害減半'); } }
  if(dstF.id==='zero'&&!dstF.armorUsed&&raw>0){ dstF.armorUsed=true; dmg=Math.max(0,dmg-2); notes.push('被動「裝甲」本輪第一下傷害 -2'); }
  if(dstF.id==='bell'&&!dstF.armorUsed&&raw>0){ dstF.armorUsed=true; dmg=Math.max(0,dmg-1); notes.push('被動「鐘甲」本輪第一下傷害 -1'); }
  dstF.hp-=dmg;
  ev.push(`${nm(srcTeam,srcF)} ${verb} ${nm(dstTeam,dstF)}，造成 ${dmg} 傷害（${nm(dstTeam,dstF)} 剩 ${Math.max(0,dstF.hp)}）${notes.length?'（'+notes.join('；')+'）':''}`);
  if(dmg>0){ const before=dstF.rage||0;
    dstF.ragePool=Math.min(9,(dstF.ragePool||0)+dmg); dstF.rage=Math.floor(dstF.ragePool/3);
    if(dstF.rage>before) ev.push(`${nm(dstTeam,dstF)} 受傷累積怒氣 +${dstF.rage-before}（${dstF.rage}/3）${dstF.rage>=3?'，怒氣滿了，構築階段可發動主動「'+fighterDef(dstF.id).active.name+'」':''}`);
  }
  return dmg;
}
// 怒氣主動：構築階段發動蓄勢（花掉怒氣 3），效果在下一輪戰鬥觸發（零式/幽在戰鬥開始、格羅/凜在下一次攻擊打中/格擋成功時，蓄勢保留到觸發為止）
function armActive(team,idx){ const f=team.fighters[idx]; if(!f||f.armed||(f.rage||0)<3) return false;
  f.rage=0; f.ragePool=0; f.armed=true; return true; }
// 結算一步（雙方同時翻牌）。回傳事件陣列（字串），直接改 state。
function resolveStep(state, idx){
  const [A,B]=state.teams, arena=state.arena.id, ev=[];
  const ca=A.deck[idx], cb=B.deck[idx];
  if(!ca&&!cb) return ev;
  const fa=ca?activeOf(A,ca,idx):null, fb=cb?activeOf(B,cb,idx):null;
  const nm=(t,f)=>`${t.label||''}的${f.name}`;
  ev.push(`第${idx+1}步：${ca?nm(A,fa)+'「'+ca.n+'」':'（無牌）'} 對 ${cb?nm(B,fb)+'「'+cb.n+'」':'（無牌）'}`);
  if(idx===0&&!state.roundActivesDone){ state.roundActivesDone=true;
    // 零式「過載炮」/幽「奪魂」：下一輪戰鬥開始時觸發，雙方同時以觸發前數值計算
    const fires=[];
    state.teams.forEach((t,side)=>{ const foe=state.teams[1-side], foeActive=side===0?fb:fa;
      t.fighters.forEach(f=>{ if(!f.armed)return;
        if(f.id==='zero') fires.push({t,foe,f,target:foeActive||foe.fighters[0],dmg:Math.min(6,effPower(f)*2)});
        if(f.id==='yuu') fires.push({t,foe,f,target:foeActive||foe.fighters[0],steal:Math.min(2,(foeActive||foe.fighters[0]).power)});
        if(!['goro','rin','zero','yuu'].includes(f.id)) fires.push({t,foe,f,target:foeActive||foe.fighters[0],generic:1});
      }); });
    fires.forEach(x=>{ x.f.armed=false;
      if(x.dmg!==undefined){ dealDamage(state,x.t,x.f,x.foe,x.target,x.dmg,'active',ev,'主動「過載炮」轟擊');
        x.f.power=0; ev.push(`${nm(x.t,x.f)} 過載後力量歸零`); }
      if(x.generic){ dealDamage(state,x.t,x.f,x.foe,x.target,1,'direct',ev,'主動「'+fighterDef(x.f.id).active.name+'」'); x.f.hp=Math.min(x.f.maxhp,x.f.hp+2); ev.push(`${nm(x.t,x.f)} 主動後回復 2`); }
      if(x.steal!==undefined){ x.target.power-=x.steal; x.f.power+=x.steal;
        ev.push(`${nm(x.t,x.f)} 主動「奪魂」偷走 ${nm(x.foe,x.target)} ${x.steal} 點力量（${nm(x.t,x.f)} 力量 ${x.f.power}、${nm(x.foe,x.target)} 力量 ${x.target.power}）`); }
    });
  }
  if(idx===0){ state.teams.forEach((t,side)=>{const foe=state.teams[1-side];const tgt=side===0?fb:fa; t.fighters.forEach(f=>{ if(f.id==='druid'&&tgt)dealDamage(state,t,f,foe,tgt,1,'direct',ev,'召喚菇傘小弟攻擊'); if(f.id==='shadow'&&tgt)dealDamage(state,t,f,foe,tgt,1,'direct',ev,'多重影子攻擊'); if(f.scheme&&tgt){f.scheme=false;dealDamage(state,t,f,foe,tgt,2,'direct',ev,'計謀發動穿透');} if(f.id==='cat'&&f.hp*2<f.maxhp&&!f.flipped){f.flipped=true;ev.push(nm(t,f)+' 翻面成咒貓型，力量 +2');} }); }); }
  let cancelA=false,cancelB=false;
  if(ca&&ca.k==='cancel'&&cb){cancelB=true;ev.push(`${nm(A,fa)} 取消了${nm(B,fb)}的「${cb.n}」`); if(fa.id==='shadow')dealDamage(state,A,fa,B,fb,2,'direct',ev,'被動「影子」追加穿透');}
  if(cb&&cb.k==='cancel'&&ca){cancelA=true;ev.push(`${nm(B,fb)} 取消了${nm(A,fa)}的「${ca.n}」`); if(fb.id==='shadow')dealDamage(state,B,fb,A,fa,2,'direct',ev,'被動「影子」追加穿透');}
  const blockA = ca&&ca.k==='block'&&!cancelA, blockB = cb&&cb.k==='block'&&!cancelB;
  function apply(team,foe,card,f,foeF,foeCard,foeBlocked,cancelled){
    if(!card||cancelled) return 0;
    let dealt=0;
    const combo = team.lastHitOwner && team.lastHitOwner!==f.id; // 搭檔連段
    if(isAtk(card)){
      if(foeBlocked){ ev.push(`${nm(foe,foeF)} 擋下了${nm(team,f)}的「${card.n}」${f.id==='goro'&&f.armed?'（主動「狂亂連拳」蓄勢保留）':''}`); }
      else if(foeF){ let dmg=effPower(f)+(card.k==='heavy'?card.v:0);
        if(f.id==='goro'&&f.hp*2<f.maxhp) ev.push(`${nm(team,f)} 被動「血怒」發動，力量 +2（有效力量 ${effPower(f)}）`);
        if(combo&&arena==='crowd'){dmg+=1;ev.push('觀眾起鬨！連段傷害 +1');} if(f.id==='wave'&&team.lastHitOwner&&team.lastHitOwner!==f.id){dmg+=1;ev.push('被動「浪勢」連段傷害 +1');}
        dealt=dealDamage(state,team,f,foe,foeF,dmg,'atk',ev,'攻擊');
        if(f.id==='goro'&&f.armed){ f.armed=false;
          dealt+=dealDamage(state,team,f,foe,foeF,dmg,'atk',ev,'主動「狂亂連拳」第二拳攻擊'); } }
    } else if(card.k==='direct'&&foeF){ let dmg=card.v+(f.id==='crow'?1:0); if(f.id==='crow')ev.push('被動「黑羽」穿透 +1'); if(combo&&arena==='crowd'){dmg+=1;ev.push('觀眾起鬨！連段傷害 +1');}
      dealt=dealDamage(state,team,f,foe,foeF,dmg,'direct',ev,'穿透攻擊');
    } else if(card.k==='block'){
      const foeAtk = foeCard&&isAtk(foeCard);
      if(foeAtk){ const bg=(f.id==='rin'||f.id==='star')?2:1; team.bond=Math.min(3,team.bond+bg);
        ev.push(`${nm(team,f)} 格擋成功，${team.label||''}羈絆 +${bg}（${team.bond}/3）${f.id==='rin'?'（被動「鏡心」額外 +1）':''}`);
        if(arena==='wet'){f.hp=Math.min(f.maxhp,f.hp+2);ev.push(`濕滑地板：${nm(team,f)} 回復 2 生命`);}
        if(card.b==='direct2'&&foeF){dealt=dealDamage(state,team,f,foe,foeF,2,'counter',ev,'反擊');}
        if(card.b==='power1'||card.b==='power2'){const pv=card.b==='power2'?2:1;f.power+=pv;ev.push(`${nm(team,f)} 力量 +${pv}（${f.power}）`);}
        if(card.b==='heal2'){f.hp=Math.min(f.maxhp,f.hp+2);ev.push(`${nm(team,f)} 回復 2 生命`);}
        if(card.b==='drain1'&&foeF){foeF.power=Math.max(0,foeF.power-1);ev.push(`${nm(foe,foeF)} 力量 -1（${foeF.power}）`);}
        if(f.id==='light'||f.id==='bell'){const pt=team.fighters.find(x=>x!==f); if(pt){pt.hp=Math.min(pt.maxhp,pt.hp+2);ev.push(`被動「${f.id==='light'?'光盾':'鐘甲'}」搭檔回復 2`);}}
        if(f.id==='rin'&&f.armed&&foeF){ f.armed=false;
          dealt+=dealDamage(state,team,f,foe,foeF,effPower(foeF)+2,'counter',ev,'主動「燕返・極」反擊'); }
      } else ev.push(`${nm(team,f)} 防禦落空`);
    } else if(card.k==='power'){ let v=card.v+(arena==='heat'?1:0)+(f.id==='dice'?1:0)+(f.id==='star'&&team.bond>=1?1:0); f.power+=v; ev.push(`${nm(team,f)} 力量 +${v}（${f.power}）`); if(f.id==='market'){f.hp=Math.min(f.maxhp,f.hp+1);f.coin=(f.coin||0)+1;ev.push('被動「算盤」回復 1，金幣 '+f.coin+'/3'); if(f.coin>=3&&foeF){f.coin=0;dealt+=dealDamage(state,team,f,foe,foeF,3,'direct',ev,'金幣滿3清倉穿透');}} 
    } else if(card.k==='heal'){ const hv=card.v+(f.id==='traveler'?2:0); f.hp=Math.min(f.maxhp,f.hp+hv); ev.push(`${nm(team,f)} 回復 ${hv} 生命（${f.hp}）`); if(f.id==='guide'||f.id==='druid'){const pt=team.fighters.find(x=>x!==f); if(pt){pt.hp=Math.min(pt.maxhp,pt.hp+2);ev.push('被動搭檔回復 2');}} if(f.id==='chef'){f.power+=1;ev.push('被動「鍋氣」力量 +1');} 
    } else if(card.k==='drain'&&foeF){ const dv=Math.min(card.v,foeF.power); foeF.power-=dv; if(f.id==='auction')f.power+=dv; if(f.id==='detective'){team.bond=Math.min(3,team.bond+1);f.scheme=true;} ev.push(`${nm(foe,foeF)} 力量 -${dv}（${foeF.power}）${f.id==='auction'?'，被動「落槌」偷到力量':''}${f.id==='detective'?'，被動「線索」羈絆 +1':''}`); 
    }
    // 羈絆只從格擋成功累積（雪球修正：連段命中是領先方在做，會讓羈絆變領先者武器；格擋偏落後方，換位才是翻盤）
    if(dealt>0){ team.lastHitOwner=f.id; }
    else if(isAtk(card)||card.k==='direct'){ team.lastHitOwner=null; }
    return dealt;
  }
  apply(A,B,ca,fa,fb,cb,blockB,cancelA);
  apply(B,A,cb,fb,fa,ca,blockA,cancelB);
  return ev;
}
function koCheck(state){ // 回傳 'A'|'B'|'draw'|null
  const a=state.teams[0].fighters.some(f=>f.hp<=0), b=state.teams[1].fighters.some(f=>f.hp<=0);
  if(a&&b)return'draw'; if(a)return'B'; if(b)return'A'; return null;
}
function runBattle(state){ // 整輪自動戰鬥，回傳 {events, winner}
  const events=[]; startRound(state);
  const len=Math.max(state.teams[0].deck.length,state.teams[1].deck.length);
  for(let i=0;i<len;i++){ events.push(...resolveStep(state,i)); const w=koCheck(state); if(w)return{events,winner:w}; }
  return{events,winner:null};
}
function drawBuild(team,rng){ // 抽3：每張有 18% 機率換成中立支援牌
  const out=[];
  for(let i=0;i<3;i++){ if(rng()<0.18||!team.pool.length){ out.push({...SUPPORT[Math.floor(rng()*SUPPORT.length)]}); }
    else { out.push(team.pool.shift()); } }
  return out;
}
function returnBuild(team,drawn,chosenIdx){ drawn.forEach((c,i)=>{ if(i!==chosenIdx&&!c.support) team.pool.push(c); }); }
function bondSwap(team, idx){ // 羈絆換位（使用者設計）：選任意一組相鄰兩張牌互換位置，精準修正中段
  if(team.bond<3) return false;
  if(idx===undefined||idx===null||idx<0||idx>=team.deck.length-1) return false;
  const tmp=team.deck[idx]; team.deck[idx]=team.deck[idx+1]; team.deck[idx+1]=tmp;
  team.bond=0; return true;
}
function cloneState(state){ return JSON.parse(JSON.stringify(state)); }
// AI 構築：枚舉 抽到的牌 × 頭/尾，模擬下一輪（對手牌序公開、假設對手不新增），選預期血量差最佳；
// 羈絆滿時再枚舉所有相鄰換位位置（可不換），換位要扣羈絆價值，沒明確好處不換
function aiBuild(state, side, drawn, rng){
  const foe=1-side; let best=null;
  function score(st){ const r=runBattle(st); let s=0;
    st.teams[side].fighters.forEach(f=>{s+=Math.max(0,f.hp)+(f.rage||0)*0.35+(f.armed?1.1:0);});
    st.teams[foe].fighters.forEach(f=>{s-=Math.max(0,f.hp)+(f.rage||0)*0.35+(f.armed?1.1:0);});
    if(r.winner===(side===0?'A':'B'))s+=100; if(r.winner===(side===0?'B':'A'))s-=100; return s; }
  const base=score(cloneState(state));
  const swapOptions=[null];
  if(state.teams[side].bond>=3) for(let i=0;i<state.teams[side].deck.length-1;i++) swapOptions.push(i);
  // 怒氣主動發動選項：怒氣滿且未蓄勢的鬥士子集（模擬下一輪收益評估，非一滿就放）
  const fullIdx=state.teams[side].fighters.map((f,i)=>((f.rage||0)>=3&&!f.armed)?i:-1).filter(i=>i>=0);
  const actOptions=[[]];
  fullIdx.forEach(i=>actOptions.push([i]));
  if(fullIdx.length===2) actOptions.push(fullIdx.slice());
  for(const swapIdx of swapOptions){ for(const act of actOptions){
    drawn.forEach((card,ci)=>{ for(const pos of [0,state.teams[side].deck.length]){
      const st=cloneState(state);
      if(swapIdx!==null) bondSwap(st.teams[side],swapIdx);
      act.forEach(i=>armActive(st.teams[side],i));
      st.teams[side].deck.splice(pos,0,card);
      const s=score(st)+(rng?rng()*0.6:0)-(swapIdx!==null?0.7:0);
      if(!best||s>best.s) best={s,ci,pos,swapIdx,act};
    }});
  }}
  return {...best,base};
}
function newMatch(idsA,idsB,arenaIdx,rng){
  const teams=[makeTeam(idsA,rng()<0.5?0:1,rng),makeTeam(idsB,rng()<0.5?0:1,rng)];
  teams[0].label='我方'; teams[1].label='對方'; // 陣營標記：同角色對局也分得清誰打誰
  return {teams, arena:ARENAS[arenaIdx%ARENAS.length], round:1, roundActivesDone:false};
}
// AI 對 AI 整場（模擬用）
function simMatch(idsA,idsB,arenaIdx,rng){
  const state=newMatch(idsA,idsB,arenaIdx,rng);
  const swapStat={count:0,leading:0,trailing:0,tied:0}; // 羈絆換位觸發統計（觸發時以雙方總生命判領先/落後）
  const activeStat={count:0,byId:{}}; // 怒氣主動發動統計
  const hpSum=t=>t.fighters.reduce((s,f)=>s+Math.max(0,f.hp),0);
  for(let round=0;round<40;round++){ state.round=round+1;
    const r=runBattle(state); if(r.winner)return{winner:r.winner,rounds:round+1,swapStat,activeStat};
    // 雙方構築（同時決定，互看舊牌序）
    const draws=[drawBuild(state.teams[0],rng),drawBuild(state.teams[1],rng)];
    const picks=[aiBuild(state,0,draws[0],rng),aiBuild(state,1,draws[1],rng)];
    picks.forEach((p,side)=>{ if(p.swapIdx!==null&&p.swapIdx!==undefined){
        const mine=hpSum(state.teams[side]), foe=hpSum(state.teams[1-side]);
        if(bondSwap(state.teams[side],p.swapIdx)){ swapStat.count++;
          if(mine>foe)swapStat.leading++; else if(mine<foe)swapStat.trailing++; else swapStat.tied++; } }
      (p.act||[]).forEach(i=>{ if(armActive(state.teams[side],i)){ activeStat.count++;
        const id=state.teams[side].fighters[i].id; activeStat.byId[id]=(activeStat.byId[id]||0)+1; } });
      state.teams[side].deck.splice(p.pos,0,draws[side][p.ci]); returnBuild(state.teams[side],draws[side],p.ci); });
    if(!state.teams[0].pool.length&&!state.teams[1].pool.length&&round>20){
      const ha=hpSum(state.teams[0]), hb=hpSum(state.teams[1]);
      return{winner:ha===hb?'draw':(ha>hb?'A':'B'),rounds:round+1,swapStat,activeStat};
    }
  }
  return{winner:'draw',rounds:40,swapStat,activeStat};
}
return {FIGHTERS,SUPPORT,ARENAS,mulberry,shuffle,makeTeam,activeOf,resolveStep,koCheck,runBattle,drawBuild,returnBuild,bondSwap,aiBuild,newMatch,simMatch,cloneState,effPower,armActive,startRound,fighterDef};
});
