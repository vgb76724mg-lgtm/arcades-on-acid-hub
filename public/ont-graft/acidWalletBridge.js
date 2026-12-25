/* OLL-422: Owner Acid Wallet <-> On't Graft bridge (JS47)
 * When the shared Acid Wallet (aoa_acid_wallet_v1) is showing the Owner (Gav), On't Graft's bank, wallet pill and
 * every bet / win read and write the shared Acid Wallet balance, so Hub <-> On't Graft stay in sync.
 * Walk-in guests keep the existing On't Graft wallet exactly as before.
 * Fun play tokens only · zero cash value.
 */
(function () {
  "use strict";
  var AW = window.AcidWallet, UI = window.OntGraftUI;
  if (!AW || !UI || !UI.wallet || UI.wallet.__acidBridged) return;
  var wallet = UI.wallet;
  function ownerOn() { try { return AW.isOwner() === true; } catch (e) { return false; } }
  var origLoad = wallet.load, origTokens = wallet.tokens, origAdd = wallet.addTokens;
  wallet.load = function () {
    var S = origLoad.call(wallet);
    if (ownerOn()) { S = Object.assign({}, S); S.chips = Math.max(0, Math.round(AW.getBalance() || 0)); }
    return S;
  };
  wallet.tokens = function () {
    if (ownerOn()) return Math.max(0, Math.round(AW.getBalance() || 0));
    return origTokens.call(wallet);
  };
  wallet.addTokens = function (n, label) {
    if (ownerOn()) {
      n = Number(n) || 0;
      var before = Math.max(0, Math.round(AW.getBalance() || 0));
      var after = Math.max(0, Math.round(before + n));
      AW.setBalance(after);
      // mirror into the legacy record for history only (balance itself always comes from the Acid Wallet)
      try { var S = origLoad.call(wallet); S.chips = after; if (label && wallet.hist) wallet.hist(S, n >= 0 ? "🍒" : "🎰", label, (n >= 0 ? "+" : "−") + Math.abs(Math.round(n))); wallet.save(S); } catch (e) {}
      return after;
    }
    return origAdd.call(wallet, n, label);
  };
  wallet.__acidBridged = true;

  // Top bar: show the Owner Acid Wallet pill (Gav plasterer avatar + shared balance) in place of the plain pill.
  var plain = document.getElementById("walletPill");
  var slot = null;
  if (plain && plain.parentNode) {
    slot = document.createElement("span");
    slot.className = "aw-pill-slot ogAwSlot";
    slot.id = "ogAcidWalletSlot";
    plain.parentNode.insertBefore(slot, plain);
    AW.mountPill(slot);
  }
  function syncPill() {
    var on = ownerOn();
    if (slot) slot.hidden = !on;
    if (plain) plain.hidden = on;
    document.body.classList.toggle("ogOwnerWallet", on);
  }
  function refresh() {
    syncPill();
    try { if (UI.render) UI.render(); } catch (e) {}
    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
  }
  window.addEventListener("acid-wallet-change", refresh);
  window.addEventListener("storage", function (e) { if (!e.key || e.key === AW.KEY) refresh(); });
  window.addEventListener("pageshow", refresh);
  syncPill();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh); else setTimeout(refresh, 0);
  window.OntGraftAcidBridge = { ownerOn: ownerOn, refresh: refresh };
})();
