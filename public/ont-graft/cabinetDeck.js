
/* ===== Real pub-cabinet deck: reel-aligned multi-function buttons, vault keys, pip strip, arm cue (JS47) ===== */
(function () {
  "use strict";
  var UI = window.OntGraftUI; if (!UI) return;
  var $ = function (id) { return document.getElementById(id); };
  var game = UI.game;
  var holds = [$("hold0"), $("hold1"), $("hold2")];


  // ---------- DICE WITH DEATH: sudden-death 1-6 HI-LO after a SKANKED! landing ----------
  // Win = stay on the board. Lose = feature ends, back to the main reels (remaining board pot is banked).
  var death = { pending: false, seenLog: -1, from: null };
  function logLen() { var f = game.state.feature; return f && f.log ? f.log.length : 0; }
  function deathWatch() {
    var st = game.state, f = st.feature;
    if (death.pending) {
      if (st.phase !== "feature") { death.pending = false; paintDeath(); }
      return;
    }
    if (st.phase !== "feature" || !f || f.done) { death.seenLog = logLen(); return; }
    var n = logLen();
    if (death.seenLog < 0) { death.seenLog = n; return; }
    if (n < death.seenLog) death.seenLog = 0;
    if (n > death.seenLog) {
      death.seenLog = n;
      var last = f.log[n - 1];
      if (last && last.kind === "skanked" && !st.extraLifeSavedSkank) {
        death.pending = true;
        death.from = f.dice || 1 + Math.floor(Math.random() * 6);
        f.gambleOpen = false;
        st.message = "DICE WITH DEATH! Sudden-death HI / LO on " + death.from + " — win to stay on the board, lose and it's back to the reels!";
        UI.render();
        paintDeath();
      }
    }
  }
  function paintDeath() {
    var tile = document.querySelector('.atile.death');
    if (tile) { tile.classList.toggle("deathLive", death.pending); tile.classList.toggle("here", death.pending || tile.classList.contains("here")); }
    document.body.classList.toggle("diceDeath", death.pending);
    var cue = document.getElementById("pullArmCue");
    if (death.pending) {
      ["hold0", "hold1"].forEach(function (id, i) {
        var b = $(id); b.disabled = false; b.classList.remove("mf-hold", "mf-nudge"); b.classList.add(i === 0 ? "mf-hi" : "mf-lo");
        b.querySelector(".mfMain").textContent = i === 0 ? "HI" : "LO";
      });
      var h2 = $("hold2"); h2.disabled = true;
      $("spinBtn").disabled = true;
      $("lever").classList.add("disabled");
      if (cue) cue.textContent = "HI or LO!";
    }
  }
  function resolveDeath(dir) {
    if (!death.pending) return;
    var st = game.state, f = st.feature;
    var range = 6;
    var from = death.from || 1;
    var next = 1 + Math.floor(Math.random() * range);
    var tries = 0;
    while (next === from && tries++ < 10) next = 1 + Math.floor(Math.random() * range);
    var win = dir === "hi" ? next > from : next < from;
    death.pending = false;
    if (f) f.dice = next;
    if (win) {
      if (f) f.gambleOpen = true;
      st.message = "DICE WITH DEATH — HI-LO WIN! " + from + " → " + next + " · you stay on the board!";
    } else if (st.extraLife) {
      st.extraLife = false;
      if (f) f.gambleOpen = true;
      st.message = "DICE WITH DEATH — " + from + " → " + next + " ... but ♥ EXTRA LIFE kept you on the board!";
    } else {
      var bank = f ? (f.bank || 0) : 0;
      if (f) { f.done = true; if ((f.spinsWon || 0) > 0) UI.wallet.addBanked(f.spinsWon, "On't Graft · Feature Board bonus spins"); }
      if (bank > 0) UI.wallet.addTokens(bank, "On't Graft · Feature Board dice with death");
      st.phase = "idle";
      st.message = "DICE WITH DEATH — HI-LO LOSE! " + from + " → " + next + " · back to the reels" + (bank ? " with " + bank + " fun tokens banked" : "") + ".";
    }
    death.seenLog = logLen();
    UI.render();
    paintDeath();
    if (cueReset()) {}
  }
  function cueReset() { var cue = document.getElementById("pullArmCue"); if (cue) cue.textContent = "PULL ARM ▶"; return true; }
  holds.forEach(function (b, r) {
    b.addEventListener("click", function (e) {
      if (!death.pending) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (r < 2) resolveDeath(r === 0 ? "hi" : "lo");
    }, true);
  });
  ["hiBtn", "loBtn"].forEach(function (id, i) {
    $(id).addEventListener("click", function (e) {
      if (!death.pending) return;
      e.stopImmediatePropagation(); e.preventDefault(); resolveDeath(i === 0 ? "hi" : "lo");
    }, true);
  });
  ["spinBtn", "lever"].forEach(function (id) {
    $(id).addEventListener("click", function (e) { if (death.pending) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    $(id).addEventListener("pointerdown", function (e) { if (death.pending) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  });
  setInterval(function () { deathWatch(); if (death.pending) paintDeath(); }, 150);
  window.OntGraftDiceDeath = { state: function () { return { pending: death.pending, from: death.from }; }, force: function () { death.pending = true; death.from = (game.state.feature && game.state.feature.dice) || 3; paintDeath(); } };

  // multi-function routing (capture phase, before the plain HOLD handler)
  holds.forEach(function (b, r) {
    b.addEventListener("click", function (e) {
      var ph = game.state.phase;
      if (ph === "nudge") {
        e.stopImmediatePropagation(); e.preventDefault();
        var reel = document.querySelector('.reel[data-reel="' + r + '"]');
        if (reel) reel.click();
        setTimeout(paintMf, 20);
        return;
      }
      var gambleLive = ph === "win" || ph === "hilo" || (ph === "feature" && game.state.feature && game.state.feature.gambleOpen);
      if (gambleLive && r < 2) {
        e.stopImmediatePropagation(); e.preventDefault();
        $(r === 0 ? "hiBtn" : "loBtn").click();
        setTimeout(paintMf, 20);
      }
    }, true);
  });

  function paintMf() {
    var st = game.snapshot(), ph = st.phase;
    var featureGamble = ph === "feature" && st.feature && st.feature.gambleOpen && !st.orb;
    var mode = ph === "hold" ? "hold" : ph === "nudge" ? "nudge" : (ph === "win" || ph === "hilo" || featureGamble) ? "hilo" : "idle";
    var deck = $("controls");
    deck.dataset.mf = mode;
    holds.forEach(function (b, r) {
      b.classList.remove("mf-hold", "mf-nudge", "mf-hi", "mf-lo");
      var main = b.querySelector(".mfMain");
      if (mode === "hold") {
        b.disabled = false; b.classList.add("mf-hold");
        main.textContent = "HOLD " + (r + 1);
      } else if (mode === "nudge") {
        b.disabled = false; b.classList.add("mf-nudge");
        main.textContent = "NUDGE " + (r + 1);
      } else if (mode === "hilo" && r < 2) {
        var src = $(r === 0 ? "hiBtn" : "loBtn");
        b.disabled = !!src.disabled;
        b.classList.add(r === 0 ? "mf-hi" : "mf-lo");
        main.textContent = r === 0 ? "HI" : "LO";
      } else {
        b.disabled = true;
        main.textContent = "HOLD " + (r + 1);
      }
      b.setAttribute("aria-label", main.textContent + (r === 0 ? ", also Nudge or Hi" : r === 1 ? ", also Nudge or Lo" : ", also Nudge"));
    });
    // pip strip under the HI-LO dice window
    var d = st.feature && st.feature.dice != null && (ph === "feature" || ph === "skill") ? st.feature.dice : (ph === "hilo" && st.hilo ? st.hilo.number : null);
    var ps = $("pipStrip");
    if (ps) Array.prototype.forEach.call(ps.querySelectorAll("i"), function (el) { el.classList.toggle("on", d != null && +el.dataset.p === d); });
    // 3-key gold vault: lights with zones climbed + coin fragments
    var lad = st.feature && (ph === "feature" || ph === "skill") ? (st.feature.ladder || 0) : 0;
    var keys = ph === "skill" ? 3 : Math.max(lad >= 5 ? 3 : lad >= 3 ? 2 : lad >= 1 ? 1 : 0, Math.min(3, Math.floor((st.fragments || 0) / 2)));
    var vk = $("vaultKeys");
    if (vk) Array.prototype.forEach.call(vk.children, function (el) { el.classList.toggle("on", +el.dataset.k <= keys); });
    var vf = $("vaultFoot"); if (vf) vf.textContent = keys + " / 3 KEYS";
    // arm cue on the feature board
    var lever = $("lever");
    var cue = ph === "feature" && !st.orb;
    if (lever) lever.classList.toggle("boardCue", cue);
    var pc = $("pullArmCue"); if (pc) pc.classList.toggle("show", cue);
    if (death.pending) paintDeath();
  }

  // align the 3 reel buttons dead under reels 1, 2, 3
  function align() {
    var reels = $("reels"), row = $("reelBtnRow"), deck = $("controls");
    if (!reels || !row || !deck) return;
    var cells = reels.querySelectorAll(".reel");
    if (cells.length < 3) return;
    var a = cells[0].getBoundingClientRect(), c = cells[2].getBoundingClientRect(), d = deck.getBoundingClientRect();
    if (!a.width) return;
    var cs = getComputedStyle(deck);
    var left = a.left - d.left - parseFloat(cs.borderLeftWidth || 0) - parseFloat(cs.paddingLeft || 0);
    row.style.marginLeft = left.toFixed(2) + "px";
    row.style.width = (c.right - a.left).toFixed(2) + "px";
    row.style.paddingLeft = "0px"; row.style.paddingRight = "0px";
    row.style.gridTemplateColumns = a.width.toFixed(2) + "px " + cells[1].getBoundingClientRect().width.toFixed(2) + "px " + c.width.toFixed(2) + "px";
    row.style.justifyContent = "space-between";
  }
  window.addEventListener("resize", align);
  window.addEventListener("load", align);
  if (window.ResizeObserver) { var ro = new ResizeObserver(align); ro.observe($("reels")); ro.observe($("controls")); }
  setInterval(function () { paintMf(); align(); }, 200);
  document.addEventListener("click", function () { setTimeout(function () { paintMf(); align(); }, 30); }, true);
  paintMf(); align();
})();
