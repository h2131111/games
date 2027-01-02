/* ================================================================
   鐘樓公館 3D — 藤蔓零件（parts/vines.js）
   ----------------------------------------------------------------
   目標：比 V3 更茂密、多層次，貼近概念圖左上（藤蔓沿樓梯欄杆、
   畫廊邊、柱身、窗拱垂掛，暗綠成叢、紅果點綴），但不要舊版那種
   「放射星形葉 + 直線聖誕花圈」的讀法。

   做法（效能）：
   - 葉片：1 個 InstancedMesh（彎折葉形幾何 + 程序常春藤葉貼圖
     + per-instance 顏色分三層：深色底層 / 中層 / 亮色前層）。
     預設約 8,300 片，仍是 1 個 draw call。
   - 莖/枝/卷鬚/果梗：全部併成 1 個 BufferGeometry（自製漸細管 +
     頂點色，老莖褐 → 嫩枝綠），1 個 draw call。
   - 紅果/芽：1 個 InstancedMesh（果串成串垂掛），1 個 draw call。
   合計 3 個 draw call（舊版每條藤 2 個 Tube mesh，約 40+ 個）。

   白點防線（不可回來）：
   - 無 additive、無 emissive、無 Sprite；葉 roughness .92、
     envMapIntensity .25，instance 顏色壓在 1.1 以下，不進 bloom。
   - 葉貼圖邊緣畫深綠，alphaTest .42 + depthWrite 開：mip 邊緣
     只會變暗，不會出現白邊/白點。紅果深紅、roughness .38、
     無自發光，高光只是燭光小反光，不會變白點。

   用法（整合點詳見 vines.md）：
     import {buildVines} from './parts/vines.js';
     const vines = buildVines(THREE, {density:1});
     scene.add(vines.group);
     // animate 迴圈內： vines.update(t);
   錨點座標預設對齊目前 index.html（房間 16×12×6.4、柱 ±7.4、
   左牆大窗中心 (-7.94,3.25,-2.75)、弧形樓梯圓心 (-4.95,-0.55)
   rIn1.42/rOut2.90/62°→212°、右牆畫廊欄杆 x6.92 y3.98、
   大鐘 (1.7,4.05,-5.82) r1.55）。場景改座標時用 opts.anchors 覆寫。
   ================================================================ */

export const VINE_ANCHORS = {
  room:    {w:16, d:12, h:6.4},
  columns: [[-7.4,-5.4],[7.4,-5.4],[-7.4,5.4],[7.4,5.4],[-7.4,0],[7.4,0]],
  columnR: 0.30,
  window:  {x:-7.94, y:3.25, z:-2.75, halfW:1.35, bottom:-2.9, shoulder:1.15, apex:2.95},
  stair:   {top:3.0, cx:-4.95, cz:-0.55, rIn:1.42, rOut:2.90, a0:62*Math.PI/180, a1:212*Math.PI/180},
  platformRail: {x:-5.46, y:3.95, z0:-5.8, z1:-2.4},
  gallery: {railX:6.92, railY:3.98, z0:-3.45, z1:4.25, floorY:3.02, edgeX:6.85},
  clock:   {x:1.7, y:4.05, z:-5.82, r:1.55},
  beamsX:  [-6,-3,0,3,6],
  beamBottomY: 5.77,
};

/* ---------- 確定性亂數（同 seed 同長相，方便截圖比對） ---------- */
function mulberry32(seed){
  let a = seed >>> 0;
  return function(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildVines(THREE, opts = {}){
  const A = Object.assign({}, VINE_ANCHORS, opts.anchors || {});
  const density  = opts.density  ?? 1;      // 0.55 低階機 / 1 預設 / 1.35 茂密
  const maxLeaves= opts.maxLeaves?? 10500;  // 硬上限，超過等距抽稀
  const wind     = opts.wind     ?? 1;      // 0 關閉葉尖微擺
  const rnd = mulberry32(opts.seed ?? 20270102);
  const R  = (a,b)=> a + rnd()*(b-a);
  const RI = (a,b)=> Math.floor(R(a,b+1));
  const chance = p => rnd() < p;
  const V3 = (x,y,z)=> new THREE.Vector3(x,y,z);
  const clamp01 = v => Math.max(0, Math.min(1, v));

  const group = new THREE.Group();
  group.name = 'vines';

  /* ============================================================
     貼圖（程序繪製，無外部檔案）
     ============================================================ */
  function canvasTex(size, draw){
    if (typeof document === 'undefined') return null; // node 測試時跳過
    const c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  /* 常春藤葉：三裂葉形、主脈+側脈、斑駁、深色邊緣（防白邊）。
     畫布上方 = 葉尖（v=1），下方中央 = 葉柄端（v=0）。 */
  const leafTex = canvasTex(512, (g,s)=>{
    g.clearRect(0,0,s,s);
    const cx = s/2, baseY = s*0.97, tipY = s*0.03;
    // 葉形路徑（三裂：中央尖裂 + 左右側裂 + 兩片基部小裂）
    const path = ()=>{
      g.beginPath();
      g.moveTo(cx, baseY);
      g.bezierCurveTo(cx-s*0.30, s*0.88, cx-s*0.46, s*0.74, cx-s*0.44, s*0.58); // 左基裂外緣
      g.bezierCurveTo(cx-s*0.43, s*0.47, cx-s*0.34, s*0.44, cx-s*0.30, s*0.40); // 左凹口
      g.bezierCurveTo(cx-s*0.47, s*0.34, cx-s*0.46, s*0.20, cx-s*0.33, s*0.13); // 左側裂
      g.bezierCurveTo(cx-s*0.24, s*0.09, cx-s*0.16, s*0.16, cx-s*0.13, s*0.22); // 左上凹口
      g.bezierCurveTo(cx-s*0.10, s*0.12, cx-s*0.045, s*0.05, cx, tipY);          // 中央裂左緣→尖
      g.bezierCurveTo(cx+s*0.045, s*0.05, cx+s*0.10, s*0.12, cx+s*0.13, s*0.22);
      g.bezierCurveTo(cx+s*0.16, s*0.16, cx+s*0.24, s*0.09, cx+s*0.33, s*0.13);
      g.bezierCurveTo(cx+s*0.46, s*0.20, cx+s*0.47, s*0.34, cx+s*0.33, s*0.40);
      g.bezierCurveTo(cx+s*0.34, s*0.44, cx+s*0.43, s*0.47, cx+s*0.44, s*0.58);
      g.bezierCurveTo(cx+s*0.46, s*0.74, cx+s*0.30, s*0.88, cx, baseY);
      g.closePath();
    };
    path();
    const gr = g.createLinearGradient(0, baseY, 0, tipY);
    gr.addColorStop(0.00, '#223d16');
    gr.addColorStop(0.35, '#33531f');
    gr.addColorStop(0.72, '#476b2b');
    gr.addColorStop(1.00, '#5d8238');
    g.fillStyle = gr; g.fill();
    g.save(); path(); g.clip();
    // 斑駁：深淺色塊（油畫感，不要均勻塑膠綠）
    const blotch = ['#1a3011','#2a4a1c','#557a33','#6b8f3e','#3d5c24','#243f18'];
    for (let i=0;i<340;i++){
      g.globalAlpha = R(0.05,0.20);
      g.fillStyle = blotch[RI(0,blotch.length-1)];
      g.beginPath();
      g.ellipse(R(s*0.08,s*0.92), R(s*0.05,s*0.95), R(6,42), R(4,26), R(0,3.14), 0, 7);
      g.fill();
    }
    // 左半受光、右半入影（葉面本身帶方向感）
    let lg = g.createLinearGradient(0,0,s,0);
    lg.addColorStop(0,'rgba(214,230,160,0.08)');
    lg.addColorStop(0.5,'rgba(0,0,0,0)');
    lg.addColorStop(1,'rgba(6,16,6,0.34)');
    g.globalAlpha = 1; g.fillStyle = lg; g.fillRect(0,0,s,s);
    // 基部暗、尖端微暖
    lg = g.createLinearGradient(0,baseY,0,tipY);
    lg.addColorStop(0,'rgba(4,12,4,0.45)');
    lg.addColorStop(0.4,'rgba(0,0,0,0)');
    lg.addColorStop(1,'rgba(190,170,90,0.13)');
    g.fillStyle = lg; g.fillRect(0,0,s,s);
    // 葉脈：主脈 + 往各裂片的側脈（淡黃綠，細，不發白）
    g.globalAlpha = 1; g.lineCap = 'round';
    const vein = (x2,y2,w,alpha)=>{
      g.strokeStyle = `rgba(178,198,128,${alpha})`; g.lineWidth = w;
      g.beginPath(); g.moveTo(cx, baseY-s*0.02);
      g.quadraticCurveTo(cx+(x2-cx)*0.35, baseY+(y2-baseY)*0.55, x2, y2); g.stroke();
    };
    vein(cx, tipY+s*0.02, 7, 0.38);
    vein(cx-s*0.40, s*0.20, 4.5, 0.30); vein(cx+s*0.40, s*0.20, 4.5, 0.30);
    vein(cx-s*0.40, s*0.60, 4, 0.26);   vein(cx+s*0.40, s*0.60, 4, 0.26);
    // 細脈
    g.lineWidth = 1.6;
    for (let i=0;i<26;i++){
      const t = i/26, y = baseY - t*(baseY-tipY)*0.92, spread = s*0.30*Math.sin(Math.PI*Math.min(1,t*1.15));
      g.strokeStyle = `rgba(160,185,115,${R(0.10,0.24)})`;
      g.beginPath(); g.moveTo(cx,y); g.lineTo(cx-spread*R(0.6,1), y-s*R(0.03,0.07)); g.stroke();
      g.beginPath(); g.moveTo(cx,y); g.lineTo(cx+spread*R(0.6,1), y-s*R(0.03,0.07)); g.stroke();
    }
    // 少量蟲咬小洞與枯斑（深色，不透明白點）
    for (let i=0;i<7;i++){
      g.globalAlpha = R(0.25,0.5); g.fillStyle = '#141f0c';
      g.beginPath(); g.ellipse(R(s*0.2,s*0.8), R(s*0.15,s*0.85), R(2,6), R(2,5), 0, 0, 7); g.fill();
    }
    g.restore();
    // 深色描邊：alpha 邊緣永遠是暗綠，mip 混色也不會出白邊
    path(); g.strokeStyle = 'rgba(16,30,12,0.95)'; g.lineWidth = 10; g.stroke();
    path(); g.strokeStyle = 'rgba(52,80,34,0.8)';  g.lineWidth = 3;  g.stroke();
  });
  if (leafTex){ leafTex.wrapS = leafTex.wrapT = THREE.ClampToEdgeWrapping; }

  /* 莖皮紋：淺灰褐底 + 深色縱紋，顏色由頂點色決定 */
  const stemTex = canvasTex(256, (g,s)=>{
    g.fillStyle = '#b3a58f'; g.fillRect(0,0,s,s);
    for (let i=0;i<220;i++){
      const y = R(0,s);
      g.strokeStyle = `rgba(${RI(40,80)},${RI(32,58)},${RI(18,34)},${R(0.15,0.5)})`;
      g.lineWidth = R(0.6,2.6);
      g.beginPath(); g.moveTo(0,y);
      g.bezierCurveTo(s*0.3, y+R(-4,4), s*0.7, y+R(-4,4), s, y+R(-3,3)); g.stroke();
    }
    for (let i=0;i<90;i++){ // 節疤/皮孔
      g.fillStyle = `rgba(52,40,24,${R(0.2,0.5)})`;
      g.beginPath(); g.ellipse(R(0,s), R(0,s), R(2,7), R(1,2.4), 0, 0, 7); g.fill();
    }
  });
  if (stemTex){ stemTex.wrapS = stemTex.wrapT = THREE.RepeatWrapping; }

  /* ============================================================
     葉形幾何：原點在葉柄端，+Y 葉長 1，中央脈隆起、葉尖後捲
     2×4 分段 = 16 tri/片；上萬片仍可控（見 vines.md 效能表）
     ============================================================ */
  function leafGeometry(){
    const geo = new THREE.PlaneGeometry(1, 1, 2, 4);
    const pos = geo.attributes.position;
    for (let i=0;i<pos.count;i++){
      const x = pos.getX(i), v = pos.getY(i) + 0.5;      // v:0 葉柄 → 1 葉尖
      const taper = 0.86 + 0.14*Math.sin(Math.PI*Math.min(1, v*1.06));
      const fold  = (0.5 - Math.abs(x)) * 0.30;           // V 形折面（中脈隆起）
      const curl  = -v*v*0.34 - Math.pow(Math.abs(x),2)*0.22; // 尖端與兩側後捲
      pos.setXYZ(i, x*taper, v, fold + curl);
    }
    geo.computeVertexNormals();
    return geo;
  }

  /* ============================================================
     收集器：葉 / 果 / 莖 全部先收集，最後一次建 InstancedMesh
     ============================================================ */
  const leaves = [];   // {p, dir, out, len, tint:Color, mirror}
  const berries = [];  // {p, s:[sx,sy,sz], tint:Color}
  const stemGeos = []; // 已帶頂點色的管幾何，最後合併
  let strandCount = 0;

  /* 葉色分層（instance 顏色，乘上貼圖中綠）：
     back 深影底層 / mid 中層 / front 受光前層 / warm 燭光吻邊 /
     cool 窗邊月光層 / autumn 少量枯黃。全部壓暗，呼應概念圖。 */
  const TINTS = {
    back:   [0.30,0.40,0.28],
    mid:    [0.52,0.66,0.44],
    front:  [0.82,0.98,0.60],
    warm:   [1.02,0.90,0.52],
    cool:   [0.20,0.32,0.34],
    autumn: [1.08,0.60,0.32],
  };
  function leafTint(layer, zone){
    let key = layer;
    if (zone === 'cool' && layer !== 'back' && chance(0.65)) key = 'cool';
    else if (layer === 'front' && chance(0.20)) key = 'warm';
    else if (chance(0.022)) key = 'autumn';
    const b = TINTS[key], j = ()=> R(0.86,1.14);
    return new THREE.Color(b[0]*j(), b[1]*j(), b[2]*j());
  }

  const _randDir = ()=> {
    // 近似高斯的隨機方向（比均勻球面更自然地偏向中心）
    const v = V3(R(-1,1)+R(-1,1), R(-1,1)+R(-1,1), R(-1,1)+R(-1,1));
    return v.lengthSq() < 1e-4 ? V3(0,1,0) : v.normalize();
  };

  const clampRoom = p => {   // 葉/果/莖不穿牆、不沉地板
    p.x = Math.max(-7.92, Math.min(7.92, p.x));
    p.y = Math.max(0.02,  Math.min(6.34, p.y));
    p.z = Math.max(-5.92, Math.min(5.92, p.z));
    return p;
  };
  function addLeaf(p, dir, out, len, layer, zone){
    leaves.push({
      p: clampRoom(p.clone()),
      dir: dir.clone().normalize(),
      out: out.clone(),
      len,
      tint: leafTint(layer, zone),
      mirror: chance(0.32),
    });
  }

  /* 一個節點長一簇葉：底層大而暗貼著表面、中層主體、前層小而亮外探。
     這是「茂密多層」的核心，取代舊版均勻隨機撒葉。 */
  function leafCluster(p, tangent, outward, o = {}){
    const zone   = o.zone || 'warm';
    const size   = o.size || 0.21;
    const droop  = o.droop ?? 0.35;
    const spread = o.spread ?? 0.55;
    const nBase  = (o.n ?? 3.2) * density * 0.58;
    let n = Math.floor(nBase) + (chance(nBase % 1) ? 1 : 0);
    for (let i=0;i<n;i++){
      const roll = rnd();
      const layer = roll < 0.34 ? 'back' : roll < 0.78 ? 'mid' : 'front';
      const layerOff = layer==='back' ? -0.035 : layer==='front' ? 0.055 : 0.012;
      const pos = p.clone()
        .addScaledVector(outward, layerOff + R(-0.02,0.03))
        .addScaledVector(tangent, R(-0.05,0.05));
      const dir = tangent.clone().multiplyScalar(layer==='back' ? R(0.35,0.7) : R(-0.05,0.4))
        .addScaledVector(outward, layer==='back' ? R(0.25,0.55) : R(0.65,1.25))
        .addScaledVector(_randDir(), spread)
        .add(V3(0,-droop*R(0.4,1.1),0));
      if (dir.lengthSq() < 1e-4) dir.copy(outward);
      const len = size * (layer==='back' ? R(1.05,1.5) : layer==='front' ? R(0.62,0.95) : R(0.85,1.2));
      addLeaf(pos, dir, outward, len, layer, zone);
    }
  }

  /* 紅果串：短果梗垂下 + 5–10 顆成串（不是單顆隨機撒）。
     深紅為主、少數紫黑/橙紅；芽混在同一 InstancedMesh。 */
  function berryCluster(p, outward){
    const drop = R(0.10,0.20);
    const tip = p.clone().addScaledVector(outward, R(0.03,0.08)).add(V3(R(-0.02,0.02),-drop,R(-0.02,0.02)));
    addStem([p.clone(), p.clone().lerp(tip,0.55).add(V3(0,0.01,0)), tip.clone()],
            0.007, 0.004, STEM_YOUNG, STEM_YOUNG, 5);
    const n = RI(5,8);
    for (let i=0;i<n;i++){
      const t = i/Math.max(1,n-1);
      const c = tip.clone().add(V3(
        Math.cos(i*2.4)*0.030*(1-t*0.55) + R(-0.008,0.008),
        -t*0.085 + R(-0.006,0.006),
        Math.sin(i*2.4)*0.030*(1-t*0.55) + R(-0.008,0.008)));
      const r = R(0.024,0.040) * (1 - t*0.25);
      const roll = rnd();
      const col = roll < 0.72 ? new THREE.Color(R(0.42,0.68), R(0.05,0.10), R(0.07,0.13))
                : roll < 0.88 ? new THREE.Color(R(0.30,0.42), R(0.05,0.09), R(0.16,0.24))
                :               new THREE.Color(R(0.68,0.85), R(0.20,0.30), R(0.06,0.11));
      berries.push({p:clampRoom(c), s:[r,r*R(0.9,1.08),r], tint:col});
    }
  }
  function bud(p, outward){
    const c = p.clone().addScaledVector(outward, 0.035);
    berries.push({p:clampRoom(c), s:[0.016,0.030,0.016],
      tint:new THREE.Color(R(0.35,0.5), R(0.42,0.55), R(0.20,0.28))});
  }

  /* ============================================================
     莖：自製漸細管（沿曲線，半徑/顏色漸變），全部合併一 mesh
     ============================================================ */
  const STEM_OLD   = new THREE.Color(0x4a3520);
  const STEM_MID   = new THREE.Color(0x3c4423);
  const STEM_YOUNG = new THREE.Color(0x55682f);

  function addStem(points, r0, r1, col0, col1, radialSegs = 5){
    if (points.length < 2) return null;
    points.forEach(clampRoom);
    const curve = new THREE.CatmullRomCurve3(points);
    const len = curve.getLength();
    const segs = Math.max(6, Math.min(100, Math.round(len * 11)));
    const ringPts = curve.getSpacedPoints(segs);   // 一次取樣，莖與節點共用
    // 平行傳輸法線（比 computeFrenetFrames 快，且不翻轉）
    const tangents = ringPts.map((p,i)=>{
      const a = ringPts[Math.max(0,i-1)], b = ringPts[Math.min(segs,i+1)];
      return b.clone().sub(a).normalize();
    });
    let normal = Math.abs(tangents[0].y) < 0.9 ? V3(0,1,0) : V3(1,0,0);
    normal = normal.addScaledVector(tangents[0], -normal.dot(tangents[0])).normalize();
    const posA = [], norA = [], uvA = [], colA = [], idxA = [];
    const col = new THREE.Color(), bin = V3(0,0,0), n = V3(0,0,0);
    for (let i=0;i<=segs;i++){
      const t = i/segs, p = ringPts[i], tan = tangents[i];
      normal = normal.clone().addScaledVector(tan, -normal.dot(tan));
      if (normal.lengthSq() < 1e-6) normal.set(1,0,0).addScaledVector(tan,-tan.x);
      normal.normalize();
      bin.crossVectors(tan, normal).normalize();
      const r = r0 + (r1-r0)*t;
      col.copy(col0).lerp(col1, t);
      for (let j=0;j<=radialSegs;j++){
        const a = j/radialSegs * Math.PI*2;
        n.set(0,0,0).addScaledVector(normal,Math.cos(a)).addScaledVector(bin,Math.sin(a)).normalize();
        posA.push(p.x + n.x*r, p.y + n.y*r, p.z + n.z*r);
        norA.push(n.x, n.y, n.z);
        uvA.push(t*len*3.2, j/radialSegs);
        colA.push(col.r, col.g, col.b);
      }
    }
    for (let i=0;i<segs;i++) for (let j=0;j<radialSegs;j++){
      const a = i*(radialSegs+1)+j, b = a+radialSegs+1;
      idxA.push(a,b,a+1, b,b+1,a+1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(posA,3));
    geo.setAttribute('normal',   new THREE.Float32BufferAttribute(norA,3));
    geo.setAttribute('uv',       new THREE.Float32BufferAttribute(uvA,2));
    geo.setAttribute('color',    new THREE.Float32BufferAttribute(colA,3));
    geo.setIndex(idxA);
    stemGeos.push(geo);
    // 供 strand() 取節點（插值已取樣點，不再重算弧長）
    const sample = (arr,t)=>{
      const f = Math.max(0,Math.min(1,t))*segs, i = Math.min(segs-1, Math.floor(f));
      return arr[i].clone().lerp(arr[i+1], f-i);
    };
    return {length:len,
            pointAt:t=>sample(ringPts,t),
            tangentAt:t=>sample(tangents,t).normalize()};
  }

  /* 卷鬚：末端螺旋小捲，嫩綠 */
  function tendril(p, dir, outward){
    const pts = [];
    const axis = dir.clone().normalize();
    const side = V3(0,0,0).crossVectors(axis, outward.lengthSq()>0.01?outward:V3(0,1,0));
    if (side.lengthSq() < 1e-4) side.set(1,0,0); side.normalize();
    const up2 = V3(0,0,0).crossVectors(side, axis).normalize();
    const turns = R(2.0,3.2), len = R(0.16,0.30);
    for (let i=0;i<=22;i++){
      const t = i/22, a = t*turns*Math.PI*2;
      const rr = 0.045*(1-t*0.75);
      pts.push(p.clone()
        .addScaledVector(axis, t*len)
        .addScaledVector(side, Math.cos(a)*rr)
        .addScaledVector(up2,  Math.sin(a)*rr));
    }
    addStem(pts, 0.006, 0.0025, STEM_YOUNG, STEM_YOUNG, 5);
  }

  /* ============================================================
     藤蔓主函式：沿曲線長莖 + 節點葉簇 + 果串 + 分枝 + 卷鬚
     o: {r, step, n(每節葉量), size, droop, zone, berry(果串機率),
         branch(分枝機率), out(t,pos,tangent)->Vector3, profile(t)->倍率,
         stemCol:[老,嫩], tendrilEnd}
     ============================================================ */
  function strand(points, o = {}){
    strandCount++;
    const pts = points.map(p => Array.isArray(p) ? V3(p[0],p[1],p[2]) : p.clone());
    const curve = addStem(pts, o.r ?? 0.024, (o.r ?? 0.024)*0.45,
                          (o.stemCol||[STEM_OLD,STEM_YOUNG])[0],
                          (o.stemCol||[STEM_OLD,STEM_YOUNG])[1],
                          o.radialSegs ?? 5);
    if (!curve) return;
    const len = curve.length;
    const step = (o.step ?? 0.155) * 1.18;
    const nodes = Math.max(2, Math.round(len/step));
    const outFn = o.out || (()=> V3(0,0,1));
    for (let i=0;i<=nodes;i++){
      const t = i/nodes;
      const pos = curve.pointAt(t);
      const tan = curve.tangentAt(t);
      const out = outFn(t, pos, tan).clone();
      if (out.lengthSq() < 1e-4) out.set(0,1,0); out.normalize();
      const prof = o.profile ? o.profile(t) : 1;
      if (prof > 0.03){
        leafCluster(pos, tan, out, {
          n: (o.n ?? 3.2) * prof,
          size: (o.size ?? 0.21) * (o.sizeProfile ? o.sizeProfile(t) : 1),
          droop: o.droop, spread: o.spread, zone: o.zoneFn ? o.zoneFn(t) : o.zone,
        });
      }
      if (chance((o.berry ?? 0.055) * density * 0.5) && t > 0.06 && t < 0.97) berryCluster(pos, out);
      else if (chance(0.05)) bud(pos, out);
      // 分枝：短側枝外探垂下，帶自己的葉（深度 1，不遞迴爆炸）
      if (!o.noBranch && chance((o.branch ?? 0.10) * 0.55) && t > 0.1 && t < 0.92){
        const bDir = out.clone().multiplyScalar(R(0.7,1.1))
          .addScaledVector(tan, R(-0.2,0.45)).add(V3(0,R(-0.55,-0.1),0)).normalize();
        const bLen = R(0.32,0.75);
        const bPts = [pos.clone()];
        for (let k=1;k<=3;k++){
          const bt = k/3;
          bPts.push(pos.clone().addScaledVector(bDir, bLen*bt)
            .add(V3(R(-0.04,0.04), -0.16*bt*bt, R(-0.04,0.04))));
        }
        strand(bPts, {r:0.011, step:0.15, n:2.0, size:(o.size??0.21)*0.85,
                      droop:0.55, zone:o.zoneFn ? o.zoneFn(t) : o.zone, berry:0.05, noBranch:true,
                      out:()=>out, stemCol:[STEM_MID,STEM_YOUNG], tendrilEnd:true});
      }
    }
    if (o.tendrilEnd !== false && chance(0.8)){
      const end = curve.pointAt(1), tan = curve.tangentAt(1);
      tendril(end, tan, outFn(1,end,tan));
    }
    return curve;
  }

  /* 垂藤：一條 S 形垂下的藤，葉往尖端漸小，末端卷鬚 */
  function hang(x, y, z, len, o = {}){
    const sway = o.sway ?? R(0.05,0.16), ph = R(0,6.28);
    const pts = [];
    const n = 5;
    for (let i=0;i<=n;i++){
      const t = i/n;
      pts.push(V3(
        x + Math.sin(ph + t*3.4)*sway*t + (o.driftX||0)*t*t,
        y - len*t,
        z + Math.cos(ph*1.3 + t*2.9)*sway*t + (o.driftZ||0)*t*t));
    }
    const out = o.out || V3(R(-0.4,0.4),0,R(-0.4,0.4)).add(V3(0,0.15,0));
    strand(pts, {r:o.r ?? 0.013, step:0.135, n:o.n ?? 2.9, size:o.size ?? 0.185,
                 droop:0.30, zone:o.zone, berry:o.berry ?? 0.05, branch:0.05,
                 out:()=>out, stemCol:[STEM_MID,STEM_YOUNG],
                 sizeProfile:t=> 1.08 - t*0.45,
                 profile:t=> 0.55 + Math.sin(Math.PI*Math.min(1,t*1.12))*0.75});
  }
  /* 垂藤簇：3–6 條長短不一成簇（不要均勻門簾） */
  function hangCluster(x, y, z, o = {}){
    const n = o.n ?? RI(3,6);
    for (let i=0;i<n;i++){
      hang(x + R(-(o.spread??0.22), o.spread??0.22), y + R(-0.04,0.05),
           z + R(-(o.spread??0.22), o.spread??0.22),
           R(o.lenMin ?? 0.7, o.lenMax ?? 1.9), o);
    }
  }

  /* 牆面常春藤叢：多條隨機遊走枝條貼牆爬 + 橢圓衰減的葉面填充 */
  function wallPatch(center, normal, uAxis, o = {}){
    const ru = o.ru ?? 0.9, rv = o.rv ?? 1.1;
    const vAxis = V3(0,0,0).crossVectors(normal, uAxis).normalize();
    const walkers = o.walkers ?? 7;
    for (let w=0; w<walkers; w++){
      let pu = R(-ru,ru)*0.55, pv = -rv*R(0.4,1);       // 多從下往上爬
      let ang = Math.PI/2 + R(-0.7,0.7);                 // 朝上（v 方向）
      const pts = [];
      const steps = RI(6,11);
      for (let i=0;i<=steps;i++){
        pts.push(center.clone()
          .addScaledVector(uAxis, pu).addScaledVector(vAxis, pv)
          .addScaledVector(normal, 0.045 + i*0.004));
        ang += R(-0.55,0.55);
        pu += Math.cos(ang)*R(0.14,0.26);
        pv += Math.sin(ang)*R(0.14,0.26);
        pu = Math.max(-ru*1.15, Math.min(ru*1.15, pu));
        pv = Math.max(-rv*1.15, Math.min(rv*1.15, pv));
      }
      strand(pts, {r:0.016, step:0.15, n:o.n ?? 3.0, size:o.size ?? 0.20,
                   droop:0.22, zone:o.zone, berry:o.berry ?? 0.045, branch:0.06,
                   out:()=>normal, stemCol:[STEM_OLD,STEM_MID]});
    }
    // 葉面填充（密度向中心集中，邊緣疏落成不規則形）
    const fill = Math.round((o.fill ?? 130) * density * 0.62);
    for (let i=0;i<fill;i++){
      const a = R(0,Math.PI*2), rr = Math.pow(rnd(), 0.55);
      const pu = Math.cos(a)*rr*ru, pv = Math.sin(a)*rr*rv;
      const p = center.clone().addScaledVector(uAxis,pu).addScaledVector(vAxis,pv)
        .addScaledVector(normal, R(0.03,0.13)*(1.15-rr*0.6));
      const layer = rr > 0.72 ? 'back' : chance(0.3) ? 'front' : 'mid';
      const dir = uAxis.clone().multiplyScalar(R(-1,1))
        .addScaledVector(vAxis, R(-0.4,1.0))
        .addScaledVector(normal, R(0.25,0.8));
      addLeaf(p, dir, normal, (o.size ?? 0.20)*R(0.8,1.35), layer, o.zone);
    }
  }

  /* ============================================================
     佈置（錨點對齊 index.html）
     ============================================================ */
  const S = A.stair;
  const stairPt = (a,r)=> [S.cx + Math.cos(a)*r, S.cz + Math.sin(a)*r];
  const stairY  = a => S.top * clamp01((a - S.a0)/(S.a1 - S.a0));

  /* ---- 1. 六根柱：雙/三股螺旋纏繞 + 柱頭簇 + 柱腳簇 ---- */
  A.columns.forEach(([cx,cz], ci)=>{
    const front = Math.abs(cz) < 1;                 // 中柱最顯眼，纏最密
    const strandsN = front ? 3 : 2;
    for (let sIdx=0;sIdx<strandsN;sIdx++){
      const phase = ci*1.7 + sIdx*(Math.PI*2/strandsN) + R(-0.4,0.4);
      const turns = R(2.1,3.1) * (sIdx===0 ? 1 : -0.72); // 一股反向交纏
      const y0 = sIdx===0 ? 0.06 : R(0.5,1.6);
      const y1 = sIdx===0 ? R(5.7,6.15) : R(4.2,5.9);
      const pts = [];
      const seg = 26;
      for (let i=0;i<=seg;i++){
        const t = i/seg, a = phase + t*turns*Math.PI*2;
        const rr = A.columnR + 0.055 + Math.sin(t*9+phase)*0.02;
        pts.push(V3(cx + Math.cos(a)*rr, y0 + (y1-y0)*t, cz + Math.sin(a)*rr));
      }
      strand(pts, {r:sIdx===0?0.030:0.019, step:0.15, n:front?3.4:3.0, size:0.215,
                   droop:0.38, berry:0.06, branch:0.09,
                   out:(t,pos)=> V3(pos.x-cx, 0.12, pos.z-cz),
                   profile:t=> 0.75 + Math.sin(Math.PI*t)*0.5});
    }
    // 柱頭葉環 + 垂下短藤
    for (let i=0;i<3;i++){
      const a = R(0,Math.PI*2);
      hang(cx + Math.cos(a)*0.42, R(5.75,6.05), cz + Math.sin(a)*0.42,
           R(0.55,1.25), {out:V3(Math.cos(a),0.1,Math.sin(a)), n:2.6});
    }
    // 柱腳叢（往地面蔓延）
    wallPatch(V3(cx + (cx<0?0.34:-0.34), 0.55, cz + (cz<0?0.2:-0.2)),
              V3(cx<0?1:-1, 0.25, 0).normalize(), V3(0,0,1),
              {ru:0.55, rv:0.6, walkers:4, fill:70, n:2.8, berry:0.05});
  });

  /* ---- 2. 左牆大窗：尖拱雙股 + 兩側垂藤（月光冷色層，不擋玫瑰窗） ---- */
  {
    const Wd = A.window;
    const wx = Wd.x + 0.24;                          // 貼在窗框外側、牆面之前
    // 尖拱參數化（對齊 winShape：半寬1.35、肩1.15、尖2.95，放大 1.13 貼框外）
    const archPt = (side, t, scale)=>{
      // t:0 窗台 → 1 拱尖；side:-1/+1（local x 正負）
      const hw = Wd.halfW*scale;
      if (t < 0.52){                                  // 直邊段
        const lt = t/0.52;
        return V3(wx, Wd.y + Wd.bottom + (Wd.shoulder-Wd.bottom)*lt, Wd.z - side*hw);
      }
      const lt = (t-0.52)/0.48;                       // 尖拱段（二次貝茲）
      const p0 = {x:side*hw, y:Wd.shoulder*scale}, pc = {x:side*hw, y:2.45*scale}, p1 = {x:0, y:Wd.apex*scale};
      const lx = (1-lt)*(1-lt)*p0.x + 2*(1-lt)*lt*pc.x + lt*lt*p1.x;
      const ly = (1-lt)*(1-lt)*p0.y + 2*(1-lt)*lt*pc.y + lt*lt*p1.y;
      return V3(wx, Wd.y + ly, Wd.z - lx);
    };
    [-1,1].forEach(side=>{
      [1.10, 1.22].forEach((scale, k)=>{
        const pts = [];
        for (let i=0;i<=24;i++) pts.push(archPt(side, i/24, scale));
        strand(pts, {r:k===0?0.028:0.017, step:0.145, n:k===0?3.6:2.7, size:0.22,
                     droop:0.30, zone:'cool', berry:0.045, branch:0.08,
                     out:(t,pos)=> V3(1, 0.10, (pos.z-Wd.z)*0.35),
                     profile:t=> 0.65 + Math.sin(Math.PI*Math.min(1,t*1.05))*0.65});
      });
      // 窗肩垂藤簇 + 窗台垂藤
      const shoulder = archPt(side, 0.62, 1.14);
      hangCluster(shoulder.x+0.06, shoulder.y, shoulder.z,
                  {n:4, lenMin:0.8, lenMax:1.9, zone:'cool',
                   out:V3(1,0.05,side*-0.25), spread:0.16});
      const sill = archPt(side, 0.03, 1.12);
      hangCluster(sill.x+0.05, sill.y+0.55, sill.z,
                  {n:3, lenMin:0.35, lenMax:0.8, zone:'cool', out:V3(1,0.1,0), spread:0.14});
    });
    // 窗下牆面叢（藤從窗台往下爬牆）
    wallPatch(V3(wx-0.05, 0.85, Wd.z-0.9), V3(1,0,0), V3(0,0,1),
              {ru:0.85, rv:0.85, walkers:6, fill:120, zone:'cool', berry:0.04});
    wallPatch(V3(wx-0.05, 1.15, Wd.z+1.15), V3(1,0,0), V3(0,0,1),
              {ru:0.7, rv:1.0, walkers:5, fill:100, zone:'cool', berry:0.04});
  }

  /* ---- 3. 弧形樓梯欄杆：纏繞扶手 + 垂掛花綵 + 柱頭簇 ---- */
  {
    // 纏繞內側扶手（小螺旋繞著扶手管）
    const wrapRail = (r, aFrom, aTo, phase, o={})=>{
      const pts = [], seg = 64;
      for (let i=0;i<=seg;i++){
        const t = i/seg, a = aFrom + (aTo-aFrom)*t;
        const [x,z] = stairPt(a, r);
        const cy = stairY(a) + 0.98;
        const wrapA = phase + t*(aTo-aFrom)*r*(Math.PI*2/0.62); // 每 0.62m 繞一圈
        const radial = V3(Math.cos(a),0,Math.sin(a));
        pts.push(V3(x,cy,z)
          .addScaledVector(radial, Math.cos(wrapA)*0.085)
          .add(V3(0, Math.sin(wrapA)*0.085, 0)));
      }
      strand(pts, {r:0.016, step:0.14, n:o.n ?? 3.5, size:0.20, droop:0.5,
                   berry:0.06, branch:0.10, zoneFn:t=> t>0.52 ? 'cool' : 'warm',
                   out:(t,pos)=>{
                     const a = aFrom + (aTo-aFrom)*t;
                     return V3(-Math.cos(a)*0.8, 0.25, -Math.sin(a)*0.8); // 朝房間（內側）
                   }});
    };
    wrapRail(S.rIn+0.09, S.a0+0.03, S.a1-0.03, 0);
    wrapRail(S.rIn+0.09, S.a0+0.25, S.a1-0.45, 2.4, {n:2.2});   // 第二股較疏
    wrapRail(S.rOut-0.09, S.a0+0.03, 152*Math.PI/180, 1.1, {n:2.4}); // 外側扶手
    // 內側垂掛花綵（扶手下方的弧形垂藤，概念圖樓梯邊的垂掛感）
    for (let k=0;k<5;k++){
      const aA = S.a0 + 0.28 + k*0.46, aB = aA + 0.46;
      const pts = [];
      for (let i=0;i<=10;i++){
        const t = i/10, a = aA + (aB-aA)*t;
        const [x,z] = stairPt(a, S.rIn+0.02);
        pts.push(V3(x, stairY(a) + 0.92 - Math.sin(Math.PI*t)*0.30, z));
      }
      strand(pts, {r:0.014, step:0.135, n:3.0, size:0.195, droop:0.62,
                   berry:0.07, branch:0.07,
                   out:(t,pos)=>{ const a=aA+(aB-aA)*t;
                     return V3(-Math.cos(a),0.05,-Math.sin(a)); },
                   profile:t=> 0.6 + Math.sin(Math.PI*t)*0.7});
      const aM = (aA+aB)/2, [mx,mz] = stairPt(aM, S.rIn-0.02);
      hang(mx, stairY(aM)+0.62, mz, R(0.4,0.85),
           {out:V3(-Math.cos(aM),0,-Math.sin(aM)), n:2.5});
    }
    // 樓梯口柱頭簇（烏鴉站的那根只纏下半，不擋鳥）
    [[S.a0-0.01, S.rIn+0.09],[S.a0-0.01, S.rOut-0.09],[S.a1+0.01, S.rIn+0.09]]
    .forEach(([a,r],i)=>{
      const [x,z] = stairPt(a,r), y = stairY(a);
      const pts = [];
      for (let k=0;k<=12;k++){
        const t = k/12, aa = t*Math.PI*3.4 + i*2;
        pts.push(V3(x+Math.cos(aa)*0.14, y+0.06+t*0.72, z+Math.sin(aa)*0.14));
      }
      strand(pts, {r:0.015, step:0.13, n:2.9, size:0.19, droop:0.45, berry:0.07,
                   out:(t,pos)=> V3(pos.x-x,0.15,pos.z-z)});
    });
    // 二樓平台欄杆：纏繞 + 花綵 + 垂藤
    {
      const P = A.platformRail, pts = [], seg = 44;
      for (let i=0;i<=seg;i++){
        const t = i/seg, z = P.z0 + (P.z1-P.z0)*t;
        const wrapA = t*(P.z1-P.z0)*(Math.PI*2/0.6);
        pts.push(V3(P.x + Math.cos(wrapA)*0.085, P.y + Math.sin(wrapA)*0.085, z));
      }
      strand(pts, {r:0.016, step:0.14, n:3.1, size:0.20, droop:0.5, berry:0.06,
                   zone:'cool', out:()=> V3(1,0.22,0)});
      for (let k=0;k<4;k++){
        const zA = P.z0+0.15+k*0.82, zB = zA+0.82, spts = [];
        for (let i=0;i<=9;i++){
          const t = i/9;
          spts.push(V3(P.x+0.05, P.y-0.06-Math.sin(Math.PI*t)*0.28, zA+(zB-zA)*t));
        }
        strand(spts, {r:0.014, step:0.135, n:3.0, size:0.195, droop:0.62,
                      berry:0.07, out:()=>V3(1,0.05,0),
                      profile:t=>0.6+Math.sin(Math.PI*t)*0.7});
        hang(P.x+0.08, P.y-0.36, (zA+zB)/2, R(0.5,1.1), {out:V3(1,0,0), n:2.6});
      }
    }
  }

  /* ---- 4. 右牆畫廊：欄杆纏繞 + 花綵 + 樓板邊垂藤 + 端柱 ---- */
  {
    const G = A.gallery;
    const pts = [], seg = 72;
    for (let i=0;i<=seg;i++){
      const t = i/seg, z = G.z0 + (G.z1-G.z0)*t;
      const wrapA = t*(G.z1-G.z0)*(Math.PI*2/0.62);
      pts.push(V3(G.railX + Math.cos(wrapA)*0.085, G.railY + Math.sin(wrapA)*0.085, z));
    }
    strand(pts, {r:0.016, step:0.14, n:3.6, size:0.20, droop:0.5, berry:0.065,
                 branch:0.10, out:()=>V3(-1,0.22,0)});          // 朝房間
    for (let k=0;k<7;k++){                                       // 花綵垂掛
      const zA = G.z0+0.12+k*1.06, zB = zA+1.06, spts = [];
      for (let i=0;i<=10;i++){
        const t = i/10;
        spts.push(V3(G.railX-0.06, G.railY-0.08-Math.sin(Math.PI*t)*0.34, zA+(zB-zA)*t));
      }
      strand(spts, {r:0.014, step:0.135, n:3.6, size:0.20, droop:0.65,
                    berry:0.075, branch:0.07, out:()=>V3(-1,0.05,0),
                    profile:t=>0.55+Math.sin(Math.PI*t)*0.8});
      if (k%2===0) hang(G.railX-0.10, G.railY-0.44, (zA+zB)/2, R(0.7,1.5),
                        {out:V3(-1,0,0), n:2.7});
    }
    // 樓板下緣垂藤簇（牛腿之間）
    [-2.9,-1.4,0.2,1.8,3.3].forEach(z=>{
      hangCluster(G.edgeX-0.04, G.floorY-0.05, z,
                  {n:RI(3,5), lenMin:0.6, lenMax:1.7, out:V3(-1,0.05,0), spread:0.20});
    });
    // 畫廊兩端柱纏繞
    [G.z0, G.z1].forEach((z,i)=>{
      const p2 = [];
      for (let k=0;k<=14;k++){
        const t = k/14, aa = t*Math.PI*4 + i*2.2;
        p2.push(V3(G.railX+Math.cos(aa)*0.13, 3.18+t*0.82, z+Math.sin(aa)*0.13));
      }
      strand(p2, {r:0.015, step:0.13, n:2.9, size:0.19, droop:0.45, berry:0.07,
                  out:(t,pos)=>V3(pos.x-G.railX,0.15,pos.z-z)});
    });
    // 畫廊上方牆面叢（往天花爬）
    wallPatch(V3(7.86, 5.35, -2.2), V3(-1,0,0), V3(0,0,1),
              {ru:1.15, rv:0.8, walkers:6, fill:130, berry:0.05});
    wallPatch(V3(7.86, 5.5, 3.6), V3(-1,0,0), V3(0,0,1),
              {ru:0.95, rv:0.7, walkers:5, fill:105, berry:0.05});
  }

  /* ---- 5. 大鐘：沿鐘框上緣爬（不擋鐘面數字）+ 右側垂藤 ---- */
  {
    const C = A.clock, pts = [], seg = 40;
    for (let i=0;i<=seg;i++){
      const t = i/seg, a = (198 - t*226) * Math.PI/180;   // 左下→頂→右下
      const rr = C.r + 0.20 + Math.sin(t*17)*0.035;
      pts.push(V3(C.x + Math.cos(a)*rr, C.y + Math.sin(a)*rr, C.z + 0.16));
    }
    strand(pts, {r:0.022, step:0.145, n:3.3, size:0.205, droop:0.42, berry:0.07,
                 branch:0.09,
                 out:(t,pos)=> V3(pos.x-C.x, pos.y-C.y, 0.55),
                 profile:t=> 0.7 + Math.sin(Math.PI*t)*0.55});
    hangCluster(C.x + C.r + 0.28, C.y + 0.55, C.z + 0.22,
                {n:4, lenMin:0.8, lenMax:1.8, out:V3(0.4,0.05,1), spread:0.17});
    hangCluster(C.x - C.r - 0.48, C.y + 1.05, C.z + 0.22,
                {n:3, lenMin:0.5, lenMax:1.0, out:V3(-0.55,0.05,1), spread:0.13});
  }

  /* ---- 6. 樑與牆頂：只在邊緣成簇垂掛，中央留給吊燈（不要花圈） ---- */
  {
    A.beamsX.forEach((bx, bi)=>{
      [-1,1].forEach(side=>{
        // 沿樑側邊、靠牆段爬行
        const pts = [];
        for (let i=0;i<=10;i++){
          const t = i/10, z = side*(3.1 + t*2.7);
          pts.push(V3(bx + (bi%2?0.21:-0.21), A.beamBottomY + 0.16 + Math.sin(t*7+bi)*0.05, z));
        }
        strand(pts, {r:0.018, step:0.15, n:2.9, size:0.20, droop:0.55, berry:0.05,
                     out:()=>V3(bi%2?1:-1, -0.15, 0),
                     profile:t=> 0.45 + t*0.85});
        hangCluster(bx + R(-0.15,0.15), A.beamBottomY + 0.05, side*R(4.6,5.5),
                    {n:RI(3,5), lenMin:0.7, lenMax:2.0, spread:0.26,
                     out:V3(0,0,-side*0.6)});
      });
    });
    // 後牆/前牆頂緣垂掛花綵（稀疏，框住畫面上下緣）
    [-1,1].forEach(side=>{
      const z = side*5.78;
      for (let k=0;k<6;k++){
        const xA = -7.2 + k*2.4, xB = xA + 2.4, pts = [];
        for (let i=0;i<=10;i++){
          const t = i/10;
          pts.push(V3(xA+(xB-xA)*t, 6.08 - Math.sin(Math.PI*t)*0.30, z));
        }
        strand(pts, {r:0.015, step:0.15, n:side<0?2.9:2.3, size:0.20, droop:0.6,
                     berry:0.055, out:()=>V3(0,0.05,-side),
                     profile:t=>0.5+Math.sin(Math.PI*t)*0.75});
        if (k%2===1) hang((xA+xB)/2, 5.80, z - side*0.05, R(0.6,1.4),
                          {out:V3(0,0,-side), n:2.5});
      }
    });
    // 四個天花角落長垂藤（概念圖角落最茂密）
    [[-7.55,-5.55],[7.55,-5.55],[-7.55,5.55],[7.55,5.55]].forEach(([x,z])=>{
      hangCluster(x, 6.25, z, {n:6, lenMin:1.1, lenMax:2.9, spread:0.34,
                               out:V3(x<0?0.7:-0.7, 0.05, z<0?0.7:-0.7)});
    });
  }

  /* ---- 7. 牆角/書架頂/畫框角落 ---- */
  {
    // 四牆角地面往上爬的叢
    wallPatch(V3(-7.86, 1.5, 5.15), V3(1,0,0), V3(0,0,1),
              {ru:0.75, rv:1.5, walkers:7, fill:150, berry:0.05});
    wallPatch(V3(7.86, 1.4, -5.2), V3(-1,0,0), V3(0,0,1),
              {ru:0.7, rv:1.4, walkers:7, fill:140, berry:0.05});
    wallPatch(V3(-6.9, 1.3, -5.86), V3(0,0,1), V3(1,0,0),
              {ru:0.85, rv:1.3, walkers:6, fill:130, zone:'cool', berry:0.045});
    wallPatch(V3(5.2, 5.6, -5.86), V3(0,0,1), V3(1,0,0),
              {ru:1.2, rv:0.65, walkers:5, fill:110, berry:0.055});
    // 書架/櫃頂垂掛（後牆右書架、左哥德櫃、右牆書架）
    const shelfTrail = (x0,x1,y,z,out)=>{
      const pts = [];
      for (let i=0;i<=10;i++){
        const t = i/10;
        pts.push(V3(x0+(x1-x0)*t, y + Math.sin(t*9)*0.05, z));
      }
      strand(pts, {r:0.017, step:0.14, n:3.1, size:0.20, droop:0.6, berry:0.06,
                   out:()=>out});
      for (let i=0;i<4;i++)
        hang(R(Math.min(x0,x1),Math.max(x0,x1)), y-0.05, z + out.z*0.06,
             R(0.5,1.25), {out, n:2.6});
    };
    shelfTrail(4.9, 7.3, 3.72, -5.42, V3(0,0.05,1));
    shelfTrail(-5.1, -3.2, 3.30, -5.42, V3(0,0.05,1));
    // 畫框角落小簇（只佔角，不擋畫）
    const paintingCorner = (x,y,z,out)=>{
      hangCluster(x, y, z, {n:3, lenMin:0.4, lenMax:0.95, out, spread:0.13, n2:2.4});
      leafCluster(V3(x,y,z), V3(0,-1,0), out, {n:7, size:0.20, droop:0.4});
    };
    paintingCorner(-6.72, 5.32, -5.80, V3(0.2,0.05,1));
    paintingCorner(7.80, 5.18, -4.05, V3(-1,0.05,0.2));
    paintingCorner(-3.95, 5.18, 5.80, V3(0.2,0.05,-1));
  }

  /* ---- 8. 地面落葉（柱腳/窗下/樓梯口，講故事用） ---- */
  {
    const spots = [
      ...A.columns.map(([x,z])=>[x*0.93, z*0.93, 0.85]),
      [-6.9,-2.75,1.1],[-3.6,1.5,0.9],[6.6,0.4,1.2],[1.7,-4.6,1.0],
    ];
    const n = Math.round(150*density);
    for (let i=0;i<n;i++){
      const [sx,sz,sr] = spots[RI(0,spots.length-1)];
      const a = R(0,Math.PI*2), rr = Math.pow(rnd(),0.6)*sr;
      const p = V3(sx + Math.cos(a)*rr, 0.014 + R(0,0.012), sz + Math.sin(a)*rr);
      const dir = V3(Math.cos(R(0,6.28)), R(0.02,0.16), Math.sin(R(0,6.28)));
      addLeaf(p, dir, V3(0,1,0), R(0.12,0.20),
              chance(0.4)?'autumn':chance(0.5)?'back':'mid', 'warm');
    }
  }

  /* ============================================================
     建 mesh（3 個 draw call）
     ============================================================ */
  // 葉數上限：等距抽稀（保留各區比例）
  let leafList = leaves;
  if (leafList.length > maxLeaves){
    const stride = leafList.length / maxLeaves, kept = [];
    for (let i=0;i<maxLeaves;i++) kept.push(leafList[Math.floor(i*stride)]);
    leafList = kept;
  }

  const leafMat = new THREE.MeshStandardMaterial({
    ...(leafTex ? {map: leafTex} : {}),
    alphaTest: 0.42,            // 不用 transparent：無排序問題、無白邊
    side: THREE.DoubleSide,
    roughness: 0.92, metalness: 0,
    envMapIntensity: 0.25,
  });
  const windUniform = {value: 0};
  if (wind > 0){
    leafMat.onBeforeCompile = (shader)=>{
      shader.uniforms.uVineTime = windUniform;
      shader.vertexShader = 'uniform float uVineTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
           float vinePh = dot(instanceMatrix[3].xz, vec2(1.71, 2.33))
                        + instanceMatrix[3].y * 1.37;
           float vineSway = sin(uVineTime*1.15 + vinePh)
                          + 0.55*sin(uVineTime*2.3 + vinePh*1.7);
           float vineTip = position.y * position.y;
           transformed.x += vineSway * ${ (0.030*wind).toFixed(4) } * vineTip;
           transformed.z += vineSway * ${ (0.020*wind).toFixed(4) } * vineTip;
         #endif`);
    };
  }

  const leafMesh = new THREE.InstancedMesh(leafGeometry(), leafMat, leafList.length);
  leafMesh.name = 'vine-leaves';
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    const xA = V3(0,0,0), yA = V3(0,0,0), zA = V3(0,0,0), sc = V3(0,0,0);
    leafList.forEach((lf, i)=>{
      yA.copy(lf.dir).normalize();
      zA.copy(lf.out).addScaledVector(yA, -lf.out.dot(yA));
      if (zA.lengthSq() < 1e-4) zA.set(0,0,1).addScaledVector(yA, -yA.z);
      if (zA.lengthSq() < 1e-4) zA.set(1,0,0);
      zA.normalize();
      xA.crossVectors(yA, zA).normalize();
      zA.crossVectors(xA, yA).normalize();
      m.makeBasis(xA, yA, zA);
      q.setFromRotationMatrix(m);
      sc.set(lf.len*0.84*(lf.mirror?-1:1), lf.len, lf.len);
      m.compose(lf.p, q, sc);
      leafMesh.setMatrixAt(i, m);
      leafMesh.setColorAt(i, lf.tint);
    });
  }
  leafMesh.castShadow = false;      // alpha 葉影貴又髒；莖影已足夠（見 md）
  leafMesh.receiveShadow = true;
  leafMesh.frustumCulled = false;   // 全房間分佈，永遠部分可見
  group.add(leafMesh);

  // 莖合併
  let stemTris = 0;
  {
    let vTotal = 0, iTotal = 0;
    stemGeos.forEach(g=>{ vTotal += g.attributes.position.count; iTotal += g.index.count; });
    const posA = new Float32Array(vTotal*3), norA = new Float32Array(vTotal*3);
    const uvA = new Float32Array(vTotal*2), colA = new Float32Array(vTotal*3);
    const idxA = new Uint32Array(iTotal);
    let vOff = 0, iOff = 0;
    stemGeos.forEach(g=>{
      posA.set(g.attributes.position.array, vOff*3);
      norA.set(g.attributes.normal.array,   vOff*3);
      uvA.set(g.attributes.uv.array,        vOff*2);
      colA.set(g.attributes.color.array,    vOff*3);
      const idx = g.index.array;
      for (let i=0;i<idx.length;i++) idxA[iOff+i] = idx[i] + vOff;
      vOff += g.attributes.position.count; iOff += idx.length;
      g.dispose();
    });
    stemTris = iTotal/3;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posA,3));
    geo.setAttribute('normal',   new THREE.BufferAttribute(norA,3));
    geo.setAttribute('uv',       new THREE.BufferAttribute(uvA,2));
    geo.setAttribute('color',    new THREE.BufferAttribute(colA,3));
    geo.setIndex(new THREE.BufferAttribute(idxA,1));
    const stemMat = new THREE.MeshStandardMaterial({
      ...(stemTex ? {map: stemTex} : {}), vertexColors: true,
      roughness: 0.96, metalness: 0, envMapIntensity: 0.18,
    });
    const stemMesh = new THREE.Mesh(geo, stemMat);
    stemMesh.name = 'vine-stems';
    stemMesh.castShadow = true;
    stemMesh.receiveShadow = true;
    stemMesh.frustumCulled = false;
    group.add(stemMesh);
  }

  // 紅果/芽
  {
    const berryGeo = new THREE.SphereGeometry(1, 7, 5);
    const berryMat = new THREE.MeshStandardMaterial({
      roughness: 0.38, metalness: 0, envMapIntensity: 0.5,
      // 無 emissive：果子靠燭光反光亮，不自發光、不進 bloom
    });
    const berryMesh = new THREE.InstancedMesh(berryGeo, berryMat, berries.length);
    berryMesh.name = 'vine-berries';
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V3(0,0,0);
    berries.forEach((b,i)=>{
      sc.set(b.s[0], b.s[1], b.s[2]);
      m.compose(b.p, q, sc);
      berryMesh.setMatrixAt(i, m);
      berryMesh.setColorAt(i, b.tint);
    });
    berryMesh.castShadow = false;
    berryMesh.receiveShadow = true;
    berryMesh.frustumCulled = false;
    group.add(berryMesh);
  }

  return {
    group,
    /* animate 迴圈每幀呼叫：vines.update(t)（t 為秒） */
    update(t){ windUniform.value = t; },
    stats: {
      leaves: leafList.length,
      leavesGenerated: leaves.length,
      berries: berries.length,
      strands: strandCount,
      stemTriangles: stemTris,
      leafTriangles: leafList.length * 16,
      drawCalls: 3,
    },
    dispose(){
      group.traverse(o=>{
        if (o.geometry) o.geometry.dispose();
        if (o.material){ if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
    },
  };
}

export default buildVines;
