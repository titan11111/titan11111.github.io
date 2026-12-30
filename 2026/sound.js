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
  function fx(fn) { return function (a) { if (se && boot()) return fn(ctx.currentTime + 0.005, a); }; }
  var hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };

  /* 起動ジングル10曲（すべてオリジナル）。
     n=速さ(1音の秒数)、w=波形、m=メロディ、b=低音、h=ハイハットを鳴らす位置。
     音は [MIDI番号, 開始位置, 長さ]。位置と長さは n の何個分か */
  var JINGLES = [
    { t: "のぼりファンファーレ", n: .06, w: "square", m: [[60,0,2],[64,1,2],[67,2,2],[72,3,2],[76,4,2],[79,5,2],[84,7,8],[88,7,8]], b: [[48,7,9]] },
    { t: "はずむスキップ", n: .09, w: "square", m: [[74,0,1],[78,2,1],[81,3,1],[78,5,1],[83,6,1],[81,8,1],[86,9,6]], b: [[50,0,2],[57,3,2],[55,6,2],[62,9,6]], h: [0,3,6,9] },
    { t: "冒険の出発", n: .11, w: "square", m: [[67,0,1],[67,1,1],[67,2,1],[72,3,3],[70,6,1.5],[72,7.5,1.5],[79,9,6]], b: [[48,0,3],[53,3,3],[46,6,3],[48,9,6]], h: [0,1,2,3,9] },
    { t: "きらきら星くず", n: .055, w: "triangle", v: .3, m: [[93,0,3],[88,2,3],[95,4,3],[91,6,3],[98,8,3],[93,10,3],[100,12,10]], b: [[57,0,6],[60,6,6],[64,12,10]] },
    { t: "怪しい洞くつ", n: .12, w: "sawtooth", v: .09, m: [[64,0,1],[65,1,1],[68,2,1],[71,3,1],[70,4,2],[64,6,1],[76,7,6]], b: [[40,0,4],[41,4,3],[40,7,6]] },
    { t: "お祭りドン", n: .085, w: "square", m: [[81,0,1],[84,1,1],[81,2,1],[79,3,2],[76,5,1],[79,6,1],[81,7,1],[84,8,1],[88,10,5]], b: [[45,0,1],[45,3,1],[52,5,1],[45,7,1],[45,10,4]], h: [0,2,3,5,7,8,10] },
    { t: "ロボ起動", n: .05, w: "square", v: .1, m: [[48,0,2],[60,2,2],[55,4,2],[67,6,2],[60,8,2],[72,10,2],[67,12,2],[79,14,2],[84,17,2],[84,20,6]], b: [[36,0,8],[36,17,9]], h: [16,19] },
    { t: "のんびり南国", n: .13, w: "triangle", v: .34, m: [[77,0,1.5],[81,1.5,1.5],[84,3,1],[86,4,1.5],[84,5.5,1.5],[81,7,1],[82,8,1],[89,9,5]], b: [[53,0,3],[58,4,3],[60,8,1],[53,9,5]] },
    { t: "決戦の合図", n: .075, w: "square", m: [[69,0,1],[69,1.5,1],[69,3,1],[72,4,2],[71,6,2],[74,8,2],[76,10,8],[81,10,8]], b: [[33,0,1],[33,1.5,1],[33,3,1],[41,4,4],[43,8,2],[45,10,8]], h: [0,1.5,3,4,6,8,10] },
    { t: "くるくるワルツ", n: .1, w: "square", m: [[79,0,1],[83,1,1],[86,2,1],[84,3,1],[81,4,1],[77,5,1],[79,6,1],[83,7,1],[88,8,1],[91,9,5]], b: [[43,0,1],[59,1,1],[59,2,1],[50,3,1],[60,4,1],[60,5,1],[43,6,1],[59,7,1],[59,8,1],[55,9,5]] }
  ];
  function jingle(i, t) {
    var j = JINGLES[i], n = j.n, end = 0;
    j.m.forEach(function (a) { tone(j.w, hz(a[0]), t + a[1] * n, a[2] * n, j.v || 0.13); end = Math.max(end, (a[1] + a[2]) * n); });
    j.b.forEach(function (a) { tone("triangle", hz(a[0]), t + a[1] * n, a[2] * n, 0.36); });
    (j.h || []).forEach(function (k) { noise(t + k * n, 0.04, 0.22, 7000, "highpass"); });
    return end;
  }
  /* 10曲をまぜて順番に出し、ひと回りするまで同じ曲は出さない。開き直しても続きから */
  var bag = null, last = -1;
  function nextJingle() {
    if (!bag) try { var s = JSON.parse(localStorage.getItem("tg.2026.jingle")); bag = s.bag.filter(function (i) { return JINGLES[i]; }); last = s.last; } catch (e) { bag = []; }
    if (!bag.length) {
      bag = JINGLES.map(function (_, i) { return i; });
      for (var k = bag.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)), x = bag[k]; bag[k] = bag[r]; bag[r] = x; }
      /* 次に出るのは末尾。まわり目の境目でも続けて同じにしない */
      if (bag[bag.length - 1] === last) bag.unshift(bag.pop());
    }
    last = bag.pop();
    try { localStorage.setItem("tg.2026.jingle", JSON.stringify({ bag: bag, last: last })); } catch (e) {}
    return last;
  }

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
      var i = nextJingle(), len = jingle(i, t + 0.06);
      /* 曲が聞こえるように、鳴っているあいだはBGMをさらに下げる */
      bgmGain.gain.cancelScheduledValues(t);
      bgmGain.gain.setTargetAtTime(0.04, t, 0.03);
      bgmGain.gain.setTargetAtTime(0.14, t + len + 0.1, 0.2);
      return "♪ 起動の曲 " + (i + 1) + "/" + JINGLES.length + "「" + JINGLES[i].t + "」";
    }),
    snow: fx(function (t, d) { noise(t, d || 0.3, 0.12, 3500, "highpass"); }),
    buzz: fx(function (t) { [90, 137, 71, 180].forEach(function (f, i) { tone("sawtooth", f, t + i * 0.09, 0.1, 0.14); }); }),
    blow: fx(function (t) { noise(t, 0.28, 0.5, 700, "lowpass"); noise(t + 0.34, 0.34, 0.6, 800, "lowpass"); }),
    eject: fx(function (t) { noise(t, 0.05, 0.7, 1500); tone("triangle", 200, t, 0.2, 0.5, 620); noise(t + 0.09, 0.08, 0.3, 3000); }),
    start: fx(function (t) { [72, 79, 84, 91].forEach(function (n, i) { tone("square", hz(n), t + i * 0.05, 0.1, 0.14); }); }),
    setSe: function (v) { se = v; }, setBgm: function (v) { bgm = v; bgmRun(); },
    /* 挿しているあいだは曲を少し下げて、ガチャッを聞かせる */
    duck: function (v) { if (!ctx) return; bgmGain.gain.cancelScheduledValues(ctx.currentTime); bgmGain.gain.setTargetAtTime(v ? 0.14 : 0.32, ctx.currentTime, 0.08); }
  };
})();
