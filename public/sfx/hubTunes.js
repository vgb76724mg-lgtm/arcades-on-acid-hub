/* Arcades on Acid Hub — soft win snippets only (tune loop removed 27 Dec 2026) (JS47, 26 Dec 2026).
 * Starts on the first user tap, follows the Hub's existing 🔊 volume pill (aoa_hub_sound_v1). Runs on / and /tv. */
(function () {
  var A = window.AoaSfx; if (!A) return;
  function hubLevel() {
    try {
      var s = JSON.parse(localStorage.getItem("aoa_hub_sound_v1") || "{}") || {};
      if (s.muted === true) return 0;
      var v = typeof s.volume === "number" && isFinite(s.volume) ? s.volume : 0.75;
      return Math.max(0, Math.min(1, v));
    } catch (e) { return 0.75; }
  }
  A.configure({ level: hubLevel });
  // 27 Dec 2026 (Gavin): background music cut from the entrance Hub entirely.
  // The rotating Perp Boy tune bed is never started here (no first tap, timer or return can start it).
  // Prize-win snippets (bells / crowd) below are kept.
  try { A.bedStop(); } catch (e) {}
  window.addEventListener("message", function (ev) {
    if (ev.origin !== location.origin || !ev.data || ev.data.type !== "aoa-prize-wheel-result") return;
    var award = ev.data.award || {};
    try {
      A.configure({ level: hubLevel });
      // Wins only (Gavin, 27 Dec 2026): one varied short bell / buzzer / horn win lap from the shared original pack,
      // never repeating any of the last few win laps, and never on top of a pub lap (waits for it to finish).
      // Dial (localStorage "aoa_hub_win_sfx_v1"): { on: true, gain: 0.28, avoidLast: 4 }.
      var W = { on: true, gain: 0.28, avoidLast: 4 };
      try { var ws = JSON.parse(localStorage.getItem("aoa_hub_win_sfx_v1") || "{}") || {}; if (ws.on === false) W.on = false; if (typeof ws.gain === "number") W.gain = ws.gain; if (typeof ws.avoidLast === "number") W.avoidLast = ws.avoidLast; } catch (e2) {}
      if (!W.on) return;
      var bag = ["bellWin", "bell", "airhorn", "buzzer", "clown", "jackpot"];
      var h = []; try { h = JSON.parse(localStorage.getItem("aoa_hub_win_hist_v1") || "[]") || []; } catch (e3) {}
      var name = null;
      for (var n = Math.min(Math.max(3, W.avoidLast), bag.length - 1); n >= 0 && !name; n--) {
        var recent = h.slice(-n);
        var ok = bag.filter(function (x) { return recent.indexOf(x) < 0; });
        if (ok.length) name = ok[Math.floor(Math.random() * ok.length)];
      }
      h.push(name); while (h.length > 8) h.shift();
      try { localStorage.setItem("aoa_hub_win_hist_v1", JSON.stringify(h)); } catch (e4) {}
      var gate = window.__aoaHubClipGate || (window.__aoaHubClipGate = { until: 0 });
      var wait = Math.max(0, gate.until - Date.now());
      var LEN = { bellWin: 4300, bell: 1500, airhorn: 1900, buzzer: 1400, clown: 1300, jackpot: 5100 };
      gate.until = Date.now() + wait + (LEN[name] || 3000) + 300;
      setTimeout(function () { try { A.play(name, { gain: W.gain, force: true }); } catch (e5) {} }, wait);
      window.__aoaHubLastWin = { name: name, waitedMs: wait, at: Date.now() };
    } catch (e) {}
  });
  window.__aoaHubTunes = { level: hubLevel, state: function () { return A.state(); } };
})();
