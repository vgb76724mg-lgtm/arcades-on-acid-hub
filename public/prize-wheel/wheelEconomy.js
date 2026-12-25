/* PICK A PRIZE WHEEL — shared 20-outcome economy engine (local build, credit: JS47)
 * Same 20 outcomes + Classic tightened weights as the On't Graft 3D Big Wheel.
 * Free fun Acid Tokens + Club Pass unlocks only · £0 cash value · zero cash-out.
 * The private Pass Prize Pool hopper is owner-only and its stock is never shown to players.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PrizeWheelEconomy = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Index order matches On't Graft bigWheel.js PANELS.
  var OUTCOMES = [
    { id: "50",          label: "50 TKNS",            short: "50",     kind: "tokens",  tokens: 50 },
    { id: "cashin300",   label: "CASH IN HAND · 300", short: "300",    kind: "tokens",  tokens: 300 },
    { id: "spins2",      label: "+2 FREE SPINS",      short: "+2 SPIN", kind: "spins",  tokens: 75,  spins: 2 },
    { id: "100",         label: "100 TKNS",           short: "100",    kind: "tokens",  tokens: 100 },
    { id: "day",         label: "DAY PASS",           short: "DAY PASS", kind: "pass",  pass: "day",     passName: "DAY PASS",     tokens: 300, fallback: 400 },
    { id: "mystery",     label: "MYSTERY PRIZE",      short: "MYSTERY", kind: "mystery", tokens: 150 },
    { id: "200",         label: "200 TKNS",           short: "200",    kind: "tokens",  tokens: 200 },
    { id: "super350",    label: "SUPER WIN · 350",    short: "350",    kind: "tokens",  tokens: 350 },
    { id: "shield",      label: "SHIELD +150",        short: "SHIELD", kind: "tokens",  tokens: 150 },
    { id: "mega500",     label: "MEGA WIN · 500",     short: "500",    kind: "tokens",  tokens: 500 },
    { id: "lottery8000", label: "LIFE'S A LOTTERY · 8,000", short: "8,000", kind: "lottery", tokens: 8000 },
    { id: "jackpot1000", label: "JACKPOT · 1,000",    short: "JACKPOT", kind: "jackpot", tokens: 1000 },
    { id: "weekend",     label: "WEEKEND PASS",       short: "WKND PASS", kind: "pass", pass: "weekend", passName: "WEEKEND PASS", tokens: 450, fallback: 600 },
    { id: "spins3",      label: "+3 FREE SPINS",      short: "+3 SPIN", kind: "spins",  tokens: 100, spins: 3 },
    { id: "luckydip175", label: "LUCKY DIP · 175",    short: "175",    kind: "tokens",  tokens: 175 },
    { id: "nugget400",   label: "GOLDEN NUGGET · 400", short: "400",   kind: "tokens",  tokens: 400 },
    { id: "vip",         label: "VIP CLUB PASS",      short: "VIP PASS", kind: "pass",  pass: "vip",     passName: "VIP CLUB PASS", tokens: 600, fallback: 1000 },
    { id: "again",       label: "SPIN AGAIN!",        short: "AGAIN",  kind: "again",   tokens: 100 },
    { id: "pubtab125",   label: "PUB TAB · 125",      short: "125",    kind: "tokens",  tokens: 125 },
    { id: "double",      label: "2× DOUBLE POT!",     short: "2× POT", kind: "tokens",  tokens: 200 }
  ];

  // Classic tightened weights out of 1,000 (On't Graft RATIO_PRESETS.classic.wheel).
  var CLASSIC_WEIGHTS = [150, 45, 70, 130, 25, 55, 90, 30, 50, 15, 3, 10, 12, 45, 80, 22, 6, 35, 105, 22];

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

  // Weights for this spin: identical base on both wheels; Crowd & Host Boost scales Pass Prize panels only.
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

  /* Resolve one spin.
   * input: { playerCount, wallet: { balance, holdsPass }, config, rng, forceIndex, giftRng }
   * returns { index, outcome, wheelLabel, award, hopper }  (hopper = updated private copy)
   * award: { type: "tokens"|"pass"|"gift", tokens, spins, extraSpin, pass, passName, giftCode, title, detail }
   */
  function resolveSpin(input) {
    input = input || {};
    var cfg = normaliseConfig(input.config);
    var hopper = clone(cfg.hopper);
    var weights = weightsFor(input.playerCount, cfg);
    var idx = input.forceIndex == null ? pickIndex(weights, input.rng) : ((Math.floor(input.forceIndex) % 20) + 20) % 20;
    var o = OUTCOMES[idx];
    var award;
    if (o.kind === "pass") {
      if (hopper[o.pass] > 0) {
        hopper[o.pass] -= 1;
        if (cfg.giftOnlyOnComfort && isComfortable(input.wallet, cfg)) {
          award = { type: "gift", tokens: 0, pass: o.pass, passName: o.passName, giftCode: makeGiftCode(input.giftRng || input.rng),
            title: "🎁 GIFT PASS WON — PASS IT TO A MATE!", detail: o.passName + " · gift only · free Club Pass unlock" };
        } else {
          award = { type: "pass", tokens: 0, pass: o.pass, passName: o.passName,
            title: "🎟️ " + o.passName + " WON!", detail: "Added to your Acid Wallet · free Club Pass unlock" };
        }
      } else {
        // Private hopper empty: clean fun-token fallback, nothing disclosed.
        award = { type: "tokens", tokens: o.fallback, title: "+" + o.fallback.toLocaleString("en-GB") + " ACID TOKENS!", detail: "Fun Acid Tokens added to your wallet" };
      }
    } else if (o.kind === "again") {
      award = { type: "tokens", tokens: o.tokens, extraSpin: true, title: "SPIN AGAIN! +" + o.tokens + " ACID TOKENS", detail: "One more go on the prize wheel" };
    } else if (o.kind === "spins") {
      award = { type: "tokens", tokens: o.tokens, spins: o.spins, title: o.label + "! +" + o.tokens + " ACID TOKENS", detail: "Free spins banked · fun tokens only" };
    } else {
      award = { type: "tokens", tokens: o.tokens, title: "+" + o.tokens.toLocaleString("en-GB") + " ACID TOKENS!", detail: o.label + " · fun tokens only" };
    }
    award.spins = award.spins || 0;
    award.extraSpin = !!award.extraSpin;
    return { index: idx, outcome: clone(o), weights: weights, award: award, hopper: hopper };
  }

  return {
    OUTCOMES: OUTCOMES, CLASSIC_WEIGHTS: CLASSIC_WEIGHTS, DEFAULT_CONFIG: DEFAULT_CONFIG,
    normaliseConfig: normaliseConfig, crowdMultiplier: crowdMultiplier, weightsFor: weightsFor,
    pickIndex: pickIndex, isComfortable: isComfortable, makeGiftCode: makeGiftCode, resolveSpin: resolveSpin
  };
});
