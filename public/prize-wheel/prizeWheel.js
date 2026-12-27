/* PICK A PRIZE WHEEL · shared Arcades on Acid winner finale (local build, credit: JS47)
 * Launch: /prize-wheel/?from=bingo&winner=Name&players=5[&return=/path][&embed=1]
 * Free fun Acid Tokens + Club Pass unlocks only · £0 cash value · zero cash-out.
 */
(function () {
  "use strict";
  var E = window.PrizeWheelEconomy;
  var $ = function (id) { return document.getElementById(id); };
  var Q = new URLSearchParams(location.search);
  var CFG_KEY = "aoa_prize_wheel_owner_v1";
  var GIFT_KEY = "aoa_prize_wheel_gifts_v1";
  var DEV_KEY = "aoa_prize_wheel_device_v1";
  var WALLET_KEY = "aoa_wallet_mock_v1";
  var OWNER_PIN = "4444";
  var NS = "http://www.w3.org/2000/svg";

  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString("en-GB"); }
  function clean(s, n) { return String(s == null ? "" : s).replace(/[<>"'&\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, n || 18); }

  var FROM = clean(Q.get("from"), 24).toLowerCase();
  var WINNER = clean(Q.get("winner"), 18);
  var PLAYERS = Math.max(1, Math.min(200, Math.floor(Number(Q.get("players")) || 1)));
  var EMBED = Q.get("embed") === "1";
  var DEMO = Q.get("demo") || "";
  if (EMBED) document.body.classList.add("pwEmbed");

  var FROM_NAMES = { bingo: "SEASIDE BINGO", quiz: "PUB QUIZ", poker: "PER'POKER FACE", pontoon: "ACID PONTOON", roulette: "ACID ROULETTE", "perp-boy": "PERP BOY", perpboy: "PERP BOY", "ont-graft": "ON'T GRAFT", hub: "ARCADES ON ACID" };

  // ---------------- owner config (private) ----------------
  function loadCfg() { return E.normaliseConfig(lsGet(CFG_KEY, {})); }
  function saveCfg(c) { lsSet(CFG_KEY, E.normaliseConfig(c)); }

  // ---------------- shared Acid Wallet ----------------
  // Games + Hub profile share aoa_wallet_mock_v1 (chips) + aoa_wallet_sync cookie.
  // When the Owner Acid Wallet (aoa_acid_wallet_v1) is showing, that balance is the live one.
  function ownerWalletOn() { try { return !!(window.AcidWallet && window.AcidWallet.isOwner()); } catch (e) { return false; } }
  function cookieRead() { try { var m = document.cookie.match(/(?:^|; )aoa_wallet_sync=([^;]*)/); return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch (e) { return null; } }
  function cookieWrite(S) {
    try {
      var c = JSON.parse(JSON.stringify(S)); delete c.hist;
      var txt = encodeURIComponent(JSON.stringify(c));
      if (txt.length > 3800) { c.gifts = (c.gifts || []).slice(-6); txt = encodeURIComponent(JSON.stringify(c)); }
      document.cookie = "aoa_wallet_sync=" + txt + "; path=/; max-age=31536000; SameSite=Lax";
    } catch (e) {}
  }
  function loadMock() {
    var local = lsGet(WALLET_KEY, null), ck = cookieRead(), S;
    if (ck && (!local || (ck.bandit && (ck.bandit.rev || 0) > ((local.bandit && local.bandit.rev) || 0)))) {
      S = Object.assign({}, local || {}, ck);
      if (local && local.hist && !ck.hist) S.hist = local.hist;
    } else S = Object.assign({}, local || {});
    if (typeof S.chips !== "number" || !isFinite(S.chips)) S.chips = 5000;
    return S;
  }
  function saveMock(S) {
    S.bandit = S.bandit || {};
    S.bandit.rev = (S.bandit.rev || 0) + 1;
    S.bandit.savedAt = Date.now();
    lsSet(WALLET_KEY, S);
    cookieWrite(S);
  }
  var Wallet = {
    balance: function () {
      if (ownerWalletOn()) return Math.max(0, Math.round(window.AcidWallet.getBalance() || 0));
      return Math.max(0, Math.round(loadMock().chips || 0));
    },
    addTokens: function (n, label) {
      n = Math.round(Number(n) || 0);
      if (ownerWalletOn()) {
        var after = window.AcidWallet.addTokens(n);
        try { var S0 = loadMock(); S0.chips = after; saveMock(S0); } catch (e) {}
        return after;
      }
      var S = loadMock();
      S.chips = Math.max(0, Math.round((S.chips || 0) + n));
      if (label) { S.hist = Array.isArray(S.hist) ? S.hist : []; S.hist.unshift({ ic: "🎡", t: label, d: "Just now", amt: (n >= 0 ? "+" : "−") + fmt(Math.abs(n)), k: "c" }); S.hist = S.hist.slice(0, 14); }
      saveMock(S);
      try { if (window.AcidWallet && !window.AcidWallet.isOwner()) { /* guest mirror in Owner Acid Wallet record */ var raw = lsGet(window.AcidWallet.KEY, null); if (raw && raw.guest) { raw.guest.balance = S.chips; lsSet(window.AcidWallet.KEY, raw); } } } catch (e2) {}
      return S.chips;
    },
    holdsPass: function () {
      var S = loadMock();
      if (S.allGamesPass && typeof S.allGamesPass === "object") return true;
      if (Array.isArray(S.prizeWheelPasses) && S.prizeWheelPasses.length) return true;
      if (ownerWalletOn()) return true; // owner wallet shows the unlocked VIP Full Club Pass
      return false;
    },
    addPass: function (tier, name, source) {
      var S = loadMock();
      S.prizeWheelPasses = Array.isArray(S.prizeWheelPasses) ? S.prizeWheelPasses : [];
      S.prizeWheelPasses.push({ tier: tier, name: name, source: source || "prize-wheel", at: Date.now(), funOnly: true, cashOut: false });
      S.hist = Array.isArray(S.hist) ? S.hist : [];
      S.hist.unshift({ ic: "🎟️", t: name + " · Prize Wheel", d: "Just now", amt: "PASS", k: "c" });
      S.hist = S.hist.slice(0, 14);
      saveMock(S);
    },
    addSpins: function (n) {
      if (!n) return;
      var S = loadMock();
      S.banditBankedSpins = Math.max(0, Math.floor(Number(S.banditBankedSpins) || 0)) + n;
      saveMock(S);
    }
  };
  function paintWallet() { $("pwBal").textContent = fmt(Wallet.balance()); }
  window.addEventListener("storage", paintWallet);
  window.addEventListener("acid-wallet-change", paintWallet);

  // ---------------- audio + haptics ----------------
  var AC = null;
  function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); return AC; } catch (e) { return null; } }
  function tone(freq, dur, type, vol, delay, endFreq) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, freq, vol) {
    var a = audio(); if (!a) return;
    var len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = 1.4; g.gain.value = vol || 0.25;
    src.connect(bp); bp.connect(g); g.connect(a.destination); src.start();
  }
  function tickSound(strength) { noise(0.035, 2600, 0.18 + 0.2 * (strength || 0)); tone(1800, 0.03, "square", 0.05); }
  function clunk() { tone(95, 0.22, "sine", 0.5, 0, 40); noise(0.07, 480, 0.35); tone(1700, 0.05, "triangle", 0.1, 0.02); }
  function fanfare() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.28, "triangle", 0.22, i * 0.11); }); noise(0.3, 5000, 0.12); }
  function iosTaptic() { var lab = $("pwHapticLabel"); if (lab) { try { lab.click(); } catch (e) {} } }
  // Haptic layer (Gavin, 26 Dec 2026): the knock turns down / mutes once the volume is at or below halfway.
  // Follows the Hub 🔊 volume pill (aoa_hub_sound_v1) and the player "Phone knock" switch (aoa_hub_haptics_v1). JS47.
  var PW_HAPTIC_KEY = "aoa_hub_haptics_v1";
  function pwHapticsOn() { try { return localStorage.getItem(PW_HAPTIC_KEY) !== "off"; } catch (e) { return true; } }
  function hapticAllowed() {
    try {
      if (!pwHapticsOn()) return false;
      var s = JSON.parse(localStorage.getItem("aoa_hub_sound_v1") || "{}") || {};
      if (s.muted === true) return false;
      var v = typeof s.volume === "number" && isFinite(s.volume) ? s.volume : 0.75;
      return v > 0.5;
    } catch (e) { return false; }
  }
  var lastHap = -1e9, hapCount = 0;
  function haptic(strong) {
    if (!hapticAllowed()) return;
    try { if (typeof navigator.vibrate === "function") navigator.vibrate(strong ? [24, 26, 16] : 12); } catch (e) {}
    iosTaptic(); hapCount++;
  }
  function hapticTick() {
    var now = performance.now(); if (now - lastHap < 45) return; lastHap = now;
    if (!hapticAllowed()) return;
    try { if (typeof navigator.vibrate === "function") navigator.vibrate(10); } catch (e) {}
    iosTaptic(); hapCount++;
  }

  // ---------------- views ----------------
  var views = ["viewPicker", "viewDrum", "viewSpin", "viewResult", "viewClaim"];
  function show(id) { views.forEach(function (v) { $(v).hidden = v !== id; }); }
  var state = { wheel: null, spinning: false, extraUsed: false, lastResult: null, timer: null, picked: false };

  // ---------------- picker + 8s countdown ----------------
  var pickStart = 0, pickRaf = 0;
  function startPicker() {
    show("viewPicker");
    state.picked = false;
    var cfg = loadCfg();
    var secs = cfg.pickSeconds;
    $("pwFrom").textContent = "🏆 WINNER BONUS" + (FROM && FROM_NAMES[FROM] ? " · " + FROM_NAMES[FROM] : "");
    $("pwWinner").textContent = WINNER ? WINNER + " — choose your wheel!" : "";
    var autoName = cfg.autoPick === "spin" ? "SPIN WHEEL" : "3D BIG DRUM";
    pickStart = performance.now();
    cancelAnimationFrame(pickRaf);
    function frame() {
      if (state.picked) return;
      var left = Math.max(0, secs - (performance.now() - pickStart) / 1000);
      var frac = left / secs;
      $("pwRingFg").style.strokeDashoffset = String(119.4 * (1 - frac));
      $("pwTimerNum").textContent = String(Math.ceil(left));
      $("pwTimerTxt").textContent = "Auto-picks " + autoName + " in " + Math.ceil(left) + "s";
      if (left <= 0) { choose(cfg.autoPick, true); return; }
      pickRaf = requestAnimationFrame(frame);
    }
    if (DEMO === "picker") { $("pwTimerNum").textContent = String(secs); return; }
    frame();
  }
  function choose(which, auto) {
    if (state.picked) return;
    state.picked = true;
    cancelAnimationFrame(pickRaf);
    state.wheel = which === "spin" ? "spin" : "drum";
    audio(); haptic(false);
    tone(660, 0.12, "triangle", 0.2);
    if (state.wheel === "drum") { show("viewDrum"); buildDrum(); drumReady(auto); }
    else { show("viewSpin"); spinReady(auto); }
  }
  $("pickDrum").onclick = function () { choose("drum"); };
  $("pickSpin").onclick = function () { choose("spin"); };

  // ---------------- outcome roll ----------------
  function rollOutcome(forceIndex) {
    var cfg = loadCfg();
    var res = E.resolveSpin({
      playerCount: PLAYERS,
      wallet: { balance: Wallet.balance(), holdsPass: Wallet.holdsPass() },
      config: cfg,
      forceIndex: forceIndex
    });
    cfg.hopper = res.hopper; // private decrement
    saveCfg(cfg);
    return res;
  }

  // ================= 3D BIG DRUM =================
  var D = { built: false, phi: 0, mode: "idle", raf: 0, lastPeg: -1, spinFrom: 0, spinTo: 0, t0: 0, dur: 0, result: null, nudge0: 0, geom: null };
  var N = 20, STEP = 2 * Math.PI / N, LOT = 10;
  var SHOW = window.AoaDrumShow || null; // 18-tile show drum layer (JS47)
  if (SHOW) { N = SHOW.N; STEP = SHOW.STEP; LOT = 0; }
  var COL = {
    tokens: ["#ffd98a", "#f39a12", "#9c4c00"], blue: ["#8cbcff", "#1f55d6", "#091c70"], teal: ["#8ff6ee", "#0f9e9a", "#034245"],
    green: ["#a6f7a4", "#1f9a3c", "#054a1a"], mystery: ["#ffa6e4", "#c4208f", "#58083f"], purple: ["#d0adff", "#6a2cc4", "#280a60"],
    jackpot: ["#ff9a90", "#d4162a", "#5e0410"], lottery: ["#3c3c48", "#0d0d14", "#000000"], again: ["#ffd0a0", "#f06a12", "#7a2a02"],
    day: ["#b8ffd0", "#149a52", "#04401e"], weekend: ["#d8c0ff", "#5a2cc0", "#220a5a"], vip: ["#ffb0a0", "#a0102a", "#3e0410"], gold: ["#fff3b0", "#d9a21b", "#6e4408"]
  };
  var PANEL_COL = ["green", "blue", "teal", "tokens", "day", "mystery", "blue", "tokens", "teal", "purple", "lottery", "jackpot", "weekend", "teal", "green", "gold", "vip", "again", "tokens", "jackpot"];
  function mod(a, n) { return ((a % n) + n) % n; }
  function drumIndexAt(phi) { if (SHOW) return SHOW.centreSlot(phi); return mod(LOT + Math.round(phi / STEP), N); }
  function pegAt(phi) { return Math.floor(phi / STEP + 0.5); }
  function E_(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }

  function buildDrum() {
    if (D.built) return;
    var svg = $("drumSvg");
    svg.innerHTML = "";
    var defs = E_("defs", {}, svg);
    var brass = E_("linearGradient", { id: "pwBrass", x1: "0", x2: "1" }, defs);
    [["0", "#5a3a0a"], ["0.18", "#f6d77a"], ["0.32", "#fff4c4"], ["0.6", "#b8862b"], ["1", "#4a2e06"]].forEach(function (s) { E_("stop", { offset: s[0], "stop-color": s[1] }, brass); });
    var shade = E_("linearGradient", { id: "pwShade", x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
    [["0", "#000", "0.85"], ["0.22", "#000", "0"], ["0.78", "#000", "0"], ["1", "#000", "0.85"]].forEach(function (s) { E_("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] }, shade); });
    var gloss = E_("linearGradient", { id: "pwGloss", x1: "0", x2: "1" }, defs);
    [["0", "#fff", "0"], ["0.25", "#fff", "0.28"], ["0.4", "#fff", "0"], ["1", "#fff", "0"]].forEach(function (s) { E_("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] }, gloss); });
    PANEL_COL.forEach(function (c, i) {
      var g = E_("linearGradient", { id: "pwP" + i, x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
      E_("stop", { offset: "0", "stop-color": COL[c][0] }, g);
      E_("stop", { offset: "0.5", "stop-color": COL[c][1] }, g);
      E_("stop", { offset: "1", "stop-color": COL[c][2] }, g);
    });
    var clip = E_("clipPath", { id: "pwDrumClip" }, defs);
    E_("rect", { x: 58, y: 40, width: 244, height: 392, rx: 10 }, clip);

    // cabinet
    E_("rect", { x: 30, y: 14, width: 300, height: 444, rx: 26, fill: "url(#pwBrass)", stroke: "#2a1804", "stroke-width": 4 }, svg);
    E_("rect", { x: 50, y: 32, width: 260, height: 408, rx: 14, fill: "#0a0610", stroke: "#3a2406", "stroke-width": 3 }, svg);
    var face = E_("g", { "clip-path": "url(#pwDrumClip)", id: "drumFace" }, svg);
    D.panels = [];
    for (var i = 0; i < N; i++) {
      var g = E_("g", {}, face);
      var r = E_("rect", { x: 58, width: 244, fill: "url(#pwP" + i + ")", stroke: "#1a0c02", "stroke-width": 1.5 }, g);
      var t = E_("text", { x: 180, "text-anchor": "middle", "dominant-baseline": "middle", fill: PANEL_COL[i] === "lottery" ? "#ffe27a" : "#fff", stroke: "#000a", "stroke-width": 3, "paint-order": "stroke", "font-weight": "900", "font-family": "Arial Black, Arial, sans-serif" }, g);
      t.textContent = E.OUTCOMES[i] ? E.OUTCOMES[i].label : "";
      D.panels.push({ g: g, r: r, t: t });
    }
    E_("rect", { x: 58, y: 40, width: 244, height: 392, fill: "url(#pwShade)", "pointer-events": "none" }, svg);
    E_("rect", { x: 58, y: 40, width: 244, height: 392, fill: "url(#pwGloss)", "pointer-events": "none" }, svg);
    // glass reflection
    E_("path", { d: "M70 50 L120 50 L80 420 L60 420 Z", fill: "#fff", opacity: "0.07", "pointer-events": "none" }, svg);
    // pegs on both brass edges
    D.pegs = [];
    for (var p = 0; p < 14; p++) {
      var y = 52 + p * 28.5;
      D.pegs.push(E_("circle", { cx: 40, cy: y, r: 6, fill: "#ffe9a0", stroke: "#5a3a0a", "stroke-width": 1.5 }, svg));
      D.pegs.push(E_("circle", { cx: 320, cy: y, r: 6, fill: "#ffe9a0", stroke: "#5a3a0a", "stroke-width": 1.5 }, svg));
    }
    // bulbs around frame
    for (var b = 0; b < 9; b++) {
      var bx = 52 + b * 32;
      E_("circle", { cx: bx, cy: 24, r: 5, fill: b % 2 ? "#ff3fd0" : "#ffe27a", class: "pwBulb" }, svg);
      E_("circle", { cx: bx, cy: 448, r: 5, fill: b % 2 ? "#3fffe0" : "#ffe27a" }, svg);
    }
    // pointer on right, centre line
    D.ptr = E_("path", { d: "M336 236 L306 222 L306 250 Z", fill: "#ff2a4a", stroke: "#fff", "stroke-width": 2 }, svg);
    E_("path", { d: "M24 236 L54 222 L54 250 Z", fill: "#ff2a4a", stroke: "#fff", "stroke-width": 2 }, svg);
    D.chevrons = E_("g", { id: "drumChev", fill: "none", stroke: "#fff", "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: "0.75", "pointer-events": "none" }, svg);
    E_("path", { d: "M150 120 L180 146 L210 120" }, D.chevrons);
    E_("path", { d: "M150 150 L180 176 L210 150" }, D.chevrons);
    D.built = true;
    D.phi = 0;
    drawDrum();
  }

  function label0(i) { return E.OUTCOMES[i].label; }
  function drawDrum() {
    if (SHOW) { SHOW.drawDrum($("drumSvg"), D.phi, performance.now()); return; }
    // cylinder: panel i centre angle theta = phi - (i - LOT) * STEP ; y = cy + R sin(theta)
    var cy = 236, R = 430;
    for (var i = 0; i < N; i++) {
      var th = D.phi - (i - LOT) * STEP;
      th = Math.atan2(Math.sin(th), Math.cos(th));
      var P = D.panels[i];
      if (Math.cos(th) <= 0.02) { P.g.style.display = "none"; continue; }
      P.g.style.display = "";
      var y1 = cy + R * Math.sin(th - STEP / 2), y2 = cy + R * Math.sin(th + STEP / 2);
      var h = y2 - y1;
      P.r.setAttribute("y", y1.toFixed(2)); P.r.setAttribute("height", Math.max(0, h + 0.6).toFixed(2));
      var fs = Math.max(8, Math.min(34, h * 0.46));
      var shown = h < 34 && label0(i).length > 12 ? E.OUTCOMES[i].short : label0(i);
      var est = shown.length * fs * 0.62;
      if (est > 214) fs = fs * 214 / est;
      P.t.setAttribute("y", ((y1 + y2) / 2).toFixed(2));
      P.t.setAttribute("font-size", fs.toFixed(1));
      P.t.textContent = shown;
      P.g.setAttribute("opacity", (0.55 + 0.45 * Math.cos(th)).toFixed(2));
    }
  }
  function drumPegCheck(strength) {
    var peg = pegAt(D.phi);
    if (peg !== D.lastPeg) {
      if (D.lastPeg !== -1) {
        if (SHOW) { SHOW.click(strength); SHOW.knock(false); SHOW.pegPassed("drum"); }
        else { tickSound(strength); hapticTick(); D.ptr.setAttribute("transform", "translate(0 3)"); setTimeout(function () { D.ptr.removeAttribute("transform"); }, 50); }
      }
      D.lastPeg = peg;
    }
  }
  function drumReady(auto) {
    D.mode = "ready"; D.nudge0 = performance.now(); D.result = null;
    if (SHOW) SHOW.firstHint();
    $("drumHint").textContent = "⬇ PULL THE DRUM DOWN";
    $("drumPullBtn").disabled = false; $("drumPullBtn").textContent = "⬇ PULL TO SPIN";
    drumIdle();
    if (DEMO === "drum") setTimeout(function () { drumLaunch(0.7, 11); }, 250);
  }
  function drumIdle() {
    cancelAnimationFrame(D.raf);
    function f() {
      if (D.mode !== "ready") return;
      var t = (performance.now() - D.nudge0) / 1000;
      D.phi = Math.sin(t * 2.2) * 0.05;
      drawDrum();
      D.chevrons.setAttribute("opacity", (0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 4))).toFixed(2));
      D.raf = requestAnimationFrame(f);
    }
    f();
  }
  function drumLaunch(power, force) {
    if (D.mode !== "ready" && D.mode !== "drag") return;
    power = Math.max(0, Math.min(1, power == null ? 0.6 : power));
    var res = rollOutcome(force);
    D.result = res;
    var idx = SHOW && res.slot != null ? res.slot : res.index;
    var revs = 3 + power * 2;
    var dur = DEMO ? 2600 : 5200 + power * 1400;
    if (SHOW && !DEMO) dur = SHOW.spinDuration(dur + 1400); // heavier drum: longer suspenseful slowdown
    var base = (idx - LOT) * STEP;
    var target = D.phi + revs * 2 * Math.PI;
    target += mod(base - target, 2 * Math.PI);
    D.spinFrom = D.phi; D.spinTo = target; D.dur = dur; D.t0 = performance.now();
    D.mode = "spin"; D.lastPeg = pegAt(D.phi);
    D.chevrons.setAttribute("opacity", "0");
    $("drumHint").textContent = "ROUND SHE GOES…";
    $("drumPullBtn").disabled = true;
    clunk(); haptic(true);
    cancelAnimationFrame(D.raf);
    drumRun();
  }
  function drumRun() {
    function f() {
      if (D.mode !== "spin") return;
      var u = Math.min(1, (performance.now() - D.t0) / D.dur);
      var e = SHOW ? SHOW.spinEase(u) : 1 - Math.pow(1 - u, 4);
      D.phi = D.spinFrom + (D.spinTo - D.spinFrom) * e;
      drawDrum();
      drumPegCheck(1 - u);
      if (u < 1) { D.raf = requestAnimationFrame(f); return; }
      D.phi = D.spinTo; drawDrum();
      D.mode = "landed";
      clunk(); haptic(true);
      $("drumHint").textContent = "LOCKED IN · " + E.OUTCOMES[D.result.index].label;
      if (SHOW) SHOW.knock(true);
      setTimeout(function () { finishSpin(D.result); }, DEMO ? 400 : 900);
    }
    f();
  }
  $("drumPullBtn").onclick = function () { drumLaunch(0.6); };
  (function () {
    var drag = null, wrap = $("drumWrap");
    wrap.addEventListener("pointerdown", function (e) {
      if (D.mode !== "ready") return;
      drag = { y: e.clientY, base: D.phi, t: performance.now(), moved: 0 };
      D.mode = "drag"; D.lastPeg = pegAt(D.phi);
      try { wrap.setPointerCapture(e.pointerId); } catch (x) {}
    });
    wrap.addEventListener("pointermove", function (e) {
      if (!drag || D.mode !== "drag") return;
      var dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dy));
      if (SHOW) D.phi = SHOW.dragPhi(drag.base, dy, 150);
      else D.phi = drag.base + dy / 150;
      if (e.cancelable) e.preventDefault();
      drawDrum(); drumPegCheck(0.6);
    });
    function up(e) {
      if (!drag) return;
      var dy = e.clientY - drag.y, dt = Math.max(1, performance.now() - drag.t);
      var moved = drag.moved; drag = null;
      if (D.mode !== "drag") return;
      D.mode = "ready";
      var need = SHOW ? SHOW.launchThreshold() : 24;
      if (dy > need || (dy > 24 && Math.abs(dy / dt) > 0.45) || (moved < 8 && !SHOW)) drumLaunch(Math.min(1, 0.35 + Math.abs(dy / dt) * 0.6));
      else drumIdle();
    }
    wrap.addEventListener("pointerup", up);
    wrap.addEventListener("pointercancel", up);
    // Keep the page still while a finger swipes the drum (iOS/Android touch scrolling).
    ["touchstart", "touchmove"].forEach(function (type) {
      wrap.addEventListener(type, function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
    });
  })();

  // ================= SPIN WHEEL =================
  var S_ = { angle: 0, mode: "idle", raf: 0, lastPeg: -1, from: 0, to: 0, t0: 0, dur: 0, result: null, flap: 0, flapT: -1e9, size: 0 };
  var cv = $("spinCanvas"), cx2 = cv.getContext("2d");
  var WEDGE_COL = ["#1f9a3c", "#1f55d6", "#0f9e9a", "#f39a12", "#149a52", "#c4208f", "#1f55d6", "#f39a12", "#0f9e9a", "#6a2cc4", "#0d0d14", "#d4162a", "#5a2cc0", "#0f9e9a", "#1f9a3c", "#d9a21b", "#a0102a", "#f06a12", "#f39a12", "#b0103a"];
  function drawSpin() {
    if (SHOW) { SHOW.drawSpin(cv, S_.angle, S_.flap); return; }
    var W = cv.width, C = W / 2, R = C - 34;
    cx2.clearRect(0, 0, W, W);
    // outer brass ring
    var bg = cx2.createRadialGradient(C - 60, C - 60, 40, C, C, C);
    bg.addColorStop(0, "#fff4c4"); bg.addColorStop(0.5, "#d9a21b"); bg.addColorStop(1, "#5a3a0a");
    cx2.beginPath(); cx2.arc(C, C, C - 4, 0, Math.PI * 2); cx2.fillStyle = bg; cx2.fill();
    cx2.beginPath(); cx2.arc(C, C, R + 6, 0, Math.PI * 2); cx2.fillStyle = "#1a0c02"; cx2.fill();
    cx2.save();
    cx2.translate(C, C);
    cx2.rotate(S_.angle);
    for (var i = 0; i < N; i++) {
      var a0 = -Math.PI / 2 + (i - 0.5) * STEP, a1 = a0 + STEP;
      cx2.beginPath(); cx2.moveTo(0, 0); cx2.arc(0, 0, R, a0, a1); cx2.closePath();
      cx2.fillStyle = WEDGE_COL[i]; cx2.fill();
      cx2.lineWidth = 3; cx2.strokeStyle = "#ffe9a0"; cx2.stroke();
      if (window.AoaWheelTiles && window.AoaWheelTiles.load().tiles) continue; // new tiles drawn by cheesy tiles layer
      cx2.save();
      var wa = -Math.PI / 2 + i * STEP + S_.angle;
      var leftHalf = Math.cos(wa) < 0;
      cx2.rotate(-Math.PI / 2 + i * STEP + (leftHalf ? Math.PI : 0));
      cx2.textAlign = leftHalf ? "left" : "right"; cx2.textBaseline = "middle";
      var o = E.OUTCOMES[i];
      var txt = o.kind === "pass" ? o.short : (o.kind === "lottery" ? "LOTTERY 8,000" : o.label.replace(" · ", " "));
      cx2.font = "900 " + (o.kind === "pass" ? 25 : 27) + "px 'Arial Black', Arial, sans-serif";
      cx2.lineWidth = 5; cx2.strokeStyle = "#000b"; cx2.lineJoin = "round";
      var tx = leftHalf ? -(R - 34) : R - 34;
      var tw = cx2.measureText(txt).width; if (tw > R * 0.62) { cx2.font = "900 " + Math.floor(27 * R * 0.62 / tw) + "px 'Arial Black', Arial, sans-serif"; }
      cx2.strokeText(txt, tx, 0);
      cx2.fillStyle = o.kind === "lottery" ? "#ffe27a" : "#fff";
      cx2.fillText(txt, tx, 0);
      cx2.restore();
    }
    // pegs
    for (var p = 0; p < N; p++) {
      var pa = -Math.PI / 2 + (p - 0.5) * STEP;
      var px = Math.cos(pa) * (R - 12), py = Math.sin(pa) * (R - 12);
      var pg = cx2.createRadialGradient(px - 2, py - 2, 1, px, py, 8);
      pg.addColorStop(0, "#fffbe0"); pg.addColorStop(0.6, "#e0b43a"); pg.addColorStop(1, "#6e4408");
      cx2.beginPath(); cx2.arc(px, py, 7, 0, Math.PI * 2); cx2.fillStyle = pg; cx2.fill();
    }
    cx2.restore();
    // bulbs on ring
    for (var b = 0; b < 40; b++) {
      var ba = b / 40 * Math.PI * 2, rr = C - 18;
      cx2.beginPath(); cx2.arc(C + Math.cos(ba) * rr, C + Math.sin(ba) * rr, 6, 0, Math.PI * 2);
      cx2.fillStyle = (b + Math.floor(performance.now() / 250)) % 2 ? "#fff3b0" : "#ff9a2a"; cx2.fill();
    }
    // hub
    var hg = cx2.createRadialGradient(C - 14, C - 14, 4, C, C, 62);
    hg.addColorStop(0, "#fff6cf"); hg.addColorStop(0.6, "#d9a21b"); hg.addColorStop(1, "#5a3a0a");
    cx2.beginPath(); cx2.arc(C, C, 64, 0, Math.PI * 2); cx2.fillStyle = hg; cx2.fill();
    cx2.lineWidth = 4; cx2.strokeStyle = "#3a2406"; cx2.stroke();
    cx2.fillStyle = "#3a1606"; cx2.textAlign = "center"; cx2.textBaseline = "middle";
    cx2.font = "900 22px 'Arial Black', Arial"; cx2.fillText("ACID", C, C - 12);
    cx2.font = "900 17px 'Arial Black', Arial"; cx2.fillText("PRIZE", C, C + 12);
    // flapper at top, bends as peg passes
    var bend = S_.flap;
    cx2.save();
    cx2.translate(C, 8);
    cx2.rotate(bend);
    cx2.beginPath();
    cx2.moveTo(-13, 0); cx2.lineTo(13, 0); cx2.lineTo(9, 40); cx2.quadraticCurveTo(0, 62, -9, 40); cx2.closePath();
    cx2.fillStyle = "#f4f4f4"; cx2.fill(); cx2.lineWidth = 3; cx2.strokeStyle = "#b0102a"; cx2.stroke();
    cx2.restore();
    cx2.beginPath(); cx2.arc(C, 10, 9, 0, Math.PI * 2); cx2.fillStyle = "#d9a21b"; cx2.fill(); cx2.strokeStyle = "#3a2406"; cx2.lineWidth = 2; cx2.stroke();
  }
  // pointer at top (-PI/2). Wedge i centre is at angle -PI/2 + i*STEP + angle. Lands when angle = -i*STEP.
  function spinIndexAt(angle) { return mod(Math.round(-angle / STEP), N); }
  function spinPegAt(angle) { return Math.floor(-angle / STEP + 0.5); }
  function spinPegCheck(speed) {
    var peg = spinPegAt(S_.angle);
    if (peg !== S_.lastPeg) {
      if (S_.lastPeg !== -1) { if (SHOW) { SHOW.click(speed); SHOW.knock(false); } else { tickSound(speed); hapticTick(); } S_.flapT = performance.now(); }
      S_.lastPeg = peg;
    }
    var dt = performance.now() - S_.flapT;
    S_.flap = dt < 140 ? 0.55 * (1 - dt / 140) : 0;
  }
  function spinReady(auto) {
    S_.mode = "ready"; S_.result = null;
    $("spinHint").textContent = "FLICK OR TAP TO SPIN";
    $("spinBtn").disabled = false;
    cancelAnimationFrame(S_.raf);
    (function idle() { if (S_.mode !== "ready" && S_.mode !== "landed") return; drawSpin(); S_.raf = requestAnimationFrame(idle); })();
    if (DEMO === "spin") setTimeout(function () { spinLaunch(0.7, 9); }, 900);
  }
  function spinLaunch(power, force) {
    if (S_.mode !== "ready") return;
    power = Math.max(0, Math.min(1, power == null ? 0.6 : power));
    var res = rollOutcome(force);
    S_.result = res;
    var idx = SHOW && res.slot != null ? res.slot : res.index;
    var turns = 5 + power * 2;
    var dur = DEMO ? 3200 : 5600 + power * 1200;
    var base = -idx * STEP;
    var target = S_.angle - turns * 2 * Math.PI;
    target -= mod(target - base, 2 * Math.PI);
    S_.from = S_.angle; S_.to = target; S_.dur = dur; S_.t0 = performance.now();
    S_.mode = "spin"; S_.lastPeg = spinPegAt(S_.angle);
    $("spinHint").textContent = "ROUND SHE GOES…";
    $("spinBtn").disabled = true;
    clunk(); haptic(true);
    cancelAnimationFrame(S_.raf);
    (function f() {
      if (S_.mode !== "spin") return;
      var u = Math.min(1, (performance.now() - S_.t0) / S_.dur);
      var e = SHOW ? SHOW.spinEase(u) : 1 - Math.pow(1 - u, 4);
      S_.angle = S_.from + (S_.to - S_.from) * e;
      spinPegCheck(1 - u);
      drawSpin();
      if (u < 1) { requestAnimationFrame(f); return; }
      S_.angle = S_.to; S_.flap = 0; drawSpin();
      S_.mode = "landed";
      clunk(); haptic(true);
      $("spinHint").textContent = "LOCKED IN · " + E.OUTCOMES[res.index].label;
      setTimeout(function () { finishSpin(res); }, DEMO ? 300 : 900);
    })();
  }
  $("spinBtn").onclick = function () { spinLaunch(0.6); };
  (function () {
    var wrap = $("spinWrap"), down = null;
    wrap.addEventListener("pointerdown", function (e) { if (S_.mode === "ready") down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    wrap.addEventListener("pointerup", function (e) {
      if (!down || S_.mode !== "ready") { down = null; return; }
      var d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = Math.max(1, performance.now() - down.t);
      down = null;
      spinLaunch(Math.min(1, 0.4 + (d / dt) * 0.5));
    });
  })();

  // ================= RESULT =================
  function deviceId() {
    var d = lsGet(DEV_KEY, null);
    if (!d) { d = "d" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); lsSet(DEV_KEY, d); }
    return d;
  }
  function giftUrl(code, pass) { return location.origin + "/prize-wheel/?gift=" + encodeURIComponent(code) + (pass ? "&p=" + encodeURIComponent(pass) : ""); }
  function qrSvg(text) {
    var q = window.PrizeWheelQR.qrSvgPath(text);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + q.size + " " + q.size + '" shape-rendering="crispEdges" role="img" aria-label="Gift QR code"><rect width="' + q.size + '" height="' + q.size + '" fill="#fff"/><path d="' + q.d + '" fill="#000"/></svg>';
  }
  function backUrl() {
    var r = Q.get("return");
    if (r && /^\/[^\/]/.test(r)) return r;
    return "/";
  }
  function finishSpin(res) {
    var a = res.award;
    state.lastResult = res;
    var credited = "";
    if (a.type === "tokens") {
      var bal = Wallet.addTokens(a.tokens, "Prize Wheel · " + res.outcome.label);
      if (a.spins) Wallet.addSpins(a.spins);
      credited = "🪙 " + fmt(bal) + " chips";
    } else if (a.type === "pass") {
      Wallet.addPass(a.pass, a.passName, "prize-wheel");
      credited = "🎟️ " + a.passName + " saved on this phone";
    } else if (a.type === "gift") {
      var gifts = lsGet(GIFT_KEY, {});
      gifts[a.giftCode] = { tier: a.pass, name: a.passName, at: Date.now(), claimed: false, from: deviceId(), winner: WINNER || "" };
      lsSet(GIFT_KEY, gifts);
      credited = "Your chips stay as they are · 🪙 " + fmt(Wallet.balance());
    }
    paintWallet();
    show("viewResult");
    $("resultTitle").textContent = a.title;
    $("resultDetail").textContent = a.detail;
    $("resultBal").textContent = credited;
    var gift = a.type === "gift";
    $("giftBox").hidden = !gift;
    $("resultCard").classList.toggle("isGift", gift);
    if (gift) {
      var url = giftUrl(a.giftCode, a.pass);
      $("giftPassName").textContent = "🎟️ " + a.passName + " · FOR A MATE";
      $("giftQr").innerHTML = qrSvg(url);
      $("giftCode").textContent = a.giftCode;
      $("giftUrl").textContent = url.replace(/^https?:\/\//, "");
      $("shareMsg").textContent = "";
      var fwdText = "🎁 I just won you a free Arcades on Acid " + a.passName + "! First mate to tap claims it:";
      var fullMsg = fwdText + " " + url;
      var isApple = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent || "");
      if ($("giftSms")) $("giftSms").href = "sms:" + (isApple ? "&" : "?") + "body=" + encodeURIComponent(fullMsg);
      if ($("giftWa")) $("giftWa").href = "https://wa.me/?text=" + encodeURIComponent(fullMsg);
      if ($("giftX")) $("giftX").href = "https://x.com/intent/tweet?text=" + encodeURIComponent(fwdText) + "&url=" + encodeURIComponent(url);
      if ($("giftFb")) $("giftFb").href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url) + "&quote=" + encodeURIComponent(fwdText);
    }
    $("againBtn").hidden = !(a.extraSpin && !state.extraUsed);
    fanfare(); haptic(true);
    confetti();
    try {
      var msg = { type: "aoa-prize-wheel-result", wheel: state.wheel, outcome: res.outcome.id, award: { type: a.type, tokens: a.tokens || 0, pass: a.pass || null, giftCode: a.giftCode || null }, from: FROM, winner: WINNER };
      if (window.parent && window.parent !== window) window.parent.postMessage(msg, location.origin);
      if (window.opener) window.opener.postMessage(msg, location.origin);
    } catch (e) {}
  }
  $("againBtn").onclick = function () {
    state.extraUsed = true;
    if (state.wheel === "spin") { show("viewSpin"); spinReady(); }
    else { show("viewDrum"); drumReady(); }
  };
  function goBack() {
    if (EMBED && window.parent && window.parent !== window) { try { window.parent.postMessage({ type: "aoa-prize-wheel-close" }, location.origin); } catch (e) {} return; }
    if (FROM && Q.get("return") == null && history.length > 1 && document.referrer && document.referrer.indexOf(location.origin) === 0) { history.back(); return; }
    location.href = backUrl();
  }
  $("backBtn").onclick = goBack;
  $("claimBack").onclick = function () { location.href = "/"; };

  $("giftShare").onclick = async function () {
    var a = state.lastResult && state.lastResult.award; if (!a || !a.giftCode) return;
    var url = giftUrl(a.giftCode, a.pass);
    var text = "🎁 You've been gifted an Arcades on Acid " + a.passName + "! Tap to claim (free Club Pass unlock, fun only):";
    if (navigator.share) { try { await navigator.share({ title: "Mate Pass Gift", text: text, url: url }); $("shareMsg").textContent = "Shared ✓"; return; } catch (e) { if (e && e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); $("shareMsg").textContent = "Invite link copied ✓"; }
    catch (e2) { $("shareMsg").textContent = url; }
  };

  function confetti() {
    var c = $("confetti"), g = c.getContext("2d");
    c.width = innerWidth; c.height = innerHeight;
    var cols = ["#ffd23f", "#ff3fd0", "#3fffe0", "#7cf06b", "#fff", "#ff6a3f"];
    var ps = [];
    for (var i = 0; i < 140; i++) ps.push({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, col: cols[i % cols.length] });
    var t0 = performance.now();
    (function f() {
      var t = performance.now() - t0;
      g.clearRect(0, 0, c.width, c.height);
      ps.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.a += p.va; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.col; g.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); g.restore(); });
      if (t < 4500) requestAnimationFrame(f); else g.clearRect(0, 0, c.width, c.height);
    })();
  }

  // ================= GIFT CLAIM =================
  function showClaim(code) {
    show("viewClaim");
    code = String(code || "").toUpperCase();
    var gifts = lsGet(GIFT_KEY, {});
    var gft = gifts[code];
    var btn = $("claimBtn");
    btn.hidden = true;
    if (!gft) {
      // Not on this phone: gifts are stored on the winner's phone in this local build, so accept the code format and record the claim locally.
      if (/^MATE-[A-Z2-9]{8}$/.test(code)) {
        var claimedRemote = lsGet("aoa_prize_wheel_claimed_v1", []);
        if (claimedRemote.indexOf(code) >= 0) { $("claimTitle").textContent = "🔒 ALREADY CLAIMED"; $("claimDetail").textContent = "Mate Pass gifts are one-use only."; return; }
        var pk = String(Q.get("p") || "").toLowerCase();
        var pName = pk === "day" ? "DAY PASS" : pk === "weekend" ? "WEEKEND PASS" : pk === "vip" ? "VIP CLUB PASS" : "MATE PASS";
        $("claimTitle").textContent = "🎁 YOU'VE BEEN GIFTED A " + pName + "!";
        $("claimDetail").textContent = "Gift code " + code + " · free Club Pass unlock";
        btn.hidden = false;
        btn.onclick = function () {
          claimedRemote.push(code); lsSet("aoa_prize_wheel_claimed_v1", claimedRemote.slice(-200));
          Wallet.addPass(pk === "day" || pk === "weekend" || pk === "vip" ? pk : "mate", pName, "gift:" + code);
          btn.hidden = true; $("claimTitle").textContent = "🎉 MATE PASS CLAIMED!"; $("claimDetail").textContent = "Saved on this phone · fun only, £0 cash value";
          fanfare(); confetti();
        };
        return;
      }
      $("claimTitle").textContent = "GIFT NOT FOUND"; $("claimDetail").textContent = "Check the link or QR code and try again."; return;
    }
    if (gft.claimed) { $("claimTitle").textContent = "🔒 ALREADY CLAIMED"; $("claimDetail").textContent = "Mate Pass gifts are one-use only."; return; }
    if (gft.from === deviceId()) { $("claimTitle").textContent = "🎁 THIS GIFT IS FOR A MATE"; $("claimDetail").textContent = "Pass it on — flash the QR or share the link with a friend."; return; }
    $("claimTitle").textContent = "🎁 YOU'VE BEEN GIFTED A " + gft.name + "!";
    $("claimDetail").textContent = "Gift code " + code + " · free Club Pass unlock";
    btn.hidden = false;
    btn.onclick = function () {
      var gs = lsGet(GIFT_KEY, {});
      if (!gs[code] || gs[code].claimed) { btn.hidden = true; $("claimTitle").textContent = "🔒 ALREADY CLAIMED"; return; }
      gs[code].claimed = true; gs[code].claimedAt = Date.now(); lsSet(GIFT_KEY, gs);
      Wallet.addPass(gft.tier, gft.name, "gift:" + code);
      btn.hidden = true; $("claimTitle").textContent = "🎉 " + gft.name + " CLAIMED!"; $("claimDetail").textContent = "Saved on this phone · fun only, £0 cash value";
      fanfare(); confetti();
    };
  }

  // ================= OWNER =================
  $("pwOwnerBtn").onclick = function () { $("ownerModal").hidden = false; $("ownerGate").hidden = false; $("ownerBody").hidden = true; $("ownerErr").textContent = ""; $("ownerPin").value = ""; };
  $("ownerClose").onclick = function () { $("ownerModal").hidden = true; };
  function fillOwner() {
    var c = loadCfg();
    $("ownDay").value = c.hopper.day; $("ownWeekend").value = c.hopper.weekend; $("ownVip").value = c.hopper.vip;
    $("ownComfort").value = c.comfortThreshold;
    $("ownGiftOn").checked = c.giftOnlyOnComfort;
    $("ownBoostFew").value = c.crowdBoost.few; $("ownBoostMid").value = c.crowdBoost.mid; $("ownBoostMany").value = c.crowdBoost.many;
    $("ownSecs").value = c.pickSeconds; $("ownAuto").value = c.autoPick;
  }
  $("ownerUnlock").onclick = function () {
    if ($("ownerPin").value.trim() !== OWNER_PIN) { $("ownerErr").textContent = "Wrong PIN"; return; }
    $("ownerGate").hidden = true; $("ownerBody").hidden = false; fillOwner();
  };
  $("ownerSave").onclick = function () {
    saveCfg({
      hopper: { day: $("ownDay").value, weekend: $("ownWeekend").value, vip: $("ownVip").value },
      comfortThreshold: $("ownComfort").value, giftOnlyOnComfort: $("ownGiftOn").checked,
      crowdBoost: { few: $("ownBoostFew").value, mid: $("ownBoostMid").value, many: $("ownBoostMany").value },
      pickSeconds: $("ownSecs").value, autoPick: $("ownAuto").value
    });
    $("ownerMsg").textContent = "Saved ✓";
  };

  // ================= boot =================
  paintWallet();
  var gift = Q.get("gift");
  if (gift) showClaim(gift);
  else if (DEMO === "gift") {
    // preview state: comfortable wallet + stocked VIP hopper, lands on VIP CLUB PASS
    var c = loadCfg(); c.hopper.vip = Math.max(1, c.hopper.vip); saveCfg(c);
    state.picked = true; state.wheel = "spin";
    var S = loadMock(); if (!ownerWalletOn() && S.chips < 15000) { S.chips = 18400; saveMock(S); }
    paintWallet();
    var res = rollOutcome(16);
    finishSpin(res);
  } else startPicker();

  window.AcidPrizeWheelPage = {
    state: state, wallet: Wallet, choose: choose,
    drumIndex: function () { return drumIndexAt(D.phi); }, spinIndex: function () { return spinIndexAt(S_.angle); },
    drumMode: function () { return D.mode; }, spinMode: function () { return S_.mode; },
    launchDrum: drumLaunch, launchSpin: spinLaunch, haptics: function () { return hapCount; }
  };
})();
