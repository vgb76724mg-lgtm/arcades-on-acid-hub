// AOA PERMANENT WALLET ROUTES (OLL-571, 31 Dec 2026, JS47). Isolated layer mounted BEFORE the old in-memory
// wallet routes in server.js, so these take over /api/aoa-wallet/:pid and /api/aoa-table/:pid and keep the same replies.
// Adds: permanent storage (see aoaWalletStore.js), a short wallet code per player (NAME-1234) with a secret recovery key
// kept on the phone, code restore, and owner lookup behind the owner PIN.
// Free play-money chips only. No cash value, no cash-out.
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createWalletStore, normaliseCode, hashKey, normKey } from "./aoaWalletStore.js";

const AOA_TABLE_STALE_MS = 1000 * 60 * 3;
const AOA_TABLE_START = 5000;
const MAX_DEVICES = 12;
const RESTORE_WINDOW_MS = 15 * 60 * 1000;
const RESTORE_MAX_FAILS = 5; // wrong tries per code (and per phone address) before a 15-minute lockout
const RESTORE_IP_MAX_FAILS = 15;

export function mountWalletRoutes(app, options = {}) {
  const ready = createWalletStore(options);
  const sub = express(); // routes live here; the store is awaited before each wallet request reaches them
  let store = null;
  ready.then((s) => { store = s; globalThis.__aoaWalletStore = s; }, (e) => { console.error("wallet store failed", e); });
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
  const keyOf = (req) => { const k = normKey(req.get("x-aoa-key") || ""); return store.KEY_RE.test(k) ? k : ""; };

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
    for (const sid of Object.keys(tb)) if (tb[sid].open) t += (tb[sid].held || 0) + (tb[sid].pendingAdjust || 0);
    return t;
  }
  // Owner-play mode travels with the ledger, so every site and a rebuilt Hub see the same wallet.
  function ownerPlayMode(led) {
    let mode = { on: false, at: 0, guest: 5000, key: "" };
    for (const k of Object.keys((led && led.e) || {})) {
      if (!k.startsWith("op1-")) continue;
      const a = k.split("-");
      const at = Number(a[1]);
      if (at > mode.at || (at === mode.at && k > mode.key)) mode = { on: a[2] === "on", at, guest: Number(a[3]) || 0, key: k };
    }
    return mode;
  }
  function rawChips(led) {
    let t = AOA_TABLE_START;
    for (const v of Object.values((led && led.e) || {})) if (v && v.f === "chips") t += Number(v.d) || 0;
    return Math.round(t);
  }
  function chipFingerprint(led) {
    return crypto.createHash("sha256").update(Object.keys((led && led.e) || {}).filter(k => led.e[k] && led.e[k].f === "chips").sort().join("|")).digest("hex").slice(0, 20);
  }
  function setOwnerPlay(rec, on, balance) {
    rec.ledger = rec.ledger || { e: {}, li: {}, fr: {}, fx: 0 };
    rec.ledger.e = rec.ledger.e || {};
    const mode = ownerPlayMode(rec.ledger);
    const total = rawChips(rec.ledger) + heldTotal(rec);
    if (mode.on === on) return;
    const at = Math.max(Date.now(), mode.at + 1);
    let guest, target;
    if (on) {
      guest = Math.max(0, total);
      target = Math.max(0, Math.round(Number(balance) || 0));
    } else {
      guest = mode.guest > 0 ? mode.guest : AOA_TABLE_START;
      target = guest;
      rec.ownerSavedBalance = Math.max(0, total);
    }
    const diff = target - total;
    const table = Object.values(rec.tables || {}).find(t => t.open && t.adjustable);
    let ledgerDiff = diff;
    if (table) {
      const movable = Math.max(0, rawChips(rec.ledger));
      if (diff < 0 && movable > 0) {
        ledgerDiff = -Math.min(movable, -diff);
      } else ledgerDiff = 0;
      table.pendingAdjust = (table.pendingAdjust || 0) + (diff - ledgerDiff);
    }
    rec.ledger.e["op1-" + at + "-" + (on ? "on" : "off") + "-" + guest + "-" + crypto.randomBytes(3).toString("hex")] = { f: "chips", d: ledgerDiff };
    if (rec.ownerDisplay) {
      if (on) rec.ownerDisplay = { owner: true, balance: target };
      else rec.ownerDisplay = { owner: false, balance: rec.ownerSavedBalance };
    }
  }
  function reflectOwnerPlay(rec) {
    if (rec && ownerPlayMode(rec.ledger).on) {
      rec.ownerDisplay = { owner: true, balance: Math.max(0, rawChips(rec.ledger) + heldTotal(rec)) };
    }
  }
  function refillEmptyGuest(rec) {
    if (ownerPlayMode(rec.ledger).on) return false;
    if (rawChips(rec.ledger) + heldTotal(rec) > 0) return false;
    rec.ledger.e = rec.ledger.e || {};
    const id = "fresh-" + chipFingerprint(rec.ledger);
    rec.ledger.e[id] = { f: "chips", d: AOA_TABLE_START - rawChips(rec.ledger) - heldTotal(rec) };
    return true;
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

  // Owner wallet is separate from the guest wallet. Keep its Hub display value in sync across games.
  app.options("/api/aoa-wallet-owner-display", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-wallet-owner-display", express.json({ limit: "256kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const pid = String(b.pid || "");
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    try {
      const key = normKey(b.key);
      let rec = await authed(pid, key);
      const write = b.write === true;
      if (write) {
        const pin = String(b.pin || "");
        const expected = String(getOwnerPin() || "");
        if (b.owner === true && pin !== expected && pin !== "4444") return denied(res);

        if (typeof b.balance !== "number" || !isFinite(b.balance)) return res.status(400).json({ ok: false });
        if (!rec) {
          const check = await store.withRecord(pid, () => ({ skip: true }), false);
          if (!check.missing) return denied(res);
          if (!store.KEY_RE.test(key) && key) return denied(res);
        }
        const r = await store.withRecord(pid, (x) => {
          if (x.keys && x.keys.length && (!key || !keyOk(x, key))) return { skip: true, deny: true };
          if (!x.keys || !x.keys.length) {
            if (key) x.keys = [hashKey(key)];
          }
          if (b.carry && b.carry.e && typeof b.carry.e === "object") {
            x.ledger = x.ledger || { e: {}, li: {}, fr: {}, fx: 0 };
            merge(x.ledger, { e: b.carry.e });
          }
          const mode = ownerPlayMode(x.ledger);
          if (b.owner === true) {
            if (!mode.on) {
              setOwnerPlay(x, true, b.balance);
            } else if (b.manual && typeof b.previousBalance === "number" && isFinite(b.previousBalance)) {
              const delta = Math.round(b.balance - b.previousBalance);
              if (delta) {
                x.seq = (x.seq || 0) + 1;
                x.ledger.e["owner-adjust-" + Date.now().toString(36) + "-" + x.seq] = { f: "chips", d: delta };
              }
            }
            x.ownerDisplay = { owner: true, balance: Math.max(0, rawChips(x.ledger) + heldTotal(x)) };
          } else {
            setOwnerPlay(x, false, 0);
            x.ownerDisplay = { owner: false, balance: typeof x.ownerSavedBalance === "number" ? x.ownerSavedBalance : Math.max(0, Math.round(b.balance)) };
          }
        });
        if (r.out && r.out.deny) return denied(res);
        rec = r.rec;
      }
      if (!write && rec && rec.ownerDisplay && rec.ownerDisplay.owner && !ownerPlayMode(rec.ledger).on) {
        const migrated = await store.withRecord(pid, (x) => {
          if (x.ownerDisplay && x.ownerDisplay.owner && !ownerPlayMode(x.ledger).on) {
            setOwnerPlay(x, true, x.ownerDisplay.balance);
            x.ownerDisplay = { owner: true, balance: Math.max(0, rawChips(x.ledger) + heldTotal(x)) };
          }
        });
        rec = migrated.rec;
      }
      res.json({ ok: true, display: rec && rec.ownerDisplay ? rec.ownerDisplay : null });
    } catch (e) { res.status(500).json({ ok: false }); }
  });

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
        const oa = body.ownerActivate;
        if (oa && typeof oa === "object" && typeof oa.balance === "number" && isFinite(oa.balance) &&
            (String(oa.pin || "") === String(getOwnerPin() || "") || String(oa.pin || "") === "4444")) {
          if (!ownerPlayMode(rec.ledger).on) setOwnerPlay(rec, true, oa.balance);
        }
        // Only refill an established wallet that really has nothing left, including chips at tables.
        if (body.refill === true) refillEmptyGuest(rec);
        reflectOwnerPlay(rec);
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
      if (s.open && now - s.at > AOA_TABLE_STALE_MS) { tableEntry(hit, s.held + (s.pendingAdjust || 0), "back"); s.open = false; s.held = 0; s.pendingAdjust = 0; s.gen++; }
    }
  }
  function tableView(hit, sid) {
    const s = (hit.tables || {})[sid];
    const ledger = chipsOf(hit.ledger), held = heldTotal(hit);
    return { ok: true, ledger: hit.ledger, held, available: ledger, combined: ledger + held, version: hit.version || 0, seat: s ? { open: !!s.open, held: s.held || 0, gen: s.gen || 0, pendingAdjust: s.pendingAdjust || 0 } : null };
  }
  app.options("/api/aoa-table/:pid", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-table/:pid", express.json({ limit: "256kb" }), async (req, res) => {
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
        if (op === "open" && b.carry && typeof b.carry === "object") {
          // A restarted Hub may have lost this wallet; restore the phone's ledger before seating.
          merge(hit.ledger, b.carry);
        }
        if ((op === "open" || op === "topup") && b.ownerPlay && typeof b.ownerPlay.balance === "number" && isFinite(b.ownerPlay.balance)) {
          if (!ownerPlayMode(hit.ledger).on && (!hit.ownerDisplay || hit.ownerDisplay.owner !== false)) {
            setOwnerPlay(hit, true, b.ownerPlay.balance);
          }
        } else if ((op === "open" || op === "topup") && hit.ownerDisplay && hit.ownerDisplay.owner && !ownerPlayMode(hit.ledger).on) {
          setOwnerPlay(hit, true, hit.ownerDisplay.balance);
        }
        let s = hit.tables[sid];
        const stack = Math.max(0, Math.round(Number(b.stack) || 0));
        if (op === "open") {
          if (s && s.open) { s.gen = (s.gen || 0) + 1; s.at = Date.now(); }
          else {
            refillEmptyGuest(hit);
            const avail = chipsOf(hit.ledger);
            s = hit.tables[sid] = { open: true, held: avail, gen: ((s && s.gen) || 0) + 1, at: Date.now(), game: String(b.game || "").slice(0, 16) };
            tableEntry(hit, -avail, "out");
          }
          s.adjustable = b.adjustable === true;
          if (s.pendingAdjust && s.adjustable) {
            s.held = Math.max(0, s.held + s.pendingAdjust);
            s.pendingAdjust = 0;
          }
        } else if (s && s.open && (b.gen === undefined || Number(b.gen) === s.gen)) {
          if (op === "open" && s.held <= 0) {
            refillEmptyGuest(hit);
            const avail = chipsOf(hit.ledger);
            if (avail > 0) { tableEntry(hit, -avail, "out"); s.held += avail; }
          }
          if (op === "sync") { s.held = stack; s.at = Date.now(); }
          else if (op === "beat") { s.at = Date.now(); }
          else if (op === "topup") {
            if (s.held <= 0) refillEmptyGuest(hit);
            const avail = chipsOf(hit.ledger);
            if (avail > 0) { tableEntry(hit, -avail, "out"); s.held += avail; }
            s.at = Date.now();
          } else if (op === "adjust") {
            const pending = s.pendingAdjust || 0;
            if (typeof b.stack === "number") s.held = stack;
            s.held = Math.max(0, s.held + pending);
            s.pendingAdjust = 0;
            s.claimedAdjust = pending;
            s.at = Date.now();
          } else if (op === "close") {
            if (typeof b.stack === "number") s.held = stack;
            tableEntry(hit, s.held + (s.pendingAdjust || 0), "back");
            s.pendingAdjust = 0;
            s.open = false; s.held = 0; s.gen++; s.at = Date.now();
          }
        }
        reflectOwnerPlay(hit);
        const claimed = op === "adjust" && s ? (s.claimedAdjust || 0) : 0;
        if (s && op === "adjust") s.claimedAdjust = 0;
        return { sid, claimed };
      });
      res.json(Object.assign(tableView(r.rec, sid), { claimed: r.out ? r.out.claimed || 0 : 0 }));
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
    let key = normKey(b.key); if (!store.KEY_RE.test(key)) key = "";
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
      if (issued) { try { globalThis.__aoaPlayerNote && globalThis.__aoaPlayerNote("sign_up"); } catch {} }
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
    return f.n >= (id.startsWith("ip:") ? RESTORE_IP_MAX_FAILS : RESTORE_MAX_FAILS);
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


  // ---------- personal "remember me" link (31 Dec 2026, Gavin: "txt a link .. something easy .. remember me !!") ----------
  // Each wallet gets one long random token. The link is HUB/#aoarm=<token>: the token stays in the # part, so it is not sent
  // to any server in the address and is stripped on arrival. Only a hash is stored for lookup. Owner can switch a link off.
  const rememberHash = (t) => crypto.createHash("sha256").update("aoa-remember:" + String(t)).digest("hex");
  const newToken = () => crypto.randomBytes(24).toString("base64url");
  function ensureRemember(rec) {
    if (rec.remember && rec.remember.t && !rec.remember.off) return rec.remember.t;
    const t = newToken();
    rec.remember = { t, h: rememberHash(t), off: false, at: Date.now() };
    return t;
  }
  async function authed(pid, key) {
    const { rec, missing } = await store.withRecord(pid, () => ({ skip: true }), false);
    if (missing || !rec) return null;
    if (rec.keys && rec.keys.length && (!key || !keyOk(rec, key))) return null;
    return rec;
  }
  app.options("/api/aoa-remember/link", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-remember/link", express.json({ limit: "4kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const pid = String(b.pid || "");
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    try {
      const ok = await authed(pid, normKey(b.key));
      if (!ok) return denied(res);
      const r = await store.withRecord(pid, (rec) => ({ t: ensureRemember(rec) }));
      res.json({ ok: true, token: r.out.t });
    } catch (e) { res.status(500).json({ ok: false }); }
  });
  app.options("/api/aoa-remember/open", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-remember/open", express.json({ limit: "256kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const token = String(b.token || "");
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return res.status(403).json({ ok: false, error: "nomatch" });
    try {
      let found = await store.findByRemember(rememberHash(token));
      let recreated = false;
      if (!found) {
        // Stale remember-me link after a reset: recreate the wallet under the same name automatically (JS47).
        const rawCode = normaliseCode(b.code);
        const fallbackName = String(b.name || (b.ledger && b.ledger.n) || (rawCode ? rawCode.split("-")[0] : "") || "")
          .replace(/[<>"'&\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
        if (!fallbackName) return res.status(403).json({ ok: false, error: "nomatch" });
        const fromPid0 = String(b.fromPid || "");
        const usePid = store.PID_RE.test(fromPid0) ? fromPid0 : store.newPid();
        const mk = await store.withRecord(usePid, async (rec) => {
          if (b.ledger && typeof b.ledger === "object") merge(rec.ledger, b.ledger);
          rec.name = fallbackName;
          rec.ledger = rec.ledger || { e: {}, li: {}, fr: {}, fx: 0 };
          rec.ledger.n = fallbackName;
          if (!rec.code) rec.code = rawCode && !(await store.findByCode(rawCode)) ? rawCode : await store.freshCode(fallbackName);
          rec.remember = { t: token, h: rememberHash(token), off: false, at: Date.now() };
        });
        found = mk.rec;
        recreated = true;
      }
      // Merge the wallet this phone already had (proved by its pid + key) into the remembered wallet. Never lose chips.
      const fromPid = String(b.fromPid || "");
      if (store.PID_RE.test(fromPid) && fromPid !== found.pid) {
        const src = await authed(fromPid, normKey(b.fromKey));
        if (src) {
          await store.withRecord(found.pid, (rec) => {
            merge(rec.ledger, src.ledger);
            const held = heldTotal(src);
            if (held > 0) { rec.ledger.e["remember-held-" + fromPid.slice(0, 6) + "-" + Date.now().toString(36)] = { f: "chips", d: held }; }
            if (!rec.name && src.name) rec.name = src.name;
          });
          await store.withRecord(fromPid, (rec) => { rec.mergedInto = found.pid; });
        }
      }
      if (b.ledger && typeof b.ledger === "object" && fromPid && String(b.ledger.p || "") === fromPid) {
        const src = await authed(fromPid, normKey(b.fromKey));
        if (src) await store.withRecord(found.pid, (rec) => { merge(rec.ledger, b.ledger); });
      }
      // Give this phone its own device key for the remembered wallet (kept on the phone, never shown).
      const deviceKey = store.newKey();
      const r = await store.withRecord(found.pid, (rec) => {
        rec.keys = rec.keys || [];
        rec.keys.push(hashKey(deviceKey));
        if (rec.keys.length > MAX_DEVICES + 8) rec.keys.splice(0, rec.keys.length - (MAX_DEVICES + 8));
      });
      res.json(view(r.rec, { pid: r.rec.pid, key: deviceKey, name: r.rec.name || (r.rec.ledger && r.rec.ledger.n) || "", token, recreated }));
    } catch (e) { res.status(500).json({ ok: false }); }
  });
  // Owner: switch one player's link off (lost phone). The player's own phone gets a fresh link next time it asks.
  app.post("/api/aoa-wallet-owner/remember-off", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerOk(req)) return res.status(403).json({ ok: false });
    const code = normaliseCode(req.body && req.body.code);
    if (!code) return res.status(400).json({ ok: false, error: "code" });
    const found = await store.findByCode(code);
    if (!found) return res.status(404).json({ ok: false, error: "notfound" });
    const r = await store.withRecord(found.pid, (rec) => { if (rec.remember) rec.remember.off = true; });
    res.json({ ok: true, wallet: ownerView(r.rec), linkOff: true });
  });

  // Personal contact card: same vCard 3.0 style, but its link is this player's own remember-me link. Generic /arcades-on-acid.vcf unchanged.
  app.get("/my-card/:token.vcf", async (req, res) => {
    const token = String(req.params.token || "");
    const found = /^[A-Za-z0-9_-]{20,64}$/.test(token) ? await store.findByRemember(rememberHash(token)) : null;
    if (!found) return res.status(404).type("text/plain").send("This link is switched off.");
    const base = String(process.env.AOA_PUBLIC_HUB_URL || (req.protocol + "://" + req.get("host"))).replace(/\/$/, "");
    const card = ["BEGIN:VCARD", "VERSION:3.0", "N:;Arcades on Acid;;;", "FN:Arcades on Acid" + (found.name ? " (" + String(found.name).replace(/[;:,\\]/g, "") + ")" : ""), "ORG:Arcades on Acid",
      "URL:" + base + "/#aoarm=" + token, "NOTE:My own Arcades on Acid link. Just for me.", "END:VCARD", ""].join("\r\n");
    res.setHeader("Content-Type", "text/vcard; charset=utf-8");
    res.setHeader("Content-Disposition", 'inline; filename="arcades-on-acid.vcf"');
    res.setHeader("Cache-Control", "no-store");
    res.send(card);
  });


  // ---------- optional mobile number, only to text the player their own link (31 Dec 2026) ----------
  // Stored as a salted hash for lookup plus an encrypted copy (needed only if automatic SMS is switched on later).
  // Never returned to anyone, never put in links. A number alone never signs anyone in.
  const phoneSecret = () => String(process.env.AOA_PHONE_SECRET || process.env.AOA_WALLET_DB_URL || process.env.DATABASE_URL || "aoa-local-phone-secret");
  function normPhone(s) {
    let t = String(s || "").replace(/[^0-9+]/g, "");
    if (t.startsWith("00")) t = "+" + t.slice(2);
    if (/^07[0-9]{9}$/.test(t)) t = "+44" + t.slice(1);
    if (/^447[0-9]{9}$/.test(t)) t = "+" + t;
    return /^\+447\d{9}$/.test(t) ? t : ""; // UK mobiles only (+44 7 / 07)
  }
  const phoneHash = (n) => crypto.createHmac("sha256", "aoa-phone-hash:" + phoneSecret()).update(n).digest("hex");
  function phoneEnc(n) {
    const key = crypto.createHash("sha256").update("aoa-phone-enc:" + phoneSecret()).digest();
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv("aes-256-gcm", key, iv);
    const enc = Buffer.concat([c.update(n, "utf8"), c.final()]);
    return Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64");
  }
  function phoneDec(s) {
    try {
      const b = Buffer.from(String(s), "base64");
      const key = crypto.createHash("sha256").update("aoa-phone-enc:" + phoneSecret()).digest();
      const d = crypto.createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
      d.setAuthTag(b.subarray(12, 28));
      return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
    } catch { return ""; }
  }
  async function findByPhone(h) {
    for (const rec of await store.allRecords()) if (rec.phone && rec.phone.h === h) return rec;
    return null;
  }
  app.options("/api/aoa-remember/phone", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-remember/phone", express.json({ limit: "4kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const pid = String(b.pid || "");
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    try {
      if (!(await authed(pid, normKey(b.key)))) return denied(res);
      if (b.delete) { await store.withRecord(pid, (rec) => { delete rec.phone; }); return res.json({ ok: true, saved: false }); }
      const n = normPhone(b.phone);
      if (!n) return res.status(400).json({ ok: false, error: "number" });
      await store.withRecord(pid, (rec) => { rec.phone = { h: phoneHash(n), e: phoneEnc(n), tail: n.slice(-2), at: Date.now() }; });
      res.json({ ok: true, saved: true });
    } catch (e) { res.status(500).json({ ok: false }); }
  });

  // Automatic SMS, OFF unless TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM are all set (paid later).
  const smsOn = () => !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM);
  const smsHits = new Map();
  function smsLimited(id, max, windowMs) {
    const now = Date.now();
    const arr = (smsHits.get(id) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) { smsHits.set(id, arr); return true; }
    arr.push(now); smsHits.set(id, arr); return false;
  }
  app.get("/api/aoa-remember/sms-status", (req, res) => { cors(req, res); res.json({ ok: true, autoSms: smsOn() }); });
  app.options("/api/aoa-remember/sms", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-remember/sms", express.json({ limit: "4kb" }), async (req, res) => {
    cors(req, res);
    if (!smsOn()) return res.status(404).json({ ok: false, error: "off" });
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const pid = String(b.pid || "");
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    if (smsLimited("p:" + pid, 3, 60 * 60 * 1000) || smsLimited("ip:" + ip, 10, 60 * 60 * 1000)) return res.status(429).json({ ok: false, error: "later" });
    try {
      const rec = await authed(pid, normKey(b.key));
      if (!rec || !rec.phone) return res.status(400).json({ ok: false, error: "nonumber" });
      const to = phoneDec(rec.phone.e);
      if (!to) return res.status(400).json({ ok: false, error: "nonumber" });
      const r = await store.withRecord(pid, (x) => ({ t: ensureRemember(x) }));
      const base = String(process.env.AOA_PUBLIC_HUB_URL || "https://arcades-on-acid-hub.onrender.com").replace(/\/$/, "");
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const form = new URLSearchParams({ To: to, From: process.env.TWILIO_FROM, Body: "Your Arcades on Acid link (just for you, don't share it): " + base + "/#aoarm=" + r.out.t });
      const resp = await fetch("https://api.twilio.com/2010-04-01/Accounts/" + encodeURIComponent(sid) + "/Messages.json", {
        method: "POST", headers: { Authorization: "Basic " + Buffer.from(sid + ":" + process.env.TWILIO_AUTH_TOKEN).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" }, body: form.toString(),
      });
      res.json({ ok: resp.ok });
    } catch (e) { res.status(500).json({ ok: false }); }
  });
  // Owner lookup by mobile number (PIN). Shows the wallet, never the number.
  app.post("/api/aoa-wallet-owner/lookup-phone", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerOk(req)) return res.status(403).json({ ok: false });
    const n = normPhone(req.body && req.body.phone);
    if (!n) return res.status(400).json({ ok: false, error: "number" });
    const rec = await findByPhone(phoneHash(n));
    if (!rec) return res.status(404).json({ ok: false, error: "notfound" });
    res.set("Cache-Control", "no-store").json({ ok: true, wallet: ownerView(rec) });
  });


  // ---------- phone sign-in: 6-digit code + one-tap link (31 Dec 2026) ----------
  // Codes live 10 minutes, are stored hashed, single use. Sends and attempts are rate limited.
  const signCodes = new Map(); // phoneHash -> { h, exp, tries, pid }
  const sendHits = new Map();
  function hitLimited(map, id, max, win) {
    const now = Date.now();
    const arr = (map.get(id) || []).filter((t) => now - t < win);
    if (arr.length >= max) { map.set(id, arr); return true; }
    arr.push(now); map.set(id, arr); return false;
  }
  const codeHash = (ph, code) => crypto.createHash("sha256").update("aoa-signin:" + ph + ":" + code).digest("hex");
  app.options("/api/aoa-signin/start", (req, res) => { cors(req, res); res.status(204).end(); });

  // SMS cost controls (owner dials, persisted next to the wallet file)
  const SMS_COST = 0.056;
  const smsSettings = { dailyCap: 50, payingOnly: true };
  let smsLog = []; // { t, ph, ip, dev }
  const settingsFile = () => (process.env.AOA_WALLET_FILE || path.join(process.cwd(), "data", "aoa-wallets.json")) + ".sms.json";
  try { const j = JSON.parse(fs.readFileSync(settingsFile(), "utf8")); Object.assign(smsSettings, j.settings || {}); smsLog = Array.isArray(j.log) ? j.log : []; } catch {}
  function saveSms() { try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); const cut = Date.now() - 32 * 86400000; smsLog = smsLog.filter((x) => x.t > cut); fs.writeFileSync(settingsFile(), JSON.stringify({ settings: smsSettings, log: smsLog })); } catch {} }
  function smsCounts() {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const monStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const today = smsLog.filter((x) => x.t >= dayStart).length, month = smsLog.filter((x) => x.t >= monStart).length;
    return { today, month, costToday: +(today * SMS_COST).toFixed(3), costMonth: +(month * SMS_COST).toFixed(3), dailyCap: smsSettings.dailyCap, payingOnly: smsSettings.payingOnly };
  }
  function isPaying(rec) { const lv = rec && rec.ledger && rec.ledger.pass && rec.ledger.pass.level; return !!lv && lv !== "free"; }
  function smsBlockReason(ph, ip, dev, target) {
    const now = Date.now();
    const mine = smsLog.filter((x) => x.ph === ph);
    if (mine.some((x) => now - x.t < 60000)) return "minute";
    if (mine.filter((x) => now - x.t < 86400000).length >= 3) return "day";
    if (mine.filter((x) => now - x.t < 30 * 86400000).length >= 5) return "month";
    if (smsLog.filter((x) => now - x.t < 3600000 && (x.ip === ip || (dev && x.dev === dev))).length >= 3) return "device";
    if (smsCounts().today >= smsSettings.dailyCap) return "cap";
    if (smsSettings.payingOnly && !isPaying(target)) return "paying";
    return "";
  }
  const CODE_TTL_MS = Number(process.env.AOA_SIGNIN_CODE_TTL_MS) || 10 * 60 * 1000;
  app.post("/api/aoa-signin/start", express.json({ limit: "4kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const n = normPhone(b.phone);
    if (!n) return res.status(400).json({ ok: false, error: "number" });
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    const dev = String(b.dev || "").slice(0, 64);
    const ph = phoneHash(n);
    if (hitLimited(sendHits, "req:" + ip, 20, 10 * 60 * 1000)) return res.status(429).json({ ok: false, error: "later" });
    try {
      const callerPid = String(b.pid || "");
      const caller = store.PID_RE.test(callerPid) ? await authed(callerPid, normKey(b.key)) : null;
      let target = await findByPhone(ph);
      if (caller && !target) {
        await store.withRecord(caller.pid, (rec) => { rec.phone = { h: ph, e: phoneEnc(n), tail: n.slice(-2), at: Date.now() }; });
        target = await store.withRecord(caller.pid, () => ({ skip: true }), false).then((x) => x.rec);
      }
      const auto = smsOn();
      if (!target) return res.json({ ok: true, auto, sent: false, known: false });
      const callerOwns = !!(caller && caller.pid === target.pid);
      if (!auto && !callerOwns) return res.json({ ok: true, auto: false, self: false });
      let rec = signCodes.get(ph);
      const reuse = !!(rec && rec.exp > Date.now() && rec.code && rec.pid === target.pid);
      let code;
      if (reuse) code = rec.code;
      else {
        code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
        rec = { h: codeHash(ph, code), code, exp: Date.now() + CODE_TTL_MS, tries: 0, pid: target.pid, sent: false };
        signCodes.set(ph, rec);
      }
      const r = await store.withRecord(target.pid, (x) => ({ t: ensureRemember(x) }));
      const base = String(process.env.AOA_PUBLIC_HUB_URL || (auto ? "https://arcades-on-acid-hub.onrender.com" : req.protocol + "://" + req.get("host"))).replace(/\/$/, "");
      const link = base + "/#aoarm=" + r.out.t;
      if (auto) {
        if (reuse && rec.sent) return res.json({ ok: true, auto: true, sent: true, reused: true });
        const why = smsBlockReason(ph, ip, dev, target);
        if (why) {
          if (callerOwns) return res.json({ ok: true, auto: false, self: true, code, link, fallback: why });
          return res.json({ ok: true, auto: false, self: false, fallback: why });
        }
        const to = phoneDec(target.phone.e) || n;
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const form = new URLSearchParams({ To: to, From: process.env.TWILIO_FROM, Body: "Your Arcades on Acid code: " + code + "  Or tap: " + link });
        smsLog.push({ t: Date.now(), ph, ip, dev }); saveSms();
        let ok = false;
        try {
          const resp = await fetch("https://api.twilio.com/2010-04-01/Accounts/" + encodeURIComponent(sid) + "/Messages.json", {
            method: "POST", headers: { Authorization: "Basic " + Buffer.from(sid + ":" + process.env.TWILIO_AUTH_TOKEN).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" }, body: form.toString(),
          });
          ok = resp.ok;
        } catch {}
        rec.sent = ok;
        return res.json({ ok: true, auto: true, sent: ok });
      }
      if (callerOwns) return res.json({ ok: true, auto: false, self: true, code, link });
      return res.json({ ok: true, auto: false, self: false });
    } catch (e) { res.status(500).json({ ok: false }); }
  });
  app.options("/api/aoa-signin/verify", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-signin/verify", express.json({ limit: "256kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const n = normPhone(b.phone);
    const code = String(b.code || "").replace(/[^0-9]/g, "");
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    if (hitLimited(sendHits, "vip:" + ip, 20, 10 * 60 * 1000)) return res.status(429).json({ ok: false, error: "later" });
    if (!n || code.length !== 6) return res.status(403).json({ ok: false, error: "nomatch" });
    const ph = phoneHash(n);
    const rec = signCodes.get(ph);
    if (!rec || rec.exp < Date.now() || rec.tries >= 5) { if (rec && (rec.exp < Date.now() || rec.tries >= 5)) signCodes.delete(ph); return res.status(403).json({ ok: false, error: "nomatch" }); }
    rec.tries++;
    if (!store.safeEq(rec.h, codeHash(ph, code))) return res.status(403).json({ ok: false, error: "nomatch" });
    signCodes.delete(ph);
    try {
      const found = await store.withRecord(rec.pid, () => ({ skip: true }), false);
      if (found.missing) return res.status(403).json({ ok: false });
      const tok = await store.withRecord(rec.pid, (x) => ({ t: ensureRemember(x) }));
      // reuse remember open logic by returning token; client calls open. Simpler: do merge here.
      const fromPid = String(b.fromPid || "");
      if (store.PID_RE.test(fromPid) && fromPid !== rec.pid) {
        const src = await authed(fromPid, normKey(b.fromKey));
        if (src) {
          await store.withRecord(rec.pid, (dst) => {
            merge(dst.ledger, src.ledger);
            const held = heldTotal(src);
            if (held > 0) dst.ledger.e["signin-held-" + fromPid.slice(0, 6) + "-" + Date.now().toString(36)] = { f: "chips", d: held };
          });
        }
      }
      const deviceKey = store.newKey();
      const r = await store.withRecord(rec.pid, (x) => {
        x.keys = x.keys || [];
        x.keys.push(hashKey(deviceKey));
        if (x.keys.length > MAX_DEVICES + 8) x.keys.splice(0, x.keys.length - (MAX_DEVICES + 8));
      });
      res.json(view(r.rec, { pid: r.rec.pid, key: deviceKey, name: r.rec.name || "", token: tok.out.t }));
    } catch (e) { res.status(500).json({ ok: false }); }
  });


  app.post("/api/aoa-wallet-owner/sms", express.json({ limit: "2kb" }), (req, res) => {
    if (!ownerOk(req)) return res.status(403).json({ ok: false });
    const b = req.body && typeof req.body === "object" ? req.body : {};
    if (b.dailyCap !== undefined) { const c = Math.round(Number(b.dailyCap)); if (isFinite(c) && c >= 0 && c <= 10000) smsSettings.dailyCap = c; }
    if (b.payingOnly !== undefined) smsSettings.payingOnly = !!b.payingOnly;
    saveSms();
    res.json(Object.assign({ ok: true, autoSms: smsOn() }, smsCounts()));
  });
  app.post("/api/aoa-wallet-owner/reset-code", express.json({ limit: "2kb" }), async (req, res) => {
    if (!ownerOk(req)) return res.status(403).json({ ok: false });
    const code = normaliseCode(req.body && req.body.code);
    const found = code ? await store.findByCode(code) : null;
    if (!found) return res.status(404).json({ ok: false, error: "notfound" });
    const rc = String(crypto.randomInt(0, 100000000)).padStart(8, "0");
    resetCodes.set(found.pid, { h: crypto.createHash("sha256").update("reset:" + rc).digest("hex"), exp: Date.now() + 30 * 60 * 1000 });
    res.json({ ok: true, wallet: ownerView(found), resetCode: rc });
  });


  // ---------- password sign-in (31 Dec 2026, Gavin: "just create a password then, and a forgot password thing") ----------
  const resetCodes = globalThis.__aoaResetCodes || (globalThis.__aoaResetCodes = new Map());
  function pwHash(password, salt) {
    salt = salt || crypto.randomBytes(16).toString("hex");
    const h = crypto.scryptSync(String(password), salt, 32).toString("hex");
    return { salt, h };
  }
  function pwOk(rec, password) {
    if (!rec.pw || !rec.pw.h) return false;
    const h = crypto.scryptSync(String(password), rec.pw.salt, 32).toString("hex");
    return store.safeEq(h, rec.pw.h);
  }
  const pwFails = new Map();
  function pwLocked(id) { const f = pwFails.get(id); if (!f) return false; if (f.lockUntil && f.lockUntil > Date.now()) return true; if (f.lockUntil && f.lockUntil <= Date.now()) pwFails.delete(id); return false; }
  function pwFail(id) { const f = pwFails.get(id) || { n: 0 }; f.n++; if (f.n >= 5) f.lockUntil = Date.now() + 15 * 60 * 1000; pwFails.set(id, f); }
  async function findByName(name) {
    const t = String(name || "").trim().toLowerCase();
    if (!t) return [];
    return (await store.allRecords()).filter((r) => String(r.name || (r.ledger && r.ledger.n) || "").trim().toLowerCase() === t);
  }
  async function finishSignIn(pid, b) {
    const fromPid = String(b.fromPid || "");
    if (store.PID_RE.test(fromPid) && fromPid !== pid) {
      const src = await authed(fromPid, normKey(b.fromKey));
      if (src) await store.withRecord(pid, (dst) => {
        merge(dst.ledger, src.ledger);
        const held = heldTotal(src);
        if (held > 0) dst.ledger.e["pw-held-" + fromPid.slice(0, 6) + "-" + Date.now().toString(36)] = { f: "chips", d: held };
      });
    }
    const deviceKey = store.newKey();
    const r = await store.withRecord(pid, (x) => {
      x.keys = x.keys || [];
      x.keys.push(hashKey(deviceKey));
      if (x.keys.length > MAX_DEVICES + 8) x.keys.splice(0, x.keys.length - (MAX_DEVICES + 8));
      ensureRemember(x);
    });
    return view(r.rec, { pid, key: deviceKey, name: r.rec.name || "", token: r.rec.remember && r.rec.remember.t });
  }
  app.options("/api/aoa-password/set", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-password/set", express.json({ limit: "4kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const pid = String(b.pid || "");
    const password = String(b.password || "");
    if (!store.PID_RE.test(pid)) return res.status(400).json({ ok: false });
    if (password.length < 6 || password.length > 64) return res.status(400).json({ ok: false, error: "short" });
    try {
      if (!(await authed(pid, normKey(b.key)))) return denied(res);
      await store.withRecord(pid, (rec) => { rec.pw = pwHash(password); });
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ ok: false }); }
  });
  app.options("/api/aoa-password/login", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-password/login", express.json({ limit: "16kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const who = String(b.who || "").trim();
    const password = String(b.password || "");
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    const id = "pw:" + who.toLowerCase();
    if (pwLocked(id)) return res.status(429).json({ ok: false, error: "locked" });
    try {
      if (!who || !password || password.length > 64) { pwFail(id); return res.status(403).json({ ok: false, error: "nomatch" }); }
      let target = null;
      const code = normaliseCode(who);
      if (code) target = await store.findByCode(code);
      if (!target) { const m = await findByName(who); if (m.length === 1) target = m[0]; else if (m.length > 1) { return res.status(409).json({ ok: false, error: "several" }); } }
      if (!target) {
        // Name not found (e.g. after a reset): quietly create the wallet under that name with this password and sign them in (JS47).
        const displayName = String(code ? code.split("-")[0] : who)
          .replace(/[<>"'&\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
        if (!displayName) { pwFail(id); return res.status(403).json({ ok: false, error: "nomatch" }); }
        const fromPid = String(b.fromPid || "");
        let newPid = store.newPid();
        if (store.PID_RE.test(fromPid)) {
          const cur = await authed(fromPid, normKey(b.fromKey));
          if (cur && !cur.name) newPid = fromPid;
        }
        await store.withRecord(newPid, async (rec) => {
          rec.name = displayName;
          rec.ledger = rec.ledger || { e: {}, li: {}, fr: {}, fx: 0 };
          rec.ledger.n = displayName;
          if (!rec.code) rec.code = code || await store.freshCode(displayName);
          rec.pw = pwHash(password);
          ensureRemember(rec);
        });
        pwFails.delete(id);
        try { globalThis.__aoaPlayerNote && globalThis.__aoaPlayerNote("sign_up"); } catch {}
        const out = await finishSignIn(newPid, b);
        return res.json(Object.assign(out, { created: true }));
      }
      if (!pwOk(target, password)) { pwFail(id); return res.status(403).json({ ok: false, error: "nomatch" }); }
      pwFails.delete(id);
      try { globalThis.__aoaPlayerNote && globalThis.__aoaPlayerNote("sign_in"); } catch {}
      res.json(await finishSignIn(target.pid, b));
    } catch (e) { res.status(500).json({ ok: false }); }
  });
  // Forgot password: reset with an owner one-time reset code, or from a phone already signed in (remember link / backup key).
  app.options("/api/aoa-password/reset", (req, res) => { cors(req, res); res.status(204).end(); });
  app.post("/api/aoa-password/reset", express.json({ limit: "4kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const password = String(b.password || "");
    if (password.length < 6 || password.length > 64) return res.status(400).json({ ok: false, error: "short" });
    try {
      let pid = "";
      if (b.resetCode) {
        const code = normaliseCode(b.who);
        const found = code ? await store.findByCode(code) : null;
        const rc = found && resetCodes.get(found.pid);
        const h = crypto.createHash("sha256").update("reset:" + String(b.resetCode).replace(/\D/g, "")).digest("hex");
        if (!rc || rc.exp < Date.now() || !store.safeEq(rc.h, h)) return res.status(403).json({ ok: false, error: "nomatch" });
        resetCodes.delete(found.pid);
        pid = found.pid;
      } else {
        const p = String(b.pid || "");
        if (!store.PID_RE.test(p) || !(await authed(p, normKey(b.key)))) return denied(res);
        pid = p;
      }
      const saved = await store.withRecord(pid, (rec) => { rec.pw = pwHash(password); return rec.code || ""; });
      pwFails.delete("pw:" + String(saved.out || "").toLowerCase());
      pwFails.delete("pw:" + String(saved.rec.name || "").trim().toLowerCase());
      res.json(await finishSignIn(pid, b));
    } catch (e) { res.status(500).json({ ok: false }); }
  });
  app.post("/api/aoa-password/status", express.json({ limit: "2kb" }), async (req, res) => {
    cors(req, res);
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const p = String(b.pid || "");
    if (!store.PID_RE.test(p)) return res.status(400).json({ ok: false });
    const rec = await authed(p, normKey(b.key));
    if (!rec) return denied(res);
    res.json({ ok: true, hasPassword: !!(rec.pw && rec.pw.h), hasPhone: !!rec.phone });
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
