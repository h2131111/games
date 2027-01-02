/* ============================================================================
   鐘樓公館 3D — 高階材質零件（materials.js 片段）
   ----------------------------------------------------------------------------
   用法（擇一，詳見同目錄 materials.md）：
     A. 推薦・原地升級：把本檔整段貼進 index.html 的 <script type="module">
        裡，放在「大理石 checker 設定」之後（搜尋 M.marble.needsUpdate=true;）
        、animate() 之前，然後加一行：  matxApply(M, MAT, { paneMat });
        已建好的 mesh 共用同一批 M / MAT 物件，原地改屬性即全場生效，
        不必改任何建模程式碼。
     B. 換新材質：matxBuild() 回傳 MATX 新材質組，逐處把 MAT.rail / M.brass
        等換成 MATX.rail / MATX.clockRim（對照表在 materials.md）。
   本片段只依賴全域 THREE（與 index 同一個 module 作用域）；所有新名字都加
   matx / MATX 前綴，不與現有 ctex / heightToNormal / brush / R / inst 衝突。
   全部程序貼圖（canvas 生成、固定種子、可平鋪），不新增下載、不動 assets-ph
   的 Poly Haven CC0 貼圖；生成結果每次相同，方便截圖對比。

   白點防線（V3 已修好的塵埃/bloom/噪點不可回來，材質側四條硬規則）：
     1. 粗糙度下限：任何材質 roughness 不低於 0.28，roughnessMap 像素值
        全部夾在 [0.28, 1.0] 對應的灰階以上，杜絕低粗糙高光鋸齒火花。
     2. 法線強度上限：normalScale ≤ 0.35，且高度圖先做兩次 3×3 模糊再轉
        法線，高頻噪點不進法線（現有 metalNormal 的逐像素拉絲是主要風險源，
        本包以模糊版取代）。
     3. 環境反射上限：envMapIntensity ≤ 0.95（黃銅 0.95、其餘 ≤ 0.7），
        specularIntensity ≤ 0.85，避免 PMREM 亮面在金屬上爆成白點。
     4. 無純白：diffuse / sheen / emissive 全部壓在暖象牙～琥珀色域，
        emissiveIntensity ≤ 0.06（蠟燭）/ 玻璃不自發光放大；
        bloom threshold 0.88 之下材質本身不產生可泛光的白像素。
   matxAudit() 可在 console 檢查整場材質是否違反以上規則。
   ============================================================================ */

/* ---------- 確定性種子亂數（mulberry32） ---------- */
function matxRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- 可平鋪 value-noise fbm（高度/污漬的底） ---------- */
function matxFbm(size, seed, octaves = 4, baseCells = 4) {
  const rnd = matxRng(seed);
  const out = new Float32Array(size * size);
  let amp = 1, cells = baseCells, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const lat = new Float32Array(cells * cells);
    for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    const step = size / cells;
    for (let y = 0; y < size; y++) {
      const gy = y / step, y0 = Math.floor(gy) % cells, y1 = (y0 + 1) % cells;
      const fy = gy - Math.floor(gy), sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < size; x++) {
        const gx = x / step, x0 = Math.floor(gx) % cells, x1 = (x0 + 1) % cells;
        const fx = gx - Math.floor(gx), sx = fx * fx * (3 - 2 * fx);
        const v = (lat[y0 * cells + x0] * (1 - sx) + lat[y0 * cells + x1] * sx) * (1 - sy)
                + (lat[y1 * cells + x0] * (1 - sx) + lat[y1 * cells + x1] * sx) * sy;
        out[y * size + x] += v * amp;
      }
    }
    norm += amp; amp *= 0.55; cells *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out; // 0..1，可平鋪
}

/* 高度場 → canvas（灰階），draw 回呼可在其上再畫紋路 */
function matxHeightCanvas(size, seed, draw, octaves = 4, baseCells = 4) {
  /* fbm 只算 1/4 解析再放大：高度本是低頻，省 16 倍生成時間（載入不卡） */
  const q = Math.max(128, size >> 2), h = matxFbm(q, seed, octaves, baseCells);
  const qc = document.createElement('canvas'); qc.width = qc.height = q;
  const qg = qc.getContext('2d'), img = qg.createImageData(q, q);
  for (let i = 0; i < q * q; i++) {
    const v = Math.round(h[i] * 255), j = i * 4;
    img.data[j] = img.data[j + 1] = img.data[j + 2] = v; img.data[j + 3] = 255;
  }
  qg.putImageData(img, 0, 0);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.drawImage(qc, 0, 0, size, size);
  if (draw) draw(g, size, matxRng(seed ^ 0x9e3779b9));
  return c;
}

/* 高度 canvas → 法線貼圖：先兩次 3×3 模糊（殺高頻火花），再 Sobel */
function matxNormalTex(heightCanvas, strength = 1.6) {
  /* 法線只算半解析（512→256、1024→512）：低頻起伏不需全解析，省 4 倍 */
  const full = heightCanvas.width, s = Math.max(128, full >> 1), stride = full / s;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, full, full).data;
  let h = new Float32Array(s * s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++)
    h[y * s + x] = src[(((y * stride) | 0) * full + ((x * stride) | 0)) * 4] / 255;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(s * s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
        sum += h[(((y + dy + s) % s) * s) + ((x + dx + s) % s)];
      b[y * s + x] = sum / 9;
    }
    h = b;
  }
  const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'), out = g.createImageData(s, s);
  const hv = (x, y) => h[(((y + s) % s) * s) + ((x + s) % s)];
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = (hv(x - 1, y) - hv(x + 1, y)) * strength;
    const dy = (hv(x, y - 1) - hv(x, y + 1)) * strength;
    const inv = 1 / Math.hypot(dx, dy, 1), i = (y * s + x) * 4;
    out.data[i]     = (dx * inv * 0.5 + 0.5) * 255;
    out.data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
    out.data[i + 2] = (inv * 0.5 + 0.5) * 255;
    out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return matxTex(c, { srgb: false });
}

/* canvas → THREE 貼圖（統一過濾：mipmap + anisotropy 上限 8，防遠處閃爍） */
let matxMaxAniso = 8;
function matxTex(canvas, { srgb = true, rx = 1, ry = 1 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = Math.min(8, matxMaxAniso);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}
function matxCanvas(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  return c;
}
/* 平鋪畫法：同一圖元在 9 個偏移都畫，跨邊不露縫 */
function matxWrapDraw(g, s, fn) {
  for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
    g.save(); g.translate(ox, oy); fn(); g.restore();
  }
}
/* 小圖元版：只有靠近邊緣才補畫對邊，密佈元素（絨絲/砂孔/導管孔）省 9 倍 */
function matxWrapAt(g, s, x, y, r, fn) {
  const xs = [0], ys = [0];
  if (x < r) xs.push(s); if (x > s - r) xs.push(-s);
  if (y < r) ys.push(s); if (y > s - r) ys.push(-s);
  for (const ox of xs) for (const oy of ys) {
    g.save(); g.translate(ox, oy); fn(); g.restore();
  }
}
/* 粗糙度 canvas：base 灰階 + fbm 起伏，像素夾在 [floor, ceil]（白點防線 1） */
function matxRoughCanvas(size, seed, base, spread, floor = 0.30, ceil = 0.95, draw) {
  const q = Math.max(128, size >> 2), h = matxFbm(q, seed, 4, 6);
  const qc = document.createElement('canvas'); qc.width = qc.height = q;
  const qg = qc.getContext('2d'), img = qg.createImageData(q, q);
  for (let i = 0; i < q * q; i++) {
    let v = base + (h[i] - 0.5) * spread;
    v = Math.max(floor, Math.min(ceil, v));
    const b = Math.round(v * 255), j = i * 4;
    img.data[j] = img.data[j + 1] = img.data[j + 2] = b; img.data[j + 3] = 255;
  }
  qg.putImageData(img, 0, 0);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.drawImage(qc, 0, 0, size, size);
  if (draw) draw(g, size, matxRng(seed ^ 0x51ed27));
  return c;
}

/* ============================================================================
   各材質的程序貼圖組（diffuse / normal / roughness / metalness）
   尺寸：high=512（大理石/牆紙 1024）、mobile 全部減半。matxBuild({quality})
   ============================================================================ */
const MATX_QUALITY = { size: 512, big: 1024 };

/* ---- 黃銅：拉絲（沿 X）+ 銅鏽斑 + 手摸亮區。polished=大鐘框/扶手副桿/柱頭球，
        aged=齒輪/線板/燭台。金屬色靠 color，diffuse 只做明暗變化（乘法）。 ---- */
function matxBrassMaps(polished) {
  const s = MATX_QUALITY.size, seed = polished ? 1103 : 2207;
  const diffuse = matxCanvas(s, (g) => {
    const rnd = matxRng(seed);
    g.fillStyle = polished ? '#c8c0b4' : '#a89a86'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {           // 鏽斑/氧化（低對比，不出白點）
      const x = rnd() * s, y = rnd() * s, r = 12 + rnd() * (polished ? 46 : 90);
      matxWrapDraw(g, s, () => {
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        const dark = rnd() < 0.72;
        rg.addColorStop(0, dark ? `rgba(74,52,26,${polished ? 0.16 : 0.34})`
                                : `rgba(96,110,88,${polished ? 0.05 : 0.14})`); // 微綠銅鏽
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 700; i++) {          // 拉絲（正弦週期，X 向可平鋪）
      const y = rnd() * s, ph = rnd() * 6.28, amp = 1 + rnd() * 2.2;
      g.strokeStyle = rnd() < 0.5 ? 'rgba(60,44,20,0.10)' : 'rgba(255,238,200,0.08)';
      g.lineWidth = 0.7 + rnd() * 0.9;
      for (const oy of [-s, 0, s]) {
        g.beginPath();
        for (let x = 0; x <= s; x += 16)
          g.lineTo(x, y + oy + Math.sin((x / s) * 6.283 * 2 + ph) * amp);
        g.stroke();
      }
    }
  });
  const height = matxHeightCanvas(s, seed + 1, (g, sz, rnd) => {
    for (let i = 0; i < 500; i++) {
      const y = rnd() * sz;
      g.strokeStyle = `rgba(${rnd() < 0.5 ? 70 : 185},70,70,0.10)`;
      g.lineWidth = 0.8;
      for (const oy of [-sz, 0, sz]) {
        g.beginPath(); g.moveTo(0, y + oy); g.lineTo(sz, y + oy + (rnd() - 0.5) * 4); g.stroke();
      }
    }
    for (let i = 0; i < 60; i++) {           // 凹坑（老黃銅多、拋光少）
      const x = rnd() * sz, y = rnd() * sz, r = 2 + rnd() * (polished ? 5 : 11);
      matxWrapDraw(g, sz, () => {
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, 'rgba(40,40,40,0.35)'); rg.addColorStop(1, 'rgba(128,128,128,0)');
        g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
  }, 3, 8);
  const rough = matxRoughCanvas(s >> 1, seed + 2,
    polished ? 0.40 : 0.56, polished ? 0.20 : 0.30, polished ? 0.30 : 0.40, 0.82,
    (g, sz, rnd) => {
      for (let i = 0; i < 420; i++) {        // 拉絲粗糙紋
        const y = rnd() * sz, v = 78 + rnd() * 70 | 0;
        g.strokeStyle = `rgba(${v},${v},${v},0.20)`; g.lineWidth = 0.8 + rnd();
        for (const oy of [-sz, 0, sz]) {
          g.beginPath(); g.moveTo(0, y + oy); g.lineTo(sz, y + oy); g.stroke();
        }
      }
    });
  const metal = matxRoughCanvas(s >> 1, seed + 3, polished ? 0.96 : 0.86,
    polished ? 0.06 : 0.34, polished ? 0.88 : 0.52, 1.0); // 鏽處金屬度下降
  return { map: matxTex(diffuse), normalMap: matxNormalTex(height, polished ? 1.1 : 1.7),
           roughnessMap: matxTex(rough, { srgb: false }),
           metalnessMap: matxTex(metal, { srgb: false }) };
}

/* ---- 鑄鐵（窗框/玫瑰窗/鉛條/指針）：藍黑 + -muted 鏽褐，絕不亮灰 ---- */
function matxIronMaps() {
  const s = MATX_QUALITY.size, seed = 3301;
  const diffuse = matxCanvas(s, (g) => {
    const rnd = matxRng(seed);
    g.fillStyle = '#8b8f96'; g.fillRect(0, 0, s, s);   // 乘 color 0x2b2e36 後的明暗
    for (let i = 0; i < 130; i++) {
      const x = rnd() * s, y = rnd() * s, r = 6 + rnd() * 54;
      matxWrapDraw(g, s, () => {
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, rnd() < 0.3 ? 'rgba(112,66,34,0.20)' : 'rgba(18,20,26,0.26)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
  });
  const height = matxHeightCanvas(s, seed + 1, (g, sz, rnd) => {
    for (let i = 0; i < 520; i++) {          // 鑄造砂孔（模糊後只剩微起伏）
      const x = rnd() * sz, y = rnd() * sz, r = 1 + rnd() * 3.4;
      matxWrapAt(g, sz, x, y, 6, () => {
        g.fillStyle = `rgba(50,50,50,${0.18 + rnd() * 0.2})`;
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      });
    }
  }, 4, 10);
  return { map: matxTex(diffuse), normalMap: matxNormalTex(height, 1.5),
           roughnessMap: matxTex(matxRoughCanvas(s >> 1, seed + 2, 0.62, 0.30, 0.46, 0.88), { srgb: false }),
           metalnessMap: matxTex(matxRoughCanvas(s >> 1, seed + 3, 0.84, 0.30, 0.55, 0.96), { srgb: false }) };
}

/* ---- 深胡桃木：長紋 + 導管孔 + 年輪帶。rail=手摸拋光、tread=踏步磨損、
        stringer/baluster=裙板車木（最暗）。木紋沿 X，管狀扶手 UV 沿長向剛好順紋。 ---- */
function matxWoodMaps(kind) {
  const s = MATX_QUALITY.size;
  const seed = { rail: 4409, tread: 5513, dark: 6619 }[kind] || 4409;
  const pal = {
    rail:    ['#3a2110', '#54331a', '#6b4423', '#2c180a'],
    tread:   ['#40260f', '#5d3a1c', '#77502a', '#301a0a'],
    dark:    ['#2b180b', '#40260f', '#523218', '#1f1006'],
  }[kind] || ['#3a2110', '#54331a', '#6b4423', '#2c180a'];
  const diffuse = matxCanvas(s, (g) => {
    const rnd = matxRng(seed);
    g.fillStyle = pal[1]; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 46; i++) {           // 年輪寬帶
      const y = rnd() * s, hgt = 6 + rnd() * 30;
      g.fillStyle = pal[i % 2 ? 0 : 2];
      g.globalAlpha = 0.16 + rnd() * 0.2;
      for (const oy of [-s, 0, s]) g.fillRect(0, y + oy, s, hgt);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 340; i++) {          // 細長紋（週期正弦）
      const y = rnd() * s, ph = rnd() * 6.28, amp = 1.5 + rnd() * 4;
      g.strokeStyle = rnd() < 0.62 ? pal[3] : pal[2];
      g.globalAlpha = 0.14 + rnd() * 0.26; g.lineWidth = 0.7 + rnd() * 1.8;
      for (const oy of [-s, 0, s]) {
        g.beginPath();
        for (let x = 0; x <= s; x += 14)
          g.lineTo(x, y + oy + Math.sin((x / s) * 6.283 * 2 + ph) * amp);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {            // 木節（少而克制）
      const x = rnd() * s, y = rnd() * s;
      matxWrapDraw(g, s, () => {
        for (let r = 13; r > 2; r -= 3) {
          g.strokeStyle = `rgba(24,12,4,${0.32 - r * 0.012})`; g.lineWidth = 2;
          g.beginPath(); g.ellipse(x, y, r * 1.9, r, 0, 0, 7); g.stroke();
        }
        g.fillStyle = 'rgba(16,8,2,0.55)';
        g.beginPath(); g.ellipse(x, y, 4.4, 2.6, 0, 0, 7); g.fill();
      });
    }
    if (kind === 'tread')                    // 踏步中央磨亮帶（低對比暖色）
      for (let i = 0; i < 26; i++) {
        const x = rnd() * s, y = rnd() * s, r = 26 + rnd() * 80;
        matxWrapDraw(g, s, () => {
          const rg = g.createRadialGradient(x, y, 0, x, y, r);
          rg.addColorStop(0, 'rgba(190,140,84,0.10)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
        });
      }
  });
  const height = matxHeightCanvas(s, seed + 1, (g, sz, rnd) => {
    for (let i = 0; i < 260; i++) {
      const y = rnd() * sz;
      g.strokeStyle = `rgba(${rnd() < 0.6 ? 60 : 190},60,60,0.14)`; g.lineWidth = 1;
      for (const oy of [-sz, 0, sz]) {
        g.beginPath(); g.moveTo(0, y + oy); g.lineTo(sz, y + oy + (rnd() - 0.5) * 5); g.stroke();
      }
    }
    for (let i = 0; i < 460; i++) {          // 導管孔
      const x = rnd() * sz, y = rnd() * sz;
      matxWrapAt(g, sz, x, y, 6, () => {
        g.fillStyle = 'rgba(46,46,46,0.30)';
        g.beginPath(); g.ellipse(x, y, 3.2, 0.9, 0, 0, 7); g.fill();
      });
    }
  }, 3, 6);
  const roughBase = { rail: 0.46, tread: 0.64, dark: 0.60 }[kind] ?? 0.55;
  return { map: matxTex(diffuse), normalMap: matxNormalTex(height, 1.35),
           roughnessMap: matxTex(matxRoughCanvas(s >> 1, seed + 2, roughBase, 0.24,
             kind === 'rail' ? 0.34 : 0.46, 0.88), { srgb: false }) };
}

/* ---- 棋盤大理石：黑藍 / 暖米兩色、分支脈紋、金鑲線、深色填縫。
        1024 畫 2×2 格；roughness 分區（磚面拋光、填縫粗糙），normal 只做填縫凹陷。 ---- */
function matxMarbleMaps() {
  const s = MATX_QUALITY.big, seed = 7727, cell = s / 2;
  const vein = (g, rnd, px, py, col, alpha) => {
    let x = px + rnd() * cell, y = py, a = Math.PI / 2 + (rnd() - 0.5) * 0.7;
    g.strokeStyle = col; g.globalAlpha = alpha; g.lineWidth = 0.8 + rnd() * 1.7;
    g.beginPath(); g.moveTo(x, y);
    while (y < py + cell) {
      a += (rnd() - 0.5) * 0.85; x += Math.cos(a) * 17; y += Math.abs(Math.sin(a)) * 17 + 6;
      g.lineTo(x, y);
      if (rnd() < 0.16) {                    // 分支細脈
        let bx = x, by = y, ba = a + (rnd() < 0.5 ? -0.9 : 0.9);
        g.moveTo(bx, by);
        for (let k = 0; k < 6; k++) { bx += Math.cos(ba) * 13; by += Math.sin(ba) * 13; g.lineTo(bx, by); }
        g.moveTo(x, y);
      }
    }
    g.stroke(); g.globalAlpha = 1;
  };
  const tile = (g, rnd, px, py, dark) => {
    const gr = g.createLinearGradient(px, py, px + cell, py + cell);
    if (dark) { gr.addColorStop(0, '#262933'); gr.addColorStop(0.5, '#171a21'); gr.addColorStop(1, '#20242e'); }
    else      { gr.addColorStop(0, '#a38d68'); gr.addColorStop(0.5, '#8a7554'); gr.addColorStop(1, '#99835f'); }
    g.fillStyle = gr; g.fillRect(px, py, cell, cell);
    for (let i = 0; i < 22; i++)
      vein(g, rnd, px, py, dark ? 'rgba(196,202,222,1)' : 'rgba(92,78,56,1)', dark ? 0.13 : 0.20);
    for (let i = 0; i < 7; i++)
      vein(g, rnd, px, py, dark ? 'rgba(150,124,78,1)' : 'rgba(210,196,168,1)', 0.10);
    g.strokeStyle = 'rgba(176,134,66,0.34)'; g.lineWidth = 3;
    g.strokeRect(px + 30, py + 30, cell - 60, cell - 60);          // 金鑲線
    g.strokeStyle = 'rgba(10,10,13,0.92)'; g.lineWidth = 10;
    g.strokeRect(px + 5, py + 5, cell - 10, cell - 10);            // 填縫
    g.strokeStyle = 'rgba(255,240,210,0.06)'; g.lineWidth = 2;
    g.strokeRect(px + 12, py + 12, cell - 24, cell - 24);          // 磚緣微光（非白）
  };
  const diffuse = matxCanvas(s, (g) => {
    const rnd = matxRng(seed);
    for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++)
      tile(g, rnd, x * cell, y * cell, (x + y) % 2 === 1);
  });
  const rough = matxCanvas(s >> 1, (g) => { g.scale(0.5, 0.5);
    const rnd = matxRng(seed + 2);
    for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) {
      const dark = (x + y) % 2 === 1, px = x * cell, py = y * cell;
      g.fillStyle = dark ? '#5c5c5c' : '#6e6e6e';                  // 磚面 0.36/0.43
      g.fillRect(px, py, cell, cell);
      for (let i = 0; i < 60; i++) {                               // 磨損霧區
        const bx = px + rnd() * cell, by = py + rnd() * cell, r = 24 + rnd() * 110;
        const rg = g.createRadialGradient(bx, by, 0, bx, by, r);
        rg.addColorStop(0, `rgba(150,150,150,${0.10 + rnd() * 0.16})`);
        rg.addColorStop(1, 'rgba(150,150,150,0)');
        g.fillStyle = rg; g.fillRect(bx - r, by - r, r * 2, r * 2);
      }
      g.strokeStyle = '#d9d9d9'; g.lineWidth = 11;                 // 填縫 0.85
      g.strokeRect(px + 5, py + 5, cell - 10, cell - 10);
    }
  });
  const height = matxCanvas(s, (g) => {
    g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) {
      g.strokeStyle = '#3a3a3a'; g.lineWidth = 10;
      g.strokeRect(x * cell + 5, y * cell + 5, cell - 10, cell - 10);
      g.strokeStyle = '#6a6a6a'; g.lineWidth = 3;
      g.strokeRect(x * cell + 30, y * cell + 30, cell - 60, cell - 60);
    }
  });
  return { map: matxTex(diffuse), normalMap: matxNormalTex(height, 1.15),
           roughnessMap: matxTex(rough, { srgb: false }) };
}

/* ---- 絲絨：短絨方向噪 + 壓痕明暗。法線極弱（絨面本就不該有高頻法線，
        這是白點/閃爍的主要來源），光澤全靠 sheen。 ---- */
function matxVelvetMaps(base, dark, light, seed) {
  const s = MATX_QUALITY.size;
  const diffuse = matxCanvas(s, (g) => {
    const rnd = matxRng(seed);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {           // 絨向壓痕大斑
      const x = rnd() * s, y = rnd() * s, r = 30 + rnd() * 130;
      matxWrapDraw(g, s, () => {
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, rnd() < 0.55 ? dark : light);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 1500; i++) {         // 短絨絲（低對比、短）
      const x = rnd() * s, y = rnd() * s, a = Math.PI / 2 + (rnd() - 0.5) * 0.9;
      g.strokeStyle = rnd() < 0.5 ? dark : light;
      g.globalAlpha = 0.05 + rnd() * 0.07; g.lineWidth = 1;
      matxWrapAt(g, s, x, y, 9, () => {
        g.beginPath(); g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke();
      });
    }
    g.globalAlpha = 1;
  });
  const height = matxHeightCanvas(s, seed + 1, null, 4, 5);
  return { map: matxTex(diffuse), normalMap: matxNormalTex(height, 0.55),
           roughnessMap: matxTex(matxRoughCanvas(s >> 1, seed + 2, 0.93, 0.10, 0.86, 1.0), { srgb: false }) };
}

/* ---- 大馬士革牆紙：深青褐底 + 低對比金紋 + 植絨浮雕（roughness 圖案分區：
        金紋微光澤、底植絨全啞）。對比比現有 damaskTex 再壓低，貼近概念圖
        「牆紙幾乎融入暗部、只在燭光邊緣浮現」。 ---- */
function matxWallpaperMaps() {
  const s = MATX_QUALITY.big, seed = 8837;
  const motif = (g, cx, cy, sc, stroke, fill, lw) => {
    g.save(); g.translate(cx, cy); g.scale(sc, sc);
    g.strokeStyle = stroke; g.lineWidth = lw;
    g.beginPath(); g.moveTo(0, -58);
    g.quadraticCurveTo(40, -20, 34, 22); g.quadraticCurveTo(28, 54, 0, 66);
    g.quadraticCurveTo(-28, 54, -34, 22); g.quadraticCurveTo(-40, -20, 0, -58);
    g.stroke();
    g.beginPath(); g.moveTo(0, -40);
    g.quadraticCurveTo(24, -12, 20, 16); g.quadraticCurveTo(16, 38, 0, 48);
    g.quadraticCurveTo(-16, 38, -20, 16); g.quadraticCurveTo(-24, -12, 0, -40);
    g.stroke();
    g.fillStyle = fill;
    [[0, -24], [0, 26], [-17, 2], [17, 2]].forEach(([x, y]) => {
      g.beginPath(); g.ellipse(x, y, 6, 11, 0, 0, 7); g.fill();
    });
    g.beginPath(); g.arc(0, 1, 5, 0, 7); g.fill();
    g.restore();
  };
  const each = (g, fn) => {
    for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 4; rx++)
      fn(rx * 256 + (ry % 2 ? 192 : 64), ry * 256 + 128);
  };
  const diffuse = matxCanvas(s, (g) => {
    const rnd = matxRng(seed);
    const gr = g.createLinearGradient(0, 0, 0, s);
    gr.addColorStop(0, '#232d26'); gr.addColorStop(0.55, '#1c221d'); gr.addColorStop(1, '#16120f');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 128) {       // 直條暗紋
      g.fillStyle = 'rgba(190,150,84,0.045)'; g.fillRect(x, 0, 64, s);
      g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + 64, 0, 64, s);
    }
    each(g, (cx, cy) => motif(g, cx, cy, 1.05,
      'rgba(190,150,84,0.30)', 'rgba(190,150,84,0.34)', 3));
    for (let i = 0; i < 46; i++) {           // 歲月污漬
      const x = rnd() * s, y = rnd() * s, r = 40 + rnd() * 160;
      matxWrapDraw(g, s, () => {
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, 'rgba(0,0,0,0.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
  });
  const rough = matxCanvas(s >> 1, (g) => { g.scale(0.5, 0.5);
    g.fillStyle = '#ebebeb'; g.fillRect(0, 0, s, s);               // 植絨底 0.92
    each(g, (cx, cy) => motif(g, cx, cy, 1.05,
      'rgba(168,168,168,0.85)', 'rgba(168,168,168,0.85)', 4));     // 金紋 0.66
  });
  const height = matxCanvas(s, (g) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
    each(g, (cx, cy) => motif(g, cx, cy, 1.05,
      'rgba(196,196,196,0.9)', 'rgba(196,196,196,0.9)', 4));       // 浮雕凸起
  });
  return { map: matxTex(diffuse), normalMap: matxNormalTex(height, 1.25),
           roughnessMap: matxTex(rough, { srgb: false }) };
}

/* ---- 紅毯/走道：深紅底 + 金菱格邊飾 + 磨損。與現有 rugTex 同語言但壓暗、
        加 roughness/normal，sheen 邊光不發白。 ---- */
function matxCarpetMaps() {
  const s = MATX_QUALITY.size, seed = 9941;
  const diffuse = matxCanvas(s, (g) => {
    const rnd = matxRng(seed);
    g.fillStyle = '#57101b'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) {
      const x = rnd() * s, y = rnd() * s, r = 26 + rnd() * 110;
      matxWrapDraw(g, s, () => {
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, rnd() < 0.6 ? 'rgba(24,3,7,0.30)' : 'rgba(140,44,44,0.16)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    g.fillStyle = 'rgba(176,134,66,0.42)';
    for (let x = 32; x < s; x += 64) for (let y = 32; y < s; y += 64) {
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4);
      g.fillRect(-7, -7, 14, 14); g.restore();
      g.beginPath(); g.arc(x + 32, y + 32, 3.4, 0, 7); g.fill();
    }
    for (let i = 0; i < 3200; i++) {         // 絨毛噪（低對比）
      g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.13)' : 'rgba(196,120,96,0.07)';
      g.fillRect(rnd() * s, rnd() * s, 2, 2);
    }
  });
  const height = matxHeightCanvas(s, seed + 1, null, 4, 9);
  return { map: matxTex(diffuse), normalMap: matxNormalTex(height, 0.8),
           roughnessMap: matxTex(matxRoughCanvas(s >> 1, seed + 2, 0.95, 0.08, 0.88, 1.0), { srgb: false }) };
}

/* ============================================================================
   MATX 新材質組。所有數值遵守檔頭四條白點防線；repeat 已依現有幾何 UV 調好：
   - 樓梯 sectorGeo 的 UV 是世界座標 ×0.45 → 踏步/紅毯貼圖 repeat 設 1，
     圖案密度由 UV 決定（約每 2.2m 一個貼圖週期）。
   - helixTube / Cylinder 的 UV 沿長向 0..1 → 扶手 repeat (6,1) 順紋拉長。
   - 地面 PlaneGeometry UV 0..1 → 大理石 repeat (11, 8.25) 與現有 checkerTex
     相同（磚約 0.73m）；牆面 PlaneGeometry → 牆紙 repeat (7, 2.4) 同現有。
   ============================================================================ */
function matxSetRepeat(maps, rx, ry) {
  Object.values(maps).forEach(t => { if (t && t.isTexture) t.repeat.set(rx, ry); });
  return maps;
}
function matxPhys(opts) {
  const m = new THREE.MeshPhysicalMaterial(opts);
  if ('anisotropy' in m && opts.anisotropy === undefined) m.anisotropy = 0;
  return m;
}

function matxBuild({ quality = 'high', renderer = null } = {}) {
  if (renderer && renderer.capabilities)
    matxMaxAniso = renderer.capabilities.getMaxAnisotropy();
  MATX_QUALITY.size = quality === 'mobile' ? 256 : 512;
  MATX_QUALITY.big  = quality === 'mobile' ? 512 : 1024;

  const brassPol = matxBrassMaps(true), brassAge = matxBrassMaps(false);
  const iron = matxIronMaps();
  const woodRail = matxWoodMaps('rail'), woodTread = matxWoodMaps('tread'),
        woodDark = matxWoodMaps('dark');
  const marble = matxMarbleMaps(), wallpaper = matxWallpaperMaps();
  const velvetR = matxVelvetMaps('#5e1220', 'rgba(26,2,8,0.34)', 'rgba(168,58,66,0.20)', 11027);
  const velvetP = matxVelvetMaps('#3c1d47', 'rgba(14,4,22,0.36)', 'rgba(118,72,140,0.20)', 12041);
  const carpet = matxCarpetMaps();

  const MATX = {
    /* 大鐘外框/鐘擺錘/柱頭球/扶手副桿：拋光黃銅 + 各向異性拉絲高光
       （anisotropy 讓高光沿管身拉長，是概念圖金屬「濕潤感」的關鍵；
        強度 0.55 不爆白點） */
    clockRim: matxPhys({ ...matxSetRepeat(brassPol, 4, 1), color: 0xc79a4b,
      roughness: 1, metalness: 1, normalScale: new THREE.Vector2(0.14, 0.14),
      envMapIntensity: 0.95, specularIntensity: 0.85,
      anisotropy: 0.55, anisotropyRotation: Math.PI / 2 }),
    brass: null,      // 同 clockRim 的別名（下方賦值）
    /* 齒輪/線板/燭台/吊燈環：老黃銅，鏽處粗糙且金屬度下降 */
    brassOld: matxPhys({ ...matxSetRepeat(brassAge, 2, 2), color: 0xa37c3c,
      roughness: 1, metalness: 1, normalScale: new THREE.Vector2(0.30, 0.30),
      envMapIntensity: 0.78, specularIntensity: 0.7 }),
    gear: null,       // 同 brassOld
    /* 窗框/玫瑰窗/鉛條/指針：藍黑鑄鐵，月光下只給冷色輪廓光 */
    iron: matxPhys({ ...matxSetRepeat(iron, 2, 2), color: 0x2e313a,
      roughness: 1, metalness: 1, normalScale: new THREE.Vector2(0.24, 0.24),
      envMapIntensity: 0.55, specularIntensity: 0.55 }),
    leadCame: null,   // 同 iron
    /* 樓梯主扶手：深胡桃木 + 清漆手摸光（clearcoat 是「摸了百年」的光澤，
       粗糙度 0.38 夾在白點防線內） */
    rail: matxPhys({ ...matxSetRepeat(woodRail, 6, 1), color: 0xd8b088,
      roughness: 1, normalScale: new THREE.Vector2(0.16, 0.16),
      clearcoat: 0.55, clearcoatRoughness: 0.42,
      envMapIntensity: 0.62, specularIntensity: 0.6 }),
    /* 踏步/平台/迎賓台：磨損木面，清漆只剩薄層 */
    tread: matxPhys({ ...woodTread, color: 0xe0bc90,
      roughness: 1, normalScale: new THREE.Vector2(0.20, 0.20),
      clearcoat: 0.22, clearcoatRoughness: 0.55,
      envMapIntensity: 0.48, specularIntensity: 0.5 }),
    /* 裙板/車木欄杆/窗框木/柱頭：最暗的木，靠輪廓與燭光邊緣讀形 */
    stringer: matxPhys({ ...matxSetRepeat(woodDark, 3, 1), color: 0xc79a68,
      roughness: 1, normalScale: new THREE.Vector2(0.20, 0.20),
      clearcoat: 0.18, clearcoatRoughness: 0.58,
      envMapIntensity: 0.42, specularIntensity: 0.45 }),
    baluster: null,   // 同 stringer
    darkWood: null,   // 同 stringer（M.darkWood 的替代）
    wood: null,       // 同 tread（M.wood 的替代，書架/桌面）
    /* 地面大理石：拋光分區 + 薄清漆，倒影感來自 env + 低粗糙磚面；
       roughness 乘數 1（貼圖已含 0.36~0.85），specular 壓 0.6 防月光白斑 */
    marble: matxPhys({ ...matxSetRepeat(marble, 11, 8.25), color: 0xbfb2a0,
      roughness: 1, metalness: 0.0, normalScale: new THREE.Vector2(0.32, 0.32),
      clearcoat: 0.28, clearcoatRoughness: 0.38,
      envMapIntensity: 0.66, specularIntensity: 0.6 }),
    /* 牆紙：植絨大馬士革，幾乎全啞，金紋在燭光掠射時才浮現 */
    wallpaper: matxPhys({ ...matxSetRepeat(wallpaper, 7, 2.4), color: 0xffffff,
      roughness: 1, normalScale: new THREE.Vector2(0.26, 0.26),
      envMapIntensity: 0.22, specularIntensity: 0.32,
      sheen: 0.35, sheenRoughness: 0.8, sheenColor: new THREE.Color(0x8a6f3f) }),
    panel: null,      // 同 wallpaper（M.panel 的替代）
    /* 絲絨（沙發/扶手椅/垂簾）：sheen 給邊緣玫瑰光，底色深到近黑紅 */
    velvetRed: matxPhys({ ...matxSetRepeat(velvetR, 3, 3), color: 0xffffff,
      roughness: 1, normalScale: new THREE.Vector2(0.08, 0.08),
      sheen: 1, sheenRoughness: 0.52, sheenColor: new THREE.Color(0xb84a52),
      envMapIntensity: 0.30, specularIntensity: 0.35 }),
    velvetPurple: matxPhys({ ...matxSetRepeat(velvetP, 2, 2), color: 0xffffff,
      roughness: 1, normalScale: new THREE.Vector2(0.08, 0.08),
      sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0x7d4f96),
      envMapIntensity: 0.30, specularIntensity: 0.35 }),
    red: null,        // 同 velvetRed（M.red 的替代）
    /* 樓梯紅毯/走道：菱格金紋 + 絨毛 sheen */
    carpet: matxPhys({ ...carpet, color: 0xd8c2b2,
      roughness: 1, normalScale: new THREE.Vector2(0.10, 0.10),
      sheen: 0.85, sheenRoughness: 0.58, sheenColor: new THREE.Color(0xa84850),
      envMapIntensity: 0.28, specularIntensity: 0.32 }),
    /* 蠟燭蠟身：暖象牙 + 微透光感（thickness/attenuation），emissive 極低
       不進 bloom；取代 M.cream 的純色 */
    wax: matxPhys({ color: 0xe6d3ac, roughness: 0.52,
      clearcoat: 0.16, clearcoatRoughness: 0.5,
      sheen: 0.4, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xffc98a),
      emissive: 0x3a1e06, emissiveIntensity: 0.35,
      envMapIntensity: 0.4, specularIntensity: 0.45 }),
    cream: null,      // 同 wax
    /* 鐘面玻璃罩（可選新 mesh，蓋在 face 前 0.03）：不用 transmission
       （貴且易白點），薄透明 + 清漆給一層燭光倒影即可 */
    clockGlass: matxPhys({ color: 0xd8c9a8, transparent: true, opacity: 0.10,
      roughness: 0.30, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.34,
      envMapIntensity: 0.55, specularIntensity: 0.6, depthWrite: false }),
    /* 吊燈水晶：壓低 emissive（現有 0.7 是潛在白點源），改靠 env 折光感 */
    crystal: matxPhys({ color: 0xe8d9b8, roughness: 0.30, metalness: 0.1,
      emissive: 0x4a2c0c, emissiveIntensity: 0.32,
      transparent: true, opacity: 0.94,
      envMapIntensity: 0.8, specularIntensity: 0.8 }),
  };
  MATX.brass = MATX.clockRim;
  MATX.gear = MATX.brassOld;
  MATX.leadCame = MATX.iron;
  MATX.baluster = MATX.stringer;
  MATX.darkWood = MATX.stringer;
  MATX.wood = MATX.tread;
  MATX.panel = MATX.wallpaper;
  MATX.red = MATX.velvetRed;
  MATX.cream = MATX.wax;
  return MATX;
}

/* ============================================================================
   原地升級（推薦整合方式）：把 MATX 的貼圖與參數抄進現有 M / MAT 物件，
   已建 mesh 不必改。注意材質「類別」無法原地換（MeshStandard → Physical 的
   clearcoat/sheen/anisotropy 只有 MAT.* 本來就是 Physical 才吃得到）：
   - MAT.rail/tread/stringer/carpet：完整升級（含清漆/sheen）。
   - M.brass/brassOld/iron/marble/panel/red/cream/darkWood/wood：貼圖與
     roughness/metalness/env 升級；想要 anisotropy/sheen 須走換材質路線（B），
     或在建模前就把 M.brass 等改成 MATX 對應項（materials.md 有對照表）。
   opts: { quality, renderer, paneMat, clockFaceMat, scene }
   回傳 { MATX, changed:[...] } 供 console 核對。
   ============================================================================ */
function matxCopyInto(dst, src, keys) {
  if (!dst || !src) return false;
  keys.forEach(k => { if (src[k] !== undefined) dst[k] = src[k]; });
  if (src.color && dst.color) dst.color.copy(src.color);
  if (src.normalScale && dst.normalScale) dst.normalScale.copy(src.normalScale);
  if (src.sheenColor && dst.sheenColor) dst.sheenColor.copy(src.sheenColor);
  dst.needsUpdate = true;
  return true;
}
const MATX_STD_KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap',
  'roughness', 'metalness', 'envMapIntensity'];
const MATX_PHYS_KEYS = [...MATX_STD_KEYS, 'clearcoat', 'clearcoatRoughness',
  'sheen', 'sheenRoughness', 'specularIntensity', 'anisotropy', 'anisotropyRotation'];

function matxApply(M, MAT, opts = {}) {
  const MATX = matxBuild(opts);
  const changed = [];
  const put = (obj, key, src, phys) => {
    if (obj && obj[key] && matxCopyInto(obj[key], src, phys ? MATX_PHYS_KEYS : MATX_STD_KEYS))
      changed.push(key);
  };
  /* M（Standard）：貼圖/粗糙/金屬/env 全換；normalScale 由 matxCopyInto 處理 */
  put(M, 'brass', MATX.clockRim); put(M, 'brassOld', MATX.brassOld);
  put(M, 'iron', MATX.iron);      put(M, 'marble', MATX.marble);
  put(M, 'panel', MATX.wallpaper); put(M, 'red', MATX.velvetRed);
  put(M, 'velvetPurple', MATX.velvetPurple);
  put(M, 'darkWood', MATX.stringer); put(M, 'wood', MATX.tread);
  if (M && M.cream) {              // 蠟：只調參數，不給貼圖（避免蠟身紋理怪）
    M.cream.color.set(0xe6d3ac); M.cream.roughness = 0.52;
    M.cream.emissive = new THREE.Color(0x3a1e06); M.cream.emissiveIntensity = 0.35;
    M.cream.envMapIntensity = 0.4; M.cream.needsUpdate = true;
    changed.push('cream');
  }
  /* MAT（Physical）：完整升級 */
  put(MAT, 'rail', MATX.rail, true); put(MAT, 'tread', MATX.tread, true);
  put(MAT, 'stringer', MATX.stringer, true); put(MAT, 'carpet', MATX.carpet, true);
  /* 大窗玻璃：現有 paneMat roughness 0.14 + env 1.25 是白點/過曝風險，
     壓到 0.34 / 0.55，夜景 emissive 降一檔，月光感靠色不靠亮 */
  if (opts.paneMat) {
    const p = opts.paneMat;
    p.roughness = 0.34; p.metalness = 0; p.envMapIntensity = 0.55;
    if (p.emissiveIntensity !== undefined) p.emissiveIntensity = 0.82;
    if ('specularIntensity' in p) p.specularIntensity = 0.4;
    p.needsUpdate = true; changed.push('paneMat');
  }
  /* 鐘面：保留 clockTex 羅馬數字，只加歲月粗糙/法線與壓暗 tint
     （現有 color 0xd9c9a6 + emissive 0.04 偏亮黃，概念圖是暗象牙） */
  if (opts.clockFaceMat) {
    const f = opts.clockFaceMat;
    const s = MATX_QUALITY.size;
    f.roughnessMap = matxTex(matxRoughCanvas(s >> 1, 13001, 0.55, 0.34, 0.36, 0.9), { srgb: false });
    f.normalMap = matxNormalTex(matxHeightCanvas(s, 13002, null, 4, 7), 0.7);
    if (f.normalScale) f.normalScale.set(0.10, 0.10);
    f.roughness = 1; f.color.set(0xbfae8e);
    if (f.emissiveIntensity !== undefined) f.emissiveIntensity = 0.02;
    if ('clearcoat' in f) { f.clearcoat = 0.22; f.clearcoatRoughness = 0.48; }
    f.envMapIntensity = 0.5; f.needsUpdate = true;
    changed.push('clockFaceMat');
  }
  return { MATX, changed };
}

/* ============================================================================
   白點審計：掃場景所有材質，列出違反防線者（console 用，不改任何東西）。
   用法：matxAudit(scene) 或 matxAudit([M.brass, MAT.rail])
   ============================================================================ */
function matxAudit(root) {
  const mats = new Set();
  if (Array.isArray(root)) root.forEach(m => m && mats.add(m));
  else if (root && root.traverse) root.traverse(o => {
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
  });
  const warn = [];
  mats.forEach(m => {
    const name = m.name || m.type;
    if (m.roughness !== undefined && !m.roughnessMap && m.roughness < 0.28)
      warn.push(`${name}: roughness ${m.roughness} < 0.28（高光火花風險）`);
    if (m.envMapIntensity > 1.0)
      warn.push(`${name}: envMapIntensity ${m.envMapIntensity} > 1.0`);
    if (m.normalMap && m.normalScale && (m.normalScale.x > 0.5 || m.normalScale.y > 0.5))
      warn.push(`${name}: normalScale ${m.normalScale.x} > 0.5（法線閃爍）`);
    if (m.emissiveIntensity > 0.9 && m.emissive &&
        m.emissive.r > 0.85 && m.emissive.g > 0.85 && m.emissive.b > 0.85)
      warn.push(`${name}: 近白 emissive × ${m.emissiveIntensity}（會進 bloom 成白點）`);
  });
  return warn;
}
