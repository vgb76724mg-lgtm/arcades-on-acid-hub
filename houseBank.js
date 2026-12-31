// AOA HOUSE BANK routes (31 Dec 2026, JS47). Isolated layer.
// Table games post signed batches of settled hands/spins to POST /api/house-bank/report.
// The owner reads GET/POST /api/house-bank/owner behind the owner PIN (4444).
// Signing secret: AOA_HOUSE_BANK_SECRET, else the friend-link secret AOA_FRIEND_SECRET (32+ chars). With no secret, reports are refused.
// Fun play tokens only. No cash value, no cash-out.
import express from "express";
import crypto from "node:crypto";
import { createHouseBankStore, HB_GAMES } from "./houseBankStore.js";

export function houseBankSecret() {
  const a = String(process.env.AOA_HOUSE_BANK_SECRET || "").trim();
  if (a.length >= 16) return a;
  const f = String(process.env.AOA_FRIEND_SECRET || "").trim();
  return f.length >= 32 ? f : null;
}
export function houseBankSign(raw, secret) {
  return crypto.createHmac("sha256", secret).update("aoa-house-bank-v1\n").update(raw).digest("hex");
}

const ID_RE = /^[A-Za-z0-9_:.-]{6,120}$/;
const TABLE_RE = /^[A-Za-z0-9 _:.#'-]{1,48}$/;
const MAX_TOKENS = 1e9;

function clean(r) {
  if (!r || typeof r !== "object") return null;
  const game = String(r.game || "").toLowerCase();
  if (!HB_GAMES.includes(game)) return null;
  const id = String(r.id || "");
  if (!ID_RE.test(id)) return null;
  let table = String(r.table || "main").trim().slice(0, 48);
  if (!TABLE_RE.test(table)) table = "main";
  const num = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : NaN; };
  const staked = num(r.staked), payout = num(r.payout);
  if (!Number.isFinite(staked) || !Number.isFinite(payout)) return null;
  if (Math.abs(staked) > MAX_TOKENS || Math.abs(payout) > MAX_TOKENS) return null;
  let hands = num(r.hands == null ? 1 : r.hands);
  if (!Number.isFinite(hands) || hands < 0 || hands > 1000) hands = 1;
  let at = Number(r.at);
  const now = Date.now();
  if (!Number.isFinite(at) || at > now + 600000 || at < now - 7 * 86400000) at = now;
  const out = { id, game, table, staked, payout, hands, at };
  if (r.game === "bingo" && r.houseCut != null) {
    const cut = num(r.houseCut);
    if (Number.isFinite(cut) && cut >= 0 && cut <= MAX_TOKENS) out.houseCut = cut;
  }
  return out;
}

export function mountHouseBank(app, options = {}) {
  const getOwnerPin = options.getOwnerPin || (() => (process.env.HUB_OWNER_PIN || process.env.ADMIN_PASSWORD || "4444").trim());
  const pinsMatch = options.pinsMatch || ((a, b) => !!b && typeof a === "string" && a.trim() === b);
  const ready = createHouseBankStore(options);
  let store = null;
  ready.then((s) => { store = s; globalThis.__aoaHouseBank = s; }, (e) => console.error("house bank store failed", e));

  app.post("/api/house-bank/report", express.raw({ type: "*/*", limit: "64kb" }), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const secret = houseBankSecret();
    if (!secret) return res.status(503).json({ ok: false, error: "not configured" });
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
    const sig = String(req.headers["x-aoa-house-sig"] || "");
    const want = houseBankSign(raw, secret);
    const a = Buffer.from(sig), b = Buffer.from(want);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ ok: false, error: "bad signature" });
    let body;
    try { body = JSON.parse(raw.toString("utf8")); } catch { return res.status(400).json({ ok: false, error: "bad json" }); }
    const list = Array.isArray(body && body.reports) ? body.reports.slice(0, 200) : [];
    const clean_ = list.map(clean).filter(Boolean);
    try {
      const s = store || await ready;
      const out = await s.addReports(clean_);
      res.json({ ok: true, accepted: out.added, duplicates: out.dup, rejected: list.length - clean_.length });
    } catch (e) { res.status(500).json({ ok: false, error: "store" }); }
  });

  const owner = async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const pin = typeof req.body?.pin === "string" ? req.body.pin : String(req.headers["x-aoa-owner"] || "");
    if (!pinsMatch(pin, getOwnerPin())) return res.status(401).json({ ok: false, error: "Wrong PIN" });
    try {
      const s = store || await ready;
      const sum = await s.summary();
      res.json({ ...sum, secretReady: !!houseBankSecret(), store: s.status() });
    } catch (e) { res.status(500).json({ ok: false, error: "store" }); }
  };
  app.post("/api/house-bank/owner", express.json({ limit: "2kb" }), owner);
}
