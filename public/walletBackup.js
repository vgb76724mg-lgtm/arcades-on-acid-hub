// Arcades on Acid Hub — "Move / Back Up Wallet" inside the Profile & Acid Wallet window (25 Dec 2026, local, JS47).
// Day to day: the phone is recognised automatically from localStorage (+ sync cookies) — no password, no sign-in.
// New phone / cleared browser: copy a Backup Link (?wallet=<code>) or the Backup Code, paste it into
// "Restore on this phone" (or just open the link) and the wallet comes straight back.
// Owner unlock is deliberately NOT carried in a backup (owner-safe): it stays on the owner phone / PIN.
import { loadWallet, saveWallet, saveProfile, getProfile, cleanName, fmtChips } from "/aoaProfile.js";

const PROFILE_KEY = "aoa_wallet_profile_v1";
const isTv = location.pathname.startsWith("/tv") || new URLSearchParams(location.search).get("tv") === "1";

const CSS = `
.wbSec{margin-top:12px;padding:10px;border-radius:14px;border:2px dashed #ffd23f;background:#ffffff0d;text-align:left}
.wbSec h3{margin:0 0 4px;font-size:16px;color:#ffd23f;text-align:center}
.wbSec p{margin:0 0 8px;font-size:12px;opacity:.85;text-align:center;line-height:1.3}
.wbRow{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.wbSec button{min-height:42px;padding:6px 12px;border-radius:12px;border:2px solid #fff;font-weight:900;font-size:14px;cursor:pointer;background:#18c3b8;color:#06121a}
.wbSec .wbGold{background:linear-gradient(180deg,#ffe066,#ffb300);color:#3a2208}
.wbOut{margin-top:8px}
.wbOut[hidden]{display:none}
.wbSec label{display:block;font-weight:800;font-size:12.5px;margin:6px 0 3px;text-align:left}
.wbSec textarea,.wbSec input[type=text]{width:100%;box-sizing:border-box;font-size:16px;padding:8px;border-radius:10px;border:2px solid #18c3b8;background:#fff;color:#111}
.wbSec textarea{font-family:ui-monospace,Menlo,monospace;font-size:12px;resize:none;word-break:break-all}
.wbMsg{min-height:1.2em;margin-top:6px;font-weight:800;font-size:13px;text-align:center;color:#7cf06b}
.wbMsg.bad{color:#ffb3c7}
.wbRestore{margin-top:10px;border-top:1px solid #ffffff33;padding-top:8px}
`;

// ---------- encoding ----------
const b64urlFromBytes = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const bytesFromB64url = (str) => { let s = str.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const bin = atob(s); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
async function deflate(bytes) {
  if (typeof CompressionStream !== "function") return null;
  const cs = new CompressionStream("deflate-raw");
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(cs)).arrayBuffer();
  return new Uint8Array(buf);
}
async function inflate(bytes) {
  const ds = new DecompressionStream("deflate-raw");
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  return new Uint8Array(buf);
}
function checksum(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0; return h.toString(36); }

const lsJson = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : null; } catch { return null; } };

function snapshot() {
  const w = loadWallet();
  const p = lsJson(PROFILE_KEY) || {};
  const prof = getProfile();
  const wallet = JSON.parse(JSON.stringify(w));
  const profile = JSON.parse(JSON.stringify(p));
  delete profile.owner; // owner-safe: never carried in a backup
  if (!profile.playerName && prof.name) profile.playerName = prof.name;
  if (!profile.sprite) profile.sprite = prof.sprite;
  if (!profile.selfie && prof.selfie) { profile.selfie = prof.selfie; profile.useSelfie = true; }
  return { v: 1, t: Date.now(), p: profile, w: wallet };
}

async function makeCode() {
  const snap = snapshot();
  const json = JSON.stringify(snap);
  const raw = new TextEncoder().encode(json);
  const z = await deflate(raw).catch(() => null);
  const body = z && z.length < raw.length ? "Z" + b64urlFromBytes(z) : "J" + b64urlFromBytes(raw);
  return body + "." + checksum(json);
}

async function decodeCode(input) {
  let s = String(input || "").trim();
  if (!s) throw new Error("Paste your backup link or code first 🙂");
  // Accept a full link (?wallet=... or #wallet=...), or the bare code.
  const m = s.match(/[?#&]wallet=([^&#\s]+)/);
  if (m) s = decodeURIComponent(m[1]);
  s = s.replace(/\s+/g, "");
  const dot = s.lastIndexOf(".");
  if (dot < 2) throw new Error("That doesn't look like a wallet backup code.");
  const body = s.slice(0, dot), sum = s.slice(dot + 1);
  const kind = body[0];
  let bytes = bytesFromB64url(body.slice(1));
  if (kind === "Z") bytes = await inflate(bytes);
  else if (kind !== "J") throw new Error("That doesn't look like a wallet backup code.");
  const json = new TextDecoder().decode(bytes);
  if (checksum(json) !== sum) throw new Error("That backup code looks incomplete — copy the whole link or code.");
  const snap = JSON.parse(json);
  if (!snap || snap.v !== 1 || typeof snap.w !== "object" || !snap.w) throw new Error("That backup code isn't a wallet backup.");
  return snap;
}

function restoreSnap(snap) {
  const wasOwner = getProfile().owner === true;
  const w = Object.assign({}, snap.w);
  w.bandit = Object.assign({}, w.bandit || {});
  saveWallet(w);
  const p = snap.p || {};
  let name = cleanName(p.playerName || w.playerName || "");
  if (!name) name = "Player";
  const useSelfie = !!p.selfie && p.useSelfie !== false;
  const res = saveProfile({ name, sprite: p.sprite || w.sprite, selfie: p.selfie || undefined, useSelfie, owner: wasOwner });
  if (!res.ok && res.reserved) {
    // Reserved owner name on a phone that isn't the owner phone: keep the wallet, ask for a new name.
    saveProfile({ name: "Player", sprite: p.sprite || w.sprite, selfie: p.selfie || undefined, useSelfie, owner: false });
  }
  try { window.dispatchEvent(new CustomEvent("aoa-profile-change")); } catch {}
  return getProfile();
}

function stripUrl() {
  try {
    const u = new URL(location.href);
    let changed = false;
    if (u.searchParams.has("wallet")) { u.searchParams.delete("wallet"); changed = true; }
    if (/[#&]wallet=/.test(u.hash)) { u.hash = u.hash.replace(/^#wallet=[^&]*&?/, "").replace(/&wallet=[^&]*/, ""); changed = true; }
    if (changed) history.replaceState(history.state, "", u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "") + (u.hash && u.hash !== "#" ? u.hash : ""));
  } catch {}
}

function urlCode() {
  try {
    const q = new URLSearchParams(location.search).get("wallet");
    if (q) return q;
    const h = location.hash.match(/[#&]wallet=([^&]+)/);
    return h ? decodeURIComponent(h[1]) : null;
  } catch { return null; }
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  try {
    const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok;
  } catch { return false; }
}

// ---------- UI inside the Profile / Acid Wallet window ----------
let pendingMsg = null; // message to show after a link restore

function buildSection() {
  const sec = document.createElement("div");
  sec.className = "wbSec"; sec.id = "walletBackup"; sec.dataset.testid = "wallet-backup";
  sec.innerHTML = '<h3>📲 Move / Back Up Wallet</h3>' +
    '<p>This phone remembers you automatically — no password. Moving phones or cleared your browser? Save a backup.</p>' +
    '<div class="wbRow"><button type="button" class="wbGold" id="wbCopyLink" data-testid="wallet-backup-copy">🔗 Copy Backup Link</button></div>' +
    '<div class="wbOut" id="wbOut" hidden>' +
      '<label for="wbLink">Backup link</label><textarea id="wbLink" rows="2" readonly></textarea>' +
      '<label for="wbCode">Backup code</label><textarea id="wbCode" rows="2" readonly></textarea>' +
      '<div class="wbRow" style="margin-top:6px"><button type="button" id="wbCopyCode">Copy code</button></div>' +
    '</div>' +
    '<div class="wbRestore">' +
      '<label for="wbRestoreIn">Restore on this phone</label>' +
      '<input type="text" id="wbRestoreIn" data-testid="wallet-restore-input" placeholder="Paste backup link or code" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<div class="wbRow" style="margin-top:6px"><button type="button" id="wbRestoreBtn" data-testid="wallet-restore-btn">♻️ Restore wallet</button></div>' +
    '</div>' +
    '<div class="wbMsg" id="wbMsg" role="status"></div>';
  const msg = (t, bad) => { const m = sec.querySelector("#wbMsg"); m.textContent = t || ""; m.classList.toggle("bad", !!bad); };
  sec.querySelector("#wbCopyLink").onclick = async () => {
    try {
      const code = await makeCode();
      const link = location.origin + "/?wallet=" + encodeURIComponent(code);
      sec.querySelector("#wbOut").hidden = false;
      sec.querySelector("#wbLink").value = link;
      sec.querySelector("#wbCode").value = code;
      const ok = await copyText(link);
      msg(ok ? "Copied! Text this link to yourself" : "Copy this link or code below and text it to yourself");
    } catch { msg("Sorry, couldn't make a backup on this phone.", true); }
  };
  sec.querySelector("#wbCopyCode").onclick = async () => {
    const ok = await copyText(sec.querySelector("#wbCode").value);
    msg(ok ? "Backup code copied! Text it to yourself" : "Select the code above and copy it");
  };
  const doRestore = async () => {
    try {
      const snap = await decodeCode(sec.querySelector("#wbRestoreIn").value);
      const prof = restoreSnap(snap);
      msg("Wallet restored ✓ " + prof.name + " · 🪙 " + fmtChips(prof.chips));
      setTimeout(() => location.reload(), 900);
    } catch (e) { msg(e && e.message ? e.message : "Couldn't read that backup.", true); }
  };
  sec.querySelector("#wbRestoreBtn").onclick = doRestore;
  sec.querySelector("#wbRestoreIn").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doRestore(); } });
  if (pendingMsg) { msg(pendingMsg.text, pendingMsg.bad); pendingMsg = null; }
  return sec;
}

function ensureSection() {
  const modal = document.getElementById("hwModal");
  if (!modal || modal.hidden) return;
  const card = modal.querySelector(".hwCard");
  if (!card || card.querySelector("#walletBackup")) return;
  card.appendChild(buildSection());
}

async function boot() {
  if (isTv) return;
  const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);

  const code = urlCode();
  if (code) {
    try {
      const snap = await decodeCode(code);
      const prof = restoreSnap(snap);
      pendingMsg = { text: "Wallet restored ✓ " + prof.name + " · 🪙 " + fmtChips(prof.chips), bad: false };
    } catch (e) {
      pendingMsg = { text: e && e.message ? e.message : "Couldn't read that backup link.", bad: true };
    }
    stripUrl();
    if (window.__aoaHubWallet) window.__aoaHubWallet.openModal();
  }

  const modal = document.getElementById("hwModal");
  if (modal) {
    new MutationObserver(ensureSection).observe(modal, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    ensureSection();
  }
  window.__aoaWalletBackup = { makeCode, decodeCode, snapshot };
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
