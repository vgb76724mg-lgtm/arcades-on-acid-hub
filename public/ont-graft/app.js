/* On't Graft · cabinet UI (local build, 25 Dec 2026, JS47)
   Free fun Acid Tokens only · no cash value · no cash-out. */
(function () {
  "use strict";
  var C = window.OntGraftCore;
  var $ = function (id) { return document.getElementById(id); };
  var wallet = C.createWallet();
  var game = C.createGame({ wallet: wallet });
  var settings = wallet.loadSettings();
  var CELL = 66;

  // ---------- original SVG symbols ----------
  function svg(inner) { return '<svg viewBox="0 0 64 64" aria-hidden="true">' + inner + "</svg>"; }
  var ART = window.OntGraftArt = {
    cherry: svg('<defs><radialGradient id="gch" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#ffd2c4"/><stop offset=".18" stop-color="#ff5a4a"/><stop offset=".5" stop-color="#e0101a"/><stop offset=".82" stop-color="#8e0410"/><stop offset="1" stop-color="#4a0006"/></radialGradient><linearGradient id="glf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4ff8a"/><stop offset=".45" stop-color="#5cc42e"/><stop offset="1" stop-color="#1d5e10"/></linearGradient><linearGradient id="gst" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a18"/><stop offset="1" stop-color="#3a2208"/></linearGradient></defs><ellipse cx="33" cy="59" rx="24" ry="3" fill="#000" opacity=".18"/><path d="M21 42 C24 24 30 12 41 6" stroke="url(#gst)" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M45 43 C46 26 44 14 41 6" stroke="url(#gst)" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M40 7 C48 0 60 1 62 7 C54 15 46 14 40 9 Z" fill="url(#glf)" stroke="#123d08" stroke-width="2"/><path d="M43 8 C49 5 55 5 59 7" stroke="#eaffc0" stroke-width="1.4" fill="none" opacity=".8"/><circle cx="21" cy="45" r="14.5" fill="url(#gch)" stroke="#3a0004" stroke-width="2.6"/><circle cx="44" cy="46" r="14.5" fill="url(#gch)" stroke="#3a0004" stroke-width="2.6"/><path d="M10 50 A14 14 0 0 0 30 56" stroke="#ff8a7a" stroke-width="1.6" fill="none" opacity=".55"/><path d="M33 51 A14 14 0 0 0 53 57" stroke="#ff8a7a" stroke-width="1.6" fill="none" opacity=".55"/><ellipse cx="15.5" cy="39" rx="4.6" ry="2.8" transform="rotate(-38 15.5 39)" fill="#fff" opacity=".92"/><ellipse cx="38.5" cy="40" rx="4.6" ry="2.8" transform="rotate(-38 38.5 40)" fill="#fff" opacity=".92"/><circle cx="26" cy="50" r="1.6" fill="#fff" opacity=".45"/><circle cx="49" cy="51" r="1.6" fill="#fff" opacity=".45"/>'),
    lemon: svg('<defs><radialGradient id="gle" cx=".36" cy=".28" r=".9"><stop offset="0" stop-color="#ffffe0"/><stop offset=".3" stop-color="#fff36a"/><stop offset=".62" stop-color="#ffd21a"/><stop offset=".88" stop-color="#e0a400"/><stop offset="1" stop-color="#9a6a00"/></radialGradient><radialGradient id="gln" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><ellipse cx="33" cy="58" rx="24" ry="3" fill="#000" opacity=".16"/><path d="M7 35 C4 20 16 15 23 15 C30 6 40 7 45 15 C58 15 62 24 59 35 C62 48 52 54 44 53 C38 61 26 60 21 53 C10 53 5 46 7 35 Z" fill="url(#gle)" stroke="#5e4200" stroke-width="2.6" stroke-linejoin="round"/><path d="M6 33 L1 28 L7 29 Z M59 37 L64 32 L63 39 Z" fill="#e8b000" stroke="#5e4200" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 44 C22 52 40 54 50 46" stroke="#b07c00" stroke-width="1.6" fill="none" opacity=".45"/><ellipse cx="25" cy="24" rx="10" ry="5" transform="rotate(-24 25 24)" fill="url(#gln)"/><ellipse cx="22" cy="22" rx="4" ry="2" transform="rotate(-24 22 22)" fill="#fff" opacity=".95"/><circle cx="37" cy="38" r="1.2" fill="#c08c00" opacity=".55"/><circle cx="43" cy="32" r="1" fill="#c08c00" opacity=".55"/><circle cx="31" cy="42" r="1" fill="#c08c00" opacity=".55"/><circle cx="46" cy="40" r=".9" fill="#c08c00" opacity=".5"/>'),
    plum: svg('<defs><radialGradient id="gpl" cx=".34" cy=".28" r=".9"><stop offset="0" stop-color="#f4dcff"/><stop offset=".22" stop-color="#c77dff"/><stop offset=".52" stop-color="#8a2bd0"/><stop offset=".82" stop-color="#4c0f7a"/><stop offset="1" stop-color="#2a0646"/></radialGradient><linearGradient id="gplf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8ff7a"/><stop offset="1" stop-color="#2f8a14"/></linearGradient></defs><ellipse cx="33" cy="61" rx="20" ry="2.6" fill="#000" opacity=".18"/><path d="M33 14 Q34 6 40 3" stroke="#5a3410" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M36 10 Q47 2 56 9 Q47 18 36 12 Z" fill="url(#gplf)" stroke="#1d4d08" stroke-width="2"/><path d="M32 14 C17 14 9 26 11 40 C13 55 24 61 32 61 C40 61 51 55 53 40 C55 26 47 14 32 14 Z" fill="url(#gpl)" stroke="#22043a" stroke-width="2.6"/><path d="M32 16 Q27 37 32 59" stroke="#2c0648" stroke-width="2.2" fill="none" opacity=".55"/><path d="M17 46 C20 54 26 58 31 58" stroke="#d9a6ff" stroke-width="1.6" fill="none" opacity=".5"/><ellipse cx="22" cy="27" rx="4.6" ry="7.5" transform="rotate(25 22 27)" fill="#fff" opacity=".7"/><ellipse cx="21" cy="25" rx="1.8" ry="3" transform="rotate(25 21 25)" fill="#fff" opacity=".9"/>'),
    melon: svg('<defs><radialGradient id="gme" cx=".34" cy=".28" r=".9"><stop offset="0" stop-color="#f0ffc0"/><stop offset=".3" stop-color="#b6f05a"/><stop offset=".62" stop-color="#6cc41e"/><stop offset="1" stop-color="#2a6408"/></radialGradient><linearGradient id="gfl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a86"/><stop offset=".5" stop-color="#f03a32"/><stop offset="1" stop-color="#a80c14"/></linearGradient></defs><ellipse cx="32" cy="60" rx="24" ry="2.6" fill="#000" opacity=".16"/><circle cx="28" cy="34" r="24.5" fill="url(#gme)" stroke="#173d04" stroke-width="2.6"/><path d="M28 10 Q19 34 28 58 M28 10 Q37 34 28 58 M13 14 Q8 34 13 54 M43 14 Q48 34 43 54" stroke="#1f5a06" stroke-width="2.4" fill="none" opacity=".7"/><path d="M28 10 Q22 34 28 58 M28 10 Q34 34 28 58" stroke="#d8ff9a" stroke-width=".9" fill="none" opacity=".55"/><path d="M35 57 A23 23 0 0 0 61 29 L35 34 Z" fill="#f4f0c8" stroke="#1f7a2a" stroke-width="3.4" stroke-linejoin="round"/><path d="M38 54 A19 19 0 0 0 58 32 L38 36 Z" fill="url(#gfl)"/><ellipse cx="46" cy="43" rx="1.4" ry="2.3" transform="rotate(20 46 43)" fill="#1a0404"/><ellipse cx="50" cy="38" rx="1.4" ry="2.3" transform="rotate(20 50 38)" fill="#1a0404"/><ellipse cx="19" cy="23" rx="5.5" ry="3" transform="rotate(-35 19 23)" fill="#fff" opacity=".75"/>'),
    bell: svg('<defs><linearGradient id="gbe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a4a00"/><stop offset=".18" stop-color="#d99a10"/><stop offset=".36" stop-color="#fff8c8"/><stop offset=".52" stop-color="#ffd84a"/><stop offset=".78" stop-color="#d08e08"/><stop offset="1" stop-color="#6e4200"/></linearGradient><linearGradient id="gbr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe98a"/><stop offset="1" stop-color="#a86c00"/></linearGradient></defs><ellipse cx="32" cy="61" rx="24" ry="2.4" fill="#000" opacity=".18"/><circle cx="32" cy="8" r="4.4" fill="url(#gbr)" stroke="#5a3800" stroke-width="2"/><path d="M32 11 C19 11 15 22 15 34 C15 42 11 46 7 48 L57 48 C53 46 49 42 49 34 C49 22 45 11 32 11 Z" fill="url(#gbe)" stroke="#4e3000" stroke-width="2.6" stroke-linejoin="round"/><path d="M17 40 C24 43 40 43 47 40" stroke="#8a5600" stroke-width="1.4" fill="none" opacity=".6"/><rect x="5" y="47" width="54" height="6.5" rx="3.2" fill="url(#gbr)" stroke="#4e3000" stroke-width="2"/><circle cx="32" cy="57.5" r="4.6" fill="#d99a10" stroke="#4e3000" stroke-width="2"/><circle cx="30.6" cy="56" r="1.4" fill="#fff8d0" opacity=".9"/><path d="M24 17 Q20 28 21.5 40" stroke="#fffef0" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".9"/><path d="M40 16 Q43 22 43.5 28" stroke="#fff6c0" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>'),
    bar: svg('<defs><linearGradient id="gba" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#d8dde6"/><stop offset=".48" stop-color="#8e97a6"/><stop offset=".56" stop-color="#f4f6fa"/><stop offset=".8" stop-color="#aab2c0"/><stop offset="1" stop-color="#5c6472"/></linearGradient><linearGradient id="gbb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4c0"/><stop offset=".5" stop-color="#d8a23a"/><stop offset="1" stop-color="#7a5314"/></linearGradient><linearGradient id="gbt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a58"/><stop offset=".5" stop-color="#d4102a"/><stop offset="1" stop-color="#6e0614"/></linearGradient></defs><rect x="2" y="15" width="60" height="34" rx="7" fill="url(#gbb)" stroke="#3e2606" stroke-width="2"/><rect x="5" y="18" width="54" height="28" rx="5" fill="url(#gba)" stroke="#3a404c" stroke-width="1.2"/><rect x="8" y="20" width="48" height="3" rx="1.5" fill="#fff" opacity=".8"/><text x="33" y="41.5" font-size="20" text-anchor="middle" font-family="Impact, Arial Black, Arial" fill="#3a0008" letter-spacing="1.5" opacity=".55">BAR</text><text x="32" y="40" font-size="20" text-anchor="middle" font-family="Impact, Arial Black, Arial" fill="url(#gbt)" stroke="#4a040c" stroke-width=".9" letter-spacing="1.5">BAR</text><text x="32" y="39.2" font-size="20" text-anchor="middle" font-family="Impact, Arial Black, Arial" fill="none" stroke="#ffb0a4" stroke-width=".5" letter-spacing="1.5" opacity=".6">BAR</text>'),
    seven: svg('<defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb09a"/><stop offset=".3" stop-color="#ff3a24"/><stop offset=".65" stop-color="#d80e08"/><stop offset="1" stop-color="#7a0402"/></linearGradient><linearGradient id="gsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".5" stop-color="#f0b830"/><stop offset="1" stop-color="#8a5600"/></linearGradient></defs><g transform="translate(1.6 2)" opacity=".55"><path d="M14 8 H52 L34 58 H20 L38 19 H14 Z" fill="#3a0000"/></g><path d="M14 8 H52 L34 58 H20 L38 19 H14 Z" fill="url(#gsg)" stroke="#5a3800" stroke-width="4.2" stroke-linejoin="round"/><path d="M14 8 H52 L34 58 H20 L38 19 H14 Z" fill="url(#gs)" stroke="#5a0200" stroke-width="1.8" stroke-linejoin="round"/><path d="M18 11.5 H46" stroke="#ffe0d8" stroke-width="2.2" stroke-linecap="round" opacity=".9"/><path d="M26 52 L35 25" stroke="#ff9a8a" stroke-width="1.8" opacity=".7" stroke-linecap="round"/><path d="M50 4 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 Z" fill="#fffbe0" opacity=".9"/>'),
    frog: svg('<defs><radialGradient id="gf" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="#d8ff9a"/><stop offset=".4" stop-color="#7ed64a"/><stop offset="1" stop-color="#236e18"/></radialGradient><radialGradient id="gfe" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd8c8"/></radialGradient></defs><ellipse cx="32" cy="60" rx="22" ry="2.6" fill="#000" opacity=".16"/><ellipse cx="32" cy="39" rx="23.5" ry="18.5" fill="url(#gf)" stroke="#0f3308" stroke-width="2.8"/><circle cx="19" cy="19" r="10.5" fill="url(#gf)" stroke="#0f3308" stroke-width="2.8"/><circle cx="45" cy="19" r="10.5" fill="url(#gf)" stroke="#0f3308" stroke-width="2.8"/><circle cx="19" cy="19" r="6" fill="url(#gfe)"/><circle cx="45" cy="19" r="6" fill="url(#gfe)"/><circle cx="20" cy="20" r="3" fill="#111"/><circle cx="44" cy="20" r="3" fill="#111"/><circle cx="21" cy="18.6" r="1.1" fill="#fff"/><circle cx="45" cy="18.6" r="1.1" fill="#fff"/><path d="M18 41 Q32 53 46 41" stroke="#0f3308" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M22 46 Q32 51 42 46" stroke="#ff8a8a" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/><circle cx="14" cy="36" r="3.2" fill="#ff7a7a" opacity=".6"/><circle cx="50" cy="36" r="3.2" fill="#ff7a7a" opacity=".6"/><ellipse cx="24" cy="30" rx="6" ry="2.4" transform="rotate(-20 24 30)" fill="#fff" opacity=".35"/><path d="M12 11 L31 15 L29 6 Z" fill="#1b1b1b"/><rect x="10" y="13" width="44" height="4" rx="1" fill="#1b1b1b"/><rect x="10" y="13" width="44" height="1.4" fill="#666"/>'),
    bonus: svg('<defs><radialGradient id="gbo" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#ffd0e6"/><stop offset=".3" stop-color="#ff5aa6"/><stop offset=".7" stop-color="#c4105a"/><stop offset="1" stop-color="#6a0430"/></radialGradient><linearGradient id="gbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".5" stop-color="#f0b830"/><stop offset="1" stop-color="#8a5600"/></linearGradient></defs><circle cx="32" cy="32" r="28" fill="url(#gbg)" stroke="#4a3000" stroke-width="2"/><circle cx="32" cy="32" r="24.5" fill="url(#gbo)" stroke="#4a0420" stroke-width="1.6"/><circle cx="32" cy="32" r="20" fill="none" stroke="#ffd6e8" stroke-width="2" stroke-dasharray="4 3" opacity=".9"/><ellipse cx="24" cy="17" rx="9" ry="3.6" transform="rotate(-28 24 17)" fill="#fff" opacity=".45"/><text x="33" y="30" font-size="12" text-anchor="middle" font-family="Arial Black, Arial" fill="#3a0018" opacity=".6">GRAFT</text><text x="32" y="29" font-size="12" text-anchor="middle" font-family="Arial Black, Arial" fill="#fff" stroke="#5a0628" stroke-width=".6">GRAFT</text><text x="33" y="44" font-size="12" text-anchor="middle" font-family="Arial Black, Arial" fill="#3a2000" opacity=".6">BONUS</text><text x="32" y="43" font-size="12" text-anchor="middle" font-family="Arial Black, Arial" fill="#ffe27a" stroke="#5a0628" stroke-width=".6">BONUS</text>'),
    coin: svg('<defs><radialGradient id="gco" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#ffffe0"/><stop offset=".3" stop-color="#ffe27a"/><stop offset=".62" stop-color="#f0b020"/><stop offset="1" stop-color="#8a5600"/></radialGradient><radialGradient id="gci" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff4b8"/><stop offset=".6" stop-color="#f2b51c"/><stop offset="1" stop-color="#b87800"/></radialGradient></defs><circle cx="32" cy="33" r="27" fill="#5e3d0c"/><circle cx="32" cy="32" r="26.5" fill="url(#gco)" stroke="#4a2e06" stroke-width="2"/><circle cx="32" cy="32" r="20" fill="url(#gci)" stroke="#fff1bf" stroke-width="2.2"/><circle cx="32" cy="32" r="20" fill="none" stroke="#8a5600" stroke-width=".8" opacity=".6"/><path d="M12 24 A22 22 0 0 1 26 11" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".75"/><path d="M33 6 L37 24 L31 33 L38 58" stroke="#7a4a08" stroke-width="2.2" fill="none" opacity=".55"/><text x="24" y="40" font-size="18" text-anchor="middle" font-family="Arial Black, Arial" fill="#5e3d0c">½</text><circle cx="32" cy="32" r="29" fill="none" stroke="#b8ff6a" stroke-width="1.2" opacity=".0"/>')
  };

  // ---------- sound (Web Audio synth) ----------
  var actx = null;
  function ac() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === "suspended") actx.resume().catch(function () {}); return actx; }
  function tone(freq, dur, type, vol, when, slide) {
    if (!settings.sound || settings.volume <= 0) return;
    var a = ac(); if (!a) return;
    var t = a.currentTime + (when || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || "square"; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (vol || 0.2) * settings.volume), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  // ---------- pub fruit machine sound design (synthesised, JS47) ----------
  var noiseBuf = null;
  function noise() {
    var a = ac(); if (!a) return null;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 1, a.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var src = a.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    return src;
  }
  function env(g, t, peak, attack, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * settings.volume), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function audible() { return settings.sound && settings.volume > 0 && ac(); }
  // short filtered noise burst (mechanical click / rattle)
  function burst(dur, freq, q, vol, when, type) {
    if (!audible()) return;
    var a = actx, t = a.currentTime + (when || 0);
    var n = noise(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = type || "bandpass"; f.frequency.setValueAtTime(freq, t); f.Q.value = q || 1;
    env(g, t, vol, 0.003, dur);
    n.connect(f).connect(g).connect(a.destination); n.start(t); n.stop(t + dur + 0.02);
  }
  // stepper motor whirr: soft hum + rapid ticks while any reel spins
  var motor = null;
  function motorStart() {
    if (motor || !audible()) return;
    var a = actx, t = a.currentTime;
    var o = a.createOscillator(), og = a.createGain(), lp = a.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.setValueAtTime(92, t);
    lp.type = "lowpass"; lp.frequency.value = 420;
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.05 * settings.volume), t + 0.08);
    o.connect(lp).connect(og).connect(a.destination); o.start(t);
    var n = noise(), bp = a.createBiquadFilter(), ng = a.createGain();
    bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = 0.8;
    ng.gain.setValueAtTime(Math.max(0.0002, 0.025 * settings.volume), t);
    n.connect(bp).connect(ng).connect(a.destination); n.start(t);
    var ticks = 0;
    var iv = setInterval(function () { ticks++; tone(1500 + (ticks % 3) * 120, 0.012, "square", 0.025); }, 48);
    motor = { o: o, og: og, n: n, ng: ng, iv: iv };
  }
  function motorStop() {
    if (!motor) return;
    var m = motor; motor = null;
    clearInterval(m.iv);
    try {
      var t = actx.currentTime;
      m.og.gain.cancelScheduledValues(t); m.og.gain.setTargetAtTime(0.0001, t, 0.04);
      m.ng.gain.setTargetAtTime(0.0001, t, 0.04);
      m.o.stop(t + 0.2); m.n.stop(t + 0.2);
    } catch (e) {}
  }
  // brass coin dropping into the payout trough
  function dink(when, pitch) {
    if (!audible()) return;
    var a = actx, t = a.currentTime + (when || 0), p = pitch || 1;
    [[2350, 1], [3720, 0.55], [5180, 0.3]].forEach(function (h) {
      var o = a.createOscillator(), g = a.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(h[0] * p, t);
      env(g, t, 0.16 * h[1], 0.002, 0.22 / Math.sqrt(h[1]));
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.3);
    });
    burst(0.03, 5200, 3, 0.08, when, "highpass");
  }
  var SFX = {
    // crisp weighted mechanical "ka-thunk" as a reel locks into place
    clunk: function () {
      tone(150, 0.11, "sine", 0.32, 0, 55);          // low weighted body
      burst(0.035, 1800, 1.2, 0.22, 0);               // "ka" click
      burst(0.07, 520, 1.5, 0.2, 0.028);              // "thunk" body
      tone(310, 0.05, "triangle", 0.1, 0.03, 180);    // slight rattle
    },
    thunk: function () { SFX.clunk(); },
    anticipate: function () {                         // higher ping before reel 3 when reels 1 & 2 match
      tone(1568, 0.22, "sine", 0.12, 0);
      tone(2093, 0.18, "sine", 0.06, 0.02);
    },
    spin: function () { motorStart(); },
    hold: function () { tone(880, 0.08, "square", 0.14); },
    nudge: function () {                              // solenoid nudge clunk
      burst(0.025, 2600, 1.5, 0.2, 0);
      tone(110, 0.14, "sine", 0.34, 0.01, 48);
      burst(0.06, 700, 2, 0.16, 0.035);
      tone(190, 0.04, "square", 0.06, 0.06);
    },
    win: function (amount) {                          // brass coin-trough dink-dink-dink
      var n = amount >= 300 ? 7 : amount >= 100 ? 5 : amount >= 40 ? 4 : 3;
      for (var i = 0; i < n; i++) dink(i * 0.11, 1 + (i % 3) * 0.04);
    },
    coins: function (n) { for (var i = 0; i < (n || 3); i++) dink(i * 0.1, 1); },
    hilo: function (up) { tone(up ? 660 : 440, 0.14, "sine", 0.2, 0, up ? 990 : 300); if (up) dink(0.12, 1.1); },
    lose: function () { tone(300, 0.4, "sawtooth", 0.14, 0, 110); },
    feature: function () { [392, 523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.2, "square", 0.11, i * 0.11); }); },
    forge: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, 0.18, "triangle", 0.18, i * 0.08); }); dink(0.34, 1); },
    frag: function () { dink(0, 1.25); },
    pip: function (i) { tone(980 + (i % 8) * 70, 0.035, "square", 0.09); },
    tock: function () { tone(420, 0.09, "triangle", 0.16); burst(0.03, 1400, 2, 0.08, 0); },
    triad: function (step) {
      var base = 392 * Math.pow(1.122, Math.min(step || 0, 6));
      [1, 1.26, 1.5].forEach(function (m, i) { tone(base * m, 0.16, "triangle", 0.16, i * 0.07); });
    },
    buzz: function () { tone(220, 0.18, "sawtooth", 0.14, 0, 160); tone(170, 0.22, "sawtooth", 0.12, 0.16, 110); tone(120, 0.28, "sawtooth", 0.1, 0.34, 70); },
    hero: function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.16, "square", 0.13, i * 0.07); }); },
    bling: function () {                              // bright high "BLING!" as the gold JACKPOT lens strobes
      tone(2637, 0.07, "sine", 0.16, 0);
      tone(3520, 0.09, "triangle", 0.1, 0.012);
      tone(5274, 0.05, "sine", 0.05, 0.02);
    },
    clackLatch: function () {   // heavy mechanical latch "CLACK" at the bottom of the pull
      var a = audible(); if (!a) return; var t = a.currentTime;
      burst(0.07, 1800, 0.8, 0.55);
      tone(190, 0.09, "square", 0.22, 0, 70);
      tone(1450, 0.05, "triangle", 0.16, 0, 900);
    },
    clackReturn: function () {  // brighter spring-return "clack" as the arm snaps back up
      var a = audible(); if (!a) return; var t = a.currentTime;
      burst(0.05, 3200, 1.2, 0.4);
      tone(2400, 0.07, "triangle", 0.18, 0, 1500);
      tone(320, 0.06, "square", 0.12, 0, 160);
      tone(3100, 0.12, "sine", 0.06, 0.015, 2600);
    },
    selectorStart: function () {                      // rising tension run as the selector wakes up
      [330, 392, 494, 587, 659].forEach(function (f, i) { tone(f, 0.09, "square", 0.07, i * 0.06); });
    },
    slamStop: function () {                           // meaty solenoid slam-stop clunk
      burst(0.03, 3000, 1.2, 0.28, 0);
      tone(95, 0.2, "sine", 0.42, 0.005, 38);
      burst(0.09, 420, 1.4, 0.26, 0.03);
      tone(220, 0.06, "square", 0.08, 0.05, 120);
    },
    smallFanfare: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.14, "triangle", 0.14, i * 0.08); }); },
    bigFanfare: function () {                         // brass chord celebration
      [392, 494, 587].forEach(function (f) { tone(f, 0.3, "sawtooth", 0.07, 0); });
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, "square", 0.11, 0.18 + i * 0.09); });
    },
    jackpotFanfare: function () {                     // bigger brass fanfare for the JACKPOT
      [262, 330, 392].forEach(function (f) { tone(f, 0.35, "sawtooth", 0.08, 0); });
      [523, 659, 784, 1046, 1318, 1568].forEach(function (f, i) { tone(f, 0.24, "square", 0.12, 0.2 + i * 0.1); });
      [1046, 1318, 1568].forEach(function (f) { tone(f, 0.6, "sawtooth", 0.06, 0.85); });
    },
    robbed: function () {                             // pub alarm + wah-wah "robbed" sting
      [880, 660, 880, 660].forEach(function (f, i) { tone(f, 0.12, "square", 0.12, i * 0.12); });
      tone(300, 0.35, "sawtooth", 0.16, 0.5, 200);
      tone(240, 0.4, "sawtooth", 0.15, 0.85, 150);
      tone(180, 0.55, "sawtooth", 0.14, 1.25, 90);
    },
    rescue: function () { [784, 988, 1175, 1568, 1976].forEach(function (f, i) { tone(f, 0.16, "triangle", 0.16, i * 0.07); }); },
    slip: function () { tone(520, 0.28, "triangle", 0.16, 0, 180); tone(400, 0.25, "triangle", 0.1, 0.2, 140); },
    orbWin: function () { [659, 784, 988, 1318].forEach(function (f, i) { tone(f, 0.14, "triangle", 0.16, i * 0.06); }); dink(0.28, 1.15); }
  };

  // ---------- reels ----------
  function setStartWord(btn, word) {
    if (!btn) return;
    var w = btn.querySelector(".startWord");
    if (w) w.textContent = word; else btn.textContent = word;
    btn.classList.toggle("isStop", word === "STOP");
  }
  var strips = [$("strip0"), $("strip1"), $("strip2")];
  var reels = Array.prototype.slice.call(document.querySelectorAll(".reel"));
  function cellH() {
    var c = strips[0] && strips[0].querySelector(".cell");
    if (c) return c.getBoundingClientRect().height || c.offsetHeight;
    return reels[0].clientHeight / (oneSymbol() ? 1 : 3);
  }
  function oneSymbol() {
    return false; // curved drums: centre symbol + peeking neighbours above and below
  }
  function centreShift() {
    // offset (in cells) that puts the middle cell dead centre in the reel window
    var ch = cellH(), rh = reels[0].clientHeight;
    if (!ch) return 0;
    return 1 - (rh - ch) / (2 * ch);
  }
  function cellHtml(stop) {
    var st = "";
    return '<div class="cell" data-sym="' + stop.sym + '"' + st + ">" + ART[stop.sym] + (stop.pip ? '<span class="pip trailNum">' + stop.pip + "</span>" : "") + "</div>";
  }
  // Draw a reel with its centre row = stop idx. Extra cells above/below for scrolling.
  function drawReel(r, idx, extraAbove) {
    var n = extraAbove || 0, html = "";
    for (var k = -1 - n; k <= 1; k++) html += cellHtml(C.stopAt(r, idx + k));
    strips[r].innerHTML = html;
    strips[r].style.transition = "none";
    strips[r].style.transform = "translateY(" + (-(n + centreShift()) * cellH()) + "px)";
  }
  function drawAll() { var s = game.state.stops; for (var r = 0; r < 3; r++) drawReel(r, s[r], 0); }
  function animateReel(r, fromIdx, toIdx, dur, anticipate) {
    return new Promise(function (resolve) {
      var steps = 14 + r * 6; // staggered
      var html = "";
      // build a strip that scrolls upward: start showing fromIdx window, end at toIdx window
      var seq = [];
      for (var k = -1; k <= steps + 1; k++) seq.push(C.stopAt(r, fromIdx - k));
      // ensure the final window matches toIdx
      var endStart = steps; // index in seq of the "above" cell at the end
      seq[endStart] = C.stopAt(r, toIdx - 1); seq[endStart + 1] = C.stopAt(r, toIdx); seq[endStart + 2] = C.stopAt(r, toIdx + 1);
      html = seq.map(cellHtml).join("");
      strips[r].innerHTML = html;
      strips[r].style.transition = "none";
      var shift = centreShift();
      strips[r].style.transform = "translateY(" + (-shift * cellH()) + "px)";
      reels[r].classList.add("spinning");
      void strips[r].offsetHeight;
      strips[r].style.transition = "transform " + dur + "ms cubic-bezier(.2,.7,.3,1.05)";
      strips[r].style.transform = "translateY(" + (-(steps + shift) * cellH()) + "px)";
      if (anticipate) setTimeout(function () { SFX.anticipate(); }, Math.max(0, dur - 260));
      setTimeout(function () { reels[r].classList.remove("spinning"); SFX.clunk(); drawReel(r, toIdx, 0); resolve(); }, dur + 30);
    });
  }

  // ---------- board & trail ----------
  var boardEl = $("board");
  var GRID_POS = [0, 1, 2, 3, 4, 9, 14, 19, 18, 17, 16, 15, 10, 5]; // not used
  (function buildBoard() {
    // 6 columns x 4 rows. Clockwise from top-left: top row (6), right col (2 middle), bottom row right->left (6), left col bottom->top (2 middle) = 16
    var place = [];
    for (var c = 0; c < 6; c++) place.push([0, c]);
    place.push([1, 5]); place.push([2, 5]);
    for (var c2 = 5; c2 >= 0; c2--) place.push([3, c2]);
    place.push([2, 0]); place.push([1, 0]);
    [].forEach(function (sq, i) { // 16-square outer board replaced by the Spring-Pull Prize Wheel
      var d = document.createElement("div");
      d.className = "sq " + sq.kind; d.dataset.pos = i;
      d.style.gridRow = (place[i][0] + 1); d.style.gridColumn = (place[i][1] + 1);
      var amt = sq.kind === "jackpot" ? wallet.loadOwner().jackpot : sq.amount;
      d.innerHTML = "<span>" + sq.label + "</span>" + (amt && sq.kind !== "spins" ? "<b>" + amt + "</b>" : "");
      boardEl.insertBefore(d, boardEl.firstChild);
    });
    var t = $("trailSteps");
    for (var s = 1; s <= (C.TRAIL_MAX || 12); s++) { var el = document.createElement("i"); el.textContent = s; if (s > C.TRAIL_STEPS) el.className = "over"; if (s === 4) el.classList.add("step4"); t.appendChild(el); }
  })();


  // ---------- centre drum: classic 1–12 Hi-Lo spinning reel counter (Hi-Lo gambles and Feature Board steps) ----------
  var drumStrip = $("drumStrip"), drumMode = "hilo", drumValue = null, drumSpinning = false;
  function drumCell(n, mode) {
    if (mode === "dice") {
      var pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] || [];
      var h = '<span class="die">';
      for (var i = 0; i < 9; i++) h += '<i class="' + (pips.indexOf(i) >= 0 ? "on" : "") + '"></i>';
      return '<b class="diceFace">' + h + "</span></b>";
    }
    return "<b>" + n + "</b>";
  }
  function drumSetMode(mode) {
    drumMode = mode;
    $("drum").dataset.mode = mode;
    $("drumLabel").textContent = "1–12";
  }
  function drumShow(n, mode) {
    if (mode) drumSetMode(mode);
    drumValue = n;
    drumStrip.style.transition = "none";
    drumStrip.style.transform = "translateY(0)";
    drumStrip.innerHTML = n == null ? '<b class="idle">?</b>' : drumCell(n, drumMode);
    $("drum").dataset.value = n == null ? "" : String(n);
  }
  // spin the drum visibly through a run of numbers and land on `to`, ticking as it turns
  function drumSpin(to, mode, dur, done) {
    drumSetMode(mode);
    var max = 12;
    var count = 16;
    var seq = [];
    var start = drumValue || 1;
    for (var k = 0; k < count; k++) seq.push(((start - 1 + k) % max) + 1);
    seq.push(to);
    drumStrip.style.transition = "none";
    drumStrip.style.transform = "translateY(0)";
    drumStrip.innerHTML = seq.map(function (n) { return drumCell(n, mode); }).join("");
    var cellH = drumStrip.firstChild.getBoundingClientRect().height || 30;
    drumSpinning = true;
    $("drum").classList.add("spinning");
    void drumStrip.offsetHeight;
    drumStrip.style.transition = "transform " + dur + "ms cubic-bezier(.15,.6,.25,1.08)";
    drumStrip.style.transform = "translateY(" + (-(seq.length - 1) * cellH) + "px)";
    var ticks = Math.min(seq.length - 1, 10), gap = dur / (ticks + 1);
    for (var t = 1; t <= ticks; t++) (function (t) { setTimeout(function () { if (drumSpinning) tone(1250 + (t % 3) * 90, 0.018, "square", 0.05); }, t * gap); })(t);
    setTimeout(function () {
      drumSpinning = false;
      $("drum").classList.remove("spinning");
      $("drum").classList.add("landed");
      setTimeout(function () { $("drum").classList.remove("landed"); }, 700);
      drumShow(to, mode);
      SFX.clunk();
      if (done) done();
    }, dur + 30);
  }
  drumShow(null, "hilo");

  // 6-wedge Coin Wheel: draw coloured pie wedges on a canvas (works on every phone browser)
  var WEDGE_COLOURS = [["#ff9a8a", "#d8262f"], ["#ffe08a", "#e89a12"], ["#b6ff9a", "#2fa83e"], ["#9ad8ff", "#2270cc"], ["#e0b0ff", "#8c3cc8"], ["#ffb8e6", "#d0368c"], ["#fff2b0", "#d8a020"], ["#b0fff0", "#1fa090"]];
  function paintCoinWheel(slots, frags, target) {
    var cv = slots.querySelector("canvas.coinWheel");
    if (!cv) { cv = document.createElement("canvas"); cv.className = "coinWheel"; slots.appendChild(cv); }
    var size = slots.clientWidth || 84, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(size * dpr)) { cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr); }
    var ctx = cv.getContext("2d"); if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    var c = size / 2, rOut = c - 5, rIn = c * 0.31, n = Math.max(1, target), gap = 0.045;
    var forged = $("holder").classList.contains("forged");
    for (var i = 0; i < n; i++) {
      var a0 = -Math.PI / 2 + i * 2 * Math.PI / n + gap, a1 = -Math.PI / 2 + (i + 1) * 2 * Math.PI / n - gap;
      var full = i < frags || forged;
      ctx.beginPath();
      ctx.arc(c, c, rOut, a0, a1);
      ctx.arc(c, c, rIn, a1, a0, true);
      ctx.closePath();
      if (full) {
        var col = forged ? ["#fffbe0", "#f0a800"] : WEDGE_COLOURS[i % WEDGE_COLOURS.length];
        var grd = ctx.createRadialGradient(c, c * 0.8, rIn * 0.4, c, c, rOut);
        grd.addColorStop(0, col[0]); grd.addColorStop(1, col[1]);
        ctx.fillStyle = grd;
        ctx.shadowColor = forged ? "rgba(255,220,90,.95)" : "rgba(255,210,120,.55)"; ctx.shadowBlur = forged ? 12 : 6;
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(78,58,92,.55)";
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.2; ctx.strokeStyle = full ? "rgba(255,240,190,.75)" : "rgba(200,160,80,.35)"; ctx.stroke();
      if (full) { // glossy perspex highlight
        ctx.save(); ctx.clip();
        ctx.beginPath(); ctx.arc(c, c, (rOut + rIn) / 2, a0 + 0.05, a1 - 0.05);
        ctx.lineWidth = (rOut - rIn) * 0.22; ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.stroke();
        ctx.restore();
      }
    }
  }


  // ---------- 7-segment LED digits (original inline SVG) ----------
  var SEG_MAP = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g", " ": "" };
  var SEG_POLY = {
    a: "4,1 20,1 17.5,3.6 6.5,3.6", b: "21,2 21,15 18.4,13 18.4,4.6", c: "21,17 21,30 18.4,27.4 18.4,19",
    d: "4,31 20,31 17.5,28.4 6.5,28.4", e: "3,17 3,30 5.6,27.4 5.6,19", f: "3,2 3,15 5.6,13 5.6,4.6",
    g: "4.4,16 6.4,14.4 17.6,14.4 19.6,16 17.6,17.6 6.4,17.6"
  };
  function segDigit(ch) {
    var on = SEG_MAP[ch] == null ? "" : SEG_MAP[ch];
    var h = '<svg class="sd" viewBox="0 0 24 32" aria-hidden="true">';
    "abcdefg".split("").forEach(function (k) { h += '<polygon points="' + SEG_POLY[k] + '" class="' + (on.indexOf(k) >= 0 ? "on" : "off") + '"/>'; });
    return h + "</svg>";
  }
  function setSeg(el, value) { window.OntGraftSetSeg = setSeg;
    if (!el) return;
    var n = +el.dataset.digits || 4;
    var str = String(value == null ? 0 : value).replace(/[^0-9\-]/g, "");
    // OLL-422: big Owner balances (e.g. 200,000) grow the LED instead of losing the leading digits.
    if (str.length > n) n = Math.min(8, str.length);
    if (str.length > n) str = str.slice(-n);
    if (el.dataset.grown !== String(n)) { el.dataset.grown = String(n); el.style.fontSize = n > (+el.dataset.digits || 4) ? "82%" : ""; }
    while (str.length < n) str = " " + str;
    if (el.dataset.v === str) return;
    el.dataset.v = str;
    el.innerHTML = str.split("").map(segDigit).join("");
    el.setAttribute("aria-label", String(value));
  }

  // ---------- rendering ----------
  var busy = false;
  var leverEl = $("lever");
  function fmt(n) { return Number(n || 0).toLocaleString("en-GB"); }
  function render() {
    var st = game.snapshot();
    $("pillTokens").textContent = fmt(st.tokens);
    $("pillBanked").textContent = st.banked;
    $("message").textContent = String(st.message || "").replace(/pull the spring slider/g, "pull the arm").replace(/pull the slider/g, "pull the arm");
    $("message").hidden = st.phase === "skill" || st.phase === "hilo"; // the panel takes the message slot
    // trail
    Array.prototype.forEach.call($("trailSteps").children, function (el, i) { el.classList.toggle("on", i < st.trail); });
    // fragments (brass holder under the reels)
    var target = st.fragTarget || 6;
    var slots = $("slots");
    if (slots.children.length !== target) { slots.innerHTML = ""; for (var q = 0; q < target; q++) slots.appendChild(document.createElement("span")); slots.style.gridTemplateColumns = "repeat(" + target + ", 1fr)"; }
    Array.prototype.forEach.call(slots.children, function (el, i) { el.classList.toggle("full", i < st.fragments); el.style.setProperty("--w", i); el.style.setProperty("--n", target); });
    slots.style.setProperty("--n", target);
    $("holder").classList.toggle("wheelFull", st.fragments >= target - 1);
    $("holder").dataset.frags = st.fragments;
    paintCoinWheel(slots, st.fragments, target);
    $("holderCount").textContent = st.fragments + " / " + target;
    var more = Math.max(0, target - st.fragments);
    $("holderNote").textContent = "Coin Fragments · " + st.fragments + " / " + target + " — " + more + " more to forge 1 Bonus Coin";
    $("bonusCoins").hidden = !(st.bonusCoins > 0);
    $("bonusCoinsN").textContent = st.bonusCoins;
    // holds
    for (var r = 0; r < 3; r++) {
      var hb = $("hold" + r);
      hb.disabled = busy || st.phase !== "hold";
      hb.classList.toggle("flash", !busy && st.phase === "hold");
      hb.classList.toggle("on", st.held[r]);
      reels[r].classList.toggle("held", st.held[r]);
      reels[r].classList.toggle("nudgeable", !busy && st.phase === "nudge");
    }
    $("cancelBtn").disabled = busy || !(st.phase === "hold" || st.phase === "nudge");
    var winPhase = st.phase === "win" || st.phase === "hilo";
    $("hiBtn").disabled = busy || !winPhase;
    $("loBtn").disabled = busy || !winPhase;
    $("collectBtn").disabled = busy || !winPhase;
    $("hiBtn").classList.toggle("flash", false);
    var spin = $("spinBtn");
    spin.disabled = busy || !(st.phase === "idle" || st.phase === "hold" || st.phase === "feature" || st.phase === "nudge" || st.phase === "skill");
    spin.classList.toggle("slam", st.phase === "skill");
    setStartWord(spin, st.phase === "skill" ? "STOP" : (st.phase === "feature" ? "ROLL" : "START"));
    spin.classList.toggle("ready", !spin.disabled);
    spin.classList.toggle("pulse", !spin.disabled);
    leverEl.classList.toggle("disabled", spin.disabled);
    $("reels").classList.toggle("win", st.phase === "win" || st.phase === "hilo");
    // hi-lo panel
    var hp = $("hiloPanel");
    if (st.phase === "hilo" && st.hilo) {
      hp.hidden = false; $("hiloNum").textContent = st.hilo.number;
      $("hiloLadder").innerHTML = C.HILO_LADDER.map(function (m, i) { return '<i class="' + (i <= st.hilo.step ? "on" : "") + '">×' + m + "</i>"; }).join("");
    } else hp.hidden = true;
    $("skillPanel").hidden = st.phase !== "skill" && !skillCelebrating;
    if (!drumSpinning) {
      if (st.phase === "hilo" && st.hilo) { if (drumMode !== "hilo" || drumValue !== st.hilo.number) drumShow(st.hilo.number, "hilo"); }
      else if (st.phase !== "feature" && st.phase !== "skill" && drumMode === "hilo") drumShow(null, "hilo");
    }
    // feature board
    var f = st.feature, active = st.phase === "feature" || st.phase === "skill";
    boardEl.classList.toggle("lit", active);
    Array.prototype.forEach.call(boardEl.querySelectorAll(".sq"), function (el) {
      var p = +el.dataset.pos;
      el.classList.toggle("here", active && f && p === f.pos);
    });
    if (active && f) $("boardInfo").innerHTML = "Board pot <b>" + fmt(f.bank) + "</b>" + (f.spinsWon ? " · 🎰 +" + f.spinsWon : "") + "<br>Roll " + f.rolls + " of 4";
    else $("boardInfo").innerHTML = "Light the trail to 8<br>or land 3 GRAFT BONUS";
    // mode bar
    var o = wallet.loadOwner();
    var mb = $("modeBtn");
    mb.classList.toggle("on", st.banked > 0 && settings.useBanked);
    mb.disabled = !(st.banked > 0);
    mb.title = "Banked spins: " + st.banked + (st.banked > 0 ? (settings.useBanked ? " · USING (tap to save)" : " · SAVED (tap to use)") : "");
    mb.setAttribute("aria-label", mb.title);
    var lb = $("ledBankVal"), lp = $("ledPot"), ls = $("ledSpins");
    if (lb) setSeg(lb, Math.round(st.tokens || 0));
    var pot = 0;
    if (st.phase === "hilo" && st.hilo) pot = st.hilo.pot || 0;
    else if ((st.phase === "feature" || st.phase === "skill") && st.feature) pot = st.feature.bank || 0;
    else pot = st.pendingWin || 0;
    if (lp) { setSeg(lp, Math.round(pot)); lp.parentNode.classList.toggle("hot", pot > 0); }
    if (ls) setSeg(ls, st.banked || 0);
    var lab = document.querySelector(".spinsCell .ledLab small");
    if (lab) lab.textContent = st.bonusCoins > 0 ? "FREE" : (st.banked > 0 && settings.useBanked ? "USING" : o.spinCost + "/SPIN");
  }

  function handleEvents(events) {
    (events || []).forEach(function (e) {
      if (e.type === "fragment") SFX.frag();
      if (e.type === "coinForged") { SFX.forge(); var h = $("holder"); h.classList.remove("forged"); void h.offsetWidth; h.classList.add("forged"); setTimeout(function () { h.classList.remove("forged"); }, 1600); }
      if (e.type === "feature" ) SFX.feature();
      if (e.type === "win") SFX.win(e.amount);
      if (e.type === "jackpot") SFX.feature();
      if (e.type === "robbed") SFX.robbed();
      if (e.type === "robbedSaved") SFX.rescue();
      if (e.type === "slipBack") SFX.slip();
      if (e.type === "winLose") { if (e.win) SFX.triad(3); else SFX.slip(); }
      if (e.type === "coinDoor") SFX.forge();
    });
  }

  function showBroke() { $("brokeOverlay").hidden = false; }

  // ---------- actions ----------
  function doSpin() {
    if (busy) return;
    var st = game.state;
    if (st.orb) return slamOrb();
    if (st.phase === "skill") return slamSkill();
    if (st.phase === "feature") return doRoll();
    if (st.phase === "nudge") { game.endNudges(); render(); return; }
    if (!(st.phase === "idle" || st.phase === "hold")) return;
    var before = st.stops.slice(), held = st.held.slice();
    var res = game.spin();
    if (!res.ok) { if (res.reason === "broke") showBroke(); return; }
    busy = true; render(); SFX.spin();
    var fast = settings.fastSpin;
    var jobs = [];
    var L = res.line || [];
    var tease = L.length === 3 && L[0] === L[1] && C.SYMBOLS[L[0]] && (C.SYMBOLS[L[0]].pay > 0 || L[0] === "bonus");
    for (var r = 0; r < 3; r++) {
      if (held[r] && before[r] === res.stops[r]) continue;
      var durR = (fast ? 380 : 850) + r * (fast ? 120 : 320);
      if (r === 2 && tease) { durR += fast ? 700 : 1500; tensionTicks(durR); }
      jobs.push(animateReel(r, before[r], res.stops[r], durR, r === 2 && tease));
    }
    Promise.all(jobs).then(function () {
      motorStop();
      busy = false; drawAll(); handleEvents(res.events); render();
      if (game.state.phase === "nudge" && settings.autoNudge) autoNudge();
    });
  }
  var tensionCtx = null;
  function tensionTone(f) {
    try {
      var s = wallet.loadSettings(); if (!s.sound || !(s.volume > 0)) return;
      if (!tensionCtx) tensionCtx = new (window.AudioContext || window.webkitAudioContext)();
      var a = tensionCtx; if (a.state === "suspended") a.resume().catch(function () {});
      var o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
      o.type = "square"; o.frequency.value = f;
      g.gain.setValueAtTime(0.05 * s.volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.05);
    } catch (e) {}
  }
  function tensionTicks(dur) {
    $("reels").classList.add("tension");
    var t0 = performance.now();
    (function tick() {
      var e = (performance.now() - t0) / dur;
      if (e >= 1) { $("reels").classList.remove("tension"); return; }
      tensionTone(320 + 880 * e);
      setTimeout(tick, 60 + 220 * e * e);
    })();
  }
  function autoNudge() {
    var b = game.bestNudge();
    if (b < 0 || busy) return;
    setTimeout(function () { if (game.state.phase === "nudge") doNudge(b, true); }, 650);
  }
  function doNudge(r, auto) {
    if (busy || game.state.phase !== "nudge") return;
    var res = game.nudge(r);
    if (!res.ok) return;
    SFX.nudge(); drawAll(); handleEvents(res.events); render();
    if (auto && game.state.phase === "nudge") autoNudge();
  }
  function doRoll() {
    var f = game.state.feature;
    var from = f.pos;
    var res = game.featureRoll();
    if (!res.ok) return;
    busy = true; render();
    var step = 0, steps = res.steps;
    drumSpin(steps, "feature", (settings.fastSpin ? 90 : 190) * steps + 250);
    var delay = settings.fastSpin ? 90 : 190;
    (function tick() {
      step++;
      var p = (from + step) % C.BOARD.length;
      Array.prototype.forEach.call(boardEl.querySelectorAll(".sq"), function (el) { el.classList.toggle("here", +el.dataset.pos === p); });
      SFX.clunk();
      if (step < steps) setTimeout(tick, delay);
      else {
        busy = false; handleEvents(res.events); render();
        if (game.state.phase === "skill") startSkill();
      }
    })();
  }

  // ---------- Final Intermittent Jackpot Chance / Lotto Selection (physical pub selector) ----------
  var skillTimer = 0, skillIdx = 0, skillRunning = false, skillTiers = [], skillFlash = { idx: 0, dir: 1 };
  var skillCelebrating = false, skillCelebrateTimer = 0, skillBulbTimer = 0, skillBulbStep = 0, skillLastDwell = 0;
  var skillFlashLog = [];
  (function buildLottoBulbs() {
    var b = $("lottoBulbs"); if (!b) return;
    // Jackpot Stage: chasing marquee bulbs all the way around the stage board (JS47)
    var cols = 14, rows = 18, pts = [], c, r;
    for (c = 0; c < cols; c++) pts.push([c / (cols - 1), 0]);
    for (r = 1; r < rows; r++) pts.push([1, r / (rows - 1)]);
    for (c = cols - 2; c >= 0; c--) pts.push([c / (cols - 1), 1]);
    for (r = rows - 2; r >= 1; r--) pts.push([0, r / (rows - 1)]);
    pts.forEach(function (pt, i) {
      var d = document.createElement("i");
      d.style.left = (pt[0] * 100).toFixed(2) + "%"; d.style.top = (pt[1] * 100).toFixed(2) + "%";
      d.style.setProperty("--i", i); b.appendChild(d);
    });
  })();
  function paintLottoBulbs(mode) {
    var bulbs = $("lottoBulbs"); if (!bulbs) return;
    Array.prototype.forEach.call(bulbs.children, function (el, i) {
      var on = mode === "win" ? ((i + skillBulbStep) % 2 === 0) : ((i + skillBulbStep) % 3 === 0);
      el.classList.toggle("on", on);
    });
  }
  function startLottoBulbs(mode) {
    clearInterval(skillBulbTimer);
    skillBulbStep = 0; paintLottoBulbs(mode);
    skillBulbTimer = setInterval(function () { skillBulbStep++; paintLottoBulbs(mode); }, mode === "win" ? 110 : 160);
  }
  var PASS_LENS = { mystery: "FREE 2-DAY PASS · £2.00", boost: "FREE WEEK PASS · £4.99", spins: "+3 FREE SPINS", big: "FREE MONTH PASS · £9.99", mega: "50% OFF FULL PASS · £14.99", jackpot: "FREE FULL PASS · £29.99" };
  // Bonus Token / Acid Wallet padlock hook: wallet counts as saved once the phone has an Acid Wallet profile.
  function acidWalletSaved() {
    try { var p = JSON.parse(localStorage.getItem("aoa_wallet_profile_v1") || "null"); return !!(p && (p.playerName || p.setupSeen)); } catch (e) { return false; }
  }
  function paintPassTeaser() {
    var el = $("stagePassTeaser"); if (!el) return;
    var passOn = wallet.loadOwner().passPrizesEnabled === true;
    // Priced Pass lenses only when the owner switches Pass Prizes ON; otherwise the padlock teaser.
    el.hidden = passOn && acidWalletSaved();
    if (passOn && !acidWalletSaved()) el.hidden = true; // live mode shows the priced lenses themselves
    $("skillPanel").classList.toggle("passOn", passOn);
  }
  function buildLadder() {
    var el = $("prizeLadder");
    el.innerHTML = skillTiers.map(function (t, i) {
      var name = t.name || t.label;
      var sub = t.kind === "spins" ? "+" + (t.spins || 3) + " FREE SPINS" : fmt(t.amount) + " TOKENS";
      if (t.kind === "lottery") sub = fmt(t.amount) + " TKNS 🥇";
      var badge = "";
      if (wallet.loadOwner().passPrizesEnabled === true) {
        var passLab = PASS_LENS[t.kind] || (t.jackpot ? PASS_LENS.jackpot : null);
        if (passLab) {
          var parts = passLab.split(" · ");
          name = parts[0];
          sub = fmt(t.amount) + " TOKENS";
          badge = parts[1] ? '<em class="priceBadge">' + parts[1] + "</em>" : "";
          if (!parts[1]) { name = t.name || t.label; }
        }
      }
      return '<span class="tier lens k-' + (t.kind || "big") + (t.jackpot ? " top" : "") + '" data-tier="' + i + '"><b>' + name + '</b><i>' + sub + "</i>" + badge + "</span>";
    }).join("");
  }
  function tierEls() {
    var lad = $("prizeLadder");
    var w = lad.querySelectorAll(".bwWedge");
    return w.length ? w : lad.children;
  }
  function paintTier() {
    Array.prototype.forEach.call(tierEls(), function (el, i) { el.classList.toggle("lit", i === skillIdx); });
    $("prizeLadder").dataset.lit = String(skillIdx);
  }
  var TIER_TONES = [523, 659, 784, 988, 1175, 2093];
  function skillBleep() {
    var t = skillTiers[skillIdx] || {};
    if (t.jackpot) { SFX.bling(); return; }
    tone(TIER_TONES[skillIdx] || 620, skillIdx >= 3 ? 0.045 : 0.06, "square", skillIdx >= 3 ? 0.1 : 0.08);
    if (skillIdx >= 3) tone((TIER_TONES[skillIdx] || 900) * 2, 0.03, "sine", 0.04, 0.005);
  }
  function selectorBand() { return wallet.tokens(); }
  function startSkill() {
    skillTiers = (game.state.skill && game.state.skill.tiers) || C.SKILL_TIERS.map(function (t) { return { label: t.label, name: t.name, kind: t.kind, spins: t.spins, amount: t.amount == null ? wallet.loadOwner().jackpot : t.amount, windowMs: t.windowMs, jackpot: !!t.jackpot }; });
    if (!skillTiers.length) return;
    clearTimeout(skillCelebrateTimer);
    skillCelebrating = false;
    $("skillPanel").classList.remove("celebrating");
    buildLadder();
    if (window.OntGraftBigWheel) { OntGraftBigWheel.start(); if (game.state.skill && game.state.skill.tiers) skillTiers = game.state.skill.tiers; } // OLL-418 16-window Big Prize Wheel
    var sk = game.state.skill || {};
    var reason = sk.reason || (sk.exchange ? "exchange" : "skill");
    if (window.OntGraftBigWheel) $("lottoTitle").textContent = "PULL THE BIG WHEEL DOWN"; else $("lottoTitle").textContent = reason === "fragments" ? "COIN WHEEL · JACKPOT CHANCE" : reason === "jackpot" ? "JACKPOT CHANCE · LOTTO SELECTION" : reason === "exchange" ? "EXCHANGE · LOTTO SELECTION" : "JACKPOT CHANCE · LOTTO SELECTION";
    var band = C.walletBand ? C.walletBand(wallet.tokens()) : "mid";
    $("lottoHint").textContent = window.OntGraftBigWheel ? "⬇ PULL WHEEL DOWN TO SPIN" : band === "low" ? "Lifeline tiles lit longer · hit SLAM STOP to lock in" : "Watch the chase · hit SLAM STOP to lock in";
    paintPassTeaser();
    stageReset();
    stageFanfare();
    $("lottoFrame").dataset.band = band;
    $("lottoFrame").classList.toggle("boost", !!sk.boost);
    skillFlash = { idx: 0, dir: 1 };
    skillIdx = 0; skillRunning = true;
    skillFlashLog = [];
    paintTier(); skillBleep();
    startLottoBulbs("chase");
    SFX.selectorStart();
    clearTimeout(skillTimer);
    (function step() {
      if (!skillRunning || game.state.phase !== "skill") return;
      // OLL-418: the circular Big Prize Wheel drives the active tier = wedge under the 12 o'clock pointer
      var BW = window.OntGraftBigWheel;
      if (BW && BW.driving()) {
        skillTimer = setTimeout(function () {
          if (!skillRunning || game.state.phase !== "skill") return;
          var wi = BW.indexUnderPointer();
          if (wi !== skillIdx) { skillIdx = wi; skillFlashLog.push({ idx: skillIdx, dwell: 0, t: performance.now(), wheel: true }); if (skillFlashLog.length > 400) skillFlashLog.shift(); paintTier(); skillBleep(); }
          step();
        }, 30);
        return;
      }
      var dwell = C.selectorDwellFor ? C.selectorDwellFor(skillIdx, Math.random, selectorBand()) : (skillTiers[skillIdx].windowMs || 150);
      skillLastDwell = dwell;
      skillTimer = setTimeout(function () {
        if (!skillRunning || game.state.phase !== "skill") return;
        var nx = C.nextSelectorFlash(skillFlash, !!(game.state.skill && game.state.skill.boost), Math.random);
        skillIdx = nx.idx;
        // OLL-416: 7-lens stage with LIFE'S A LOTTERY (index 5) sitting just before the TOP JACKPOT (index 6)
        if (skillTiers.length === 8) {
          // OLL-417: 8-lens stage — LIFE'S A LOTTERY (5), FREE RE-SPIN ×2 (6), TOP JACKPOT (7)
          if (nx.idx === 5) skillIdx = 7;
          else if (skillFlash.lotteryHop) { var hopTo = skillFlash.lotteryHop; skillFlash.lotteryHop = 0; skillIdx = hopTo; }
          else if (nx.idx === 4 && Math.random() < 0.5) { var pick8 = Math.random() < 0.6 ? 5 : 6; skillIdx = pick8; skillFlash.lotteryHop = pick8; skillFlash.idx = 4; skillFlash.dir = 1; }
        }
        else if (skillTiers.length === 7) {
          var top6 = 5; // public top index
          if (nx.idx === top6) skillIdx = 6;
          else if (skillFlash.lotteryHop) { skillFlash.lotteryHop = false; skillIdx = 5; }
          else if (nx.idx === top6 - 1 && Math.random() < 0.45) { skillIdx = 5; skillFlash.lotteryHop = true; skillFlash.idx = top6 - 1; skillFlash.dir = 1; }
        }
        skillFlashLog.push({ idx: skillIdx, dwell: dwell, t: performance.now() });
        if (skillFlashLog.length > 400) skillFlashLog.shift();
        paintTier(); skillBleep();
        step();
      }, dwell);
    })();
  }
  function slamSkill() {
    if (game.state.phase !== "skill" || !skillRunning) return;
    // OLL-418: Big Prize Wheel — a press/pull launches the spin; only the landed window is awarded
    var BW = window.OntGraftBigWheel;
    if (BW && BW.driving && BW.driving()) {
      if (BW.interceptStop()) return;
      var li = BW.landedIndex(); if (li != null) skillIdx = li;
    }
    skillRunning = false; clearTimeout(skillTimer);
    var pick = skillIdx;
    var res = game.skillStop(pick);
    if (!res.ok) return;
    // OLL-420: SPIN AGAIN! panel — +100 paid, drum resets for another pull (feature stays open)
    if (res.again && BW && BW.again) {
      skillRunning = true;
      handleEvents(res.events);
      render();
      $("skillPanel").hidden = false;
      BW.again();
      skillIdx = BW.indexUnderPointer();
      return;
    }
    SFX.slamStop();
    var lit = tierEls()[pick];
    Array.prototype.forEach.call(tierEls(), function (el) { el.classList.remove("lit"); });
    if (lit) { lit.classList.add("lit", "won"); }
    skillCelebrating = true;
    holdTopUntil = Date.now() + 2600;
    $("skillPanel").classList.add("celebrating");
    $("skillPanel").hidden = false;
    startLottoBulbs("win");
    var big = res.top || pick >= 4;
    setTimeout(function () {
      if (res.top) SFX.jackpotFanfare(); else if (big) SFX.bigFanfare(); else SFX.smallFanfare();
      SFX.coins(res.top ? 9 : big ? 6 : res.spins ? 4 : 3);
    }, 180);
    handleEvents(res.events.filter(function (e) { return e.type !== "jackpot"; }));
    render();
    $("skillPanel").hidden = false;
    $("message").hidden = false;
    stageVictory(res, pick);
    if (res.passLocked || res.passAwarded) {
      var oldT = document.getElementById("ewPassToast"); if (oldT) oldT.remove();
      var pt = document.createElement("div"); pt.id = "ewPassToast"; pt.className = "ewPassToast";
      pt.textContent = res.passLocked ? "🔒 Pass Prize — unlock via Acid Wallet / Bonus Spin to claim! (+" + res.amount + " TKNS bonus)" : "🎟️ " + res.passAwarded + " WON! (+" + res.amount + " TKNS)";
      $("skillPanel").appendChild(pt);
      setTimeout(function () { if (pt.parentNode) pt.remove(); }, 5200);
    }
    // Jackpot Stage stays up on the victory reveal until the player taps COLLECT & BACK TO CABINET.
    clearTimeout(skillCelebrateTimer);
  }
  function stageReset() {
    var panel = $("skillPanel");
    panel.classList.remove("revealed");
    var w = $("stageWin"); if (w) { w.hidden = true; w.innerHTML = ""; }
    var cb = $("stageCollectBtn"); if (cb) cb.hidden = true;
    var sb = $("skillStopBtn"); if (sb) sb.hidden = false;
    var cf = $("stageConfetti"); if (cf) cf.innerHTML = "";
    Array.prototype.forEach.call(tierEls(), function (el) { el.classList.remove("won", "dim"); });
  }
  function stageVictory(res, pick) {
    var panel = $("skillPanel");
    panel.classList.add("revealed");
    Array.prototype.forEach.call(tierEls(), function (el, i) { el.classList.toggle("dim", i !== pick); });
    var t = skillTiers[pick] || {};
    var amt = res.spins ? "+" + res.spins + " FREE SPINS" : "+" + fmt(res.amount);
    var w = $("stageWin");
    if (w) {
      var passOn = wallet.loadOwner().passPrizesEnabled === true;
      var passLab = passOn ? PASS_LENS[t.kind] : null;
      // Pint-Pot Gold Ticket reveal (OLL-412): Pass Prizes OFF -> Acid Gold Ticket in a Pint Pot; ON -> Acid Pass Gold Card.
      var show = passOn
        ? { src: "/ont-graft/assets/prize_acid_gold_card.jpg", alt: "Acid Pass Gold Card", cls: "card",
            tag: (t.kind === "jackpot" || t.jackpot) ? "ACID GOLD TICKET · WORTH £29.99" : "ACID PASS GOLD CARD" + (passLab && /£[\d.]+/.test(passLab) ? " · WORTH " + passLab.match(/£[\d.]+/)[0] : ""),
            gag: "HERE'S YOUR ACID PASS GOLD CARD!" }
        : { src: "/ont-graft/assets/prize_pint_gold_ticket.jpg", alt: "Acid Gold Ticket in a Pint Pot", cls: "pint",
            tag: "ACID GOLD TICKET · WORTH £29.99",
            gag: "NO SPEEDBOAT TONIGHT — HERE'S YOUR ACID GOLD TICKET IN A PINT POT!" };
      w.innerHTML = '<div class="prizeShow ' + show.cls + '"><img src="' + show.src + '" alt="' + show.alt + '" decoding="async"><em class="prizeWorth">' + show.tag + '</em></div>' +
        "<b>★ WINNER! " + amt + " ★</b><span class='prizeGag'>" + show.gag + "</span><span>" + (passLab ? passLab : (t.name || t.label || "") + (res.spins ? "" : " · FUN TOKENS")) + "</span>";
      w.hidden = false;
    }
    var sb = $("skillStopBtn"); if (sb) sb.hidden = true;
    var cb = $("stageCollectBtn"); if (cb) { cb.hidden = false; try { cb.focus({ preventScroll: true }); } catch (e) {} }
    $("lottoHint").textContent = game.state.phase === "skill" ? "Another Jackpot Chance is waiting · COLLECT to play it" : "Tap COLLECT & BACK TO CABINET";
    stageConfetti();
    setTimeout(function () { stageVictorySting(!!res.top); stageCoinCascade(res.top ? 14 : 10); }, 160);
  }
  function stageConfetti() {
    var cf = $("stageConfetti"); if (!cf) return;
    cf.innerHTML = "";
    var cols = ["#ffe27a", "#ff5fa8", "#7af0ff", "#ffffff", "#ffb020", "#b8ff6a"];
    for (var i = 0; i < 46; i++) {
      var s = document.createElement("i");
      s.style.left = (Math.random() * 100).toFixed(1) + "%";
      s.style.background = cols[i % cols.length];
      s.style.animationDelay = (Math.random() * 0.5).toFixed(2) + "s";
      s.style.animationDuration = (1.6 + Math.random() * 1.4).toFixed(2) + "s";
      s.style.setProperty("--dx", ((Math.random() - 0.5) * 160).toFixed(0) + "px");
      s.style.setProperty("--rot", (Math.random() * 720 - 360).toFixed(0) + "deg");
      cf.appendChild(s);
    }
  }
  function stageCollect() {
    if (!skillCelebrating) return;
    skillCelebrating = false;
    $("skillPanel").classList.remove("celebrating");
    stageReset();
    clearInterval(skillBulbTimer);
    holdTopUntil = 0;
    render();
    if (game.state.phase === "skill") startSkill(); // Door 2 opened straight after
  }
  // ---- Jackpot Stage WebAudio (all routed through tone/burst, which respect Sound on/off + Volume) ----
  function brass(freq, dur, vol, when) {
    tone(freq, dur, "sawtooth", vol, when);
    tone(freq * 1.005, dur, "square", vol * 0.45, when);
    tone(freq * 2, dur * 0.8, "triangle", vol * 0.25, when);
  }
  function stageFanfare() {
    if (!audible()) return;
    // brassy TV game-show fanfare
    [[392, 0], [523, 0.12], [659, 0.24], [784, 0.36]].forEach(function (n) { brass(n[0], 0.16, 0.09, n[1]); });
    [523, 659, 784, 1046].forEach(function (f) { brass(f, 0.7, 0.07, 0.52); });
    // rising spotlight chord
    [262, 330, 392, 523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.5, "triangle", 0.05, 1.05 + i * 0.07); });
    burst(0.5, 6000, 0.8, 0.05, 1.1, "highpass");
  }
  function stageVictorySting(top) {
    if (!audible()) return;
    var seq = top ? [523, 659, 784, 1046, 784, 1046, 1318, 1568] : [523, 659, 784, 1046, 1318];
    seq.forEach(function (f, i) { brass(f, i === seq.length - 1 ? 0.8 : 0.15, 0.1, i * 0.11); });
    [1318, 1568, 2093].forEach(function (f) { tone(f, 0.9, "sine", 0.05, seq.length * 0.11); });
  }
  function stageCoinCascade(n) {
    if (!audible()) return;
    // heavy coin-trough "gadunck-dunk-dunk"
    tone(110, 0.24, "sine", 0.4, 0, 40);
    burst(0.08, 380, 1.2, 0.25, 0);
    var at = 0.14;
    for (var i = 0; i < (n || 10); i++) {
      dink(at, 0.85 + Math.random() * 0.35);
      if (i % 3 === 0) tone(120, 0.12, "sine", 0.22, at, 60);
      at += 0.065 + Math.random() * 0.05 + (i > n - 3 ? 0.05 : 0);
    }
  }
  $("skillStopBtn").addEventListener("click", slamSkill);
  if ($("stageCollectBtn")) $("stageCollectBtn").addEventListener("click", stageCollect);
  window.addEventListener("keydown", function (e) {
    if (e.key !== " " && e.key !== "Enter" && e.key !== "Spacebar") return;
    var panel = $("skillPanel");
    if (!panel || panel.hidden) return;
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (skillRunning && game.state.phase === "skill") { e.preventDefault(); slamSkill(); }
    else if (skillCelebrating && !$("stageCollectBtn").hidden) { e.preventDefault(); stageCollect(); }
  });

  $("spinBtn").addEventListener("click", function () { if (!$("spinBtn").disabled && window.OntGraftLever) window.OntGraftLever.tug(); doSpin(); });
  for (var r0 = 0; r0 < 3; r0++) (function (r) {
    $("hold" + r).addEventListener("click", function () { var x = game.toggleHold(r); if (x.ok) SFX.hold(); render(); });
    reels[r].addEventListener("click", function () { doNudge(r, false); });
  })(r0);
  $("cancelBtn").addEventListener("click", function () { if (game.state.phase === "nudge") game.endNudges(); else game.cancelHold(); render(); });
  $("collectBtn").addEventListener("click", function () { var x = game.collectWin(); if (x.ok && x.collected > 0) SFX.coins(x.collected >= 300 ? 5 : 3); else if (x.ok) SFX.hold(); render(); });
  function gamble(dir) {
    if (busy || drumSpinning) return;
    if (game.state.phase === "win") {
      // first HI/LO press opens the gamble: the centre drum spins up the starting 1–12 number
      var s = game.startHiLo();
      if (!s.ok) return;
      busy = true; render();
      drumSpin(s.hilo.number, "hilo", settings.fastSpin ? 450 : 800, function () { busy = false; render(); });
      return;
    }
    var res = game.hiLoGuess(dir);
    if (!res.ok) return;
    busy = true;
    drumSetMode("hilo");
    drumSpin(res.next, "hilo", settings.fastSpin ? 500 : 900, function () {
      busy = false;
      if (res.saved) SFX.hero();
      else if (res.correct) SFX.triad(res.step || 1);
      else SFX.buzz();
      render();
    });
  }
  $("hiBtn").addEventListener("click", function () { gamble("hi"); });
  $("loBtn").addEventListener("click", function () { gamble("lo"); });
  $("modeBtn").addEventListener("click", function () { settings.useBanked = !settings.useBanked; wallet.saveSettings(settings); render(); });

  // refill
    $("brokeClose").addEventListener("click", function () { $("brokeOverlay").hidden = true; });

  // return_to
  (function () {
    var q = new URLSearchParams(location.search);
    var rt = q.get("return_to");
    if (rt) $("backHub").href = C.safeReturnTo(rt);
  })();

  // settings
  function applySettings() {
    document.body.classList.toggle("compact", !!settings.compact);
    $("setSound").checked = !!settings.sound;
    $("setVolume").value = Math.round(settings.volume * 100);
    $("setFast").checked = !!settings.fastSpin;
    $("setAutoNudge").checked = !!settings.autoNudge;
    $("setCompact").checked = !!settings.compact;
    drawAll();
  }
  $("settingsBtn").addEventListener("click", function () { applySettings(); $("settingsOverlay").hidden = false; });
  $("settingsClose").addEventListener("click", function () { $("settingsOverlay").hidden = true; });
  [["setSound", "sound"], ["setFast", "fastSpin"], ["setAutoNudge", "autoNudge"], ["setCompact", "compact"]].forEach(function (p) {
    $(p[0]).addEventListener("change", function () { settings[p[1]] = this.checked; wallet.saveSettings(settings); applySettings(); });
  });
  $("setVolume").addEventListener("input", function () { settings.volume = (+this.value) / 100; wallet.saveSettings(settings); });

  // owner
  var ownerFields = { ownSpinCost: "spinCost", ownHold: "holdChance", ownNudge: "nudgeChance", ownTrail: "trailBoost", ownFrag: "fragmentDrop", ownBoost: "bonusSpinBoost" };
  function paintOwner() {
    var o = wallet.loadOwner();
    Object.keys(ownerFields).forEach(function (id) { $(id).value = o[ownerFields[id]]; });
    Array.prototype.forEach.call(document.querySelectorAll(".btn.preset"), function (b) { b.classList.toggle("on", b.dataset.preset === o.preset); });
    Array.prototype.forEach.call(document.querySelectorAll(".fragChoice"), function (b) { b.classList.toggle("on", +b.dataset.frags === o.fragsPerCoin); });
    $("ownPairs").checked = o.twoKindPays !== false;
    Array.prototype.forEach.call(document.querySelectorAll(".feelChoice"), function (b) { b.classList.toggle("on", b.dataset.feel === (o.payoutFeel || "classic")); });
    if ($("ownRepeat")) $("ownRepeat").checked = !!o.repeatChanceEnabled;
  }
  $("ownerBtn").addEventListener("click", function () { $("pinInput").value = ""; $("pinMsg").textContent = ""; $("pinGate").hidden = false; $("ownerPanel").hidden = true; $("ownerOverlay").hidden = false; setTimeout(function () { $("pinInput").focus(); }, 50); });
  function tryPin() {
    if ($("pinInput").value.trim() === C.OWNER_PIN) { $("pinGate").hidden = true; $("ownerPanel").hidden = false; paintOwner(); }
    else $("pinMsg").textContent = "Wrong PIN";
  }
  $("pinOk").addEventListener("click", tryPin);
  $("pinInput").addEventListener("keydown", function (e) { if (e.key === "Enter") tryPin(); });
  $("pinCancel").addEventListener("click", function () { $("ownerOverlay").hidden = true; });
  $("ownerClose").addEventListener("click", function () { $("ownerOverlay").hidden = true; render(); });
  Array.prototype.forEach.call(document.querySelectorAll(".btn.preset"), function (b) {
    b.addEventListener("click", function () { wallet.applyPreset(b.dataset.preset); paintOwner(); $("ownerNote").textContent = "Preset: " + C.PRESETS[b.dataset.preset].label; render(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".fragChoice"), function (b) {
    b.addEventListener("click", function () {
      var o = wallet.loadOwner(); o.fragsPerCoin = +b.dataset.frags; wallet.saveOwner(o);
      game.normaliseFragments(); paintOwner();
      $("ownerNote").textContent = "Fragments per Coin: " + wallet.loadOwner().fragsPerCoin;
      render();
    });
  });
  $("ownPairs").addEventListener("change", function () { var o = wallet.loadOwner(); o.twoKindPays = this.checked; wallet.saveOwner(o); $("ownerNote").textContent = "Small 2-of-a-kind wins " + (this.checked ? "ON" : "OFF"); });
  $("ownerSave").addEventListener("click", function () {
    var o = wallet.loadOwner();
    Object.keys(ownerFields).forEach(function (id) { o[ownerFields[id]] = +$(id).value; });
    wallet.saveOwner(o); paintOwner(); $("ownerNote").textContent = "Dials saved."; render();
  });
  $("testBanked").addEventListener("click", function () { wallet.addBanked(5, "On't Graft · owner test banked spins"); $("ownerNote").textContent = "+5 banked spins added."; render(); });
  $("testFeature").addEventListener("click", function () { var x = game.triggerFeature(); $("ownerNote").textContent = x.ok ? "Feature Board triggered." : "Finish the current feature first."; if (x.ok) SFX.feature(); render(); });
  $("testFrags").addEventListener("click", function () { var fx = game.fillFragments(); $("ownerNote").textContent = "Fragment holder set to " + fx.fragments + "/" + fx.target + "."; render(); });

  // first-time hint: once per phone, 2 seconds
  if (!wallet.hintSeen()) {
    wallet.markHintSeen();
    var h = $("hint"); h.hidden = false;
    setTimeout(function () { h.hidden = true; }, 2000);
  }

  window.addEventListener("resize", function () { drawAll(); });

  // ---------- pull-arm lever with spring ----------
  (function leverInit() {
    var lever = $("lever"), arm = $("leverArm"), knob = lever.querySelector(".leverKnob"), shaft = lever.querySelector(".leverShaft");
    var spring = $("leverSpring"), coil = $("leverCoil");
    var PULL_THRESHOLD = 0.65;
    var p = 0, dragging = false, startY = 0, startP = 0, travel = 100, lastTick = 0, anim = 0, fired = false, tapY = 0, tapT = 0;

    function measure() {
      var h = lever.clientHeight, k = knob.offsetHeight;
      travel = Math.max(30, h - k - 8 - 40); // longer slide-down track (arm runs past the reels)
    }
    function drawCoil(top, bottom) {
      var len = Math.max(4, bottom - top), turns = 7, d = "M10 0";
      for (var i = 0; i < turns; i++) {
        var y0 = (i / turns) * 100, y1 = ((i + 0.5) / turns) * 100, y2 = ((i + 1) / turns) * 100;
        d += " C19 " + y0.toFixed(1) + " 19 " + y1.toFixed(1) + " 10 " + y1.toFixed(1) + " C1 " + y1.toFixed(1) + " 1 " + y2.toFixed(1) + " 10 " + y2.toFixed(1);
      }
      coil.setAttribute("d", d);
      spring.style.top = top + "px";
      spring.style.height = len + "px";
    }
    function paint() {
      measure();
      var knobTop = 4 + p * travel;
      knob.style.top = knobTop + "px";
      shaft.style.height = Math.max(0, knobTop + knob.offsetHeight / 2 - 22) + "px";
      // spring hangs from the knob down to the base: stretches as the arm is pulled (coils spread apart)
      // highlighted coil sits beside the slot and visibly COMPRESSES as the red ball is pulled down
      drawCoil(14, lever.clientHeight - 36 - p * Math.max(0, travel - 10));
      lever.classList.toggle("armed", p >= PULL_THRESHOLD);
      lever.classList.toggle("pulled", p > 0.02);
      lever.setAttribute("aria-valuenow", Math.round(p * 100));
    }
    function tick() {
      var step = Math.floor(p * 10);
      if (step !== lastTick) { lastTick = step; tone(900 + step * 60, 0.025, "square", 0.08); }
    }
    function springBack(clunk) {
      cancelAnimationFrame(anim);
      lever.classList.add("springing");
      var v = 0, last = performance.now();
      (function frame(t) {
        var dt = Math.min(0.032, (t - last) / 1000); last = t;
        // damped spring toward 0
        var a = -220 * p - 14 * v;
        v += a * dt; p += v * dt;
        if (p < 0 && v < 0) { p = -p * 0.35; v = -v * 0.35; } // bounce at the top
        if (Math.abs(p) < 0.004 && Math.abs(v) < 0.05) {
          p = 0; lever.classList.remove("springing"); paint();
          if (clunk) { SFX.clackReturn(); lever.classList.remove("springFlash"); void lever.offsetWidth; lever.classList.add("springFlash"); setTimeout(function () { lever.classList.remove("springFlash"); }, 480); }
          return;
        }
        paint();
        anim = requestAnimationFrame(frame);
      })(last);
    }
    function leverReady() {
      if (busy) return false;
      var ph = game.state.phase;
      return ph === "idle" || ph === "hold" || ph === "feature" || ph === "nudge";
    }
    function fire() {
      if (fired) return;
      fired = true;
      ratchetClunk();
      // one arm drives everything: on the Feature Board the same arm rolls the Top Glass dice + prize drums
      if (game.state.phase === "feature" && !game.state.orb && window.OntGraftWheel && window.OntGraftWheel.ready && window.OntGraftWheel.ready()) {
        window.OntGraftWheel.launch();
        return;
      }
      doSpin();
    }
    function ratchetClunk() {
      SFX.clackLatch(); // first heavy latch "clack" at the bottom of the pull
      var s = wallet.loadSettings(); if (!s.sound || !(s.volume > 0)) return;
      var a = ac(); if (!a) return; var t = a.currentTime;
      for (var i = 0; i < 5; i++) {
        var o = a.createOscillator(), g = a.createGain();
        o.type = "square"; o.frequency.setValueAtTime(1800 - i * 160, t + i * 0.028);
        g.gain.setValueAtTime(0.07 * s.volume, t + i * 0.028); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.028 + 0.02);
        o.connect(g); g.connect(a.destination); o.start(t + i * 0.028); o.stop(t + i * 0.028 + 0.03);
      }
      var o2 = a.createOscillator(), g2 = a.createGain();
      o2.type = "triangle"; o2.frequency.setValueAtTime(160, t + 0.15); o2.frequency.exponentialRampToValueAtTime(60, t + 0.27);
      g2.gain.setValueAtTime(0.35 * s.volume, t + 0.15); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o2.connect(g2); g2.connect(a.destination); o2.start(t + 0.15); o2.stop(t + 0.32);
    }
    lever.addEventListener("pointerdown", function (e) {
      if (!leverReady()) return;
      dragging = true; fired = false; tapY = e.clientY; tapT = performance.now();
      cancelAnimationFrame(anim);
      lever.classList.remove("springing");
      startY = e.clientY; startP = p;
      measure();
      try { lever.setPointerCapture(e.pointerId); } catch (x) {}
      ac();
      e.preventDefault();
    });
    lever.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      p = Math.max(0, Math.min(1, startP + (e.clientY - startY) / travel));
      tick(); paint();
      if (p >= 0.98) { dragging = false; fire(); springBack(true); }
      e.preventDefault();
    });
    function release() {
      if (!dragging) return;
      dragging = false;
      var tap = Math.abs(p) < 0.08 && performance.now() - tapT < 450;
      if (tap) { p = 1; paint(); fire(); springBack(true); return; } // a tap on the arm also pulls it
      if (p >= PULL_THRESHOLD) { fire(); springBack(true); }
      else springBack(false);
    }
    lever.addEventListener("pointerup", release);
    lever.addEventListener("pointercancel", release);
    lever.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && leverReady()) {
        e.preventDefault();
        p = 1; paint(); fired = false; fire();
        setTimeout(function () { springBack(true); }, 180);
      }
    });
    // SPIN/START button also tugs the lever visually
    window.OntGraftLever = {
      tug: function () { if (dragging) return; p = 1; paint(); setTimeout(function () { springBack(true); }, 160); },
      get p() { return p; },
      threshold: PULL_THRESHOLD,
      refresh: paint
    };
    window.addEventListener("resize", paint);
    paint();
  })();

  window.addEventListener("storage", function (e) { if (e.key === C.WALLET_KEY) render(); });

  // ---------- Clean Classic view + top-glass glide ----------
  var VIEW_KEY = "ont_graft_cabinet_view_v1";
  var cabinetView = "classic";
  try { var savedView = localStorage.getItem(VIEW_KEY); if (savedView === "full" || savedView === "classic") cabinetView = savedView; } catch (e) {}
  var glassWhere = "lower";
  var peeking = false;
  var holdTopUntil = 0;
  var dismissedFeature = false;
  var lastFeatureOpen = false;

  function isClassic() { return cabinetView === "classic" && !window.matchMedia("(orientation: landscape) and (max-height: 520px)").matches; }
  function featureOpen() {
    var ph = game.state.phase;
    return ph === "win" || ph === "hilo" || ph === "feature" || ph === "skill" || !!game.state.orb || !!game.state.repeat || skillCelebrating;
  }
  function topbarGap() {
    var tb = document.querySelector(".topbar");
    return (tb ? tb.offsetHeight : 0) + 8;
  }
  function yOf(el, gap) {
    return Math.max(0, el.getBoundingClientRect().top + window.scrollY - gap);
  }
  function glideTo(y, smooth) {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: y, behavior: smooth && !reduce ? "smooth" : "auto" });
  }
  function ensureScrollRoom() {
    var sp = $("classicSpacer");
    if (!sp) return;
    sp.style.height = "0px";
    if (!isClassic()) return;
    var m = $("lowerGlass");
    var want = yOf(m, topbarGap());
    var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (want > max) sp.style.height = Math.ceil(want - max + 2) + "px";
  }
  function scrollLower(smooth) {
    var m = $("lowerGlass");
    if (!m) return;
    glassWhere = "lower";
    ensureScrollRoom();
    glideTo(yOf(m, topbarGap()), smooth);
  }
  function scrollTopGlass(smooth) {
    var t = $("topGlass") || $("board");
    glassWhere = "top";
    glideTo(yOf(t, topbarGap()), smooth);
  }
  function paintViewChrome() {
    document.body.classList.toggle("classic", cabinetView === "classic");
    document.body.classList.toggle("fullboard", cabinetView === "full");
    var vt = $("viewToggle");
    if (vt) vt.textContent = cabinetView === "classic" ? "Full Board" : "Clean Classic";
    Array.prototype.forEach.call(document.querySelectorAll(".viewChoice"), function (b) {
      b.classList.toggle("on", b.dataset.view === cabinetView);
    });
  }
  function setCabinetView(v, smooth) {
    cabinetView = v === "full" ? "full" : "classic";
    try { localStorage.setItem(VIEW_KEY, cabinetView); } catch (e) {}
    paintViewChrome();
    drawAll();
    if (window.OntGraftLever) window.OntGraftLever.refresh();
    peeking = false; dismissedFeature = false;
    if (cabinetView === "full") { glassWhere = "lower"; glideTo(0, false); }
    else if (featureOpen()) scrollTopGlass(!!smooth);
    else scrollLower(false);
    syncClassicSpin();
  }
  function syncClassicSpin() {
    var src = $("spinBtn"), dst = $("classicSpin");
    if (!dst) return;
    var ph = game.state.phase;
    dst.disabled = src.disabled;
    dst.textContent = ph === "skill" ? "STOP" : (ph === "feature" ? "ROLL" : "SPIN");
    var topSpin = $("spinBtn");
    setStartWord(topSpin, ph === "skill" ? "STOP" : (ph === "feature" ? "ROLL" : "START"));
    dst.classList.toggle("ready", src.classList.contains("ready"));
    dst.classList.toggle("pulse", src.classList.contains("pulse"));
    dst.classList.toggle("slam", src.classList.contains("slam"));
  }
  function syncTrailBadge() {
    var st = game.snapshot();
    var b = $("trailBadge");
    if (b) b.textContent = "Trail " + Math.min(st.trail || 0, C.TRAIL_STEPS) + "/" + C.TRAIL_STEPS;
  }
  function syncGlass(smooth) {
    if (!isClassic()) return;
    var open = featureOpen();
    if (open && !lastFeatureOpen) dismissedFeature = false;
    if (!open && lastFeatureOpen && Date.now() > holdTopUntil) { peeking = false; dismissedFeature = false; }
    lastFeatureOpen = open;
    if (open) {
      if (!dismissedFeature && glassWhere !== "top") scrollTopGlass(smooth !== false);
    } else if (!peeking && glassWhere !== "lower") {
      scrollLower(smooth !== false);
    }
    syncClassicSpin();
    syncTrailBadge();
  }

  var _render = render;
  render = function () {
    _render();
    syncClassicSpin();
    syncTrailBadge();
    syncGlass(true);
  };

  $("viewToggle").addEventListener("click", function () { setCabinetView(cabinetView === "classic" ? "full" : "classic", true); });
  Array.prototype.forEach.call(document.querySelectorAll(".viewChoice"), function (b) {
    b.addEventListener("click", function () { setCabinetView(b.dataset.view, true); });
  });
  $("classicSpin").addEventListener("click", function () {
    if ($("classicSpin").disabled) return;
    if (window.OntGraftLever) window.OntGraftLever.tug();
    doSpin();
  });
  $("peekTopBtn").addEventListener("click", function () { peeking = true; dismissedFeature = false; scrollTopGlass(true); });
  $("backReelsBtn").addEventListener("click", function () {
    peeking = false;
    if (featureOpen()) dismissedFeature = true;
    scrollLower(true);
  });


  // ---------- Acid Orb + Hi-Lo Climb Ladder (Top Glass) ----------
  var orbLit = 0, orbTimer = 0, orbRunning = false, orbShownKey = "", repeatFlash = 0;
  var freeTag = document.createElement("span");
  freeTag.className = "freeStep"; freeTag.textContent = "FREE STEP!";
  $("drum").appendChild(freeTag);

  function wedgePos(i, n, radius) {
    var a = (-90 + i * (360 / n)) * Math.PI / 180;
    return { x: Math.cos(a) * radius, y: Math.sin(a) * radius };
  }
  function buildOrb(wedges) {
    var ring = $("orbRing");
    var key = wedges.map(function (w) { return w.id; }).join(",");
    if (ring.dataset.key === key) return;
    ring.dataset.key = key;
    var radius = $("acidOrb").clientWidth * 0.355 || 68;
    ring.innerHTML = wedges.map(function (w, i) {
      var p = wedgePos(i, wedges.length, radius);
      return '<div class="wedge" data-i="' + i + '" style="transform:translate(' + p.x.toFixed(1) + "px," + p.y.toFixed(1) + 'px)">' + w.label + "</div>";
    }).join("");
  }
  function paintOrbLit(i, won) {
    Array.prototype.forEach.call($("orbRing").children, function (el, k) {
      el.classList.toggle("lit", k === i);
      if (won) el.classList.toggle("won", k === i); else el.classList.remove("won");
    });
  }
  function defaultWedges() { return C.ORB_WEDGES; }
  function startOrbAnim() {
    if (orbRunning || !game.state.orb) return;
    orbRunning = true;
    $("acidOrb").classList.add("spinning");
    $("orbStopBtn").hidden = false;
    var hops = 0, delay = settings.fastSpin ? 45 : 70;
    orbLit = 0; paintOrbLit(0);
    (function hop() {
      if (!orbRunning || !game.state.orb) return;
      orbTimer = setTimeout(function () {
        if (!orbRunning || !game.state.orb) return;
        hops++;
        orbLit = (orbLit + 1) % 8;
        paintOrbLit(orbLit);
        SFX.pip(hops);
        // after a fast zip, slow down tick... tick... tock and settle if not stopped
        if (hops > 22) delay = Math.min(520, delay * 1.28);
        if (hops > 30) { finishOrb(null); return; }
        if (hops > 22) SFX.tock();
        hop();
      }, delay);
    })();
  }
  function finishOrb(pick) {
    if (!game.state.orb) { orbRunning = false; return; }
    orbRunning = false; clearTimeout(orbTimer);
    var res = game.orbStop(pick == null ? orbLit : pick);
    $("acidOrb").classList.remove("spinning");
    $("orbStopBtn").hidden = true;
    if (!res.ok) return;
    paintOrbLit(res.index, true);
    $("orbCoreText").innerHTML = res.wedge.label.replace(" ", "<br>");
    SFX.orbWin();
    handleEvents(res.events);
    peeking = true;
    holdTopUntil = Date.now() + 2200;
    render();
    setTimeout(function () { peeking = false; holdTopUntil = 0; render(); }, 2200);
  }
  function slamOrb() {
    if (!game.state.orb) return;
    if (!orbRunning) { finishOrb(orbLit); return; }
    finishOrb(orbLit);
  }
  $("orbStopBtn").addEventListener("click", slamOrb);

  function climbLabels(base) {
    var b = base > 0 ? base : 100;
    return C.HILO_LADDER.map(function (m, i) {
      var amt = Math.round(b * m);
      var name = i === 0 ? "START" : (i === C.EXCHANGE_STEP ? "EXCHANGE" : (i === C.HILO_LADDER.length - 1 ? "TOP / SKILL" : "RUNG " + (i + 1)));
      return { amt: amt, name: name, i: i };
    });
  }
  function paintClimb(st) {
    var h = st.hilo;
    var base = h ? h.base : (st.pendingWin || 100);
    var step = h ? h.step : -1;
    $("climbLadder").innerHTML = climbLabels(base).map(function (r) {
      return '<i class="' + (r.i <= step ? "on " : "") + (r.i === C.EXCHANGE_STEP ? "exchange " : "") + (r.i === C.HILO_LADDER.length - 1 ? "top" : "") + '"><span>' + r.name + "</span><b>" + fmt(r.amt) + "</b></i>";
    }).join("");
    $("lifeLamp").classList.toggle("on", !!st.extraLife);
    var xb = $("exchangeBtn");
    xb.hidden = false;
    xb.disabled = !st.canExchange;
    xb.classList.toggle("lit", !!st.canExchange);
    var rb = $("repeatBox");
    rb.hidden = !st.repeat;
    var zone = st.feature && st.feature.prizeZone > 1 && (st.phase === "feature" || st.phase === "skill" || st.orb);
    $("zoneLamp").hidden = !zone;
    var n = h ? h.number : null;
    $("drum").classList.toggle("free", st.phase === "hilo" && (n === 1 || n === 12));
  }
  $("exchangeBtn").addEventListener("click", function () {
    var x = game.exchangeHiLo();
    if (!x.ok) return;
    SFX.feature(); handleEvents(x.events); render();
    if (game.state.phase === "skill") startSkill();
  });
  function answerRepeat(yes) {
    var x = game.repeatChoice(yes);
    if (!x.ok) return;
    if (x.won) { SFX.feature(); SFX.coins(6); } else if (yes) SFX.buzz(); else SFX.hold();
    render();
  }
  $("repeatYes").addEventListener("click", function () { answerRepeat(true); });
  $("repeatNo").addEventListener("click", function () { answerRepeat(false); });
  setInterval(function () {
    if (!game.state.repeat) return;
    repeatFlash ^= 1;
    $("repeatYes").classList.toggle("flashOn", repeatFlash === 1);
    $("repeatNo").classList.toggle("flashOn", repeatFlash === 0);
  }, 140);

  var _renderOrb = render;
  render = function () {
    _renderOrb();
    if (game.state.phase === "skill" && !skillRunning && !skillCelebrating && !busy) startSkill();
    if (game.state.phase === "skill" && game.state.skill && !skillCelebrating) {
      var rsn = game.state.skill.reason;
      $("lottoTitle").textContent = rsn === "fragments" ? "COIN WHEEL · JACKPOT CHANCE" : rsn === "exchange" ? "EXCHANGE · LOTTO SELECTION" : "JACKPOT CHANCE · LOTTO SELECTION";
    }
    var st = game.snapshot();
    var wedges = st.orb ? st.orb.wedges : defaultWedges();
    buildOrb(wedges);
    if (st.orb) {
      var key = st.orb.source + "|" + wedges.length;
      if (orbShownKey !== key || !orbRunning) { orbShownKey = key; startOrbAnim(); }
      $("orbStopBtn").hidden = false;
    } else {
      orbShownKey = "";
      $("orbStopBtn").hidden = true;
    }
    paintClimb(st);
    var idle = st.phase === "idle" && !st.orb && !st.repeat && !busy;
    $("chase").classList.toggle("attract", idle);
    if (st.orb) {
      $("classicSpin").textContent = "STOP";
      $("classicSpin").disabled = false;
      setStartWord($("spinBtn"), "STOP");
      $("spinBtn").disabled = false;
    }
  };

  Array.prototype.forEach.call(document.querySelectorAll(".feelChoice"), function (b) {
    b.addEventListener("click", function () {
      var o = wallet.loadOwner(); o.payoutFeel = b.dataset.feel; wallet.saveOwner(o);
      paintOwner();
      $("ownerNote").textContent = "Payout Feel: " + C.PAYOUT_FEELS[b.dataset.feel].label;
    });
  });
  $("testOrb").addEventListener("click", function () {
    var x = game.triggerOrb("owner");
    $("ownerNote").textContent = x.ok ? "Acid Orb triggered." : "Finish the current feature first.";
    render();
  });

  paintViewChrome();
  applySettings();
  render();
  if (isClassic()) {
    if (featureOpen()) { lastFeatureOpen = true; scrollTopGlass(false); }
    else scrollLower(false);
  }
  requestAnimationFrame(function () { if (isClassic() && !featureOpen() && !peeking) scrollLower(false); });
  if (game.state.phase === "skill") startSkill(); // resumed mid Skill Stop after a reload
  window.OntGraftUI = { game: game, wallet: wallet, render: render, view: function () { return cabinetView; }, glass: function () { return glassWhere; }, setView: setCabinetView, skill: function () { return { celebrating: skillCelebrating, log: skillFlashLog.slice(), idx: skillIdx, running: skillRunning, tiers: skillTiers }; }, startSkill: startSkill };
  if ($("ownRepeat")) $("ownRepeat").addEventListener("change", function () { var o = wallet.loadOwner(); o.repeatChanceEnabled = !!this.checked; wallet.saveOwner(o); });
})();


/* ===== OLL-407: Top Glass 1–6 Spring-Pull Prize Wheel + Middle Climb Ladder + Lower Glass paytable (JS47) ===== */
(function () {
  "use strict";
  var C = window.OntGraftCore, UI = window.OntGraftUI;
  if (!C || !UI) return;
  var $ = function (id) { return document.getElementById(id); };
  var game = UI.game, wallet = UI.wallet;
  var WHEEL = C.WHEEL, N = WHEEL.length, SEG = 360 / N;
  var rotor = $("wheelRotor"), wheelAngle = 0, wheelBusy = false;

  var COL = {
    step: ["#3f8cff", "#143a8e"], step2: ["#3fd0c8", "#0f6a70"], cashpot: ["#ffd24a", "#c47a08"], fragment: ["#c88cff", "#6a2aa8"],
    spins: ["#6fe07a", "#1d7a2c"], jackpot: ["#fff4b0", "#f0a800"], skanked: ["#ff9a3c", "#a83a06"], robbed: ["#ff4a4a", "#8e0612"],
    winlose: ["#ff6a8a", "#9a0a3a"], slip: ["#ff7a5a", "#8e1e0a"]
  };
  // ---------- wheel face: side-on 3D knurled-metal prize barrel (JS47) ----------
  // Band i sits on the cylinder at rotateX(i*SEG); turning the barrel by -i*SEG brings band i dead centre.
  function bandText(w) {
    var amt = w.kind === "cashpot" ? " <b>+" + w.amount + "</b>" : w.kind === "jackpot" ? "<br><b>" + wallet.loadOwner().jackpot + "</b>" : "";
    if (w.kind === "jackpot") return "JACKPOT<br>CHANCE <b>" + wallet.loadOwner().jackpot + "</b>";
    return w.label + amt;
  }
  function buildWheel() {
    var html = "";
    WHEEL.forEach(function (w, i) {
      var c = COL[w.kind] || COL.step;
      html += '<div class="dband dband-' + w.kind + '" data-i="' + i + '" style="transform:rotateX(' + (i * SEG) + 'deg) translateZ(var(--drumR));background:linear-gradient(180deg,' + shade(c[0], 0.72) + ' 0%,' + c[0] + ' 22%,' + c[0] + ' 48%,' + c[1] + ' 100%)"><span>' + bandText(w) + "</span><i class='rimPeg pegL'></i><i class='rimPeg pegR'></i></div>";
    });
    rotor.innerHTML = html;
    rotor.style.transform = "rotateX(" + wheelAngle + "deg)";
  }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
    return "rgb(" + r + "," + g + "," + b + ")";
  }
  buildWheel();

  // ---------- side Hi-Lo dice barrel ----------
  var diceCyl = $("diceCyl"), diceAngle = 0, diceRange = 0, diceShown = null;
  function dieFace(n) {
    if (n > 6) return '<span class="diceNum">' + n + "</span>";
    var pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n];
    var h = '<span class="die hubDie">';
    for (var i = 0; i < 9; i++) h += '<i class="' + (pips.indexOf(i) >= 0 ? "on" : "") + '"></i>';
    return h + "</span>";
  }
  function buildDice(range) {
    range = range === 12 ? 12 : 6;
    if (range === diceRange) return;
    diceRange = range;
    var html = "", step = 360 / range;
    for (var n = 1; n <= range; n++) {
      html += '<div class="diceBand" data-n="' + n + '" style="transform:rotateX(' + ((n - 1) * step) + 'deg) translateZ(var(--diceR))">' + dieFace(n) + "</div>";
    }
    diceCyl.innerHTML = html;
    diceCyl.style.setProperty("--diceStep", step + "deg");
  }
  function norm(a) { return ((a % 360) + 360) % 360; }
  // roll the dice barrel forward so face n ends dead centre (turns = extra full rolls)
  function diceRollTo(n, turns, dur) {
    buildDice(diceRange || 6);
    var step = 360 / diceRange;
    var target = -((n - 1) * step);
    var curMod = norm(diceAngle);
    var delta = norm(target - curMod);
    diceCyl.style.transition = "none";
    diceAngle = curMod;
    diceCyl.style.transform = "rotateX(" + diceAngle + "deg)";
    void diceCyl.offsetWidth;
    if (dur > 0) {
      diceAngle = diceAngle + delta + 360 * (turns || 0);
      diceCyl.style.transition = "transform " + dur + "ms cubic-bezier(.12,.62,.18,1)";
    } else {
      diceAngle = target;
    }
    diceCyl.style.transform = "rotateX(" + diceAngle + "deg)";
    diceShown = n;
  }
  function hubShow(n, range) {
    range = range === 12 ? 12 : 6;
    $("hubRange").textContent = range === 12 ? "1–12" : "1–6";
    buildDice(range);
    var el = $("hubDice");
    $("wheelHub").classList.toggle("idle", n == null);
    if (n == null) { el.textContent = "?"; el.className = "hubDice"; return; }
    el.textContent = n; el.className = "hubDice";
    if (diceShown !== n) diceRollTo(n, 0, 0);
  }

  // ---------- sounds ----------
  var actx = null;
  function ac() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume().catch(function () {}); } catch (e) {} return actx; }
  function soundOn() { var s = wallet.loadSettings(); return s.sound && s.volume > 0; }
  function blip(freq, dur, type, vol, slide) {
    if (!soundOn()) return; var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type || "square"; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol * wallet.loadSettings().volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function pegClick(speed) { blip(1500 + Math.random() * 500, 0.022, "square", 0.05 + 0.05 * speed); }
  function flapperTick() {
    if (!soundOn()) return; var a = ac(); if (!a) return;
    var V = wallet.loadSettings().volume, t = a.currentTime;
    // crisp mechanical peg-flapper tick: short noise snap + woody knock
    var len = Math.floor(a.sampleRate * 0.03), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var src = a.createBufferSource(), hp = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; hp.type = "highpass"; hp.frequency.value = 1800;
    g.gain.setValueAtTime(0.55 * V, t);
    src.connect(hp); hp.connect(g); g.connect(a.destination); src.start(t);
    var o = a.createOscillator(), og = a.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(1250, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.035);
    og.gain.setValueAtTime(0.28 * V, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(og); og.connect(a.destination); o.start(t); o.stop(t + 0.05);
  }
  function springBoing() { blip(180, 0.28, "triangle", 0.22, 720); setTimeout(function () { blip(2400, 0.03, "square", 0.08); }, 40); }
  function groan() { blip(330, 0.55, "sawtooth", 0.16, 110); setTimeout(function () { blip(247, 0.5, "sawtooth", 0.13, 82); }, 260); }

  // ---------- spring-pull slider ----------
  var pull = $("springPull"), knob = $("pullKnob"), coilPath = $("pullCoilPath"), coilSvg = $("pullCoil");
  var pp = 0, pdrag = false, sy = 0, sp0 = 0, ptravel = 80, panim = 0;
  function drawPullCoil(top, bottom) {
    var len = Math.max(4, bottom - top), turns = 8, d = "M10 0";
    for (var i = 0; i < turns; i++) {
      var y0 = (i / turns) * 100, y1 = ((i + 0.5) / turns) * 100, y2 = ((i + 1) / turns) * 100;
      d += " C19 " + y0.toFixed(1) + " 19 " + y1.toFixed(1) + " 10 " + y1.toFixed(1) + " C1 " + y1.toFixed(1) + " 1 " + y2.toFixed(1) + " 10 " + y2.toFixed(1);
    }
    coilPath.setAttribute("d", d);
    coilSvg.style.top = top + "px"; coilSvg.style.height = len + "px";
  }
  function paintPull() {
    var h = pull.clientHeight || 200;
    ptravel = Math.max(40, h - 34 - 46);
    var kt = 22 + pp * ptravel;
    knob.style.top = kt + "px";
    drawPullCoil(8, kt + 6);
    pull.classList.toggle("pulled", pp > 0.03);
    pull.setAttribute("aria-valuenow", Math.round(Math.max(0, pp) * 100));
  }
  function pullReady() {
    return !wheelBusy && game.state.phase === "feature" && !game.state.orb;
  }
  // elastic bounce-back: damped spring with overshoot past rest, coil stretches & bounces
  function pullSpringBack(done) {
    cancelAnimationFrame(panim);
    pull.classList.add("recoil");
    var v = 0, last = performance.now(), bounced = 0;
    springBoing();
    (function frame(t) {
      var dt = Math.min(0.032, (t - last) / 1000); last = t;
      var a = -260 * pp - 9 * v;
      v += a * dt; pp += v * dt;
      if ((pp < 0 && v < 0) || (pp > 0 && bounced && v > 0)) bounced++;
      if (Math.abs(pp) < 0.004 && Math.abs(v) < 0.05) {
        pp = 0; pull.classList.remove("recoil"); paintPull();
        if (done) done();
        return;
      }
      paintPull();
      panim = requestAnimationFrame(frame);
    })(last);
  }
  function launchWheel() {
    if (!pullReady()) return;
    var res = game.wheelSpin();
    if (!res.ok) return;
    wheelBusy = true;
    paintWheelState();
    var fast = wallet.loadSettings().fastSpin;
    // exact landing: normalise to the current visual angle, then roll forward to -(segment*SEG)
    var target = -(res.segment * SEG);
    var curMod = norm(wheelAngle);
    var delta = norm(target - curMod);
    var turns = fast ? 2 : 3;
    var dur = fast ? 1500 : 2100; // lands cleanly within ~2.2s
    rotor.style.transition = "none";
    wheelAngle = curMod;
    rotor.style.transform = "rotateX(" + wheelAngle + "deg)";
    void rotor.offsetWidth;
    var endAngle = wheelAngle + delta + 360 * turns;
    var startAngle = wheelAngle;
    // Big Wheel deceleration: fast launch, steady roll, agonising slow tick... tick... tick settle
    var bigWheelEase = function (u) {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      // blend of a fast ease-out and a long linear crawl so the tail creeps
      var eo = 1 - Math.pow(1 - u, 3.4);
      return 0.8 * eo + 0.2 * (1 - Math.pow(1 - u, 1.2));
    };
    var spinFrame = function () {
      var u = Math.min(1, (performance.now() - spinT0) / dur);
      wheelAngle = startAngle + (endAngle - startAngle) * bigWheelEase(u);
      rotor.style.transform = "rotateX(" + wheelAngle + "deg)";
      if (u < 1 && wheelBusy) requestAnimationFrame(spinFrame);
    };
    var spinT0 = performance.now();
    requestAnimationFrame(spinFrame);
    $("prizeWheel").classList.add("spinning");
    // dice barrel rolls together with the prize barrel and lands on the rolled die
    $("wheelHub").classList.remove("idle");
    buildDice(res.range || 6);
    if (res.dice != null) diceRollTo(res.dice, fast ? 3 : 5, dur);
    $("wheelHub").classList.add("spinning");
    // peg-flapper TICK-TICK-TICK: one tick each time a band peg passes the flapper, spacing slows with the drum
    var pw = $("prizeWheel");
    var lastPeg = Math.floor(startAngle / SEG);
    (function pegWatch() {
      if (!wheelBusy) return;
      var peg = Math.floor(wheelAngle / SEG);
      if (peg !== lastPeg) {
        lastPeg = peg;
        flapperTick();
        pw.classList.remove("flap"); void pw.offsetWidth; pw.classList.add("flap");
      }
      requestAnimationFrame(pegWatch);
    })();
    setTimeout(function () {
      wheelBusy = false;
      // settle exactly on the winning band (kill any sub-pixel transition remainder)
      wheelAngle = target;
      rotor.style.transition = "none";
      rotor.style.transform = "rotateX(" + wheelAngle + "deg)";
      if (res.dice != null) { diceAngle = -((res.dice - 1) * (360 / diceRange)); diceCyl.style.transition = "none"; diceCyl.style.transform = "rotateX(" + diceAngle + "deg)"; diceShown = res.dice; }
      $("prizeWheel").classList.remove("spinning");
      $("wheelHub").classList.remove("spinning");
      $("wheelWrap").classList.remove("landed"); void $("wheelWrap").offsetWidth; $("wheelWrap").classList.add("landed");
      Array.prototype.forEach.call(rotor.children, function (el) { el.classList.toggle("won", +el.dataset.i === res.segment); });
      hubShow(res.dice, res.range);
      blip(520, 0.12, "triangle", 0.2, 260);
      handleWheelEvents(res.events);
      UI.render();
      if (game.state.phase === "skill" && UI.startSkill) UI.startSkill();
    }, dur + 40);
  }
  function handleWheelEvents(events) {
    (events || []).forEach(function (e) {
      if (e.type === "skanked" || e.type === "robbed") groan();
      if (e.type === "climb") { blip(660 + e.to * 60, 0.12, "triangle", 0.16); flashLadder(e.to); }
      if (e.type === "slipBack") blip(420, 0.3, "triangle", 0.16, 160);
      if (e.type === "ladderTop") blip(1046, 0.4, "square", 0.14, 1568);
      if (e.type === "fragment") blip(1320, 0.08, "triangle", 0.14);
    });
  }
  function releasePull(fire) {
    if (fire) { pp = Math.max(pp, 0.7); pullSpringBack(null); launchWheel(); }
    else pullSpringBack(null);
  }
  pull.addEventListener("pointerdown", function (e) {
    if (!pullReady()) return;
    pdrag = true; cancelAnimationFrame(panim); pull.classList.remove("recoil");
    sy = e.clientY; sp0 = pp; paintPull(); ac();
    try { pull.setPointerCapture(e.pointerId); } catch (x) {}
    hidePullHint();
    e.preventDefault();
  });
  pull.addEventListener("pointermove", function (e) {
    if (!pdrag) return;
    var np = Math.max(0, Math.min(1, sp0 + (e.clientY - sy) / ptravel));
    if (Math.floor(np * 8) !== Math.floor(pp * 8)) pegClick(0.5);
    pp = np; paintPull();
    e.preventDefault();
  });
  function endDrag() {
    if (!pdrag) return;
    pdrag = false;
    if (pp >= 0.45) releasePull(true);
    else if (pp < 0.08) releasePull(true); // a tap also launches
    else releasePull(false);
  }
  pull.addEventListener("pointerup", endDrag);
  pull.addEventListener("pointercancel", function () { if (pdrag) { pdrag = false; releasePull(false); } });
  pull.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && pullReady()) { e.preventDefault(); pp = 1; paintPull(); hidePullHint(); setTimeout(function () { releasePull(true); }, 160); }
  });
  window.addEventListener("resize", paintPull);

  // first-time hint, once per phone
  var HINT = "aoa_ont_graft_pull_hint_seen_v1", hintTimer = 0;
  function hidePullHint() { $("pullHint").hidden = true; clearTimeout(hintTimer); }
  function maybePullHint() {
    if (!pullReady()) return;
    var seen = false; try { seen = localStorage.getItem(HINT) === "1"; } catch (e) {}
    if (seen) return;
    try { localStorage.setItem(HINT, "1"); } catch (e) {}
    $("pullHint").hidden = false;
    hintTimer = setTimeout(hidePullHint, 2000);
  }

  // ---------- continuous clockwise square loop (real pub-cabinet Top Glass) ----------
  // Travel order: START bottom-left, UP the left, across the top through JACKPOT (top-right), down the right, back along the bottom.
  var ARCH = [
    { step: 1,  rung: 0, zone: 1, label: "START",        sub: "",      cls: "start" },
    { step: 2,  rung: 1, zone: 1, label: "100",          sub: "RUNG 1" },
    { step: 3,  rung: 2, zone: 1, label: "200",          sub: "RUNG 2" },
    { step: 4,  rung: 3, zone: 2, label: "EXCHANGE",     sub: "300",   cls: "exchange" },
    { step: 5,  rung: 4, zone: 3, label: "400",          sub: "RUNG 4" },
    { step: 6,  rung: 5, zone: 4, label: "500",          sub: "RUNG 5" },
    { step: 7,  rung: 6, zone: 4, label: "\u2605 JACKPOT", sub: "CHANCE \u00b7 ", cls: "crown" },
    { step: 8,  hazard: "robbed", zone: 4, label: "ROBBED!", sub: "" },
    { step: 9,  bonus: "death", zone: 3, label: "DICE WITH", sub: "DEATH", cls: "death" },
    { step: 10, hazard: "skanked", zone: 2, label: "SKANKED!", sub: "" },
    { step: 11, life: true, zone: 2, label: "\u2665 LIFE", sub: "EXTRA" },
    { step: 12, zoneFlag: true, zone: 1, label: "+ZONE",  sub: "EXTRA" }
  ];
  var LOOP_POS = { 1: [4, 1], 2: [3, 1], 3: [2, 1], 4: [1, 1], 5: [1, 2], 6: [1, 3], 7: [1, 4], 8: [2, 4], 9: [3, 4], 10: [4, 4], 11: [4, 3], 12: [4, 2] };
  var RUNG_STEP = { 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7 };
  function tileHtml(t) {
    var jp = t.rung === 6 ? " " + wallet.loadOwner().jackpot : "";
    var pos = LOOP_POS[t.step];
    return '<div class="atile z' + t.zone + " " + (t.cls || "") + (t.hazard ? " hazard hz-" + t.hazard : "") + '" data-step="' + t.step + '"' +
      (t.rung != null ? ' data-n="' + t.rung + '"' : "") + (t.hazard ? ' data-hz="' + t.hazard + '"' : "") +
      ' style="grid-row:' + pos[0] + ';grid-column:' + pos[1] + '">' +
      '<i class="stepNo">' + t.step + '</i><span class="aLab">' + t.label + '</span>' + ((t.sub || jp) ? '<b class="aSub">' + t.sub + jp.trim() + "</b>" : "") +
      '<i class="youTok">YOU</i><i class="pathArr" aria-hidden="true"></i></div>';
  }
  var arch = document.createElement("div");
  arch.className = "archBoard loopBoard"; arch.id = "archBoard";
  arch.innerHTML =
    '<div class="loopGrid" id="loopGrid">' + ARCH.map(tileHtml).join("") +
      '<div class="loopInner" id="loopInner">' +
        '<div class="innerBay diceBay" id="diceBay"><div class="archMid" id="archMid"></div>' +
          '<div class="pipStrip" id="pipStrip" aria-label="HI-LO 1-6"><span>HI-LO</span><i data-p="1">1</i><i data-p="2">2</i><i data-p="3">3</i><i data-p="4">4</i><i data-p="5">5</i><i data-p="6">6</i></div></div>' +
        '<div class="innerBay vaultBay" id="vaultBay" aria-label="3-Key Gold Vault"><span class="vaultTitle">GOLD VAULT</span>' +
          '<div class="vaultKeys" id="vaultKeys"><i data-k="1"><b>&#128273;</b></i><i data-k="2"><b>&#128273;</b></i><i data-k="3"><b>&#128273;</b></i></div>' +
          '<span class="vaultFoot" id="vaultFoot">3 KEYS \u00b7 JACKPOT</span><span class="pullArmCue" id="pullArmCue">PULL ARM &#9654;</span></div>' +
      '</div>' +
      '<i class="glassSheen" aria-hidden="true"></i>' +
    '</div>' +
    '<div class="archFoot">' +
      '<div class="archFootRow"><span class="archStartNote">START \u25B2</span><div class="zoneStrip" id="zoneStrip" aria-label="Zone booster"><span>ZONE</span><i data-z="1">1</i><i data-z="2">2</i><i data-z="3">3</i><i data-z="4">4</i></div><b class="distRead" id="distRead">6 STEPS TO JACKPOT</b></div>' +
      '<div class="midTrail archTrail" id="midTrail"><span>FEATURE TRAIL</span><div class="midTrailBar" id="midTrailBar"></div><b id="midTrailTxt">0/8</b></div>' +
      '<div class="midInfo" id="midInfo"></div>' +
    '</div>';
  var board = $("board");
  board.insertBefore(arch, board.firstChild);
  var amid = $("archMid");
  amid.appendChild($("wheelWrap"));
  var sp = $("springPull");
  sp.hidden = true; sp.setAttribute("aria-hidden", "true"); sp.tabIndex = -1;
  arch.appendChild(sp); // retired: the single chrome cabinet arm now drives the Top Glass drums
  board.classList.add("arched", "looped");
  // keep legacy ids alive (hidden) so older paint code paths never hit null
  var mid = document.createElement("div");
  mid.id = "midLadder"; mid.hidden = true;
  mid.innerHTML = '<div id="midRungs"></div><span id="midLife"></span>';
  arch.appendChild(mid);
  $("midTrailBar").innerHTML = Array.from({ length: C.TRAIL_STEPS }, function (_, i) { return "<i>" + (i + 1) + "</i>"; }).join("");
  function flashLadder(n) {
    var el = arch.querySelector('.atile[data-n="' + n + '"]');
    if (!el) return;
    el.classList.remove("justLit"); void el.offsetWidth; el.classList.add("justLit");
  }

  function paintWheelState() {
    var st = game.snapshot(), f = st.feature;
    var inRun = st.phase === "feature" && f && !f.done;
    var ready = pullReady();
    pull.classList.toggle("ready", ready);
    pull.classList.toggle("disabled", !ready);
    $("board").classList.toggle("lit", inRun || st.phase === "skill");
    var range = st.hiLoRange || 6;
    if (!wheelBusy) {
      if (f && f.dice != null && (inRun || st.phase === "skill")) hubShow(f.dice, f.range || range);
      else hubShow(null, range);
    }
    // arched track
    var lad = f && (inRun || st.phase === "skill") ? (f.ladder || 0) : 0; // idle: token waits on START
    var hereStep = RUNG_STEP[lad] || 1;
    var last = f && f.log && f.log.length ? f.log[f.log.length - 1] : null;
    var lastKind = (inRun || st.phase === "skill") && last ? last.kind : null;
    Array.prototype.forEach.call(arch.querySelectorAll(".atile[data-step]"), function (el) {
      var step = +el.dataset.step;
      var n = el.dataset.n != null ? +el.dataset.n : null;
      var on = n != null ? n <= lad : step < hereStep;
      if (el.dataset.hz) on = lastKind === el.dataset.hz;
      if (el.dataset.step === "12") on = !!(f && f.prizeZone > 1 && (inRun || st.phase === "skill"));
      if (step === 11) on = !!st.extraLife;
      if (step === 9 || step === 8 || step === 10) on = el.dataset.hz ? on : false;
      el.classList.toggle("on", on);
      el.classList.toggle("here", step === hereStep);
    });
    var crownEl = arch.querySelector(".atile.crown"); if (crownEl) crownEl.classList.toggle("won", lad >= 6 || st.phase === "skill");
    var zone = lad >= 5 ? 4 : lad === 4 ? 3 : lad === 3 ? 2 : 1;
    Array.prototype.forEach.call($("zoneStrip").children, function (el) { if (el.dataset.z) el.classList.toggle("on", +el.dataset.z <= zone); });
    arch.dataset.zone = zone;
    var left = 6 - lad;
    $("distRead").textContent = lad >= 6 || st.phase === "skill" ? "\u2605 JACKPOT CHANCE! \u2605" : left + (left === 1 ? " STEP" : " STEPS") + " TO JACKPOT";
    Array.prototype.forEach.call($("midTrailBar").children, function (el, i) { el.classList.toggle("on", i < st.trail); });
    $("midTrailTxt").textContent = Math.min(st.trail, C.TRAIL_STEPS) + "/" + C.TRAIL_STEPS;
    var info = $("midInfo");
    var msg = $("message") ? $("message").textContent : "";
    if (inRun) info.innerHTML = "<span class=\"archMsg\"></span>Wheel pot <b>" + st.feature.bank + "</b> \u00b7 pull " + st.feature.rolls + " of " + C.WHEEL_MAX_SPINS + (st.feature.gambleOpen ? " \u00b7 HI / LO gamble open" : "") + (st.extraLife ? " \u00b7 \u2665 EXTRA LIFE" : "");
    else if (st.phase === "skill") info.innerHTML = "\u2605 JACKPOT CHANCE \u00b7 LOTTO SELECTION \u2605";
    else info.innerHTML = "Climb from START \u25B2 up the arch to the JACKPOT \u00b7 light the trail to 8 or land 3 GRAFT BONUS";
    if (inRun && msg) { var m = document.createElement("span"); m.className = "archMsg"; m.textContent = msg; info.insertBefore(m, info.firstChild); }
    if (ready) maybePullHint();
    // HI / LO during a feature run
    if (inRun && !wheelBusy) {
      var open = !!st.feature.gambleOpen && !st.orb;
      ["hiBtn", "loBtn"].forEach(function (id) { var b = $(id); b.disabled = !open; b.classList.toggle("flash", open); });
    }
  }
  var _r = UI.render;
  // UI.render is the internal render; wrap by patching after the fact via Mutation? Simpler: hook into render calls by overriding requestAnimationFrame? 
  // Instead observe state changes by wrapping public entry points is fragile. Use a light interval + event hooks.
  ["spinBtn", "classicSpin", "collectBtn", "hiBtn", "loBtn", "skillStopBtn", "exchangeBtn", "lever"].forEach(function (id) {
    var el = $(id); if (el) el.addEventListener("click", function () { setTimeout(paintWheelState, 30); setTimeout(paintWheelState, 2600); });
  });
  setInterval(paintWheelState, 250);

  function featureGamble(dir) {
    if (wheelBusy || game.state.phase !== "feature") return false;
    var res = game.featureHiLo(dir);
    if (!res.ok) return true;
    hubShow(res.next, game.state.feature.range);
    handleWheelEvents(res.events);
    UI.render(); paintWheelState();
    if (game.state.phase === "skill" && UI.startSkill) UI.startSkill();
    return true;
  }
  $("hiBtn").addEventListener("click", function (e) { if (game.state.phase === "feature") { e.stopImmediatePropagation(); featureGamble("hi"); } }, true);
  $("loBtn").addEventListener("click", function (e) { if (game.state.phase === "feature") { e.stopImmediatePropagation(); featureGamble("lo"); } }, true);

  // START / ROLL during feature launches the wheel with the spring recoil
  function startDuringFeature(e) {
    if (game.state.phase !== "feature" || game.state.orb) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (!pullReady()) return;
    pp = 1; paintPull(); hidePullHint();
    setTimeout(function () { releasePull(true); }, 150);
  }
  $("spinBtn").addEventListener("click", startDuringFeature, true);
  if ($("classicSpin")) $("classicSpin").addEventListener("click", startDuringFeature, true);

  // owner range switch
  Array.prototype.forEach.call(document.querySelectorAll(".rangeChoice"), function (b) {
    b.addEventListener("click", function () {
      var o = wallet.loadOwner(); o.hiLoRange = +b.dataset.range === 12 ? 12 : 6; wallet.saveOwner(o);
      paintRange(); UI.render(); paintWheelState();
    });
  });
  function paintRange() {
    var r = wallet.loadOwner().hiLoRange === 12 ? 12 : 6;
    Array.prototype.forEach.call(document.querySelectorAll(".rangeChoice"), function (b) { b.classList.toggle("on", +b.dataset.range === r); });
  }
  $("ownerBtn").addEventListener("click", function () { setTimeout(paintRange, 50); });
  $("pinOk").addEventListener("click", function () { setTimeout(paintRange, 50); });

  // ---------- lower cabinet lever: spring recoil as reels launch + jolt as each reel drops ----------
  var lever = $("lever"), lspring = $("leverSpring");
  function leverJolt(strength) {
    if (!lever) return;
    lever.classList.remove("jolt"); void lever.offsetWidth;
    lever.classList.add("jolt");
    lever.style.setProperty("--jolt", strength || 1);
    springBoing();
    setTimeout(function () { lever.classList.remove("jolt"); }, 520);
  }
  window.OntGraftSpringJolt = leverJolt;
  var reelsObs = Array.prototype.slice.call(document.querySelectorAll(".reel"));
  reelsObs.forEach(function (reel) {
    var was = reel.classList.contains("spinning");
    new MutationObserver(function () {
      var now = reel.classList.contains("spinning");
      if (was && !now) leverJolt(1);
      was = now;
    }).observe(reel, { attributes: true, attributeFilter: ["class"] });
  });

  // ---------- paytable ----------
  var order = ["cherry", "lemon", "plum", "melon", "bell", "frog", "bar", "seven"];
  function paintPaytable() {
    var o = wallet.loadOwner();
    var scale = (C.PRESETS[o.preset] ? C.PRESETS[o.preset].payScale : 1) * (C.PAYOUT_FEELS[o.payoutFeel] ? C.PAYOUT_FEELS[o.payoutFeel].scale : 1);
    var html = order.map(function (id) {
      return '<span class="ptRow" data-sym="' + id + '"><i class="ptIcon"></i><em>×3</em><b>' + Math.round(C.SYMBOLS[id].pay * scale) + "</b></span>";
    }).join("");
    html += '<span class="ptRow ptJack"><i class="ptIcon" data-sym="seven"></i><em>JACKPOT</em><b>' + o.jackpot + "</b></span>";
    $("ptRows").innerHTML = html;
  }
  // use the reel art: clone symbol svg from a hidden cache built from ART is not exposed; draw from reel cells by symbol class
  function fillIcons() {

    Array.prototype.forEach.call(document.querySelectorAll("#ptRows .ptRow"), function (row) {
      var id = row.dataset.sym || "seven";
      var ic = row.querySelector(".ptIcon");
      if (window.OntGraftArt && window.OntGraftArt[id] && !ic.firstChild) ic.innerHTML = window.OntGraftArt[id];
    });
  }
  paintPaytable();
  fillIcons();
  setTimeout(fillIcons, 500);
  window.OntGraftWheel = { ready: pullReady, launch: launchWheel, state: function () { return { busy: wheelBusy, angle: wheelAngle, diceAngle: diceAngle, diceShown: diceShown, pull: pp }; }, paint: paintWheelState };
  paintPull();
  paintWheelState();
})();

/* ===== Win celebration: bells & whistles strobe, BANK count-up, GADUNCK coin-trough payout (JS47) ===== */
(function () {
  "use strict";
  var UI = window.OntGraftUI; if (!UI) return;
  var $ = function (id) { return document.getElementById(id); };
  var wallet = UI.wallet, game = UI.game;
  var actx = null;
  function ac() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume().catch(function () {}); } catch (e) {} return actx; }
  function vol() { var s = wallet.loadSettings(); return s.sound && s.volume > 0 ? s.volume : 0; }
  function tone(f, dur, type, v, when, slide) {
    var V = vol(); if (!V) return; var a = ac(); if (!a) return; var t = a.currentTime + (when || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || "square"; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * V, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function metal(when, v, pitch) {
    var V = vol(); if (!V) return; var a = ac(); if (!a) return; var t = a.currentTime + when;
    // heavy coin clunk: low body thud + inharmonic metallic partials
    var o = a.createOscillator(), g = a.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(150 * pitch, t); o.frequency.exponentialRampToValueAtTime(70 * pitch, t + 0.09);
    g.gain.setValueAtTime(0.55 * v * V, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.15);
    [1, 2.76, 5.4, 8.9].forEach(function (m, i) {
      var p = a.createOscillator(), pg = a.createGain();
      p.type = i === 0 ? "sine" : "square"; p.frequency.setValueAtTime(1150 * pitch * m * 0.62, t);
      pg.gain.setValueAtTime((i === 0 ? 0.22 : 0.05) * v * V, t); pg.gain.exponentialRampToValueAtTime(0.0001, t + (i === 0 ? 0.32 : 0.16));
      p.connect(pg); pg.connect(a.destination); p.start(t); p.stop(t + 0.35);
    });
  }
  function gadunck(amount) {
    if (!vol()) return;
    var a = ac(); if (!a) return; var t = a.currentTime;
    // solenoid hopper release thud
    var o = a.createOscillator(), g = a.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    g.gain.setValueAtTime(0.9 * vol(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.32);
    tone(90, 0.08, "square", 0.25, 0.0, 45);
    var n = amount >= 1000 ? 12 : amount >= 500 ? 10 : amount >= 300 ? 8 : amount >= 100 ? 5 : 4;
    var at = 0.16;
    for (var i = 0; i < n; i++) {
      metal(at, 0.8 - i * 0.02, 0.9 + Math.random() * 0.3);
      at += 0.07 + Math.random() * 0.06 + (i > n - 3 ? 0.05 : 0);
    }
    tone(3200, 0.25, "sine", 0.08, at, 2600); // final bright clink
  }
  function fanfare(big) {
    var notes = big ? [523, 659, 784, 1046, 784, 1046, 1318, 1568] : [659, 784, 988, 1318];
    notes.forEach(function (f, i) { tone(f, 0.16, "square", 0.09, i * 0.09); tone(f * 2, 0.12, "triangle", 0.04, i * 0.09); });
    if (big) { tone(880, 0.5, "sawtooth", 0.05, 0.1, 1760); }
    // bell
    tone(2093, 0.6, "sine", 0.1, 0.02); tone(2637, 0.5, "sine", 0.06, 0.18);
  }
  function strobe(ms) {
    document.body.classList.add("winStrobe");
    setTimeout(function () { document.body.classList.remove("winStrobe"); }, ms);
  }
  function dropCoins(amount) {
    var tr = $("coinTrough"); if (!tr) return;
    var n = amount >= 500 ? 12 : amount >= 300 ? 9 : amount >= 100 ? 6 : 4;
    for (var i = 0; i < n; i++) (function (i) {
      setTimeout(function () {
        var c = document.createElement("i"); c.className = "tc";
        c.style.left = (4 + Math.random() * 90) + "%";
        tr.appendChild(c);
        setTimeout(function () { c.remove(); }, 6000);
        while (tr.children.length > 16) tr.firstChild.remove();
      }, 160 + i * 85);
    })(i);
  }
  function bankCount(from, to) {
    var el = $("ledBankVal"); if (!el || to <= from) return;
    var steps = 14, k = 0;
    var iv = setInterval(function () {
      k++;
      var v = Math.round(from + (to - from) * k / steps);
      // reuse existing segment renderer by writing text fallback if unavailable
      if (window.OntGraftSetSeg) window.OntGraftSetSeg(el, v);
      tone(1800, 0.02, "square", 0.04);
      if (k >= steps) { clearInterval(iv); UI.render(); }
    }, 55);
  }
  function celebrate(amount, big) {
    if (!(amount > 0)) return;
    var after = wallet.tokens();
    fanfare(big || amount >= 300);
    strobe(big || amount >= 300 ? 2600 : 1600);
    gadunck(amount);
    dropCoins(amount);
    bankCount(Math.max(0, after - amount), after);
  }
  window.OntGraftCelebrate = celebrate;

  $("collectBtn").addEventListener("click", function () {
    var before = wallet.tokens();
    setTimeout(function () { var d = wallet.tokens() - before; if (d > 0) celebrate(d, false); }, 0);
  }, true);
  function selectorWin() {
    var before = wallet.tokens();
    setTimeout(function () { var d = wallet.tokens() - before; if (d > 0) celebrate(d, d >= 300); }, 30);
  }
  $("skillStopBtn").addEventListener("click", selectorWin, true);
  $("spinBtn").addEventListener("click", function () { if (game.state.phase === "skill") selectorWin(); }, true);

  // reel win: strobe + fanfare when a win lands (payout sound comes on COLLECT)
  var lastPhase = game.state.phase;
  setInterval(function () {
    var ph = game.state.phase;
    if (ph === "win" && lastPhase !== "win") { fanfare(game.state.pendingWin >= 300); strobe(1400); }
    lastPhase = ph;
    var deck = $("orbDeck"); if (deck) deck.classList.toggle("orbActive", !!game.state.orb);
  }, 120);
})();

/* ===== Owner PIN: Pass Prizes toggle (OFF by default) + lens value refresh (JS47) ===== */
(function () {
  var UI = window.OntGraftUI; if (!UI) return;
  var cb = document.getElementById("ownPassPrizes"); if (!cb) return;
  function paint() {
    var on = UI.wallet.loadOwner().passPrizesEnabled === true;
    cb.checked = on;
    document.getElementById("passPrizesLab").textContent = on ? "Pass Prizes: ON (Show Pass Values)" : "Pass Prizes: OFF (Fun Tokens Only)";
  }
  cb.addEventListener("change", function () {
    var o = UI.wallet.loadOwner(); o.passPrizesEnabled = !!cb.checked; UI.wallet.saveOwner(o); paint();
    document.getElementById("ownerNote").textContent = cb.checked ? "Pass Prizes ON — selector lenses show pass values." : "Pass Prizes OFF — fun tokens only.";
  });
  document.getElementById("ownerBtn").addEventListener("click", function () { setTimeout(paint, 50); });
  document.getElementById("pinOk").addEventListener("click", function () { setTimeout(paint, 80); });
  paint();
})();

/* ===== SKINT! PLAY TO EARN nudge (JS47) — shows when Acid Wallet < spin cost and banked spins = 0 ===== */
(function () {
  var UI = window.OntGraftUI; if (!UI) return;
  var wallet = UI.wallet, game = UI.game;
  var ov = document.getElementById("brokeOverlay");
  var dismissed = false, wasSkint = false;
  function skint() {
    var cost = wallet.loadOwner().spinCost;
    var st = game.state;
    return cost > 0 && wallet.tokens() < cost && !(wallet.banked() > 0) && !(st.bonusCoins > 0);
  }
  function resting() { var ph = game.state.phase; return (ph === "idle" || ph === "hold" || ph === "nudge") && !game.state.orb; }
  function check() {
    var s = skint();
    if (!s) { dismissed = false; wasSkint = false; if (!ov.hidden && ov.dataset.auto === "1") { ov.hidden = true; } return; }
    if (!wasSkint) { wasSkint = true; dismissed = false; }
    var c = document.getElementById("skintCost"); if (c) c.textContent = wallet.loadOwner().spinCost;
    if (!dismissed && resting() && ov.hidden && document.getElementById("ownerOverlay").hidden) { ov.dataset.auto = "1"; ov.hidden = false; }
  }
  document.getElementById("brokeClose").addEventListener("click", function () { dismissed = true; });
  setInterval(check, 400);
  check();
  var top = document.getElementById("testTopUp");
  if (top) top.addEventListener("click", function () {
    if (document.getElementById("ownerPanel").hidden) return;
    wallet.addTokens(1000, "On't Graft · owner test top-up");
    document.getElementById("ownerNote").textContent = "+1,000 test fun tokens added. Acid Wallet: " + wallet.tokens() + ".";
    UI.render(); check();
  });
  window.OntGraftSkint = { check: check, isSkint: skint };
})();

// ===== OLL-411: feature-focused adaptive tension, lub-DUB heartbeat, studio crowd roar + Star Prize podium (25 Dec 2026, JS47) =====
(function () {
  var UI = window.OntGraftUI; if (!UI) return;
  var TKEY = "ont_graft_tension_audio_v1"; // separate key so core settings saves never clobber it
  function tensionOn() { try { return localStorage.getItem(TKEY) !== "0"; } catch (e) { return true; } }
  var cb = document.getElementById("setTension");
  if (cb) { cb.checked = tensionOn(); cb.addEventListener("change", function () { try { localStorage.setItem(TKEY, cb.checked ? "1" : "0"); } catch (e) {} if (!cb.checked) hush(0.2); }); }
  var ctx = null, master = null;
  function audio() {
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination); }
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
    } catch (e) {}
    return ctx;
  }
  function level() { var s = UI.wallet.loadSettings(); return (s.sound && s.volume > 0 && tensionOn()) ? s.volume : 0; }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { window.addEventListener(ev, function () { audio(); }, { passive: true, capture: true }); });

  // ---- shared noise buffers (white + brown) ----
  var white = null, brown = null;
  function bufs() {
    var a = ctx, n = a.sampleRate * 3, i, last = 0;
    white = a.createBuffer(1, n, a.sampleRate); var w = white.getChannelData(0);
    brown = a.createBuffer(1, n, a.sampleRate); var b = brown.getChannelData(0);
    for (i = 0; i < n; i++) { w[i] = Math.random() * 2 - 1; last = (last + 0.02 * w[i]) / 1.02; b[i] = last * 3.5; }
  }
  function noiseSrc(buf) { var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; return s; }

  // ---- 1. Top Glass tension bed: pulsing bass + rising synth arp, pitch & tempo climb with the ladder ----
  var bed = null, bedTimer = 0, bedStep = 0, heat = 0;
  function startBed() {
    if (bed || !audio()) return;
    var a = ctx, t = a.currentTime;
    var g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.connect(master);
    var lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520; lp.Q.value = 4; lp.connect(g);
    var o1 = a.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 55;
    var o2 = a.createOscillator(); o2.type = "square"; o2.frequency.value = 55.6;
    o1.connect(lp); o2.connect(lp); o1.start(t); o2.start(t);
    var lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 2; lg.gain.value = 0.5;
    var pulse = a.createGain(); pulse.gain.value = 0.5;
    lfo.connect(lg); lg.connect(pulse.gain);
    // re-route: filter -> pulse -> g
    lp.disconnect(); lp.connect(pulse); pulse.connect(g);
    bed = { g: g, o1: o1, o2: o2, lfo: lfo, lp: lp };
    g.gain.setTargetAtTime(0.075 * level(), t, 0.6);
    bedStep = 0;
    scheduleArp();
  }
  function scheduleArp() {
    clearTimeout(bedTimer);
    if (!bed) return;
    var a = ctx, t = a.currentTime + 0.02;
    var scale = [0, 3, 5, 7, 10, 12, 15, 12];
    var root = 220 * Math.pow(2, heat * 7 / 12);
    var f = root * Math.pow(2, scale[bedStep % scale.length] / 12);
    bedStep++;
    var o = a.createOscillator(), gg = a.createGain();
    o.type = "triangle"; o.frequency.value = f;
    var v = Math.max(0.0002, (0.05 + 0.03 * heat) * level());
    gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(v, t + 0.015); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(gg); gg.connect(master); o.start(t); o.stop(t + 0.2);
    var bpm = 92 + heat * 58;
    bedTimer = setTimeout(scheduleArp, 60000 / bpm / 2);
  }
  function setHeat(h) {
    heat = Math.max(0, Math.min(1, h));
    if (!bed) return;
    var t = ctx.currentTime, base = 55 * Math.pow(2, heat * 5 / 12);
    bed.o1.frequency.setTargetAtTime(base, t, 0.3); bed.o2.frequency.setTargetAtTime(base * 1.01, t, 0.3);
    bed.lfo.frequency.setTargetAtTime(1.8 + heat * 3.2, t, 0.3);
    bed.lp.frequency.setTargetAtTime(480 + heat * 900, t, 0.3);
  }
  function stopBed() {
    if (!bed) return;
    var b = bed; bed = null; clearTimeout(bedTimer);
    try { var t = ctx.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0.0001, t, 0.25); b.o1.stop(t + 1.2); b.o2.stop(t + 1.2); b.lfo.stop(t + 1.2); } catch (e) {}
  }

  // ---- 2. lub-DUB heartbeat ----
  var heartTimer = 0, heartOn = false, heartRate = 0.9, heartLevel = 0;
  function thump(t, f0, f1, dur, amp) {
    var a = ctx, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
    o.type = "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    lp.type = "lowpass"; lp.frequency.value = 160;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    // soft chest "thud" noise
    if (!brown) bufs();
    var n = noiseSrc(brown), nf = a.createBiquadFilter(), ng = a.createGain();
    nf.type = "lowpass"; nf.frequency.value = 120;
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp * 0.35), t + 0.01); ng.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.7);
    n.connect(nf); nf.connect(ng); ng.connect(master); n.start(t); n.stop(t + dur);
  }
  function beat() {
    if (!heartOn) return;
    if (audio() && heartLevel > 0) {
      var t = ctx.currentTime + 0.01, amp = 0.85 * heartLevel;
      thump(t, 62, 34, 0.20, amp);            // lub
      thump(t + 0.17, 78, 40, 0.16, amp * 1.15); // DUB
    }
    heartTimer = setTimeout(beat, heartRate * 1000);
  }
  function startHeart(rate, lvl) {
    heartRate = rate; heartLevel = lvl;
    if (heartOn) return;
    heartOn = true; beat();
  }
  function stopHeart() { heartOn = false; clearTimeout(heartTimer); }

  // ---- 3. studio / pub crowd roar + excited buzz + applause swell ----
  var crowd = null, clapTimer = 0;
  function startCrowd() {
    if (crowd || !audio()) return;
    if (!brown) bufs();
    var a = ctx, t = a.currentTime;
    var out = a.createGain(); out.gain.setValueAtTime(0.0001, t); out.connect(master);
    var nodes = [];
    // roar body: brown noise through a vocal-ish band, slow swell
    [[420, 0.7, 0.55], [1100, 1.1, 0.35], [2400, 0.9, 0.16]].forEach(function (c, i) {
      var n = noiseSrc(i === 0 ? brown : white), f = a.createBiquadFilter(), g = a.createGain();
      f.type = "bandpass"; f.frequency.value = c[0]; f.Q.value = c[1]; g.gain.value = c[2];
      var wob = a.createOscillator(), wg = a.createGain(); wob.frequency.value = 0.35 + i * 0.27; wg.gain.value = c[0] * 0.18;
      wob.connect(wg); wg.connect(f.frequency); wob.start(t);
      n.connect(f); f.connect(g); g.connect(out); n.start(t);
      nodes.push(n, wob);
    });
    // excited buzz: gentle shimmer
    out.gain.setTargetAtTime(0.32 * level(), t, 0.45);
    crowd = { out: out, nodes: nodes };
    // applause: random short claps that build then settle into a buzz
    var t0 = performance.now();
    (function clap() {
      if (!crowd) return;
      var e = (performance.now() - t0) / 1000;
      var density = e < 2.5 ? 0.25 + e * 0.3 : 0.55;
      if (level() > 0) oneClap(ctx.currentTime + Math.random() * 0.03, 0.10 + Math.random() * 0.08);
      clapTimer = setTimeout(clap, (18 + Math.random() * 50) / Math.max(0.2, density));
    })();
    // swell peak then settle to a lower excited bed
    out.gain.setTargetAtTime(0.17 * level(), t + 3.2, 1.2);
  }
  function oneClap(t, amp) {
    var a = ctx, n = noiseSrc(white), f = a.createBiquadFilter(), g = a.createGain();
    f.type = "bandpass"; f.frequency.value = 1400 + Math.random() * 1800; f.Q.value = 1.4;
    var v = Math.max(0.0002, amp * level());
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06 + Math.random() * 0.04);
    n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + 0.14);
  }
  function stopCrowd(fade) {
    if (!crowd) return;
    var c = crowd; crowd = null; clearTimeout(clapTimer);
    try { var t = ctx.currentTime; c.out.gain.cancelScheduledValues(t); c.out.gain.setTargetAtTime(0.0001, t, fade || 0.3); c.nodes.forEach(function (n) { n.stop(t + 1.5); }); } catch (e) {}
  }
  function hush(fade) { stopBed(); stopHeart(); stopCrowd(fade); }

  // ---- state watcher ----
  var wasStage = false, wasFeature = false, reelTensionUntil = 0, reelsEl = document.getElementById("reels");
  if (reelsEl && window.MutationObserver) {
    new MutationObserver(function () { if (reelsEl.classList.contains("tension")) reelTensionUntil = performance.now() + 400; }).observe(reelsEl, { attributes: true, attributeFilter: ["class"] });
  }
  function tick() {
    var st = UI.game.snapshot(), f = st.feature;
    var stage = !document.getElementById("skillPanel").hidden;
    var feature = st.phase === "feature" && f && !f.done;
    var lad = f ? (f.ladder || 0) : 0;
    var death = document.body.classList.contains("diceDeath");
    var reel3 = reelsEl && (reelsEl.classList.contains("tension") || performance.now() < reelTensionUntil);
    var on = level() > 0;
    if (!on) { if (bed || heartOn || crowd) hush(0.15); wasStage = stage; wasFeature = feature; return; }
    // crowd: wheel feature appears or Jackpot Stage opens
    if ((stage && !wasStage) || (feature && !wasFeature)) startCrowd();
    if (!stage && !feature && crowd) stopCrowd(0.35);
    if (crowd && ctx) { /* keep level in sync with volume slider */ }
    wasStage = stage; wasFeature = feature;
    // tension bed only on the Top Glass feature board (base reels stay clean)
    if (feature && !stage) { startBed(); setHeat(lad / 6); } else if (bed) stopBed();
    // heartbeat
    if (death) startHeart(0.62, 1.0);
    else if (reel3 && !feature && !stage) startHeart(0.7, 0.8);
    else if (feature && !stage && lad >= 4) startHeart(lad >= 5 ? 0.58 : 0.78, 0.9);
    else if (stage) startHeart(0.66, 0.55);
    else stopHeart();
    if (bed && master) bed.g.gain.setTargetAtTime(0.075 * level(), ctx.currentTime, 0.2);
  }
  setInterval(tick, 150);

  // ---- Ghost-glimpse: one random retro studio still flashes in before the Jackpot Stage board slams down ----
  var STILLS = [
    { src: "/ont-graft/assets/prize_speedboat.jpg", name: "SPEEDBOAT ON A TRAILER" },
    { src: "/ont-graft/assets/prize_toaster.jpg", name: "1984 CHROME TOASTER" },
    { src: "/ont-graft/assets/prize_cuddly_toy.jpg", name: "CUDDLY TOY" },
    { src: "/ont-graft/assets/prize_caravan.jpg", name: "1980s TOURING CARAVAN" },
    { src: "/ont-graft/assets/prize_goldfish.jpg", name: "GOLDFISH IN A BAG" },
  ];
  STILLS.forEach(function (s) { var im = new Image(); im.src = s.src; });
  var bag = [], lastStill = -1, glimpseTimer = 0, glimpseCount = 0, currentStill = -1, forceStill = null;
  var CARD = 5, propsSinceCard = 0;
  function passPrizesOn() { try { return UI.wallet.loadOwner().passPrizesEnabled === true; } catch (e) { return false; } }
  function pickStill() {
    if (forceStill != null) { var f = forceStill; forceStill = null; return f; }
    // Pass Prizes ON: the ACID PASS GOLD CARD takes priority on the first glimpse of a fresh bag.
    // Backdrop = the 5 comedy "big prize" props only; OUR prize (Pint-Pot Gold Ticket / Gold Card) is the win reveal.
    if (!bag.length) {
      bag = STILLS.map(function (_, i) { return i; });
      for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      if (bag[0] === lastStill) bag.push(bag.shift());
    }
    return bag.shift();
  }
  var stageEl = document.getElementById("skillPanel");
  function glimpse() {
    var idx = pickStill(); lastStill = idx; currentStill = idx; glimpseCount++;
    var img = document.getElementById("prizeGlimpseImg");
    img.src = STILLS[idx].src;
    document.getElementById("prizeGlimpseName").textContent = STILLS[idx].name;
    var sub = document.querySelector("#prizeGlimpseCap span");
    if (sub) sub.textContent = STILLS[idx].card ? "\u2605 ACID PASS GOLD CARD \u00b7 UNLOCK WITH BONUS SPIN & WALLET \u2605" : "\u2605 PROP ONLY \u00b7 NOT ACTUALLY WINNABLE \u2605";
    if (STILLS[idx].card) propsSinceCard = 0; else propsSinceCard++;
    clearTimeout(glimpseTimer);
    stageEl.classList.remove("glimpse", "afterGlimpse"); void stageEl.offsetWidth;
    stageEl.classList.add("glimpse");
    glimpseTimer = setTimeout(function () { stageEl.classList.remove("glimpse"); stageEl.classList.add("afterGlimpse"); }, 1560);
  }
  function glimpseEnd() {
    clearTimeout(glimpseTimer);
    stageEl.classList.remove("glimpse", "afterGlimpse");
  }
  var stageWasHidden = stageEl.hidden;
  new MutationObserver(function () {
    var h = stageEl.hidden;
    if (stageWasHidden && !h) glimpse();
    if (!stageWasHidden && h) glimpseEnd();
    stageWasHidden = h;
  }).observe(stageEl, { attributes: true, attributeFilter: ["hidden"] });
  if (!stageEl.hidden) glimpse();

  window.OntGraftMood = {
    state: function () { return { tensionOn: tensionOn(), level: level(), bed: !!bed, heart: heartOn, heartRate: heartRate, crowd: !!crowd, heat: heat, still: currentStill, stillName: currentStill >= 0 ? STILLS[currentStill].name : null, glimpses: glimpseCount, glimpseClass: stageEl.className, ctx: ctx ? ctx.state : "none" }; },
    stills: STILLS.map(function (s) { return s.name; }),
    forceStill: function (i) { forceStill = i; }
  };
})();
