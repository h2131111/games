/* ================================================================
   鐘樓公館 3D — 挑高大窗多層細節 + 梵谷星空風格（parts/layer-window.js）
   ----------------------------------------------------------------
   目標：左牆挑高哥德大窗（winG 在 (-7.94,3.25,-2.75)、rotation.y=PI/2、
   寬 2.7m、高 local y -2.9→2.95＝世界 0.35→6.2m）再疊很多層：
   多層窗框 / 拱石圈 / 拱心石 / 玫瑰窗花瓣 / 菱格鉛條立體化 /
   窗台多層 / 垂簾褶邊流蘇 / 玻璃霧面邊角，
   並把窗外夜景換成「梵谷星空風格」程序油畫（學風格、不抄原畫：
   深藍渦卷雲帶、旋轉星群光暈、彎月、短促方向性筆觸），
   另加 3 幅同風格牆上油畫（不同構圖）+ 多層鎏金框。

   星空面座標（重要）：
   - 原夜景 nightTex 是貼在不透明 pane（winG local z=0）上的，
     把新星空面放到窗外（local z<0）會被 pane 完全擋住、看不見。
   - 因此星空面用同一個 winShape 做 ShapeGeometry，放在 local z=0.018：
     在原 pane 前方、菱格鉛條貼圖（z=0.045）與窗櫺（z=0.07）後方，
     視覺上取代原夜景（opacity 0.94，原塔影只剩極淡底影），
     深度順序仍是 星空 → 鉛條 → 窗櫺 → 窗框。
   - 若整合者想改成真窗外：把 paneMat 改 transparent/opacity≈0.25，
     再把本檔 skyMesh.position.z 改 -0.4 即可（預設不這樣做）。

   白點防線：
   - 無 Points / Sprite / additive；星光只畫在 canvas 裡，
     星核用米黃 #f2e3b0 不用純白，光暈大而柔（alpha ≤ 0.5）。
   - 星空/油畫材質 emissiveIntensity ≤ 0.32、roughness ≥ 0.5；
     玫瑰窗寶石 emissive 0.18、roughness 0.35；霧面 roughness 0.7。
   - 不新增光源；重複小件（鉛條/珠串/流蘇/拱石）全部 InstancedMesh。

   用法（詳見 layer-window.md）：
     import { buildLayerWindow } from './parts/layer-window.js';
     const layerWindow = buildLayerWindow(THREE, scene, M, MAT, box, cyl);
   建議呼叫點：index.html 垂簾 curtain(...) 四行之後（約 1538 行後），
   這樣流蘇/帷幔在垂簾前方的位置關係最直觀；放其他位置也不會壞
   （全部靠 z 深度排序，不依賴建立順序）。
   依賴：THREE, scene, M（brass/brassOld/iron/darkWood/red）、
   MAT（stringer/rail）、box(w,h,d,mat,x,y,z,ry,parent)、
   cyl(rt,rb,h,mat,x,y,z,seg,parent)。缺的材質會自動 fallback 自建。
   ================================================================ */

export function buildLayerWindow(THREE, scene, M, MAT, box, cyl) {
  /* ---------- 種子亂數（每次生成同一張星空，截圖可重現） ---------- */
  const rng = seed => {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  };

  /* ---------- 材質（優先重用全場 M / MAT，缺了才自建） ---------- */
  const std = o => new THREE.MeshStandardMaterial(o);
  const brass     = M.brass     || std({ color: 0xc9973f, roughness: 0.36, metalness: 0.85 });
  const brassOld  = M.brassOld  || std({ color: 0x8f6a2a, roughness: 0.5,  metalness: 0.8 });
  const iron      = M.iron      || std({ color: 0x2b2d33, roughness: 0.52, metalness: 0.75 });
  const darkWood  = M.darkWood  || std({ color: 0x3d2513, roughness: 0.8 });
  const velvet    = M.red       || std({ color: 0x7c1622, roughness: 0.94 });
  const stringer  = (MAT && MAT.stringer) || darkWood;
  const rail      = (MAT && MAT.rail) || darkWood;
  const stone     = std({ color: 0x6f6355, roughness: 0.82, metalness: 0.02 });
  const stoneDark = std({ color: 0x4e463c, roughness: 0.86, metalness: 0.02 });
  const leadMat   = std({ color: 0x22242a, roughness: 0.46, metalness: 0.72 });
  const gemMat    = std({ color: 0xb97e2e, roughness: 0.35, metalness: 0.1,
                          emissive: 0x8a5410, emissiveIntensity: 0.18 });
  const tasselMat = std({ color: 0xa8823c, roughness: 0.62, metalness: 0.55 });

  /* ---------- 小工具 ---------- */
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  /* 重複小件一律 instancing：list = [{p:[x,y,z], r:[rx,ry,rz], s:[sx,sy,sz]}] */
  function inst(parent, geo, mat, list, shadow = true) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const d = new THREE.Object3D();
    list.forEach((t, i) => {
      d.position.set(t.p[0], t.p[1], t.p[2]);
      const r = t.r || [0, 0, 0]; d.rotation.set(r[0], r[1], r[2]);
      const s = t.s || [1, 1, 1]; d.scale.set(s[0], s[1], s[2]);
      d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    });
    im.castShadow = shadow; im.receiveShadow = true;
    parent.add(im); return im;
  }
  function tube(parent, pts, radius, mat, closed = false, seg = 110) {
    const curve = new THREE.CatmullRomCurve3(pts, closed);
    return mesh(parent, new THREE.TubeGeometry(curve, seg, radius, 8), mat);
  }
  function torus(parent, R, r, mat, x, y, z, seg = 44) {
    return mesh(parent, new THREE.TorusGeometry(R, r, 10, seg), mat, x, y, z);
  }

  /* ================================================================
     梵谷星空風格 canvas 程序油畫（學風格、不抄原畫構圖）
     繪製層次（每一層都是短促方向性筆觸，不用平滑漸層充數）：
       1 底色漸層（只當底，馬上被筆觸蓋滿）
       2 流場短筆觸鋪滿天空（方向由渦卷中心 + 波浪帶決定）
       3 渦卷雲帶：同心斷續弧筆觸，一圈比一圈亮
       4 橫向翻捲雲帶：正弦波列短筆觸
       5 星群：柔光暈 → 同心斷續光環筆觸 → 米黃星核（非純白）
       6 彎月：柔光暈 + 光環 + 彎月形內短筆觸
       7 前景剪影：山丘 / 塔影村落（暖窗）/ 絲柏樹影，內部再壓短筆觸
       8 厚塗高光碎筆 + 柔暗角
     variant: 'window'（窗，雙渦+彎月+塔影+絲柏）
              'twin'  （油畫A，雙渦對望+絲柏）
              'vortex'（油畫B，單大渦+彎月+村落）
              'waves' （油畫C，橫向波浪雲帶+尖塔）
     ================================================================ */
  const SKY_DEEP  = ['#0a1c46', '#0e2a5e', '#123a7a', '#16407e'];
  const SKY_MID   = ['#1b4f96', '#1f5fa8', '#2a6db4', '#2e7ab8'];
  const SKY_LIGHT = ['#4a94c4', '#6aabce', '#8fc3d8', '#a8d0dc'];
  const STAR_WARM = ['#e8d492', '#f2e3b0', '#e3c878', '#d9e6ee'];
  const HILL_COL  = ['#12283e', '#16324a', '#0e2032', '#1a3a54'];
  const CYP_COL   = ['#0c2418', '#123322', '#081a12', '#1a442c'];

  function paintStarry(g, w, h, variant, seed) {
    const R = rng(seed);
    const pick = a => a[(R() * a.length) | 0];
    const rr = (a, b) => a + R() * (b - a);

    /* 渦卷中心（正規化座標）與彎月位置，依構圖不同 */
    const conf = {
      window: { vortices: [[0.34, 0.30, 0.30], [0.72, 0.52, 0.24]],
                moon: [0.80, 0.13], stars: 12, cypress: 0.14, village: true,  spire: false },
      twin:   { vortices: [[0.28, 0.34, 0.30], [0.74, 0.30, 0.28]],
                moon: null,         stars: 10, cypress: 0.82, village: false, spire: false },
      vortex: { vortices: [[0.50, 0.36, 0.42]],
                moon: [0.82, 0.16], stars: 9,  cypress: null, village: true,  spire: false },
      waves:  { vortices: [[0.24, 0.24, 0.20], [0.78, 0.42, 0.22]],
                moon: [0.16, 0.14], stars: 11, cypress: 0.12, village: false, spire: true },
    }[variant];
    const vortices = conf.vortices.map(([x, y, r]) => ({ x: x * w, y: y * h, r: r * w }));

    /* 短促方向性筆觸：一小段粗線，圓頭，帶透明度 */
    g.lineCap = 'round';
    function stroke(x, y, ang, len, wid, col, alpha) {
      g.strokeStyle = col; g.globalAlpha = alpha; g.lineWidth = wid;
      const dx = Math.cos(ang) * len / 2, dy = Math.sin(ang) * len / 2;
      g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke();
      g.globalAlpha = 1;
    }
    /* 流場方向：渦卷切線（近渦心越強）+ 橫向波浪 */
    function flowAng(x, y) {
      let vx = 1, vy = Math.sin(x / w * 6.2 + y / h * 3.1) * 0.55;
      for (const v of vortices) {
        const dx = x - v.x, dy = y - v.y, d = Math.hypot(dx, dy) + 1;
        const k = Math.max(0, 1 - d / (v.r * 2.6)) * 2.4;
        vx += (-dy / d) * k; vy += (dx / d) * k;
      }
      return Math.atan2(vy, vx);
    }

    /* 1 底色漸層（深藍 → 青藍地平） */
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#081a40'); gr.addColorStop(0.45, '#123a7a');
    gr.addColorStop(0.78, '#1d5a8c'); gr.addColorStop(1, '#2a6d96');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);

    /* 2 流場短筆觸鋪滿：上深下亮，筆長約畫寬 3–7% */
    const unit = w / 512;
    const nBase = Math.round(w * h / 260);
    for (let i = 0; i < nBase; i++) {
      const x = R() * w, y = R() * h * 0.94, t = y / h;
      const col = t < 0.35 ? pick(R() < 0.7 ? SKY_DEEP : SKY_MID)
                : t < 0.7  ? pick(R() < 0.65 ? SKY_MID : SKY_LIGHT)
                           : pick(R() < 0.55 ? SKY_LIGHT : SKY_MID);
      stroke(x, y, flowAng(x, y) + rr(-0.14, 0.14),
             rr(16, 38) * unit, rr(4.5, 8.5) * unit, col, rr(0.45, 0.9));
    }

    /* 3 渦卷雲帶：同心斷續弧，一圈圈往外變淡變寬 */
    for (const v of vortices) {
      for (let ring = 0; ring < 9; ring++) {
        const rad = v.r * (0.16 + ring * 0.13);
        const col = ring < 3 ? pick(SKY_LIGHT) : ring < 6 ? pick(SKY_MID) : pick(SKY_DEEP);
        const steps = Math.max(10, Math.round(rad / (7 * unit)));
        const a0 = R() * Math.PI * 2;
        for (let i = 0; i < steps; i++) {
          if (R() < 0.22) continue; /* 斷續感 */
          const a = a0 + i / steps * Math.PI * 2 + ring * 0.35;
          const x = v.x + Math.cos(a) * rad, y = v.y + Math.sin(a) * rad * 0.82;
          stroke(x, y, a + Math.PI / 2 + rr(-0.1, 0.1),
                 rr(15, 30) * unit, rr(4, 7.5) * unit,
                 R() < 0.18 ? pick(STAR_WARM) : col, rr(0.5, 0.92));
        }
      }
    }

    /* 4 橫向翻捲雲帶：2–3 條正弦波列 */
    const bands = variant === 'waves' ? [0.30, 0.48, 0.64] : [0.58, 0.72];
    for (const by of bands) {
      for (let x = 0; x < w; x += 9 * unit) {
        const y = by * h + Math.sin(x / w * 9 + by * 20) * h * 0.022 + rr(-4, 4) * unit;
        const slope = Math.cos(x / w * 9 + by * 20) * 0.5;
        stroke(x, y, Math.atan(slope) + rr(-0.1, 0.1),
               rr(18, 34) * unit, rr(5, 8.5) * unit,
               pick(R() < 0.6 ? SKY_LIGHT : SKY_MID), rr(0.5, 0.9));
      }
    }

    /* 5 星群：柔光暈（alpha≤0.42）+ 同心斷續光環 + 米黃星核 */
    function star(x, y, r) {
      const halo = g.createRadialGradient(x, y, 0, x, y, r * 5.2);
      halo.addColorStop(0, 'rgba(242,227,176,0.42)');
      halo.addColorStop(0.4, 'rgba(214,228,238,0.20)');
      halo.addColorStop(1, 'rgba(190,214,235,0)');
      g.fillStyle = halo;
      g.beginPath(); g.arc(x, y, r * 5.2, 0, 7); g.fill();
      for (let ring = 1; ring <= 3; ring++) {
        const rad = r * (1.25 + ring * 0.72), steps = 12 + ring * 5, a0 = R() * 7;
        for (let i = 0; i < steps; i++) {
          if (R() < 0.34) continue;
          const a = a0 + i / steps * Math.PI * 2;
          const jr = rad * rr(0.88, 1.14); /* 半徑抖動，避免正圓甜甜圈感 */
          stroke(x + Math.cos(a) * jr, y + Math.sin(a) * jr * 0.92,
                 a + Math.PI / 2 + rr(-0.22, 0.22), rr(11, 20) * unit, rr(3, 5) * unit,
                 R() < 0.35 ? pick(SKY_LIGHT) : pick(STAR_WARM),
                 rr(0.32, 0.72) * (1 - ring * 0.16));
        }
      }
      g.fillStyle = '#f2e3b0';
      g.beginPath(); g.arc(x, y, r * 1.15, 0, 7); g.fill();
      stroke(x, y, rr(-0.4, 0.4), r * 3.0, r * 0.9, '#e8d492', 0.85);
      stroke(x, y, Math.PI / 2 + rr(-0.4, 0.4), r * 2.4, r * 0.7, '#f2e3b0', 0.7);
    }
    const moonXY = conf.moon ? [conf.moon[0] * w, conf.moon[1] * h] : null;
    let placed = 0, guard = 0;
    while (placed < conf.stars && guard++ < 300) {
      const x = rr(0.06, 0.94) * w, y = rr(0.05, 0.68) * h;
      if (moonXY && Math.hypot(x - moonXY[0], y - moonXY[1]) < w * 0.17) continue;
      star(x, y, rr(3.2, 6.2) * unit); placed++;
    }
    /* 遠星碎點：小而暗的短筆，不用白點 */
    for (let i = 0; i < 90; i++)
      stroke(R() * w, R() * h * 0.75, rr(-0.5, 0.5),
             rr(4, 8) * unit, rr(1.8, 2.8) * unit, pick(STAR_WARM), rr(0.3, 0.6));

    /* 6 彎月：光暈 + 光環筆觸 + 彎月形內方向短筆 */
    if (moonXY) {
      const [mx, my] = moonXY, mr = w * 0.082;
      const halo = g.createRadialGradient(mx, my, 0, mx, my, mr * 2.9);
      halo.addColorStop(0, 'rgba(242,227,176,0.38)');
      halo.addColorStop(1, 'rgba(214,228,238,0)');
      g.fillStyle = halo;
      g.beginPath(); g.arc(mx, my, mr * 2.9, 0, 7); g.fill();
      for (let ring = 1; ring <= 2; ring++) {
        const rad = mr * (1.35 + ring * 0.5), steps = 24, a0 = R() * 7;
        for (let i = 0; i < steps; i++) {
          if (R() < 0.38) continue;
          const a = a0 + i / steps * Math.PI * 2;
          const jr = rad * rr(0.9, 1.12);
          stroke(mx + Math.cos(a) * jr, my + Math.sin(a) * jr * 0.94,
                 a + Math.PI / 2 + rr(-0.2, 0.2), rr(12, 22) * unit, rr(3.5, 6) * unit,
                 R() < 0.3 ? pick(SKY_LIGHT) : pick(STAR_WARM),
                 rr(0.35, 0.7) * (1 - ring * 0.18));
        }
      }
      g.save();
      g.beginPath();
      g.arc(mx, my, mr, Math.PI * 0.32, Math.PI * 1.68, false);
      g.arc(mx + mr * 0.52, my, mr * 0.86, Math.PI * 1.62, Math.PI * 0.38, true);
      g.closePath(); g.clip();
      g.fillStyle = '#ecd88e'; g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
      for (let i = 0; i < 46; i++)
        stroke(mx + rr(-mr, mr * 0.4), my + rr(-mr, mr), rr(1.1, 1.9),
               rr(10, 20) * unit, rr(3.5, 6) * unit,
               pick(['#f2e3b0', '#e3c878', '#d9b95e']), rr(0.55, 0.95));
      g.restore();
    }

    /* 7a 前景山丘：剪影 + 內部橫向短筆 */
    const hillY = x => h * 0.86 + Math.sin(x / w * 5.1 + seed) * h * 0.025
                       + Math.sin(x / w * 11.7) * h * 0.012;
    g.fillStyle = '#10263c';
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, hillY(x));
    g.lineTo(w, h); g.closePath(); g.fill();
    for (let i = 0; i < w * h / 520; i++) {
      const x = R() * w, y = rr(hillY(x), h);
      stroke(x, y, rr(-0.16, 0.16), rr(14, 30) * unit, rr(4, 7) * unit,
             pick(HILL_COL), rr(0.5, 0.9));
    }

    /* 7b 塔影村落 / 尖塔：剪影 + 暖黃小窗（壓暗，不爆白） */
    function house(x, base, bw, bh) {
      g.fillStyle = '#0a1826';
      g.fillRect(x, base - bh, bw, bh);
      g.beginPath();
      g.moveTo(x - bw * 0.08, base - bh);
      g.lineTo(x + bw / 2, base - bh - bw * 0.55);
      g.lineTo(x + bw * 1.08, base - bh);
      g.closePath(); g.fill();
      for (let wy = base - bh + 8 * unit; wy < base - 8 * unit; wy += 15 * unit)
        for (let wx = x + 6 * unit; wx < x + bw - 6 * unit; wx += 13 * unit)
          if (R() < 0.42) {
            g.fillStyle = R() < 0.5 ? 'rgba(232,180,92,0.85)' : 'rgba(217,160,74,0.8)';
            g.fillRect(wx, wy, 5 * unit, 7 * unit);
          }
    }
    if (conf.village) {
      let x = w * 0.52;
      while (x < w * 0.97) {
        const bw = rr(0.07, 0.13) * w, bh = rr(0.07, 0.15) * h;
        house(x, hillY(x + bw / 2) + h * 0.03, bw, bh);
        x += bw + rr(0.01, 0.035) * w;
      }
      /* 教堂塔：高塔 + 尖頂 + 一扇暖窗 */
      const tx = w * 0.63, tw = w * 0.075, tb = hillY(tx) + h * 0.03, th = h * 0.24;
      g.fillStyle = '#081422';
      g.fillRect(tx - tw / 2, tb - th, tw, th);
      g.beginPath();
      g.moveTo(tx - tw * 0.72, tb - th); g.lineTo(tx, tb - th - h * 0.11);
      g.lineTo(tx + tw * 0.72, tb - th); g.closePath(); g.fill();
      g.fillStyle = 'rgba(238,196,110,0.9)';
      g.beginPath(); g.arc(tx, tb - th + h * 0.045, 6 * unit, 0, 7); g.fill();
    }
    if (conf.spire) {
      const tx = w * 0.68, tw = w * 0.11, tb = hillY(tx) + h * 0.035, th = h * 0.26;
      g.fillStyle = '#081422';
      g.fillRect(tx - tw / 2, tb - th, tw, th);
      g.beginPath();
      g.moveTo(tx - tw * 0.8, tb - th); g.lineTo(tx, tb - th - h * 0.15);
      g.lineTo(tx + tw * 0.8, tb - th); g.closePath(); g.fill();
      house(w * 0.78, hillY(w * 0.83) + h * 0.03, w * 0.11, h * 0.10);
      house(w * 0.86, hillY(w * 0.91) + h * 0.03, w * 0.10, h * 0.08);
      g.fillStyle = 'rgba(238,196,110,0.9)';
      g.beginPath(); g.arc(tx, tb - th + h * 0.05, 6.5 * unit, 0, 7); g.fill();
    }

    /* 7c 絲柏樹影：火焰形剪影 + 內部垂直波浪短筆（深綠藍） */
    if (conf.cypress !== null && conf.cypress !== undefined) {
      const cx = conf.cypress * w, base = h * 1.01, top = h * 0.32, cw = w * 0.115;
      const edge = t => cw * (0.45 + 0.55 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62))
                        * (1 - t * 0.35) * (1 - Math.pow(t, 8) * 0.8)
                        + Math.sin(t * 17 + seed) * w * 0.01;
      const curl = t => Math.sin(t * 5.2 + seed) * w * 0.02 * t
                        + t * t * w * 0.035; /* 樹梢火焰捲曲 */
      g.fillStyle = '#0a2014';
      g.beginPath(); g.moveTo(cx - edge(0), base);
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        g.lineTo(cx + curl(t) - edge(t) + Math.sin(t * 11) * w * 0.014,
                 base - (base - top) * t);
      }
      for (let i = 28; i >= 0; i--) {
        const t = i / 28;
        g.lineTo(cx + curl(t) + edge(t) + Math.sin(t * 11 + 2) * w * 0.014,
                 base - (base - top) * t);
      }
      g.closePath(); g.fill();
      for (let i = 0; i < 420; i++) {
        const t = R(), y = base - (base - top) * t;
        const x = cx + curl(t) + rr(-1, 1) * edge(t) * 0.85;
        stroke(x, y, Math.PI / 2 + Math.sin(t * 12 + x) * 0.45 + rr(-0.2, 0.2),
               rr(12, 26) * unit, rr(3.5, 6.5) * unit, pick(CYP_COL), rr(0.55, 0.95));
      }
    }

    /* 8 厚塗碎筆高光 + 柔暗角 */
    for (let i = 0; i < 260; i++) {
      const x = R() * w, y = R() * h * 0.85;
      stroke(x, y, flowAng(x, y), rr(8, 16) * unit, rr(2.5, 4) * unit,
             pick(SKY_LIGHT), rr(0.25, 0.55));
    }
    const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42,
                                      w / 2, h / 2, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(4,8,20,0)'); vg.addColorStop(1, 'rgba(4,8,20,0.42)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
  }

  function starryTexture(w, h, variant, seed) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paintStarry(c.getContext('2d'), w, h, variant, seed);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  /* 星空/油畫材質：emissive ≤0.32、roughness ≥0.5（白點防線） */
  function starryMat(tex, emissiveIntensity, opacity = 1) {
    return std({
      map: tex, emissive: 0xafc4e2, emissiveMap: tex,
      emissiveIntensity, roughness: 0.55, metalness: 0,
      transparent: opacity < 1, opacity,
    });
  }

  /* ================================================================
     大窗本體：複刻 winG 變換，在 local 座標疊層
     local: x -1.35..1.35（寬 2.7）、y -2.9..2.95、z+ 朝房間
     ================================================================ */
  const win = new THREE.Group();
  win.position.set(-7.94, 3.25, -2.75); win.rotation.y = Math.PI / 2;
  scene.add(win);

  const winShape = new THREE.Shape();
  winShape.moveTo(-1.35, -2.9); winShape.lineTo(-1.35, 1.15);
  winShape.quadraticCurveTo(-1.35, 2.45, 0, 2.95);
  winShape.quadraticCurveTo(1.35, 2.45, 1.35, 1.15);
  winShape.lineTo(1.35, -2.9); winShape.closePath();

  /* --- 層 1：梵谷星空面（取代原夜景，z=0.018，見檔頭座標說明） --- */
  const skyTex = starryTexture(640, 1408, 'window', 20270102);
  /* ShapeGeometry 的 UV 是形狀座標本身，要 remap 到 0..1 */
  skyTex.repeat.set(1 / 2.7, 1 / 5.85); skyTex.offset.set(0.5, 2.9 / 5.85);
  const skyMesh = mesh(win, new THREE.ShapeGeometry(winShape, 24),
                       starryMat(skyTex, 0.85, 0.97), 0, 1.2, -34);
  skyMesh.scale.set(9, 5.2, 1); /* 星空退到窗外遠處當天幕，小鎮建模在前方有視差 */
  skyMesh.castShadow = false; skyMesh.receiveShadow = false;

  /* --- 層 2：多層窗框（由外而內：石圈 / 黃銅圈 / 鐵圈 / 內珠圈） --- */
  const ring = (scale, dy, z, radius, mat) => {
    const pts = winShape.getPoints(56).map(p =>
      new THREE.Vector3(p.x * scale, p.y * (scale * 0.35 + 0.65) + dy, z));
    return tube(win, pts, radius, mat, true, 130);
  };
  ring(1.14, 0.03, 0.015, 0.085, stone);       /* 外石圈（最外、最後） */
  ring(1.07, 0.015, 0.045, 0.045, brassOld);   /* 黃銅圈 */
  ring(0.965, -0.01, 0.085, 0.038, iron);      /* 內鐵圈（原框 z=0.06 之內側再一圈） */
  ring(0.905, -0.03, 0.075, 0.022, brass);     /* 內金珠圈基線 */
  /* 內圈珠串：沿縮小窗形一圈小珠（instanced，壓暗黃銅） */
  {
    const beads = winShape.getPoints(120).map(p => ({
      p: [p.x * 0.905, p.y * 0.967 - 0.03, 0.095], s: [1, 1, 0.7],
    }));
    inst(win, new THREE.SphereGeometry(0.026, 8, 7), brassOld, beads, false);
  }
  /* 兩側立柱飾條：石柱身 + 三道銅環 + 柱頭柱礎（在垂簾內緣外側微露） */
  [-1, 1].forEach(s => {
    const x = s * 1.47;
    cyl(0.085, 0.095, 4.15, stone, x, -0.72, 0.10, 14, win);
    [-2.55, -0.72, 1.05].forEach(y => {
      const t = torus(win, 0.095, 0.024, brassOld, x, y, 0.10, 24);
      t.rotation.x = Math.PI / 2;
    });
    box(0.30, 0.16, 0.24, stoneDark, x, 1.42, 0.10, 0, win);   /* 柱頭 */
    box(0.24, 0.10, 0.20, brassOld, x, 1.28, 0.10, 0, win);
    box(0.30, 0.20, 0.24, stoneDark, x, -2.88, 0.10, 0, win);  /* 柱礎 */
    const ros = mesh(win, new THREE.SphereGeometry(0.075, 12, 10), brass, x, 1.42, 0.24);
    ros.scale.z = 0.45;                                        /* 柱頭玫瑰飾 */
  });

  /* --- 層 3：拱石圈（voussoir）+ 拱心石加強 --- */
  {
    const quad = (p0, p1, p2, t) => [
      (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
      (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
    const stones = [];
    [[-1.35, 1.15], [1.35, 1.15]].forEach(([sx, sy]) => {
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const [x, y] = quad([sx, sy], [sx, 2.45], [0, 2.95], t);
        const [x2, y2] = quad([sx, sy], [sx, 2.45], [0, 2.95], Math.min(1, t + 0.02));
        const tang = Math.atan2(y2 - y, x2 - x);
        const nx = Math.cos(tang + Math.PI / 2), ny = Math.sin(tang + Math.PI / 2);
        const out = (nx * x + ny * (y - 0.6)) > 0 ? 1 : -1; /* 法線朝外 */
        stones.push({
          p: [x + nx * out * 0.17, y + ny * out * 0.17, 0.05],
          r: [0, 0, tang + Math.PI / 2 - Math.PI / 2 + (out > 0 ? 0 : Math.PI)],
          s: [1, i % 2 ? 0.92 : 1.08, 1],
        });
      }
    });
    /* 拱石：楔形感靠長寬比 + 交錯長短，石材與深石交替用兩批 */
    inst(win, new THREE.BoxGeometry(0.17, 0.34, 0.13), stone,
         stones.filter((_, i) => i % 2 === 0));
    inst(win, new THREE.BoxGeometry(0.17, 0.34, 0.13), stoneDark,
         stones.filter((_, i) => i % 2 === 1));
    /* 拱心石：原有小錐之外再加楔石 + 金球 + 垂滴 finial */
    const key = box(0.26, 0.52, 0.20, stone, 0, 3.08, 0.10, 0, win);
    key.rotation.z = 0;
    box(0.34, 0.10, 0.24, brassOld, 0, 3.32, 0.10, 0, win);
    mesh(win, new THREE.SphereGeometry(0.085, 14, 12), brass, 0, 3.08, 0.24);
    const drop = mesh(win, new THREE.ConeGeometry(0.06, 0.30, 10), brass, 0, 2.72, 0.14);
    drop.rotation.x = Math.PI;
    mesh(win, new THREE.SphereGeometry(0.045, 10, 8), brassOld, 0, 2.54, 0.14);
  }

  /* --- 層 4：玫瑰窗花瓣加強（原玫瑰在 (0,2.08,0.08) r=0.52） --- */
  {
    const rose = new THREE.Group(); rose.position.set(0, 2.08, 0.10); win.add(rose);
    torus(rose, 0.63, 0.034, brassOld, 0, 0, -0.02, 52);        /* 外金圈 */
    torus(rose, 0.25, 0.028, iron, 0, 0, 0.01, 36);             /* 內鐵圈 */
    for (let i = 0; i < 12; i++) {                              /* 12 花瓣環 */
      const a = i / 12 * Math.PI * 2;
      const petal = torus(rose, 0.095, 0.021, i % 2 ? brassOld : iron,
                          Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.015, 22);
      petal.scale.set(0.78, 1.25, 1); petal.rotation.z = a - Math.PI / 2;
    }
    for (let i = 0; i < 8; i++) {                               /* 第二組輻（與原 8 輻錯開） */
      const a = (i + 0.5) / 8 * Math.PI * 2;
      const spoke = box(0.032, 0.34, 0.032, brassOld,
                        Math.cos(a) * 0.36, Math.sin(a) * 0.36, -0.01, 0, rose);
      spoke.rotation.z = a - Math.PI / 2;
    }
    const gem = mesh(rose, new THREE.IcosahedronGeometry(0.095, 0), gemMat, 0, 0, 0.05);
    gem.scale.z = 0.55;                                         /* 中心琥珀寶石（低 emissive） */
    const beads = [];
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2;
      beads.push({ p: [Math.cos(a) * 0.63, Math.sin(a) * 0.63, 0.03], s: [1, 1, 0.7] });
    }
    inst(rose, new THREE.SphereGeometry(0.024, 8, 7), brass, beads, false);
    /* 兩側小圓窗加強（原在 (±0.82,1.28) r=0.24）：內圈 + 十字 + 中心珠 */
    [-1, 1].forEach(s => {
      const g = new THREE.Group(); g.position.set(s * 0.82, 1.28, 0.10); win.add(g);
      torus(g, 0.165, 0.024, brassOld, 0, 0, 0, 32);
      box(0.035, 0.42, 0.035, iron, 0, 0, 0, 0, g);
      box(0.42, 0.035, 0.035, iron, 0, 0, 0, 0, g);
      const c = mesh(g, new THREE.SphereGeometry(0.05, 12, 10), gemMat, 0, 0, 0.03);
      c.scale.z = 0.6;
    });
  }

  const latticeL=new THREE.Group(),latticeR=new THREE.Group();
  latticeL.position.set(-1.02,0,0);latticeR.position.set(1.02,0,0);win.add(latticeL,latticeR);
  /* --- 層 5：菱格鉛條立體化（分左右扇，開窗連菱格一起開） --- */
  {
    const rect = { x0: -1.27, x1: 1.27, y0: -0.60, y1: 1.10 }; /* 菱格只在可開窗扇上方 */
    const bars = [];
    [62, -62].forEach(deg => {
      const a = deg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
      const nx = -dy, ny = dx;
      for (let c = -3.4; c <= 3.4; c += 0.34) {
        /* 直線 p = n*c + d*t，裁切到矩形（Liang–Barsky 簡化版） */
        let t0 = -10, t1 = 10;
        const px = nx * c, py = ny * c;
        const clip = (p, q) => {
          if (Math.abs(p) < 1e-6) return q >= 0;
          const t = q / p;
          if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
          else { if (t < t0) return false; if (t < t1) t1 = t; }
          return true;
        };
        if (!clip(-dx, px - rect.x0) || !clip(dx, rect.x1 - px) ||
            !clip(-dy, py - rect.y0) || !clip(dy, rect.y1 - py)) continue;
        const len = t1 - t0;
        if (len < 0.12) continue;
        const tm = (t0 + t1) / 2;
        bars.push({ p: [px + dx * tm, py + dy * tm, 0.055],
                    r: [0, 0, a], s: [len, 1, 1] });
      }
    });
    const barsL=bars.filter(b=>b.p[0]<0).map(b=>({...b,p:[b.p[0]+1.02,b.p[1],b.p[2]]}));
    const barsR=bars.filter(b=>b.p[0]>=0).map(b=>({...b,p:[b.p[0]-1.02,b.p[1],b.p[2]]}));
    inst(latticeL, new THREE.BoxGeometry(1, 0.02, 0.02), leadMat, barsL, false);
    inst(latticeR, new THREE.BoxGeometry(1, 0.02, 0.02), leadMat, barsR, false);
    /* 拱部扇形鉛條：由橫檔中心 (0,1.12) 扇出到拱緣 */
    const fan = [];
    for (let i = -3; i <= 3; i++) {
      const a = Math.PI / 2 + i * 0.30, len = i === 0 ? 1.55 : 1.28;
      fan.push({ p: [Math.cos(a) * len / 2, 1.12 + Math.sin(a) * len / 2, 0.055],
                 r: [0, 0, a - Math.PI / 2], s: [1, len, 1] });
    }
    const fanL=fan.filter(b=>b.p[0]<0).map(b=>({...b,p:[b.p[0]+1.02,b.p[1],b.p[2]]}));
    const fanR=fan.filter(b=>b.p[0]>=0).map(b=>({...b,p:[b.p[0]-1.02,b.p[1],b.p[2]]}));
    inst(latticeL, new THREE.BoxGeometry(0.024, 1, 0.024), leadMat, fanL, false);
    inst(latticeR, new THREE.BoxGeometry(0.024, 1, 0.024), leadMat, fanR, false);
    /* 橫檔加強：y=1.12 粗橫樑 + 銅珠列 + 兩根小柱（分燈柱） */
    box(2.72, 0.11, 0.10, iron, 0, 1.12, 0.09, 0, win);
    box(2.72, 0.035, 0.12, brassOld, 0, 1.205, 0.09, 0, win);
    const transomBeads = [];
    for (let x = -1.28; x <= 1.28; x += 0.128)
      transomBeads.push({ p: [x, 1.12, 0.155], s: [1, 1, 0.7] });
    inst(win, new THREE.SphereGeometry(0.026, 8, 7), brass, transomBeads, false);
    [-1.02, 1.02].forEach(x => {
      cyl(0.045, 0.05, 3.95, iron, x, -0.88, 0.10, 12, win);    /* 分燈小柱 */
      [1.02, -0.88, -2.78].forEach(y => {
        const t = torus(win, 0.058, 0.018, brassOld, x, y, 0.10, 20);
        t.rotation.x = Math.PI / 2;
      });
      box(0.16, 0.10, 0.14, brassOld, x, 1.06, 0.10, 0, win);   /* 柱頭 */
      box(0.16, 0.12, 0.14, stoneDark, x, -2.84, 0.10, 0, win);  /* 柱礎 */
    });
  }

  /* --- 層 6：窗台多層（原窗台 y=-2.98/-3.08，往前疊階 + 托座 + 圍裙） --- */
  {
    box(3.06, 0.09, 0.30, stone, 0, -2.90, 0.22, 0, win);       /* 上階石板 */
    box(2.86, 0.07, 0.22, brassOld, 0, -2.955, 0.30, 0, win);   /* 銅滴水邊 */
    box(2.66, 0.10, 0.16, stringer, 0, -3.03, 0.26, 0, win);   /* 木階 */
    box(2.52, 0.20, 0.07, rail, 0, -3.16, 0.20, 0, win);        /* 圍裙板 */
    const apronBeads = [];
    for (let x = -1.18; x <= 1.18; x += 0.118)
      apronBeads.push({ p: [x, -3.16, 0.245], s: [1, 1, 0.6] });
    inst(win, new THREE.SphereGeometry(0.024, 8, 7), brassOld, apronBeads, false);
    const ros = mesh(win, new THREE.SphereGeometry(0.085, 12, 10), brass, 0, -3.16, 0.25);
    ros.scale.z = 0.45;                                         /* 圍裙中央玫瑰飾 */
    [-1.0, 0, 1.0].forEach(x => {                               /* 三個托座 corbel */
      const b = box(0.16, 0.34, 0.10, stoneDark, x, -3.10, 0.16, 0, win);
      b.rotation.x = -0.5;
      mesh(win, new THREE.SphereGeometry(0.045, 10, 8), brassOld, x, -3.22, 0.24);
    });
    [-1.02, 1.02].forEach(x => {                                /* 窗台兩端小甕 finial */
      cyl(0.055, 0.085, 0.16, brassOld, x, -2.77, 0.24, 14, win);
      mesh(win, new THREE.SphereGeometry(0.06, 12, 10), brass, x, -2.64, 0.24);
      const tip = mesh(win, new THREE.ConeGeometry(0.032, 0.12, 10), brass, x, -2.53, 0.24);
      tip.castShadow = false;
    });
  }

  /* --- 層 7：玻璃霧面邊角 + 凝結水痕（柔 alpha 貼圖，無白點） --- */
  {
    const fogTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      const rg = g.createRadialGradient(40, 216, 8, 40, 216, 240);
      rg.addColorStop(0, 'rgba(207,224,242,0.55)');
      rg.addColorStop(0.55, 'rgba(190,212,235,0.22)');
      rg.addColorStop(1, 'rgba(190,212,235,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const fogMat = std({ map: fogTex, transparent: true, opacity: 0.35,
                         roughness: 0.7, metalness: 0, depthWrite: false,
                         emissive: 0x8fb4d8, emissiveIntensity: 0.10 });
    [[-0.92, -2.25, 0], [0.92, -2.25, Math.PI / 2],
     [-0.88, 0.72, -Math.PI / 2], [0.88, 0.72, Math.PI]].forEach(([x, y, rz]) => {
      const p = mesh(win, new THREE.PlaneGeometry(0.95, 1.35), fogMat, x, y, 0.038);
      p.rotation.z = rz; p.castShadow = false; p.receiveShadow = false;
    });
    /* 底部凝結水痕：細直紋 alpha 貼圖一條 */
    const dripTex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const g = c.getContext('2d'); const R = rng(777);
      for (let i = 0; i < 130; i++) {
        const x = R() * 512, len = 18 + R() * 95;
        g.strokeStyle = `rgba(205,226,245,${0.10 + R() * 0.22})`;
        g.lineWidth = 1.5 + R() * 2.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, 128); g.lineTo(x + (R() - 0.5) * 5, 128 - len); g.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const drip = mesh(win, new THREE.PlaneGeometry(2.55, 0.65),
      std({ map: dripTex, transparent: true, opacity: 0.9, roughness: 0.65,
            metalness: 0, depthWrite: false,
            emissive: 0x8fb4d8, emissiveIntensity: 0.08 }), 0, -2.52, 0.04);
    drip.castShadow = false; drip.receiveShadow = false;
  }

  /* --- 層 8：垂簾褶邊流蘇 + 帷幔（原垂簾中心 local x=±1.67、z≈0.24） --- */
  {
    const tassels = [];
    const addTassel = (x, y, z, s = 1) =>
      tassels.push({ p: [x, y, z], r: [Math.PI, 0, 0], s: [s, s, s] });
    [-1, 1].forEach(side => {
      const edgeX = side * 1.16;                                /* 垂簾內緣 */
      /* 金辮邊：沿內緣的波浪管（貼褶皺起伏） */
      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const t = i / 36, y = 2.45 - t * 5.35;
        pts.push(new THREE.Vector3(
          edgeX + Math.sin(t * 22) * 0.022, y, 0.345 + Math.cos(t * 22) * 0.02));
      }
      tube(win, pts, 0.02, tasselMat, false, 90);
      /* 內緣流蘇列 */
      for (let y = 2.32; y >= -2.78; y -= 0.17) addTassel(edgeX, y, 0.36);
      /* 底緣流蘇（內半段） */
      for (let x = 1.16; x <= 1.78; x += 0.155) addTassel(side * x, -2.98, 0.34);
      /* 綁帶玫瑰飾（原綁帶在 local y≈-0.76） */
      const ros = mesh(win, new THREE.SphereGeometry(0.09, 12, 10), brass,
                       side * 1.30, -0.76, 0.38);
      ros.scale.z = 0.5;
      torus(win, 0.13, 0.022, brassOld, side * 1.30, -0.76, 0.36, 28);
      addTassel(side * 1.30, -0.94, 0.38, 1.5);                 /* 綁帶大流蘇 */
      addTassel(side * 1.22, -0.92, 0.37, 1.25);
      addTassel(side * 1.38, -0.92, 0.37, 1.25);
      /* 側帷幔 swag：由外上斜垂到內側，避開中央玫瑰窗 */
      const swagPts = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        swagPts.push(new THREE.Vector3(
          side * (1.42 - t * 0.82),
          2.62 - Math.sin(t * Math.PI) * 0.34 - t * 0.10,
          0.38 + Math.sin(t * Math.PI) * 0.05));
      }
      tube(win, swagPts, 0.085, velvet, false, 40);
      const swagPts2 = swagPts.map(p => new THREE.Vector3(p.x, p.y - 0.13, p.z - 0.015));
      tube(win, swagPts2, 0.055, velvet, false, 40);            /* 第二層褶 */
      for (let i = 1; i < 20; i += 2) {                         /* 帷幔下緣流蘇 */
        const p = swagPts[i];
        addTassel(p.x, p.y - 0.20, p.z + 0.01, 0.9);
      }
    });
    /* 中央小帷幔（玫瑰窗上方） */
    const cPts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      cPts.push(new THREE.Vector3(-0.52 + t * 1.04,
        2.86 - Math.sin(t * Math.PI) * 0.20, 0.36));
    }
    tube(win, cPts, 0.07, velvet, false, 36);
    for (let i = 1; i < 16; i += 2) addTassel(cPts[i].x, cPts[i].y - 0.16, 0.37, 0.85);
    /* 全部流蘇一次 instanced（錐體倒掛 + 頂珠感靠錐底寬度） */
    inst(win, new THREE.ConeGeometry(0.032, 0.13, 9), tasselMat, tassels, false);
  }

  /* ================================================================
     牆上油畫 ×3：同風格星空、不同構圖、多層鎏金框
     位置避開既有畫作/垂簾/大鐘（見 layer-window.md 對照表）
     ================================================================ */
  function starryPainting(x, y, z, ry, w, h, variant, seed) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    scene.add(g);
    box(w + 0.34, h + 0.34, 0.07, darkWood, 0, 0, -0.01, 0, g);  /* 背板 */
    /* 三層框條（四邊分開做，有階梯深度，不是實心板疊） */
    const frameLayer = (inset, bar, depth, zOff, mat) => {
      const fw = w + inset * 2, fh = h + inset * 2;
      box(fw, bar, depth, mat, 0,  fh / 2 - bar / 2, zOff, 0, g);
      box(fw, bar, depth, mat, 0, -fh / 2 + bar / 2, zOff, 0, g);
      box(bar, fh - bar * 2, depth, mat, -fw / 2 + bar / 2, 0, zOff, 0, g);
      box(bar, fh - bar * 2, depth, mat,  fw / 2 - bar / 2, 0, zOff, 0, g);
    };
    frameLayer(0.13, 0.13, 0.10, 0.02, brassOld);               /* 外框：舊金 */
    frameLayer(0.055, 0.075, 0.13, 0.035, brass);               /* 中框：亮金 */
    frameLayer(0.012, 0.045, 0.10, 0.05, darkWood);             /* 內襯：深木 */
    /* 四角玫瑰飾 + 內緣珠串 + 銘牌 */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const ros = mesh(g, new THREE.SphereGeometry(0.085, 12, 10), brass,
                       sx * (w / 2 + 0.10), sy * (h / 2 + 0.10), 0.09);
      ros.scale.z = 0.5;
      const leaf = mesh(g, new THREE.ConeGeometry(0.04, 0.16, 8), brassOld,
                        sx * (w / 2 + 0.10), sy * (h / 2 + 0.10), 0.07);
      leaf.rotation.z = Math.atan2(sy, sx) - Math.PI / 2; leaf.scale.z = 0.5;
    });
    const beads = [];
    for (let x = -w / 2; x <= w / 2; x += 0.09) {
      beads.push({ p: [x,  h / 2 + 0.028, 0.085], s: [1, 1, 0.6] });
      beads.push({ p: [x, -h / 2 - 0.028, 0.085], s: [1, 1, 0.6] });
    }
    for (let y = -h / 2 + 0.09; y <= h / 2 - 0.09; y += 0.09) {
      beads.push({ p: [-w / 2 - 0.028, y, 0.085], s: [1, 1, 0.6] });
      beads.push({ p: [ w / 2 + 0.028, y, 0.085], s: [1, 1, 0.6] });
    }
    inst(g, new THREE.SphereGeometry(0.021, 8, 7), brass, beads, false);
    box(0.36, 0.075, 0.025, brassOld, 0, -h / 2 - 0.115, 0.075, 0, g); /* 銘牌 */
    /* 畫面 */
    const tex = starryTexture(512, Math.round(512 * h / w), variant, seed);
    const p = mesh(g, new THREE.PlaneGeometry(w, h), starryMat(tex, 0.5), 0, 0, 0.055);
    p.castShadow = false;
    return g;
  }
  const paintings = [
    starryPainting( 2.20, 3.70,  5.88, Math.PI,       1.30, 1.70, 'twin',   1101), /* 南牆 */
    starryPainting( 7.88, 3.80, -0.50, -Math.PI / 2,  1.10, 1.50, 'vortex', 2202), /* 東牆 */
    starryPainting( 6.60, 3.80, -5.88, 0,             1.00, 1.40, 'waves',  3303), /* 北牆 */
  ];

  /* ---------- 計數（只算本檔新增，instanced 以實例數計） ---------- */
  let count = 0;
  const countIn = root => root.traverse(o => {
    if (o.isMesh) count += o.isInstancedMesh ? o.count : 1;
  });
  countIn(win);
  paintings.forEach(countIn);
  return { count, latticeL, latticeR };
}
