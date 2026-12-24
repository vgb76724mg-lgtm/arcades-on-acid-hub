// All-Games Pass & Party Packs page (local build 24 Dec 2026, JS47)
// Views: shop (/passes), buyer order (/passes?order=ID), guest claim (/claim/CODE or /passes?claim=CODE)

const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n || 0).toLocaleString("en-GB");
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ORDERS_KEY = "aoa_pass_orders_v1";      // buyer's own order ids on this phone
const CREDITED_KEY = "aoa_pass_credited_v1";  // orders/codes already added to this phone's wallet
const GUEST_KEY = "aoa_pass_guest_v1";        // guest pass claimed on this phone
const WALLET_KEY = "aoa_wallet_mock_v1";      // existing Acid Wallet / Bonus Bandit wallet
const SYNC_COOKIE = "aoa_wallet_sync";

const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

let toastTimer = null;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

// ---------- Acid Wallet sync (same key + cross-port cookie the Acid Wallet / Bonus Bandit mock use) ----------
function cookieRead() {
  try {
    const m = document.cookie.match(/(?:^|; )aoa_wallet_sync=([^;]*)/);
    return m ? JSON.parse(decodeURIComponent(m[1])) : null;
  } catch { return null; }
}
function loadWallet() {
  const local = lsGet(WALLET_KEY, null);
  const ck = cookieRead();
  let S;
  if (ck && (!local || (ck.bandit && (ck.bandit.rev || 0) > ((local.bandit && local.bandit.rev) || 0)))) {
    S = Object.assign({}, local || {}, ck);
    if (local && local.hist && !ck.hist) S.hist = local.hist;
  } else S = Object.assign({}, local || {});
  if (typeof S.chips !== "number") S.chips = local ? (Number(local.chips) || 0) : 5000; // wallet default starter balance
  return S;
}
function saveWallet(S) {
  S.bandit = S.bandit || {};
  S.bandit.rev = (S.bandit.rev || 0) + 1;
  S.bandit.savedAt = Date.now();
  lsSet(WALLET_KEY, S);
  try {
    const c = JSON.parse(JSON.stringify(S)); delete c.hist;
    let txt = encodeURIComponent(JSON.stringify(c));
    if (txt.length > 3800) { c.gifts = (c.gifts || []).slice(-6); txt = encodeURIComponent(JSON.stringify(c)); }
    document.cookie = SYNC_COOKIE + "=" + txt + "; path=/; max-age=31536000; SameSite=Lax";
  } catch { /* ignore */ }
}
// Adds chips once per credit id (order id or guest code), so reloading never doubles them.
function creditOnce(creditId, chips, label, passInfo) {
  const done = lsGet(CREDITED_KEY, []);
  const S = loadWallet();
  if (done.includes(creditId)) return { added: false, balance: S.chips };
  S.chips = (Number(S.chips) || 0) + chips;
  S.hist = Array.isArray(S.hist) ? S.hist : [];
  S.hist.unshift({ ic: "🎟️", t: label, d: "Just now", amt: "+" + fmt(chips), k: "c" });
  S.hist = S.hist.slice(0, 14);
  S.allGamesPass = Object.assign({}, S.allGamesPass || {}, passInfo, { funOnly: true, cashOut: false, updatedAt: Date.now() });
  saveWallet(S);
  done.push(creditId);
  lsSet(CREDITED_KEY, done.slice(-100));
  return { added: true, balance: S.chips };
}

// ---------- routing ----------
const pathClaim = (location.pathname.match(/^\/claim\/([^/?#]+)/) || [])[1];
const params = new URLSearchParams(location.search);
const claimCode = pathClaim ? decodeURIComponent(pathClaim) : params.get("claim");
const orderId = params.get("order");

function show(view) {
  for (const v of ["shopView", "orderView", "claimView"]) $(v).hidden = v !== view;
  window.scrollTo(0, 0);
}

// ---------- shop ----------
async function renderShop() {
  show("shopView");
  let cfg;
  try { cfg = await (await fetch("/api/passes/config", { cache: "no-store" })).json(); }
  catch { $("tiers").innerHTML = '<p class="loading">Couldn\'t load the packs. Please refresh.</p>'; return; }
  if (cfg.mode === "demo") {
    $("modeNote").hidden = false;
    $("modeNote").textContent = "Preview mode: try every pack free for now. No payment is taken until card checkout is connected.";
  }
  if (params.get("cancelled") === "1") { $("modeNote").hidden = false; $("modeNote").textContent = "Checkout cancelled. Nothing was charged."; }
  $("tiers").innerHTML = cfg.tiers.map((t) => `
    <article class="tier${t.popular ? " popular" : ""}" data-tier="${esc(t.id)}">
      ${t.popular ? '<div class="ribbon">MOST POPULAR</div>' : ""}
      <h2 class="tier-name">${esc(t.name)}</h2>
      <div class="tier-price"><b>${esc(t.priceLabel)}</b><span>one-off · fun tokens</span></div>
      <ul>${t.perks.map((p) => "<li>" + esc(p) + "</li>").join("")}</ul>
      <button class="btn btn-buy" type="button" data-buy="${esc(t.id)}">Get ${esc(t.name)} · ${esc(t.priceLabel)}</button>
    </article>`).join("");
  $("tiers").querySelectorAll("[data-buy]").forEach((b) => b.addEventListener("click", () => buy(b)));

  const mine = lsGet(ORDERS_KEY, []);
  if (mine.length) {
    $("myOrders").hidden = false;
    $("myOrdersList").innerHTML = mine.slice().reverse().map((o) =>
      '<a href="/passes?order=' + encodeURIComponent(o.id) + '"><span>' + esc(o.name) + '</span><span>' + esc(o.id) + ' ›</span></a>').join("");
  }
}

async function buy(btn) {
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = "Opening…";
  try {
    const r = await fetch("/api/passes/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tier: btn.dataset.buy }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "Checkout failed");
    location.href = j.url;
  } catch (e) {
    btn.disabled = false; btn.textContent = label;
    toast(e.message || "Something went wrong. Please try again.");
  }
}

// ---------- buyer order ----------
let pollTimer = null;
async function renderOrder(id, tries = 0) {
  show("orderView");
  let j;
  try {
    const r = await fetch("/api/passes/order/" + encodeURIComponent(id), { cache: "no-store" });
    j = await r.json();
    if (!r.ok) throw new Error(j.error || "Order not found");
  } catch (e) {
    $("confirmCard").innerHTML = '<div class="tick">🤔</div><h1>Order not found</h1><p>' + esc(e.message) + '</p><a class="btn btn-ghost" href="/passes">See the packs</a>';
    return;
  }
  if (j.status !== "paid") {
    $("confirmCard").innerHTML = '<div class="tick">⏳</div><h1>Confirming your payment…</h1><p>This only takes a moment.</p>';
    if (tries < 20) pollTimer = setTimeout(() => renderOrder(id, tries + 1), 1500);
    else $("confirmCard").innerHTML += '<p class="order-ref">Still waiting. Refresh in a minute, or contact us with order ' + esc(j.orderId) + '.</p>';
    return;
  }
  const credit = creditOnce(j.orderId, j.chips, j.tierName + " · fun chips", { tier: j.tier, orderId: j.orderId });
  const mine = lsGet(ORDERS_KEY, []);
  if (!mine.some((o) => o.id === j.orderId)) { mine.push({ id: j.orderId, name: j.tierName }); lsSet(ORDERS_KEY, mine.slice(-20)); }

  const guests = j.guestPasses || [];
  $("confirmCard").innerHTML = `
    <div class="tick">✅</div>
    <h1>${esc(j.tierName)} unlocked!</h1>
    <p>All Arcades on Acid games are unlocked on your pass.</p>
    <div class="chips-big">+${fmt(j.chips)} fun chips</div>
    <p class="wallet-line">${credit.added ? "Added to your Acid Wallet" : "Already in your Acid Wallet"} · balance ${fmt(credit.balance)} fun chips</p>
    ${guests.length ? "<p>Your <strong>" + guests.length + " guest passes</strong> are ready below.</p>" : ""}
    ${j.mode === "demo" ? '<div class="demo-tag">PREVIEW · NO PAYMENT TAKEN</div>' : ""}
    <p class="order-ref">Order ${esc(j.orderId)}</p>`;

  if (guests.length) {
    $("guestsSection").hidden = false;
    const open = guests.filter((g) => !g.claimed).length;
    $("guestCount").textContent = open + " of " + guests.length + " left to claim";
    $("guestList").innerHTML = guests.map((g) => `
      <div class="guest${g.claimed ? " claimed" : ""}" data-code="${esc(g.code)}">
        <div class="guest-row">
          <div class="guest-qr-thumb">${g.claimed ? "" : '  <img src="' + esc(g.qrUrl) + '" alt="QR for guest pass ' + g.n + '" />'}</div>
          <div class="guest-info">
            <div class="guest-title">Guest Pass ${g.n} · ${fmt(g.chips)} fun chips</div>
            <div class="guest-code">${esc(g.code)}</div>
            <div class="guest-state ${g.claimed ? "done" : "open"}">${g.claimed ? "✓ Claimed" + (g.claimedName ? " by " + esc(g.claimedName) : "") : "Ready to send"}</div>
          </div>
        </div>
        ${g.claimed ? "" : `<div class="guest-actions">
          <button type="button" data-copy="${esc(g.claimUrl)}">🔗 Copy Link</button>
          <button type="button" data-share="${esc(g.claimUrl)}">📨 Text / Share</button>
          <button type="button" class="qr-btn" data-qr="${esc(g.code)}" data-n="${g.n}" data-src="${esc(g.qrUrl)}">▦ Show Big QR</button>
        </div>`}
      </div>`).join("");
    $("guestList").querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => { await copyText(b.dataset.copy); toast("Link copied"); }));
    $("guestList").querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", () => shareLink(b.dataset.share)));
    $("guestList").querySelectorAll("[data-qr]").forEach((b) => b.addEventListener("click", () => openQr(b.dataset.n, b.dataset.qr, b.dataset.src)));
  }
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove(); return ok;
  }
}
async function shareLink(url) {
  const text = "You've been gifted an Arcades on Acid All-Games Guest Pass + 10,000 fun chips! Tap to claim:";
  if (navigator.share) {
    try { await navigator.share({ title: "All-Games Guest Pass", text, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  await copyText(text + " " + url);
  toast("Share not available here, so the invite + link were copied");
}

function openQr(n, code, src) {
  $("qrNum").textContent = n;
  $("qrCodeText").textContent = code;
  $("qrBigImg").src = src + "&big=1";
  $("qrModal").hidden = false;
}
function closeQr() { $("qrModal").hidden = true; }
$("qrClose").addEventListener("click", closeQr);
$("qrDone").addEventListener("click", closeQr);
$("qrModal").addEventListener("click", (e) => { if (e.target === $("qrModal")) closeQr(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeQr(); });

// ---------- guest claim ----------
const LEGAL = '<p class="claim-legal"><strong>Fun only:</strong> chips and Bonus Bandit tokens are strictly fun-only play tokens with zero cash-out, zero real-world money value and no real-money prizes. ' +
  'Guest passes are <strong>one-way gifts</strong>: once claimed, this pass locks to your wallet and can\'t be passed on, transferred or resold.</p>';

async function renderClaim(code) {
  show("claimView");
  const card = $("claimCard");
  let j;
  try {
    const r = await fetch("/api/passes/guest/" + encodeURIComponent(code), { cache: "no-store" });
    j = await r.json();
  } catch { j = { ok: false, state: "error" }; }

  if (!j.ok && j.state === "unknown") {
    card.classList.add("bad");
    card.innerHTML = '<div class="gift">🎟️</div><h1>Guest pass not found</h1><p>Check the link or QR code with the friend who sent it.</p><a class="btn btn-play" href="/">🕹️ Play Games</a>' + LEGAL;
    return;
  }
  if (!j.ok) {
    card.classList.add("bad");
    card.innerHTML = '<div class="gift">📡</div><h1>Couldn\'t check this pass</h1><p>Please refresh in a moment.</p>' + LEGAL;
    return;
  }
  const alreadyMine = (lsGet(GUEST_KEY, null) || {}).code === j.code;
  if (j.state === "claimed") {
    if (alreadyMine) return claimedSuccess(j, loadWallet().chips, true);
    card.classList.add("bad");
    card.innerHTML = '<div class="gift">🔒</div><h1>Already claimed</h1><p>This guest pass has already been claimed. Guest passes are one-way gifts and can only be claimed once.</p><a class="btn btn-play" href="/">🕹️ Play Games</a>' + LEGAL;
    return;
  }
  card.innerHTML = `
    <div class="gift">🎁</div>
    <h1>You've been gifted an All-Games Guest Pass + ${fmt(j.chips)} fun chips!</h1>
    <p>Unlocks every Arcades on Acid cabinet, ready to play.</p>
    <div class="chips-big">+${fmt(j.chips)} fun chips</div>
    <input id="guestName" type="text" maxlength="24" placeholder="Your name (optional)" autocomplete="nickname" />
    <button class="btn btn-play" id="claimBtn" type="button">Claim Pass</button>` + LEGAL;
  $("claimBtn").addEventListener("click", () => doClaim(j.code));
}

async function doClaim(code) {
  const btn = $("claimBtn");
  btn.disabled = true; btn.textContent = "Claiming…";
  const name = ($("guestName") && $("guestName").value) || "";
  let r, j;
  try {
    r = await fetch("/api/passes/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, name }) });
    j = await r.json();
  } catch { btn.disabled = false; btn.textContent = "Claim Pass"; toast("Couldn't reach the server. Try again."); return; }
  if (!r.ok || !j.ok) {
    const card = $("claimCard");
    card.classList.add("bad");
    card.innerHTML = '<div class="gift">🔒</div><h1>Already claimed</h1><p>' + esc(j.error || "This guest pass can't be claimed.") + '</p><a class="btn btn-play" href="/">🕹️ Play Games</a>' + LEGAL;
    return;
  }
  const credit = creditOnce("guest:" + j.code, j.chips, "All-Games Guest Pass · fun chips", { tier: "guest", guestCode: j.code, name: j.name || "" });
  lsSet(GUEST_KEY, { code: j.code, chips: j.chips, name: j.name || "", claimedAt: j.claimedAt });
  claimedSuccess(j, credit.balance, false);
}

function claimedSuccess(j, balance, revisit) {
  const card = $("claimCard");
  card.classList.remove("bad");
  card.innerHTML = `
    <div class="gift">🎉</div>
    <h1>Guest Pass claimed!</h1>
    <p>${revisit ? "This pass is already yours." : "Welcome" + (j.name ? ", " + esc(j.name) : "") + "!"} Your All-Games Guest Pass is locked to this phone's wallet.</p>
    <div class="chips-big">+${fmt(j.chips)} fun chips pre-loaded</div>
    <p class="wallet-line">Acid Wallet balance: ${fmt(balance)} fun chips</p>
    <a class="btn btn-play" href="/">🕹️ Play Games</a>` + LEGAL;
}

if (claimCode) renderClaim(claimCode);
else if (orderId) renderOrder(orderId);
else renderShop();
window.addEventListener("pagehide", () => clearTimeout(pollTimer));
