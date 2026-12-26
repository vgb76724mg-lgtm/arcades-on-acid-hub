// Arcades on Acid Hub / Bonus Bandit / Prize Wheel: glisten-then-nudge for blocked controls (Gavin, 26 Dec 2026, JS47)
(function () {
  var G = window.aoaGlistenNudge;
  if (!G) return;
  function vis(el) { return el && !el.disabled && el.offsetParent !== null && !el.classList.contains("disabled"); }
  function byId(id) { return document.getElementById(id); }
  function txt(el) { return el ? (el.textContent || "").replace(/\s+/g, " ").trim() : ""; }
  function banditTargets() {
    var ids = ["spinBtn", "classicSpin", "hold0", "hold1", "hold2", "collectBtn", "hiBtn", "loBtn"];
    var out = [];
    ids.forEach(function (id) {
      var b = byId(id);
      if (!vis(b)) return;
      // classicSpin mirrors spinBtn; keep one SPIN target
      if (id === "classicSpin" && vis(byId("spinBtn"))) return;
      out.push(b);
    });
    var lever = byId("lever");
    if (lever && !lever.classList.contains("disabled") && lever.offsetParent !== null && !out.some(function (b) { return /spin/i.test(b.id); })) out.push(lever);
    return out;
  }
  function banditMessage(targets) {
    var ids = targets.map(function (b) { return b.id; });
    if (ids.indexOf("collectBtn") >= 0) return "Tap COLLECT, or try HI / LO!";
    if (targets.some(function (b) { return b.classList.contains("mf-nudge"); })) return "Tap a glowing NUDGE!";
    if (targets.some(function (b) { return /^hold/.test(b.id); })) return "Tap a glowing HOLD, or pull the arm!";
    if (ids.indexOf("lever") >= 0 && targets.length === 1) return "Pull the glowing arm!";
    if (targets.length) return "Tap SPIN to pull the arm!";
    return "Reels are spinning — watch for the result!";
  }
  G.watch({
    scope: function () { return document.body; },
    blocked: function (t) {
      var lev = t.closest("#lever.disabled, .lever.disabled");
      if (lev) return lev;
      var pull = t.closest(".pull.disabled, .pullArm.disabled");
      if (pull) return pull;
      return null;
    },
    describe: function (b) {
      // Prize wheel
      if (b.id === "spinBtn" && byId("drumPullBtn") || b.id === "drumPullBtn") {
        return { key: "wheel|" + b.id, targets: [], message: "Wheel's spinning — watch where it stops!" };
      }
      if (byId("lever") || byId("spinBtn") && byId("hold0")) {
        var targets = banditTargets().filter(function (x) { return x !== b; });
        var key = "bandit|" + (b.id || b.className) + "|" + targets.map(function (x) { return x.id + (x.className.indexOf("mf-nudge") >= 0 ? "N" : ""); }).join(",");
        return { key: key, targets: targets, message: banditMessage(targets) };
      }
      return null;
    },
  });
})();
