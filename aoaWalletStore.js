// AOA PERMANENT WALLET STORE (OLL-571, 31 Dec 2026, JS47). Isolated layer.
// Keeps every player's shared wallet on the Hub so it survives restarts and redeploys.
//   * DATABASE_URL (or AOA_WALLET_DB_URL) set -> Postgres (tables made automatically). Paid database ready.
//   * otherwise -> memory, same as before, plus a best-effort local JSON file (AOA_WALLET_FILE, default ./data/aoa-wallets.json).
// If Postgres cannot be reached at start, falls back to memory + file and keeps retrying in the background.
// Free play-money chips only. No cash value, no cash-out.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const PID_RE = /^[a-z0-9]{16,40}$/;
// Keys are compared normalised: lower case, no spaces or dashes. Accepts new short keys (BLUE-FROG-27) and old 24-hex keys.
const KEY_RE = /^[a-z0-9]{6,64}$/;
export function normKey(k) { return String(k || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
const CODE_RE = /^[A-Z0-9]{1,10}-[0-9]{4}$/;

export function normaliseCode(s) {
  let t = String(s || "").toUpperCase().replace(/[\s_]+/g, "").replace(/[\u2010-\u2015]/g, "-");
  if (/^[A-Z0-9]{1,10}[0-9]{4}$/.test(t) && t.indexOf("-") < 0) t = t.slice(0, -4) + "-" + t.slice(-4);
  return CODE_RE.test(t) ? t : "";
}
export function codePrefix(name) {
  const t = String(name || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return t || "PLAYER";
}
export function hashKey(k) { return crypto.createHash("sha256").update("aoa-wallet-key:" + normKey(k)).digest("hex"); }
// Old hex keys were hashed exactly as stored (lower case). Keep accepting them.
export function legacyHashKey(k) { return crypto.createHash("sha256").update("aoa-wallet-key:" + String(k).toLowerCase()).digest("hex"); }
// Short, memorable key: COLOUR-ANIMAL-2 digits, e.g. BLUE-FROG-27 (about 40 x 40 x 90 = 144,000 combinations; restore is rate limited).
const KEY_COLOURS = ["BLUE", "RED", "GOLD", "PINK", "GREEN", "SILVER", "PURPLE", "ORANGE", "BLACK", "WHITE", "LIME", "TEAL", "NAVY", "CORAL", "AMBER", "MINT", "RUBY", "JADE", "GREY", "BROWN", "CREAM", "PEACH", "PLUM", "OLIVE", "IVORY", "CYAN", "INDIGO", "BRONZE", "COPPER", "ROSE", "SAND", "SKY", "LEMON", "CHERRY", "BERRY", "HONEY", "SMOKY", "SNOWY", "SUNNY", "RUSTY"];
const KEY_ANIMALS = ["FROG", "FOX", "OWL", "CAT", "DOG", "BEAR", "LION", "WOLF", "DUCK", "GOAT", "CRAB", "SEAL", "SWAN", "HAWK", "MOLE", "HARE", "DEER", "PUMA", "LYNX", "NEWT", "TOAD", "CROW", "ROBIN", "FINCH", "HERON", "OTTER", "BADGER", "PANDA", "ZEBRA", "HORSE", "SHEEP", "MOUSE", "TIGER", "WHALE", "SHARK", "SQUID", "GECKO", "LLAMA", "CAMEL", "KOALA"];
function newKey() { return KEY_COLOURS[crypto.randomInt(KEY_COLOURS.length)] + "-" + KEY_ANIMALS[crypto.randomInt(KEY_ANIMALS.length)] + "-" + String(crypto.randomInt(10, 100)); }
function newPid() { const a = "abcdefghijkmnpqrstuvwxyz23456789"; let s = ""; const b = crypto.randomBytes(22); for (let i = 0; i < 22; i++) s += a[b[i] % a.length]; return s; }
function safeEq(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }

function blankRecord(pid) {
  return { pid, code: null, keys: [], name: "", ledger: { e: {}, li: {}, fr: {}, fx: 0 }, tables: {}, seq: 0, version: 0, created: Date.now(), at: Date.now() };
}

export async function createWalletStore(opts = {}) {
  const url = String(process.env.AOA_WALLET_DB_URL || process.env.DATABASE_URL || "").trim();
  const file = opts.file || process.env.AOA_WALLET_FILE || path.join(process.cwd(), "data", "aoa-wallets.json");
  const store = {
    backend: "memory+file",
    dbWanted: !!url,
    dbError: "",
    file,
    mem: new Map(),
    pool: null,
    chains: new Map(),
    fileTimer: null,
  };

  // ---------- file (best effort) ----------
  function loadFile() {
    try {
      if (!fs.existsSync(file)) return;
      const j = JSON.parse(fs.readFileSync(file, "utf8"));
      const w = j && j.wallets && typeof j.wallets === "object" ? j.wallets : {};
      for (const pid of Object.keys(w)) if (PID_RE.test(pid) && w[pid] && typeof w[pid] === "object") store.mem.set(pid, Object.assign(blankRecord(pid), w[pid]));
    } catch (e) { /* unreadable file: start empty, never crash */ }
  }
  function saveFileSoon() {
    if (store.backend === "postgres" || store.fileTimer) return;
    store.fileTimer = setTimeout(() => {
      store.fileTimer = null;
      try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const wallets = {}; for (const [k, v] of store.mem) wallets[k] = v;
        const tmp = file + ".tmp";
        fs.writeFileSync(tmp, JSON.stringify({ v: 1, savedAt: new Date().toISOString(), wallets }), "utf8");
        fs.renameSync(tmp, file);
      } catch (e) { /* read-only disk: memory still works */ }
    }, 250);
  }
  loadFile();

  // ---------- postgres ----------
  async function connectPg() {
    const pg = await import("pg");
    const Pool = pg.default ? pg.default.Pool : pg.Pool;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || /sslmode=disable/.test(url);
    const pool = new Pool({ connectionString: url, max: 4, ssl: local ? false : { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 });
    pool.on("error", () => {});
    await pool.query(`CREATE TABLE IF NOT EXISTS aoa_wallets (
      pid TEXT PRIMARY KEY,
      code TEXT UNIQUE,
      name TEXT NOT NULL DEFAULT '',
      keys JSONB NOT NULL DEFAULT '[]'::jsonb,
      data JSONB NOT NULL,
      version INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await pool.query("CREATE INDEX IF NOT EXISTS aoa_wallets_code_idx ON aoa_wallets (code)");
    await pool.query("ALTER TABLE aoa_wallets ADD COLUMN IF NOT EXISTS remember_hash TEXT");
    await pool.query("CREATE INDEX IF NOT EXISTS aoa_wallets_remember_idx ON aoa_wallets (remember_hash)");
    store.pool = pool;
    store.backend = "postgres";
    store.dbError = "";
    // Carry over anything saved in the local file before the database existed (never overwrites a database row).
    for (const rec of store.mem.values()) {
      await pool.query("INSERT INTO aoa_wallets (pid, code, name, keys, data, version) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (pid) DO NOTHING",
        [rec.pid, rec.code, rec.name || "", JSON.stringify(rec.keys || []), JSON.stringify(rec), rec.version || 0]);
    }
  }
  if (url) {
    try { await connectPg(); }
    catch (e) {
      store.dbError = String(e && e.message || e).slice(0, 200);
      const retry = setInterval(() => { connectPg().then(() => clearInterval(retry)).catch((e2) => { store.dbError = String(e2 && e2.message || e2).slice(0, 200); }); }, 30000);
      retry.unref?.();
    }
  }

  function rowToRec(row) {
    const rec = Object.assign(blankRecord(row.pid), row.data || {});
    rec.pid = row.pid; rec.code = row.code; rec.name = row.name || rec.name || "";
    rec.keys = Array.isArray(row.keys) ? row.keys : [];
    rec.version = row.version || 0;
    return rec;
  }

  // Run fn(rec) with exclusive access to this pid. fn may change rec; return value is passed back.
  // Return { skip: true } from fn to avoid saving.
  async function withRecord(pid, fn, create = true) {
    if (!PID_RE.test(pid)) throw new Error("bad pid");
    if (store.backend === "postgres") {
      const c = await store.pool.connect();
      try {
        await c.query("BEGIN");
        if (create) await c.query("INSERT INTO aoa_wallets (pid, data) VALUES ($1, $2) ON CONFLICT (pid) DO NOTHING", [pid, JSON.stringify(blankRecord(pid))]);
        const r = await c.query("SELECT * FROM aoa_wallets WHERE pid = $1 FOR UPDATE", [pid]);
        if (!r.rows.length) { await c.query("ROLLBACK"); return { missing: true }; }
        const rec = rowToRec(r.rows[0]);
        const before = JSON.stringify(rec);
        const out = await fn(rec);
        if (!(out && out.skip) && JSON.stringify(rec) !== before) {
          rec.version = (rec.version || 0) + 1; rec.at = Date.now();
          await c.query("UPDATE aoa_wallets SET code=$2, name=$3, keys=$4, data=$5, version=$6, updated_at=now(), remember_hash=$7 WHERE pid=$1",
            [pid, rec.code, rec.name || "", JSON.stringify(rec.keys || []), JSON.stringify(rec), rec.version, rec.remember && !rec.remember.off ? rec.remember.h : null]);
        }
        await c.query("COMMIT");
        return { rec, out };
      } catch (e) { try { await c.query("ROLLBACK"); } catch {} throw e; }
      finally { c.release(); }
    }
    // memory: serialise per pid so two requests never interleave
    const prev = store.chains.get(pid) || Promise.resolve();
    let release; const gate = new Promise((r) => { release = r; });
    store.chains.set(pid, prev.then(() => gate));
    await prev;
    try {
      let rec = store.mem.get(pid);
      if (!rec && !create) return { missing: true };
      if (!rec) { rec = blankRecord(pid); store.mem.set(pid, rec); }
      const before = JSON.stringify(rec);
      const out = await fn(rec);
      if (!(out && out.skip) && JSON.stringify(rec) !== before) { rec.version = (rec.version || 0) + 1; rec.at = Date.now(); saveFileSoon(); }
      return { rec, out };
    } finally { release(); if (store.chains.get(pid) === gate) store.chains.delete(pid); }
  }

  async function findByCode(code) {
    if (!code) return null;
    if (store.backend === "postgres") {
      const r = await store.pool.query("SELECT * FROM aoa_wallets WHERE code = $1", [code]);
      return r.rows.length ? rowToRec(r.rows[0]) : null;
    }
    for (const rec of store.mem.values()) if (rec.code === code) return rec;
    return null;
  }
  async function codeTaken(code) { return !!(await findByCode(code)); }
  async function freshCode(name) {
    const pre = codePrefix(name);
    for (let i = 0; i < 60; i++) {
      const c = pre + "-" + String(crypto.randomInt(0, 10000)).padStart(4, "0");
      if (!(await codeTaken(c))) return c;
    }
    return pre + "-" + String(crypto.randomInt(0, 10000)).padStart(4, "0");
  }
  async function allRecords() {
    if (store.backend === "postgres") { const r = await store.pool.query("SELECT * FROM aoa_wallets"); return r.rows.map(rowToRec); }
    return Array.from(store.mem.values());
  }

  store.findByRemember = async (h) => {
    if (!h) return null;
    if (store.backend === 'postgres') {
      const r = await store.pool.query('SELECT * FROM aoa_wallets WHERE remember_hash = $1', [h]);
      return r.rows.length ? rowToRec(r.rows[0]) : null;
    }
    for (const rec of store.mem.values()) if (rec.remember && !rec.remember.off && rec.remember.h === h) return rec;
    return null;
  };
  store.PID_RE = PID_RE; store.KEY_RE = KEY_RE;
  store.withRecord = withRecord;
  store.findByCode = findByCode;
  store.freshCode = freshCode;
  store.allRecords = allRecords;
  store.newKey = newKey;
  store.newPid = newPid;
  store.safeEq = safeEq;
  store.deleteRecords = async (pids) => {
    let n = 0;
    for (const pid of pids) {
      if (!PID_RE.test(pid)) continue;
      if (store.backend === "postgres") { const r = await store.pool.query("DELETE FROM aoa_wallets WHERE pid = $1", [pid]); n += r.rowCount || 0; }
      else if (store.mem.delete(pid)) n++;
    }
    if (store.backend !== "postgres" && n) saveFileSoon();
    return n;
  };
  store.status = async () => {
    const all = await allRecords();
    return { backend: store.backend, permanent: store.backend === "postgres", dbWanted: store.dbWanted, dbError: store.dbError, wallets: all.length, withCode: all.filter((r) => r.code).length };
  };
  store.flush = () => { if (store.fileTimer) { clearTimeout(store.fileTimer); store.fileTimer = null; } if (store.backend !== "postgres") { try { fs.mkdirSync(path.dirname(file), { recursive: true }); const wallets = {}; for (const [k, v] of store.mem) wallets[k] = v; fs.writeFileSync(file, JSON.stringify({ v: 1, wallets }), "utf8"); } catch {} } };
  return store;
}
