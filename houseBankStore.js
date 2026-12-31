// AOA HOUSE BANK STORE (31 Dec 2026, JS47). Isolated layer.
// Keeps the house's fun-token results per game, per table and per day.
//   * DATABASE_URL (or AOA_WALLET_DB_URL) set -> Postgres (tables made automatically).
//   * otherwise -> memory plus a best-effort local JSON file (AOA_HOUSE_BANK_FILE, default ./data/aoa-house-bank.json).
// Fun play tokens only. No cash value, no cash-out.
import fs from "node:fs";
import path from "node:path";

export const HB_GAMES = ["blackjack", "roulette", "pontoon", "poker", "bingo"];

export function ukDay(ms = Date.now()) {
  // en-CA gives YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}
function shiftDay(day, n) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const blank = () => ({ hands: 0, staked: 0, payout: 0 });
function add(t, r) { t.hands += r.hands; t.staked += r.staked; t.payout += r.payout; }
function view(t) {
  const net = t.staked - t.payout;
  return { hands: t.hands, staked: t.staked, payout: t.payout, net, hold: t.staked > 0 ? Math.round((net / t.staked) * 1000) / 10 : null };
}

export async function createHouseBankStore(opts = {}) {
  const url = String(process.env.AOA_WALLET_DB_URL || process.env.DATABASE_URL || "").trim();
  const file = opts.file || process.env.AOA_HOUSE_BANK_FILE || path.join(process.cwd(), "data", "aoa-house-bank.json");
  const S = { backend: "memory+file", dbWanted: !!url, dbError: "", pool: null, file,
    totals: new Map(), seen: new Map(), timer: null, chain: Promise.resolve() };
  const key = (kind, game, sub, day) => [kind, game, sub || "", day || ""].join("|");

  function bump(kind, game, sub, day, r) {
    const k = key(kind, game, sub, day);
    const t = S.totals.get(k) || { kind, game, sub: sub || "", day: day || "", ...blank() };
    add(t, r); S.totals.set(k, t); return t;
  }

  // ---------- file ----------
  function loadFile() {
    try {
      if (!fs.existsSync(file)) return;
      const j = JSON.parse(fs.readFileSync(file, "utf8"));
      for (const t of j.totals || []) if (t && t.kind && t.game) S.totals.set(key(t.kind, t.game, t.sub, t.day), { ...blank(), ...t });
      for (const [id, at] of Object.entries(j.seen || {})) S.seen.set(id, at);
    } catch { /* unreadable: start empty */ }
  }
  function writeFile() {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify({ v: 1, savedAt: new Date().toISOString(), totals: [...S.totals.values()], seen: Object.fromEntries(S.seen) }), "utf8");
      fs.renameSync(tmp, file);
    } catch { /* read-only disk: memory still works */ }
  }
  function saveSoon() {
    if (S.backend === "postgres" || S.timer) return;
    S.timer = setTimeout(() => { S.timer = null; writeFile(); }, 200);
  }
  loadFile();

  // ---------- postgres ----------
  async function connectPg() {
    const pg = await import("pg");
    const Pool = pg.default ? pg.default.Pool : pg.Pool;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || /sslmode=disable/.test(url);
    const pool = new Pool({ connectionString: url, max: 3, ssl: local ? false : { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 });
    pool.on("error", () => {});
    await pool.query(`CREATE TABLE IF NOT EXISTS aoa_house_bank (
      kind TEXT NOT NULL, game TEXT NOT NULL, sub TEXT NOT NULL DEFAULT '', day TEXT NOT NULL DEFAULT '',
      hands BIGINT NOT NULL DEFAULT 0, staked BIGINT NOT NULL DEFAULT 0, payout BIGINT NOT NULL DEFAULT 0,
      PRIMARY KEY (kind, game, sub, day))`);
    await pool.query(`CREATE TABLE IF NOT EXISTS aoa_house_bank_seen (id TEXT PRIMARY KEY, at BIGINT NOT NULL)`);
    // Carry over file totals if the database is still empty.
    const c = await pool.query("SELECT count(*)::int AS n FROM aoa_house_bank");
    if (c.rows[0].n === 0) {
      for (const t of S.totals.values()) await pool.query("INSERT INTO aoa_house_bank (kind, game, sub, day, hands, staked, payout) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING", [t.kind, t.game, t.sub, t.day, t.hands, t.staked, t.payout]);
      for (const [id, at] of S.seen) await pool.query("INSERT INTO aoa_house_bank_seen (id, at) VALUES ($1,$2) ON CONFLICT DO NOTHING", [id, at]);
    }
    S.pool = pool; S.backend = "postgres"; S.dbError = "";
  }
  if (url) {
    try { await connectPg(); }
    catch (e) {
      S.dbError = String(e && e.message || e).slice(0, 200);
      const retry = setInterval(() => { connectPg().then(() => clearInterval(retry)).catch((e2) => { S.dbError = String(e2 && e2.message || e2).slice(0, 200); }); }, 30000);
      retry.unref?.();
    }
  }

  async function pgBump(c, kind, game, sub, day, r) {
    await c.query(`INSERT INTO aoa_house_bank (kind, game, sub, day, hands, staked, payout) VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (kind, game, sub, day) DO UPDATE SET hands = aoa_house_bank.hands + EXCLUDED.hands, staked = aoa_house_bank.staked + EXCLUDED.staked, payout = aoa_house_bank.payout + EXCLUDED.payout`,
      [kind, game, sub || "", day || "", r.hands, r.staked, r.payout]);
  }

  function pruneSeenMem() {
    if (S.seen.size < 20000) return;
    const cut = Date.now() - 3 * 86400000;
    for (const [id, at] of S.seen) if (at < cut) S.seen.delete(id);
  }

  /** Apply a batch of clean reports. Returns how many were new (duplicates by id are skipped). */
  S.addReports = async (reports) => {
    let added = 0, dup = 0;
    if (S.backend === "postgres") {
      const c = await S.pool.connect();
      try {
        await c.query("BEGIN");
        for (const r of reports) {
          const ins = await c.query("INSERT INTO aoa_house_bank_seen (id, at) VALUES ($1,$2) ON CONFLICT DO NOTHING", [r.id, Date.now()]);
          if (!ins.rowCount) { dup++; continue; }
          const day = ukDay(r.at);
          await pgBump(c, "game", r.game, "", "", r);
          await pgBump(c, "gameday", r.game, "", day, r);
          await pgBump(c, "table", r.game, r.table, "", r);
          await pgBump(c, "tableday", r.game, r.table, day, r);
          if (r.houseCut > 0) {
            const cut = { hands: 0, staked: r.houseCut, payout: 0 };
            await pgBump(c, "cut", r.game, "", "", cut);
            await pgBump(c, "cutday", r.game, "", day, cut);
          }
          added++;
        }
        await c.query("DELETE FROM aoa_house_bank_seen WHERE at < $1", [Date.now() - 7 * 86400000]);
        await c.query("COMMIT");
      } catch (e) { try { await c.query("ROLLBACK"); } catch {} throw e; }
      finally { c.release(); }
      return { added, dup };
    }
    const run = async () => {
      for (const r of reports) {
        if (S.seen.has(r.id)) { dup++; continue; }
        S.seen.set(r.id, Date.now());
        const day = ukDay(r.at);
        bump("game", r.game, "", "", r);
        bump("gameday", r.game, "", day, r);
        bump("table", r.game, r.table, "", r);
        bump("tableday", r.game, r.table, day, r);
        if (r.houseCut > 0) {
          const cut = { hands: 0, staked: r.houseCut, payout: 0 };
          bump("cut", r.game, "", "", cut);
          bump("cutday", r.game, "", day, cut);
        }
        added++;
      }
      pruneSeenMem();
      if (added) saveSoon();
    };
    S.chain = S.chain.then(run, run);
    await S.chain;
    return { added, dup };
  };

  async function allRows() {
    if (S.backend === "postgres") {
      const r = await S.pool.query("SELECT kind, game, sub, day, hands, staked, payout FROM aoa_house_bank");
      return r.rows.map((x) => ({ ...x, hands: Number(x.hands), staked: Number(x.staked), payout: Number(x.payout) }));
    }
    return [...S.totals.values()];
  }

  S.summary = async () => {
    const rows = await allRows();
    const today = ukDay();
    const days = []; for (let i = 6; i >= 0; i--) days.push(shiftDay(today, -i));
    const games = {};
    const get = (g) => (games[g] ||= { game: g, all: blank(), today: blank(), trend: Object.fromEntries(days.map((d) => [d, 0])), tables: [] });
    for (const g of HB_GAMES) get(g);
    for (const r of rows) {
      const g = get(r.game);
      if (r.kind === "cut") { g.houseCut = (g.houseCut || 0) + r.staked; }
      else if (r.kind === "cutday" && r.day === today) { g.houseCutToday = (g.houseCutToday || 0) + r.staked; }
      if (r.kind === "game") add(g.all, r);
      else if (r.kind === "gameday" && r.day === today) add(g.today, r);
      if (r.kind === "gameday" && days.includes(r.day)) g.trend[r.day] += r.staked - r.payout;
      if (r.kind === "table") g.tables.push({ table: r.sub, ...view(r) });
    }
    const tot = { today: blank(), all: blank() };
    const trend = Object.fromEntries(days.map((d) => [d, 0]));
    const list = Object.values(games).map((g) => {
      add(tot.today, g.today); add(tot.all, g.all);
      for (const d of days) trend[d] += g.trend[d];
      g.tables.sort((a, b) => b.hands - a.hands);
      return { game: g.game, today: view(g.today), all: view(g.all), ...(g.game === "bingo" ? { houseCut: g.houseCut || 0, houseCutToday: g.houseCutToday || 0 } : {}), trend: days.map((d) => ({ day: d, net: g.trend[d] })), tables: g.tables.slice(0, 12) };
    });
    return { ok: true, backend: S.backend, today, totals: { today: view(tot.today), all: view(tot.all) }, trend: days.map((d) => ({ day: d, net: trend[d] })), games: list };
  };
  S.flush = () => { if (S.timer) { clearTimeout(S.timer); S.timer = null; } if (S.backend !== "postgres") writeFile(); };
  S.status = () => ({ backend: S.backend, dbWanted: S.dbWanted, dbError: S.dbError });
  return S;
}
