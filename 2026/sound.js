/* 音はすべてその場で合成（音声ファイルなし） */
window.SND = (function () {
  "use strict";
  var ctx = null, out = null, bgmGain = null, timer = 0, step = 0, next = 0;
  var se = true, bgm = false;

  function boot() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      out = ctx.createGain(); out.gain.value = 0.5;
      bgmGain = ctx.createGain(); bgmGain.gain.value = 0.32;
      bgmGain.connect(out); out.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume().catch(function () {});
    return true;
  }
  function tone(type, f, t, d, v, to, dest) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + d + 0.02);
  }
  var buf = null;
  function noise(t, d, v, freq, type, dest) {
    if (!buf) {
      buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var a = buf.getChannelData(0);
      for (var i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    var s = ctx.createBufferSource(), g = ctx.createGain(), b = ctx.createBiquadFilter();
    s.buffer = buf; b.type = type || "bandpass"; b.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    s.connect(b); b.connect(g); g.connect(dest || out); s.start(t, Math.random() * 0.4, d + 0.02);
  }
  function fx(fn) { return function (a) { if (se && boot()) fn(ctx.currentTime + 0.005, a); }; }
  var hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };

  /* BGM: 8小節のオリジナル。16分刻み */
  var LEAD = [76,0,79,0,81,0,79,76, 0,74,76,0,72,0,0,0, 69,0,72,0,74,0,76,0, 79,0,76,74,72,0,74,0,
              76,0,79,0,84,0,83,79, 0,81,79,0,76,0,0,0, 77,0,76,0,74,0,72,0, 74,76,74,71,67,0,71,0];
  var BASS = [48, 45, 41, 43, 48, 45, 41, 43];
  function schedule() {
    while (next < ctx.currentTime + 0.18) {
      var s = step % 128, bar = Math.floor(s / 16), k = s % 16, r = BASS[bar];
      var n = LEAD[Math.floor(s / 2)];
      if (s % 2 === 0 && n) tone("square", hz(n), next, 0.17, 0.10, 0, bgmGain);
      if (k % 4 === 0) tone("triangle", hz(r + (k % 8 ? 12 : 0)), next, 0.2, 0.34, 0, bgmGain);
      if (k % 4 === 2) tone("square", hz(r + 24 + [0, 7, 4, 7][k >> 2]), next, 0.06, 0.05, 0, bgmGain);
      if (k % 8 === 4) noise(next, 0.09, 0.16, 1800, "bandpass", bgmGain);
      else if (k % 2 === 0) noise(next, 0.03, 0.07, 7000, "highpass", bgmGain);
      next += 60 / 132 / 4; step++;
    }
  }
  function bgmRun() {
    clearInterval(timer); timer = 0;
    if (bgm && !document.hidden && boot()) { next = ctx.currentTime + 0.08; timer = setInterval(schedule, 60); }
  }
  document.addEventListener("visibilitychange", bgmRun);
  window.addEventListener("pagehide", function () { clearInterval(timer); timer = 0; });
  window.addEventListener("pageshow", function (e) { if (e.persisted) bgmRun(); });

  return {
    tick: function (n) { if (se && ctx && ctx.state === "running") tone("square", hz(72 + [0, 2, 4, 7, 9][n % 5]), ctx.currentTime, 0.04, 0.05); },
    tap: fx(function (t) { tone("square", 660, t, 0.05, 0.12); tone("square", 990, t + 0.05, 0.07, 0.1); }),
    pick: fx(function (t) { noise(t, 0.1, 0.25, 2600); tone("triangle", 320, t, 0.16, 0.3, 900); }),
    insert: fx(function (t) {
      noise(t, 0.09, 0.5, 900); tone("sine", 170, t, 0.12, 0.6, 60);
      noise(t + 0.1, 0.05, 0.9, 2400); noise(t + 0.1, 0.12, 0.7, 380, "lowpass"); tone("sine", 120, t + 0.1, 0.18, 0.9, 42);
    }),
    power: fx(function (t) {
      noise(t, 0.03, 0.5, 3200);
      [60, 64, 67, 72, 76, 79, 84].forEach(function (n, i) { tone("square", hz(n), t + 0.06 + i * 0.055, 0.12, 0.13); });
      tone("square", hz(84), t + 0.47, 0.5, 0.12); tone("square", hz(88), t + 0.47, 0.5, 0.08); tone("triangle", hz(48), t + 0.47, 0.55, 0.4);
    }),
    snow: fx(function (t, d) { noise(t, d || 0.3, 0.12, 3500, "highpass"); }),
    buzz: fx(function (t) { [90, 137, 71, 180].forEach(function (f, i) { tone("sawtooth", f, t + i * 0.09, 0.1, 0.14); }); }),
    blow: fx(function (t) { noise(t, 0.28, 0.5, 700, "lowpass"); noise(t + 0.34, 0.34, 0.6, 800, "lowpass"); }),
    eject: fx(function (t) { noise(t, 0.05, 0.7, 1500); tone("triangle", 200, t, 0.2, 0.5, 620); noise(t + 0.09, 0.08, 0.3, 3000); }),
    start: fx(function (t) { [72, 79, 84, 91].forEach(function (n, i) { tone("square", hz(n), t + i * 0.05, 0.1, 0.14); }); }),
    setSe: function (v) { se = v; }, setBgm: function (v) { bgm = v; bgmRun(); }
  };
})();
