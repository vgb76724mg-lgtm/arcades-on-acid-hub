// PICK A PRIZE WHEEL — economy unit tests (credit: JS47)
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const E = require("./wheelEconomy.cjs");
let pass = 0, fail = 0;
function ok(name, cond, extra) { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (extra ? " — " + JSON.stringify(extra) : "")); } }

console.log("20 outcomes");
ok("exactly 20 outcomes", E.OUTCOMES.length === 20);
ok("20 classic weights summing to 1,000", E.CLASSIC_WEIGHTS.length === 20 && E.CLASSIC_WEIGHTS.reduce((a, b) => a + b, 0) === 1000);
const ids = E.OUTCOMES.map(o => o.id);
for (const need of ["day", "weekend", "vip", "mystery", "again", "spins2", "spins3", "jackpot1000", "lottery8000"]) ok("includes " + need, ids.includes(need));
ok("three pass panels", E.OUTCOMES.filter(o => o.kind === "pass").length === 3);
// identical to On't Graft source
const core = fs.readFileSync(path.join(here, "..", "ont-graft", "ontGraftCore.js"), "utf8");
const m = core.match(/classic:\s*\{[^}]*wheel:\s*\[([^\]]+)\]/);
const ogWeights = m ? m[1].split(",").map(s => Number(s.trim())) : [];
ok("weights identical to On't Graft Classic Big Wheel", JSON.stringify(ogWeights) === JSON.stringify(E.CLASSIC_WEIGHTS), ogWeights);
const bw = fs.readFileSync(path.join(here, "..", "ont-graft", "bigWheel.js"), "utf8");
const ogIds = (bw.match(/BIG_WHEEL_PANEL_IDS/) ? [] : null);
const idm = core.match(/BIG_WHEEL_PANEL_IDS = \[([^\]]+)\]/);
const ogPanelIds = idm ? idm[1].split(",").map(s => s.trim().replace(/"/g, "")) : [];
ok("panel ids/order identical to On't Graft Big Wheel", JSON.stringify(ogPanelIds) === JSON.stringify(ids), ogPanelIds);
ok("browser copy identical to CJS copy", fs.readFileSync(path.join(here, "wheelEconomy.js"), "utf8") === fs.readFileSync(path.join(here, "wheelEconomy.cjs"), "utf8"));

console.log("both wheels share the engine");
const page = fs.readFileSync(path.join(here, "prizeWheel.js"), "utf8");
ok("drum and spin both roll via the one resolveSpin", (page.match(/rollOutcome\(/g) || []).length >= 3 && /function rollOutcome[\s\S]*E\.resolveSpin/.test(page));
ok("no separate per-wheel outcome tables", !/DRUM_OUTCOMES|SPIN_OUTCOMES/.test(page));

console.log("crowd boost");
ok("1 player = 1.0x", E.crowdMultiplier(1) === 1);
ok("2 players = 1.0x", E.crowdMultiplier(2) === 1);
ok("3 players = 1.25x", E.crowdMultiplier(3) === 1.25);
ok("4 players = 1.25x", E.crowdMultiplier(4) === 1.25);
ok("5 players = 1.5x", E.crowdMultiplier(5) === 1.5);
ok("12 players = 1.5x", E.crowdMultiplier(12) === 1.5);
const w1 = E.weightsFor(1), w5 = E.weightsFor(5);
ok("pass weights scale 1.5x at 5+", E.OUTCOMES.every((o, i) => o.kind !== "pass" || Math.abs(w5[i] - w1[i] * 1.5) < 1e-9));
ok("non-pass weights unchanged by crowd", E.OUTCOMES.every((o, i) => o.kind === "pass" || w5[i] === w1[i]));
ok("owner custom boost respected", E.crowdMultiplier(3, { crowdBoost: { mid: 2 } }) === 2);

console.log("private hopper");
const stocked = { hopper: { day: 1, weekend: 1, vip: 1 } };
ok("default hopper stock is 0", JSON.stringify(E.DEFAULT_CONFIG.hopper) === JSON.stringify({ day: 0, weekend: 0, vip: 0 }));
let r = E.resolveSpin({ forceIndex: 4, wallet: { balance: 1000 } });
ok("day pass at 0 stock falls back to +400 tokens", r.award.type === "tokens" && r.award.tokens === 400, r.award);
r = E.resolveSpin({ forceIndex: 12, wallet: { balance: 1000 } });
ok("weekend pass at 0 stock falls back to +600 tokens", r.award.type === "tokens" && r.award.tokens === 600, r.award);
r = E.resolveSpin({ forceIndex: 16, wallet: { balance: 1000 } });
ok("vip pass at 0 stock falls back to +1,000 tokens", r.award.type === "tokens" && r.award.tokens === 1000, r.award);
ok("fallback never mentions stock/hopper", !/stock|hopper|pool/i.test(JSON.stringify(r.award)));
r = E.resolveSpin({ forceIndex: 4, wallet: { balance: 1000 }, config: stocked });
ok("day pass with stock is awarded to self below threshold", r.award.type === "pass" && r.award.pass === "day" && r.hopper.day === 0, r);
r = E.resolveSpin({ forceIndex: 16, wallet: { balance: 1000 }, config: { hopper: { day: 0, weekend: 0, vip: 2 } } });
ok("vip stock decremented 2 -> 1", r.award.type === "pass" && r.hopper.vip === 1);
r = E.resolveSpin({ forceIndex: 12, wallet: { balance: 1000 }, config: { hopper: { day: 3, weekend: 0, vip: 3 } } });
ok("weekend empty while others stocked still falls back", r.award.type === "tokens" && r.award.tokens === 600 && r.hopper.day === 3);

console.log("comfort wallet -> gift-only mate pass");
ok("default comfort threshold 15,000", E.DEFAULT_CONFIG.comfortThreshold === 15000);
r = E.resolveSpin({ forceIndex: 16, wallet: { balance: 14999 }, config: stocked });
ok("14,999 tokens: self-claim pass", r.award.type === "pass", r.award);
r = E.resolveSpin({ forceIndex: 16, wallet: { balance: 15000 }, config: stocked });
ok("15,000 tokens: gift-only mate pass", r.award.type === "gift" && /^MATE-[A-Z2-9]{8}$/.test(r.award.giftCode), r.award);
ok("gift award gives winner no tokens and no self pass", r.award.tokens === 0);
ok("gift title is the required card text", r.award.title === "🎁 GIFT PASS WON — PASS IT TO A MATE!");
r = E.resolveSpin({ forceIndex: 4, wallet: { balance: 200, holdsPass: true }, config: stocked });
ok("already holding a pass: gift-only even with small balance", r.award.type === "gift", r.award);
r = E.resolveSpin({ forceIndex: 4, wallet: { balance: 99000 }, config: stocked });
ok("comfortable gift still decrements hopper", r.hopper.day === 0);
r = E.resolveSpin({ forceIndex: 4, wallet: { balance: 99000 } });
ok("comfortable + empty hopper = token fallback (no gift)", r.award.type === "tokens" && r.award.tokens === 400);
r = E.resolveSpin({ forceIndex: 16, wallet: { balance: 20000 }, config: { ...stocked, comfortThreshold: 25000 } });
ok("owner-raised threshold respected", r.award.type === "pass");
r = E.resolveSpin({ forceIndex: 16, wallet: { balance: 20000 }, config: { ...stocked, giftOnlyOnComfort: false } });
ok("owner can switch gift-only off", r.award.type === "pass");
ok("gift page has no self-claim button", !/claimSelf|KEEP IT|CLAIM FOR ME/i.test(fs.readFileSync(path.join(here, "index.html"), "utf8")));

console.log("token outcomes + defaults");
r = E.resolveSpin({ forceIndex: 11 });
ok("jackpot pays 1,000", r.award.tokens === 1000);
r = E.resolveSpin({ forceIndex: 10 });
ok("lottery pays 8,000 fun tokens", r.award.tokens === 8000);
r = E.resolveSpin({ forceIndex: 17 });
ok("spin again gives extra spin", r.award.extraSpin === true && r.award.tokens === 100);
ok("default pick timer 8 s", E.DEFAULT_CONFIG.pickSeconds === 8 && E.DEFAULT_CONFIG.autoPick === "drum");
// distribution sanity: forced rng sweep hits every index
const seen = new Set();
let acc = 0;
for (let k = 0; k < 20; k++) { seen.add(E.pickIndex(E.CLASSIC_WEIGHTS, () => (acc + E.CLASSIC_WEIGHTS[k] / 2) / 1000)); acc += E.CLASSIC_WEIGHTS[k]; }
ok("weighted picker can land on all 20 panels", seen.size === 20, [...seen]);

console.log("branding");
for (const f of ["index.html", "prizeWheel.js", "prizeWheel.css", "wheelEconomy.js", "launch.js"]) {
  const s = fs.readFileSync(path.join(here, f), "utf8");
  ok(f + ": no TV-show trademark", !/wheel\s*of\s*fortune/i.test(s));
  ok(f + ": no personal name / handle", !/gavin|gav1n444|\bGav\b/i.test(s));
}

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
