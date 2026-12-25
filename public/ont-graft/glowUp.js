/* ===== OLL-426: Real UK pub-cabinet glow-up + bold backlit Level 2 feature board (25 Dec 2026, JS47) =====
   Visual only: glass overlays, colour-coded backlit board tiles, centre-die status bar, side zone lamps. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var GROUP = {
    start: "gold", gate: "gold",
    cash: "cash", cashin: "cash", pint: "cash", repeat: "cash",
    round: "hazard", speeding: "hazard", rumbled: "hazard", wrong: "hazard", foreman: "hazard", maint: "hazard",
    mystery: "myst", death: "myst", tea: "myst"
  };

  // ---------- glass overlays ----------
  function addGlass(host) {
    if (!host || host.querySelector(":scope > .guGlass")) return;
    var g = document.createElement("div");
    g.className = "guGlass"; g.setAttribute("aria-hidden", "true");
    host.appendChild(g);
  }
  addGlass(document.getElementById("reelHeader"));
  addGlass(document.getElementById("board"));

  // ---------- Level 2 board: painted backdrop + colour-coded backlit slabs ----------
  var grid = document.getElementById("loopGrid");
  var svg = grid && grid.querySelector(".gpSvg");
  function rg(id, stops, cx, cy) {
    var g = document.createElementNS(NS, "radialGradient");
    g.setAttribute("id", id); g.setAttribute("cx", cx || ".5"); g.setAttribute("cy", cy || ".38"); g.setAttribute("r", ".8");
    stops.forEach(function (s) { var st = document.createElementNS(NS, "stop"); st.setAttribute("offset", s[0]); st.setAttribute("stop-color", s[1]); g.appendChild(st); });
    return g;
  }
  function paintBoard() {
    if (!svg) return;
    var defs = svg.querySelector("defs");
    if (defs && !defs.querySelector("#guCash")) {
      defs.appendChild(rg("guBack", [["0", "#3a1450"], [".45", "#1c0a34"], [".8", "#16061e"], ["1", "#07030c"]], ".5", ".4"));
      defs.appendChild(rg("guCash", [["0", "#7dffb0"], [".45", "#14b85a"], ["1", "#065a2a"]]));
      defs.appendChild(rg("guCashHot", [["0", "#ffffff"], [".35", "#fff0a0"], [".7", "#ffc23a"], ["1", "#f08a08"]], ".5", ".45"));
      defs.appendChild(rg("guHaz", [["0", "#ff8a7a"], [".45", "#d8181e"], ["1", "#64060c"]]));
      defs.appendChild(rg("guMyst", [["0", "#c8a0ff"], [".45", "#6a2ad8"], ["1", "#2a0c6a"]]));
      defs.appendChild(rg("guMystB", [["0", "#8ab8ff"], [".45", "#2a52d8"], ["1", "#0c1e6a"]]));
      defs.appendChild(rg("guGold", [["0", "#fff6c0"], [".45", "#f0b830"], ["1", "#8a5206"]]));
      var pat = document.createElementNS(NS, "pattern");
      pat.setAttribute("id", "guNeon"); pat.setAttribute("width", "46"); pat.setAttribute("height", "46"); pat.setAttribute("patternUnits", "userSpaceOnUse");
      pat.innerHTML = '<path d="M0 46L46 0M-10 10L10 -10M36 56L56 36" stroke="#ff3fa8" stroke-width="1" opacity=".10"/>' +
        '<path d="M0 0L46 46" stroke="#3fd8ff" stroke-width="1" opacity=".08"/>' +
        '<circle cx="23" cy="23" r="1.4" fill="#ffd86a" opacity=".16"/>' +
        '<path d="M6 34h8M10 30v8" stroke="#7dffb0" stroke-width=".8" opacity=".10"/>';
      defs.appendChild(pat);
      var hp = document.createElementNS(NS, "pattern");
      hp.setAttribute("id", "guHazard"); hp.setAttribute("width", "9"); hp.setAttribute("height", "9"); hp.setAttribute("patternUnits", "userSpaceOnUse");
      hp.setAttribute("patternTransform", "rotate(35)");
      hp.innerHTML = '<rect width="9" height="9" fill="url(#guHaz)"/><rect width="3.2" height="9" fill="#1a0204" opacity=".38"/>';
      defs.appendChild(hp);
    }
    var kids = svg.children;
    for (var i = 0; i < kids.length; i++) {
      var e = kids[i];
      if (e.tagName === "rect") e.setAttribute("fill", i === 0 || e.getAttribute("fill") === "#173d1c" ? "url(#guBack)" : "url(#guNeon)");
    }
    // backdrop rects are the first two children
    if (kids[0] && kids[0].tagName === "rect") kids[0].setAttribute("fill", "url(#guBack)");
    if (kids[1] && kids[1].tagName === "rect") kids[1].setAttribute("fill", "url(#guNeon)");
    var slabs = svg.querySelectorAll(".gpSlab");
    Array.prototype.forEach.call(slabs, function (p) {
      var m = /gpSlab-(\w+)/.exec(p.getAttribute("class") || "");
      var k = m ? m[1] : "";
      var grp = GROUP[k] || "cash";
      var fill = grp === "cash" ? "url(#guCash)" : grp === "hazard" ? "url(#guHazard)" : grp === "myst" ? (k === "tea" ? "url(#guMystB)" : "url(#guMyst)") : "url(#guGold)";
      if (p.classList.contains("gpHere")) fill = "url(#guCashHot)";
      if (p.getAttribute("fill") !== fill) p.setAttribute("fill", fill);
      if (p.dataset.guGrp !== grp) p.dataset.guGrp = grp;
    });
    // kerb: warm brass -> chrome gold stays ok; tint garden kerb slightly
  }
  if (svg) {
    paintBoard();
    if (window.MutationObserver) {
      var busy = false;
      new MutationObserver(function () { if (busy) return; busy = true; paintBoard(); busy = false; })
        .observe(svg, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    }
  }

  // ---------- centre die status bar ----------
  var diceBay = document.getElementById("diceBay");
  var status = null;
  if (diceBay) {
    status = document.createElement("div");
    status.className = "guDieStatus"; status.id = "guDieStatus"; status.setAttribute("aria-hidden", "true");
    status.textContent = "1–6 DICE";
    diceBay.appendChild(status);
  }
  var wasRolling = false, lastRolled = null;
  var dieMemo = { face: null, at: 0, stepped: false };
  function dieTick() {
    var B = window.OntGraftBandit;
    var lab = document.querySelector("#diceBay .bfDieNum");
    if (!status || !B) return;
    var b = B.board;
    var feat = window.OntGraftUI && OntGraftUI.game.state.phase === "feature";
    var rolling = false;
    if (feat && b && b.mode === "moving" && B.busy) {
      var face = lab ? lab.innerHTML : "";
      if (face !== dieMemo.face) { dieMemo.face = face; dieMemo.at = Date.now(); }
      rolling = Date.now() - dieMemo.at < 240 && !dieMemo.stepped;
      if (!rolling) dieMemo.stepped = true;
    } else { dieMemo.stepped = false; dieMemo.face = null; }
    var stepping = !!(feat && b && B.busy && b.mode === "moving" && !rolling);
    if (lab) {
      lab.classList.toggle("guRolling", rolling);
      if (wasRolling && !rolling) { lab.classList.remove("guLanded"); void lab.offsetWidth; lab.classList.add("guLanded"); }
    }
    wasRolling = rolling;
    var txt = "1–6 DICE", cls = "";
    if (!feat || !b) txt = "1–6 DICE";
    else if (rolling) { txt = "ROLLING THE DICE..."; cls = "guOn"; }
    else if (b.mode === "death") { txt = "HI OR LO?"; cls = "guOn"; }
    else if (stepping && b.dice) { txt = "ROLLED " + b.dice + " — STEPPING!"; cls = "guStep"; lastRolled = b.dice; }
    else if (b.dice) { txt = "ROLLED " + b.dice; cls = "guStep"; }
    if (status.textContent !== txt) status.textContent = txt;
    status.classList.toggle("guOn", cls === "guOn");
    status.classList.toggle("guStep", cls === "guStep");
  }
  setInterval(dieTick, 80);

  // ---------- side feature zone lamps ----------
  function lampTick() {
    var peek = document.getElementById("gbPeek"); if (!peek) return;
    var B = window.OntGraftBandit;
    var feat = window.OntGraftUI && OntGraftUI.game.state.phase === "feature";
    var b = B && B.board;
    var lit = { w1: false, w2: false, w3: false, w4: false };
    if (feat && b) {
      var kind = null;
      var lab = grid && grid.querySelector('.gpLab[data-step="' + b.pos + '"]');
      kind = lab ? lab.dataset.kind : null;
      if (kind === "repeat") lit.w4 = true;
      if (kind === "mystery") lit.w3 = true;
      if (kind === "gate") { lit.w1 = true; lit.w2 = true; }
      if (b.mode === "mystery") lit.w3 = true;
    }
    ["w1", "w2", "w3", "w4"].forEach(function (w) { var e = peek.querySelector(".gbWedge." + w); if (e) e.classList.toggle("guLit", lit[w]); });
    var bulbs = peek.querySelectorAll(".gbBulb");
    Array.prototype.forEach.call(bulbs, function (x, i) { x.classList.toggle("guLit", !!(feat && b) && (i % 2 === (Math.floor(Date.now() / 600) % 2))); });
  }
  setInterval(lampTick, 300);
  window.OntGraftGlowUp = { repaint: paintBoard };
})();
