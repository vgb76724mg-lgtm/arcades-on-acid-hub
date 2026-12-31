// AOA PLAYERS & TRAFFIC STORE (31 Dec 2026, JS47). Isolated layer.
// First-party counts only, ANONYMOUS and aggregate: anonymous device ids, device type, game and event.
// No wallet ids are attached to traffic events and no per-player activity trails are kept.
// No raw IP addresses are ever stored (only a salted daily hash, dropped with the raw events).
//   * DATABASE_URL (or AOA_WALLET_DB_URL) set -> Postgres (table made automatically).
//   * otherwise -> memory plus a best-effort local JSON file (AOA_PLAYERS_FILE, default ./data/aoa-players.json).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const PM_GAMES = ["hub", "bingo", "blackjack", "pontoon", "poker", "roulette", "quiz"];
export const PM_TYPES = ["page_view", "heartbeat", "game_start", "room_created", "player_joined", "game_finished", "sign_in", "sign_up", "tv_open"];
const LIVE_MS = 90000;
const DAY = 86400000;

export function ukDay(ms = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}
export function ukHour(ms = Date.now()) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", hourCycle: "h23" }).format(new Date(ms)));
}
export function ukDow(ms = Date.now()) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short" }).format(new Date(ms));
}
function shiftDay(day, n) { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const DOW_NAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function blankDay() {
  return { v: {}, nv: {}, rv: {}, pv: 0, su: 0, si: 0, gp: {}, gs: {}, tv: 0, dev: { phone: 0, tablet: 0, tv: 0 }, hr: new Array(24).fill(0), ven: {}, ips: {} };
}

export async function createPlayerStore(opts = {}) {
  const url = String(process.env.AOA_WALLET_DB_URL || process.env.DATABASE_URL || "").trim();
  const file = opts.file || process.env.AOA_PLAYERS_FILE || path.join(process.cwd(), "data", "aoa-players.json");
  const S = {
    backend: "memory+file", dbWanted: !!url, dbError: "", file, timer: null, chain: Promise.resolve(),
    salt: crypto.randomBytes(16).toString("hex"),
    events: [],            // raw events (kept up to retention)
    days: {},              // day -> daily totals (kept forever)
    visitors: {},          // did -> { f, l, dev, g: {game: lastAt} } (anonymous; used for new vs returning and "live now")
    live: {},              // game -> { at, rooms, players, tvs, list:[{code, players, tvs}] }
    settings: { retentionMonths: 13, usdToGbp: 0.79, hostingMonthly: 0 },
    seenIds: new Map(),
  };

  // ---------- persistence ----------
  function dump() {
    return { v: 1, savedAt: new Date().toISOString(), salt: S.salt, events: S.events, days: S.days, visitors: S.visitors, settings: S.settings };
  }
  function load(j) {
    if (!j || typeof j !== "object") return;
    if (typeof j.salt === "string" && j.salt.length >= 16) S.salt = j.salt;
    if (Array.isArray(j.events)) S.events = j.events;
    if (j.days && typeof j.days === "object") S.days = j.days;
    if (j.visitors && typeof j.visitors === "object") S.visitors = j.visitors;
    
    if (j.settings && typeof j.settings === "object") S.settings = Object.assign(S.settings, j.settings);
    for (const e of S.events) if (e && e.id) S.seenIds.set(e.id, e.at);
  }
  function loadFile() {
    try { if (fs.existsSync(file)) load(JSON.parse(fs.readFileSync(file, "utf8"))); } catch { /* start empty */ }
  }
  function writeFile() {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(dump()), "utf8");
      fs.renameSync(tmp, file);
    } catch { /* read-only disk: memory still works */ }
  }
  let pgDirty = false;
  async function writePg() {
    if (!S.pool) return;
    try { await S.pool.query("INSERT INTO aoa_player_monitor (id, data, updated_at) VALUES ('main', $1, now()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()", [JSON.stringify(dump())]); }
    catch (e) { S.dbError = String(e && e.message || e).slice(0, 200); }
  }
  function saveSoon() {
    if (S.timer) return;
    S.timer = setTimeout(() => { S.timer = null; if (S.backend === "postgres") void writePg(); else writeFile(); }, 400);
    S.timer.unref?.();
  }
  loadFile();

  async function connectPg() {
    const pg = await import("pg");
    const Pool = pg.default ? pg.default.Pool : pg.Pool;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || /sslmode=disable/.test(url);
    const pool = new Pool({ connectionString: url, max: 2, ssl: local ? false : { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 });
    pool.on("error", () => {});
    await pool.query("CREATE TABLE IF NOT EXISTS aoa_player_monitor (id TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())");
    const r = await pool.query("SELECT data FROM aoa_player_monitor WHERE id = 'main'");
    S.pool = pool;
    if (r.rows.length) { S.events = []; S.days = {}; S.visitors = {}; S.seenIds = new Map(); load(r.rows[0].data); }
    S.backend = "postgres"; S.dbError = "";
    if (!r.rows.length) await writePg();
  }
  if (url) {
    try { await connectPg(); }
    catch (e) {
      S.dbError = String(e && e.message || e).slice(0, 200);
      const retry = setInterval(() => { connectPg().then(() => clearInterval(retry)).catch((e2) => { S.dbError = String(e2 && e2.message || e2).slice(0, 200); }); }, 30000);
      retry.unref?.();
    }
  }

  // ---------- ingest ----------
  function dayOf(day) { return (S.days[day] ||= blankDay()); }
  function touchVisitor(e) {
    if (!e.did) return null;
    const v = (S.visitors[e.did] ||= { f: e.at, l: e.at, dev: e.dev || "phone", g: {} });
    if (e.at < v.f) v.f = e.at;
    if (e.at > v.l) v.l = e.at;
    if (e.dev) v.dev = e.dev;
    if (e.type !== "tv_open") { v.g ||= {}; v.g[e.game] = Math.max(v.g[e.game] || 0, e.at); }
    return v;
  }

  function apply(e) {
    const day = ukDay(e.at);
    const d = dayOf(day);
    const v = touchVisitor(e);
    if (e.venue) d.ven[e.venue] = (d.ven[e.venue] || 0) + 1;
    if (e.ip && e.did) d.ips[e.ip] = 1;
    switch (e.type) {
      case "page_view": case "tv_open": case "heartbeat": {
        if (e.did && !d.v[e.did]) {
          d.v[e.did] = e.dev || "phone";
          const first = v ? ukDay(v.f) : day;
          if (first === day) d.nv[e.did] = 1; else d.rv[e.did] = 1;
          d.dev[e.dev] = (d.dev[e.dev] || 0) + 1;
        }
        if (e.type === "page_view") { d.pv++; d.hr[ukHour(e.at)]++; }
        if (e.type === "tv_open") d.tv++;
        break;
      }
      case "game_start": d.gs[e.game] = (d.gs[e.game] || 0) + (e.n || 1); break;
      case "game_finished": {
        const n = e.n || 1;
        d.gp[e.game] = (d.gp[e.game] || 0) + n;
        
        break;
      }
      case "sign_up": d.su++; break;
      case "sign_in": d.si++; break;
      default: break;
    }
  }

  /** Add clean events. Returns how many were new. */
  S.addEvents = async (list) => {
    let added = 0;
    const run = async () => {
      for (const e of list) {
        if (e.id) {
          if (S.seenIds.has(e.id)) continue;
          S.seenIds.set(e.id, Date.now());
        }
        S.events.push(e);
        apply(e);
        added++;
      }
      if (S.seenIds.size > 50000) { const cut = Date.now() - 2 * DAY; for (const [k, t] of S.seenIds) if (t < cut) S.seenIds.delete(k); }
      if (added) saveSoon();
    };
    S.chain = S.chain.then(run, run);
    await S.chain;
    return added;
  };

  S.ipHash = (ip, at = Date.now()) => crypto.createHash("sha256").update(S.salt + "|" + ukDay(at) + "|" + String(ip || "")).digest("hex").slice(0, 16);

  S.setLive = (game, snap) => { S.live[game] = Object.assign({ at: Date.now() }, snap); };

  // ---------- retention ----------
  S.retention = () => {
    const months = Math.max(1, Math.min(60, Math.round(Number(S.settings.retentionMonths) || 13)));
    const cut = Date.now() - Math.round(months * 30.44) * DAY;
    const before = S.events.length;
    S.events = S.events.filter((e) => e.at >= cut);
    // Daily totals stay, but the per-visitor and per-IP sets inside old days are dropped too.
    const cutDay = ukDay(cut);
    for (const [day, d] of Object.entries(S.days)) if (day < cutDay && (Object.keys(d.v).length || Object.keys(d.ips || {}).length)) {
      d.uniq = Object.keys(d.v).length; d.v = {}; d.nv = {}; d.rv = {}; d.ips = {};
    }
    for (const [did, v] of Object.entries(S.visitors)) if (v.l < cut) delete S.visitors[did];
    const removed = before - S.events.length;
    if (removed) saveSoon();
    S.lastRetention = { at: Date.now(), removed };
    return removed;
  };
  S.setSalesSettings = (o) => {
    if (o && o.usdToGbp !== undefined) { const x = Number(o.usdToGbp); if (isFinite(x) && x > 0 && x < 5) S.settings.usdToGbp = Math.round(x * 1000) / 1000; }
    if (o && o.hostingMonthly !== undefined) { const x = Number(o.hostingMonthly); if (isFinite(x) && x >= 0 && x < 100000) S.settings.hostingMonthly = Math.round(x * 100) / 100; }
    saveSoon();
    return { usdToGbp: S.settings.usdToGbp, hostingMonthly: S.settings.hostingMonthly };
  };
  S.salesSettings = () => ({ usdToGbp: S.settings.usdToGbp, hostingMonthly: S.settings.hostingMonthly });
  S.uniqueVisitorsBetween = (fromDay, toDay) => { const s = new Set(); for (const [day, d] of Object.entries(S.days)) if (day >= fromDay && day <= toDay) for (const did of Object.keys(d.v)) s.add(did); return s.size; };
  S.setRetention = (months) => { S.settings.retentionMonths = Math.max(1, Math.min(60, Math.round(Number(months) || 13))); saveSoon(); return S.settings.retentionMonths; };
  const retTimer = setInterval(() => { try { S.retention(); } catch {} }, 6 * 3600000);
  retTimer.unref?.();
  setTimeout(() => { try { S.retention(); } catch {} }, 20000).unref?.();

  // ---------- summaries ----------
  function rangeDays(n) { const t = ukDay(); const out = []; for (let i = n - 1; i >= 0; i--) out.push(shiftDay(t, -i)); return out; }
  function period(n) {
    const days = rangeDays(n);
    const vis = new Set(), neu = new Set(), ret = new Set();
    const out = { days: n, visitors: 0, newVisitors: 0, returning: 0, pageViews: 0, signUps: 0, signIns: 0, tvOpens: 0, gamesPlayed: 0, games: {}, devices: { phone: 0, tablet: 0, tv: 0 }, peakHour: null, venues: {}, trend: [] };
    const hours = new Array(24).fill(0);
    const devSeen = {};
    for (const day of days) {
      const d = S.days[day];
      const row = { day, visitors: 0, games: 0 };
      if (d) {
        for (const [did, dev] of Object.entries(d.v)) { vis.add(did); devSeen[did] = dev; }
        for (const did of Object.keys(d.nv)) neu.add(did);
        for (const did of Object.keys(d.rv)) ret.add(did);
        row.visitors = Object.keys(d.v).length || d.uniq || 0;
        out.pageViews += d.pv; out.signUps += d.su; out.signIns += d.si; out.tvOpens += d.tv;
        for (const [g, c] of Object.entries(d.gp)) { out.games[g] = (out.games[g] || 0) + c; out.gamesPlayed += c; row.games += c; }
        d.hr.forEach((c, h) => { hours[h] += c; });
        for (const [vn, c] of Object.entries(d.ven || {})) out.venues[vn] = (out.venues[vn] || 0) + c;
      }
      out.trend.push(row);
    }
    out.visitors = vis.size; out.newVisitors = neu.size; out.returning = ret.size;
    for (const did of vis) { const dev = devSeen[did] || "phone"; out.devices[dev] = (out.devices[dev] || 0) + 1; }
    let best = -1; hours.forEach((c, h) => { if (c > best) { best = c; out.peakHour = h; } });
    if (best <= 0) out.peakHour = null;
    out.venues = Object.entries(out.venues).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count]) => ({ name, count }));
    return out;
  }

  S.liveNow = () => {
    const now = Date.now();
    const games = {};
    for (const g of PM_GAMES) games[g] = { game: g, online: 0, rooms: 0, tvs: 0, serverFresh: false };
    for (const v of Object.values(S.visitors)) {
      for (const [g, at] of Object.entries(v.g || {})) if (now - at < LIVE_MS && games[g]) games[g].online++;
    }
    let rooms = 0, tvs = 0, players = 0;
    for (const [g, snap] of Object.entries(S.live)) {
      if (!games[g] || now - snap.at > 120000) continue;
      games[g].serverFresh = true; games[g].rooms = snap.rooms || 0; games[g].tvs = snap.tvs || 0; games[g].serverPlayers = snap.players || 0;
      games[g].online = Math.max(games[g].online, snap.players || 0);
      rooms += snap.rooms || 0; tvs += snap.tvs || 0;
    }
    for (const g of Object.values(games)) players += g.online;
    return { players, rooms, tvs, games: Object.values(games) };
  };

  function insights() {
    const lines = [];
    // Busiest game + weekday/hour slot over the last 30 days.
    const cut = Date.now() - 30 * DAY;
    const slot = {}; const perGame = {};
    const devCount = { phone: 0, tablet: 0, tv: 0 };
    for (const e of S.events) {
      if (e.at < cut) continue;
      if (e.type === "game_start" || e.type === "game_finished" || e.type === "player_joined") {
        const h = ukHour(e.at); const h2 = h - (h % 2);
        const k = e.game + "|" + ukDow(e.at) + "|" + h2;
        slot[k] = (slot[k] || 0) + (e.n || 1);
        perGame[e.game] = (perGame[e.game] || 0) + (e.n || 1);
      }
    }
    const topGame = Object.entries(perGame).sort((a, b) => b[1] - a[1])[0];
    if (topGame) {
      const best = Object.entries(slot).filter(([k]) => k.startsWith(topGame[0] + "|")).sort((a, b) => b[1] - a[1])[0];
      if (best) { const [, dow, h] = best[0].split("|"); const hh = Number(h); lines.push(NAMES[topGame[0]] + " is busiest " + DOW_NAME[DOW[dow]] + " " + fmtHour(hh) + "–" + fmtHour(hh + 2)); }
    }
    // Come-back rate: visitors first seen 7–37 days ago who returned on a later day within 7 days.
    const now = Date.now();
    let cohort = 0, back = 0;
    const daysByDid = {};
    for (const [day, d] of Object.entries(S.days)) for (const did of Object.keys(d.v)) (daysByDid[did] ||= []).push(day);
    for (const [did, v] of Object.entries(S.visitors)) {
      if (v.f > now - 7 * DAY || v.f < now - 37 * DAY) continue;
      cohort++;
      const fd = ukDay(v.f);
      if ((daysByDid[did] || []).some((dd) => dd > fd && dd <= shiftDay(fd, 7))) back++;
    }
    if (cohort >= 3) lines.push(Math.round((back / cohort) * 100) + "% of new players come back within 7 days");
    const p30 = period(30);
    const tot = p30.devices.phone + p30.devices.tablet + p30.devices.tv;
    if (tot > 0) {
      const top = Object.entries(p30.devices).sort((a, b) => b[1] - a[1])[0];
      const word = { phone: "phones", tablet: "tablets", tv: "TVs" }[top[0]];
      lines.push("Most players are on " + word + " (" + Math.round((top[1] / tot) * 100) + "% in the last 30 days)");
    }
    if (p30.peakHour != null) lines.push("Busiest hour across the arcade: " + fmtHour(p30.peakHour) + "–" + fmtHour(p30.peakHour + 1));
    if (!lines.length) lines.push("Not enough visits yet to spot patterns. Check back after a few days of play.");
    return lines;
  }
  const NAMES = { hub: "The Hub", bingo: "Bingo", blackjack: "Blackjack", pontoon: "Pontoon", poker: "Poker", roulette: "Roulette", quiz: "Pub Quiz" };
  function fmtHour(h) { h = ((h % 24) + 24) % 24; const ap = h < 12 ? "am" : "pm"; const x = h % 12 === 0 ? 12 : h % 12; return x + ap; }

  S.summary = () => ({
    ok: true, backend: S.backend, today: ukDay(),
    live: S.liveNow(),
    periods: { today: period(1), d7: period(7), d30: period(30) },
    insights: insights(),
    retention: { months: S.settings.retentionMonths, events: S.events.length, days: Object.keys(S.days).length, last: S.lastRetention || null },
  });

  S.flush = async () => { if (S.timer) { clearTimeout(S.timer); S.timer = null; } if (S.backend === "postgres") await writePg(); else writeFile(); };
  S.status = () => ({ backend: S.backend, dbWanted: S.dbWanted, dbError: S.dbError });
  S._raw = () => ({ events: S.events.length, days: Object.keys(S.days).length });
  return S;
}
