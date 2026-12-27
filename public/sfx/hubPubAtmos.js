/* Arcades on Acid Hub — quiet pub atmosphere laps in place of the removed background music (JS47, 27 Dec 2026).
 * Gavin, 27 Dec 2026: "Door, pots etc", "Our new laps was good to go .. one at a time", "Last three at least",
 * "And possibly 5 of the last six ?? One we split a few up into short laps".
 * Pool (existing approved sounds only, originals unchanged):
 *  - wooden bar-door clunk: the same original synth as Neon Pub Quiz pubAtmosphere.js
 *  - glass-collector pint-pot stack + distant pub till: the Hub's existing original aoaFairground.js sounds
 *  - Manu the Mackerel Man fish laps from Neon Pub Quiz (/sfx/pub), the two long ones played as shorter laps
 *    cut at their natural pauses (playback offsets only; files untouched), spoken phrases kept whole.
 * Strictly one lap at a time, each in full. Never bells, buzzers or horns (wins only, see hubTunes.js). No music, no beds.
 * Variety: pick at random from laps not heard in the last N picks (dial), never from the last 3 when the pool allows.
 * Dials (localStorage "aoa_hub_pub_atmos_v1"): { on: true, level: 1, manu: true, avoidLast: 4, minGapS: 18, maxGapS: 40 }. */
(function () {
  var KEY = "aoa_hub_pub_atmos_v1", HKEY = "aoa_hub_pub_atmos_hist_v1";
  var DEFAULTS = { on: true, level: 1, manu: true, avoidLast: 4, minGapS: 18, maxGapS: 40 };
  function cfg() {
    var c = {}, k; for (k in DEFAULTS) c[k] = DEFAULTS[k];
    try { var s = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; for (k in DEFAULTS) if (s[k] != null) c[k] = s[k]; } catch (e) {}
    c.avoidLast = Math.max(3, Math.min(5, Math.round(Number(c.avoidLast) || 4)));
    return c;
  }
  function hubLevel() {
    try {
      var s = JSON.parse(localStorage.getItem("aoa_hub_sound_v1") || "{}") || {};
      if (s.muted === true) return 0;
      var v = typeof s.volume === "number" && isFinite(s.volume) ? s.volume : 0.75;
      return Math.max(0, Math.min(1, v));
    } catch (e) { return 0.75; }
  }
  // Laps. Manu splits at silence midpoints: mackerel_A pauses ~0.83-1.71, 2.55-3.48, 6.06-7.00;
  // mackerel_B pauses ~1.42-1.75, 3.71-4.78, 5.53-6.61.
  var LAPS = [
    { id: "door", kind: "door", secs: 1.0 },
    { id: "pots", kind: "fair", secs: 0.8 },
    { id: "till", kind: "fair", secs: 1.6 },
    { id: "manu_smell_fish", kind: "manu", url: "/sfx/pub/er_smell_fish.mp3" },
    { id: "manu_title", kind: "manu", url: "/sfx/pub/mackerel_title.mp3" },
    { id: "manu_sacre_1", kind: "manu", url: "/sfx/pub/01_sakri_blur_mackerel.mp3", from: 0, to: 1.32 },
    { id: "manu_sacre_2", kind: "manu", url: "/sfx/pub/01_sakri_blur_mackerel.mp3", from: 1.32 },
    { id: "manu_A1", kind: "manu", url: "/sfx/pub/mackerel_A.mp3", from: 0, to: 1.27 },
    { id: "manu_A2", kind: "manu", url: "/sfx/pub/mackerel_A.mp3", from: 1.27, to: 3.01 },
    { id: "manu_A3", kind: "manu", url: "/sfx/pub/mackerel_A.mp3", from: 3.01, to: 6.53 },
    { id: "manu_A4", kind: "manu", url: "/sfx/pub/mackerel_A.mp3", from: 6.53 },
    { id: "manu_B1", kind: "manu", url: "/sfx/pub/mackerel_B.mp3", from: 0, to: 1.58 },
    { id: "manu_B2", kind: "manu", url: "/sfx/pub/mackerel_B.mp3", from: 1.58, to: 4.24 },
    { id: "manu_B3", kind: "manu", url: "/sfx/pub/mackerel_B.mp3", from: 4.24, to: 6.07 },
    { id: "manu_B4", kind: "manu", url: "/sfx/pub/mackerel_B.mp3", from: 6.07 }
  ];
  var ctx = null, noiseBuf = null, unlocked = false, timer = null, busyUntil = 0;
  var buffers = {};
  var log = [];
  function note(e) { e.at = Date.now(); log.push(e); if (log.length > 60) log.shift(); }
  function hist() { try { return JSON.parse(localStorage.getItem(HKEY) || "[]") || []; } catch (e) { return []; } }
  function pushHist(id) { var h = hist(); h.push(id); while (h.length > 8) h.shift(); try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) {} }
  function ac() {
    if (ctx) return ctx;
    try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }
  // Shared "one at a time" gate across Hub laps (pub laps + win sounds).
  function gate() { return window.__aoaHubClipGate || (window.__aoaHubClipGate = { until: 0 }); }
  function hold(ms) { var g = gate(), t = Date.now() + ms; if (t > g.until) g.until = t; busyUntil = t; }
  function gateBusy() { return Date.now() < gate().until; }

  function pick() {
    var c = cfg();
    var pool = LAPS.filter(function (l) { return c.manu !== false || l.kind !== "manu"; });
    var h = hist();
    for (var n = Math.min(c.avoidLast, pool.length - 1); n >= 1; n--) {
      var recent = h.slice(-n);
      var ok = pool.filter(function (l) { return recent.indexOf(l.id) < 0; });
      if (ok.length) return ok[Math.floor(Math.random() * ok.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function noise(c) {
    if (noiseBuf) return noiseBuf;
    var b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0), prev = 0;
    for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; prev = (prev + 0.02 * w) / 1.02; d[i] = prev * 3.5; }
    noiseBuf = b; return b;
  }
  // Wooden bar-door clunk (Neon Pub Quiz original synth), quiet, no haptic.
  function doorClunk(lv) {
    var c = ac(); if (!c) return 0;
    var out = c.createGain(); out.gain.value = 0.30 * lv; out.connect(c.destination);
    var t = c.currentTime + 0.02;
    var cr = c.createOscillator(), cf = c.createBiquadFilter(), cg = c.createGain();
    cr.type = "sawtooth"; cr.frequency.setValueAtTime(140, t); cr.frequency.linearRampToValueAtTime(230, t + 0.42);
    cf.type = "bandpass"; cf.frequency.value = 900; cf.Q.value = 6;
    cg.gain.setValueAtTime(0.0001, t); cg.gain.exponentialRampToValueAtTime(0.05, t + 0.12); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    cr.connect(cf); cf.connect(cg); cg.connect(out); cr.start(t); cr.stop(t + 0.5);
    var t1 = t + 0.46;
    var th = c.createOscillator(), tg = c.createGain();
    th.type = "sine"; th.frequency.setValueAtTime(120, t1); th.frequency.exponentialRampToValueAtTime(42, t1 + 0.28);
    tg.gain.setValueAtTime(0.0001, t1); tg.gain.exponentialRampToValueAtTime(0.9, t1 + 0.006); tg.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.38);
    th.connect(tg); tg.connect(out); th.start(t1); th.stop(t1 + 0.42);
    var nb = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain();
    nb.buffer = noise(c); nf.type = "lowpass"; nf.frequency.value = 380;
    ng.gain.setValueAtTime(0.5, t1); ng.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.16);
    nb.connect(nf); nf.connect(ng); ng.connect(out); nb.start(t1); nb.stop(t1 + 0.2);
    var t2 = t1 + 0.07;
    [2350, 3170, 4720].forEach(function (f, i) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t2); g.gain.exponentialRampToValueAtTime(0.12 / (i + 1), t2 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.09);
      o.connect(g); g.connect(out); o.start(t2); o.stop(t2 + 0.11);
    });
    return 1000;
  }
  function decode(url) {
    if (buffers[url]) return buffers[url];
    var c = ac(); if (!c) return Promise.resolve(null);
    buffers[url] = fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      return new Promise(function (res) { c.decodeAudioData(b, res, function () { res(null); }); });
    }).catch(function () { return null; });
    return buffers[url];
  }
  function playManu(lap, lv, done) {
    var c = ac(); if (!c) { done(0); return; }
    decode(lap.url).then(function (buf) {
      if (!buf) { done(0); return; }
      try {
        var from = lap.from || 0, to = lap.to == null ? buf.duration : Math.min(lap.to, buf.duration);
        var s = c.createBufferSource(), g = c.createGain();
        s.buffer = buf; g.gain.value = 0.45 * lv; s.connect(g); g.connect(c.destination);
        s.start(0, from, Math.max(0.05, to - from));
        done(Math.round((to - from) * 1000) + 80);
      } catch (e) { done(0); }
    });
  }
  function playLap(lap, lv, done) {
    if (lap.kind === "door") { done(doorClunk(lv)); return; }
    if (lap.kind === "fair") {
      try {
        var a = window.__hubAudio;
        if (lap.id === "pots" && a && a.playGlassCollector) a.playGlassCollector();
        else if (lap.id === "till" && a && a.playCashDrawer) a.playCashDrawer(true);
      } catch (e) {}
      done(Math.round(lap.secs * 1000)); return;
    }
    playManu(lap, lv, done);
  }
  function attempt(tries) {
    if (!unlocked || document.hidden || cfg().on === false) return;
    var lv = hubLevel(); if (!(lv > 0.02)) return;
    if (gateBusy()) { if (tries < 20) setTimeout(function () { attempt(tries + 1); }, 700); return; } // wait for the lap / win sound playing
    var c = ac(); try { if (c && c.state === "suspended") c.resume(); } catch (e) {}
    var lap = pick();
    hold(1500); // provisional hold until the real length is known
    playLap(lap, lv, function (ms) {
      if (ms > 0) { pushHist(lap.id); note({ lap: lap.id, ms: ms }); hold(ms + 250); }
      else note({ lap: lap.id, skipped: "not ready" });
    });
  }
  function schedule(first) {
    clearTimeout(timer);
    var c = cfg();
    var lo = Math.max(8, Number(c.minGapS) || 18), hi = Math.max(lo, Number(c.maxGapS) || 40);
    var wait = first ? 5000 + Math.random() * 5000 : (lo + Math.random() * (hi - lo)) * 1000;
    timer = setTimeout(function () { timer = null; try { attempt(0); } catch (e) {} schedule(false); }, wait);
  }
  var firstDone = false;
  function onTap() {
    unlocked = true; var c = ac(); try { if (c && c.state === "suspended") c.resume(); } catch (e) {}
    if (!firstDone) { firstDone = true; schedule(true); }
  }
  ["pointerdown", "touchend", "keydown", "click"].forEach(function (t) { document.addEventListener(t, onTap, { capture: true, passive: true }); });
  window.__aoaHubPub = { cfg: cfg, laps: LAPS.map(function (l) { return l.id; }), history: hist, log: function () { return log.slice(); }, pick: pick, playNow: function () { attempt(0); }, defaults: DEFAULTS };
})();
