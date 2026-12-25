/* ===== OLL-417: Level 2 Top Glass — continuous winding garden-path loop with twin kerb lines (25 Dec 2026, JS47) ===== */
(function () {
  "use strict";
  var grid = document.getElementById("loopGrid");
  if (!grid) return;
  var NS = "http://www.w3.org/2000/svg";
  var N = 20;

  // 20-stop closed loop. Kinds mirror banditFix TILES. Cheeky British fines replace DODGY VAN + two duplicate slabs.
  var TILES = [
    { s: 1,  k: "start",    ico: "🚪", l: ["START"],                 d: "" },
    { s: 2,  k: "cash",     ico: "🪙", l: ["+50"],                   d: "TKNS" },
    { s: 3,  k: "round",    ico: "🍻", l: ["BUY A", "ROUND!"],       d: "TIGHT GIT -50" },
    { s: 4,  k: "cashin",   ico: "💷", l: ["CASH IN", "HAND"],       d: "+350" },
    { s: 5,  k: "speeding", ico: "📸", l: ["SPEEDING", "TICKET!"],   d: "-100" },
    { s: 6,  k: "pint",     ico: "🍺", l: ["PINT AT", "THE LOCAL"],  d: "+150 +ROLL" },
    { s: 7,  k: "death",    ico: "🎲", l: ["DICE WITH", "DEATH"],    d: "HI-LO" },
    { s: 8,  k: "mystery",  ico: "🎁", l: ["ON'T", "BLAG"],          d: "MYSTERY" },
    { s: 9,  k: "rumbled",  ico: "🚨", l: ["RUMBLED!"],              d: "-90" },
    { s: 10, k: "tea",      ico: "☕", l: ["TEA", "BREAK"],          d: "SHIELD" },
    { s: 11, k: "gate",     ico: "",   l: ["WHEEL", "GATE"],         d: "EXACT ROLL" },
    { s: 12, k: "cash",     ico: "💰", l: ["+500"],                  d: "TKNS" },
    { s: 13, k: "wrong",    ico: "🏠", l: ["WRONG", "HOUSE!"],       d: "BACK 2" },
    { s: 14, k: "repeat",   ico: "🔁", l: ["REPEAT", "CHANCE!"],     d: "ROLL×2" },
    { s: 15, k: "maint",    ico: "🍼", l: ["CHILD", "MAINTENANCE!"], d: "-180" },
    { s: 16, k: "cash",     ico: "🪙", l: ["+200"],                  d: "TKNS" },
    { s: 17, k: "foreman",  ico: "👷", l: ["SITE", "FOREMAN!"],      d: "BUST" },
    { s: 18, k: "death",    ico: "🎲", l: ["DICE WITH", "DEATH"],    d: "HI-LO" },
    { s: 19, k: "cash",     ico: "🪙", l: ["+200"],                  d: "TKNS" },
    { s: 20, k: "cash",     ico: "💰", l: ["+500"],                  d: "TKNS" }
  ];

  // strip the old floating-card winding path
  grid.querySelectorAll(".gbTile, .gbRibbon").forEach(function (e) { e.remove(); });
  grid.classList.add("gbGarden");

  var svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "gpSvg");
  svg.setAttribute("aria-hidden", "true");
  grid.insertBefore(svg, grid.firstChild);

  var labels = TILES.map(function (t) {
    var el = document.createElement("div");
    el.className = "atile gbTile gpLab gp-" + t.k;
    el.dataset.step = String(t.s);
    el.dataset.kind = t.k;
    var title = t.k === "round" ? "BUY A ROUND YA TIGHT GIT! (-50 TKNS)" : t.l.join(" ") + (t.d ? " " + t.d : "");
    el.title = title;
    el.innerHTML = '<i class="stepNo">' + t.s + '</i>' +
      (t.ico ? '<span class="gpIco" aria-hidden="true">' + t.ico + '</span>' : '') +
      '<span class="aLab">' + t.l.map(function (x) { return '<b>' + x + '</b>'; }).join("") + '</span>' +
      (t.d ? '<span class="gpDelta">' + t.d + '</span>' : '') +
      '<i class="youTok">YOU</i>';
    grid.appendChild(el);
    return el;
  });

  function E(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }
  function f(n) { return n.toFixed(2); }

  function build() {
    var W = grid.clientWidth, H = grid.clientHeight;
    if (!W || !H) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("width", W); svg.setAttribute("height", H);

    var small = H < 380;
    var mO = 4;                          // outer margin
    // OLL-430: feature lamps move to a slim horizontal bar across the very top of the glass,
    // so the loop can use the full width. Bar sits above the WHEEL GATE arch crown.
    // OLL-430: the JACKPOT / 8,000 / LOTTERY / +3 SPINS lamp bar is removed entirely (owner request: remove this bar).
    var mTop = Math.max(16, Math.min(22, H * 0.05));   // room above the top kerb for the WHEEL GATE arch crown only
    var kw = Math.max(4.5, Math.min(7, W * 0.02)); // kerb thickness
    // path thickness: side tiles are only as wide as the path, so give long labels (MAINTENANCE!) room
    var pw = Math.max(50, Math.min(78, Math.min(W * 0.215, H * 0.17)));
    var x0 = mO, x1 = W - mO, y0 = mTop, y1 = H - mO;
    // centre-line box, symmetric left/right
    var cl = x0 + kw + pw / 2, cr = x1 - kw - pw / 2, ct = y0 + kw + pw / 2, cb = y1 - kw - pw / 2;
    var cx = (cl + cr) / 2, cy = (ct + cb) / 2, rx = (cr - cl) / 2, ry = (cb - ct) / 2;
    // rounded-rectangle loop (wide pub feature-board), corner radius modest so sides stay straight
    var rad = Math.max(26, Math.min(rx, ry) * 0.42);
    rad = Math.min(rad, rx * 0.9, ry * 0.9);

    // Build clockwise centre-line samples starting at bottom centre, heading LEFT.
    function roundedRectSamples(nSamp) {
      var L = cx - rx, R = cx + rx, T = cy - ry, Bt = cy + ry, r = rad;
      var segs = [];
      function line(ax, ay, bx, by) {
        var len = Math.hypot(bx - ax, by - ay);
        segs.push({ len: len, at: function (u) { return [ax + (bx - ax) * u, ay + (by - ay) * u]; } });
      }
      function arc(ccx, ccy, a0, a1) {
        var len = Math.abs(a1 - a0) * r;
        segs.push({ len: len, at: function (u) { var a = a0 + (a1 - a0) * u; return [ccx + r * Math.cos(a), ccy + r * Math.sin(a)]; } });
      }
      // y-down: increasing angle is clockwise
      line(cx, Bt, L + r, Bt);
      arc(L + r, Bt - r, Math.PI / 2, Math.PI);
      line(L, Bt - r, L, T + r);
      arc(L + r, T + r, Math.PI, Math.PI * 1.5);
      line(L + r, T, R - r, T);
      arc(R - r, T + r, Math.PI * 1.5, Math.PI * 2);
      line(R, T + r, R, Bt - r);
      arc(R - r, Bt - r, 0, Math.PI / 2);
      line(R - r, Bt, cx, Bt);
      var total = segs.reduce(function (a, s) { return a + s.len; }, 0);
      var out = [];
      for (var k = 0; k < nSamp; k++) {
        var d = total * k / nSamp;
        var acc = 0, chosen = segs[segs.length - 1], u = 1;
        for (var q = 0; q < segs.length; q++) {
          if (d <= acc + segs[q].len || q === segs.length - 1) { chosen = segs[q]; u = segs[q].len ? (d - acc) / segs[q].len : 0; break; }
          acc += segs[q].len;
        }
        out.push(chosen.at(Math.max(0, Math.min(1, u))));
      }
      return out;
    }
    var M = 1440, pts = [], i;
    pts = roundedRectSamples(M);
    // arc length
    var cum = [0];
    for (i = 1; i <= M; i++) {
      var a = pts[i - 1], b = pts[i % M];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    var total = cum[M];
    function atLen(L) {
      L = ((L % total) + total) % total;
      var lo = 0, hi = M;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (cum[mid] <= L) lo = mid; else hi = mid; }
      var seg = cum[lo + 1] - cum[lo] || 1, u = (L - cum[lo]) / seg;
      var p = pts[lo], q = pts[(lo + 1) % M];
      return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
    }
    function frame(L) {
      var p = atLen(L), a = atLen(L - 1.5), b = atLen(L + 1.5);
      var tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      var nx = -ty, ny = tx; // candidate normal
      // orient outward (away from centre)
      if ((p[0] - cx) * nx + (p[1] - cy) * ny < 0) { nx = -nx; ny = -ny; }
      return { p: p, t: [tx, ty], n: [nx, ny] };
    }
    function off(fr, d) { return [fr.p[0] + fr.n[0] * d, fr.p[1] + fr.n[1] * d]; }

    // direction: START at bottom, travel to the LEFT then up the left side (clockwise)
    // OLL-430: samples start at bottom centre heading left, so tile 1 (START) is centred on the bottom edge.
    var sBot = cum[0];
    var fb = frame(sBot + 0.01);
    // OLL-424: CLOCKWISE like classic UK pub boards and the START arrow: START (bottom) -> LEFT -> up the left side
    // -> across WHEEL GATE at the top -> down the right side -> back to START.
    var dir = fb.t[0] > 0 ? -1 : 1; // play direction heads left at the bottom
    var L0 = sBot - total / N / 2 * dir; // tile 1 centred at bottom
    function Lt(u) { return L0 + dir * u; } // u = distance along play direction

    function curve(d, uA, uB, steps) {
      var out = [];
      for (var j = 0; j <= steps; j++) {
        var u = uA + (uB - uA) * j / steps;
        out.push(off(frame(Lt(u)), d));
      }
      return out;
    }
    function pathFrom(arr, close) {
      return "M" + arr.map(function (p) { return f(p[0]) + " " + f(p[1]); }).join("L") + (close ? "Z" : "");
    }
    var half = pw / 2;
    var outerLoop = pathFrom(curve(half, 0, total, 360), true);
    var innerLoop = pathFrom(curve(-half, 0, total, 360), true);

    // defs
    var defs = E("defs", {});
    defs.innerHTML =
      '<radialGradient id="gpIsland" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#3a1d4a"/><stop offset=".7" stop-color="#22102f"/><stop offset="1" stop-color="#140a1e"/></radialGradient>' +
      '<radialGradient id="gpSlab" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#f6dfa0"/><stop offset=".6" stop-color="#d9b46a"/><stop offset="1" stop-color="#a8803c"/></radialGradient>' +
      '<radialGradient id="gpSlabWarm" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#ffd98a"/><stop offset=".6" stop-color="#f0a83a"/><stop offset="1" stop-color="#c4761a"/></radialGradient>' +
      '<radialGradient id="gpSlabHot" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff4c4"/><stop offset="1" stop-color="#ffc64a"/></radialGradient>' +
      '<linearGradient id="gpKerb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".5" stop-color="#e0b24e"/><stop offset="1" stop-color="#9a6a1c"/></linearGradient>' +
      '<linearGradient id="gpGateGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8d0"/><stop offset=".5" stop-color="#ffd24a"/><stop offset="1" stop-color="#a86a08"/></linearGradient>' +
      '<filter id="gpVBlur" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="0 2.6"/></filter>' +
      '<linearGradient id="gpBevel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe6" stop-opacity=".75"/><stop offset=".35" stop-color="#fff6d0" stop-opacity=".12"/><stop offset=".8" stop-color="#5a3408" stop-opacity=".05"/><stop offset="1" stop-color="#3a2004" stop-opacity=".45"/></linearGradient>' +
      '<filter id="gpHalo" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4.5" result="b"/><feFlood flood-color="#fff3b0" flood-opacity=".95" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<filter id="gpGlow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<pattern id="gpHedge" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.6" fill="#3f8a3a" opacity=".55"/><circle cx="7" cy="6.5" r="1.3" fill="#6ab04a" opacity=".4"/></pattern>';

    // ground: hedge / grass verge outside, velvet pub-garden island inside
    E("rect", { x: 0, y: 0, width: W, height: H, fill: "#173d1c" });
    E("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#gpHedge)" });
    E("path", { d: innerLoop, fill: "url(#gpIsland)" });

    // slabs
    var slabLen = total / N;
    var slabs = [];
    for (i = 0; i < N; i++) {
      var uA = i * slabLen, uB = (i + 1) * slabLen;
      var o = curve(half, uA, uB, 18), inn = curve(-half, uA, uB, 18).reverse();
      var d = pathFrom(o.concat(inn), true);
      var pth = E("path", { d: d, "class": "gpSlab gpSlab-" + TILES[i].k, "data-step": String(i + 1), fill: "url(#gpSlab)" });
      slabs.push(pth);
    }
    // OLL-434: bevelled backlit glass — a soft top-lit sheen laid over every slab (pointer-events none)
    slabs.forEach(function (p) {
      E("path", { d: p.getAttribute("d"), "class": "gpBevel", "data-step": p.dataset.step, fill: "url(#gpBevel)" });
    });
    // mortar / divider lines between neighbouring slabs
    for (i = 0; i < N; i++) {
      var fr = frame(Lt(i * slabLen));
      var po = off(fr, half), pi = off(fr, -half);
      E("line", { x1: f(po[0]), y1: f(po[1]), x2: f(pi[0]), y2: f(pi[1]), "class": "gpMortar" });
    }

    // twin continuous kerb lines: dark outline + warm gold kerb, outer and inner, seamless 360°
    E("path", { d: outerLoop, fill: "none", stroke: "#1a0e04", "stroke-width": kw + 3, "class": "gpKerbEdge" });
    E("path", { d: innerLoop, fill: "none", stroke: "#1a0e04", "stroke-width": kw + 3, "class": "gpKerbEdge" });
    E("path", { d: outerLoop, fill: "none", stroke: "url(#gpKerb)", "stroke-width": kw, "class": "gpKerb" });
    E("path", { d: innerLoop, fill: "none", stroke: "url(#gpKerb)", "stroke-width": kw, "class": "gpKerb" });
    E("path", { d: outerLoop, fill: "none", stroke: "#fff3c0", "stroke-width": 1, opacity: ".7" });
    E("path", { d: innerLoop, fill: "none", stroke: "#fff3c0", "stroke-width": 1, opacity: ".7" });

    // subtle directional arrows on the path, sitting on mortar joints (every 4 slabs), pointing along the flow
    for (i = 0; i < N; i += 4) {
      var fa = frame(Lt(i * slabLen));
      var tx = fa.t[0] * dir, ty = fa.t[1] * dir;
      var ang = Math.atan2(ty, tx) * 180 / Math.PI;
      var g = E("g", { transform: "translate(" + f(fa.p[0]) + " " + f(fa.p[1]) + ") rotate(" + f(ang) + ")", "class": "gpArrow" });
      E("path", { d: "M-3.2 -3.4L2.4 0 -3.2 3.4Z", fill: "#fff4c0", stroke: "#5a3604", "stroke-width": ".8", opacity: ".9" }, g);
    }

    // ornate WHEEL GATE arch: golden archway straddling the path, crown rising over the outer kerb
    (function () {
      var uMid = 10.5 * slabLen;
      var fm = frame(Lt(uMid));
      var tx = fm.t[0] * dir, ty = fm.t[1] * dir;
      var nx = fm.n[0], ny = fm.n[1];
      var hw = slabLen / 2;
      function P(along, across) { return [fm.p[0] + tx * along + nx * across, fm.p[1] + ty * along + ny * across]; }
      function S2(p) { return f(p[0]) + " " + f(p[1]); }
      var span = half + kw + 1;
      var g = E("g", { "class": "gpGateArch" });
      // gateway side posts crossing the path at both ends of the gate slab
      [-1, 1].forEach(function (sd) {
        var a = P(sd * hw * 0.96, span), b = P(sd * hw * 0.96, -span);
        E("line", { x1: f(a[0]), y1: f(a[1]), x2: f(b[0]), y2: f(b[1]), stroke: "#3a2004", "stroke-width": 5.2, "stroke-linecap": "round" }, g);
        E("line", { x1: f(a[0]), y1: f(a[1]), x2: f(b[0]), y2: f(b[1]), stroke: "url(#gpGateGold)", "stroke-width": 2.8, "stroke-linecap": "round" }, g);
      });
      // arched crown over the outer kerb, spanning the gate slab
      var rise = Math.max(9, Math.min(14, mTop - kw - 7));
      var L = P(-hw * 0.96, span), Rr = P(hw * 0.96, span);
      var apex = P(0, span + rise);
      var c1 = P(-hw * 0.96, span + rise * 0.95), c2 = P(hw * 0.96, span + rise * 0.95);
      var dArch = "M" + S2(L) + " C" + S2(c1) + " " + S2(P(-hw * 0.35, span + rise)) + " " + S2(apex) + " C" + S2(P(hw * 0.35, span + rise)) + " " + S2(c2) + " " + S2(Rr);
      E("path", { d: dArch, fill: "none", stroke: "#3a2004", "stroke-width": 6.2, "stroke-linecap": "round" }, g);
      E("path", { d: dArch, fill: "none", stroke: "url(#gpGateGold)", "stroke-width": 3.6, "stroke-linecap": "round" }, g);
      // finial
      E("circle", { cx: f(apex[0]), cy: f(apex[1]), r: 3.2, fill: "#fff6c0", stroke: "#5a3604", "stroke-width": 1.2 }, g);
      // pillar caps
      [L, Rr, P(-hw * 0.96, -span), P(hw * 0.96, -span)].forEach(function (p) {
        E("circle", { cx: f(p[0]), cy: f(p[1]), r: f(kw * 0.75 + 1.2), fill: "url(#gpGateGold)", stroke: "#3a2004", "stroke-width": 1.2 }, g);
      });
    })();

    // place labels at slab centroids, sized to the slab
    var fs = Math.max(6.5, Math.min(11, pw * 0.15));
    for (i = 0; i < N; i++) {
      var mid = frame(Lt((i + 0.5) * slabLen));
      var el = labels[i];
      // available box: across = path width, along = slab length; text is upright so use axis-aligned extents
      var alongX = Math.abs(mid.t[0]), alongY = Math.abs(mid.t[1]);
      var boxW = pw * Math.abs(mid.n[0]) + slabLen * alongX;
      var boxH = pw * Math.abs(mid.n[1]) + slabLen * alongY;
      boxW = Math.min(boxW, Math.max(pw, slabLen) * 1.0) - 4;
      boxH = Math.min(boxH, Math.max(pw, slabLen) * 1.0) - 3;
      // For a slab on a vertical run, horizontal room is ~pw; on a horizontal run, horizontal room is ~slabLen.
      var horizRoom = pw * Math.abs(mid.n[0]) + slabLen * Math.abs(mid.t[0]) - 5;
      var vertRoom = pw * Math.abs(mid.n[1]) + slabLen * Math.abs(mid.t[1]) - 3;
      el.style.left = f(mid.p[0]) + "px";
      el.style.top = f(mid.p[1]) + "px";
      el.style.setProperty("--gpw", f(Math.max(30, horizRoom)) + "px");
      el.style.setProperty("--gph", f(Math.max(26, vertRoom)) + "px");
      el.style.fontSize = f(fs) + "px";
      el.classList.toggle("gpNarrow", horizRoom < pw * 1.25);
    }
    svg._slabs = slabs;
    syncSlabs();

    // centre island panel: fit inside the inner kerb
    var inner = document.getElementById("loopInner");
    if (inner) {
      var ix0 = cl + pw / 2 + kw + 3, ix1 = cr - pw / 2 - kw - 3, iy0 = ct + pw / 2 + kw + 3, iy1 = cb - pw / 2 - kw - 3;
      // inner curve wobbles inward by up to ~5.5%; pull in a touch
      var shrinkX = (ix1 - ix0) * 0.06, shrinkY = (iy1 - iy0) * 0.05;
      ix0 += shrinkX; ix1 -= shrinkX; iy0 += shrinkY; iy1 -= shrinkY;
      inner.style.setProperty("left", f(ix0) + "px", "important");
      inner.style.setProperty("top", f(iy0) + "px", "important");
      inner.style.setProperty("width", f(ix1 - ix0) + "px", "important");
      inner.style.setProperty("height", f(iy1 - iy0) + "px", "important");
      inner.style.setProperty("right", "auto", "important");
      inner.style.setProperty("bottom", "auto", "important");
    }
    // OLL-430: remove the feature lamp bar completely — no left box, no top strip.
    var peek = document.getElementById("gbPeek");
    if (peek) {
      peek.hidden = true;
      peek.style.setProperty("display", "none", "important");
      peek.setAttribute("aria-hidden", "true");
    }
    layoutPeek();
    grid.dataset.gpBuilt = W + "x" + H;
  }

  function layoutPeek() {
    var peek = document.getElementById("gbPeek");
    if (!peek) return;
    var wedges = [].slice.call(peek.querySelectorAll(".gbWedge"));
    if (!wedges.length) return;
    var order = { w1: 0, w2: 1, w3: 2, w4: 3, w5: 4 };
    wedges.sort(function (a, b) {
      var ia = 9, ib = 9;
      Object.keys(order).forEach(function (k) { if (a.classList.contains(k)) ia = order[k]; if (b.classList.contains(k)) ib = order[k]; });
      return ia - ib;
    });
    var n = wedges.length;
    var fs = (peek.clientWidth || 280) < 300 ? 7.2 : 8.2;
    wedges.forEach(function (w, i) {
      w.style.setProperty("position", "absolute", "important");
      w.style.setProperty("top", "50%", "important");
      w.style.setProperty("bottom", "auto", "important");
      w.style.setProperty("transform", "translateY(-50%)", "important");
      w.style.setProperty("left", f((i + 0.5) / n * 100) + "%", "important");
      w.style.setProperty("right", "auto", "important");
      w.style.setProperty("width", f(100 / n - 2.4) + "%", "important");
      w.style.setProperty("margin-left", f(-(100 / n - 2.4) / 2) + "%", "important");
      w.style.setProperty("height", "auto", "important");
      w.style.setProperty("font-size", fs + "px", "important");
      w.style.setProperty("letter-spacing", "0px", "important");
      w.style.setProperty("white-space", "nowrap", "important");
      w.style.setProperty("writing-mode", "horizontal-tb", "important");
      w.style.setProperty("padding", "2px 1px", "important");
    });
    var bulbs = [].slice.call(peek.querySelectorAll(".gbBulb"));
    bulbs.forEach(function (b) {
      b.style.setProperty("display", "none", "important");
    });
  }

  // OLL-434: WHEEL GATE anticipation — warm gold pulse + soft hum/chime while the marker is 1–6 squares before the gate.
  var gateNearLast = false, gateChimeAt = 0, gctx = null;
  function gtone(fq, dur, type, vol, when) {
    try {
      var w = window.OntGraftUI && window.OntGraftUI.wallet;
      if (w && !w.loadSettings().sound) return;
      if (!gctx) gctx = new (window.AudioContext || window.webkitAudioContext)();
      if (gctx.state === "suspended") gctx.resume().catch(function () {});
      var t = gctx.currentTime + (when || 0), o = gctx.createOscillator(), g = gctx.createGain();
      o.type = type; o.frequency.setValueAtTime(fq, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(gctx.destination); o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function gateAnticipation() {
    var here = 0;
    labels.forEach(function (l) { if (l.classList.contains("bfHere") || l.classList.contains("here")) here = +l.dataset.step; });
    var d = here ? (11 - here + N) % N : 0;
    var near = d >= 1 && d <= 6;
    var gate = labels[10], arch = svg.querySelector(".gpGateArch");
    var slab = (svg._slabs || [])[10];
    [gate, arch, slab].forEach(function (x) { if (x) x.classList.toggle("gpGateNear", near); });
    grid.classList.toggle("gpGateAntic", near);
    if (near) grid.dataset.gateAway = String(d); else delete grid.dataset.gateAway;
    if (near && (!gateNearLast || Date.now() - gateChimeAt > 2400)) {
      gateChimeAt = Date.now();
      gtone(110, 0.7, "sine", 0.06, 0);
      gtone(1318, 0.35, "sine", 0.07, 0.05); gtone(1760, 0.45, "sine", 0.06, 0.2);
    }
    gateNearLast = near;
  }
  function syncSlabs() {
    gateAnticipation();
    var slabs = svg._slabs || [];
    slabs.forEach(function (p) {
      var lab = labels[+p.dataset.step - 1];
      p.classList.toggle("gpHere", lab.classList.contains("bfHere") || lab.classList.contains("here"));
      p.classList.toggle("gpTrail", lab.classList.contains("gbTrail"));
      p.classList.toggle("gpChase", lab.classList.contains("gpChase"));
      p.classList.toggle("gpChaseLast", lab.classList.contains("gpChaseLast"));
    });
  }
  if (window.MutationObserver) {
    new MutationObserver(syncSlabs).observe(grid, { attributes: true, subtree: true, attributeFilter: ["class"] });
  }

  var raf = 0;
  function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(build); }
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(grid);
  window.addEventListener("resize", schedule);
  build();
  setTimeout(build, 300);
  window.OntGraftGarden = { tiles: TILES, rebuild: build };
})();
