/* ===== ACID BIG DRUM · 18-tile show drum visual + feel layer (27 Dec 2026, credit: JS47) =====
 * Isolated layer: draws the approved vertical side-on 3D drum (18 full-size tiles, 5 dashed cheesy
 * "Not a" PRIZE tiles) and the matching 18-wedge round wheel, plus the mechanical CLICK sound,
 * the springy flapper twitch and the heavier-resistance drag feel.
 * Outcome selection stays in drum18Economy.js; cheesy tiles are never a landing slot.
 * Dials: resistance, click volume, haptic strength (player settings + owner PIN 4444).
 */
(function () {
  "use strict";
  var E = window.PrizeWheelEconomy;
  if (!E || !E.TILES) return;
  var TILES = E.TILES, N = TILES.length, STEP = 2 * Math.PI / N;
  var A = "/ont-graft/assets/";
  var CHEESY = {
    speedboat: { src: A + "prize_speedboat.jpg", name: "SPEEDBOAT" },
    caravan:   { src: A + "prize_caravan.jpg", name: "CARAVAN" },
    toaster:   { src: A + "prize_toaster.jpg", name: "1984 TOASTER" },
    cuddly:    { src: A + "prize_cuddly_toy.jpg", name: "CUDDLY TOY" },
    goldfish:  { src: A + "prize_goldfish.jpg", name: "GOLDFISH" }
  };
  var COL = {
    tok:    ["#3d8bff", "#1450c8", "#08205e"],
    big:    ["#ff7ad9", "#c4208f", "#56083e"],
    bonus:  ["#5cf0b0", "#129a5a", "#04401f"],
    jackpot:["#fff4b8", "#f2b81e", "#8a5600"],
    bronze: ["#f0b98a", "#b06a32", "#5a2e10"],
    silver: ["#ffffff", "#b9c2cf", "#5d6675"],
    gold:   ["#fff1a6", "#e0aa22", "#7a5206"],
    cheesy: ["#4a4256", "#2c2636", "#17131e"]
  };
  var FONT = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";
  var IMG = {};
  Object.keys(CHEESY).forEach(function (k) { var im = new Image(); im.decoding = "async"; im.src = CHEESY[k].src; IMG[k] = im; });

  // ---------------- dials ----------------
  var FEEL_KEY = "aoa_drum_feel_v1";
  var DEFAULTS = { resistance: 0.7, click: 0.8, haptic: 0.8, lights: 1, textSize: 0.85 };
  function clamp01(v, d) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(1, v)) : d; }
  function feel() {
    var v = {}; try { v = JSON.parse(localStorage.getItem(FEEL_KEY) || "{}") || {}; } catch (e) {}
    return { resistance: clamp01(v.resistance, DEFAULTS.resistance), click: clamp01(v.click, DEFAULTS.click), haptic: clamp01(v.haptic, DEFAULTS.haptic), lights: clamp01(v.lights, DEFAULTS.lights), textSize: clamp01(v.textSize, DEFAULTS.textSize) };
  }
  function saveFeel(v) { try { localStorage.setItem(FEEL_KEY, JSON.stringify(v)); } catch (e) {} }
  // prize text size multiplier: dial 0 = old size (1.0x), default 0.85 = 1.51x, 1 = 1.6x
  function textScale() { return 1 + 0.6 * feel().textSize; }
  function soundLevel() {
    try {
      var s = JSON.parse(localStorage.getItem("aoa_hub_sound_v1") || "{}") || {};
      if (s.muted === true) return 0;
      return typeof s.volume === "number" && isFinite(s.volume) ? s.volume : 0.75;
    } catch (e) { return 0.75; }
  }

  // ---------------- original mechanical click (synthesised, JS47) ----------------
  var AC = null;
  function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); return AC; } catch (e) { return null; } }
  var clickCount = 0, lastClickAt = 0;
  function click(strength) {
    clickCount++; lastClickAt = performance.now();
    var f = feel(), lvl = soundLevel();
    var vol = f.click * lvl;
    if (vol <= 0.001) return;
    var a = audio(); if (!a) return;
    strength = Math.max(0, Math.min(1, strength == null ? 0.6 : strength));
    var t = a.currentTime;
    // sharp tick: short band-passed noise burst
    var len = Math.floor(a.sampleRate * 0.028), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var src = a.createBufferSource(), bp = a.createBiquadFilter(), g1 = a.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = 1.1;
    g1.gain.value = 0.55 * vol * (0.55 + 0.45 * strength);
    src.connect(bp); bp.connect(g1); g1.connect(a.destination); src.start(t);
    // wooden knock body
    var o = a.createOscillator(), g2 = a.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(1250, t); o.frequency.exponentialRampToValueAtTime(620, t + 0.035);
    g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.32 * vol * (0.55 + 0.45 * strength), t + 0.002); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g2); g2.connect(a.destination); o.start(t); o.stop(t + 0.06);
    // tiny spring "ting" of the flapper
    var o2 = a.createOscillator(), g3 = a.createGain();
    o2.type = "sine"; o2.frequency.setValueAtTime(4800, t);
    g3.gain.setValueAtTime(0.0001, t); g3.gain.exponentialRampToValueAtTime(0.08 * vol, t + 0.001); g3.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    o2.connect(g3); g3.connect(a.destination); o2.start(t); o2.stop(t + 0.04);
  }

  // ---------------- haptic spring knock (iOS switch trick + Android vibrate) ----------------
  var hapCount = 0, lastHap = -1e9;
  function hapticsOn() { try { return localStorage.getItem("aoa_hub_haptics_v1") !== "off"; } catch (e) { return true; } }
  function hapticAllowed() { return hapticsOn() && soundLevel() > 0.5; } // turns down/mutes at or below halfway
  function knock(strong) {
    var f = feel();
    if (f.haptic <= 0.01 || !hapticAllowed()) return false;
    var now = performance.now(); if (now - lastHap < 55) return false; lastHap = now;
    var ms = Math.round((strong ? 22 : 11) * (0.4 + 0.6 * f.haptic));
    try { if (typeof navigator.vibrate === "function") navigator.vibrate(ms); } catch (e) {}
    var lab = document.getElementById("pwHapticLabel") || document.getElementById("bfHapticLabel");
    if (lab) { try { lab.click(); } catch (e) {} }
    hapCount++;
    return true;
  }

  // ---------------- heavier resistance ----------------
  // Drag: drum follows the finger but heavier (moves less than the finger), and catches slightly between pegs.
  function dragPhi(base, dyPx, pxPerRad) {
    var f = feel();
    var gain = 1 / (1 + 0.9 * f.resistance);           // 1.0 (light) .. 0.53 (heavy)
    var raw = base + (dyPx / pxPerRad) * gain;
    var k = Math.round(raw / STEP) * STEP;             // nearest tile centre (peg detent between tiles is offset)
    var d = raw - k;
    var pull = 0.22 * f.resistance;                    // catch slightly toward the centre of each tile
    return k + d * (1 - pull * Math.cos(Math.PI * d / STEP) * 0.0 - pull) ;
  }
  function launchThreshold() { var f = feel(); return 24 + 36 * f.resistance; } // heavier: needs a firmer pull
  function spinEase(u) {
    // weighty start, long suspenseful tail: quintic ease-out
    return 1 - Math.pow(1 - u, 5);
  }
  function spinDuration(base) { var f = feel(); return base * (1 + 0.25 * f.resistance); }

  // ---------------- drawing helpers ----------------
  function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fitFont(g, s, px, maxW) {
    g.font = "900 " + px + "px " + FONT;
    var w = g.measureText(s).width;
    if (w > maxW && w > 0) { px = px * maxW / w; g.font = "900 " + px + "px " + FONT; }
    return px;
  }
  function text(g, s, x, y, px, fill, maxW, stroke) {
    fitFont(g, s, px, maxW);
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = Math.max(2, px * 0.12); g.strokeStyle = stroke || "#140600"; g.strokeText(s, x, y);
    g.fillStyle = fill; g.fillText(s, x, y);
  }
  function tileFill(g, k, y1, y2) {
    var c = COL[k] || COL.tok;
    var lg = g.createLinearGradient(0, y1, 0, y2);
    lg.addColorStop(0, c[0]); lg.addColorStop(0.45, c[1]); lg.addColorStop(1, c[2]);
    return lg;
  }
  function drawTicket(g, x, mid, th, kind) {
    var tw = th * 1.45, y = mid - th / 2;
    var cols = kind === "bronze" ? ["#ffd2a8", "#b06a32"] : kind === "silver" ? ["#ffffff", "#9aa4b3"] : ["#fff6c0", "#d9a21b"];
    var lg = g.createLinearGradient(x, y, x + tw, y + th); lg.addColorStop(0, cols[0]); lg.addColorStop(1, cols[1]);
    rr(g, x, y, tw, th, Math.min(6, th * 0.2)); g.fillStyle = lg; g.fill(); g.lineWidth = 2; g.strokeStyle = "#2a1804"; g.stroke();
    g.save(); g.globalCompositeOperation = "destination-out";
    g.beginPath(); g.arc(x, y + th / 2, th * 0.16, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x + tw, y + th / 2, th * 0.16, 0, Math.PI * 2); g.fill();
    g.restore();
    g.fillStyle = "#2a1804"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 " + Math.max(8, th * 0.42) + "px " + FONT;
    g.fillText("\u2605", x + tw / 2, y + th / 2 + 1);
  }
  function drawCheesyImage(g, key, ix, iy, iw, ih) {
    var im = IMG[key];
    if (!(im && im.complete && im.naturalWidth) || iw < 4 || ih < 4) return;
    g.save(); rr(g, ix, iy, iw, ih, 6); g.clip();
    var s = Math.max(iw / im.naturalWidth, ih / im.naturalHeight);
    var dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    g.drawImage(im, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
    g.restore();
    rr(g, ix, iy, iw, ih, 6); g.lineWidth = 2; g.strokeStyle = "#f4e3b2"; g.stroke();
  }

  // ---------------- drum canvas ----------------
  var drumCv = null;
  function ensureDrumCanvas(svg) {
    if (drumCv && drumCv.isConnected) return drumCv;
    var wrap = document.getElementById("drumWrap");
    drumCv = document.createElement("canvas");
    drumCv.id = "drum18Canvas";
    drumCv.setAttribute("aria-label", "Acid Big Drum, 18 prize tiles");
    drumCv.style.cssText = "height:100%;width:100%;max-width:100%;max-height:100%;display:block;touch-action:none";
    if (svg) svg.style.display = "none";
    wrap.appendChild(drumCv);
    return drumCv;
  }
  var flapState = { drum: 0, drumT: -1e9, spin: 0 };
  function drumFlap() {
    var dt = performance.now() - flapState.drumT;
    return dt < 150 ? 0.42 * (1 - dt / 150) * Math.cos(dt / 150 * Math.PI * 1.5) : 0;
  }
  function pegPassed(which) { if (which === "drum") flapState.drumT = performance.now(); }

  function drawDrum(svg, phi, t) {
    var cv = ensureDrumCanvas(svg);
    var rect = cv.getBoundingClientRect();
    var W = Math.max(200, Math.round(rect.width)), H = Math.max(240, Math.round(rect.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    var wide = W > H * 1.1;
    var rim = wide ? 40 : Math.max(22, W * 0.075);
    var cabW = Math.min(W - (wide ? 150 : 8), H * 0.78);
    var cabX = (W - cabW) / 2;
    var drumTop = rim * 0.8, drumBot = H - rim * 0.8, drumH = drumBot - drumTop;
    var fx0 = cabX + rim, fx1 = cabX + cabW - rim, faceW = fx1 - fx0;
    var cy = (drumTop + drumBot) / 2;
    var R = drumH / 2 * 0.98;
    function Y(th) { return cy + R * Math.sin(th); }

    // stage light glow behind cabinet
    var cols = ["#ff3fd0", "#3fffe0", "#ffe27a", "#7cf06b"];
    for (var b = 0; b < 4; b++) {
      var on = (Math.floor(t / 220) + b) % 3 !== 0;
      var gx = b % 2 ? W : 0, gy = b < 2 ? 0 : H;
      var rg = g.createRadialGradient(gx, gy, 10, gx, gy, Math.max(W, H) * 0.55);
      rg.addColorStop(0, cols[b]); rg.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.globalAlpha = on ? 0.16 : 0.05; g.fillStyle = rg;
      g.beginPath(); g.rect(cabX - rim * 1.6, 0, cabW + rim * 3.2, H); g.clip();
      g.fillRect(0, 0, W, H); g.restore();
    }

    var brass = g.createLinearGradient(cabX, 0, cabX + cabW, 0);
    brass.addColorStop(0, "#5a3a0a"); brass.addColorStop(0.18, "#f6d77a"); brass.addColorStop(0.32, "#fff4c4"); brass.addColorStop(0.6, "#b8862b"); brass.addColorStop(1, "#4a2e06");
    rr(g, cabX, drumTop - rim * 0.7, cabW, drumH + rim * 1.4, rim * 0.8); g.fillStyle = brass; g.fill(); g.lineWidth = 4; g.strokeStyle = "#2a1804"; g.stroke();
    g.fillStyle = "#0a0610"; g.fillRect(fx0 - 6, drumTop, faceW + 12, drumH);

    g.save();
    g.beginPath(); g.rect(fx0, drumTop, faceW, drumH); g.clip();
    for (var i = 0; i < N; i++) {
      var th = phi - i * STEP; th = Math.atan2(Math.sin(th), Math.cos(th));
      if (Math.cos(th) <= 0.02) continue;
      var y1 = Y(th - STEP / 2), y2 = Y(th + STEP / 2);
      if (y2 < drumTop || y1 > drumBot) continue;
      var T = TILES[i], h = y2 - y1, mid = (y1 + y2) / 2, cs = Math.cos(th);
      if (h < 10) continue;
      var gap = Math.max(3, h * 0.045);
      var ty = y1 + gap, thh = h - gap * 2;
      g.fillStyle = tileFill(g, T.k, ty, ty + thh);
      rr(g, fx0 + 6, ty, faceW - 12, thh, Math.min(16, thh * 0.18)); g.fill();
      g.lineWidth = T.k === "jackpot" ? 5 : 2.5;
      g.strokeStyle = T.k === "cheesy" ? "#f4e3b2" : (T.k === "jackpot" ? "#fff6c0" : "#1a0c02");
      if (T.k === "cheesy") g.setLineDash([10, 6]);
      g.stroke(); g.setLineDash([]);
      g.save(); rr(g, fx0 + 6, ty, faceW - 12, thh, Math.min(16, thh * 0.18)); g.clip();
      var gl = g.createLinearGradient(fx0, 0, fx1, 0);
      gl.addColorStop(0, "rgba(255,255,255,0)"); gl.addColorStop(0.25, "rgba(255,255,255,0.22)"); gl.addColorStop(0.42, "rgba(255,255,255,0)"); gl.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gl; g.fillRect(fx0, ty, faceW, thh);
      g.restore();
      var sq = 0.80 + 0.20 * cs;
      g.save();
      g.translate(0, mid * (1 - sq)); g.scale(1, sq);
      g.globalAlpha = 0.5 + 0.5 * cs;
      var cxm = (fx0 + fx1) / 2;
      if (T.k === "cheesy") {
        var C = CHEESY[T.cheesy];
        var TS = textScale();
        var ih = thh * 0.80, iw = ih * 1.45;
        var ix = fx0 + faceW * 0.035, iy = mid - ih / 2;
        drawCheesyImage(g, T.cheesy, ix, iy, iw, ih);
        var tx0 = ix + iw + faceW * 0.025, avail = fx1 - faceW * 0.035 - tx0, tcx = tx0 + avail / 2;
        text(g, "\u201CNOT A\u201D PRIZE", tcx, mid - thh * 0.19, Math.min(thh * 0.30 * TS, thh * 0.56, avail * 0.34 * TS), "#ffe9a0", avail * 0.96);
        text(g, C.name + " \u00b7 COMEDY PROP", tcx, mid + thh * 0.23, Math.min(thh * 0.19 * TS, thh * 0.36, avail * 0.20 * TS), "#ffffff", avail * 0.94);
      } else if (T.k === "bronze" || T.k === "silver" || T.k === "gold") {
        var tkH = thh * 0.62;
        drawTicket(g, fx0 + faceW * 0.07, mid, tkH, T.k);
        var tcx2 = cxm + faceW * 0.09;
        var TT = textScale();
        text(g, T.main, tcx2, mid - thh * 0.17, Math.min(thh * 0.36 * TT, thh * 0.60, faceW * 0.13 * TT), T.k === "silver" ? "#ffffff" : "#fff6cf", faceW * 0.62);
        text(g, T.sub, tcx2, mid + thh * 0.25, Math.min(thh * 0.22 * TT, thh * 0.38, faceW * 0.075 * TT), "#fff4d6", faceW * 0.58);
      } else if (T.k === "jackpot") {
        var TJ = textScale();
        text(g, T.main, cxm, mid - thh * 0.15, Math.min(thh * 0.56 * TJ, thh * 0.70, faceW * 0.22 * TJ), "#fffbe0", faceW * 0.86, "#5a2e00");
        text(g, T.sub, cxm, mid + thh * 0.29, Math.min(thh * 0.24 * TJ, thh * 0.36, faceW * 0.085 * TJ), "#5a2e00", faceW * 0.8, "rgba(255,246,192,0)");
      } else {
        var TN = textScale();
        text(g, T.main, cxm, mid - thh * 0.15, Math.min(thh * 0.44 * TN, thh * 0.66, faceW * 0.17 * TN), T.k === "big" ? "#fff6cf" : "#ffffff", faceW * 0.88);
        text(g, T.sub, cxm, mid + thh * 0.26, Math.min(thh * 0.21 * TN, thh * 0.36, faceW * 0.072 * TN), T.k === "bonus" ? "#eafff2" : "#fff4d6", faceW * 0.84);
      }
      g.restore();
    }
    var sh = g.createLinearGradient(0, drumTop, 0, drumBot);
    sh.addColorStop(0, "rgba(0,0,0,0.62)"); sh.addColorStop(0.13, "rgba(0,0,0,0)"); sh.addColorStop(0.87, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.62)");
    g.fillStyle = sh; g.fillRect(fx0, drumTop, faceW, drumH);
    // soft centre glow only (no line across the middle prize)
    var cg = g.createLinearGradient(0, cy - drumH * 0.16, 0, cy + drumH * 0.16);
    cg.addColorStop(0, "rgba(255,226,122,0)"); cg.addColorStop(0.5, "rgba(255,226,122,0.13)"); cg.addColorStop(1, "rgba(255,226,122,0)");
    g.fillStyle = cg; g.fillRect(fx0, cy - drumH * 0.16, faceW, drumH * 0.32);
    g.restore();

    // metal pegs hidden: the frame now uses only the celebration bulb picture-rail (evenly spaced)
    for (var p = 0; false && p < N; p++) {
      var thb = phi - (p + 0.5) * STEP; thb = Math.atan2(Math.sin(thb), Math.cos(thb));
      if (Math.cos(thb) <= 0.05) continue;
      var yp = Y(thb);
      if (yp < drumTop - 4 || yp > drumBot + 4) continue;
      [cabX + rim * 0.5, cabX + cabW - rim * 0.5].forEach(function (px) {
        var r = (wide ? 12 : 8) * (0.6 + 0.4 * Math.cos(thb));
        var pg = g.createRadialGradient(px - r * 0.3, yp - r * 0.3, 1, px, yp, r);
        pg.addColorStop(0, "#ffffff"); pg.addColorStop(0.5, "#c9ced8"); pg.addColorStop(1, "#4a5060");
        g.beginPath(); g.arc(px, yp, r, 0, Math.PI * 2); g.fillStyle = pg; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#23272f"; g.stroke();
      });
    }
    // rim bulbs replaced by the celebration bulb picture-rail layer (drumBulbRail)
    placeBulbRail(cv, cabX, cabW, drumTop - rim * 0.7, drumH + rim * 1.4, rim);
    // springy flapper pointers
    var flap = drumFlap();
    var pw = wide ? 60 : Math.min(44, rim * 1.5), ph = wide ? 56 : 40;
    function pointer(side) {
      g.save();
      var baseX = side > 0 ? Math.min(W - pw - 2, cabX + cabW + 2) : Math.max(pw + 2, cabX - 2);
      g.translate(baseX, cy);
      g.rotate(side > 0 ? flap : -flap);
      g.beginPath();
      if (side > 0) { g.moveTo(0, -ph / 2); g.lineTo(pw, -ph / 2); g.lineTo(pw, ph / 2); g.lineTo(0, ph / 2); g.lineTo(-pw * 0.55, 0); }
      else { g.moveTo(0, -ph / 2); g.lineTo(-pw, -ph / 2); g.lineTo(-pw, ph / 2); g.lineTo(0, ph / 2); g.lineTo(pw * 0.55, 0); }
      g.closePath();
      var rgl = g.createLinearGradient(0, -ph / 2, 0, ph / 2); rgl.addColorStop(0, "#ff8a80"); rgl.addColorStop(0.5, "#e4142a"); rgl.addColorStop(1, "#6e0510");
      g.fillStyle = rgl; g.fill(); g.lineWidth = 3; g.strokeStyle = "#ffd98a"; g.stroke();
      g.restore();
    }
    pointer(1); pointer(-1);
    drumCv.dataset.centre = String(centreSlot(phi));
  }
  function centreSlot(phi) { return ((Math.round(phi / STEP) % N) + N) % N; }

  // ---------------- round spin wheel, same 18 tiles ----------------
  function drawSpin(cv, angle, flap) {
    var g = cv.getContext("2d");
    var W = cv.width, C = W / 2, R = C - 34;
    g.clearRect(0, 0, W, W);
    var bg = g.createRadialGradient(C - 60, C - 60, 40, C, C, C);
    bg.addColorStop(0, "#fff4c4"); bg.addColorStop(0.5, "#d9a21b"); bg.addColorStop(1, "#5a3a0a");
    g.beginPath(); g.arc(C, C, C - 4, 0, Math.PI * 2); g.fillStyle = bg; g.fill();
    g.beginPath(); g.arc(C, C, R + 6, 0, Math.PI * 2); g.fillStyle = "#1a0c02"; g.fill();
    g.save();
    g.translate(C, C);
    g.rotate(angle);
    for (var i = 0; i < N; i++) {
      var a0 = -Math.PI / 2 + (i - 0.5) * STEP, a1 = a0 + STEP;
      var T = TILES[i];
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath();
      var c = COL[T.k] || COL.tok;
      var wg = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
      wg.addColorStop(0, c[2]); wg.addColorStop(0.55, c[1]); wg.addColorStop(1, c[1]);
      g.fillStyle = wg; g.fill();
      g.lineWidth = 3; g.strokeStyle = "#ffe9a0"; g.stroke();
      if (T.k === "cheesy") {
        g.save(); g.setLineDash([9, 6]); g.lineWidth = 3; g.strokeStyle = "#f4e3b2";
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R - 6, a0 + 0.01, a1 - 0.01); g.closePath(); g.stroke(); g.restore();
      }
      g.save();
      var wa = -Math.PI / 2 + i * STEP + angle;
      var leftHalf = Math.cos(wa) < 0;
      g.rotate(-Math.PI / 2 + i * STEP + (leftHalf ? Math.PI : 0));
      var dir = leftHalf ? -1 : 1;
      g.textBaseline = "middle";
      if (T.k === "cheesy") {
        var iw = R * 0.17, ih = iw / 1.5;
        var ic = R - 16 - iw / 2;
        g.save();
        g.translate(dir * ic, 0);
        if (leftHalf) g.rotate(Math.PI);
        drawCheesyImage(g, T.cheesy, -iw / 2, -ih / 2, iw, ih);
        g.restore();
        var innerImg = R - 16 - iw;
        var tc = 112;
        text(g, "NOT A PRIZE", dir * tc, 0, 15, "#ffe9a0", Math.max(36, innerImg - tc - 8) * 2);
      } else {
        g.textAlign = leftHalf ? "left" : "right";
        var tx = leftHalf ? -(R - 26) : R - 26;
        var special = T.k === "jackpot" || T.k === "gold" || T.k === "silver" || T.k === "bronze" || T.k === "big";
        var line = T.main;
        if (T.k === "tok" || T.k === "big") line = T.main;
        else if (T.k === "jackpot") line = "10,000 JACKPOT";
        else if (T.k === "bronze" || T.k === "silver" || T.k === "gold") line = T.main + " TICKET";
        else if (T.main === "SPIN AGAIN!") line = "SPIN AGAIN +100";
        else if (T.main === "MYSTERY") line = "MYSTERY BONUS";
        else if (T.main === "+3") line = "+3 FREE SPINS";
        fitFont(g, line, T.k === "jackpot" ? 34 : 28, R * 0.60);
        g.lineJoin = "round"; g.lineWidth = 6; g.strokeStyle = T.k === "jackpot" ? "#5a2e00" : "#140600";
        g.strokeText(line, tx, 0);
        g.fillStyle = T.k === "jackpot" ? "#fffbe0" : special ? "#fff6cf" : "#ffffff";
        g.fillText(line, tx, 0);
      }
      g.restore();
    }
    for (var p = 0; p < N; p++) {
      var pa = -Math.PI / 2 + (p - 0.5) * STEP;
      var px = Math.cos(pa) * (R - 12), py = Math.sin(pa) * (R - 12);
      var pg = g.createRadialGradient(px - 2, py - 2, 1, px, py, 8);
      pg.addColorStop(0, "#fffbe0"); pg.addColorStop(0.6, "#e0b43a"); pg.addColorStop(1, "#6e4408");
      g.beginPath(); g.arc(px, py, 7, 0, Math.PI * 2); g.fillStyle = pg; g.fill();
    }
    g.restore();
    for (var b = 0; b < 36; b++) {
      var ba = b / 36 * Math.PI * 2, rrb = C - 18;
      g.beginPath(); g.arc(C + Math.cos(ba) * rrb, C + Math.sin(ba) * rrb, 6, 0, Math.PI * 2);
      g.fillStyle = (b + Math.floor(performance.now() / 250)) % 2 ? "#fff3b0" : "#ff9a2a"; g.fill();
    }
    var hg = g.createRadialGradient(C - 14, C - 14, 4, C, C, 62);
    hg.addColorStop(0, "#fff6cf"); hg.addColorStop(0.6, "#d9a21b"); hg.addColorStop(1, "#5a3a0a");
    g.beginPath(); g.arc(C, C, 64, 0, Math.PI * 2); g.fillStyle = hg; g.fill();
    g.lineWidth = 4; g.strokeStyle = "#3a2406"; g.stroke();
    g.fillStyle = "#3a1606"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 22px " + FONT; g.fillText("ACID", C, C - 12);
    g.font = "900 17px " + FONT; g.fillText("PRIZE", C, C + 12);
    g.save();
    g.translate(C, 8);
    g.rotate(flap || 0);
    g.beginPath();
    g.moveTo(-13, 0); g.lineTo(13, 0); g.lineTo(9, 40); g.quadraticCurveTo(0, 62, -9, 40); g.closePath();
    g.fillStyle = "#f4f4f4"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#b0102a"; g.stroke();
    g.restore();
    g.beginPath(); g.arc(C, 10, 9, 0, Math.PI * 2); g.fillStyle = "#d9a21b"; g.fill(); g.strokeStyle = "#3a2406"; g.lineWidth = 2; g.stroke();
  }


  // ---------------- celebration bulb picture-rail (separate layer) ----------------
  // Same bulbs and chase as bingo_90ball winLights.js / bingo.css .fgBulb.
  var RAIL_COLOURS = ["#ffd23f", "#ff3fa4", "#22e0ff", "#7dff3f", "#ff3b30"];
  var railEl = null, railKey = "";
  function placeBulbRail(cv, cabX, cabW, cabY, cabH, rim) {
    var wrap = document.getElementById("drumWrap");
    if (!wrap) return;
    if (!railEl || !railEl.isConnected) {
      railEl = document.createElement("div");
      railEl.className = "drumBulbRail";
      railEl.id = "drumBulbRail";
      railEl.setAttribute("aria-hidden", "true");
      wrap.style.position = "relative";
      wrap.appendChild(railEl);
    }
    var lights = feel().lights;
    railEl.style.opacity = String(lights);
    railEl.style.display = lights <= 0.02 ? "none" : "";
    var size = Math.max(11, Math.min(22, Math.round(rim * 0.42)));
    var key = [Math.round(cabX), Math.round(cabY), Math.round(cabW), Math.round(cabH), size, cv.clientWidth, cv.clientHeight].join(":");
    if (key === railKey && railEl.childNodes.length) return;
    railKey = key;
    railEl.innerHTML = "";
    var left = cabX + rim * 0.48;
    var right = cabX + cabW - rim * 0.48;
    var top = cabY + rim * 0.38;
    var bot = cabY + cabH - rim * 0.38;
    var spanX = right - left, spanY = bot - top;
    var per = 2 * (spanX + spanY);
    var count = Math.max(16, Math.round(per / (size * 1.9)));
    var gap = per / count;
    var pts = [];
    for (var n0 = 0; n0 < count; n0++) {
      var d = n0 * gap;
      if (d < spanX) pts.push([left + d, top]);
      else if (d < spanX + spanY) pts.push([right, top + (d - spanX)]);
      else if (d < 2 * spanX + spanY) pts.push([right - (d - spanX - spanY), bot]);
      else pts.push([left, bot - (d - 2 * spanX - spanY)]);
    }
    pts.forEach(function (pt, n) {
      var b = document.createElement("i");
      b.className = "fgBulb";
      b.style.cssText = "left:" + (pt[0] - size / 2).toFixed(1) + "px;top:" + (pt[1] - size / 2).toFixed(1) + "px;width:" + size + "px;height:" + size + "px;--bc:" + RAIL_COLOURS[n % RAIL_COLOURS.length] + ";animation-delay:-" + ((n % 4) * 0.14).toFixed(2) + "s";
      railEl.appendChild(b);
    });
  }

  // ---------------- dials UI: player settings + owner panel ----------------
  function dialRows(prefix) {
    return '<div class="drumFeelDials" data-prefix="' + prefix + '">' +
      '<label style="display:block;margin:6px 0">Drum resistance <input type="range" min="0" max="100" class="dfRes" aria-label="Drum resistance"></label>' +
      '<label style="display:block;margin:6px 0">Click volume <input type="range" min="0" max="100" class="dfClick" aria-label="Click volume"></label>' +
      '<label style="display:block;margin:6px 0">Spring knock strength <input type="range" min="0" max="100" class="dfHap" aria-label="Spring knock strength"></label>' +
      '<label style="display:block;margin:6px 0">Prize text size <input type="range" min="0" max="100" class="dfText" aria-label="Prize text size"></label><label style="display:block;margin:6px 0">Bulb picture-rail <input type="range" min="0" max="100" class="dfLights" aria-label="Bulb picture-rail brightness"></label>' +
      '<div class="dfMsg" style="font-size:12px;opacity:.8"></div></div>';
  }
  function bindDials(box) {
    var f = feel();
    var r = box.querySelector(".dfRes"), c = box.querySelector(".dfClick"), h = box.querySelector(".dfHap"), L = box.querySelector(".dfLights"), X = box.querySelector(".dfText");
    r.value = Math.round(f.resistance * 100); c.value = Math.round(f.click * 100); h.value = Math.round(f.haptic * 100); if (L) L.value = Math.round(f.lights * 100); if (X) X.value = Math.round(f.textSize * 100);
    function ch() { saveFeel({ resistance: r.value / 100, click: c.value / 100, haptic: h.value / 100, lights: L ? L.value / 100 : feel().lights, textSize: X ? X.value / 100 : feel().textSize }); railKey = ""; if (railEl) { railEl.style.opacity = String(feel().lights); railEl.style.display = feel().lights <= 0.02 ? "none" : ""; } box.querySelector(".dfMsg").textContent = "Saved \u2713"; }
    r.onchange = ch; c.onchange = ch;
    h.onchange = function () { ch(); knock(true); };
    if (L) L.onchange = ch;
    if (X) { X.oninput = ch; X.onchange = ch; }
    c.onchange = function () { ch(); click(0.8); };
  }
  function wireDials() {
    var owner = document.getElementById("ownerBody");
    if (owner && !owner.querySelector(".drumFeelDials")) {
      var box = document.createElement("div");
      box.innerHTML = '<h3>Drum feel</h3>' + dialRows("owner");
      var anchor = owner.querySelector("#ownerSave");
      if (anchor) owner.insertBefore(box, anchor); else owner.appendChild(box);
      bindDials(box);
    }
    var top = document.querySelector(".pwTop");
    if (top && !document.getElementById("pwFeelBtn")) {
      var btn = document.createElement("button");
      btn.id = "pwFeelBtn"; btn.type = "button"; btn.className = "pwOwnerBtn"; btn.setAttribute("aria-label", "Drum feel settings");
      btn.textContent = "\uD83C\uDF9A";
      btn.style.marginLeft = "6px";
      top.appendChild(btn);
      var modal = document.createElement("div");
      modal.id = "pwFeelModal"; modal.className = "pwModal"; modal.hidden = true;
      modal.setAttribute("role", "dialog");
      modal.innerHTML = '<div class="pwModalCard"><button class="pwClose" id="pwFeelClose" type="button" aria-label="Close">\u2715</button><h2>\uD83C\uDF9A DRUM FEEL</h2>' + dialRows("player") + '</div>';
      document.body.appendChild(modal);
      btn.onclick = function () { modal.hidden = false; bindDials(modal); };
      modal.querySelector("#pwFeelClose").onclick = function () { modal.hidden = true; };
    }
  }

  function tidyTopHint() {
    var el = document.getElementById("drumHint"); if (!el || el.__tidy) return;
    el.__tidy = true;
    function sync() { var t = (el.textContent || "").toUpperCase(); el.style.visibility = /PULL THE DRUM DOWN/.test(t) ? "hidden" : ""; }
    sync();
    try { new MutationObserver(sync).observe(el, { childList: true, characterData: true, subtree: true }); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tidyTopHint); else tidyTopHint();

  // first-time swipe hint, once per phone, ~2 s
  function firstHint() {
    var K = "aoa_drum_swipe_hint_v1", seen = false;
    try { seen = localStorage.getItem(K) === "1"; } catch (e) {}
    if (seen) return;
    try { localStorage.setItem(K, "1"); } catch (e) {}
    var wrap = document.querySelector("#viewDrum .pwPlayHead") || document.getElementById("drumWrap"); if (!wrap) return;
    var h = document.createElement("div");
    h.id = "drumSwipeHint";
    h.textContent = "\u2B07 SWIPE DOWN ON THE DRUM TO SPIN";
    h.style.cssText = "flex:0 0 auto;padding:0;background:none;border:0;font:900 13px " + FONT + ";letter-spacing:.5px;color:rgba(255,248,225,.78);text-shadow:0 0 10px rgba(255,226,122,.75),0 0 22px rgba(255,180,60,.45),0 1px 2px rgba(0,0,0,.8);pointer-events:none;z-index:4;white-space:nowrap;opacity:0;transition:opacity .35s ease";
    wrap.style.position = "relative";
    wrap.appendChild(h);
    requestAnimationFrame(function () { h.style.opacity = "1"; });
    setTimeout(function () { h.style.opacity = "0"; }, 1900);
    setTimeout(function () { if (h.parentNode) h.remove(); }, 2300);
    tidyTopHint();
  }

  window.AoaDrumShow = {
    N: N, STEP: STEP, TILES: TILES,
    slotForOutcome: function (idx) { return E.SLOT_OF[idx]; },
    centreSlot: centreSlot,
    isCheesySlot: function (s) { return !!(TILES[s] && TILES[s].cheesy); },
    drawDrum: drawDrum, drawSpin: drawSpin,
    click: click, knock: knock, pegPassed: pegPassed,
    dragPhi: dragPhi, launchThreshold: launchThreshold, spinEase: spinEase, spinDuration: spinDuration,
    feel: feel, firstHint: firstHint,
    stats: function () { return { clicks: clickCount, knocks: hapCount, lastClickAt: lastClickAt }; }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireDials); else wireDials();
})();
