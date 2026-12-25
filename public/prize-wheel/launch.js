/* Arcades on Acid — shared "Pick a Prize Wheel" launcher (credit: JS47)
 * Any game can call:
 *   AcidPrizeWheel.url({ from: "bingo", winner: "Name", players: 5, ret: "/" })
 *   AcidPrizeWheel.open({ from: "bingo", winner: "Name", players: 5 })          // full page
 *   AcidPrizeWheel.embed(containerEl, { from: "quiz", winner: "Name", players: 4 }, onResult)
 * Listens for postMessage { type: "aoa-prize-wheel-result" | "aoa-prize-wheel-close" } from the same origin.
 */
(function () {
  "use strict";
  function url(o) {
    o = o || {};
    var q = new URLSearchParams();
    if (o.from) q.set("from", o.from);
    if (o.winner) q.set("winner", o.winner);
    if (o.players) q.set("players", String(o.players));
    if (o.ret) q.set("return", o.ret);
    if (o.embed) q.set("embed", "1");
    var s = q.toString();
    return "/prize-wheel/" + (s ? "?" + s : "");
  }
  function open(o) { location.href = url(o); }
  function embed(container, o, onResult) {
    o = Object.assign({}, o || {}, { embed: true });
    var f = document.createElement("iframe");
    f.src = url(o); f.title = "Pick a Prize Wheel"; f.setAttribute("allow", "autoplay");
    f.style.cssText = "border:0;width:100%;height:100%;display:block;background:#12041f";
    container.appendChild(f);
    function onMsg(e) {
      if (e.origin !== location.origin || !e.data || e.source !== f.contentWindow) return;
      if (e.data.type === "aoa-prize-wheel-result" && onResult) onResult(e.data);
      if (e.data.type === "aoa-prize-wheel-close") { window.removeEventListener("message", onMsg); f.remove(); if (o.onClose) o.onClose(); }
    }
    window.addEventListener("message", onMsg);
    return f;
  }
  window.AcidPrizeWheel = { url: url, open: open, embed: embed };
})();
