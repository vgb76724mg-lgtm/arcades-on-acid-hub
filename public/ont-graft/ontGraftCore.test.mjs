// On't Graft Top Glass unit tests (JS47). Run: node --test ontGraftCore.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const loaded = require("./ontGraftCore.js");
const C = globalThis.OntGraftCore || loaded;

function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function fresh(seed = 7) {
  const storage = C.memoryStorage();
  const wallet = C.createWallet({ storage, cookie: false });
  const game = C.createGame({ wallet, rng: seeded(seed), restore: false });
  return { storage, wallet, game };
}

test("Acid Orb has 8 wedges around the core", () => {
  assert.equal(C.ORB_WEDGES.length, 8);
  assert.deepEqual(C.ORB_WEDGES.map(w => w.id), ["cash", "nudges", "coin", "life", "mystery", "spins", "repeat", "jackpot"]);
  assert.equal(C.STEP4_WEDGES.length, 8);
});

test("Acid Orb stop awards the chosen wedge and clears the orb", () => {
  const { wallet, game } = fresh();
  assert.equal(game.triggerOrb("owner").ok, true);
  assert.ok(game.state.orb);
  const t0 = wallet.tokens();
  const r = game.orbStop(0); // CASH CLIMB
  assert.equal(r.ok, true);
  assert.equal(r.wedge.id, "cash");
  assert.equal(game.state.orb, null);
  assert.ok(wallet.tokens() > t0);
});

test("Acid Orb Extra Life wedge lights the shield", () => {
  const { game } = fresh();
  game.triggerOrb("owner");
  const r = game.orbStop(3);
  assert.equal(r.wedge.id, "life");
  assert.equal(game.state.extraLife, true);
});

test("Hi-Lo: 1 + HI and 12 + LO are guaranteed free steps, landed number stays", () => {
  const { game } = fresh();
  game.state.phase = "win"; game.state.pendingWin = 100;
  game.startHiLo();
  game.state.hilo.number = 1;
  let r = game.hiLoGuess("hi", 1); // tie would lose, but free step
  assert.equal(r.correct, true);
  assert.equal(r.freeStep, true);
  assert.equal(game.state.hilo.step, 1);
  game.state.hilo.number = 12;
  r = game.hiLoGuess("lo", 12);
  assert.equal(r.correct, true);
  assert.equal(game.state.hilo.number, 11);
});

test("Hi-Lo tie loses unless Extra Life saves it once", () => {
  const { game } = fresh();
  game.state.phase = "win"; game.state.pendingWin = 100;
  game.startHiLo();
  game.state.hilo.number = 6;
  game.state.extraLife = true;
  let r = game.hiLoGuess("hi", 6);
  assert.equal(r.saved, true);
  assert.equal(r.tie, true);
  assert.equal(game.state.phase, "hilo");
  assert.equal(game.state.extraLife, false);
  assert.equal(game.state.hilo.pot, 100);
  r = game.hiLoGuess("lo", 9);
  assert.equal(r.lost, true);
  assert.equal(game.state.phase, "idle");
});

test("Extra Life saves one wrong Hi-Lo guess and keeps the pot", () => {
  const { game } = fresh();
  game.state.phase = "win"; game.state.pendingWin = 80;
  game.startHiLo();
  game.state.hilo.number = 9;
  game.state.extraLife = true;
  const r = game.hiLoGuess("hi", 3);
  assert.equal(r.saved, true);
  assert.equal(game.state.hilo.pot, 80);
  assert.equal(game.state.phase, "hilo");
});

test("Exchange unlocks on the Exchange rung and opens Skill Stop", () => {
  const { game } = fresh();
  game.state.phase = "win"; game.state.pendingWin = 100;
  game.startHiLo();
  assert.equal(game.exchangeHiLo().ok, false);
  game.state.hilo.step = C.EXCHANGE_STEP;
  game.state.hilo.pot = 400;
  const x = game.exchangeHiLo();
  assert.equal(x.ok, true);
  assert.equal(game.state.phase, "skill");
  const s = game.skillStop(2);
  assert.equal(s.ok, true);
});

test("Trail Step 4 queues the Step 4 mini-bonus orb", () => {
  const { game } = fresh(4);
  game.setTrail(3);
  const pipStop = C.STRIPS[0].findIndex(s => s.pip > 0);
  let seen = false;
  for (let i = 0; i < 80 && !seen; i++) {
    game.setTrail(3);
    game.state.trailMark = 0;
    game.state.phase = "idle";
    game.forceStops([pipStop, 0, 0]);
    game.spin("fun");
    if (game.state.orb && game.state.orb.source === "step4") seen = true;
    if (game.state.orb) game.orbStop(0);
    if (game.state.phase === "win") game.collectWin();
    if (game.state.phase === "nudge") game.endNudges();
    if (game.state.phase === "hold") game.cancelHold();
  }
  assert.equal(seen, true);
});

test("Overshoot to 12 awards Extra Life and a higher prize zone", () => {
  const { game } = fresh();
  game.triggerFeature();
  // direct overshoot helper via trail entry
  game.state.phase = "idle";
  game.state.feature = null;
  game.setTrail(11);
  const pipStop = C.STRIPS[0].findIndex(s => s.pip >= 1);
  let hit = false;
  for (let i = 0; i < 120 && !hit; i++) {
    game.setTrail(11);
    game.state.phase = "idle";
    game.state.extraLife = false;
    game.state.orb = null;
    game.forceStops([pipStop, 1, 2]);
    const r = game.spin("fun");
    if (r.feature && game.state.feature && game.state.feature.reached >= 12) {
      hit = true;
      assert.equal(game.state.extraLife, true);
      assert.ok(game.state.feature.prizeZone > 1);
    }
    if (game.state.orb) game.orbStop(1);
  }
  assert.equal(hit, true);
});

test("Repeat Chance is OFF by default and works when Owner enables it", () => {
  const { game, wallet } = fresh();
  assert.equal(wallet.loadOwner().repeatChanceEnabled, false);
  game.triggerFeature();
  game.featureRoll("jackpot");
  assert.equal(game.state.phase, "skill", "JACKPOT CHANCE wedge opens the selector");
  assert.equal(game.state.skill.boost, true);
  game.skillStop(5);
  assert.equal(game.state.repeat, null, "repeat chance stays off by default");
  const own = wallet.loadOwner(); own.repeatChanceEnabled = true; wallet.saveOwner(own);
  game.triggerFeature();
  game.featureRoll("jackpot");
  game.skillStop(5);
  assert.ok(game.state.repeat, "jackpot offers repeat chance once owner enables it");
  const no = game.repeatChoice(false);
  assert.equal(no.ok, true);
  assert.equal(game.state.repeat, null);
});

test("Payout Feel dial defaults to Pub Classic and accepts Tight and Loose", () => {
  const { wallet } = fresh();
  assert.equal(wallet.loadOwner().payoutFeel, "classic");
  const o = wallet.loadOwner();
  o.payoutFeel = "tight"; wallet.saveOwner(o);
  assert.equal(wallet.loadOwner().payoutFeel, "tight");
  o.payoutFeel = "loose"; wallet.saveOwner(o);
  assert.equal(wallet.loadOwner().payoutFeel, "loose");
  o.payoutFeel = "wild"; wallet.saveOwner(o);
  assert.equal(wallet.loadOwner().payoutFeel, "classic");
  assert.equal(C.PAYOUT_FEELS.classic.label, "Pub Classic ~90%");
});

test("Skill Stop still resolves a tier", () => {
  const { game } = fresh();
  game.triggerFeature();
  const skillPos = C.BOARD.findIndex(s => s.kind === "skill");
  game.featureRoll(skillPos);
  if (game.state.orb) game.orbStop(0);
  if (game.state.phase === "skill") {
    const r = game.skillStop(1);
    assert.equal(r.ok, true);
  } else {
    assert.ok(["feature", "idle"].includes(game.state.phase));
  }
});

function clearCoinDoor(game) { game.state.coinDoor = 0; }

test("A wheel run that never reaches the top ends on the intermittent Jackpot Chance selector", () => {
  const { game } = fresh(3);
  game.triggerFeature();
  clearCoinDoor(game);
  let guard = 0;
  while (game.state.phase === "feature" && guard++ < 12) {
    game.state.coinDoor = 0;
    game.state.feature.ladder = 0; // hold the ladder down so only the safety finish can open the selector
    game.featureRoll("skanked");
    if (game.state.orb) game.orbStop(0);
  }
  assert.equal(game.state.phase, "skill");
  assert.equal(game.state.skill.reason, "finish");
  assert.ok(game.state.feature.rolls >= C.WHEEL_MAX_SPINS);
  const r = game.skillStop(1);
  assert.equal(r.ok, true);
  assert.equal(game.state.phase, "idle");
});

test.skip("Door 2 (pre-OLL-424 behaviour, superseded): completing the Coin Fragment wheel opens the same Final Jackpot Chance selector", () => {
  const { game } = fresh();
  game.state.fragments = game.snapshot().fragTarget - 1;
  game.addFragments(1);
  // settle: coin door opens when the game is idle
  game.state.phase = "idle";
  const before = game.state.bonusCoins;
  assert.ok(before >= 1, "bonus coin still forged");
  // trigger the pending door via a harmless action path: end nudges is not valid; use collect? instead call through spin of a non-event
  // Use the public flow: a spin settles and opens the door if idle afterwards.
  let opened = false;
  for (let i = 0; i < 50 && !opened; i++) {
    game.state.fragments = game.snapshot().fragTarget - 1;
    game.state.coinDoor = 1;
    game.state.phase = "idle";
    game.spin("fun");
    if (game.state.orb) game.orbStop(1);
    if (game.state.phase === "skill" && game.state.skill.reason === "fragments") opened = true;
    if (game.state.phase === "win") game.collectWin();
    if (game.state.phase === "skill" && game.state.skill.reason === "fragments") opened = true;
    if (game.state.phase === "feature") { while (game.state.phase === "feature") game.featureRoll(); }
    if (game.state.phase === "skill") game.skillStop(0);
    if (game.state.phase === "nudge") game.endNudges();
    if (game.state.phase === "hold") game.cancelHold();
  }
  assert.equal(opened, true);
});

test("ROBBED! wipes the board pot and ends the run unless Extra Life saves it", () => {
  const { game } = fresh();
  assert.ok(C.WHEEL.some(w => w.kind === "robbed"));
  game.triggerFeature();
  game.state.feature.bank = 300;
  game.state.extraLife = false;
  game.featureRoll("robbed");
  assert.equal(game.state.feature.done, true);
  assert.equal(game.state.feature.bank, 0);
  assert.notEqual(game.state.phase, "skill");
  game.triggerFeature();
  game.state.feature.bank = 300;
  game.state.extraLife = true;
  game.featureRoll("robbed");
  assert.equal(game.state.extraLife, false);
  assert.equal(game.state.feature.bank, 300);
  assert.equal(game.state.phase, "feature");
});

test("SKANKED! halves the board pot (Extra Life saves it) and the run carries on", () => {
  const { game } = fresh();
  assert.ok(C.WHEEL.some(w => w.kind === "skanked"), "SKANKED! is on the wheel");
  game.triggerFeature();
  game.state.feature.bank = 300;
  game.state.extraLife = false;
  const r = game.featureRoll("skanked");
  assert.equal(game.state.feature.bank, 150);
  assert.equal(game.state.phase, "feature");
  assert.ok(r.events.some(e => e.type === "skanked" && e.lost === 150));
  game.state.feature.bank = 300;
  game.state.extraLife = true;
  game.featureRoll("skanked");
  assert.equal(game.state.feature.bank, 300);
  assert.equal(game.state.extraLife, false);
});

test("SLIP -2 drops two ladder rungs and WIN / LOSE resolves either way", () => {
  const { game } = fresh(11);
  game.triggerFeature();
  game.state.feature.ladder = 4;
  game.featureRoll("slip");
  assert.equal(game.state.feature.ladder, 2);
  const results = new Set();
  for (let i = 0; i < 60; i++) {
    game.triggerFeature();
    if (game.state.phase !== "feature") { if (game.state.phase === "skill") game.skillStop(0); }
    game.state.phase = "feature"; game.state.feature.done = false; game.state.feature.rolls = 0; game.state.feature.ladder = 2;
    const r = game.featureRoll("winlose");
    const ev = r.events.find(e => e.type === "winLose");
    if (ev) results.add(ev.win);
    if (ev && !ev.win) assert.equal(game.state.feature.ladder, 1);
    if (game.state.orb) game.orbStop(0);
  }
  assert.ok(results.has(true) && results.has(false));
});

test("Wheel hub Hi-Lo / Dice range defaults to 1-6 and the Owner PIN switch allows 1-12", () => {
  const { game, wallet } = fresh(5);
  assert.equal(wallet.loadOwner().hiLoRange, 6);
  assert.equal(game.snapshot().hiLoRange, 6);
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    game.triggerFeature();
    if (game.state.phase === "skill") game.skillStop(0);
    game.state.phase = "feature"; game.state.feature.done = false; game.state.feature.rolls = 0; game.state.feature.ladder = 0;
    const r = game.featureRoll("skanked");
    seen.add(r.dice);
    assert.ok(r.dice >= 1 && r.dice <= 6);
  }
  assert.ok(seen.has(6) && seen.has(1));
  const o = wallet.loadOwner(); o.hiLoRange = 12; wallet.saveOwner(o);
  assert.equal(wallet.loadOwner().hiLoRange, 12);
  let big = false;
  for (let i = 0; i < 300; i++) {
    game.triggerFeature();
    if (game.state.phase === "skill") game.skillStop(0);
    game.state.phase = "feature"; game.state.feature.done = false; game.state.feature.rolls = 0; game.state.feature.ladder = 0;
    const r = game.featureRoll("skanked");
    assert.ok(r.dice >= 1 && r.dice <= 12);
    if (r.dice > 6) big = true;
  }
  assert.ok(big, "1-12 range produces numbers above 6");
});

test("Wheel spin climbs the Middle Ladder and reaching the top opens Jackpot Chance · Lotto Selection", () => {
  const { game } = fresh(9);
  game.triggerFeature();
  assert.equal(game.state.feature.ladder, 0);
  game.featureRoll("step");
  assert.equal(game.state.feature.ladder, 1);
  game.featureRoll("step2");
  assert.equal(game.state.feature.ladder, 3);
  game.featureRoll("cashpot");
  assert.equal(game.state.feature.ladder, 4);
  // HI / LO gamble on the hub number can climb too
  game.state.feature.gambleOpen = true;
  game.state.feature.dice = 1;
  const h = game.featureHiLo("hi", 5);
  assert.equal(h.correct, true);
  assert.equal(game.state.feature.ladder, 5);
  game.featureRoll("step");
  assert.equal(game.state.feature.ladder, 6);
  assert.equal(game.state.phase, "skill");
  assert.equal(game.state.skill.reason, "ladder");
  assert.equal(game.skillStop(2).ok, true);
});

test("Wheel carries every pitfall and prize wedge", () => {
  const kinds = C.WHEEL.map(w => w.kind);
  for (const k of ["step", "step2", "cashpot", "fragment", "spins", "jackpot", "skanked", "robbed", "winlose", "slip"]) assert.ok(kinds.includes(k), k);
  assert.equal(C.WHEEL.length, 12);
});

test("Selector tiers are the pub lens prizes and TOP JACKPOT dwell is the shortest", () => {
  const labels = C.SKILL_TIERS.map(t => t.label);
  assert.deepEqual(labels, ["MYSTERY", "TOKEN BOOST", "FREE SPINS", "BIG WIN", "MEGA WIN", "JACKPOT"]);
  for (let i = 0; i < 200; i++) {
    const dTop = C.selectorDwell(5), dLow = C.selectorDwell(0), dUp = C.selectorDwell(3);
    assert.ok(dTop >= 55 && dTop <= 65);
    assert.ok(dLow >= 170 && dLow <= 230);
    assert.ok(dUp >= 95 && dUp <= 130);
  }
});

test("Jackpot lens flashes intermittently, not on every pass", () => {
  let passes = 0, shown = 0;
  const st = { idx: 0, dir: 1 };
  let prev = 0;
  for (let i = 0; i < 5000; i++) {
    const n = C.nextSelectorFlash(st, false, Math.random);
    if (n.skippedTop) passes++;
    if (n.jackpot) { shown++; passes++; }
    prev = n.idx;
  }
  assert.ok(shown > 0 && shown < passes, `shown ${shown} of ${passes} passes`);
});

test("Wallet-aware pick favours lifelines for low wallets and keeps JACKPOT rare when flush", () => {
  assert.equal(C.walletBand(40), "low");
  assert.equal(C.walletBand(200), "mid");
  assert.equal(C.walletBand(400), "flush");
  const count = (bal) => { const c = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 20000; i++) c[C.pickJackpotChanceOutcome(bal).index]++; return c; };
  const low = count(30), flush = count(2000);
  const life = c => (c[0] + c[1] + c[2]) / 20000;
  assert.ok(life(low) > life(flush));
  assert.ok(flush[5] / 20000 < 0.1);
  assert.ok(C.selectorDwellFor(1, () => 0.5, 30) > C.selectorDwellFor(1, () => 0.5, 2000));
});

test("Pass Prizes toggle is OFF by default and persists when the owner turns it on", () => {
  const { wallet } = fresh();
  assert.equal(wallet.loadOwner().passPrizesEnabled, false);
  const o = wallet.loadOwner(); o.passPrizesEnabled = true; wallet.saveOwner(o);
  assert.equal(wallet.loadOwner().passPrizesEnabled, true);
  const o2 = wallet.loadOwner(); o2.passPrizesEnabled = "yes"; wallet.saveOwner(o2);
  assert.equal(wallet.loadOwner().passPrizesEnabled, false);
});

// ===== OLL-417: Level 2 garden-path loop — British fine tiles, loop wrap, exact-roll WHEEL GATE (25 Dec 2026, JS47) =====
import { readFileSync } from "node:fs";
const here = new URL(".", import.meta.url);
const src = (f) => readFileSync(new URL(f, here), "utf8");

test("Level 2 loop carries the three cheeky British fine tiles and stays key-free", () => {
  const fix = src("banditFix.js");
  const t0 = fix.indexOf("var TILES = {"); const tiles = fix.slice(t0, fix.indexOf("B.exchangeMin", t0));
  assert.match(tiles, /3: \{ kind: "round" \}/);
  assert.match(tiles, /5: \{ kind: "speeding" \}/);
  assert.match(tiles, /15: \{ kind: "maint" \}/);
  assert.match(tiles, /11: \{ kind: "gate" \}/);
  assert.match(tiles, /13: \{ kind: "wrong" \}/);
  assert.doesNotMatch(tiles, /kind: "key"/);
  assert.match(fix, /BUY A ROUND YA TIGHT GIT!/);
  assert.match(fix, /SPEEDING TICKET!/);
  assert.match(fix, /CHILD MAINTENANCE!/);
  const gp = src("gardenPath.js");
  assert.equal((gp.match(/\{ s: \d+,/g) || []).length, 20);
  assert.match(gp, /TIGHT GIT -50/);
  assert.doesNotMatch(gp + fix, /gav1n444|Gavin Turner/i);
});

test("Level 2 loop wraps 20 -> 1 and WRONG HOUSE back-step onto WHEEL GATE cannot trigger it", () => {
  const fix = src("banditFix.js");
  assert.match(fix, /b\.pos = b\.pos % N_TILES \+ 1;/);
  assert.match(fix, /b\.pos = \(b\.pos - 2 \+ N_TILES\) % N_TILES \+ 1;/);
  assert.match(fix, /t\.kind === "gate" && b\.fromBack/);
  // model: WRONG HOUSE at 13 steps back 2 -> 11 (gate) but flagged fromBack
  const back = (pos, n) => { for (let i = 0; i < n; i++) pos = (pos - 2 + 20) % 20 + 1; return pos; };
  assert.equal(back(13, 2), 11);
  const fwd = (pos, n) => { for (let i = 0; i < n; i++) pos = pos % 20 + 1; return pos; };
  assert.equal(fwd(18, 4), 2);
  assert.equal(fwd(8, 3), 11);
});

test("Level 3 Jackpot Stage shows LIFE'S A LOTTERY once and adds an 8th FREE RE-SPIN tile", () => {
  const fix = src("banditFix.js");
  assert.match(fix, /name: "LIFE'S A LOTTERY", kind: "lottery"/);
  assert.doesNotMatch(fix, /LIFE'S A LOTTERY — 8,000 TOKENS/);
  assert.match(fix, /FREE RE-SPIN ×2/);
});

// ===== OLL-418: Level 3 full-width 16-window Big Prize Wheel, pull-to-spin, key-free Level 1, EXCHANGE from 3 Frogs (25 Dec 2026, JS47) =====
test("Level 3 is a 20-panel Vertical Edge-On 3D Cylinder Big Wheel with every advertised win", () => {
  const bw = src("bigWheel.js");
  const html = src("index.html");
  assert.match(html, /bigWheel\.js/);
  assert.match(html, /bigWheel\.css/);
  assert.match(bw, /edgeWheel/);
  assert.match(bw, /R \* Math\.sin/);
  const wins = bw.slice(bw.indexOf("var PANELS = ["), bw.indexOf("function tier("));
  assert.equal((wins.match(/\{ t: /g) || []).length, 20);
  for (const lab of ["8,000", "JACKPOT · 1,000", "MEGA WIN · 500", "GOLDEN NUGGET · 400", "SUPER WIN · 350", "CASH IN HAND · 300", "LUCKY DIP · 175", "PUB TAB · 125", "200 TKNS", "100 TKNS", "50 TKNS", "2× DOUBLE POT!", "SPIN AGAIN!", "+3 FREE SPINS", "+2 FREE SPINS", "SHIELD +150", "MYSTERY PRIZE", "DAY PASS", "WEEKEND PASS", "VIP CLUB PASS"]) assert.ok(wins.includes(lab), lab);
  const tiers = bw.slice(bw.indexOf("var TIERS = ["), bw.indexOf("var N = 20"));
  assert.equal((tiers.match(/tier\(/g) || []).length, 20);
  assert.match(bw, /ewLock/);
  assert.match(src("bigWheel.css"), /ewWheel/);
});

test("Edge-on Big Wheel swipes straight DOWN, ticks a Taptic peg click on every peg, and spins 7.0-8.5 s on a quintic ease-out", () => {
  const bw = src("bigWheel.js");
  const app = src("app.js");
  assert.match(bw, /pointerdown/);
  assert.match(bw, /setPointerCapture/);
  assert.match(bw, /e\.clientY - drag\.y/);
  assert.match(bw, /requestAnimationFrame/);
  assert.match(bw, /easeOutQuint/);
  assert.match(bw, /7000 \+ power \* 1500/);
  assert.match(bw, /4 \+ power \* 2/);
  assert.match(bw, /function hapticTick/);
  assert.match(bw, /navigator\.vibrate\(10\)/);
  assert.match(bw, /< 45/);
  assert.match(bw, /bfHapticLabel/);
  assert.match(bw, /PULL TO SPIN/);
  assert.match(bw, /ewPullCue/);
  assert.match(app, /BW\.interceptStop\(\)/);
  assert.match(app, /BW\.landedIndex\(\)/);
  assert.match(app, /BW\.again\(\)/);
});

test("Edge-on Big Wheel pays each special panel exactly: double pot, spins + bonus, passes, mystery 150-600, spin again", () => {
  const core = src("ontGraftCore.js");
  assert.match(core, /tier\.kind === "double"\) \{ amt = Math\.max\(bank0, 200\)/);
  assert.match(core, /150 \+ Math\.floor\(rng\(\) \* 451\)/);
  assert.match(core, /tier\.bonus/);
  assert.match(core, /again: true/);
  // behavioural payouts through the real core
  const srcBw = src("bigWheel.js");
  function run(idx, bank, passOn) {
    const { wallet, game } = fresh(3 + idx);
    game.triggerFeature("owner");
    game.state.feature.bank = bank;
    game.state.phase = "skill";
    const mk = (kind, amount, extra) => Object.assign({ label: kind, name: kind, kind, amount, spins: 0, jackpot: false, edge: true }, extra || {});
    const tiers = Array.from({ length: 20 }, () => mk("boost", 50));
    tiers[0] = mk("double", 200);
    tiers[1] = mk("mystery", 150);
    tiers[2] = mk("spins", 0, { spins: 3, bonus: 100 });
    tiers[3] = mk("spins", 0, { spins: 2, bonus: 75 });
    tiers[4] = mk("again", 100);
    tiers[5] = mk("pass", 300, { passName: "DAY PASS" });
    tiers[6] = mk("shield", 150);
    tiers[7] = mk("lottery", 8000);
    game.state.skill = { tiers, finale: true, reason: "jackpot" };
    // OLL-424: unlocked Pass Prizes now also need stock in the private Pass Prize Pool hopper.
    if (passOn) { const o = wallet.loadOwner(); o.passPrizesEnabled = true; o.prizePool = { day: 2, weekend: 2, vip: 2 }; wallet.saveOwner(o); }
    const before = game.state.feature.bank;
    const r = game.skillStop(idx);
    return { r, before, bank: game.state.feature ? game.state.feature.bank : null, phase: game.state.phase, spins: game.state.feature ? game.state.feature.spinsWon : null, msg: game.state.message };
  }
  let x = run(0, 500); assert.equal(x.r.amount, 500); // double pot 500 -> +500
  x = run(0, 50); assert.equal(x.r.amount, 200);    // min +200
  x = run(1, 0); assert.ok(x.r.amount >= 150 && x.r.amount <= 600, "mystery " + x.r.amount);
  x = run(2, 0); assert.equal(x.r.spins, 3); assert.equal(x.r.amount, 100);
  x = run(3, 0); assert.equal(x.r.spins, 2); assert.equal(x.r.amount, 75);
  x = run(4, 40); assert.equal(x.r.again, true); assert.equal(x.bank, 140); assert.equal(x.phase, "skill");
  x = run(5, 0, false); assert.equal(x.r.amount, 300); assert.equal(x.r.passLocked, true);
  x = run(5, 0, true); assert.equal(x.r.passAwarded, "DAY PASS");
  x = run(6, 0); assert.equal(x.r.amount, 150);
  x = run(7, 10); assert.equal(x.r.amount, 8000);
  assert.ok(srcBw.includes("SPIN AGAIN"));
});

test("Level 2 fine tiles open the fast-flashing YES / NO dodge; Tea Break Shield still auto-blocks", () => {
  const fix = src("banditFix.js");
  assert.match(fix, /startFineGamble/);
  assert.match(fix, /FINE_GAMBLE/);
  assert.match(fix, /YES — DODGED IT!/);
  assert.match(fix, /NO — PAY FINE!/);
  assert.match(fix, /110 \+ Math\.floor\(Math\.random\(\) \* 21\)/);
  assert.match(fix, /if \(b\.tea\) \{ shieldSave\(b, fineName/);
  assert.match(fix, /if \(s === "FINE_GAMBLE"\) return lockFine\(\);/);
  assert.match(src("banditFix.css"), /l2Yes/);
});

test("ON'T BLAG opens the 8-box 50/50 SLAM STOP Mystery Selector with rotating top-prize teasers", () => {
  const fix = src("banditFix.js");
  assert.match(fix, /startMystery\(b\)/);
  assert.match(fix, /MYSTERY_SLAM/);
  for (const id of ["bonus", "shield", "roll", "top", "robbed", "scammed", "bust", "lose"]) assert.ok(fix.includes('id: "' + id + '"'), id);
  assert.match(fix, /TEASERS/);
  assert.match(fix, /TEA BREAK SHIELD SAVED YOUR POT/);
  assert.match(fix, /if \(s === "MYSTERY_SLAM"\) return lockMystery\(\);/);
});

test("Wheel win plays bells and a sweeping siren on big wins; Level 2 RUMBLED / FOREMAN get a short alarm", () => {
  const bw = src("bigWheel.js");
  assert.match(bw, /function bells/);
  assert.match(bw, /function siren/);
  assert.match(bw, /RUMBLED!\|FOREMAN!/);
  assert.match(bw, /bwPerimeter/);
});

test("Level 1 is key-free: no reel KEY badges and no KEYS lamp", () => {
  const fix = src("banditFix.js");
  assert.match(fix, /return false; \/\/ Gavin dropped keys/);
  assert.match(fix, /return; \/\/ keys dropped: no KEYS lamp/);
  assert.match(src("boardUpgrade.js"), /if \(false && strip/);
});

test("EXCHANGE into the Top Glass unlocks from 3 Frogs (160) and up", () => {
  assert.match(src("banditFix.js"), /B\.exchangeMin = 160;/);
});

test("OLL-424: a completed Coin wheel forges a Bonus Coin but never jumps straight to the Big Wheel", () => {
  const { game } = fresh(11);
  let skillSeen = 0;
  for (let i = 0; i < 4000; i++) {
    game.state.coinDoor = 1;
    game.state.phase = "idle";
    game.spin("fun");
    if (game.state.orb) game.orbStop(1);
    if (game.state.phase === "skill") { skillSeen++; game.skillStop(0); }
    if (game.state.phase === "feature") { game.state.feature = null; game.state.phase = "idle"; }
    if (game.state.phase === "win") game.collectWin();
    if (game.state.phase === "skill") { skillSeen++; game.skillStop(0); }
    if (game.state.phase === "nudge") game.endNudges();
    if (game.state.phase === "hold") game.cancelHold();
    if (game.state.phase === "skill") { skillSeen++; game.skillStop(0); }
  }
  assert.equal(skillSeen, 0, "coin wheel must not open the Big Wheel directly");
});

// ===== OLL-424 bolt-on tests =====
import fs from "node:fs";
const boltonSrc = (f) => fs.readFileSync(new URL("./" + f, import.meta.url), "utf8");

test("OLL-424: weighted 20-panel Big Wheel — 10,000 simulated spins on Classic", () => {
  const w = C.bigWheelWeights("classic");
  assert.equal(w.length, 20);
  assert.equal(w.reduce((a, b) => a + b, 0), 1000);
  const rnd = seeded(424);
  const N = 10000, counts = new Array(20).fill(0);
  for (let i = 0; i < N; i++) counts[C.pickBigWheelPanel("classic", rnd)]++;
  const ids = C.BIG_WHEEL_PANEL_IDS, val = C.BIG_WHEEL_PANEL_VALUE;
  const pct = (id) => 100 * counts[ids.indexOf(id)] / N;
  const avg = counts.reduce((a, c, i) => a + c * val[i], 0) / N;
  const out = { lottery: pct("lottery8000"), vip: pct("vip"), weekend: pct("weekend"), day: pct("day"), jackpot: pct("jackpot1000"), avg: +avg.toFixed(1), counts: Object.fromEntries(ids.map((id, i) => [id, counts[i]])) };
  fs.writeFileSync("/workspace/ont_graft_bolton_2026-12-25/wheel_sim_10000.json", JSON.stringify(out, null, 2));
  console.log("WHEEL SIM 10000", JSON.stringify(out));
  assert.ok(out.lottery <= 0.7, "lottery " + out.lottery);
  assert.ok(out.vip >= 0.2 && out.vip <= 1.1, "vip " + out.vip);
  assert.ok(avg >= 170 && avg <= 220, "avg " + avg);
  assert.equal(counts.filter((c) => c > 0).length >= 18, true);
  // exact expectation from weights
  const exact = w.reduce((a, x, i) => a + x * val[i], 0) / 1000;
  assert.ok(Math.abs(exact - 190) < 1.5, "exact avg " + exact);
});

test("OLL-424: Tight Pub / Classic / Party presets behind the owner config", () => {
  const { wallet } = fresh(5);
  assert.equal(wallet.loadOwner().ratioPreset, "classic");
  assert.equal(wallet.ratioConfig().boardRollCap, 5);
  assert.equal(wallet.ratioConfig().gateBonus, 1000);
  wallet.applyRatioPreset("tightPub");
  let o = wallet.loadOwner();
  assert.equal(o.ratioPreset, "tightPub"); assert.equal(o.holdChance, 22); assert.equal(o.nudgeChance, 18);
  assert.equal(wallet.ratioConfig().boardRollCap, 4); assert.equal(wallet.ratioConfig().gateBonus, 500);
  wallet.applyRatioPreset("party");
  o = wallet.loadOwner();
  assert.equal(o.ratioPreset, "party"); assert.equal(o.holdChance, 40);
  assert.equal(wallet.ratioConfig().boardRollCap, 6); assert.equal(wallet.ratioConfig().gateBonus, 1500);
  wallet.applyRatioPreset("nonsense");
  assert.equal(wallet.loadOwner().ratioPreset, "party");
  for (const id of ["tightPub", "classic", "party"]) assert.equal(C.bigWheelWeights(id).reduce((a, b) => a + b, 0), 1000);
  const html = boltonSrc("index.html");
  const panel = html.slice(html.indexOf('id="ownerPanel"'), html.indexOf('id="ownerNote"'));
  assert.match(panel, /data-ratio="tightPub"/); assert.match(panel, /data-ratio="party"/);
  assert.match(panel, /id="prizePoolBox"/);
  assert.ok(html.indexOf('id="ownerPanel"') < html.indexOf('id="prizePoolBox"'), "pool sits inside the PIN owner panel");
});

test("OLL-424: private Pass Prize Pool awards + decrements when stocked, falls back to fun tokens when empty", () => {
  function run(stock, passOn) {
    const { wallet, game } = fresh(9);
    const o = wallet.loadOwner(); o.passPrizesEnabled = passOn; o.prizePool = { day: stock, weekend: stock, vip: stock }; wallet.saveOwner(o);
    game.triggerFeature("owner");
    game.state.phase = "skill";
    const tiers = Array.from({ length: 20 }, () => ({ label: "x", name: "x", kind: "boost", amount: 50, spins: 0, jackpot: false, edge: true }));
    tiers[5] = { label: "DAY PASS", name: "DAY PASS", kind: "pass", amount: 300, pass: "day", passName: "DAY PASS", spins: 0, jackpot: false, edge: true };
    game.state.skill = { tiers, finale: true, reason: "jackpot" };
    const r = game.skillStop(5);
    return { r, pool: wallet.loadOwner().prizePool };
  }
  let x = run(2, true);
  assert.equal(x.r.passAwarded, "DAY PASS"); assert.equal(x.pool.day, 1); assert.equal(x.r.amount, 300);
  x = run(0, true);
  assert.equal(x.r.passAwarded, null); assert.equal(x.r.passLocked, true); assert.equal(x.r.amount, 300); assert.equal(x.pool.day, 0);
  x = run(3, false);
  assert.equal(x.r.passAwarded, null); assert.equal(x.pool.day, 3, "locked passes never drain the pool");
  // zero pool text in player-facing markup outside the owner panel
  const html = boltonSrc("index.html");
  const a = html.indexOf('id="ownerOverlay"'), b = html.indexOf("</fieldset>", html.indexOf('id="prizePoolBox"'));
  const outside = html.slice(0, a) + html.slice(b);
  assert.doesNotMatch(outside, /prize pool|Prize Pool|stock/i);
  for (const f of ["banditFix.js", "bigWheel.js", "app.js"]) assert.doesNotMatch(boltonSrc(f), /prize pool|Prize Pool/i, f);
});

test("OLL-424: clockwise garden path, giant wheel zoom, weighted pick wired, gate bonus from preset", () => {
  assert.match(boltonSrc("gardenPath.js"), /var dir = fb\.t\[0\] > 0 \? -1 : 1;/);
  assert.match(boltonSrc("bigWheel.js"), /var ZOOM = 2\.0;/);
  assert.match(boltonSrc("bigWheel.js"), /pickBigWheelPanel\(preset, Math\.random\)/);
  const fix = boltonSrc("banditFix.js");
  assert.match(fix, /ratioCfg\(\)\.gateBonus/);
  assert.doesNotMatch(fix, /addPot\(5000\)/);
  assert.match(fix, /WHEEL GATE HIT!/);
  assert.match(fix, /BANK POT/);
  assert.match(fix, /BANKED AUTOMATICALLY/);
  assert.match(boltonSrc("ontGraftCore.js"), /The Level 3 Big Wheel is reached only by a dice roll onto WHEEL GATE/);
});
