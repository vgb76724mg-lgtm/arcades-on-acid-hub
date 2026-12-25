// Arcades on Acid Hub — Acid Wallet profile chip + setup / switch player (25 Dec 2026, local, JS47).
// Returning phones pick up their saved Acid Wallet profile automatically; new phones get a quick setup.
// Fun chips only · zero cash-out · no real-world value.
import {
  getProfile, saveProfile, unlockOwner, isReservedOwnerName, RESERVED_NAME_MSG, CAST, castSrc, selfieToSprite, fmtChips,
} from "/aoaProfile.js";

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CSS = [
".aoaHubWallet{display:flex;align-items:center;gap:10px;margin:10px 0 4px;padding:8px 12px;border-radius:16px;background:linear-gradient(160deg,#1b1240,#0d1f3d);border:2px solid #ffd23f;color:#fff;box-shadow:0 0 14px #ff4f9a55;max-width:100%;box-sizing:border-box}",
".aoaHubWallet img.hwAv{width:52px;height:52px;border-radius:12px;object-fit:contain;background:#fff;border:2px solid #fff;image-rendering:pixelated;flex:0 0 auto}",
".aoaHubWallet .hwText{flex:1 1 auto;min-width:0}",
".aoaHubWallet .hwName{font-weight:900;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
".aoaHubWallet .hwChips{font-weight:800;color:#7cf06b;font-size:14px}",
".aoaHubWallet .hwSub{font-size:12px;opacity:.8}",
".aoaHubWallet button{flex:0 0 auto;min-height:40px;padding:6px 10px;border-radius:999px;border:2px solid #18c3b8;background:#0b2a3a;color:#9fe8ff;font-weight:800;cursor:pointer}",
".aoaHubWallet.hwNew{border-style:dashed}",
".hwModal{position:fixed;inset:0;background:#000b;z-index:200;display:flex;align-items:center;justify-content:center;padding:12px}",
".hwModal[hidden]{display:none}",
".hwCard{width:min(420px,100%);max-height:94vh;overflow:auto;box-sizing:border-box;padding:16px;border-radius:20px;background:linear-gradient(160deg,#1b1240,#0d1f3d);border:3px solid #ffd23f;color:#fff;text-align:center}",
".hwCard h2{margin:0 0 6px;color:#ffd23f;font-size:22px}",
".hwCard label{display:block;text-align:left;font-weight:800;margin:8px 0 4px}",
".hwCard input[type=text],.hwCard input[type=password]{width:100%;box-sizing:border-box;font-size:20px;padding:10px;border-radius:12px;border:3px solid #18c3b8;min-height:48px}",
".hwCast{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}",
".hwCast button{padding:3px;border-radius:12px;border:3px solid transparent;background:#ffffff14;color:#fff;font-size:11px;font-weight:700;min-height:64px;cursor:pointer}",
".hwCast button.sel{border-color:#ffd23f;background:#ffd23f33}",
".hwCast img{width:44px;height:44px;object-fit:contain;display:block;margin:0 auto}",
".hwBtns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:10px}",
".hwBtns button,.hwBtns label{min-height:46px;padding:8px 14px;border-radius:12px;border:2px solid #fff;font-weight:900;font-size:16px;cursor:pointer;background:#18c3b8;color:#06121a}",
".hwBtns .hwPrimary{background:linear-gradient(180deg,#ffe066,#ffb300);color:#3a2208}",
".hwErr{color:#ffb3c7;font-weight:800;min-height:1.2em;margin-top:6px}",
".hwLink{background:none;border:none;color:#9fe8ff;text-decoration:underline;font-size:14px;cursor:pointer;padding:6px}",
".hwNote{font-size:12px;opacity:.8;margin-top:6px}",
].join("\n");

function boot() {
  if (location.pathname.startsWith("/tv")) return; // TV hub stays clean
  const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
  const header = document.querySelector(".hub-header");
  if (!header) return;
  const chip = document.createElement("section");
  chip.className = "aoaHubWallet"; chip.id = "hubWallet"; chip.dataset.testid = "hub-wallet"; chip.setAttribute("aria-label", "Acid Wallet profile");
  header.after(chip);

  const modal = document.createElement("div");
  modal.className = "hwModal"; modal.id = "hwModal"; modal.hidden = true; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true");
  document.body.appendChild(modal);

  let draft = null;
  function paintChip() {
    const p = getProfile();
    if (p.hasProfile) {
      chip.classList.remove("hwNew");
      chip.innerHTML = '<img class="hwAv" alt="" src="' + esc(p.avatarSrc) + '"><div class="hwText"><div class="hwName" data-testid="hub-wallet-name">👛 ' + esc(p.name) + (p.owner ? ' <span style="font-size:12px;color:#ffd23f">👑 owner</span>' : "") + '</div>' +
        '<div class="hwChips" data-testid="hub-wallet-chips">🪙 ' + fmtChips(p.chips) + ' Acid Chips</div><div class="hwSub">Acid Wallet · picked up automatically on this phone</div></div>' +
        '<button type="button" id="hwSwitch" data-testid="hub-switch-player">Switch player</button>';
    } else {
      chip.classList.add("hwNew");
      chip.innerHTML = '<img class="hwAv" alt="" src="' + castSrc("perp_boy") + '"><div class="hwText"><div class="hwName">👛 Your Acid Wallet</div><div class="hwSub">Set up your player name + sprite once — every game picks it up.</div></div>' +
        '<button type="button" id="hwSwitch" data-testid="hub-setup-profile">Set up</button>';
    }
    chip.querySelector("#hwSwitch").onclick = () => openModal();
  }

  function castGrid(sel, selfie) {
    let h = '<div class="hwCast" role="group" aria-label="Pick your sprite">';
    if (selfie) h += '<button type="button" data-s="selfie" class="' + (sel === "selfie" ? "sel" : "") + '"><img alt="" src="' + selfie + '"><span>My selfie</span></button>';
    for (const c of CAST) h += '<button type="button" data-s="' + c.id + '" class="' + (sel === c.id ? "sel" : "") + '"><img alt="" src="' + castSrc(c.id) + '"><span>' + esc(c.name) + "</span></button>";
    return h + "</div>";
  }

  function openModal(msg) {
    const p = getProfile();
    draft = { name: p.name || "", sprite: p.selfie ? "selfie" : p.sprite, selfie: p.selfie || null };
    modal.hidden = false;
    renderModal(msg);
  }
  function renderModal(msg) {
    const p = getProfile();
    modal.innerHTML = '<div class="hwCard"><h2>👛 ' + (p.hasProfile ? "SWITCH PLAYER / EDIT" : "SET UP YOUR ACID WALLET") + '</h2>' +
      '<label for="hwName">Player name</label><input type="text" id="hwName" maxlength="16" autocomplete="off" placeholder="Your nickname" value="' + esc(draft.name) + '">' +
      '<label>Your sprite <small style="font-weight:400">(or make one from a selfie)</small></label>' + castGrid(draft.sprite, draft.selfie) +
      '<div class="hwBtns"><label>🤳 Selfie → sprite<input type="file" id="hwSelfie" accept="image/*" capture="user" hidden></label>' +
      '<button type="button" class="hwPrimary" id="hwSave" data-testid="hub-wallet-save">SAVE</button>' +
      '<button type="button" id="hwClose">Close</button></div>' +
      '<div class="hwErr" id="hwErr" role="alert">' + esc(msg || "") + '</div>' +
      '<button type="button" class="hwLink" id="hwOwner">Owner? Unlock with PIN</button>' +
      '<div id="hwOwnerRow" hidden style="display:flex;gap:6px"><input type="password" id="hwPin" inputmode="numeric" maxlength="12" placeholder="Owner PIN"><button type="button" id="hwPinGo">Unlock</button></div>' +
      '<div class="hwNote">🪙 ' + fmtChips(p.chips) + ' Acid Chips · fun chips only · zero cash-out · no real-world value.<br>Photos stay on this phone; only the pixel sprite is shared.</div></div>';
    const err = modal.querySelector("#hwErr");
    modal.querySelector("#hwName").oninput = e => { draft.name = e.target.value; };
    modal.querySelectorAll(".hwCast button").forEach(b => b.onclick = () => { draft.sprite = b.dataset.s; modal.querySelectorAll(".hwCast button").forEach(x => x.classList.toggle("sel", x === b)); });
    modal.querySelector("#hwSelfie").onchange = async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try { draft.selfie = await selfieToSprite(f); draft.sprite = "selfie"; renderModal(); }
      catch { err.textContent = "Sorry, couldn't read that picture — try another."; }
    };
    modal.querySelector("#hwOwner").onclick = () => { const r = modal.querySelector("#hwOwnerRow"); r.hidden = !r.hidden; r.style.display = r.hidden ? "none" : "flex"; };
    modal.querySelector("#hwPinGo").onclick = () => {
      const res = unlockOwner(modal.querySelector("#hwPin").value);
      if (!res.ok) { err.textContent = res.msg; return; }
      draft.name = draft.name || res.profile.name || "Gav";
      renderModal("Owner phone unlocked ✓");
    };
    modal.querySelector("#hwClose").onclick = () => { modal.hidden = true; };
    modal.querySelector("#hwSave").onclick = () => {
      const useSelfie = draft.sprite === "selfie" && !!draft.selfie;
      const res = saveProfile({ name: draft.name, sprite: useSelfie ? undefined : draft.sprite, selfie: draft.selfie || undefined, useSelfie });
      if (!res.ok) { err.textContent = res.msg; modal.querySelector("#hwName").focus(); return; }
      modal.hidden = true; paintChip();
    };
  }
  modal.addEventListener("click", e => { if (e.target === modal) modal.hidden = true; });
  window.addEventListener("aoa-profile-change", paintChip);
  window.addEventListener("storage", paintChip);
  window.addEventListener("pageshow", paintChip);
  paintChip();
  const p = getProfile();
  if (p.hasProfile && isReservedOwnerName(p.name) && !p.owner) openModal(RESERVED_NAME_MSG);
  window.__aoaHubWallet = { getProfile, openModal };
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
