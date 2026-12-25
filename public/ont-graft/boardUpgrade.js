
/* ===== OLL-416: 16-square illustrated Top Glass board (5x5 perimeter) + WHEEL GATE exact-roll rule (25 Dec 2026, JS47) ===== */
(function () {
  "use strict";
  var grid = document.getElementById("loopGrid");
  if (!grid) return;
  var S = function (inner) { return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + inner + '</svg>'; };
  var ART = {
    start: S('<defs><linearGradient id="gbDoor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8792a"/><stop offset="1" stop-color="#6a3408"/></linearGradient></defs>' +
      '<path d="M9 44V20a15 15 0 0 1 30 0v24z" fill="#2a1206" stroke="#ffd86a" stroke-width="2"/>' +
      '<path d="M13 43V21a11 11 0 0 1 22 0v22z" fill="url(#gbDoor)" stroke="#3a1a04" stroke-width="1.4"/>' +
      '<path d="M24 10v33M13 27h22" stroke="#3a1a04" stroke-width="1.2"/>' +
      '<circle cx="31" cy="32" r="1.8" fill="#ffe9a0"/>' +
      '<path d="M4 40h12l-3-4 9 6-9 6 3-4H4z" fill="#ffe27a" stroke="#7a4e06" stroke-width="1.2" stroke-linejoin="round"/>'),
    stack: S('<g stroke="#6a4206" stroke-width="1.4">' +
      '<ellipse cx="16" cy="38" rx="11" ry="4.5" fill="#c88a10"/><rect x="5" y="31" width="22" height="7" fill="#e8a81c"/><ellipse cx="16" cy="31" rx="11" ry="4.5" fill="#ffd85a"/>' +
      '<ellipse cx="31" cy="34" rx="11" ry="4.5" fill="#c88a10"/><rect x="20" y="25" width="22" height="9" fill="#e8a81c"/><ellipse cx="31" cy="25" rx="11" ry="4.5" fill="#ffe27a"/>' +
      '<ellipse cx="23" cy="22" rx="11" ry="4.5" fill="#d89a14"/><rect x="12" y="13" width="22" height="9" fill="#f0b828"/><ellipse cx="23" cy="13" rx="11" ry="4.5" fill="#fff1a8"/></g>' +
      '<path d="M23 9.5l1.4 2.8 3 .4-2.2 2.1.6 3-2.8-1.5-2.8 1.5.6-3-2.2-2.1 3-.4z" fill="#fffbe0"/>'),
    pile: S('<g stroke="#6a4206" stroke-width="1.3">' +
      '<ellipse cx="12" cy="40" rx="9" ry="3.8" fill="#d89a14"/><ellipse cx="24" cy="41" rx="9" ry="3.8" fill="#e8a81c"/><ellipse cx="36" cy="40" rx="9" ry="3.8" fill="#d89a14"/>' +
      '<ellipse cx="17" cy="33" rx="9" ry="3.8" fill="#f0b828"/><ellipse cx="31" cy="33" rx="9" ry="3.8" fill="#f0b828"/><ellipse cx="24" cy="26" rx="9" ry="3.8" fill="#ffe27a"/></g>' +
      '<path d="M40 8l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#fff6c8"/><path d="M8 12l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#fff6c8"/>'),
    key: S('<defs><linearGradient id="gbKey" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".5" stop-color="#ffd040"/><stop offset="1" stop-color="#b8780a"/></linearGradient></defs>' +
      '<g transform="rotate(-35 24 24)"><circle cx="13" cy="24" r="9" fill="url(#gbKey)" stroke="#5a3604" stroke-width="1.8"/><circle cx="13" cy="24" r="3.6" fill="#3a2004"/>' +
      '<rect x="21" y="21" width="23" height="6" rx="1.5" fill="url(#gbKey)" stroke="#5a3604" stroke-width="1.6"/><rect x="36" y="26" width="4" height="8" fill="url(#gbKey)" stroke="#5a3604" stroke-width="1.4"/><rect x="42" y="26" width="3.5" height="5.5" fill="url(#gbKey)" stroke="#5a3604" stroke-width="1.4"/></g>' +
      '<path d="M40 6l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z" fill="#fffbe0"/>'),
    bag: S('<path d="M18 12c0-6 12-6 12 0" fill="none" stroke="#d8b060" stroke-width="2.4"/>' +
      '<path d="M15 14h18l-3 5c8 5 11 12 9 19-1 5-7 7-15 7s-14-2-15-7c-2-7 1-14 9-19z" fill="#2f9e3a" stroke="#0c3e14" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M14 19h20" stroke="#f0d27a" stroke-width="2.2" stroke-dasharray="2 2"/>' +
      '<text x="24" y="37" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="17" fill="#ffe27a" stroke="#0c3e14" stroke-width=".8">?</text>'),
    pint: S('<path d="M12 14h24l-3 30H15z" fill="#f2b02e" stroke="#5a3206" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M17 22l1.5 18" stroke="#ffe6a0" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M9 15c-1-6 5-9 9-6 2-5 10-5 12 0 5-3 11 1 9 6 0 2-2 3-4 2H13c-2 1-4 0-4-2z" fill="#fffaf0" stroke="#c8b890" stroke-width="1.2"/>' +
      '<circle cx="15" cy="11" r="2.4" fill="#fff"/><circle cx="33" cy="10" r="2.8" fill="#fff"/>'),
    death: S('<circle cx="36" cy="36" r="9" fill="#fffaf0" stroke="#2a1010" stroke-width="1.6"/><circle cx="33" cy="33" r="1.6" fill="#1a1010"/><circle cx="39" cy="39" r="1.6" fill="#1a1010"/><circle cx="39" cy="33" r="1.6" fill="#1a1010"/><circle cx="33" cy="39" r="1.6" fill="#1a1010"/>' +
      '<path d="M21 4c-9 0-15 6-15 14 0 5 2.5 8 5.5 9.6V34h19v-6.4C33.5 26 36 23 36 18 36 10 30 4 21 4z" fill="#f6f0e2" stroke="#2a1010" stroke-width="1.8"/>' +
      '<ellipse cx="15" cy="19" rx="4" ry="4.6" fill="#1a0a0a"/><ellipse cx="27" cy="19" rx="4" ry="4.6" fill="#1a0a0a"/><circle cx="16" cy="18" r="1.3" fill="#ff4030"/><circle cx="28" cy="18" r="1.3" fill="#ff4030"/>' +
      '<path d="M21 24l-2 4h4z" fill="#1a0a0a"/><path d="M14 34v-4M21 34v-4M28 34v-4" stroke="#2a1010" stroke-width="1.6"/>' +
      '<path d="M21 2v4" stroke="#ffb020" stroke-width="2"/>'),
    boost: S('<path d="M6 8l14 16L6 40h9l14-16L15 8z" fill="#3fe07a" stroke="#064a1c" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M22 8l14 16-14 16h9l14-16L31 8z" fill="#9dffb8" stroke="#064a1c" stroke-width="1.8" stroke-linejoin="round"/>'),
    gate: S('<defs><linearGradient id="gbGate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8d0"/><stop offset=".45" stop-color="#ffd24a"/><stop offset="1" stop-color="#a86a08"/></linearGradient><radialGradient id="gbGlow" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffb020" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="24" cy="28" rx="16" ry="18" fill="url(#gbGlow)"/>' +
      '<path d="M10 45V22a14 14 0 0 1 28 0v23" fill="none" stroke="#5a3604" stroke-width="8" stroke-linejoin="round"/>' +
      '<path d="M10 45V22a14 14 0 0 1 28 0v23" fill="none" stroke="url(#gbGate)" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M16 45V23a8 8 0 0 1 16 0v22z" fill="#fff4c0" opacity=".55"/>' +
      '<path d="M24 3l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" fill="#fff6c0" stroke="#7a4e06" stroke-width="1"/>' +
      '<rect x="5" y="44" width="38" height="3" rx="1.5" fill="url(#gbGate)" stroke="#5a3604" stroke-width="1"/>'),
    foreman: S('<path d="M8 40c2-8 8-11 16-11s14 3 16 11z" fill="#e07a1a" stroke="#3a1a04" stroke-width="1.6"/>' +
      '<circle cx="24" cy="22" r="9" fill="#f0c098" stroke="#5a3206" stroke-width="1.4"/>' +
      '<path d="M17 22c1 5 4 7 7 7s6-2 7-7c-2 2-4 2-7 2s-5 0-7-2z" fill="#6a4a30"/>' +
      '<circle cx="20.5" cy="20" r="1.4" fill="#1a1010"/><circle cx="27.5" cy="20" r="1.4" fill="#1a1010"/><path d="M18 17l4 1M30 17l-4 1" stroke="#1a1010" stroke-width="1.4"/>' +
      '<path d="M10 16c0-9 6-13 14-13s14 4 14 13z" fill="#ffd21a" stroke="#6a4a04" stroke-width="1.6"/><rect x="7" y="15" width="34" height="3.6" rx="1.8" fill="#f0b800" stroke="#6a4a04" stroke-width="1.2"/><rect x="22" y="4" width="4" height="11" rx="1.5" fill="#ffe680"/>' +
      '<path d="M36 28h7l-2 4h-5z" fill="#e0202a" stroke="#4a0408" stroke-width="1.2"/><circle cx="44" cy="30" r="2.4" fill="#ff5a4a" stroke="#4a0408" stroke-width="1"/>'),
    repeat: S('<path d="M38 20a15 15 0 1 0 1 12" fill="none" stroke="#0b4a6a" stroke-width="6" stroke-linecap="round"/><path d="M38 20a15 15 0 1 0 1 12" fill="none" stroke="#7fe3ff" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M31 8l9 3-4 9z" fill="#7fe3ff" stroke="#0b4a6a" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<rect x="15" y="15" width="18" height="18" rx="4" fill="#fffaf0" stroke="#2a1010" stroke-width="1.6"/><circle cx="20" cy="20" r="2" fill="#1a1010"/><circle cx="28" cy="20" r="2" fill="#1a1010"/><circle cx="24" cy="24" r="2" fill="#1a1010"/><circle cx="20" cy="28" r="2" fill="#1a1010"/><circle cx="28" cy="28" r="2" fill="#1a1010"/>'),
    rumbled: S('<path d="M24 5l19 35H5z" fill="#ffd21a" stroke="#3a2402" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="21.5" y="15" width="5" height="13" rx="2.2" fill="#2a1402"/><circle cx="24" cy="33" r="2.8" fill="#2a1402"/>' +
      '<path d="M6 12l-3-3M42 12l3-3" stroke="#ff5a3a" stroke-width="2.2" stroke-linecap="round"/><path d="M4 24H1M47 24h-3" stroke="#ff5a3a" stroke-width="2.2" stroke-linecap="round"/>'),
    envelope: S('<rect x="5" y="12" width="38" height="27" rx="3" fill="#c8905a" stroke="#4a2a0c" stroke-width="1.8"/>' +
      '<path d="M5 14l19 14 19-14" fill="#e0aa72" stroke="#4a2a0c" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<rect x="14" y="5" width="20" height="13" rx="2" fill="#7fdc8a" stroke="#0c4a1c" stroke-width="1.4" transform="rotate(-8 24 11)"/>' +
      '<circle cx="24" cy="11" r="3.2" fill="none" stroke="#0c4a1c" stroke-width="1.2"/>' +
      '<path d="M5 39l14-12M43 39L29 27" stroke="#4a2a0c" stroke-width="1.2"/>' +
      '<circle cx="36" cy="33" r="6" fill="#ffd24a" stroke="#6a4206" stroke-width="1.4"/><text x="36" y="36" text-anchor="middle" font-family="Arial" font-weight="900" font-size="8" fill="#5a3604">+</text>'),
    wrong: S('<path d="M8 24L22 11l14 13v17H8z" fill="#e8d2a8" stroke="#4a2a0c" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M4 25L22 8l18 17" fill="none" stroke="#b8302a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<rect x="18" y="29" width="8" height="12" fill="#7a4a1c" stroke="#3a1a04" stroke-width="1.2"/><rect x="27" y="27" width="6" height="6" fill="#9fd8ff" stroke="#3a1a04" stroke-width="1"/>' +
      '<path d="M44 20H30l4-4-2.5-2.5L24 21l7.5 7.5L34 26l-4-4" fill="#ff5a3a" stroke="#4a0408" stroke-width="1.2" stroke-linejoin="round" transform="translate(0 14)"/>'),
    van: S('<path d="M4 16h24v20H4z" fill="#d8dde6" stroke="#2a2f3a" stroke-width="1.8"/><path d="M28 21h8l7 8v7H28z" fill="#b8c0cc" stroke="#2a2f3a" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<rect x="31" y="23" width="6" height="5" fill="#9fd8ff" stroke="#2a2f3a" stroke-width="1"/>' +
      '<circle cx="12" cy="37" r="4.5" fill="#1a1a1a" stroke="#888" stroke-width="1.4"/><circle cx="35" cy="37" r="4.5" fill="#1a1a1a" stroke="#888" stroke-width="1.4"/>' +
      '<path d="M8 22h14" stroke="#8a909a" stroke-width="1.4"/><path d="M9 30l6-6" stroke="#6a4a1c" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M20 8l4 4-9 9-4-4z" fill="#9aa2ae" stroke="#2a2f3a" stroke-width="1.2"/><circle cx="22" cy="10" r="3.4" fill="none" stroke="#2a2f3a" stroke-width="1.8"/>' +
      '<path d="M40 6l2 5h-4z" fill="#ffd21a" stroke="#3a2402" stroke-width="1"/>'),
    tea: S('<path d="M17 8c-2 3 2 4 0 7M25 6c-2 3 2 4 0 7M33 8c-2 3 2 4 0 7" fill="none" stroke="#fff4dc" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M34 24h5a5 5 0 0 1 0 10h-4" fill="none" stroke="#f4efe2" stroke-width="3"/>' +
      '<path d="M9 19h26l-2 16a7 7 0 0 1-7 6h-8a7 7 0 0 1-7-6z" fill="#f8f2e4" stroke="#5a3a1a" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<ellipse cx="22" cy="19" rx="13" ry="3.4" fill="#b86a2a" stroke="#5a3a1a" stroke-width="1.4"/>' +
      '<path d="M14 30l8-4 8 4-8 5z" fill="#3fae6a" stroke="#0c4a24" stroke-width="1.2"/><path d="M22 26v9" stroke="#0c4a24" stroke-width="1.2"/>' +
      '<ellipse cx="22" cy="43" rx="16" ry="2.6" fill="#e8dcc0" stroke="#5a3a1a" stroke-width="1.2"/>')
  };
  var TILES = [
    [1, "start", "START"], [2, "cash", "+50"], [3, "cashin", "CASH IN<i>HAND</i>"], [4, "mystery", "ON'T<i>BLAG</i>"],
    [5, "pint", "PINT AT<i>THE LOCAL</i>"], [6, "cash", "+200"], [7, "death", "DICE WITH<i>DEATH</i>"], [8, "repeat", "REPEAT<i>CHANCE!</i>"],
    [9, "cash", "+500"], [10, "tea", "TEA<i>BREAK</i>"], [11, "gate", "WHEEL<i>GATE</i>"], [12, "foreman", "FOREMAN!"],
    [13, "wrong", "WRONG<i>HOUSE!</i>"], [14, "cash", "+200"], [15, "rumbled", "RUMBLED!"], [16, "van", "DODGY<i>VAN</i>"],
    [17, "cashin", "CASH IN<i>HAND</i>"], [18, "death", "DICE WITH<i>DEATH</i>"], [19, "repeat", "REPEAT<i>CHANCE!</i>"], [20, "cash", "+500"]
  ];
  // winding path centres, percent of the Top Glass: start bottom-left, snake up the right, WHEEL GATE near the top, then curl back down the middle
  var XY = {
    1: [35, 90], 2: [48, 91], 3: [68, 90], 4: [88, 89],
    5: [89, 73], 6: [89, 57], 7: [89, 41], 8: [88, 25],
    9: [87, 9], 10: [68, 8], 11: [68, 25], 12: [48, 25],
    13: [48, 8], 14: [35, 9], 15: [34, 25], 16: [34, 41],
    17: [34, 57], 18: [35, 73], 19: [48, 74], 20: [68, 73]
  };
  grid.querySelectorAll(".atile").forEach(function (t) { t.remove(); });
  var pts = TILES.map(function (t) { return XY[t[0]]; });
  function ribbon(points) {
    var d = "M" + points[0][0] + " " + points[0][1];
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += " C" + c1x.toFixed(2) + " " + c1y.toFixed(2) + " " + c2x.toFixed(2) + " " + c2y.toFixed(2) + " " + p2[0] + " " + p2[1];
    }
    return d;
  }
  var d = ribbon(pts);
  var svg = '<svg class="gbRibbon" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="' + d + '" fill="none" stroke="#3a2208" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".85"/>' +
    '<path d="' + d + '" fill="none" stroke="#e0b24a" stroke-width="4.2" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".9"/>' +
    '<path d="' + d + '" fill="none" stroke="#fff1b0" stroke-width="1.4" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".8"/></svg>';
  var html = svg + TILES.map(function (t) {
    var p = XY[t[0]];
    var lab = t[2].replace("<i>", '<i class="gbL2">').replace("</i>", "</i>");
    return '<div class="atile gbTile gb-' + t[1] + '" data-step="' + t[0] + '" data-kind="' + t[1] + '"' +
      ' style="left:' + p[0] + '%;top:' + p[1] + '%">' +
      '<i class="stepNo">' + t[0] + '</i><span class="aLab">' + lab + '</span>' +
      '<i class="youTok">YOU</i><i class="pathArr" aria-hidden="true"></i></div>';
  }).join("");
  var peek = '<div class="gbPeek" id="gbPeek" aria-hidden="true"><div class="gbPeekArc">' +
    '</div><span class="gbWedge w1">JACKPOT</span><span class="gbWedge w2">8,000 TKNS</span>' +
    '<span class="gbWedge w3">LOTTERY</span><span class="gbWedge w4">+3 SPINS</span>' +
    '<i class="gbBulb" style="top:8%"></i><i class="gbBulb" style="top:30%"></i><i class="gbBulb" style="top:52%"></i><i class="gbBulb" style="top:74%"></i><i class="gbBulb" style="top:94%"></i>' +
    '</div>';
  grid.insertAdjacentHTML("afterbegin", peek + html);
    grid.classList.add("gb16"); grid.classList.add("gbWind");
  var board = document.getElementById("archBoard"); if (board) board.classList.add("gbBoard");

  // centre stage: dice on top, keys + pot/shield badge below
  var inner = document.getElementById("loopInner");
  var diceBay = document.getElementById("diceBay");
  var vault = document.getElementById("vaultBay");
  if (inner) inner.classList.add("gbInner");
  if (vault) {
    var vt = vault.querySelector(".vaultTitle"); if (vt) vt.textContent = "BOARD STATUS";
    var vk0 = vault.querySelector(".vaultKeys"); if (vk0) vk0.remove();
    var vfoot = vault.querySelector(".vaultFoot"); if (vfoot) vfoot.remove();
    var cue = document.getElementById("pullArmCue"); if (cue) cue.remove();
    var badge = document.createElement("div"); badge.className = "gbBadge"; badge.id = "gbBadge";
    badge.innerHTML = '<span class="gbPotLab">BOARD POT</span><b id="gbPot">0</b><span class="gbShield" id="gbShield">☕ NO SHIELD</span><span class="gbGateCue">EXACT ROLL → WHEEL GATE</span>';
    vault.classList.add("gbStatus");
    vault.setAttribute("aria-label", "Board pot, Tea Break shield and Wheel Gate status");
    vault.appendChild(badge);
  }
  // Level 1: compact KEYS lamp on the Feature Trail panel
  var strip = document.getElementById("banditStrip");
  if (false && strip && !document.getElementById("gbKeyLamp")) { // keys dropped
    var lamp = document.createElement("span"); lamp.className = "gbKeyLamp"; lamp.id = "gbKeyLamp";
    lamp.setAttribute("aria-label", "Gold Keys collected on the reels");
    lamp.innerHTML = '<span class="gbKeyLab">KEYS</span><i></i><i></i><i></i><b>0/3</b>';
    var crown = strip.querySelector(".bsCrown");
    if (crown) strip.insertBefore(lamp, crown); else strip.appendChild(lamp);
  }
  var pip = document.getElementById("pipStrip"); if (pip) pip.classList.add("gbHide");
})();
