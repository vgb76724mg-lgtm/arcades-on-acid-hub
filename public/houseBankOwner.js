// House Bank owner card (31 Dec 2026, JS47) — isolated layer.
// Adds a "House Bank" card inside the existing Owner panel, only after the PIN gate is unlocked.
// The PIN is picked up from the owner's own successful unlock request (kept in memory only).
(function () {
  "use strict";
  var pin = "";
  var origFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    var p = origFetch.apply(this, arguments);
    if (url.indexOf("/api/owner/auth") !== -1 && init && typeof init.body === "string") {
      var sent = "";
      try { sent = String(JSON.parse(init.body).pin || ""); } catch (e) {}
      p.then(function (res) { return res.clone().json(); }).then(function (d) {
        if (d && d.ok && sent) { pin = sent; setTimeout(refresh, 60); }
      }).catch(function () {});
    }
    return p;
  };

  var NAMES = { blackjack: "Thrybergh Blackjack", roulette: "Acid Roulette", pontoon: "Acid Pontoon", poker: "Per'poker Face", bingo: "Seaside Bingo" };
  var UNITS = { blackjack: "rounds", roulette: "spins", pontoon: "hands", poker: "hands", bingo: "games" };
  function fmt(n) { n = Math.round(Number(n) || 0); return (n < 0 ? "−" : "") + Math.abs(n).toLocaleString("en-GB"); }
  function signed(n) { n = Math.round(Number(n) || 0); return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString("en-GB"); }
  function pct(h) { return h == null ? "–" : (Math.round(h * 10) / 10).toLocaleString("en-GB") + "%"; }
  function el(tag, css, text) { var n = document.createElement(tag); if (css) n.style.cssText = css; if (text != null) n.textContent = text; return n; }

  var box, body;
  function build() {
    var board = document.getElementById("ownerBoard");
    if (!board || document.getElementById("houseBankBox")) return;
    box = el("div", "margin:14px 0 4px;padding:14px;border-radius:16px;border:1px solid rgba(255,210,63,.5);background:linear-gradient(180deg,rgba(255,210,63,.10),rgba(255,255,255,.04));text-align:left;color:#fff");
    box.id = "houseBankBox";
    box.setAttribute("data-testid", "house-bank");
    var head = el("div", "display:flex;justify-content:space-between;align-items:center;gap:8px");
    head.appendChild(el("div", "font-weight:900;color:#ffd23f;font-size:20px", "🏦 House Bank"));
    var rb = el("button", "padding:6px 10px;border-radius:10px;border:1px solid rgba(255,210,63,.6);background:transparent;color:#ffd23f;font-weight:800", "↻ Refresh");
    rb.type = "button"; rb.id = "houseBankRefresh"; rb.onclick = refresh;
    head.appendChild(rb);
    box.appendChild(head);
    box.appendChild(el("div", "font-size:13px;opacity:.8;margin:2px 0 10px", "Fun tokens the tables have won or lost. Tokens only, no cash value."));
    body = el("div"); body.id = "houseBankBody";
    box.appendChild(body);
    board.appendChild(box);
  }

  function bigTile(label, value, sub) {
    var t = el("div", "flex:1;min-width:130px;padding:12px;border-radius:14px;background:rgba(0,0,0,.28);text-align:center");
    t.appendChild(el("div", "font-size:13px;opacity:.85;font-weight:700", label));
    var v = el("div", "font-size:34px;font-weight:900;line-height:1.15;margin-top:2px;color:" + (value < 0 ? "#ff8a8a" : "#7dffb0"), signed(value));
    t.appendChild(v);
    if (sub) t.appendChild(el("div", "font-size:12px;opacity:.75;margin-top:2px", sub));
    return t;
  }

  function trendSvg(trend) {
    var w = 300, h = 64, n = trend.length, bw = w / n;
    var max = 1; trend.forEach(function (d) { max = Math.max(max, Math.abs(d.net)); });
    var mid = h / 2 - 6;
    var s = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" role="img" aria-label="Last 7 days" style="display:block">';
    s += '<line x1="0" x2="' + w + '" y1="' + mid + '" y2="' + mid + '" stroke="rgba(255,255,255,.35)" stroke-width="1"/>';
    trend.forEach(function (d, i) {
      var bh = Math.round((Math.abs(d.net) / max) * (mid - 4));
      var x = i * bw + bw * 0.18, bwid = bw * 0.64;
      var y = d.net >= 0 ? mid - bh : mid;
      if (d.net === 0) { bh = 2; y = mid - 1; }
      s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bwid.toFixed(1) + '" height="' + bh + '" rx="2" fill="' + (d.net < 0 ? "#ff8a8a" : "#7dffb0") + '"/>';
      var lab = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][new Date(d.day + "T12:00:00Z").getUTCDay()];
      s += '<text x="' + (i * bw + bw / 2).toFixed(1) + '" y="' + (h - 1) + '" font-size="10" fill="rgba(255,255,255,.75)" text-anchor="middle">' + lab + '</text>';
    });
    return s + "</svg>";
  }

  function render(d) {
    body.textContent = "";
    var tiles = el("div", "display:flex;gap:10px;flex-wrap:wrap");
    tiles.appendChild(bigTile("House tokens today", d.totals.today.net, fmt(d.totals.today.hands) + " hands & spins"));
    tiles.appendChild(bigTile("House tokens ever", d.totals.all.net, fmt(d.totals.all.hands) + " hands & spins"));
    body.appendChild(tiles);

    body.appendChild(el("div", "font-weight:800;margin:14px 0 4px;font-size:15px", "Last 7 days"));
    var tr = el("div", "padding:6px 4px 2px;border-radius:12px;background:rgba(0,0,0,.22)");
    tr.innerHTML = trendSvg(d.trend);
    body.appendChild(tr);

    body.appendChild(el("div", "font-weight:800;margin:14px 0 6px;font-size:15px", "Each game, all-time"));
    d.games.forEach(function (g) {
      var c = el("div", "padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.25);margin-bottom:8px");
      c.setAttribute("data-game", g.game);
      var top = el("div", "display:flex;justify-content:space-between;align-items:baseline;gap:8px");
      top.appendChild(el("div", "font-weight:900;font-size:17px", NAMES[g.game] || g.game));
      top.appendChild(el("div", "font-weight:900;font-size:20px;color:" + (g.all.net < 0 ? "#ff8a8a" : "#7dffb0"), signed(g.all.net)));
      c.appendChild(top);
      var grid = el("div", "display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin-top:6px;font-size:14px");
      function cell(k, v) { var x = el("div"); x.appendChild(el("span", "opacity:.75", k + " ")); x.appendChild(el("b", "", v)); grid.appendChild(x); }
      cell(UNITS[g.game] === "spins" ? "Spins" : UNITS[g.game] === "games" ? "Games" : UNITS[g.game] === "rounds" ? "Rounds" : "Hands", fmt(g.all.hands));
      cell("Today", signed(g.today.net));
      cell("Staked", fmt(g.all.staked));
      cell("Paid out", fmt(g.all.payout));
      cell("House keeps", pct(g.all.hold));
      cell("Tables", fmt(g.tables.length));
      if (g.game === "bingo") {
        cell("Bingo house cut (all-time)", fmt(g.houseCut || 0));
        cell("Bingo house cut (today)", fmt(g.houseCutToday || 0));
      }
      c.appendChild(grid);
      if (g.tables.length) {
        var tl = el("div", "margin-top:6px;font-size:12px;opacity:.85");
        tl.textContent = g.tables.slice(0, 4).map(function (t) { return "Table " + t.table + ": " + signed(t.net); }).join(" · ");
        c.appendChild(tl);
      }
      if (g.game === "bingo") c.appendChild(el("div", "margin-top:6px;font-size:12px;opacity:.75", "House cut is taken from all Bingo tickets. It is tracked separately and is not added again to the house total."));
      body.appendChild(c);
    });
    var note = d.secretReady ? "" : "Tables can't report yet: the shared secret isn't set on the servers.";
    if (d.store && d.store.backend !== "postgres") note += (note ? " " : "") + "Saved on the Hub's own storage.";
    if (note) body.appendChild(el("div", "font-size:12px;opacity:.7;margin-top:4px", note));
  }

  function refresh() {
    build();
    var board = document.getElementById("ownerBoard");
    if (!box || !board || board.hidden || !pin) return;
    origFetch.call(window, "/api/house-bank/owner", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: pin }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) render(d); else body.textContent = "Couldn't load the House Bank."; })
      .catch(function () { body.textContent = "Couldn't load the House Bank."; });
  }
  setInterval(function () { if (box && !document.hidden) refresh(); }, 30000);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
