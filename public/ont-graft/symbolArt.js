/* ===== OLL-434: realistic glossy 90s UK fruit-machine drum symbols, with huge high-contrast lettering (JS47) =====
   Modular bolt-on: swaps the drawings on the shared art table in place, then repaints the reels + paytable icons. */
(function () {
  "use strict";
  var ART = window.OntGraftArt;
  if (!ART) return;
  function svg(inner) { return '<svg viewBox="0 0 64 64" aria-hidden="true">' + inner + "</svg>"; }
  var SHADOW = '<ellipse cx="33" cy="60.5" rx="22" ry="3" fill="#000" opacity=".28"/>';

  ART.cherry = svg('<defs>' +
    '<radialGradient id="rCh" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a86"/><stop offset=".14" stop-color="#ff3b2e"/><stop offset=".45" stop-color="#d40c14"/><stop offset=".8" stop-color="#7c020a"/><stop offset="1" stop-color="#3a0004"/></radialGradient>' +
    '<radialGradient id="rCh2" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ff8a78"/><stop offset=".16" stop-color="#f42a22"/><stop offset=".5" stop-color="#c40812"/><stop offset=".82" stop-color="#700208"/><stop offset="1" stop-color="#320003"/></radialGradient>' +
    '<linearGradient id="rLf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8f56a"/><stop offset=".5" stop-color="#4fae22"/><stop offset="1" stop-color="#164a08"/></linearGradient>' +
    '<linearGradient id="rSt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2208"/><stop offset=".5" stop-color="#8a5a22"/><stop offset="1" stop-color="#3a2208"/></linearGradient>' +
    '</defs>' + SHADOW +
    '<path d="M20 40 C22 22 30 10 42 5" stroke="url(#rSt)" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M46 41 C47 24 45 12 42 5" stroke="url(#rSt)" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M41 6 C48 -1 61 0 63 6 C56 15 46 14 41 8 Z" fill="url(#rLf)" stroke="#0e3306" stroke-width="1.6"/>' +
    '<path d="M43 7 C50 4 57 4 61 6" stroke="#e6ffb0" stroke-width="1.2" fill="none" opacity=".85"/>' +
    '<path d="M50 9 L45 7" stroke="#1d5e10" stroke-width=".8"/>' +
    '<circle cx="20" cy="44" r="15" fill="url(#rCh)" stroke="#2a0003" stroke-width="1.8"/>' +
    '<circle cx="45" cy="45" r="15" fill="url(#rCh2)" stroke="#2a0003" stroke-width="1.8"/>' +
    '<path d="M8 48 A15 15 0 0 0 28 57" stroke="#ff7a66" stroke-width="1.6" fill="none" opacity=".45"/>' +
    '<path d="M33 49 A15 15 0 0 0 53 58" stroke="#ff7a66" stroke-width="1.6" fill="none" opacity=".45"/>' +
    '<ellipse cx="14.5" cy="37.5" rx="5" ry="3" transform="rotate(-40 14.5 37.5)" fill="#fff" opacity=".95"/>' +
    '<ellipse cx="39.5" cy="38.5" rx="5" ry="3" transform="rotate(-40 39.5 38.5)" fill="#fff" opacity=".95"/>' +
    '<circle cx="20" cy="34" r="1.6" fill="#5a0006" opacity=".55"/><circle cx="46" cy="35" r="1.6" fill="#5a0006" opacity=".55"/>' +
    '<circle cx="26" cy="50" r="1.8" fill="#fff" opacity=".35"/><circle cx="51" cy="51" r="1.8" fill="#fff" opacity=".35"/>');

  ART.lemon = svg('<defs>' +
    '<radialGradient id="rLe" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ffffd8"/><stop offset=".25" stop-color="#fff36a"/><stop offset=".6" stop-color="#ffd21c"/><stop offset=".85" stop-color="#e2a400"/><stop offset="1" stop-color="#8a5a00"/></radialGradient>' +
    '<radialGradient id="rLeS" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
    '</defs>' + SHADOW +
    '<path d="M8 34 C3 30 2 27 2 26 C6 27 8 29 10 30 Z" fill="#f0c020" stroke="#6a4a00" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M56 36 C61 39 62 42 62 43 C58 42 56 40 54 39 Z" fill="#e0a800" stroke="#6a4a00" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M9 33 C6 20 16 12 26 13 C32 5 44 7 47 14 C58 15 62 25 58 35 C62 47 52 55 44 53 C37 61 25 59 21 52 C11 53 5 44 9 33 Z" fill="url(#rLe)" stroke="#5a3c00" stroke-width="2"/>' +
    '<path d="M14 42 C22 51 40 53 51 45" stroke="#a87400" stroke-width="1.4" fill="none" opacity=".5"/>' +
    '<ellipse cx="25" cy="23" rx="11" ry="5.5" transform="rotate(-25 25 23)" fill="url(#rLeS)"/>' +
    '<ellipse cx="21" cy="21" rx="4.2" ry="2" transform="rotate(-25 21 21)" fill="#fff"/>' +
    '<g fill="#c89000" opacity=".55"><circle cx="36" cy="36" r="1"/><circle cx="42" cy="31" r=".9"/><circle cx="31" cy="41" r=".9"/><circle cx="46" cy="39" r=".8"/><circle cx="38" cy="44" r=".8"/><circle cx="27" cy="34" r=".7"/></g>');

  ART.plum = svg('<defs>' +
    '<radialGradient id="rPl" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#e8c4ff"/><stop offset=".18" stop-color="#b46af0"/><stop offset=".5" stop-color="#7a22c4"/><stop offset=".8" stop-color="#420c72"/><stop offset="1" stop-color="#22043c"/></radialGradient>' +
    '<linearGradient id="rPlL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8ff7a"/><stop offset="1" stop-color="#2a7e12"/></linearGradient>' +
    '</defs>' + SHADOW +
    '<path d="M33 13 Q34 6 40 3" stroke="#5a3410" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M36 9 Q47 1 57 8 Q47 18 36 11 Z" fill="url(#rPlL)" stroke="#173d06" stroke-width="1.6"/>' +
    '<path d="M39 10 Q47 7 54 8" stroke="#e6ffb0" stroke-width="1" fill="none" opacity=".8"/>' +
    '<path d="M32 13 C16 13 8 25 10 40 C12 55 23 61 32 61 C41 61 52 55 54 40 C56 25 48 13 32 13 Z" fill="url(#rPl)" stroke="#1c0330" stroke-width="2"/>' +
    '<path d="M32 15 Q26 37 32 59" stroke="#2a0646" stroke-width="2" fill="none" opacity=".6"/>' +
    '<path d="M16 45 C19 54 25 58 31 58" stroke="#d9a6ff" stroke-width="1.6" fill="none" opacity=".45"/>' +
    '<ellipse cx="21" cy="26" rx="4.8" ry="8" transform="rotate(24 21 26)" fill="#fff" opacity=".72"/>' +
    '<ellipse cx="20" cy="24" rx="1.8" ry="3.2" transform="rotate(24 20 24)" fill="#fff"/>');

  ART.melon = svg('<defs>' +
    '<radialGradient id="rMe" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#d8ff8a"/><stop offset=".35" stop-color="#7ed62e"/><stop offset=".75" stop-color="#3a8a12"/><stop offset="1" stop-color="#1a4a06"/></radialGradient>' +
    '<radialGradient id="rFl" cx=".5" cy=".6" r=".7"><stop offset="0" stop-color="#ff7a6a"/><stop offset=".55" stop-color="#ee2a2a"/><stop offset="1" stop-color="#9a0810"/></radialGradient>' +
    '</defs>' + SHADOW +
    '<circle cx="27" cy="34" r="25" fill="url(#rMe)" stroke="#123604" stroke-width="2"/>' +
    '<path d="M27 9 Q17 34 27 59 M27 9 Q37 34 27 59 M12 14 Q6 34 12 54 M42 14 Q48 34 42 54" stroke="#1c5206" stroke-width="3" fill="none" opacity=".75"/>' +
    '<path d="M27 9 Q21 34 27 59 M27 9 Q33 34 27 59" stroke="#d0ff90" stroke-width="1" fill="none" opacity=".5"/>' +
    '<path d="M33 58 A24 24 0 0 0 62 27 L34 33 Z" fill="#f6f2cc" stroke="#1f7a2a" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M36.5 54.5 A20 20 0 0 0 58.5 30.5 L37 35 Z" fill="url(#rFl)"/>' +
    '<ellipse cx="46" cy="43" rx="1.5" ry="2.5" transform="rotate(22 46 43)" fill="#140202"/>' +
    '<ellipse cx="50.5" cy="37.5" rx="1.5" ry="2.5" transform="rotate(22 50.5 37.5)" fill="#140202"/>' +
    '<ellipse cx="43" cy="48" rx="1.3" ry="2.2" transform="rotate(22 43 48)" fill="#140202"/>' +
    '<ellipse cx="18" cy="22" rx="6" ry="3" transform="rotate(-35 18 22)" fill="#fff" opacity=".7"/>');

  ART.bell = svg('<defs>' +
    '<linearGradient id="rBe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e3600"/><stop offset=".14" stop-color="#c88a08"/><stop offset=".32" stop-color="#fff6b8"/><stop offset=".46" stop-color="#ffd84a"/><stop offset=".7" stop-color="#d8940a"/><stop offset=".88" stop-color="#8a5400"/><stop offset="1" stop-color="#4e2c00"/></linearGradient>' +
    '<linearGradient id="rBr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".5" stop-color="#e0a418"/><stop offset="1" stop-color="#7a4a00"/></linearGradient>' +
    '<radialGradient id="rBc" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff8d0"/><stop offset=".5" stop-color="#e0a418"/><stop offset="1" stop-color="#6a3e00"/></radialGradient>' +
    '</defs>' + SHADOW +
    '<circle cx="32" cy="7.5" r="4.6" fill="url(#rBc)" stroke="#4a2c00" stroke-width="1.6"/>' +
    '<path d="M32 10.5 C18 10.5 14 22 14 34 C14 42 10 46 6 48 L58 48 C54 46 50 42 50 34 C50 22 46 10.5 32 10.5 Z" fill="url(#rBe)" stroke="#3e2400" stroke-width="2"/>' +
    '<path d="M16 40 C24 43.5 40 43.5 48 40" stroke="#6a4000" stroke-width="1.4" fill="none" opacity=".6"/>' +
    '<rect x="4" y="47" width="56" height="7" rx="3.5" fill="url(#rBr)" stroke="#3e2400" stroke-width="1.8"/>' +
    '<rect x="8" y="48.5" width="30" height="1.6" rx=".8" fill="#fff8d0" opacity=".8"/>' +
    '<circle cx="32" cy="57.5" r="4.8" fill="url(#rBc)" stroke="#3e2400" stroke-width="1.6"/>' +
    '<path d="M23.5 16 Q19 28 20.5 40" stroke="#fffef0" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".92"/>' +
    '<path d="M40 15 Q43.5 21 44 28" stroke="#fff6c0" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>');

  ART.bar = svg('<defs>' +
    '<linearGradient id="rBaP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".2" stop-color="#e2e6ee"/><stop offset=".47" stop-color="#9aa3b2"/><stop offset=".53" stop-color="#f6f8fb"/><stop offset=".8" stop-color="#b4bcc8"/><stop offset="1" stop-color="#5a6270"/></linearGradient>' +
    '<linearGradient id="rBaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8c8"/><stop offset=".45" stop-color="#e8b43a"/><stop offset=".55" stop-color="#fff0a0"/><stop offset="1" stop-color="#7a5010"/></linearGradient>' +
    '<linearGradient id="rBaT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a66"/><stop offset=".45" stop-color="#e0102a"/><stop offset=".55" stop-color="#b0081c"/><stop offset="1" stop-color="#5e0410"/></linearGradient>' +
    '</defs>' +
    '<rect x="2" y="17" width="60" height="36" rx="6" fill="#2a1a04" opacity=".35"/>' +
    '<rect x="1.5" y="14" width="61" height="36" rx="6" fill="url(#rBaG)" stroke="#3a2404" stroke-width="1.8"/>' +
    '<rect x="5" y="17.5" width="54" height="29" rx="4" fill="url(#rBaP)" stroke="#343a46" stroke-width="1.2"/>' +
    '<rect x="7" y="19" width="50" height="3" rx="1.5" fill="#fff" opacity=".85"/>' +
    '<circle cx="8.5" cy="32" r="1.5" fill="#6a7280" stroke="#2a2e36" stroke-width=".5"/><circle cx="55.5" cy="32" r="1.5" fill="#6a7280" stroke="#2a2e36" stroke-width=".5"/>' +
    '<text x="33.2" y="43.2" font-size="28" text-anchor="middle" font-family="Arial Black, Impact, Arial" font-weight="900" fill="#2a0006" opacity=".6" letter-spacing="0">BAR</text>' +
    '<text x="32" y="42" font-size="28" text-anchor="middle" font-family="Arial Black, Impact, Arial" font-weight="900" fill="url(#rBaT)" stroke="#3a0008" stroke-width="1.6" paint-order="stroke" letter-spacing="0">BAR</text>' +
    '<text x="32" y="41" font-size="28" text-anchor="middle" font-family="Arial Black, Impact, Arial" font-weight="900" fill="none" stroke="#ffc0b4" stroke-width=".6" letter-spacing="0" opacity=".55">BAR</text>');

  ART.seven = svg('<defs>' +
    '<linearGradient id="r7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb8a4"/><stop offset=".25" stop-color="#ff3a24"/><stop offset=".6" stop-color="#d40c06"/><stop offset="1" stop-color="#6e0202"/></linearGradient>' +
    '<linearGradient id="r7g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8cc"/><stop offset=".45" stop-color="#f0bc34"/><stop offset=".6" stop-color="#ffe58a"/><stop offset="1" stop-color="#7a4a00"/></linearGradient>' +
    '</defs>' +
    '<path d="M15 11 H54 L35 61 H20 L39 22 H15 Z" fill="#2a0000" opacity=".45"/>' +
    '<path d="M13 7 H52 L33 58 H19 L37 18 H13 Z" fill="url(#r7g)" stroke="#4a2c00" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M13 7 H52 L33 58 H19 L37 18 H13 Z" fill="url(#r7)" stroke="#fff0b0" stroke-width="1.2" stroke-linejoin="round" transform="scale(.9) translate(3.4 3)"/>' +
    '<path d="M17 10.5 H46" stroke="#ffe4dc" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>' +
    '<path d="M25 51 L34 25" stroke="#ff9a8a" stroke-width="1.8" opacity=".65" stroke-linecap="round"/>' +
    '<path d="M52 3 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 Z" fill="#fffbe0"/>');

  ART.frog = svg('<defs>' +
    '<radialGradient id="rFr" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="#e2ff9e"/><stop offset=".35" stop-color="#86dc4a"/><stop offset=".75" stop-color="#3c9a1e"/><stop offset="1" stop-color="#1a5a0e"/></radialGradient>' +
    '<radialGradient id="rFe" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c8d2c0"/></radialGradient>' +
    '</defs>' + SHADOW +
    '<ellipse cx="32" cy="39" rx="24" ry="19" fill="url(#rFr)" stroke="#0c2c06" stroke-width="2.2"/>' +
    '<circle cx="19" cy="18.5" r="10.8" fill="url(#rFr)" stroke="#0c2c06" stroke-width="2.2"/>' +
    '<circle cx="45" cy="18.5" r="10.8" fill="url(#rFr)" stroke="#0c2c06" stroke-width="2.2"/>' +
    '<circle cx="19" cy="18.5" r="6.2" fill="url(#rFe)"/><circle cx="45" cy="18.5" r="6.2" fill="url(#rFe)"/>' +
    '<circle cx="20" cy="19.5" r="3.1" fill="#0a0a0a"/><circle cx="44" cy="19.5" r="3.1" fill="#0a0a0a"/>' +
    '<circle cx="21.2" cy="18" r="1.2" fill="#fff"/><circle cx="45.2" cy="18" r="1.2" fill="#fff"/>' +
    '<path d="M17 41 Q32 54 47 41" stroke="#0c2c06" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M22 46 Q32 51.5 42 46" stroke="#ff8a8a" stroke-width="2" fill="none" opacity=".65" stroke-linecap="round"/>' +
    '<circle cx="14" cy="36" r="3.4" fill="#ff7a7a" opacity=".6"/><circle cx="50" cy="36" r="3.4" fill="#ff7a7a" opacity=".6"/>' +
    '<ellipse cx="24" cy="30" rx="6.5" ry="2.5" transform="rotate(-20 24 30)" fill="#fff" opacity=".4"/>' +
    '<path d="M12 10.5 L31 14.5 L29 5.5 Z" fill="#141414"/><rect x="10" y="12.5" width="44" height="4.2" rx="1" fill="#141414"/><rect x="10" y="12.5" width="44" height="1.4" fill="#777"/>');

  // BONUS: chunky embossed gold medallion, one huge crystal-clear BONUS word
  ART.bonus = svg('<defs>' +
    '<radialGradient id="rBoG" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffd95a"/><stop offset=".7" stop-color="#d8940c"/><stop offset="1" stop-color="#6e4400"/></radialGradient>' +
    '<radialGradient id="rBoC" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#ff6ab0"/><stop offset=".45" stop-color="#d4105e"/><stop offset=".85" stop-color="#8a0438"/><stop offset="1" stop-color="#4e0220"/></radialGradient>' +
    '<linearGradient id="rBoT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff4b0"/><stop offset=".55" stop-color="#ffd24a"/><stop offset="1" stop-color="#f0a810"/></linearGradient>' +
    '</defs>' +
    '<circle cx="33" cy="34" r="29" fill="#000" opacity=".3"/>' +
    '<circle cx="32" cy="32" r="29.5" fill="url(#rBoG)" stroke="#3e2400" stroke-width="1.8"/>' +
    '<circle cx="32" cy="32" r="25" fill="url(#rBoC)" stroke="#5a3000" stroke-width="1.6"/>' +
    '<circle cx="32" cy="32" r="27.2" fill="none" stroke="#fff4b8" stroke-width=".9" opacity=".7"/>' +
    '<g fill="#fff4b8">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { var x = 32 + 27.2 * Math.cos(a * Math.PI / 180), y = 32 + 27.2 * Math.sin(a * Math.PI / 180); return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.3"/>'; }).join("") + '</g>' +
    '<path d="M14 20 A22 22 0 0 1 30 11" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/>' +
    '<text x="33.4" y="40.6" font-size="16" text-anchor="middle" font-family="Arial Black, Impact, Arial" font-weight="900" fill="#2a000c" opacity=".75" letter-spacing="-.5">BONUS</text>' +
    '<text x="32" y="39" font-size="16" text-anchor="middle" font-family="Arial Black, Impact, Arial" font-weight="900" fill="url(#rBoT)" stroke="#3a000e" stroke-width="2.4" paint-order="stroke" letter-spacing="-.5">BONUS</text>');

  ART.coin = svg('<defs>' +
    '<radialGradient id="rCo" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#ffffe0"/><stop offset=".3" stop-color="#ffe27a"/><stop offset=".62" stop-color="#f0b020"/><stop offset="1" stop-color="#7a4a00"/></radialGradient>' +
    '<radialGradient id="rCi" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff4b8"/><stop offset=".6" stop-color="#f2b51c"/><stop offset="1" stop-color="#a86c00"/></radialGradient>' +
    '</defs>' +
    '<circle cx="33" cy="34.5" r="27" fill="#000" opacity=".28"/>' +
    '<circle cx="32" cy="32" r="27" fill="url(#rCo)" stroke="#3e2604" stroke-width="1.8"/>' +
    '<circle cx="32" cy="32" r="21" fill="url(#rCi)" stroke="#fff1bf" stroke-width="2"/>' +
    '<path d="M12 24 A22 22 0 0 1 26 11" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/>' +
    '<text x="33" y="43" font-size="26" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" fill="#3a2202" opacity=".6">\u00bd</text>' +
    '<text x="32" y="42" font-size="26" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" fill="#5a3404" stroke="#fff6cc" stroke-width="1" paint-order="stroke">\u00bd</text>');

  function refresh() {
    Array.prototype.forEach.call(document.querySelectorAll("#ptRows .ptRow"), function (row) {
      var id = row.dataset.sym || "seven";
      var ic = row.querySelector(".ptIcon");
      if (ic && ART[id]) ic.innerHTML = ART[id];
    });
    try { if (window.OntGraftBandit && OntGraftBandit.repaint && !OntGraftBandit.spinning) OntGraftBandit.repaint(); } catch (e) {}
    // repaint keeps current strips; redraw idle reels from state
    try {
      var B = window.OntGraftBandit, g = window.OntGraftUI.game;
      if (B && !B.spinning) [0, 1, 2].forEach(function (r) {
        var st = document.getElementById("strip" + r); if (!st) return;
        var idx = g.state.stops[r], html = "";
        for (var k = -1; k <= 1; k++) { var s = window.OntGraftCore.stopAt(r, idx + k); html += '<div class="cell" data-sym="' + s.sym + '">' + (ART[s.sym] || "") + (s.pip ? '<span class="pip trailNum">' + s.pip + "</span>" : "") + "</div>"; }
        st.innerHTML = html;
        var cs = st.children; if (cs.length === 3) { cs[0].classList.add("rrTop"); cs[1].classList.add("rrMid"); cs[2].classList.add("rrBot"); }
      });
      if (B && B.repaint) B.repaint();
    } catch (e) {}
  }
  setTimeout(refresh, 700); setTimeout(refresh, 1600);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(refresh, 60); });
  else setTimeout(refresh, 60);
  window.OntGraftSymbolArt = { refresh: refresh };
})();
