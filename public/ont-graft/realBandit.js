/* ===== OLL-431: On't Graft real UK pub-bandit mechanics — Nudge Bank, Hold After Win, Cash Repeater, Cash & Feature Ladders (25 Dec 2026, JS47) =====
   Modular bolt-on. Each mechanic has its own ON/OFF + dials behind the owner PIN (stored in its own key, never touching core owner dials).
   Hooks called from banditFix.js: afterBase, act, lever, paint, boardCollected, winCollected, nudgeMsgGuard. */
(function (root) {
  "use strict";

  // ---------------- pure logic (also unit-tested in node) ----------------
  var Logic = root.OntGraftRealBanditLogic;
  var LADDER_KEY = Logic.KEY, normalise = Logic.normalise, rollNudgeBank = Logic.rollNudgeBank, rollHoldAfterWin = Logic.rollHoldAfterWin,
      rollRepeater = Logic.rollRepeater, repeaterResult = Logic.repeaterResult, stepLadder = Logic.stepLadder;

  // ---------------- browser bolt-on ----------------
  if (typeof window === "undefined" || typeof document === "undefined") return;
  var UI = window.OntGraftUI, C = window.OntGraftCore, B = window.OntGraftBandit;
  if (!UI || !C || !B) return;
  var $ = function (id) { return document.getElementById(id); };
  var game = UI.game, wallet = UI.wallet;

  function loadCfg() { try { return normalise(JSON.parse(localStorage.getItem(LADDER_KEY) || "null")); } catch (e) { return normalise(null); } }
  function saveCfg(c) { try { localStorage.setItem(LADDER_KEY, JSON.stringify(normalise(c))); } catch (e) {} }
  var cfg = loadCfg();

  // test hooks
  var RB = { cfg: function () { return cfg; }, setCfg: function (c) { cfg = normalise(Object.assign({}, cfg, c || {})); saveCfg(cfg); }, force: {}, log: [] };
  window.OntGraftRealBandit = RB;
  function note(s) { RB.log.push(Math.round(performance.now()) + " " + s); if (RB.log.length > 60) RB.log.shift(); }
  function rndFor(name) { if (RB.force[name] != null) { var v = RB.force[name]; RB.force[name] = null; return function () { return v; }; } return Math.random; }

  // audio + haptics reuse the cabinet's own helpers where possible
  var actx = null;
  function tone(f, dur, type, vol, when, slide) {
    try {
      if (!wallet.loadSettings().sound) return;
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume().catch(function () {});
      var t = actx.currentTime + (when || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "square"; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function relayClunk() { tone(120, 0.07, "square", 0.35, 0, 55); tone(1500, 0.018, "square", 0.16, 0.005); tone(70, 0.12, "triangle", 0.5, 0.02, 40); }
  function bell() { [0, 0.12, 0.24].forEach(function (w, i) { tone(1760 + i * 220, 0.35, "sine", 0.28, w); tone(2637 + i * 200, 0.25, "triangle", 0.1, w); }); }
  function knock() { try { if (B.hapticKnock) B.hapticKnock(); } catch (e) {} 
    try { if (localStorage.getItem("ont_graft_haptics_v1") !== "off") { if (navigator.vibrate) navigator.vibrate([22, 24, 14]); var lab = $("bfHapticLabel"); if (lab) lab.click(); } } catch (e) {}
  }

  var strips = [0, 1, 2].map(function (r) { return $("strip" + r); });
  var reels = Array.prototype.slice.call(document.querySelectorAll("#reels .reel"));
  var ART = window.OntGraftArt || {};
  function cellHtml(stop) { return '<div class="cell" data-sym="' + stop.sym + '">' + (ART[stop.sym] || "") + (stop.pip ? '<span class="pip trailNum">' + stop.pip + "</span>" : "") + "</div>"; }
  function drawReel(r, idx) {
    var html = "";
    for (var k = -1; k <= 1; k++) html += cellHtml(C.stopAt(r, idx + k));
    strips[r].innerHTML = html;
    strips[r].style.transition = "none";
    strips[r].style.transform = "translateY(0px)";
    var cs = strips[r].children;
    if (cs.length === 3) { cs[0].classList.add("rrTop"); cs[1].classList.add("rrMid"); cs[2].classList.add("rrBot"); }
  }
  function drawAll() { for (var r = 0; r < 3; r++) drawReel(r, game.state.stops[r]); }

  // ---------------- state ----------------
  var S = {
    nudges: 0, nudgeBusy: false,
    haw: null,            // { stops: [..] } hold-after-win offer armed
    hawPending: null,
    rep: null,            // { amount, lit: "yes"|"no", timer, done, level2, locked }
    cash: 0, feat: 0,
    lastTrail: null
  };
  RB.state = S;

  // ---------------- DOM: ladders ----------------
  var deck = document.querySelector("#banditStage .reelDeck");
  function mkLadder(side, title, rungs) {
    var el = document.createElement("div");
    el.className = "rbLadder rbLadder-" + side; el.id = side === "cash" ? "rbCashLadder" : "rbFeatLadder";
    el.setAttribute("aria-label", title + " ladder");
    el.innerHTML = '<div class="rbLadTitle">' + title + '</div><div class="rbRungs">' +
      rungs.map(function (t, i) { return '<i data-rung="' + (rungs.length - i) + '">' + t + "</i>"; }).join("") + "</div>";
    return el;
  }
  var cashL = mkLadder("cash", "CASH", ["800", "400", "200", "100", "50"]);
  var featL = mkLadder("feat", "FEAT", ["WHL", "BRD", "HLD", "2N", "1N"]);
  // OLL-431: side rails squeezed the 390px reels to 42px, so the ladders are a twin-row backlit panel
  // in the empty Level 1 glass between the Feature Trail and the reels. Reels keep their full size.
  var ladPanel = document.createElement("div"); ladPanel.id = "rbLadderPanel";
  ladPanel.appendChild(cashL); ladPanel.appendChild(featL);
  if (deck) deck.parentNode.insertBefore(ladPanel, deck);
  // NUDGES indicator sits in the message bar (only while a Nudge Bank is live)
  var nudgeLamp = document.createElement("span"); nudgeLamp.id = "rbNudgeLamp"; nudgeLamp.hidden = true;
  var msg = $("message"); if (msg && msg.parentNode) msg.parentNode.insertBefore(nudgeLamp, msg.nextSibling);
  // Cash Repeater lamp panel: overlays the Level 1 top glass (never covers reels or buttons)
  var rep = document.createElement("div"); rep.id = "rbRepeater"; rep.hidden = true; rep.setAttribute("role", "dialog"); rep.setAttribute("aria-label", "Cash Repeater");
  rep.innerHTML = '<div class="rbRepTitle">★ CASH REPEATER ★</div><div class="rbRepLamps"><button type="button" class="rbLamp rbYes" id="rbRepYes"><b>YES</b><small>REPEAT!</small></button><button type="button" class="rbLamp rbNo" id="rbRepNo"><b>NO</b><small>KEEP WIN</small></button></div><div class="rbRepFoot" id="rbRepFoot">TAP REPEAT / STOP</div>';
  var stage = $("banditStage"); if (stage) stage.appendChild(rep);
  rep.addEventListener("click", function (e) { e.stopPropagation(); stopRepeater(); });

  function paintLadders() {
    var on = cfg.laddersOn && !document.body.classList.contains("showGlass") && game.state.phase !== "skill";
    document.body.classList.toggle("rbLadders", !!on);
    [cashL, featL].forEach(function (l) { l.hidden = !on; });
    Array.prototype.forEach.call(cashL.querySelectorAll("i"), function (el) { var n = +el.dataset.rung; el.classList.toggle("on", n <= S.cash); el.classList.toggle("top", n === 5 && S.cash >= 5); });
    Array.prototype.forEach.call(featL.querySelectorAll("i"), function (el) { var n = +el.dataset.rung; el.classList.toggle("on", n <= S.feat); el.classList.toggle("top", n === 5 && S.feat >= 5); });
  }
  function climbCash(by) {
    if (!cfg.laddersOn) return;
    S.cash = stepLadder(S.cash, by || 1);
    tone(900 + S.cash * 120, 0.08, "triangle", 0.12);
    if (S.cash >= 5) { // top rung: modest pub bonus, then ladder resets
      wallet.addTokens(100, "On't Graft · Cash Ladder top");
      game.state.message = "CASH LADDER TOP! +100 BONUS";
      bell(); S.cash = 0; note("CASH LADDER TOP");
      cashL.classList.add("rbTopFlash"); setTimeout(function () { cashL.classList.remove("rbTopFlash"); }, 1400);
    }
  }
  function climbFeat(by) {
    if (!cfg.laddersOn) return;
    S.feat = stepLadder(S.feat, by || 1);
    if (S.feat >= 5) { // WHEEL rung: award 1 banked spin, reset
      wallet.addBanked(1, "On't Graft · Feature Ladder top");
      bell(); note("FEAT LADDER TOP");
      featL.classList.add("rbTopFlash"); setTimeout(function () { featL.classList.remove("rbTopFlash"); S.feat = 0; paintLadders(); }, 1400);
    }
  }

  // ---------------- Nudge Bank ----------------
  function nudgeActive() { return S.nudges > 0; }
  function awardNudges(n) {
    S.nudges = n;
    game.state.message = "NUDGES: " + n + " — TAP NUDGE 1, 2 OR 3";
    tone(1200, 0.08, "square", 0.14); tone(1600, 0.1, "square", 0.12, 0.09);
    note("NUDGE BANK " + n);
    climbFeat(1);
  }
  function clearNudges(msgText) { S.nudges = 0; if (msgText) game.state.message = msgText; }
  function stepReel(r) {
    if (!nudgeActive() || S.nudgeBusy) return;
    S.nudgeBusy = true;
    var st = strips[r], reel = reels[r];
    var from = game.state.stops[r];
    var to = ((from - 1) % 20 + 20) % 20; // symbols slide DOWN: the one above drops onto the line
    // build [above-of-new, new line, old line, old below] and slide down by one cell
    var seq = [C.stopAt(r, to - 1), C.stopAt(r, to), C.stopAt(r, from), C.stopAt(r, from + 1)];
    st.innerHTML = seq.map(cellHtml).join("");
    var ch = st.children[0].getBoundingClientRect().height;
    var rh = reel.getBoundingClientRect().height;
    var centre = (rh - ch) / 2;
    st.style.transition = "none";
    st.style.transform = "translateY(" + (centre - 2 * ch) + "px)";
    void st.offsetHeight;
    st.style.transition = "transform .22s cubic-bezier(.3,.7,.4,1.25)";
    st.style.transform = "translateY(" + (centre - ch) + "px)";
    S.nudges--;
    setTimeout(function () {
      game.state.stops[r] = to;
      drawReel(r, to);
      reel.classList.remove("bfSettle"); void reel.offsetWidth; reel.classList.add("bfSettle");
      setTimeout(function () { reel.classList.remove("bfSettle"); }, 280);
      relayClunk(); knock();
      S.nudgeBusy = false;
      settleAfterNudge();
      UI.render(); B.repaint && B.repaint();
    }, 240);
    note("NUDGE reel " + (r + 1) + " left " + S.nudges);
  }
  function settleAfterNudge() {
    var ev = C.evaluate(game.state.stops, wallet.loadOwner());
    if (ev.feature) {
      S.nudges = 0;
      game.triggerFeature();
      B.enterFeatureFromNudge ? B.enterFeatureFromNudge() : B.enterFeature();
      return;
    }
    if (ev.win > 0) {
      S.nudges = 0;
      game.state.pendingWin = ev.win; game.state.phase = "win";
      climbCash(1);
      if (ev.win < B.exchangeMin) {
        game.collectWin();
        game.state.message = "NUDGE WIN +" + ev.win + " — BANKED ✓"; S.keepMsg = true; setTimeout(function () { S.keepMsg = false; }, 4000);
        afterWinBanked(ev.win, false);
      } else {
        game.state.message = "NUDGE WIN +" + ev.win + " — COLLECT OR EXCHANGE TO BOARD!";
      }
      $("reels").classList.add("bfWin");
      reels.forEach(function (rl) { var c = rl.querySelectorAll(".cell")[1]; if (c) c.classList.add("bfWinCell"); });
      bell();
      note("NUDGE WIN " + ev.win);
      return;
    }
    if (S.nudges > 0) game.state.message = "NUDGES: " + S.nudges + " LEFT — TAP NUDGE 1, 2 OR 3";
    else game.state.message = "NUDGES USED — PULL ARM OR TAP START";
  }

  // ---------------- Hold After Win ----------------
  function armHoldAfterWin(stops) {
    S.haw = { stops: stops.slice() };
    game.state.held = [true, true, true];
    game.state.message = "HOLD AFTER WIN — LOCK REELS TO REPEAT!";
    tone(1000, 0.08, "square", 0.14); tone(1300, 0.08, "square", 0.14, 0.1);
    note("HOLD AFTER WIN armed");
  }
  function clearHaw() { if (S.haw) { S.haw = null; game.state.held = [false, false, false]; } S.hawPending = null; }

  // ---------------- Cash Repeater ----------------
  function startRepeater(amount, level2) {
    S.rep = { amount: amount, lit: Math.random() < 0.5 ? "yes" : "no", done: 0, level2: !!level2, locked: false };
    S.rep.timer = setInterval(function () { if (!S.rep || S.rep.locked) return; S.rep.lit = S.rep.lit === "yes" ? "no" : "yes"; tone(S.rep.lit === "yes" ? 1400 : 700, 0.03, "square", 0.06); paintRepeater(); }, 140);
    note("REPEATER start " + amount + (level2 ? " L2" : ""));
    paintRepeater();
  }
  function paintRepeater() {
    var R = S.rep;
    rep.hidden = !R;
    if (!R) return;
    $("rbRepYes").classList.toggle("lit", R.lit === "yes" || (R.locked && R.result === "yes"));
    $("rbRepNo").classList.toggle("lit", R.lit === "no" || (R.locked && R.result === "no"));
    rep.classList.toggle("locked", !!R.locked);
    $("rbRepFoot").textContent = R.locked ? (R.result === "yes" ? "YES! WIN REPEATED +" + R.amount : "NO — YOUR WIN IS SAFE") : "WIN " + R.amount + " · TAP REPEAT / STOP";
  }
  function stopRepeater() {
    var R = S.rep; if (!R || R.locked) return;
    R.locked = true; clearInterval(R.timer);
    // small human-timing jitter so it can't be perfectly gamed, like a real lamp
    if (Math.random() < 0.15) R.lit = R.lit === "yes" ? "no" : "yes";
    var yes = R.lit === "yes";
    R.result = yes ? "yes" : "no";
    knock();
    var out = repeaterResult(yes, R.amount, R.done, cfg.repeaterMax);
    if (yes) { wallet.addTokens(out.add, "On't Graft · Cash Repeater YES"); bell(); game.state.message = "REPEATER YES! +" + out.add + " — WIN REPEATED"; }
    else { tone(300, 0.2, "triangle", 0.2, 0, 200); game.state.message = "REPEATER NO — WIN " + R.amount + " KEPT SAFE"; }
    note("REPEATER " + (yes ? "YES" : "NO"));
    paintRepeater(); UI.render();
    setTimeout(function () {
      S.rep = null; paintRepeater();
      if (out.again && rollRepeater(cfg, Math.random, R.amount * 2, R.level2)) { startRepeater(R.amount * 2, R.level2); }
      else if (S.hawPending) { var p = S.hawPending; S.hawPending = null; armHoldAfterWin(p); }
      UI.render();
    }, 1700);
  }

  function afterWinBanked(amount, level2) {
    var rep_ = rollRepeater(cfg, rndFor("repeater"), amount, level2);
    if (rep_) startRepeater(amount, level2);
    return rep_;
  }

  // ---------------- hooks ----------------
  RB.afterBase = function (res) {
    var st = game.state;
    cfg = loadCfg();
    clearHaw();
    S.nudges = 0;
    if (st.phase === "skill") return;
    var trail = B.trailShown || 0;
    var trailHit = S.lastTrail != null && trail > S.lastTrail;
    S.lastTrail = trail;
    if (st.phase === "feature") { climbFeat(2); paintLadders(); return; }
    var win = (res && res.win) || 0;
    if (win > 0 || st.phase === "win") {
      if (!win) win = st.pendingWin || 0;
      climbCash(1);
      var modest = win > 0 && win < 500 && !(res && res.symbol === "seven");
      var haw = rollHoldAfterWin(cfg, rndFor("haw"), win, !modest);
      if (st.phase !== "win") {
        // auto-banked small win
        var started = afterWinBanked(win, false);
        if (haw) { if (started) S.hawPending = st.stops.slice(); else armHoldAfterWin(st.stops); }
      } else if (haw) {
        S.hawPending = st.stops.slice(); // offered once the win is collected
      }
      paintLadders();
      return;
    }
    if (trailHit) climbFeat(1);
    if (st.phase === "hold") { paintLadders(); return; } // keep the classic HOLD offer clear
    if (st.phase === "idle") {
      var near = false;
      try { near = C.nudgeWins ? false : false; } catch (e) {}
      var n = 0;
      if (RB.force.nudges != null) { n = RB.force.nudges; RB.force.nudges = null; }
      else n = rollNudgeBank(cfg, Math.random, near);
      if (n > 0) awardNudges(n);
    }
    paintLadders();
  };
  RB.winCollected = function (amount) {
    var started = afterWinBanked(amount, false);
    if (S.hawPending) { var p = S.hawPending; S.hawPending = null; if (started) S.hawPending = p; else armHoldAfterWin(p); }
  };
  RB.boardCollected = function (amount) {
    climbFeat(1);
    if (amount > 0) afterWinBanked(amount, true);
  };
  RB.skillDone = function () { climbFeat(1); };

  // returns true if handled
  RB.act = function (id) {
    if (S.rep) {
      if (id === "spinBtn" || id === "cancelBtn") { stopRepeater(); return true; }
      return true; // lock other deck buttons while the lamp runs
    }
    if (S.nudgeBusy) return true;
    if (nudgeActive()) {
      if (id.indexOf("hold") === 0) { stepReel(+id.slice(4)); return true; }
      if (id === "cancelBtn") { clearNudges("NUDGES SKIPPED — PULL ARM OR TAP START"); UI.render(); return true; }
      if (id === "spinBtn") { clearNudges(); return false; } // skip unused nudges, spin fresh
      return true;
    }
    if (S.haw) {
      if (id.indexOf("hold") === 0) { var r = +id.slice(4); game.state.held[r] = !game.state.held[r]; tone(880, 0.08, "square", 0.14); UI.render(); return true; }
      if (id === "cancelBtn") { clearHaw(); game.state.message = "PULL ARM OR TAP START"; UI.render(); return true; }
      if (id === "spinBtn") {
        var all = game.state.held.every(Boolean);
        if (all) { game.forceStops(S.haw.stops); note("HOLD AFTER WIN repeat"); }
        var keep = S.haw.stops.slice();
        S.haw = null;
        if (!all) game.state.held = [false, false, false];
        RB.hawRepeat = all ? keep : null;
        return false;
      }
    }
    return false;
  };
  RB.lever = function () {
    if (S.rep) { stopRepeater(); return true; }
    if (nudgeActive()) { clearNudges(); return false; }
    if (S.haw) return RB.act("spinBtn");
    return false;
  };
  RB.beforeSpinCheck = function () { return !!S.rep || S.nudgeBusy; };

  function placeLamp() {
    if (nudgeLamp.hidden || !msg) return;
    var cab = $("cabinet"); if (cab && nudgeLamp.parentNode !== cab) cab.appendChild(nudgeLamp);
    if (cab) cab.style.position = cab.style.position || "relative";
    var mr = msg.getBoundingClientRect(), cr = (cab || document.body).getBoundingClientRect();
    nudgeLamp.style.top = (mr.top - cr.top + mr.height / 2 - nudgeLamp.offsetHeight / 2) + "px";
    nudgeLamp.style.right = (cr.right - mr.right + 4) + "px";
    nudgeLamp.style.marginTop = "0";
    nudgeLamp.style.transform = "none";
  }
  RB.paint = function () {
    var holds = ["hold0", "hold1", "hold2"];
    function lab(id, lit, text, cls) {
      var b = $(id); if (!b) return;
      b.disabled = !lit; b.classList.toggle("bfLit", !!lit); b.classList.toggle("bfDim", !lit);
      b.classList.remove("rbNudgeLit", "rbHawLit"); if (lit && cls) b.classList.add(cls);
      var m = b.querySelector(".mfMain"); if (m && text != null && m.textContent !== text) m.textContent = text;
    }
    var s = B.state;
    if (S.rep) {
      holds.forEach(function (id, i) { lab(id, false, "HOLD " + (i + 1)); });
      lab("collectBtn", false, "COLLECT"); lab("exchangeBtn", false, "EXCHANGE"); lab("cancelBtn", false, "CANCEL");
      var sb = $("spinBtn"); sb.disabled = !!S.rep.locked; sb.classList.add("bfLit", "rbRepStop"); sb.classList.remove("bfDim");
      var w = sb.querySelector(".startWord"); if (w) w.textContent = "REPEAT";
      var su = sb.querySelector(".spinSub"); if (su) su.textContent = "/ STOP";
    } else {
      $("spinBtn").classList.remove("rbRepStop");
      if (nudgeActive() && (s === "BASE_IDLE" || s === "BASE_HOLD")) {
        holds.forEach(function (id, i) { lab(id, !S.nudgeBusy, "NUDGE " + (i + 1), "rbNudgeLit"); });
        lab("collectBtn", false, "COLLECT"); lab("exchangeBtn", false, "EXCHANGE"); lab("cancelBtn", true, "CANCEL");
        var sb2 = $("spinBtn"); sb2.disabled = false; sb2.classList.add("bfLit"); sb2.classList.remove("bfDim");
      } else if (S.haw && s === "BASE_IDLE") {
        holds.forEach(function (id, i) { lab(id, true, "HOLD " + (i + 1), "rbHawLit"); $(id).classList.toggle("on", !!game.state.held[i]); });
        lab("cancelBtn", true, "CANCEL");
        var sb3 = $("spinBtn"); sb3.disabled = false; sb3.classList.add("bfLit"); sb3.classList.remove("bfDim");
        if (!/HOLD AFTER WIN/.test(game.state.message || "")) game.state.message = "HOLD AFTER WIN — LOCK REELS TO REPEAT!";
      }
    }
    nudgeLamp.hidden = !nudgeActive();
    nudgeLamp.textContent = "NUDGES: " + S.nudges;
    if (msg) msg.classList.toggle("rbWithLamp", nudgeActive());
    paintRepeater();
    paintLadders();
    placeLamp();
  };
  RB.nudgeMsgGuard = function () { return nudgeActive() || !!S.haw || !!S.rep || !!S.hawPending || !!S.keepMsg; };

  // skill stage close -> feature ladder step
  var skillPanel = $("skillPanel");
  if (skillPanel && window.MutationObserver) {
    var wasHidden = skillPanel.hidden;
    new MutationObserver(function () { if (wasHidden === false && skillPanel.hidden === true) climbFeat(1); wasHidden = skillPanel.hidden; }).observe(skillPanel, { attributes: true, attributeFilter: ["hidden"] });
  }

  // ---------------- owner PIN dials ----------------
  (function ownerDials() {
    var anchor = $("prizePoolBox") || $("ownerSave");
    if (!anchor || $("rbOwnerBox")) return;
    var box = document.createElement("fieldset"); box.className = "poolBox"; box.id = "rbOwnerBox";
    box.innerHTML = '<legend>🍒 Pub Bandit Mechanics</legend>' +
      '<label class="row"><span>Nudge Bank</span><input type="checkbox" id="rbOwnNudgeOn"></label>' +
      '<label class="row"><span>Nudge Bank chance % (misses)</span><input type="number" id="rbOwnNudgePct" min="0" max="100" inputmode="numeric"></label>' +
      '<label class="row"><span>Hold After Win</span><input type="checkbox" id="rbOwnHawOn"></label>' +
      '<label class="row"><span>Hold After Win chance %</span><input type="number" id="rbOwnHawPct" min="0" max="100" inputmode="numeric"></label>' +
      '<label class="row"><span>Cash Repeater</span><input type="checkbox" id="rbOwnRepOn"></label>' +
      '<label class="row"><span>Repeater chance %</span><input type="number" id="rbOwnRepPct" min="0" max="100" inputmode="numeric"></label>' +
      '<label class="row"><span>Repeater min Level 1 win</span><input type="number" id="rbOwnRepMin" min="0" max="100000" inputmode="numeric"></label>' +
      '<label class="row"><span>Repeater min Level 2 pot</span><input type="number" id="rbOwnRepL2" min="0" max="100000" inputmode="numeric"></label>' +
      '<label class="row"><span>Max repeats (1–2)</span><input type="number" id="rbOwnRepMax" min="1" max="2" inputmode="numeric"></label>' +
      '<label class="row"><span>Cash &amp; Feature Ladders</span><input type="checkbox" id="rbOwnLadOn"></label>' +
      '<p class="fine">Free fun tokens only.</p>';
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
    function fill() {
      cfg = loadCfg();
      $("rbOwnNudgeOn").checked = cfg.nudgeBankOn; $("rbOwnNudgePct").value = cfg.nudgeBankChance;
      $("rbOwnHawOn").checked = cfg.holdAfterWinOn; $("rbOwnHawPct").value = cfg.holdAfterWinChance;
      $("rbOwnRepOn").checked = cfg.repeaterOn; $("rbOwnRepPct").value = cfg.repeaterChance;
      $("rbOwnRepMin").value = cfg.repeaterMinWin; $("rbOwnRepL2").value = cfg.repeaterL2Min; $("rbOwnRepMax").value = cfg.repeaterMax;
      $("rbOwnLadOn").checked = cfg.laddersOn;
    }
    function save() {
      cfg = normalise({ nudgeBankOn: $("rbOwnNudgeOn").checked, nudgeBankChance: $("rbOwnNudgePct").value, holdAfterWinOn: $("rbOwnHawOn").checked, holdAfterWinChance: $("rbOwnHawPct").value,
        repeaterOn: $("rbOwnRepOn").checked, repeaterChance: $("rbOwnRepPct").value, repeaterMinWin: $("rbOwnRepMin").value, repeaterL2Min: $("rbOwnRepL2").value, repeaterMax: $("rbOwnRepMax").value, laddersOn: $("rbOwnLadOn").checked });
      saveCfg(cfg); paintLadders();
    }
    ["rbOwnNudgeOn", "rbOwnNudgePct", "rbOwnHawOn", "rbOwnHawPct", "rbOwnRepOn", "rbOwnRepPct", "rbOwnRepMin", "rbOwnRepL2", "rbOwnRepMax", "rbOwnLadOn"].forEach(function (id) { $(id).addEventListener("change", save); });
    ["ownerBtn", "pinOk"].forEach(function (id) { if ($(id)) $(id).addEventListener("click", function () { setTimeout(fill, 40); }); });
    fill();
  })();

  RB.paint();
})(typeof globalThis !== "undefined" ? globalThis : this);
