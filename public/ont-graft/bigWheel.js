/* ===== OLL-420: Level 3 Jackpot Stage = Vertical Edge-On 3D Cylinder Big Wheel, 20 win panels (25 Dec 2026, JS47) =====
   The approved edge-on drum look (OLL-419 mockup) made live and interactive:
   - 20 distinct win panels wrap around a tall 3D cylinder (y = R*sin(theta)), foreshortened toward the horizons.
   - Swipe / drag straight DOWN on the drum (or its side edges) turns the cylinder under the thumb in real time;
     every peg boundary crossed under the thumb fires a mechanical peg click + Taptic switch tick.
   - Release after a downward pull / flick launches a 7.0-8.5 s quintic ease-out spin (4-6 turns), peg clicks +
     haptic ticks slowing to an agonising crawl over the last pegs, pointer flexing, then clunks dead-centre
     under the right brass pointer. app.js then awards exactly that panel.
   - Waiting: ghosted downward pull chevrons + gentle inviting rock/nudge; 2 s first-time hint once per phone. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var ladder = document.getElementById("prizeLadder");
  var panel = document.getElementById("skillPanel");
  if (!ladder || !panel) return;
  var HINT_KEY = "ont_graft_edge_wheel_hint_v1";
  panel.classList.add("edgeWheel");

  // 20 panels, index order runs from the BOTTOM upward around the drum. Lottery (10) starts dead centre.
  var PANELS = [
    { t: "50 TKNS", k: "green" },
    { t: "CASH IN HAND · 300", k: "blue" },
    { t: "+2 FREE SPINS", k: "teal" },
    { t: "100 TKNS", k: "amber" },
    { t: "🎟️ DAY PASS", k: "passDay", pass: "day" },
    { t: "MYSTERY PRIZE 🎁", k: "magenta" },
    { t: "200 TKNS", k: "blue" },
    { t: "SUPER WIN · 350", k: "amber" },
    { t: "SHIELD +150 ☕", k: "teal" },
    { t: "MEGA WIN · 500", k: "purple" },
    { t: "8,000", k: "lottery" },
    { t: "JACKPOT · 1,000", k: "red" },
    { t: "🎟️ WEEKEND PASS", k: "passWeekend", pass: "weekend" },
    { t: "+3 FREE SPINS", k: "teal" },
    { t: "LUCKY DIP · 175", k: "green" },
    { t: "GOLDEN NUGGET · 400", k: "gold" },
    { t: "👑 VIP CLUB PASS", k: "passVip", pass: "vip" },
    { t: "SPIN AGAIN! 🎡", k: "orange" },
    { t: "PUB TAB · 125", k: "amber" },
    { t: "2× DOUBLE POT!", k: "crimson" }
  ];
  function tier(label, name, kind, amount, extra) {
    var t = { label: label, name: name, kind: kind, spins: 0, amount: amount, windowMs: 120, jackpot: false, edge: true };
    if (extra) for (var k in extra) t[k] = extra[k];
    return t;
  }
  var TIERS = [
    tier("50", "50 TKNS", "boost", 50),
    tier("CASH IN HAND 300", "CASH IN HAND", "big", 300),
    tier("+2 SPINS", "FREE SPINS", "spins", 0, { spins: 2, bonus: 75 }),
    tier("100", "100 TKNS", "boost", 100),
    tier("DAY PASS", "DAY PASS", "pass", 300, { pass: "day", passName: "DAY PASS" }),
    tier("MYSTERY PRIZE", "MYSTERY PRIZE", "mystery", 150),
    tier("200", "200 TKNS", "big", 200),
    tier("SUPER WIN 350", "SUPER WIN", "big", 350),
    tier("SHIELD +150", "TEA BREAK SHIELD +150", "shield", 150),
    tier("MEGA 500", "MEGA WIN", "mega", 500),
    tier("LIFE'S A LOTTERY", "LIFE'S A LOTTERY", "lottery", 8000),
    tier("JACKPOT", "JACKPOT", "jackpot", 1000, { jackpot: true }),
    tier("WEEKEND PASS", "WEEKEND PASS", "pass", 450, { pass: "weekend", passName: "WEEKEND PASS" }),
    tier("+3 SPINS", "FREE SPINS", "spins", 0, { spins: 3, bonus: 100 }),
    tier("LUCKY DIP 175", "LUCKY DIP", "boost", 175),
    tier("GOLDEN NUGGET 400", "GOLDEN NUGGET", "big", 400),
    tier("VIP CLUB PASS", "VIP CLUB PASS", "pass", 600, { pass: "vip", passName: "VIP CLUB PASS" }),
    tier("SPIN AGAIN", "SPIN AGAIN", "again", 100),
    tier("PUB TAB 125", "PUB TAB", "boost", 125),
    tier("DOUBLE POT", "2× DOUBLE POT", "double", 200)
  ];
  var N = 20, STEP = 2 * Math.PI / N, LOT = 10;
  var COL = {
    amber:   ["#ffd98a", "#f39a12", "#9c4c00"],
    blue:    ["#8cbcff", "#1f55d6", "#091c70"],
    teal:    ["#8ff6ee", "#0f9e9a", "#034245"],
    green:   ["#a6f7a4", "#1f9a3c", "#054a1a"],
    magenta: ["#ffa6e4", "#c4208f", "#58083f"],
    purple:  ["#d0adff", "#6a2cc4", "#280a60"],
    red:     ["#ff9a90", "#d4162a", "#5e0410"],
    gold:    ["#fff3b0", "#d9a21b", "#6e4408"],
    orange:  ["#ffd0a0", "#f06a12", "#7a2a02"],
    crimson: ["#ff9ab0", "#b0103a", "#4a0416"],
    passDay: ["#b8ffd0", "#149a52", "#04401e"],
    passWeekend: ["#d8c0ff", "#5a2cc0", "#220a5a"],
    passVip: ["#ffb0a0", "#a0102a", "#3e0410"],
    lottery: ["#3c3c48", "#0d0d14", "#000000"]
  };
  var W = { built: false, phi: 0, mode: "idle", last: 0, raf: 0, landed: -1, lastPeg: -1, pegs: 0, flaps: 0,
    knocks: 0, ticks: 0, launches: 0, forceWin: null, nudgeT0: 0, spinT0: 0, spinDur: 0, spinFrom: 0, spinTo: 0,
    flapT: -1e9, lastHaptic: -1e9, geom: null, fast: false, crowd: 0, bells: 0, sirens: 0, speed: 0 };

  function E(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function f(x) { return (+x).toFixed(2); }
  function game() { try { return window.OntGraftUI.game; } catch (e) { return null; } }
  function inSkill() { var g = game(); return !!(g && g.state.phase === "skill" && !panel.hidden); }
  function passOn() {
    // OLL-422: Owner Acid Wallet (Gav) sees Pass Prize panels unlocked; walk-in guests keep the padlocks.
    try { var AW = window.AcidWallet; if (AW && AW.isPassPrizesUnlocked && AW.isPassPrizesUnlocked()) return true; } catch (e) {}
    try { return window.OntGraftUI.wallet.loadOwner().passPrizesEnabled === true; } catch (e) { return false; }
  }
  function mod(a, n) { return ((a % n) + n) % n; }
  function indexAt(phi) { return mod(LOT + Math.round(phi / STEP), N); }
  function pegAt(phi) { return Math.floor(phi / STEP + 0.5); }

  function expandTiers() {
    var g = game();
    if (g && g.state.skill && (!g.state.skill.tiers || g.state.skill.tiers.length !== N || !g.state.skill.tiers[0].edge)) {
      g.state.skill.tiers = TIERS.map(function (t) { var o = {}; for (var k in t) o[k] = t[k]; return o; });
      g.state.skill.bigWheel = true;
    }
  }

  // ---------------- drawing ----------------
  function build(Wv, Hv, wide, phi) {
    ladder.innerHTML = "";
    ladder.classList.add("bwWheel", "ewWheel");
    var svg = E("svg", { "class": "ewSvg", viewBox: "0 0 " + Wv + " " + Hv, preserveAspectRatio: "xMidYMid meet", "aria-hidden": "true" }, ladder);
    var defs = E("defs", {}, svg);
    function lg(id, stops, horiz) {
      var g = E("linearGradient", { id: id, x1: 0, y1: 0, x2: horiz ? 1 : 0, y2: horiz ? 0 : 1 }, defs);
      stops.forEach(function (s) { E("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] == null ? 1 : s[2] }, g); });
    }
    Object.keys(COL).forEach(function (k) { var c = COL[k]; lg("ewP_" + k, [[0, c[0]], [0.2, c[1]], [0.72, c[1]], [1, c[2]]]); });
    lg("ewGoldH", [[0, "#fff6cf"], [0.22, "#f2c85a"], [0.5, "#9c6612"], [0.72, "#f6d77a"], [1, "#6e4408"]], true);
    lg("ewRimL", [[0, "#6e4408"], [0.18, "#fff4c0"], [0.42, "#e2ad3e"], [0.7, "#8a5a12"], [0.9, "#f3cf6e"], [1, "#4a2c06"]], true);
    lg("ewRimR", [[0, "#4a2c06"], [0.1, "#f3cf6e"], [0.3, "#8a5a12"], [0.58, "#e2ad3e"], [0.82, "#fff4c0"], [1, "#6e4408"]], true);
    lg("ewGoldV", [[0, "#fff4c0"], [0.35, "#e8b84a"], [0.7, "#8a5a12"], [1, "#f3cf6e"]]);
    lg("ewChrome", [[0, "#ffffff"], [0.22, "#e3e7ee"], [0.48, "#7d8594"], [0.62, "#f4f6fa"], [0.86, "#565d6b"], [1, "#c9ced8"]]);
    lg("ewBrass", [[0, "#fff3b8"], [0.35, "#e0aa3a"], [0.7, "#8c5a10"], [1, "#f0c860"]]);
    lg("ewSide", [[0, "#000", 0.66], [0.06, "#000", 0.34], [0.16, "#000", 0.04], [0.84, "#000", 0.04], [0.94, "#000", 0.36], [1, "#000", 0.68]], true);
    lg("ewRedH", [[0, "#ff8a80"], [0.45, "#d4142a"], [1, "#6e0510"]], true);
    var glow = E("filter", { id: "ewGlow", x: "-30%", y: "-60%", width: "160%", height: "220%" }, defs);
    E("feGaussianBlur", { stdDeviation: 4 }, glow);

    var ptrW = wide ? 62 : 50;
    var pegOut = wide ? 24 : 19;
    var rimW = wide ? 22 : 17;
    var x0 = pegOut + 1;
    var x1 = Wv - ptrW - pegOut + 6;
    var fx0 = x0 + rimW, fx1 = x1 - rimW;
    var lip = 5;
    var top = lip, bot = Hv - lip;
    var cy = (top + bot) / 2;
    // OLL-424: giant panels. Zoom the cylinder projection so the drum radius is ~2x the viewport half-height:
    // the dead-centre panel takes ~31% of the drum height and about 3-4 huge panels fill the drum face,
    // while all 20 panels still wrap the full 360 cylinder.
    var ZOOM = 2.0;
    var R = (bot - top) / 2 * ZOOM;
    var faceW = fx1 - fx0;
    function Y(th) { return cy - R * Math.sin(th); }
    var HALF = Math.PI / 2;
    W.geom = { Wv: Wv, Hv: Hv, R: R, x0: x0, x1: x1, fx0: fx0, fx1: fx1 };

    E("ellipse", { cx: (x0 + x1) / 2, cy: bot + 3, rx: (x1 - x0) / 2, ry: 7, fill: "#000", opacity: 0.5, filter: "url(#ewGlow)" }, svg);
    E("rect", { x: x0, y: top, width: x1 - x0, height: bot - top, fill: "#0a0512" }, svg);
    var cp = E("clipPath", { id: "ewFaceClip" }, defs);
    E("rect", { x: fx0, y: top, width: faceW, height: bot - top }, cp);
    var face = E("g", { "clip-path": "url(#ewFaceClip)" }, svg);

    var locked = !passOn();
    var info = [], centre = null;
    for (var i = 0; i < N; i++) {
      var thc = (i - LOT) * STEP - phi;
      thc = Math.atan2(Math.sin(thc), Math.cos(thc)); // wrap to -pi..pi
      var a0 = thc - STEP / 2, a1 = thc + STEP / 2;
      if (a1 <= -HALF + 0.001 || a0 >= HALF - 0.001) continue;
      if (a0 < -HALF - 0.001 || a1 > HALF + 0.001) {
        // panel straddling a horizon: only draw the visible part if its centre is on the front
        if (Math.abs(thc) > HALF) continue;
      }
      var ya = Y(Math.min(a1, HALF)), yb = Y(Math.max(a0, -HALF));
      var p = PANELS[i];
      var cls = "ewPanel bwWedge k-" + p.k + (W.mode === "landed" && i === W.landed ? " won" : "");
      E("rect", { x: fx0, y: f(ya), width: faceW, height: f(yb - ya + 0.4), fill: "url(#ewP_" + p.k + ")", "class": cls, "data-tier": i, "data-win": p.t }, face);
      var q = { i: i, p: p, ya: ya, yb: yb, thc: thc, h: yb - ya };
      info.push(q);
      if (Math.abs(thc) < STEP / 2) centre = q;
    }
    var baseFs = Math.min(wide ? 38 : 29, faceW * 0.1);
    info.forEach(function (q) {
      var p = q.p, mid = (q.ya + q.yb) / 2, fs0 = Math.max(0, Math.cos(q.thc));
      if (q.h < 9) return;
      var sq = 0.62 + 0.38 * fs0;
      if (p.k === "lottery") {
        if (q.h < 30) return;
        E("rect", { x: fx0 + 6, y: f(q.ya + 4), width: faceW - 12, height: f(q.h - 8), rx: 7, fill: "none", stroke: "#ffd75a", "stroke-width": 3.2 }, face);
        E("rect", { x: fx0 + 11, y: f(q.ya + 9), width: faceW - 22, height: f(q.h - 18), rx: 5, fill: "none", stroke: "#fff1b0", "stroke-width": 1, opacity: 0.85 }, face);
        var fs1 = Math.min(q.h * 0.46, faceW * 0.21);
        var t1 = E("text", { x: (fx0 + fx1) / 2, y: f(mid - q.h * 0.14), "text-anchor": "middle", "dominant-baseline": "middle", "class": "ewLotNum", "font-size": f(fs1) }, face);
        t1.textContent = "8,000 \uD83E\uDD47";
        var fs2 = Math.min(q.h * 0.25, faceW * 0.092);
        var t2 = E("text", { x: (fx0 + fx1) / 2, y: f(mid + q.h * 0.27), "text-anchor": "middle", "dominant-baseline": "middle", "class": "ewLotName", "font-size": f(fs2) }, face);
        t2.textContent = "LIFE'S A LOTTERY";
        [[0.05, 0.22], [0.95, 0.24], [0.08, 0.8], [0.92, 0.78]].forEach(function (s) {
          var sx = fx0 + faceW * s[0], sy = q.ya + q.h * s[1], r = 3.2;
          E("path", { d: "M" + f(sx) + " " + f(sy - r * 1.8) + " L" + f(sx + r * 0.5) + " " + f(sy - r * 0.5) + " L" + f(sx + r * 1.8) + " " + f(sy) + " L" + f(sx + r * 0.5) + " " + f(sy + r * 0.5) + " L" + f(sx) + " " + f(sy + r * 1.8) + " L" + f(sx - r * 0.5) + " " + f(sy + r * 0.5) + " L" + f(sx - r * 1.8) + " " + f(sy) + " L" + f(sx - r * 0.5) + " " + f(sy - r * 0.5) + " Z", fill: "#fff7cf" }, face);
        });
        return;
      }
      var label = p.t;
      var fs = Math.max(8, Math.min(baseFs, q.h * 0.56)) * (0.8 + 0.2 * fs0);
      // fit long labels to the face width
      var est = label.length * fs * 0.56;
      var maxW = faceW - (p.pass && locked ? 34 : 16);
      if (est > maxW) fs = fs * maxW / est;
      var cxT = (fx0 + fx1) / 2 - (p.pass && locked ? 8 : 0);
      if (p.pass) {
        E("rect", { x: fx0 + 5, y: f(q.ya + 3), width: faceW - 10, height: f(Math.max(2, q.h - 6)), rx: 6, fill: "none", stroke: "#ffe08a", "stroke-width": 2.2, opacity: 0.95 }, face);
      }
      var tx = E("text", { x: f(cxT), y: f(mid), "text-anchor": "middle", "dominant-baseline": "middle", "class": "ewTxt k-" + p.k + (p.pass ? " ewPass" : ""), "font-size": f(fs) }, face);
      tx.textContent = label;
      tx.setAttribute("transform", "translate(0 " + f(mid * (1 - sq)) + ") scale(1 " + f(sq) + ")");
      if (p.pass && locked && q.h > 16) {
        var lx = fx1 - 17, lr = Math.min(9, q.h * 0.22);
        var lk = E("g", { "class": "ewLock", opacity: 0.9, transform: "translate(0 " + f(mid * (1 - sq)) + ") scale(1 " + f(sq) + ")" }, face);
        E("rect", { x: f(lx - lr), y: f(mid - lr * 0.2), width: f(lr * 2), height: f(lr * 1.5), rx: 2, fill: "#ffe9a0", stroke: "#3a2206", "stroke-width": 1 }, lk);
        E("path", { d: "M" + f(lx - lr * 0.55) + " " + f(mid - lr * 0.2) + " v" + f(-lr * 0.55) + " a" + f(lr * 0.55) + " " + f(lr * 0.55) + " 0 0 1 " + f(lr * 1.1) + " 0 v" + f(lr * 0.55), fill: "none", stroke: "#ffe9a0", "stroke-width": 2 }, lk);
      }
    });
    // brass divider rails
    var dividers = [];
    for (var s = -N / 2; s < N / 2; s++) {
      var thb = s * STEP + STEP / 2 - mod(phi + STEP / 2, STEP) + STEP / 2;
      // divider angles: boundaries between panels. boundary j sits at (j - LOT + 0.5?) ...
      // panel i centre angle = (i-LOT)*STEP - phi ; boundary above it = centre + STEP/2
      thb = (s - LOT) * STEP + STEP / 2 - phi;
      thb = Math.atan2(Math.sin(thb), Math.cos(thb));
      if (Math.abs(thb) >= HALF) continue;
      dividers.push(thb);
      var y = Y(thb), c = Math.cos(thb), t = Math.max(1, 5.5 * c);
      E("rect", { x: fx0, y: f(y - t / 2), width: faceW, height: f(t), fill: "url(#ewGoldV)", opacity: 0.96 }, face);
      E("rect", { x: fx0, y: f(y + t / 2), width: faceW, height: f(Math.max(0.7, 1.8 * c)), fill: "#000", opacity: 0.55 }, face);
    }

    var cyl = E("linearGradient", { id: "ewCyl", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    for (var k = 0; k <= 24; k++) {
      var th = HALF - (k / 24) * Math.PI;
      var cth = Math.cos(th);
      var light = Math.cos(th - 0.38);
      var dark = Math.pow(1 - Math.max(0, cth), 1.3) * 0.55 + Math.pow(1 - Math.max(0, light), 2) * 0.35;
      E("stop", { offset: (k / 24).toFixed(3), "stop-color": "#000", "stop-opacity": Math.min(0.86, dark).toFixed(3) }, cyl);
    }
    E("rect", { x: fx0, y: top, width: faceW, height: bot - top, fill: "url(#ewCyl)" }, face);
    var spec = E("linearGradient", { id: "ewSpec", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    E("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }, spec);
    E("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.42 }, spec);
    E("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, spec);
    var sy0 = Y(0.62), sy1 = Y(0.2);
    E("rect", { x: fx0, y: f(sy0), width: faceW, height: f(sy1 - sy0), fill: "url(#ewSpec)" }, face);
    E("rect", { x: fx0, y: top, width: faceW, height: bot - top, fill: "url(#ewSide)" }, face);

    // WIN ZONE glow around whichever panel sits dead centre
    if (centre) {
      var wz = E("rect", { "class": "ewWinZone" + (W.mode === "landed" ? " won" : ""), x: fx0 - 1, y: f(centre.ya + 1), width: faceW + 2, height: f(Math.max(2, centre.h - 2)), fill: "none", stroke: "#fff0a0", "stroke-width": 6, opacity: 0.5, filter: "url(#ewGlow)" }, svg);
      wz.setAttribute("data-centre", String(centre.i));
    }

    function rim(xa, left) {
      E("rect", { x: xa, y: top, width: rimW, height: bot - top, fill: left ? "url(#ewRimL)" : "url(#ewRimR)", stroke: "#3a2206", "stroke-width": 1.4 }, svg);
      for (var g = -7; g <= 7; g++) {
        if (g % 2) continue;
        var th = g * Math.PI / 15;
        var yy = Y(th);
        E("line", { x1: xa + 1.5, y1: f(yy), x2: xa + rimW - 1.5, y2: f(yy), stroke: "#5a3608", "stroke-width": f(Math.max(0.5, 1.2 * Math.cos(th))), opacity: 0.45 }, svg);
      }
      var lx = left ? xa + rimW - 2.5 : xa + 2.5;
      E("line", { x1: lx, y1: top, x2: lx, y2: bot, stroke: "#fff0b0", "stroke-width": 1.2, opacity: 0.7 }, svg);
    }
    rim(x0, true); rim(x1 - rimW, false);

    function horizon(yEdge, isTop) {
      var ry = Math.max(5, R * 0.035);
      var rx = (x1 - x0) / 2;
      E("path", { d: "M" + f(x0) + " " + f(yEdge) + " A" + f(rx) + " " + f(ry) + " 0 0 " + (isTop ? 1 : 0) + " " + f(x1) + " " + f(yEdge) +
        " L" + f(x1) + " " + f(yEdge + (isTop ? -lip : lip)) + " A" + f(rx) + " " + f(ry) + " 0 0 " + (isTop ? 0 : 1) + " " + f(x0) + " " + f(yEdge + (isTop ? -lip : lip)) + " Z",
        fill: "url(#ewGoldH)", stroke: "#3a2206", "stroke-width": 1.2 }, svg);
      E("path", { d: "M" + f(x0) + " " + f(yEdge) + " A" + f(rx) + " " + f(ry) + " 0 0 " + (isTop ? 1 : 0) + " " + f(x1) + " " + f(yEdge), fill: "none", stroke: "#fff3b8", "stroke-width": 1.4, opacity: 0.9 }, svg);
      E("path", { d: "M" + f(x0) + " " + f(yEdge) + " A" + f(rx) + " " + f(ry) + " 0 0 " + (isTop ? 1 : 0) + " " + f(x1) + " " + f(yEdge) + " Z", fill: isTop ? "#0d2a1c" : "#06200f" }, svg);
      E("path", { d: "M" + f(x0) + " " + f(yEdge) + " A" + f(rx) + " " + f(ry) + " 0 0 " + (isTop ? 1 : 0) + " " + f(x1) + " " + f(yEdge) + " Z", fill: "#000", opacity: 0.45 }, svg);
    }
    horizon(top, true); horizon(bot, false);

    dividers.forEach(function (thp) {
      if (Math.abs(thp) > HALF - 0.04) return;
      var yp = Y(thp), cs = Math.cos(thp);
      var len = pegOut * (0.5 + 0.5 * cs);
      var ph = Math.max(3.5, (wide ? 19 : 15) * cs);
      [-1, 1].forEach(function (side) {
        var bx = side < 0 ? x0 : x1;
        var px = side < 0 ? bx - len : bx;
        var g = E("g", { "class": "ewPeg" }, svg);
        E("rect", { x: f(px), y: f(yp - ph / 2), width: f(len + 1), height: f(ph), rx: f(ph * 0.35), fill: "url(#ewChrome)", stroke: "#23272f", "stroke-width": 1 }, g);
        if (cs > 0.6) for (var rr = 1; rr <= 2; rr++) {
          var rxp = side < 0 ? px + len * (0.3 + rr * 0.18) : px + len * (0.7 - rr * 0.18);
          E("line", { x1: f(rxp), y1: f(yp - ph / 2 + 1), x2: f(rxp), y2: f(yp + ph / 2 - 1), stroke: "#4a5060", "stroke-width": 0.9, opacity: 0.8 }, g);
        }
        var cw = Math.max(3, rimW * 0.34);
        E("rect", { x: f(side < 0 ? bx - cw * 0.55 : bx - cw * 0.45), y: f(yp - ph / 2 - 2 * cs - 0.4), width: f(cw), height: f(ph + 4 * cs + 0.8), rx: 1.5, fill: "url(#ewBrass)", stroke: "#4a2c06", "stroke-width": 0.8 }, g);
        var kr = ph * 0.66;
        var kx = side < 0 ? px + kr * 0.55 : px + len - kr * 0.55;
        E("ellipse", { cx: f(kx), cy: f(yp), rx: f(kr * 0.9), ry: f(kr), fill: "url(#ewBrass)", stroke: "#4a2c06", "stroke-width": 0.9 }, g);
        E("circle", { cx: f(kx - kr * 0.25), cy: f(yp - kr * 0.32), r: f(kr * 0.28), fill: "#fff", opacity: 0.75 }, g);
      });
    });

    // ---- pointer on the right: snug flush against the right gold rim ----
    var tip = x1 + 1.5;
    var px0 = Wv - 1;
    var ch = centre ? centre.h : R * 0.31;
    var phh = Math.min(ch * 0.66, wide ? 76 : 60);
    var shoulder = tip + (px0 - tip) * 0.42;
    var d = "M" + f(tip) + " " + f(cy) + " L" + f(shoulder) + " " + f(cy - phh / 2) + " L" + f(px0) + " " + f(cy - phh / 2) + " L" + f(px0) + " " + f(cy + phh / 2) + " L" + f(shoulder) + " " + f(cy + phh / 2) + " Z";
    var pg = E("g", { "class": "ewPointer" }, svg);
    var flexing = performance.now() - W.flapT < 130;
    if (flexing) pg.setAttribute("class", "ewPointer ewFlap");
    E("path", { d: d, fill: "#000", transform: "translate(2.5 3.5)", opacity: 0.55 }, pg);
    E("path", { d: d, fill: "url(#ewBrass)", stroke: "#4a2c06", "stroke-width": 2.2, "stroke-linejoin": "round" }, pg);
    var inset = 5;
    var d2 = "M" + f(tip + inset * 1.6) + " " + f(cy) + " L" + f(shoulder) + " " + f(cy - phh / 2 + inset) + " L" + f(px0 - inset) + " " + f(cy - phh / 2 + inset) + " L" + f(px0 - inset) + " " + f(cy + phh / 2 - inset) + " L" + f(shoulder) + " " + f(cy + phh / 2 - inset) + " Z";
    E("path", { d: d2, fill: "url(#ewRedH)", stroke: "#ffd98a", "stroke-width": 1.1, "stroke-linejoin": "round" }, pg);
    E("circle", { cx: f(px0 - (px0 - shoulder) * 0.45), cy: f(cy), r: f(phh * 0.12), fill: "url(#ewBrass)", stroke: "#4a2c06", "stroke-width": 1 }, pg);

    // ---- ghosted downward pull cue: chevrons along the right INNER edge of the drum face (clear of the brass pegs) ----
    if (W.mode === "ready" || W.mode === "drag") {
      var cue = E("g", { "class": "ewPullCue" + (W.mode === "drag" ? " grabbed" : "") }, svg);
      var cw2 = wide ? 26 : 20;
      var chx = fx1 - cw2 * 0.75 - 4;
      var viewHalf = (bot - top) / 2;
      var chy = cy + viewHalf * 0.30;
      E("rect", { x: f(chx - cw2 * 0.8), y: f(chy - 12), width: f(cw2 * 1.6), height: f(viewHalf * 0.40), rx: 10, fill: "rgba(255,240,170,.10)", stroke: "#ffe58a", "stroke-width": 2.4, opacity: 0.7, filter: "url(#ewGlow)" }, cue);
      for (var c3 = 0; c3 < 3; c3++) {
        var yy = chy + c3 * (wide ? 18 : 15), w = cw2 * 0.55;
        var dd = "M" + f(chx - w) + " " + f(yy) + " L" + f(chx) + " " + f(yy + w * 0.9) + " L" + f(chx + w) + " " + f(yy);
        E("path", { d: dd, fill: "none", stroke: "#3a2206", "stroke-width": 7, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.45 - c3 * 0.1 }, cue);
        E("path", { d: dd, fill: "none", stroke: "#fff6c0", "stroke-width": 4.2, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.85 - c3 * 0.22 }, cue);
      }
    }
    svg.setAttribute("data-geom", JSON.stringify({ Wv: Wv, Hv: Hv, x0: x0, x1: x1, fx0: fx0, fx1: fx1, R: R, centre: centre ? centre.i : -1, tip: tip }));
  }

  var dims = { Wv: 400, Hv: 600, wide: false };
  function measure() {
    var r = ladder.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    dims.wide = r.width > 480;
    dims.Wv = dims.wide ? 640 : 400;
    dims.Hv = Math.round(dims.Wv * r.height / Math.max(1, r.width));
  }
  function paint(extra) { build(dims.Wv, dims.Hv, dims.wide, W.phi + (extra || 0)); }
  function relayout() { measure(); paint(0); }
  window.__edgeRelayout = relayout;

  // ---------------- audio (respects Sound on/off + Volume) ----------------
  var AC = null;
  function settings() { try { return window.OntGraftUI.wallet.loadSettings(); } catch (e) { return { sound: true, volume: 0.7 }; } }
  function ac() {
    var s = settings(); if (!s.sound || !(s.volume > 0)) return null;
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); return AC; } catch (e) { return null; }
  }
  function tn(freq, dur, type, vol, when, slide) {
    var a = ac(); if (!a) return; var v = settings().volume;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (when || 0);
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * v), t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function nz(dur, freq, vol) {
    var a = ac(); if (!a) return; var v = settings().volume;
    var len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = 1.2;
    g.gain.value = vol * v; src.connect(bp); bp.connect(g); g.connect(a.destination); src.start();
  }
  function ratchet() {
    tn(120, 0.16, "sine", 0.5, 0, 45); nz(0.05, 2600, 0.35);
    for (var i = 0; i < 4; i++) tn(1500 - i * 120, 0.025, "square", 0.09, 0.02 + i * 0.035);
    tn(210, 0.08, "triangle", 0.3, 0.16, 90);
  }
  function tick(strength) { tn(2300, 0.028, "square", 0.05 + 0.08 * strength, 0, 1700); nz(0.018, 4200, 0.12 + 0.1 * strength); }
  function bell(when, freq, vol) {
    var a = ac(); if (!a) return; var v = settings().volume, t = a.currentTime + when;
    [[1, 1], [2.76, 0.45], [5.4, 0.22], [8.93, 0.1]].forEach(function (p) {
      var o = a.createOscillator(), g = a.createGain();
      o.type = "sine"; o.frequency.value = freq * p[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * p[1] * v), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55 / Math.sqrt(p[0]));
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.7);
    });
    nz(0.012, 6000, 0.08);
  }
  function bells(n) { for (var i = 0; i < n; i++) bell(i * 0.13, i % 2 ? 1760 : 2093, 0.22); W.bells += n; }
  function siren(cycles, dur, lo, hi, vol) {
    var a = ac(); if (!a) return; var v = settings().volume, t = a.currentTime;
    var o = a.createOscillator(), g = a.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(lo, t);
    for (var i = 0; i < cycles; i++) {
      o.frequency.exponentialRampToValueAtTime(hi, t + dur * (i + 0.5) / cycles);
      o.frequency.exponentialRampToValueAtTime(lo, t + dur * (i + 1) / cycles);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * v), t + 0.05);
    g.gain.setValueAtTime(Math.max(0.0002, vol * v), t + dur - 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
    W.sirens++;
  }
  // studio crowd cheer / roar: swelling filtered noise + a bed of detuned voice-like harmonics
  function crowd(big) {
    var a = ac(); W.crowd++;
    if (!a) return; var v = settings().volume, t = a.currentTime;
    var dur = big ? 3.6 : 2.2, len = Math.floor(a.sampleRate * dur);
    var buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 + w * 0.25; }
    var src = a.createBufferSource(); src.buffer = buf;
    var bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(500, t); bp.frequency.linearRampToValueAtTime(big ? 1500 : 1100, t + dur * 0.35); bp.frequency.linearRampToValueAtTime(600, t + dur);
    var g = a.createGain(), peak = (big ? 0.42 : 0.26) * v;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur * (big ? 0.3 : 0.25));
    g.gain.setValueAtTime(peak, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(a.destination); src.start(t); src.stop(t + dur);
    [196, 247, 294, 392].forEach(function (fr, j) {
      var o = a.createOscillator(), og = a.createGain(), lp = a.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.value = fr * (1 + (j % 2 ? 0.006 : -0.006));
      lp.type = "lowpass"; lp.frequency.value = 900;
      var pv = (big ? 0.05 : 0.03) * v;
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(pv, t + dur * 0.35); og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); lp.connect(og); og.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
    });
    if (big) { // whistles
      for (var k = 0; k < 3; k++) tn(2100 + k * 180, 0.35, "sine", 0.05, 0.4 + k * 0.5, 2600 + k * 150);
    }
  }
  function lockSound() { tn(90, 0.22, "sine", 0.55, 0, 36); nz(0.06, 500, 0.3); tn(1800, 0.05, "triangle", 0.12, 0.02); }

  // ---------------- haptics ----------------
  function hapticsOn() { try { return localStorage.getItem("ont_graft_haptics_v1") !== "off"; } catch (e) { return true; } }
  function iosTaptic() { var lab = document.getElementById("bfHapticLabel"); if (lab) { try { lab.click(); } catch (e) {} } }
  function haptic(strong) {
    if (!hapticsOn()) return;
    try { if (typeof navigator.vibrate === "function") navigator.vibrate(strong ? [22, 24, 14] : 12); } catch (e) {}
    iosTaptic();
    W.knocks++;
  }
  // light Taptic switch tick + Android vibrate(10) on every peg crossing (throttled >= 45 ms)
  function hapticTick() {
    var now = performance.now();
    if (now - W.lastHaptic < 45) return;
    W.lastHaptic = now;
    if (!hapticsOn()) return;
    try { if (typeof navigator.vibrate === "function") navigator.vibrate(10); } catch (e) {}
    iosTaptic();
    W.ticks++;
  }
  function pegCheck(strength) {
    var peg = pegAt(W.phi);
    if (peg !== W.lastPeg) {
      if (W.lastPeg !== -1) {
        var n = Math.min(4, Math.abs(peg - W.lastPeg));
        W.pegs += n; W.flaps++; W.flapT = performance.now();
        tick(strength); hapticTick();
      }
      W.lastPeg = peg;
    }
  }

  // ---------------- motion ----------------
  function easeOutQuint(u) { return 1 - Math.pow(1 - u, 5); }
  function frame(now) {
    W.raf = 0;
    var extra = 0;
    if (W.mode === "ready") {
      var t = (now - W.nudgeT0) / 1000;
      extra = Math.sin(t * 2.4) * 0.035 * Math.min(1, t / 0.6); // gentle inviting rock/nudge
    } else if (W.mode === "spin") {
      var u = Math.min(1, (now - W.spinT0) / W.spinDur);
      var prev = W.phi;
      W.phi = W.spinFrom + (W.spinTo - W.spinFrom) * easeOutQuint(u);
      var dt = Math.max(0.001, (now - W.last) / 1000);
      W.speed = (W.phi - prev) / dt;
      pegCheck(Math.min(1, W.speed / 12));
      if (u >= 1) finish();
    }
    W.last = now;
    paint(extra);
    if (W.mode === "ready" || W.mode === "spin") W.raf = requestAnimationFrame(frame);
  }
  function run() { if (!W.raf) { W.last = performance.now(); W.raf = requestAnimationFrame(frame); } }

  function finish() {
    W.phi = W.spinTo; W.speed = 0; W.mode = "landed";
    var idx = indexAt(W.phi);
    W.landed = idx;
    panel.classList.remove("bwSpinning"); panel.classList.add("bwLocked");
    lockSound(); haptic(true);
    var kind = TIERS[idx].kind;
    var big = kind === "jackpot" || kind === "lottery" || kind === "mega";
    bells(kind === "jackpot" || kind === "lottery" ? 22 : big ? 12 : 6);
    if (big) { siren(kind === "mega" ? 3 : 5, kind === "mega" ? 1.6 : 2.8, 420, 1250, 0.16); crowd(true); }
    else crowd(false);
    panel.classList.add("bwWinFlash");
    var hint = document.getElementById("lottoHint"); if (hint) hint.textContent = "LOCKED IN · " + PANELS[idx].t;
    paint(0);
    var btn = document.getElementById("skillStopBtn");
    setTimeout(function () { if (btn && inSkill() && W.mode === "landed") btn.click(); }, 900);
  }

  function setButton(top, sub) {
    var b = document.getElementById("skillStopBtn"); if (!b) return;
    b.classList.add("bwPullBtn", "edgeFallback");
    var t = b.querySelector(".buzzerTop"), s = b.querySelector(".buzzerSub");
    if (t) t.innerHTML = top; if (s) s.textContent = sub;
    b.hidden = false;
  }
  function firstHint() {
    var seen = false; try { seen = localStorage.getItem(HINT_KEY) === "1"; } catch (e) {}
    if (seen) return;
    try { localStorage.setItem(HINT_KEY, "1"); } catch (e) {}
    panel.classList.add("bwFirstHint");
    var h = document.createElement("div"); h.className = "ewFirstHint"; h.id = "ewFirstHint";
    h.textContent = "\u2B07 SWIPE DOWN ON THE WHEEL TO SPIN";
    panel.appendChild(h);
    setTimeout(function () { panel.classList.remove("bwFirstHint"); if (h.parentNode) h.remove(); }, 2000);
  }

  function ready() {
    expandTiers();
    var arm = document.getElementById("bwArm"); if (arm) arm.remove();
    W.mode = "ready"; W.landed = -1; W.lastPeg = -1; W.nudgeT0 = performance.now();
    panel.classList.remove("bwLocked", "bwSpinning", "bwWinFlash", "revealed");
    panel.classList.add("bwReady");
    var reason = document.getElementById("lottoTitle"); if (reason) reason.textContent = "PULL THE BIG WHEEL DOWN";
    var hint = document.getElementById("lottoHint"); if (hint) hint.textContent = "\u2B07 PULL WHEEL DOWN TO SPIN";
    setButton("\u2B07 PULL TO SPIN", "OR SWIPE WHEEL DOWN");
    measure();
    firstHint();
    run();
  }

  function launch(power) {
    if (W.mode !== "ready" && W.mode !== "drag") return false;
    if (!inSkill()) return false;
    power = Math.max(0, Math.min(1, power == null ? 0.6 : power));
    var revs = 4 + power * 2;                       // 4..6 full turns
    var dur = 7000 + power * 1500;                  // 7.0 .. 8.5 s
    if (W.fast) dur = 900;
    var idx;
    if (W.forceWin != null) { idx = mod(W.forceWin, N); W.forceWin = null; }
    else {
      // OLL-424: weighted 20-panel pick from the Owner ratio preset (Classic: LIFE'S A LOTTERY 0.3%, VIP 0.6%).
      var preset = "classic";
      try { preset = window.OntGraftUI.wallet.loadOwner().ratioPreset || "classic"; } catch (eP) {}
      var C = window.OntGraftCore;
      idx = C && C.pickBigWheelPanel ? C.pickBigWheelPanel(preset, Math.random) : Math.floor(Math.random() * N);
    }
    // land dead centre: phi == (idx - LOT) * STEP (mod 2pi)
    var base = (idx - LOT) * STEP;
    var target = W.phi + revs * 2 * Math.PI;
    var delta = mod(base - target, 2 * Math.PI);
    target += delta;
    W.spinFrom = W.phi; W.spinTo = target; W.spinDur = dur; W.spinT0 = performance.now();
    W.mode = "spin"; W.launches++; W.lastPeg = pegAt(W.phi); W.landed = idx;
    W.plan = { idx: idx, revs: revs, dur: dur, power: power };
    panel.classList.remove("bwReady", "bwFirstHint", "bwGrabbed"); panel.classList.add("bwSpinning", "bwRecoil");
    setTimeout(function () { panel.classList.remove("bwRecoil"); }, 320);
    var hint = document.getElementById("lottoHint"); if (hint) hint.textContent = "Round she goes\u2026";
    ratchet(); haptic(true); crowd(false);
    run();
    return true;
  }

  function interceptStop() {
    if (!W.built && W.mode === "idle") return false;
    if (panel.hidden) return false;
    if (W.mode === "landed") return false;
    if (W.mode === "ready") launch(0.6);
    return true;
  }
  function landedIndex() { return W.mode === "landed" ? indexAt(W.phi) : null; }
  function driving() { return !panel.hidden && W.mode !== "idle"; }

  // SPIN AGAIN! : called by app.js after the award; resets the drum for another pull
  function again() {
    W.mode = "ready"; W.landed = -1; W.lastPeg = -1; W.nudgeT0 = performance.now();
    panel.classList.remove("bwLocked", "bwSpinning", "bwWinFlash", "revealed", "celebrating");
    panel.classList.add("bwReady");
    var hint = document.getElementById("lottoHint"); if (hint) hint.textContent = "SPIN AGAIN! \u2B07 PULL WHEEL DOWN";
    setButton("\u2B07 PULL TO SPIN", "SPIN AGAIN!");
    run();
  }

  // ---------------- drag / swipe straight DOWN ----------------
  var drag = null;
  function pxPerRad() {
    var r = ladder.getBoundingClientRect();
    var g = W.geom; if (!g) return 200;
    return Math.max(40, g.R * (r.height / g.Hv));
  }
  function onDown(e) {
    if (W.mode !== "ready") return;
    if (e.target.closest && e.target.closest("button, .stageCollect")) return;
    drag = { y: e.clientY, x: e.clientX, base: W.phi, down: 0, moved: 0, samples: [{ p: W.phi, t: performance.now() }], id: e.pointerId };
    W.mode = "drag"; W.lastPeg = pegAt(W.phi);
    panel.classList.remove("bwReady", "bwFirstHint"); panel.classList.add("bwGrabbed");
    try { (e.currentTarget || ladder).setPointerCapture(e.pointerId); } catch (x) {}
    paint(0);
    e.preventDefault();
  }
  function onMove(e) {
    if (!drag || W.mode !== "drag") return;
    var dy = e.clientY - drag.y;                  // straight down = positive
    W.phi = drag.base + dy / pxPerRad();
    drag.down = dy; drag.moved = Math.max(drag.moved, Math.abs(dy));
    drag.samples.push({ p: W.phi, t: performance.now() }); if (drag.samples.length > 6) drag.samples.shift();
    pegCheck(0.8);
    paint(0); e.preventDefault();
  }
  function onUp() {
    if (!drag) return;
    var d = drag; drag = null;
    panel.classList.remove("bwGrabbed");
    if (W.mode !== "drag") return;
    W.mode = "ready";
    var v = 0;
    if (d.samples.length > 1) { var s0 = d.samples[0], s1 = d.samples[d.samples.length - 1]; v = (s1.p - s0.p) / Math.max(0.016, (s1.t - s0.t) / 1000); }
    if (d.moved < 6) { launch(0.55); return; }   // simple tap
    if (d.down > 24 || v > 1.2) {                  // downward pull or fast flick down
      var power = Math.min(1, Math.max(0, v) / 14 + Math.max(0, d.down) / 420);
      launch(power); return;
    }
    panel.classList.add("bwReady"); W.nudgeT0 = performance.now(); run();
  }
  ladder.style.touchAction = "none";
  ladder.addEventListener("pointerdown", onDown);
  ladder.addEventListener("pointermove", onMove);
  ladder.addEventListener("pointerup", onUp);
  ladder.addEventListener("pointercancel", onUp);
  // side edges of the stage beside the drum also accept the downward swipe
  panel.addEventListener("pointerdown", function (e) {
    if (e.target === ladder || ladder.contains(e.target)) return;
    if (W.mode !== "ready") return;
    var lr = ladder.getBoundingClientRect();
    if (e.clientY < lr.top || e.clientY > lr.bottom) return;
    if (e.target.closest && e.target.closest("button, .stageCollect, .overlay")) return;
    onDown(e);
  });
  panel.addEventListener("pointermove", onMove);
  panel.addEventListener("pointerup", onUp);
  panel.addEventListener("pointercancel", onUp);

  function ensurePerimeter() {
    if (document.getElementById("bwPerimeter")) return;
    var per = document.createElement("div"); per.id = "bwPerimeter"; per.className = "bwPerimeter"; per.setAttribute("aria-hidden", "true");
    var n = 0;
    function bulb(x, y) { var i = document.createElement("i"); i.style.left = x + "%"; i.style.top = y + "%"; i.style.setProperty("--i", n++); per.appendChild(i); }
    for (var x = 2; x <= 98; x += 6) { bulb(x, 1.2); }
    for (var y = 7; y <= 95; y += 6) { bulb(98.8, y); }
    for (var x2 = 98; x2 >= 2; x2 -= 6) { bulb(x2, 98.8); }
    for (var y2 = 95; y2 >= 7; y2 -= 6) { bulb(1.2, y2); }
    panel.appendChild(per);
  }
  ensurePerimeter();

  // Level 2 cheeky alarm + siren on RUMBLED! / SITE FOREMAN! / caught fines
  (function level2Alarms() {
    var msg = document.getElementById("message"); if (!msg) return;
    var last = "";
    new MutationObserver(function () {
      var t = msg.textContent || "";
      if (t === last) return; last = t;
      if (panel.hidden && /RUMBLED!|FOREMAN!|PAY FINE|PAID FINE/.test(t) && !/SHIELD|saved|DODGED/i.test(t)) { siren(2, 0.9, 500, 1100, 0.14); bells(3); W.l2Alarms = (W.l2Alarms || 0) + 1; }
    }).observe(msg, { childList: true, characterData: true, subtree: true });
  })();

  var wasHidden = panel.hidden;
  new MutationObserver(function () {
    var h = panel.hidden;
    if (wasHidden && !h) { panel.classList.remove("gbSlideIn"); void panel.offsetWidth; panel.classList.add("gbSlideIn"); setTimeout(relayout, 30); }
    if (!wasHidden && h) { W.mode = "idle"; panel.classList.remove("bwLocked", "bwReady", "bwSpinning", "bwWinFlash"); }
    wasHidden = h;
  }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  if (window.ResizeObserver) new ResizeObserver(function () { if (!panel.hidden) relayout(); }).observe(ladder);
  window.addEventListener("resize", function () { if (!panel.hidden) relayout(); });

  W.built = true;
  window.OntGraftBigWheel = {
    start: ready, driving: driving, interceptStop: interceptStop, landedIndex: landedIndex, again: again,
    indexUnderPointer: function () { return indexAt(W.phi); },
    launch: function (p) { return launch(p == null ? 0.6 : p); },
    forceWin: function (i) { W.forceWin = i; },
    fastTest: function (on) { W.fast = on !== false; },
    windows: PANELS.map(function (w) { return w.t; }),
    tiers: TIERS,
    passOn: passOn,
    state: function () { return { mode: W.mode, phi: W.phi, under: indexAt(W.phi), landed: W.landed, n: N, pegs: W.pegs, flaps: W.flaps, knocks: W.knocks, ticks: W.ticks, launches: W.launches, plan: W.plan || null, crowd: W.crowd, bells: W.bells, sirens: W.sirens }; }
  };
})();
