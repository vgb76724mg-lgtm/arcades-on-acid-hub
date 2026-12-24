// Arcades on Acid · All-Games Pass & Party Packs routes (local build 24 Dec 2026, JS47)
// Modular: wired into server.js with one line. Set AOA_PASSES_ENABLED=0 to switch the whole pass area off.
// Demo Mode by default: no Stripe keys = demo checkout that mints a real local pass + one-way guest codes.
// Pay door is OFF by default (AOA_PAY_DOOR_ENABLED=1 turns it on) so nothing ever locks free play.
// Fun tokens only · zero cash-out · zero real-world value · guest passes are one-way gifts.
import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { qrSvgPath } from "./shared/qr.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");

export const TIERS = [
  {
    id: "solo", name: "Solo Pass", priceLabel: "£2.00", amountPence: 200, priceEnv: "STRIPE_PRICE_SOLO",
    chips: 10000, guestPasses: 0, guestChips: 0, popular: false,
    perks: ["All Arcades on Acid games unlocked", "10,000 fun chips starter pot", "Daily free top-ups"],
  },
  {
    id: "mates", name: "Mates Pack", priceLabel: "£9.99", amountPence: 999, priceEnv: "STRIPE_PRICE_MATES",
    chips: 50000, guestPasses: 5, guestChips: 10000, popular: true,
    perks: ["Your All-Games Pass", "50,000 fun chips", "5 one-way pre-loaded guest passes (10,000 fun chips each)", "Text or QR-share with your mates"],
  },
  {
    id: "party", name: "Pub / Party Pack", priceLabel: "£29.99", amountPence: 2999, priceEnv: "STRIPE_PRICE_PARTY",
    chips: 200000, guestPasses: 20, guestChips: 10000, popular: false,
    perks: ["Your All-Games Pass", "200,000 fun chips", "20 one-way pre-loaded guest passes (10,000 fun chips each)", "Enough for a whole table or pub night"],
  },
];

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L confusion
function randCode(len) {
  const bytes = crypto.randomBytes(len);
  let s = "";
  for (let i = 0; i < len; i++) s += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return s;
}
function newOrderId() { return "AOA-" + randCode(4) + "-" + randCode(4) + "-" + randCode(4); }
function newGuestCode() { return "GP-" + randCode(4) + "-" + randCode(4); }
function normCode(c) { return String(c || "").trim().toUpperCase().replace(/\s+/g, ""); }
function cleanName(n) { return String(n == null ? "" : n).replace(/[<>]/g, "").trim().slice(0, 24); }

function envFlag(name) { return /^(1|true|yes|on)$/i.test(String(process.env[name] || "").trim()); }

export function stripeReady() {
  return Boolean(process.env.STRIPE_SECRET_KEY && TIERS.every((t) => process.env[t.priceEnv]));
}

// ---------- JSON file store (swappable for Postgres later: same load/save shape) ----------
export function createStore(file) {
  function load() {
    try {
      if (!fs.existsSync(file)) return { version: 1, orders: {}, guests: {} };
      const p = JSON.parse(fs.readFileSync(file, "utf8"));
      return { version: 1, orders: p.orders || {}, guests: p.guests || {} };
    } catch {
      return { version: 1, orders: {}, guests: {} };
    }
  }
  function save(db) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + "." + process.pid + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2) + "\n", "utf8");
    fs.renameSync(tmp, file);
  }
  return { load, save, file };
}

function publicBase(req) {
  if (process.env.AOA_PUBLIC_URL) return process.env.AOA_PUBLIC_URL.replace(/\/+$/, "");
  const host = req.get("host") || "localhost:3080";
  const proto = (req.headers["x-forwarded-proto"] || req.protocol || "http").toString().split(",")[0].trim();
  return proto + "://" + host;
}

function fulfilOrder(db, order) {
  // Idempotent: a second webhook for the same order does nothing.
  if (order.status === "paid") return order;
  order.status = "paid";
  order.paidAt = new Date().toISOString();
  const tier = TIERS.find((t) => t.id === order.tier);
  order.guestCodes = [];
  for (let i = 0; i < tier.guestPasses; i++) {
    let code;
    do { code = newGuestCode(); } while (db.guests[code]);
    db.guests[code] = { code, orderId: order.id, tier: order.tier, chips: tier.guestChips, createdAt: order.paidAt, claimed: false, claimedAt: null, claimedName: null };
    order.guestCodes.push(code);
  }
  return order;
}

function orderView(db, order, base) {
  const tier = TIERS.find((t) => t.id === order.tier);
  return {
    ok: true,
    orderId: order.id,
    status: order.status,
    mode: order.mode,
    tier: order.tier,
    tierName: tier.name,
    priceLabel: tier.priceLabel,
    chips: tier.chips,
    createdAt: order.createdAt,
    paidAt: order.paidAt || null,
    guestPasses: (order.guestCodes || []).map((c, i) => {
      const g = db.guests[c];
      return {
        n: i + 1, code: c, chips: g.chips, claimed: Boolean(g.claimed), claimedAt: g.claimedAt || null,
        claimedName: g.claimed ? (g.claimedName || "") : "",
        claimUrl: base + "/claim/" + c,
        qrUrl: "/api/passes/qr.svg?code=" + encodeURIComponent(c),
      };
    }),
  };
}

// ---------- Stripe (plain HTTPS calls, no extra package needed) ----------
async function createStripeSession({ tier, orderId, base }) {
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("line_items[0][price]", process.env[tier.priceEnv]);
  params.set("line_items[0][quantity]", "1");
  params.set("client_reference_id", orderId);
  params.set("metadata[orderId]", orderId);
  params.set("metadata[tier]", tier.id);
  params.set("payment_intent_data[metadata][orderId]", orderId);
  params.set("success_url", base + "/passes?order=" + encodeURIComponent(orderId) + "&paid=1");
  params.set("cancel_url", base + "/passes?cancelled=1");
  // Hosted Checkout shows Apple Pay / Google Pay automatically when enabled in the Stripe dashboard.
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY, "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  const j = await r.json();
  if (!r.ok || !j.url) throw new Error((j && j.error && j.error.message) || "Stripe checkout failed");
  return j;
}

export function verifyStripeSignature(rawBody, header, secret, toleranceSec = 300) {
  if (!header || !secret) return false;
  let t = null;
  const sigs = [];
  for (const part of String(header).split(",")) {
    const [k, v] = part.split("=").map((x) => x.trim());
    if (k === "t") t = Number(v);
    if (k === "v1" && v) sigs.push(v);
  }
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = crypto.createHmac("sha256", secret).update(t + "." + rawBody.toString("utf8")).digest("hex");
  return sigs.some((sg) => sg.length === expected.length && crypto.timingSafeEqual(Buffer.from(sg), Buffer.from(expected)));
}

export function mountPassRoutes(app, options = {}) {
  if (/^(0|false|off|no)$/i.test(String(process.env.AOA_PASSES_ENABLED || "").trim())) return { enabled: false };
  const storeFile = options.storeFile || process.env.AOA_PASSES_STORE || path.join(__dirname, "data", "passes_store.json");
  const store = createStore(storeFile);
  const sendPassPage = (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(PUBLIC_DIR, "pass.html"));
  };

  // Pages
  app.get(["/passes", "/pass", "/passes/"], sendPassPage);
  app.get("/claim/:code", sendPassPage);

  // Config
  app.get("/api/passes/config", (_req, res) => {
    res.set("Cache-Control", "no-store").json({
      ok: true,
      mode: stripeReady() ? "stripe" : "demo",
      payDoorEnabled: envFlag("AOA_PAY_DOOR_ENABLED"),
      tiers: TIERS.map(({ priceEnv, ...t }) => t),
      games: ["Hub", "Seaside Bingo", "Acid Pontoon", "Per'poker Face", "Acid Roulette", "Perp Boy", "Quiz (coming soon)"],
      notice: "Fun-only play tokens. Zero cash-out. Zero real-world money value. No real-money prizes. Guest passes are one-way gifts.",
    });
  });

  // Checkout
  app.post("/api/passes/checkout", express.json({ limit: "4kb" }), async (req, res) => {
    const tierId = String(req.body?.tier || "").toLowerCase();
    const tier = TIERS.find((t) => t.id === tierId);
    if (!tier) return res.status(400).json({ ok: false, error: "Unknown pack" });
    const db = store.load();
    let id;
    do { id = newOrderId(); } while (db.orders[id]);
    const order = { id, tier: tier.id, amountPence: tier.amountPence, status: "pending", mode: stripeReady() ? "stripe" : "demo", createdAt: new Date().toISOString(), guestCodes: [] };
    db.orders[id] = order;
    const base = publicBase(req);

    if (order.mode === "stripe") {
      try {
        const session = await createStripeSession({ tier, orderId: id, base });
        order.stripeSessionId = session.id;
        store.save(db);
        return res.json({ ok: true, mode: "stripe", orderId: id, url: session.url });
      } catch (err) {
        return res.status(502).json({ ok: false, error: "Checkout is unavailable right now. Please try again." });
      }
    }
    // Demo / Preview Mode: fulfil straight away so the whole flow can be clicked through.
    fulfilOrder(db, order);
    store.save(db);
    return res.json({ ok: true, mode: "demo", orderId: id, url: "/passes?order=" + encodeURIComponent(id) + "&demo=1" });
  });

  // Stripe webhook (raw body needed for signature check)
  app.post("/api/passes/webhook", express.raw({ type: "*/*", limit: "256kb" }), (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (secret && !verifyStripeSignature(raw, req.get("stripe-signature"), secret)) {
      return res.status(400).json({ ok: false, error: "Bad signature" });
    }
    if (!secret && stripeReady()) {
      // Live keys present but no webhook secret yet: refuse rather than trust unsigned events.
      return res.status(503).json({ ok: false, error: "Webhook secret not set" });
    }
    let event;
    try { event = JSON.parse(raw.toString("utf8")); } catch { return res.status(400).json({ ok: false, error: "Bad payload" }); }
    if (event && (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded")) {
      const s = event.data?.object || {};
      const orderId = normCode(s.metadata?.orderId || s.client_reference_id || "");
      const db = store.load();
      const order = db.orders[orderId];
      if (order && (s.payment_status === undefined || s.payment_status === "paid")) {
        if (s.id) order.stripeSessionId = s.id;
        fulfilOrder(db, order);
        store.save(db);
        return res.json({ ok: true, fulfilled: orderId });
      }
    }
    return res.json({ ok: true, ignored: true });
  });

  // Buyer order status + guest codes
  app.get("/api/passes/order/:orderId", (req, res) => {
    const db = store.load();
    const order = db.orders[normCode(req.params.orderId)];
    if (!order) return res.status(404).json({ ok: false, error: "Order not found" });
    res.set("Cache-Control", "no-store").json(orderView(db, order, publicBase(req)));
  });

  // Guest pass status (for the claim card)
  app.get("/api/passes/guest/:code", (req, res) => {
    const db = store.load();
    const g = db.guests[normCode(req.params.code)];
    res.set("Cache-Control", "no-store");
    if (!g) return res.status(404).json({ ok: false, state: "unknown", error: "This guest pass code wasn't found." });
    return res.json({ ok: true, code: g.code, chips: g.chips, state: g.claimed ? "claimed" : "open", claimedAt: g.claimedAt });
  });

  // One-way claim: succeeds exactly once
  app.post("/api/passes/claim", express.json({ limit: "4kb" }), (req, res) => {
    const code = normCode(req.body?.code);
    const db = store.load();
    const g = db.guests[code];
    if (!g) return res.status(404).json({ ok: false, state: "unknown", error: "This guest pass code wasn't found." });
    if (g.claimed) return res.status(409).json({ ok: false, state: "claimed", error: "This guest pass has already been claimed. Guest passes are one-way gifts and can only be claimed once.", claimedAt: g.claimedAt });
    g.claimed = true;
    g.claimedAt = new Date().toISOString();
    g.claimedName = cleanName(req.body?.name) || null;
    store.save(db);
    return res.json({ ok: true, code: g.code, chips: g.chips, pass: "guest", name: g.claimedName || "", claimedAt: g.claimedAt });
  });

  // High-contrast QR for a guest pass claim link (offline generator already used by the Hub)
  app.get("/api/passes/qr.svg", (req, res) => {
    const db = store.load();
    const g = db.guests[normCode(req.query.code)];
    if (!g) return res.status(404).json({ ok: false, error: "Unknown guest pass" });
    const { size, d } = qrSvgPath(publicBase(req) + "/claim/" + g.code);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" role="img" aria-label="Guest pass QR code">' +
      '<rect width="' + size + '" height="' + size + '" fill="#ffffff"/><path d="' + d + '" fill="#000000"/></svg>';
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.send(svg);
  });

  return { enabled: true, storeFile };
}
