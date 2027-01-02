/* TURN 前端接線（Cloudflare Realtime TURN，經 Supabase Edge Function 發證）
   - 金鑰不在前端：本檔只向 Edge Function 拿 4 小時短期憑證（iceServers）。
   - 失敗/未部署/未填金鑰：一律退回 PeerJS 現況（opts 原樣回傳，PeerJS 用內建共用 TURN）。
   - 用法：
       <script src="turn-ice.js?v=20270101c"></script>
       peer = new Peer(id, window.LeTurn ? LeTurn.opts(baseOpts) : baseOpts);
     baseOpts 可為 undefined（正式版）或本機測試信令物件（含 config 時不覆蓋）。
   - 載入後自動預抓；建 Peer 前若已抓到就用 Cloudflare，沒抓到/失敗就用預設，不擋連線。
     需要等憑證才建 Peer 的入口可 await LeTurn.ready()（最多等 4 秒，失敗回 null）。 */
(function () {
  'use strict';
  var ENDPOINT = window.LE_TURN_ENDPOINT ||
    'https://ymrephnutyrljqnpuutr.supabase.co/functions/v1/turn-credentials';
  var CACHE_KEY = 'leyou-turn-ice-v1';
  var FETCH_TIMEOUT_MS = 4000;
  var REFRESH_BEFORE_MS = 10 * 60 * 1000; /* 到期前 10 分鐘視為過期，重新發證 */
  var cached = null;      /* {iceServers:[...], exp:epochMs} */
  var inflight = null;    /* Promise<iceServers|null> */

  function validIceServers(v) {
    if (!Array.isArray(v) || !v.length) return null;
    var out = [];
    for (var i = 0; i < v.length; i++) {
      var s = v[i];
      if (!s || s.urls == null) continue;
      var urls = (Array.isArray(s.urls) ? s.urls : [s.urls])
        .filter(function (u) { return typeof u === 'string' && u && !/:53(\?|$)/.test(u); });
      if (!urls.length) continue;
      var entry = { urls: urls };
      if (s.username) entry.username = String(s.username);
      if (s.credential) entry.credential = String(s.credential);
      out.push(entry);
    }
    if (!out.length) return null;
    var hasStun = out.some(function (s) {
      return s.urls.some(function (u) { return u.indexOf('stun:') === 0; });
    });
    if (!hasStun) out.unshift({ urls: ['stun:stun.cloudflare.com:3478'] });
    return out;
  }

  function readCache() {
    if (cached && cached.exp - REFRESH_BEFORE_MS > Date.now()) return cached.iceServers;
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var rec = JSON.parse(raw);
      var ice = rec && validIceServers(rec.iceServers);
      if (ice && rec.exp - REFRESH_BEFORE_MS > Date.now()) {
        cached = { iceServers: ice, exp: rec.exp };
        return ice;
      }
    } catch (e) { /* sessionStorage 不可用就只用記憶體 */ }
    return null;
  }

  function writeCache(ice, ttlSec) {
    var exp = Date.now() + Math.max(60, ttlSec || 14400) * 1000;
    cached = { iceServers: ice, exp: exp };
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(cached)); } catch (e) {}
  }

  function fetchIce() {
    var hit = readCache();
    if (hit) return Promise.resolve(hit);
    if (inflight) return inflight;
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, FETCH_TIMEOUT_MS) : null;
    inflight = fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) return null; /* 503 未填金鑰 / 429 限次 / 502 上游失敗：退回 PeerJS 預設 */
      return r.json();
    }).then(function (data) {
      var ice = data && validIceServers(data.iceServers);
      if (!ice) return null;
      writeCache(ice, data.expiresInSec || data.ttl);
      return ice;
    }).catch(function () {
      return null; /* 網路失敗/逾時：退回 PeerJS 預設，不擋連線 */
    }).then(function (ice) {
      if (timer) clearTimeout(timer);
      inflight = null;
      return ice;
    });
    return inflight;
  }

  /* 同步取 PeerJS options：有憑證就合併 config.iceServers，沒有就原樣回傳 base。
     base 已含 config（本機測試信令）時不覆蓋。 */
  function opts(base) {
    var ice = readCache();
    if (!ice) { fetchIce(); return base; }
    if (base && base.config) return base;
    var out = {};
    if (base) Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    out.config = { iceServers: ice };
    return out;
  }

  window.LeTurn = {
    opts: opts,
    ready: fetchIce, /* Promise<iceServers|null>，null = 用 PeerJS 預設 */
    _state: function () {
      return { cached: !!readCache(), endpoint: ENDPOINT };
    }
  };

  /* 預抓：頁面載入後背景拿憑證，玩家按建房/加入時通常已就緒 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { fetchIce(); });
  } else {
    fetchIce();
  }
})();
