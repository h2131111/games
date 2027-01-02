/* ================================================================
   鐘樓公館 3D — 弧形樓梯多層細節（parts/layer-stair.js）
   ----------------------------------------------------------------
   在 index.html 既有樓梯（扇形踏步＋紅毯＋單金邊＋裙板＋主扶手
   ＋黃銅副桿＋3 柱頭）之上，逐階疊加細節層，不改、不重做既有件：

     1 踏面磨損前緣銅條   2 防滑刻紋＋銅釘   3 紅毯雙金邊＋奶油線
     ＋流蘇＋壓毯銅桿     4 立面（riser）雕花板  5 裙板鑲邊＋齒飾
     6 欄杆多段車木＋黃銅環（既有扶手原本無柱、懸空，本檔補齊）
     7 扶手雙層（下層木桿＋黃銅珠桿＋接環） 8 柱頭多層＋外扶手
     152° 收尾柱（既有外扶手在此懸空結束） 9 梯下拱飾＋托座＋
     底肋   10 燭光反光條＋反光碟

   座標對齊 index.html 樓梯段（約 259–360 行）：
     圓心 (-4.95,-0.55) rIn 1.42 / rOut 2.90，62°→212°，19 階，
     top 3.0；紅毯 r 1.76–2.56、既有金邊 r 1.72 / 2.54；
     內扶手 r 1.51 y+0.98、外扶手 r 2.81（止於 152°）。
   角度 a 處：徑向 dir=(cos a,0,sin a)，切向（上樓方向）
   tan=(-sin a,0,cos a)。局部座標約定：box 實例以 ry=-a 放置時
   local x=徑向、local z=切向，scale=(徑向長, 高, 切向長)。

   走道淨空（不可擋走道）：
   - 紅毯中央（r 1.90–2.42）只有齊平鑲嵌（高出毯面 ≤0.004），
     無任何凸起物；銅條/刻紋/銅釘/磨損片全在紅毯兩側木邊
     （r<1.76 或 r>2.56）且高 ≤0.014。
   - 欄杆柱站在木邊 r 1.51 / 2.81（紅毯外），柱腳 0.11 見方，
     不侵入紅毯；流蘇/壓毯桿貼立面、懸在下階踏面後緣上方
     ≥0.03，不進踏面中央；裙板/拱飾全在踏步外側或梯下。

   白點防線：本檔自建材質 roughness ≥0.30、emissiveIntensity
   ≤0.05（只有燭光反光條 0.05，其餘 0）；無 additive、無
   Sprite、不改 M/MAT 既有材質。借用的 M.brass roughness .30、
   MAT.rail .32 亦在防線內。

   效能：同形狀＋同材質合併為 InstancedMesh（53 個、2,799 個
   實例），扶手螺旋管 6 條 Tube、柱頭件 18 件，合計 77 draw call、
   count 2,823
   用傳入的 box/cyl。回傳 {count, group, breakdown}，
   count=實例＋獨立 mesh 總數。

   用法（整合點詳見 layer-stair.md）：
     import {buildLayerStair} from './parts/layer-stair.js';
     const stairLayer = buildLayerStair(THREE, scene, M, MAT, box, cyl);
   ================================================================ */

export function buildLayerStair(THREE, scene, M, MAT, box, cyl) {
  const DEG = Math.PI / 180;
  const S = { top: 3.0, cx: -4.95, cz: -0.55, rIn: 1.42, rOut: 2.90,
              a0: 62 * DEG, a1: 212 * DEG, steps: 19 };
  const rise = S.top / S.steps;                 // 0.1579
  const dA = (S.a1 - S.a0) / S.steps;           // 每階角度 0.1378 rad
  const yAt = a => S.top * THREE.MathUtils.clamp((a - S.a0) / (S.a1 - S.a0), 0, 1);
  /* 點：角度 a、半徑 r、高 y，再沿切向偏移 tOff（+ = 上樓方向） */
  const pt = (a, r, y, tOff = 0) => new THREE.Vector3(
    S.cx + Math.cos(a) * r - Math.sin(a) * tOff, y,
    S.cz + Math.sin(a) * r + Math.cos(a) * tOff);
  const qY = t => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t, 0));
  const qRad = a => qY(-a);                     // local x=徑向, z=切向
  const qFaceTan = a => qY(Math.PI - a);        // local z=-切向（朝下樓）
  const qFaceOut = a => qY(Math.PI / 2 - a);    // local z=+徑向（朝外）
  const qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)); // torus 軸→Y

  const group = new THREE.Group();
  group.name = 'layer-stair';
  scene.add(group);

  /* ---------- 自建材質（白點防線：roughness≥.30、emissive≤.05） ---------- */
  const copper = new THREE.MeshStandardMaterial({           // 磨損前緣銅條
    color: 0xb87333, roughness: 0.38, metalness: 0.85, emissiveIntensity: 0, envMapIntensity: 0.7 });
  const candle = new THREE.MeshStandardMaterial({           // 燭光反光條
    color: 0xd9a94f, roughness: 0.30, metalness: 0.9,
    emissive: 0xff8f3a, emissiveIntensity: 0.05, envMapIntensity: 0.9 });
  const groove = new THREE.MeshStandardMaterial({           // 防滑刻紋（凹槽讀法）
    color: 0x241407, roughness: 0.88, metalness: 0, emissiveIntensity: 0 });
  const worn = new THREE.MeshStandardMaterial({             // 踏面磨損亮片
    color: 0xa97c50, roughness: 0.72, metalness: 0, emissiveIntensity: 0, envMapIntensity: 0.35 });
  const thread = new THREE.MeshStandardMaterial({           // 紅毯奶油織線
    color: 0xe3d3ae, roughness: 0.9, metalness: 0, emissiveIntensity: 0 });

  /* ---------- InstancedMesh 收集器 ---------- */
  const buckets = new Map();
  function add(key, geo, mat, pos, quat, scale, opts = {}) {
    if (!buckets.has(key)) buckets.set(key, { geo, mat, items: [],
      cast: opts.cast !== false, recv: opts.recv !== false });
    buckets.get(key).items.push({ pos, quat, scale, tint: opts.tint || null });
  }
  const gBox = new THREE.BoxGeometry(1, 1, 1);
  const gCyl = new THREE.CylinderGeometry(1, 1, 1, 12);
  const gSph = new THREE.SphereGeometry(1, 12, 10);
  const gCone = new THREE.ConeGeometry(1, 1, 10);
  const gOcta = new THREE.OctahedronGeometry(1);
  const gRosette = new THREE.TorusGeometry(1, 0.28, 8, 20);       // 立面花環
  const gRing = new THREE.TorusGeometry(1, 0.16, 8, 24);          // 黃銅環/接環
  const gArch = new THREE.TorusGeometry(1, 0.17, 8, 24, Math.PI); // 梯下拱
  const gScroll = new THREE.TorusGeometry(1, 0.25, 8, 20, 4.4);   // 托座卷渦
  /* 車木欄杆柱：Lathe 多段剖面（腳座→凹腰→領環→瓶身膨肚→頸→頂領），高 1 單位 */
  const balProfile = [[.001,0],[.052,0],[.052,.03],[.034,.05],[.028,.09],
    [.04,.13],[.04,.16],[.026,.19],[.024,.30],[.038,.42],[.046,.52],
    [.04,.62],[.026,.70],[.024,.78],[.038,.82],[.038,.86],[.027,.89],
    [.027,.96],[.034,.98],[.034,1],[.001,1]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const gBaluster = new THREE.LatheGeometry(balProfile, 14);

  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let looseMeshes = 0;   // box/cyl/Tube 等獨立 mesh 計數

  /* ================================================================
     逐階層（19 階）
     ================================================================ */
  for (let i = 0; i < S.steps; i++) {
    const a0 = S.a0 + dA * i, a1 = a0 + dA, aM = a0 + dA / 2;
    const yTop = rise * (i + 1);
    const carpetY = yTop + 0.022;               // 紅毯頂面（index 扇形 yTop+.022）
    const tint = 0.9 + ((i * 37) % 10) / 100;   // 確定性微色差 0.90–0.99

    /* --- 1. 踏面磨損前緣銅條（紅毯兩側木邊，中央齊平鑲線） --- */
    [1.59, 2.73].forEach(r => {
      add('copperStrip', gBox, copper, pt(a0, r, yTop + 0.007, 0.02),
          qRad(a0), V3(0.30, 0.014, 0.045));
      /* 前緣圓唇珠：沿徑向的銅管，貼踏步前角 */
      const lipQ = new THREE.Quaternion().setFromUnitVectors(
        V3(0, 1, 0), V3(Math.cos(a0), 0, Math.sin(a0)));
      add('copperLip', gCyl, copper, pt(a0, r, yTop + 0.002, -0.004),
          lipQ, V3(0.009, 0.30, 0.009));
    });
    add('copperInlay', gBox, copper, pt(a0, 2.16, carpetY + 0.0025, 0.018),
        qRad(a0), V3(0.80, 0.005, 0.03), { cast: false });   // 中央僅齊平

    /* --- 2. 防滑刻紋＋銅釘＋磨損片（全在木邊） --- */
    [1.59, 2.73].forEach((r, side) => {
      [0.055, 0.085, 0.115].forEach(t =>
        add('groove', gBox, groove, pt(a0, r, yTop + 0.002, t),
            qRad(a0), V3(0.24, 0.004, 0.013), { cast: false }));
      [0.07, 0.10].forEach(t =>
        add('stud', gCyl, M.brassOld, pt(a0, r, yTop + 0.0045, t),
            new THREE.Quaternion(), V3(0.010, 0.009, 0.010), { cast: false }));
      /* 磨損亮片：左右交替偏位，像多年踩出的亮面 */
      add('wornPatch', gCyl, worn,
          pt(a0, r, yTop + 0.0015, 0.15 + ((i + side) % 2) * 0.03),
          qRad(a0), V3(0.115, 0.003, 0.068),
          { cast: false, tint: new THREE.Color(tint, tint, tint) });
    });

    /* --- 3. 紅毯雙金邊（既有金邊內側再加一線）＋奶油織線＋菱紋 --- */
    [1.845, 2.475].forEach(r => {               // 第二金邊（既有在 1.72/2.54）
      for (let k = 0; k < 3; k++) {
        const a = a0 + dA * (k + 0.5) / 3;
        add('goldLine', gBox, M.brassOld, pt(a, r, carpetY + 0.003),
            qRad(a), V3(0.026, 0.006, r * dA / 3 + 0.004), { cast: false });
      }
      [0.25, 0.75].forEach(f => {               // 金邊上的菱形釘
        const a = a0 + dA * f;
        add('goldDiamond', gOcta, M.brass, pt(a, r, carpetY + 0.007),
            qRad(a), V3(0.020, 0.006, 0.030), { cast: false });
      });
    });
    [1.905, 2.415].forEach(r => {               // 奶油織線（第三線，齊平）
      for (let k = 0; k < 3; k++) {
        const a = a0 + dA * (k + 0.5) / 3;
        add('threadLine', gBox, thread, pt(a, r, carpetY + 0.002),
            qRad(a), V3(0.012, 0.004, r * dA / 3 + 0.004), { cast: false });
      }
    });
    /* 中央菱紋鑲嵌：高出毯面 0.002，齊平不擋腳 */
    add('carpetMotif', gOcta, M.brassOld, pt(aM, 2.16, carpetY + 0.002),
        qRad(aM), V3(0.055, 0.004, 0.075), { cast: false });
    add('carpetMotifDot', gSph, M.cream, pt(aM, 2.16, carpetY + 0.004),
        new THREE.Quaternion(), V3(0.014, 0.005, 0.014), { cast: false });

    /* --- 3b. 紅毯流蘇（貼立面垂掛）＋壓毯銅桿（立面基部） --- */
    for (let k = 0; k < 7; k++) {
      const r = 1.86 + k * 0.10;
      add('tasselHead', gSph, M.brassOld, pt(a0, r, yTop - 0.012, -0.05),
          new THREE.Quaternion(), V3(0.013, 0.013, 0.013), { cast: false });
      add('tassel', gCone, M.red, pt(a0, r, yTop - 0.045, -0.05),
          new THREE.Quaternion(), V3(0.016, 0.055, 0.016),
          { cast: false, tint: new THREE.Color(tint, tint, tint) });
      add('tasselTip', gSph, M.brass, pt(a0, r, yTop - 0.078, -0.05),
          new THREE.Quaternion(), V3(0.007, 0.007, 0.007), { cast: false });
    }
    const rodQ = new THREE.Quaternion().setFromUnitVectors(
      V3(0, 1, 0), V3(Math.cos(a0), 0, Math.sin(a0)));
    add('carpetRod', gCyl, M.brass, pt(a0, 2.16, yTop - rise + 0.032, -0.055),
        rodQ, V3(0.013, 0.82, 0.013));
    [1.73, 2.59].forEach(r => {                 // 壓毯桿端珠＋托架
      add('rodFinial', gSph, M.brass, pt(a0, r, yTop - rise + 0.032, -0.055),
          new THREE.Quaternion(), V3(0.021, 0.021, 0.021));
      add('rodBracket', gBox, M.iron, pt(a0, r, yTop - rise + 0.016, -0.04),
          qRad(a0), V3(0.03, 0.032, 0.045));
    });

    /* --- 4. 立面雕花板（riser panel：框＋花環＋菱紋＋珠線） --- */
    const riserY = yTop - 0.082;
    add('riserPanel', gBox, MAT.stringer, pt(a0, 2.16, riserY, -0.020),
        qRad(a0), V3(1.26, 0.105, 0.018));
    [-0.058, 0.058].forEach(dy =>
      add('riserRail', gBox, M.darkWood, pt(a0, 2.16, riserY + dy, -0.022),
          qRad(a0), V3(1.32, 0.022, 0.024)));
    [-0.63, 0, 0.63].forEach(dr =>
      add('riserStile', gBox, M.darkWood, pt(a0, 2.16 + dr, riserY, -0.022),
          qRad(a0), V3(0.03, 0.13, 0.024)));
    [-0.48, -0.24, 0, 0.24, 0.48].forEach(dr => {   // 花環＋花心
      add('rosette', gRosette, M.brassOld, pt(a0, 2.16 + dr, riserY, -0.034),
          qFaceTan(a0), V3(0.030, 0.030, 0.030));
      add('rosetteCore', gSph, M.brass, pt(a0, 2.16 + dr, riserY, -0.040),
          new THREE.Quaternion(), V3(0.013, 0.013, 0.013), { cast: false });
    });
    [-0.36, -0.12, 0.12, 0.36].forEach(dr =>        // 花環間菱紋
      add('riserDiamond', gOcta, M.darkWood, pt(a0, 2.16 + dr, riserY, -0.032),
          qRad(a0), V3(0.045, 0.055, 0.020), { cast: false }));
    for (let k = 0; k < 11; k++)                    // 上框珠線
      add('beadRow', gSph, M.brassOld,
          pt(a0, 1.56 + k * 0.12, riserY + 0.058, -0.038),
          new THREE.Quaternion(), V3(0.008, 0.008, 0.008), { cast: false });

    /* --- 5. 裙板鑲邊（內外側鑲板＋框＋菱紋＋齒飾＋斜金線） --- */
    const skirtY = yAt(aM) - 0.31;
    if (skirtY > -0.17) [[S.rIn - 0.022, -1], [S.rOut + 0.022, 1]].forEach(([r, sgn]) => { // 第1階裙板全在地板下，跳過
      add('skirtPanel', gBox, MAT.stringer, pt(aM, r, skirtY),
          qRad(aM), V3(0.016, 0.34, 0.24));
      [-0.17, 0.17].forEach(dy =>
        add('skirtRail', gBox, M.brassOld, pt(aM, r, skirtY + dy),
            qRad(aM), V3(0.020, 0.03, 0.27), { cast: false }));
      [-0.12, 0.12].forEach(dt =>
        add('skirtStile', gBox, M.brassOld, pt(aM, r, skirtY, dt),
            qRad(aM), V3(0.020, 0.37, 0.03), { cast: false }));
      add('skirtDiamond', gOcta, M.darkWood, pt(aM, r + sgn * 0.008, skirtY),
          qRad(aM), V3(0.025, 0.12, 0.07), { cast: false });
      add('skirtBead', gSph, M.brass, pt(aM, r + sgn * 0.022, skirtY),
          new THREE.Quaternion(), V3(0.016, 0.016, 0.016), { cast: false });
      /* 齒飾（dentil）：裙板上緣一排小方齒 */
      for (let k = 0; k < 4; k++)
        add('dentil', gBox, M.darkWood,
            pt(aM, r, yAt(aM) - 0.095, -0.075 + k * 0.05),
            qRad(aM), V3(0.030, 0.045, 0.032));
      /* 斜金線：沿螺旋坡度貼裙板中段（燭光反光） */
      const slope = Math.atan2(S.top / (S.a1 - S.a0), r);
      const qSlope = qRad(aM).multiply(
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-slope, 0, 0)));
      add('skirtGoldLine', gBox, candle, pt(aM, r + sgn * 0.006, yAt(aM) - 0.115),
          qSlope, V3(0.008, 0.014, 0.30), { cast: false });
    });

    /* --- 6. 欄杆多段車木＋黃銅環（內側每階 2 柱；外側至 152°） --- */
    const baluster = (a, r) => {
      const baseY = yTop;                        // 柱腳踏在本階踏面木邊
      const h = yAt(a) + 0.98 - 0.05 - baseY;    // 頂入主扶手下緣
      if (h < 0.5) return;
      add('baluster', gBaluster, MAT.rail, pt(a, r, baseY),
          new THREE.Quaternion(), V3(1, h, 1));
      add('balusterPlinth', gBox, M.darkWood, pt(a, r, baseY + 0.02),
          qRad(a), V3(0.11, 0.04, 0.11));
      add('balusterShoe', gCyl, M.brassOld, pt(a, r, baseY + 0.045),
          new THREE.Quaternion(), V3(0.056, 0.018, 0.056), { cast: false });
      [[0.145, 0.043], [0.52, 0.049], [0.84, 0.041]].forEach(([f, rr]) =>
        add('balusterRing', gRing, M.brass, pt(a, r, baseY + h * f),
            qFlat, V3(rr, rr, rr), { cast: false }));
    };
    [1 / 3, 2 / 3].forEach(f => baluster(a0 + dA * f, S.rIn + 0.09));
    if (aM < 152 * DEG) [1 / 3, 2 / 3].forEach(f => baluster(a0 + dA * f, S.rOut - 0.09));

    /* --- 7b. 扶手接環（每階一環，套主扶手＋下層桿，方向沿螺旋切線） --- */
    const helixTan = (a, r) => V3(-Math.sin(a) * r, S.top / (S.a1 - S.a0),
                                  Math.cos(a) * r).normalize();
    [[S.rIn + 0.09, 0.98, 0.067], [S.rIn + 0.09, 0.58, 0.036]].forEach(([r, dy, rr]) => {
      const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), helixTan(aM, r));
      add('railCollar', gRing, M.brass, pt(aM, r, yAt(aM) + dy), q,
          V3(rr, rr, rr), { cast: false });
    });

    /* --- 9. 梯下拱飾＋托座卷渦＋吊珠＋底肋（低階貼地者跳過） --- */
    if (yAt(aM) - 0.60 > 0.30) {
      add('underArch', gArch, M.brassOld, pt(aM, S.rIn - 0.02, yAt(aM) - 0.60),
          qFaceOut(aM), V3(0.095, 0.070, 0.095));
      add('archDrop', gCone, M.brass, pt(aM, S.rIn - 0.02, yAt(aM) - 0.645),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)),
          V3(0.016, 0.05, 0.016), { cast: false });
      add('archBead', gSph, M.brass, pt(aM, S.rIn - 0.02, yAt(aM) - 0.685),
          new THREE.Quaternion(), V3(0.011, 0.011, 0.011), { cast: false });
    }
    if (yAt(a0) - 0.62 > 0.22) {
      add('corbelScroll', gScroll, MAT.stringer, pt(a0, S.rIn - 0.03, yAt(a0) - 0.66),
          qFaceTan(a0), V3(0.070, 0.070, 0.070));
      add('corbelCore', gSph, M.brassOld, pt(a0, S.rIn - 0.03, yAt(a0) - 0.66),
          new THREE.Quaternion(), V3(0.020, 0.020, 0.020), { cast: false });
    }
    if (yTop > 0.55) {                           // 梯底徑向底肋＋端銅帽
      add('soffitRib', gBox, MAT.stringer, pt(aM, 2.16, yTop - 0.205),
          qRad(aM), V3(1.30, 0.07, 0.05));
      [1.53, 2.79].forEach(r =>
        add('ribCap', gBox, M.brassOld, pt(aM, r, yTop - 0.205),
            qRad(aM), V3(0.05, 0.09, 0.07), { cast: false }));
    }

    /* --- 10. 燭光反光條（踏面內外緣）＋反光碟（每 3 階，內裙板） --- */
    [[S.rIn + 0.035], [S.rOut - 0.035]].forEach(([r]) =>
      add('edgeGlow', gBox, candle, pt(aM, r, yTop + 0.0025),
          qRad(aM), V3(0.018, 0.005, r * dA - 0.01), { cast: false }));
    if (i % 3 === 1) {
      const discQ = new THREE.Quaternion().setFromUnitVectors(
        V3(0, 1, 0), V3(-Math.cos(aM), 0, -Math.sin(aM)));
      add('reflector', gCyl, candle, pt(aM, S.rIn - 0.032, skirtY), discQ,
          V3(0.040, 0.010, 0.040), { cast: false });
      add('reflectorCore', gCyl, M.cream, pt(aM, S.rIn - 0.038, skirtY), discQ,
          V3(0.018, 0.014, 0.018), { cast: false });
      add('reflectorRim', gRing, M.brassOld, pt(aM, S.rIn - 0.038, skirtY),
          qFaceOut(aM), V3(0.040, 0.040, 0.040), { cast: false });
    }
  }

  /* ================================================================
     7. 扶手雙層：下層木桿＋黃銅珠桿＋主扶手頂鑲線（螺旋管）
     ================================================================ */
  function helixTube(r, yOff, radius, mat, aFrom = S.a0, aTo = S.a1) {
    const pts = [];
    for (let k = 0; k <= 44; k++) {
      const a = aFrom + (aTo - aFrom) * k / 44;
      pts.push(pt(a, r, yAt(a) + yOff));
    }
    const m = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, radius, 10), mat);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m); looseMeshes++;
    return m;
  }
  helixTube(S.rIn + 0.09, 0.58, 0.030, MAT.rail);              // 內下層木桿
  helixTube(S.rIn + 0.09, 0.665, 0.011, M.brass);              // 內黃銅珠桿
  helixTube(S.rIn + 0.09, 1.038, 0.008, candle);               // 主扶手頂反光鑲線
  helixTube(S.rOut - 0.09, 0.58, 0.030, MAT.rail, S.a0, 152 * DEG);
  helixTube(S.rOut - 0.09, 0.665, 0.011, M.brass, S.a0, 152 * DEG);
  helixTube(S.rOut - 0.09, 1.035, 0.008, candle, S.a0, 152 * DEG);

  /* ================================================================
     8. 柱頭多層（既有 3 柱加層）＋外扶手 152° 收尾柱
     ================================================================ */
  function dressNewel(a, r, baseY, withPost) {
    const [x, , z] = [pt(a, r, 0).x, 0, pt(a, r, 0).z];
    if (withPost) {                              // 收尾柱本體（既有缺）
      cyl(0.075, 0.10, 0.92, MAT.stringer, x, baseY + 0.46, z, 12, group);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), M.brass);
      orb.position.set(x, baseY + 1.08, z); orb.castShadow = true;
      group.add(orb); looseMeshes++;
    }
    box(0.24, 0.07, 0.24, MAT.stringer, x, baseY + 0.035, z, -a, group); looseMeshes++;
    box(0.19, 0.06, 0.19, M.darkWood, x, baseY + 0.10, z, -a, group); looseMeshes++;
    cyl(0.13, 0.085, 0.10, M.brassOld, x, baseY + 0.99, z, 14, group); looseMeshes++;
    box(0.20, 0.035, 0.20, M.darkWood, x, baseY + 1.055, z, -a, group); looseMeshes++;
    [0.22, 0.62].forEach(dy =>                   // 柱身黃銅領環
      add('newelCollar', gRing, M.brassOld, V3(x, baseY + dy, z),
          qFlat, V3(0.105, 0.105, 0.105), { cast: false }));
    for (let k = 0; k < 4; k++) {                // 柱身四面鑲板＋菱紋
      const phi = a + k * Math.PI / 2;
      const px = x + Math.cos(phi) * 0.098, pz = z + Math.sin(phi) * 0.098;
      add('newelPanel', gBox, M.darkWood, V3(px, baseY + 0.44, pz),
          qY(Math.PI / 2 - phi), V3(0.09, 0.34, 0.015));
      add('newelDiamond', gOcta, M.brassOld,
          V3(x + Math.cos(phi) * 0.108, baseY + 0.44, z + Math.sin(phi) * 0.108),
          qY(Math.PI / 2 - phi), V3(0.035, 0.09, 0.018), { cast: false });
    }
    /* 球頂小尖＋珠（既有銅球 y+1.16 r.115 之上） */
    add('newelSpike', gCone, M.brass, V3(x, baseY + 1.315, z),
        new THREE.Quaternion(), V3(0.030, 0.09, 0.030));
    add('newelTipBead', gSph, M.brass, V3(x, baseY + 1.375, z),
        new THREE.Quaternion(), V3(0.016, 0.016, 0.016), { cast: false });
    add('newelOrbBand', gRing, M.brassOld, V3(x, baseY + 1.16, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2.6, 0, 0.5)),
        V3(0.117, 0.117, 0.117), { cast: false });
  }
  dressNewel(S.a0 - 0.01, S.rIn + 0.09, 0, false);          // 樓梯口內柱
  dressNewel(S.a0 - 0.01, S.rOut - 0.09, 0, false);         // 樓梯口外柱
  dressNewel(S.a1 + 0.01, S.rIn + 0.09, S.top, false);      // 頂端內柱
  /* 頂端柱懸空補托座（其位置在平台南緣外，既有柱腳無支撐） */
  { const p = pt(S.a1 + 0.01, S.rIn + 0.09, 0);
    cyl(0.05, 0.13, 0.22, MAT.stringer, p.x, S.top - 0.11, p.z, 12, group);
    looseMeshes++; }
  /* 外扶手 152° 收尾柱：柱腳踏在第 12 階（i=11）踏面 */
  dressNewel(152 * DEG, S.rOut - 0.09, rise * 12, true);

  /* ---------- 產生 InstancedMesh ---------- */
  const breakdown = {};
  let instances = 0;
  const m4 = new THREE.Matrix4();
  for (const [key, b] of buckets) {
    const im = new THREE.InstancedMesh(b.geo, b.mat, b.items.length);
    im.castShadow = b.cast; im.receiveShadow = b.recv;
    b.items.forEach((it, idx) => {
      m4.compose(it.pos, it.quat, it.scale);
      im.setMatrixAt(idx, m4);
      if (it.tint) im.setColorAt(idx, it.tint);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.name = 'stair-' + key;
    group.add(im);
    breakdown[key] = b.items.length;
    instances += b.items.length;
  }
  breakdown._looseMeshes = looseMeshes;
  breakdown._drawCalls = buckets.size + looseMeshes;
  return { count: instances + looseMeshes, group, breakdown };
}
