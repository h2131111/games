/* 鐘樓公館・大鐘多層細節層（疊加層，不取代 index.html 既有大鐘）
   座標基準：既有 clockG 在 (1.7, 4.05, -5.82)，鐘面半徑 1.55，鐘面 z=+0.02（local），
   外框 torus 半徑 1.55 / 管徑 .14（正面 z≈+0.14），指針 z=.07~.12（背面 z≈.0525）。
   本層所有鐘面浮雕正面都壓在 z<=.048，指針掃過不會穿模；
   不碰會動的指針/鐘擺本體（簽名沒傳入它們的參照，靜態飾件黏上去會脫節），
   只做靜態層：襯板、鑲邊、齒飾、珠串、刻度、羅馬字鑲線、副盤、中心寶石、
   冠飾盾牌、側垂鏈、齒輪軸承蓋、鐘箱框、磨損貼花。
   白點防線：所有小亮件材質 clone 後 roughness>=.32、emissiveIntensity<=.05、不用純白。 */

export function buildLayerClock(THREE, scene, M, MAT, box, cyl) {
  let count = 0;
  const CX = 1.7, CY = 4.05, CZ = -5.82; // 既有 clockG 位置
  const g = new THREE.Group();
  g.position.set(CX, CY, CZ);
  scene.add(g);

  /* ---------- 材質（clone 後守白點防線） ---------- */
  const cloneMat = (base, color, roughness, emissive, emissiveIntensity) => {
    const m = base.clone();
    if (color !== undefined) m.color = new THREE.Color(color);
    m.roughness = Math.max(0.32, roughness);
    if (emissive !== undefined) m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = Math.min(0.05, emissiveIntensity || 0);
    return m;
  };
  const brassHi  = cloneMat(M.brass,    0xcfa14e, 0.36, 0x2a1a05, 0.03); // 小亮件：粗糙度拉高防白點
  const brassOld = cloneMat(M.brassOld, 0x96702f, 0.52, 0x1d1204, 0.02);
  const ironDark = cloneMat(M.iron,     0x2e3038, 0.58, 0x000000, 0);
  const darkWood = cloneMat(M.darkWood, 0x4a3018, 0.82, 0x000000, 0);
  const velvet   = cloneMat(M.velvetPurple, 0x3d1e4a, 0.96, 0x12061c, 0.02);
  const creamIn  = cloneMat(M.cream,    0xd8c49c, 0.86, 0x201605, 0.02); // 非純白
  const railMat  = cloneMat(MAT.rail,     undefined, 0.36, 0x000000, 0);
  const stringerMat = cloneMat(MAT.stringer, undefined, 0.56, 0x000000, 0);
  const ruby = new THREE.MeshStandardMaterial({
    color: 0x711426, roughness: 0.34, metalness: 0.15,
    emissive: 0x30040c, emissiveIntensity: 0.05, flatShading: true });
  const decalRust = new THREE.MeshStandardMaterial({
    color: 0x4a2c18, roughness: 0.92, metalness: 0.05,
    emissiveIntensity: 0, transparent: true, opacity: 0.42, depthWrite: false });
  const decalVerdi = new THREE.MeshStandardMaterial({
    color: 0x40584c, roughness: 0.92, metalness: 0.05,
    emissiveIntensity: 0, transparent: true, opacity: 0.38, depthWrite: false });
  const decalSoot = new THREE.MeshStandardMaterial({
    color: 0x1d140d, roughness: 0.95, metalness: 0.0,
    emissiveIntensity: 0, transparent: true, opacity: 0.34, depthWrite: false });

  /* ---------- 小工具 ---------- */
  function add(geo, mat, x, y, z, parent = g, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); count++;
    return m;
  }
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(),
        _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  /* items: {p:[x,y,z], r:[rx,ry,rz], s:[sx,sy,sz]} */
  function inst(geo, mat, items, parent = g, shadow = true) {
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it, i) => {
      _e.set(it.r ? it.r[0] : 0, it.r ? it.r[1] : 0, it.r ? it.r[2] : 0);
      _q.setFromEuler(_e);
      _v.set(it.p[0], it.p[1], it.p[2]);
      _s.set(it.s ? it.s[0] : 1, it.s ? it.s[1] : 1, it.s ? it.s[2] : 1);
      _m4.compose(_v, _q, _s);
      im.setMatrixAt(i, _m4);
    });
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = shadow; im.receiveShadow = true;
    parent.add(im); count += items.length;
    return im;
  }
  const ring = (R, tube, mat, z, parent = g, arc) =>
    add(new THREE.TorusGeometry(R, tube, 10, arc ? 64 : 96, arc), mat, 0, 0, z, parent);
  const disc = (r, depth, mat, x, y, z, parent = g, seg = 48) => {
    const m = cyl(r, r, depth, mat, x, y, z, seg, parent);
    m.rotation.x = Math.PI / 2; count++;
    return m;
  };
  /* 確定性偽隨機（磨損分布每次載入一致） */
  let seed = 20270102;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

  /* ================================================================
     第 1 層：陰影襯板（絲絨暈圈 + 深木盤 + 鐵/銅壓邊 + 扇貝邊）
     既有外框 torus 在 r=1.74、冠飾尖刺在 r≈1.82~2.08 z=-.02，本層全退到其後。
     ================================================================ */
  disc(1.93, 0.05, velvet,   0, 0, -0.15);          // 絲絨暈圈（最外、最暗）
  disc(1.86, 0.07, darkWood, 0, 0, -0.125);         // 深木襯盤
  ring(1.90, 0.035, brassOld, -0.10);               // 銅壓邊
  ring(1.80, 0.022, ironDark, -0.075);              // 鐵壓邊
  { // 扇貝邊：48 顆壓扁半球沿 r=1.93，銅/木交替
    const a = [], b = [];
    for (let i = 0; i < 48; i++) {
      const p = i / 48 * Math.PI * 2;
      const it = { p: [Math.cos(p) * 1.93, Math.sin(p) * 1.93, -0.14], s: [1, 1, 0.45] };
      (i % 2 ? a : b).push(it);
    }
    inst(new THREE.SphereGeometry(0.075, 10, 8), brassOld, a);
    inst(new THREE.SphereGeometry(0.075, 10, 8), darkWood, b);
  }

  /* ================================================================
     第 2 層：齒飾環（72 齒，退在既有外框之後探出齒尖）+ 下半垂墜錐
     ================================================================ */
  {
    const teeth = [];
    for (let i = 0; i < 72; i++) {
      const p = i / 72 * Math.PI * 2;
      teeth.push({ p: [Math.cos(p) * 1.80, Math.sin(p) * 1.80, -0.055],
                   r: [0, 0, p - Math.PI / 2] });
    }
    inst(new THREE.BoxGeometry(0.075, 0.16, 0.07), brassOld, teeth);
    const drops = []; // 下半部四支垂墜錐（避開正下方鐘擺動線）
    [-125, -105, -75, -55].forEach(deg => {
      const p = deg * Math.PI / 180;
      drops.push({ p: [Math.cos(p) * 1.96, Math.sin(p) * 1.96, -0.02],
                   r: [0, 0, p - Math.PI / 2] });
    });
    inst(new THREE.ConeGeometry(0.055, 0.20, 8), brassHi, drops);
    const dropBeads = drops.map(d => ({ p: [d.p[0] * 1.045, d.p[1] * 1.045, -0.02] }));
    inst(new THREE.SphereGeometry(0.032, 10, 8), brassOld, dropBeads);
  }

  /* ================================================================
     第 3 層：外框鑲邊三線（貼在既有 rim 弧面上）+ 內緣珠串
     rim 中心圓 r=1.55 管徑 .14：r=1.55 處正面 z=.14，r=1.44 處 z≈.085。
     既有珠串在 r=1.63、內環在 r=1.34，本層珠串改走 r=1.405 不重疊。
     ================================================================ */
  ring(1.55, 0.018, brassHi,  0.145);   // 框脊鑲線
  ring(1.44, 0.014, ironDark, 0.105);   // 內坡鐵線
  ring(1.375, 0.020, brassOld, 0.070);  // 面緣銅線
  {
    const beads = [], hourBeads = [];
    for (let i = 0; i < 72; i++) {
      const p = i / 72 * Math.PI * 2;
      const it = { p: [Math.cos(p) * 1.405, Math.sin(p) * 1.405, 0.082] };
      if (i % 6 === 0) hourBeads.push(it); else beads.push(it);
    }
    inst(new THREE.SphereGeometry(0.021, 8, 7), brassOld, beads);
    inst(new THREE.SphereGeometry(0.031, 10, 8), brassHi, hourBeads);
  }

  /* ================================================================
     第 4 層：刻度立體化（60 分刻浮雕 + 雙軌道線 + 整點鉚釘）
     對齊鐘面貼圖刻度帶 r≈1.065~1.175；正面 z=.047 < 指針背面 .0525。
     ================================================================ */
  ring(1.205, 0.013, brassOld, 0.032);
  ring(1.020, 0.011, ironDark, 0.032);
  {
    const mins = [], hours = [], studs = [];
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2; // 自正上方順時針
      const it = { p: [Math.sin(a) * 1.115, Math.cos(a) * 1.115, 0.034], r: [0, 0, -a] };
      (i % 5 === 0 ? hours : mins).push(it);
      if (i % 5 === 0) studs.push({ p: [Math.sin(a) * 0.94, Math.cos(a) * 0.94, 0.030], s: [1, 1, 0.6] });
    }
    inst(new THREE.BoxGeometry(0.014, 0.070, 0.026), ironDark, mins);
    inst(new THREE.BoxGeometry(0.032, 0.130, 0.026), brassHi, hours);
    inst(new THREE.SphereGeometry(0.028, 10, 8), brassHi, studs);
    ring(0.94, 0.012, brassOld, 0.030); // 整點鉚釘軌道線
  }

  /* ================================================================
     第 5 層：羅馬字鑲線浮雕（I/V/X 筆畫段，影層 + 銅鑲線雙層）
     對齊貼圖數字中心 r=1.27、直立排版；影層偏移 (+.012,-.012) 做凹凸感。
     ================================================================ */
  {
    /* 每字筆畫：[中心x, 中心y, 長度, 旋轉z]，字高 .22、字寬 .09 */
    const GLYPH = {
      I: [[0, 0, 0.22, 0], [0, 0.105, 0.085, Math.PI / 2], [0, -0.105, 0.085, Math.PI / 2]],
      V: [[-0.026, 0, 0.235, 0.23], [0.026, 0, 0.235, -0.23]],
      X: [[0, 0, 0.25, 0.42], [0, 0, 0.25, -0.42]],
    };
    const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    const shadowSegs = [], inlaySegs = [];
    NUM.forEach((word, i) => {
      const a = i / 12 * Math.PI * 2;
      const cx = Math.sin(a) * 1.27, cy = Math.cos(a) * 1.27;
      const adv = 0.105, x0 = cx - (word.length - 1) * adv / 2;
      [...word].forEach((ch, k) => {
        GLYPH[ch].forEach(([dx, dy, len, rz]) => {
          shadowSegs.push({ p: [x0 + k * adv + dx + 0.012, cy + dy - 0.012, 0.028],
                            r: [0, 0, rz], s: [1, len, 1] });
          inlaySegs.push({ p: [x0 + k * adv + dx, cy + dy, 0.038],
                           r: [0, 0, rz], s: [1, len, 1] });
        });
      });
    });
    inst(new THREE.BoxGeometry(0.026, 1, 0.020), decalSoot, shadowSegs, g, false);
    inst(new THREE.BoxGeometry(0.017, 1, 0.020), brassOld, inlaySegs);
  }

  /* ================================================================
     第 6 層：副秒盤（下半面，木座/奶油面/銅圈/12 刻/多段指針）
     指針多段：軸身 + 菱形尖 + 尾盤 + 月牙配重 + 紅寶石軸心。
     全盤正面 z<=.051，時針（長 .82）掃過下半面不穿模。靜態指向約 4 秒位。
     ================================================================ */
  {
    const SY = -0.58;
    disc(0.285, 0.025, darkWood, 0, SY, 0.020);
    disc(0.255, 0.018, creamIn,  0, SY, 0.031);
    const rimS = add(new THREE.TorusGeometry(0.270, 0.016, 10, 64), brassHi, 0, SY, 0.035);
    rimS.castShadow = true;
    const ticks = [], dots = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      ticks.push({ p: [Math.sin(a) * 0.205, SY + Math.cos(a) * 0.205, 0.042], r: [0, 0, -a] });
      if (i % 3 === 0) dots.push({ p: [Math.sin(a) * 0.155, SY + Math.cos(a) * 0.155, 0.042], s: [1, 1, 0.6] });
    }
    inst(new THREE.BoxGeometry(0.016, 0.055, 0.014), ironDark, ticks);
    inst(new THREE.SphereGeometry(0.020, 8, 7), brassOld, dots);
    const sub = new THREE.Group();
    sub.position.set(0, SY, 0.042); sub.rotation.z = -0.42; // 約指向 4 秒
    g.add(sub);
    box(0.018, 0.20, 0.012, ironDark, 0, 0.070, 0, 0, sub); count++;                 // 軸身
    add(new THREE.OctahedronGeometry(1), brassHi, 0, 0.190, 0, sub, 0, 0, 0, 0.035, 0.062, 0.012); // 菱形尖
    disc(0.045, 0.014, brassOld, 0, -0.095, 0, sub, 24);                             // 尾盤
    add(new THREE.TorusGeometry(0.060, 0.012, 8, 32, 4.2), brassHi,
        0, -0.095, 0.004, sub, 0, 0, Math.PI * 0.82);                                // 月牙配重
    add(new THREE.SphereGeometry(0.025, 12, 10), ruby, 0, 0, 0.008, sub, 0, 0, 0, 1, 1, 0.7); // 軸心寶石
  }

  /* ================================================================
     第 7 層：中心寶石組（壓在既有 hub 正面 z=.16 之外）
     銅環 + 圓頂座 + 八爪鑲座 + 紅寶石八面體 + 環上小珠。
     ================================================================ */
  ring(0.130, 0.025, brassHi, 0.170);
  add(new THREE.SphereGeometry(0.105, 24, 16), brassOld, 0, 0, 0.155, g, 0, 0, 0, 1, 1, 0.55);
  {
    const prongs = [], ringBeads = [];
    for (let i = 0; i < 8; i++) {
      const p = i / 8 * Math.PI * 2 + Math.PI / 8;
      prongs.push({ p: [Math.cos(p) * 0.072, Math.sin(p) * 0.072, 0.205], r: [0, 0, p - Math.PI / 2] });
    }
    for (let i = 0; i < 16; i++) {
      const p = i / 16 * Math.PI * 2;
      ringBeads.push({ p: [Math.cos(p) * 0.130, Math.sin(p) * 0.130, 0.195] });
    }
    inst(new THREE.BoxGeometry(0.020, 0.075, 0.030), brassHi, prongs);
    inst(new THREE.SphereGeometry(0.016, 8, 7), brassOld, ringBeads);
  }
  add(new THREE.OctahedronGeometry(1), ruby, 0, 0, 0.215, g, 0, 0, Math.PI / 4, 0.068, 0.068, 0.045);

  /* ================================================================
     第 8 層：冠飾盾牌（壓在既有中央尖刺基部前方）+ 翼片羽紋 + 側菱飾
     ================================================================ */
  {
    disc(0.165, 0.050, brassOld, 0, 1.80, 0.10);
    disc(0.120, 0.030, velvet,   0, 1.80, 0.135);
    add(new THREE.TorusGeometry(0.165, 0.020, 10, 48), brassHi, 0, 1.80, 0.125);
    add(new THREE.OctahedronGeometry(1), ruby, 0, 1.80, 0.165, g, 0, 0, 0, 0.045, 0.070, 0.035);
    const grooves = [];
    [-1, 1].forEach(s => {
      const wing = box(0.36, 0.10, 0.045, railMat, s * 0.30, 1.76, 0.055, 0, g);
      wing.rotation.z = s * -0.32; count++;
      const tip = add(new THREE.ConeGeometry(0.055, 0.20, 8), brassHi,
                      s * 0.50, 1.70, 0.055, g, 0, 0, s * -1.95);
      tip.castShadow = true;
      for (let i = 0; i < 4; i++) { // 羽紋溝
        const t = i / 3, wx = s * (0.18 + t * 0.24), wy = 1.80 - t * 0.075;
        grooves.push({ p: [wx, wy, 0.082], r: [0, 0, s * -0.32 + Math.PI / 2] });
      }
    });
    inst(new THREE.BoxGeometry(0.012, 0.075, 0.010), ironDark, grooves);
    const diamonds = []; // 兩側菱形飾（避開冠飾與垂墜區）
    [35, 55, 125, 145].forEach(deg => {
      const p = deg * Math.PI / 180;
      diamonds.push({ p: [Math.cos(p) * 1.94, Math.sin(p) * 1.94, 0.03], r: [0, 0, p] });
    });
    inst(new THREE.OctahedronGeometry(1), brassHi, diamonds.map(d =>
      ({ p: d.p, r: d.r, s: [0.040, 0.075, 0.035] })));
  }

  /* ================================================================
     第 9 層：側垂珠鏈（兩側垂弧珠串 + 吊環，避開鐘擺中央動線）
     ================================================================ */
  {
    const chainBeads = [], links = [];
    [-1, 1].forEach(s => {
      const x0 = s * 1.58, y0 = -1.12, x1 = s * 0.98, y1 = -1.92, sag = 0.34;
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag;
        chainBeads.push({ p: [x, y, 0.02] });
        if (i % 2 === 0) links.push({ p: [x, y, 0.02], r: [0, Math.PI / 2, 0] });
      }
      add(new THREE.TorusGeometry(0.060, 0.016, 8, 24), brassOld, x0, y0 + 0.05, 0.02);
      add(new THREE.OctahedronGeometry(1), ruby, x1, y1 - 0.10, 0.02, g, 0, 0, 0, 0.035, 0.060, 0.030);
    });
    inst(new THREE.SphereGeometry(0.026, 8, 7), brassOld, chainBeads);
    inst(new THREE.TorusGeometry(0.034, 0.009, 6, 16), brassHi, links);
  }

  /* ================================================================
     第 10 層：側齒輪組軸承層（既有 9 顆齒輪的背板 + 軸蓋 + 環 + 螺栓）
     齒輪本體在 index 內旋轉；軸蓋為圓形靜態件，疊在軸心不露餡。
     座標抄自 index 齒輪表（世界座標，齒輪正面 z≈-5.71）。
     ================================================================ */
  {
    const GEARS = [ // [x, y, r]
      [3.75, 4.90, 0.62], [4.55, 3.95, 0.44], [-0.35, 5.15, 0.50],
      [-0.95, 4.25, 0.36], [3.10, 3.15, 0.34],
      [5.42, 4.50, 0.80], [4.62, 5.68, 0.50], [-1.78, 3.28, 0.44], [6.15, 3.32, 0.40],
    ];
    const bolts = [];
    GEARS.forEach(([wx, wy, r]) => {
      const x = wx - CX, y = wy - CY;
      disc(r * 0.42, 0.04, ironDark, x, y, -0.02);              // 軸承背板（透孔後可見）
      disc(Math.min(0.13, r * 0.24), 0.05, brassOld, x, y, 0.125); // 軸蓋
      add(new THREE.TorusGeometry(Math.min(0.13, r * 0.24), 0.018, 8, 32),
          brassHi, x, y, 0.150);                                 // 軸蓋環
      add(new THREE.SphereGeometry(Math.min(0.065, r * 0.13), 14, 10),
          brassHi, x, y, 0.150, g, 0, 0, 0, 1, 1, 0.55);         // 軸心圓頂
      for (let i = 0; i < 4; i++) {                              // 背板螺栓
        const p = i / 4 * Math.PI * 2 + Math.PI / 4;
        bolts.push({ p: [x + Math.cos(p) * r * 0.34, y + Math.sin(p) * r * 0.34, 0.005],
                     r: [Math.PI / 2, 0, 0] });
      }
    });
    inst(new THREE.CylinderGeometry(0.026, 0.026, 0.035, 10), ironDark, bolts);
  }

  /* ================================================================
     第 11 層：擒縱架 + 鐘箱框（世界座標，靜態件）
     鐘擺 pivot (1.7,3.15,-5.72) 擺幅 ±.3rad；所有件退到 z<=-5.78 或
     橫向避開擺動包絡（名牌拆左右兩片、層板拆左右兩段）。
     ================================================================ */
  {
    // 擒縱架：雙立板 + 橫樑 + pivot 軸座
    [-0.48, 0.48].forEach(dx => { box(0.07, 0.50, 0.06, ironDark, CX + dx, 2.82, -5.88); count++; });
    box(1.03, 0.07, 0.06, brassOld, CX, 3.05, -5.88); count++;
    const boss = cyl(0.09, 0.09, 0.06, brassOld, CX, 3.15, -5.86, 20); boss.rotation.x = Math.PI / 2; count++;
    [-0.48, 0.48].forEach(dx => {
      const b = cyl(0.035, 0.035, 0.05, brassHi, CX + dx, 3.05, -5.84, 12);
      b.rotation.x = Math.PI / 2; count++;
    });

    // 鐘箱框：雙柱 + 內鑲線 + 柱頭柱礎 + 雙拱
    [-1, 1].forEach(s => {
      box(0.14, 2.56, 0.10, railMat, CX + s * 0.66, 1.31, -5.84); count++;
      box(0.05, 2.56, 0.06, brassOld, CX + s * 0.56, 1.31, -5.80); count++;
      box(0.24, 0.16, 0.16, brassOld, CX + s * 0.66, 2.62, -5.82); count++; // 柱頭
      box(0.24, 0.20, 0.16, brassOld, CX + s * 0.66, 0.10, -5.82); count++; // 柱礎
      // 側層板 + 牛腿（避開中央擺動區）
      box(1.10, 0.12, 0.34, stringerMat, CX + s * 0.95, 2.16, -5.80); count++;
      add(new THREE.BoxGeometry(0.16, 0.45, 0.12), darkWood,
          CX + s * 1.25, 1.90, -5.82, scene, 0.6, 0, 0);
      // 左右名牌（中央留給擺桿）
      box(0.34, 0.11, 0.03, brassHi, CX + s * 0.42, 2.56, -5.695); count++;
      box(0.26, 0.05, 0.012, ironDark, CX + s * 0.42, 2.56, -5.675); count++;
    });
    const arch1 = add(new THREE.TorusGeometry(0.66, 0.055, 10, 48, Math.PI),
                      brassOld, CX, 2.62, -5.80, scene);
    const arch2 = add(new THREE.TorusGeometry(0.56, 0.030, 8, 48, Math.PI),
                      ironDark, CX, 2.62, -5.78, scene);
    arch1.castShadow = arch2.castShadow = true;
    // 柱頭/柱礎玫瑰飾
    const rosettes = [];
    [-1, 1].forEach(s => [2.62, 0.10].forEach(y =>
      rosettes.push({ p: [CX + s * 0.66, y, -5.72], s: [1, 1, 0.5] })));
    inst(new THREE.SphereGeometry(0.060, 12, 10), brassHi, rosettes, scene);
    // 吊錘導環（既有吊錘鏈 x=.85 / 2.55, z=-5.8）
    [0.85, 2.55].forEach(x => {
      add(new THREE.TorusGeometry(0.070, 0.015, 8, 24), brassOld, x, 1.72, -5.80, scene, Math.PI / 2);
      box(0.05, 0.05, 0.20, ironDark, x, 1.72, -5.90); count++;
    });
  }

  /* ================================================================
     第 12 層：磨損鏽斑貼花面 + 框脊刮痕（確定性分布，避開副盤與數字帶）
     ================================================================ */
  {
    const rust = [], verdi = [], soot = [], scratches = [];
    for (let i = 0; i < 46; i++) { // 鐘面鏽斑/煙漬（r .35~.92，避開副盤）
      const p = rnd() * Math.PI * 2, r = 0.35 + rnd() * 0.57;
      const x = Math.cos(p) * r, y = Math.sin(p) * r;
      if (Math.hypot(x, y + 0.58) < 0.38) continue;
      const it = { p: [x, y, 0.026], r: [0, 0, rnd() * Math.PI],
                   s: [0.03 + rnd() * 0.07, 0.02 + rnd() * 0.05, 1] };
      (rnd() < 0.55 ? rust : soot).push(it);
    }
    for (let i = 0; i < 30; i++) { // 框脊鏽斑（r 1.48~1.62，貼 rim 弧面近似平面）
      const p = rnd() * Math.PI * 2, r = 1.48 + rnd() * 0.14;
      const z = Math.sqrt(Math.max(0.001, 0.14 * 0.14 - (r - 1.55) * (r - 1.55))) + 0.004;
      rust.push({ p: [Math.cos(p) * r, Math.sin(p) * r, z], r: [0, 0, rnd() * Math.PI],
                  s: [0.025 + rnd() * 0.055, 0.018 + rnd() * 0.04, 1] });
    }
    for (let i = 0; i < 22; i++) { // 外框銅綠（既有外框 torus 正面 z≈.045）
      const p = rnd() * Math.PI * 2;
      verdi.push({ p: [Math.cos(p) * 1.74, Math.sin(p) * 1.74, 0.048],
                   r: [0, 0, rnd() * Math.PI],
                   s: [0.03 + rnd() * 0.06, 0.02 + rnd() * 0.045, 1] });
    }
    for (let i = 0; i < 26; i++) { // 框脊切線刮痕
      const p = rnd() * Math.PI * 2;
      scratches.push({ p: [Math.cos(p) * 1.55, Math.sin(p) * 1.55, 0.147],
                       r: [0, 0, p + (rnd() - 0.5) * 0.35],
                       s: [1, 0.06 + rnd() * 0.10, 1] });
    }
    const spot = new THREE.CircleGeometry(1, 14);
    inst(spot, decalRust, rust, g, false);
    inst(spot, decalVerdi, verdi, g, false);
    inst(spot, decalSoot, soot, g, false);
    inst(new THREE.BoxGeometry(0.006, 1, 0.005), ironDark, scratches, g, false);
  }

  return { count };
}
