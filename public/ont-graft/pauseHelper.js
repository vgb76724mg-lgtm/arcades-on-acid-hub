/* ===== OLL-434: Pause-Helper Spotlight — after ~7 s idle while the cabinet waits on the player, gently spotlight the live button(s) + a short tip (JS47) =====
   Modular bolt-on. ON/OFF + pause delay behind the owner PIN. Clears the instant the player taps anything or pulls the arm. */
(function () {
  "use strict";
  var B = window.OntGraftBandit, UI = window.OntGraftUI;
  if (!B || !UI) return;
  var KEY = "ont_graft_pause_helper_v1";
  var $ = function (id) { return document.getElementById(id); };
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || "null") || {}; return { on: o.on !== false, ms: Math.max(1500, Math.min(15000, +o.ms || 7000)) }; } catch (e) { return { on: true, ms: 7000 }; } }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} }
  var cfg = load();
  var H = { cfg: function () { return cfg; }, setCfg: function (c) { cfg = Object.assign(cfg, c || {}); save(cfg); arm(); }, shown: 0, current: null, log: [] };
  window.OntGraftPauseHelper = H;

  var tip = document.createElement("div");
  tip.id = "phTip"; tip.hidden = true; tip.setAttribute("role", "status");
  tip.innerHTML = '<span class="phTipTrack"></span>';
  (document.body).appendChild(tip);

  function rb() { return window.OntGraftRealBandit || null; }
  function pot() { var f = UI.game.state.feature; return f ? (f.bank || 0) : 0; }

  // Which situation is waiting on the player right now? Returns { id, targets:[els], text } or null.
  function situation() {
    if (!cfg.on) return null;
    if (!$("ownerOverlay") || !$("ownerOverlay").hidden) return null;
    var R = rb(), S = R && R.state;
    var s = B.uiState();
    if (S && S.rep && !S.rep.locked) return { id: "repeat", targets: [$("spinBtn")], text: "TIP: TAP REPEAT / STOP WHEN YES LIGHTS UP!" };
    if (S && S.nudges > 0 && (s === "BASE_IDLE" || s === "BASE_HOLD")) return { id: "nudge", targets: [$("hold0"), $("hold1"), $("hold2")], text: "TIP: TAP NUDGE 1, 2 OR 3 TO STEP A REEL (OR CANCEL)" };
    if ((S && S.haw && s === "BASE_IDLE") || s === "BASE_HOLD") return { id: "hold", targets: [$("hold0"), $("hold1"), $("hold2")], text: "TIP: TAP HOLD TO LOCK REELS, THEN SPIN" };
    if (s === "BASE_WIN_CHOICE") {
      var ex = $("exchangeBtn");
      if (ex && !ex.disabled) return { id: "exchange", targets: [ex, $("collectBtn")], text: "TIP: TAP EXCHANGE FOR THE BOARD, OR COLLECT" };
      return null;
    }
    if (s === "BOARD_HILO") return { id: "hilo", targets: [$("hold0"), $("hold1"), $("spinBtn")], text: "TIP: KEEP GUESSING HI/LO OR TAP PLAY TO CONTINUE" };
    if (s === "BOARD_READY") {
      var t = [$("spinBtn")];
      if (pot() > 0) t.push($("collectBtn"));
      return { id: "board", targets: t, text: "TIP: TAP ROLL DICE OR PULL THE ARM" };
    }
    if (s === "BASE_IDLE" && !document.body.classList.contains("showGlass")) return { id: "idle", targets: [$("spinBtn"), $("leverKnob") || $("lever")], text: "TIP: PULL THE ARM OR TAP START TO SPIN" };
    return null;
  }

  var lit = [];
  function placeTip() {
    // sit exactly over the message bar so the tip never covers the reels or the board
    var anchor = $("message");
    var r = anchor.getBoundingClientRect();
    tip.style.left = Math.max(4, r.left) + "px";
    tip.style.width = Math.min(window.innerWidth - 8, r.width) + "px";
    tip.style.top = r.top + "px";
    tip.style.height = Math.max(20, r.height) + "px";
  }
  function show(sit) {
    lit = sit.targets.filter(Boolean);
    lit.forEach(function (el) { el.classList.add("phSpot"); });
    var track = tip.querySelector(".phTipTrack");
    track.textContent = sit.text;
    tip.hidden = false;
    tip.classList.remove("phScroll");
    placeTip();
    if (track.scrollWidth > tip.clientWidth - 8) tip.classList.add("phScroll");
    H.current = sit.id; H.shown++;
  }
  function clear() {
    lit.forEach(function (el) { el.classList.remove("phSpot"); });
    lit = [];
    Array.prototype.forEach.call(document.querySelectorAll(".phSpot"), function (el) { el.classList.remove("phSpot"); });
    tip.hidden = true;
    H.current = null;
  }
  H.clear = clear;

  var timer = 0;
  function arm() {
    clearTimeout(timer);
    clear();
    if (!cfg.on) return;
    timer = setTimeout(function () {
      var sit = situation();
      if (sit) show(sit); else arm(); // nothing waiting yet (mid-spin etc.) — check again after another pause
    }, cfg.ms);
  }
  // any interaction clears immediately and restarts the pause clock
  ["pointerdown", "touchstart", "keydown"].forEach(function (t) { window.addEventListener(t, arm, true); });
  // if the waiting situation changes while lit (e.g. repeater ends), clear
  setInterval(function () {
    if (!H.current) return;
    var sit = situation();
    if (!sit || sit.id !== H.current) clear(); else placeTip();
  }, 200);
  window.addEventListener("resize", function () { if (H.current) placeTip(); });

  // owner PIN dial
  (function ownerDial() {
    var anchor = $("rbOwnerBox") || $("prizePoolBox") || $("ownerSave");
    if (!anchor || $("phOwnerBox")) return;
    var box = document.createElement("fieldset"); box.className = "poolBox"; box.id = "phOwnerBox";
    box.innerHTML = '<legend>💡 Pause-Helper Spotlight</legend>' +
      '<label class="row"><span>Spotlight paused buttons</span><input type="checkbox" id="phOwnOn"></label>' +
      '<label class="row"><span>Pause before spotlight (ms)</span><input type="number" id="phOwnMs" min="1500" max="15000" step="500" inputmode="numeric"></label>';
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
    function fill() { cfg = load(); $("phOwnOn").checked = cfg.on; $("phOwnMs").value = cfg.ms; }
    function sv() { cfg = { on: $("phOwnOn").checked, ms: Math.max(1500, Math.min(15000, +$("phOwnMs").value || 7000)) }; save(cfg); arm(); }
    $("phOwnOn").addEventListener("change", sv); $("phOwnMs").addEventListener("change", sv);
    ["ownerBtn", "pinOk"].forEach(function (id) { if ($(id)) $(id).addEventListener("click", function () { setTimeout(fill, 40); }); });
    fill();
  })();
  arm();
})();
