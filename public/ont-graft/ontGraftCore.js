/* On't Graft · 90s British pub fruit machine engine (local build, 25 Dec 2026, JS47)
   100% original cabinet · free fun Acid Tokens only · no cash value · no cash-out.
   Pure game logic + Acid Wallet sync (aoa_wallet_mock_v1, same keys as the Hub and Neon Pub Quiz).
   Works in the browser (window.OntGraftCore) and in Node (module.exports) for the unit tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.OntGraftCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var WALLET_KEY = "aoa_wallet_mock_v1";
  var WALLET_COOKIE = "aoa_wallet_sync";
  var OWNER_KEY = "aoa_ont_graft_owner_v1";
  var SETTINGS_KEY = "aoa_ont_graft_settings_v1";
  var HINT_KEY = "aoa_ont_graft_hint_seen_v1";
  var STATE_KEY = "aoa_ont_graft_state_v1";
  var OWNER_PIN = "4444";
  var STARTER_CHIPS = 5000;
  var REFILL_TOKENS = 1000;

  // ---------- symbols (all original tradesman / pub icons) ----------
  var SYMBOLS = {
    cherry: { id: "cherry", name: "Cherries",       pay: 20 },
    lemon:  { id: "lemon",  name: "Lemon",          pay: 30 },
    plum:   { id: "plum",   name: "Plum",           pay: 40 },
    melon:  { id: "melon",  name: "Melon",          pay: 60 },
    bell:   { id: "bell",   name: "Golden Bell",    pay: 120 },
    frog:   { id: "frog",   name: "Perp Frog",      pay: 160 },
    bar:    { id: "bar",    name: "BAR",            pay: 300 },
    seven:  { id: "seven",  name: "Lucky Red 7",    pay: 500 },
    bonus:  { id: "bonus",  name: "Graft Bonus",    pay: 0 },
    coin:   { id: "coin",   name: "Coin Fragment",  pay: 0 }
  };
  var PAY_ORDER = ["seven", "bar", "frog", "bell", "melon", "plum", "lemon", "cherry"];

  // 20-stop strips: [symbol, trail pips]. Three BONUS on the line starts the Graft Feature Board.
  function S(sym, pip) { return { sym: sym, pip: pip || 0 }; }
  var STRIPS = [
    [S("cherry",1), S("lemon",0), S("plum",2), S("melon",0), S("cherry",0), S("bell",1), S("lemon",0), S("frog",0),
     S("bonus",1), S("plum",0), S("cherry",0), S("cherry",2), S("coin",0), S("melon",1), S("bar",0), S("lemon",0),
     S("bell",3), S("seven",0), S("plum",1), S("frog",0)],
    [S("lemon",0), S("cherry",2), S("melon",0), S("plum",1), S("bell",0), S("cherry",0), S("frog",1), S("lemon",0),
     S("bonus",0), S("melon",2), S("plum",0), S("cherry",1), S("cherry",0), S("coin",0), S("bell",0), S("bar",2),
     S("lemon",1), S("seven",0), S("frog",0), S("plum",4)],
    [S("plum",0), S("cherry",1), S("lemon",0), S("melon",1), S("bell",2), S("cherry",0), S("lemon",0), S("frog",1),
     S("bonus",2), S("plum",0), S("melon",0), S("cherry",0), S("coin",1), S("cherry",0), S("bar",1), S("bell",0),
     S("lemon",3), S("seven",0), S("frog",0), S("plum",1)]
  ];
  var STRIP_LEN = 20;

  // ---------- Graft Feature Board (16 lit squares, clockwise from START) ----------
  var BOARD = [
    { kind: "start",    label: "START" },
    { kind: "cashpot",  label: "CASHPOT",   amount: 60 },
    { kind: "spins",    label: "+1 SPIN",   amount: 1 },
    { kind: "robbed",   label: "ROBBED!" },
    { kind: "cashpot",  label: "CASHPOT",   amount: 90 },
    { kind: "fragment", label: "COIN BIT" },
    { kind: "skill",    label: "SKILL STOP" },
    { kind: "cashpot",  label: "CASHPOT",   amount: 120 },
    { kind: "jackpot",  label: "JACKPOT CHANCE", amount: 1000 },
    { kind: "slip",     label: "SLIP -2" },
    { kind: "cashpot",  label: "CASHPOT",   amount: 150 },
    { kind: "winlose",  label: "WIN / LOSE" },
    { kind: "fragment", label: "COIN BIT" },
    { kind: "collect",  label: "COLLECT" },
    { kind: "cashpot",  label: "CASHPOT",   amount: 180 },
    { kind: "skill",    label: "SKILL STOP" }
  ];
  // ---------- Top Glass Spring-Pull Prize / Hi-Lo Dice Wheel (replaces the 16-square outer board, 25 Dec 2026) ----------
  // 12 backlit wedges: climbs, prizes and classic pub pitfalls. Weights tuned by the 50,000-spin RTP sim.
  var WHEEL = [
    { kind: "step",     label: "+1 STEP",    steps: 1, weight: 15 },
    { kind: "cashpot",  label: "CASHPOT",    amount: 90, weight: 11 },
    { kind: "skanked",  label: "SKANKED!",   weight: 8 },
    { kind: "step2",    label: "+2 STEPS",   steps: 2, weight: 9 },
    { kind: "fragment", label: "COIN BIT",   weight: 8 },
    { kind: "robbed",   label: "ROBBED!",    weight: 5 },
    { kind: "step",     label: "+1 STEP",    steps: 1, weight: 13 },
    { kind: "winlose",  label: "WIN / LOSE", weight: 7 },
    { kind: "spins",    label: "+1 SPIN",    amount: 1, weight: 7 },
    { kind: "slip",     label: "SLIP -2",    weight: 7 },
    { kind: "cashpot",  label: "CASHPOT",    amount: 90, weight: 8 },
    { kind: "jackpot",  label: "JACKPOT CHANCE", amount: 1000, weight: 2 }
  ];
  var LADDER_RUNGS = 6;       // Middle Climb Ladder: rung 0 (START) .. 6 (TOP · JACKPOT CHANCE)
  var LADDER_VALUES = [0, 100, 200, 300, 400, 500, 1000];
  var WHEEL_MAX_SPINS = 6;    // safety: a wheel run that never reaches the top ends on the selector after this many pulls
  var SKANKED_HALF = true;
  var LADDER_RUNG_BONUS = 22;
  var TRAIL_STEPS = 8;
  var TRAIL_MAX = 12;        // trail can overshoot up to 12
  var STEP4 = 4;             // Step 4 mini-bonus
  var EXCHANGE_STEP = 3;     // Hi-Lo ladder rung (0-based) where EXCHANGE unlocks (the 500 rung)
  var ORB_WEDGES = [
    { id: "cash", label: "CASH CLIMB" }, { id: "nudges", label: "+2 NUDGES" }, { id: "coin", label: "COIN BIT" }, { id: "life", label: "EXTRA LIFE" },
    { id: "mystery", label: "MYSTERY" }, { id: "spins", label: "+2 SPINS" }, { id: "repeat", label: "HOLD TRAIL" }, { id: "jackpot", label: "TOP JACKPOT" }
  ];
  var STEP4_WEDGES = [
    { id: "again", label: "ADD AGAIN" }, { id: "nudges", label: "+2 NUDGES" }, { id: "holdtrail", label: "HOLD TRAIL" }, { id: "coin", label: "COIN BIT" },
    { id: "boost", label: "BOOST" }, { id: "life", label: "EXTRA LIFE" }, { id: "spins", label: "+2 SPINS" }, { id: "cash", label: "CASH CLIMB" }
  ];
  var HILO_LADDER = [1, 2, 3, 4, 5]; // multipliers of the reel win
  var FEATURE_MAX_ROLLS = 4;
  var JACKPOT_CHANCE_POT = 1120;
  var WINLOSE_BOOST = 120; // WIN / LOSE square: 50% chance to boost the board pot by this // Jackpot Chance square adds this to the board pot, then opens the boosted selector (tuned for ~90% Pub Classic)

  // ---------- owner dials ----------
  var DEFAULT_OWNER = {
    v: 1,
    preset: "sweet",
    spinCost: 50,
    holdChance: 30,         // OLL-424 Classic pub ratio preset default
    nudgeChance: 25,
    trailBoost: 0,
    fragmentDrop: 8,
    bonusSpinBoost: 25,
    jackpot: 1000,
    fragsPerCoin: 6,        // Coin Fragments needed to forge 1 Bonus Coin (owner dial: 4, 5, 6 or 8)
    twoKindPays: true,      // small left-to-right pair wins
    payoutFeel: "classic",  // Tight ~85% / Pub Classic ~90% / Loose ~96%
    repeatChanceEnabled: false,
    hiLoRange: 6,           // Top Glass wheel hub Hi-Lo / Dice range: 6 (default) or 12 (owner PIN switch)
    passPrizesEnabled: false, // OFF = fun tokens only on the selector lenses; ON = show Free Pass prize values
    // OLL-424 bolt-on: pub-bandit ratio preset (Tight Pub / Classic / Party) + strictly private Pass Prize Pool hopper
    ratioPreset: "classic",
    prizePool: { day: 0, weekend: 0, vip: 0 }
  };
  var FRAG_CHOICES = [4, 5, 6, 8];
  // Small 2-of-a-kind pays (left reel + middle reel match, right reel different), before preset scaling.
  var PAIR_PAYS = { seven: 50, bar: 40, frog: 35, bell: 30, melon: 25, plum: 25, lemon: 25, cherry: 25 };

  // Payout Feel dial (owner PIN): scales payouts so the machine mood can be tuned.
  // Multipliers are calibrated by the 10,000-spin Monte Carlo (see verification report).
  var PAYOUT_FEELS = {
    tight:   { label: "Tight ~85%",       target: 85, scale: 0.94 },
    classic: { label: "Pub Classic ~90%", target: 90, scale: 1.00 },
    loose:   { label: "Loose ~96%",       target: 96, scale: 1.07 }
  };
  var PRESETS = {
    sweet:    { label: "Pub Sweet Spot", payScale: 1.0,  holdChance: 35, nudgeChance: 30, fragmentDrop: 18, jackpot: 1000 },
    generous: { label: "Generous",       payScale: 1.5,  holdChance: 50, nudgeChance: 45, fragmentDrop: 28, jackpot: 1500 },
    tight:    { label: "Tight",          payScale: 0.7,  holdChance: 22, nudgeChance: 18, fragmentDrop: 10, jackpot: 750 }
  };
  // ---------- OLL-424: pub-bandit ratio presets (playbook 25 Dec 2026) ----------
  // 20-panel Big Wheel weights out of 1,000, in bigWheel.js PANELS index order.
  var BIG_WHEEL_PANEL_IDS = ["50", "cashin300", "spins2", "100", "day", "mystery", "200", "super350", "shield", "mega500",
    "lottery8000", "jackpot1000", "weekend", "spins3", "luckydip175", "nugget400", "vip", "again", "pubtab125", "double"];
  var BIG_WHEEL_PANEL_VALUE = [50, 300, 75, 100, 300, 150, 200, 350, 150, 500, 8000, 1000, 450, 100, 175, 400, 600, 100, 125, 200];
  var RATIO_PRESETS = {
    tightPub: { label: "Tight Pub", holdChance: 22, nudgeChance: 18, trailAdvancePct: 8,  boardRollCap: 4, gateBonus: 500,
      wheel: [175, 40, 70, 145, 18, 50, 90, 24, 50, 10, 1, 6, 8, 40, 85, 16, 3, 35, 120, 14] },
    classic:  { label: "Classic",   holdChance: 30, nudgeChance: 25, trailAdvancePct: 12, boardRollCap: 5, gateBonus: 1000,
      wheel: [150, 45, 70, 130, 25, 55, 90, 30, 50, 15, 3, 10, 12, 45, 80, 22, 6, 35, 105, 22] },
    party:    { label: "Party",     holdChance: 40, nudgeChance: 35, trailAdvancePct: 18, boardRollCap: 6, gateBonus: 1500,
      wheel: [120, 55, 70, 110, 40, 60, 85, 40, 50, 25, 8, 18, 22, 50, 70, 30, 12, 35, 80, 20] }
  };
  function ratioPresetOf(o) { var id = o && o.ratioPreset; return RATIO_PRESETS[id] ? id : "classic"; }
  function bigWheelWeights(presetId) { return (RATIO_PRESETS[presetId] || RATIO_PRESETS.classic).wheel.slice(); }
  // Weighted pick of the 20-panel Big Wheel. rng() -> [0,1). Returns panel index 0..19.
  function pickBigWheelPanel(presetId, rng) {
    var w = bigWheelWeights(presetId), total = 0, i;
    for (i = 0; i < w.length; i++) total += w[i];
    var x = ((rng || Math.random)()) * total;
    for (i = 0; i < w.length; i++) { if (x < w[i]) return i; x -= w[i]; }
    return w.length - 1;
  }
  var POOL_TIERS = ["day", "weekend", "vip"];

  var DEFAULT_SETTINGS = { sound: true, volume: 0.7, fastSpin: false, autoNudge: false, compact: false, useBanked: true };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clampInt(v, lo, hi, dflt) { v = Math.floor(Number(v)); if (!Number.isFinite(v)) v = dflt; return Math.max(lo, Math.min(hi, v)); }

  // ---------- storage adapters ----------
  function memoryStorage() {
    var m = {};
    return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
      setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
  }
  function browserStorage() { try { if (typeof localStorage !== "undefined") return localStorage; } catch (e) {} return memoryStorage(); }

  function createWallet(opts) {
    opts = opts || {};
    var ls = opts.storage || browserStorage();
    var useCookie = opts.cookie !== undefined ? !!opts.cookie : (typeof document !== "undefined");
    function lsGet(k) { try { return JSON.parse(ls.getItem(k) || "null"); } catch (e) { return null; } }
    function lsSet(k, v) { try { ls.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function cookieRead() {
      if (!useCookie) return null;
      try { var m = document.cookie.match(/(?:^|; )aoa_wallet_sync=([^;]*)/); return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch (e) { return null; }
    }
    function cookieWrite(S) {
      if (!useCookie) return;
      try {
        var c = clone(S); delete c.hist;
        var txt = encodeURIComponent(JSON.stringify(c));
        if (txt.length > 3800) { c.gifts = (c.gifts || []).slice(-6); txt = encodeURIComponent(JSON.stringify(c)); }
        document.cookie = WALLET_COOKIE + "=" + txt + "; path=/; max-age=31536000; SameSite=Lax";
      } catch (e) {}
    }
    // Same merge rule as the Hub profile helper and the Bonus Bandit core.
    function load() {
      var local = lsGet(WALLET_KEY), ck = cookieRead(), S;
      if (ck && (!local || (ck.bandit && (ck.bandit.rev || 0) > ((local.bandit && local.bandit.rev) || 0)))) {
        S = Object.assign({}, local || {}, ck);
        if (local && local.hist && !ck.hist) S.hist = local.hist;
      } else S = Object.assign({}, local || {});
      if (typeof S.chips !== "number" || !Number.isFinite(S.chips)) S.chips = STARTER_CHIPS;
      S.banditBankedSpins = Math.max(0, Math.floor(Number(S.banditBankedSpins) || 0));
      return S;
    }
    function save(S) {
      S.bandit = S.bandit || {};
      S.bandit.rev = (S.bandit.rev || 0) + 1;
      S.bandit.savedAt = Date.now();
      lsSet(WALLET_KEY, S);
      cookieWrite(S);
    }
    function hist(S, ic, t, amt) { S.hist = Array.isArray(S.hist) ? S.hist : []; S.hist.unshift({ ic: ic, t: t, d: "Just now", amt: amt, k: "c" }); S.hist = S.hist.slice(0, 14); }
    return {
      load: load, save: save, hist: hist,
      tokens: function () { return Math.max(0, Math.round(load().chips || 0)); },
      banked: function () { return load().banditBankedSpins; },
      addTokens: function (n, label) { var S = load(); S.chips = Math.max(0, Math.round((S.chips || 0) + n)); if (label) hist(S, n >= 0 ? "🍒" : "🎰", label, (n >= 0 ? "+" : "−") + Math.abs(Math.round(n))); save(S); return S.chips; },
      addBanked: function (n, label) { var S = load(); S.banditBankedSpins = Math.max(0, S.banditBankedSpins + Math.floor(n)); if (label) hist(S, "🎰", label, (n >= 0 ? "+" : "−") + Math.abs(n) + " spins"); save(S); return S.banditBankedSpins; },
      loadOwner: function () {
        var o = lsGet(OWNER_KEY) || {}, d = clone(DEFAULT_OWNER);
        Object.keys(d).forEach(function (k) { if (o[k] !== undefined) d[k] = o[k]; });
        d.spinCost = clampInt(d.spinCost, 0, 5000, 50);
        d.holdChance = clampInt(d.holdChance, 0, 100, 35);
        d.nudgeChance = clampInt(d.nudgeChance, 0, 100, 30);
        d.trailBoost = clampInt(d.trailBoost, 0, 4, 0);
        d.fragmentDrop = clampInt(d.fragmentDrop, 0, 100, 18);
        d.bonusSpinBoost = clampInt(d.bonusSpinBoost, 0, 100, 25);
        d.jackpot = clampInt(d.jackpot, 100, 100000, 1000);
        d.fragsPerCoin = FRAG_CHOICES.indexOf(Math.floor(Number(d.fragsPerCoin))) >= 0 ? Math.floor(Number(d.fragsPerCoin)) : 6;
        d.twoKindPays = d.twoKindPays !== false;
        if (!PAYOUT_FEELS[d.payoutFeel]) d.payoutFeel = "classic";
        d.hiLoRange = Math.floor(Number(d.hiLoRange)) === 12 ? 12 : 6;
        d.passPrizesEnabled = d.passPrizesEnabled === true;
        if (!RATIO_PRESETS[d.ratioPreset]) d.ratioPreset = "classic";
        var pp = d.prizePool && typeof d.prizePool === "object" ? d.prizePool : {};
        d.prizePool = { day: clampInt(pp.day, 0, 9999, 0), weekend: clampInt(pp.weekend, 0, 9999, 0), vip: clampInt(pp.vip, 0, 9999, 0) };
        if (!PRESETS[d.preset]) d.preset = "custom";
        return d;
      },
      saveOwner: function (o) { lsSet(OWNER_KEY, Object.assign({}, o, { v: 1 })); return this.loadOwner(); },
      applyPreset: function (id) {
        var p = PRESETS[id]; if (!p) return this.loadOwner();
        var o = this.loadOwner();
        o.preset = id; o.holdChance = p.holdChance; o.nudgeChance = p.nudgeChance; o.fragmentDrop = p.fragmentDrop; o.jackpot = p.jackpot;
        return this.saveOwner(o);
      },
      resetOwner: function () { try { ls.removeItem(OWNER_KEY); } catch (e) {} return this.loadOwner(); },
      applyRatioPreset: function (id) {
        if (!RATIO_PRESETS[id]) return this.loadOwner();
        var o = this.loadOwner(), p = RATIO_PRESETS[id];
        o.ratioPreset = id; o.holdChance = p.holdChance; o.nudgeChance = p.nudgeChance;
        return this.saveOwner(o);
      },
      ratioConfig: function () { var id = ratioPresetOf(this.loadOwner()); var p = RATIO_PRESETS[id]; return { id: id, label: p.label, holdChance: p.holdChance, nudgeChance: p.nudgeChance, trailAdvancePct: p.trailAdvancePct, boardRollCap: p.boardRollCap, gateBonus: p.gateBonus, wheel: p.wheel.slice() }; },
      // Private hopper: takes one pass of a tier if stock remains. Returns true when a pass was taken.
      takePoolPass: function (tier) {
        if (POOL_TIERS.indexOf(tier) < 0) return false;
        var o = this.loadOwner();
        if (!(o.prizePool[tier] > 0)) return false;
        o.prizePool[tier] -= 1;
        this.saveOwner(o);
        return true;
      },
      loadSettings: function () { var s = lsGet(SETTINGS_KEY) || {}; return Object.assign(clone(DEFAULT_SETTINGS), s); },
      saveSettings: function (s) { lsSet(SETTINGS_KEY, s); },
      hintSeen: function () { return lsGet(HINT_KEY) === true; },
      markHintSeen: function () { lsSet(HINT_KEY, true); },
      loadState: function () { return lsGet(STATE_KEY); },
      saveState: function (st) { lsSet(STATE_KEY, st); },
      storage: ls
    };
  }

  // ---------- helpers ----------
  function mod(n, m) { return ((n % m) + m) % m; }
  function stopAt(reel, idx) { return STRIPS[reel][mod(idx, STRIP_LEN)]; }
  function window3(reel, idx) { // [above, payline, below]
    return [stopAt(reel, idx - 1), stopAt(reel, idx), stopAt(reel, idx + 1)];
  }
  function lineOf(stops) { return stops.map(function (s, r) { return stopAt(r, s).sym; }); }

  function evaluate(stops, owner) {
    var line = lineOf(stops);
    var scale = PRESETS[owner && owner.preset] ? PRESETS[owner.preset].payScale : 1;
    if (owner && PAYOUT_FEELS[owner.payoutFeel]) scale *= PAYOUT_FEELS[owner.payoutFeel].scale;
    var res = { line: line, win: 0, symbol: null, bonusCount: line.filter(function (s) { return s === "bonus"; }).length,
      coins: line.filter(function (s) { return s === "coin"; }).length, feature: false, twoKind: false };
    if (res.bonusCount === 3) { res.feature = true; res.symbol = "bonus"; return res; }
    if (line[0] === line[1] && line[1] === line[2] && SYMBOLS[line[0]].pay > 0) {
      res.symbol = line[0];
      res.win = Math.round(SYMBOLS[line[0]].pay * scale);
    }
    var counts = {};
    line.forEach(function (s) { counts[s] = (counts[s] || 0) + 1; });
    res.twoKind = Object.keys(counts).some(function (s) { return counts[s] === 2 && SYMBOLS[s].pay > 0; });
    var paysPairs = !owner || owner.twoKindPays !== false;
    if (!res.win && paysPairs && line[0] === line[1] && line[1] !== line[2] && PAIR_PAYS[line[0]]) {
      res.symbol = line[0];
      res.pair = true;
      res.win = Math.max(5, Math.round(PAIR_PAYS[line[0]] * scale));
    }
    return res;
  }
  // Which reels, nudged down one step, would make a line win (near-miss helper).
  function nudgeWins(stops, owner) {
    var out = [];
    for (var r = 0; r < 3; r++) {
      var t = stops.slice(); t[r] = mod(t[r] - 1, STRIP_LEN);
      var e = evaluate(t, owner);
      if (e.win > 0 || e.feature) out.push(r);
    }
    return out;
  }

  // ---------- game ----------
  function createGame(opts) {
    opts = opts || {};
    var wallet = opts.wallet || createWallet(opts);
    var rng = opts.rng || Math.random;
    function ri(n) { return Math.floor(rng() * n) % n; }
    function chance(pct) { return rng() * 100 < pct; }

    var g = {
      stops: [1, 0, 2],
      held: [false, false, false],
      holdOffer: false,
      nudges: 0,
      trail: 0,
      fragments: 0,
      bonusCoins: 0,
      phase: "idle",          // idle | hold | nudge | win | hilo | feature | skill
      pendingWin: 0,
      winFrom: null,
      hilo: null,
      feature: null,
      skill: null,
      lastMode: null,
      lastResult: null,
      forced: null,
      message: "Press START or pull the lever to get on't graft!",
      extraLife: false,       // No-Lose shield: saves one wrong / tied Hi-Lo guess
      orb: null,              // Acid Orb bonus selector in play
      repeat: null,           // Repeat Chance offer
      trailHold: false,       // "Hold Trail" mini-bonus
      trailMark: 0,
      orbQueue: [],
      coinDoor: 0         // completed Coin wheels waiting to open the Final Jackpot Chance Selector
    };
    if (opts.restore !== false) {
      var saved = wallet.loadState();
      if (saved && Array.isArray(saved.stops)) {
        ["stops", "held", "trail", "fragments", "bonusCoins", "nudges", "extraLife"].forEach(function (k) { if (saved[k] !== undefined) g[k] = saved[k]; });
        // mid-feature / mid-gamble states are settled safely on reload: bank anything pending
        if (g.fragments >= owner().fragsPerCoin) normaliseFragments();
        if (saved.pendingWin > 0) { wallet.addTokens(saved.pendingWin, "On't Graft · win banked on return"); }
      }
    }
    function persist() {
      wallet.saveState({ stops: g.stops, held: g.held, trail: g.trail, fragments: g.fragments, bonusCoins: g.bonusCoins, nudges: 0, pendingWin: 0, extraLife: !!g.extraLife });
    }
    function owner() { return wallet.loadOwner(); }
    function feelScale() { var f = PAYOUT_FEELS[owner().payoutFeel] || PAYOUT_FEELS.classic; return f.scale; }
    function trailAdvancePct() {
      // OLL-424: Classic pub default tightens Level 2 entry to about 1 in 38 spins.
      var base = RATIO_PRESETS[ratioPresetOf(owner())].trailAdvancePct;
      var id = owner().payoutFeel; return id === "loose" ? base * 1.06 : id === "tight" ? base * 0.92 : base;
    }
    function repeatChancePct() { var id = owner().payoutFeel; return id === "loose" ? 18 : id === "tight" ? 16 : 30; }
    function boosted(o, pct, mode) { return mode === "banked" || mode === "coin" ? Math.min(100, pct + o.bonusSpinBoost) : pct; }

    function fragTarget() { return owner().fragsPerCoin; }
    function addFragments(n, events) {
      if (n <= 0) return;
      g.fragments += n;
      events.push({ type: "fragment", count: g.fragments });
      var target = fragTarget();
      while (g.fragments >= target) {
        g.fragments -= target;
        g.bonusCoins += 1;
        events.push({ type: "coinForged", bonusCoins: g.bonusCoins, target: target });
        g.coinDoor = (g.coinDoor || 0) + 1; // Door 2: a completed Coin wheel also opens the Final Jackpot Chance Selector
      }
    }

    function canSpin() { return g.phase === "idle" || g.phase === "hold"; }

    function chooseMode(want) {
      var o = owner(), W = wallet.load();
      if (g.bonusCoins > 0 && want !== "fun-force") return "coin";
      if (want === "banked" && W.banditBankedSpins > 0) return "banked";
      if (want === "fun") return W.chips >= o.spinCost || o.spinCost === 0 ? "fun" : (W.banditBankedSpins > 0 ? "banked" : "none");
      if (W.banditBankedSpins > 0 && wallet.loadSettings().useBanked !== false) return "banked";
      if (W.chips >= o.spinCost) return "fun";
      if (W.banditBankedSpins > 0) return "banked";
      return "none";
    }

    function spin(want) {
      if (g.orb) autoOrb();
      if (g.repeat) repeatChoice(false);
      if (!canSpin()) return { ok: false, reason: "busy", phase: g.phase };
      var o = owner();
      var mode = chooseMode(want);
      if (mode === "none") return { ok: false, reason: "broke", refill: true };
      var events = [];
      if (mode === "coin") { g.bonusCoins--; events.push({ type: "coinUsed" }); }
      else if (mode === "banked") { wallet.addBanked(-1, "On't Graft · banked bonus spin used"); events.push({ type: "bankedUsed" }); }
      else if (o.spinCost > 0) { wallet.addTokens(-o.spinCost, "On't Graft · spin"); events.push({ type: "paid", cost: o.spinCost }); }
      g.lastMode = mode;
      g.pendingWin = 0; g.hilo = null; g.skill = null;

      var heldBefore = g.held.slice();
      for (var r = 0; r < 3; r++) {
        if (g.forced && g.forced[r] != null) g.stops[r] = mod(g.forced[r], STRIP_LEN);
        else if (!heldBefore[r]) g.stops[r] = ri(STRIP_LEN);
      }
      g.forced = null;
      g.held = [false, false, false];
      g.holdOffer = false;
      g.nudges = 0;
      return settle(events, mode, true);
    }

    // Evaluate the payline after a spin or a nudge.
    function settle(events, mode, afterSpin) {
      var o = owner();
      var ev = evaluate(g.stops, o);
      var res = { ok: true, stops: g.stops.slice(), line: ev.line, win: ev.win, symbol: ev.symbol, events: events, mode: mode, feature: false };

      if (afterSpin) {
        // trail pips
        var pips = g.stops.reduce(function (a, s, r) { return Math.max(a, stopAt(r, s).pip || 0); }, 0); // biggest lit pip on the line
        if (pips > 0 && o.trailBoost > 0) pips += o.trailBoost;
        if (mode !== "fun" && pips > 0 && chance(o.bonusSpinBoost)) pips += 1;
        // Pub math: trail lights only sometimes, so the Feature Board stays a treat rather than every few spins.
        if (pips > 0 && (g.trail >= TRAIL_STEPS - 1 || chance(trailAdvancePct()))) { g.trail += pips; events.push({ type: "trail", pips: pips, trail: Math.min(TRAIL_MAX, g.trail) }); }
        // coin fragments: coin symbols on the line always drop, plus a random drop chance
        var drops = ev.coins;
        if (chance(boosted(o, o.fragmentDrop, mode))) drops += 1;
        if (drops > 0) addFragments(drops, events);
      }

      var trailFull = g.trail >= TRAIL_STEPS;
      if (ev.feature || trailFull) {
        if (ev.win > 0) { wallet.addTokens(ev.win, "On't Graft · reel win"); }
        var reached = Math.min(TRAIL_MAX, g.trail);
        var over = trailFull ? Math.max(0, reached - TRAIL_STEPS) : 0;
        if (!(g.trailHold && !trailFull)) g.trail = 0;
        g.trailHold = false; g.trailMark = 0;
        startFeature(ev.feature && !trailFull ? "bonus" : "trail", events);
        applyOvershoot(over, reached, events);
        flushOrbQueue(events);
        res.feature = true;
        g.lastResult = res; persist();
        return res;
      }

      if (ev.win > 0) {
        g.pendingWin = ev.win;
        g.winFrom = ev.symbol;
        g.nudges = 0;
        g.phase = "win";
        g.message = (ev.pair ? "PAIR! Two " + (ev.symbol === "cherry" ? "Cherries" : SYMBOLS[ev.symbol].name + "s") + " · " : "WIN! " + SYMBOLS[ev.symbol].name + " ×3 · ") + ev.win + " tokens — HI-LO or COLLECT";
        events.push({ type: "win", amount: ev.win, symbol: ev.symbol, pair: !!ev.pair });
      } else if (afterSpin) {
        var near = nudgeWins(g.stops, o);
        var nudgeChance = boosted(o, o.nudgeChance, mode);
        var holdChance = boosted(o, o.holdChance, mode);
        if (near.length && chance(Math.min(100, nudgeChance + 25))) {
          g.nudges = 1 + ri(4);
          g.phase = "nudge";
          g.message = g.nudges + (g.nudges === 1 ? " NUDGE" : " NUDGES") + " — tap a reel to nudge it down";
          events.push({ type: "nudges", count: g.nudges, helps: near });
        } else if (chance(nudgeChance / 3)) {
          g.nudges = 1 + ri(2);
          g.phase = "nudge";
          g.message = g.nudges + (g.nudges === 1 ? " NUDGE" : " NUDGES") + " — tap a reel to nudge it down";
          events.push({ type: "nudges", count: g.nudges, helps: near });
        } else if (chance(holdChance) || (ev.twoKind && chance(holdChance))) {
          g.phase = "hold"; g.holdOffer = true;
          g.message = "HOLD available — tap HOLD 1, 2 or 3, then START";
          events.push({ type: "holdOffer" });
        } else {
          g.phase = "idle";
          g.message = ev.twoKind ? "So close! Spin again." : "No win — spin again.";
        }
      } else {
        // after a nudge that did not win
        if (g.nudges > 0) { g.phase = "nudge"; g.message = g.nudges + (g.nudges === 1 ? " NUDGE" : " NUDGES") + " left"; }
        else { g.phase = "idle"; g.message = "Nudges used — spin again."; }
      }
      // Trail Step 4 mini-bonus: once, when the trail first reaches step 4 without opening the board
      if (!res.feature && g.trail >= STEP4 && g.trailMark < STEP4 && g.trail < TRAIL_STEPS) {
        g.trailMark = g.trail;
        queueOrb("step4", events);
      }
      if (g.trail < STEP4) g.trailMark = g.trail;
      flushOrbQueue(events);
      maybeCoinDoor(events);
      res.phase = g.phase;
      g.lastResult = res; persist();
      return res;
    }

    // ----- hold -----
    function toggleHold(r) {
      if (g.phase !== "hold" || r < 0 || r > 2) return { ok: false };
      g.held[r] = !g.held[r];
      return { ok: true, held: g.held.slice() };
    }
    function cancelHold() {
      g.held = [false, false, false];
      if (g.phase === "hold") { g.phase = "idle"; g.holdOffer = false; g.message = "Holds cancelled."; }
      return { ok: true, held: g.held.slice() };
    }

    // ----- nudges -----
    function nudge(r) {
      if (g.phase !== "nudge" || g.nudges <= 0 || r < 0 || r > 2) return { ok: false };
      g.stops[r] = mod(g.stops[r] - 1, STRIP_LEN); // symbols slide down: the one above lands on the line
      g.nudges--;
      var events = [{ type: "nudged", reel: r, left: g.nudges }];
      var out = settle(events, g.lastMode, false);
      out.reel = r;
      return out;
    }
    function endNudges() {
      if (g.phase !== "nudge") return { ok: false };
      g.nudges = 0; g.phase = "idle"; g.message = "Spin again.";
      var ne = []; maybeCoinDoor(ne); persist();
      return { ok: true, events: ne };
    }
    // Auto-Nudge helper: pick the reel that makes a win, if any nudge can.
    function bestNudge() {
      if (g.phase !== "nudge") return -1;
      var w = nudgeWins(g.stops, owner());
      return w.length ? w[0] : -1;
    }

    // ----- win -> hi-lo or collect -----
    function collectWin() {
      if (g.orb) autoOrb();
      if (g.repeat && !(g.phase === "win" || g.phase === "hilo")) return repeatChoice(false);
      if (!(g.phase === "win" || g.phase === "hilo")) return { ok: false };
      var amt = g.phase === "hilo" && g.hilo ? g.hilo.pot : g.pendingWin;
      if (g.phase === "hilo" && g.hilo && g.hilo.lost) amt = 0;
      if (amt > 0) wallet.addTokens(amt, "On't Graft · " + (g.phase === "hilo" ? "Hi-Lo collected" : "reel win collected"));
      g.pendingWin = 0; g.hilo = null; g.phase = "idle";
      g.message = amt > 0 ? "Collected " + amt + " fun tokens!" : "Spin again.";
      var cev = [];
      if (maybeCoinDoor(cev)) return (persist(), { ok: true, collected: amt, events: cev, coinDoor: true });
      persist();
      return { ok: true, collected: amt };
    }
    function startHiLo() {
      if (g.phase !== "win" || g.pendingWin <= 0) return { ok: false };
      g.hilo = { number: 1 + ri(12), step: 0, pot: g.pendingWin, base: g.pendingWin, lost: false, history: [] };
      g.phase = "hilo";
      g.message = "HI-LO: number " + g.hilo.number + " — higher or lower?";
      return { ok: true, hilo: clone(g.hilo) };
    }
    function hiLoGuess(dir, forcedNext) {
      if (g.phase !== "hilo" || !g.hilo || g.hilo.lost) return { ok: false };
      var h = g.hilo;
      var from = h.number;
      // Edge numbers: 1 + HI and 12 + LO are guaranteed FREE STEPs.
      var freeStep = (from === 1 && dir === "hi") || (from === 12 && dir === "lo");
      var next = forcedNext != null ? clampInt(forcedNext, 1, 12, 1) : 1 + ri(12);
      var tries = 0;
      while (forcedNext == null && next === from && freeStep && tries++ < 20) next = 1 + ri(12);
      if (freeStep && next === from) next = dir === "hi" ? 2 : 11;
      var tie = next === from;
      var correct = freeStep || (!tie && (dir === "hi" ? next > from : next < from));
      h.history.push({ from: from, to: next, dir: dir, correct: correct, tie: tie });
      h.number = next; // landed number stays on the drum as the next number
      if (!correct) {
        if (g.extraLife) {
          g.extraLife = false;
          g.message = "EXTRA LIFE saved you! " + next + (tie ? " (same number)" : "") + " — gamble again or COLLECT";
          persist();
          return { ok: true, correct: false, saved: true, tie: tie, next: next, pot: h.pot, step: h.step };
        }
        h.lost = true; h.pot = 0; g.pendingWin = 0;
        g.phase = "idle"; g.hilo = null;
        g.message = tie ? "Same number — " + next + ". The gamble lost." : "Unlucky — " + next + ". The gamble lost.";
        persist();
        return { ok: true, correct: false, next: next, lost: true, tie: tie };
      }
      h.step++;
      h.pot = Math.round(h.base * HILO_LADDER[Math.min(h.step, HILO_LADDER.length - 1)]);
      g.pendingWin = h.pot;
      var top = h.step >= HILO_LADDER.length - 1;
      if (top) {
        var amt = h.pot;
        wallet.addTokens(amt, "On't Graft · Hi-Lo top of the ladder");
        g.pendingWin = 0; g.hilo = null; g.phase = "idle";
        g.message = "Top of the ladder! " + amt + " fun tokens banked.";
        persist();
        return { ok: true, correct: true, next: next, top: true, collected: amt, freeStep: freeStep };
      }
      var canX = h.step >= EXCHANGE_STEP;
      g.message = "Correct! " + next + " · pot " + h.pot + (canX ? " — COLLECT, gamble, or EXCHANGE to the Skill Stop" : " — gamble again or COLLECT");
      persist();
      return { ok: true, correct: true, next: next, pot: h.pot, step: h.step, freeStep: freeStep, canExchange: canX };
    }
    function canExchange() { return g.phase === "hilo" && !!g.hilo && g.hilo.step >= EXCHANGE_STEP; }
    // Exchange the Hi-Lo pot for a Skill Stop. The pot is carried as the Skill Stop stake marker.
    function exchangeHiLo() {
      if (!canExchange()) return { ok: false };
      var pot = g.hilo.pot;
      var events = [];
      g.pendingWin = 0; g.hilo = null;
      startFeature("exchange", events);
      g.feature.exchangePot = pot;
      g.phase = "skill";
      g.skill = { tiers: skillTiers(), exchange: true };
      g.message = "EXCHANGE! Skill Stop — slam STOP on the prize you want!";
      events.push({ type: "skill" });
      persist();
      return { ok: true, pot: pot, events: events };
    }

    // ----- Acid Orb bonus selector -----
    function orbWedges(source) {
      return (source === "step4" ? STEP4_WEDGES : ORB_WEDGES).map(function (w) { return clone(w); });
    }
    function queueOrb(source, events) {
      g.orbQueue.push(source);
      if (events) events.push({ type: "orbQueued", source: source });
    }
    // Start a queued orb if the game is in a phase that can pause for it.
    function flushOrbQueue(events) {
      if (!g.orbQueue.length || g.orb || g.repeat) return;
      if (!(g.phase === "idle" || g.phase === "nudge" || g.phase === "hold" || g.phase === "feature" || g.phase === "win")) return;
      var source = g.orbQueue.shift();
      g.orb = { source: source, wedges: orbWedges(source), back: g.phase, backNudges: g.nudges, done: false };
      g.holdOffer = false;
      g.message = (source === "step4" ? "TRAIL STEP 4! " : "ACID ORB! ") + "Bonus pick — slam STOP on the wedge you want!";
      if (events) events.push({ type: "orb", source: source });
    }
    function applyWedge(w, ob, events) {
      var f = g.feature, o = owner(), txt = "";
      var inFeature = !!f && !f.done && ob.back === "feature";
      var feel = feelScale();
      function cash(n, label) {
        n = Math.max(5, Math.round(n * feel));
        if (inFeature) f.bank += n; else wallet.addTokens(n, "On't Graft · Acid Orb " + label);
        return n;
      }
      switch (w.id) {
        case "cash": txt = "+" + cash(25, "Cash Climb") + " tokens"; break;
        case "nudges":
          if (ob.back === "idle" || ob.back === "nudge" || ob.back === "hold") { ob.giveNudges = true; txt = "+2 Nudges"; }
          else txt = "+" + cash(15, "+2 Nudges") + " tokens";
          break;
        case "coin": addFragments(1, events); txt = "Coin Bit"; break;
        case "life": g.extraLife = true; txt = "EXTRA LIFE shield"; break;
        case "mystery": {
          var r = ri(3);
          if (r === 0) txt = "Mystery +" + cash(30, "Mystery") + " tokens";
          else if (r === 1) { wallet.addBanked(1, "On't Graft · Acid Orb Mystery"); txt = "Mystery +1 banked spin"; }
          else { addFragments(1, events); txt = "Mystery Coin Bit"; }
          break;
        }
        case "spins": wallet.addBanked(1, "On't Graft · Acid Orb +2 spins"); txt = "+1 banked spin"; break;
        case "repeat": g.trailHold = true; txt = "Hold Trail + " + cash(25, "Hold Trail") + " tokens"; break;
        case "jackpot": txt = "TOP JACKPOT +" + cash(o.jackpot, "Top Jackpot") + " tokens"; events.push({ type: "jackpot", amount: o.jackpot }); break;
        case "again": g.trail = Math.min(TRAIL_STEPS - 1, g.trail + 1); txt = "Add Again · trail " + g.trail; break;
        case "holdtrail": g.trailHold = true; txt = "Hold Trail"; break;
        case "boost": g.trail = Math.min(TRAIL_STEPS - 1, g.trail + 2); txt = "Boost · trail " + g.trail; break;
        default: txt = "+" + cash(30, w.id) + " tokens";
      }
      return txt;
    }
    function orbStop(pick) {
      if (!g.orb) return { ok: false };
      var ob = g.orb;
      var idx = pick == null ? weightedOrb(ob) : clampInt(pick, 0, ob.wedges.length - 1, 0);
      var w = ob.wedges[idx];
      var events = [];
      var txt = applyWedge(w, ob, events);
      var back = ob.back;
      g.orb = null;
      if (back === "feature" && g.feature && !g.feature.done) {
        g.phase = "feature";
        if (g.feature.rolls >= FEATURE_MAX_ROLLS) endFeature(events, "last roll");
      } else if (back === "win") {
        g.phase = "win";
      } else if (ob.giveNudges) {
        g.nudges = (back === "nudge" ? ob.backNudges : 0) + 2;
        g.phase = "nudge";
      } else if (back === "nudge" && ob.backNudges > 0) {
        g.nudges = ob.backNudges; g.phase = "nudge";
      } else {
        g.phase = "idle";
      }
      g.message = "Acid Orb · " + w.label + " · " + txt + (g.phase === "feature" ? " — press START to roll" : g.phase === "nudge" ? " — tap a reel to nudge" : "");
      events.push({ type: "orbResult", index: idx, wedge: w.id, label: w.label, text: txt });
      flushOrbQueue(events);
      maybeCoinDoor(events);
      persist();
      return { ok: true, index: idx, wedge: w, text: txt, events: events, phase: g.phase };
    }
    // Weighted landing for an unattended orb: big wedges are rare.
    function weightedOrb(ob) {
      var weights = ob.source === "step4"
        ? { again: 26, nudges: 22, holdtrail: 16, coin: 14, boost: 10, life: 6, spins: 4, cash: 2 }
        : { cash: 24, nudges: 20, coin: 18, life: 10, mystery: 12, spins: 9, repeat: 5, jackpot: 2 };
      var total = 0, i;
      for (i = 0; i < ob.wedges.length; i++) total += weights[ob.wedges[i].id] || 1;
      var roll = rng() * total;
      for (i = 0; i < ob.wedges.length; i++) { roll -= weights[ob.wedges[i].id] || 1; if (roll < 0) return i; }
      return 0;
    }
    function autoOrb() { if (g.orb) return orbStop(null); return { ok: false }; }
    function triggerOrb(source) {
      if (g.phase === "orb" || g.phase === "skill" || g.phase === "repeat") return { ok: false };
      if (g.phase === "win") collectWin();
      if (g.phase === "hilo") collectWin();
      var events = [];
      queueOrb(source || "owner", events);
      flushOrbQueue(events);
      persist();
      return { ok: true, events: events };
    }

    // ----- overshoot entry rewards -----
    // Trail completes at 8. 9 = +Acid Orb, 10 = Higher Prize Zone, 11 = both, 12 = both + Extra Life.
    function applyOvershoot(over, reached, events) {
      var f = g.feature;
      f.overshoot = over; f.reached = reached; f.prizeZone = 1;
      if (over <= 0) return;
      if (over >= 2) { f.prizeZone = 1.5; events.push({ type: "prizeZone", mult: 1.5 }); }
      if (over >= 4 || reached >= TRAIL_MAX) { g.extraLife = true; events.push({ type: "extraLife" }); }
      if (over === 1 || over >= 3) queueOrb("overshoot", events);
      events.push({ type: "overshoot", reached: reached, over: over });
      var bits = ["OVERSHOOT " + reached];
      if (over >= 2) bits.push("HIGHER PRIZE ZONE");
      if (over === 1 || over >= 3) bits.push("Acid Orb Bonus");
      if (reached >= TRAIL_MAX) bits.push("EXTRA LIFE");
      g.message += " · " + bits.join(" · ");
    }

    // ----- Repeat Chance -----
    function offerRepeat(amount, events, label) {
      if (!owner().repeatChanceEnabled || !(amount > 0)) return;
      g.repeat = { amount: amount, label: label || "win", back: g.phase };
      events.push({ type: "repeatOffer", amount: amount });
    }
    function repeatChoice(yes) {
      if (!g.repeat) return { ok: false };
      var amt = g.repeat.amount;
      g.repeat = null;
      var won = false;
      if (yes) {
        won = chance(repeatChancePct());
        if (won) wallet.addTokens(amt, "On't Graft · Repeat Chance won");
        g.message = won ? "REPEAT CHANCE WON! +" + amt + " fun tokens again!" : "Repeat Chance missed — your win is safe.";
      }
      var events = [];
      flushOrbQueue(events);
      maybeCoinDoor(events);
      persist();
      return { ok: true, yes: !!yes, won: won, amount: won ? amt : 0, events: events };
    }

    // ----- feature board -----
    function startFeature(reason, events) {
      g.feature = { pos: 0, rolls: 0, bank: 0, spinsWon: 0, reason: reason, done: false, log: [], overshoot: 0, prizeZone: 1, ladder: 0, segment: null, dice: null, range: hiLoRange(), gambleOpen: false };
      g.phase = "feature";
      g.nudges = 0; g.holdOffer = false;
      g.message = (reason === "fragments" ? "COIN WHEEL COMPLETE!" : reason === "bonus" ? "3 GRAFT BONUS!" : "TRAIL COMPLETE!") + " Top Glass Prize Wheel — pull the spring slider to spin";
      if (events) events.push({ type: "feature", reason: reason });
    }
    function triggerFeature() { // owner test button
      if (g.orb) autoOrb();
      if (g.repeat) repeatChoice(false);
      if (g.phase === "feature" || g.phase === "skill") return { ok: false };
      if (g.pendingWin > 0) collectWin();
      var events = [];
      startFeature("owner", events);
      persist();
      return { ok: true, events: events };
    }
    function endFeature(events, why) {
      var f = g.feature;
      f.done = true;
      if (f.bank > 0) wallet.addTokens(f.bank, "On't Graft · Feature Board " + (why || "collect"));
      if (f.spinsWon > 0) wallet.addBanked(f.spinsWon, "On't Graft · Feature Board bonus spins");
      events.push({ type: "featureEnd", bank: f.bank, spins: f.spinsWon, why: why });
      g.message = "Feature over — " + f.bank + " fun tokens" + (f.spinsWon ? " + " + f.spinsWon + " banked spins" : "") + " banked!";
      g.phase = "idle";
      persist();
    }
    function hiLoRange() { return owner().hiLoRange === 12 ? 12 : 6; }
    function pickWheelSegment(forced) {
      if (forced != null) {
        if (typeof forced === "string") { var k = WHEEL.findIndex(function (w) { return w.kind === forced; }); return k < 0 ? 0 : k; }
        return mod(Math.floor(forced), WHEEL.length);
      }
      var total = WHEEL.reduce(function (a, w) { return a + w.weight; }, 0);
      var r = rng() * total;
      for (var i = 0; i < WHEEL.length; i++) { r -= WHEEL[i].weight; if (r < 0) return i; }
      return 0;
    }
    function climb(f, n, events, why) {
      var from = f.ladder;
      f.ladder = Math.max(0, Math.min(LADDER_RUNGS, f.ladder + n));
      if (f.ladder > from) f.bank += Math.round(LADDER_RUNG_BONUS * (owner().payoutFeel === "tight" ? 1.12 : owner().payoutFeel === "loose" ? 1.07 : 1) * (f.ladder - from) * (f.prizeZone || 1)); // rung prize lights up with each climb
      events.push({ type: n >= 0 ? "climb" : "slipBack", from: from, to: f.ladder, rungs: f.ladder - from, why: why });
    }
    function ladderTop(f, events) {
      if (f.ladder >= LADDER_RUNGS && g.phase === "feature") {
        events.push({ type: "ladderTop" });
        openSelector(events, "ladder");
        g.message = "TOP OF THE LADDER! " + g.message;
        return true;
      }
      return false;
    }
    // forced: wheel segment index, or a kind string (tests), or null for a weighted spin.
    function featureRoll(forced, forcedDice) {
      if (g.phase !== "feature" || !g.feature) return { ok: false };
      var f = g.feature, o = owner(), zone = f.prizeZone || 1;
      var idx = pickWheelSegment(forced);
      var seg = WHEEL[idx];
      var range = hiLoRange();
      var dice = forcedDice != null ? clampInt(forcedDice, 1, range, 1) : 1 + ri(range);
      f.rolls++;
      f.pos = idx; f.segment = idx; f.dice = dice; f.range = range; f.gambleOpen = false;
      var events = [{ type: "wheelSpin", segment: idx, kind: seg.kind, label: seg.label, dice: dice, range: range }];
      var entry = { pos: idx, kind: seg.kind, label: seg.label, dice: dice };
      var msg = "";
      var positive = false;
      if (seg.kind === "cashpot") { var ca = Math.round(seg.amount * zone); f.bank += ca; entry.amount = ca; positive = true; msg = "CASHPOT +" + ca; }
      else if (seg.kind === "spins") { f.spinsWon += seg.amount; entry.amount = seg.amount; positive = true; msg = "+" + seg.amount + " SPIN"; }
      else if (seg.kind === "fragment") { addFragments(1, events); positive = true; msg = "COIN BIT"; }
      else if (seg.kind === "step" || seg.kind === "step2") { positive = true; msg = seg.label; }
      f.log.push(entry);
      events.push({ type: "land", square: entry });

      if (seg.kind === "robbed") {
        if (g.extraLife) {
          g.extraLife = false;
          events.push({ type: "robbedSaved", bank: f.bank });
          msg = "ROBBED! ... but ♥ EXTRA LIFE saved your board pot of " + f.bank + "!";
        } else {
          var lost = f.bank;
          f.bank = 0; f.spinsWon = 0;
          events.push({ type: "robbed", lost: lost });
          endFeature(events, "robbed");
          g.message = "ROBBED! The board pot" + (lost ? " of " + lost : "") + " is gone — back to the reels.";
          flushOrbQueue(events); maybeCoinDoor(events); persist();
          return { ok: true, segment: idx, kind: seg.kind, dice: dice, steps: dice, pos: idx, events: events, phase: g.phase };
        }
      } else if (seg.kind === "skanked") {
        if (g.extraLife) {
          g.extraLife = false;
          events.push({ type: "skankedSaved", bank: f.bank });
          msg = "SKANKED! ... but ♥ EXTRA LIFE saved your board pot of " + f.bank + "!";
        } else {
          var before = f.bank;
          f.bank = SKANKED_HALF ? Math.floor(f.bank / 2) : 0;
          events.push({ type: "skanked", lost: before - f.bank, bank: f.bank });
          msg = "SKANKED! " + (before ? "Lost " + (before - f.bank) + " of the board pot" : "The board pot is empty");
        }
      } else if (seg.kind === "slip") {
        climb(f, -2, events, "slip");
        msg = "SLIP -2! Dropped back down the ladder";
      } else if (seg.kind === "winlose") {
        if (chance(50)) { var wb = Math.round(WINLOSE_BOOST * zone); f.bank += wb; entry.amount = wb; entry.result = "win"; events.push({ type: "winLose", win: true, amount: wb }); positive = true; msg = "WIN / LOSE — WIN! +" + wb; }
        else { entry.result = "lose"; events.push({ type: "winLose", win: false }); climb(f, -1, events, "winlose"); msg = "WIN / LOSE — LOSE! Dropped back a rung"; }
      }
      if (positive) climb(f, seg.steps || 1, events, seg.kind);
      if (seg.kind === "jackpot") {
        var ja = Math.round(JACKPOT_CHANCE_POT * zone); f.bank += ja; entry.amount = ja;
        events.push({ type: "jackpotChance", amount: ja });
        openSelector(events, "jackpot");
        persist();
        return { ok: true, segment: idx, kind: seg.kind, dice: dice, steps: dice, pos: idx, events: events, phase: g.phase };
      }
      if (ladderTop(f, events)) { persist(); return { ok: true, segment: idx, kind: seg.kind, dice: dice, steps: dice, pos: idx, events: events, phase: g.phase }; }
      if (f.rolls >= WHEEL_MAX_SPINS) { openSelector(events, "finish"); persist(); return { ok: true, segment: idx, kind: seg.kind, dice: dice, steps: dice, pos: idx, events: events, phase: g.phase }; }
      g.phase = "feature";
      f.gambleOpen = true; // HI / LO can gamble the hub number for an extra rung
      g.message = msg + " · dice " + dice + " · ladder " + f.ladder + "/" + LADDER_RUNGS + " · pot " + f.bank + " — pull the slider, or gamble HI / LO";
      flushOrbQueue(events);
      persist();
      return { ok: true, segment: idx, kind: seg.kind, dice: dice, steps: dice, pos: idx, ladder: f.ladder, events: events, phase: g.phase };
    }
    // HI / LO gamble on the wheel hub number during a feature run: correct = climb 1 rung, wrong = slip 1 (Extra Life saves).
    function featureHiLo(dir, forcedNext) {
      if (g.phase !== "feature" || !g.feature || !g.feature.gambleOpen || g.feature.dice == null) return { ok: false };
      if (dir !== "hi" && dir !== "lo") return { ok: false };
      var f = g.feature, range = f.range || hiLoRange(), from = f.dice;
      var freeStep = (from === 1 && dir === "hi") || (from === range && dir === "lo");
      var next = forcedNext != null ? clampInt(forcedNext, 1, range, 1) : 1 + ri(range);
      var tries = 0;
      while (forcedNext == null && next === from && freeStep && tries++ < 20) next = 1 + ri(range);
      if (freeStep && next === from) next = dir === "hi" ? 2 : range - 1;
      var tie = next === from;
      var correct = freeStep || (!tie && (dir === "hi" ? next > from : next < from));
      var events = [{ type: "featureHiLo", dir: dir, from: from, to: next, correct: correct, tie: tie }];
      f.gambleOpen = false;
      f.dice = next;
      var saved = false;
      if (correct) { climb(f, 1, events, "hilo"); g.message = "HI-LO WIN! " + next + " · climbed to rung " + f.ladder; }
      else if (g.extraLife) { g.extraLife = false; saved = true; events.push({ type: "hiloSaved" }); g.message = "HI-LO miss " + next + " ... but ♥ EXTRA LIFE held your rung!"; }
      else { climb(f, -1, events, "hilo"); g.message = "HI-LO miss " + next + " · slipped to rung " + f.ladder; }
      if (!ladderTop(f, events)) g.message += " — pull the slider to spin again";
      persist();
      return { ok: true, correct: correct, saved: saved, next: next, tie: tie, ladder: f.ladder, events: events, phase: g.phase };
    }

    // Intermittent Prize / Jackpot Selector: smaller prizes up to the TOP JACKPOT.
    // Lower/mid tiers linger (~170–230ms), upper tiers flash briskly (~95–130ms), and the TOP JACKPOT
    // only flashes intermittently (skipped on some passes) with a split-second ~55–65ms gold strobe.
    var SKILL_TIERS = [
      { label: "MYSTERY", name: "NEAR MISS / MYSTERY", amount: 50, kind: "mystery",  windowMs: 200, dwellMin: 170, dwellMax: 230, band: "low" },
      { label: "TOKEN BOOST", name: "TOKEN BOOST", amount: 100, kind: "boost", windowMs: 200, dwellMin: 170, dwellMax: 230, band: "low" },
      { label: "FREE SPINS", name: "FREE SPINS", amount: 200, kind: "spins", spins: 3, windowMs: 195, dwellMin: 170, dwellMax: 230, band: "low" },
      { label: "BIG WIN", name: "BIG WIN", amount: 350, kind: "big", windowMs: 112, dwellMin: 95,  dwellMax: 130, band: "upper" },
      { label: "MEGA WIN", name: "MEGA WIN", amount: 500, kind: "mega", windowMs: 108, dwellMin: 95,  dwellMax: 130, band: "upper" },
      { label: "JACKPOT", name: "JACKPOT", amount: null, kind: "jackpot", windowMs: 60, dwellMin: 55, dwellMax: 65, jackpot: true, band: "top" }
    ];
    // How often a pass up the ladder actually lights the TOP JACKPOT (otherwise it skips straight back down).
    var JACKPOT_FLASH_CHANCE = { normal: 0.34, boost: 0.62 };
    function skillTiers() {
      var jp = owner().jackpot;
      return SKILL_TIERS.map(function (t) { return { label: t.jackpot ? "JACKPOT" : t.label, name: t.name, amount: t.jackpot ? jp : t.amount, windowMs: t.windowMs, dwellMin: t.dwellMin, dwellMax: t.dwellMax, band: t.band, kind: t.kind, spins: t.spins || 0, jackpot: !!t.jackpot }; });
    }
    // Door 2: filling the Coin Fragment wheel opens the same Final Intermittent Jackpot Chance Selector.
    function maybeCoinDoor(events) {
      // OLL-424: a completed Coin wheel still forges its Bonus Coin (free spin), but no longer jumps straight onto the
      // Big Wheel. The Level 3 Big Wheel is reached only by a dice roll onto WHEEL GATE on the Level 2 board.
      if (g.coinDoor) { g.coinDoor = 0; if (events) events.push({ type: "coinForgedDoor" }); }
      return false;
      if (!g.coinDoor || g.orb || g.repeat) return false;
      if (g.phase !== "idle") return false;
      g.coinDoor--;
      startFeature("fragments", events);
      g.feature.coinDoor = true;
      openSelector(events, "fragments");
      events.push({ type: "coinDoor" });
      return true;
    }
    function openSelector(events, reason) {
      var f = g.feature;
      g.phase = "skill";
      g.skill = { tiers: skillTiers(), finale: true, reason: reason, boost: reason === "jackpot" };
      f.selector = reason;
      if (reason === "jackpot") g.message = "JACKPOT CHANCE! Slam STOP on the flashing prize — catch the gold TOP JACKPOT strobe!";
      else if (reason === "skill") g.message = "SKILL STOP! Slam STOP on the flashing prize you want!";
      else if (reason === "fragments") g.message = "COIN WHEEL COMPLETE! Jackpot Chance — slam STOP on the flashing prize!";
      else g.message = "BOARD RUN COMPLETE! Jackpot Chance — slam STOP on the flashing prize!";
      events.push({ type: "skill", reason: reason, boost: reason === "jackpot" });
      // any queued Acid Orb waits until the selector has paid (flushed after the feature ends)
    }
    // pick: tier index 0..5 (what the flashing light was on when the player slammed STOP/START).
    // Legacy booleans still work: true = the 350 tier, false = the 50 tier.
    function skillStop(pick) {
      if (g.phase !== "skill" || !g.feature) return { ok: false };
      var tiers = (g.skill && g.skill.tiers) || skillTiers();
      var idx = pick === true ? 3 : pick === false ? 0 : clampInt(pick, 0, tiers.length - 1, 0);
      var tier = tiers[idx];
      var events = [];
      var amt = Math.round(tier.amount * (g.feature.prizeZone || 1));
      var top = !!tier.jackpot;
      var spinsWon = 0;
      var passLocked = false, passAwarded = null;
      var shieldBanked = false;
      if (tier.edge) {
        // OLL-420: 20-panel edge-on Big Wheel — every panel pays exactly what it advertises (no prize-zone multiplier).
        var bank0 = g.feature.bank || 0;
        if (tier.kind === "double") { amt = Math.max(bank0, 200); g.feature.bank = bank0 + amt; }
        else if (tier.kind === "mystery") { amt = 150 + Math.floor(rng() * 451); g.feature.bank = bank0 + amt; }
        else if (tier.kind === "spins") { spinsWon = tier.spins || 2; g.feature.spinsWon += spinsWon; amt = tier.bonus || 0; g.feature.bank = bank0 + amt; }
        else if (tier.kind === "again") {
          amt = 100; g.feature.bank = bank0 + amt;
          events.push({ type: "skillResult", success: true, tier: idx, top: false, amount: amt, again: true });
          g.message = "SPIN AGAIN! +100 TKNS · PULL THE BIG WHEEL DOWN!";
          persist();
          return { ok: true, again: true, success: true, tier: idx, top: false, amount: amt, spins: 0, label: tier.label, events: events };
        }
        else if (tier.kind === "shield") {
          // OLL-422: SHIELD +150 banks a Tea Break Shield for the player's NEXT Level 2 Top Glass run.
          amt = tier.amount; g.feature.bank = bank0 + amt;
          try { wallet.storage.setItem("aoa_ont_graft_banked_shield_v1", "1"); } catch (eSh) {}
          shieldBanked = true;
        }
        else if (tier.kind === "pass") {
          var pon = owner().passPrizesEnabled === true;
          // OLL-422: Owner Acid Wallet (Gav) unlocks Pass Prizes.
          try { var AW = typeof window !== "undefined" ? window.AcidWallet : null; if (AW && AW.isPassPrizesUnlocked && AW.isPassPrizesUnlocked()) pon = true; } catch (eAw) {}
          amt = tier.amount; g.feature.bank = bank0 + amt;
          if (pon) {
            // OLL-424: strictly private Pass Prize Pool hopper. Stock > 0 -> award the pass and take one from the hopper.
            // Stock 0 -> fun Acid Token bonus only, with exactly the same player-facing result as a locked pass (nothing disclosed).
            var tierKey = tier.pass || (/VIP/i.test(tier.passName || "") ? "vip" : /WEEKEND/i.test(tier.passName || "") ? "weekend" : "day");
            if (wallet.takePoolPass(tierKey)) passAwarded = tier.passName; else passLocked = true;
          } else passLocked = true;
        }
        else { amt = tier.amount; g.feature.bank = bank0 + amt; }
      } else if (tier.kind === "spins") { spinsWon = tier.spins || 3; g.feature.spinsWon += spinsWon; }
      else g.feature.bank += amt;
      events.push({ type: "skillResult", success: idx >= 3, tier: idx, top: top, amount: amt });
      if (top) events.push({ type: "jackpot", amount: amt });
      var exch = g.skill && g.skill.exchange;
      var why = exch ? "exchange" : (g.skill && g.skill.reason) || "selector";
      g.skill = null;
      // The selector is always the Feature Board finale: pay the board pot + the picked prize, then back to the reels.
      endFeature(events, why === "jackpot" ? "jackpot chance" : why === "finish" ? "jackpot chance" : why === "skill" ? "skill stop" : why === "fragments" ? "coin wheel" : why);
      if (top) g.message = "TOP JACKPOT! " + g.feature.bank + " fun tokens banked!";
      else if (idx >= 4) g.message = "BIG WIN " + tier.label + "! " + g.feature.bank + " fun tokens banked!";
      if (top || idx >= 4) offerRepeat(amt, events, top ? "jackpot" : "skill");
      flushOrbQueue(events);
      maybeCoinDoor(events);
      persist();
      if (spinsWon) { events.push({ type: "selectorSpins", spins: spinsWon }); g.message = "FREE SPINS! +" + spinsWon + " banked spins" + (g.feature.bank ? " + " + g.feature.bank + " fun tokens" : "") + " banked!"; }
      persist();
      return { ok: true, success: idx >= 3, tier: idx, top: top, amount: (tier.kind === "spins" && !tier.edge) ? 0 : amt, spins: spinsWon, label: tier.label, events: events, passLocked: passLocked, passAwarded: passAwarded, kind: tier.kind, shieldBanked: shieldBanked };
    }

    // ----- owner test helpers -----
    function forceStops(arr) { g.forced = arr.slice(0, 3); }
    function fillFragments(n) { var t = fragTarget(); g.fragments = clampInt(n == null ? t - 1 : n, 0, t - 1, t - 1); persist(); return { ok: true, fragments: g.fragments, target: t }; }
    // Owner changed the target: forge any coins the saved fragments now complete.
    function normaliseFragments() { var e = []; if (g.fragments >= fragTarget()) addFragments(0, e); var t = fragTarget(); while (g.fragments >= t) { g.fragments -= t; g.bonusCoins++; e.push({ type: "coinForged" }); } persist(); return e; }
    function setTrail(n) { g.trail = clampInt(n, 0, TRAIL_MAX, 0); g.trailMark = g.trail >= STEP4 ? g.trail : 0; persist(); }

    function snapshot() {
      var W = wallet.load();
      return { stops: g.stops.slice(), held: g.held.slice(), holdOffer: g.holdOffer, nudges: g.nudges, trail: g.trail,
        fragments: g.fragments, fragTarget: owner().fragsPerCoin, bonusCoins: g.bonusCoins, phase: g.phase, pendingWin: g.pendingWin, hilo: g.hilo ? clone(g.hilo) : null,
        feature: g.feature ? clone(g.feature) : null, skill: g.skill ? clone(g.skill) : null, message: g.message,
        extraLife: !!g.extraLife, orb: g.orb ? clone(g.orb) : null, repeat: g.repeat ? clone(g.repeat) : null, trailHold: !!g.trailHold,
        canExchange: canExchange(), hiLoRange: hiLoRange(),
        tokens: Math.max(0, Math.round(W.chips || 0)), banked: W.banditBankedSpins, mode: g.lastMode };
    }

    return {
      state: g, wallet: wallet, snapshot: snapshot, chooseMode: chooseMode, canSpin: canSpin,
      spin: spin, toggleHold: toggleHold, cancelHold: cancelHold, nudge: nudge, endNudges: endNudges, bestNudge: bestNudge,
      collectWin: collectWin, startHiLo: startHiLo, hiLoGuess: hiLoGuess, exchangeHiLo: exchangeHiLo, canExchange: canExchange,
      triggerFeature: triggerFeature, featureRoll: featureRoll, wheelSpin: featureRoll, featureHiLo: featureHiLo, hiLoRange: hiLoRange, skillStop: skillStop,
      triggerOrb: triggerOrb, orbStop: orbStop, autoOrb: autoOrb, repeatChoice: repeatChoice,
      forceStops: forceStops, fillFragments: fillFragments, normaliseFragments: normaliseFragments, setTrail: setTrail, addFragments: function (n) { var e = []; addFragments(n, e); persist(); return e; },
      persist: persist
    };
  }

  // Intermittent flash pattern for the Prize / Jackpot Selector (shared by the UI and the tests).
  // state: { idx, dir, passes, jackpotShown }
  var SKILL_TIERS_PUBLIC = [
    { label: "MYSTERY", name: "NEAR MISS / MYSTERY", amount: 50, kind: "mystery",  windowMs: 200, dwellMin: 170, dwellMax: 230, band: "low" },
    { label: "TOKEN BOOST", name: "TOKEN BOOST", amount: 100, kind: "boost", windowMs: 200, dwellMin: 170, dwellMax: 230, band: "low" },
    { label: "FREE SPINS", name: "FREE SPINS", amount: 200, kind: "spins", spins: 3, windowMs: 195, dwellMin: 170, dwellMax: 230, band: "low" },
    { label: "BIG WIN", name: "BIG WIN", amount: 350, kind: "big", windowMs: 112, dwellMin: 95,  dwellMax: 130, band: "upper" },
    { label: "MEGA WIN", name: "MEGA WIN", amount: 500, kind: "mega", windowMs: 108, dwellMin: 95,  dwellMax: 130, band: "upper" },
    { label: "JACKPOT", name: "JACKPOT", amount: null, kind: "jackpot", windowMs: 60, dwellMin: 55, dwellMax: 65, jackpot: true, band: "top" }
  ];
  function selectorDwell(idx, rng) {
    var t = SKILL_TIERS_PUBLIC[idx] || SKILL_TIERS_PUBLIC[0];
    var r = rng ? rng() : Math.random();
    return Math.round(t.dwellMin + r * (t.dwellMax - t.dwellMin));
  }
  // Advances the light one step. Climbs 50 -> 500, then either strobes the TOP JACKPOT (intermittently,
  // more often on a JACKPOT CHANCE) or skips it; comes back down, and sometimes hops erratically
  // between the lower/mid prizes so the pattern never feels like a predictable ping-pong.
  function nextSelectorFlash(state, boost, rng) {
    rng = rng || Math.random;
    var top = SKILL_TIERS_PUBLIC.length - 1;
    var st = state || { idx: 0, dir: 1 };
    var i = st.idx, dir = st.dir || 1, skippedTop = false, erratic = false;
    if (i >= top) { i = top - 1; dir = -1; }
    else if (dir > 0 && i === top - 1) {
      st.passes = (st.passes || 0) + 1;
      var p = boost ? 0.62 : 0.34;
      if (rng() < p) { i = top; st.jackpotShown = (st.jackpotShown || 0) + 1; }
      else { i = top - 2; dir = -1; skippedTop = true; }
    } else if (dir < 0 && i <= 0) { i = 1; dir = 1; }
    else if (dir < 0 && i <= 2 && rng() < 0.28) { // erratic hop among the lower prizes
      var hop = Math.floor(rng() * 3); if (hop === i) hop = (hop + 1) % 3;
      i = hop; erratic = true;
      if (rng() < 0.5) dir = 1;
    } else i += dir;
    st.idx = i; st.dir = dir;
    return { idx: i, skippedTop: skippedTop, erratic: erratic, jackpot: i === top };
  }

  // ----- Wallet-aware smart prize weighting for the Final Jackpot Chance / Lotto Selector -----
  // The player's Acid Wallet balance tilts how long each illuminated lens lingers (and the unattended pick),
  // so a low wallet gets a slightly sweeter lifeline chance while a flush wallet keeps the JACKPOT rare.
  var WALLET_BANDS = { low: 80, flush: 400 };
  function walletBand(balance) {
    balance = Math.max(0, Math.round(Number(balance) || 0));
    if (balance < WALLET_BANDS.low) return "low";
    if (balance >= WALLET_BANDS.flush) return "flush";
    return "mid";
  }
  // dwell multipliers per tier: [MYSTERY, TOKEN BOOST, FREE SPINS, BIG WIN, MEGA WIN, JACKPOT]
  var WALLET_DWELL = {
    low:   [1.15, 1.35, 1.35, 0.95, 0.85, 1.0],
    mid:   [1, 1, 1, 1, 1, 1],
    flush: [1.05, 0.95, 1.05, 1.0, 0.95, 1.0]
  };
  var WALLET_PICK = {
    low:   [26, 28, 26, 11, 7, 2],
    mid:   [20, 22, 22, 18, 14, 4],
    flush: [18, 17, 21, 22, 17, 5]
  };
  function selectorDwellFor(idx, rng, balance) {
    var base = selectorDwell(idx, rng);
    var m = WALLET_DWELL[walletBand(balance)][idx] || 1;
    return Math.round(base * m);
  }
  // Picks the most appropriate win for this wallet (used when the selector is left unattended / auto-settled).
  function pickJackpotChanceOutcome(walletBalance, opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var band = walletBand(walletBalance);
    var w = WALLET_PICK[band].slice();
    if (opts.boost) { w[4] *= 1.25; w[5] *= 1.8; } // JACKPOT CHANCE door: boosted upper tier
    var total = w.reduce(function (a, b) { return a + b; }, 0);
    var r = rng() * total;
    for (var i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return { index: i, band: band, label: SKILL_TIERS_PUBLIC[i].label }; }
    return { index: 0, band: band, label: SKILL_TIERS_PUBLIC[0].label };
  }

  function safeReturnTo(raw) {
    if (!raw) return "/";
    try {
      var s = String(raw).trim();
      if (/^\/(?!\/)/.test(s)) return s; // same-site path
      if (typeof location !== "undefined") {
        var u = new URL(s, location.href);
        if ((u.protocol === "http:" || u.protocol === "https:") && (u.hostname === location.hostname)) return u.href;
      }
      return "/";
    } catch (e) { return "/"; }
  }

  return {
    WALLET_KEY: WALLET_KEY, OWNER_KEY: OWNER_KEY, SETTINGS_KEY: SETTINGS_KEY, HINT_KEY: HINT_KEY, OWNER_PIN: OWNER_PIN,
    SYMBOLS: SYMBOLS, PAY_ORDER: PAY_ORDER, STRIPS: STRIPS, STRIP_LEN: STRIP_LEN, BOARD: BOARD, WHEEL: WHEEL, LADDER_RUNGS: LADDER_RUNGS, LADDER_VALUES: LADDER_VALUES, WHEEL_MAX_SPINS: WHEEL_MAX_SPINS, TRAIL_STEPS: TRAIL_STEPS,
    TRAIL_MAX: TRAIL_MAX, STEP4: STEP4, EXCHANGE_STEP: EXCHANGE_STEP, ORB_WEDGES: ORB_WEDGES, STEP4_WEDGES: STEP4_WEDGES,
    SKILL_TIERS: SKILL_TIERS_PUBLIC, JACKPOT_FLASH_CHANCE: { normal: 0.34, boost: 0.62 }, nextSelectorFlash: nextSelectorFlash, selectorDwell: selectorDwell, selectorDwellFor: selectorDwellFor, pickJackpotChanceOutcome: pickJackpotChanceOutcome, walletBand: walletBand, WALLET_BANDS: WALLET_BANDS,
    HILO_LADDER: HILO_LADDER, PAYOUT_FEELS: PAYOUT_FEELS, DEFAULT_OWNER: DEFAULT_OWNER, PRESETS: PRESETS, FRAG_CHOICES: FRAG_CHOICES, PAIR_PAYS: PAIR_PAYS, DEFAULT_SETTINGS: DEFAULT_SETTINGS, REFILL_TOKENS: REFILL_TOKENS,
    RATIO_PRESETS: RATIO_PRESETS, BIG_WHEEL_PANEL_IDS: BIG_WHEEL_PANEL_IDS, BIG_WHEEL_PANEL_VALUE: BIG_WHEEL_PANEL_VALUE,
    bigWheelWeights: bigWheelWeights, pickBigWheelPanel: pickBigWheelPanel, ratioPresetOf: ratioPresetOf,
    memoryStorage: memoryStorage, createWallet: createWallet, createGame: createGame,
    evaluate: evaluate, nudgeWins: nudgeWins, stopAt: stopAt, window3: window3, lineOf: lineOf, safeReturnTo: safeReturnTo
  };
});
