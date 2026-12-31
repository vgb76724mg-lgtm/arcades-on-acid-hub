// Friend links owner panel (27 Dec 2026, JS47) — isolated layer.
// Adds a "Friend link" box inside the existing Owner panel, only after the PIN gate is unlocked.
// The PIN is picked up from the owner's own successful unlock request (kept in memory only).
(function () {
  "use strict";
  var pin = "";
  var STORE = "aoaFriendLink.hub";
  var origFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    var p = origFetch.apply(this, arguments);
    if (url.indexOf("/api/owner/auth") !== -1 && init && typeof init.body === "string") {
      var sent = "";
      try { sent = String(JSON.parse(init.body).pin || ""); } catch (e) {}
      p.then(function (res) { return res.clone().json(); }).then(function (d) {
        if (d && d.ok && sent) { pin = sent; setTimeout(refresh, 50); }
      }).catch(function () {});
    }
    return p;
  };

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text) n.textContent = text;
    return n;
  }
  function fmt(ms) {
    try { return new Date(ms).toLocaleString("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) + " (UK time)"; } catch (e) { return new Date(ms).toString(); }
  }
  function saved() { try { return JSON.parse(localStorage.getItem(storeKey()) || "null"); } catch (e) { return null; } }
  function save(v) { try { if (v) localStorage.setItem(storeKey(), JSON.stringify(v)); else localStorage.removeItem(storeKey()); } catch (e) {} }

  var box, linkInput, info, msg, daysInput, killBtn, copyBtn, targetSel;
  function target() { return (targetSel && targetSel.value) || "hub"; }
  function targetName() { return { hub: "the Hub", bingo: "Bingo", blackjack: "Blackjack" }[target()] || "the Hub"; }
  function storeKey() { return "aoaFriendLink." + target(); }

  function build() {
    var board = document.getElementById("ownerBoard");
    if (!board || document.getElementById("friendLinkBox")) return;
    box = el("div", { id: "friendLinkBox" });
    box.style.cssText = "margin:14px 0 4px;padding:12px;border-radius:14px;border:1px solid rgba(255,210,63,.45);background:rgba(255,255,255,.05);text-align:left";
    var h = el("div", { id: "friendLinkTitle" }, "🔗 Friend link to the Hub");
    h.style.cssText = "font-weight:800;color:#ffd23f;margin-bottom:6px";
    box.appendChild(h);
    var row = el("div");
    row.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap";
    var tlab = el("label", { "for": "friendLinkTarget" }, "Game:");
    targetSel = el("select", { id: "friendLinkTarget" });
    [["hub", "Hub"], ["bingo", "Bingo"], ["blackjack", "Blackjack"]].forEach(function (o) {
      var op = el("option", { value: o[0] }, o[1]); targetSel.appendChild(op);
    });
    targetSel.style.cssText = "padding:6px;border-radius:8px;font-size:15px";
    row.appendChild(tlab); row.appendChild(targetSel);
    targetSel.addEventListener("change", function () { msg.textContent = ""; refresh(); });
    var lab = el("label", { "for": "friendLinkDays" }, "Days it lasts:");
    daysInput = el("input", { id: "friendLinkDays", type: "number", min: "1", max: "60", value: "14", inputmode: "numeric" });
    daysInput.style.cssText = "width:64px;padding:6px;border-radius:8px";
    var makeBtn = el("button", { type: "button", id: "friendLinkCreateBtn", "class": "pill-btn small" }, "✨ Make link");
    row.appendChild(lab); row.appendChild(daysInput); row.appendChild(makeBtn);
    box.appendChild(row);
    linkInput = el("input", { id: "friendLinkUrl", type: "text", readonly: "readonly", placeholder: "No link made yet" });
    linkInput.style.cssText = "width:100%;box-sizing:border-box;margin-top:8px;padding:8px;border-radius:8px;font-size:13px";
    box.appendChild(linkInput);
    var row2 = el("div");
    row2.style.cssText = "display:flex;gap:8px;margin-top:8px;flex-wrap:wrap";
    copyBtn = el("button", { type: "button", id: "friendLinkCopyBtn", "class": "pill-btn small" }, "📋 Copy link");
    killBtn = el("button", { type: "button", id: "friendLinkKillBtn", "class": "pill-btn small" }, "🛑 Switch link off");
    row2.appendChild(copyBtn); row2.appendChild(killBtn);
    box.appendChild(row2);
    info = el("p", { id: "friendLinkInfo" });
    info.style.cssText = "margin:8px 0 0;font-size:13px;opacity:.9";
    msg = el("p", { id: "friendLinkMsg" });
    msg.style.cssText = "margin:4px 0 0;font-size:13px;color:#9dffb0";
    box.appendChild(info); box.appendChild(msg);
    board.appendChild(box);

    makeBtn.addEventListener("click", create);
    copyBtn.addEventListener("click", copy);
    killBtn.addEventListener("click", kill);
    linkInput.addEventListener("focus", function () { linkInput.select(); });
  }

  function api(path, extra) {
    var body = Object.assign({ pin: pin }, extra || {});
    return origFetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  }

  function showSaved(killedBefore) {
    var s = saved();
    if (!s) { linkInput.value = ""; info.textContent = "Make a link to share with a friend. It stops working by itself after the days shown."; return; }
    linkInput.value = s.url;
    var dead = Date.now() >= s.expiresAt || (killedBefore && s.createdAt <= killedBefore);
    info.textContent = dead
      ? "This link is switched off or expired. Make a new one to share again."
      : "Expires " + fmt(s.expiresAt) + ".";
  }

  function refresh() {
    build();
    if (!pin || !box) return;
    api("/api/owner/friend-links").then(function (d) {
      if (!d || !d.ok) return;
      var t = d.targets && d.targets[target()];
      var ti = document.getElementById("friendLinkTitle"); if (ti) ti.textContent = "🔗 Friend link to " + targetName();
      showSaved(t && t.killedBefore);
      if (t && t.killedBefore && !t.killDurable) {
        msg.textContent = "Note: the switch-off is only held until the server next restarts.";
      }
    }).catch(function () {});
  }

  function create() {
    msg.textContent = "";
    var days = Number(daysInput.value) || 14;
    api("/api/owner/friend-links/create", { target: target(), days: days }).then(function (d) {
      if (!d || !d.ok) { msg.textContent = "Could not make the link."; return; }
      save({ url: d.url, createdAt: d.createdAt, expiresAt: d.expiresAt });
      showSaved(0);
      msg.textContent = "New friend link ready. Tap Copy link.";
    }).catch(function () { msg.textContent = "Could not make the link."; });
  }

  function copy() {
    if (!linkInput.value) { msg.textContent = "Make a link first."; return; }
    var done = function () { msg.textContent = "Copied."; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(linkInput.value).then(done, function () { linkInput.select(); try { document.execCommand("copy"); done(); } catch (e) {} });
    } else {
      linkInput.select(); try { document.execCommand("copy"); done(); } catch (e) {}
    }
  }

  function kill() {
    if (!window.confirm("Switch off the " + targetName().replace(/^the /, "") + " friend link now? Friends using it will see that it has expired.")) return;
    api("/api/owner/friend-links/kill", { target: target() }).then(function (d) {
      if (!d || !d.ok) { msg.textContent = "Could not switch it off."; return; }
      showSaved(d.killedBefore);
      msg.textContent = d.killDurable ? "Friend link switched off." : "Friend link switched off. Note: on free hosting this switch-off is lost if the server restarts, unless it is saved permanently.";
    }).catch(function () { msg.textContent = "Could not switch it off."; });
  }

  function watch() {
    build();
    var board = document.getElementById("ownerBoard");
    if (!board) return;
    new MutationObserver(function () { if (!board.hidden) refresh(); }).observe(board, { attributes: true, attributeFilter: ["hidden"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();
})();
