/* 音はすべてその場で合成（音声ファイルなし） */
window.SND = (function () {
  "use strict";
  var ctx = null, out = null, bgmGain = null;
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

  /* BGM: audio/select.mml から書き出した曲。
     MP3の頭とおしりの無音を避けるため、2周目にかかる部分をくり返す（曲が周期的なので継ぎ目が出ない） */
  var LEN = 16 * 4 * 60 / 152, song = null, src = null, loading = null;
  function load() {
    if (!loading) loading = fetch("audio/select.mp3").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, ng) { ctx.decodeAudioData(b, ok, ng); }); })
      .then(function (b) { song = b; }).catch(function () { loading = null; });
    return loading;
  }
  function stop() { if (src) { try { src.stop(); } catch (e) {} src = null; } }
  function bgmRun() {
    if (!bgm || document.hidden) { stop(); return; }
    if (src || !boot()) return;
    load().then(function () {
      if (!song || src || !bgm || document.hidden) return;
      src = ctx.createBufferSource(); src.buffer = song; src.loop = true;
      src.loopStart = 1; src.loopEnd = 1 + LEN; src.connect(bgmGain); src.start(0, 0.06);
    });
  }
  document.addEventListener("visibilitychange", bgmRun);
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", function (e) { if (e.persisted) bgmRun(); });

  return {
    tick: function (n) { if (se && ctx && ctx.state === "running") tone("square", hz(72 + [0, 2, 4, 7, 9][n % 5]), ctx.currentTime, 0.04, 0.05); },
    tap: fx(function (t) { tone("square", 660, t, 0.05, 0.12); tone("square", 990, t + 0.05, 0.07, 0.1); }),
    pick: fx(function (t, n) {
      var r = 72 + [0, 2, 4, 5, 7, 9][(n || 0) % 6];
      noise(t, 0.08, 0.2, 2600);
      [0, 4, 7, 12, 16].forEach(function (k, i) { tone("square", hz(r + k), t + i * 0.045, 0.07, 0.16); });
    }),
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
    setSe: function (v) { se = v; }, setBgm: function (v) { bgm = v; bgmRun(); },
    /* 挿しているあいだは曲を少し下げて、ガチャッを聞かせる */
    duck: function (v) { if (ctx) bgmGain.gain.setTargetAtTime(v ? 0.14 : 0.32, ctx.currentTime, 0.08); }
  };
})();
