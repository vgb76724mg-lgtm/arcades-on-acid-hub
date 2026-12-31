import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { qrSvgPath } from "./shared/qr.js";
import { speedStatic, keepMediaCache } from "./speedStatic.js";
import { mountPassRoutes } from "./passRoutes.js"; // All-Games Pass & Party Packs (local, JS47)
import { mountFriendLinks } from "./friendLink.js"; // Two-week friend links (local, JS47)
import { mountWalletRoutes } from "./aoaWalletRoutes.js"; // Permanent shared wallets (local, JS47)
import { mountHouseBank } from "./houseBank.js";
import { mountPlayerMonitor } from "./playerMonitor.js"; // Players & Traffic + Sales & Projections owner cards (local, JS47) // House Bank owner panel (local, JS47)

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const GAMES_FILE = path.join(__dirname, "games.json");
const OVERRIDES_FILE = path.join(__dirname, "hub-overrides.json");

const VALID_STATUSES = new Set(["playable", "coming_soon", "hidden"]);

function getOwnerPin() {
  return (process.env.HUB_OWNER_PIN || process.env.ADMIN_PASSWORD || "4444").trim();
}

function pinsMatch(input, expected) {
  if (!expected || typeof input !== "string" || !input.length) return false;
  const a = crypto.createHash("sha256").update(input.trim()).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function loadGamesManifest(gamesPath = GAMES_FILE) {
  const raw = fs.readFileSync(gamesPath, "utf8");
  return JSON.parse(raw);
}

function loadOverrides(overridesPath = OVERRIDES_FILE) {
  try {
    if (!fs.existsSync(overridesPath)) return { statuses: {}, links: {} };
    const parsed = JSON.parse(fs.readFileSync(overridesPath, "utf8"));
    return {
      statuses: parsed && typeof parsed.statuses === "object" ? parsed.statuses : {},
      links: parsed && typeof parsed.links === "object" ? parsed.links : {},
    };
  } catch {
    return { statuses: {}, links: {} };
  }
}

function saveOverrides(data, overridesPath = OVERRIDES_FILE) {
  const tmp = overridesPath + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, overridesPath);
}

function buildEffectiveConfig(gamesPath, overridesPath) {
  const manifest = loadGamesManifest(gamesPath);
  const overrides = loadOverrides(overridesPath);
  const games = manifest.games.map((g) => {
    const statusOverride = overrides.statuses[g.id];
    const linkOverride = overrides.links[g.id];
    const status = VALID_STATUSES.has(statusOverride) ? statusOverride : g.status;
    const links = linkOverride && typeof linkOverride === "object"
      ? { ...g.links, ...linkOverride }
      : { ...(g.links || {}) };
    return {
      ...g,
      defaultStatus: g.status,
      status,
      links,
    };
  });
  return {
    hubTitle: manifest.hubTitle || "ARCADES ON ACID",
    hubSubtitle: manifest.hubSubtitle || "Pick a cabinet · Phone & Living-Room TV · 100% Free Play",
    games,
  };
}

function renderQrSvg(urlText) {
  const { size, d } = qrSvgPath(urlText);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code">` +
    `<rect width="${size}" height="${size}" fill="#ffffff"/>` +
    `<path d="${d}" fill="#000000"/>` +
    `</svg>`
  );
}

export function createHubServer(options = {}) {
  const gamesPath = options.gamesPath || GAMES_FILE;
  const overridesPath = options.overridesPath || OVERRIDES_FILE;
  const app = express();

  app.disable("x-powered-by");
  // Pass routes first so the Stripe webhook can read its raw body (AOA_PASSES_ENABLED=0 switches them off).
  mountPassRoutes(app);
  mountHouseBank(app, { getOwnerPin, pinsMatch });
  mountPlayerMonitor(app, { getOwnerPin, pinsMatch }); // before express.json so signed raw bodies are kept (JS47) // before express.json so the signed raw body is kept (JS47)
  app.use(express.json({ limit: "64kb" }));
  mountWalletRoutes(app, { getOwnerPin }); // Permanent shared wallets: takes over the wallet relay routes below (JS47)

  // ---- AOA shared player wallet relay (27 Dec 2026, local, JS47) ----
  // Keeps one player's ledger of wallet changes so the Hub and games on separate onrender.com sites share one wallet.
  // Keyed by a random player id made on the phone (never the name). Entries merge by id, so repeats never duplicate.
  // Memory only: on free hosting a restart clears it, and each phone re-sends its own copy on its next visit.
  const aoaWalletStore = new Map(); // pid -> { ledger, at }
  const AOA_WALLET_TTL = 1000 * 60 * 60 * 24 * 60;
  function aoaWalletCors(req, res) {
    const o = String(req.headers.origin || "");
    if (/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) {
      res.setHeader("Access-Control-Allow-Origin", o);
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Cache-Control", "no-store");
  }
  function aoaWalletMerge(dst, src) {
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
  function aoaWalletSweep() {
    const now = Date.now();
    for (const [k, v] of aoaWalletStore) if (now - v.at > AOA_WALLET_TTL) aoaWalletStore.delete(k);
    if (aoaWalletStore.size > 20000) { const first = aoaWalletStore.keys().next().value; aoaWalletStore.delete(first); }
  }
  // ---- "Where are you playing?" venue kept in the shared profile (JS47) ----
  const aoaVenueStore = new Map();
  app.options("/api/aoa-venue/:pid", (req, res) => { aoaWalletCors(req, res); res.status(204).end(); });
  app.get("/api/aoa-venue/:pid", (req, res) => {
    aoaWalletCors(req, res);
    const hit = aoaVenueStore.get(String(req.params.pid || ""));
    res.set("Cache-Control", "no-store").json({ ok: true, v: hit ? hit.v : "", h: hit ? hit.h : [] });
  });
  app.post("/api/aoa-venue/:pid", express.json({ limit: "4kb" }), (req, res) => {
    aoaWalletCors(req, res);
    const pid = String(req.params.pid || "");
    if (!/^[a-z0-9]{16,40}$/.test(pid)) return res.status(400).json({ ok: false });
    const b = req.body || {};
    const v = String(b.v || "").replace(/[<>]/g, "").trim().slice(0, 24);
    const h = Array.isArray(b.h) ? b.h.map((x) => String(x).slice(0, 24)).slice(0, 4) : [];
    aoaVenueStore.set(pid, { v, h });
    res.json({ ok: true });
  });
  app.options("/api/aoa-wallet/:pid", (req, res) => { aoaWalletCors(req, res); res.status(204).end(); });
  app.get("/api/aoa-wallet/:pid", (req, res) => {
    aoaWalletCors(req, res);
    const pid = String(req.params.pid || "");
    if (!/^[a-z0-9]{16,40}$/.test(pid)) return res.status(400).json({ ok: false });
    const hit = aoaWalletStore.get(pid);
    res.json({ ok: true, ledger: hit ? hit.ledger : null, held: hit ? aoaHeldTotal(hit) : 0 });
  });
  app.post("/api/aoa-wallet/:pid", express.json({ limit: "256kb" }), (req, res) => {
    aoaWalletCors(req, res);
    const pid = String(req.params.pid || "");
    if (!/^[a-z0-9]{16,40}$/.test(pid)) return res.status(400).json({ ok: false });
    const body = req.body && typeof req.body === "object" ? req.body : {};
    if (body.p !== pid) return res.status(400).json({ ok: false });
    const hit = aoaWalletStore.get(pid) || { ledger: { e: {}, li: {}, fr: {}, fx: 0 }, at: Date.now() };
    aoaWalletMerge(hit.ledger, body);
    hit.at = Date.now();
    aoaWalletStore.set(pid, hit);
    aoaWalletSweep();
    res.json({ ok: true, ledger: hit.ledger, held: aoaHeldTotal(hit) });
  });

  // ===== AOA TABLE WALLET (OLL-549, 27 Dec 2026, JS47) — Pontoon / Poker / Roulette tables use the shared wallet =====
  // Isolated layer. Chips put on a table are moved OUT of the shared ledger into that table session ("held"), so the
  // same chips can't be spent at a second table or in another game. Table results change the held amount; leaving,
  // refreshing or disconnecting moves the held chips back into the ledger. Wallet total = ledger chips + held chips.
  // Adjustable: AOA_TABLE_STALE_MS = a table session not heard from for this long is cashed back automatically.
  const AOA_TABLE_STALE_MS = 1000 * 60 * 3;
  const AOA_TABLE_START = 5000;
  function aoaLedgerChips(led) {
    let t = AOA_TABLE_START;
    for (const k of Object.keys(led.e || {})) { const v = led.e[k]; if (v && v.f === "chips") t += Number(v.d) || 0; }
    return Math.max(0, Math.round(t));
  }
  function aoaHeldTotal(hit) {
    let t = 0; const tb = hit.tables || {};
    for (const sid of Object.keys(tb)) if (tb[sid].open) t += tb[sid].held || 0;
    return t;
  }
  function aoaTableEntry(hit, d, tag) {
    if (!d) return;
    hit.ledger.e = hit.ledger.e || {};
    hit.seq = (hit.seq || 0) + 1;
    hit.ledger.e["tbl-" + tag + "-" + Date.now().toString(36) + "-" + hit.seq] = { f: "chips", d };
  }
  function aoaTableSweepStale(hit) {
    const now = Date.now(); const tb = hit.tables || {};
    for (const sid of Object.keys(tb)) {
      const s = tb[sid];
      if (s.open && now - s.at > AOA_TABLE_STALE_MS) { aoaTableEntry(hit, s.held, "back"); s.open = false; s.held = 0; s.gen++; }
    }
  }
  function aoaTableView(hit, sid) {
    const s = (hit.tables || {})[sid];
    const ledger = aoaLedgerChips(hit.ledger), held = aoaHeldTotal(hit);
    return { ok: true, ledger: hit.ledger, held, available: ledger, combined: ledger + held, seat: s ? { open: !!s.open, held: s.held || 0, gen: s.gen || 0 } : null };
  }
  app.options("/api/aoa-table/:pid", (req, res) => { aoaWalletCors(req, res); res.status(204).end(); });
  app.post("/api/aoa-table/:pid", express.json({ limit: "16kb" }), (req, res) => {
    aoaWalletCors(req, res);
    const pid = String(req.params.pid || "");
    if (!/^[a-z0-9]{16,40}$/.test(pid)) return res.status(400).json({ ok: false });
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const sid = String(b.sid || "");
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(sid)) return res.status(400).json({ ok: false });
    const hit = aoaWalletStore.get(pid) || { ledger: { e: {}, li: {}, fr: {}, fx: 0 }, at: Date.now() };
    hit.ledger.e = hit.ledger.e || {};
    hit.tables = hit.tables || {};
    aoaTableSweepStale(hit);
    const op = String(b.op || "");
    let s = hit.tables[sid];
    const stack = Math.max(0, Math.round(Number(b.stack) || 0));
    if (op === "open") {
      if (s && s.open) { s.gen = (s.gen || 0) + 1; s.at = Date.now(); } // same tab came back: keep its chips
      else {
        const avail = aoaLedgerChips(hit.ledger);
        s = hit.tables[sid] = { open: true, held: avail, gen: ((s && s.gen) || 0) + 1, at: Date.now(), game: String(b.game || "").slice(0, 16) };
        aoaTableEntry(hit, -avail, "out");
      }
    } else if (s && s.open && (b.gen === undefined || Number(b.gen) === s.gen)) {
      if (op === "sync") { s.held = stack; s.at = Date.now(); }
      else if (op === "beat") { s.at = Date.now(); }
      else if (op === "topup") {
        const avail = aoaLedgerChips(hit.ledger);
        if (avail > 0) { aoaTableEntry(hit, -avail, "out"); s.held += avail; }
        s.at = Date.now();
      } else if (op === "close") {
        if (typeof b.stack === "number") s.held = stack;
        aoaTableEntry(hit, s.held, "back");
        s.open = false; s.held = 0; s.gen++; s.at = Date.now();
      }
    }
    hit.at = Date.now();
    aoaWalletStore.set(pid, hit);
    res.json(aoaTableView(hit, sid));
  });
  // ===== end AOA TABLE WALLET =====


  // 1-tap "Save to Contacts" card (vCard 3.0, CRLF line endings for iOS Contacts). Public Hub link only (JS47).
  const AOA_VCARD = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;Arcades on Acid;;;",
    "FN:Arcades on Acid",
    "ORG:Arcades on Acid",
    "URL:https://arcades-on-acid-hub.onrender.com/",
    "NOTE:Free pub arcade — Bingo, Pub Quiz, Poker, Pontoon, Roulette & On't Graft. Tap the link to pick your game! (JS47)",
    "END:VCARD",
    ""
  ].join("\r\n");
  app.get("/arcades-on-acid.vcf", (_req, res) => {
    res.setHeader("Content-Type", "text/vcard; charset=utf-8");
    res.setHeader("Content-Disposition", 'inline; filename="arcades-on-acid.vcf"');
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(AOA_VCARD);
  });


  // Put on TV (item 7) + Hello TV (item 10): short address /tv opens the TV picker. JS47.
  app.get(["/tv", "/tv/"], (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(PUBLIC_DIR, "tv.html"));
  });
  const LIVE_TV_GAMES = {
    bingo: process.env.AOA_BINGO_ORIGIN || "https://seaside-90-ball-bingo.onrender.com",
    blackjack: process.env.AOA_BLACKJACK_ORIGIN || "https://thrybergh-blackjack.onrender.com",
    quiz: process.env.AOA_QUIZ_ORIGIN || "https://neon-pub-quiz.onrender.com",
    pontoon: process.env.AOA_PONTOON_ORIGIN || "https://acid-pontoon.onrender.com",
    poker: process.env.AOA_POKER_ORIGIN || "https://perpoker-face-preview.onrender.com",
    roulette: process.env.AOA_ROULETTE_ORIGIN || "https://acid-roulette.onrender.com",
  };
  app.get("/api/live-tv", async (_req, res) => {
    const live = [];
    await Promise.all(Object.entries(LIVE_TV_GAMES).map(async ([game, origin]) => {
      try {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 3500);
        const r = await fetch(origin.replace(/\/+$/, "") + "/api/live-tv", { signal: ctl.signal });
        clearTimeout(t);
        if (!r.ok) return;
        const d = await r.json();
        const rooms = Array.isArray(d.rooms) ? d.rooms.filter((c) => /^[A-Z0-9]{4}$/.test(String(c))).slice(0, 6) : [];
        if (rooms.length) live.push({ game, rooms });
      } catch {}
    }));
    res.set("Cache-Control", "no-store").json({ live });
  });

  // Friend links: /friend/hub/<token> opens the Hub while active, else a friendly expired page (JS47)
  mountFriendLinks(app, { rootDir: __dirname, publicDir: PUBLIC_DIR, getOwnerPin, pinsMatch });

  // Static files
  app.get("/manifest.webmanifest", (_req, res) => {
    res.type("application/manifest+json");
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(PUBLIC_DIR, "manifest.webmanifest"));
  });
  app.get("/sw.js", (_req, res) => {
    res.type("application/javascript");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Service-Worker-Allowed", "/");
    res.sendFile(path.join(PUBLIC_DIR, "sw.js"));
  });
  app.use(speedStatic([PUBLIC_DIR])); // lighter WebP art + 1-day image/audio cache (JS47)
  app.use(express.static(PUBLIC_DIR, { extensions: ["html"], setHeaders: keepMediaCache }));

  // Spaced-out emoji feedback votes (in-memory, capped 200) + best-effort JSONL log on disk.
  const feedbackVotes = [];
  const FEEDBACK_MOODS = ["love", "happy", "meh", "poor", "angry"];
  app.post("/api/feedback", express.json({ limit: "4kb" }), (req, res) => {
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const mood = String(b.mood || "");
    if (!FEEDBACK_MOODS.includes(mood) && !(mood === "note" && String(b.note == null ? "" : b.note).trim())) return res.status(400).json({ ok: false, error: "bad mood" });
    const str = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
    const entry = { ts: new Date().toISOString(), game: "arcades-on-acid-hub", mood, note: str(b.note, 180), page: str(b.page, 60) };
    feedbackVotes.push(entry);
    if (feedbackVotes.length > 200) feedbackVotes.splice(0, feedbackVotes.length - 200);
    const logPath = process.env.FEEDBACK_LOG || "/tmp/aoa_hub_feedback.jsonl";
    fs.appendFile(logPath, JSON.stringify(entry) + "\n", () => {});
    res.json({ ok: true });
  });
  app.get("/api/feedback", (_q, res) => {
    const summary = { love: 0, happy: 0, meh: 0, poor: 0, angry: 0, note: 0 };
    for (const v of feedbackVotes) summary[v.mood]++;
    res.set("Cache-Control", "no-store").json({ count: feedbackVotes.length, summary, recent: feedbackVotes.slice(-50).reverse() });
  });

  // Health
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "arcades-on-acid-hub", version: "1.0.0" });
  });

  // Hub games config (merged with saved owner overrides)
  app.get("/api/games", (_req, res) => {
    try {
      const cfg = buildEffectiveConfig(gamesPath, overridesPath);
      res.setHeader("Cache-Control", "no-store");
      res.json(cfg);
    } catch (err) {
      res.status(500).json({ error: "Failed to read games manifest" });
    }
  });

  // Offline crisp SVG QR code endpoint
  app.get("/api/qr.svg", (req, res) => {
    try {
      const host = req.get("host") || "localhost:3080";
      const proto = (req.headers["x-forwarded-proto"] || req.protocol || "http").toString().split(",")[0].trim();
      const rawText = typeof req.query.text === "string" && req.query.text.trim()
        ? req.query.text.trim().slice(0, 220)
        : `${proto}://${host}/`;
      const svg = renderQrSvg(rawText);
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.send(svg);
    } catch (err) {
      res.status(400).json({ error: "Could not encode QR" });
    }
  });

  // Owner PIN verification
  app.post("/api/owner/auth", (req, res) => {
    const pin = typeof req.body?.pin === "string" ? req.body.pin : "";
    if (!pinsMatch(pin, getOwnerPin())) {
      return res.json({ ok: false, error: "Wrong PIN" });
    }
    return res.json({ ok: true });
  });

  // Update a game's status (playable | coming_soon | hidden) and optional links
  app.post("/api/owner/game", (req, res) => {
    const pin = typeof req.body?.pin === "string" ? req.body.pin : "";
    if (!pinsMatch(pin, getOwnerPin())) {
      return res.status(401).json({ ok: false, error: "Wrong PIN" });
    }
    const { id, status, links } = req.body || {};
    const manifest = loadGamesManifest(gamesPath);
    const exists = manifest.games.some((g) => g.id === id);
    if (!exists) {
      return res.status(404).json({ ok: false, error: "Unknown game id" });
    }
    if (status !== undefined && !VALID_STATUSES.has(status)) {
      return res.status(400).json({ ok: false, error: "Invalid status" });
    }

    const overrides = loadOverrides(overridesPath);
    if (status !== undefined) {
      overrides.statuses[id] = status;
    }
    if (links && typeof links === "object") {
      const cleanLinks = {};
      for (const [k, v] of Object.entries(links)) {
        if (typeof v === "string" && ["play", "tv", "hand", "ticket"].includes(k)) {
          const trimmed = v.trim();
          if (!trimmed || /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
            cleanLinks[k] = trimmed;
          }
        }
      }
      overrides.links[id] = cleanLinks;
    }
    saveOverrides(overrides, overridesPath);
    return res.json({ ok: true, config: buildEffectiveConfig(gamesPath, overridesPath) });
  });

  // Reset all owner overrides back to games.json defaults
  app.post("/api/owner/reset", (req, res) => {
    const pin = typeof req.body?.pin === "string" ? req.body.pin : "";
    if (!pinsMatch(pin, getOwnerPin())) {
      return res.status(401).json({ ok: false, error: "Wrong PIN" });
    }
    saveOverrides({ statuses: {}, links: {} }, overridesPath);
    return res.json({ ok: true, config: buildEffectiveConfig(gamesPath, overridesPath) });
  });

  // Shared "Pick a Prize Wheel" winner finale (local build, JS47): /prize-wheel -> /prize-wheel/
  app.get("/prize-wheel", (req, res) => {
    const q = req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?")) : "";
    res.redirect(302, "/prize-wheel/" + q);
  });

  // TV route serves the same SPA with TV mode flag
  app.get("/tv", (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "index.html"));
  });

  // Root route
  app.get("/", (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "index.html"));
  });

  return { app };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const port = Number(process.env.PORT || 3080);
  const host = process.env.HOST || "0.0.0.0";
  const { app } = createHubServer();
  app.listen(port, host, () => {
    console.log(`Arcades on Acid Hub listening on http://localhost:${port} (TV: http://localhost:${port}/tv)`);
  });
}
