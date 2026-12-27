/* ACID BIG DRUM · 18-tile show drum economy (local build, credit: JS47)
 * 13 real prizes + 5 full-size cheesy "Not a" PRIZE tiles that are visual only and never picked.
 * Weights out of 1,000 (Gavin's proposed odds, 27 Dec 2026):
 *   10,000 jackpot 0.3% · 2,000 1% · 1,000 2.7% · 500 5% · 250 11% · Bronze ticket 3% · Silver ticket 0.6% · Gold ticket 0.2%.
 *   Remaining 76.2% spread over 50, 100, Spin Again +100, Mystery Bonus and +3 Free Spins so the average
 *   token payout stays at the previous 20-panel economy's 196.5 (fallback values when the private pool is empty).
 * Tickets: Bronze = Day Pass, Silver = Weekend Pass, Gold = VIP Club Pass from the private Pass Prize Pool;
 * an empty tier pays its fun-token fallback, exactly as before.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PrizeWheelEconomy = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var OUTCOMES = [
    { id: "jackpot10000", label: "10,000 JACKPOT", short: "10,000", kind: "lottery", tokens: 10000 },
    { id: "250",          label: "250 TOKENS",     short: "250",    kind: "tokens",  tokens: 250 },
    { id: "bronze",       label: "BRONZE TICKET",  short: "BRONZE", kind: "pass", pass: "day",     passName: "BRONZE TICKET", tokens: 300, fallback: 400 },
    { id: "50",           label: "50 TOKENS",      short: "50",     kind: "tokens",  tokens: 50 },
    { id: "again",        label: "SPIN AGAIN!",    short: "AGAIN",  kind: "again",   tokens: 100 },
    { id: "1000",         label: "1,000 TOKENS",   short: "1,000",  kind: "jackpot", tokens: 1000 },
    { id: "silver",       label: "SILVER TICKET",  short: "SILVER", kind: "pass", pass: "weekend", passName: "SILVER TICKET", tokens: 450, fallback: 600 },
    { id: "100",          label: "100 TOKENS",     short: "100",    kind: "tokens",  tokens: 100 },
    { id: "mystery",      label: "MYSTERY BONUS",  short: "MYSTERY", kind: "mystery", tokens: 150 },
    { id: "2000",         label: "2,000 TOKENS",   short: "2,000",  kind: "jackpot", tokens: 2000 },
    { id: "gold",         label: "GOLD TICKET",    short: "GOLD",   kind: "pass", pass: "vip",     passName: "GOLD TICKET", tokens: 600, fallback: 1000 },
    { id: "500",          label: "500 TOKENS",     short: "500",    kind: "tokens",  tokens: 500 },
    { id: "spins3",       label: "+3 FREE SPINS",  short: "+3 SPIN", kind: "spins",  tokens: 100, spins: 3 }
  ];
  var CLASSIC_WEIGHTS = [3, 110, 30, 536, 60, 27, 6, 50, 50, 10, 2, 50, 66];

  // Visual drum order (matches the approved preview). outcome = index into OUTCOMES, or cheesy key.
  var TILES = [
    { outcome: 0,  k: "jackpot", main: "10,000", sub: "\u2605 JACKPOT \u2605" },
    { outcome: 1,  k: "tok", main: "250", sub: "TOKENS" },
    { cheesy: "toaster", k: "cheesy" },
    { outcome: 2,  k: "bronze", main: "BRONZE", sub: "TICKET" },
    { outcome: 3,  k: "tok", main: "50", sub: "TOKENS" },
    { outcome: 4,  k: "bonus", main: "SPIN AGAIN!", sub: "+100 TOKENS" },
    { cheesy: "cuddly", k: "cheesy" },
    { outcome: 5,  k: "big", main: "1,000", sub: "TOKENS" },
    { cheesy: "goldfish", k: "cheesy" },
    { outcome: 6,  k: "silver", main: "SILVER", sub: "TICKET" },
    { outcome: 7,  k: "tok", main: "100", sub: "TOKENS" },
    { outcome: 8,  k: "bonus", main: "MYSTERY", sub: "BONUS" },
    { outcome: 9,  k: "big", main: "2,000", sub: "TOKENS" },
    { cheesy: "speedboat", k: "cheesy" },
    { outcome: 10, k: "gold", main: "GOLD", sub: "TICKET" },
    { outcome: 11, k: "tok", main: "500", sub: "TOKENS" },
    { outcome: 12, k: "bonus", main: "+3", sub: "FREE SPINS" },
    { cheesy: "caravan", k: "cheesy" }
  ];
  var SLOT_OF = [];
  TILES.forEach(function (t, i) { if (t.outcome != null) SLOT_OF[t.outcome] = i; });
  var CHEESY_SLOTS = TILES.map(function (t, i) { return t.cheesy ? i : -1; }).filter(function (i) { return i >= 0; });

  var DEFAULT_CONFIG = {
    hopper: { day: 0, weekend: 0, vip: 0 },
    comfortThreshold: 15000,
    crowdBoost: { few: 1.0, mid: 1.25, many: 1.5 },
    pickSeconds: 8,
    autoPick: "drum",
    giftOnlyOnComfort: true
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clampInt(n, lo, hi, d) { n = Math.floor(Number(n)); if (!isFinite(n)) return d; return Math.max(lo, Math.min(hi, n)); }
  function clampNum(n, lo, hi, d) { n = Number(n); if (!isFinite(n)) return d; return Math.max(lo, Math.min(hi, n)); }

  function normaliseConfig(c) {
    c = c && typeof c === "object" ? c : {};
    var d = clone(DEFAULT_CONFIG);
    var h = c.hopper && typeof c.hopper === "object" ? c.hopper : {};
    d.hopper = { day: clampInt(h.day, 0, 9999, 0), weekend: clampInt(h.weekend, 0, 9999, 0), vip: clampInt(h.vip, 0, 9999, 0) };
    d.comfortThreshold = clampInt(c.comfortThreshold, 0, 10000000, 15000);
    var b = c.crowdBoost && typeof c.crowdBoost === "object" ? c.crowdBoost : {};
    d.crowdBoost = { few: clampNum(b.few, 0, 10, 1.0), mid: clampNum(b.mid, 0, 10, 1.25), many: clampNum(b.many, 0, 10, 1.5) };
    d.pickSeconds = clampInt(c.pickSeconds, 3, 30, 8);
    d.autoPick = c.autoPick === "spin" ? "spin" : "drum";
    d.giftOnlyOnComfort = c.giftOnlyOnComfort !== false;
    return d;
  }

  function crowdMultiplier(playerCount, cfg) {
    cfg = normaliseConfig(cfg);
    var n = Math.max(1, Math.floor(Number(playerCount) || 1));
    if (n <= 2) return cfg.crowdBoost.few;
    if (n <= 4) return cfg.crowdBoost.mid;
    return cfg.crowdBoost.many;
  }

  function weightsFor(playerCount, cfg) {
    var m = crowdMultiplier(playerCount, cfg);
    return OUTCOMES.map(function (o, i) { return o.kind === "pass" ? CLASSIC_WEIGHTS[i] * m : CLASSIC_WEIGHTS[i]; });
  }

  function pickIndex(weights, rng) {
    rng = rng || Math.random;
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = rng() * total;
    for (var i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
    return weights.length - 1;
  }

  function isComfortable(wallet, cfg) {
    cfg = normaliseConfig(cfg);
    wallet = wallet || {};
    var bal = Math.max(0, Math.round(Number(wallet.balance) || 0));
    return bal >= cfg.comfortThreshold || wallet.holdsPass === true;
  }

  function makeGiftCode(rng) {
    rng = rng || Math.random;
    var A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 8; i++) s += A.charAt(Math.floor(rng() * A.length));
    return "MATE-" + s;
  }

  var NREAL = OUTCOMES.length;
  function resolveSpin(input) {
    input = input || {};
    var cfg = normaliseConfig(input.config);
    var hopper = clone(cfg.hopper);
    var weights = weightsFor(input.playerCount, cfg);
    var idx = input.forceIndex == null ? pickIndex(weights, input.rng) : ((Math.floor(input.forceIndex) % NREAL) + NREAL) % NREAL;
    var o = OUTCOMES[idx];
    var award;
    if (o.kind === "pass") {
      if (hopper[o.pass] > 0) {
        hopper[o.pass] -= 1;
        if (cfg.giftOnlyOnComfort && isComfortable(input.wallet, cfg)) {
          award = { type: "gift", tokens: 0, pass: o.pass, passName: o.passName, giftCode: makeGiftCode(input.giftRng || input.rng),
            title: "\uD83C\uDF81 GIFT TICKET WON \u2014 PASS IT TO A MATE!", detail: o.passName + " \u00b7 gift only \u00b7 free Club Pass unlock" };
        } else {
          award = { type: "pass", tokens: 0, pass: o.pass, passName: o.passName,
            title: "\uD83C\uDF9F\uFE0F " + o.passName + " WON!", detail: "Saved on this phone \u00b7 free Club Pass unlock" };
        }
      } else {
        award = { type: "tokens", tokens: o.fallback, title: "+" + o.fallback.toLocaleString("en-GB") + " ACID TOKENS!", detail: "Fun Acid Tokens added to your chips" };
      }
    } else if (o.kind === "again") {
      award = { type: "tokens", tokens: o.tokens, extraSpin: true, title: "SPIN AGAIN! +" + o.tokens + " ACID TOKENS", detail: "One more go on the prize wheel" };
    } else if (o.kind === "spins") {
      award = { type: "tokens", tokens: o.tokens, spins: o.spins, title: o.label + "! +" + o.tokens + " ACID TOKENS", detail: "Free spins banked \u00b7 fun tokens only" };
    } else {
      award = { type: "tokens", tokens: o.tokens, title: "+" + o.tokens.toLocaleString("en-GB") + " ACID TOKENS!", detail: o.label + " \u00b7 fun tokens only" };
    }
    award.spins = award.spins || 0;
    award.extraSpin = !!award.extraSpin;
    return { index: idx, slot: SLOT_OF[idx], outcome: clone(o), weights: weights, award: award, hopper: hopper };
  }

  return {
    OUTCOMES: OUTCOMES, CLASSIC_WEIGHTS: CLASSIC_WEIGHTS, DEFAULT_CONFIG: DEFAULT_CONFIG,
    TILES: TILES, SLOT_OF: SLOT_OF, CHEESY_SLOTS: CHEESY_SLOTS,
    normaliseConfig: normaliseConfig, crowdMultiplier: crowdMultiplier, weightsFor: weightsFor,
    pickIndex: pickIndex, isComfortable: isComfortable, makeGiftCode: makeGiftCode, resolveSpin: resolveSpin
  };
});
