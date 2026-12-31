/*! Arcades on Acid — shared Owner Acid Wallet (25 Dec 2026, local build, credit: JS47)
 * Exposes window.AcidWallet for the Hub, On't Graft and any future Arcades on Acid page.
 * Stored in localStorage "aoa_acid_wallet_v1" (same origin = shared by every page on the Hub).
 * Fun play tokens only · zero cash value · no real money.
 *
 * API:
 *   AcidWallet.get()                  -> snapshot { owner, ownerRecognised, guestPreview, name, balance, avatar, badge,
 *                                                   clubPass, passPrizesUnlocked, medals, isGuestSaved }
 *   AcidWallet.getBalance()           -> number
 *   AcidWallet.setBalance(n)          -> new balance
 *   AcidWallet.addTokens(delta, why)  -> new balance (never below 0)
 *   AcidWallet.isOwner()              -> true when the owner wallet is showing
 *   AcidWallet.isPassPrizesUnlocked() -> true for the owner
 *   AcidWallet.getAvatar()            -> avatar URL
 *   AcidWallet.getMedals()            -> [{ id, icon, label }]
 *   AcidWallet.addMedal({id,icon,label})
 *   AcidWallet.unlockOwner(pin)       -> { ok, msg }
 *   AcidWallet.topUp()                -> owner only, back to 200,000
 *   AcidWallet.previewAsGuest(on)     -> owner switches to / from walk-in guest view
 *   AcidWallet.lockOwner()            -> forget owner on this phone (needs PIN again)
 *   AcidWallet.saveGuest(name)        -> { ok, msg, reserved? }  (plain Gav / Gavin blocked)
 *   AcidWallet.isReservedName(name)
 *   AcidWallet.open() / AcidWallet.close()
 *   AcidWallet.mountPill(targetEl)    -> puts the pill inside targetEl (Hub does this itself)
 *   Events: window "acid-wallet-change" (detail = snapshot); also listens to "storage" from other tabs.
 */
(function () {
  "use strict";
  if (window.AcidWallet) return;

  var KEY = "aoa_acid_wallet_v1";
  var OWNER_PIN = "4444";
  var OWNER_START = 200000;
  var OWNER_AVATAR = "/assets/gav-plasterer-avatar.png";
  var GUEST_AVATAR = "/art/perp_boy.webp";
  var FOUNDER = { id: "founder", icon: "🥇", label: "FOUNDER" };
  var RESERVED_MSG = "Plain \u201CGav\u201D and \u201CGavin\u201D are reserved for the owner \uD83D\uDE09 Add something to it, like \u201CGav B\u201D or \u201CGavin 2\u201D.";

  function defaults() {
    return {
      v: 1,
      ownerRecognised: false,   // this phone/browser has unlocked the owner wallet
      guestPreview: false,      // owner chose to look at it as a walk-in guest
      ownerBalance: OWNER_START,
      ownerMedals: [FOUNDER],
      guest: { name: "", balance: 0, saved: false },
      updatedAt: 0
    };
  }
  function load() {
    var d = defaults();
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && typeof raw === "object") {
        d.ownerRecognised = raw.ownerRecognised === true;
        d.guestPreview = raw.guestPreview === true;
        if (typeof raw.ownerBalance === "number" && isFinite(raw.ownerBalance)) d.ownerBalance = Math.max(0, Math.round(raw.ownerBalance));
        if (Array.isArray(raw.ownerMedals) && raw.ownerMedals.length) d.ownerMedals = raw.ownerMedals;
        if (raw.guest && typeof raw.guest === "object") {
          d.guest.name = String(raw.guest.name || "").slice(0, 16);
          d.guest.balance = Math.max(0, Math.round(Number(raw.guest.balance) || 0));
          d.guest.saved = raw.guest.saved === true;
        }
        d.updatedAt = raw.updatedAt || 0;
      }
    } catch (e) {}
    return d;
  }
  function save(d) {
    d.updatedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  }
  function ownerShowing(d) { return d.ownerRecognised && !d.guestPreview; }
  function cleanName(s) {
    return String(s == null ? "" : s).replace(/[<>"'&\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
  }
  function isReservedName(name) {
    var t = String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
    return t === "gav" || t === "gavin";
  }
  var fmt = function (n) { return Math.round(Number(n) || 0).toLocaleString("en-GB"); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  function snapshot() {
    var d = load();
    var own = ownerShowing(d);
    return {
      owner: own,
      ownerRecognised: d.ownerRecognised,
      guestPreview: d.ownerRecognised && d.guestPreview,
      name: own ? "Gav" : (d.guest.saved ? d.guest.name : ""),
      balance: own ? d.ownerBalance : d.guest.balance,
      avatar: own ? OWNER_AVATAR : GUEST_AVATAR,
      badge: own ? "\uD83D\uDC51 OWNER" : "",
      clubPass: own ? "VIP FULL CLUB PASS \u00B7 UNLOCKED" : "WALK-IN \u00B7 FREE PLAY",
      passPrizesUnlocked: own,
      medals: own ? d.ownerMedals.slice() : [],
      isGuestSaved: d.guest.saved
    };
  }
  function emit() {
    paintPill();
    if (drawer && !drawer.hidden) renderDrawer();
    try { window.dispatchEvent(new CustomEvent("acid-wallet-change", { detail: snapshot() })); } catch (e) {}
  }

  function unlockOwner(pin) {
    if (String(pin == null ? "" : pin).trim() !== OWNER_PIN) return { ok: false, msg: "That PIN didn\u2019t match \u2014 try again." };
    var d = load();
    var first = !d.ownerRecognised;
    d.ownerRecognised = true;
    d.guestPreview = false;
    if (d.guest && d.guest.name === OWNER_PIN) { d.guest.name = ""; d.guest.saved = false; }
    if (first && !(d.ownerBalance > 0)) d.ownerBalance = OWNER_START;
    if (!d.ownerMedals || !d.ownerMedals.length) d.ownerMedals = [FOUNDER];
    save(d);
    ui.msg = ""; ui.msgKind = "";
    emit();
    return { ok: true, msg: "Welcome back, Gav \uD83D\uDC51" };
  }
  function stripOwnerParam() {
    try {
      var u = new URL(location.href);
      // Strip "owner" (any value, even a mistyped PIN) plus "ownerPin"/"pin" if ever present,
      // so the private unlock link never lingers in the address bar or gets shared.
      var SECRET_KEYS = ["owner", "ownerpin", "pin"];
      var keys = [];
      u.searchParams.forEach(function (_v, k) { if (SECRET_KEYS.indexOf(k.toLowerCase()) !== -1 && keys.indexOf(k) === -1) keys.push(k); });
      if (!keys.length) return;
      var pin = u.searchParams.get("owner");
      keys.forEach(function (k) { u.searchParams.delete(k); });
      var q = u.searchParams.toString();
      history.replaceState(history.state, "", u.pathname + (q ? "?" + q : "") + u.hash);
      if (pin === OWNER_PIN) unlockOwner(pin);
    } catch (e) {}
  }

  window.addEventListener("aoa-owner-display-change", function () {
    paintPill();
    if (drawer && !drawer.hidden) renderDrawer();
  });

  var AcidWallet = {
    KEY: KEY,
    OWNER_AVATAR: OWNER_AVATAR,
    RESERVED_MSG: RESERVED_MSG,
    get: snapshot,
    getBalance: function () { return snapshot().balance; },
    setBalance: function (n) {
      var d = load(); n = Math.max(0, Math.round(Number(n) || 0));
      if (ownerShowing(d)) d.ownerBalance = n; else d.guest.balance = n;
      save(d); emit(); return n;
    },
    addTokens: function (delta) {
      var s = snapshot(); return AcidWallet.setBalance(s.balance + (Number(delta) || 0));
    },
    isOwner: function () { return snapshot().owner; },
    isPassPrizesUnlocked: function () { return snapshot().passPrizesUnlocked; },
    getAvatar: function () { return snapshot().avatar; },
    getMedals: function () { return snapshot().medals; },
    addMedal: function (m) {
      if (!m || !m.id) return false;
      var d = load();
      if (d.ownerMedals.some(function (x) { return x.id === m.id; })) return false;
      d.ownerMedals.push({ id: String(m.id), icon: String(m.icon || "\uD83C\uDFC5"), label: String(m.label || m.id).toUpperCase() });
      save(d); emit(); return true;
    },
    unlockOwner: unlockOwner,
    topUp: function () {
      var d = load(); if (!ownerShowing(d)) return false;
      d.ownerBalance = OWNER_START; save(d); emit(); return true;
    },
    previewAsGuest: function (on) {
      var d = load(); if (!d.ownerRecognised) return false;
      d.guestPreview = on !== false; save(d); emit(); return true;
    },
    lockOwner: function () {
      var d = load(); d.ownerRecognised = false; d.guestPreview = false; save(d); emit(); return true;
    },
    isReservedName: isReservedName,
    saveGuest: function (name) {
      var nm = cleanName(name);
      if (!nm) return { ok: false, msg: "Pop in a player name first \uD83D\uDE42" };
      if (nm === OWNER_PIN) return unlockOwner(nm);
      if (isReservedName(nm)) return { ok: false, reserved: true, msg: RESERVED_MSG + " If that\u2019s you, pop your Owner PIN below \uD83D\uDC51" };
      var d = load(); d.guest.name = nm; d.guest.saved = true; save(d); emit();
      return { ok: true, msg: "Saved \u2014 welcome, " + nm + "!" };
    },
    open: function () { openDrawer(); },
    close: function () { closeDrawer(); },
    mountPill: function (el) { mountPill(el); }
  };
  window.AcidWallet = AcidWallet;

  /* ---------------- UI ---------------- */
  var pill = null, drawer = null, ui = { pinOpen: false, msg: "", msgKind: "" };

  function mountPill(target) {
    if (pill || !target) return;
    pill = document.createElement("button");
    pill.type = "button";
    pill.id = "acidWalletPill";
    pill.className = "aw-pill";
    pill.setAttribute("aria-haspopup", "dialog");
    pill.setAttribute("aria-controls", "acidWalletDrawer");
    pill.addEventListener("click", openDrawer);
    target.appendChild(pill);
    paintPill();
  }
  function paintPill() {
    if (!pill) return;
    var s = snapshot();
    if (s.owner) {
      pill.classList.add("aw-owner");
      pill.innerHTML = '<img class="aw-pill-av" alt="" src="' + OWNER_AVATAR + '">' +
        '<span class="aw-pill-txt"><span class="aw-pill-name">Gav \uD83D\uDC51</span><span class="aw-pill-bal" data-testid="aw-pill-balance">' + fmt(s.balance) + ' <small>TKNS</small></span></span>';
      pill.setAttribute("aria-label", "Player: Gav, owner, " + fmt(s.balance) + " tokens");
    } else {
      pill.classList.remove("aw-owner");
      var label = s.isGuestSaved && s.name ? esc(s.name) : "Player";
      pill.innerHTML = '<span class="aw-pill-ico" aria-hidden="true">\uD83D\uDCB3</span>' +
        '<span class="aw-pill-txt"><span class="aw-pill-name">' + label + '</span>' +
        (s.isGuestSaved ? '<span class="aw-pill-bal">' + fmt(s.balance) + ' <small>TKNS</small></span>' : '') + '</span>';
      pill.setAttribute("aria-label", "Player" + (s.isGuestSaved ? ": " + s.name : ""));
    }
  }

  function ensureDrawer() {
    if (drawer) return;
    drawer = document.createElement("div");
    drawer.id = "acidWalletDrawer";
    drawer.className = "aw-layer";
    drawer.hidden = true;
    document.body.appendChild(drawer);
    drawer.addEventListener("click", function (e) { if (e.target === drawer) closeDrawer(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer && !drawer.hidden) closeDrawer(); });
  }
  function openDrawer() {
    ensureDrawer();
    ui.pinOpen = false; ui.msg = ""; ui.msgKind = "";
    drawer.hidden = false;
    document.documentElement.classList.add("aw-open");
    renderDrawer();
    var c = drawer.querySelector(".aw-close"); if (c) c.focus({ preventScroll: true });
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.hidden = true;
    document.documentElement.classList.remove("aw-open");
    if (pill) pill.focus({ preventScroll: true });
  }

  function medalsHtml(list) {
    var h = '<div class="aw-medals" aria-label="Medals tray">';
    for (var i = 0; i < list.length; i++) h += '<span class="aw-medal" title="' + esc(list[i].label) + '">' + esc(list[i].icon) + ' ' + esc(list[i].label) + '</span>';
    for (var j = list.length; j < 4; j++) h += '<span class="aw-medal aw-medal-empty" aria-hidden="true">\u00B7</span>';
    return h + "</div>";
  }

  function renderDrawer() {
    if (!drawer) return;
    var s = snapshot();
    var msg = ui.msg ? '<div class="aw-msg ' + (ui.msgKind === "err" ? "aw-msg-err" : "aw-msg-ok") + '" id="awMsg" role="alert">' + esc(ui.msg) + "</div>" : '<div class="aw-msg" id="awMsg" role="alert"></div>';
    var body;
    if (s.owner) {
      body =
        '<div class="aw-id">' +
          '<div class="aw-av-wrap"><img class="aw-av" id="awOwnerAvatar" alt="Gav the plasterer" src="' + OWNER_AVATAR + '"><span class="aw-crown" aria-hidden="true">\uD83D\uDC51</span></div>' +
          '<div class="aw-id-txt"><div class="aw-kicker">PLAYER</div><div class="aw-name" data-testid="aw-name">Gav <span class="aw-owner-badge">\uD83D\uDC51 OWNER</span></div>' +
          medalsHtml(s.medals) + '</div>' +
        '</div>' +
        '<div class="aw-balance-card"><div class="aw-balance" data-testid="aw-balance">' + fmt(s.balance) + '</div><div class="aw-balance-lbl">ACID TOKENS</div>' +
          '<div class="aw-fine">FUN PLAY TOKENS \u00B7 ZERO CASH VALUE</div></div>' +
        '<div class="aw-pass" data-testid="aw-pass">\uD83D\uDC51 VIP FULL CLUB PASS \u00B7 PASS PRIZES UNLOCKED</div>' +
        '<div class="aw-owner-ctrls"><div class="aw-ctrls-title">\uD83D\uDD10 Owner quick controls</div>' +
          '<button type="button" class="aw-btn aw-btn-gold" id="awTopUp">\u21BA Top Up to 200,000</button>' +
          '<div class="aw-row"><button type="button" class="aw-btn" id="awPreview">\uD83D\uDC41\uFE0F Guest Preview</button>' +
          '<button type="button" class="aw-btn aw-btn-dim" id="awLock">\uD83D\uDD12 Lock owner</button></div>' +
          '<div class="aw-hint">Guest Preview shows what walk-ins see. This phone stays recognised as Gav.</div></div>';
    } else {
      var back = s.guestPreview
        ? '<button type="button" class="aw-btn aw-btn-gold aw-back" id="awBackOwner">\uD83D\uDC51 Back to Owner (Gav)</button><div class="aw-hint">Guest Preview on \u2014 this is how walk-in players see it.</div>'
        : "";
      body =
        '<div class="aw-id">' +
          '<div class="aw-av-wrap aw-av-guest"><span class="aw-guest-ico" aria-hidden="true">\uD83D\uDCB3</span></div>' +
          '<div class="aw-id-txt"><div class="aw-kicker">PLAYER</div><div class="aw-name" data-testid="aw-name">' + (s.isGuestSaved ? esc(s.name) : "Walk-in Guest") + '</div>' +
          '<div class="aw-guest-sub">' + (s.isGuestSaved ? "Saved on this phone" : "Pick your name") + '</div></div>' +
        '</div>' +
        back +
        '<div class="aw-balance-card"><div class="aw-balance" data-testid="aw-balance">' + fmt(s.balance) + '</div><div class="aw-balance-lbl">ACID TOKENS</div>' +
          '<div class="aw-fine">FUN PLAY TOKENS \u00B7 ZERO CASH VALUE</div></div>' +
        '<div class="aw-pass aw-pass-guest">\uD83C\uDF9F\uFE0F WALK-IN \u00B7 FREE PLAY</div>' +
        '<form class="aw-guest-form" id="awGuestForm" autocomplete="off">' +
          '<label for="awGuestName">' + (s.isGuestSaved ? "Change your player name" : "Pick a player name") + '</label>' +
          '<div class="aw-row"><input type="text" id="awGuestName" maxlength="16" placeholder="e.g. Sam" value="' + esc(s.isGuestSaved ? s.name : "") + '">' +
          '<button type="submit" class="aw-btn aw-btn-gold" id="awGuestSave">SAVE</button></div></form>' +
        (s.guestPreview ? "" :
          '<button type="button" class="aw-pin-toggle" id="awPinToggle" aria-expanded="' + (ui.pinOpen ? "true" : "false") + '">\uD83D\uDD11 Owner PIN</button>' +
          '<form class="aw-row aw-pin-row" id="awPinForm"' + (ui.pinOpen ? "" : " hidden") + ' autocomplete="off">' +
            '<input type="password" id="awPin" inputmode="numeric" maxlength="12" placeholder="Owner PIN" aria-label="Owner PIN">' +
            '<button type="submit" class="aw-btn" id="awPinGo">Unlock</button></form>');
    }
    drawer.innerHTML = '<div class="aw-card' + (s.owner ? " aw-card-owner" : "") + '" role="dialog" aria-modal="true" aria-labelledby="awTitle">' +
      '<div class="aw-head"><h2 id="awTitle">\uD83D\uDC64 Your Profile</h2><button type="button" class="aw-close" aria-label="Close">\u2715</button></div>' +
      body + msg +
      '<div class="aw-foot">ARCADES ON ACID \u00B7 JS47 \u00B7 FREE PLAY ONLY</div></div>';

    drawer.querySelector(".aw-close").onclick = closeDrawer;
    var top = drawer.querySelector("#awTopUp");
    if (top) top.onclick = function () { AcidWallet.topUp(); flash("Topped up to 200,000 \uD83E\uDE99", "ok"); };
    var pv = drawer.querySelector("#awPreview");
    if (pv) pv.onclick = function () { ui.msg = ""; AcidWallet.previewAsGuest(true); };
    var lk = drawer.querySelector("#awLock");
    if (lk) lk.onclick = function () { ui.msg = ""; AcidWallet.lockOwner(); flash("Owner locked on this phone.", "ok"); };
    var bk = drawer.querySelector("#awBackOwner");
    if (bk) bk.onclick = function () { ui.msg = ""; AcidWallet.previewAsGuest(false); };
    var gf = drawer.querySelector("#awGuestForm");
    if (gf) gf.onsubmit = function (e) {
      e.preventDefault();
      var r = AcidWallet.saveGuest(drawer.querySelector("#awGuestName").value);
      if (!r.ok) {
        var keep = drawer.querySelector("#awGuestName").value;
        if (r.reserved) ui.pinOpen = true;
        flash(r.msg, "err");
        if (r.reserved) { var pinInp = drawer.querySelector("#awPin"); if (pinInp) pinInp.focus(); }
        else { var inp = drawer.querySelector("#awGuestName"); if (inp) { inp.value = keep; inp.focus(); } }
      } else flash(r.msg, "ok");
    };
    var pt = drawer.querySelector("#awPinToggle");
    if (pt) pt.onclick = function () {
      ui.pinOpen = !ui.pinOpen;
      var row = drawer.querySelector("#awPinForm"); row.hidden = !ui.pinOpen;
      pt.setAttribute("aria-expanded", ui.pinOpen ? "true" : "false");
      if (ui.pinOpen) drawer.querySelector("#awPin").focus();
    };
    var pf = drawer.querySelector("#awPinForm");
    if (pf) pf.onsubmit = function (e) {
      e.preventDefault();
      var r = unlockOwner(drawer.querySelector("#awPin").value);
      if (!r.ok) flash(r.msg, "err"); else { ui.msg = ""; ui.msgKind = ""; }
    };
  }
  function flash(text, kind) {
    ui.msg = text; ui.msgKind = kind;
    if (drawer && !drawer.hidden) {
      renderDrawerKeepInputs();
    }
  }
  function renderDrawerKeepInputs() {
    var g = drawer.querySelector("#awGuestName"); var gv = g ? g.value : null;
    renderDrawer();
    var g2 = drawer.querySelector("#awGuestName"); if (g2 && gv != null && ui.msgKind === "err") g2.value = gv;
  }

  function bootHub() {
    stripOwnerParam();
    var isTv = location.pathname.indexOf("/tv") === 0 || new URLSearchParams(location.search).get("tv") === "1";
    var actions = document.querySelector(".hub-top-actions");
    if (actions && !isTv) {
      var holder = document.createElement("span");
      holder.className = "aw-pill-slot";
      var prof = document.getElementById("hubProfileChip");
      if (prof) { actions.insertBefore(holder, prof); prof.classList.add("aw-replaced-profile"); }
      else actions.insertBefore(holder, actions.firstChild);
      mountPill(holder);
    }
    window.addEventListener("storage", function (e) { if (!e.key || e.key === KEY) { paintPill(); if (drawer && !drawer.hidden) renderDrawer(); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootHub); else bootHub();
  // Run the URL unlock as early as possible too (before DOM ready) so other scripts see the owner state.
  stripOwnerParam();
})();
