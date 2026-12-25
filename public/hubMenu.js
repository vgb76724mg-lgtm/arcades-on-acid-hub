// Arcades on Acid Hub — compact ☰ Menu + smaller focused pop-up windows (25 Dec 2026, local, JS47).
// Phone/desktop hub: single-row header (title + FREE PLAY · Profile chip · ☰ Menu); the old header controls,
// Acid Wallet banner and inline How-it-works strip move into the menu / small windows.
// /tv (or ?tv=1): untouched living-room layout with the big QR card.
import { getProfile, fmtChips } from "/aoaProfile.js";

const $ = (id) => document.getElementById(id);
const isTv = location.pathname.startsWith("/tv") || new URLSearchParams(location.search).get("tv") === "1";
const HINT_KEY = "aoa_hub_menu_hint_seen_v1";

function boot() {
  if (isTv) {
    document.body.classList.add("tv-mode");
    const menu = $("hubMenu"); if (menu) menu.remove();
    const qm = $("qrModal"); if (qm) qm.remove();
    const hint = $("hubMenuHint"); if (hint) hint.remove();
    return;
  }
  document.body.classList.add("hub-compact");
  // Phone header: show the title on two lines (ARCADES / ON ACID) so it stays big and readable next to Profile + Menu.
  // renderGrid() rewrites the title text when games load, so re-apply whenever that happens.
  const titleEl = $("hubTitle");
  const splitTitle = () => {
    if (!titleEl || titleEl.querySelector(".hub-title-l2")) return;
    const words = titleEl.textContent.trim().split(/\s+/);
    if (words.length < 3) return;
    const cut = words.length - 2;
    titleEl.innerHTML = '<span class="hub-title-l1"></span> <span class="hub-title-l2"></span>';
    titleEl.querySelector(".hub-title-l1").textContent = words.slice(0, cut).join(" ");
    titleEl.querySelector(".hub-title-l2").textContent = words.slice(cut).join(" ");
  };
  splitTitle();
  if (titleEl) new MutationObserver(splitTitle).observe(titleEl, { childList: true, characterData: true, subtree: true });

  // --- Relocate existing controls (same elements, same listeners) ---
  const qrCard = $("qrCard");
  if (qrCard && $("qrModalSlot")) $("qrModalSlot").appendChild(qrCard);
  const sound = $("hubSoundBar");
  if (sound && $("menuSoundSlot")) $("menuSoundSlot").appendChild(sound);
  const fa = $("filterAllBtn"), fp = $("filterPlayableBtn");
  if ($("menuFilterSlot")) { if (fa) $("menuFilterSlot").appendChild(fa); if (fp) $("menuFilterSlot").appendChild(fp); }
  // The old header buttons stay in the DOM (hidden) so existing wiring keeps working.
  const actions = $("headerActions"); if (actions) actions.hidden = true;

  // Inline mute / unmute toggle (drives the existing volume pill's own Mute button)
  const muteBtn = document.createElement("button");
  muteBtn.type = "button"; muteBtn.className = "pill-btn hub-menu-mute"; muteBtn.id = "menuMuteBtn";
  if ($("menuSoundSlot")) $("menuSoundSlot").appendChild(muteBtn);
  const volBtn = () => document.querySelector('#hubSoundBar [data-testid="btn-volume-pill"]');
  const paintMute = () => {
    const vb = volBtn();
    const muted = vb ? vb.classList.contains("muted") : false;
    muteBtn.textContent = muted ? "🔇 Sound off — tap to unmute" : "🔊 Sound on — tap to mute";
    muteBtn.setAttribute("aria-pressed", String(muted));
  };
  muteBtn.addEventListener("click", () => {
    const mini = document.querySelector('.aoa-vol-pop [data-act="mute"]');
    if (mini) mini.click();
    setTimeout(paintMute, 30);
  });
  paintMute();

  // --- Profile chip mirrors the saved Acid Wallet profile ---
  const paintProfile = () => {
    let p = null;
    try { p = getProfile(); } catch { p = null; }
    const av = $("hubProfileAv"), ico = $("hubProfileIco"), nm = $("hubProfileName"), sub = $("menuProfileSub");
    if (p && p.hasProfile) {
      av.src = p.avatarSrc; av.hidden = false; ico.hidden = true;
      nm.textContent = p.name;
      $("hubProfileChip").setAttribute("aria-label", "Profile and Acid Wallet: " + p.name);
      if (sub) sub.textContent = p.name + " · 🪙 " + fmtChips(p.chips) + " fun chips";
    } else {
      av.hidden = true; ico.hidden = false; nm.textContent = "Profile";
      if (sub) sub.textContent = "Make your name & sprite · fun chips";
    }
  };
  const openProfile = () => {
    const w = window.__aoaHubWallet;
    if (w && typeof w.openModal === "function") { w.openModal(); return; }
    const b = document.querySelector("#hubWallet #hwSwitch"); if (b) b.click();
  };
  paintProfile();
  ["aoa-profile-change", "storage", "pageshow", "focus"].forEach((ev) => window.addEventListener(ev, paintProfile));
  $("hubProfileChip").addEventListener("click", openProfile);

  // --- Menu sheet ---
  const menu = $("hubMenu"), menuBtn = $("hubMenuBtn");
  let lastFocus = null;
  const openMenu = () => {
    lastFocus = document.activeElement;
    paintProfile(); paintMute();
    menu.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    $("hubMenuClose").focus({ preventScroll: true });
  };
  const closeMenu = (refocus = true) => {
    if (menu.hidden) return;
    menu.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    const pop = document.querySelector(".aoa-vol-pop"); if (pop) pop.hidden = true;
    if (refocus) menuBtn.focus({ preventScroll: true });
  };
  menuBtn.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  $("hubMenuClose").addEventListener("click", () => closeMenu());
  menu.addEventListener("click", (e) => { if (e.target === menu) closeMenu(); });

  // --- Small windows ---
  const howWin = $("quickStartModal"), qrWin = $("qrModal");
  const openWin = (win, focusEl) => { closeMenu(false); win.hidden = false; if (focusEl) focusEl.focus({ preventScroll: true }); };
  const closeWin = (win) => { if (!win.hidden) { win.hidden = true; menuBtn.focus({ preventScroll: true }); } };
  const openHow = () => openWin(howWin, $("quickStartClose"));
  const openQr = () => { $("qrShareNote").textContent = "Point a phone camera at the code · no logins · no app installs"; openWin(qrWin, $("qrModalClose")); };

  $("menuProfileBtn").addEventListener("click", () => { closeMenu(false); openProfile(); setTimeout(paintProfile, 300); });
  $("menuHowBtn").addEventListener("click", openHow);
  $("menuQrBtn").addEventListener("click", openQr);
  $("menuOwnerBtn").addEventListener("click", () => { closeMenu(false); const o = $("ownerBtn"); if (o) o.click(); });
  $("quickStartClose").addEventListener("click", () => closeWin(howWin));
  howWin.addEventListener("click", (e) => { if (e.target === howWin) closeWin(howWin); });
  $("qrModalClose").addEventListener("click", () => closeWin(qrWin));
  qrWin.addEventListener("click", (e) => { if (e.target === qrWin) closeWin(qrWin); });

  const hubLink = () => location.origin + "/";
  $("qrShareBtn").addEventListener("click", async () => {
    const url = hubLink();
    if (navigator.share) {
      try { await navigator.share({ title: "Arcades on Acid", text: "Come and play Arcades on Acid — free play!", url }); return; }
      catch { /* cancelled → fall through to copy */ }
    }
    $("qrCopyBtn").click();
  });
  $("qrCopyBtn").addEventListener("click", async () => {
    const url = hubLink();
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch { ok = false; }
    $("qrShareNote").textContent = ok ? "Link copied ✓ — paste it into a text or chat" : "Copy this link: " + url.replace(/^https?:\/\//, "");
  });

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!howWin.hidden) closeWin(howWin);
    else if (!qrWin.hidden) closeWin(qrWin);
    else if (!menu.hidden) closeMenu();
  });

  window.__hubMenu = { openMenu, closeMenu, openHow, openQr, openProfile, closeHow: () => closeWin(howWin), closeQr: () => closeWin(qrWin) };

  // --- One-time 2-second hint pointing at ☰ Menu (once per phone) ---
  const hint = $("hubMenuHint");
  let seen = true;
  try { seen = localStorage.getItem(HINT_KEY) === "1"; } catch { seen = true; }
  if (hint && !seen) {
    try { localStorage.setItem(HINT_KEY, "1"); } catch { /* private mode */ }
    setTimeout(() => {
      hint.hidden = false;
      menuBtn.classList.add("hub-menu-flash");
      setTimeout(() => { hint.hidden = true; menuBtn.classList.remove("hub-menu-flash"); }, 2000);
    }, 700);
  }
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
