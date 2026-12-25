/* ===== OLL-431: On't Graft real UK pub-bandit mechanics — Nudge Bank, Hold After Win, Cash Repeater, dark-until-lit Feature lamp tiles (25 Dec 2026, JS47) =====
   Modular bolt-on. Each mechanic has its own ON/OFF + dials behind the owner PIN (stored in its own key, never touching core owner dials).
   Hooks called from banditFix.js: afterBase, act, lever, paint, boardCollected, winCollected, nudgeMsgGuard. */
(function (root) {
  "use strict";

  // ---------------- pure logic (also unit-tested in node) ----------------
  var LADDER_KEY = "ont_graft_real_bandit_owner_v1";
  var DEFAULTS = {
    nudgeBankOn: true, nudgeBankChance: 20,      // % of non-winning Level 1 spins that award a Nudge Bank
    holdAfterWinOn: true, holdAfterWinChance: 22, // % of modest Level 1 line wins that offer HOLD AFTER WIN
    repeaterOn: true, repeaterChance: 40, repeaterMinWin: 30, repeaterL2Min: 200, repeaterMax: 2,
    laddersOn: true
  };
  function clampInt(v, lo, hi, d) { v = Math.floor(Number(v)); if (!isFinite(v)) v = d; return Math.max(lo, Math.min(hi, v)); }
  function normalise(o) {
    o = o || {};
    var d = {};
    Object.keys(DEFAULTS).forEach(function (k) { d[k] = o[k] === undefined ? DEFAULTS[k] : o[k]; });
    ["nudgeBankOn", "holdAfterWinOn", "repeaterOn", "laddersOn"].forEach(function (k) { d[k] = d[k] !== false; });
    d.nudgeBankChance = clampInt(d.nudgeBankChance, 0, 100, 20);
    d.holdAfterWinChance = clampInt(d.holdAfterWinChance, 0, 100, 22);
    d.repeaterChance = clampInt(d.repeaterChance, 0, 100, 40);
    d.repeaterMinWin = clampInt(d.repeaterMinWin, 0, 100000, 30);
    d.repeaterL2Min = clampInt(d.repeaterL2Min, 0, 100000, 200);
    d.repeaterMax = clampInt(d.repeaterMax, 1, 2, 2);
    return d;
  }
  // Decide a Nudge Bank award on a miss. rnd() -> [0,1). Returns 0 (none) or 1..3.
  function rollNudgeBank(cfg, rnd, nearMiss) {
    if (!cfg.nudgeBankOn) return 0;
    var pct = cfg.nudgeBankChance + (nearMiss ? 10 : 0); // near misses (one nudge from a win) feel juicier
    if (rnd() * 100 >= pct) return 0;
    var r = rnd();
    return r < 0.45 ? 1 : r < 0.8 ? 2 : 3;
  }
  function rollHoldAfterWin(cfg, rnd, win, jackpotish) {
    if (!cfg.holdAfterWinOn || !(win > 0) || jackpotish) return false;
    return rnd() * 100 < cfg.holdAfterWinChance;
  }
  function rollRepeater(cfg, rnd, amount, level2) {
    if (!cfg.repeaterOn || !(amount > 0)) return false;
    if (amount < (level2 ? cfg.repeaterL2Min : cfg.repeaterMinWin)) return false;
    return rnd() * 100 < cfg.repeaterChance;
  }
  // Repeater outcome: YES doubles (adds the same amount again), NO keeps the win safe.
  function repeaterResult(yes, amount, repeatsDone, maxRepeats) {
    if (yes) return { yes: true, add: amount, again: repeatsDone + 1 < maxRepeats };
    return { yes: false, add: 0, again: false };
  }
  function stepLadder(cur, by) { return Math.max(0, Math.min(5, (cur || 0) + (by || 1))); }
  var Logic = { DEFAULTS: DEFAULTS, KEY: LADDER_KEY, normalise: normalise, rollNudgeBank: rollNudgeBank, rollHoldAfterWin: rollHoldAfterWin, rollRepeater: rollRepeater, repeaterResult: repeaterResult, stepLadder: stepLadder };
  root.OntGraftRealBanditLogic = Logic;
  if (typeof module !== "undefined" && module.exports) module.exports = Logic;

  // ---------------- browser bolt-on ----------------
})(typeof globalThis !== "undefined" ? globalThis : this);
