/* ================================================================
   鐘樓公館 p03-3d — 家具多層細節層（layer-furniture.js）
   逐件家具在既有本體上疊第二/三層：鑲邊銅條、雕花角飾（玫瑰飾）、
   抽屜把手多段（銘牌+雙柱+垂環）、桌墊/毯邊流蘇、椅背飾釘排、
   多色書脊書排+書擋、桌面小物層（書堆/墨水瓶/羽毛筆/地球儀/小鐘）、
   磨損邊條、腳墊/腿環。
   座標全部 grep 自 index.html 既有家具（placePH / bookshelf /
   furnDesk / furnSideTable / 程序餐桌），PH 模型外框以 glTF accessor
   min/max × placePH scale 量得，飾件貼在外框面外側 0.01~0.03，
   不懸空、不穿模；本體形狀不確定處只做外框面飾條/頂冠/腳墊，
   另在北牆、南牆做兩組獨立多層小家具（邊櫃），不依賴高模形狀。
   白點防線：本層新建材質 roughness>=0.3、emissiveIntensity=0
   （<=0.06）；M.cream 可能已被材質層調高 emissive，故奶油色小件
   用 clone 後壓回 emissiveIntensity=0.04 的 creamSafe。
   無新光源、無 Points/sprite；飾釘/書脊/書脊金帶/流蘇全 InstancedMesh。
   整合呼叫見同目錄 layer-furniture.md。本檔不改 index.html。
   ================================================================ */

export function buildLayerFurniture(THREE, scene, M, MAT, box, cyl) {
  let count = 0;
  const root = new THREE.Group();
  root.name = 'layer-furniture';
  scene.add(root);

  /* ---------- 材質（只用 M 指定色 + 安全 clone / 壓暗新色） ---------- */
  /* M/MAT 一律 clone 後壓回白點防線（不改全域材質）：roughness>=0.3、emissive<=0.06 */
  const safe = m => {
    if (!m || !m.clone) return m;
    const c = m.clone();
    if (c.roughness !== undefined) c.roughness = Math.max(0.3, c.roughness);
    if (c.emissiveIntensity !== undefined) c.emissiveIntensity = Math.min(c.emissiveIntensity, 0.06);
    return c;
  };
  const brass = safe(M.brass), brassOld = safe(M.brassOld), iron = safe(M.iron);
  const darkWood = safe(M.darkWood), red = safe(M.red), velvetPurple = safe(M.velvetPurple);
  const railWood = safe((MAT && MAT.rail) || M.darkWood);   // 椅背頂冠/扶手木
  const carpet = safe((MAT && MAT.carpet) || M.red);        // 沙發前毯/桌旗
  const creamSafe = safe(M.cream);
  creamSafe.roughness = Math.max(0.62, creamSafe.roughness || 0.62);
  creamSafe.emissiveIntensity = 0.04;
  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness: Math.max(0.3, roughness), metalness, emissive: 0x000000, emissiveIntensity: 0 });
  const wornWood = std(0x9a7a52, 0.86);                 // 磨損邊條（淺磨木色）
  const wornDark = std(0x6e5133, 0.82);
  const inkMat = std(0x14161f, 0.35, 0.25);
  const globeSea = std(0x1d3a4a, 0.52, 0.08);
  const globeLand = std(0x8a6f3e, 0.72);
  const bookPalette = [0x5d1119, 0x173a2c, 0x1b2947, 0x503618, 0x371a3d, 0x6b5426, 0x2a3d45, 0x6e2a1f, 0x40242e, 0x24382b];
  const bookMats = bookPalette.map(c => std(c, 0.88));

  /* ---------- 種子亂數（佈置固定） ---------- */
  let seed = 20270102;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const R = (a, b) => a + rnd() * (b - a);
  const pick = arr => arr[(rnd() * arr.length) | 0];

  /* ---------- 基礎 helper（box/cyl 沿用 index.html 簽名） ---------- */
  function G(x, y, z, ry = 0, parent = root) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g;
  }
  /* 小件批次：同材質+同幾何的小飾件收進 InstancedMesh（避免上千 draw call）；
     大件（體積大且非薄片）走傳入的 box/cyl 真 mesh。回傳的 Object3D 可事後
     改 rotation/quaternion，批次在結尾才讀最終變換。 */
  const batches = [];
  function batch(parent, geoKey, geo, mat, x, y, z, scale, shadow) {
    const o = new THREE.Object3D(); o.position.set(x, y, z);
    batches.push({ parent, geoKey, geo, mat, o, scale, shadow });
    count++; return o;
  }
  function B(parent, w, h, d, mat, x, y, z, ry = 0) {
    if (w * h * d > 0.02 && Math.min(w, h, d) > 0.03) {
      const m = box(w, h, d, mat, x, y, z, ry, parent); count++;
      m.receiveShadow = true; return m;
    }
    const o = batch(parent, 'box', null, mat, x, y, z, [w, h, d], Math.min(w, h, d) >= 0.035);
    o.rotation.y = ry; return o;                            // 薄飾條 shadow=false，防 acne/白閃
  }
  function C(parent, rt, rb, h, mat, x, y, z, seg = 18) {
    if (rt > 0.09 && h > 0.10) {
      const m = cyl(rt, rb, h, mat, x, y, z, seg, parent); count++;
      m.receiveShadow = true; return m;
    }
    const ratio = Math.round((rb / rt) * 20) / 20;
    return batch(parent, `cyl${seg}:${ratio}`, null, mat, x, y, z, [rt, h, rt],
      Math.min(rt, rb, h) >= 0.035);
  }
  const sphGeo = new THREE.SphereGeometry(1, 14, 10);
  const coneGeo = new THREE.ConeGeometry(1, 1, 12);
  const octaGeo = new THREE.OctahedronGeometry(1);
  function mesh(parent, geo, mat, x, y, z, o = {}) {
    const b = batch(parent, geo.uuid, geo, mat, x, y, z, o.s || [1, 1, 1], o.shadow !== false);
    b.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); return b;
  }
  function torus(parent, rad, tube, mat, x, y, z, o = {}) {
    const ratio = Math.round((tube / rad) * 50) / 50;
    const b = batch(parent, `tor${ratio}`, null, mat, x, y, z, [rad, rad, rad], o.shadow !== false);
    b.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); return b;
  }
  /* 雕花角飾：銅環 + 紅寶/銅心 + 四瓣小球，貼在平面上（法線 +z，ry 轉向） */
  function rosette(parent, x, y, z, ry = 0, s = 1, gemMat = red) {
    const g = G(x, y, z, ry, parent);
    torus(g, 0.045 * s, 0.011 * s, brassOld, 0, 0, 0, { shadow: false });
    mesh(g, octaGeo, gemMat, 0, 0, 0.012 * s, { s: [0.026 * s, 0.026 * s, 0.016 * s], shadow: false });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      mesh(g, sphGeo, brass, Math.cos(a) * 0.062 * s, Math.sin(a) * 0.062 * s, 0,
        { s: [0.013 * s, 0.013 * s, 0.010 * s], shadow: false });
    }
    return g;
  }
  /* 腳墊 + 腿環（貼地圓盤，中心 y=墊高/2，不懸空） */
  function footPad(parent, x, z, r = 0.11, mat = brassOld) {
    C(parent, r, r * 1.12, 0.026, mat, x, 0.013, z, 20);
    torus(parent, r * 0.82, 0.009, brass, x, 0.028, z, { rx: Math.PI / 2, shadow: false });
  }
  function legCollar(parent, x, y, z, r = 0.095) {
    torus(parent, r, 0.016, brassOld, x, y, z, { rx: Math.PI / 2, shadow: false });
    torus(parent, r * 0.96, 0.009, brass, x, y + 0.035, z, { rx: Math.PI / 2, shadow: false });
  }
  /* 抽屜把手多段：銘牌 → 雙柱 → 垂環 → 環心小墜（front = +z 面） */
  function dropHandle(parent, x, y, z, w = 0.16) {
    B(parent, w * 0.62, 0.085, 0.014, brassOld, x, y + 0.045, z);                 // 銘牌
    B(parent, w * 0.46, 0.05, 0.008, brass, x, y + 0.045, z + 0.009);             // 銘牌內框
    rosette(parent, x, y + 0.045, z + 0.016, 0, 0.55);
    [-w / 2, w / 2].forEach(dx => {
      const p = C(parent, 0.011, 0.011, 0.045, brass, x + dx, y + 0.01, z + 0.02, 10);
      p.rotation.x = Math.PI / 2;                                                  // 雙柱（朝外）
      mesh(parent, sphGeo, brass, x + dx, y + 0.01, z + 0.045,
        { s: [0.017, 0.017, 0.017], shadow: false });                              // 柱頭球
    });
    torus(parent, w * 0.52, 0.0105, brassOld, x, y - w * 0.42, z + 0.045, { shadow: false }); // 垂環
    mesh(parent, octaGeo, red, x, y - w * 0.94, z + 0.045,
      { s: [0.02, 0.028, 0.014], shadow: false });                                 // 環心墜
  }
  /* 水平銅條組：主條 + 細條 + 磨損條（三層線） */
  function trimRun(parent, len, x, y, z, ry = 0) {
    const g = G(x, y, z, ry, parent);
    B(g, len, 0.028, 0.016, brassOld, 0, 0, 0);
    B(g, len, 0.010, 0.010, brass, 0, 0.026, 0.004);
    B(g, len * 0.985, 0.012, 0.008, wornWood, 0, -0.026, 0.003);
    return g;
  }

  /* ---------- Instanced 收集器（飾釘 / 書脊 / 金帶 / 流蘇） ---------- */
  const studs = [], spines = [], bands = [], fringes = [];
  function stud(parent, x, y, z, ry = 0, s = 1) { studs.push({ parent, x, y, z, ry, s }); }
  function studRow(parent, x0, x1, y, z, n, ry = 0, s = 1) {
    for (let i = 0; i < n; i++) stud(parent, x0 + (x1 - x0) * (n === 1 ? 0 : i / (n - 1)), y, z, ry, s);
  }
  function studCol(parent, x, y0, y1, z, n, ry = 0, s = 1) {
    for (let i = 0; i < n; i++) stud(parent, x, y0 + (y1 - y0) * (n === 1 ? 0 : i / (n - 1)), z, ry, s);
  }
  function fringe(parent, x, y, z, rx, rz, len, color) { fringes.push({ parent, x, y, z, rx, rz, len, color }); }

  /* 多色書排（instanced 書脊 + 上下金帶）+ 兩端書擋（L 板+玫瑰飾） */
  function bookRow(parent, x, y, z, len, depth = 0.26, hBase = 0.34) {
    let cx = x - len / 2;
    const end = x + len / 2;
    while (cx < end - 0.045) {
      const w = R(0.038, 0.068), h = hBase * R(0.86, 1.14), d = depth * R(0.9, 1);
      if (cx + w > end) break;
      const lean = rnd() < 0.07 ? R(-0.06, 0.06) : 0;
      spines.push({ parent, x: cx + w / 2, y: y + h / 2, z, w, h, d, lean, color: pick(bookPalette) });
      [0.82, 0.62, 0.18].forEach(f =>
        bands.push({ parent, x: cx + w / 2, y: y + h * f, z: z + d / 2 + 0.004, w: w * 0.9, lean }));
      cx += w + R(0.002, 0.01);
      if (rnd() < 0.06) cx += R(0.03, 0.07);            // 抽書空隙
    }
    [-1, 1].forEach(sgn => {                             // 書擋
      const bx = x + sgn * (len / 2 + 0.018);
      B(parent, 0.024, hBase * 0.92, depth + 0.03, brassOld, bx, y + hBase * 0.46, z);
      B(parent, 0.09, 0.02, depth + 0.03, iron, bx - sgn * 0.032, y + 0.01, z); // L 底板壓書下
      rosette(parent, bx + sgn * 0.016, y + hBase * 0.62, z, sgn * Math.PI / 2, 0.8);
      mesh(parent, sphGeo, brass, bx, y + hBase * 0.98, z, { s: [0.024, 0.024, 0.024], shadow: false });
    });
  }
  /* 桌面書堆：封面 + 書頁芯 + 銅帶，逐本微轉 */
  function bookStack(parent, x, y, z, n = 4, ry = 0, s = 1) {
    const g = G(x, y, z, ry, parent); let cy = 0;
    for (let i = 0; i < n; i++) {
      const w = R(0.26, 0.34) * s, d = R(0.19, 0.24) * s, t = R(0.038, 0.055) * s;
      const b = G(R(-0.015, 0.015), cy, R(-0.015, 0.015), R(-0.16, 0.16), g);
      B(b, w, t, d, pick(bookMats), 0, t / 2, 0);
      B(b, w * 0.94, t * 0.68, d * 0.96, creamSafe, w * 0.018, t / 2, 0);       // 書頁芯
      B(b, w * 0.96, 0.008, 0.014, brassOld, 0, t + 0.002, d * 0.32);           // 封面銅線
      B(b, 0.014, t * 1.02, d * 0.9, brassOld, -w / 2 + 0.008, t / 2, 0);       // 書脊帶
      cy += t + 0.003;
    }
    return g;
  }
  /* 墨水瓶 + 羽毛筆（瓶身/銅口/墨面 + 筆桿/羽片/羽軸） */
  function inkwell(parent, x, y, z, ry = 0, s = 1) {
    const g = G(x, y, z, ry, parent);
    C(g, 0.052 * s, 0.062 * s, 0.028 * s, brassOld, 0, 0.014 * s, 0, 18);        // 托盤
    C(g, 0.042 * s, 0.05 * s, 0.075 * s, inkMat, 0, 0.062 * s, 0, 18);           // 瓶身
    torus(g, 0.04 * s, 0.010 * s, brass, 0, 0.102 * s, 0, { rx: Math.PI / 2, shadow: false });
    C(g, 0.034 * s, 0.034 * s, 0.008 * s, iron, 0, 0.10 * s, 0, 18);             // 墨面
    const q = G(0.012 * s, 0.10 * s, 0, 0, g); q.rotation.z = -0.62; q.rotation.x = 0.22;
    C(q, 0.005 * s, 0.007 * s, 0.34 * s, creamSafe, 0, 0.15 * s, 0, 8);          // 筆桿
    mesh(q, coneGeo, creamSafe, 0.038 * s, 0.26 * s, 0,
      { rz: -0.28, s: [0.045 * s, 0.30 * s, 0.010 * s], shadow: false });       // 羽片
    mesh(q, coneGeo, velvetPurple, -0.026 * s, 0.21 * s, -0.006 * s,
      { rz: 0.34, s: [0.030 * s, 0.22 * s, 0.008 * s], shadow: false });        // 羽片背層
    return g;
  }
  /* 小座鐘：拱身/銅框/奶油面/指針/鐘擺窗/雙腳（front=+z） */
  function smallClock(parent, x, y, z, ry = 0, s = 1) {
    const g = G(x, y, z, ry, parent);
    B(g, 0.30 * s, 0.40 * s, 0.13 * s, darkWood, 0, 0.22 * s, 0);
    const arch = C(g, 0.15 * s, 0.15 * s, 0.13 * s, darkWood, 0, 0.42 * s, 0, 24);
    arch.rotation.x = Math.PI / 2;
    B(g, 0.34 * s, 0.045 * s, 0.17 * s, brassOld, 0, 0.023 * s, 0);              // 底座
    [-0.12, 0.12].forEach(dx => mesh(g, sphGeo, brass, dx * s, 0.012 * s, 0.05 * s,
      { s: [0.026 * s, 0.018 * s, 0.026 * s], shadow: false }));                // 圓腳
    torus(g, 0.105 * s, 0.016 * s, brass, 0, 0.36 * s, 0.068 * s, { shadow: false });
    const face = C(g, 0.10 * s, 0.10 * s, 0.014 * s, creamSafe, 0, 0.36 * s, 0.064 * s, 28);
    face.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) {                                               // 時刻釘（實體小盒，非貼圖）
      const a = i / 12 * Math.PI * 2;
      B(g, 0.008 * s, (i % 3 === 0 ? 0.026 : 0.015) * s, 0.006, iron,
        Math.sin(a) * 0.082 * s, 0.36 * s + Math.cos(a) * 0.082 * s, 0.074 * s).rotation.z = -a;
    }
    const hh = B(g, 0.013 * s, 0.062 * s, 0.006, iron, 0.018 * s, 0.375 * s, 0.078 * s); hh.rotation.z = -0.9;
    const mh = B(g, 0.009 * s, 0.088 * s, 0.006, brassOld, -0.012 * s, 0.392 * s, 0.080 * s); mh.rotation.z = 0.45;
    mesh(g, sphGeo, brass, 0, 0.36 * s, 0.082 * s, { s: [0.014 * s, 0.014 * s, 0.010 * s], shadow: false });
    B(g, 0.16 * s, 0.15 * s, 0.012, iron, 0, 0.145 * s, 0.062 * s);              // 鐘擺窗框
    B(g, 0.13 * s, 0.12 * s, 0.006, velvetPurple, 0, 0.145 * s, 0.068 * s);       // 窗內絨底
    C(g, 0.006 * s, 0.006 * s, 0.10 * s, brass, 0.018 * s, 0.16 * s, 0.074 * s, 8).rotation.z = 0.18;
    mesh(g, sphGeo, brass, 0.027 * s, 0.105 * s, 0.074 * s,
      { s: [0.026 * s, 0.026 * s, 0.012 * s], shadow: false });                  // 擺錘
    rosette(g, 0, 0.545 * s, 0.02 * s, 0, 0.7 * s);                              // 拱頂飾
    return g;
  }
  /* 地球儀：底座/柱/傾軸/子午環/球面陸塊/赤道環 */
  function globe(parent, x, y, z, ry = 0, s = 1) {
    const g = G(x, y, z, ry, parent);
    C(g, 0.16 * s, 0.19 * s, 0.035 * s, darkWood, 0, 0.018 * s, 0, 24);
    torus(g, 0.165 * s, 0.011 * s, brassOld, 0, 0.04 * s, 0, { rx: Math.PI / 2, shadow: false });
    C(g, 0.028 * s, 0.045 * s, 0.13 * s, brassOld, 0, 0.10 * s, 0, 14);
    const tilt = G(0, 0.36 * s, 0, 0, g); tilt.rotation.z = 0.41;                // 23.5° 軸傾
    mesh(tilt, sphGeo, globeSea, 0, 0, 0, { s: [0.20 * s, 0.20 * s, 0.20 * s] });
    for (let i = 0; i < 9; i++) {                                                // 陸塊（壓扁球貼球面）
      const a = R(0, Math.PI * 2), b = R(-0.9, 0.9), r = 0.196 * s;
      const p = [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r];
      const m = mesh(tilt, sphGeo, i % 3 ? globeLand : wornWood, p[0], p[1], p[2],
        { s: [R(0.05, 0.10) * s, R(0.035, 0.07) * s, 0.018 * s], shadow: false });
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(p[0], p[1], p[2]).normalize());   // 扁軸沿球面法線
    }
    torus(tilt, 0.205 * s, 0.008 * s, brass, 0, 0, 0, { rx: Math.PI / 2, shadow: false }); // 赤道環
    torus(g, 0.225 * s, 0.011 * s, brassOld, 0, 0.36 * s, 0, { rz: 0.41, shadow: false }); // 子午環
    C(g, 0.008 * s, 0.008 * s, 0.52 * s, brass, 0, 0.36 * s, 0, 8).rotation.z = 0.41;      // 軸桿
    mesh(g, sphGeo, brass, -0.104 * s, 0.598 * s, 0, { s: [0.02 * s, 0.02 * s, 0.02 * s], shadow: false });
    return g;
  }
  /* 靠枕：主體+內嵌面+滾邊+鈕+四角流蘇錐 */
  function pillow(parent, x, y, z, ry, mat, s = 1) {
    const g = G(x, y, z, ry, parent); g.rotation.x = -0.16;
    B(g, 0.42 * s, 0.42 * s, 0.13 * s, mat, 0, 0, 0);
    B(g, 0.34 * s, 0.34 * s, 0.03 * s, mat === red ? velvetPurple : red, 0, 0, 0.062 * s);
    [[0, 0.215, 0.44, 0.022], [0, -0.215, 0.44, 0.022]].forEach(([px, py, w, h]) =>
      B(g, w * s, h * s, 0.03 * s, brassOld, px * s, py * s, 0.03 * s));         // 滾邊上下
    [[-0.215, 0], [0.215, 0]].forEach(([px, py]) =>
      B(g, 0.022 * s, 0.44 * s, 0.03 * s, brassOld, px * s, py * s, 0.03 * s)); // 滾邊左右
    mesh(g, sphGeo, brass, 0, 0, 0.085 * s, { s: [0.024 * s, 0.024 * s, 0.014 * s], shadow: false });
    [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]].forEach(([px, py]) =>
      mesh(g, coneGeo, brassOld, px * s, (py - 0.045) * s, 0.02 * s,
        { rx: Math.PI, s: [0.022 * s, 0.075 * s, 0.022 * s], shadow: false })); // 角流蘇
    return g;
  }

  /* ================================================================
     1) 中央哥德咖啡桌 placePH('gothic_coffee_table',2.6,.7,.12,1.15)
        外框 1.443*1.15=1.66 見方、高 .559*1.15=.643（桌面 y=.643）
     ================================================================ */
  {
    const g = G(2.6, 0, 0.7, 0.12);
    // 桌面鑲邊：外銅框 + 內磨損框（貼桌面 y=.643 上 .004）
    [0.74, -0.74].forEach(z => { B(g, 1.52, 0.010, 0.035, brassOld, 0, 0.648, z); B(g, 1.40, 0.008, 0.016, wornWood, 0, 0.647, z * 0.90); });
    [0.74, -0.74].forEach(x => { B(g, 0.035, 0.010, 1.52, brassOld, x, 0.648, 0); B(g, 0.016, 0.008, 1.40, wornWood, x * 0.90, 0.647, 0); });
    [[-0.74, -0.74], [0.74, -0.74], [-0.74, 0.74], [0.74, 0.74]].forEach(([x, z]) => {
      const r = rosette(g, x, 0.652, z, 0, 0.9); r.rotation.x = -Math.PI / 2;     // 桌面四角飾（平貼）
    });
    // 桌沿側銅條 + 磨損邊（外框面 ±.83 外 .008，y=.60 桌板帶）
    trimRun(g, 1.56, 0, 0.60, 0.838); trimRun(g, 1.56, 0, 0.60, -0.838, Math.PI);
    trimRun(g, 1.56, 0.838, 0.60, 0, Math.PI / 2); trimRun(g, 1.56, -0.838, 0.60, 0, -Math.PI / 2);
    studRow(g, -0.70, 0.70, 0.545, 0.838, 13); studRow(g, -0.70, 0.70, 0.545, -0.838, 13, Math.PI);
    // 桌旗兩側墊（避開中央燭台/花瓶/座鐘，貼桌面）+ 端流蘇
    [-0.56, 0.56].forEach(z => {
      B(g, 1.30, 0.012, 0.30, velvetPurple, 0, 0.649, z);
      B(g, 1.30, 0.006, 0.022, brassOld, 0, 0.656, z + (z > 0 ? 0.135 : -0.135));
      for (let i = 0; i < 9; i++) {
        const zz = z - 0.12 + i * 0.03;
        fringe(g, -0.70, 0.649, zz, 0, Math.PI / 2, 0.09, i % 2 ? 0xd8c49a : 0x7c1622);
        fringe(g, 0.70, 0.649, zz, 0, Math.PI / 2, 0.09, i % 2 ? 0x7c1622 : 0xd8c49a);
      }
    });
    // 桌面小物層（空角：西北書堆、東北墨水瓶；既有燭台/花瓶/座鐘/茶具不碰）
    bookStack(g, -0.56, 0.655, -0.52, 4, 0.18, 0.92);
    inkwell(g, 0.58, 0.655, -0.54, -0.4, 0.95);
    [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]].forEach(([x, z]) => footPad(g, x, z, 0.115));
  }

  /* ================================================================
     2) 扶手椅 ×4 placePH('ArmChair_01',…,1.05) 外框 .89 寬/1.12 高/.80 深
        背面 local z=-.438、正面 z=+.365；頂冠貼背頂 y=1.10~1.17
     ================================================================ */
  [[1.35, 1.85, Math.PI - 0.25], [3.85, 1.85, Math.PI + 0.25],
   [1.35, -0.55, 0.25], [3.85, -0.55, -0.25]].forEach(([x, z, ry], idx) => {
    const g = G(x, 0, z, ry);
    B(g, 0.82, 0.07, 0.10, railWood, 0, 1.135, -0.39);                           // 椅背頂冠
    B(g, 0.86, 0.028, 0.12, brassOld, 0, 1.178, -0.39);                          // 冠頂銅壓條
    B(g, 0.82, 0.014, 0.02, wornWood, 0, 1.098, -0.335);                         // 磨損邊（冠下前緣）
    studRow(g, -0.36, 0.36, 1.135, -0.332, 13);                                  // 飾釘排（前）
    studRow(g, -0.36, 0.36, 1.135, -0.448, 13, Math.PI);                         // 飾釘排（後）
    [-0.43, 0.43].forEach(dx => {                                                // 冠端 finial
      mesh(g, sphGeo, brass, dx, 1.20, -0.39, { s: [0.042, 0.05, 0.042] });
      C(g, 0.02, 0.03, 0.05, brassOld, dx, 1.15, -0.39, 12);
    });
    rosette(g, 0, 1.135, -0.330, 0, 0.85);                                       // 冠心飾
    [-0.452, 0.452].forEach(dx => {                                              // 扶手前柱飾釘欄
      B(g, 0.018, 0.36, 0.055, brassOld, dx, 0.50, 0.27);
      studCol(g, dx + Math.sign(dx) * 0.012, 0.36, 0.64, 0.27, 6, Math.sign(dx) * Math.PI / 2, 0.9);
      rosette(g, dx + Math.sign(dx) * 0.012, 0.72, 0.27, Math.sign(dx) * Math.PI / 2, 0.7);
    });
    pillow(g, idx % 2 ? 0.16 : -0.16, 0.68, -0.22, idx % 2 ? -0.14 : 0.14,
      idx % 2 ? velvetPurple : red, 0.95);
    [[-0.36, -0.34], [0.36, -0.34], [-0.36, 0.27], [0.36, 0.27]].forEach(([px, pz]) => footPad(g, px, pz, 0.085));
  });

  /* ================================================================
     3) 沙發 placePH('Sofa_01',-2.15,4.15,PI/2,1.25)
        外框長 1.96（local x）/高 1.00/深 .82，背面 z=-.451、正面 z=+.371
     ================================================================ */
  {
    const g = G(-2.15, 0, 4.15, Math.PI / 2);
    B(g, 1.92, 0.075, 0.10, railWood, 0, 1.022, -0.40);                          // 背頂冠
    B(g, 1.96, 0.028, 0.12, brassOld, 0, 1.068, -0.40);
    B(g, 1.92, 0.014, 0.02, wornWood, 0, 0.982, -0.345);
    studRow(g, -0.88, 0.88, 1.022, -0.342, 27);
    studRow(g, -0.88, 0.88, 1.022, -0.458, 27, Math.PI);
    [-0.98, 0.98].forEach(dx => {
      mesh(g, sphGeo, brass, dx, 1.09, -0.40, { s: [0.05, 0.06, 0.05] });
      rosette(g, dx + Math.sign(dx) * 0.012, 0.62, 0.16, Math.sign(dx) * Math.PI / 2, 1.0); // 扶手外側飾
      studCol(g, dx + Math.sign(dx) * 0.012, 0.30, 0.52, 0.30, 5, Math.sign(dx) * Math.PI / 2, 0.9);
    });
    rosette(g, 0, 1.022, -0.340, 0, 1.0);
    trimRun(g, 1.86, 0, 0.14, 0.382);                                            // 底座前銅條組
    studRow(g, -0.85, 0.85, 0.225, 0.380, 23, 0, 0.9);
    pillow(g, -0.62, 0.66, -0.24, 0.12, velvetPurple, 1.0);
    pillow(g, 0.02, 0.66, -0.26, -0.05, red, 1.05);
    pillow(g, 0.64, 0.66, -0.24, -0.12, velvetPurple, 1.0);
    // 披毯（座面→前垂）+ 銅紋帶 + 垂端流蘇
    B(g, 0.58, 0.035, 0.52, red, -0.52, 0.515, 0.10);
    B(g, 0.58, 0.40, 0.032, red, -0.52, 0.315, 0.352);
    B(g, 0.58, 0.05, 0.014, brassOld, -0.52, 0.20, 0.372);
    B(g, 0.58, 0.014, 0.014, wornWood, -0.52, 0.535, 0.34);
    for (let i = 0; i < 13; i++)
      fringe(g, -0.78 + i * 0.043, 0.085, 0.355, 0, 0, 0.085, i % 2 ? 0xd8c49a : 0x8f6a2a);
    [[-0.88, -0.36], [0.88, -0.36], [-0.88, 0.28], [0.88, 0.28]].forEach(([px, pz]) => footPad(g, px, pz, 0.10));
    // 沙發前分層毯（平貼地面，local +z=東向房間）+ 邊框 + 前緣流蘇
    B(g, 2.35, 0.035, 1.15, carpet, 0, 0.018, 0.95);
    B(g, 2.15, 0.012, 0.95, velvetPurple, 0, 0.040, 0.95);
    [0.50, 1.40].forEach(z => B(g, 2.25, 0.014, 0.035, brassOld, 0, 0.042, z));
    [-1.10, 1.10].forEach(x => B(g, 0.035, 0.014, 0.95, brassOld, x, 0.042, 0.95));
    for (let i = 0; i < 25; i++)
      fringe(g, -1.08 + i * 0.09, 0.022, 1.60, Math.PI / 2, 0, 0.15, i % 2 ? 0xd8c49a : 0x7c1622);
  }

  /* ================================================================
     4) 程序書架 ×4 bookshelf(x,z,ry,w,3.4)：側板前緣 z=.25、
        層板 y=.34+s*.76 前緣 z=.23、頂板 y3.35~3.49、底座 y0~.22
     ================================================================ */
  const procShelves = [
    [6.1, -5.62, 0, 2.6, 'stack'], [7.62, -1.2, -Math.PI / 2, 3.2, 'row'],
    [-2.9, -5.62, 0, 2.2, 'clock'], [3.4, 5.62, Math.PI, 3.0, 'row'],
  ];
  procShelves.forEach(([x, z, ry, w, topKind]) => {
    const g = G(x, 0, z, ry);
    [-w / 2 + 0.06, w / 2 - 0.06].forEach(sx => {
      for (let s = 0; s < 4; s++)                                                // 立柱分段銅鑲邊（避層板）
        B(g, 0.030, 0.62, 0.014, brassOld, sx, 0.70 + s * 0.76, 0.257);
      studCol(g, sx, 0.42, 3.22, 0.268, 15, 0, 0.85);                            // 立柱飾釘欄
      rosette(g, sx, 3.30, 0.262, 0, 0.85);
      footPad(g, sx, 0.24, 0.09);
    });
    for (let s = 0; s < 4; s++) {                                                // 層板前緣：銅條+磨損條
      const sy = 0.34 + s * 0.76;
      B(g, w - 0.16, 0.022, 0.012, brass, 0, sy + 0.012, 0.238);
      B(g, w - 0.20, 0.012, 0.008, wornWood, 0, sy - 0.026, 0.236);
      B(g, 0.022, 0.50, 0.30, brassOld, -w / 2 + 0.155, sy + 0.29, 0.02);        // 左書擋板（書起點 -.18 外）
      rosette(g, -w / 2 + 0.145, sy + 0.42, 0.02, -Math.PI / 2, 0.65);
    }
    B(g, w + 0.10, 0.075, 0.64, darkWood, 0, 3.53, 0);                           // 加層檐口
    trimRun(g, w + 0.02, 0, 3.53, 0.328);
    B(g, w + 0.04, 0.05, 0.60, brassOld, 0, 0.245, 0);                           // 底座上壓條
    trimRun(g, w - 0.04, 0, 0.13, 0.288);                                        // 底座前銅條組
    [-w / 2 + 0.02, w / 2 - 0.02].forEach(sx =>
      mesh(g, sphGeo, brass, sx, 3.63, 0.24, { s: [0.045, 0.055, 0.045] }));     // 檐角 finial
    if (topKind === 'row') bookRow(g, 0, 3.568, 0.02, Math.min(w - 0.7, 2.1), 0.28, 0.36);
    else if (topKind === 'stack') { bookStack(g, -0.55, 3.568, 0.02, 5, 0.1, 1.05); inkwell(g, 0.45, 3.568, 0.05, 0.3, 1.0); }
    else { smallClock(g, -0.45, 3.568, 0.02, 0, 0.92); bookStack(g, 0.42, 3.568, 0.02, 3, -0.12, 0.95); }
  });

  /* ================================================================
     5) PH 木書架 ×2 placePH('wooden_bookshelf_worn',…,1.15)
        外框寬 1.58/高 2.37/深 .67，前緣 z=+.334
     ================================================================ */
  [[7.45, 4.35, -Math.PI / 2, 'row'], [6.15, -5.45, 0, 'stack']].forEach(([x, z, ry, kind]) => {
    const g = G(x, 0, z, ry);
    [-0.73, 0.73].forEach(sx => {
      B(g, 0.032, 2.02, 0.014, brassOld, sx, 1.22, 0.342);
      studCol(g, sx, 0.30, 2.14, 0.354, 13, 0, 0.85);
      rosette(g, sx, 2.28, 0.346, 0, 0.85);
      footPad(g, sx, 0.28, 0.09);
    });
    [0.62, 1.22, 1.82].forEach(y => trimRun(g, 1.42, 0, y, 0.340));              // 層間銅條組
    B(g, 1.68, 0.08, 0.74, darkWood, 0, 2.41, 0);                                // 檐口
    trimRun(g, 1.60, 0, 2.41, 0.378);
    B(g, 1.64, 0.06, 0.70, brassOld, 0, 0.10, 0);                                // 底座壓條
    trimRun(g, 1.52, 0, 0.20, 0.356);
    if (kind === 'row') bookRow(g, 0, 2.452, 0.02, 1.15, 0.27, 0.34);
    else { bookStack(g, -0.38, 2.452, 0.02, 4, 0.14, 1.0); smallClock(g, 0.42, 2.452, 0.02, 0, 0.85); }
  });

  /* ================================================================
     6) 哥德櫃 placePH('GothicCabinet_01',-4.15,-5.35,0,1.1)
        外框寬 1.89/高 ~2.60/前緣 z=+.614
     ================================================================ */
  {
    const g = G(-4.15, 0, -5.35, 0);
    [-0.88, 0.88].forEach(sx => {
      B(g, 0.036, 2.30, 0.016, brassOld, sx, 1.32, 0.622);
      studCol(g, sx, 0.28, 2.36, 0.634, 15, 0, 0.85);
      rosette(g, sx, 2.48, 0.626, 0, 0.95);
      footPad(g, sx, 0.52, 0.10);
    });
    [0.58, 1.58, 2.42].forEach(y => trimRun(g, 1.78, 0, y, 0.620));              // 橫向銅條組
    [-0.46, 0.46].forEach(dx => {                                                // 下層雙抽屜面（貼櫃門面外）
      B(g, 0.80, 0.36, 0.030, darkWood, dx, 0.34, 0.626);
      B(g, 0.70, 0.27, 0.012, wornDark, dx, 0.34, 0.644);
      B(g, 0.70, 0.014, 0.008, wornWood, dx, 0.50, 0.650);
      dropHandle(g, dx, 0.36, 0.652, 0.17);
    });
    B(g, 1.98, 0.085, 1.10, darkWood, 0, 2.64, 0.055);                           // 櫃頂檐口
    trimRun(g, 1.90, 0, 2.64, 0.612);
    [-0.92, 0.92].forEach(sx => mesh(g, sphGeo, brass, sx, 2.74, 0.50, { s: [0.048, 0.06, 0.048] }));
    bookStack(g, -0.55, 2.685, 0.10, 4, 0.08, 1.05);                             // 櫃頂小物層
    inkwell(g, 0.05, 2.685, 0.16, 0.2, 1.0);
    smallClock(g, 0.58, 2.685, 0.08, 0, 0.88);
  }

  /* ================================================================
     7) 餐桌：程序桌板 box(3.4,.12,1.5)@(.2,.96,-4.9) 桌面 y=1.02，
        腿 (.2±1.4,-4.9±.6)；PH dining_table 在其下
     ================================================================ */
  {
    const g = G(0.2, 0, -4.9, 0);
    // 桌旗（垂出兩端）+ 金邊 + 垂端流蘇
    B(g, 3.72, 0.016, 0.52, carpet, 0, 1.028, 0);
    [-0.235, 0.235].forEach(z => B(g, 3.72, 0.008, 0.028, brassOld, 0, 1.038, z));
    [-1.845, 1.845].forEach(x => {
      B(g, 0.03, 0.30, 0.52, red, x, 0.885, 0);
      B(g, 0.014, 0.045, 0.52, brassOld, x + Math.sign(x) * 0.012, 0.79, 0);
      for (let i = 0; i < 11; i++)
        fringe(g, x, 0.705, -0.22 + i * 0.044, 0, 0, 0.085, i % 2 ? 0xd8c49a : 0x8f6a2a);
    });
    // 桌面鑲邊框 + 四角飾（平貼）
    [0.68, -0.68].forEach(z => B(g, 3.24, 0.010, 0.032, brassOld, 0, 1.025, z));
    [1.62, -1.62].forEach(x => B(g, 0.032, 0.010, 1.36, brassOld, x, 1.025, 0));
    [[-1.62, -0.68], [1.62, -0.68], [-1.62, 0.68], [1.62, 0.68]].forEach(([x, z]) => {
      const r = rosette(g, x, 1.030, z, 0, 0.9); r.rotation.x = -Math.PI / 2;
    });
    trimRun(g, 3.30, 0, 0.96, 0.758);                                            // 桌板南沿銅條組
    trimRun(g, 3.30, 0, 0.96, -0.758, Math.PI);
    // 南/北圍板三抽屜（面貼桌板沿外，z=±.77）
    [-1.08, 0, 1.08].forEach(dx => {
      [0.775, -0.775].forEach(z => {
        B(g, 0.86, 0.20, 0.030, darkWood, dx, 0.80, z);
        B(g, 0.76, 0.13, 0.012, wornDark, dx, 0.80, z + Math.sign(z) * 0.018);
        const hg = G(dx, 0.815, z + Math.sign(z) * 0.026, z > 0 ? 0 : Math.PI, g);
        dropHandle(hg, 0, 0, 0, 0.16);
      });
    });
    [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]].forEach(([px, pz]) => {
      footPad(g, px, pz, 0.13); legCollar(g, px, 0.20, pz, 0.105); legCollar(g, px, 0.72, pz, 0.10);
    });
    bookStack(g, 1.42, 1.036, -0.42, 4, -0.14, 0.95);                            // 桌面小物（避席位/燭台）
    smallClock(g, -1.45, 1.036, -0.42, 0.12, 0.85);
    inkwell(g, -1.48, 1.036, 0.42, 0.5, 0.95);
  }

  /* ================================================================
     8) 東牆書桌 furnDesk() group(6.95,0,2.95,-PI/2)
        桌面 local y=.795（1.9×.8）、抽屜面 z=.37~.42、椅 local z=.78
     ================================================================ */
  {
    const g = G(6.95, 0, 2.95, -Math.PI / 2);
    B(g, 1.02, 0.014, 0.42, velvetPurple, 0.04, 0.802, 0.10);                    // 桌墊（後移縮深，避書堆穿墊）
    [0.275, -0.215].forEach(z => B(g, 1.02, 0.007, 0.024, brassOld, 0.04, 0.810, z + 0.10));
    [-0.49, 0.57].forEach(x => B(g, 0.024, 0.007, 0.52, brassOld, x, 0.810, 0.03));
    for (let i = 0; i < 15; i++)                                                 // 桌墊前緣流蘇（垂向桌沿）
      fringe(g, -0.42 + i * 0.066, 0.775, 0.315, 0, 0, 0.07, i % 2 ? 0xd8c49a : 0x4a2358);
    trimRun(g, 1.86, 0, 0.76, 0.408);                                            // 桌沿銅條組
    B(g, 1.86, 0.014, 0.012, wornWood, 0, 0.792, 0.405);                         // 磨損前緣
    [[-0.90, -0.35], [0.90, -0.35], [-0.90, 0.35], [0.90, 0.35]].forEach(([x, z]) => {
      const r = rosette(g, x, 0.800, z, 0, 0.8); r.rotation.x = -Math.PI / 2;
    });
    [-0.58, 0, 0.58].forEach(dx => dropHandle(g, dx, 0.585, 0.410, 0.15));        // 三抽屜多段把手（原圓鈕上方）
    [[-0.86, -0.30], [0.86, -0.30], [-0.86, 0.30], [0.86, 0.30]].forEach(([px, pz]) => {
      footPad(g, px, pz, 0.105); legCollar(g, px, 0.16, pz, 0.085); legCollar(g, px, 0.60, pz, 0.08);
    });
    // 信件托盤三層（桌面西北角，既有卷軸旁）
    for (let i = 0; i < 3; i++) {
      B(g, 0.34, 0.014, 0.25, brassOld, -0.72, 0.815 + i * 0.055, 0.20);
      B(g, 0.30, 0.010, 0.21, creamSafe, -0.72, 0.828 + i * 0.055, 0.20);
    }
    [-0.86, -0.58].forEach(px => C(g, 0.010, 0.010, 0.17, brass, px, 0.885, 0.20, 8));
    smallClock(g, 0.80, 0.795, 0.22, 0, 0.78);                                   // 桌角小鐘
    // 椅背飾釘（椅背在 desk local z≈1.02，後面朝房間）
    studRow(g, -0.18, 0.28, 1.04, 1.065, 11);
    studRow(g, -0.18, 0.28, 0.72, 1.055, 11, 0, 0.9);
    rosette(g, 0.05, 1.16, 1.045, 0, 0.85);
    pillow(g, 0.05, 0.70, 0.86, 0, red, 0.82);
    [[-0.17, 0.59], [0.27, 0.59], [-0.17, 0.97], [0.27, 0.97]].forEach(([px, pz]) => footPad(g, px, pz, 0.07));
  }

  /* ================================================================
     9) 西南圓邊桌 furnSideTable() @(-6.35,3.9)：桌面 r=.54 y=.825
     ================================================================ */
  {
    const g = G(-6.35, 0, 3.9, 0);
    torus(g, 0.46, 0.010, brass, 0, 0.832, 0, { rx: Math.PI / 2, shadow: false });   // 桌面內銅環
    torus(g, 0.52, 0.008, wornWood, 0, 0.830, 0, { rx: Math.PI / 2, shadow: false });// 磨損環
    for (let i = 0; i < 36; i++) {                                               // 桌沿垂流蘇圈
      const a = i / 36 * Math.PI * 2;
      fringe(g, Math.cos(a) * 0.548, 0.755, Math.sin(a) * 0.548, 0, 0, 0.085,
        i % 3 === 0 ? 0xd8c49a : (i % 3 === 1 ? 0x7c1622 : 0x8f6a2a));
    }
    legCollar(g, 0, 0.44, 0, 0.115); legCollar(g, 0, 0.70, 0, 0.085);
    torus(g, 0.385, 0.010, brassOld, 0, 0.322, 0, { rx: Math.PI / 2, shadow: false }); // 下層擱板銅邊
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + 0.5;
      footPad(g, Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.09);
    }
    inkwell(g, 0.10, 0.828, -0.38, 0.8, 0.85);                                   // 桌面空位小物
  }

  /* ================================================================
     10) 中央地毯 rug(4.6×3.1)@(.4,.055,.6) 頂 y=.0725：內框 + 短邊流蘇
     ================================================================ */
  {
    const g = G(0.4, 0, 0.6, 0);
    [1.42, -1.42].forEach(z => { B(g, 4.34, 0.010, 0.045, brassOld, 0, 0.076, z); B(g, 4.34, 0.008, 0.018, wornWood, 0, 0.077, z * 0.93); });
    [2.17, -2.17].forEach(x => B(g, 0.045, 0.010, 2.84, brassOld, x, 0.076, 0));
    for (let i = 0; i < 25; i++) {
      const z = -1.44 + i * 0.12;
      fringe(g, -2.40, 0.025, z, 0, Math.PI / 2, 0.17, i % 2 ? 0xd8c49a : 0x7c1622);
      fringe(g, 2.40, 0.025, z, 0, Math.PI / 2, 0.17, i % 2 ? 0x7c1622 : 0xd8c49a);
    }
  }

  /* ================================================================
     11) 獨立多層邊櫃 A（北牆空檔 x3.0~4.1，餐桌與落地鐘之間）
         本體自建：雙抽屜+下層書排+桌面地球儀/小鐘/書堆/墨水瓶
         碰撞由整合者加 solids {x0:2.88,x1:4.22,z0:-5.82,z1:-5.30}
     ================================================================ */
  {
    const g = G(3.55, 0, -5.56, 0);
    B(g, 1.24, 0.74, 0.44, darkWood, 0, 0.47, 0);                                // 櫃身
    B(g, 1.34, 0.06, 0.52, railWood, 0, 0.87, 0);                                // 桌面
    B(g, 1.34, 0.014, 0.02, wornWood, 0, 0.895, 0.255);                          // 磨損前緣
    trimRun(g, 1.28, 0, 0.825, 0.248);
    [-0.31, 0.31].forEach(dx => {                                                // 雙抽屜
      B(g, 0.54, 0.20, 0.028, wornDark, dx, 0.70, 0.228);
      B(g, 0.46, 0.13, 0.010, darkWood, dx, 0.70, 0.244);
      dropHandle(g, dx, 0.71, 0.252, 0.15);
    });
    B(g, 1.10, 0.34, 0.02, iron, 0, 0.33, 0.215);                                // 下層書格背襯框
    bookRow(g, 0, 0.175, 0.10, 0.92, 0.24, 0.30);                                // 下層多色書排+書擋
    B(g, 1.16, 0.035, 0.40, brassOld, 0, 0.155, 0.02);                           // 書格底銅板
    [-0.58, 0.58].forEach(sx => {
      B(g, 0.030, 0.68, 0.014, brassOld, sx, 0.47, 0.228);
      studCol(g, sx, 0.20, 0.76, 0.240, 8, 0, 0.85);
      rosette(g, sx, 0.87, 0.262, 0, 0.8);
    });
    [[-0.54, -0.16], [0.54, -0.16], [-0.54, 0.16], [0.54, 0.16]].forEach(([px, pz]) => {
      C(g, 0.035, 0.05, 0.12, darkWood, px, 0.06, pz, 12); footPad(g, px, pz, 0.085);
    });
    globe(g, -0.40, 0.90, -0.02, 0.5, 0.95);                                     // 桌面小物層
    smallClock(g, -0.02, 0.90, 0.08, 0.08, 0.82);
    bookStack(g, 0.30, 0.90, -0.10, 4, -0.1, 0.9);
    inkwell(g, 0.54, 0.90, 0.12, -0.3, 0.92);
  }

  /* ================================================================
     12) 獨立多層邊櫃 B（南牆空檔 x-4.15~-3.15，壁龕與沙發之間）
         抽屜+雙門+中層書排+櫃頂書堆/小鐘/托盤
         碰撞由整合者加 solids {x0:-4.15,x1:-3.15,z0:5.37,z1:5.79}
     ================================================================ */
  {
    const g = G(-3.65, 0, 5.58, Math.PI);                                        // front 朝北（房間）
    B(g, 1.00, 0.92, 0.42, darkWood, 0, 0.56, 0);
    B(g, 1.10, 0.06, 0.50, railWood, 0, 1.05, 0);
    B(g, 1.10, 0.014, 0.02, wornWood, 0, 1.075, 0.245);
    trimRun(g, 1.04, 0, 1.005, 0.238);
    B(g, 0.88, 0.19, 0.028, wornDark, 0, 0.90, 0.218);                           // 上抽屜
    dropHandle(g, -0.24, 0.91, 0.238, 0.14); dropHandle(g, 0.24, 0.91, 0.238, 0.14);
    bookRow(g, 0, 0.545, 0.08, 0.78, 0.23, 0.27);                                // 中層書排
    B(g, 0.94, 0.032, 0.38, brassOld, 0, 0.525, 0.02);
    [-0.24, 0.24].forEach(dx => {                                                // 下雙門
      B(g, 0.42, 0.34, 0.026, wornDark, dx, 0.30, 0.218);
      B(g, 0.34, 0.26, 0.010, darkWood, dx, 0.30, 0.234);
      rosette(g, dx, 0.38, 0.244, 0, 0.75);
      mesh(g, sphGeo, brass, dx + (dx < 0 ? 0.15 : -0.15), 0.28, 0.255,
        { s: [0.026, 0.026, 0.026], shadow: false });                            // 門鈕
      C(g, 0.010, 0.010, 0.035, brassOld, dx + (dx < 0 ? 0.15 : -0.15), 0.28, 0.238, 8).rotation.x = Math.PI / 2;
    });
    [-0.46, 0.46].forEach(sx => {
      studCol(g, sx, 0.18, 0.96, 0.232, 10, 0, 0.85);
      rosette(g, sx, 1.05, 0.252, 0, 0.8);
    });
    [[-0.42, -0.14], [0.42, -0.14], [-0.42, 0.14], [0.42, 0.14]].forEach(([px, pz]) => footPad(g, px, pz, 0.08));
    bookStack(g, -0.30, 1.08, 0.02, 5, 0.12, 0.95);
    smallClock(g, 0.28, 1.08, 0.04, -0.06, 0.85);
    inkwell(g, 0.02, 1.08, 0.14, 0.4, 0.88);
  }

  /* ---------- InstancedMesh 落地（小件批次 + 飾釘/書脊/金帶/流蘇） ---------- */
  scene.updateMatrixWorld(true);
  {
    const groups = new Map();
    batches.forEach(b => {
      const key = `${b.geoKey}|${b.mat.uuid}|${b.shadow ? 1 : 0}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(b);
    });
    const geoFor = b => {
      if (b.geo) return b.geo;
      if (b.geoKey === 'box') return new THREE.BoxGeometry(1, 1, 1);
      if (b.geoKey.startsWith('cyl')) {
        const [seg, ratio] = b.geoKey.slice(3).split(':').map(Number);
        return new THREE.CylinderGeometry(1, ratio, 1, seg);
      }
      return new THREE.TorusGeometry(1, Number(b.geoKey.slice(3)), 8, 28);
    };
    const d = new THREE.Object3D(), m4 = new THREE.Matrix4();
    groups.forEach(list => {
      const im = new THREE.InstancedMesh(geoFor(list[0]), list[0].mat, list.length);
      list.forEach((b, i) => {
        d.position.copy(b.o.position); d.quaternion.copy(b.o.quaternion);
        d.scale.set(b.scale[0], b.scale[1], b.scale[2]); d.updateMatrix();
        m4.multiplyMatrices(b.parent.matrixWorld, d.matrix);
        im.setMatrixAt(i, m4);
      });
      im.castShadow = list[0].shadow; im.receiveShadow = true;
      im.frustumCulled = false;                              // 實例散布全房，不做整批剔除
      im.instanceMatrix.needsUpdate = true;
      scene.add(im);
    });
  }
  const dummy = new THREE.Object3D();
  const tmpM = new THREE.Matrix4();
  function instantiate(list, geo, mat, place, useColor) {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      place(it, dummy);
      dummy.updateMatrix();
      tmpM.multiplyMatrices(it.parent.matrixWorld, dummy.matrix);
      im.setMatrixAt(i, tmpM);
      if (useColor) im.setColorAt(i, new THREE.Color(it.color));
    });
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im); count += list.length;
  }
  instantiate(studs, sphGeo, brassOld, (it, d) => {
    d.position.set(it.x, it.y, it.z); d.rotation.set(0, it.ry, 0);
    d.scale.set(0.017 * it.s, 0.017 * it.s, 0.011 * it.s);
  }, false);
  instantiate(spines, new THREE.BoxGeometry(1, 1, 1),
    std(0xffffff, 0.88), (it, d) => {
      d.position.set(it.x, it.y, it.z); d.rotation.set(0, 0, it.lean);
      d.scale.set(it.w, it.h, it.d);
    }, true);
  instantiate(bands, new THREE.BoxGeometry(1, 1, 1),
    std(0xc9a24f, 0.45, 0.7), (it, d) => {
      d.position.set(it.x, it.y, it.z); d.rotation.set(0, 0, it.lean);
      d.scale.set(it.w, 0.016, 0.006);
    }, false);
  instantiate(fringes, new THREE.CylinderGeometry(0.011, 0.007, 1, 7),
    std(0xffffff, 0.92), (it, d) => {
      d.position.set(it.x, it.y, it.z); d.rotation.set(it.rx, 0, it.rz);
      d.scale.set(1, it.len, 1);
    }, true);

  return { count };
}
