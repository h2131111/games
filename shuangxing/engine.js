/* 《雙星之契》二十位橫版 — 規則引擎（不碰畫面，網頁和 Node 都能跑）
   k: a 攻擊｜b 格擋｜h 回復｜s 特殊｜c 複製
   h(p,c) 回傳每一下的傷害，p=力量；c={cd 倒數, hp 血量, die 骰子, n 花的金幣}
   pierce 擋不住｜blood 扣血｜opt 可選花費｜slot 骰孔 */
(function(root,make){if(typeof module==='object')module.exports=make();else root.C=make()})(this,()=>{
const D={
goro:{n:'獠牙・格羅',s:'格羅',hp:24,p:3,tag:'賭命',line:'拿自己的血換傷害',
 how:['扣血越多，打得越重，先算好自己還剩多少血','第一次倒下會馬上站起來，回到 5 血，可以打得更兇','「獸血沸騰」放前面，後面的扣血牌全免費'],
 pn:'不倒',pt:'整場一次。被打倒時立刻站起來，血回到 5，接著打。第二次被打倒就真的倒了。付血最少留 1，不會自己付到倒。',c:[
 {n:'開場重拳',k:'a',h:p=>[p],t:'攻擊：傷害等於力量',x:'不用付血的穩定輸出。'},
 {n:'連環直拳',k:'a',blood:1,first:1,h:p=>[p-1,p-1],t:'扣 1 血，打兩下，每下是力量 -1。格擋只擋得住第一下',x:'對手有擋也會中一下。'},
 {n:'野性咆哮',k:'s',blood:1,roar:1,t:'扣 1 血，本輪格羅的下一張攻擊傷害 +2，擋不住也取消不了',x:'放在重招前面，那一拳一定中。'},
 {n:'勾拳破防',k:'a',blood:1,pierce:1,h:()=>[3],t:'扣 1 血，打 3，擋不住',x:'專門打愛格擋的對手。'},
 {n:'猛撲',k:'a',blood:3,h:p=>[p+3],t:'扣 3 血，傷害是力量 +3',x:'力量 3 時打 6。'},
 {n:'獸血沸騰',k:'s',blood:3,boil:1,t:'扣 3 血，本輪之後的扣血牌全部免費',x:'放越前面，省的血越多。'},
 {n:'雙拳連打',k:'a',first:1,h:(p,c)=>c.hp<=13?[p-1,p]:[p],t:'攻擊：傷害等於力量。血 13 以下時打兩下，格擋只擋得住第一下',x:'血少時反而更兇。'},
 {n:'咬碎',k:'a',blood:2,pierce:1,h:()=>[4],t:'扣 2 血，打 4，擋不住',x:'收尾用。'},
 {n:'狂暴終結',k:'a',blood:5,h:p=>[p+5],t:'扣 5 血，傷害是力量 +5',x:'力量 3 時打 8，能打倒人再用。'},
 {n:'喘口氣',k:'h',heal:3,t:'自己回復 3',x:'賭命之前先補血。'}]},
bell:{n:'沉鐘騎士',s:'沉鐘',hp:30,p:2,tag:'算鐘響',line:'算準鐘響那一步，讓只有對手受傷',
 how:['每走一步鐘就倒數 1，歸零時四個人各受 4 傷害','把「鐵壁」「騎士衝鋒」排在鐘響那一步','「敲鐘」提早響、「修甲」晚一步響，用來對準位置'],
 pn:'沉鐘倒數',pt:'鐘從 6 開始，每步 -1，下一輪接著數。歸零時場上每個人受 4 傷害，那一步翻出格擋的人沒事，然後從 6 重數。',c:[
 {n:'鐘盾',k:'b',bcd:1,t:'格擋。擋下攻擊時，倒數 +1',x:'格擋的人碰上鐘響也沒事。'},
 {n:'重劍',k:'a',h:(p,c)=>[p+Math.max(0,4-c.cd)],t:'攻擊：倒數 3／2／1 時，傷害 +1／+2／+3',x:'鐘越近，打得越痛。'},
 {n:'敲鐘',k:'s',cd:-2,t:'倒數 -2，讓鐘提早響',x:'倒數 3 以下時打出，這一步就會響。'},
 {n:'鐘聲震',k:'a',pierce:1,h:()=>[2],cd:-1,t:'打 2，擋不住，倒數 -1',x:'邊打邊催鐘。'},
 {n:'騎士衝鋒',k:'a',safe:1,h:p=>[p],t:'攻擊：傷害等於力量。這一步鐘響時，自己沒事',x:'放在鐘響那一步，攻守一次做完。'},
 {n:'鐵壁',k:'b',wall:1,t:'格擋。這一步鐘響時，我方兩人都沒事',x:'最好的位置就是鐘響那一步。'},
 {n:'修甲',k:'h',heal:4,cd:1,t:'自己回復 4，倒數 +1',x:'還沒準備好時，拖一步。'},
 {n:'破甲斬',k:'a',h:p=>[p+2],crack:1,t:'傷害是力量 +2。倒數 2 以下時擋不住',x:'鐘快響時對手常會格擋，這張打穿他。'},
 {n:'末鐘',k:'a',h:p=>[p+3],set:2,t:'傷害是力量 +3，並讓鐘在下一步響',x:'後面接「鐵壁」就是一套連招。'},
 {n:'祈禱',k:'h',heal:3,guard:1,t:'自己回復 3。這一步鐘響時，搭檔沒事',x:'自己仍會挨打，適合搭檔快倒時用。'}]},
dice:{n:'鍛骰矮人',s:'鍛骰',hp:33,p:2,tag:'擲骰子',line:'先存骰子，再決定塞進哪張牌',
 how:['「鍛打」「骰盾」會擲出骰子存起來，最多 3 顆','選牌時把骰子塞進有骰孔的牌，翻到時用掉','養出一顆 6 點給「滿點一擊」，全場最重的一下'],
 pn:'存骰',pt:'最多存 3 顆骰子。選牌時塞進有骰孔的牌，翻到那張時用掉。存滿再擲，只會換掉比較小的。',c:[
 {n:'擲骰',k:'a',slot:1,h:(p,c)=>[c.die?c.die+1:p],t:'骰孔。有骰：打點數 +1。沒骰：傷害等於力量',x:'塞 5 點就打 6。'},
 {n:'鍛打',k:'s',roll:1,t:'擲一顆骰子存起來',x:'下次選牌就能用。'},
 {n:'鐵錘',k:'a',h:p=>[p+2],t:'傷害是力量 +2',x:'不靠骰子的穩定輸出。'},
 {n:'骰盾',k:'b',broll:1,t:'格擋。擋下攻擊時，擲一顆骰子存起來',x:'擋到才有骰子。'},
 {n:'重鍛',k:'s',forge:2,t:'最小的存骰 +2，最多到 6。沒有存骰就擲一顆',x:'把 4 點養成 6 點。'},
 {n:'爆骰',k:'a',slot:1,h:(p,c)=>[c.die?c.die+3:p+2],t:'骰孔。有骰：打點數 +3。沒骰：力量 +2',x:'塞 6 點打 9，但會被格擋。'},
 {n:'喝酒',k:'h',heal:4,t:'自己回復 4',x:'撐到骰子存好。'},
 {n:'碎骰片',k:'a',slot:1,pierce:1,h:(p,c)=>[c.die?Math.max(3,c.die+1):3],t:'骰孔。有骰：打點數 +1，最少 3。沒骰：打 3。都擋不住',x:'怕被格擋時，大骰子塞這裡。'},
 {n:'滿點一擊',k:'a',slot:6,h:(p,c)=>[c.die===6?11:p+3],t:'骰孔，只收 6 點。有 6 點：打 11。沒骰：力量 +3',x:'為它養一顆 6。'},
 {n:'爐邊休息',k:'h',heal:3,warm:1,t:'自己回復 3，最小的存骰 +1',x:'邊休息邊養骰子。'}]},
market:{n:'市集商人',s:'市集',hp:26,p:2,tag:'做買賣',line:'賺錢、花錢、欠錢，把錢變成傷害',
 how:['有花費的牌可以選要不要花錢，花了更強','每輪選牌時可以逛一次商店：重抽、移除、多打一張','欠錢也能打，但欠著就不能逛商店'],
 pn:'錢袋',pt:'開場 2 金，最多 6 金，最多欠 3 金。每輪可用一次商店：重抽 1 金、移除自己一張牌 2 金、多打一張牌 4 金（只有這一輪，打完就收回）。',c:[
 {n:'開攤',k:'a',h:p=>[p],gain:2,t:'攻擊：傷害等於力量，金幣 +2',x:'被擋下來，錢還是照賺。'},
 {n:'算盤珠',k:'a',pierce:1,opt:1,h:(p,c)=>[c.n?4:2],t:'打 2，擋不住。花 1 金改成打 4',x:'點牌可以改要不要花錢。'},
 {n:'討價',k:'s',drain:1,gain:1,t:'對手力量 -1（最低剩 1），金幣 +1',x:'整場有效，但不會扣到 0。'},
 {n:'貨箱盾',k:'b',crate:1,t:'格擋。擋下攻擊金幣 +1，沒擋到金幣 -1',x:'猜錯要賠錢。'},
 {n:'招財拳',k:'a',h:p=>[p],hitGain:1,t:'攻擊：傷害等於力量。打中時金幣 +1',x:'被擋住就沒錢。'},
 {n:'進貨',k:'h',opt:1,debt:1,heal:n=>n?4:2,t:'回復 2。花 1 金改成回復 4，沒錢時欠 1',x:'血滿時記得改成不花。'},
 {n:'抬價',k:'s',opt:2,all:1,raise:1,t:'花 2 金，力量 +1，整場有效',x:'越早花越划算，但會吃掉你的攻擊錢。'},
 {n:'暗器銅錢',k:'a',pierce:1,opt:2,debt:1,h:(p,c)=>[2+c.n*2],base:3,t:'打 2，擋不住。每花 1 金多打 2，最多花 2 金。沒錢時欠 1',x:'錢多時最痛的一張。'},
 {n:'砸攤',k:'a',h:p=>[p+2],gain:2,shut:1,t:'傷害是力量 +2，金幣 +2，下一次商店關門',x:'留在牌序裡，商店每輪都關門。'},
 {n:'收攤休息',k:'h',opt:2,half:1,heal:n=>3+n*2,t:'回復 3。血低於一半時，每花 1 金多回 2，最多花 2 金',x:'血還多時不會花錢。'}]},
shadow:{n:'影戲燈守',s:'影戲',hp:31,p:2,tag:'抄牌',line:'變成上一步翻開的那張牌',
 how:['複製牌會變成上一步的牌：抄對手，或抄搭檔','排在搭檔的重招後面，等於同一招打兩次','抄來的牌不付血、不付錢，用自己的力量算'],
 pn:'影子',pt:'複製牌變成上一步翻開的牌，只抄基本效果。「記住」的牌會先用，用完或輪末就忘。',c:[
 {n:'影拳',k:'c',src:1,t:'抄對手或搭檔上一張牌。沒得抄就打一下普通攻擊',x:'點這張牌可以改抄誰。'},
 {n:'燈影',k:'b',memo:'b',t:'格擋。擋下攻擊時記住那張牌，本輪下一張複製牌就變成它',x:'擋下重招，再用同一招打回去。'},
 {n:'操影',k:'c',only:'mate',t:'抄搭檔上一張牌。沒得抄就打一下普通攻擊',x:'排在搭檔的好牌後面。'},
 {n:'影刃',k:'a',h:p=>[p+2],t:'傷害是力量 +2',x:'不靠別人的輸出。'},
 {n:'換影',k:'s',cancel:1,t:'取消對手這一步，並記住那張牌，本輪下一張複製牌就變成它',x:'搶走對手的大招。'},
 {n:'影縫',k:'h',drain:1,heal:2,t:'對手力量 -1（最低剩 1），自己回復 2',x:'整場有效，但不會扣到 0。'},
 {n:'燈下休息',k:'h',heal:4,t:'自己回復 4',x:'撐過這一輪。'},
 {n:'影刺',k:'a',pierce:1,h:()=>[3],t:'打 3，擋不住',x:'不管對手擋不擋都會中。'},
 {n:'巨影壓',k:'c',src:1,big:2,t:'抄對手或搭檔上一張牌，傷害和回復再 +2。沒得抄就打力量 +1',x:'抄到重招時最痛。'},
 {n:'熄燈',k:'h',heal:3,memo:'l',t:'自己回復 3，記住對手上一輪最後一張牌，本輪下一張複製牌就變成它',x:'對手最後放了大招，就用這張。'}]},
/* ── 新 15 位 ── c 是這一步的狀況（見 ctx）；do 出牌後、ok 格擋成功、hit 打中；lo 是退潮版 */
rin:{n:'緋羽・凜',s:'凜',hp:26,p:2,tag:'拔刀',lv:1,line:'先擋下一招，再拔刀斬回去',
 how:['擋下攻擊就會「拔刀」，下一張攻擊牌打出更強的那一招','攻擊牌要排在格擋牌後面，先擋再斬','擋不到人時，用「流羽步」也能拔刀'],
 pn:'架式',pt:'開場是收刀。凜格擋成功就變拔刀。拔刀時的下一張攻擊牌會打出拔刀效果，打完收刀。架式會留到下一輪。',c:[
 {n:'起手式・燕返',k:'b',cnt:2,t:'格擋。擋下攻擊時反擊 2',x:'擋下就會拔刀，後面接攻擊牌。'},
 {n:'緋羽斬',k:'a',h:(p,c)=>[p+(c.open?3:0)],t:'傷害等於力量。拔刀：+3',x:'最基本的拔刀斬。'},
 {n:'鏡水格擋',k:'b',mirror:4,t:'格擋。擋下攻擊時，把傷害彈回去，最多 4',x:'專門等對手的重招。'},
 {n:'挑劍',k:'a',h:(p,c)=>[p+(c.open?1:0)],pi:c=>c.open,t:'傷害等於力量。拔刀：+1，而且擋不住',x:'對手也愛格擋時，用這張收刀。'},
 {n:'流羽步',k:'s',do:K=>{K.f.st=1;K.note('拔刀');K.say('變成拔刀');K.heal(2)},t:'直接變成拔刀，回復 2',x:'不用等對手出招。'},
 {n:'千羽散華',k:'a',h:(p,c)=>c.open?[p,p,p]:[p],t:'傷害等於力量。拔刀：連打三下，每下都是力量',x:'力量被加過時最痛。'},
 {n:'回風劍',k:'b',ok:K=>K.heal(3),t:'格擋。擋下攻擊時回復 3',x:'擋下、補血、拔刀，一次做完。'},
 {n:'刺心',k:'a',pierce:1,h:(p,c)=>[c.open?5:2],t:'打 2，擋不住。拔刀：改成打 5',x:'收尾最穩的一招。'},
 {n:'緋月斬',k:'a',keep:1,h:(p,c)=>[p+(c.open?3:1)],t:'傷害是力量 +1。拔刀：+3，打完不收刀',x:'後面再接一張攻擊牌，連續兩次拔刀斬。'},
 {n:'靜心調息',k:'h',heal:(n,c)=>c.open?5:3,t:'回復 3。拔刀時回復 5，不會收刀',x:'拔著刀休息，下一輪再斬。'}]},
zero:{n:'鐵心・零式',s:'零式',hp:31,p:2,tag:'顧熱量',lv:3,line:'越打越熱、越熱越痛，過熱會當機',
 how:['熱量 0 到 3，直接加在攻擊傷害上','到 4 就過熱，零式的下一張牌會當機，什麼都不做','快過熱時接「殲滅炮」或「冷卻液」，把熱量用掉'],
 pn:'熱量',pt:'零式攻擊的傷害加上目前熱量，打完熱量 +1。熱量到 4 就過熱：下一張零式的牌當機，熱量歸零。熱量會留到下一輪。',c:[
 {n:'系統啟動',k:'b',ht:1,t:'格擋，熱量 +1',x:'邊擋邊暖機。'},
 {n:'液壓重擊',k:'a',ht:1,h:(p,c)=>[p+c.heat],t:'傷害是力量＋熱量。熱量 +1',x:'越後面打越痛。'},
 {n:'過載充能',k:'s',do:K=>{K.heat(3-K.f.heat);K.note('熱量 3');K.heal(2)},t:'熱量直接變成 3，回復 2',x:'後面馬上接重招，別再接會加熱的牌。'},
 {n:'裝甲展開',k:'b',ht:-1,t:'格擋，熱量 -1',x:'快過熱時放一張。'},
 {n:'電磁脈衝',k:'s',cancel:1,ht:2,t:'取消對手這一步，熱量 +2',x:'很強，但會燙手。'},
 {n:'鐵拳',k:'a',ht:1,h:(p,c)=>[p+2+c.heat],t:'傷害是力量 +2＋熱量。熱量 +1',x:'穩定的重拳。'},
 {n:'自我修復',k:'h',heal:3,ht:-1,t:'回復 3，熱量 -1',x:'補血順便降溫。'},
 {n:'超頻',k:'s',do:K=>{K.t.oc=1;K.heat(1);K.note('超頻')},t:'熱量 +1，本輪接下來不會過熱',x:'放前面，後面的攻擊牌都維持最熱。'},
 {n:'殲滅炮',k:'a',vent:1,h:(p,c)=>[p+c.heat*2],t:'傷害是力量＋熱量兩倍，打完熱量歸零',x:'熱量 3 時多打 6。'},
 {n:'冷卻液',k:'h',vent:1,heal:(n,c)=>3+c.heat,t:'回復 3＋熱量，然後熱量歸零',x:'越燙，回得越多。'}]},
yuu:{n:'霧隱・幽',s:'幽',hp:28,p:2,tag:'附身',lv:4,line:'附在對手的牌上，讓它打自己人',
 how:['附身對手同一步的牌，牌上會有記號','那張牌下次翻開時：攻擊會打到他自己，其他牌失效','算好要跟對手哪張牌同一步，專挑他的重招'],
 pn:'附身',pt:'被附身的牌下次翻開時：攻擊牌改打他自己，擋不住；其他牌失效。發作完記號就消失，發作的那一步不能再附。',c:[
 {n:'霧中現身',k:'a',pierce:1,h:()=>[2],t:'打 2，擋不住',x:'不管對手擋不擋都會中。'},
 {n:'幻影爪',k:'a',h:(p,c)=>[p+(c.turned?3:0)],t:'傷害等於力量。對手這一步的牌被附身時 +3',x:'排在附身發作的那一步。'},
 {n:'奪魂低語',k:'s',do:K=>{K.mark(K.o.c);K.heal(1)},t:'附身對手這一步的牌，回復 1',x:'對準他最重的那張。'},
 {n:'虛化',k:'b',ok:K=>K.mark(K.o.c),t:'格擋。擋下攻擊時，附身那張牌',x:'這輪擋下，下輪打他自己。'},
 {n:'詛咒之觸',k:'a',h:p=>[p],hit:K=>K.mark(K.o.c),t:'傷害等於力量。打中時附身對手這一步的牌',x:'邊打邊附身。'},
 {n:'霧散',k:'s',cancel:1,t:'取消對手這一步',x:'躲過最危險的一招。'},
 {n:'吸魂',k:'h',heal:(n,c)=>2+Math.min(3,c.marks),t:'回復 2。對手每張被附身的牌再 +1，最多 +3',x:'附越多，回越多。'},
 {n:'夢魘',k:'a',pierce:1,h:(p,c)=>[1+Math.min(4,c.marks*2)],t:'打 1，擋不住。對手每張被附身的牌再 +2，最多 +4',x:'放在附身牌的後面。'},
 {n:'幽冥一擊',k:'a',h:p=>[p+2],t:'傷害是力量 +2',x:'不靠附身的輸出。'},
 {n:'附身',k:'s',do:K=>{K.mark(K.o.c);K.mark(K.foe.deck[K.n+1])},t:'附身對手這一步和下一步的牌',x:'一次附兩張，下一輪他就難受了。'}]},
wave:{n:'潮浪拳手',s:'潮浪',hp:29,p:2,tag:'看潮汐',lv:2,line:'一輪漲潮、一輪退潮，同一張牌兩種用法',
 how:['單數輪漲潮，適合進攻；雙數輪退潮，適合防守和回血','選牌時先看下一輪是漲還是退','「捲浪」會讓本輪後面的牌立刻換潮'],
 pn:'潮汐',pt:'單數輪漲潮，雙數輪退潮。潮浪的每張牌都有漲潮和退潮兩種效果。',c:[
 {n:'起浪拳',k:'a',h:p=>[p+2],lo:{h:p=>[p]},t:'漲潮：力量 +2。退潮：力量',x:'兩種潮都能打。'},
 {n:'疊浪',k:'s',do:K=>{K.f.surge=4;K.note('疊浪');K.say('下一張攻擊 +4')},lo:{k:'h',heal:3,do:null},t:'漲潮：本輪潮浪下一張攻擊 +4。退潮：回復 3',x:'漲潮時放在重拳前面。'},
 {n:'浪花拳',k:'a',first:1,h:p=>[p,p-1],lo:{k:'b'},t:'漲潮：打力量，再打力量 -1，格擋只擋得住第一下。退潮：變成格擋',x:'這輪攻、下輪守。'},
 {n:'退潮勾',k:'a',h:p=>[p],lo:{pierce:1,h:()=>[4]},t:'漲潮：力量。退潮：打 4，擋不住',x:'退潮時的主要輸出。'},
 {n:'拍岸',k:'a',h:p=>[p+3],lo:{h:p=>[p]},t:'漲潮：力量 +3。退潮：力量',x:'漲潮時的重拳。'},
 {n:'水牆',k:'b',cnt:3,lo:{cnt:0,ok:K=>K.heal(3)},t:'格擋。擋下時，漲潮反擊 3，退潮回復 3',x:'什麼時候擋都划算。'},
 {n:'深呼吸',k:'h',heal:2,lo:{heal:5},t:'漲潮：回復 2。退潮：回復 5',x:'退潮輪補血。'},
 {n:'捲浪',k:'a',pierce:1,h:()=>[2],do:K=>{K.t.flip=!K.t.flip;K.note('換潮');K.say(`換潮，現在${K.up()?'漲潮':'退潮'}`)},t:'打 2，擋不住，並馬上換潮，本輪後面的牌都算另一種潮',x:'退潮輪也能打出海嘯拳。'},
 {n:'海嘯拳',k:'a',h:p=>[p+5],lo:{k:'s',t0:1},t:'漲潮：力量 +5。退潮：沒有效果',x:'全隊最重的一拳，一定要等漲潮。'},
 {n:'回潮',k:'a',h:p=>[p+1],lo:{k:'h',heal:3,do:K=>K.healm(2)},t:'漲潮：力量 +1。退潮：回復 3，搭檔回復 2',x:'兩種潮都有用。'}]},
light:{n:'燈塔守衛',s:'燈塔',hp:26,p:2,tag:'護搭檔',lv:2,line:'挑一步照亮，替搭檔挨打',
 how:['每輪選牌時挑一步照亮','照亮的那一步，打過來的傷害都由燈塔承受，而且少 1','猜對手的重招會在哪一步，光矛和照破也想排在那裡'],
 pn:'照明',pt:'選牌時挑一步照亮。照亮的步，我方不管誰被打，都改由燈塔承受，傷害 -1。第一輪照亮第 1 步。',c:[
 {n:'守燈',k:'b',ok:K=>K.healm(2),t:'格擋。擋下攻擊時，搭檔回復 2',x:'守住自己，也照顧搭檔。'},
 {n:'光矛',k:'a',h:(p,c)=>[p+(c.lit?2:0)],t:'傷害等於力量。在照亮的步 +2',x:'把燈照在這張牌上。'},
 {n:'聚光',k:'s',do:K=>{K.light(K.n+1,K.n+2);K.heal(1)},t:'接下來兩步都照亮，回復 1',x:'後面接光矛或照破。'},
 {n:'盾擊',k:'a',h:(p,c)=>[p+(c.saved?3:0)],t:'傷害等於力量。本輪替搭檔擋過傷害時 +3',x:'放在照亮的步後面。'},
 {n:'霧中燈',k:'h',heal:2,do:K=>K.healm(2),t:'我方兩人各回復 2',x:'兩個人都受傷時最划算。'},
 {n:'光牆',k:'b',do:K=>K.light(K.n+1),t:'格擋，並照亮下一步',x:'連續兩步都很安全。'},
 {n:'照破',k:'a',pierce:1,h:(p,c)=>[c.lit?5:2],t:'打 2，擋不住。在照亮的步改成打 5',x:'照亮時的主力。'},
 {n:'守夜',k:'h',heal:(n,c)=>c.lit?5:3,t:'回復 3。在照亮的步改成回復 5',x:'挨打的同時補回來。'},
 {n:'晨光炮',k:'a',h:(p,c)=>[p+Math.min(4,c.took)],t:'傷害是力量＋燈塔本輪受到的傷害，最多 +4',x:'放最後，把挨的打還回去。'},
 {n:'長明',k:'s',do:K=>{K.light(K.n+1,K.n+2,K.n+3)},cnt0:1,t:'接下來三步都照亮',x:'放前面，整隊都安全。'}]},
crow:{n:'夜鴉刺客',s:'夜鴉',hp:29,p:2,tag:'插羽引爆',lv:3,line:'先插羽毛，再一次引爆',
 how:['插在對手身上的羽毛不會馬上痛','「鴉爪」「千羽殺」引爆，每根 2 傷害','對手翻出回復牌時，會拔掉自己身上 1 根'],
 pn:'黑羽',pt:'羽毛插在對手身上，每人最多 6 根，會留到下一輪。引爆時每根 2 傷害。對手翻出回復牌時，會拔掉自己身上 1 根。',c:[
 {n:'羽刃',k:'a',h:p=>[p],hit:K=>K.plume(K.g,2),t:'傷害等於力量，打中時插 2 根羽毛',x:'一開始就先插。'},
 {n:'夜襲',k:'a',h:(p,c)=>[p+(c.fea?3:0)],t:'傷害等於力量。目標身上有羽毛時 +3',x:'不引爆也能打。'},
 {n:'黑羽遁',k:'b',ok:K=>K.plume(K.o.f,3),t:'格擋。擋下攻擊時，插 3 根羽毛',x:'擋下就是一大把羽毛。'},
 {n:'啄眼',k:'a',pierce:1,h:()=>[2],hit:K=>K.plume(K.g,2),t:'打 2，擋不住，插 2 根羽毛',x:'一定插得到。'},
 {n:'蓄羽',k:'s',do:K=>{K.t.more=1;K.plume(K.g,2)},t:'插 3 根羽毛。本輪接下來每次插羽多 1 根',x:'放在前面。'},
 {n:'鴉爪',k:'a',boom:3,h:(p,c)=>[p+Math.min(3,c.fea)*2],t:'傷害等於力量，並引爆最多 3 根羽毛',x:'小引爆，會被格擋。'},
 {n:'飲血',k:'h',heal:(n,c)=>2+Math.min(3,c.feas),t:'回復 2。對手身上每根羽毛再 +1，最多 +3',x:'引爆之前先喝。'},
 {n:'奪羽',k:'s',do:K=>{const a=K.foe.f.find(f=>f!==K.g),n=Math.min(6-K.g.fea,a.fea);a.fea-=n;K.g.fea+=n;K.plume(K.g,3)},t:'把另一個對手身上的羽毛移過來，再插 3 根',x:'下一張接千羽殺。'},
 {n:'千羽殺',k:'a',pierce:1,boom:6,h:(p,c)=>[2+c.fea*2],t:'打 2，擋不住，並引爆目標身上所有羽毛',x:'5 根就是 12 傷害。'},
 {n:'歸巢',k:'h',heal:3,do:K=>K.foe.f.forEach(g=>K.plume(g,1)),t:'回復 3，兩個對手身上各插 1 根羽毛',x:'休息時羽毛還在飄。'}]},
guide:{n:'觀光導遊',s:'導遊',hp:28,p:2,tag:'帶搭檔',lv:2,line:'自己打得輕，讓搭檔打得更重',
 how:['導遊每出一張牌，搭檔的下一張牌就變強','導遊的牌要排在搭檔重招的前面','「喊集合」會讓搭檔的上一張牌再打一次'],
 pn:'帶路',pt:'導遊每翻一張牌，帶路 +1，最多 4。搭檔的下一張攻擊或回復牌會加上帶路的數字，然後歸零。',c:[
 {n:'舉旗',k:'s',flag:1,t:'帶路再 +1，一共 +2',x:'後面接搭檔的重招。'},
 {n:'導覽拳',k:'a',h:p=>[p],t:'傷害等於力量',x:'打人順便帶路。'},
 {n:'抄近路',k:'s',flag:1,do:K=>{K.t.sure=1;K.note('抄近路');K.say('搭檔下一張牌擋不住、取消不了')},t:'帶路再 +1。搭檔的下一張牌擋不住，也取消不了',x:'護送搭檔的大招。'},
 {n:'雨傘盾',k:'b',ok:K=>K.healm(3),t:'格擋。擋下攻擊時，搭檔回復 3',x:'一把傘遮兩個人。'},
 {n:'拍照閃光',k:'s',dim:4,t:'對手這一步的攻擊傷害 -4',x:'連擋不住的招也能減。'},
 {n:'補給',k:'h',self0:1,do:K=>K.healm(4),t:'搭檔回復 4',x:'照顧前線的人。'},
 {n:'喊集合',k:'s',rep:1,t:'搭檔的上一張牌再打一次，用搭檔的力量',x:'排在搭檔的重招後面。只有基本效果。'},
 {n:'地圖拍',k:'a',h:(p,c)=>[p+c.boost],t:'傷害是力量＋目前的帶路，不會用掉',x:'帶路疊高時順便打人。'},
 {n:'全團衝刺',k:'a',h:(p,c)=>[p+c.mp],t:'傷害是力量＋搭檔的力量',x:'配格羅這種力量高的搭檔。'},
 {n:'休息站',k:'h',heal:2,do:K=>K.healm(2),t:'我方兩人各回復 2',x:'大家都休息一下。'}]},
detective:{n:'鐘樓偵探',s:'偵探',hp:28,p:2,tag:'猜牌',lv:4,line:'猜對手放什麼牌，集滿線索拆他的牌',
 how:['選牌時猜對手這輪新放的是哪一種牌，猜對得 1 線索','點對手頭像，看他還有哪些牌沒出過，會更好猜','集滿 3 個線索，用「揭穿」讓對手一張牌永久消失'],
 pn:'線索',pt:'每輪選牌時猜對手的新牌是攻擊、格擋、回復還是特殊。猜對得 1 線索，最多 3 個。',c:[
 {n:'觀察',k:'a',pierce:1,h:()=>[1],do:K=>K.clue(1),t:'看準破綻打 1，擋不住，得 1 線索',x:'每輪穩穩收集。'},
 {n:'手杖擊',k:'a',h:(p,c)=>[p+c.clue],t:'傷害是力量＋線索數，不會用掉',x:'線索多的時候打。'},
 {n:'煙霧彈',k:'b',ok:K=>K.clue(1),t:'格擋。擋下攻擊時得 1 線索',x:'擋下來就有收穫。'},
 {n:'推理',k:'s',do:K=>{if(K.f.clue){K.f.clue--;K.foe.sk=K.n+1;K.note('看穿');K.say('花 1 線索，看穿對手下一步')}else K.clue(1)},t:'花 1 線索，對手下一步的牌失效。沒線索就得 1 個',x:'排在對手重招的前一步。'},
 {n:'暗器',k:'a',pierce:1,h:(p,c)=>[c.clue?5:2],do:K=>{if(K.had)K.clue(-1)},t:'打 2，擋不住。有線索就花 1 個，改成打 5',x:'最直接的花法。'},
 {n:'取消不在場',k:'s',cancel:1,t:'取消對手這一步',x:'拆穿他的不在場證明。'},
 {n:'喝咖啡',k:'h',heal:4,t:'回復 4',x:'冷靜一下。'},
 {n:'揭穿',k:'a',h:p=>[p+1],do:K=>{if(K.f.clue>=3&&K.o.c&&!K.o.c.dead&&K.foe.deck.filter(c=>!c.dead&&!c.tmp).length>2){K.o.c.dead=1;K.f.clue=0;K.note('揭穿！');K.say(`揭穿「${K.nm(K.o.c)}」，這張牌永久消失`)}},t:'傷害是力量 +1。有 3 線索時全花掉，對手這一步的牌永久消失',x:'對準他最強的那張。'},
 {n:'真相一擊',k:'a',h:(p,c)=>[p+1+c.clue*2],do:K=>{if(K.had)K.clue(-K.had)},t:'傷害是力量 +1，花光線索，每個再 +2',x:'3 個線索時多打 6。'},
 {n:'整理線索',k:'h',heal:2,do:K=>K.clue(1),t:'回復 2，得 1 線索',x:'休息時也在想。'}]},
cat:{n:'貓耳雙匕',s:'貓耳',hp:29,p:2,tag:'連擊',lv:2,line:'自己的牌連著出，越打越多下',
 how:['貓耳的牌連在一起，連擊數就一直往上加','被搭檔的牌隔開，或攻擊被擋下，連擊就斷','把貓耳的牌都放同一邊，搭檔的放另一邊'],
 pn:'連擊',pt:'貓耳的牌連續翻開時，連擊從 1 開始每張 +1，最多 5。中間隔了搭檔的牌、攻擊被擋、牌被取消，連擊就歸零。每輪重新算。',c:[
 {n:'雙匕起手',k:'a',first:1,h:(p,c)=>c.co>1?[p,3]:[p],t:'傷害等於力量。連擊 2 以上，再多打一下 3',x:'格擋只擋得住第一下。'},
 {n:'貓爪',k:'a',pierce:1,h:(p,c)=>[Math.max(1,c.co)+2],t:'擋不住，傷害是連擊數 +2',x:'不怕被擋斷。'},
 {n:'燃血',k:'s',blood:1,do:K=>{K.f.combo=Math.min(5,K.f.combo+2);K.note(`連擊 ${K.f.combo}`);K.say(`連擊變 ${K.f.combo}`)},t:'扣 1 血，連擊再 +2',x:'放在一串攻擊的最前面。'},
 {n:'閃身',k:'b',ok:K=>{K.f.combo=Math.min(5,K.f.combo+1);K.say(`連擊變 ${K.f.combo}`)},t:'格擋。擋下攻擊時，連擊再 +1',x:'不會斷連擊的防守。'},
 {n:'連斬',k:'a',first:1,h:(p,c)=>Array(Math.max(1,c.co)).fill(2),t:'每 1 連擊打一下，每下 2。格擋只擋得住第一下',x:'連擊 5 就打五下。'},
 {n:'紫電',k:'a',keep:1,h:p=>[p+2],t:'傷害是力量 +2。被擋下也不會斷連擊',x:'放在連擊中間最安全。'},
 {n:'舔傷',k:'h',heal:(n,c)=>2+Math.max(1,c.co),t:'回復 2＋連擊數',x:'連到後面再舔。'},
 {n:'奪勢',k:'s',canc:c=>c.co>=2,drain:1,t:'對手力量 -1（最低剩 1）。連擊 2 以上時，還會取消對手這一步',x:'接在另一張貓耳牌後面。'},
 {n:'咒刃終結',k:'a',over:1,h:(p,c)=>[p+Math.max(1,c.co)*2],t:'傷害是力量＋連擊數兩倍，之後連擊歸零',x:'整串的最後一刀。'},
 {n:'打盹',k:'h',over:1,heal:4,t:'回復 4，連擊歸零',x:'別放在連擊中間。'}]},
traveler:{n:'遠岸旅人',s:'旅人',hp:26,p:2,tag:'走旅程',lv:1,line:'邊打邊趕路，到站就學會新本事',
 how:['旅人每翻一張牌走 1 里，走滿 4 里就到站','選牌時決定下一站走哪條路，能力整場有效','走過的路，會讓對應的牌變強'],
 pn:'旅程',pt:'每 4 里到一站，得到所選那條路的能力。山路：力量 +1。海路：每輪開始回復 2。夜路：每輪第一張攻擊擋不住。每條路走一次。',c:[
 {n:'旅人杖',k:'a',h:p=>[p],t:'傷害等於力量',x:'邊走邊打。'},
 {n:'斗篷護身',k:'b',ok:K=>K.go(2),t:'格擋。擋下攻擊時多走 2 里',x:'擋下來就趕路。'},
 {n:'遠望',k:'s',go:3,t:'多走 3 里',x:'一張幾乎走完一站。'},
 {n:'渡船撞',k:'a',h:(p,c)=>[p+(c.sea?4:1)],t:'傷害是力量 +1。走過海路改成 +4',x:'先走海路的理由。'},
 {n:'舊票',k:'a',pierce:1,h:(p,c)=>[c.night?5:2],t:'打 2，擋不住。走過夜路改成打 5',x:'先走夜路的理由。'},
 {n:'紮營',k:'h',heal:3,go:1,t:'回復 3，多走 1 里',x:'休息完再出發。'},
 {n:'順風',k:'s',go:1,do:K=>{K.f.surge=2;K.say('下一張攻擊 +2')},t:'多走 1 里，本輪旅人下一張攻擊 +2',x:'放在攻擊牌前面。'},
 {n:'岸邊石',k:'a',h:(p,c)=>[p+(c.mt?3:0)],t:'傷害等於力量。走過山路 +3',x:'先走山路的理由。'},
 {n:'歸途斬',k:'a',h:(p,c)=>[p+c.stops*2],t:'傷害是力量，每到過一站 +2',x:'走完三站就是 +6。'},
 {n:'吃飯',k:'h',heal:4,t:'回復 4',x:'吃飽才有力氣。'}]},
auction:{n:'霧港拍賣師',s:'拍賣',hp:24,p:2,tag:'競標',lv:4,line:'每輪拍一件貨，雙方用血出價',
 how:['選牌時會公布下一輪的拍賣品，雙方暗中出價 0 到 3 血','出價高的付血拿走，平手算拍賣師贏','得標的那一輪，拍賣師的牌會變強'],
 pn:'落槌',pt:'從第 2 輪起，每輪開始先拍賣。雙方暗中出 0～3 血，高的付血得標，平手算拍賣師的，沒得標不用付。',c:[
 {n:'喊價',k:'a',h:(p,c)=>[p+(c.won?2:0)],t:'傷害等於力量。本輪得標時 +2',x:'得標之後更有氣勢。'},
 {n:'槌擊',k:'a',h:p=>[p+1],t:'傷害是力量 +1',x:'沒得標也能打。'},
 {n:'抬價陷阱',k:'s',do:K=>{K.t.trap=1;K.heal(2);K.say('設下抬價陷阱')},t:'回復 2。對手下一次得標時，要多付 3 血',x:'自己出 0，看他要不要跳進來。'},
 {n:'展示櫃盾',k:'b',cnt:K=>K.t.won?4:1,t:'格擋。擋下攻擊時反擊 1，本輪得標時反擊 4',x:'得標的輪次最硬。'},
 {n:'暗標飛牌',k:'a',pierce:1,h:(p,c)=>[c.won?4:2],t:'打 2，擋不住。本輪得標時打 4',x:'得標就飛出去。'},
 {n:'落槌',k:'a',h:p=>[p+2],pi:c=>c.won,t:'傷害是力量 +2。本輪得標時擋不住',x:'一槌定音。'},
 {n:'喝茶',k:'h',heal:4,t:'回復 4',x:'把出價的血補回來。'},
 {n:'壓價',k:'s',drain:1,do:K=>K.pow(1),t:'對手力量 -1（最低剩 1），自己力量 +1（最多 +3）',x:'整場有效。'},
 {n:'天價成交',k:'a',h:(p,c)=>[p+c.bid*2],t:'傷害等於力量。本輪得標時，每出 1 血再 +2',x:'出 3 血得標，多打 6。'},
 {n:'收槌',k:'h',heal:(n,c)=>1+c.bid,t:'回復 1＋本輪得標付的血',x:'付出去的又收回來。'}]},
star:{n:'星圖占星師',s:'占星',hp:25,p:2,tag:'排星位',lv:3,line:'牌放在頭、中、尾，點亮不同的星',
 how:['占星的牌翻開時，照它在牌序的位置點亮頭星、中星或尾星','三顆都亮就連成一線，立刻打 4，擋不住','頭和尾各只有一個位置，要跟搭檔搶'],
 pn:'連星',pt:'第 1 張點亮頭星，最後 1 張點亮尾星，中間的點亮中星，會留到下一輪。三顆全亮時立刻打對手這一步的人 4，擋不住，然後全部熄滅。',c:[
 {n:'星塵',k:'a',h:p=>[p],t:'傷害等於力量',x:'放哪裡就亮哪顆星。'},
 {n:'觀星',k:'s',do:K=>{K.star();K.heal(2)},t:'再多點亮一顆還沒亮的星，回復 2',x:'補上缺的那顆。'},
 {n:'星盾',k:'b',ok:K=>K.star(),t:'格擋。擋下攻擊時，再多點亮一顆星',x:'守著等連星。'},
 {n:'隕石小',k:'a',h:(p,c)=>[p+(c.head?4:1)],t:'傷害是力量 +1。排在第 1 張時改成 +4',x:'放最前面。'},
 {n:'逆位',k:'s',rev:1,t:'對手這一步的攻擊減半，減掉的打回他身上',x:'重招越重，還得越多。'},
 {n:'占卜回復',k:'h',heal:(n,c)=>c.head||c.tail?3:5,t:'回復 3。排在中間時回復 5',x:'被夾在中間也沒關係。'},
 {n:'連星',k:'a',h:(p,c)=>[p+c.stars],t:'傷害是力量，每顆亮著的星 +1',x:'亮兩顆星時打出去。'},
 {n:'彗星',k:'a',pierce:1,h:(p,c)=>[c.tail?5:2],t:'打 2，擋不住。排在最後 1 張時打 5',x:'放最後面。'},
 {n:'超新星',k:'a',h:(p,c)=>[p+1+Math.min(4,c.nova*2)],t:'傷害是力量 +1，每連成過一次星再 +2，最多 +4',x:'越後期越強。'},
 {n:'冥想',k:'h',heal:2,do:K=>K.star(),t:'回復 2，再多點亮一顆還沒亮的星',x:'閉上眼睛也看得到星。'}]},
drum:{n:'夜市鼓手',s:'鼓手',hp:24,p:1,tag:'踩強拍',lv:3,line:'第 3、6、9 步是強拍，效果加倍',
 how:['強拍那一步，我方不管誰翻牌，傷害和回復都加倍','新牌放最前面，後面的牌都會往後一步，強拍就換人','把最重的那張牌推到第 3 或第 6 步'],
 pn:'強拍',pt:'我方第 3、6、9 步是強拍：傷害和回復加倍，最多多 4。搭檔的牌也算。',c:[
 {n:'開鼓',k:'a',h:p=>[p+1],t:'傷害是力量 +1',x:'落在強拍就加倍。'},
 {n:'鼓點加速',k:'s',do:K=>K.beat(K.n+1),t:'下一步也變成強拍',x:'後面接重招。'},
 {n:'鼓棒飛',k:'a',pierce:1,h:()=>[2],t:'打 2，擋不住',x:'強拍時打 4。'},
 {n:'鼓面盾',k:'b',cnt:K=>K.b?5:2,t:'格擋。擋下攻擊時反擊 2，強拍時反擊 5',x:'強拍也能防守。'},
 {n:'連打鼓',k:'a',first:1,h:p=>[p,p,p],t:'連打三下，每下等於力量。格擋只擋得住第一下',x:'咚咚咚。'},
 {n:'重鼓',k:'a',h:p=>[p+2],pi:c=>c.beat,t:'傷害是力量 +2。強拍時擋不住',x:'最適合強拍的一張。'},
 {n:'喝珍奶',k:'h',heal:3,t:'回復 3',x:'強拍時回復 6。'},
 {n:'亂拍',k:'s',canc:c=>c.beat,dim:2,t:'對手這一步的傷害 -2。強拍時直接取消對手這一步',x:'打亂他的節奏。'},
 {n:'沸騰終曲',k:'a',h:(p,c)=>[p+1+c.beats*2],t:'傷害是力量 +1，本輪每過一個強拍再 +2',x:'放越後面越重。'},
 {n:'鼓邊休息',k:'h',heal:2,do:K=>K.beat(K.n+1),t:'回復 2，下一步也變成強拍',x:'喘口氣再敲。'}]},
druid:{n:'菇傘老德魯伊',s:'菇爺',hp:22,p:2,tag:'種菇',lv:3,line:'在某一步種菇，等對手自己踩爆',
 how:['菇種在「第幾步」，會留在那裡，每輪長大 1 級','對手在那一步翻出攻擊牌，就會踩爆，每級 2 傷害','想辦法讓菇留在對手會出攻擊牌的步數'],
 pn:'菇田',pt:'菇種在步數上，最大 4 級，每輪結束長 1 級。對手在那一步翻出攻擊牌就會踩爆，出牌的人受到每級 2 傷害，擋不住。',c:[
 {n:'孢子粉',k:'a',h:()=>[1],do:K=>K.plant(K.n),t:'打 1，在這一步種一朵菇',x:'第一輪就開始種。'},
 {n:'菇傘盾',k:'b',do:K=>K.plant(K.n),t:'格擋，並在這一步種一朵菇',x:'這裡常有攻擊牌，下一輪他會踩到。'},
 {n:'生長',k:'s',do:K=>{K.grow();K.heal(1)},t:'所有菇長大 1 級，自己回復 1',x:'菇多的時候用。'},
 {n:'木杖',k:'a',h:p=>[p+1],t:'傷害是力量 +1',x:'不靠菇的輸出。'},
 {n:'毒菇',k:'s',do:K=>{K.plant(K.n);K.plant(K.n+1);K.plant(K.n+2)},t:'在這一步和後面兩步，各種一朵菇',x:'一口氣鋪滿。'},
 {n:'大回復菇',k:'h',heal:(n,c)=>2+c.big,do:K=>K.eat(),t:'吃掉最大的菇，回復 2＋它的級數',x:'沒人踩的菇就自己吃。'},
 {n:'根鬚纏',k:'s',dim:2,do:K=>K.move(K.n+1),t:'對手這一步的傷害 -2，把最大的菇搬到下一步',x:'他不來踩，就搬去給他踩。'},
 {n:'菇爆',k:'a',pierce:1,h:(p,c)=>[1+c.big*2],do:K=>K.eat(),t:'打 1，擋不住，再引爆最大的菇，每級 2 傷害',x:'4 級的菇就是 9 傷害。'},
 {n:'古樹拳',k:'a',h:(p,c)=>[p+Math.min(4,c.mush)],t:'傷害是力量，場上每朵菇 +1，最多 +4',x:'菇田越滿越重。'},
 {n:'午睡',k:'h',heal:4,t:'回復 4',x:'睡醒菇就長大了。'}]},
chef:{n:'食堂廚師',s:'廚師',hp:22,p:2,tag:'做料理',lv:3,line:'收集食材，下一輪開場上菜',
 how:['我方翻攻擊牌得肉，其他牌得菜，搭檔的也算','選牌時點一道菜，下一輪一開始就上桌','牌序裡攻擊多，就做熱炒；其他牌多，就燉湯'],
 pn:'備料',pt:'肉和菜最多各 5。每輪開始上一道菜。熱炒（3 肉）：我方第一張攻擊 +3。燉湯（4 菜）：我方兩人各回復 2。麻辣鍋（3 肉 3 菜）：對方兩人各受 2，最少剩 1。',c:[
 {n:'炒鍋拍',k:'a',h:p=>[p],do:K=>K.food(1,0),t:'傷害等於力量，多得 1 肉',x:'邊打邊備料。'},
 {n:'試吃',k:'h',heal:2,do:K=>K.food(0,2),t:'回復 2，多得 2 菜',x:'味道剛好。'},
 {n:'辣椒粉',k:'a',pierce:1,h:()=>[3],t:'打 3，擋不住',x:'嗆得他睜不開眼。'},
 {n:'鍋蓋盾',k:'b',ok:K=>K.food(1,1),t:'格擋。擋下攻擊時，多得 1 肉 1 菜',x:'鍋蓋不只拿來蓋鍋。'},
 {n:'大火',k:'s',do:K=>{if(K.t.dish)K.serve(K.t.dish);else K.food(1,1)},t:'本輪上過的菜再上一次。沒上菜就得 1 肉 1 菜',x:'同一道菜吃兩次。'},
 {n:'上菜衝刺',k:'a',h:p=>[p],do:K=>K.healm(2),t:'傷害等於力量，搭檔回復 2',x:'撞開對手，順便上菜。'},
 {n:'補湯',k:'h',heal:1,do:K=>K.healm(3),t:'自己回復 1，搭檔回復 3',x:'熱湯最補。'},
 {n:'油煙',k:'s',dim:3,do:K=>K.food(1,0),t:'對手這一步的攻擊傷害 -3，得 1 肉',x:'讓他看不清楚。'},
 {n:'滿漢全席',k:'a',h:(p,c)=>[p+Math.min(5,c.food)],do:K=>{K.f.meat=K.f.veg=0;K.say('食材全部用完')},t:'傷害是力量＋食材總數，最多 +5，食材全部用完',x:'存滿一桌再出。'},
 {n:'收店',k:'h',heal:4,t:'回復 4',x:'今天辛苦了。'}]}};
const LV={goro:1,bell:2,dice:3,market:4,shadow:4};Object.entries(LV).forEach(([k,v])=>D[k].lv=v);
const IDS=Object.keys(D),LIMIT=16,BELL=6,TOLL=4,SHOP={reroll:1,remove:2,extra:4};
/* 基礎規則：二十位共用同一套基礎牌，血量力量照角色，專屬機制全關 */
const BASIC=[
 {n:'攻擊',k:'a',h:p=>[p],t:'攻擊：傷害等於力量',x:'最基礎的一拳。'},
 {n:'重擊',k:'a',h:p=>[p+2],t:'攻擊：傷害是力量 +2',x:'比攻擊重一點。'},
 {n:'格擋',k:'b',t:'格擋。對手同一步出攻擊就擋掉整張，羈絆 +1',x:'擋不住的牌照樣會中。'},
 {n:'回復',k:'h',heal:3,t:'回復 3',x:'補一點血。'},
 {n:'連打',k:'a',first:1,h:p=>[p,1],t:'打兩下：第一下是力量，第二下 1。格擋只擋得住第一下',x:'對手有擋也會中一下。'},
 {n:'破防',k:'a',pierce:1,h:()=>[3],t:'打 3，擋不住',x:'專門打愛格擋的對手。'},
 {n:'格擋反擊',k:'b',cnt:2,t:'格擋。擋下攻擊時反擊 2，羈絆 +1',x:'擋下來還打回去。'},
 {n:'力量提升',k:'s',do:K=>K.pow(1),t:'力量 +1，整場有效（最多比開場多 3）',x:'放前面，後面的攻擊都更痛。'},
 {n:'大回復',k:'h',heal:5,t:'回復 5',x:'血少時救命。'},
 {n:'終結',k:'a',h:p=>[p+4],t:'攻擊：傷害是力量 +4',x:'最重的一張基礎牌。'}];
const def=c=>c.basic?BASIC[c.i]:D[c.id].c[c.i],clone=o=>JSON.parse(JSON.stringify(o)),RISE=5,CAP=3,down=f=>f.hp<=0;
/* 不倒：格羅第一次歸零，立刻站起來 */
const rise=(f,x,L,w)=>{if(f.hp>0||f.id!=='goro'||f.undy)return;f.hp=RISE;f.undy=2;x.undyNow=1;L.push(`${w}不倒！站起來，血回到 ${RISE}`)};
function rnd(G){G.seed=(G.seed+0x6D2B79F5)|0;let t=Math.imul(G.seed^G.seed>>>15,1|G.seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function shuffle(a,G){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(G)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const fof=(t,id)=>t.f.find(f=>f.id===id);
function newMatch(A,B,seed,basic){const all=[...A,...B],G={round:1,seed:seed|0,uid:0,basic:basic?1:0,bell:BELL,has:!basic&&all.includes('bell'),sale:!basic&&all.includes('auction'),lot:null,dmg:[0,0],win:null,t:[]};
 G.t=[A,B].map(ids=>({f:ids.map(id=>({id,hp:D[id].hp,max:D[id].hp,p:D[id].p,undy:basic?2:0,paid:0,dice:[],coin:!basic&&id==='market'?2:0,fea:0,st:0,heat:0,jam:0,clue:0,combo:0,mile:0,road:[],stars:[0,0,0],nova:0,meat:0,veg:0,took:0})),
  deck:ids.map(id=>({id,i:0,u:++G.uid,...(basic?{basic:1}:{})})),pool:shuffle(ids.flatMap(id=>(basic?BASIC:D[id].c).slice(1).map((_,i)=>({id,i:i+1,u:++G.uid,...(basic?{basic:1}:{})}))),G),bond:0,extra:0,shop:0,last:null,ord:{},lits:!basic&&ids.includes('light')?[0]:[],mush:{},boost:0,add:null}));return G}
/* ── 選牌時的決定：每位最多一個，畫面和電腦都用這份清單 ── */
const LOT={sword:['名劍','得標方本輪每張攻擊 +1'],bomb:['禮炮','另一方兩人各受 3，最少剩 1'],charm:['護身符','得標方本輪第一次受到的傷害，整個擋掉'],seal:['封條','另一方第 1 步的牌失效']};
const ROAD={mt:['山路','力量 +1'],sea:['海路','每輪開始回復 2'],night:['夜路','每輪第一張攻擊擋不住']};
const DISH={fry:['熱炒','花 3 肉：我方第一張攻擊 +3'],soup:['燉湯','花 4 菜：我方兩人各回復 2'],hot:['麻辣鍋','花 3 肉 3 菜：對方兩人各受 2，最少剩 1']};
const KIND={a:'攻擊',b:'格擋',h:'回復',s:'特殊'},kindOf=c=>{const k=def(c).k;return k==='c'?'s':k};
const canCook=(f,d)=>d==='fry'?f.meat>=3:d==='soup'?f.veg>=4:f.meat>=3&&f.veg>=3;
function orders(G,s,deck){if(G.basic)return[];const t=G.t[s],o=[],dk=deck||t.deck;
 if(fof(t,'light'))o.push({key:'light',id:'light',name:'照亮',def:0,q:'要照亮哪一步？那一步我方不管誰被打，都由燈塔承受，傷害 -1。下面對手的牌照上一輪排，他加新牌後可能往後一步。',list:dk.map((c,n)=>[n,`第 ${n+1} 步`,`我方「${def(c).n}」${G.t[1-s].deck[n]?`，對手「${def(G.t[1-s].deck[n]).n}」`:'，對手的新牌或沒牌'}`])});
 if(fof(t,'detective'))o.push({key:'guess',id:'detective',name:'猜',def:'a',q:`對手這輪新放的牌，會是哪一種？猜對得 1 線索。${fof(G.t[1-s],'shadow')?'影戲的複製牌算特殊。':''}${fof(G.t[1-s],'wave')?'潮浪的牌照漲潮那種算。':''}`,list:Object.entries(KIND).map(([k,n])=>[k,n,`他還有 ${G.t[1-s].pool.filter(c=>kindOf(c)===k).length} 張沒出過`])});
 const tr=fof(t,'traveler');if(tr&&tr.road.length<3)o.push({key:'road',id:'traveler',name:'下一站',def:Object.keys(ROAD).find(k=>!tr.road.includes(k)),q:`下一站要走哪條路？再走 ${4-tr.mile} 里就到。能力整場有效。`,list:Object.entries(ROAD).filter(([k])=>!tr.road.includes(k)).map(([k,v])=>[k,...v])});
 const ch=fof(t,'chef');if(ch)o.push({key:'dish',id:'chef',name:'上菜',def:['fry','hot','soup'].find(d=>canCook(ch,d))||'fry',q:`下一輪一開始要上哪道菜？現在有 ${ch.meat} 肉 ${ch.veg} 菜。`,list:Object.entries(DISH).map(([k,v])=>[k,v[0],v[1]+(canCook(ch,k)?'':'（材料不夠）')])});
 if(G.lot)o.push({key:'bid',id:'auction',name:'出價',def:1,q:`拍賣「${LOT[G.lot][0]}」：${LOT[G.lot][1]}。要出幾血？`,list:[0,1,2,3].map(n=>[n,n?`${n} 血`:'不出',n?`得標才付，由${D[payer(t,dk).id].s}付${G.t[1-s].trap?'。對方設了陷阱，得標多付 3':''}`:'不付血'])});
 return o}
const payer=(t,dk)=>fof(t,'auction')||fof(t,(dk||t.deck)[0].id);
const ordOf=(G,s,key)=>{const o=orders(G,s).find(o=>o.key===key);if(!o)return null;const v=G.t[s].ord[key];return o.list.some(l=>l[0]===v)?v:o.def};
/* 抄牌：只抄基本效果，不付代價也不碰資源 */
const NC={cd:9,hp:99,die:0,n:0,heat:0,co:1,fea:0,feas:0,boost:0,mp:0,clue:0,stops:0,bid:0,stars:0,nova:0,beats:0,mush:0,big:0,food:0,took:0,marks:0};
function baseOf(c){if(!c||c.id==='shadow')return null;const d=def(c);
 if(d.k==='a')return{k:'a',h:d.base?()=>[d.base]:p=>d.h(p,NC),pierce:d.pierce,first:d.first,from:c};
 if(d.k==='b')return{k:'b',from:c};if(d.heal)return{k:'h',heal:typeof d.heal==='function'?d.heal(0,NC):d.heal,from:c};
 if(d.drain)return{k:'s',drain:d.drain,from:c};return null}
function copyInfo(t,foe,c,f){const d=def(c),m=t.f.find(y=>y!==f),src=d.only||c.src||'foe';return f.memo&&baseOf(f.memo)?f.memo:src==='foe'?foe.last:m.last}
function copyEff(c,from){const d=def(c),b=baseOf(from),big=d.big||0;if(!b)return{k:'a',h:p=>[p+(big?1:0)],miss:1};
 if(!big)return b;if(b.k==='a')return{...b,h:p=>{const a=b.h(p).slice();a[a.length-1]+=big;return a}};if(b.heal)return{...b,heal:b.heal+big};return b}
/* 骰子、金幣與各人的資源 */
const coin=(f,n)=>{const b=f.coin;f.coin=Math.max(-3,Math.min(6,b+n));return f.coin-b};
function roll(G,f,L,w){const n=G.sim?4:1+Math.floor(rnd(G)*6);if(f.dice.length<3){f.dice.push(n);L.push(`${w}擲出 ${n} 點，存起來`)}
 else{const m=Math.min(...f.dice);if(n>m){f.dice[f.dice.indexOf(m)]=n;L.push(`${w}擲出 ${n} 點，換掉 ${m} 點`)}else L.push(`${w}擲出 ${n} 點，存滿了，丟掉`)}return n}
function bump(f,n){if(!f.dice.length)return null;const m=Math.min(...f.dice),r=Math.min(6,m+n);f.dice[f.dice.indexOf(m)]=r;return[m,r]}
const biggest=t=>{let k=null;for(const n in t.mush)if(k===null||t.mush[n]>t.mush[k])k=n;return k};
const isUp=(G,t)=>(G.round%2===1)!==!!t.flip,litAt=(t,n)=>t.lits.includes(n)&&!!fof(t,'light'),beatAt=(t,n)=>!t.deck[0]?.basic&&!!fof(t,'drum')&&((n+1)%3===0||(t.beatx||[]).includes(n)),marksOn=t=>t.deck.filter(c=>c.poss).length;
const who=(s,f)=>`${s?'對方':'我方'}${D[f.id].s}`;
function startRound(G){G.t.forEach((t,s)=>{t.shop=0;t.shut=false;t.prevLast=t.last;t.lits=[];t.beatx=[];t.beats=0;t.flip=t.oc=t.more=t.saved=t.sure=t.won=t.bid=t.dish=t.fry=t.sword=t.charm=t.seal=0;t.sk=-1;t.prev=null;t.actor=null;
 t.f.forEach(f=>{f.paid=0;f.roar=f.boil=false;f.memo=null;f.combo=f.took=f.surge=0;f.dark=0})})}
/* 上菜 */
function serve(G,s,d,L){const t=G.t[s],o=G.t[1-s];L.push(`${s?'對方':'我方'}廚師上菜「${DISH[d][0]}」`);
 if(d==='fry')t.fry=(t.fry||0)+1;if(d==='soup')t.f.forEach(f=>{f.hp=Math.min(f.max,f.hp+2)});if(d==='hot')o.f.forEach(f=>{const v=Math.min(2,f.hp-1);if(v>0){f.hp-=v;G.dmg[s]+=v}})}
/* 每輪開場：猜牌 → 拍賣 → 上菜 → 海路 */
function opening(G,add){const L=[];if(G.basic)return L;
 G.t.forEach((t,s)=>{const me=s?'對方':'我方',f=fof(t,'light');if(f&&G.round>1)t.lits=[ordOf(G,s,'light')];else if(f)t.lits=[0];
  const de=fof(t,'detective');if(de&&add[1-s]){const g=ordOf(G,s,'guess'),k=kindOf(add[1-s]);if(g===k){de.clue=Math.min(3,de.clue+1);L.push(`${me}偵探猜「${KIND[g]}」，猜對了，線索 ${de.clue}`)}else L.push(`${me}偵探猜「${KIND[g]}」，其實是${KIND[k]}`)}});
 if(G.lot){const b=G.t.map((t,s)=>ordOf(G,s,'bid')),h=fof(G.t[0],'auction')?0:1,w=b[0]===b[1]?h:b[0]>b[1]?0:1,t=G.t[w],o=G.t[1-w],f=payer(t),c=Math.min(f.hp-1,b[w]+(o.trap?3:0)),N=LOT[G.lot][0];
  f.hp-=c;t.won=1;t.bid=b[w];o.trap=0;L.push(`拍賣「${N}」：我方出 ${b[0]}，對方出 ${b[1]}，${w?'對方':'我方'}得標${c?`，${D[f.id].s}付 ${c} 血`:''}`);
  if(G.lot==='sword')t.sword=1;if(G.lot==='charm')t.charm=1;if(G.lot==='seal')o.seal=1;if(G.lot==='bomb')o.f.forEach(f=>{const v=Math.min(3,f.hp-1);if(v>0){f.hp-=v;G.dmg[w]+=v}})}
 G.t.forEach((t,s)=>{const ch=fof(t,'chef');if(ch&&G.round>1){const d=ordOf(G,s,'dish');if(canCook(ch,d)){if(d==='fry')ch.meat-=3;else if(d==='soup')ch.veg-=4;else{ch.meat-=3;ch.veg-=3}t.dish=d;serve(G,s,d,L)}}
  const tr=fof(t,'traveler');if(tr){if(tr.road.includes('sea')&&tr.hp<tr.max){tr.hp=Math.min(tr.max,tr.hp+2);L.push(`${s?'對方':'我方'}旅人海路，回復 2`)}if(tr.road.includes('night'))tr.dark=1}});
 return L}
const ko=G=>{const a=G.t[0].f.some(down),b=G.t[1].f.some(down);if(a&&b){const h=G.t.map(t=>t.f.reduce((x,f)=>x+Math.max(0,f.hp),0));G.both=h;return h[0]===h[1]?'draw':h[0]>h[1]?0:1}return a?1:b?0:null};
/* 一步：翻牌 → 失效與取消 → 付代價 → 雙方傷害同時算 → 判倒下 → 其他效果 → 倒數與鐘響 → 再判倒下 */
function step(G,n){
 const L=[];
 const X=G.t.map((t,s)=>{const c=t.deck[n],foe=G.t[1-s];if(!c)return{s,t,foe,hurt:0,tolled:0,tg:[]};const f=fof(t,c.id),m=t.f.find(y=>y!==f),d=def(c),x={s,t,foe,c,d,f,m,n:0,hurt:0,got:0,tolled:0,calc:'',note:'',tg:[]};
  if(d.k==='c'){const from=copyInfo(t,foe,c,f);x.e=copyEff(c,from);f.memo=null;x.from=x.e.from||null;L.push(x.from?`${who(s,f)}「${d.n}」變成「${def(x.from).n}」`:`${who(s,f)}「${d.n}」沒得抄，打普通攻擊`)}
  else if(d.rep){const b=baseOf(m.last);x.as=m;x.e=b||{k:'a',h:p=>[p]};x.from=b?m.last:null;L.push(b?`${who(s,f)}喊${D[m.id].s}再打一次「${def(m.last).n}」`:`${who(s,f)}喊集合，${D[m.id].s}打一下普通攻擊`)}
  else x.e=d.lo&&!isUp(G,t)?{...d,...d.lo}:d;
  if(!G.basic&&f.id==='cat')f.combo=t.prev==='cat'?Math.min(5,f.combo+1):1;else{const k=fof(t,'cat');if(k)k.combo=0}
  t.prev=c.id;x.had=f.clue;x.beat=beatAt(t,n);if(x.beat)t.beats++;return x});
 X.forEach((x,i)=>{x.o=X[1-i];x.sure=!!(x.f&&x.f.roar&&x.e.k==='a');if(x.f&&x.t.sure&&x.f.id!=='guide'){x.safe=1;x.t.sure=0}});
 const cdNow=G.bell,off=(x,why,log)=>{x.off=true;x.note=why;L.push(log)};
 /* 失效：當機、看穿、封條、附身 */
 X.forEach(x=>{if(!x.c)return;const w=who(x.s,x.f),N=`「${x.d.n}」`;
  if(x.c.poss){delete x.c.poss;x.turned=1;x.tg.push('附身發作');if(x.e.k==='a'){x.self=1;L.push(`${w}${N}被附身，打向自己`)}else off(x,'被附身',`${w}${N}被附身，失效`)}
  if(x.f.jam){x.f.jam=0;x.f.heat=0;off(x,'當機',`${w}過熱當機，${N}打不出來，熱量歸零`)}
  else if(x.t.sk===n)off(x,'被看穿',`${w}${N}被看穿，失效`);else if(n===0&&x.t.seal)off(x,'封條',`${w}${N}被封條封住，失效`)});
 const cx=x=>{const{f,t,m}=x,g=x.tgt||x.f,b=biggest(t);return{cd:cdNow,hp:f.hp,die:x.die||0,n:x.n,open:f.st===1,heat:f.heat,lit:litAt(t,n),took:f.took,saved:t.saved,fea:g.fea,feas:x.foe.f.reduce((a,y)=>a+y.fea,0),boost:t.boost,mp:m?m.p:0,clue:f.clue,co:f.combo,
  mt:f.road.includes('mt'),sea:f.road.includes('sea'),night:f.road.includes('night'),stops:f.road.length,won:t.won&&f.id==='auction',bid:f.id==='auction'?t.bid||0:0,stars:f.stars[0]+f.stars[1]+f.stars[2],nova:f.nova,head:n===0,tail:n===t.deck.length-1,beat:x.beat,beats:t.beats,mush:Object.keys(t.mush).length,big:b===null?0:t.mush[b],food:f.meat+f.veg,turned:x.o.turned,marks:marksOn(x.foe)}};
 X.forEach(x=>{x.tgt=x.self?x.f:x.o.f||fof(x.foe,x.foe.actor)||x.foe.f[0]});
 const want=X.map(x=>!!(x.c&&!x.off&&x.o.c&&(x.e.cancel||(x.e.canc&&x.e.canc(cx(x))))));
 X.forEach((x,i)=>{if(!want[i])return;const o=x.o,w=who(x.s,x.f);if(o.off)return;if(o.sure||o.safe){L.push(`${who(o.s,o.f)}這張牌取消不了`);return}
  off(o,'被取消',`${w}取消了「${o.d.n}」${x.f.id==='shadow'?'，並記住它':''}`);if(x.f.id==='shadow')x.f.memo={id:o.c.id,i:o.c.i}});
 X.forEach(x=>{if(!x.c)return;const{f,d,c,s}=x,w=who(s,f);
  if(d.blood){if(f.boil)L.push(`${w}這張免扣血`);else{const h=Math.min(f.hp-1,d.blood);f.hp-=h;f.paid+=h;x.selfPay=h;L.push(h<d.blood?`${w}付血到剩 1`:`${w}付 ${h} 血，剩 ${f.hp}`)}}
  if(d.opt){const wt=c.pay===undefined?d.opt:c.pay;if(wt&&!(d.half&&f.hp*2>=f.max)){let k=Math.min(wt,Math.max(0,f.coin));if(d.all&&k<d.opt)k=0;if(k){f.coin-=k;L.push(`${w}花 ${k} 金，剩 ${f.coin}`)}else if(d.debt&&f.coin<=0&&coin(f,-1)){k=1;L.push(`${w}欠 1 金，現在 ${f.coin}`)}x.n=k}}
  if(c.die){x.die=c.die;delete c.die;L.push(`${w}用掉 ${x.die} 點骰子`)}});
 const dbl=(x,v)=>Math.min(v,4);
 X.forEach(x=>{if(!x.c||x.e.k!=='a')return;const{f,e,t}=x,c=cx(x),own=x.d.k!=='c'&&!x.d.rep;x.p=(x.as||f).p;x.hits=e.h(x.p,c).map(v=>Math.max(0,v));const last=x.hits.length-1,add=(v,lab)=>{if(v){x.hits[last]+=v;if(lab)x.tg.push(lab)}};
  if(x.sure)x.hits[0]+=2;
  if(!x.off){if(f.surge&&own){add(f.surge);f.surge=0}
   if(t.boost&&f.id!=='guide'){add(t.boost,`帶路 +${t.boost}`);t.boost=0}
   if(t.fry>0){t.fry--;add(3,'熱炒 +3')}if(t.sword)add(1,'名劍 +1');
   if(x.beat){add(dbl(x,x.hits.reduce((a,b)=>a+b,0)),'強拍加倍')}
   if(f.dark&&f.id==='traveler'){f.dark=0;x.dk=1}}
  x.pierce=!!(e.pierce||x.sure||x.safe||x.dk||x.self||(e.pi&&own&&e.pi(c))||(e.crack&&cdNow<=2))});
 X.forEach(x=>{x.guarding=!!(x.c&&x.e.k==='b'&&!x.off)});
 /* 所有傷害先算好，再一起扣 */
 const H=[];
 X.forEach(x=>{if(!x.hits)return;if(x.sure)x.f.roar=false;if(x.off)return;let h=x.hits;const w=who(x.s,x.f);
  if(!x.self&&x.o.guarding&&!x.pierce){x.o.blockOK=true;x.blocked=true;x.raw=h.reduce((a,b)=>a+b,0);h=x.e.first?h.slice(1):[];x.raw-=h.reduce((a,b)=>a+b,0);L.push(`${who(x.o.s,x.o.f)}擋下${h.length?'第一下':`了「${x.d.n}」`}`)}
  const sum=h.reduce((a,b)=>a+b,0);if(!sum)return;
  x.calc=h.length>1?h.join('＋')+'＝'+sum:x.die?`${x.die} 點骰 → ${sum}`:sum>x.p&&!x.e.pierce?`力 ${x.p}＋${sum-x.p}＝${sum}`:`${sum}`;x.land=1;H.push({x,s:x.self?x.s:1-x.s,g:x.tgt,v:sum,main:1})});
 H.slice().forEach(h=>{if(h.x.self)return;const o=h.x.o;if(o.c&&!o.off&&o.d.dim&&o.d.k!=='c'){const k=Math.min(h.v,o.d.dim);h.v-=k;o.tg.push(`傷害 -${k}`)}
  if(o.c&&!o.off&&o.d.rev){const k=Math.ceil(h.v/2);h.v-=k;o.tg.push(`打回 ${k}`);H.push({x:o,s:h.x.s,g:h.x.f,v:k,lab:'打回去'})}});
 X.forEach(x=>{if(!x.blockOK)return;const d=x.e,own=x.d.k!=='c';if(!own)return;const v=d.mirror?Math.min(d.mirror,x.o.raw):typeof d.cnt==='function'?d.cnt({t:x.t,b:x.beat}):d.cnt||0;if(v)H.push({x,s:1-x.s,g:x.o.f,v,lab:'反擊'})});
 /* 對手踩到菇 */
 X.forEach(x=>{const z=x.foe.mush[n];if(!z||!x.c||x.off||x.e.k!=='a')return;delete x.foe.mush[n];H.push({x:x.o,s:x.s,g:x.f,v:z*2,lab:`踩爆 ${z} 級菇，`,boom:1});x.tg.push(`踩到菇 -${z*2}`)});
 H.forEach(h=>{const t=G.t[h.s],V=X[h.s],lt=fof(t,'light');let v=h.v;
  if(v>0&&t.charm){t.charm=0;V.tg.push('護身符擋掉');L.push(`${h.s?'對方':'我方'}護身符擋掉 ${v} 傷害`);v=0}
  if(v>0&&litAt(t,n)){v=Math.max(0,v-1);if(h.g!==lt){V.tg.push('燈塔代擋');t.saved=1;L.push(`照亮的步，${who(h.s,lt)}替${D[h.g.id].s}承受，傷害 -1`);h.g=lt;if(h.main&&!h.x.self)h.x.tgt2=lt}else L.push(`照亮的步，傷害 -1`)}
  if(h.main){h.x.sum=v;if(v!==+h.x.calc.split(/[＝→]/).pop())h.x.calc+=` → ${v}`}
  if(!v)return;h.g.hp-=v;h.g.took+=v;V.hurt+=v;V.hurtId=h.g.id;G.dmg[1-h.s]+=v;if(h.lab==='反擊')V.tg.push(`被反擊 -${v}`);if(h.lab==='打回去')V.tg.push(`被打回 -${v}`);if(h.main){h.x.hit=1;h.x.tid=h.g.id}
  L.push(h.main?`${who(h.x.s,h.x.f)}打${who(h.s,h.g)}：${h.x.calc}，剩 ${Math.max(0,h.g.hp)}`:`${h.lab}${who(h.s,h.g)} -${v}，剩 ${Math.max(0,h.g.hp)}`);rise(h.g,V,L,who(h.s,h.g))});
 X.forEach(x=>{if(!x.c)return;const l={id:x.c.id,i:x.c.i};x.f.last=l;x.t.last=l;x.t.actor=x.f.id});
 let end=ko(G);
 if(end===null){
  X.forEach(x=>{if(!x.c)return;if(x.off){if(x.f.id==='cat')x.f.combo=0;return}const{f,e,d,s,t,m}=x,w=who(s,f),cp=d.k==='c'||d.rep;
   const heal=(g,v,lab)=>{if(x.beat)v+=dbl(x,v);const b=g.hp;g.hp=Math.min(g.max,g.hp+v);if(g===f){x.got+=g.hp-b;x.gotv=(x.gotv||0)+v}else x.tg.push(`${D[g.id].s} +${v}`);L.push(`${who(s,g)}回復 ${v}，${g.hp===g.max?'補滿到':'現在'} ${g.hp}`)};
   const K={G,n,f,t,m,foe:x.foe,o:x.o,g:x.tgt,b:x.beat,had:x.had,nm:c=>def(c).n,up:()=>isUp(G,t),say:z=>L.push(w+z),note:z=>{x.note=z},heal:v=>heal(f,v),healm:v=>heal(m,v),serve:d=>serve(G,s,d,L),
    mark:c=>{if(!c||c.poss||c.tmp||(c===x.o.c&&x.o.turned))return;c.poss=1;x.tg.push('附身');L.push(`${w}附身「${def(c).n}」`)},
    plume:(g,v)=>{if(!g)return;const b=g.fea;g.fea=Math.min(6,b+v+(t.more?1:0));x.tg.push(`插羽 +${g.fea-b}`);L.push(`${who(1-s,g)}身上插了 ${g.fea} 根羽毛`)},
    light:(...a)=>{t.lits.push(...a);x.tg.push('照亮');L.push(`${w}照亮第 ${a.map(v=>v+1).join('、')} 步`)},
    clue:v=>{f.clue=Math.max(0,Math.min(3,f.clue+v));if(v>0){x.tg.push(`線索 ${f.clue}`);L.push(`${w}線索 ${f.clue}`)}else L.push(`${w}花掉 ${-v} 線索`)},
    heat:v=>{f.heat+=v;if(f.heat>=4){if(t.oc)f.heat=3;else{f.heat=4;f.jam=1;x.tg.push('過熱！');L.push(`${w}過熱，下一張牌會當機`)}}f.heat=Math.max(0,f.heat)},
    go:v=>{x.go=(x.go||0)+v},pow:v=>{const b=f.p;f.p=Math.min(D[f.id].p+CAP,f.p+v);if(f.p>b){x.up=1;L.push(`${w}力量 +${f.p-b}，現在 ${f.p}`)}},
    star:()=>{const k=f.stars.indexOf(0);if(k>=0)f.stars[k]=1},beat:k=>{t.beatx.push(k);x.tg.push('下一步強拍')},
    plant:k=>{t.mush[k]=Math.min(4,(t.mush[k]||0)+1);if(!(x.planted||0))x.tg.push('種菇');x.planted=1;L.push(`${w}在第 ${k+1} 步種菇，${t.mush[k]} 級`)},
    grow:()=>{for(const k in t.mush)t.mush[k]=Math.min(4,t.mush[k]+1);x.note='菇長大了'},eat:()=>{const k=biggest(t);if(k!==null)delete t.mush[k]},
    move:k=>{const b=biggest(t);if(b===null||+b===k)return;const z=t.mush[b];delete t.mush[b];t.mush[k]=Math.max(z,t.mush[k]||0);x.tg.push('搬菇');L.push(`${w}把 ${z} 級菇搬到第 ${k+1} 步`)},
    food:(a,b)=>{f.meat=Math.min(5,f.meat+a);f.veg=Math.min(5,f.veg+b)}};
   if(x.guarding){if(x.blockOK){if(t.bond<3){t.bond++;L.push(`${s?'對方':'我方'}羈絆 +1（${t.bond}/3）`)}x.note='擋下';if(e.broll)x.got2=roll(G,f,L,w);if(e.crate&&coin(f,1))L.push(`${w}金幣 +1`);if(e.memo==='b'){const q=x.o.from||x.o.c;f.memo={id:q.id,i:q.i};L.push(`${w}記住「${def(q).n}」`)}
      if(!cp&&e.ok)e.ok(K);if(!G.basic&&f.id==='rin'&&!cp){if(!f.st)L.push(`${w}拔刀`);f.st=1;x.tg.push('拔刀')}}
    else{x.note='沒擋到';if(e.crate&&coin(f,-1))L.push(`${w}沒擋到，金幣 -1`)}}
   if(e.heal){let v=typeof e.heal==='function'?e.heal(x.n,cx(x)):e.heal;if(t.boost&&f.id!=='guide'){v+=t.boost;x.tg.push(`帶路 +${t.boost}`);t.boost=0}heal(x.as||f,v)}
   if(e.k==='h'&&f.fea){f.fea--;L.push(`${w}拔掉 1 根羽毛，剩 ${f.fea} 根`)}
   const dr=e.drain;if(dr){const g=x.tgt;if(g.p>1){g.p=Math.max(1,g.p-dr);x.o.weak=1;L.push(`${who(1-s,g)}力量 -${dr}，現在 ${g.p}`)}else L.push(`${who(1-s,g)}力量已經最低，不再扣`)}
   const ch=!G.basic&&fof(t,'chef');if(ch){if(e.k==='a')ch.meat=Math.min(5,ch.meat+1);else ch.veg=Math.min(5,ch.veg+1)}
   if(!G.basic&&f.id==='guide'){t.boost=Math.min(4,t.boost+1+(e.flag||0));x.tg.push(`帶路 ${t.boost}`)}
   if(cp)return;
   if(e.raise&&x.n){const b=f.p;f.p=Math.min(D[f.id].p+CAP,f.p+1);if(f.p>b){x.up=1;L.push(`${w}力量 +1，現在 ${f.p}`)}else L.push(`${w}力量已經到上限`)}
   if(e.roar){f.roar=true;x.note='咆哮';L.push(`${w}下一張攻擊 +2，擋不住`)}if(e.boil){f.boil=true;x.note='沸騰';L.push(`${w}之後的扣血牌免費`)}
   if(e.roll)x.got2=roll(G,f,L,w);
   if(e.forge||e.warm){const r=bump(f,e.forge||e.warm);if(r){x.note=`骰子 ${r[0]}→${r[1]}`;L.push(`${w}存骰 ${r[0]} 變 ${r[1]} 點`)}else if(e.forge)x.got2=roll(G,f,L,w)}
   if(x.got2)x.note=`擲出 ${x.got2} 點`;
   const g=(e.gain||0)+(e.hitGain&&x.hit?e.hitGain:0);if(g){const k=coin(f,g);x.gold=g;x.full=k<g?1:0;L.push(`${w}金幣 +${g}，${k<g?'錢袋滿了，還是':'現在'} ${f.coin}`)}
   if(e.shut)t.shut=true;if(e.memo==='l'&&x.foe.prevLast){f.memo=x.foe.prevLast;L.push(`${w}記住「${def(f.memo).n}」`)}
   /* 新角色 */
   if(e.boom&&x.hits&&!x.blocked){const k=Math.min(e.boom,x.tgt.fea);if(k){x.tgt.fea-=k;x.tg.push(`引爆 ${k} 羽`);L.push(`${w}引爆 ${k} 根羽毛`)}}
   if(e.hit&&x.hit)e.hit(K);if(e.do)e.do(K);
   if(!G.basic&&f.id==='rin'&&e.k==='a'&&f.st&&!e.keep){f.st=0;x.tg.push('收刀');L.push(`${w}收刀`)}
   if(e.vent){f.heat=0;f.jam=0}else if(e.ht)K.heat(e.ht);
   if(!G.basic&&f.id==='cat'){if(x.blocked&&!e.keep){f.combo=0;x.tg.push('連擊斷了')}else if(e.over)f.combo=0;else if(f.combo>1)x.tg.push(`連擊 ${f.combo}`)}
   if(!G.basic&&f.id==='traveler'&&f.road.length<3){f.mile+=1+(e.go||0)+(x.go||0);if(f.mile>=4){const r=ordOf(G,s,'road');f.mile-=4;f.road.push(r);if(r==='mt')K.pow(1);x.note=`到站！${ROAD[r][0]}`;L.push(`${w}到站，得到${ROAD[r][0]}：${ROAD[r][1]}`);if(f.road.length>2)f.mile=0}}
   if(!G.basic&&f.id==='star'){f.stars[n===0?0:n===t.deck.length-1?2:1]=1;const k=f.stars[0]+f.stars[1]+f.stars[2];if(k===3){f.stars=[0,0,0];f.nova++;x.burst=1;x.tg.push('連星！')}else x.tg.push(`星 ${k}/3`)}});
  X.forEach(x=>{if(!x.burst)return;const g=x.o.f||x.tgt,V=x.o,v=4;g.hp-=v;g.took+=v;V.hurt+=v;V.hurtId=g.id;V.tg.push(`連星 -${v}`);G.dmg[x.s]+=v;L.push(`連星！${who(1-x.s,g)} -${v}，剩 ${Math.max(0,g.hp)}`);rise(g,V,L,who(1-x.s,g))});
  if(G.has){const b0=G.bell;let set=0;
   X.forEach(x=>{if(!x.c||x.off||x.d.k==='c'||x.d.rep)return;if(x.e.cd)G.bell=Math.max(1,Math.min(BELL,G.bell+x.e.cd));if(x.e.bcd&&x.blockOK)G.bell=Math.min(BELL,G.bell+x.e.bcd);if(x.e.set)set=x.e.set});
   if(set)G.bell=set;if(G.bell!==b0)L.push(`倒數 ${b0} 變 ${G.bell}`);G.bell--;
   if(G.bell<=0){G.rang=true;const hurt=[];X.forEach(x=>x.t.f.forEach(f=>{const own=x.f===f,e=x.off||!x.c?{}:x.e;
     if(e.wall||(own&&(e.k==='b'||e.safe))||(e.guard&&!own))return;f.hp-=TOLL;f.took+=TOLL;x.tolled++;hurt.push(who(x.s,f));
     rise(f,x,L,who(x.s,f))}));
    L.push(hurt.length?`鐘響！${hurt.join('、')}各受 ${TOLL}`:'鐘響！大家都沒事');G.bell=BELL}}
  end=ko(G)}
 return{X,L,end}}
/* 整輪跑完，回傳每一步給畫面用的資料 */
const view=G=>({bell:G.bell,t:G.t.map((t,s)=>({bond:t.bond,boost:t.boost,mush:{...t.mush},lits:t.lits.slice(),marks:marksOn(G.t[1-s]),up:isUp(G,t),won:t.won,bid:t.bid,dish:t.dish,f:t.f.map(f=>({...f,hp:Math.max(0,f.hp),dice:f.dice.slice(),road:f.road.slice(),stars:f.stars.slice(),last:null})),last:t.last}))});
function run(G){const add=G.t.map(t=>G.sim?null:t.add);G.t.forEach(t=>t.add=null);startRound(G);const S=[],len=Math.max(G.t[0].deck.length,G.t[1].deck.length);let end=null;const open=opening(G,add);G.lot=null;
 const face=x=>{const b={hurt:x.hurt||0,hurtId:x.hurtId,tolled:x.tolled||0,undy:x.undyNow||0,note:x.note||'',tg:x.tg,got:0};return x.c?{...b,c:{id:x.c.id,i:x.c.i,u:x.c.u,...(x.c.tmp?{tmp:1}:{})},aim:x.hits&&!x.off?(x.tgt2||x.tgt).id:null,from:x.from&&{id:x.from.id,i:x.from.i},rep:x.d.rep?1:0,got:x.gotv||0,top:x.gotv&&x.got<x.gotv?1:0,full:x.full||0,tid:x.land?x.tid||null:null,self:x.self?1:0,calc:x.calc,blocked:x.blocked,off:x.off,pay:x.selfPay||0,gold:x.gold||0,up:x.up||0,weak:x.weak||0}:{...b,c:null}};
 for(let n=0;n<len;n++){G.rang=false;const b4=G.t.map(t=>t.f.map(f=>f.took)),r=step(G,n);end=r.end;if(!G.sim)S.push({lost:G.t.map((t,s)=>t.f.map((f,k)=>f.took-b4[s][k])),x:r.X.map(face),L:r.L,rang:G.rang,...view(G)});else if(G.rang)S.push({n,safe:r.X.map(x=>x.tolled)});if(end!==null)break}
 if(!G.sim){if(open.length)S[0].open=open;
  /* 市集多打的那張，打完收回牌庫；被揭穿的牌永久拿掉 */
  G.t.forEach(t=>{t.deck.filter(c=>c.tmp).forEach(c=>{delete c.tmp;delete c.poss;if(!c.dead)t.pool.push(c)});(t.gone=t.gone||[]).push(...t.deck.filter(c=>c.dead).map(c=>({id:c.id,i:c.i})));t.deck=t.deck.filter(c=>!t.pool.includes(c)&&!c.dead)})}
 /* 輪末：羽毛掉 1 根、菇長 1 級、下一輪的拍賣品 */
 G.t.forEach((t,s)=>{for(const k in t.mush)t.mush[k]=Math.min(4,t.mush[k]+1)});
 if(G.sale&&!G.sim)G.lot=Object.keys(LOT)[Math.floor(rnd(G)*4)];
 if(end===null&&G.round>=LIMIT&&!G.sim){G.time=true;end=G.dmg[0]===G.dmg[1]?'draw':G.dmg[0]>G.dmg[1]?0:1}
 G.win=end;return S}
const draw=t=>t.pool.splice(0,3);
/* 骰子自動塞（電腦用） */
function autoDice(t){const f=fof(t,'dice');if(!f)return;f.dice.sort((a,b)=>b-a);const v=(c,n)=>{const d=def(c);if(d.slot===6&&n!==6)return -1;const g=k=>d.h(f.p,{...NC,die:k})[0];return g(n)-g(0)+(d.pierce?.6:0)};
 for(const n of f.dice.slice()){const b=t.deck.filter(c=>def(c).slot&&!c.die).map(c=>[v(c,n),c]).sort((a,b)=>b[0]-a[0])[0];if(b&&b[0]>0){b[1].die=n;f.dice.splice(f.dice.indexOf(n),1)}}}
const shopWhy=t=>{const f=fof(t,'market');return t.deck[0]?.basic?'基礎規則沒有商店':!f?'none':t.shut?'砸攤了，這輪關門':f.coin<0?'欠錢中，不能買':t.shop?'這輪買過了':''};
function buy(t,k){if(shopWhy(t))return false;const f=fof(t,'market');if(f.coin<SHOP[k])return false;f.coin-=SHOP[k];t.shop=1;if(k==='extra')t.extra++;return true}
function swap(t,i){if(t.bond<3||i<0||i>=t.deck.length-1)return false;[t.deck[i],t.deck[i+1]]=[t.deck[i+1],t.deck[i]];t.bond=0;return true}
/* 電腦：只看對手已公開的牌序，試跑下一輪挑最好的 */
function score(G,s){const g=clone(G);g.sim=1;g.round=G.round+1;autoDice(g.t[s]);run(g);const v=f=>Math.max(0,f.hp)+f.p*1.2+f.dice.reduce((a,b)=>a+b*.35,0)+(f.id==='market'?f.coin*.5:0)+f.st*1.2+(f.jam?-2:f.heat*.3)+f.clue*.8+f.road.length*1.5+f.mile*.35+(f.stars[0]+f.stars[1]+f.stars[2])*.9+f.nova*.5+(f.meat+f.veg)*.2-f.fea*1.3;
 const w=t=>t.f.reduce((a,f)=>a+v(f),0)+Object.values(t.mush).reduce((a,b)=>a+b*.6,0)+t.boost*.3-marksOn(t)*1.6-t.deck.filter(c=>c.dead).length*3+(t.trap?.8:0);
 return w(g.t[s])-w(g.t[1-s])+(g.win===s?100:g.win===1-s?-100:0)}
function plan(G,s){const g=clone(G),t=g.t[s],log=[];g.seed=(g.seed^0x5bd1e995)|0;let dr=draw(t);
 const best=()=>{let b=null;dr.forEach((c,ci)=>[0,1].forEach(pos=>{t.deck.splice(pos?t.deck.length:0,0,c);const v=score(g,s)+rnd(g)*.8;t.deck.splice(pos?t.deck.length-1:0,1);if(!b||v>b.v)b={v,ci,pos}}));return b};
 const put=b=>{const[c]=dr.splice(b.ci,1);t.deck.splice(b.pos?t.deck.length:0,0,c);return c};
 const m=fof(t,'market');if(m&&!shopWhy(t)&&m.coin>=SHOP.extra&&dr.length>2){const b=best();buy(t,'extra');dr[b.ci].tmp=1;put(b);log.push('對方市集花 4 金，這一輪多打一張')}
 if(dr.length){const c=put(best());t.add={id:c.id,i:c.i}}
 if(t.bond>=3){let v0=score(g,s)+1,bi=-1;for(let i=0;i<t.deck.length-1;i++){t.bond=3;swap(t,i);const v=score(g,s);[t.deck[i],t.deck[i+1]]=[t.deck[i+1],t.deck[i]];t.bond=3;if(v>v0){v0=v;bi=i}}if(bi>=0){swap(t,bi);log.push('對方用羈絆把兩張牌換了位置')}}
 /* 角色的決定：猜牌照對手剩牌的比例猜，其他試跑 */
 orders(g,s).forEach(o=>{if(o.key==='guess'){const P=g.t[1-s].pool;t.ord.guess=P.length?kindOf(P[Math.floor(rnd(g)*P.length)]):'a';return}
  let b=null;o.list.forEach(([v])=>{t.ord[o.key]=v;const q=score(g,s)+rnd(g)*(o.key==='bid'?3:.6);if(!b||q>b.q)b={q,v}});t.ord[o.key]=b.v});
 let cur=score(g,s);t.deck.forEach(c=>{const d=def(c),key=d.src?'src':d.opt?'pay':null;if(!key)return;const o=d.src?['foe','mate']:d.all?[0,d.opt]:[...Array(d.opt+1).keys()];let bv=c[key];o.forEach(z=>{if(z===c[key])return;const old=c[key];c[key]=z;const v=score(g,s);if(v>cur+.05){cur=v;bv=z}else if(old===undefined)delete c[key];else c[key]=old});if(bv!==undefined)c[key]=bv});
 autoDice(t);t.pool.push(...dr);return{t,log}}
return{BASIC,LOT,ROAD,DISH,KIND,kindOf,orders,ordOf,isUp,marksOn,canCook,NC,D,IDS,LIMIT,BELL,TOLL,RISE,SHOP,def,clone,rnd,shuffle,newMatch,fof,baseOf,copyInfo,copyEff,run,draw,shopWhy,buy,swap,plan,view}});
