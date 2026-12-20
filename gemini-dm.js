/* 《異界冒險團》Gemini DM 前端接線（草案，尚未上線）
   原則：前端沒有 Gemini key，只呼叫 Supabase Edge Function 'gemini-dm'。
   回 fallback:true（額度滿/逾時/未登入）就切回既有劇本關鍵字判定，玩家無感。
   數值（骰/血/金幣/結局）永遠由遊戲系統判定，AI 只回 verdict + DM 台詞。 */
(function () {
  'use strict';
  var SB_URL = 'https://ymrephnutyrljqnpuutr.supabase.co';
  // publishable key 本來就公開在前端（coins-sync.js 同一把），不是秘密
  var SB_KEY = 'sb_publishable_5BczBPF0DKF0OEUzUcg5fA_AjlmMA_Q';

  function accessToken() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('sb-') === 0 && k.indexOf('-auth-token') > 0) {
          var v = JSON.parse(localStorage.getItem(k) || '{}');
          return v.access_token || (v.currentSession && v.currentSession.access_token) || null;
        }
      }
    } catch (e) {}
    return null;
  }

  /* askDM({scene, clues, history, playerText}) -> Promise<{verdict,dm}|null>
     null = 用劇本判定。12 秒逾時。 */
  window.LeGeminiDM = {
    ask: function (opts) {
      var token = accessToken();
      if (!token) return Promise.resolve(null); // 未登入走劇本
      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
      return fetch(SB_URL + '/functions/v1/gemini-dm', {
        method: 'POST',
        signal: ctrl ? ctrl.signal : undefined,
        headers: {
          'Content-Type': 'application/json',
          'apikey': SB_KEY,
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify(opts || {})
      }).then(function (r) { return r.json(); })
        .then(function (d) {
          if (timer) clearTimeout(timer);
          if (!d || d.fallback || !d.dm) return null;
          return { verdict: d.verdict, dm: d.dm };
        })
        .catch(function () { if (timer) clearTimeout(timer); return null; });
    }
  };
})();
