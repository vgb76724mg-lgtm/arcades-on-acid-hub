// Friend links (OLL-566, 27 Dec 2026, JS47) — isolated layer.
// A shareable link such as /friend/hub/<token> opens the Hub normally while it is active.
// After its expiry (14 days from creation by default), or after the owner kills it, it shows a friendly "expired" page.
//
// Persistence on free Render (no disk, restarts and redeploys wipe local files):
//  - Expiry: the creation time, expiry time, target and a random id are signed INTO the link (HMAC-SHA256).
//    Nothing needs storing, so expiry always survives restarts and redeploys.
//  - Kill: "kill" moves that target's cut-off time forward to now; any link created before the cut-off stops working.
//    The cut-off is kept as the HIGHEST of:
//      1. friendLinks.killed.json committed in the repo (survives everything, needs a commit + deploy),
//      2. the Render env var AOA_FRIEND_KILLED (e.g. {"hub": 1798400000000}; survives restarts/redeploys, set in dashboard),
//      3. a runtime file (instant kill from the owner panel, but wiped by a restart/redeploy on free Render).
//    The owner status reports whether the current kill is durable.
import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const FRIEND_TARGETS = {
  // Add bingo / blackjack later: each gets its own path and its own cut-off.
  hub: { label: "Arcades on Acid Hub", serve: "hub" },
  // Item 1 (31 Dec 2026): Bingo and Blackjack friend links live on the Hub too, so the one signing secret
  // (AOA_FRIEND_SECRET) stays on the Hub only. An active link sends the friend on to that game.
  bingo: { label: "Seaside 90-Ball Bingo", serve: "redirect", url: process.env.AOA_BINGO_URL || "https://seaside-90-ball-bingo.onrender.com/play" },
  blackjack: { label: "Thrybergh Blackjack", serve: "redirect", url: process.env.AOA_BLACKJACK_URL || "https://thrybergh-blackjack.onrender.com/play" },
};

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DAYS = 14;
// Signing secret: a strong random value in the Render env var AOA_FRIEND_SECRET (never the owner PIN).
// If it is missing or shorter than 32 characters, friend links fail closed: none can be made or opened.
const SECRET_ENV = "AOA_FRIEND_SECRET";
const MIN_SECRET_LEN = 32;

export function friendSecret() {
  const s = String(process.env[SECRET_ENV] || "").trim();
  return s.length >= MIN_SECRET_LEN ? s : null;
}

const b64u = (buf) => Buffer.from(buf).toString("base64url");

function signingKey(secret) {
  return crypto.createHmac("sha256", String(secret)).update("aoa-friend-link-v2").digest();
}

function sign(body, secret) {
  return b64u(crypto.createHmac("sha256", signingKey(secret)).update(body).digest()).slice(0, 32);
}

export function makeToken({ target, iat, exp, secret = friendSecret() }) {
  if (!secret || String(secret).length < MIN_SECRET_LEN) throw new Error("Friend link secret missing");
  const id = crypto.randomBytes(6).toString("base64url");
  const body = ["1", target, String(iat), String(exp), id].join(".");
  return body + "." + sign(body, secret);
}

export function readToken(token, secret = friendSecret()) {
  if (!secret || String(secret).length < MIN_SECRET_LEN) return null;
  if (typeof token !== "string" || token.length > 200) return null;
  const parts = token.split(".");
  if (parts.length !== 6) return null;
  const [v, target, iatS, expS, id, sig] = parts;
  if (v !== "1" || !FRIEND_TARGETS[target]) return null;
  const iat = Number(iatS);
  const exp = Number(expS);
  if (!Number.isFinite(iat) || !Number.isFinite(exp)) return null;
  const body = [v, target, iatS, expS, id].join(".");
  const want = Buffer.from(sign(body, secret));
  const got = Buffer.from(String(sig));
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  return { target, iat, exp, id };
}

function readJson(file) {
  try {
    if (!file || !fs.existsSync(file)) return {};
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function killedMap(obj) {
  const out = {};
  const src = obj && typeof obj.killed === "object" && obj.killed ? obj.killed : obj;
  for (const [k, v] of Object.entries(src || {})) {
    const n = Number(v);
    if (FRIEND_TARGETS[k] && Number.isFinite(n) && n > 0) out[k] = n;
  }
  return out;
}

function envKilled() {
  try {
    return killedMap(JSON.parse(process.env.AOA_FRIEND_KILLED || "{}"));
  } catch {
    return {};
  }
}

function expiredPage(target) {
  const label = (FRIEND_TARGETS[target] && FRIEND_TARGETS[target].label) || "Arcades on Acid";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Link expired · ${label}</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0918;color:#f6f1ff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:center;padding:24px}
.card{max-width:420px;padding:28px 24px;border-radius:20px;background:rgba(255,255,255,.06);border:1px solid rgba(255,210,63,.35);box-shadow:0 0 40px rgba(255,80,200,.15)}
.big{font-size:52px;line-height:1}
h1{font-size:26px;margin:12px 0 8px;color:#ffd23f}
p{font-size:17px;line-height:1.45;margin:6px 0;opacity:.9}
</style></head>
<body><main class="card"><div class="big" aria-hidden="true">🕹️</div>
<h1>This friend link has expired</h1>
<p>Thanks for popping in to ${label}!</p>
<p>Ask your friend for a fresh link if you'd like another go.</p>
</main></body></html>`;
}

export function mountFriendLinks(app, options = {}) {
  const rootDir = options.rootDir;
  const publicDir = options.publicDir;
  const getOwnerPin = options.getOwnerPin;
  const pinsMatch = options.pinsMatch;
  const committedFile = options.committedFile || path.join(rootDir, "friendLinks.killed.json");
  const runtimeFile = options.runtimeFile || process.env.AOA_FRIEND_RUNTIME_FILE || path.join(rootDir, "data", "friendLinks.runtime.json");
  const now = options.now || (() => Date.now());

  function cutoffs() {
    const committed = killedMap(readJson(committedFile));
    const env = envKilled();
    const runtime = killedMap(readJson(runtimeFile));
    const out = {};
    for (const t of Object.keys(FRIEND_TARGETS)) {
      const durable = Math.max(committed[t] || 0, env[t] || 0);
      const rt = runtime[t] || 0;
      out[t] = { effective: Math.max(durable, rt), durable, runtime: rt };
    }
    return out;
  }

  function checkToken(target, token) {
    const info = readToken(token);
    if (!info || info.target !== target) return { ok: false, reason: "invalid" };
    if (now() >= info.exp) return { ok: false, reason: "expired", info };
    if (info.iat <= cutoffs()[target].effective) return { ok: false, reason: "killed", info };
    return { ok: true, info };
  }

  function ownerOk(req, res) {
    const pin = typeof req.body?.pin === "string" ? req.body.pin : "";
    if (!pinsMatch(pin, getOwnerPin())) {
      res.status(401).json({ ok: false, error: "Wrong PIN" });
      return false;
    }
    return true;
  }

  function publicBase(req) {
    const fixed = (process.env.AOA_PUBLIC_URL || "").replace(/\/+$/, "");
    if (fixed) return fixed;
    const proto = String(req.get("x-forwarded-proto") || req.protocol || "https").split(",")[0].trim();
    return proto + "://" + req.get("host");
  }

  // Owner: status of each target (cut-off and whether a kill is durable)
  app.post("/api/owner/friend-links", express.json({ limit: "4kb" }), (req, res) => {
    if (!ownerOk(req, res)) return;
    const c = cutoffs();
    const targets = {};
    for (const t of Object.keys(FRIEND_TARGETS)) {
      targets[t] = {
        label: FRIEND_TARGETS[t].label,
        killedBefore: c[t].effective || null,
        killDurable: c[t].effective === 0 ? true : c[t].durable >= c[t].runtime,
      };
    }
    res.set("Cache-Control", "no-store").json({ ok: true, defaultDays: DEFAULT_DAYS, secretReady: !!friendSecret(), targets });
  });

  // Owner: create a link (default 14 days, owner dial 1-60 days)
  app.post("/api/owner/friend-links/create", express.json({ limit: "4kb" }), (req, res) => {
    if (!ownerOk(req, res)) return;
    const target = typeof req.body?.target === "string" ? req.body.target : "hub";
    if (!FRIEND_TARGETS[target]) return res.status(400).json({ ok: false, error: "Unknown target" });
    if (!friendSecret()) return res.status(503).json({ ok: false, error: "Friend links are not set up yet" });
    let days = Number(req.body?.days);
    if (!Number.isFinite(days) || days <= 0) days = DEFAULT_DAYS;
    days = Math.min(60, Math.max(1, Math.round(days)));
    const iat = now();
    const exp = iat + days * DAY_MS;
    const token = makeToken({ target, iat, exp });
    const url = publicBase(req) + "/friend/" + target + "/" + token;
    res.set("Cache-Control", "no-store").json({ ok: true, target, url, token, createdAt: iat, expiresAt: exp, days });
  });

  // Owner: kill every link for a target created up to now
  app.post("/api/owner/friend-links/kill", express.json({ limit: "4kb" }), (req, res) => {
    if (!ownerOk(req, res)) return;
    const target = typeof req.body?.target === "string" ? req.body.target : "hub";
    if (!FRIEND_TARGETS[target]) return res.status(400).json({ ok: false, error: "Unknown target" });
    const at = now();
    const runtime = killedMap(readJson(runtimeFile));
    runtime[target] = Math.max(runtime[target] || 0, at);
    let savedRuntime = true;
    try {
      fs.mkdirSync(path.dirname(runtimeFile), { recursive: true });
      const tmp = runtimeFile + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify({ killed: runtime }, null, 2) + "\n", "utf8");
      fs.renameSync(tmp, runtimeFile);
    } catch {
      savedRuntime = false;
    }
    memoryKilled[target] = Math.max(memoryKilled[target] || 0, at);
    const c = cutoffs();
    res.set("Cache-Control", "no-store").json({
      ok: true,
      target,
      killedBefore: Math.max(c[target].effective, memoryKilled[target]),
      killDurable: c[target].durable >= at,
      savedRuntime,
      // Value to put in the committed file or the AOA_FRIEND_KILLED env var to make this kill permanent.
      durableValue: { [target]: at },
    });
  });

  // Memory fallback so a kill still holds while this process runs even if the runtime file cannot be written.
  const memoryKilled = {};
  const diskCutoffs = cutoffs;
  function effectiveCutoff(target) {
    return Math.max(diskCutoffs()[target].effective, memoryKilled[target] || 0);
  }

  // Friend link visitor route
  app.get("/friend/:target/:token", (req, res) => {
    const target = String(req.params.target || "");
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex");
    if (!FRIEND_TARGETS[target]) return res.status(404).type("html").send(expiredPage(target));
    const result = checkToken(target, String(req.params.token || ""));
    const killed = result.info && result.info.iat <= effectiveCutoff(target);
    if (!result.ok || killed) {
      return res.status(410).type("html").send(expiredPage(target));
    }
    const t = FRIEND_TARGETS[target];
    if (t.serve === "redirect" && t.url) {
      // Keep only a plain room code if one was added, so a friend link can drop straight into a room.
      let dest = t.url;
      const room = String(req.query.room || "");
      if (/^[A-Za-z0-9_-]{1,12}$/.test(room)) dest += (dest.includes("?") ? "&" : "?") + "room=" + encodeURIComponent(room);
      return res.redirect(302, dest);
    }
    return res.sendFile(path.join(publicDir, "index.html"));
  });

  app.get(["/friend", "/friend/:target"], (req, res) => {
    res.set("Cache-Control", "no-store");
    res.status(410).type("html").send(expiredPage(String(req.params.target || "hub")));
  });

  return { checkToken };
}
