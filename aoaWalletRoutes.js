// AOA PERMANENT WALLET ROUTES (OLL-571, 31 Dec 2026, JS47). Isolated layer mounted BEFORE the old in-memory
// wallet routes in server.js, so these take over /api/aoa-wallet/:pid and /api/aoa-table/:pid and keep the same replies.
// Adds: permanent storage (see aoaWalletStore.js), a short wallet code per player (NAME-1234) with a secret recovery key
// kept on the phone, code restore, and owner lookup behind the owner PIN.
// Free play-money chips only. No cash value, no cash-out.
import express from "express";
import crypto from "node:crypto";
import { createWalletStore, normaliseCode, hashKey } from "./aoaWalletStore.js";

const AOA_TABLE_STALE_MS = 1000 * 60 * 3;
const AOA_TABLE_START = 5000;
const MAX_DEVICES = 12;
const RESTORE_WINDOW_MS = 10 * 60 * 1000;
const RESTORE_MAX_FAILS = 8;

export function mountWalletRoutes(app, options = {}) {
  const ready = createWalletStore(options);
  const sub = express(); // routes live here; the store is awaited before each wallet request reaches them
  let store = null;
  ready.then((s) => { store = s; }, (e) => { console.error("wallet store failed", e); });
  app.use((req, res, next) => { if (store || !/^\/api\/aoa-(wallet|table)/.test(req.path)) return next(); ready.then(() => next(), () => next()); });
  mountInto(sub, () => store, options);
  app.use(sub);
}
function mountInto(app, getStore, options) {
  const store = new Proxy({}, { get: (_, k) => { const v = getStore()[k]; return typeof v === "function" ? v.bind(getStore()) : v; } });
  const getOwnerPin = options.getOwnerPin || (() => (process.env.HUB_OWNER_PIN || process.env.ADMIN_PASSWORD || "4444").trim());

  function cors(req, res) {
    const o = String(req.headers.origin || "");
    if (/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) {
      res.setHeader("Access-Control-Allow-Origin", o);
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-AOA-Key, X-AOA-Owner");
    res.setHeader("Cache-Control", "no-store");
  }
  const pidOf = (req) => String(req.params.pid || "");
  const keyOf = (req) => { const k = String(req.get("x-aoa-key") || "").toLowerCase(); return store.KEY_RE.test(k) ? k : ""; };

  // Same merge rules as the original relay: entries merge by id, repeats never duplicate.
  function merge(dst, src) {
    dst.e = dst.e || {}; dst.li = dst.li || {}; dst.fr = dst.fr || {};
    if (src && typeof src.fx === "number" && src.fx > (dst.fx || 0)) dst.fx = src.fx;
    if (src && typeof src.m === "string" && !dst.m) dst.m = src.m.slice(0, 20);
    if (src && typeof src.n === "string" && src.n) dst.n = src.n.slice(0, 16);
    if (src && src.pass && typeof src.pass === "object") { const rk = { free: 0, bronze: 1, silver: 2, gold: 3 }; if (!dst.pass || (rk[src.pass.level] || 0) > (rk[dst.pass.level] || 0)) dst.pass = src.pass; }
    if (src && src.e && typeof src.e === "object") for (const k of Object.keys(src.e).slice(0, 5000)) {
      const v = src.e[k];
      if (!dst.e[k] && v && typeof v.d === "number" && isFinite(v.d) && typeof v.f === "string") dst.e[k] = { f: v.f.slice(0, 40), d: v.d };
    }
    if (src && src.li && typeof src.li === "object") for (const k of Object.keys(src.li).slice(0, 2000)) {
      const v = src.li[k];
      if (!v || typeof v !== "object") continue;
      const cur = dst.li[k];
      if (!cur) dst.li[k] = { l: String(v.l || "").slice(0, 40), v: v.v, gone: !!v.gone };
      else {
        if (v.gone) cur.gone = true;
        if (v.v && cur.v && v.v.status && cur.v.status === "sent" && v.v.status !== "sent") cur.v = v.v;
      }
    }
    if (src && src.fr && typeof src.fr === "object") for (const k of Object.keys(src.fr).slice(0, 50)) {
      const n = Math.max(0, Math.round(Number(src.fr[k]) || 0));
      if (!(dst.fr[k] >= n)) dst.fr[k] = n;
    }
    return dst;
  }
  function chipsOf(led) {
    let t = AOA_TABLE_START;
    for (const k of Object.keys((led && led.e) || {})) { const v = led.e[k]; if (v && v.f === "chips") t += Number(v.d) || 0; }
    return Math.max(0, Math.round(t));
  }
  function heldTotal(hit) {
    let t = 0; const tb = hit.tables || {};
    for (const sid of Object.keys(tb)) if (tb[sid].open) t += tb[sid].held || 0;
    return t;
  }
  // A wallet that already has recovery keys only talks to a phone holding one of them.
  function keyOk(rec, key) {
    if (!rec.keys || !rec.keys.length) return true; // legacy wallet not yet claimed by the new client
    if (!key) return false;
    const h = hashKey(key);
    return rec.keys.some((k) => store.safeEq(k, h));
  }
  function view(rec, extra = {}) {
    return Object.assign({ ok: true, ledger: rec.ledger, held: heldTotal(rec), version: rec.version || 0, code: rec.code || null }, extra);
  }
  const denied = (res) => res.status(403).json({ ok: false, error: "key" });

  // ---------- legacy-compatible relay, now permanent and key-checked ----------
  app.options("/api/aoa-wallet/:pid", (req, res) => { cors(req, res); res.status(204).end(); });
  app.get("/api/aoa-wallet/:pid", async (req, res) => {
    cors(req, res);
    const pid = pidOf(req);
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    try {
      const { rec, missing } = await store.withRecord(pid, () => ({ skip: true }), false);
      if (missing) return res.json({ ok: true, ledger: null, held: 0 });
      if (!keyOk(rec, keyOf(req))) return denied(res);
      res.json(view(rec));
    } catch (e) { res.status(500).json({ ok: false }); }
  });
  app.post("/api/aoa-wallet/:pid", express.json({ limit: "256kb" }), async (req, res) => {
    cors(req, res);
    const pid = pidOf(req);
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    const body = req.body && typeof req.body === "object" ? req.body : {};
    if (body.p !== pid) return res.status(400).json({ ok: false });
    try {
      const key = keyOf(req);
      const r = await store.withRecord(pid, (rec) => {
        if (!keyOk(rec, key)) return { skip: true, deny: true };
        merge(rec.ledger, body);
      });
      if (r.out && r.out.deny) return denied(res);
      res.json(view(r.rec));
    } catch (e) { res.status(500).json({ ok: false }); }
  });

  // ---------- table wallet (Pontoon / Poker / Roulette), same behaviour, permanent ----------
  function tableEntry(hit, d, tag) {
    if (!d) return;
    hit.ledger.e = hit.ledger.e || {};
    hit.seq = (hit.seq || 0) + 1;
    hit.ledger.e["tbl-" + tag + "-" + Date.now().toString(36) + "-" + hit.seq] = { f: "chips", d };
  }
  function sweepStale(hit) {
    const now = Date.now(); const tb = hit.tables || {};
    for (const sid of Object.keys(tb)) {
      const s = tb[sid];
      if (s.open && now - s.at > AOA_TABLE_STALE_MS) { tableEntry(hit, s.held, "back"); s.open = false; s.held = 0; s.gen++; }
    }
  }
  function tableView(hit, sid) {
    const s = (hit.tables || {})[sid];
    const ledger = chipsOf(hit.ledger), held = heldTotal(hit);
    return { ok: true, ledger: hit.ledger, held, available: ledger, combined: ledger + held, version: hit.version || 0, seat: s ? { open: !!s.open, held: s.held || 0, gen: s.gen || 0 } : null };
  }
  app.options("/api/aoa-table/:pid", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-table/:pid", express.json({ limit: "16kb" }), async (req, res) => {
    cors(req, res);
    const pid = pidOf(req);
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const sid = String(b.sid || "");
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(sid)) return res.status(400).json({ ok: false });
    try {
      const r = await store.withRecord(pid, (hit) => {
        hit.ledger.e = hit.ledger.e || {};
        hit.tables = hit.tables || {};
        sweepStale(hit);
        const op = String(b.op || "");
        let s = hit.tables[sid];
        const stack = Math.max(0, Math.round(Number(b.stack) || 0));
        if (op === "open") {
          if (s && s.open) { s.gen = (s.gen || 0) + 1; s.at = Date.now(); }
          else {
            const avail = chipsOf(hit.ledger);
            s = hit.tables[sid] = { open: true, held: avail, gen: ((s && s.gen) || 0) + 1, at: Date.now(), game: String(b.game || "").slice(0, 16) };
            tableEntry(hit, -avail, "out");
          }
        } else if (s && s.open && (b.gen === undefined || Number(b.gen) === s.gen)) {
          if (op === "sync") { s.held = stack; s.at = Date.now(); }
          else if (op === "beat") { s.at = Date.now(); }
          else if (op === "topup") {
            const avail = chipsOf(hit.ledger);
            if (avail > 0) { tableEntry(hit, -avail, "out"); s.held += avail; }
            s.at = Date.now();
          } else if (op === "close") {
            if (typeof b.stack === "number") s.held = stack;
            tableEntry(hit, s.held, "back");
            s.open = false; s.held = 0; s.gen++; s.at = Date.now();
          }
        }
        return { sid };
      });
      res.json(tableView(r.rec, sid));
    } catch (e) { res.status(500).json({ ok: false }); }
  });

  // ---------- wallet code: claim (create or link) ----------
  // Body: { pid, name, key?, ledger? }. The phone proves itself with its pid (an unguessable 22-char secret made on the
  // phone) plus its recovery key once one exists. First claim of a wallet gets a code and a new recovery key.
  app.options("/api/aoa-wallet-code/claim", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-wallet-code/claim", express.json({ limit: "256kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const pid = String(b.pid || "");
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    const name = String(b.name || "").replace(/[<>"'&]/g, "").trim().slice(0, 16);
    let key = String(b.key || "").toLowerCase(); if (!store.KEY_RE.test(key)) key = "";
    try {
      let issued = "";
      const r = await store.withRecord(pid, async (rec) => {
        if (rec.keys.length && (!key || !keyOk(rec, key))) {
          // Phone knows the pid but not the key (e.g. old copy). Do not hand out a key for a guessable reason.
          if (key) return { skip: true, deny: true };
          return { skip: true, nokey: true };
        }
        if (b.ledger && typeof b.ledger === "object") merge(rec.ledger, b.ledger);
        if (name && !rec.name) rec.name = name;
        if (!rec.code) rec.code = await store.freshCode(name || rec.name);
        if (!rec.keys.length) {
          issued = key || store.newKey();
          rec.keys = [hashKey(issued)];
        } else if (key && !issued) issued = "";
      });
      if (r.out && r.out.deny) return denied(res);
      if (r.out && r.out.nokey) return res.json(view(r.rec, { needKey: true, key: null }));
      res.json(view(r.rec, { key: issued || key || null, name: r.rec.name || "" }));
    } catch (e) { res.status(500).json({ ok: false }); }
  });

  // ---------- wallet code: restore on another phone / fresh browser ----------
  // Needs the wallet code AND the recovery key. A guessed code alone never gets the wallet or its chips.
  const fails = new Map();
  function tooMany(id) {
    const f = fails.get(id);
    if (!f) return false;
    if (Date.now() - f.t > RESTORE_WINDOW_MS) { fails.delete(id); return false; }
    return f.n >= RESTORE_MAX_FAILS;
  }
  function noteFail(id) { const f = fails.get(id) || { n: 0, t: Date.now() }; f.n++; fails.set(id, f); }
  app.options("/api/aoa-wallet-code/restore", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-wallet-code/restore", express.json({ limit: "4kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const code = normaliseCode(b.code);
    const key = String(b.key || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    if (tooMany("ip:" + ip) || (code && tooMany("code:" + code))) return res.status(429).json({ ok: false, error: "later" });
    if (!code || !store.KEY_RE.test(key)) { noteFail("ip:" + ip); if (code) noteFail("code:" + code); return res.status(403).json({ ok: false, error: "nomatch" }); }
    try {
      const found = await store.findByCode(code);
      if (!found || !found.keys.length || !keyOk(found, key)) { noteFail("ip:" + ip); noteFail("code:" + code); return res.status(403).json({ ok: false, error: "nomatch" }); }
      const r = await store.withRecord(found.pid, () => ({ skip: true }), false);
      res.json(view(r.rec, { pid: r.rec.pid, name: r.rec.name || "" }));
    } catch (e) { res.status(500).json({ ok: false }); }
  });

  // ---------- owner (PIN) ----------
  function ownerOk(req) {
    const pin = String(req.get("x-aoa-owner") || (req.body && req.body.pin) || req.query.pin || "");
    const want = getOwnerPin();
    if (!pin || !want) return false;
    const a = crypto.createHash("sha256").update(pin.trim()).digest(), c = crypto.createHash("sha256").update(want).digest();
    return crypto.timingSafeEqual(a, c);
  }
  function ownerView(rec) {
    return { code: rec.code, name: rec.name || (rec.ledger && rec.ledger.n) || "", chips: chipsOf(rec.ledger) + heldTotal(rec), held: heldTotal(rec), version: rec.version || 0, devices: (rec.keys || []).length, updated: rec.at, pidTail: String(rec.pid).slice(-4) };
  }
  app.post("/api/aoa-wallet-owner/status", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerOk(req)) return res.status(403).json({ ok: false });
    try { res.set("Cache-Control", "no-store").json(Object.assign({ ok: true }, await store.status())); } catch (e) { res.status(500).json({ ok: false }); }
  });
  app.post("/api/aoa-wallet-owner/lookup", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerOk(req)) return res.status(403).json({ ok: false });
    const code = normaliseCode(req.body && req.body.code);
    if (!code) return res.status(400).json({ ok: false, error: "code" });
    const rec = await store.findByCode(code);
    if (!rec) return res.status(404).json({ ok: false, error: "notfound" });
    res.set("Cache-Control", "no-store").json({ ok: true, wallet: ownerView(rec) });
  });
  // Owner restore: makes a NEW recovery key for this wallet and returns it once, so the owner can give it to the player.
  // Old keys keep working (the player's other phones stay linked).
  app.post("/api/aoa-wallet-owner/restore", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerOk(req)) return res.status(403).json({ ok: false });
    const code = normaliseCode(req.body && req.body.code);
    if (!code) return res.status(400).json({ ok: false, error: "code" });
    const found = await store.findByCode(code);
    if (!found) return res.status(404).json({ ok: false, error: "notfound" });
    const key = store.newKey();
    const r = await store.withRecord(found.pid, (rec) => {
      rec.keys = rec.keys || [];
      rec.keys.push(hashKey(key));
      if (rec.keys.length > MAX_DEVICES) rec.keys.splice(0, rec.keys.length - MAX_DEVICES);
    });
    res.set("Cache-Control", "no-store").json({ ok: true, wallet: ownerView(r.rec), key });
  });

}
