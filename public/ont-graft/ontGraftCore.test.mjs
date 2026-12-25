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

test("Door 2: completing the Coin Fragment wheel opens the same Final Jackpot Chance selector", () => {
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
