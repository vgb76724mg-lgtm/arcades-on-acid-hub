// Hello TV (item 7 + item 10 fold-in, JS47). Isolated Hub layer.
// When a game room is running, the Hub shows a simple "Live TV game on right now" shortcut above the game tiles.
// Tapping it opens that room on this TV. "Share" sends the room to a mate's phone or another TV.
(function () {
  "use strict";
  var GAMES = {
    bingo: ["Seaside Bingo", "https://seaside-90-ball-bingo.onrender.com"],
    blackjack: ["Thrybergh Blackjack", "https://thrybergh-blackjack.onrender.com"],
    quiz: ["Neon Pub Quiz", "https://neon-pub-quiz.onrender.com"],
    pontoon: ["Acid Pontoon", "https://acid-pontoon.onrender.com"],
    poker: ["Per'poker Face", "https://perpoker-face-preview.onrender.com"],
    roulette: ["Acid Roulette", "https://acid-roulette.onrender.com"]
  };
  function origin(g) {
    var q = new URLSearchParams(location.search).get(g);
    if (q && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(q)) return q;
    return GAMES[g][1];
  }
  function css() {
    if (document.getElementById("aoaHelloTvCSS")) return;
    var s = document.createElement("style"); s.id = "aoaHelloTvCSS";
    s.textContent = "#aoaHelloTv{grid-column:1/-1;display:flex;flex-direction:column;gap:8px;margin:0 0 6px}" +
      "#aoaHelloTv .htRow{display:flex;gap:8px;align-items:stretch}" +
      "#aoaHelloTv a.htGo{flex:1;display:flex;align-items:center;justify-content:center;min-height:56px;padding:10px 14px;border-radius:16px;background:linear-gradient(#ffe27a,#ffb300);color:#1a1200;font:900 clamp(17px,4.4vw,24px)/1.2 system-ui,sans-serif;text-decoration:none;text-align:center}" +
      "#aoaHelloTv button.htShare{min-width:92px;border-radius:16px;border:2px solid #ffd54f;background:#1d1246;color:#fff;font:900 16px system-ui,sans-serif;cursor:pointer}" +
      "#aoaHomeHint{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483400;max-width:min(420px,92vw);padding:10px 40px 10px 14px;border-radius:16px;background:rgba(20,12,50,.55);border:1.5px solid rgba(255,213,79,.55);color:#fff;font:700 15px/1.35 system-ui,sans-serif;text-align:left}" +
      "#aoaHomeHint button{position:absolute;top:4px;right:6px;border:none;background:transparent;color:#fff;font-size:20px}";
    document.head.appendChild(s);
  }
  function render(live) {
    var grid = document.getElementById("tileGrid");
    if (!grid) return;
    var old = document.getElementById("aoaHelloTv"); if (old) old.remove();
    var rows = [];
    (live || []).forEach(function (x) { if (GAMES[x.game]) (x.rooms || []).forEach(function (c) { rows.push([x.game, c]); }); });
    if (!rows.length) return;
    css();
    var box = document.createElement("div"); box.id = "aoaHelloTv"; box.setAttribute("data-testid", "hello-tv");
    rows.slice(0, 4).forEach(function (r) {
      var url = origin(r[0]) + "/tv?room=" + encodeURIComponent(r[1]);
      var row = document.createElement("div"); row.className = "htRow";
      var a = document.createElement("a"); a.className = "htGo"; a.href = url; a.dataset.testid = "hello-tv-room";
      a.textContent = "🔴 Live TV game on right now: " + GAMES[r[0]][0] + " · Room " + r[1];
      var b = document.createElement("button"); b.type = "button"; b.className = "htShare"; b.textContent = "📤 Share"; b.dataset.testid = "hello-tv-share";
      b.onclick = function () {
        var text = "Live TV game on right now: " + GAMES[r[0]][0] + " room " + r[1] + ". Open on a TV or phone: " + url;
        if (navigator.share) navigator.share({ title: "Arcades on Acid TV", text: text, url: url }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { b.textContent = "✓ Copied"; }, function () {});
      };
      row.appendChild(a); row.appendChild(b); box.appendChild(row);
    });
    grid.insertBefore(box, grid.firstChild);
  }
  function poll() {
    fetch("/api/live-tv", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) { render(d.live); }).catch(function () {});
  }
  function homeHint() {
    var K = "aoa_home_hint_v1";
    try { if (localStorage.getItem(K)) return; } catch (e) {}
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return;
    css();
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var d = document.createElement("div"); d.id = "aoaHomeHint"; d.setAttribute("role", "status");
    d.innerHTML = "📲 Tip: add this to your Home Screen for a one-tap shortcut — " + (ios ? "tap Share, then <b>Add to Home Screen</b>." : "open the browser menu (⋮), then <b>Add to Home screen</b>.") + '<button type="button" aria-label="Close tip">✕</button>';
    document.body.appendChild(d);
    try { localStorage.setItem(K, "1"); } catch (e) {}
    d.querySelector("button").onclick = function () { d.remove(); };
    setTimeout(function () { if (d.parentNode) d.remove(); }, 8000);
  }
  poll(); setInterval(poll, 15000);
  setTimeout(homeHint, 5000);
})();
