/* ===== OLL-424: Owner ratio presets + private Pass Prize Pool hopper (PIN 4444 drawer only) · JS47 ===== */
(function () {
  "use strict";
  var UI = window.OntGraftUI; if (!UI) return;
  var wallet = UI.wallet;
  var $ = function (id) { return document.getElementById(id); };
  function paint() {
    var o = wallet.loadOwner();
    Array.prototype.forEach.call(document.querySelectorAll(".ratioChoice"), function (b) { b.classList.toggle("on", b.dataset.ratio === (o.ratioPreset || "classic")); });
    var c = wallet.ratioConfig();
    if ($("ratioNote")) $("ratioNote").textContent = c.label + ": Level 2 roll cap " + c.boardRollCap + " · Wheel Gate bonus +" + c.gateBonus.toLocaleString("en-GB") + " · holds " + o.holdChance + "% · nudges " + o.nudgeChance + "%";
    var pp = o.prizePool || { day: 0, weekend: 0, vip: 0 };
    if ($("poolDay") && document.activeElement !== $("poolDay")) $("poolDay").value = pp.day;
    if ($("poolWeekend") && document.activeElement !== $("poolWeekend")) $("poolWeekend").value = pp.weekend;
    if ($("poolVip") && document.activeElement !== $("poolVip")) $("poolVip").value = pp.vip;
  }
  Array.prototype.forEach.call(document.querySelectorAll(".ratioChoice"), function (b) {
    b.addEventListener("click", function () {
      wallet.applyRatioPreset(b.dataset.ratio);
      if ($("ownHold")) $("ownHold").value = wallet.loadOwner().holdChance;
      if ($("ownNudge")) $("ownNudge").value = wallet.loadOwner().nudgeChance;
      paint();
      $("ownerNote").textContent = "Pub Ratio Preset: " + wallet.ratioConfig().label;
    });
  });
  function savePool() {
    var o = wallet.loadOwner();
    function v(id, d) { var n = Math.floor(Number($(id).value)); return Number.isFinite(n) ? Math.max(0, Math.min(9999, n)) : d; }
    o.prizePool = { day: v("poolDay", 0), weekend: v("poolWeekend", 0), vip: v("poolVip", 0) };
    wallet.saveOwner(o);
  }
  ["poolDay", "poolWeekend", "poolVip"].forEach(function (id) { if ($(id)) $(id).addEventListener("change", savePool); });
  if ($("ownerSave")) $("ownerSave").addEventListener("click", savePool, true);
  if ($("ownerBtn")) $("ownerBtn").addEventListener("click", function () { setTimeout(paint, 30); });
  if ($("pinOk")) $("pinOk").addEventListener("click", function () { setTimeout(paint, 30); });
  window.OntGraftBoltOn = { paintOwner: paint };
})();
