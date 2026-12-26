import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { qrSvgPath } from "./shared/qr.js";
import { speedStatic, keepMediaCache } from "./speedStatic.js";
import { mountPassRoutes } from "./passRoutes.js"; // All-Games Pass & Party Packs (local, JS47)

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
  app.use(express.json({ limit: "64kb" }));


  // 1-tap "Save to Contacts" card (vCard 3.0, CRLF line endings for iOS Contacts). Public Hub link only (JS47).
  const AOA_VCARD = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;Arcades on Acid;;;",
    "FN:Arcades on Acid",
    "ORG:Arcades on Acid",
    "item1.URL:https://arcades-on-acid-hub.onrender.com/",
    "item1.X-ABLabel:Arcades on Acid",
    "NOTE:Free pub arcade — Bingo, Pub Quiz, Poker, Pontoon, Roulette & On't Graft. Tap the link to pick your game! (JS47)",
    "END:VCARD",
    ""
  ].join("\r\n");
  app.get("/arcades-on-acid.vcf", (_req, res) => {
    res.setHeader("Content-Type", "text/vcard; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="Arcades-on-Acid.vcf"');
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(AOA_VCARD);
  });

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
