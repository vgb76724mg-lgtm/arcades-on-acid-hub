// Arcades on Acid Hub — 4-step "How it works" small pop-up window, opened from the ☰ Menu (25 Dec 2026, local, JS47).
// Steps stay tappable: 1 → Profile / Acid Wallet window · 2 → closes to the game tiles · 3 → QR Code & Share window.
(function () {
  const modal = document.getElementById("quickStartModal");
  const strip = document.getElementById("quickStart");
  if (!modal || !strip) return;
  if (document.body.classList.contains("tv-mode") || location.pathname.startsWith("/tv")) return;

  const pulse = (el) => { if (!el) return; el.classList.remove("qs-pulse"); void el.offsetWidth; el.classList.add("qs-pulse"); setTimeout(() => el.classList.remove("qs-pulse"), 2200); };

  strip.addEventListener("click", (e) => {
    const step = e.target.closest("[data-qs]");
    if (!step) return;
    const n = step.dataset.qs;
    const m = window.__hubMenu;
    if (n === "1") {
      e.preventDefault();
      modal.hidden = true;
      if (m) m.openProfile();
    } else if (n === "2") {
      e.preventDefault();
      modal.hidden = true;
      const grid = document.getElementById("tileGrid");
      if (grid) { grid.scrollIntoView({ behavior: "smooth", block: "start" }); pulse(grid); }
    } else if (n === "3") {
      e.preventDefault();
      modal.hidden = true;
      if (m) m.openQr();
    }
  });
})();
