import { createAoaAudio, mountVolumePill } from "/aoaFairground.js?v=wins1";
const $ = (id) => document.getElementById(id);

const isTvMode = window.location.pathname.startsWith("/tv") || new URLSearchParams(window.location.search).get("tv") === "1";
let config = { hubTitle: "ARCADES ON ACID", hubSubtitle: "", games: [] };
let currentFilter = "all";
let ownerPinSession = "";
let activeModalGameId = null;

const EMBLEMS = {
  kart: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <defs><linearGradient id="kg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff2e63"/><stop offset="100%" stop-color="#ffb703"/></linearGradient></defs>
    <circle cx="60" cy="60" r="52" fill="#180d2e" stroke="url(#kg)" stroke-width="5"/>
    <path d="M18 76 L32 54 L66 48 L92 58 L102 74 L94 82 L26 82 Z" fill="url(#kg)" stroke="#fff" stroke-width="2.5"/>
    <rect x="44" y="38" width="22" height="14" rx="5" fill="#fff"/>
    <circle cx="36" cy="82" r="12" fill="#111" stroke="#ffd166" stroke-width="4"/>
    <circle cx="84" cy="82" r="12" fill="#111" stroke="#ffd166" stroke-width="4"/>
    <path d="M26 28 h10 v10 h-10 z M46 28 h10 v10 h-10 z M66 28 h10 v10 h-10 z M36 38 h10 v8 h-10 z M56 38 h10 v8 h-10 z" fill="#fff" opacity=".85"/>
  </svg>`,
  neonquiz: `<svg viewBox="0 0 120 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="nqBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0b33"/><stop offset="1" stop-color="#070414"/></linearGradient><linearGradient id="nqNeon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff3fd1"/><stop offset="1" stop-color="#2df3ff"/></linearGradient></defs><rect x="6" y="4" width="108" height="64" rx="12" fill="url(#nqBg)" stroke="url(#nqNeon)" stroke-width="3"/><path d="M12 10h96" stroke="#ff3fd1" stroke-width="1.5" opacity=".7"/><text x="60" y="24" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="13" fill="#ff3fd1" stroke="#ffd0f5" stroke-width=".4">NEON PUB QUIZ</text><g font-family="system-ui,sans-serif" font-weight="900" font-size="9" text-anchor="middle"><rect x="14" y="31" width="44" height="14" rx="7" fill="#120a24" stroke="#ff3fd1" stroke-width="1.6"/><circle cx="21" cy="38" r="4.5" fill="#ff3fd1"/><text x="21" y="41" fill="#fff" font-size="6">A</text><rect x="62" y="31" width="44" height="14" rx="7" fill="#120a24" stroke="#2df3ff" stroke-width="1.6"/><circle cx="69" cy="38" r="4.5" fill="#2df3ff"/><text x="69" y="41" fill="#04121a" font-size="6">B</text><rect x="14" y="49" width="44" height="14" rx="7" fill="#120a24" stroke="#ffc23d" stroke-width="1.6"/><circle cx="21" cy="56" r="4.5" fill="#ffc23d"/><text x="21" y="59" fill="#2a1a00" font-size="6">C</text><rect x="62" y="49" width="44" height="14" rx="7" fill="#0f4a22" stroke="#7dff6b" stroke-width="1.8"/><circle cx="69" cy="56" r="4.5" fill="#7dff6b"/><text x="69" y="59" fill="#04160a" font-size="6">D</text></g></svg>`,
  blackjack: `<svg viewBox="0 0 120 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="bjFelt" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#27a05f"/><stop offset="1" stop-color="#0b3a24"/></radialGradient></defs><rect x="4" y="3" width="112" height="66" rx="16" fill="#5a3416"/><rect x="8" y="7" width="104" height="58" rx="13" fill="url(#bjFelt)" stroke="#f3dc9a" stroke-width="1.5"/><g transform="rotate(-16 44 40)"><rect x="30" y="20" width="28" height="40" rx="4" fill="#fffdf6" stroke="#d8c89a" stroke-width="1"/><text x="34" y="31" font-family="Georgia,serif" font-weight="900" font-size="10" fill="#c41230">7</text><text x="44" y="47" text-anchor="middle" font-size="15" fill="#c41230">♥</text></g><g transform="rotate(0 60 38)"><rect x="46" y="16" width="28" height="40" rx="4" fill="#fffdf6" stroke="#d8c89a" stroke-width="1"/><text x="50" y="27" font-family="Georgia,serif" font-weight="900" font-size="10" fill="#111">A</text><text x="60" y="43" text-anchor="middle" font-size="15" fill="#111">♠</text></g><g transform="rotate(16 76 40)"><rect x="62" y="20" width="28" height="40" rx="4" fill="#fffdf6" stroke="#d8c89a" stroke-width="1"/><text x="66" y="31" font-family="Georgia,serif" font-weight="900" font-size="10" fill="#c41230">K</text><text x="76" y="47" text-anchor="middle" font-size="15" fill="#c41230">♦</text></g><circle cx="24" cy="54" r="7" fill="#f5c542" stroke="#fff1b0" stroke-width="1.5"/><circle cx="24" cy="54" r="4" fill="none" stroke="#b8860b" stroke-width="1"/><circle cx="98" cy="20" r="7" fill="#ff2d55" stroke="#ffd0da" stroke-width="1.5"/><circle cx="98" cy="20" r="4" fill="none" stroke="#a30f2c" stroke-width="1"/></svg>`,
  quiz: `<svg viewBox="0 0 120 72" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="14" y="8" width="92" height="56" rx="14" fill="#101830" stroke="#00d4ff" stroke-width="3"/><circle cx="42" cy="36" r="18" fill="#ffd166" stroke="#fff3c4" stroke-width="2.5"/><text x="42" y="44" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="24" fill="#101830">?</text><rect x="70" y="22" width="26" height="8" rx="4" fill="#00d4ff"/><rect x="70" y="34" width="20" height="8" rx="4" fill="#ff4d94"/><rect x="70" y="46" width="24" height="6" rx="3" fill="#ffd166"/></svg>`,
  bandit: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <rect x="14" y="18" width="80" height="84" rx="14" fill="#231036" stroke="#f7b500" stroke-width="5"/>
    <rect x="24" y="38" width="60" height="30" rx="6" fill="#fff8dc" stroke="#ff3b30" stroke-width="3"/>
    <text x="34" y="61" font-family="Impact,sans-serif" font-size="24" fill="#ff3b30">7</text>
    <text x="50" y="61" font-family="Impact,sans-serif" font-size="24" fill="#00a86b">7</text>
    <text x="66" y="61" font-family="Impact,sans-serif" font-size="24" fill="#ff3b30">7</text>
    <rect x="26" y="76" width="16" height="12" rx="3" fill="#ff3b30"/>
    <rect x="46" y="76" width="16" height="12" rx="3" fill="#f7b500"/>
    <rect x="66" y="76" width="16" height="12" rx="3" fill="#16c172"/>
    <path d="M94 52 H106 V28" fill="none" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>
    <circle cx="106" cy="24" r="9" fill="#ff3b30" stroke="#fff" stroke-width="2.5"/>
  </svg>`,
  space: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="52" fill="#0d0824" stroke="#00f5d4" stroke-width="5"/>
    <circle cx="28" cy="34" r="2.5" fill="#fff"/><circle cx="92" cy="30" r="2" fill="#ffd166"/><circle cx="86" cy="84" r="2.5" fill="#00f5d4"/>
    <path d="M60 18 L76 62 L92 78 L68 74 L60 92 L52 74 L28 78 L44 62 Z" fill="#9b5de5" stroke="#00f5d4" stroke-width="3"/>
    <ellipse cx="60" cy="52" rx="7" ry="12" fill="#00f5d4"/>
    <path d="M54 90 L60 106 L66 90 Z" fill="#ff6b1a"/>
  </svg>`,
  street: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="52" fill="#0e1f12" stroke="#ccff33" stroke-width="5"/>
    <polygon points="22,68 44,44 66,68" fill="#ff6b1a" stroke="#fff" stroke-width="2.5"/>
    <rect x="28" y="68" width="32" height="26" fill="#ffd166" stroke="#fff" stroke-width="2"/>
    <polygon points="56,64 78,42 100,64" fill="#00c2ff" stroke="#fff" stroke-width="2.5"/>
    <rect x="62" y="64" width="32" height="30" fill="#e6f7ff" stroke="#fff" stroke-width="2"/>
    <path d="M16 96 H104" stroke="#38b000" stroke-width="8" stroke-linecap="round"/>
    <path d="M26 96 H42 M54 96 H70 M82 96 H96" stroke="#fff" stroke-width="2.5" stroke-dasharray="10 6"/>
  </svg>`
};

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function buildArtHtml(game) {
  if (game.artType === "hero" && game.heroImage) {
    return `<img class="hero" decoding="async" src="${esc(game.heroImage)}" alt="${esc(game.title)} artwork" />`;
  }
  if (game.artType === "crew") {
    const bg = game.themeBg === "poker" ? "bg-poker" : game.themeBg === "bingo" ? "bg-bingo" : "";
    const imgs = (game.avatars || []).slice(0, 4).map((src) => `<img src="${esc(src)}" alt="" decoding="async" loading="lazy" />`).join("");
    return `<div class="crew ${bg}">${imgs}</div>`;
  }
  const svg = EMBLEMS[game.emblem] || EMBLEMS.space;
  const mini = (game.avatars || []).slice(0, 2).map((src) => `<img src="${esc(src)}" alt="" decoding="async" loading="lazy" />`).join("");
  return `<div class="emblem">${svg}${mini ? `<div class="mini-crew">${mini}</div>` : ""}</div>`;
}

function setupModeAndQr() {
  if (isTvMode) {
    document.body.classList.add("tv-mode");
    $("modeChip").textContent = "LIVING-ROOM TV";
    $("viewToggleBtn").textContent = "📱 Phone View";
    $("viewToggleBtn").href = "/";
  } else {
    $("modeChip").textContent = "ARCADE HUB";
    $("viewToggleBtn").textContent = "📺 TV Mode";
    $("viewToggleBtn").href = "/tv";
  }
  const joinUrl = window.location.origin + "/";
  if (isTvMode && $("qrKicker")) $("qrKicker").textContent = "SCAN WITH PHONE TO PLAY";
  if ($("modalQrImg")) $("modalQrImg").src = "/api/qr.svg?text=" + encodeURIComponent(joinUrl);
  $("qrUrlText").textContent = joinUrl.replace(/^https?:\/\//, "");
  $("qrImg").src = "/api/qr.svg?text=" + encodeURIComponent(joinUrl);
}

function renderGrid() {
  const visibleAll = config.games.filter((g) => g.status !== "hidden");
  const playable = visibleAll.filter((g) => g.status === "playable");
  const shown = currentFilter === "playable" ? playable : visibleAll;

  $("countAll").textContent = String(visibleAll.length);
  $("countPlayable").textContent = String(playable.length);
  $("hubTitle").textContent = config.hubTitle || "ARCADES ON ACID";
  // Game count comes from the live list, so the "N free browser games" line never goes stale (JS47).
  {
    const n = playable.length;
    const base = String(config.hubSubtitle || "");
    $("hubSubtitle").textContent = /^\s*(\d+|\{count\})\s+free browser games/i.test(base) || /\{count\}/.test(base)
      ? base.replace(/^\s*(\d+|\{count\})/, String(n)).replace(/\{count\}/g, String(n))
      : (/^\s*free browser games/i.test(base) ? n + " " + base.trim() : (n + " free browser games" + (base ? " · " + base : "")));
  }

  const grid = $("tileGrid");
  grid.innerHTML = "";
  $("emptyState").hidden = shown.length > 0;

  for (const game of shown) {
    const isPlayable = game.status === "playable";
    const card = document.createElement("button");
    card.type = "button";
    card.className = "tile " + (isPlayable ? "playable" : "coming_soon");
    card.dataset.id = game.id;
    card.dataset.status = game.status;
    card.style.setProperty("--a", game.accent || "#00c2ff");
    card.style.setProperty("--b", game.accent2 || "#ffd166");

    const linkChips = [];
    if (isPlayable) {
      if (game.links?.play) linkChips.push("PLAY");
      if (game.links?.tv) linkChips.push("TV");
      if (game.links?.ticket) linkChips.push("TICKET");
      if (game.links?.hand) linkChips.push("HAND");
    }

    card.innerHTML = `
      <div class="tile-top-strip"></div>
      ${!isPlayable ? `<div class="ribbon">COMING SOON</div>` : ""}
      <div class="tile-art">${buildArtHtml(game)}</div>
      <div class="tile-body">
        <div class="tile-meta">
          <span>${esc(game.category)}</span>
          <span>${esc(game.players)}</span>
        </div>
        <h2 class="tile-title">${esc(game.title)}</h2>
        <p class="tile-tag">${esc(game.tagline)}</p>
        <div class="tile-foot">
          ${isPlayable
            ? `<span class="status-badge playable">PLAYABLE</span>`
            : `<span class="status-badge coming">COMING SOON</span>`
          }
          <div class="tile-links">
            ${isPlayable
              ? linkChips.map((c) => `<span class="link-chip">${c}</span>`).join("")
              : `<span class="extra-badge">${esc(game.badgeText || "TEASER")}</span>`
            }
          </div>
        </div>
      </div>
    `;
    card.addEventListener("click", () => openGameModal(game.id));
    grid.appendChild(card);
  }
}

function openGameModal(gameId) {
  const game = config.games.find((g) => g.id === gameId);
  if (!game) return;
  activeModalGameId = gameId;

  const isPlayable = game.status === "playable";
  const card = $("modalCard");
  card.style.setProperty("--a", game.accent || "#00c2ff");
  card.style.setProperty("--b", game.accent2 || "#ffd166");

  $("modalBanner").innerHTML = buildArtHtml(game);
  $("modalBadges").innerHTML = `
    <span class="status-badge ${isPlayable ? "playable" : "coming"}">${isPlayable ? "LIVE · PLAYABLE" : "COMING SOON"}</span>
    <span class="extra-badge">${esc(game.category)}</span>
    <span class="extra-badge">${esc(game.players)}</span>
  `;
  $("modalTitle").textContent = game.title;
  $("modalTagline").textContent = game.tagline;
  $("modalHeadline").textContent = game.teaser?.headline || "";
  $("modalBullets").innerHTML = (game.teaser?.bullets || []).map((b) => `<li>${esc(b)}</li>`).join("");

  const actions = $("modalActions");
  actions.innerHTML = "";
  if (isPlayable) {
    const entries = [
      ["play", "▶ Play Now", "launch-btn"],
      ["tv", "📺 Open TV Mode", "launch-btn secondary"],
      ["hand", "📺 Join a TV Game", "launch-btn secondary"],
      ["ticket", "📺 Join a TV Game", "launch-btn secondary"],
    ];
    let count = 0;
    for (const [key, label, cls] of entries) {
      const url = game.links?.[key];
      if (!url) continue;
      count++;
      const a = document.createElement("a");
      a.className = cls;
      a.href = url;
      // OLL-553 (JS47): phone game launches open in the SAME tab so the phone's back button and the in-game
      // pause menu's "Back to Arcades Hub" return here. TV launches still open separately (the phone stays on the Hub).
      const aoaPhone = window.matchMedia && (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 900);
      if (key === "tv" || !aoaPhone) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else {
        a.addEventListener("click", () => { try { sessionStorage.setItem("aoa_hub_return_v1", location.origin + "/"); } catch (e) {} });
      }
      a.textContent = label;
      a.dataset.launch = key;
      actions.appendChild(a);
    }
    if (count === 0) {
      const note = document.createElement("div");
      note.className = "coming-note";
      note.textContent = "Marked playable — add a game URL in games.json to launch directly.";
      actions.appendChild(note);
    }
  } else {
    const note = document.createElement("div");
    note.className = "coming-note";
    note.textContent = "🕹️ " + (game.badgeText || "IN DEVELOPMENT") + " · FREE PLAY CABINET COMING SOON";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "launch-btn ghost";
    closeBtn.textContent = "Back to Cabinets";
    closeBtn.addEventListener("click", closeGameModal);
    actions.append(note, closeBtn);
  }

  $("gameModal").hidden = false;
  $("modalCloseBtn").focus();
}

function closeGameModal() {
  $("gameModal").hidden = true;
  activeModalGameId = null;
}

function openOwnerModal() {
  $("ownerModal").hidden = false;
  $("pinError").hidden = true;
  if (ownerPinSession) {
    $("ownerPinGate").hidden = true;
    $("ownerBoard").hidden = false;
    renderOwnerBoard();
  } else {
    $("ownerPinGate").hidden = false;
    $("ownerBoard").hidden = true;
    $("pinInput").value = "";
    $("pinInput").focus();
  }
}

function closeOwnerModal() {
  $("ownerModal").hidden = true;
}

function renderOwnerBoard() {
  const list = $("ownerList");
  list.innerHTML = "";
  for (const game of config.games) {
    const row = document.createElement("div");
    row.className = "owner-row";
    row.dataset.gameId = game.id;
    row.innerHTML = `
      <div>
        <div class="row-title">${esc(game.title)}</div>
        <div class="row-sub">${esc(game.category)} · Default: ${esc(game.defaultStatus.replace("_", " ").toUpperCase())}</div>
      </div>
      <div class="seg" role="group" aria-label="Status for ${esc(game.title)}">
        <button type="button" data-status="playable" class="${game.status === "playable" ? "on" : ""}">PLAYABLE</button>
        <button type="button" data-status="coming_soon" class="${game.status === "coming_soon" ? "on" : ""}">SOON</button>
        <button type="button" data-status="hidden" class="${game.status === "hidden" ? "on" : ""}">HIDDEN</button>
      </div>
    `;
    row.querySelectorAll(".seg button").forEach((btn) => {
      btn.addEventListener("click", () => updateGameStatus(game.id, btn.dataset.status));
    });
    list.appendChild(row);
  }
}

async function updateGameStatus(id, status) {
  $("ownerStatusMsg").textContent = "Saving…";
  const res = await fetch("/api/owner/game", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: ownerPinSession, id, status }),
  });
  const data = await res.json();
  if (!res.ok) {
    $("ownerStatusMsg").textContent = data.error || "Could not save";
    return;
  }
  config = data.config;
  renderGrid();
  renderOwnerBoard();
  $("ownerStatusMsg").textContent = "Saved · " + id + " → " + status.replace("_", " ").toUpperCase();
}

// Cabinets must not stay on "Lighting up the cabinets…": retry a failed /api/games, then fall back to the last good list (JS47).
const GAMES_CACHE_KEY = "aoa_hub_games_cache_v1";
async function fetchGamesConfig() {
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch("/api/games", { cache: "no-store" });
      if (!res.ok) throw new Error("games " + res.status);
      const data = await res.json();
      if (!data || !Array.isArray(data.games)) throw new Error("games shape");
      try { localStorage.setItem(GAMES_CACHE_KEY, JSON.stringify(data)); } catch { /* cache optional */ }
      return data;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  try {
    const cached = JSON.parse(localStorage.getItem(GAMES_CACHE_KEY) || "null");
    if (cached && Array.isArray(cached.games) && cached.games.length) return cached;
  } catch { /* ignore */ }
  throw lastErr || new Error("games unavailable");
}
function showGamesRetry() {
  const grid = $("tileGrid");
  if (!grid || !grid.querySelector(".hub-loading")) return;
  grid.innerHTML = '<p class="hub-loading" role="status" style="grid-column:1/-1;text-align:center;opacity:.85;padding:28px 8px;font-weight:700">The cabinets didn2019t light up. <button type="button" id="hubRetryBtn" class="pill-btn" style="margin-left:6px">Try again</button></p>';
  const b = $("hubRetryBtn");
  if (b) b.addEventListener("click", () => { grid.innerHTML = '<p class="hub-loading" role="status" style="grid-column:1/-1;text-align:center;opacity:.8;padding:28px 8px;font-weight:700">Lighting up the cabinets…</p>'; loadGames(); });
}
async function loadGames() {
  try {
    config = await fetchGamesConfig();
  } catch {
    showGamesRetry();
    return;
  }
  renderGrid();
  highlightGameFromQuery();
}

// ?game=<id> (e.g. the Seaside Bingo contact-card link ?game=bingo): scroll that tile into view
// and ring it with a gold/neon pulse for ~6 seconds, then tidy the address bar (JS47).
const GAME_QUERY_ALIASES = {
  bingo: "seaside-bingo", "seaside-bingo": "seaside-bingo", "90-ball": "seaside-bingo",
  quiz: "acid-quiz-night", "pub-quiz": "acid-quiz-night", "neon-pub-quiz": "acid-quiz-night",
  poker: "perpoker-face", perpoker: "perpoker-face", "perpoker-face": "perpoker-face",
  pontoon: "acid-pontoon", roulette: "acid-roulette",
  graft: "pub-fruit-bandit", "ont-graft": "pub-fruit-bandit", "ontgraft": "pub-fruit-bandit",
  perp: "perp-boy", "perp-boy": "perp-boy",
};
let gameHighlightDone = false;
function normGameKey(s) {
  return String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function findGameForQuery(raw) {
  const key = normGameKey(raw);
  if (!key) return null;
  const games = config.games || [];
  const alias = GAME_QUERY_ALIASES[key];
  if (alias && games.some((g) => g.id === alias)) return alias;
  const exact = games.find((g) => normGameKey(g.id) === key);
  if (exact) return exact.id;
  const partial = games.filter((g) => g.status !== "hidden" && (normGameKey(g.id).split("-").includes(key) || normGameKey(g.title).split("-").includes(key)));
  return partial.length === 1 ? partial[0].id : null;
}
function highlightGameFromQuery() {
  if (gameHighlightDone) return;
  const params = new URLSearchParams(location.search);
  const raw = params.get("game");
  if (!raw) return;
  gameHighlightDone = true;
  const id = findGameForQuery(raw);
  const tile = id && document.querySelector('#tileGrid .tile[data-id="' + CSS.escape(id) + '"]');
  if (tile) {
    tile.classList.add("tile-highlight");
    tile.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setTimeout(() => tile.classList.remove("tile-highlight"), 6000);
  }
  try {
    params.delete("game");
    const q = params.toString();
    history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash);
  } catch { /* address bar tidy is optional */ }
}

function wireEvents() {
  document.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderGrid();
    });
  });

  $("modalCloseBtn").addEventListener("click", closeGameModal);
  $("gameModal").addEventListener("click", (e) => { if (e.target === $("gameModal")) closeGameModal(); });

  const qtb = $("qrToggleBtn");
  if (qtb) qtb.addEventListener("click", () => {
    const open = $("qrCard").classList.toggle("open");
    qtb.setAttribute("aria-expanded", String(open));
  });
  // How it works pop-up
  const howBtn = $("howItWorksBtn");
  if (howBtn) {
    const openHow = () => {
      $("howModal").hidden = false;
      howBtn.setAttribute("aria-expanded", "true");
      $("howDoneBtn").focus({ preventScroll: true });
    };
    const closeHow = () => {
      if ($("howModal").hidden) return;
      $("howModal").hidden = true;
      howBtn.setAttribute("aria-expanded", "false");
      howBtn.focus({ preventScroll: true });
    };
    howBtn.setAttribute("aria-expanded", "false");
    howBtn.addEventListener("click", openHow);
    $("howCloseBtn").addEventListener("click", closeHow);
    $("howDoneBtn").addEventListener("click", closeHow);
    $("howModal").addEventListener("click", (e) => { if (e.target === $("howModal")) closeHow(); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeHow(); });
  }

  $("ownerBtn").addEventListener("click", openOwnerModal);
  $("ownerCloseBtn").addEventListener("click", closeOwnerModal);
  $("ownerModal").addEventListener("click", (e) => { if (e.target === $("ownerModal")) closeOwnerModal(); });

  $("pinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pin = $("pinInput").value.trim();
    const res = await fetch("/api/owner/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    const authData = await res.json();
    if (!res.ok || !authData.ok) {
      $("pinError").textContent = "Wrong PIN — try again.";
      $("pinError").hidden = false;
      $("pinInput").select();
      return;
    }
    ownerPinSession = pin;
    $("pinError").hidden = true;
    $("ownerPinGate").hidden = true;
    $("ownerBoard").hidden = false;
    renderOwnerBoard();
  });

  $("ownerResetBtn").addEventListener("click", async () => {
    const res = await fetch("/api/owner/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: ownerPinSession }),
    });
    const data = await res.json();
    if (res.ok) {
      config = data.config;
      renderGrid();
      renderOwnerBoard();
      $("ownerStatusMsg").textContent = "Reset to games.json defaults";
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("gameModal").hidden) closeGameModal();
      if (!$("ownerModal").hidden) closeOwnerModal();
    }
  });
}

setupModeAndQr();
wireEvents();
loadGames();
window.__hub = { getConfig: () => config, openGameModal, openOwnerModal };


// ---- Hub sound: compact top-right 🔊 volume pill + subtle fairground bed, brass token drop on tapping a game card ----
const HUB_SOUND_KEY = "aoa_hub_sound_v1";
let hubSound = { muted: false, volume: 0.75 };
try {
  const s = JSON.parse(localStorage.getItem(HUB_SOUND_KEY) || "{}");
  if (typeof s.muted === "boolean") hubSound.muted = s.muted;
  if (typeof s.volume === "number" && isFinite(s.volume)) hubSound.volume = Math.max(0, Math.min(1, s.volume));
} catch { /* */ }
function saveHubSound() { try { localStorage.setItem(HUB_SOUND_KEY, JSON.stringify(hubSound)); } catch { /* */ } }
const hubAudio = createAoaAudio({
  storageKey: "aoa_hub_fairground_v2",
  fairDefault: true,
  fairVolDefault: 0.45,
  // 27 Dec 2026: pub laps (door, pots, till, Manu) now come one at a time from /sfx/hubPubAtmos.js, so the
  // separate automatic glass / till / siren timers are off and nothing overlaps another lap.
  glassCollector: false,
  distantSiren: false,
  distantTill: false,
  isMuted: () => hubSound.muted || hubSound.volume <= 0.001,
  getVolume: () => hubSound.volume,
});
hubAudio.attach();
(function setupHubSound() {
  const bar = $("hubSoundBar");
  if (!bar) return;
  mountVolumePill(bar, {
    getVolume: () => hubSound.volume,
    setVolume: (v) => { hubSound.volume = Math.max(0, Math.min(1, v)); saveHubSound(); hubAudio.setFairground({}); },
    isMuted: () => hubSound.muted,
    setMuted: (m) => { hubSound.muted = !!m; saveHubSound(); hubAudio.setFairground({}); if (!hubSound.muted) { hubAudio.unlock(); hubAudio.playCoinClink(2); } },
    aoa: hubAudio,
  });
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const launch = t.closest("#modalActions .launch-btn");
    if (t.closest(".tile") || launch) { hubAudio.unlock(); hubAudio.playTokenDrop(); }
    if (launch) { hubAudio.playCashDrawer(); hubAudio.playCoinTrough(6); } // vintage pub till "ka-ching!" + brass coin trough on launching a cabinet
    if (t.closest(".tile")) hubLaps.maybePlayClassic();
  }, true);
})();
// Original arcade-barker laps (fortune teller): lap_01 gently once on the first cabinet tap (3-minute cooldown), lap_02 ready in the slot.
const hubLaps = {
  audioLaps: {
    lap01: "/audio/fortune_teller_lap_01_classic.mp3",
    lap02: "/audio/fortune_teller_lap_02_winner_bell.mp3",
  },
  volume: 0.45,
  cooldownMs: 3 * 60 * 1000,
  lastAt: 0,
  maybePlayClassic() {
    const now = Date.now();
    if (now - this.lastAt < this.cooldownMs) return false;
    if (hubSound.muted || hubSound.volume <= 0.001) return false;
    this.lastAt = now;
    try {
      const a = new Audio(this.audioLaps.lap01);
      a.volume = Math.max(0, Math.min(1, this.volume * hubSound.volume));
      a.play().catch(() => {});
      return true;
    } catch { return false; }
  },
};
hubAudio.audioLaps = hubLaps;
window.__hubAudio = hubAudio;


/* OLL-330: gentle next-step pulse on playable cabinets while the hub is idle */
(function nextStepPulse() {
  let idleTimer = 0;
  const anyModalOpen = () => ["gameModal", "ownerModal", "howModal"].some((id) => { const m = document.getElementById(id); return m && !m.hidden; });
  function sync() {
    const idle = !anyModalOpen() && !document.hidden;
    document.querySelectorAll(".tile.playable").forEach((el, i) => {
      el.classList.toggle("aoa-next-pulse", idle && i < 2);
    });
    const play = document.querySelector("#modalActions .launch-btn[data-launch='play']");
    const modal = document.getElementById("gameModal");
    if (play) play.classList.toggle("aoa-next-pulse", !!(modal && !modal.hidden));
  }
  function bump() { clearTimeout(idleTimer); document.querySelectorAll(".aoa-next-pulse").forEach((el) => el.classList.remove("aoa-next-pulse")); idleTimer = setTimeout(sync, 1200); }
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach((ev) => window.addEventListener(ev, bump, { passive: true }));
  const obs = new MutationObserver(() => setTimeout(sync, 30));
  ["gameModal", "ownerModal", "howModal", "tileGrid"].forEach((id) => { const el = document.getElementById(id); if (el) obs.observe(el, { attributes: true, childList: true, subtree: id === "tileGrid" }); });
  document.addEventListener("visibilitychange", sync);
  idleTimer = setTimeout(sync, 900);
})();

/* Entry speed-up (24 Dec 2026, JS47): wake the game servers while the player browses the hub.
   Free Render services sleep when idle and can take 10-60s to wake, which is the long wait when entering a game.
   A tiny cross-origin ping (no-cors, nothing read, nothing stored) starts that wake-up early.
   Tuned 26 Dec 2026 (JS47): waits for the game list, runs in idle time after first paint, staggered pings,
   whole-hub sweep at most once per 5 minutes per browser session, and a card hover/touch pre-warms just that
   game if it was not pinged in the last 2 minutes. Completely invisible. */
(function warmGameServers() {
  const KEY = "aoa_hub_warm_at";
  const ONE_KEY = "aoa_hub_warm_one";
  const ALL_GAP = 5 * 60 * 1000;
  const ONE_GAP = 2 * 60 * 1000;
  const STAGGER_MS = 250;
  const originsOf = () => {
    const set = new Set();
    for (const g of (config.games || [])) {
      if (g.status !== "playable" || !g.links) continue;
      for (const u of Object.values(g.links)) {
        try { const o = new URL(u, location.href).origin; if (o !== location.origin && /^https?:/.test(o)) set.add(o); } catch { /* */ }
      }
    }
    return [...set];
  };
  const readOne = () => { try { return JSON.parse(sessionStorage.getItem(ONE_KEY) || "{}") || {}; } catch { return {}; } };
  const markOne = (o) => { try { const m = readOne(); m[o] = Date.now(); sessionStorage.setItem(ONE_KEY, JSON.stringify(m)); } catch { /* */ } };
  const ping = (o) => {
    try {
      markOne(o);
      if (!document.querySelector('link[rel="preconnect"][href="' + o + '"]')) {
        const l = document.createElement("link"); l.rel = "preconnect"; l.href = o; l.crossOrigin = "anonymous"; document.head.appendChild(l);
      }
      // "/" is used because most game servers have no /health route; any reply (even a redirect) wakes a sleeping server.
      fetch(o + "/", { mode: "no-cors", cache: "no-store", credentials: "omit", keepalive: false, priority: "low" }).catch(() => {});
    } catch { /* */ }
  };
  window.__aoaWarmGames = (only) => {
    try { originsOf().filter((o) => !only || o === only).forEach(ping); } catch { /* */ }
  };
  // The game list arrives from /api/games shortly after load; never stamp the throttle before it is here.
  const whenGamesReady = (fn, tries) => {
    tries = tries || 0;
    if ((config.games || []).length) { fn(); return; }
    if (tries > 60) return;
    setTimeout(() => whenGamesReady(fn, tries + 1), 250);
  };
  const warmAll = () => {
    let last = 0; try { last = Number(sessionStorage.getItem(KEY) || 0); } catch { /* */ }
    if (Date.now() - last < ALL_GAP) return;
    const list = originsOf();
    if (!list.length) return;
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch { /* */ }
    list.forEach((o, i) => setTimeout(() => ping(o), i * STAGGER_MS));
  };
  const idle = (fn) => {
    try { if (typeof window.requestIdleCallback === "function") { window.requestIdleCallback(fn, { timeout: 2500 }); return; } } catch { /* */ }
    setTimeout(fn, 600);
  };
  const start = () => setTimeout(() => idle(() => whenGamesReady(warmAll)), 800);
  if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
  // Hovering (mouse) or touching a cabinet pre-warms just that game, at most once per 2 minutes per game.
  const warmTile = (e) => {
    try {
      const tile = e.target && e.target.closest && e.target.closest(".tile");
      if (!tile) return;
      const g = (config.games || []).find((x) => x.id === tile.dataset.id);
      const u = g && g.links && (g.links.play || g.links.tv);
      if (!u) return;
      const o = new URL(u, location.href).origin;
      if (o === location.origin || !/^https?:/.test(o)) return;
      const at = Number(readOne()[o] || 0);
      if (Date.now() - at < ONE_GAP) return;
      ping(o);
    } catch { /* */ }
  };
  document.addEventListener("pointerenter", warmTile, true);
  document.addEventListener("touchstart", warmTile, { capture: true, passive: true });
  // Opening a cabinet (click/tap) also pings that game straight away, same 2-minute per-game limit.
  document.addEventListener("click", warmTile, true);
})();
