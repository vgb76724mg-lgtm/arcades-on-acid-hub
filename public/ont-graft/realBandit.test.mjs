// OLL-431 real pub-bandit mechanics logic tests (JS47). Run: node --test realBandit.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const L = require("./realBanditLogic.cjs");

test("defaults: nudge bank ~20%, hold after win ~22%, repeater capped at 2", () => {
  const d = L.normalise(null);
  assert.equal(d.nudgeBankChance, 20);
  assert.equal(d.holdAfterWinChance, 22);
  assert.equal(d.repeaterMax, 2);
  assert.equal(d.nudgeBankOn, true);
});

test("owner dials clamp sensibly", () => {
  const d = L.normalise({ nudgeBankChance: 250, repeaterMax: 9, repeaterOn: false });
  assert.equal(d.nudgeBankChance, 100);
  assert.equal(d.repeaterMax, 2);
  assert.equal(d.repeaterOn, false);
});

test("nudge bank awards 1..3 only on a hit, never when switched off", () => {
  const cfg = L.normalise(null);
  assert.equal(L.rollNudgeBank(cfg, () => 0.99, false), 0);
  const n = L.rollNudgeBank(cfg, () => 0.01, false);
  assert.ok(n >= 1 && n <= 3);
  assert.equal(L.rollNudgeBank(L.normalise({ nudgeBankOn: false }), () => 0, false), 0);
});

test("hold after win skips jackpot-sized wins and respects the toggle", () => {
  const cfg = L.normalise({ holdAfterWinChance: 100 });
  assert.equal(L.rollHoldAfterWin(cfg, () => 0, 40, false), true);
  assert.equal(L.rollHoldAfterWin(cfg, () => 0, 500, true), false);
  assert.equal(L.rollHoldAfterWin(L.normalise({ holdAfterWinOn: false }), () => 0, 40, false), false);
});

test("repeater respects thresholds per level and NO keeps the win", () => {
  const cfg = L.normalise({ repeaterChance: 100, repeaterMinWin: 20, repeaterL2Min: 200 });
  assert.equal(L.rollRepeater(cfg, () => 0, 10, false), false);
  assert.equal(L.rollRepeater(cfg, () => 0, 25, false), true);
  assert.equal(L.rollRepeater(cfg, () => 0, 150, true), false);
  assert.equal(L.rollRepeater(cfg, () => 0, 250, true), true);
  assert.deepEqual(L.repeaterResult(false, 50, 0, 2), { yes: false, add: 0, again: false });
  assert.deepEqual(L.repeaterResult(true, 50, 0, 2), { yes: true, add: 50, again: true });
  assert.deepEqual(L.repeaterResult(true, 50, 1, 2), { yes: true, add: 50, again: false });
});

test("selective Cash Repeater: default skips Level 1 wins under 30, ~40% on qualifying wins", () => {
  const cfg = L.normalise(null);
  assert.equal(cfg.repeaterMinWin, 30);
  assert.equal(cfg.repeaterChance, 40);
  assert.equal(cfg.repeaterL2Min, 200);
  assert.equal(L.rollRepeater(cfg, () => 0, 20, false), false);
  assert.equal(L.rollRepeater(cfg, () => 0, 29, false), false);
  assert.equal(L.rollRepeater(cfg, () => 0.1, 30, false), true);
  assert.equal(L.rollRepeater(cfg, () => 0.5, 60, false), false); // only some instances
  assert.equal(L.rollRepeater(cfg, () => 0.1, 199, true), false);
  assert.equal(L.rollRepeater(cfg, () => 0.1, 200, true), true);
});

test("twin ladder rows are replaced by four single dark-until-lit feature tiles", async () => {
  const fs = await import("node:fs");
  const js = fs.readFileSync(new URL("./realBandit.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("./realBandit.css", import.meta.url), "utf8");
  assert.doesNotMatch(js, /mkLadder|rbRungs/);
  assert.doesNotMatch(css, /rbRungs/);
  for (const k of ["NUDGE", "HOLD", "REPEAT", "BOARD"]) assert.ok(js.includes('"' + k + '"'));
  assert.match(js, /NUDGE ×/);
  assert.match(css, /rbFeat-repeat\.lit/);
});
