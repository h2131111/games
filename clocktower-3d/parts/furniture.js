/* ================================================================
   ===== FURNITURE PARTS BEGIN（家具小物密度零件，獨立片段）=====
   鐘樓公館 p03-3d：對概念圖（p03-interiors 左上）補齊密度。
   整合點（詳見同目錄 furniture.md）：
     1) 整段貼在 index.html 的 solids 陣列結束之後、
        「弧形樓梯座標」註解之前（約第 1148 行）。
        本段會自己 solids.push(...)，整合者不用再補碰撞。
     2) animate() 內 candleLights.forEach(...) 那行之後加一行：
          furnTickers.forEach(f=>f(t,dt));
        不加也不會壞（烏鴉頭/吊燈籠/渾天儀環變靜止），加了才有活氣。
   依賴既有全域：THREE, scene, M, MAT, ctex, brush, R, inst,
     flameSprite, glowPool, candleCluster（本段不用，見下）, stair。
   白點防線（不可回來）：
     - 不新增任何 Points / 塵埃 / 小型高亮 sprite。
     - 燈籠玻璃 emissiveIntensity ≤ .92、顏色琥珀不偏白；
       光暈一律大而柔（scale ≥ .9、opacity ≤ .16）。
     - 不新增 PointLight（光源預算已滿），只用 glowPool 假光池。
     - 金屬小件（書脊金線/流蘇/鏈環）castShadow=false 且顏色壓暗，
       不靠 bloom 閃爍；bloom 門檻 .88 不要為了本段調低。
   位置原則：避開紅毯走道（軸線 (-3.16,.65)→(.26,5.45)）、
     弧形樓梯投影（圓心 (-4.95,-.55) r≤2.9）與其左側、
     中央桌椅區 (1.0..4.2, -.15..1.55)、出生點 (6.2,5.3)。
     落地物全貼牆/貼既有家具，地毯類平貼可踩。
   ================================================================ */

/* ---------- 種子亂數（佈置固定，截圖可重現） ---------- */
let furnSeed=20270102;
const furnRnd=()=>{furnSeed=(furnSeed*1664525+1013904223)>>>0;return furnSeed/4294967296;};
const fR=(a,b)=>a+furnRnd()*(b-a);
const furnTickers=[];
window.__furnTickers=furnTickers;

/* ---------- 共用幾何/材質（省記憶體，不省細節） ---------- */
const furnGeoBox=new THREE.BoxGeometry(1,1,1);
const furnGeoCyl=new THREE.CylinderGeometry(1,1,1,16);
const furnGeoSph=new THREE.SphereGeometry(1,18,14);
const furnGeoCone=new THREE.ConeGeometry(1,1,14);
function fMesh(p,geo,mat,x,y,z,sx,sy,sz,o={}){
 const m=new THREE.Mesh(geo,mat);
 m.position.set(x,y,z);m.scale.set(sx,sy,sz);
 m.rotation.set(o.rx||0,o.ry||0,o.rz||0);
 m.castShadow=o.shadow!==false;m.receiveShadow=true;p.add(m);return m;}
const fBox=(p,w,h,d,mat,x,y,z,o)=>fMesh(p,furnGeoBox,mat,x,y,z,w,h,d,o);
const fCyl=(p,r,h,mat,x,y,z,o)=>fMesh(p,furnGeoCyl,mat,x,y,z,r,h,r,o);
const fSph=(p,rx,ry,rz,mat,x,y,z,o)=>fMesh(p,furnGeoSph,mat,x,y,z,rx,ry,rz,o);
const fCone=(p,r,h,mat,x,y,z,o)=>fMesh(p,furnGeoCone,mat,x,y,z,r,h,r,o);
function fTorus(p,rad,tube,mat,x,y,z,o={}){
 const m=new THREE.Mesh(new THREE.TorusGeometry(rad,tube,10,40),mat);
 m.position.set(x,y,z);m.rotation.set(o.rx||0,o.ry||0,o.rz||0);
 if(o.sx||o.sy)m.scale.set(o.sx||1,o.sy||1,1);
 m.castShadow=o.shadow!==false;m.receiveShadow=true;p.add(m);return m;}
function fLathe(p,pts,mat,x,y,z,o={}){
 const m=new THREE.Mesh(new THREE.LatheGeometry(
  pts.map(q=>new THREE.Vector2(q[0],q[1])),o.seg||22),mat);
 m.position.set(x,y,z);m.rotation.set(o.rx||0,o.ry||0,o.rz||0);
 if(o.sx||o.sz)m.scale.set(o.sx||1,1,o.sz||1);
 m.castShadow=o.shadow!==false;m.receiveShadow=true;p.add(m);return m;}
function fGroup(p,x,y,z,ry=0,s=1){
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;
 g.scale.setScalar(s);p.add(g);return g;}

const furnPaper=new THREE.MeshStandardMaterial({color:0xd9c9a3,roughness:.95});
const furnStone=new THREE.MeshStandardMaterial({color:0xa99a82,roughness:.62,envMapIntensity:.5});
const furnStoneDark=new THREE.MeshStandardMaterial({color:0x6e675c,roughness:.8,envMapIntensity:.35});
const furnFeather=new THREE.MeshPhysicalMaterial({color:0x161a26,roughness:.48,metalness:.18,
 sheen:1,sheenRoughness:.45,sheenColor:new THREE.Color(0x3d4a8a),envMapIntensity:.8});
const furnFeather2=new THREE.MeshPhysicalMaterial({color:0x1d2233,roughness:.42,metalness:.2,
 sheen:1,sheenRoughness:.4,sheenColor:new THREE.Color(0x5a3d7a),envMapIntensity:.85});
const furnGlassAmber=new THREE.MeshStandardMaterial({color:0xd98f3a,emissive:0xb96a1e,
 emissiveIntensity:.9,transparent:true,opacity:.84,roughness:.32});
const furnBookCols=[0x5d1119,0x173a2c,0x1b2947,0x503618,0x371a3d,0x6b5426,0x2a3d45,0x6e2a1f]
 .map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.88}));
const furnVelvet=(color)=>new THREE.MeshPhysicalMaterial({map:M.red.map,normalMap:M.red.normalMap,
 color,roughness:.96,sheen:1,sheenRoughness:.5,
 sheenColor:new THREE.Color(0x8a3a2e),side:THREE.DoubleSide,envMapIntensity:.3});

/* ---------- 書：封面+書頁+書脊金線+書名牌 ---------- */
function furnBook(p,x,y,z,ry,w,t,d){
 const g=fGroup(p,x,y,z,ry);
 const cover=furnBookCols[(furnRnd()*furnBookCols.length)|0];
 fBox(g,w,t,d,cover,0,t/2,0);
 fBox(g,w*.93,t*.7,d*.92,furnPaper,w*.035,t/2,0,{shadow:false});
 fBox(g,w*.05,.007,d*.94,M.brassOld,-w*.4,t+.003,0,{shadow:false});
 fBox(g,w*.05,.007,d*.94,M.brassOld,-w*.3,t+.003,0,{shadow:false});
 fBox(g,w*.34,.006,d*.4,M.brassOld,w*.08,t+.003,0,{shadow:false});
 return g;}
function furnBookStack(x,y,z,n,ry=0,p=scene){
 let cy=y;
 for(let i=0;i<n;i++){
  const w=fR(.3,.46),t=fR(.05,.09),d=fR(.22,.32);
  furnBook(p,x+fR(-.02,.02),cy,z+fR(-.02,.02),ry+fR(-.18,.18),w,t,d);
  cy+=t+.004;}
 return cy;}
/* 攤開的書（羊皮紙頁面：手寫行+首字+星圖圈） */
const furnPageTex=ctex(256,192,(g,w,h)=>{
 g.fillStyle='#e2d2ac';g.fillRect(0,0,w,h);
 brush(g,w,h,180,['#c9b586','#efe2c0','#b39a68'],.12,50);
 g.strokeStyle='rgba(90,64,32,.75)';g.lineWidth=2;
 for(let y=34;y<h-24;y+=13){g.beginPath();
  g.moveTo(26,y);g.bezierCurveTo(80,y+R(-2,2),150,y+R(-2,2),w-28-R(0,40),y);g.stroke();}
 g.fillStyle='#7c1622';g.font='bold 34px Georgia';g.fillText('A',22,44);
 g.strokeStyle='rgba(60,44,90,.8)';g.beginPath();g.arc(196,58,26,0,7);g.stroke();
 g.beginPath();g.arc(196,58,15,0,7);g.stroke();
 g.fillStyle='#8a6a2a';[[196,58],[182,44],[210,72],[188,76]].forEach(([x,y])=>{
  g.beginPath();g.arc(x,y,2.6,0,7);g.fill();});});
furnPageTex.wrapS=furnPageTex.wrapT=THREE.ClampToEdgeWrapping;
function furnOpenBook(p,x,y,z,ry,s=1){
 const g=fGroup(p,x,y,z,ry,s);
 const cover=furnBookCols[(furnRnd()*furnBookCols.length)|0];
 [-1,1].forEach(sd=>{
  fBox(g,.27,.022,.38,cover,sd*.135,.012,0,{rz:-sd*.09});
  const page=new THREE.Mesh(new THREE.PlaneGeometry(.25,.36),
   new THREE.MeshStandardMaterial({map:furnPageTex,roughness:.95}));
  page.rotation.set(-Math.PI/2,0,0);page.rotation.z=sd>0?0:Math.PI;
  const holder=fGroup(g,sd*.128,.032,0);holder.rotation.z=-sd*.09;
  page.receiveShadow=true;holder.add(page);});
 fCyl(g,.02,.38,cover,0,.018,0,{rx:Math.PI/2});
 return g;}
/* 卷軸（羊皮紙+紅緞帶+蠟封） */
function furnScroll(p,x,y,z,ry,rz=0,len=.55){
 const g=fGroup(p,x,y,z,ry);g.rotation.z=rz;
 fCyl(g,.034,len,furnPaper,0,0,0,{rz:Math.PI/2});
 [-1,1].forEach(sd=>fTorus(g,.034,.009,M.brassOld,sd*len/2,0,0,{ry:Math.PI/2,shadow:false}));
 fTorus(g,.037,.012,M.red,0,0,0,{ry:Math.PI/2,shadow:false});
 fSph(g,.028,.012,.028,new THREE.MeshStandardMaterial({color:0x7c1622,roughness:.4}),
  0,-.04,0,{shadow:false});
 return g;}

/* ---------- 烏鴉（細版：羽片實例化+虹彩絨光+頭部活氣） ---------- */
function furnRaven(x,y,z,ry,s=1){
 const g=fGroup(scene,x,y,z,ry,s);
 const ph=fR(0,9);
 [-1,1].forEach(sd=>{ // 腿+爪
  fCyl(g,.011,.17,M.iron,sd*.055,.085,.03,{shadow:false});
  [-.5,0,.5].forEach(a=>fCyl(g,.007,.1,M.iron,
   sd*.055+Math.sin(a)*.035,.018,.075+Math.cos(a)*.03,
   {rx:1.35,ry:a,shadow:false}));
  fCyl(g,.007,.07,M.iron,sd*.055,.018,-.005,{rx:-1.35,shadow:false});});
 const body=fSph(g,.155,.19,.27,furnFeather,0,.31,-.01,{rx:-.42});
 fSph(g,.13,.155,.165,furnFeather2,0,.34,.1,{rx:-.35}); // 胸羽
 for(let i=0;i<3;i++) // 喉部鬃羽
  fMesh(g,furnGeoCone,furnFeather2,0,.4-i*.045,.2-i*.02,.03,.13,.012,{rx:2.6});
 const feathers=[];
 [-1,1].forEach(sd=>{ // 翼羽：肩覆羽+6 片飛羽
  fSph(g,.05,.13,.2,furnFeather2,sd*.135,.36,-.03,{rx:-.35,rz:sd*.18});
  for(let i=0;i<6;i++)feathers.push({
   p:new THREE.Vector3(sd*(.145+i*.006),.4-i*.03,-.05-i*.038),
   r:[-1.95,0,sd*(.1+i*.045)],s:[.042,.34-i*.012,.014]});});
 for(let i=0;i<5;i++)feathers.push({ // 尾羽扇
  p:new THREE.Vector3((i-2)*.035,.19,-.3),
  r:[-2.3,(i-2)*.16,0],s:[.046,.4,.014]});
 inst(furnGeoCone,furnFeather,feathers,g).castShadow=false;
 const headG=fGroup(g,0,.47,.13); // 頭（可轉動）
 fSph(headG,.1,.105,.115,furnFeather,0,.06,.03);
 fSph(headG,.085,.06,.09,furnFeather2,0,.13,-.01); // 冠羽
 fMesh(headG,furnGeoCone,M.iron,0,.035,.21,.042,.23,.03,{rx:Math.PI/2+.16}); // 上喙
 fMesh(headG,furnGeoCone,M.iron,0,.005,.185,.032,.17,.02,{rx:Math.PI/2+.1}); // 下喙
 [-1,1].forEach(sd=>{
  fSph(headG,.017,.017,.017,new THREE.MeshStandardMaterial({color:0xc98a2a,
   emissive:0x4a2c08,emissiveIntensity:.5,roughness:.3}),
   sd*.064,.09,.1,{shadow:false});
  fBox(headG,.05,.014,.07,furnFeather2,sd*.06,.125,.09,{rz:sd*.3,shadow:false});});
 furnTickers.push((t)=>{
  headG.rotation.y=Math.sin(t*.65+ph)*.5+Math.sin(t*1.7+ph*2)*.12;
  headG.rotation.x=Math.max(0,Math.sin(t*.41+ph))*.22-.05;
  body.position.y=.31+Math.sin(t*2.1+ph)*.004;});
 return g;}

/* ---------- 燈籠：桌/地版 + 吊版（琥珀玻璃，不加點光） ---------- */
function furnLanternBody(g,s=1){
 const b=fGroup(g,0,0,0,0,s);
 fLathe(b,[[.001,0],[.15,0],[.17,.035],[.13,.07],[.1,.09]],M.brassOld,0,0,0,{seg:8});
 fCyl(b,.032,.2,M.cream,0,.19,0); // 內蠟
 fCyl(b,.125,.4,furnGlassAmber,0,.31,0,{shadow:false});
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
  fBox(b,.02,.46,.02,M.brassOld,Math.cos(a)*.14,.31,Math.sin(a)*.14,{ry:-a});}
 fTorus(b,.145,.018,M.brassOld,0,.1,0,{rx:Math.PI/2});
 fTorus(b,.145,.018,M.brassOld,0,.52,0,{rx:Math.PI/2});
 fCone(b,.21,.19,M.brassOld,0,.62,0);
 fSph(b,.035,.045,.035,M.brass,0,.75,0,{shadow:false});
 fTorus(b,.085,.016,M.brass,0,.83,0,{shadow:false});
 flameSprite(b,0,.36,0,.9);
 return b;}
function furnLantern(x,y,z,s=1){
 const g=fGroup(scene,x,y,z,fR(0,3),s);
 furnLanternBody(g,1);
 if(y<.12)glowPool(scene,x,.045,z,1.7*s,0xff9a3d,.16,true);
 else{const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:poolTex,color:0xff9a3d,
   transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false}));
  gl.position.set(x,y+.34*s,z);gl.scale.set(1.05*s,1.05*s,1);scene.add(gl);}
 return g;}
function furnHangingLantern(x,z,drop,s=1){
 const pivot=fGroup(scene,x,6.38,z); // 吊點在天花
 const links=[],n=Math.max(3,Math.floor((drop-.85*s)/.11));
 for(let i=0;i<n;i++)links.push({p:new THREE.Vector3(0,-.06-i*.11,0),
  r:[0,i%2?Math.PI/2:0,0],s:[1,1.35,1]});
 inst(new THREE.TorusGeometry(.038,.011,6,14),M.iron,links,pivot).castShadow=false;
 fCyl(pivot,.09,.05,M.brassOld,0,-.02,0); // 天花座
 const body=fGroup(pivot,0,-drop,0);
 furnLanternBody(body,s);
 const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:poolTex,color:0xff9a3d,
  transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false}));
 gl.position.y=.34*s;gl.scale.set(1.5*s,1.5*s,1);body.add(gl);
 const ph=fR(0,9);
 furnTickers.push((t)=>{
  pivot.rotation.z=Math.sin(t*.55+ph)*.032;
  pivot.rotation.x=Math.cos(t*.44+ph)*.024;});
 return pivot;}

/* ---------- 燭簇（細版：熔蠟滴+銅盤，不加點光） ---------- */
function furnCandleCluster(x,y,z,n=6,spread=.2){
 for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2+fR(-.3,.3),rr=i===0?0:spread*fR(.55,1);
  const px=x+Math.cos(a)*rr,pz=z+Math.sin(a)*rr,hh=fR(.15,.5),cr=fR(.027,.044);
  fCyl(scene,cr+.035,.02,M.brassOld,px,y+.01,pz,{shadow:false});
  fCyl(scene,cr,hh,M.cream,px,y+hh/2+.02,pz);
  fSph(scene,cr*.95,.018,cr*.95,M.cream,px,y+hh+.02,pz,{shadow:false}); // 熔頂
  for(let d=0;d<2;d++){const da=fR(0,6.3),dl=fR(.05,.16); // 蠟滴
   fCyl(scene,.008,dl,M.cream,px+Math.cos(da)*cr,y+hh-dl/2,pz+Math.sin(da)*cr,{shadow:false});}
  flameSprite(scene,px,y+hh+.13,pz,fR(.8,1.05));}
 glowPool(scene,x,y+.025,z,spread*5.2,0xff8c2e,.15,true);}
/* 五臂落地燭台 */
function furnCandelabrum(x,z,ry=0){
 const g=fGroup(scene,x,0,z,ry);
 fLathe(g,[[.001,0],[.26,0],[.28,.05],[.12,.12],[.05,.2]],M.brassOld,0,0,0);
 fCyl(g,.032,1.28,M.brass,0,.82,0);
 fSph(g,.07,.09,.07,M.brass,0,.62,0);
 fTorus(g,.075,.02,M.brassOld,0,1.12,0,{rx:Math.PI/2});
 [[0,1.62],[-.3,1.44],[.3,1.44],[-.52,1.26],[.52,1.26]].forEach(([ox,oy])=>{
  if(ox){const arm=fCyl(g,.02,.62,M.brass,ox/2,oy-.17,0);
   arm.rotation.z=(ox>0?-1:1)*1.12;}
  fLathe(g,[[.001,0],[.06,0],[.065,.03],[.035,.06]],M.brass,ox,oy,0,{seg:12});
  const hh=fR(.2,.3);
  fCyl(g,.03,hh,M.cream,ox,oy+.06+hh/2,0);
  const wp=new THREE.Vector3(ox,oy+.06+hh+.11,0);
  g.updateMatrixWorld();wp.applyMatrix4(g.matrixWorld);
  flameSprite(scene,wp.x,wp.y,wp.z,.9);});
 glowPool(scene,x,.05,z,2.1,0xff9a3d,.15,true);
 return g;}

/* ---------- 渾天儀（環可轉）/ 天球儀 ---------- */
function furnArmillary(p,x,y,z,s=1){
 const g=fGroup(p,x,y,z,0,s);
 fLathe(g,[[.001,0],[.2,0],[.22,.04],[.09,.09],[.05,.16]],M.darkWood,0,0,0);
 fCyl(g,.028,.24,M.brass,0,.26,0);
 fCone(g,.09,.12,M.brassOld,0,.42,0,{rx:Math.PI});
 const rings=fGroup(g,0,.72,0);rings.rotation.z=.41;
 [[.34,0,0],[.31,1.15,.35],[.27,-.75,1.15],[.21,.5,-.85],[.15,1.5,0]].forEach(([r,rx,rz])=>
  fTorus(rings,r,.016,M.brass,0,0,0,{rx,rz}));
 fCyl(rings,.012,.82,M.brassOld,0,0,0,{shadow:false}); // 極軸
 fSph(rings,.1,.1,.1,new THREE.MeshStandardMaterial({color:0x2c4a6e,
  roughness:.32,metalness:.35,envMapIntensity:.8}),0,0,0);
 fSph(rings,.045,.045,.045,M.brass,0,.42,0,{shadow:false});
 furnTickers.push((t,dt)=>{rings.rotation.y+=dt*.14;});
 return g;}
const furnCelestialTex=ctex(512,256,(g,w,h)=>{
 const gr=g.createLinearGradient(0,0,0,h);
 gr.addColorStop(0,'#16283e');gr.addColorStop(.5,'#1e3654');gr.addColorStop(1,'#122036');
 g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.strokeStyle='rgba(201,154,74,.4)';g.lineWidth=1.4;
 [.25,.5,.75].forEach(f=>{g.beginPath();g.moveTo(0,h*f);g.lineTo(w,h*f);g.stroke();});
 for(let i=0;i<8;i++){g.beginPath();g.moveTo(w*i/8,0);g.lineTo(w*i/8,h);g.stroke();}
 for(let c=0;c<9;c++){ // 星座（金線金點，壓在球面不是浮空白點）
  let x=R(30,w-30),y=R(30,h-30);
  g.strokeStyle='rgba(217,169,79,.55)';g.beginPath();g.moveTo(x,y);
  const pts=[[x,y]];
  for(let k=0;k<4;k++){x+=R(-52,52);y+=R(-34,34);g.lineTo(x,y);pts.push([x,y]);}
  g.stroke();g.fillStyle='rgba(232,196,110,.9)';
  pts.forEach(([px,py])=>{g.beginPath();g.arc(px,py,2.4,0,7);g.fill();});}
 brush(g,w,h,240,['#0e1c30','#2c4a6e','#3d2c18'],.1,46);});
furnCelestialTex.wrapS=furnCelestialTex.wrapT=THREE.ClampToEdgeWrapping;
function furnCelestialGlobe(x,z){
 const g=fGroup(scene,x,0,z,-.4);
 fLathe(g,[[.001,0],[.34,0],[.37,.06],[.14,.14],[.09,.5],[.16,.66],[.2,.72]],
  M.darkWood,0,0,0);
 fTorus(g,.4,.03,M.wood,0,.76,0,{rx:Math.PI/2}); // 地平圈
 const tilt=fGroup(g,0,1.14,0);tilt.rotation.z=.41;
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.335,30,22),
  new THREE.MeshStandardMaterial({map:furnCelestialTex,roughness:.42,envMapIntensity:.7}));
 ball.castShadow=true;ball.receiveShadow=true;tilt.add(ball);
 fTorus(tilt,.365,.018,M.brass,0,0,0); // 子午圈
 fCyl(tilt,.014,.86,M.brassOld,0,0,0,{shadow:false});
 furnTickers.push((t,dt)=>{ball.rotation.y+=dt*.05;});
 return g;}

/* ---------- 油畫（新題材：靜物/月海/貓頭鷹）+ 鎏金框+銘牌 ---------- */
function furnPainting(x,y,z,ry,w,h,kind){
 const g=fGroup(scene,x,y,z,ry);
 fBox(g,w+.3,h+.3,.09,M.darkWood,0,0,0);
 fBox(g,w+.18,h+.18,.11,M.brassOld,0,0,.01);
 fBox(g,w+.07,h+.07,.12,M.brass,0,0,.015);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy])=>
  fSph(g,.085,.085,.04,M.brass,sx*(w/2+.1),sy*(h/2+.1),.08));
 fBox(g,.34,.07,.02,M.brassOld,0,-h/2-.1,.07,{shadow:false}); // 銘牌
 const tex=ctex(384,512,(gg,W2,H2)=>{
  const gr=gg.createLinearGradient(0,0,0,H2);
  if(kind==='still'){gr.addColorStop(0,'#33241a');gr.addColorStop(1,'#100b07');}
  else if(kind==='sea'){gr.addColorStop(0,'#14263c');gr.addColorStop(.62,'#2c4a66');gr.addColorStop(1,'#0a1420');}
  else{gr.addColorStop(0,'#241c2c');gr.addColorStop(1,'#0d0a10');}
  gg.fillStyle=gr;gg.fillRect(0,0,W2,H2);
  if(kind==='still'){ // 燭台+書+骷髏靜物
   gg.fillStyle='#2c1c10';gg.fillRect(0,392,W2,120);
   gg.fillStyle='rgba(255,190,100,.2)';gg.beginPath();gg.arc(150,210,110,0,7);gg.fill();
   gg.fillStyle='#c9973f';gg.fillRect(142,268,16,124);
   gg.beginPath();gg.ellipse(150,398,52,12,0,0,7);gg.fill();
   gg.fillStyle='#e8dcc0';gg.fillRect(138,196,24,76);
   gg.fillStyle='#ffb45e';gg.beginPath();gg.ellipse(150,178,13,26,0,0,7);gg.fill();
   gg.fillStyle='#fff0c8';gg.beginPath();gg.ellipse(150,186,6,14,0,0,7);gg.fill();
   gg.fillStyle='#5d1119';gg.fillRect(216,356,104,30);
   gg.fillStyle='#173a2c';gg.fillRect(228,328,88,28);
   gg.fillStyle='#d9cdb2';gg.beginPath();gg.ellipse(272,288,42,48,0,0,7);gg.fill();
   gg.fillRect(248,322,48,26);
   gg.fillStyle='#171008';
   gg.beginPath();gg.ellipse(256,286,10,13,0,0,7);gg.fill();
   gg.beginPath();gg.ellipse(290,286,10,13,0,0,7);gg.fill();
   gg.beginPath();gg.moveTo(273,300);gg.lineTo(264,318);gg.lineTo(282,318);gg.fill();
  }else if(kind==='sea'){ // 月海+帆船
   gg.fillStyle='#eef4fc';gg.beginPath();gg.arc(282,104,40,0,7);gg.fill();
   gg.fillStyle='rgba(220,235,250,.22)';gg.beginPath();gg.arc(282,104,72,0,7);gg.fill();
   gg.fillStyle='rgba(238,244,252,.5)';
   for(let i=0;i<26;i++)gg.fillRect(R(20,360),R(24,220),2.4,2.4);
   gg.fillStyle='#1a3049';gg.fillRect(0,318,W2,194);
   gg.strokeStyle='rgba(190,215,240,.5)';gg.lineWidth=3;
   for(let i=0;i<22;i++){const yy=R(332,492);gg.beginPath();
    gg.moveTo(R(0,300),yy);gg.lineTo(R(60,384),yy+R(-4,4));gg.stroke();}
   gg.fillStyle='rgba(255,230,180,.65)';
   for(let i=0;i<16;i++)gg.fillRect(262+R(-16,16),330+i*10,R(8,30),3);
   gg.fillStyle='#0a0f16';
   gg.beginPath();gg.moveTo(96,352);gg.lineTo(212,352);gg.lineTo(192,384);gg.lineTo(116,384);gg.fill();
   gg.fillRect(150,214,6,140);
   gg.beginPath();gg.moveTo(158,222);gg.lineTo(158,344);gg.lineTo(216,344);gg.fill();
   gg.beginPath();gg.moveTo(148,238);gg.lineTo(148,344);gg.lineTo(104,344);gg.fill();
   gg.fillStyle='#ffd98a';gg.fillRect(196,330,8,10);
  }else{ // 貓頭鷹
   gg.fillStyle='#e8e2d2';gg.beginPath();gg.arc(288,112,50,0,7);gg.fill();
   gg.strokeStyle='#0a0810';gg.lineWidth=16;gg.lineCap='round';
   gg.beginPath();gg.moveTo(-10,404);gg.quadraticCurveTo(180,348,394,388);gg.stroke();
   gg.fillStyle='#4a3826';gg.beginPath();gg.ellipse(192,292,74,104,0,0,7);gg.fill();
   gg.fillStyle='#6b5236';gg.beginPath();gg.ellipse(192,330,48,66,0,0,7);gg.fill();
   gg.fillStyle='#3a2a1c';
   gg.beginPath();gg.moveTo(128,196);gg.lineTo(146,142);gg.lineTo(172,188);gg.fill();
   gg.beginPath();gg.moveTo(256,196);gg.lineTo(238,142);gg.lineTo(212,188);gg.fill();
   gg.fillStyle='#e8dcc0';
   gg.beginPath();gg.ellipse(164,222,30,34,0,0,7);gg.fill();
   gg.beginPath();gg.ellipse(220,222,30,34,0,0,7);gg.fill();
   gg.fillStyle='#d98f1e';
   gg.beginPath();gg.arc(164,222,15,0,7);gg.fill();
   gg.beginPath();gg.arc(220,222,15,0,7);gg.fill();
   gg.fillStyle='#100c08';
   gg.beginPath();gg.arc(164,222,7,0,7);gg.fill();
   gg.beginPath();gg.arc(220,222,7,0,7);gg.fill();
   gg.beginPath();gg.moveTo(192,240);gg.lineTo(182,258);gg.lineTo(202,258);gg.fill();}
  brush(gg,W2,H2,850,['#000000','#5a4322','#8a6d3a','#2c3e50','#6d1220'],.1,62);
  const vg=gg.createRadialGradient(192,256,120,192,256,360);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.5)');
  gg.fillStyle=vg;gg.fillRect(0,0,W2,H2);});
 tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
 const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
  new THREE.MeshStandardMaterial({map:tex,roughness:.82}));
 p.position.z=.085;p.receiveShadow=true;g.add(p);
 return g;}

/* ---------- 垂簾（深摺+金流蘇+綁帶）/ 帷幔 ---------- */
function furnCurtain(x,y,z,ry,w=1.1,h=5.4,color=0x52101c){
 const g=fGroup(scene,x,y,z,ry);
 const geo=new THREE.PlaneGeometry(w,h,52,10),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const px=pos.getX(i),py=pos.getY(i),v=py/h+.5; // v: 0底 1頂
  const sway=.5+.5*(1-v);
  pos.setZ(i,Math.sin(px/w*Math.PI*9)*.105*sway+Math.sin(px/w*Math.PI*23)*.02*sway);
  pos.setX(i,px*(1.1-.2*v));}
 geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,furnVelvet(color));
 m.castShadow=true;m.receiveShadow=true;g.add(m);
 const rod=fCyl(g,.03,w+.55,M.brass,0,h/2+.12,0);rod.rotation.z=Math.PI/2;
 [-1,1].forEach(sd=>fSph(g,.065,.065,.065,M.brass,sd*(w/2+.3),h/2+.12,0));
 const tie=fTorus(g,w*.3,.026,M.brassOld,0,-h*.13,.06);tie.scale.y=1.55;
 const fringe=[],nf=Math.floor(w/.09);
 for(let i=0;i<=nf;i++)fringe.push({
  p:new THREE.Vector3(-w*.55+i*(w*1.1/nf),-h/2-.035,.02),
  r:[Math.PI,0,0],s:[.02,.08,.02]});
 inst(furnGeoCone,M.brassOld,fringe,g).castShadow=false;
 return g;}
function furnSwag(x,y,z,ry,w=2.4,color=0x3a1730){
 const g=fGroup(scene,x,y,z,ry);
 const geo=new THREE.PlaneGeometry(w,.9,44,8),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const px=pos.getX(i),py=pos.getY(i),u=px/(w/2);
  pos.setY(i,py-(1-u*u)*.42*(.5-py/.9));
  pos.setZ(i,Math.sin(px/w*Math.PI*11)*.07+.05*(1-u*u));}
 geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,furnVelvet(color));
 m.castShadow=true;m.receiveShadow=true;g.add(m);
 [-1,1].forEach(sd=>{
  fSph(g,.07,.09,.07,M.brassOld,sd*w/2,.28,.05);
  fCone(g,.05,.24,M.brassOld,sd*w/2,.02,.05,{rx:Math.PI,shadow:false});});
 return g;}

/* ---------- 地毯（圖案貼圖+流蘇，圓毯/方毯） ---------- */
const furnRugTex=ctex(512,512,(g,w,h)=>{
 g.fillStyle='#57101c';g.fillRect(0,0,w,h);
 g.strokeStyle='#c9973f';g.lineWidth=9;g.strokeRect(20,20,w-40,h-40);
 g.lineWidth=3;g.strokeRect(46,46,w-92,h-92);
 g.strokeStyle='rgba(201,151,63,.65)';
 g.beginPath();g.moveTo(256,86);g.lineTo(426,256);g.lineTo(256,426);g.lineTo(86,256);
 g.closePath();g.stroke();
 g.beginPath();g.arc(256,256,74,0,7);g.stroke();
 g.fillStyle='rgba(201,151,63,.55)';
 for(let x=76;x<w-50;x+=50)for(let y=76;y<h-50;y+=50){
  g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillRect(-8,-8,16,16);g.restore();}
 brush(g,w,h,900,['#2c0810','#7c1a28','#8a6a2a','#3a0d16'],.1,70);});
function furnRugRect(x,z,w,d,ry=0){
 const g=fGroup(scene,x,.014,z,ry);
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,.026,d),
  new THREE.MeshPhysicalMaterial({map:furnRugTex,color:0xb08a72,roughness:.96,
   sheen:.8,sheenRoughness:.55,sheenColor:new THREE.Color(0xff6a52)}));
 m.receiveShadow=true;g.add(m);
 const fringe=[],nf=Math.floor(w/.11);
 [-1,1].forEach(sd=>{for(let i=0;i<=nf;i++)fringe.push({
  p:new THREE.Vector3(-w/2+i*(w/nf),0,sd*(d/2+.07)),
  r:[Math.PI/2,0,0],s:[.016,.15,.016]});});
 inst(furnGeoCyl,new THREE.MeshStandardMaterial({color:0xa68f66,roughness:1}),
  fringe,g).castShadow=false;
 return g;}
function furnRugRound(x,z,r){
 const top=new THREE.MeshPhysicalMaterial({map:furnRugTex,color:0xb08a72,
  roughness:.96,sheen:.8,sheenRoughness:.55,sheenColor:new THREE.Color(0xff6a52)});
 const side=new THREE.MeshStandardMaterial({color:0x4a0e18,roughness:1});
 const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.026,40),[side,top,side]);
 m.position.set(x,.014,z);m.receiveShadow=true;scene.add(m);
 fTorus(scene,r-.02,.014,M.brassOld,x,.03,z,{rx:Math.PI/2,shadow:false});
 return m;}

/* ---------- 雕像：胸像 / 石像鬼 / 騎士甲冑 ---------- */
function furnBust(x,z,ry){
 const g=fGroup(scene,x,0,z,ry);
 fLathe(g,[[.001,0],[.3,0],[.32,.07],[.17,.16],[.14,.78],[.2,.92],[.23,1.0]],
  M.darkWood,0,0,0);
 fBox(g,.3,.5,.03,M.brassOld,0,.5,.155,{shadow:false}); // 底座銘板面
 fLathe(g,[[.001,0],[.3,0],[.32,.07],[.2,.2],[.13,.34]],furnStone,0,1.0,0,{sz:.78});
 fSph(g,.27,.19,.17,furnStone,0,1.34,0); // 肩胸
 fTorus(g,.2,.045,furnStone,0,1.3,.05,{rx:1.15,rz:.5}); // 垂褶
 fCyl(g,.075,.17,furnStone,0,1.52,.01);
 fSph(g,.125,.16,.135,furnStone,0,1.74,.015); // 頭
 fCone(g,.028,.09,furnStone,0,1.72,.15,{rx:Math.PI/2+.35,shadow:false}); // 鼻
 fSph(g,.135,.15,.14,furnStoneDark,0,1.8,-.035); // 髮
 fSph(g,.07,.07,.07,furnStoneDark,0,1.86,-.14); // 髮髻
 fTorus(g,.13,.026,M.brassOld,0,1.88,-.01,{rx:1.25}); // 月桂冠圈
 return g;}
function furnGargoyle(x,y,z,ry){
 const g=fGroup(scene,x,y,z,ry,.92);
 fSph(g,.24,.3,.3,furnStoneDark,0,.34,-.02,{rx:.35}); // 蹲身
 fSph(g,.17,.16,.18,furnStoneDark,0,.68,.14); // 頭
 fBox(g,.26,.07,.1,furnStoneDark,0,.76,.24,{rx:.3}); // 眉脊
 fCone(g,.05,.16,furnStoneDark,0,.58,.3,{rx:Math.PI/2.3}); // 吻
 [-1,1].forEach(sd=>{
  fCone(g,.045,.26,furnStoneDark,sd*.13,.88,.08,{rz:-sd*.5}); // 角
  fCone(g,.04,.18,furnStoneDark,sd*.19,.74,.1,{rz:-sd*1.15}); // 耳
  const wing=fMesh(g,furnGeoCone,furnStoneDark,sd*.3,.72,-.24,.2,.85,.045,
   {rx:-.5,rz:-sd*.62}); // 翼
  fCyl(g,.055,.52,furnStoneDark,sd*.24,.28,.16,{rx:.5,rz:sd*.25}); // 前臂撐地
  for(let c=0;c<3;c++)fCone(g,.02,.11,furnStone,sd*.3+(c-1)*.07,.03,.42,
   {rx:Math.PI/2.2,shadow:false}); // 爪
  fSph(g,.13,.16,.2,furnStoneDark,sd*.24,.16,-.08);}); // 後腿
 for(let i=0;i<4;i++) // 尾
  fCyl(g,.035-i*.006,.24,furnStoneDark,Math.sin(i*.7)*.14,.07,-.34-i*.17,
   {rx:Math.PI/2.15,ry:i*.35});
 fCone(g,.05,.18,furnStoneDark,0,.1,-1.02,{rx:-Math.PI/2.4});
 return g;}
function furnArmor(x,z,ry){
 const g=fGroup(scene,x,0,z,ry);
 fLathe(g,[[.001,0],[.34,0],[.36,.06],[.2,.12]],M.darkWood,0,0,0);
 fCyl(g,.035,1.78,M.iron,0,.95,0);
 const steel=new THREE.MeshStandardMaterial({color:0x9aa2ae,roughness:.34,
  metalness:.92,envMapIntensity:1.05,normalMap:metalNormal});
 steel.normalScale=new THREE.Vector2(.12,.12);
 fLathe(g,[[.05,0],[.24,.06],[.29,.3],[.26,.55],[.17,.72],[.09,.78]],
  steel,0,.92,0,{sz:.74}); // 胸甲
 for(let i=0;i<3;i++) // 裙甲片
  fTorus(g,.27-i*.015,.035,steel,0,.94-i*.09,0,{rx:Math.PI/2,sy:.74});
 fTorus(g,.14,.04,M.brassOld,0,1.72,0,{rx:Math.PI/2}); // 護喉
 [-1,1].forEach(sd=>{
  fSph(g,.15,.12,.15,steel,sd*.3,1.62,0); // 肩甲
  fCyl(g,.062,.4,steel,sd*.36,1.32,.02,{rz:sd*.14}); // 上臂
  fCyl(g,.052,.38,steel,sd*.4,1.0,.06,{rz:sd*.08,rx:-.18}); // 前臂
  fSph(g,.07,.09,.07,steel,sd*.42,.78,.12);}); // 鐵手套
 fSph(g,.155,.19,.165,steel,0,1.95,0); // 盔
 fBox(g,.17,.035,.03,M.iron,0,1.97,.155,{shadow:false}); // 視縫
 fBox(g,.03,.2,.03,M.iron,0,1.86,.16,{shadow:false}); // 鼻樑
 fMesh(g,furnGeoCone,M.red,0,2.22,-.04,.07,.42,.02,{rx:-.5}); // 紅盔纓
 /* 雙手劍（劍尖朝下，立於身前） */
 const sw=fGroup(g,0,0,.34);
 fBox(sw,.075,1.06,.018,steel,0,.62,0);
 fCone(sw,.038,.16,steel,0,.03,0,{rx:Math.PI});
 fBox(sw,.34,.04,.045,M.brass,0,1.17,0);
 fCyl(sw,.026,.2,M.darkWood,0,1.29,0);
 fSph(sw,.045,.045,.045,M.brass,0,1.42,0);
 /* 盾（靠底座側，烏鴉紋章） */
 const shieldTex=ctex(256,320,(gg,w,h)=>{
  gg.fillStyle='#5d1119';gg.fillRect(0,0,w,h);
  gg.strokeStyle='#c9973f';gg.lineWidth=10;gg.strokeRect(14,14,w-28,h-28);
  gg.fillStyle='#161a26';
  gg.beginPath();gg.ellipse(128,158,52,72,-.4,0,7);gg.fill();
  gg.beginPath();gg.arc(164,96,30,0,7);gg.fill();
  gg.beginPath();gg.moveTo(190,90);gg.lineTo(232,104);gg.lineTo(188,116);gg.fill();
  gg.beginPath();gg.moveTo(92,214);gg.lineTo(52,292);gg.lineTo(102,296);gg.lineTo(126,232);gg.fill();
  gg.fillStyle='#e8b34a';gg.beginPath();gg.arc(172,90,5,0,7);gg.fill();
  brush(gg,w,h,260,['#2c0810','#7c1a28','#8a6a2a'],.12,52);});
 shieldTex.wrapS=shieldTex.wrapT=THREE.ClampToEdgeWrapping;
 shieldTex.repeat.set(1/.52,1/.76);shieldTex.offset.set(.5,.55); // Extrude UV=形狀座標
 const shape=new THREE.Shape();
 shape.moveTo(-.26,.34);shape.lineTo(.26,.34);shape.lineTo(.26,-.05);
 shape.quadraticCurveTo(.26,-.3,0,-.42);shape.quadraticCurveTo(-.26,-.3,-.26,-.05);
 shape.closePath();
 const shield=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
  {depth:.035,bevelEnabled:true,bevelSize:.015,bevelThickness:.015}),
  new THREE.MeshStandardMaterial({map:shieldTex,roughness:.5,metalness:.35}));
 shield.position.set(.44,.46,.16);shield.rotation.set(-.22,-.5,.08);
 shield.castShadow=true;shield.receiveShadow=true;g.add(shield);
 return g;}

/* ---------- 書桌（東牆）+ 椅 + 桌面小物 ---------- */
function furnHourglass(p,x,y,z,s=1){
 const g=fGroup(p,x,y,z,0,s);
 fCyl(g,.085,.025,M.darkWood,0,.012,0);fCyl(g,.085,.025,M.darkWood,0,.27,0);
 for(let i=0;i<3;i++){const a=i/3*Math.PI*2;
  fCyl(g,.011,.26,M.brass,Math.cos(a)*.07,.14,Math.sin(a)*.07,{shadow:false});}
 const glass=new THREE.MeshStandardMaterial({color:0xd9c9a3,transparent:true,
  opacity:.34,roughness:.15,emissive:0x6a4a1a,emissiveIntensity:.18});
 fCone(g,.062,.12,glass,0,.2,0,{rx:Math.PI,shadow:false});
 fCone(g,.062,.12,glass,0,.08,0,{shadow:false});
 fCone(g,.04,.05,new THREE.MeshStandardMaterial({color:0xb08a4a,roughness:1}),
  0,.045,0,{shadow:false}); // 沙
 return g;}
function furnDesk(){
 const g=fGroup(scene,6.95,0,2.95,-Math.PI/2); // 桌面朝西（房間）
 fBox(g,1.9,.07,.8,M.wood,0,.76,0);
 fBox(g,1.96,.035,.86,M.darkWood,0,.715,0);
 fBox(g,1.9,.05,.03,M.brassOld,0,.79,.4,{shadow:false});
 [-.86,.86].forEach(dx=>[-.3,.3].forEach(dz=>
  fLathe(g,[[.07,0],[.045,.1],[.065,.34],[.045,.58],[.07,.7]],M.darkWood,dx,0,dz)));
 fBox(g,1.72,.52,.05,M.darkWood,0,.44,-.34); // 背板
 [-.58,0,.58].forEach(dx=>{ // 抽屜
  fBox(g,.5,.2,.04,M.wood,dx,.6,.37);
  fBox(g,.42,.13,.015,M.brassOld,dx,.6,.395,{shadow:false});
  fSph(g,.032,.032,.032,M.brass,dx,.6,.42,{shadow:false});});
 [-.82,.82].forEach(dx=>fBox(g,.06,.66,.72,M.darkWood,dx,.37,0));
 /* 椅（半推進桌下） */
 const ch=fGroup(g,.05,0,.78,Math.PI);
 fBox(ch,.52,.07,.48,furnVelvet(0x5d1420),0,.47,0);
 fBox(ch,.52,.62,.06,M.darkWood,0,.86,-.24,{rx:.1});
 fBox(ch,.42,.46,.04,furnVelvet(0x5d1420),0,.88,-.2,{rx:.1});
 fTorus(ch,.26,.035,M.darkWood,0,1.18,-.27,{});
 [-.22,.22].forEach(dx=>[-.19,.19].forEach(dz=>
  fCyl(ch,.028,.47,M.darkWood,dx,.235,dz)));
 /* 桌面小物（概念圖右下書桌密度） */
 furnArmillary(g,-.64,.8,-.1,.82);
 furnOpenBook(g,.02,.8,.06,.16,1.05); // 攤開帳本
 furnBookStack(-.18,.8,-.24,4,.12,g);
 furnLanternLocal(g,.58,.8,-.18,.78);
 furnHourglass(g,-.4,.8,.22,.95);
 /* 墨水瓶+羽毛筆 */
 fCyl(g,.05,.07,new THREE.MeshStandardMaterial({color:0x14161f,roughness:.25,
  metalness:.3}),.4,.835,.2);
 fTorus(g,.05,.012,M.brass,.4,.87,.2,{rx:Math.PI/2,shadow:false});
 const quill=fGroup(g,.42,.9,.2);quill.rotation.z=-.7;quill.rotation.x=.3;
 fCyl(quill,.006,.34,furnPaper,0,.14,0,{shadow:false});
 fMesh(quill,furnGeoCone,furnPaper,.035,.24,0,.045,.3,.01,{rz:-.24,shadow:false});
 /* 星盤（平放） */
 fCyl(g,.115,.016,M.brass,.34,.81,-.22,{shadow:false});
 fTorus(g,.085,.01,M.brassOld,.34,.822,-.22,{rx:Math.PI/2,shadow:false});
 fBox(g,.2,.008,.02,M.brassOld,.34,.826,-.22,{ry:.7,shadow:false});
 furnScroll(g,-.62,.84,.26,.4,0,.5);
 return g;}
function furnLanternLocal(p,x,y,z,s){
 const g=fGroup(p,x,y,z,fR(0,3),s);
 furnLanternBody(g,1);
 const wp=new THREE.Vector3(x,y+.3*s,z);
 p.updateMatrixWorld();wp.applyMatrix4(p.matrixWorld);
 const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:poolTex,color:0xff9a3d,
  transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false}));
 gl.position.copy(wp);gl.scale.set(1.0,1.0,1);scene.add(gl);
 return g;}

/* ---------- 圓邊桌（西南，概念圖前景燭桌） ---------- */
function furnSideTable(){
 const g=fGroup(scene,-6.35,0,3.9);
 fCyl(g,.54,.05,M.wood,0,.8,0);
 fTorus(g,.54,.022,M.brassOld,0,.825,0,{rx:Math.PI/2});
 fLathe(g,[[.09,0],[.06,.2],[.1,.44],[.06,.66],[.12,.78]],M.darkWood,0,0,0);
 for(let i=0;i<3;i++){const a=i/3*Math.PI*2+.5;
  fBox(g,.42,.05,.09,M.darkWood,Math.cos(a)*.24,.04,Math.sin(a)*.24,{ry:-a});}
 fCyl(g,.38,.035,M.wood,0,.3,0); // 下層擱板
 furnBookStack(0,.32,0,4,.4,g);
 furnCandleCluster(-6.52,.83,3.72,6,.17);
 furnOpenBook(scene,-6.08,.83,4.14,.65,.92);
 furnHourglass(g,.34,.83,-.3,.85);
 return g;}

/* ---------- 餐桌席位 / 茶具 / 卷軸筒 ---------- */
function furnDiningSettings(){
 [[-1.0,-5.22],[-1.0,-4.58],[1.38,-4.58]].forEach(([x,z])=>{
  fCyl(scene,.16,.022,furnPaper,x,1.035,z,{shadow:false});
  fTorus(scene,.16,.014,M.brassOld,x,1.045,z,{rx:Math.PI/2,shadow:false});
  fLathe(scene,[[.001,0],[.05,0],[.012,.03],[.012,.09],[.055,.13],[.06,.2]],
   M.brass,x+.24,1.03,z-.1,{seg:14}); // 高腳杯
  fBox(scene,.02,.008,.2,M.brassOld,x-.22,1.035,z,{shadow:false});
  fBox(scene,.02,.008,.2,M.brassOld,x+.22,1.035,z+.14,{shadow:false});});}
function furnTeaSet(x,y,z){
 const g=fGroup(scene,x,y,z,.4);
 fCyl(g,.27,.02,M.brassOld,0,.01,0);
 fTorus(g,.27,.014,M.brass,0,.025,0,{rx:Math.PI/2,shadow:false});
 fLathe(g,[[.001,0],[.09,0],[.12,.07],[.1,.15],[.05,.19]],M.brass,-.08,.02,0,{seg:18});
 fCone(g,.028,.14,M.brass,-.22,.11,0,{rz:1.1}); // 壺嘴
 fTorus(g,.06,.014,M.brass,.05,.11,0,{shadow:false}); // 壺把
 fSph(g,.025,.025,.025,M.darkWood,-.08,.22,0,{shadow:false});
 [[.13,.1],[.15,-.09]].forEach(([cx,cz])=>{
  fCyl(g,.07,.012,furnPaper,cx,.025,cz,{shadow:false});
  fCyl(g,.045,.055,furnPaper,cx,.055,cz,{shadow:false});
  fTorus(g,.045,.008,M.brassOld,cx,.083,cz,{rx:Math.PI/2,shadow:false});});
 return g;}
function furnScrollStand(x,z){
 const g=fGroup(scene,x,0,z);
 fCyl(g,.21,.62,M.brassOld,0,.31,0);
 fTorus(g,.21,.02,M.brass,0,.62,0,{rx:Math.PI/2});
 fTorus(g,.21,.02,M.brass,0,.08,0,{rx:Math.PI/2,shadow:false});
 fLathe(g,[[.001,0],[.24,0],[.25,.04],[.21,.08]],M.darkWood,0,0,0);
 for(let i=0;i<5;i++){
  const a=i/5*Math.PI*2;
  furnScroll(g,Math.cos(a)*.09,.78+fR(-.05,.09),Math.sin(a)*.09,
   a,Math.PI/2+fR(-.16,.16),fR(.62,.8));}
 return g;}

/* ================================================================
   佈置（座標見 furniture.md 對照表；全部避開走道/樓梯左側）
   ================================================================ */
/* 東牆書桌區：桌+椅+地毯+吊燈籠+桌角烏鴉 */
furnDesk();
furnRugRect(6.55,2.95,1.75,2.65);
furnHangingLantern(6.68,2.95,3.05,.95);
furnRaven(6.72,.8,3.72,-2.25,.92); // 桌南角，望向房間
/* 西南燭桌區：圓邊桌+圓毯+吊燈籠+地面烏鴉+西牆畫/簾 */
furnSideTable();
furnRugRound(-6.1,4.05,1.28);
furnHangingLantern(-6.35,3.9,3.35,.9);
furnRaven(-5.5,0,4.62,1.95,1.08); // 邊桌旁地面（概念圖前景烏鴉）
furnPainting(-7.88,4.25,3.85,Math.PI/2,1.05,1.45,'still');
furnCurtain(-7.8,3.05,5.08,Math.PI/2,1.05,5.5,0x3a1730);
/* 東北：胸像+天球儀+東牆北簾 */
furnBust(7.35,-3.55,-Math.PI/2);
furnCelestialGlobe(5.3,-3.85);
furnRugRound(5.3,-3.85,.88);
furnCurtain(7.8,3.05,-4.78,-Math.PI/2,1.15,5.5,0x52101c);
/* 東牆中段：甲冑+上方貓頭鷹畫（畫廊欄後） */
furnArmor(7.38,.95,-Math.PI/2);
furnPainting(7.88,4.5,.95,-Math.PI/2,.95,1.28,'owl');
/* 南牆：月海畫+書架前地毯+卷軸筒 */
furnPainting(-5.7,4.35,5.88,Math.PI,1.15,1.52,'sea');
furnRugRect(3.4,4.78,2.65,1.18);
furnScrollStand(1.62,5.28);
/* 後牆：五臂燭台（餐桌東側貼牆）+ 餐桌席位 + 吊燈籠 */
furnCandelabrum(2.52,-5.18);
furnDiningSettings();
furnHangingLantern(.2,-4.85,3.45,.9);
/* 中央咖啡桌補密度：攤開書+茶具（桌面 y≈.62，避開既有燭台/花瓶/座鐘） */
furnOpenBook(scene,2.28,.63,1.04,-.3,1);
furnTeaSet(3.22,.63,1.0);
/* 地面書堆（貼既有家具，不進走道） */
furnBookStack(4.62,0,-.62,6,.25);   // 扶手椅東側
furnBookStack(-3.38,0,3.02,5,-.3);  // 沙發西側（紅毯西緣外）
furnBookStack(7.55,3.15,1.2,4,.15); // 東畫廊地面（貼牆）
/* 畫廊/平台欄杆烏鴉 + 畫廊石像鬼 + 帷幔 */
furnRaven(6.92,4.04,-1.6,-1.55,.9);       // 東畫廊欄杆（與既有 z=1.85 那隻對望）
furnRaven(-5.46,stair.top+1.01,-4.6,1.57,.9); // 二樓平台欄杆（欄上，不佔走道）
furnGargoyle(7.48,3.15,-3.28,-Math.PI/2); // 畫廊北端
[-2.4,.4,3.2].forEach(z=>furnSwag(7.78,5.92,z,-Math.PI/2,2.4));
/* 燭簇補點（貼牆/貼家具，無新點光） */
furnCandleCluster(7.42,0,4.02,5,.15);  // 東南書架南端牆角
furnCandleCluster(-7.42,0,2.35,6,.18); // 西牆南段牆根（樓梯投影外，z=2.35）

/* ---------- 碰撞（本段自帶，整合者免補） ---------- */
solids.push(
 {x0:6.42,x1:7.48,z0:1.92,z1:3.98},   // 書桌+椅
 {x0:-6.98,x1:-5.72,z0:3.27,z1:4.53}, // 圓邊桌
 {x0:7.02,x1:7.72,z0:-3.92,z1:-3.18}, // 胸像
 {x0:4.9,x1:5.7,z0:-4.25,z1:-3.45},   // 天球儀（東側留 .64m 通道）
 {x0:6.98,x1:7.74,z0:.5,z1:1.4},      // 甲冑
 {x0:2.2,x1:2.84,z0:-5.5,z1:-4.86},   // 五臂燭台
 {x0:1.36,x1:1.88,z0:5.02,z1:5.54},   // 卷軸筒
 {x0:4.34,x1:4.9,z0:-.9,z1:-.34},     // 地面書堆（椅東）
 {x0:-3.66,x1:-3.1,z0:2.74,z1:3.3},   // 地面書堆（沙發西）
 {x0:-7.72,x1:-7.12,z0:2.05,z1:2.65}, // 西牆燭簇
 {x0:7.16,x1:7.68,z0:3.76,z1:4.28}    // 東南燭簇
);
window.__furnPlaced=true;
/* ===== FURNITURE PARTS END ===== */
