/* ================================================================
   鐘樓公館 3D — 光影零件 lighting.js（小零件分工・光影線）
   目標：概念圖左上的「燭光 / 月光對撞」
     · 冷藍月光自左牆挑高哥德窗斜入，形成一條讀得出的明暗分界
       （光束稜柱 + 地面拉長光池 + 窗櫺真影子），不是整間藍霧。
     · 燭光是「一池一池」的暖光（吊燈主池 + 關鍵簇燭小池），
       池外迅速衰減，不再整間偏暖橘。
     · 陰影加深但不死黑：環境光壓低、後製 S 曲線拉開中段，
       同時陰影端補一層藍褐底（split-tone），暗部仍看得出木紋/藤蔓。
     · 後製油畫筆觸：沿等高線方向的切向抹塗 + 輕微色階帶 +
       冷暖分離（陰影青藍 / 高光琥珀）+ 橘色中段收斂。
     · 白點保持沒了（V3 已修復，本零件不退步）：
       塵埃柔邊低 opacity、bloom 低強度高 threshold、噪點低。
   本檔自帶全部 shader / 幾何，不依賴 index.html 內部函數
   （glowPool / flameTex / ctex 都不用），整合方式見 lighting.md。
   座標系：房間 16×12m、高 6.4m；左牆大窗中心 (-7.94, 3.25, -2.75)；
   大鐘 (1.7, 4.05, -5.82)；主吊燈 (0.4, 4.55, 0.4)。
   ================================================================ */

export const LIGHTING_PARAMS = {
  /* ---- 整體 ---- */
  exposure: 0.99,               // ACES 曝光；原 1.03 偏亮洗對比
  background: 0x070b16,         // 近黑藍（窗外夜色底）
  fogColor: 0x0b1020,
  fogDensity: 0.0085,           // 原 0.013 霧太濃、把遠牆洗灰
  environmentIntensity: 0.55,   // PMREM 環境反射總量（r163+ 才有此屬性，自動偵測）

  /* ---- 環境底光：只負責「陰影不死黑」，不負責照明 ---- */
  hemiSky: 0x2c4470,            // 天光 = 月夜藍
  hemiGround: 0x1c1008,         // 地面反彈 = 深木褐
  hemiIntensity: 0.22,          // 原 Ambient .34 + Hemi .38 疊加是對比弱的主因
  ambientColor: 0x16233f,
  ambientIntensity: 0.10,       // 極低的藍色地板，保證最暗處仍有形

  /* ---- 月光：方向光（長影子）+ 窗口聚光（明暗分界）雙層 ---- */
  moonColor: 0x7fa8e8,          // 鋼藍，不要天藍（天藍會變白天）
  moonIntensity: 2.15,
  moonPosition: [-13, 9.5, -6.5],
  moonTarget: [2.5, 0, 1.2],    // 斜穿房間落向右前，與紅毯走向交叉
  moonShadowSize: 2048,
  moonSpotColor: 0x84b2ec,
  moonSpotIntensity: 128,       // 物理衰減 decay 1.55 下的燭光值
  moonSpotPosition: [-10.8, 6.2, -3.4],   // 窗外上方
  moonSpotTarget: [-1.6, 0, -0.2],        // 落點在樓梯口右側地板
  moonSpotAngle: 0.46,
  moonSpotPenumbra: 0.55,       // 邊緣有分界但不硬切
  moonSpotDecay: 1.55,
  moonSpotShadowSize: 1024,     // 窗櫺 / 垂簾 / 樓梯欄杆的影子靠它
  coolBounceIntensity: 0.32,    // 地面月光池往上反彈，照亮樓梯內側與窗牆下段
  coolBounceColor: 0x4a6ea8,

  /* ---- 燭光：主池 + 關鍵小池，池外快速衰減 ---- */
  chandelierColor: 0xffa54f,
  chandelierIntensity: 13,      // 原 17 / range 17 整間橘；改小池
  chandelierDistance: 11,
  chandelierDecay: 2.05,        // 近物理衰減，池邊界讀得出來
  chandelierPosition: [0.4, 4.32, 0.4],
  chandelierShadowSize: 1024,
  clockColor: 0xffc978,
  clockIntensity: 26,           // 聚光打鐘面：概念圖的暖色焦點
  clockPosition: [1.7, 3.1, -2.7],
  clockTarget: [1.7, 4.05, -5.82],
  clockAngle: 0.52,
  clockPenumbra: 0.92,
  /* 關鍵簇燭小池（對齊 index 現有 candleCluster / 燭台位置）：
     [x, y, z, 強度, 距離]；其餘簇燭只靠假光池貼圖，不再加真光源 */
  candlePools: [
    [-3.15, 0.95, 2.75, 5.5, 6.0],   // 弧梯口：與月光落點正面對撞
    [-5.0, 1.05, 4.4, 5.0, 6.0],     // 左前景燭台簇
    [2.6, 1.3, 0.7, 4.5, 5.5],       // 中央哥德桌讀書區
    [0.2, 1.55, -4.9, 4.0, 5.5],     // 後牆長桌
    [7.0, 3.75, 0.5, 4.5, 6.0],      // 右牆二樓畫廊
    [-6.55, 3.95, -4.3, 3.6, 5.0],   // 左平台（月光側的暖點，冷暖同框）
  ],
  candleColor: 0xff9a45,
  candleDecay: 2.05,

  /* ---- 月光束稜柱 + 地面光池（假體積，邊緣全柔） ---- */
  shaftOpacity: 0.105,          // 主束；內束 0.06 / 0.045 疊出層次
  shaftColor: 0x8fb8e8,
  moonPoolOpacity: 0.17,        // 地面拉長光池，邊緣碎化（油畫感）
  moonPoolColor: 0x6f9fd8,
  warmPoolOpacity: 0.115,       // 燭光地面池；原大面積 wash 已取消
  warmPoolColor: 0xff8c2e,

  /* ---- 塵埃：白點防線（勿調高） ---- */
  dustCount: 460,               // high；balanced 300 / low 170（drawRange）
  dustOpacity: 0.055,           // 全域上限，單顆 alpha 再乘柔邊與閃爍
  dustMaxAlpha: 0.09,           // shader 內硬上限，任何情況下不爆白點
  dustSize: 1.0,                // 尺寸倍率；顆粒大而柔，不做小而亮

  /* ---- 後製 ---- */
  bloomStrength: 0.10,          // 低：只給火焰 / 窗月 / 水晶一點暈
  bloomRadius: 0.55,
  bloomThreshold: 0.92,         // 高：牆面與鐘面不進 bloom（白點/霧化防線）
  grade: {
    brush: 0.55,        // 油畫切向抹塗強度（強邊緣自動減弱，保窗櫺/羅馬字）
    clarity: 0.03,      // 中段局部對比，抵銷抹塗的糊
    contrast: 0.20,     // S 曲線混合比（原 .36）
    saturation: 0.97,   // 原 1.15 太豔；橘色另有專門收斂
    warmTame: 1.0,      // 橘色中段去飽和強度（治偏暖橘的主旋鈕）
    splitTone: 1.0,     // 陰影青藍 / 高光琥珀分離強度
    shadowLift: 1.0,    // 陰影藍褐底（不死黑的主旋鈕）
    vignette: 0.26,     // 原約 .5，角落不再壓成黑洞
    grain: 0.0022,      // 低噪點（原 .004），只做色階抖動防斷層
  },
};

/* ================================================================
   油畫調色 shader（接在 OutputPass 之後，display-referred）
   ================================================================ */
export const OIL_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: null },   // THREE.Vector2，由 installPost / resize 填
    uBrush: { value: LIGHTING_PARAMS.grade.brush },
    uClarity: { value: LIGHTING_PARAMS.grade.clarity },
    uContrast: { value: LIGHTING_PARAMS.grade.contrast },
    uSaturation: { value: LIGHTING_PARAMS.grade.saturation },
    uWarmTame: { value: LIGHTING_PARAMS.grade.warmTame },
    uSplitTone: { value: LIGHTING_PARAMS.grade.splitTone },
    uShadowLift: { value: LIGHTING_PARAMS.grade.shadowLift },
    uVignette: { value: LIGHTING_PARAMS.grade.vignette },
    uGrain: { value: LIGHTING_PARAMS.grade.grain },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uBrush, uClarity, uContrast, uSaturation;
    uniform float uWarmTame, uSplitTone, uShadowLift, uVignette, uGrain;
    uniform vec2 uResolution;
    varying vec2 vUv;
    float lumOf(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec3 c = texture2D(tDiffuse, vUv).rgb;

      /* ---- 油畫筆觸：沿亮度等高線（切向）抹塗，不跨強邊緣 ---- */
      float lC = lumOf(c);
      float lR = lumOf(texture2D(tDiffuse, vUv + vec2(texel.x * 2.0, 0.0)).rgb);
      float lL = lumOf(texture2D(tDiffuse, vUv - vec2(texel.x * 2.0, 0.0)).rgb);
      float lU = lumOf(texture2D(tDiffuse, vUv + vec2(0.0, texel.y * 2.0)).rgb);
      float lD = lumOf(texture2D(tDiffuse, vUv - vec2(0.0, texel.y * 2.0)).rgb);
      vec2 grad = vec2(lR - lL, lU - lD);
      float gMag = length(grad);
      vec2 tangent = gMag > 0.0001 ? normalize(vec2(-grad.y, grad.x)) : vec2(1.0, 0.0);
      vec2 step1 = tangent * texel * 2.4;
      vec2 step2 = tangent * texel * 5.0;
      vec3 smear = c * 0.30
        + (texture2D(tDiffuse, vUv + step1).rgb + texture2D(tDiffuse, vUv - step1).rgb) * 0.20
        + (texture2D(tDiffuse, vUv + step2).rgb + texture2D(tDiffuse, vUv - step2).rgb) * 0.15;
      /* 平坦區與中段筆觸最明顯；強邊緣（窗櫺/鐘字/欄杆）保留銳利 */
      float brushAmt = uBrush * (0.45 + 0.55 * smoothstep(0.015, 0.10, gMag))
                     * (1.0 - smoothstep(0.32, 0.65, gMag));
      /* 高光（火焰/月亮）少抹，免得糊成白團 */
      brushAmt *= 1.0 - smoothstep(0.78, 0.97, lC) * 0.75;
      vec3 painted = mix(c, smear, clamp(brushAmt, 0.0, 0.62));

      /* ---- 局部對比（clarity）：中段找回雕花/木紋 ---- */
      float midMask = smoothstep(0.05, 0.35, lC) * (1.0 - smoothstep(0.70, 0.95, lC));
      painted += (c - smear) * uClarity * midMask;

      /* ---- 輕微色階帶：油畫的顏料層次（靠低噪點防斷層） ---- */
      float lum1 = lumOf(painted);
      float banded = floor(lum1 * 22.0 + 0.5) / 22.0;
      painted *= mix(1.0, banded / max(lum1, 0.001), 0.10 * midMask);

      /* ---- 冷白平衡：先把整體橘偏拉回中性偏冷 ---- */
      painted *= vec3(0.965, 1.0, 1.055);

      /* ---- 橘色中段收斂：偏暖橘的病灶在中亮度橘，專門壓它 ---- */
      float lum2 = lumOf(painted);
      float orangeMask = smoothstep(0.06, 0.34, painted.r - painted.b)
                       * (1.0 - smoothstep(0.42, 0.90, lum2))
                       * smoothstep(0.03, 0.16, lum2);
      painted = mix(painted, vec3(lum2), 0.16 * orangeMask * uWarmTame);
      painted.r -= 0.012 * orangeMask * uWarmTame;
      painted.b += 0.010 * orangeMask * uWarmTame;

      /* ---- 飽和 ---- */
      float lum3 = lumOf(painted);
      painted = mix(vec3(lum3), painted, uSaturation);

      /* ---- S 曲線：拉開明暗分界（對比主來源） ---- */
      vec3 curved = painted * painted * (3.0 - 2.0 * painted);
      painted = mix(painted, curved, uContrast);

      /* ---- 冷暖分離 split-tone + 陰影不死黑 ---- */
      float lum4 = lumOf(painted);
      float shadowW = pow(1.0 - lum4, 2.2);
      float highW = pow(lum4, 3.0);
      /* 陰影補藍褐底：最黑處落在深藍褐而非純黑，暗部形體還在 */
      painted += vec3(0.010, 0.016, 0.034) * shadowW * uShadowLift;
      /* 陰影偏青藍、高光偏琥珀，兩邊分開走 */
      painted += vec3(-0.014, 0.004, 0.030) * shadowW * uSplitTone;
      painted += vec3(0.038, 0.016, -0.014) * highW * uSplitTone;

      /* ---- 暗角（溫和）+ 頂部微壓（概念圖上方深） ---- */
      float d = distance(vUv, vec2(0.5, 0.46));
      painted *= 1.0 - uVignette * smoothstep(0.42, 1.08, d);
      painted *= 1.0 - 0.10 * smoothstep(0.72, 1.0, vUv.y);

      /* ---- 低噪點：只做抖動，亮部幾乎沒有（白點防線） ---- */
      float g = hash(vUv * uResolution + fract(uTime) * 371.0);
      painted += (g - 0.5) * uGrain * (0.30 + 0.70 * (1.0 - lum4));

      gl_FragColor = vec4(clamp(painted, 0.0, 1.0), 1.0);
    }`,
};

/* ================================================================
   內部小工具
   ================================================================ */
function mergeParams(base, over) {
  if (!over) return base;
  const out = { ...base };
  for (const k of Object.keys(over)) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k])
        && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      out[k] = { ...base[k], ...over[k] };
    } else out[k] = over[k];
  }
  return out;
}
/* 確定性偽隨機（塵埃分佈每次載入一致，方便截圖比對） */
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ================================================================
   主入口：createClockTowerLighting(THREE, scene, renderer, options)
   options: { quality: 'high'|'balanced'|'low', candlePools: bool,
              params: 部分覆寫 LIGHTING_PARAMS }
   回傳 api：{ group, lights, update(t), setQuality(q),
              adoptPointLights(scene, opts), tameAdditivePools(scene),
              tameEnvironment(scene), dispose() }
   ================================================================ */
export function createClockTowerLighting(THREE, scene, renderer, options = {}) {
  const P = mergeParams(LIGHTING_PARAMS, options.params);
  const quality = options.quality || 'high';
  const group = new THREE.Group();
  group.name = 'lighting-part';
  scene.add(group);
  const flickers = [];   // { light, base, phase, amount }
  const disposables = [];

  /* ---- renderer / scene 底設定 ---- */
  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = P.exposure;
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  scene.background = new THREE.Color(P.background);
  scene.fog = new THREE.FogExp2(P.fogColor, P.fogDensity);
  if ('environmentIntensity' in scene) scene.environmentIntensity = P.environmentIntensity;

  const tag = (o) => { o.userData.lightingPart = true; return o; };
  const addLight = (light, parent = group) => { tag(light); parent.add(light); return light; };
  const registerFlicker = (light, amount, phase) => {
    flickers.push({ light, base: light.intensity, phase: phase ?? Math.random() * 20, amount });
  };

  /* ---- 環境底光 ---- */
  addLight(new THREE.HemisphereLight(P.hemiSky, P.hemiGround, P.hemiIntensity));
  addLight(new THREE.AmbientLight(P.ambientColor, P.ambientIntensity));

  /* ---- 月光方向光：長斜影 ---- */
  const moon = addLight(new THREE.DirectionalLight(P.moonColor, P.moonIntensity));
  moon.position.set(...P.moonPosition);
  moon.target.position.set(...P.moonTarget);
  moon.castShadow = true;
  moon.shadow.mapSize.set(P.moonShadowSize, P.moonShadowSize);
  Object.assign(moon.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 38 });
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.025;
  group.add(moon.target);

  /* ---- 月光窗口聚光：明暗分界 + 窗櫺影 ---- */
  const moonSpot = addLight(new THREE.SpotLight(
    P.moonSpotColor, P.moonSpotIntensity, 27, P.moonSpotAngle, P.moonSpotPenumbra, P.moonSpotDecay));
  moonSpot.position.set(...P.moonSpotPosition);
  moonSpot.target.position.set(...P.moonSpotTarget);
  moonSpot.castShadow = true;
  moonSpot.shadow.mapSize.set(P.moonSpotShadowSize, P.moonSpotShadowSize);
  moonSpot.shadow.camera.near = 1;
  moonSpot.shadow.camera.far = 28;
  moonSpot.shadow.bias = -0.0004;
  moonSpot.shadow.normalBias = 0.03;
  group.add(moonSpot.target);

  /* ---- 冷色地面反彈（無影） ---- */
  const bounce = addLight(new THREE.DirectionalLight(P.coolBounceColor, P.coolBounceIntensity));
  bounce.position.set(-3.2, 0.15, -0.9);
  bounce.target.position.set(-6.2, 5.2, -3.0);
  group.add(bounce.target);

  /* ---- 吊燈主暖池（唯一投射點光影） ---- */
  const chandelier = addLight(new THREE.PointLight(
    P.chandelierColor, P.chandelierIntensity, P.chandelierDistance, P.chandelierDecay));
  chandelier.position.set(...P.chandelierPosition);
  chandelier.castShadow = quality !== 'low';
  chandelier.shadow.mapSize.set(P.chandelierShadowSize, P.chandelierShadowSize);
  chandelier.shadow.bias = -0.0006;
  chandelier.shadow.normalBias = 0.03;
  chandelier.shadow.camera.near = 0.25;
  chandelier.shadow.camera.far = P.chandelierDistance;
  registerFlicker(chandelier, 0.05, 0.0);

  /* ---- 鐘面暖焦點聚光（無影） ---- */
  const clockSpot = addLight(new THREE.SpotLight(
    P.clockColor, P.clockIntensity, 10, P.clockAngle, P.clockPenumbra, 1.8));
  clockSpot.position.set(...P.clockPosition);
  clockSpot.target.position.set(...P.clockTarget);
  group.add(clockSpot.target);
  registerFlicker(clockSpot, 0.03, 2.4);

  /* ---- 關鍵簇燭小池（無影；其餘簇燭靠假光池） ---- */
  const candles = [];
  if (options.candlePools !== false) {
    P.candlePools.forEach(([x, y, z, intensity, distance], i) => {
      const p = addLight(new THREE.PointLight(P.candleColor, intensity, distance, P.candleDecay));
      p.position.set(x, y, z);
      registerFlicker(p, 0.09, i * 3.17 + 1.3);
      candles.push(p);
    });
  }

  /* ============================================================
     假光池（shader 柔邊 + 碎邊，取代大面積 additive wash）
     ============================================================ */
  const poolVert = /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const poolFrag = /* glsl */`
    uniform vec3 uColor; uniform float uOpacity; uniform float uSeed;
    varying vec2 vUv;
    void main(){
      vec2 q = vUv * 2.0 - 1.0;
      float r = length(q);
      /* 邊緣碎化：角度噪聲讓光池像顏料暈開，不是完美橢圓 */
      float ang = atan(q.y, q.x);
      float wobble = 0.10 * sin(ang * 3.0 + uSeed) + 0.06 * sin(ang * 7.0 - uSeed * 1.7)
                   + 0.035 * sin(ang * 13.0 + uSeed * 0.6);
      float a = 1.0 - smoothstep(0.12, 1.0, r + wobble * smoothstep(0.35, 1.0, r));
      a = pow(a, 1.7);
      gl_FragColor = vec4(uColor, a * uOpacity);
    }`;
  function makePool(x, y, z, sizeX, sizeZ, color, opacity, rotZ = 0, seed = 0) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: poolVert, fragmentShader: poolFrag,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uSeed: { value: seed },
      },
      transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const geo = new THREE.PlaneGeometry(sizeX, sizeZ);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rotZ;
    mesh.position.set(x, y, z);
    mesh.renderOrder = 6;
    tag(mesh); group.add(mesh);
    disposables.push(geo, mat);
    return mesh;
  }
  /* 月光地面池：自窗下斜拉到樓梯口右側，長軸沿光線方向 */
  const moonPool = makePool(-3.55, 0.045, -0.85, 7.6, 3.6, P.moonPoolColor, P.moonPoolOpacity, 0.42, 1.7);
  makePool(-5.9, 0.04, -2.2, 4.2, 2.6, P.moonPoolColor, P.moonPoolOpacity * 0.55, 0.42, 4.1);
  /* 燭光地面池：吊燈主池 + 各關鍵簇燭小池（與真光源同位，邊界對齊） */
  makePool(0.4, 0.05, 0.4, 5.4, 5.4, P.warmPoolColor, P.warmPoolOpacity, 0, 2.3);
  if (options.candlePools !== false) {
    P.candlePools.forEach(([x, , z], i) => {
      makePool(x, 0.048, z, 2.7, 2.7, P.warmPoolColor, P.warmPoolOpacity * 0.95, 0, i * 1.31 + 0.7);
    });
  }

  /* ============================================================
     月光束稜柱：窗框四邊沿光線方向投影到地板的體積假體
     ============================================================ */
  const shaftUniformsList = [];
  function makeShaft(inset, opacity) {
    /* 窗口四角（左牆 x=-7.86，拱頂收窄） */
    const x = -7.86;
    const zBack = -4.02 + inset, zFront = -1.48 - inset;
    const yBot = 0.55 + inset * 0.7, yTop = 5.95 - inset * 0.5;
    const corners = [
      new THREE.Vector3(x, yBot, zBack),
      new THREE.Vector3(x, yBot, zFront),
      new THREE.Vector3(x, yTop, zFront - 0.47),
      new THREE.Vector3(x, yTop, zBack + 0.47),
    ];
    const dir = new THREE.Vector3(...P.moonSpotTarget)
      .sub(new THREE.Vector3(...P.moonSpotPosition)).normalize();
    const floorPts = corners.map((c) => {
      const t = (c.y - 0.04) / -dir.y;
      return c.clone().addScaledVector(dir, t);
    });
    const pos = [], uv = [], idx = [];
    for (let e = 0; e < 4; e++) {
      const a = corners[e], b = corners[(e + 1) % 4];
      const a2 = floorPts[e], b2 = floorPts[(e + 1) % 4];
      const base = pos.length / 3;
      [a, b, b2, a2].forEach((v) => pos.push(v.x, v.y, v.z));
      uv.push(0, 0, 0, 1, 1, 1, 1, 0);   // u: 沿光束 0 窗→1 地；v: 跨面
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const uniforms = {
      uColor: { value: new THREE.Color(P.shaftColor) },
      uOpacity: { value: opacity },
      uBaseOpacity: { value: opacity },
      uTime: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */`
        varying vec2 vUv; varying vec3 vNormal; varying vec3 vViewDir;
        void main(){
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; uniform float uOpacity; uniform float uTime;
        varying vec2 vUv; varying vec3 vNormal; varying vec3 vViewDir;
        void main(){
          /* 沿長度衰減：近窗亮、落地散 */
          float along = pow(1.0 - vUv.x, 1.55);
          /* 跨面柔邊：sin 拱形，稜柱邊界看不見 */
          float across = pow(sin(3.14159 * vUv.y), 1.35);
          /* 側看（面與視線平行）時淡出，避免硬亮線 */
          float facing = smoothstep(0.0, 0.38, abs(dot(normalize(vNormal), normalize(vViewDir))));
          /* 緩慢流動的亮帶（雲層/塵霧感，幅度小） */
          float bands = 0.86 + 0.14 * sin(vUv.y * 17.0 - uTime * 0.11 + sin(vUv.x * 5.0) * 1.6);
          float a = uOpacity * along * across * facing * bands;
          gl_FragColor = vec4(uColor, a);
        }`,
      transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 18;
    mesh.frustumCulled = false;
    tag(mesh); group.add(mesh);
    disposables.push(geo, mat);
    shaftUniformsList.push(uniforms);
    return mesh;
  }
  const shafts = [
    makeShaft(0, P.shaftOpacity),
    makeShaft(0.42, P.shaftOpacity * 0.58),
    makeShaft(0.85, P.shaftOpacity * 0.4),
  ];

  /* ============================================================
     塵埃：65% 在月光束內（冷）、35% 在燭光池邊（暖）
     柔邊大顆粒 + alpha 硬上限，永遠不變白點
     ============================================================ */
  const rand = mulberry(20270102);
  const dustCount = P.dustCount;
  const dPos = new Float32Array(dustCount * 3);
  const dSeed = new Float32Array(dustCount);
  const dWarm = new Float32Array(dustCount);
  const dSize = new Float32Array(dustCount);
  const shaftDir = new THREE.Vector3(...P.moonSpotTarget)
    .sub(new THREE.Vector3(...P.moonSpotPosition)).normalize();
  for (let i = 0; i < dustCount; i++) {
    let px, py, pz, warm;
    if (rand() < 0.65) {
      /* 月光束內：窗面隨機點沿光線滑一段 */
      const wy = 0.7 + rand() * 5.0;
      const wz = -3.9 + rand() * 2.3;
      const slide = rand() * ((wy - 0.15) / -shaftDir.y) * 0.92;
      px = -7.8 + shaftDir.x * slide + (rand() - 0.5) * 0.5;
      py = wy + shaftDir.y * slide + (rand() - 0.5) * 0.35;
      pz = wz + shaftDir.z * slide + (rand() - 0.5) * 0.5;
      warm = rand() * 0.25;
    } else {
      /* 燭光池周邊 */
      const pool = P.candlePools[(rand() * P.candlePools.length) | 0];
      const ang = rand() * Math.PI * 2, rad = 0.25 + rand() * 1.5;
      px = pool[0] + Math.cos(ang) * rad;
      py = 0.35 + rand() * 2.3;
      pz = pool[2] + Math.sin(ang) * rad;
      warm = 0.7 + rand() * 0.3;
    }
    dPos[i * 3] = px; dPos[i * 3 + 1] = Math.max(py, 0.12); dPos[i * 3 + 2] = pz;
    dSeed[i] = rand() * 100;
    dWarm[i] = warm;
    dSize[i] = 0.7 + rand() * 0.9;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dSeed, 1));
  dustGeo.setAttribute('aWarm', new THREE.BufferAttribute(dWarm, 1));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dSize, 1));
  const dustUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: P.dustOpacity },
    uMaxAlpha: { value: P.dustMaxAlpha },
    uPixelRatio: { value: renderer ? renderer.getPixelRatio() : 1 },
    uSize: { value: P.dustSize },
    uCoolColor: { value: new THREE.Color(0x9db9dd) },
    uWarmColor: { value: new THREE.Color(0xd9a86a) },
  };
  const dustMat = new THREE.ShaderMaterial({
    uniforms: dustUniforms,
    vertexShader: /* glsl */`
      attribute float aSeed; attribute float aWarm; attribute float aSize;
      uniform float uTime; uniform float uPixelRatio; uniform float uSize;
      varying float vWarm; varying float vTwinkle;
      void main(){
        vWarm = aWarm;
        vec3 p = position;
        /* 緩慢漂移（每顆相位不同），幅度小不穿牆 */
        p.x += sin(uTime * 0.10 + aSeed * 1.7) * 0.14;
        p.y += sin(uTime * 0.07 + aSeed * 2.3) * 0.10 - fract(uTime * 0.004 + aSeed * 0.01) * 0.25;
        p.z += cos(uTime * 0.09 + aSeed * 1.3) * 0.14;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        /* 大而柔：尺寸有上下限，近處不爆成白團、遠處不縮成硬點 */
        float size = uSize * aSize * 26.0 / max(-mv.z, 0.1);
        gl_PointSize = clamp(size, 2.0, 7.0) * uPixelRatio;
        /* 閃爍幅度壓在 0.72–1.0，永遠不出現亮度尖峰 */
        vTwinkle = 0.86 + 0.14 * sin(uTime * 0.55 + aSeed * 6.1);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity; uniform float uMaxAlpha;
      uniform vec3 uCoolColor; uniform vec3 uWarmColor;
      varying float vWarm; varying float vTwinkle;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float falloff = pow(1.0 - smoothstep(0.04, 0.5, d), 2.1);  // 柔邊，無硬核心
        float a = min(uOpacity * falloff * vTwinkle, uMaxAlpha);
        vec3 col = mix(uCoolColor, uWarmColor, vWarm);
        gl_FragColor = vec4(col, a);
      }`,
    transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.renderOrder = 19;
  dust.frustumCulled = false;
  tag(dust); group.add(dust);
  disposables.push(dustGeo, dustMat);

  /* ============================================================
     品質 / 既有光源收編 / 既有 additive 池收斂
     ============================================================ */
  function setQuality(q) {
    const counts = { high: dustCount, balanced: 300, low: 170 };
    dustGeo.setDrawRange(0, Math.min(counts[q] ?? dustCount, dustCount));
    shafts.forEach((s, i) => { s.visible = q === 'high' ? true : q === 'balanced' ? i < 2 : i < 1; });
    chandelier.castShadow = q !== 'low';
  }
  setQuality(quality);

  /* 收編 index 既有 PointLight（燭台 light=true、簇燭 lightI、壁燭補光）：
     封頂強度/距離、統一衰減、納入閃爍管理。整合時二選一：
     (a) 用本零件 candlePools（預設）→ 既有呼叫改 light=false / lightI=0
     (b) 保留既有光源 → createClockTowerLighting(..., { candlePools:false })
         後在場景建完呼叫 adoptPointLights(scene) */
  function adoptPointLights(root, opts = {}) {
    const cap = opts.cap ?? 6.5;
    const maxDistance = opts.maxDistance ?? 7.5;
    const decay = opts.decay ?? P.candleDecay;
    let adopted = 0;
    root.traverse((o) => {
      if (!o.isPointLight || o.userData.lightingPart || o.userData.lightingAdopted) return;
      o.userData.lightingAdopted = true;
      o.intensity = Math.min(o.intensity, cap);
      o.distance = o.distance > 0 ? Math.min(o.distance, maxDistance) : maxDistance;
      o.decay = decay;
      o.castShadow = false;   // 影子只留月光×2 + 吊燈，效能與對比都顧
      registerFlicker(o, 0.09, adopted * 2.71 + 0.9);
      adopted++;
    });
    return adopted;
  }

  /* 收斂既有 glowPool additive 池：透明度打折並封頂，
     避免多層疊加把房間洗成橘霧（本零件自己的池不受影響） */
  function tameAdditivePools(root, opts = {}) {
    const factor = opts.factor ?? 0.55;
    const cap = opts.cap ?? 0.12;
    let tamed = 0;
    root.traverse((o) => {
      if (!o.isMesh || o.userData.lightingPart) return;
      const m = o.material;
      if (m && m.isMeshBasicMaterial && m.transparent
          && m.blending === THREE.AdditiveBlending && m.map) {
        m.opacity = Math.min(m.opacity * factor, cap);
        tamed++;
      }
    });
    return tamed;
  }

  /* 環境反射收斂：PMREM 暖環境會整間染橘，非金屬壓低、金屬保留 */
  function tameEnvironment(root) {
    let n = 0;
    root.traverse((o) => {
      if (!o.isMesh || !o.material || o.userData.lightingPart) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m && 'envMapIntensity' in m) {
          const cap = (m.metalness ?? 0) > 0.6 ? 1.0 : 0.38;
          if (m.envMapIntensity > cap) { m.envMapIntensity = cap; n++; }
        }
      });
    });
    return n;
  }

  /* ============================================================
     每幀更新：燭火閃爍（多頻疊加 + 偶發微暗）、月光雲層微變
     ============================================================ */
  const moonBase = moon.intensity;
  const moonSpotBase = moonSpot.intensity;
  function update(t) {
    for (const f of flickers) {
      const n = Math.sin(t * 11 + f.phase) * 0.45
              + Math.sin(t * 23.7 + f.phase * 2.1) * 0.30
              + Math.sin(t * 5.3 + f.phase * 0.7) * 0.25;
      const dip = Math.pow(Math.max(Math.sin(t * 0.37 + f.phase * 1.9), 0), 8) * 0.05;
      f.light.intensity = f.base * (1 + n * f.amount - dip);
    }
    const cloud = 1 + Math.sin(t * 0.07) * 0.020 + Math.sin(t * 0.23 + 1.7) * 0.012;
    moon.intensity = moonBase * cloud;
    moonSpot.intensity = moonSpotBase * cloud;
    shaftUniformsList.forEach((u) => {
      u.uTime.value = t;
      u.uOpacity.value = u.uBaseOpacity.value * (0.92 + 0.08 * cloud);
    });
    dustUniforms.uTime.value = t;
    if (renderer) dustUniforms.uPixelRatio.value = renderer.getPixelRatio();
  }

  function dispose() {
    disposables.forEach((d) => d.dispose && d.dispose());
    scene.remove(group);
    flickers.length = 0;
  }

  return {
    group,
    lights: { moon, moonSpot, bounce, chandelier, clockSpot, candles },
    shafts, dust, moonPool,
    params: P,
    update, setQuality, adoptPointLights, tameAdditivePools, tameEnvironment, dispose,
  };
}

/* ================================================================
   後製安裝：Render → Bloom（低強度/高 threshold）→ OutputPass
              → 油畫調色（OIL_GRADE_SHADER）
   classes 由整合方傳入（避免本檔綁死 import 路徑）：
     installPost(THREE, { EffectComposer, RenderPass, UnrealBloomPass,
                          ShaderPass, OutputPass }, renderer, scene, camera)
   回傳 { composer, bloom, grade, resize(w, h), update(t) }
   ================================================================ */
export function installPost(THREE, classes, renderer, scene, camera, options = {}) {
  const P = mergeParams(LIGHTING_PARAMS, options.params);
  const { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass } = classes;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const size = new THREE.Vector2(
    typeof innerWidth !== 'undefined' ? innerWidth : 1280,
    typeof innerHeight !== 'undefined' ? innerHeight : 720);
  const bloom = new UnrealBloomPass(size, P.bloomStrength, P.bloomRadius, P.bloomThreshold);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(OIL_GRADE_SHADER);
  /* ShaderPass 會 clone uniforms；把參數寫進 clone 後的那份 */
  const u = grade.uniforms;
  u.uResolution.value = new THREE.Vector2(size.x, size.y);
  u.uBrush.value = P.grade.brush;
  u.uClarity.value = P.grade.clarity;
  u.uContrast.value = P.grade.contrast;
  u.uSaturation.value = P.grade.saturation;
  u.uWarmTame.value = P.grade.warmTame;
  u.uSplitTone.value = P.grade.splitTone;
  u.uShadowLift.value = P.grade.shadowLift;
  u.uVignette.value = P.grade.vignette;
  u.uGrain.value = P.grade.grain;
  composer.addPass(grade);

  function resize(w, h) {
    composer.setSize(w, h);
    const pr = renderer && renderer.getPixelRatio ? renderer.getPixelRatio() : 1;
    u.uResolution.value.set(w * pr, h * pr);
  }
  function update(t) { u.uTime.value = t % 60; }
  resize(size.x, size.y);
  return { composer, bloom, grade, resize, update };
}
