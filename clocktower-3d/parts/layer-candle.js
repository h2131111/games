/* ================================================================
   鐘樓公館 3D — 燭台吊燈多層細節零件（parts/layer-candle.js）
   ----------------------------------------------------------------
   做法：在既有燭台 / 燭簇 / 吊燈的原座標上「疊層加強」，不拆舊件、
   不新增任何 PointLight，靠光池 / 牆面光暈 / halo sprite 假光。
   座標對齊 index.html 現況（房間 16×12×6.4）：
     candlestick 六座：(-4.6,0,4.7,3) (7.05,0,4.95,3) (6.9,0,-4.9,3)
       (-3.4,0,-5.2,1) (.2,1.02,-4.9,3 桌上) (-6.6,3.0,-5.4,1 平台，
       stair.top=3.0)
     吊燈兩盞：主燈 (.4,4.55,.4) 環 R1.05＋上環 R.62@y+.55、10 燭；
       樓梯燈 (-4.4,4.85,2.7) 環 R.68、8 燭。
     candleCluster 地面六簇：(-5.15,4.35) (4.05,-4.95) (-6.35,3.15)
       (-3.15,2.75) (7.0,3.85) (-3.55,-5.15)，只加托盤層（簇內蠟燭
       位置是隨機的，不硬對火焰）。
   白點防線：
     - 火焰三層（外暈/中層/內芯）全用琥珀色階，絕無純白；
       emissiveIntensity 封頂 .8（內芯）/.62/.45，roughness ≥ .45。
     - 水晶 emissiveIntensity .28、顏色壓暗的暖金，不進 bloom。
     - 光池/光暈/halo 一律大而柔：opacity ≤ .14、additive、
       depthWrite 關、renderOrder 排在不透明物之後。
     - 所有自建材質 roughness ≥ .32；小件 castShadow=false。
   效能：重複小件（珠/水晶/鏈節/蠟滴/鉚釘/花瓣/紅絨環）全部
   InstancedMesh 合併；火焰三層各 1 個 InstancedMesh，update(t)
   只重算 32×3 個矩陣。零新點光源。
   用法（整合點詳見 layer-candle.md）：
     import {buildLayerCandle} from './parts/layer-candle.js';
     const layerCandle = buildLayerCandle(THREE, scene, M, MAT, box, cyl);
     // animate 內： layerCandle.update(t);
   ================================================================ */

export function buildLayerCandle(THREE, scene, M, MAT, box, cyl) {
  /* ---------- 確定性亂數（同 seed 同長相，截圖可重現） ---------- */
  let seed = 20270102;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const R = (a, b) => a + rnd() * (b - a);

  const root = new THREE.Group();
  root.name = 'layer-candle';
  scene.add(root);
  let count = 0;

  /* ---------- 材質（只用 M 的六色 + 自建封頂材質，不改 M 本身） ---------- */
  const plinthMat = (MAT && MAT.stringer) || M.darkWood;
  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xe2cda0, roughness: .58, metalness: 0,
    emissive: 0x4a2408, emissiveIntensity: .3 });          // 熔蠟暖芯，封頂 .3
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x7a2a0e, roughness: .6, metalness: 0,
    emissive: 0xa83c10, emissiveIntensity: .45 });         // 燭芯餘燼，封頂 .45
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xc9ad72, roughness: .32, metalness: .12,
    emissive: 0x4a2f0d, emissiveIntensity: .28,            // 水晶，封頂 .28
    transparent: true, opacity: .92 });
  /* 火焰三層：外暈深橙 → 中層琥珀 → 內芯金黃，全程無白 */
  const flameMats = [
    new THREE.MeshStandardMaterial({ color: 0xa8430f, roughness: .5, metalness: 0,
      emissive: 0xb34d12, emissiveIntensity: .45,
      transparent: true, opacity: .26, blending: THREE.AdditiveBlending, depthWrite: false }),
    new THREE.MeshStandardMaterial({ color: 0xc46a16, roughness: .48, metalness: 0,
      emissive: 0xcf7418, emissiveIntensity: .62,
      transparent: true, opacity: .48, blending: THREE.AdditiveBlending, depthWrite: false }),
    new THREE.MeshStandardMaterial({ color: 0xdd9a34, roughness: .45, metalness: 0,
      emissive: 0xe09a2e, emissiveIntensity: .8,
      transparent: true, opacity: .72, blending: THREE.AdditiveBlending, depthWrite: false }),
  ];

  /* 柔光貼圖：中心琥珀（非白）→ 透明邊。無 DOM 環境（node 測試）退回純色 */
  function radialTex() {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(232,164,74,.85)');
    gr.addColorStop(.4, 'rgba(214,120,40,.34)');
    gr.addColorStop(1, 'rgba(190,90,26,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const glowTex = radialTex();
  const glowMat = (opacity) => new THREE.MeshBasicMaterial({
    map: glowTex, color: 0xd98a3a, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

  /* ---------- 實例化收集器（世界座標；root 在原點不旋轉） ---------- */
  const inst = { bead: [], redBead: [], crystal: [], stud: [], drip: [],
                 waxDrop: [], link: [], petal: [], wrap: [] };
  const put = (kind, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    inst[kind].push({ p: [x, y, z], s: [sx, sy, sz], r: [rx, ry, rz] });
  const beadAt = (x, y, z, r = .014) => put('bead', x, y, z, r, r, r);
  const crystalAt = (x, y, z, s = 1) =>
    put('crystal', x, y, z, .03 * s, .075 * s, .03 * s, 0, rnd() * 3.14, 0);
  /* 一串垂珠 + 末端水晶滴（吊燈串/臂下吊飾共用） */
  function strand(x, y, z, beads = 3, step = .055, dropScale = 1) {
    for (let i = 0; i < beads; i++) beadAt(x, y - i * step, z, .0135);
    crystalAt(x, y - beads * step - .045, z, dropScale);
  }

  /* ---------- 火焰 / 光池 / halo 登記（update 時呼吸） ---------- */
  const flames = [];   // {x,y,z,s,ph} y 為火焰底部（燭芯頂）
  const pulses = [];   // {mat,base,ph,k} 材質透明度呼吸
  function halo(parent, x, y, z, scale, opacity) {
    const mat = new THREE.SpriteMaterial({ map: glowTex, color: 0xd98a3a,
      transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z); sp.scale.set(scale, scale, 1);
    sp.renderOrder = 5; parent.add(sp); count++;
    pulses.push({ mat, base: opacity, ph: rnd() * 9, k: .18 });
    return sp;
  }
  function poolPlane(x, y, z, size, opacity) {           // 貼地光池
    const mat = glowMat(opacity);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
    m.renderOrder = 2; root.add(m); count++;
    pulses.push({ mat, base: opacity, ph: rnd() * 9, k: .1 });
    return m;
  }
  function wallGlow(x, y, z, ry, size, opacity) {        // 牆面光暈面
    const mat = glowMat(opacity);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * .82), mat);
    m.position.set(x, y, z); m.rotation.y = ry;
    m.renderOrder = 2; root.add(m); count++;
    pulses.push({ mat, base: opacity, ph: rnd() * 9, k: .1 });
    return m;
  }

  /* ---------- 小件 helpers（用傳入的 box/cyl + 自建 mesh） ---------- */
  function C(rt, rb, h, mat, x, y, z, seg, parent) {
    const m = cyl(rt, rb, h, mat, x, y, z, seg, parent); count++; return m;
  }
  function B(w, h, d, mat, x, y, z, ry, parent) {
    const m = box(w, h, d, mat, x, y, z, ry, parent); count++; return m;
  }
  function mesh(geo, mat, parent, x, y, z, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
    m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false;
    parent.add(m); count++; return m;
  }
  /* 動態實例組：同幾何+同材質的小件自動合併成一個 InstancedMesh。
     parent 只會是 root 或位置已定的群組（不旋轉），故世界座標 =
     parent.position + 局部座標。 */
  const dyn = new Map(); const matIds = new WeakMap(); let matSeq = 0;
  const matId = m => { if (!matIds.has(m)) matIds.set(m, ++matSeq); return matIds.get(m); };
  function dynPut(key, makeGeo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    if (!dyn.has(key)) dyn.set(key, { geo: makeGeo(), mat, list: [] });
    dyn.get(key).list.push({ p: [x, y, z], s: [sx, sy, sz], r: [rx, ry, rz] });
  }
  const unitSphere = () => new THREE.SphereGeometry(1, 14, 11);
  const torus = (parent, rad, tube, mat, x, y, z, o = {}) => {
    const ratio = Math.round(tube / rad * 200) / 200;   // 管徑比相同者共用幾何
    dynPut(`torus|${matId(mat)}|${ratio}`,
           () => new THREE.TorusGeometry(1, ratio, 8, 40), mat,
           parent.position.x + x, parent.position.y + y, parent.position.z + z,
           rad, rad, rad, o.rx === undefined ? Math.PI / 2 : o.rx, o.ry || 0, o.rz || 0);
  };
  const ball = (parent, r, mat, x, y, z, s) => {
    const sc = s || [1, 1, 1];
    dynPut(`ball|${matId(mat)}`, unitSphere, mat,
           parent.position.x + x, parent.position.y + y, parent.position.z + z,
           r * sc[0], r * sc[1], r * sc[2]);
  };
  const lathe = (parent, pts, mat, x, y, z, seg = 26, cast = true) =>
    mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], .001), p[1])), seg),
         mat, parent, x, y, z, { cast });
  function tube(parent, pts, r, mat) {                   // 彎臂/輻條（多段曲線）
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    return mesh(new THREE.TubeGeometry(curve, 16, r, 7), mat, parent, 0, 0, 0, { cast: true });
  }

  /* ================================================================
     單支蠟燭的杯組（燭台/吊燈共用）
     g=父群組，o=[ox,oy,oz] 群組世界原點，(lx,ly,lz)=燭底局部座標，
     candleR=既有蠟身半徑，top=蠟頂局部 y，s=整體縮放
     層：滴蠟盤 lathe / 盤緣鑲邊 torus / 盤緣花瓣 / 燭杯筒 / 杯口環 /
         杯身珠圈 / 熔蠟頂盤 / 熔邊環 / 蠟身熔滴×4+滴珠 / 盤上蠟池 /
         燭芯（微傾）/ 餘燼 / 三層火焰登記
     ================================================================ */
  function candleCup(g, o, lx, ly, lz, candleR, top, s = 1) {
    const wx = o[0] + lx, wy = o[1] + ly, wz = o[2] + lz;
    dynPut('pan', () => new THREE.LatheGeometry(                               // 滴蠟盤
      [[.001, 0], [.068, 0], [.096, .016], [.1, .03], [.07, .04], [.001, .042]]
        .map(p => new THREE.Vector2(p[0], p[1])), 22),
      M.brassOld, wx, wy - .045, wz, s, 1, s);
    torus(g, .096 * s, .011, M.brass, lx, ly - .013, lz);                        // 盤緣鑲邊
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;                 // 盤緣花瓣
      put('petal', wx + Math.cos(a) * .1 * s, wy - .02, wz + Math.sin(a) * .1 * s,
          .03 * s, .01, .017 * s, 0, -a, 0); }
    dynPut('socket', () => new THREE.CylinderGeometry(1, .81, 1, 16),            // 燭杯筒
      M.brass, wx, wy + .02, wz, .062 * s, .085, .062 * s);
    torus(g, .06 * s, .01, M.brassOld, lx, ly + .062, lz);                       // 杯口環
    torus(g, .056 * s, .008, M.iron, lx, ly - .018, lz);                         // 杯腳鐵環
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2;               // 杯身珠圈
      put('stud', wx + Math.cos(a) * .064 * s, wy + .02, wz + Math.sin(a) * .064 * s,
          .0105, .0105, .0105); }
    dynPut('melt', () => new THREE.CylinderGeometry(1, 1.12, 1, 14),             // 熔蠟頂盤
      waxMat, wx, o[1] + top + .004, wz, candleR + .008, .02, candleR + .008);
    torus(g, candleR + .004, .008, waxMat, lx, top + .013, lz);                  // 熔邊環
    for (let i = 0; i < 4; i++) {                                                // 蠟身熔滴
      const a = rnd() * Math.PI * 2, len = R(.05, .17);
      const dx = wx + Math.cos(a) * (candleR + .002), dz = wz + Math.sin(a) * (candleR + .002);
      put('drip', dx, o[1] + top - len / 2, dz, .0085, len / 2, .0085);
      put('waxDrop', dx, o[1] + top - len, dz, .011, .014, .011); }
    const pa = rnd() * Math.PI * 2;                                              // 盤上蠟池
    ball(g, .032 * s, waxMat, lx + Math.cos(pa) * .055 * s, ly - .008,
         lz + Math.sin(pa) * .055 * s, [1, .32, 1]);
    dynPut('wick', () => new THREE.CylinderGeometry(1, 1, 1, 6),                 // 燭芯（微傾）
      M.iron, wx, o[1] + top + .032, wz, .0055, .042, .0055, 0, 0, .16);
    ball(g, .009, emberMat, lx + .007, top + .052, lz);                          // 餘燼
    flames.push({ x: wx + .008, y: o[1] + top + .045, z: wz, s, ph: rnd() * 9 });
  }

  /* ================================================================
     燭台加強（貼既有 candlestick 座標；既有臂沿 x 軸，故不旋轉）
     層：紅絨墊 / 木座盤 / 階梯銅盤×2 / 盤緣珠環+鉚釘 / 三爪腳 /
         車木莖 lathe / 莖節環×4 / 中節銅球 / 紅絨流蘇 /
         彎臂主管+副捲管+捲渦+葉飾×2+臂下水晶串（左右）/
         中柱捲飾×3 / 每燭杯組 / 光池×2 / 牆面光暈 / halo
     ================================================================ */
  function stick(x, y, z, n, wall, poolScale = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z); root.add(g);
    const o = [x, y, z];
    C(.305, .325, .018, M.red, 0, .009, 0, 30, g);                               // 紅絨墊
    C(.272, .29, .03, plinthMat, 0, .024, 0, 30, g);                             // 木座盤
    torus(g, .282, .012, M.brassOld, 0, .04, 0);                                 // 木盤鑲邊
    C(.248, .262, .026, M.brassOld, 0, .05, 0, 30, g);                           // 階梯銅盤下
    C(.205, .22, .022, M.brass, 0, .072, 0, 30, g);                              // 階梯銅盤上
    torus(g, .192, .014, M.brass, 0, .086, 0);                                   // 盤緣珠環
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2;               // 盤緣鉚釘
      put('stud', x + Math.cos(a) * .238, y + .058, z + Math.sin(a) * .238, .012, .012, .012); }
    [Math.PI / 2, Math.PI / 2 + 2.09, Math.PI / 2 + 4.19].forEach(a => {        // 三爪腳
      const fx = Math.cos(a) * .215, fz = Math.sin(a) * .215;
      B(.13, .034, .062, M.iron, fx, .02, fz, -a, g);
      ball(g, .032, M.brassOld, Math.cos(a) * .272, .026, Math.sin(a) * .272, [1, .72, 1]); });
    lathe(g, [[.078, .07], [.052, .12], [.044, .2], [.072, .3], [.05, .38],       // 車木莖
              [.042, .46], [.066, .54], [.046, .6], [.056, .64]], M.brass, 0, 0, 0);
    [.13, .46, .58].forEach(cy => torus(g, cy === .46 ? .058 : .064, .013, M.brassOld, 0, cy, 0));
    ball(g, .072, M.brass, 0, .3, 0, [1, 1.28, 1], true);                        // 中節銅球
    torus(g, .07, .011, M.iron, 0, .3, 0);                                       // 球腰鐵環
    const tassel = mesh(new THREE.ConeGeometry(.034, .13, 10), M.red, g, 0, .4, .1, { rx: Math.PI });
    tassel.castShadow = false;                                                   // 紅絨流蘇
    beadAt(x, y + .475, z + .1, .016);
    const offs = n === 1 ? [[0, .72]] : [[-.24, .58], [0, .78], [.24, .58]];
    offs.forEach(([ox, oy]) => {
      if (ox) {
        const sx = Math.sign(ox);
        tube(g, [[0, .44, 0], [sx * .1, .395, .018], [sx * .19, .44, .01], [ox, .545, 0]],
             .019, M.brass);                                                     // 彎臂主管
        tube(g, [[0, .505, .04], [sx * .11, .465, .048], [sx * .2, .515, .04], [ox, .565, .018]],
             .0105, M.brassOld);                                                 // 副捲管
        torus(g, .046, .011, M.brassOld, sx * .135, .435, .058, { rx: 0, seg: 22 }); // 捲渦
        [.13, .185].forEach((lx2, i) => {                                        // 臂上葉飾
          const leaf = mesh(new THREE.ConeGeometry(.027, .095, 8), M.brassOld, g,
                            sx * lx2, .455 + i * .028, .032, { rz: sx * -1.05, s: [1, 1, .38] });
          leaf.castShadow = false; });
        strand(x + sx * .17, y + .415, z + .01, 3, .05, .9);                     // 臂下水晶串
        put('redBead', x + sx * .17, y + .445, z + .01, .015, .015, .015);
      } else {
        for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5;        // 中柱捲飾
          torus(g, .04, .01, M.brassOld, Math.cos(a) * .068, oy - .1, Math.sin(a) * .068,
                { rx: 0, ry: -a + Math.PI / 2, seg: 20 }); }
      }
      candleCup(g, o, ox, oy, 0, .045, oy + .3, 1);
    });
    poolPlane(x, y + .006, z, 1.85 * poolScale, .12);                            // 貼地光池（外）
    poolPlane(x, y + .01, z, .95 * poolScale, .11);                              // 貼地光池（內）
    if (wall) wallGlow(wall[0], y + 1.02, wall[1], wall[2], 2.7, .1);           // 牆面光暈
    halo(g, 0, n === 1 ? .98 : 1.06, 0, n === 1 ? .95 : 1.2, .13);
  }

  /* ================================================================
     燭簇托盤層（貼既有 candleCluster 座標）
     層：紅絨墊 / 銅托盤 lathe / 盤緣鑲邊 / 內圈環 / 盤緣鉚釘 /
         雙側提把環 / 光池 / halo
     ================================================================ */
  function clusterTray(x, y, z, spread) {
    const g = new THREE.Group(); g.position.set(x, y, z); root.add(g);
    C(spread + .31, spread + .35, .016, M.red, 0, .008, 0, 30, g);
    lathe(g, [[.001, 0], [spread + .1, 0], [spread + .19, .02], [spread + .21, .038],
              [spread + .12, .046], [.001, .048]], M.brassOld, 0, .01, 0, 32);
    torus(g, spread + .205, .014, M.brass, 0, .05, 0, { seg: 44 });
    torus(g, spread + .07, .008, M.iron, 0, .036, 0, { seg: 40 });
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2;
      put('stud', x + Math.cos(a) * (spread + .205), y + .05, z + Math.sin(a) * (spread + .205),
          .0115, .0115, .0115); }
    [-1, 1].forEach(sd => torus(g, .052, .012, M.brass, sd * (spread + .26), .055, 0,
                                { rx: 0, ry: Math.PI / 2, seg: 22 }));
    poolPlane(x, y + .005, z, (spread + .55) * 2.7, .11);
    halo(g, 0, .52, 0, 1.35, .1);
  }

  /* ================================================================
     吊燈加強（貼既有兩盞吊燈座標）
     層：主環上下鑲邊×2 / 內外副環 / 環緣鉚釘 / 環下花瓣 /
         紅絨環段 / 彎輻條×n / 中心車木吊墜 lathe+銅球+大水晶滴 /
         每燭杯組 / 燭間垂珠串（垂弧+中點水晶）/ 燭下垂串 /
         內圈珠環+水晶 / 上環鑲邊+鉚釘 / 上下環斜珠串 /
         鏈節（交錯環）/ 天花吊罩 lathe+頸環 / 地面光池 /
         天花光暈面 / 牆面光暈（選配）/ halo×2
     ================================================================ */
  function chandelier(cx, cy, cz, rad, n, upperRad, upperY, floorPoolY, wall) {
    const g = new THREE.Group(); g.position.set(cx, cy, cz); root.add(g);
    const o = [cx, cy, cz];
    torus(g, rad, .02, M.brass, 0, .058, 0, { seg: 56 });                        // 主環上鑲邊
    torus(g, rad, .02, M.brass, 0, -.058, 0, { seg: 56 });                       // 主環下鑲邊
    torus(g, rad - .1, .013, M.brassOld, 0, -.03, 0, { seg: 52 });               // 內副環
    torus(g, rad + .085, .011, M.brassOld, 0, -.015, 0, { seg: 56 });            // 外副環
    const studN = Math.round(rad * 38);
    for (let i = 0; i < studN; i++) { const a = i / studN * Math.PI * 2;         // 環緣鉚釘
      put('stud', cx + Math.cos(a) * (rad + .085), cy - .015, cz + Math.sin(a) * (rad + .085),
          .013, .013, .013); }
    for (let i = 0; i < n * 3; i++) { const a = i / (n * 3) * Math.PI * 2;       // 環下花瓣
      put('petal', cx + Math.cos(a) * rad, cy - .082, cz + Math.sin(a) * rad,
          .042, .013, .024, 0, -a, 0); }
    for (let i = 0; i < n; i += 2) { const a = (i + .5) / n * Math.PI * 2;       // 紅絨環段
      put('wrap', cx + Math.cos(a) * rad, cy, cz + Math.sin(a) * rad,
          .105, .088, .135, 0, -a, 0); }
    for (let i = 0; i < n; i++) {                                                // 彎輻條 + 燭杯組
      const a = i / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      tube(g, [[0, -.02, 0], [ca * rad * .52, -.17, sa * rad * .52],
               [ca * rad * .86, -.1, sa * rad * .86], [ca * rad, -.015, sa * rad]],
           .0145, M.brassOld);
      candleCup(g, o, ca * rad, .03, sa * rad, .032, .29, .92);
      strand(cx + ca * rad, cy - .11, cz + sa * rad, 2, .052, .95);              // 燭下垂串
    }
    for (let i = 0; i < n; i++) {                                                // 燭間垂珠串
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      for (let k = 1; k <= 7; k++) {
        const f = k / 8, a = a0 + (a1 - a0) * f;
        beadAt(cx + Math.cos(a) * (rad - .02), cy - .1 - Math.sin(f * Math.PI) * .17,
               cz + Math.sin(a) * (rad - .02), .0145); }
      const am = (a0 + a1) / 2;
      crystalAt(cx + Math.cos(am) * (rad - .02), cy - .36, cz + Math.sin(am) * (rad - .02), 1.05);
      put('redBead', cx + Math.cos(am) * (rad - .02), cy - .285, cz + Math.sin(am) * (rad - .02),
          .016, .016, .016);
    }
    const innerN = n * 3;                                                        // 內圈珠環
    for (let i = 0; i < innerN; i++) {
      const a = i / innerN * Math.PI * 2;
      beadAt(cx + Math.cos(a) * (rad - .24), cy - .26 + Math.sin(a * n) * .035,
             cz + Math.sin(a) * (rad - .24), .013);
      if (i % 3 === 0) crystalAt(cx + Math.cos(a) * (rad - .24), cy - .36,
                                 cz + Math.sin(a) * (rad - .24), .9);
    }
    lathe(g, [[.052, .3], [.085, .18], [.05, .06], [.095, -.08], [.055, -.2],     // 中心吊墜
              [.08, -.3], [.03, -.38]], M.brass, 0, 0, 0, 22);
    ball(g, .078, M.brassOld, 0, -.14, 0, [1, 1.15, 1], true);
    torus(g, .082, .011, M.iron, 0, -.14, 0, { seg: 26 });
    put('redBead', cx, cy - .43, cz, .024, .024, .024);
    crystalAt(cx, cy - .56, cz, 1.9);                                            // 大水晶滴
    /* 上環 + 上下斜珠串 */
    torus(g, upperRad, .021, M.brassOld, 0, upperY, 0, { seg: 44 });
    torus(g, upperRad, .013, M.brass, 0, upperY + .042, 0, { seg: 44 });
    torus(g, upperRad - .07, .01, M.iron, 0, upperY - .03, 0, { seg: 40 });
    const upStudN = Math.round(upperRad * 44);
    for (let i = 0; i < upStudN; i++) { const a = i / upStudN * Math.PI * 2;
      put('stud', cx + Math.cos(a) * upperRad, cy + upperY + .042, cz + Math.sin(a) * upperRad,
          .011, .011, .011); }
    for (let i = 0; i < n; i++) {
      const aTop = (i + .5) / n * Math.PI * 2, aBot = i / n * Math.PI * 2;
      const p0 = [cx + Math.cos(aTop) * upperRad, cy + upperY - .02, cz + Math.sin(aTop) * upperRad];
      const p1 = [cx + Math.cos(aBot) * rad, cy + .01, cz + Math.sin(aBot) * rad];
      for (let k = 1; k <= 6; k++) {
        const f = k / 7;
        beadAt(p0[0] + (p1[0] - p0[0]) * f,
               p0[1] + (p1[1] - p0[1]) * f - Math.sin(f * Math.PI) * .045,
               p0[2] + (p1[2] - p0[2]) * f, .013); }
      strand(p0[0], p0[1] - .03, p0[2], 2, .05, .85);
    }
    /* 鏈節（交錯鐵環，包住既有鐵桿）+ 天花吊罩 */
    for (let ly = cy + upperY + .12; ly < 6.24; ly += .074) {
      const flip = Math.round((ly - cy) / .074) % 2;
      put('link', cx, ly, cz, 1, 1, 1, 0, flip * Math.PI / 2, 0);
    }
    lathe(g, [[.001, 0], [.17, 0], [.2, -.05], [.11, -.14], [.058, -.2]],
          M.brassOld, 0, 6.4 - cy, 0, 26);                                       // 天花吊罩
    torus(g, .075, .014, M.brass, 0, 6.16 - cy, 0, { seg: 24 });                 // 吊罩頸環
    torus(g, .13, .01, M.iron, 0, 6.3 - cy, 0, { seg: 28 });
    /* 假光：地面光池 / 天花光暈 / 牆面光暈 / halo */
    poolPlane(cx, floorPoolY, cz, rad * 4.3, .1);
    poolPlane(cx, floorPoolY + .012, cz, rad * 2.5, .1);
    const ceilMat = glowMat(.075);
    const ceilGlow = new THREE.Mesh(new THREE.PlaneGeometry(rad * 3.1, rad * 3.1), ceilMat);
    ceilGlow.rotation.x = Math.PI / 2; ceilGlow.position.set(cx, 6.33, cz);
    ceilGlow.renderOrder = 2; root.add(ceilGlow); count++;
    pulses.push({ mat: ceilMat, base: .075, ph: rnd() * 9, k: .1 });
    if (wall) wallGlow(wall[0], cy + .3, wall[1], wall[2], 3.6, .075);
    halo(g, 0, .28, 0, rad * 2.7, .12);
    halo(g, 0, .05, 0, rad * 1.5, .1);
  }

  /* ---------- 佈置（座標見檔頭；牆面光暈貼牆內側 .14） ---------- */
  stick(-4.6, 0, 4.7, 3, [-4.6, 5.86, Math.PI]);
  stick(7.05, 0, 4.95, 3, [7.86, 4.95, -Math.PI / 2]);
  stick(6.9, 0, -4.9, 3, [6.9, -5.86, 0]);
  stick(-3.4, 0, -5.2, 1, [-3.4, -5.86, 0]);
  stick(.2, 1.02, -4.9, 3, [.2, -5.86, 0], .62);          // 餐桌上，光池縮小
  stick(-6.6, 3.0, -5.4, 1, [-6.6, -5.86, 0]);            // 二樓平台（stair.top=3.0）

  clusterTray(-5.15, 0, 4.35, .4);
  clusterTray(4.05, 0, -4.95, .38);
  clusterTray(-6.35, 0, 3.15, .32);
  clusterTray(-3.15, 0, 2.75, .3);
  clusterTray(7.0, 0, 3.85, .28);
  clusterTray(-3.55, 0, -5.15, .3);

  chandelier(.4, 4.55, .4, 1.05, 10, .62, .55, .09, null);        // 主燈（光池在地毯上）
  chandelier(-4.4, 4.85, 2.7, .68, 8, .34, .44, .02, [-7.86, 2.7, Math.PI / 2]); // 樓梯燈

  /* ---------- 實例化小件落地 ---------- */
  const sphereGeo = new THREE.SphereGeometry(1, 10, 8);
  const instDefs = [
    ['bead', sphereGeo, M.brass], ['redBead', sphereGeo, M.red],
    ['stud', sphereGeo, M.brassOld], ['petal', sphereGeo, M.brassOld],
    ['drip', sphereGeo, waxMat], ['waxDrop', sphereGeo, waxMat],
    ['crystal', new THREE.OctahedronGeometry(1), crystalMat],
    ['link', new THREE.TorusGeometry(.044, .0105, 6, 14), M.iron],
    ['wrap', new THREE.BoxGeometry(1, 1, 1), M.red],
  ];
  const dummy = new THREE.Object3D();
  instDefs.forEach(([kind, geo, mat]) => {
    const list = inst[kind];
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      dummy.position.set(it.p[0], it.p[1], it.p[2]);
      dummy.rotation.set(it.r[0], it.r[1], it.r[2]);
      dummy.scale.set(it.s[0], it.s[1], it.s[2]);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    });
    im.castShadow = false; im.receiveShadow = kind === 'wrap';
    im.frustumCulled = false; root.add(im);
    count += list.length;
  });
  dyn.forEach(({ geo, mat, list }) => {                   // 動態實例組落地
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      dummy.position.set(it.p[0], it.p[1], it.p[2]);
      dummy.rotation.set(it.r[0], it.r[1], it.r[2]);
      dummy.scale.set(it.s[0], it.s[1], it.s[2]);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    });
    im.castShadow = false; im.receiveShadow = true;
    im.frustumCulled = false; root.add(im);
    count += list.length;
  });

  /* ---------- 火焰三層（各 1 個 InstancedMesh，淚滴 lathe） ---------- */
  const flameGeo = new THREE.LatheGeometry(
    [[.001, 0], [.6, .05], [1, .26], [.8, .52], [.44, .8], [.001, 1]]
      .map(p => new THREE.Vector2(p[0], p[1])), 12);
  const flameLayers = [   // [半徑, 高度, 相位偏移]
    [.052, .27, 0], [.034, .195, 1.3], [.019, .12, 2.6],
  ].map(([fr, fh, phOff], li) => {
    const im = new THREE.InstancedMesh(flameGeo, flameMats[li], flames.length);
    im.castShadow = false; im.receiveShadow = false;
    im.frustumCulled = false; im.renderOrder = 6 + li;
    root.add(im); count += flames.length;
    return { im, fr, fh, phOff };
  });

  /* ---------- update(t)：火焰呼吸 + 光暈脈動（t 為秒） ---------- */
  function update(t) {
    flameLayers.forEach(({ im, fr, fh, phOff }) => {
      flames.forEach((f, i) => {
        const br = Math.sin(t * 7.3 + f.ph + phOff) * .09
                 + Math.sin(t * 13.7 + f.ph * 2.1 + phOff) * .045;
        const sway = Math.sin(t * 5.1 + f.ph + phOff * .7) * .012;
        dummy.position.set(f.x + sway, f.y, f.z + sway * .6);
        dummy.rotation.set(sway * 2.2, 0, -sway * 3);
        dummy.scale.set(fr * f.s * (1 - br * .7), fh * f.s * (1 + br), fr * f.s * (1 - br * .7));
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    });
    pulses.forEach(p => { p.mat.opacity = p.base * (1 + Math.sin(t * 4.6 + p.ph) * p.k); });
  }
  update(0);   // 先擺好火焰矩陣，整合者不呼叫 update 也不會缺火

  return { count, update };
}
