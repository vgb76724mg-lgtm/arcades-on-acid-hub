/* On't Graft page — non-intrusive audio hook (JS47, 26 Dec 2026).
 * Adds nothing to the 4 parked On't Graft files: it only watches the page for win moments
 * (body.winStrobe, #skillPanel.celebrating, #stageWin shown) and drops a gentle snippet,
 * following the On't Graft sound + volume setting (aoa_ont_graft_settings_v1). */
(function () {
  var A = window.AoaSfx; if (!A) return;
  function level() {
    try {
      var s = JSON.parse(localStorage.getItem("aoa_ont_graft_settings_v1") || "{}") || {};
      if (s.sound === false) return 0;
      var v = typeof s.volume === "number" && isFinite(s.volume) ? s.volume : 0.7;
      return Math.max(0, Math.min(1, v));
    } catch (e) { return 0.7; }
  }
  A.configure({ level: level });
  var flip = 0;
  function win(big) {
    try {
      A.configure({ level: level });
      if (big) A.playPair("jackpot", "football", { gain: 0.30, gain2: 0.26 });
      else { flip++; A.play(flip % 2 ? "bellWin" : "tennis", { gain: 0.26, category: "ogWin", cooldown: 5000 }); }
    } catch (e) {}
  }
  var bodyHad = document.body.classList.contains("winStrobe");
  new MutationObserver(function () {
    var has = document.body.classList.contains("winStrobe");
    if (has && !bodyHad) win(false);
    bodyHad = has;
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  var panel = document.getElementById("skillPanel");
  if (panel) {
    var had = panel.classList.contains("celebrating");
    new MutationObserver(function () {
      var has = panel.classList.contains("celebrating");
      if (has && !had) win(true);
      had = has;
    }).observe(panel, { attributes: true, attributeFilter: ["class"] });
  }
  var sw = document.getElementById("stageWin");
  if (sw) {
    var wasHidden = sw.hidden;
    new MutationObserver(function () {
      if (wasHidden && !sw.hidden) win(/JACKPOT|29\.99|TOP/i.test(sw.textContent || ""));
      wasHidden = sw.hidden;
    }).observe(sw, { attributes: true, attributeFilter: ["hidden"] });
  }
  window.__aoaOntGraftSfx = { level: level, state: function () { return A.state(); } };
})();
