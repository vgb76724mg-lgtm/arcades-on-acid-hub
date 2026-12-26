/* Pick a Prize Wheel — gentle bells / whistles / crowd win snippets (JS47, 26 Dec 2026). Low background level. */
(function () {
  var A = window.AoaSfx; if (!A) return;
  function level() {
    try {
      var s = JSON.parse(localStorage.getItem("aoa_hub_sound_v1") || "{}") || {};
      if (s.muted === true) return 0;
      var v = typeof s.volume === "number" && isFinite(s.volume) ? s.volume : 0.75;
      return Math.max(0, Math.min(1, v));
    } catch (e) { return 0.75; }
  }
  A.configure({ level: level });
  function watch(el, onShow) {
    if (!el) return;
    var was = el.hidden;
    new MutationObserver(function () {
      if (was && !el.hidden) onShow();
      was = el.hidden;
    }).observe(el, { attributes: true, attributeFilter: ["hidden"] });
  }
  watch(document.getElementById("viewResult"), function () {
    var card = document.getElementById("resultCard");
    var gift = card && card.classList.contains("isGift");
    var title = (document.getElementById("resultTitle") || {}).textContent || "";
    try {
      A.configure({ level: level });
      if (gift || /pass/i.test(title)) A.playPair("jackpot", "football", { gain: 0.30, gain2: 0.26 });
      else A.playAlternate("pwWin", "bellWin", "tennis", { gain: 0.28 });
    } catch (e) {}
  });
  var claim = document.getElementById("claimTitle");
  if (claim) {
    var last = claim.textContent;
    new MutationObserver(function () {
      var t = claim.textContent || "";
      if (t !== last && /CLAIMED/.test(t) && !/ALREADY/.test(t)) { try { A.configure({ level: level }); A.play("bell", { gain: 0.26 }); } catch (e) {} }
      last = t;
    }).observe(claim, { childList: true, characterData: true, subtree: true });
  }
})();
