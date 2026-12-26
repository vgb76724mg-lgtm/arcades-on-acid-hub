/* Arcades on Acid Hub — gentle rotating original Perp Boy tune loop + soft win snippets (JS47, 26 Dec 2026).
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
  var started = false;
  function start() { if (started) return; started = true; try { A.bedStart({ gain: 0.17 }); } catch (e) {} }
  ["pointerdown", "touchend", "keydown", "click"].forEach(function (t) { document.addEventListener(t, start, { capture: true, passive: true }); });
  window.addEventListener("message", function (ev) {
    if (ev.origin !== location.origin || !ev.data || ev.data.type !== "aoa-prize-wheel-result") return;
    var award = ev.data.award || {};
    try {
      A.configure({ level: hubLevel });
      if (award.type === "pass" || award.type === "gift") A.playPair("jackpot", "football", { gain: 0.30, gain2: 0.26 });
      else A.playAlternate("hubPrize", "bellWin", "tennis", { gain: 0.26 });
    } catch (e) {}
  });
  window.__aoaHubTunes = { level: hubLevel, state: function () { return A.state(); } };
})();
