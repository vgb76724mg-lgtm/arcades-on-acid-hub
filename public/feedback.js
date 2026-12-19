// Arcades on Acid Hub — spaced-out emoji feedback pop-up (JS47). Self-contained; injects its own styles.
// Never on a first cold landing. Shows only for returning visitors (a later session, or back from a game),
// or after genuine browsing (45s+ on the Hub and 3+ taps on cabinet cards), and only while no modal is open.
const MOODS = [["love", "😍", "Loved it"], ["happy", "😄", "Fun"], ["meh", "😐", "Okay"], ["poor", "😕", "Meh"], ["angry", "😡", "Grr"]];
const K_VISITS = "aoa_hub_fb_visits", K_SEEN_SESSION = "aoa_hub_fb_seen_session", K_LAUNCH = "aoa_hub_fb_launched_at";
const K_DISMISS = "aoa_hub_fb_dismiss_at", K_DONE = "aoa_hub_fb_done_at";
const H = 3600e3, DWELL_MS = 45000, NEED_CARD_TAPS = 3, LAUNCH_WINDOW = 6 * H;
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };
const isTv = location.pathname.startsWith("/tv");
const CSS = [
"#hubFb{position:fixed;left:50%;transform:translateX(-50%) translateY(12px);bottom:calc(12px + env(safe-area-inset-bottom,0px));width:calc(100vw - 20px);max-width:360px;z-index:2147483000;background:linear-gradient(180deg,#1c1640,#0f0b26);color:#f4f1ff;border:2px solid #ffc83d;border-radius:16px;box-shadow:0 8px 28px rgba(0,0,0,.6);padding:10px 12px 12px;font:600 14px/1.3 system-ui,-apple-system,'Segoe UI',sans-serif;opacity:0;transition:opacity .25s,transform .25s;box-sizing:border-box}",
"#hubFb.on{opacity:1;transform:translateX(-50%) translateY(0)}",
"@media (max-width:520px){#hubFb{top:calc(8px + env(safe-area-inset-top,0px));bottom:auto;transform:translateX(-50%) translateY(-12px)}#hubFb.on{transform:translateX(-50%) translateY(0)}}",
"#hubFb *{box-sizing:border-box}",
"#hubFb:focus-within,#hubFb.typing{top:calc(10px + env(safe-area-inset-top, 0px));bottom:auto}",
"#hubFb .fbHead{display:flex;align-items:center;justify-content:space-between;gap:8px}",
"#hubFb .fbTitle{font:800 16px/1.2 Georgia,'Times New Roman',serif;color:#ffc83d}",
"#hubFb .fbX{flex:0 0 auto;width:30px;height:30px;border-radius:50%;border:1px solid #ffc83d;background:transparent;color:#ffc83d;font-size:18px;line-height:1;cursor:pointer;padding:0}",
"#hubFb .fbNudge{font-size:12.5px;color:#e6e0ff;margin:3px 0 8px}",
"#hubFb .fbRow{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}",
"#hubFb .fbMood{min-height:56px;border-radius:12px;border:2px solid #3a2f78;background:#241c52;color:#f4f1ff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;padding:3px 0;font:700 11px system-ui,sans-serif}",
"#hubFb .fbMood .e{font-size:26px;line-height:1.1}",
"#hubFb .fbMood.sel{border-color:#a6ff2e;background:#332a70;box-shadow:0 0 0 2px rgba(166,255,46,.3)}",
"#hubFb .fbNoteRow{display:flex;gap:6px;margin-top:8px}",
"#hubFb .fbNote{flex:1 1 auto;min-width:0;height:38px;border-radius:10px;border:1px solid #3a2f78;background:#fffaf0;color:#1a1a1a;padding:0 9px;font:500 16px system-ui,sans-serif;-webkit-user-select:text;user-select:text;touch-action:manipulation}",
"#hubFb .fbSend{flex:0 0 auto;height:38px;padding:0 14px;border-radius:10px;border:2px solid #ffc83d;background:#ffc83d;color:#1b1206;font:800 14px system-ui,sans-serif;cursor:pointer}",
"#hubFb .fbSend:disabled{opacity:.45;cursor:default}",
"#hubFb .fbThanks{text-align:center;font:800 17px/1.3 Georgia,serif;color:#ffc83d;padding:14px 4px}",
"@media (max-height:560px){#hubFb .fbMood{min-height:46px}#hubFb .fbMood .e{font-size:22px}}"
].join("\n");
let card = null, sel = null, openTimer = null, autoCloseTimer = null, pending = false, cardTaps = 0, startedAt = Date.now();

function build() {
  if (card) return card;
  const st = document.createElement("style"); st.id = "hubFbStyle"; st.textContent = CSS; document.head.appendChild(st);
  card = document.createElement("div"); card.id = "hubFb"; card.hidden = true;
  card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Quick feedback"); card.setAttribute("data-testid", "feedback-popup");
  document.body.appendChild(card);
  return card;
}
function form() {
  sel = null;
  card.innerHTML = "<div class='fbHead'><div class='fbTitle'>How's Arcades on Acid feeling?</div><button type='button' class='fbX' aria-label='Close feedback'>×</button></div>"
    + "<div class='fbNudge'>Tap a face — takes 2 secs &amp; helps us polish the arcade!</div>"
    + "<div class='fbRow'>" + MOODS.map(([m, e, l]) => "<button type='button' class='fbMood' data-mood='" + m + "' aria-pressed='false'><span class='e'>" + e + "</span><span>" + l + "</span></button>").join("") + "</div>"
    + "<div class='fbNoteRow'><input class='fbNote' type='text' enterkeyhint='send' maxlength='180' placeholder='Quick note? (optional)' aria-label='Quick note (optional)'><button type='button' class='fbSend' disabled>Send</button></div>";
  const send = card.querySelector(".fbSend");
  card.querySelector(".fbX").onclick = () => close(true);
  card.querySelectorAll(".fbMood").forEach(b => b.onclick = () => {
    sel = b.dataset.mood;
    card.querySelectorAll(".fbMood").forEach(x => { x.classList.toggle("sel", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    syncSend();
  });
  const inp = card.querySelector(".fbNote");
  const syncSend = () => { send.disabled = !(sel || (inp.value || "").trim()); };
  inp.addEventListener("input", syncSend);
  inp.addEventListener("focus", () => card.classList.add("typing"));
  inp.addEventListener("blur", () => card.classList.remove("typing"));
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); syncSend(); if (!send.disabled) submit(); } });
  send.onclick = submit;
}
async function submit() {
  const note = (card.querySelector(".fbNote").value || "").trim().slice(0, 180);
  if (!sel && !note) return;
  const mood = sel || "note";
  ls.set(K_DONE, String(Date.now())); pending = false;
  try {
    await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mood, note, page: location.pathname }) });
  } catch {}
  card.innerHTML = "<div class='fbThanks'>Thanks! Feedback sent 🙌</div>";
  clearTimeout(autoCloseTimer); autoCloseTimer = setTimeout(() => close(false), 1300);
}
function modalOpen() {
  return ["gameModal", "ownerModal", "howModal"].some(id => { const m = document.getElementById(id); return m && !m.hidden; });
}
function open() {
  if (isTv) return;
  clearTimeout(openTimer); clearTimeout(autoCloseTimer);
  ls.set(K_DISMISS, String(Date.now())); pending = false; // OLL-357: 24h cooldown starts the moment it shows
  build(); form(); card.hidden = false;
  requestAnimationFrame(() => card.classList.add("on"));
}
function close(dismissed) {
  clearTimeout(autoCloseTimer);
  if (!card || card.hidden) return;
  if (dismissed) { ls.set(K_DISMISS, String(Date.now())); pending = false; }
  card.classList.remove("on");
  setTimeout(() => { if (card && !card.classList.contains("on")) card.hidden = true; }, 260);
}
function cooledDown() {
  const now = Date.now();
  if (now - (+ls.get(K_DISMISS) || 0) < 24 * H) return false;
  if (now - (+ls.get(K_DONE) || 0) < 72 * H) return false;
  return true;
}
function tryShow(delay) {
  clearTimeout(openTimer);
  if (!pending || isTv) return;
  openTimer = setTimeout(() => {
    if (!pending) return;
    if (modalOpen() || document.hidden || !cooledDown()) { if (cooledDown()) tryShow(1500); return; }
    if (card && !card.hidden) return;
    pending = false;
    open();
  }, delay);
}
function arm(delay) { if (cooledDown()) { pending = true; tryShow(delay); } }

function init() {
  if (isTv) return; // the TV hub screen stays clean
  build();
  const now = Date.now();
  // Session counting: a new browser session = a new visit.
  const newSession = !ss.get(K_SEEN_SESSION);
  const visitsBefore = parseInt(ls.get(K_VISITS) || "0", 10) || 0;
  if (newSession) { ss.set(K_SEEN_SESSION, "1"); ls.set(K_VISITS, String(visitsBefore + 1)); }
  // Back from a game (launch link tapped earlier, or browser Back / bfcache restore).
  const launchedAt = +ls.get(K_LAUNCH) || 0;
  const backFromGame = launchedAt > 0 && now - launchedAt < LAUNCH_WINDOW;
  if (backFromGame) ls.set(K_LAUNCH, "0");
  const returning = newSession && visitsBefore >= 1;

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#modalActions .launch-btn[href]")) { ls.set(K_LAUNCH, String(Date.now())); return; }
    if (t.closest(".tile")) {
      cardTaps++;
      if (cardTaps >= NEED_CARD_TAPS && Date.now() - startedAt >= DWELL_MS) arm(1800);
    }
  }, true);

  if (backFromGame) arm(2500);
  else if (returning) arm(4000);
  // First-visit dwell path: only after real time AND card taps (checked on taps and on a timer).
  setTimeout(() => { if (cardTaps >= NEED_CARD_TAPS) arm(1500); }, DWELL_MS + 100);

  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    const la = +ls.get(K_LAUNCH) || 0;
    if (la > 0 && Date.now() - la < LAUNCH_WINDOW) { ls.set(K_LAUNCH, "0"); arm(2500); }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    const la = +ls.get(K_LAUNCH) || 0;
    if (la > 0 && Date.now() - la < LAUNCH_WINDOW && Date.now() - la > 1500) { ls.set(K_LAUNCH, "0"); arm(2000); } // back on the Hub tab after a game
    else if (pending) tryShow(1500);
  });
}
window.__hubFeedback = { open, close: () => close(true) };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
