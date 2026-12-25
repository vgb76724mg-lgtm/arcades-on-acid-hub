
/* ===== OLL-414: authentic 2-phase UK pub bandit loop + single-screen fit + no nudges (25 Dec 2026, JS47) ===== */
(function () {
  "use strict";
  var UI = window.OntGraftUI; if (!UI) return;
  var C = window.OntGraftCore;
  var $ = function (id) { return document.getElementById(id); };
  var game = UI.game, wallet = UI.wallet;
  document.body.classList.add("banditFit");

  // ---------- layout ----------
  var cab = $("cabinet"), reelDeck = document.querySelector(".reelDeck"), board = $("board");
  var stage = document.createElement("div"); stage.id = "banditStage";
  cab.insertBefore(stage, reelDeck);
  stage.appendChild(reelDeck);
  stage.appendChild(board);
  var strip = document.createElement("div"); strip.id = "banditStrip";
  strip.innerHTML = '<span class="bsLab">FEATURE TRAIL</span><span class="bsTrail" id="bsTrail">' + [1,2,3,4,5,6,7,8].map(function (n) { return "<i>" + n + "</i>"; }).join("") + '</span><b id="bsTrailTxt">0/8</b>' +
    '<span class="bsFrags"><span class="bsLab">COINS</span><span id="bsFragDots">' + [0,1,2,3,4,5].map(function () { return "<i></i>"; }).join("") + '</span><b id="bsFragTxt">0/6</b></span>';
  cab.insertBefore(strip, $("message"));
  // OLL-415: mini top-glass header (paytable + backlit Bonus Trail) sits above the compact reel window
  var reelHeader = document.createElement("div"); reelHeader.id = "reelHeader";
  stage.insertBefore(reelHeader, reelDeck);
  reelHeader.appendChild($("paytable"));
  reelHeader.appendChild(strip);
  // OLL-415h: small original icon on each Feature Board square (token, key, crowbar, pint, skull, star, arrows)
  (function () {
    var S = function (inner) { return '<svg viewBox="0 0 32 32" aria-hidden="true">' + inner + '</svg>'; };
    var ICON = {
      token: S('<circle cx="16" cy="16" r="12" fill="#f2c23a" stroke="#6a4206" stroke-width="2"/><circle cx="16" cy="16" r="8" fill="none" stroke="#fff1b0" stroke-width="1.6"/><path d="M16 9l2 4.4 4.8.5-3.6 3.2 1 4.7L16 19.4l-4.2 2.4 1-4.7-3.6-3.2 4.8-.5z" fill="#fff6cc"/>'),
      key: S('<circle cx="10" cy="16" r="6.5" fill="none" stroke="#ffe08a" stroke-width="3.2"/><path d="M16 16h13M24 16v6M28 16v4" stroke="#ffe08a" stroke-width="3.2" stroke-linecap="round"/>'),
      crow: S('<path d="M6 27L21 9" stroke="#d8dde6" stroke-width="4" stroke-linecap="round"/><path d="M19 11c1-5 5-7 9-6-3 1-4 3-3 5 1 2 3 2 4 1-1 4-5 6-9 4z" fill="#c4cad4" stroke="#3a3f4a" stroke-width="1.2"/>'),
      pint: S('<path d="M9 9h14l-2 19H11z" fill="#f0a830" stroke="#5a3206" stroke-width="1.6"/><path d="M8 9c0-4 4-5 8-4 3-2 8 0 8 4z" fill="#fff8e6" stroke="#c8b890" stroke-width="1"/><path d="M12 14l1 11" stroke="#ffe6a0" stroke-width="1.6"/>'),
      skull: S('<path d="M16 4c-7 0-11 4.5-11 10 0 3.5 1.8 5.8 4 7v5h14v-5c2.2-1.2 4-3.5 4-7 0-5.5-4-10-11-10z" fill="#f4efe2" stroke="#2a2020" stroke-width="1.6"/><circle cx="11.5" cy="15" r="3" fill="#1a1010"/><circle cx="20.5" cy="15" r="3" fill="#1a1010"/><path d="M16 18l-1.6 3h3.2z" fill="#1a1010"/><path d="M12 26v-3M16 26v-3M20 26v-3" stroke="#2a2020" stroke-width="1.4"/>'),
      star: S('<path d="M16 3l3.8 8.2 9 .9-6.8 6 2 8.8L16 22.3 8 26.9l2-8.8-6.8-6 9-.9z" fill="#ffe27a" stroke="#7a4e06" stroke-width="1.6"/>'),
      up: S('<path d="M16 4l11 13h-6v11h-10V17H5z" fill="#7dff9a" stroke="#0c4a1c" stroke-width="1.6"/>'),
      down: S('<path d="M16 28L5 15h6V4h10v11h6z" fill="#ff8a7a" stroke="#5a0c08" stroke-width="1.6"/>'),
      swap: S('<path d="M5 11h17l-4-4 2.5-2.5L28 12l-7.5 7.5L18 17l4-4H5z" fill="#ffe08a" stroke="#5a3a06" stroke-width="1.2"/><path d="M27 22H10l4 4-2.5 2.5L4 21l7.5-7.5L14 16l-4 4h17z" fill="#ffd060" stroke="#5a3a06" stroke-width="1.2"/>'),
      start: S('<circle cx="16" cy="16" r="12" fill="#fff4b0" stroke="#8a5a06" stroke-width="2"/><path d="M12 9l12 7-12 7z" fill="#b03a06"/>')
    };
    function pick(t) {
      var s = ((t.querySelector(".aLab") || {}).textContent || "") + " " + ((t.querySelector(".aSub") || {}).textContent || "");
      s = s.toUpperCase();
      if (/START/.test(s)) return "start";
      if (/DICE WITH DEATH|ROBBED|SKANKED/.test(s)) return "skull";
      if (/JACKPOT/.test(s)) return "star";
      if (/EXCHANGE/.test(s)) return "swap";
      if (/ZONE/.test(s)) return "up";
      if (/LIFE/.test(s)) return "down";
      if (/RUNG 4|RUNG 5/.test(s)) return "key";
      if (/RUNG/.test(s)) return "token";
      return "pint";
    }
    function decorate() {
      document.querySelectorAll("#banditStage .loopGrid .atile").forEach(function (t) {
        if (t.classList.contains("gbTile")) { var old = t.querySelector(".rrIcon"); if (old) old.remove(); return; }
        var k = pick(t), have = t.querySelector(".rrIcon");
        if (have && have.dataset.k === k) return;
        if (have) have.remove();
        var i = document.createElement("i"); i.className = "rrIcon"; i.dataset.k = k; i.setAttribute("aria-hidden", "true"); i.innerHTML = ICON[k];
        t.appendChild(i);
      });
    }
    decorate();
    var grid = document.querySelector("#banditStage .loopGrid");
    if (grid && window.MutationObserver) new MutationObserver(decorate).observe(grid, { childList: true, subtree: true, characterData: true });
  })();

  // OLL-415g: "WIN LINE" printed in the dark glass gaps between the three framed reel windows
  var reelsEl = $("reels");
  [1, 2].forEach(function (n) {
    var wl = document.createElement("span"); wl.className = "rrWinLine rrWinLine" + n; wl.setAttribute("aria-hidden", "true");
    wl.innerHTML = "<b>WIN</b><b>LINE</b>";
    reelsEl.appendChild(wl);
  });
  strip.insertAdjacentHTML("beforeend", '<span class="bsCrown" aria-hidden="true">FEATURE!</span>');
  Array.prototype.forEach.call(document.querySelectorAll(".mfSub"), function (el) { el.remove(); });
  $("reelBtnRow").setAttribute("aria-label", "Reel buttons: Hold 1, Hold 2, Hold 3 — HI / LO on the Feature Board");
  var an = $("setAutoNudge"); if (an && an.closest("label")) an.closest("label").hidden = true;
  var on = $("ownNudge"); if (on && on.closest("label")) on.closest("label").hidden = true;
  var hint = $("hint"); if (hint) { hint.hidden = true; }

  // ---------- audio (small, respects sound setting) ----------
  var actx = null;
  function tone(f, dur, type, vol, when, slide) {
    try {
      var s = wallet.loadSettings(); if (!s.sound || !(s.volume > 0)) return;
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume().catch(function () {});
      var t = actx.currentTime + (when || 0);
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "square"; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * s.volume, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function clunk() { tone(140, 0.09, "triangle", 0.5, 0, 60); tone(900, 0.03, "square", 0.12, 0); }
  function heartbeat() { tone(62, 0.12, "sine", 0.55, 0, 38); tone(54, 0.16, "sine", 0.6, 0.2, 34); }

  // ---------- haptics: Android vibrate + iOS 17.4+ Safari Taptic switch trick ----------
  var HAPTIC_KEY = "ont_graft_haptics_v1";
  function hapticsOn() { try { return localStorage.getItem(HAPTIC_KEY) !== "off"; } catch (e) { return true; } }
  function iosTaptic() {
    // toggling a native switch control inside the user's gesture fires the Taptic Engine in iOS 17.4+ Safari
    var lab = $("bfHapticLabel");
    if (lab) { try { lab.click(); } catch (e) {} }
  }
  function hapticKnock() {
    if (!hapticsOn()) return;
    try { if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate([22, 24, 14]); } catch (e) {}
    iosTaptic();
    B.hapticKnocks = (B.hapticKnocks || 0) + 1;
  }
  function hapticTick() {
    if (!hapticsOn()) return;
    try { if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(10); } catch (e) {}
    iosTaptic();
  }
  (function settingsHaptics() {
    var cb = $("setHaptics"); if (!cb) return;
    cb.checked = hapticsOn();
    cb.addEventListener("change", function () { try { localStorage.setItem(HAPTIC_KEY, cb.checked ? "on" : "off"); } catch (e) {} if (cb.checked) hapticTick(); });
  })();
  // light tick on reel HOLD lock / button press (inside the gesture)
  window.addEventListener("pointerup", function (e) {
    var id = deckId(e.target);
    if (!id) return;
    var btn = $(id);
    if (!btn || btn.disabled) return;
    if (id.indexOf("hold") === 0 && uiState() === "BASE_HOLD") hapticTick();
  }, true);


  // ---------- state ----------
  var B = { view: "auto", busy: false, spinning: false, board: null, deathFrom: null, trailShown: 0, log: [] };
  window.OntGraftBandit = B;
  function phase() { return game.state.phase; }
  function feat() { return game.state.feature; }
  function note(s) { B.log.push(Math.round(performance.now()) + " " + s); if (B.log.length > 80) B.log.shift(); }
  function dropNudges() {
    if (game.state.phase === "nudge") { game.endNudges(); game.state.message = "PULL ARM OR TAP START"; return true; }
    return false;
  }
  function settleExtras() {
    var ch = false;
    if (game.state.orb) { try { game.orbStop(null); } catch (e) {} ch = true; }
    if (game.state.repeat) { try { game.repeatChoice(false); } catch (e) {} ch = true; }
    return ch;
  }
  function lineSyms() { return game.state.stops.map(function (s, r) { return C.stopAt(r, s); }); }
  function pipSum() { return lineSyms().reduce(function (a, s) { return a + (s.pip || 0); }, 0); }

  // ---------- base reel spin (silky, weighty, sequential clunks) ----------
  var strips = [0, 1, 2].map(function (r) { return $("strip" + r); });
  var reels = Array.prototype.slice.call(document.querySelectorAll("#reels .reel"));
  var ART = window.OntGraftArt || {};
  function cellHtml(stop) {
    return '<div class="cell" data-sym="' + stop.sym + '">' + (ART[stop.sym] || "") + (stop.pip ? '<span class="pip trailNum">' + stop.pip + "</span>" : "") + "</div>";
  }
  function cellH(r) { var c = strips[r].querySelector(".cell"); return c ? c.getBoundingClientRect().height : reels[r].clientHeight; }
  function drawReel(r, idx) {
    var html = "";
    for (var k = -1; k <= 1; k++) html += cellHtml(C.stopAt(r, idx + k));
    strips[r].innerHTML = html;
    strips[r].style.transition = "none";
    strips[r].style.transform = "translateY(0px)";
    var cs = strips[r].children;
    if (cs.length === 3) { cs[0].classList.add("rrTop"); cs[1].classList.add("rrMid"); cs[2].classList.add("rrBot"); }
    fitReel(r);
  }
  function drawAll() { var s = game.state.stops; for (var r = 0; r < 3; r++) drawReel(r, s[r]); }
  function fitReel(r) {
    var st = strips[r], reel = reels[r];
    if (reel.classList.contains("spinning")) return;
    var cells = st.children; if (cells.length < 2) return;
    var mid = cells[Math.min(1, cells.length - 1)].getBoundingClientRect();
    var rr = reel.getBoundingClientRect();
    if (!mid.height || !rr.height) return;
    var want = rr.top + (rr.height - mid.height) / 2;
    var delta = mid.top - want;
    if (Math.abs(delta) > 0.5) {
      var cur = 0; try { cur = new DOMMatrixReadOnly(getComputedStyle(st).transform).m42 || 0; } catch (e) {}
      st.style.transition = "none";
      st.style.transform = "translateY(" + (cur - delta) + "px)";
    }
  }
  function fitReels() { for (var r = 0; r < 3; r++) fitReel(r); }

  // OLL-434 polish: silky weighted UK pub-cabinet reel motion — smooth pull-away acceleration, vertical motion blur
  // while spinning, crisp staggered stops with a mechanical spring overshoot as each drum locks on the payline,
  // chunky relay-brake thud and a subtle haptic knock on the final drum / big stops.
  function relayBrake(r, big) {
    var v = big ? 1.25 : 1;
    tone(150, 0.025, "square", 0.16 * v, 0, 90);          // relay click
    tone(big ? 64 : 78, 0.17, "triangle", 0.6 * v, 0.004, 34); // brake thud
    tone(big ? 48 : 58, 0.2, "sine", 0.42 * v, 0.02, 30);
    if (r < 2 && !big) tone(900, 0.02, "square", 0.08, 0.01);
  }
  function animateReel(r, fromIdx, toIdx, dur, antic) {
    return new Promise(function (resolve) {
      var steps = 20 + r * 9;
      var seq = [];
      for (var k = -2; k <= steps + 1; k++) seq.push(C.stopAt(r, fromIdx - k));
      seq[steps + 1] = C.stopAt(r, toIdx - 1); seq[steps + 2] = C.stopAt(r, toIdx); seq[steps + 3] = C.stopAt(r, toIdx + 1);
      var st = strips[r];
      st.innerHTML = seq.map(cellHtml).join("");
      var ch = st.children[0].getBoundingClientRect().height;
      var rh = reels[r].getBoundingClientRect().height;
      var centre = (rh - ch) / 2; // middle cell (index 1) centred
      // strip starts one cell lower so the drum can pull back slightly before it launches
      var restY = centre - ch;
      var startY = restY + ch;
      st.style.transition = "none";
      st.style.transform = "translateY(" + startY + "px)";
      reels[r].classList.add("spinning");
      if (antic) reels[r].classList.add("bfAntic");
      void st.offsetHeight;
      var endY = centre - (steps + 2) * ch;
      var pull = Math.min(10, ch * 0.12);
      var over = Math.min(14, ch * 0.17);
      var span = endY - restY; // negative: symbols travel upward past the window as the drum rolls down
      var kf = [
        { transform: "translateY(" + startY + "px)", offset: 0, easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: "translateY(" + (startY + pull) + "px)", offset: 0.07, easing: "cubic-bezier(.6,0,.85,.4)" },   // pull-back
        { transform: "translateY(" + (restY + span * 0.12) + "px)", offset: 0.2, easing: "linear" },                 // accelerate
        { transform: "translateY(" + (restY + span * 0.8) + "px)", offset: antic ? 0.62 : 0.74, easing: antic ? "cubic-bezier(.05,.45,.15,1)" : "cubic-bezier(.15,.55,.3,1)" },
        { transform: "translateY(" + (endY - over) + "px)", offset: 0.9, easing: "cubic-bezier(.3,0,.3,1)" },        // overshoot past the stop
        { transform: "translateY(" + (endY + over * 0.32) + "px)", offset: 0.955, easing: "cubic-bezier(.3,0,.3,1)" }, // spring back
        { transform: "translateY(" + endY + "px)", offset: 1 }
      ];
      var anim = st.animate(kf, { duration: dur, fill: "forwards" });
      anim.onfinish = function () {
        reels[r].classList.remove("spinning", "bfAntic");
        try { anim.cancel(); } catch (e) {}
        relayBrake(r, r === 2);
        if (r === 2) hapticKnock();
        drawReel(r, toIdx);
        reels[r].classList.remove("bfSettle"); void reels[r].offsetWidth; reels[r].classList.add("bfSettle");
        setTimeout(function () { reels[r].classList.remove("bfSettle"); }, 300);
        resolve();
      };
    });
  }

  var spinHeld = false;
  function baseSpin() {
    if (B.spinning || B.busy) return;
    var st = game.state;
    if (!(st.phase === "idle" || st.phase === "hold")) return;
    var before = st.stops.slice(), held = st.held.slice();
    spinHeld = held.some(Boolean);
    var res = game.spin();
    if (!res.ok) { if (res.reason === "broke") $("brokeOverlay").hidden = false; return; }
    B.spinning = true; B.view = "auto";
    $("reels").classList.remove("bfWin");
    Array.prototype.forEach.call(document.querySelectorAll(".ptRow.bfPtWin"), function (el) { el.classList.remove("bfPtWin"); });
    tone(220, 0.5, "sawtooth", 0.05, 0, 420);
    paint();
    var fast = wallet.loadSettings().fastSpin;
    var L = res.line || [];
    // OLL-424: Reel-3 Site Suspense Hold. Only lengthens the spin when reels 1 & 2 already match (or two Bonus show).
    // The stops were decided by the strips before the reels moved, so the hold never steers the result.
    var bonusCount = L.filter(function (x) { return x === "bonus"; }).length;
    var tease = L.length === 3 && ((L[0] === L[1] && C.SYMBOLS[L[0]] && (C.SYMBOLS[L[0]].pay > 0 || L[0] === "bonus")) || bonusCount >= 2);
    var STOP_AT = fast ? [420, 600, 810] : [700, 1000, 1350]; // playbook: 0.70 s, 1.00 s, 1.35 s
    var holdExtra = tease ? (fast ? 500 : 800 + Math.floor(Math.random() * 301)) : 0;
    B.lastSpinTiming = { stops: STOP_AT.slice(), suspense: !!tease, holdExtra: holdExtra };
    var jobs = [];
    for (var r = 0; r < 3; r++) {
      if (held[r] && before[r] === res.stops[r]) continue;
      var dur = STOP_AT[r] + (r === 2 ? holdExtra : 0);
      jobs.push(animateReel(r, before[r], res.stops[r], dur, r === 2 && tease));
    }
    if (tease) {
      var t0 = STOP_AT[1];
      // rising tension tick while reel 3 hangs
      var tk = 0, tickIv = setInterval(function () { tk++; tone(520 * Math.pow(2, tk / 12), 0.04, "square", 0.07); }, 150);
      setTimeout(function () { clearInterval(tickIv); }, t0 + holdExtra + 100);
      var hb = setInterval(function () { heartbeat(); }, 620);
      setTimeout(function () { clearInterval(hb); }, t0 + (fast ? 900 : 1700) + 200);
      $("reels").classList.add("tension");
    }
    Promise.all(jobs).then(function () {
      $("reels").classList.remove("tension");
      B.spinning = false;
      afterBaseSpin(res);
      UI.render(); paint();
      highlightWin(res);
    });
  }
  function highlightWin(res) {
    var st = game.state;
    if (!(st.phase === "win" || st.phase === "feature" || st.phase === "skill") || !res || !(res.win > 0 || res.feature)) return;
    var L = res.line || [];
    $("reels").classList.add("bfWin");
    reels.forEach(function (reel) {
      var cells = reel.querySelectorAll(".cell");
      if (cells[1]) cells[1].classList.add("bfWinCell");
    });
    var sym = res.symbol || L[0];
    var row = document.querySelector('.ptRow[data-sym="' + sym + '"]');
    if (row) row.classList.add("bfPtWin");
    if (res.win > 0) countPot(res.win);
    hapticKnock(); // OLL-434: punchy knock on a win
  }
  function countPot(amount) {
    var el = $("ledPot"); if (!el) return;
    var k = 0, steps = 10;
    var iv = setInterval(function () {
      k++;
      var v = Math.round(amount * k / steps);
      if (window.OntGraftSetSeg) window.OntGraftSetSeg(el, v); else el.textContent = v;
      tone(1700, 0.02, "square", 0.04);
      if (k >= steps) { clearInterval(iv); UI.render(); }
    }, 50);
  }

  // ---- rare Gold Keys on the lower reels (Level 1) ----
  B.reelKeys = 0; B.keyChance = 0.12;
  function clearKeyBadges() { Array.prototype.forEach.call(document.querySelectorAll("#reels .gbKeyBadge"), function (el) { el.remove(); }); }
  var KEY_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="9" cy="16" r="6" fill="#ffd84a" stroke="#5a3604" stroke-width="2"/><circle cx="9" cy="16" r="2.4" fill="#5a3604"/><path d="M15 16h14v0M24 16v6M28 16v4" stroke="#ffd84a" stroke-width="3.4" stroke-linecap="round"/><path d="M15 16h14M24 16v6M28 16v4" stroke="#5a3604" stroke-width="1" stroke-linecap="round" opacity=".5"/></svg>';
  function maybeReelKey() {
    clearKeyBadges();
    return false; // Gavin dropped keys (25 Dec 2026): Level 1 is key-free
    B.lastKeyReel = -1;
    var roll = (B.forceKey != null) ? (B.forceKey ? 0 : 1) : Math.random();
    B.forceKey = null;
    if (roll >= B.keyChance) return false;
    var r = Math.floor(Math.random() * 3);
    var cell = reels[r].querySelectorAll(".cell")[1];
    if (cell) { var k = document.createElement("i"); k.className = "gbKeyBadge"; k.innerHTML = KEY_SVG + '<b>KEY</b>'; reels[r].appendChild(k); }
    B.lastKeyReel = r;
    B.reelKeys = Math.min(3, (B.reelKeys || 0) + 1);
    note("REEL_KEY " + B.reelKeys);
    tone(1320, 0.1, "triangle", 0.2); tone(1760, 0.14, "triangle", 0.16, 0.09);
    paintKeys();
    return B.reelKeys >= 3;
  }
  (function () {
    var strip = $("banditStrip");
    return; // keys dropped: no KEYS lamp
    if (!strip || $("gbKeyLamp")) return;
    var lamp = document.createElement("span"); lamp.className = "gbKeyLamp"; lamp.id = "gbKeyLamp";
    lamp.setAttribute("aria-label", "Gold Keys collected on the reels");
    lamp.innerHTML = '<span class="gbKeyLab">KEYS</span><i></i><i></i><i></i><b>0/3</b>';
    var crown = strip.querySelector(".bsCrown");
    if (crown) strip.insertBefore(lamp, crown); else strip.appendChild(lamp);
  })();
  function paintKeys() {
    var lamp = $("gbKeyLamp"); if (!lamp) return;
    Array.prototype.forEach.call(lamp.querySelectorAll("i"), function (el, i) { el.classList.toggle("on", i < B.reelKeys); });
    var t = lamp.querySelector("b"); if (t) t.textContent = B.reelKeys + "/3";
    lamp.classList.toggle("full", B.reelKeys >= 3);
  }
  function keysToBoard() {
    var st = game.state;
    if (st.pendingWin > 0) { try { game.collectWin(); } catch (e) {} }
    game.triggerFeature();
    startBoard("3 GOLD KEYS! VAULT OPEN → TOP GLASS!");
    if (feat()) feat().bank = (feat().bank || 0) + 200;
    game.state.message = "3 GOLD KEYS! VAULT OPEN → TOP GLASS! +200 POT";
    B.reelKeys = 0; paintKeys();
    note("TRIGGER keys");
  }
  function afterBaseSpin(res) {
    dropNudges(); settleExtras();
    var st = game.state;
    var gotKey3 = false;
    if (st.phase !== "feature" && st.phase !== "skill") gotKey3 = maybeReelKey();
    if (gotKey3 && st.phase !== "feature" && st.phase !== "skill") { keysToBoard(); return; }
    if (st.phase === "feature") { startBoard(st.feature && st.feature.reason === "bonus" ? "3 GRAFT BONUS!" : "TRAIL COMPLETE!"); note("TRIGGER core"); if (window.OntGraftRealBandit && OntGraftRealBandit.afterBase) { try { OntGraftRealBandit.afterBase(res); } catch (eRb) {} } return; }
    if (st.phase === "skill") return;
    var sum = pipSum();
    var trail = spinHeld ? Math.min(12, (B.trailShown || 0) + sum) : sum;
    if (B.reelKeys > 0 && B.lastKeyReel >= 0 && st.phase !== "win" && st.phase !== "hold") st.message = "🔑 GOLD KEY! " + B.reelKeys + "/3 KEYS — 3 KEYS OPEN THE TOP GLASS";
    if (trail >= 8 && (st.phase === "idle" || st.phase === "hold" || st.phase === "win")) {
      if (st.pendingWin > 0) { try { game.collectWin(); } catch (e) {} }
      game.triggerFeature();
      startBoard("TRAIL 8/8!"); note("TRIGGER trail");
      return;
    }
    st.trail = Math.min(7, trail);
    B.trailShown = st.trail;
    if (st.phase === "win" && st.pendingWin > 0 && st.pendingWin < B.exchangeMin) {
      // OLL-424: small line wins below 3 Frogs (160) bank straight into BANK with a crisp flash + chime.
      var smallWin = st.pendingWin;
      try { game.collectWin(); } catch (eSw) {}
      B.autoBanked = (B.autoBanked || 0) + 1;
      flashAutoBank(smallWin);
      if (st.phase !== "feature" && st.phase !== "skill") st.message = "WIN +" + smallWin + " — BANKED AUTOMATICALLY ✓";
      note("AUTO_BANK " + smallWin);
    } else if (st.phase === "win") st.message = "WIN +" + st.pendingWin + " — COLLECT OR EXCHANGE TO BOARD!";
    else if (st.phase === "hold") st.message = "HOLDS! TAP HOLD 1, 2 OR 3 — THEN START";
    else st.message = "PULL ARM OR TAP START";
    note("BASE " + st.phase + " trail " + st.trail);
    if (window.OntGraftRealBandit && OntGraftRealBandit.afterBase) { try { OntGraftRealBandit.afterBase(res); } catch (eRb) {} }
  }

  // ---------- feature board ----------
  var N_TILES = 20, GATE = 11;
  var TILES = {
    1: { kind: "start" }, 2: { kind: "cash", amt: 50 }, 3: { kind: "round" }, 4: { kind: "cashin" },
    5: { kind: "speeding" }, 6: { kind: "pint" }, 7: { kind: "death", name: "DICE WITH DEATH" }, 8: { kind: "mystery" },
    9: { kind: "rumbled" }, 10: { kind: "tea" }, 11: { kind: "gate" }, 12: { kind: "cash", amt: 500 },
    13: { kind: "wrong" }, 14: { kind: "repeat" }, 15: { kind: "maint" }, 16: { kind: "cash", amt: 200 },
    17: { kind: "foreman" }, 18: { kind: "death", name: "DICE WITH DEATH" }, 19: { kind: "cash", amt: 200 }, 20: { kind: "cash", amt: 500 }
  };
  B.exchangeMin = 160; // good reel wins (3 Frogs 160 and up: Frogs, BARs, 7s) unlock EXCHANGE -> Top Glass
  function flashAutoBank(n) {
    var m = $("message");
    if (m) { m.classList.remove("bfAutoBank"); void m.offsetWidth; m.classList.add("bfAutoBank"); setTimeout(function () { m.classList.remove("bfAutoBank"); }, 900); }
    $("reels").classList.remove("bfWin"); void $("reels").offsetWidth; $("reels").classList.add("bfWin");
    tone(1175, 0.09, "triangle", 0.22); tone(1568, 0.14, "triangle", 0.2, 0.09);
  }
  function winAmount() { return game.state.pendingWin || (game.state.hilo && game.state.hilo.pot) || 0; }
  function goodWin() { return winAmount() >= B.exchangeMin; }
  function pot() { var f = feat(); return f ? (f.bank || 0) : 0; }
  function addPot(n) { var f = feat(); if (f) f.bank = Math.max(0, (f.bank || 0) + n); }
  function showBankedShieldBanner(on) {
    var old = document.getElementById("bfBankedShield"); if (old) old.remove();
    if (!on) return;
    var el = document.createElement("div"); el.id = "bfBankedShield"; el.className = "bfBankedShield"; el.setAttribute("role", "status");
    el.textContent = "☕ BANKED TEA BREAK SHIELD ACTIVE!";
    (document.getElementById("banditStage") || document.body).appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 4200);
  }
  function startBoard(why) {
    B.board = { pos: 1, keys: 0, dice: null, mode: "ready", tea: false, visited: { 1: true }, taken: {}, passedGate: false, rollsUsed: 0, rollCap: ratioCfg().boardRollCap, freeRolls: 0 };
    // OLL-422: a Tea Break Shield banked from the Level 3 Big Wheel (SHIELD +150) switches on for this next Top Glass run.
    var bankedShield = false;
    try { bankedShield = localStorage.getItem("aoa_ont_graft_banked_shield_v1") === "1"; if (bankedShield) localStorage.removeItem("aoa_ont_graft_banked_shield_v1"); } catch (eBs) {}
    if (bankedShield) B.board.tea = true;
    B.view = "auto";
    if (feat()) { feat().dice = null; feat().gambleOpen = false; }
    game.state.message = bankedShield ? "☕ BANKED TEA BREAK SHIELD ACTIVE!" : (why || "FEATURE!") + " TOP GLASS — ROLL DICE OR COLLECT";
    note("BOARD_READY " + (why || "") + (bankedShield ? " BANKED_SHIELD" : ""));
    showBankedShieldBanner(bankedShield);
  }
  function exitBoard(msg, bank) {
    var f = feat();
    if (bank && f && f.bank > 0) wallet.addTokens(f.bank, "On't Graft · Feature Board collected");
    if (f && (f.spinsWon || 0) > 0 && bank) wallet.addBanked(f.spinsWon, "On't Graft · Feature Board bonus spins");
    if (f) { f.done = true; if (!bank) f.bank = 0; }
    game.state.phase = "idle";
    game.state.trail = 0; B.trailShown = 0;
    game.state.message = msg;
    B.board = null; B.view = "auto";
    document.body.classList.remove("bfDeath");
  }
  // OLL-424: unmistakable Level 3 entry — golden WHEEL GATE arch flashes + bold callout before the Big Wheel opens.
  function announceWheelGate(b) {
    var arch = document.querySelector("#archBoard .gpGateArch") || document.querySelector(".gpGateArch");
    var gateTile = document.querySelector('#archBoard .atile[data-step="11"]');
    [arch, gateTile].forEach(function (el) { if (!el) return; el.classList.remove("gpGateHit"); void el.getBoundingClientRect(); el.classList.add("gpGateHit"); setTimeout(function () { el.classList.remove("gpGateHit"); }, 2600); });
    var old = document.getElementById("wgCallout"); if (old) old.remove();
    var co = document.createElement("div"); co.id = "wgCallout"; co.className = "wgCallout"; co.setAttribute("role", "status");
    co.innerHTML = "<b>🎡 WHEEL GATE HIT!</b><span>ENTERING BIG WHEEL!</span>";
    (document.getElementById("banditStage") || document.body).appendChild(co);
    B.gateCallouts = (B.gateCallouts || 0) + 1;
    tone(880, 0.12, "triangle", 0.22); tone(1175, 0.12, "triangle", 0.22, 0.12); tone(1568, 0.3, "triangle", 0.24, 0.24);
    setTimeout(function () { if (co.parentNode) co.remove(); }, 1500 + 1100);
  }
  function openJackpot() {
    var f = feat(); if (!f) return;
    game.state.phase = "skill";
    var tiers = (C.SKILL_TIERS || []).map(function (t) { return { label: t.label, name: t.name, kind: t.kind, spins: t.spins, amount: t.amount == null ? wallet.loadOwner().jackpot : t.amount, windowMs: t.windowMs, jackpot: !!t.jackpot }; });
    if (tiers.length === 6) tiers.splice(5, 0, { label: "LIFE'S A LOTTERY", name: "LIFE'S A LOTTERY", kind: "lottery", spins: 0, amount: 8000, windowMs: 90, jackpot: false },
      { label: "FREE RE-SPIN ×2", name: "FREE RE-SPIN ×2", kind: "spins", spins: 2, amount: 0, windowMs: 120, jackpot: false });
    game.state.skill = { tiers: tiers.length ? tiers : undefined, finale: true, reason: "jackpot", boost: true };
    f.selector = "jackpot";
    game.state.message = "JACKPOT CHANCE! Slam STOP on the flashing prize!";
    note("JACKPOT_STAGE");
    UI.render();
    if (UI.startSkill) UI.startSkill();
    var sp = document.getElementById("skillPanel");
    if (sp) { sp.classList.remove("gbSlideIn"); void sp.offsetWidth; sp.classList.add("gbSlideIn"); }
  }
  var PIP_POS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function dieFace(n) {
    if (n == null || !(n >= 1 && n <= 6)) return '<span class="gbQ">?</span>';
    var on = PIP_POS[n], cells = "";
    for (var i = 0; i < 9; i++) cells += '<i class="' + (on.indexOf(i) >= 0 ? "p" : "") + '"></i>';
    return '<span class="gbFace" data-n="' + n + '">' + cells + '</span><b class="gbDieN">' + n + '</b>';
  }
  function showDice(n) {
    var hub = $("wheelHub"); if (!hub) return;
    var lab = hub.querySelector(".bfDieNum");
    if (!lab) { lab = document.createElement("div"); lab.className = "bfDieNum"; hub.appendChild(lab); }
    lab.innerHTML = dieFace(n);
    lab.dataset.n = n == null ? "" : String(n);
    var idle = $("diceIdle"); if (idle) idle.style.visibility = "hidden";
    var cyl = $("diceCyl"); if (cyl) cyl.style.visibility = "hidden";
  }
  function rollDiceAnim(final, done) {
    B.busy = true; paint();
    var k = 0, n = 8;
    (function tick() {
      k++;
      showDice(1 + Math.floor(Math.random() * 6));
      tone(700 + k * 40, 0.03, "square", 0.08);
      if (k < n) setTimeout(tick, 55 + k * 12);
      else { showDice(final); clunk(); B.busy = false; done(); }
    })();
  }
  // OLL-434: tile-by-tile chase light as the marker hops square by square.
  function chaseLight(step, last) {
    var lab = document.querySelector('#archBoard .atile[data-step="' + step + '"]');
    var slab = document.querySelector('.gpSlab[data-step="' + step + '"]');
    [lab, slab].forEach(function (el) {
      if (!el) return;
      el.classList.remove("gpChase"); void el.getBoundingClientRect(); el.classList.add("gpChase");
      if (last) el.classList.add("gpChaseLast"); else el.classList.remove("gpChaseLast");
      setTimeout(function () { el.classList.remove("gpChase", "gpChaseLast"); }, last ? 520 : 300);
    });
    B.chaseLights = (B.chaseLights || 0) + 1;
  }
  function moveMarker(steps, done) {
    var b = B.board; var i = 0;
    b.passedGate = false;
    (function step() {
      if (!B.board) return;
      if (i >= steps) { done(); return; }
      i++;
      var from = b.pos;
      b.pos = b.pos % N_TILES + 1;
      b.visited[b.pos] = true;
      // mechanical pip / clack on every square, pitch climbing tile by tile (OLL-434 chase)
      var chaseF = 980 * Math.pow(2, (i - 1) / 12);
      tone(chaseF, 0.03, "square", 0.15);
      tone(380 + i * 30, 0.04, "triangle", 0.16);
      chaseLight(b.pos, i === steps);
      var passing = from === GATE && i < steps; // stepped off the gate without stopping on it
      if (from === GATE) { b.passedGate = true; }
      if (passing) {
        b.passedGate = true;
        game.state.message = "PAST THE GATE! KEEP GOING!";
        var m = $("message"); if (m) { m.classList.remove("gbPast"); void m.offsetWidth; m.classList.add("gbPast"); setTimeout(function () { m.classList.remove("gbPast"); }, 900); }
        var g = document.querySelector('#archBoard .atile[data-step="11"]');
        if (g) { g.classList.remove("gbGateFlash"); void g.offsetWidth; g.classList.add("gbGateFlash"); setTimeout(function () { g.classList.remove("gbGateFlash"); }, 700); }
        note("PAST_GATE");
      }
      paintTiles();
      setTimeout(step, 160);
    })();
  }
  function b_rollsLeftText() { return false; }
  // OLL-424: Site Foreman Pursuit Tension — within 3 slabs AHEAD (clockwise) of SITE FOREMAN!, his slab pulses red/amber + low hum.
  var foremanHumAt = 0;
  function foremanAhead() {
    var b = B.board; if (!b || phase() !== "feature") return 0;
    var d = (17 - b.pos + N_TILES) % N_TILES;
    return d >= 1 && d <= 3 ? d : 0;
  }
  // HI / LO ladder lamps: HOLD 1 (HI) and HOLD 2 (LO) alternate every 220 ms, slowing to 320 ms after 3 s untouched.
  var hiloFlash = { timer: 0, lit: 0, t0: 0 };
  function hiloFlashStep() {
    hiloFlash.timer = 0;
    var st = uiState();
    if (st !== "DICE_WITH_DEATH" && st !== "BOARD_HILO") { stopHiloFlash(); return; }
    hiloFlash.lit = 1 - hiloFlash.lit;
    $("hold0").classList.toggle("bfHiloLit", hiloFlash.lit === 0);
    $("hold1").classList.toggle("bfHiloLit", hiloFlash.lit === 1);
    tone(semi(hiloFlash.lit === 0 ? 980 : 660, PITCH.hilo), 0.04, "square", 0.08);
    var gap = Math.min(320, 220 + Math.max(0, Date.now() - hiloFlash.t0 - 3000) / 30);
    hiloFlash.timer = setTimeout(hiloFlashStep, gap);
  }
  function stopHiloFlash() {
    clearTimeout(hiloFlash.timer); hiloFlash.timer = 0;
    ["hold0", "hold1"].forEach(function (id) { var e = $(id); if (e) e.classList.remove("bfHiloLit"); });
  }
  function syncHiloFlash() {
    var st = uiState();
    if (st === "DICE_WITH_DEATH" || st === "BOARD_HILO") { if (!hiloFlash.timer) { hiloFlash.t0 = Date.now(); hiloFlash.timer = setTimeout(hiloFlashStep, 220); } }
    else if (hiloFlash.timer) stopHiloFlash();
  }

  // Idle attract-mode lamp chase: after ~20 s with no input on Level 1/2, a slow chase runs round the top glass + button deck.
  var attract = { last: Date.now(), on: false, timer: 0, i: 0, lamps: [] };
  function attractLamps() {
    var list = [];
    Array.prototype.forEach.call(document.querySelectorAll("#bsTrail i"), function (e) { list.push(e); });
    ["hold0", "hold1", "hold2", "collectBtn", "exchangeBtn", "cancelBtn", "spinBtn"].forEach(function (id) { if ($(id)) list.push($(id)); });
    Array.prototype.forEach.call(document.querySelectorAll("#bsFragDots i"), function (e) { list.push(e); });
    return list;
  }
  function attractStep() {
    if (!attract.on) return;
    var L = attract.lamps, n = L.length; if (!n) return;
    L.forEach(function (e, k) {
      var d = (attract.i - k + n) % n;
      e.classList.toggle("bfChase", d === 0);
      e.classList.toggle("bfChaseTail", d === 1 || d === 2);
    });
    attract.i = (attract.i + 1) % n;
    attract.timer = setTimeout(attractStep, 120);
  }
  function attractStop() {
    attract.last = Date.now();
    if (!attract.on) return;
    attract.on = false; clearTimeout(attract.timer);
    attract.lamps.forEach(function (e) { e.classList.remove("bfChase", "bfChaseTail"); });
    document.body.classList.remove("bfAttract");
  }
  function attractCheck() {
    if (attract.on) return;
    var st = uiState();
    var ok = (st === "BASE_IDLE" || st === "BOARD_READY") && !document.hidden && $("ownerOverlay").hidden;
    if (ok && Date.now() - attract.last >= 20000) {
      attract.on = true; attract.i = 0; attract.lamps = attractLamps();
      document.body.classList.add("bfAttract");
      B.attractRuns = (B.attractRuns || 0) + 1;
      attractStep();
    }
  }
  ["pointerdown", "keydown", "touchstart", "wheel"].forEach(function (t) { window.addEventListener(t, attractStop, true); });
  setInterval(attractCheck, 1000);
  B.attract = attract;

  function paintForeman() {
    var d = foremanAhead();
    var el = document.querySelector('#archBoard .atile[data-step="17"]');
    var slab = document.querySelector('.gpSlab[data-step="17"]');
    [el, slab].forEach(function (x) { if (!x) return; x.classList.toggle("gpForemanWarn", d > 0); if (d > 0) x.setAttribute("data-ahead", String(d)); else x.removeAttribute("data-ahead"); });
    document.body.classList.toggle("bfForemanNear", d > 0);
    B.foremanAhead = d;
    if (d > 0 && B.board && B.board.mode === "ready" && Date.now() - foremanHumAt > 2600) {
      foremanHumAt = Date.now();
      tone(92, 0.5, "sine", 0.07, 0, 70); tone(87, 0.5, "sine", 0.05, 0.05, 66);
    }
  }
  function ratioCfg() { try { return wallet.ratioConfig(); } catch (e) { return { boardRollCap: 5, gateBonus: 1000, id: "classic" }; } }
  function rollBoard(free) {
    if (phase() !== "feature" || !B.board || B.board.mode !== "ready" || B.busy) return;
    var b0 = B.board;
    if (free === true) b0.freeRolls = (b0.freeRolls || 0) + 1;
    else {
      if ((b0.rollsUsed || 0) >= (b0.rollCap || 5)) { endRolls(b0); return; }
      b0.rollsUsed = (b0.rollsUsed || 0) + 1;
    }
    note("ROLL " + b0.rollsUsed + "/" + b0.rollCap + (free === true ? " FREE" : ""));
    var d = B.forceDice || (1 + Math.floor(Math.random() * 6)); B.forceDice = 0;
    B.board.mode = "moving";
    game.state.message = "ROLLING THE DICE…";
    rollDiceAnim(d, function () {
      if (!B.board) return;
      B.board.dice = d; if (feat()) feat().dice = d;
      B.busy = true; paint();
      moveMarker(d, function () { B.busy = false; resolveTile(d); });
    });
  }
  function shieldSave(b, what) {
    if (!b.tea) return false;
    b.tea = false;
    b.mode = "ready"; document.body.classList.remove("bfDeath");
    game.state.message = "☕ TEA BREAK SAVED YOU FROM " + what + "! — COLLECT OR ROLL DICE";
    note("TEA_SAVE " + what);
    return true;
  }
  function bust(what) {
    note("BUST " + what);
    exitBoard(what + " BUST! BACK TO REELS", false);
    flashBust();
  }
  function giveKey(b, src) {
    b.keys = Math.min(3, b.keys + 1);
    tone(1320, 0.12, "triangle", 0.22); tone(1760, 0.16, "triangle", 0.18, 0.1);
    if (b.keys >= 3) { game.state.message = "3 GOLD KEYS! GOLD VAULT OPEN — WHEEL STAGE!"; note("KEYS_3"); openJackpot(); paint(); return true; }
    b.mode = "ready";
    game.state.message = src + " GOLD KEY! " + b.keys + "/3 KEYS — COLLECT OR ROLL DICE";
    return false;
  }
  function moveBack(steps, done) {
    var b = B.board; var i = 0;
    b.passedGate = false;
    (function step() {
      if (!B.board) return;
      if (i >= steps) { done(); return; }
      i++;
      b.pos = (b.pos - 2 + N_TILES) % N_TILES + 1;
      b.visited[b.pos] = true;
      tone(900, 0.025, "square", 0.12); tone(300, 0.04, "triangle", 0.14);
      paintTiles();
      setTimeout(step, 200);
    })();
  }
  // OLL-434: coin-tray pot rattle + bold floating "+500!" pop over the centre panel on cash tiles.
  function coinRattle(big) {
    for (var k = 0; k < (big ? 9 : 6); k++) {
      var w = k * 0.045 + Math.random() * 0.02;
      tone(2400 + Math.random() * 1800, 0.035, "square", 0.07, w);
      tone(5200 + Math.random() * 1500, 0.02, "triangle", 0.04, w + 0.01);
    }
    tone(180, 0.12, "triangle", 0.3, 0, 90);
  }
  function cashHit(amt) {
    coinRattle(amt >= 350);
    if (amt >= 350) hapticKnock();
    var host = $("loopInner"); if (!host) return;
    var old = host.querySelector(".gpCashPop"); if (old) old.remove();
    var pop = document.createElement("div");
    pop.className = "gpCashPop" + (amt >= 500 ? " big" : "");
    pop.setAttribute("aria-hidden", "true");
    pop.textContent = "+" + amt + "!";
    host.appendChild(pop);
    B.cashPops = (B.cashPops || 0) + 1;
    setTimeout(function () { if (pop.parentNode) pop.remove(); }, 1500);
  }
  function resolveTile(d) {
    var b = B.board; if (!b) return;
    var t = TILES[b.pos];
    var passed = b.passedGate;
    if (feat()) feat().rolls = (feat().rolls || 0) + 1;
    note("LAND " + b.pos + " " + t.kind);
    var pre = passed && b.pos !== GATE ? "PAST THE GATE! " : "";
    if (t.kind === "cash") { addPot(t.amt); b.mode = "ready"; game.state.message = pre + "LANDED +" + t.amt + "! POT " + pot() + " — COLLECT OR ROLL DICE"; tone(880, 0.12, "triangle", 0.2); cashHit(t.amt); }
    else if (t.kind === "start") { b.mode = "ready"; game.state.message = pre + "BACK ON START — COLLECT OR ROLL DICE"; }
    else if (t.kind === "pint") {
      addPot(150); b.mode = "ready";
      game.state.message = pre + "PINT AT THE LOCAL! +150 TKNS + FREE ROLL 🎲";
      tone(880, 0.12, "triangle", 0.2); note("PINT_LOCAL " + pot());
      UI.render(); paint();
      B.busy = true;
      setTimeout(function () { B.busy = false; if (B.board === b && b.mode === "ready" && phase() === "feature") rollBoard(true); else paint(); }, 1100);
      return;
    }
    else if (t.kind === "cashin") { addPot(350); b.mode = "ready"; game.state.message = pre + "CASH IN HAND! +350 TKNS · POT " + pot() + " — COLLECT OR ROLL DICE"; tone(880, 0.12, "triangle", 0.2); cashHit(350); }
    else if (t.kind === "van") {
      var vb = pot(); addPot(-Math.min(150, vb)); b.mode = "ready";
      game.state.message = pre + "DODGY VAN REPAIR! -150 TKNS" + (vb < 150 ? " (POT " + vb + " → 0)" : "") + " · POT " + pot() + " — COLLECT OR ROLL DICE";
      tone(220, 0.25, "sawtooth", 0.14, 0, 110); note("DODGY_VAN " + vb + "->" + pot());
    }
    else if (t.kind === "wrong" && b.fromBack) {
      b.mode = "ready"; game.state.message = "WRONG HOUSE AGAIN! — COLLECT OR ROLL DICE";
    }
    else if (t.kind === "wrong") {
      b.mode = "moving";
      game.state.message = "WRONG HOUSE! BACK 2 STEPS!"; note("WRONG_HOUSE");
      tone(520, 0.12, "square", 0.12, 0, 300);
      UI.render(); paint();
      B.busy = true; moveBack(2, function () { B.busy = false; b.fromBack = true; resolveTile(b.dice || d); b.fromBack = false; });
      return;
    }
    else if (t.kind === "tea") { b.tea = true; b.mode = "ready"; hapticKnock(); game.state.message = pre + "☕ TEA BREAK! SHIELD ON — COLLECT OR ROLL DICE"; tone(990, 0.14, "sine", 0.2); }
    else if (t.kind === "key") {
      if (b.taken[b.pos]) { b.mode = "ready"; game.state.message = pre + "KEY ALREADY TAKEN — COLLECT OR ROLL DICE"; }
      else { b.taken[b.pos] = true; if (giveKey(b, pre + "GOT A")) { UI.render(); return; } }
    }
    else if (t.kind === "mystery") {
      startMystery(b);
      return;
    }
    else if (t.kind === "round" || t.kind === "speeding" || t.kind === "maint") {
      var fine = t.kind === "round" ? 50 : t.kind === "speeding" ? 100 : 180;
      var fineName = t.kind === "round" ? "BUY A ROUND YA TIGHT GIT!" : t.kind === "speeding" ? "SPEEDING TICKET!" : "CHILD MAINTENANCE!";
      if (b.tea) { shieldSave(b, fineName.replace("!", "")); b.passedGate = false; UI.render(); paint(); return; }
      startFineGamble(b, fine, fineName, pre);
      return;
      game.state.message = pre + fineName + " -" + fine + " TKNS" + (fb4 < fine ? " (POT " + fb4 + " → 0)" : "") + " · POT " + pot() + " — COLLECT OR ROLL DICE";
      tone(260, 0.25, "sawtooth", 0.14, 0, 120); note("FINE " + t.kind + " " + fb4 + "->" + pot());
    }
    else if (t.kind === "rumbled") {
      if (b.tea) { shieldSave(b, "RUMBLED!"); b.passedGate = false; UI.render(); paint(); return; }
      startFineGamble(b, 90, "YOU'VE BEEN RUMBLED!", pre);
      return;
      game.state.message = pre + "YOU'VE BEEN RUMBLED! -90 TKNS" + (before < 90 ? " (POT " + before + " → 0)" : "") + " · POT " + pot() + " — COLLECT OR ROLL DICE";
      tone(300, 0.25, "sawtooth", 0.14, 0, 140); note("RUMBLED " + before + "->" + pot());
    }
    else if (t.kind === "repeat") {
      b.mode = "ready";
      game.state.message = pre + "REPEAT CHANCE! ROLL AGAIN 🎲";
      tone(1040, 0.1, "triangle", 0.2); tone(1320, 0.12, "triangle", 0.2, 0.1);
      note("REPEAT_CHANCE");
      b.passedGate = false;
      UI.render(); paint();
      B.busy = true;
      setTimeout(function () { B.busy = false; if (B.board === b && b.mode === "ready" && phase() === "feature") { rollBoard(true); } else paint(); }, 1100);
      return;
    }
    else if (t.kind === "boost") {
      b.mode = "moving"; game.state.message = "+2 STEPS! TURBO BOOST!"; paint();
      B.busy = true; moveMarker(2, function () { B.busy = false; resolveTile(b.dice || d); }); return;
    }
    else if (t.kind === "gate" && b.fromBack) {
      b.mode = "ready";
      game.state.message = "BACK ONTO WHEEL GATE — NEEDS AN EXACT ROLL FROM BEFORE IT! COLLECT OR ROLL DICE";
      note("GATE_BACKSTEP");
    }
    else if (t.kind === "gate") {
      var gateBonus = ratioCfg().gateBonus;
      addPot(gateBonus);
      game.state.message = "WINNER 🥇 +" + gateBonus.toLocaleString("en-GB") + " TKNS + SPIN THE WHEEL!!"; note("WHEEL_GATE +" + gateBonus + " pot " + pot());
      tone(880, 0.12, "triangle", 0.22); tone(1175, 0.12, "triangle", 0.22, 0.12); tone(1568, 0.25, "triangle", 0.24, 0.24);
      UI.render(); paint();
      B.busy = true;
      announceWheelGate(b); hapticKnock(); setTimeout(hapticKnock, 180);
      setTimeout(function () { B.busy = false; if (B.board === b && phase() === "feature") openJackpot(); paint(); }, 1500 + 1100);
      return;
    }
    else if (t.kind === "foreman") {
      if (!shieldSave(b, "THE FOREMAN")) { bust("FOREMAN!"); UI.render(); paint(); return; }
    }
    else if (t.kind === "death") {
      b.mode = "death"; B.deathFrom = b.dice || d;
      document.body.classList.add("bfDeath");
      game.state.message = pre + t.name + " — ON " + B.deathFrom + "! HI ▲ OR LO ▼";
      note("DICE_WITH_DEATH " + B.deathFrom);
    }
    b.passedGate = false;
    UI.render(); paint();
  }
  function continueHilo() {
    var b = B.board;
    if (!b || B.busy || b.mode !== "hilo") return;
    b.mode = "ready";
    document.body.classList.remove("bfDeath");
    game.state.message = "HI-LO WIN KEPT — COLLECT OR ROLL DICE";
    note("HILO continue");
    UI.render(); paint();
  }
  B.continueHilo = continueHilo;
  function hiLo(dir) {
    var b = B.board; if (!b || B.busy) return;
    if (b.mode !== "death" && b.mode !== "hilo") return;
    // OLL-430: "death" = first forced Dice with Death guess; "hilo" = survived, streak still open.
    var death = b.mode === "death" || b.mode === "hilo";
    var from = b.mode === "death" ? B.deathFrom : b.dice;
    var next = 1 + Math.floor(Math.random() * 6), tries = 0;
    while (next === from && tries++ < 12) next = 1 + Math.floor(Math.random() * 6);
    if (B.forceNext) { next = B.forceNext; B.forceNext = 0; }
    note("CALL " + dir + " from " + from);
    rollDiceAnim(next, function () {
      if (!B.board) return;
      b.dice = next; if (feat()) feat().dice = next;
      var win = dir === "hi" ? next > from : next < from;
      if (win) {
        pitchWin("hilo");
        // Stay in the gamble: keep guessing HI/LO, or press PLAY / pull the arm to continue the board.
        b.mode = "hilo"; B.deathFrom = next;
        document.body.classList.add("bfDeath");
        game.state.message = "SURVIVED! " + from + " → " + next + " — KEEP GUESSING HI/LO OR PRESS PLAY TO CONTINUE";
        note("HILO win streak");
      } else if (death && b.tea) {
        b.tea = false; b.mode = "ready"; document.body.classList.remove("bfDeath");
        game.state.message = from + " → " + next + " … ☕ TEA BREAK SAVED YOU!";
      } else if (death && game.state.extraLife) {
        game.state.extraLife = false; b.mode = "ready"; document.body.classList.remove("bfDeath");
        game.state.message = from + " → " + next + " … ♥ EXTRA LIFE SAVED YOU!";
      } else if (death) {
        note("BUST");
        exitBoard("BUST! BACK TO REELS", false);
        flashBust();
      } else { pitchLose("hilo"); b.mode = "ready"; game.state.message = "HI-LO LOSE — COLLECT OR ROLL DICE"; }
      UI.render(); paint();
    });
  }
  function flashBust() {
    var m = $("message"); m.classList.remove("bust"); void m.offsetWidth; m.classList.add("bust");
    tone(300, 0.4, "sawtooth", 0.15, 0, 100);
    setTimeout(function () { m.classList.remove("bust"); }, 1400);
  }
  // ---------- OLL-420: Level 2 gambles — fast-flashing YES/NO fine dodge + ON'T BLAG 50/50 SLAM STOP Mystery Selector ----------
  var G = { kind: null, timer: 0, lit: 0, fine: 0, name: "", pre: "", boxes: [], result: null };
  // OLL-424: rising-pitch ladder. Each consecutive win/dodge climbs a semitone; a miss drops a fifth.
  var PITCH = { fine: 0, mystery: 0, hilo: 0 };
  B.pitch = PITCH;
  function semi(base, n) { return base * Math.pow(2, n / 12); }
  function pitchWin(k) { PITCH[k] = Math.min(12, (PITCH[k] || 0) + 1); }
  function pitchLose(k) { PITCH[k] = (PITCH[k] || 0) - 7; }
  B.gamble = G;
  var TEASERS = ["8,000 🥇 LIFE'S A LOTTERY", "JACKPOT · 1,000", "👑 VIP CLUB PASS", "MEGA WIN · 500", "🎟️ WEEKEND PASS"];
  function hideGamble() {
    clearInterval(G.timer); G.timer = 0;
    var ov = $("l2Gamble"); if (ov) ov.remove();
    document.body.classList.remove("l2FineOpen", "l2MysteryOpen");
  }
  function gambleOverlay() {
    var host = $("loopInner"); if (!host) return null;
    var ov = $("l2Gamble");
    if (!ov) { ov = document.createElement("div"); ov.id = "l2Gamble"; ov.className = "l2Gamble"; host.appendChild(ov); }
    // OLL-422: the ON'T BLAG mystery selector gets a wider stage (moved onto the board) so every box label fits unclipped.
    if (G.kind === "mystery") {
      var lg = host.closest(".loopGrid");
      if (lg && ov.parentNode !== lg) lg.appendChild(ov);
    } else if (ov.parentNode !== host) host.appendChild(ov);
    return ov;
  }
  function startFineGamble(b, fine, name, pre) {
    hideGamble();
    G.kind = "fine"; G.fine = fine; G.name = name; G.pre = pre || ""; G.lit = Math.random() < 0.5 ? 0 : 1; G.result = null;
    b.mode = "fine"; b.passedGate = false;
    document.body.classList.add("l2FineOpen");
    game.state.message = (pre || "") + name + " -" + fine + " TKNS? FAST YES / NO — HIT STOP ON YES TO DODGE!";
    note("FINE_GAMBLE " + name);
    paintGamble();
    G.timer = setInterval(function () {
      if (!B.board || B.board.mode !== "fine") { clearInterval(G.timer); G.timer = 0; return; }
      G.lit = 1 - G.lit;
      paintGamble();
      tone(semi(G.lit === 0 ? 1180 : 760, PITCH.fine), 0.035, "square", 0.12);
    }, 110 + Math.floor(Math.random() * 21)); // YES / NO: fast 110-130 ms reflex flash
    UI.render(); paint();
  }
  function lockFine() {
    var b = B.board; if (!b || b.mode !== "fine" || G.kind !== "fine") return;
    if (!G.frozen) {
      // crisp dramatic freeze on STOP before the YES / NO outcome is revealed
      G.frozen = true; clearInterval(G.timer); G.timer = 0;
      var ovF = $("l2Gamble"); if (ovF) ovF.classList.add("l2Frozen");
      hapticKnock();
      setTimeout(function () { G.frozen = false; lockFine(); }, 80 + Math.floor(Math.random() * 21));
      return;
    }
    var yes = B.forceFineLamp ? B.forceFineLamp === "yes" : G.lit === 0; B.forceFineLamp = null;
    clearInterval(G.timer); G.timer = 0;
    var fb4 = pot();
    if (yes) { pitchWin("fine");
      b.mode = "ready";
      game.state.message = "YES — DODGED IT! " + G.name + " escaped free · POT " + pot() + " — COLLECT OR ROLL DICE";
      tone(880, 0.1, "triangle", 0.22); tone(1320, 0.14, "triangle", 0.2, 0.1); tone(1760, 0.2, "triangle", 0.18, 0.22);
      note("FINE_DODGED " + G.name);
      G.result = "yes";
    } else {
      addPot(-Math.min(G.fine, fb4)); b.mode = "ready";
      game.state.message = "NO — PAY FINE! " + G.name + " -" + G.fine + " TKNS" + (fb4 < G.fine ? " (POT " + fb4 + " → 0)" : "") + " · POT " + pot() + " — COLLECT OR ROLL DICE";
      tone(260, 0.25, "sawtooth", 0.14, 0, 120);
      note("PAY FINE " + G.fine + " " + fb4 + "->" + pot());
      pitchLose("fine");
      G.result = "no";
    }
    b.passedGate = false;
    showGambleResult(yes ? "YES — DODGED IT!" : "NO — PAY FINE!", yes ? "good" : "bad");
    UI.render(); paint();
  }
  function mysteryBoxes() {
    var teaser = TEASERS[Math.floor(Math.random() * TEASERS.length)];
    var good = [
      { id: "bonus", label: "+250 BONUS TKNS", good: true },
      { id: "shield", label: "TEA BREAK SHIELD ☕", good: true },
      { id: "roll", label: "FREE ROLL +150 🎲", good: true },
      { id: "top", label: "+400 TOP PRIZE", sub: teaser, good: true }
    ];
    var bad = [
      { id: "robbed", label: "ROBBED!", sub: "POT HALVED", good: false },
      { id: "scammed", label: "SCAMMED!", sub: "-150 TKNS", good: false },
      { id: "bust", label: "HI-LO BUST!", sub: "POT WIPED", good: false },
      { id: "lose", label: "LOSE!", sub: "-100 TKNS", good: false }
    ];
    var boxes = [];
    for (var i = 0; i < 4; i++) { boxes.push(good[i]); boxes.push(bad[i]); }
    var rot = Math.floor(Math.random() * 8);
    G.teaser = teaser;
    return boxes.slice(rot).concat(boxes.slice(0, rot));
  }
  function startMystery(b) {
    hideGamble();
    G.kind = "mystery"; G.boxes = mysteryBoxes(); G.lit = Math.floor(Math.random() * 8); G.result = null;
    G.forceBox = B.forceMysteryBox || null; B.forceMysteryBox = null;
    b.mode = "mystery"; b.passedGate = false;
    document.body.classList.add("l2MysteryOpen");
    game.state.message = "ON'T BLAG MYSTERY! 50/50 — HIT SLAM STOP ON THE LIT BOX!";
    note("MYSTERY_OPEN");
    paintGamble();
    G.timer = setInterval(function () {
      if (!B.board || B.board.mode !== "mystery") { clearInterval(G.timer); G.timer = 0; return; }
      G.lit = (G.lit + 1) % 8;
      paintGamble();
      tone(semi(G.boxes[G.lit].good ? 1240 : 700, PITCH.mystery), 0.035, "square", 0.11);
    }, 90 + Math.floor(Math.random() * 21)); // ON'T BLAG: 90-110 ms chase
    UI.render(); paint();
  }
  function lockMystery() {
    var b = B.board; if (!b || b.mode !== "mystery" || G.kind !== "mystery") return;
    if (!G.frozen) {
      // SLAM STOP: chase halts on the lit box, crisp 80-120 ms freeze, then the reveal
      G.frozen = true; clearInterval(G.timer); G.timer = 0;
      var ovM = $("l2Gamble"); if (ovM) ovM.classList.add("l2Frozen");
      hapticKnock();
      setTimeout(function () { G.frozen = false; lockMystery(); }, 100 + Math.floor(Math.random() * 21));
      return;
    }
    clearInterval(G.timer); G.timer = 0;
    if (G.forceBox) { var fi = -1; G.boxes.forEach(function (x, k) { if (x.id === G.forceBox) fi = k; }); if (fi >= 0) G.lit = fi; G.forceBox = null; }
    var box = G.boxes[G.lit];
    if (box.good) pitchWin("mystery"); else pitchLose("mystery");
    note("MYSTERY_SLAM " + box.id);
    G.result = box.id;
    var before = pot(), msg = "", cls = box.good ? "good" : "bad", exit = false, freeRoll = false;
    if (box.id === "bonus") { addPot(250); msg = "ON'T BLAG: +250 BONUS TKNS! POT " + pot(); }
    else if (box.id === "shield") { b.tea = true; msg = "ON'T BLAG: ☕ TEA BREAK SHIELD ON!"; }
    else if (box.id === "roll") { addPot(150); freeRoll = true; msg = "ON'T BLAG: FREE ROLL +150 🎲 POT " + pot(); }
    else if (box.id === "top") { addPot(400); msg = "ON'T BLAG: +400 TOP PRIZE BOOST! POT " + pot(); }
    else if (box.id === "robbed") { addPot(-Math.ceil(before / 2)); msg = "ROBBED! POT HALVED " + before + " → " + pot(); }
    else if (box.id === "scammed") { addPot(-Math.min(150, before)); msg = "SCAMMED! -150 TKNS · POT " + pot(); }
    else if (box.id === "lose") { addPot(-Math.min(100, before)); msg = "LOSE! -100 TKNS · POT " + pot(); }
    else if (box.id === "bust") {
      if (b.tea) { b.tea = false; msg = "HI-LO BUST! … ☕ TEA BREAK SHIELD SAVED YOUR POT!"; cls = "good"; note("TEA_SAVE BUST"); }
      else { exit = true; }
    }
    b.mode = "ready"; b.passedGate = false;
    if (box.good) { tone(880, 0.1, "triangle", 0.22); tone(1320, 0.14, "triangle", 0.2, 0.1); }
    else tone(240, 0.3, "sawtooth", 0.15, 0, 110);
    if (exit) {
      showGambleResult("HI-LO BUST! POT WIPED", "bad");
      exitBoard("HI-LO BUST! POT WIPED — BACK TO REELS", false);
      flashBust();
      UI.render(); paint();
      return;
    }
    game.state.message = msg + " — COLLECT OR ROLL DICE";
    showGambleResult(box.label + (box.sub && box.id !== "top" ? " " + box.sub : ""), cls);
    UI.render(); paint();
    if (freeRoll) {
      B.busy = true;
      setTimeout(function () { B.busy = false; if (B.board === b && b.mode === "ready" && phase() === "feature") rollBoard(true); else paint(); }, 1300);
    }
  }
  function showGambleResult(text, cls) {
    var ov = $("l2Gamble");
    document.body.classList.remove("l2FineOpen", "l2MysteryOpen");
    G.kind = null;
    if (!ov) return;
    ov.className = "l2Gamble l2Result " + cls;
    ov.innerHTML = '<b class="l2ResTxt"></b>';
    ov.querySelector(".l2ResTxt").textContent = text;
    setTimeout(function () { if (ov.parentNode && ov.classList.contains("l2Result")) ov.remove(); }, 1500);
  }
  function paintGamble() {
    var b = B.board; if (!b) return;
    if (!(G.kind === "fine" && b.mode === "fine") && !(G.kind === "mystery" && b.mode === "mystery")) return;
    var ov = gambleOverlay(); if (!ov) return;
    if (G.kind === "fine") {
      if (!ov.querySelector(".l2Yes")) {
        ov.className = "l2Gamble l2Fine";
        ov.innerHTML = '<span class="l2FineName"></span><div class="l2Lamps"><b class="l2Lamp l2Yes">YES<small>DODGE!</small></b><b class="l2Lamp l2No">NO<small>PAY FINE!</small></b></div><span class="l2Cue">HIT STOP!</span>';
        ov.onclick = function (e) { e.stopPropagation(); lockFine(); };
      }
      ov.querySelector(".l2FineName").textContent = G.name.replace(" YA TIGHT GIT!", "!").replace("YOU'VE BEEN ", "") + " -" + G.fine;
      ov.querySelector(".l2Yes").classList.toggle("lit", G.lit === 0);
      ov.querySelector(".l2No").classList.toggle("lit", G.lit === 1);
    } else {
      if (!ov.querySelector(".l2Box")) {
        ov.className = "l2Gamble l2Mystery";
        ov.innerHTML = '<span class="l2MysTitle">🎁 ON\'T BLAG · MYSTERY</span><div class="l2Boxes">' + G.boxes.map(function (x, i) {
          return '<b class="l2Box ' + (x.good ? "good" : "bad") + '" data-i="' + i + '"><span></span><small></small></b>';
        }).join("") + '</div><span class="l2Cue">SLAM STOP!</span>';
        Array.prototype.forEach.call(ov.querySelectorAll(".l2Box"), function (el, i) {
          el.querySelector("span").textContent = G.boxes[i].label;
          el.querySelector("small").textContent = G.boxes[i].sub || "";
        });
        ov.onclick = function (e) { e.stopPropagation(); lockMystery(); };
      }
      Array.prototype.forEach.call(ov.querySelectorAll(".l2Box"), function (el, i) { el.classList.toggle("lit", i === G.lit); });
      fitMystery(ov);
    }
  }
  function fitMystery(ov) {
    var host = $("loopInner"), lg = ov && ov.parentNode;
    if (!host || !lg || lg === host || !lg.classList.contains("loopGrid")) return;
    var a = host.getBoundingClientRect(), L = lg.getBoundingClientRect();
    if (!a.width || !a.height) return;
    var wide = Math.min(innerWidth < 800 ? 64 : 62, Math.max(0, (L.width - a.width) / 2 - 6));
    var vy = innerWidth < 800 ? (innerHeight < 700 ? 30 : 16) : 14;
    vy = Math.min(vy, Math.max(0, (L.height - a.height) / 2 - 4));
    ov.style.left = (a.left - L.left - lg.clientLeft - wide) + "px";
    ov.style.right = "auto"; ov.style.width = (a.width + 2 * wide) + "px";
    ov.style.top = (a.top - L.top - lg.clientTop - vy) + "px";
    ov.style.bottom = "auto"; ov.style.height = (a.height + 2 * vy) + "px";
    ov.style.zIndex = "30";
  }
  window.addEventListener("resize", function () { var ov = $("l2Gamble"); if (ov && ov.classList.contains("l2Mystery")) setTimeout(function () { fitMystery(ov); }, 60); });
  B.lockGamble = function () { if (G.kind === "fine") lockFine(); else if (G.kind === "mystery") lockMystery(); };

  // OLL-424: Level 2 roll cap (Classic 5). When the counted rolls are used up and the board is waiting, the pot banks safely.
  function endRolls(b) {
    if (!b || B.board !== b) return;
    var p = pot();
    note("ROLL_CAP " + b.rollsUsed + "/" + b.rollCap + " pot " + p);
    exitBoard("🎲 " + b.rollCap + " ROLLS DONE — " + (p > 0 ? "POT " + p + " BANKED" : "BACK TO THE REELS"), true);
    UI.render(); paint();
  }
  function checkRollCap() {
    var b = B.board;
    if (!b || B.busy || phase() !== "feature" || b.mode !== "ready") return;
    if ((b.rollsUsed || 0) >= (b.rollCap || 5)) setTimeout(function () { if (B.board === b && !B.busy && b.mode === "ready" && phase() === "feature") endRolls(b); }, 1400);
  }
  function collectBoard() {
    if (phase() !== "feature" || !B.board || B.board.mode !== "ready") return;
    var p = pot();
    note("COLLECT " + p);
    exitBoard("COLLECTED " + p + " — BACK TO THE REELS", true);
    UI.render(); paint();
  }

  // ---------- view ----------
  function wantGlass() {
    var ph = phase();
    var featureish = ph === "feature" || ph === "skill";
    if (B.view === "peekGlass" && !featureish) return true;
    if (B.view === "peekReels" && featureish) return true;
    return featureish;
  }
  function syncView() {
    var g = wantGlass();
    var was = document.body.classList.contains("showGlass");
    document.body.classList.toggle("showGlass", g);
    var vt = $("viewToggle");
    if (vt) vt.textContent = g ? "↓ Reels" : "↑ Top Glass";
    if (was && !g) requestAnimationFrame(function () { drawAll(); });
  }
  $("viewToggle").addEventListener("click", function (e) {
    e.stopImmediatePropagation(); e.preventDefault();
    var ph = phase(), featureish = ph === "feature" || ph === "skill";
    var g = wantGlass();
    if (!featureish) B.view = g ? "auto" : "peekGlass";
    else B.view = g ? "peekReels" : "auto";
    syncView();
    if (!wantGlass()) requestAnimationFrame(drawAll);
  }, true);

  // ---------- buttons ----------
  function uiState() {
    var ph = phase();
    if (B.spinning) return "SPINNING";
    if (ph === "skill") return "SKILL";
    if (ph === "feature") {
      if (!B.board) startBoard();
      if (B.busy) return "BUSY";
      if (B.board.mode === "fine") return "FINE_GAMBLE";
      if (B.board.mode === "mystery") return "MYSTERY_SLAM";
      return B.board.mode === "death" ? "DICE_WITH_DEATH" : B.board.mode === "hilo" ? "BOARD_HILO" : B.board.mode === "ready" ? "BOARD_READY" : "BUSY";
    }
    if (B.busy) return "BUSY";
    if (ph === "hold") return "BASE_HOLD";
    if (ph === "win" || ph === "hilo") return "BASE_WIN_CHOICE";
    return "BASE_IDLE";
  }
  B.uiState = uiState;
  function setBtn(id, lit, label, cls) {
    var b = $(id); if (!b) return;
    b.disabled = !lit;
    b.classList.toggle("bfLit", !!lit);
    b.classList.toggle("bfDim", !lit);
    b.classList.remove("bfPulse", "bfHoldLit", "flash", "pulse", "ready");
    if (lit && cls) b.classList.add(cls);
    if (label != null) { var main = b.querySelector(".mfMain"); if (main) main.textContent = label; else b.textContent = label; }
  }
  function setStart(lit, word, sub) {
    var b = $("spinBtn");
    b.disabled = !lit;
    b.classList.toggle("bfLit", !!lit); b.classList.toggle("bfDim", !lit); b.classList.toggle("bfPulse", !!lit);
    b.classList.remove("pulse", "ready");
    var w = b.querySelector(".startWord"); if (w) w.textContent = word; else b.textContent = word;
    var s = b.querySelector(".spinSub"); if (s) s.textContent = sub;
  }
  function paintTiles() {
    var b = B.board;
    Array.prototype.forEach.call(document.querySelectorAll("#archBoard .atile[data-step]"), function (el) {
      var s = +el.dataset.step;
      var here = !!b && s === b.pos;
      el.classList.toggle("bfHere", here);
      el.classList.toggle("here", here);
      el.classList.toggle("on", false);
      el.classList.toggle("gbTrail", !!b && !here && !!b.visited[s]);
      el.classList.toggle("gbTaken", !!b && !!b.taken[s]);
    });
    var gp = $("gbPot"); if (gp) gp.textContent = String(b ? pot() : 0);
    var gs = $("gbShield"); if (gs) { gs.textContent = b && b.tea ? "☕ SHIELD ON" : "☕ NO SHIELD"; gs.classList.toggle("on", !!(b && b.tea)); }
    var vk = $("vaultKeys");
    if (vk) Array.prototype.forEach.call(vk.children, function (el) { el.classList.toggle("on", !!b && +el.dataset.k <= b.keys); });
    var vf = $("vaultFoot"); if (vf) vf.textContent = (b ? b.keys : 0) + " / 3 KEYS";
  }
  function paintStrip() {
    var st = game.snapshot();
    var t = Math.min(8, st.trail || 0);
    Array.prototype.forEach.call($("bsTrail").children, function (el, i) { el.classList.toggle("on", i < t); });
    $("bsTrailTxt").textContent = t + "/8";
    var f = st.fragments || 0, tg = st.fragTarget || 6;
    Array.prototype.forEach.call($("bsFragDots").children, function (el, i) { el.classList.toggle("on", i < f); });
    $("bsFragTxt").textContent = f + "/" + tg;
  }
  
  function paint() {
    var rerender = false;
    if (dropNudges()) rerender = true;
    if (!B.spinning && (game.state.orb || game.state.repeat)) { settleExtras(); rerender = true; }
    if (rerender) { UI.render(); }
    if (phase() === "feature" && !B.board) startBoard();
    if (phase() !== "feature" && phase() !== "skill" && B.board) { B.board = null; document.body.classList.remove("bfDeath"); hideGamble(); }
    var s = uiState();
    B.state = s;
    document.body.dataset.bandit = s;
    if (s !== "BASE_WIN_CHOICE") $("exchangeBtn").classList.remove("gbGood");
    if (s === "BASE_WIN_CHOICE") {
      var wa = winAmount();
      if (goodWin()) game.state.message = "WIN +" + wa + " — COLLECT OR EXCHANGE TO BOARD!";
    }
    var holds = ["hold0", "hold1", "hold2"];
    holds.forEach(function (id) { $(id).classList.remove("mf-hi", "mf-lo", "mf-nudge", "mf-hold"); });
    if (s === "BASE_IDLE" || s === "SPINNING" || s === "BUSY") {
      holds.forEach(function (id, i) { setBtn(id, false, "HOLD " + (i + 1)); });
      setBtn("collectBtn", false, "COLLECT"); setBtn("exchangeBtn", false, "EXCHANGE"); setBtn("cancelBtn", false, "CANCEL");
      setStart(s === "BASE_IDLE", "START", "SPIN");
    } else if (s === "BASE_HOLD") {
      holds.forEach(function (id, i) { setBtn(id, true, "HOLD " + (i + 1), "bfHoldLit"); $(id).classList.toggle("on", !!game.state.held[i]); });
      setBtn("collectBtn", false, "COLLECT"); setBtn("exchangeBtn", false, "EXCHANGE"); setBtn("cancelBtn", true, "CANCEL", "bfPulse");
      setStart(true, "START", "SPIN");
    } else if (s === "BASE_WIN_CHOICE") {
      holds.forEach(function (id, i) { setBtn(id, false, "HOLD " + (i + 1)); });
      setBtn("collectBtn", goodWin(), goodWin() ? "COLLECT +" + winAmount() : "COLLECT", "bfPulse");
      setBtn("exchangeBtn", goodWin(), "EXCHANGE", "bfPulse");
      $("exchangeBtn").classList.toggle("gbGood", goodWin());
      setBtn("cancelBtn", false, "CANCEL");
      setStart(true, "START", "COLLECT");
    } else if (s === "BOARD_READY") {
      holds.forEach(function (id, i) { setBtn(id, false, "HOLD " + (i + 1)); });
      // OLL-424: Level 2 COLLECT = BANK POT, lit only while there is a pot to bank.
      var canBank = pot() > 0;
      setBtn("collectBtn", canBank, canBank ? "BANK POT" : "COLLECT", "bfPulse");
      $("collectBtn").classList.toggle("bfBankPot", canBank);
      setBtn("exchangeBtn", false, "EXCHANGE"); setBtn("cancelBtn", false, "CANCEL");
      setStart(true, "ROLL", "DICE");
    } else if (s === "FINE_GAMBLE" || s === "MYSTERY_SLAM") {
      holds.forEach(function (id, i) { setBtn(id, false, "HOLD " + (i + 1)); });
      setBtn("collectBtn", false, "COLLECT"); setBtn("exchangeBtn", false, "EXCHANGE"); setBtn("cancelBtn", false, "CANCEL");
      setStart(true, s === "FINE_GAMBLE" ? "STOP" : "SLAM", s === "FINE_GAMBLE" ? "YES / NO" : "STOP");
      paintGamble();
    } else if (s === "DICE_WITH_DEATH" || s === "BOARD_HILO") {
      setBtn("hold0", true, "HI ▲"); $("hold0").classList.add("mf-hi");
      setBtn("hold1", true, "LO ▼"); $("hold1").classList.add("mf-lo");
      setBtn("hold2", false, "HOLD 3");
      setBtn("collectBtn", false, "COLLECT"); setBtn("exchangeBtn", false, "EXCHANGE"); setBtn("cancelBtn", false, "CANCEL");
      // First guess is forced. After a win, green PLAY continues the board.
      if (s === "BOARD_HILO") setStart(true, "PLAY", "CONTINUE");
      else setStart(false, "ROLL", "DICE");
    }
    if (s !== "BOARD_READY") $("collectBtn").classList.remove("bfBankPot");
    if (s === "BOARD_READY" && B.board && !B.busy) {
      var bl = Math.max(0, (B.board.rollCap || 5) - (B.board.rollsUsed || 0));
      var mm = $("message");
      if (mm && !/ROLLS LEFT/.test(game.state.message || "") && B.board.mode === "ready") {
        game.state.message = (game.state.message || "") + " · " + bl + " ROLL" + (bl === 1 ? "" : "S") + " LEFT";
      }
      checkRollCap();
    }
    paintForeman();
    syncHiloFlash();
    var lever = $("lever");
    var leverOk = s === "BASE_IDLE" || s === "BASE_HOLD" || s === "BOARD_READY" || s === "BASE_WIN_CHOICE" || s === "FINE_GAMBLE" || s === "MYSTERY_SLAM" || s === "BOARD_HILO";
    lever.classList.toggle("disabled", !leverOk);
    paintTiles(); paintStrip(); syncView();
    if (B.board && !B.busy) showDice(B.board.mode === "death" ? B.deathFrom : B.board.dice);
    else if (!B.board && !B.busy) showDice(null);
    var hub = $("wheelHub");
    if (hub) {
      var ml = hub.querySelector(".bfMode");
      if (!ml) { ml = document.createElement("div"); ml.className = "bfMode"; hub.appendChild(ml); }
      ml.textContent = s === "DICE_WITH_DEATH" ? "HI / LO" : "1–6 DICE";
    }
    var m = $("message");
    if (s === "BASE_IDLE" && /press s|pull the lever|nudges|^$/i.test((m.textContent || "").trim()) && !(window.OntGraftRealBandit && OntGraftRealBandit.nudgeMsgGuard())) m.textContent = "PULL ARM OR TAP START";
    if (/nudge/i.test(m.textContent) && !(window.OntGraftRealBandit && OntGraftRealBandit.nudgeMsgGuard())) m.textContent = "PULL ARM OR TAP START";
    if (window.OntGraftRealBandit && OntGraftRealBandit.paint) { try { OntGraftRealBandit.paint(); } catch (eRb) {} }
    if (phase() !== "skill") m.hidden = false;
    if (!document.body.classList.contains("showGlass")) fitReels();
    placeSpring();
  }

  // ---------- spring tucked at bottom of pull-arm slot ----------
  function placeSpring() {
    var lever = $("lever"), spring = $("leverSpring");
    if (!lever || !spring) return;
    var h = lever.clientHeight; if (!h) return;
    var p = (+lever.getAttribute("aria-valuenow") || 0) / 100;
    var rest = Math.max(16, Math.min(30, h * 0.16));
    var len = Math.max(7, rest * (1 - 0.6 * p));
    spring.style.setProperty("top", (h - 6 - len) + "px", "important");
    spring.style.setProperty("height", len + "px", "important");
  }
  new MutationObserver(placeSpring).observe($("lever"), { attributes: true, attributeFilter: ["aria-valuenow", "class"] });

  // ---------- input: capture everything on the deck, arm and reels ----------
  B.repaint = function () { UI.render(); paint(); };
  function act(id) {
    if (window.OntGraftRealBandit && OntGraftRealBandit.act) { var rbHandled = false; try { rbHandled = OntGraftRealBandit.act(id); } catch (eRb) {} if (rbHandled) { UI.render(); paint(); return; } }
    var s = uiState();
    if (id === "spinBtn") {
      if (s === "BOARD_HILO") return continueHilo();
      if (s === "FINE_GAMBLE") return lockFine();
      if (s === "MYSTERY_SLAM") return lockMystery();
      if (s === "BOARD_READY") return rollBoard();
      if (s === "BASE_WIN_CHOICE") { var wc2 = winAmount(); game.collectWin(); UI.render(); paint(); baseSpin(); return; }
      if (s === "BASE_IDLE" || s === "BASE_HOLD") return baseSpin();
      return;
    }
    if (id.indexOf("hold") === 0) {
      var r = +id.slice(4);
      if (s === "BASE_HOLD") { game.toggleHold(r); tone(880, 0.08, "square", 0.14); UI.render(); paint(); return; }
      if ((s === "DICE_WITH_DEATH" || s === "BOARD_HILO") && r < 2) return hiLo(r === 0 ? "hi" : "lo");
      return;
    }
    if (id === "cancelBtn" && s === "BASE_HOLD") { game.cancelHold(); UI.render(); paint(); return; }
    if (id === "collectBtn") {
      if (s === "BOARD_READY") { var bp = pot(); collectBoard(); if (window.OntGraftRealBandit && OntGraftRealBandit.boardCollected) { try { OntGraftRealBandit.boardCollected(bp); } catch (eRb) {} UI.render(); paint(); } return; }
      if (s === "BASE_WIN_CHOICE") { var wc = winAmount(); game.collectWin(); game.state.message = "PULL ARM OR TAP START"; if (window.OntGraftRealBandit && OntGraftRealBandit.winCollected) { try { OntGraftRealBandit.winCollected(wc); } catch (eRb) {} } UI.render(); paint(); return; }
      return;
    }
    if (id === "exchangeBtn" && s === "BASE_WIN_CHOICE") {
      if (!goodWin()) return;
      var pw = winAmount();
      if (game.state.phase === "hilo") { game.state.hilo = null; }
      game.state.pendingWin = 0;
      if (game.state.phase === "win" || game.state.phase === "hilo") game.state.phase = "idle";
      game.triggerFeature();
      startBoard("EXCHANGE!");
      if (feat()) feat().bank = (feat().bank || 0) + pw;
      game.state.message = "EXCHANGE! " + pw + " IN THE FEATURE POT — ROLL DICE OR COLLECT";
      UI.render(); paint();
    }
  }
  var DECK = ["spinBtn", "hold0", "hold1", "hold2", "collectBtn", "exchangeBtn", "cancelBtn", "classicSpin"];
  function deckId(t) {
    if (!t || !t.closest) return null;
    var b = t.closest("button"); if (!b) return null;
    return DECK.indexOf(b.id) >= 0 ? (b.id === "classicSpin" ? "spinBtn" : b.id) : null;
  }
  window.addEventListener("click", function (e) {
    var id = deckId(e.target);
    if (id) { e.stopImmediatePropagation(); e.preventDefault(); act(id); return; }
    if (e.target.closest && e.target.closest("#reels .reel")) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  ["pointerdown", "pointerup", "mousedown", "mouseup"].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (deckId(e.target)) e.stopImmediatePropagation();
    }, true);
  });
  // pull-arm: keep its drag visuals, but block the old fire() and run our own action on release
  var leverEl = $("lever"), drag = null;
  window.addEventListener("pointerdown", function (e) {
    if (!(e.target.closest && e.target.closest("#lever"))) return;
    e.stopImmediatePropagation();
    var s = uiState();
    drag = { y: e.clientY, ok: s === "BASE_IDLE" || s === "BASE_HOLD" || s === "BOARD_READY" || s === "BASE_WIN_CHOICE" || s === "FINE_GAMBLE" || s === "MYSTERY_SLAM" || s === "BOARD_HILO", p: 0 }; // OLL-422: Level 2 arm also locks YES/NO + ON'T BLAG
    try { leverEl.setPointerCapture(e.pointerId); } catch (x) {}
    leverEl.classList.add("pulled");
  }, true);
  window.addEventListener("pointermove", function (e) {
    if (!drag) return;
    e.stopImmediatePropagation();
    var p = Math.max(0, Math.min(1, (e.clientY - drag.y) / Math.max(40, leverEl.clientHeight * 0.6)));
    drag.p = p;
    if (drag.ok && !drag.knocked && p >= 0.97) { drag.knocked = true; bottomKnock(); }
    leverEl.setAttribute("aria-valuenow", Math.round(p * 100));
    var knob = leverEl.querySelector(".leverKnob"); if (knob) knob.style.top = (4 + p * (leverEl.clientHeight - knob.offsetHeight - 30)) + "px";
    placeSpring();
  }, true);
  // bottom-latch KNOCK: punchy low-end thump + tiny cabinet/arm recoil bounce + haptic (Android); then clack-clack recoil
  function bottomKnock() {
    tone(95, 0.11, "sine", 0.85, 0, 38);
    tone(210, 0.05, "triangle", 0.45, 0, 90);
    tone(1400, 0.018, "square", 0.10, 0);
    var cab = $("cabinet");
    [cab, leverEl].forEach(function (el) { if (!el) return; el.classList.remove("bfKnock"); void el.offsetWidth; el.classList.add("bfKnock"); setTimeout(function () { el.classList.remove("bfKnock"); }, 260); });
    hapticKnock();
    B.knocks = (B.knocks || 0) + 1;
  }
  function leverRelease(e) {
    if (!drag) return;
    if (e) e.stopImmediatePropagation();
    var d = drag; drag = null;
    // Taptic clunk only at full pull (bottom catch); a quick tap drives the arm to the bottom
    var tap = d.p < 0.08;
    if (d.ok && !d.knocked && (d.p >= 0.97 || tap)) { d.knocked = true; if (tap) d.p = 1; bottomKnock(); }
    d.fired = !!d.knocked;
    // clack-clack spring recoil follows the knock
    setTimeout(function () { tone(160, 0.08, "triangle", 0.4, 0, 70); }, d.knocked ? 70 : 0);
    var knob = leverEl.querySelector(".leverKnob");
    var k0 = knob ? knob.style.top : "";
    // spring-back bounce
    var t0 = performance.now();
    (function back(t) {
      var u = Math.min(1, (t - t0) / 420);
      var p = d.p * (1 - u) * Math.cos(u * Math.PI * 1.5) * (u < 0.8 ? 1 : 1);
      if (u >= 1) p = 0;
      leverEl.setAttribute("aria-valuenow", Math.round(Math.max(0, p) * 100));
      if (knob) knob.style.top = (4 + Math.max(-0.06, p) * (leverEl.clientHeight - knob.offsetHeight - 30)) + "px";
      placeSpring();
      if (u < 1) requestAnimationFrame(back);
      else { leverEl.classList.remove("pulled"); leverEl.classList.remove("springFlash"); void leverEl.offsetWidth; leverEl.classList.add("springFlash"); tone(2200, 0.03, "square", 0.1); }
    })(t0);
    if (!d.ok || !d.fired) return;
    var s = uiState();
    if (window.OntGraftRealBandit && OntGraftRealBandit.lever) { var rbL = false; try { rbL = OntGraftRealBandit.lever(); } catch (eRb) {} if (rbL) { UI.render(); paint(); return; } }
    setTimeout(function () {
      if (s === "BOARD_HILO") continueHilo();
      else if (s === "FINE_GAMBLE") lockFine();
      else if (s === "MYSTERY_SLAM") lockMystery();
      else if (s === "BOARD_READY") rollBoard();
      else if (s === "BASE_WIN_CHOICE") { var wc3 = winAmount(); game.collectWin(); UI.render(); paint(); baseSpin(); }
      else if (s === "BASE_IDLE" || s === "BASE_HOLD") baseSpin();
    }, 120);
  }
  window.addEventListener("pointerup", leverRelease, true);
  window.addEventListener("pointercancel", function (e) { if (drag) leverRelease(e); }, true);

  // test hooks
  B.force = function (o) { o = o || {}; if (o.dice) B.forceDice = o.dice; if (o.next) B.forceNext = o.next; if (o.drum) B.forceDrum = o.drum; if (o.stops) game.forceStops(o.stops); };
  B.enterFeature = function () { if (game.state.pendingWin) game.collectWin(); game.triggerFeature(); startBoard("TEST"); UI.render(); paint(); };

  // other deck painters run on their own timers: re-assert our button lighting the moment they touch a deck button
  var reasserting = false;
  var mo = new MutationObserver(function () {
    if (reasserting) return;
    reasserting = true;
    try { paint(); } finally { setTimeout(function () { reasserting = false; }, 0); }
  });
  ["hold0", "hold1", "hold2", "collectBtn", "exchangeBtn", "cancelBtn", "spinBtn"].forEach(function (id) {
    mo.observe($(id), { attributes: true, attributeFilter: ["disabled", "class"], childList: true, subtree: true, characterData: true });
  });

  // iPhone rubber-band guard: never let a drag on the arm / cabinet scroll or bounce the page
  ["touchmove", "gesturestart"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (e.target.closest && e.target.closest(".overlay")) return;
      if (e.cancelable) e.preventDefault();
    }, { passive: false, capture: true });
  });
  ["touchstart", "touchmove"].forEach(function (type) {
    var lv = $("lever");
    lv.addEventListener(type, function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
  });

  dropNudges();
  drawAll();
  paint();
  setInterval(paint, 250);
  window.addEventListener("resize", function () { drawAll(); paint(); });
  setTimeout(function () { drawAll(); paint(); }, 300);
})();
