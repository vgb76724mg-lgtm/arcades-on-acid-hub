// AOA PLAYERS & TRAFFIC + SALES & PROJECTIONS routes (31 Dec 2026, JS47). Isolated layer.
// Traffic is anonymous and aggregate: games and browsers post light events; nothing links an event to a wallet.
// Game servers post signed batches (same secret as the House Bank: AOA_HOUSE_BANK_SECRET, else AOA_FRIEND_SECRET).
// Browsers post same-origin to their own game, which forwards them signed, so a sleeping Hub never slows play.
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createPlayerStore, PM_GAMES, PM_TYPES, ukDay } from "./playerMonitorStore.js";

const DAY = 86400000;
const DID_RE = /^[A-Za-z0-9_-]{8,40}$/;
const ID_RE = /^[A-Za-z0-9_:.-]{6,120}$/;
const DEVS = ["phone", "tablet", "tv"];
const ROOM_RE = /^[A-Za-z0-9_-]{1,12}$/;

function secret() {
  const a = String(process.env.AOA_HOUSE_BANK_SECRET || "").trim();
  if (a.length >= 16) return a;
  const f = String(process.env.AOA_FRIEND_SECRET || "").trim();
  return f.length >= 32 ? f : null;
}
function sign(raw, s) { return crypto.createHmac("sha256", s).update("aoa-players-v1\n").update(raw).digest("hex"); }

function cleanVenue(v) {
  const t = String(v || "").replace(/[<>"'&]/g, "").trim().slice(0, 32);
  return t;
}

function cleanEvent(r, src) {
  if (!r || typeof r !== "object") return null;
  const type = String(r.type || "");
  if (!PM_TYPES.includes(type)) return null;
  const game = String(r.game || "").toLowerCase();
  if (!PM_GAMES.includes(game)) return null;
  let did = String(r.did || "");
  if (did && !DID_RE.test(did)) did = "";
  const dev = DEVS.includes(r.dev) ? r.dev : "phone";
  let at = Number(r.at);
  const now = Date.now();
  if (!Number.isFinite(at) || at > now + 600000 || at < now - 7 * DAY) at = now;
  let n = Math.round(Number(r.n == null ? 1 : r.n));
  if (!Number.isFinite(n) || n < 1 || n > 500) n = 1;
  const e = { type, game, dev, at, n, src };
  if (did) e.did = did;
  if (r.id && ID_RE.test(String(r.id))) e.id = String(r.id);
  if (r.venue) { const v = cleanVenue(r.venue); if (v) e.venue = v; }
  // Deliberately no wallet id, name, room trail or IP is copied from the report.
  return e;
}

// ---------- sales ----------
const PASS_NAMES = { solo: "Solo Pass", mates: "Mates Pack", party: "Pub / Party Pack" };
const PASS_PRICE = { solo: 200, mates: 999, party: 2999 };
function readOrders(file) {
  try {
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    return Object.values(j.orders || {});
  } catch { return []; }
}
function readSmsLog() {
  try {
    const f = (process.env.AOA_WALLET_FILE || path.join(process.cwd(), "data", "aoa-wallets.json")) + ".sms.json";
    const j = JSON.parse(fs.readFileSync(f, "utf8"));
    return Array.isArray(j.log) ? j.log : [];
  } catch { return []; }
}
const gbp = (p) => Math.round(p) / 100;
function money(x) { return "£" + (Math.round(x * 100) / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

function salesSummary(store, passesFile, includeDemo) {
  const orders = readOrders(passesFile).filter((o) => o && o.status === "paid");
  const today = ukDay();
  const dayOf = (o) => ukDay(Date.parse(o.paidAt || o.createdAt) || Date.now());
  const shift = (day, n) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const from7 = shift(today, -6), from30 = shift(today, -29);
  const isDemo = (o) => o.mode !== "stripe";
  const demoCount = orders.filter(isDemo).length, realCount = orders.filter((o) => !isDemo(o)).length;
  const use = orders.filter((o) => includeDemo || !isDemo(o));
  const pence = (o) => Math.round(Number(o.amountPence) || PASS_PRICE[o.tier] || 0);
  const bucket = (list) => {
    const rev = list.reduce((s, o) => s + pence(o), 0);
    return { revenue: gbp(rev), orders: list.length, avgOrder: list.length ? gbp(rev / list.length) : 0 };
  };
  const inRange = (from) => use.filter((o) => { const d = dayOf(o); return d >= from && d <= today; });
  const periods = { today: bucket(inRange(today)), d7: bucket(inRange(from7)), d30: bucket(inRange(from30)), all: bucket(use) };
  const byPass = ["solo", "mates", "party"].map((t) => {
    const l = use.filter((o) => o.tier === t);
    return { tier: t, name: PASS_NAMES[t], price: gbp(PASS_PRICE[t]), orders: l.length, revenue: gbp(l.reduce((s, o) => s + pence(o), 0)) };
  });
  // Conversion: paid orders ÷ unique anonymous visitors (same window).
  const conv = (p, from) => { const v = store.uniqueVisitorsBetween(from, today); return { visitors: v, rate: v ? Math.round((p.orders / v) * 1000) / 10 : null }; };
  periods.today.conversion = conv(periods.today, today);
  periods.d7.conversion = conv(periods.d7, from7);
  periods.d30.conversion = conv(periods.d30, from30);
  const firstDay = use.map(dayOf).sort()[0] || today;
  periods.all.conversion = conv(periods.all, firstDay < shift(today, -395) ? shift(today, -395) : firstDay);

  // Trend: daily revenue for last 30 days
  const trend = [];
  for (let i = 29; i >= 0; i--) { const d = shift(today, -i); trend.push({ day: d, revenue: gbp(use.filter((o) => dayOf(o) === d).reduce((s, o) => s + pence(o), 0)) }); }

  // Projections from run-rates: last 7 days ÷ 7 and last 30 ÷ 30 (per day).
  const r7 = periods.d7.revenue / 7, r30 = periods.d30.revenue / 30;
  const proj = (days) => {
    const a = r7 * days, b = r30 * days;
    const likely = (a + b) / 2;
    return { low: Math.round(Math.min(a, b) * 100) / 100, likely: Math.round(likely * 100) / 100, high: Math.round(Math.max(a, b) * 100) / 100 };
  };
  const projections = { d30: proj(30), m12: proj(365), runRate7: Math.round(r7 * 100) / 100, runRate30: Math.round(r30 * 100) / 100 };

  // Costs
  const ss = store.salesSettings();
  const sms = readSmsLog();
  const now = new Date();
  const monStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const smsMonth = sms.filter((x) => x && x.t >= monStart).length;
  const sms30 = sms.filter((x) => x && x.t >= Date.now() - 30 * DAY).length;
  const smsCostMonth = Math.round(smsMonth * 0.056 * ss.usdToGbp * 100) / 100;
  const monthlyRevenueLikely = projections.d30.likely;
  const costs = { smsThisMonth: smsMonth, smsLast30: sms30, smsUsdEach: 0.056, usdToGbp: ss.usdToGbp, smsCostMonth, hostingMonthly: ss.hostingMonthly, totalMonthly: Math.round((smsCostMonth + ss.hostingMonthly) * 100) / 100 };
  const profitMonthly = Math.round((monthlyRevenueLikely - costs.totalMonthly) * 100) / 100;

  const lines = [];
  const basis = includeDemo ? "demo and real orders" : "real orders";
  if (!use.length) lines.push(includeDemo ? "No paid passes yet, so there's nothing to project from." : (demoCount ? "No real sales yet. " + demoCount + " demo order" + (demoCount === 1 ? "" : "s") + " so far; switch on demo to see test figures." : "No sales yet, so there's nothing to project from."));
  else {
    lines.push("At this rate: about " + money(projections.d30.likely) + " over the next 30 days (" + basis + ").");
    lines.push("Next 12 months at this rate: about " + money(projections.m12.likely) + ", somewhere between " + money(projections.m12.low) + " and " + money(projections.m12.high) + ".");
    const best = byPass.slice().sort((a, b) => b.revenue - a.revenue)[0];
    if (best && best.revenue > 0) lines.push(best.name + " brings in the most: " + money(best.revenue) + " from " + best.orders + " order" + (best.orders === 1 ? "" : "s") + ".");
    if (periods.d30.conversion.rate != null) lines.push(periods.d30.conversion.rate + "% of visitors bought a pass in the last 30 days.");
  }
  lines.push(profitMonthly >= 0 ? "Estimated monthly profit at this rate: about " + money(profitMonthly) + " after texts and hosting." : "Estimated monthly loss at this rate: about " + money(-profitMonthly) + " after texts and hosting.");
  lines.push("Fun tokens are not money and are not counted here.");

  return { ok: true, includeDemo: !!includeDemo, demoOrders: demoCount, realOrders: realCount, periods, byPass, trend, projections, costs, profitMonthly, lines, passesFileFound: fs.existsSync(passesFile) };
}

// ---------- wallets (reads only what the wallet store already keeps) ----------
function chipsOf(rec) {
  let t = 5000; const e = (rec.ledger && rec.ledger.e) || {};
  for (const k of Object.keys(e)) { const v = e[k]; if (v && v.f === "chips") t += Number(v.d) || 0; }
  let held = 0; const tb = rec.tables || {};
  for (const sid of Object.keys(tb)) if (tb[sid] && tb[sid].open) held += tb[sid].held || 0;
  return Math.max(0, Math.round(t)) + held;
}
function walletRows(recs) {
  const now = Date.now();
  return recs.filter((r) => !r.mergedInto).map((r) => {
    const last = Number(r.at) || Number(r.created) || now;
    const lvl = r.ledger && r.ledger.pass && r.ledger.pass.level;
    return {
      name: String(r.name || (r.ledger && r.ledger.n) || "").slice(0, 16) || "(no name)",
      code: r.code || "",
      chips: chipsOf(r),
      firstSeen: Number(r.created) || last,
      lastSeen: last,
      level: ["bronze", "silver", "gold"].includes(lvl) ? lvl[0].toUpperCase() + lvl.slice(1) : "Free",
      signedIn: !!(r.pw && r.pw.h),
      daysIdle: Math.floor((now - last) / DAY),
      _pid: r.pid,
    };
  });
}
function ageing(rows) {
  const b = { activeWeek: 0, idle30: 0, idle90: 0, idle180: 0, total: rows.length };
  for (const w of rows) {
    if (w.daysIdle < 7) b.activeWeek++;
    if (w.daysIdle >= 30) b.idle30++;
    if (w.daysIdle >= 90) b.idle90++;
    if (w.daysIdle >= 180) b.idle180++;
  }
  return b;
}
function csvCell(v) { let s = String(v == null ? "" : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

export function mountPlayerMonitor(app, options = {}) {
  const getOwnerPin = options.getOwnerPin || (() => (process.env.HUB_OWNER_PIN || process.env.ADMIN_PASSWORD || "4444").trim());
  const pinsMatch = options.pinsMatch || ((a, b) => !!b && typeof a === "string" && a.trim() === b);
  const passesFile = options.passesFile || process.env.AOA_PASSES_STORE || path.join(process.cwd(), "data", "passes_store.json");
  const ready = createPlayerStore(options);
  let store = null;
  ready.then((s) => { store = s; }, (e) => console.error("players store failed", e));
  const getStore = async () => store || await ready;
  const walletStore = async () => { for (let i = 0; i < 50 && !globalThis.__aoaWalletStore; i++) await new Promise((r) => setTimeout(r, 100)); return globalThis.__aoaWalletStore || null; };

  function cors(req, res) {
    const o = String(req.headers.origin || "");
    if (/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) { res.setHeader("Access-Control-Allow-Origin", o); res.setHeader("Vary", "Origin"); }
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Cache-Control", "no-store");
  }
  const ipOf = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  const rate = new Map();
  function limited(k) {
    const now = Date.now(); const a = (rate.get(k) || []).filter((t) => now - t < 60000);
    a.push(now); rate.set(k, a);
    if (rate.size > 20000) rate.clear();
    return a.length > 120;
  }

  // Browser events from the Hub itself (same origin). Anonymous.
  app.options(["/api/players/event", "/api/aoa-traffic"], (req, res) => { cors(req, res); res.status(204).end(); });
  app.post(["/api/players/event", "/api/aoa-traffic"], express.text({ type: "*/*", limit: "8kb" }), async (req, res) => {
    cors(req, res);
    try {
      const s = await getStore();
      const ip = ipOf(req);
      const ih = s.ipHash(ip);
      if (limited(ih)) return res.status(204).end();
      let body = {}; try { body = JSON.parse(String(req.body || "{}")); } catch {}
      const list = (Array.isArray(body.events) ? body.events : [body]).slice(0, 20);
      const clean = list.map((r) => cleanEvent(Object.assign({}, r, { game: r && r.game ? r.game : "hub" }), "browser")).filter(Boolean);
      for (const e of clean) if (e.did) e.ip = ih;
      await s.addEvents(clean);
    } catch {}
    res.status(204).end();
  });

  // Signed batches from game servers: events plus a live snapshot.
  app.post("/api/players/report", express.raw({ type: "*/*", limit: "64kb" }), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const sec = secret();
    if (!sec) return res.status(503).json({ ok: false, error: "not configured" });
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
    const sig = Buffer.from(String(req.headers["x-aoa-players-sig"] || ""));
    const want = Buffer.from(sign(raw, sec));
    if (sig.length !== want.length || !crypto.timingSafeEqual(sig, want)) return res.status(401).json({ ok: false, error: "bad signature" });
    let body; try { body = JSON.parse(raw.toString("utf8")); } catch { return res.status(400).json({ ok: false, error: "bad json" }); }
    try {
      const s = await getStore();
      const game = String(body.game || "").toLowerCase();
      const list = Array.isArray(body.events) ? body.events.slice(0, 300) : [];
      const clean = list.map((r) => cleanEvent(Object.assign({}, r, { game: r && r.game ? r.game : game }), "server")).filter(Boolean);
      const added = await s.addEvents(clean);
      if (body.live && PM_GAMES.includes(game)) {
        const L = body.live;
        s.setLive(game, { rooms: Math.max(0, Math.round(Number(L.rooms) || 0)), players: Math.max(0, Math.round(Number(L.players) || 0)), tvs: Math.max(0, Math.round(Number(L.tvs) || 0)) });
      }
      res.json({ ok: true, accepted: added });
    } catch { res.status(500).json({ ok: false }); }
  });

  // Anonymous sign-up / sign-in counts, noted by the wallet routes (no wallet id is passed or stored).
  globalThis.__aoaPlayerNote = (type) => { try { if ((type === "sign_up" || type === "sign_in") && store) void store.addEvents([{ type, game: "hub", dev: "phone", at: Date.now(), n: 1, src: "hub" }]); } catch {} };

  // Hub's own live snapshot: anonymous Hub visitors seen in the last 90 s.
  function ownerPinOk(req) {
    const pin = typeof req.body?.pin === "string" ? req.body.pin : String(req.headers["x-aoa-owner"] || "");
    return pinsMatch(pin, getOwnerPin());
  }

  app.post("/api/players/owner", express.json({ limit: "2kb" }), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!ownerPinOk(req)) return res.status(401).json({ ok: false, error: "Wrong PIN" });
    try { const s = await getStore(); res.json(s.summary()); } catch { res.status(500).json({ ok: false }); }
  });
  app.post("/api/players/owner/retention", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerPinOk(req)) return res.status(401).json({ ok: false, error: "Wrong PIN" });
    const s = await getStore();
    const months = s.setRetention(req.body && req.body.months);
    const removed = s.retention();
    res.json({ ok: true, months, removed });
  });

  app.post("/api/sales/owner", express.json({ limit: "2kb" }), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!ownerPinOk(req)) return res.status(401).json({ ok: false, error: "Wrong PIN" });
    try { const s = await getStore(); res.json(salesSummary(s, passesFile, !!(req.body && req.body.includeDemo))); } catch (e) { res.status(500).json({ ok: false, error: String(e && e.message || e) }); }
  });
  app.post("/api/sales/owner/settings", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerPinOk(req)) return res.status(401).json({ ok: false, error: "Wrong PIN" });
    const s = await getStore();
    res.json({ ok: true, settings: s.setSalesSettings(req.body || {}) });
  });

  async function listWallets(req) {
    const ws = await walletStore();
    if (!ws) return null;
    const rows = walletRows(await ws.allRecords());
    const q = String((req.body && req.body.q) || "").trim().toLowerCase();
    const sort = (req.body && req.body.sort) === "chips" ? "chips" : "lastSeen";
    let out = q ? rows.filter((w) => w.name.toLowerCase().includes(q) || w.code.toLowerCase().includes(q)) : rows;
    out = out.slice().sort((a, b) => sort === "chips" ? b.chips - a.chips : b.lastSeen - a.lastSeen);
    return { rows, out, sort };
  }
  const pub = (w) => { const { _pid, ...rest } = w; return rest; };
  app.post("/api/wallets/owner/list", express.json({ limit: "2kb" }), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!ownerPinOk(req)) return res.status(401).json({ ok: false, error: "Wrong PIN" });
    const L = await listWallets(req);
    if (!L) return res.status(503).json({ ok: false, error: "wallet store not ready" });
    res.json({ ok: true, total: L.rows.length, matched: L.out.length, sort: L.sort, ageing: ageing(L.rows), wallets: L.out.slice(0, 500).map(pub) });
  });
  app.post("/api/wallets/owner/export.csv", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerPinOk(req)) return res.status(401).json({ ok: false, error: "Wrong PIN" });
    const L = await listWallets(req);
    if (!L) return res.status(503).send("wallet store not ready");
    const fmt = (t) => new Date(t).toLocaleString("en-GB", { timeZone: "Europe/London" });
    const lines = ["Name,Code,Chips,Level,First seen,Last seen,Days idle,Signed in with password"];
    for (const w of L.out) lines.push([w.name, w.code, w.chips, w.level, fmt(w.firstSeen), fmt(w.lastSeen), w.daysIdle, w.signedIn ? "yes" : "no"].map(csvCell).join(","));
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="arcades-wallets-' + ukDay() + '.csv"');
    res.setHeader("Cache-Control", "no-store");
    res.send(lines.join("\r\n") + "\r\n");
  });

  // Tidy old guests: never signed in with a password, idle longer than N days. Dry run first, then confirm.
  function tidyCandidates(rows, days) { return rows.filter((w) => !w.signedIn && w.daysIdle >= days); }
  app.post("/api/wallets/owner/tidy", express.json({ limit: "2kb" }), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!ownerPinOk(req)) return res.status(401).json({ ok: false, error: "Wrong PIN" });
    const days = Math.max(7, Math.min(3650, Math.round(Number(req.body && req.body.days) || 90)));
    const L = await listWallets(req);
    if (!L) return res.status(503).json({ ok: false, error: "wallet store not ready" });
    const cand = tidyCandidates(L.rows, days);
    if (!(req.body && req.body.confirm === true)) {
      return res.json({ ok: true, dryRun: true, days, count: cand.length, sample: cand.slice(0, 8).map((w) => ({ name: w.name, code: w.code, daysIdle: w.daysIdle })) });
    }
    const ws = await walletStore();
    if (!ws || typeof ws.deleteRecords !== "function") return res.status(500).json({ ok: false, error: "delete not available" });
    const deleted = await ws.deleteRecords(cand.map((w) => w._pid));
    res.json({ ok: true, dryRun: false, days, deleted });
  });
}
