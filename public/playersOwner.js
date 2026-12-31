// Sales & Projections, Players & Traffic and Wallets owner cards (31 Dec 2026, JS47). Isolated layer.
// Adds three cards inside the existing Owner panel, only after the PIN gate is unlocked.
// Sales & Projections sits at the top. Traffic is anonymous and aggregate. Wallets read only what wallets already keep.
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
        if (d && d.ok && sent) { pin = sent; setTimeout(refreshAll, 80); }
      }).catch(function () {});
    }
    return p;
  };
  function post(url, body) {
    return origFetch.call(window, url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ pin: pin }, body || {})) });
  }
  function el(tag, css, text) { var n = document.createElement(tag); if (css) n.style.cssText = css; if (text != null) n.textContent = text; return n; }
  function money(n) { n = Number(n) || 0; return (n < 0 ? "−£" : "£") + Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function num(n) { return (Math.round(Number(n) || 0)).toLocaleString("en-GB"); }
  function hr(h) { if (h == null) return "–"; var ap = h < 12 ? "am" : "pm"; var x = h % 12 === 0 ? 12 : h % 12; var h2 = (h + 1) % 24; var ap2 = h2 < 12 ? "am" : "pm"; var y = h2 % 12 === 0 ? 12 : h2 % 12; return x + ap + "–" + y + ap2; }
  function date(t) { if (!t) return "–"; return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  var NAMES = { hub: "Hub", bingo: "Bingo", blackjack: "Blackjack", pontoon: "Pontoon", poker: "Poker", roulette: "Roulette", quiz: "Pub Quiz" };
  var CARD = "margin:14px 0 4px;padding:14px;border-radius:16px;text-align:left;color:#fff;";
  var TILE = "flex:1;min-width:120px;padding:10px 8px;border-radius:14px;background:rgba(0,0,0,.28);text-align:center;";
  function tile(label, value, sub, colour) {
    var t = el("div", TILE);
    t.appendChild(el("div", "font-size:13px;opacity:.85;font-weight:700", label));
    t.appendChild(el("div", "font-size:28px;font-weight:900;line-height:1.15;margin-top:2px;color:" + (colour || "#7dffb0"), value));
    if (sub) t.appendChild(el("div", "font-size:12px;opacity:.75;margin-top:2px", sub));
    return t;
  }
  function btn(text, css) { var b = el("button", "padding:8px 12px;border-radius:10px;font-weight:800;font-size:14px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;" + (css || ""), text); b.type = "button"; return b; }
  function h(text) { return el("div", "font-weight:800;margin:14px 0 6px;font-size:16px", text); }
  function lines(arr) {
    var box = el("div", "margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.06)");
    (arr || []).forEach(function (t) { box.appendChild(el("div", "font-size:15px;line-height:1.45;margin:3px 0", "• " + t)); });
    return box;
  }
  function bars(rows, key, colour) {
    var w = 300, ht = 70, n = rows.length || 1, bw = w / n, max = 1;
    rows.forEach(function (d) { max = Math.max(max, d[key] || 0); });
    var s = '<svg viewBox="0 0 ' + w + ' ' + ht + '" width="100%" height="' + ht + '" role="img" aria-label="Trend" style="display:block">';
    rows.forEach(function (d, i) {
      var bh = Math.max(2, Math.round(((d[key] || 0) / max) * (ht - 18)));
      s += '<rect x="' + (i * bw + bw * 0.15).toFixed(1) + '" y="' + (ht - 14 - bh) + '" width="' + (bw * 0.7).toFixed(1) + '" height="' + bh + '" rx="2" fill="' + colour + '"/>';
      if (n <= 10 || i % 5 === 0 || i === n - 1) {
        var lab = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][new Date(d.day + "T12:00:00Z").getUTCDay()];
        s += '<text x="' + (i * bw + bw / 2).toFixed(1) + '" y="' + (ht - 2) + '" font-size="10" fill="rgba(255,255,255,.75)" text-anchor="middle">' + lab + '</text>';
      }
    });
    return s + "</svg>";
  }
  function chart(rows, key, colour) { var c = el("div", "padding:6px 4px 2px;border-radius:12px;background:rgba(0,0,0,.22)"); c.innerHTML = bars(rows, key, colour); return c; }

  var salesBox, salesBody, trafBox, trafBody, walBox, walBody;
  var includeDemo = false, period = "d7", wSort = "lastSeen", wQuery = "";

  function build() {
    var board = document.getElementById("ownerBoard");
    if (!board || document.getElementById("salesBox")) return;
    salesBox = el("div", CARD + "border:1px solid rgba(125,255,176,.55);background:linear-gradient(180deg,#16301f,#10162a)");
    salesBox.id = "salesBox"; salesBox.setAttribute("data-testid", "sales-projections");
    var sh = el("div", "display:flex;justify-content:space-between;align-items:center;gap:8px");
    sh.appendChild(el("div", "font-weight:900;color:#7dffb0;font-size:21px", "💷 Sales & Projections"));
    var srb = btn("↻ Refresh", "border-color:rgba(125,255,176,.6);color:#7dffb0"); srb.onclick = refreshSales; sh.appendChild(srb);
    salesBox.appendChild(sh);
    salesBox.appendChild(el("div", "font-size:13px;opacity:.8;margin:2px 0 8px", "Pass sales in pounds. Fun tokens are never counted as money."));
    salesBody = el("div"); salesBox.appendChild(salesBody);
    board.insertBefore(salesBox, board.firstChild);

    trafBox = el("div", CARD + "border:1px solid rgba(120,200,255,.5);background:linear-gradient(180deg,#14263a,#10162a)");
    trafBox.id = "playersTrafficBox"; trafBox.setAttribute("data-testid", "players-traffic");
    var th = el("div", "display:flex;justify-content:space-between;align-items:center;gap:8px");
    th.appendChild(el("div", "font-weight:900;color:#8fd0ff;font-size:20px", "📈 Players & Traffic"));
    var trb = btn("↻ Refresh", "border-color:rgba(120,200,255,.6);color:#8fd0ff"); trb.onclick = refreshTraffic; th.appendChild(trb);
    trafBox.appendChild(th);
    trafBox.appendChild(el("div", "font-size:13px;opacity:.8;margin:2px 0 8px", "Anonymous counts only. No ad trackers, no personal trails."));
    trafBody = el("div"); trafBox.appendChild(trafBody);
    board.appendChild(trafBox);

    walBox = el("div", CARD + "border:1px solid rgba(255,160,220,.5);background:linear-gradient(180deg,#2e1a2c,#10162a)");
    walBox.id = "walletsBox"; walBox.setAttribute("data-testid", "wallets-ageing");
    walBox.appendChild(el("div", "font-weight:900;color:#ffa8e0;font-size:20px", "👛 Wallets & Ageing"));
    walBox.appendChild(el("div", "font-size:13px;opacity:.8;margin:2px 0 8px", "Reads only what wallets already keep. Never shows passwords or mobile numbers."));
    walBody = el("div"); walBox.appendChild(walBody);
    board.appendChild(walBox);
  }

  // ---------------- Sales ----------------
  function renderSales(d) {
    salesBody.textContent = "";
    var tg = el("label", "display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700;margin:4px 0 10px");
    var cb = el("input"); cb.type = "checkbox"; cb.checked = includeDemo; cb.id = "salesIncludeDemo"; cb.style.cssText = "width:22px;height:22px";
    cb.onchange = function () { includeDemo = cb.checked; refreshSales(); };
    tg.appendChild(cb); tg.appendChild(el("span", "", "Include demo orders (" + num(d.demoOrders) + " demo, " + num(d.realOrders) + " real)"));
    salesBody.appendChild(tg);
    if (!includeDemo && d.demoOrders) salesBody.appendChild(el("div", "font-size:13px;opacity:.8;margin:-4px 0 8px", "Showing real Stripe orders only. Demo orders are test checkouts, not money."));

    var P = d.periods;
    var row = el("div", "display:flex;gap:8px;flex-wrap:wrap");
    row.appendChild(tile("Today", money(P.today.revenue), num(P.today.orders) + " orders"));
    row.appendChild(tile("Last 7 days", money(P.d7.revenue), num(P.d7.orders) + " orders"));
    salesBody.appendChild(row);
    var row2 = el("div", "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px");
    row2.appendChild(tile("Last 30 days", money(P.d30.revenue), num(P.d30.orders) + " orders"));
    row2.appendChild(tile("All-time", money(P.all.revenue), num(P.all.orders) + " orders"));
    salesBody.appendChild(row2);
    var row3 = el("div", "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px");
    row3.appendChild(tile("Average order (30 days)", money(P.d30.avgOrder), "", "#ffd23f"));
    row3.appendChild(tile("Conversion (30 days)", P.d30.conversion.rate == null ? "–" : P.d30.conversion.rate + "%", num(P.d30.orders) + " orders ÷ " + num(P.d30.conversion.visitors) + " visitors", "#ffd23f"));
    salesBody.appendChild(row3);

    salesBody.appendChild(h("By pass"));
    d.byPass.forEach(function (b) {
      var r = el("div", "display:flex;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.22);margin-bottom:6px;font-size:15px");
      r.appendChild(el("span", "font-weight:800", b.name + " · £" + b.price.toFixed(2)));
      r.appendChild(el("span", "", num(b.orders) + " · " + money(b.revenue)));
      salesBody.appendChild(r);
    });

    salesBody.appendChild(h("Sales, last 30 days"));
    salesBody.appendChild(chart(d.trend, "revenue", "#7dffb0"));

    salesBody.appendChild(h("Projections"));
    [["Next 30 days", d.projections.d30], ["Next 12 months", d.projections.m12]].forEach(function (x) {
      var c = el("div", "padding:10px;border-radius:12px;background:rgba(0,0,0,.25);margin-bottom:8px");
      c.appendChild(el("div", "font-weight:800;font-size:15px", x[0]));
      var g = el("div", "display:flex;gap:6px;margin-top:6px;text-align:center");
      [["Low", x[1].low], ["Likely", x[1].likely], ["High", x[1].high]].forEach(function (y) {
        var t = el("div", "flex:1");
        t.appendChild(el("div", "font-size:12px;opacity:.75", y[0]));
        t.appendChild(el("div", "font-size:" + (y[0] === "Likely" ? "24" : "18") + "px;font-weight:900;color:" + (y[0] === "Likely" ? "#7dffb0" : "#fff"), money(y[1])));
        g.appendChild(t);
      });
      c.appendChild(g);
      salesBody.appendChild(c);
    });
    salesBody.appendChild(el("div", "font-size:12px;opacity:.7", "Based on the last 7 days (" + money(d.projections.runRate7) + "/day) and last 30 days (" + money(d.projections.runRate30) + "/day)."));

    // What if
    salesBody.appendChild(h("What if…"));
    var wi = el("div", "padding:10px;border-radius:12px;background:rgba(0,0,0,.25)");
    var vals = {
      v: Math.max(10, Math.round((P.d30.conversion.visitors || 0) / 30) || 50),
      p: P.d30.conversion.rate != null && P.d30.conversion.rate > 0 ? P.d30.conversion.rate : 3,
      a: P.d30.avgOrder || 5
    };
    var out = el("div", "margin-top:8px;font-size:17px;font-weight:900;color:#ffd23f;text-align:center");
    function slider(label, key, min, max, step, fmt) {
      var wrap = el("div", "margin:6px 0");
      var lab = el("div", "font-size:14px;font-weight:700");
      var inp = el("input", "width:100%;height:32px"); inp.type = "range"; inp.min = min; inp.max = max; inp.step = step; inp.value = vals[key];
      inp.setAttribute("data-whatif", key);
      function show() { lab.textContent = label + ": " + fmt(vals[key]); }
      inp.oninput = function () { vals[key] = Number(inp.value); show(); calc(); };
      show(); wrap.appendChild(lab); wrap.appendChild(inp); return wrap;
    }
    function calc() {
      var monthly = vals.v * 30 * (vals.p / 100) * vals.a;
      out.textContent = "≈ " + money(monthly) + " a month · " + money(monthly * 12) + " a year";
    }
    wi.appendChild(slider("Visitors a day", "v", 0, 2000, 10, function (x) { return num(x); }));
    wi.appendChild(slider("Who buy", "p", 0, 30, 0.5, function (x) { return x + "%"; }));
    wi.appendChild(slider("Average order", "a", 1, 30, 0.5, function (x) { return money(x); }));
    wi.appendChild(out); calc();
    salesBody.appendChild(wi);

    // Costs
    salesBody.appendChild(h("Estimated costs"));
    var C = d.costs;
    var cc = el("div", "padding:10px;border-radius:12px;background:rgba(0,0,0,.25);font-size:15px");
    cc.appendChild(el("div", "", "Texts this month: " + num(C.smsThisMonth) + " × $0.056 = " + money(C.smsCostMonth)));
    cc.appendChild(el("div", "", "Hosting a month: " + money(C.hostingMonthly)));
    cc.appendChild(el("div", "font-weight:800;margin-top:4px", "Total costs a month: " + money(C.totalMonthly)));
    var pr = el("div", "font-size:22px;font-weight:900;margin-top:6px;color:" + (d.profitMonthly >= 0 ? "#7dffb0" : "#ff8a8a"), "Estimated monthly profit: " + money(d.profitMonthly));
    cc.appendChild(pr);
    cc.appendChild(el("div", "font-size:12px;opacity:.7", "Profit = likely next-30-days sales minus texts and hosting."));
    var form = el("div", "display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-top:8px");
    function field(label, val, id) {
      var w = el("label", "font-size:13px;font-weight:700;flex:1;min-width:120px", label);
      var i = el("input", "display:block;width:100%;font-size:16px;padding:8px;border-radius:8px;margin-top:4px;box-sizing:border-box");
      i.type = "number"; i.step = "0.01"; i.min = "0"; i.value = val; i.id = id; w.appendChild(i); return w;
    }
    form.appendChild(field("£ per US $", C.usdToGbp, "salesUsdRate"));
    form.appendChild(field("Hosting £ a month", C.hostingMonthly, "salesHosting"));
    var sb = btn("Save", "background:#7dffb0;color:#062;border:none");
    sb.onclick = function () {
      post("/api/sales/owner/settings", { usdToGbp: document.getElementById("salesUsdRate").value, hostingMonthly: document.getElementById("salesHosting").value }).then(refreshSales);
    };
    form.appendChild(sb);
    cc.appendChild(form);
    salesBody.appendChild(cc);
    salesBody.appendChild(lines(d.lines));
  }
  function refreshSales() {
    build();
    var board = document.getElementById("ownerBoard");
    if (!salesBox || !board || board.hidden || !pin) return;
    post("/api/sales/owner", { includeDemo: includeDemo }).then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) renderSales(d); else salesBody.textContent = "Couldn't load sales."; })
      .catch(function () { salesBody.textContent = "Couldn't load sales."; });
  }

  // ---------------- Traffic ----------------
  function renderTraffic(d) {
    trafBody.textContent = "";
    trafBody.appendChild(h("Live now"));
    var L = d.live;
    var row = el("div", "display:flex;gap:8px;flex-wrap:wrap");
    row.appendChild(tile("Players online", num(L.players), "", "#8fd0ff"));
    row.appendChild(tile("Open rooms", num(L.rooms), "", "#8fd0ff"));
    row.appendChild(tile("TVs", num(L.tvs), "", "#8fd0ff"));
    trafBody.appendChild(row);
    var gl = el("div", "margin-top:8px;font-size:14px");
    L.games.forEach(function (g) {
      var r = el("div", "display:flex;justify-content:space-between;padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.08)");
      r.appendChild(el("span", "font-weight:700", NAMES[g.game] || g.game));
      r.appendChild(el("span", "", num(g.online) + " online" + (g.game !== "hub" ? " · " + num(g.rooms) + " rooms · " + num(g.tvs) + " TVs" : "")));
      gl.appendChild(r);
    });
    trafBody.appendChild(gl);

    var tabs = el("div", "display:flex;gap:6px;margin:14px 0 8px");
    [["today", "Today"], ["d7", "7 days"], ["d30", "30 days"]].forEach(function (t) {
      var b = btn(t[1], period === t[0] ? "background:#8fd0ff;color:#012;border:none" : "");
      b.onclick = function () { period = t[0]; renderTraffic(d); };
      tabs.appendChild(b);
    });
    trafBody.appendChild(tabs);
    var P = d.periods[period];
    var r1 = el("div", "display:flex;gap:8px;flex-wrap:wrap");
    r1.appendChild(tile("Unique visitors", num(P.visitors), "", "#8fd0ff"));
    r1.appendChild(tile("New", num(P.newVisitors), "", "#8fd0ff"));
    r1.appendChild(tile("Returning", num(P.returning), "", "#8fd0ff"));
    trafBody.appendChild(r1);
    var r2 = el("div", "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px");
    r2.appendChild(tile("Sign-ups", num(P.signUps), num(P.signIns) + " sign-ins", "#ffd23f"));
    r2.appendChild(tile("Games played", num(P.gamesPlayed), "", "#ffd23f"));
    r2.appendChild(tile("Peak hour", hr(P.peakHour), "", "#ffd23f"));
    trafBody.appendChild(r2);
    var dv = P.devices, dt = dv.phone + dv.tablet + dv.tv;
    var r3 = el("div", "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px");
    [["📱 Phone", dv.phone], ["📲 Tablet", dv.tablet], ["📺 TV", dv.tv]].forEach(function (x) {
      r3.appendChild(tile(x[0], num(x[1]), dt ? Math.round((x[1] / dt) * 100) + "%" : "", "#fff"));
    });
    trafBody.appendChild(r3);
    trafBody.appendChild(el("div", "font-size:13px;opacity:.8;margin-top:6px", "TV screens opened: " + num(P.tvOpens) + " · Page views: " + num(P.pageViews)));

    trafBody.appendChild(h("Games played per game"));
    Object.keys(NAMES).filter(function (g) { return g !== "hub"; }).forEach(function (g) {
      var r = el("div", "display:flex;justify-content:space-between;padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.08);font-size:15px");
      r.appendChild(el("span", "font-weight:700", NAMES[g]));
      r.appendChild(el("b", "", num(P.games[g] || 0)));
      trafBody.appendChild(r);
    });

    trafBody.appendChild(h("Visitors, last 30 days"));
    trafBody.appendChild(chart(d.periods.d30.trend, "visitors", "#8fd0ff"));

    trafBody.appendChild(h("Top venues"));
    if (P.venues && P.venues.length) P.venues.forEach(function (v) {
      var r = el("div", "display:flex;justify-content:space-between;padding:5px 8px;font-size:15px");
      r.appendChild(el("span", "", v.name)); r.appendChild(el("b", "", num(v.count)));
      trafBody.appendChild(r);
    });
    else trafBody.appendChild(el("div", "font-size:14px;opacity:.75", "No venues recorded yet."));

    trafBody.appendChild(h("Insights"));
    trafBody.appendChild(lines(d.insights));

    var rt = el("div", "margin-top:12px;font-size:13px;opacity:.85");
    rt.appendChild(el("span", "", "Anonymous visit records older than "));
    var sel = el("select", "font-size:14px;padding:4px"); sel.id = "pmRetention";
    [6, 13, 24].forEach(function (m) { var o = el("option", "", m + " months"); o.value = m; if (m === d.retention.months) o.selected = true; sel.appendChild(o); });
    sel.onchange = function () { post("/api/players/owner/retention", { months: Number(sel.value) }).then(refreshTraffic); };
    rt.appendChild(sel);
    rt.appendChild(el("span", "", " are removed automatically. Daily totals are kept."));
    trafBody.appendChild(rt);
  }
  function refreshTraffic() {
    build();
    var board = document.getElementById("ownerBoard");
    if (!trafBox || !board || board.hidden || !pin) return;
    post("/api/players/owner").then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) renderTraffic(d); else trafBody.textContent = "Couldn't load traffic."; })
      .catch(function () { trafBody.textContent = "Couldn't load traffic."; });
  }

  // ---------------- Wallets ----------------
  var walControls = null;
  function renderWallets(d) {
    walBody.textContent = "";
    var A = d.ageing;
    var g = el("div", "display:grid;grid-template-columns:1fr 1fr;gap:8px");
    g.appendChild(tile("Active this week", num(A.activeWeek), "", "#7dffb0"));
    g.appendChild(tile("30+ days inactive", num(A.idle30), "", "#ffd23f"));
    g.appendChild(tile("90+ days inactive", num(A.idle90), "", "#ffb36b"));
    g.appendChild(tile("180+ days inactive", num(A.idle180), "", "#ff8a8a"));
    walBody.appendChild(g);
    walBody.appendChild(el("div", "font-size:13px;opacity:.8;margin-top:6px", num(A.total) + " wallets in total"));

    var ctl = el("div", "display:flex;gap:6px;margin:10px 0;flex-wrap:wrap");
    var q = el("input", "flex:1;min-width:140px;font-size:16px;padding:8px;border-radius:8px"); q.placeholder = "Search name or code"; q.value = wQuery; q.id = "walletSearch";
    var go = btn("Search"); go.onclick = function () { wQuery = q.value; refreshWallets(); };
    q.onkeydown = function (e) { if (e.key === "Enter") { wQuery = q.value; refreshWallets(); } };
    var so = el("select", "font-size:15px;padding:6px;border-radius:8px"); so.id = "walletSort";
    [["lastSeen", "Last seen"], ["chips", "Chips"]].forEach(function (o) { var x = el("option", "", o[1]); x.value = o[0]; if (wSort === o[0]) x.selected = true; so.appendChild(x); });
    so.onchange = function () { wSort = so.value; refreshWallets(); };
    ctl.appendChild(q); ctl.appendChild(go); ctl.appendChild(so);
    walBody.appendChild(ctl);

    d.wallets.forEach(function (w) {
      var c = el("div", "padding:9px 10px;border-radius:12px;background:rgba(0,0,0,.25);margin-bottom:6px");
      c.setAttribute("data-wallet", w.code || w.name);
      var top = el("div", "display:flex;justify-content:space-between;gap:8px");
      top.appendChild(el("div", "font-weight:900;font-size:17px", w.name));
      top.appendChild(el("div", "font-weight:900;font-size:17px;color:#ffd23f", num(w.chips) + " chips"));
      c.appendChild(top);
      c.appendChild(el("div", "font-size:13px;opacity:.85;margin-top:2px", (w.code || "no code") + " · " + w.level + " · last seen " + date(w.lastSeen) + " · first seen " + date(w.firstSeen)));
      walBody.appendChild(c);
    });
    if (!d.wallets.length) walBody.appendChild(el("div", "opacity:.75", "No wallets match."));
    if (d.matched > d.wallets.length) walBody.appendChild(el("div", "font-size:13px;opacity:.75", "Showing " + d.wallets.length + " of " + d.matched + ". Export for the full list."));

    var acts = el("div", "display:flex;gap:8px;flex-wrap:wrap;margin-top:10px");
    var ex = btn("⬇ Export CSV", "background:#ffa8e0;color:#300;border:none"); ex.id = "walletExport";
    ex.onclick = function () {
      post("/api/wallets/owner/export.csv", { q: wQuery, sort: wSort }).then(function (r) { return r.blob(); }).then(function (b) {
        var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "arcades-wallets.csv"; document.body.appendChild(a); a.click(); a.remove();
      });
    };
    acts.appendChild(ex);
    walBody.appendChild(acts);

    var tidy = el("div", "margin-top:12px;padding:10px;border-radius:12px;background:rgba(0,0,0,.25)");
    tidy.appendChild(el("div", "font-weight:800;font-size:15px", "🧹 Tidy old guests"));
    tidy.appendChild(el("div", "font-size:13px;opacity:.8;margin:2px 0 6px", "Removes guest wallets that never set a password and haven't been seen for this many days."));
    var tr = el("div", "display:flex;gap:8px;align-items:center;flex-wrap:wrap");
    var days = el("input", "width:80px;font-size:16px;padding:6px;border-radius:8px"); days.type = "number"; days.min = 7; days.value = 90; days.id = "tidyDays";
    var dry = btn("Check first"); dry.id = "tidyDry";
    tr.appendChild(days); tr.appendChild(el("span", "", "days")); tr.appendChild(dry);
    tidy.appendChild(tr);
    var res = el("div", "margin-top:8px;font-size:15px"); res.id = "tidyResult";
    tidy.appendChild(res);
    dry.onclick = function () {
      post("/api/wallets/owner/tidy", { days: Number(days.value) }).then(function (r) { return r.json(); }).then(function (x) {
        res.textContent = "";
        if (!x.ok) { res.textContent = "Couldn't check."; return; }
        res.appendChild(el("div", "font-weight:800", x.count + " guest wallet" + (x.count === 1 ? "" : "s") + " would be removed (dry run, nothing deleted yet)."));
        if (x.sample && x.sample.length) res.appendChild(el("div", "font-size:13px;opacity:.8", x.sample.map(function (s) { return s.name + " (" + s.daysIdle + " days)"; }).join(", ")));
        if (x.count) {
          var cf = btn("Yes, remove " + x.count, "background:#ff8a8a;color:#300;border:none;margin-top:6px"); cf.id = "tidyConfirm";
          cf.onclick = function () {
            if (!window.confirm("Remove " + x.count + " old guest wallets? This can't be undone.")) return;
            post("/api/wallets/owner/tidy", { days: Number(days.value), confirm: true }).then(function (r) { return r.json(); }).then(function (y) {
              res.textContent = y.ok ? "Removed " + y.deleted + " old guest wallets." : "Couldn't tidy.";
              refreshWallets();
            });
          };
          res.appendChild(cf);
        }
      });
    };
    walBody.appendChild(tidy);
  }
  function refreshWallets() {
    build();
    var board = document.getElementById("ownerBoard");
    if (!walBox || !board || board.hidden || !pin) return;
    post("/api/wallets/owner/list", { q: wQuery, sort: wSort }).then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) renderWallets(d); else walBody.textContent = "Couldn't load wallets."; })
      .catch(function () { walBody.textContent = "Couldn't load wallets."; });
  }
  function refreshAll() { refreshSales(); refreshTraffic(); refreshWallets(); }
  setInterval(function () { if (salesBox && !document.hidden) { refreshSales(); refreshTraffic(); } }, 60000);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
