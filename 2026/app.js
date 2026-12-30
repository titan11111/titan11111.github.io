(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("tg.2026." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("tg.2026." + k, JSON.stringify(v)); } catch (e) {} }
  };
  var CARTS = window.CARTS, G = window.GENRES;
  CARTS.forEach(function (c, i) { c.no = i + 1; c.key = (c.t + " " + c.x + " " + c.id + " " + G[c.g][0]).normalize("NFKC").toLowerCase(); });
  var month = function (c) { return +c.d.slice(5, 7); };
  var played = store.get("played", {});
  var state = { scope: "all", genre: "", q: "" };

  /* 月ごとのひとこと */
  var NOTE = ["", "和風RPGとオセロで、棚の1段目がうまる。", "タイピングにカフェにさんぽ。", "新幹線と、殿の安眠と、夜のレース。",
    "3本だけの、しずかな月。", "3日にまとめて上げて、一気に20本。", "レトロゲームの練習作がならぶ。", "18日、100日チャレンジがはじまる。",
    "チャレンジまっただ中。学びものとホラーも。", "3Dに居合にノベル。夏より速いペース。", "25日に100日チャレンジ完走。いちばん多い月。",
    "数をしぼって、Unityの作品へ。", "怪異対策課に、劇拳に、早撃ち。年末まで止まらない。"];

  /* ---------- 見出し ---------- */
  var by = []; for (var m = 0; m <= 12; m++) by.push([]);
  CARTS.forEach(function (c) { by[month(c)].push(c); });
  var year = $("year"), n = 0;
  by.forEach(function (list, m) {
    if (!m) return;
    var b = el("button"); b.type = "button"; b.setAttribute("aria-label", m + "月 " + list.length + "本");
    var pile = el("span", "pile");
    list.forEach(function (c) { var i = el("i"); i.style.setProperty("--c", G[c.g][1]); i.style.setProperty("--d", (n++ * 5) + "ms"); pile.appendChild(i); });
    var cap = el("span", "m", m + "月"); cap.appendChild(el("b", "", list.length));
    b.append(pile, cap);
    b.addEventListener("click", function () {
      SND.tap(); state = { scope: "all", genre: "", q: "" }; $("q").value = ""; render();
      var t = $("m" + m); if (t) t.scrollIntoView();
    });
    year.appendChild(b);
  });
  var cnt = function (f) { return CARTS.filter(f).length; };
  var top = by.reduce(function (a, l, m) { return l.length > by[a].length ? m : a; }, 1);
  [["新作", cnt(function (c) { return !c.r; }) + "本"], ["2025年の作品を作り直し", cnt(function (c) { return c.r; }) + "本"],
   ["いちばん上げた月", top + "月の" + by[top].length + "本"], ["100日チャレンジ", "100本で完走"]].forEach(function (f) {
    var d = el("div"); d.append(el("dt", "", f[0]), el("dd", "", f[1])); $("facts").appendChild(d);
  });
  $("count").textContent = CARTS.length;
  if (!calm) {
    year.classList.add("pour");
    var t0 = performance.now(), dur = CARTS.length * 5 + 250;
    (function up(t) { var p = Math.min(1, Math.max(0, (t - t0) / dur)); $("count").textContent = Math.round(CARTS.length * p); if (p < 1) requestAnimationFrame(up); })(t0);
  }

  /* ---------- しぼりこみ ---------- */
  var SCOPES = [["all", "2026年ぜんぶ", function () { return true; }], ["fy", "今年度（4月から）", function (c) { return c.d >= "2026-04"; }],
    ["100", "100日チャレンジ", function (c) { return c.n; }], ["unity", "Unity製", function (c) { return c.u; }], ["yet", "まだ遊んでいない", function (c) { return !played[c.id]; }]];
  function chip(box, label, on, color) {
    var b = el("button"); b.type = "button";
    if (color) { var d = el("span", "dot"); d.style.setProperty("--c", color); b.appendChild(d); }
    b.appendChild(document.createTextNode(label));
    b.addEventListener("click", function () { SND.tap(); on(); render(true); });
    box.appendChild(b); return b;
  }
  var scopeB = {}, genreB = {};
  SCOPES.forEach(function (s) { scopeB[s[0]] = chip($("scope"), s[1], function () { state.scope = s[0]; }); });
  genreB[""] = chip($("genres"), "全ジャンル", function () { state.genre = ""; });
  Object.keys(G).forEach(function (g) { genreB[g] = chip($("genres"), G[g][0], function () { state.genre = state.genre === g ? "" : g; }, G[g][1]); });
  $("q").addEventListener("input", function () { state.q = this.value; render(true); });

  function current() {
    var q = state.q.normalize("NFKC").trim().toLowerCase(), f = SCOPES.find(function (s) { return s[0] === state.scope; })[2];
    return CARTS.filter(function (c) { return f(c) && (!state.genre || c.g === state.genre) && (!q || c.key.indexOf(q) >= 0); });
  }

  function cartBody(c) {
    var s = el("span", "shell"), l = el("span", "label"), i = el("img"), t = el("span", "t");
    i.src = "thumbs/" + c.id + ".webp"; i.alt = ""; i.width = 480; i.height = 360; i.loading = "lazy"; i.decoding = "async";
    t.appendChild(el("span", "", c.t)); l.append(i, t); s.appendChild(l); return s;
  }
  function render(jump) {
    var hits = current(), box = $("list"), sec = null, last = 0, row;
    box.textContent = "";
    hits.forEach(function (c) {
      var m = month(c);
      if (m !== last) {
        last = m; sec = el("section", "month"); sec.id = "m" + m;
        var h = el("header"), h2 = el("h2", "", m + "月");
        h2.appendChild(el("small", "", hits.filter(function (x) { return month(x) === m; }).length + "本"));
        h.append(h2, el("p", "", NOTE[m])); row = el("ul", "row"); sec.append(h, row); box.appendChild(sec);
      }
      var li = el("li"), b = el("button", "cart"), cap = el("span", "cap");
      b.type = "button"; b.style.setProperty("--c", G[c.g][1]); b.setAttribute("aria-label", c.t + " を挿す");
      cap.append(el("span", "", "No." + String(c.no).padStart(3, "0")), el("span", played[c.id] ? "done" : "", played[c.id] ? "遊んだ" : c.d.slice(5).replace("-", ".")));
      b.append(cartBody(c), cap);
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") SND.tick(c.no); });
      b.addEventListener("click", function () { insert(c, b.firstChild); });
      li.appendChild(b); row.appendChild(li);
    });
    if (!hits.length) box.appendChild(el("p", "empty", "このしぼりこみに合うカセットはありません。条件をひとつ外してみてください。"));
    $("hits").textContent = hits.length === CARTS.length ? "" : hits.length + "本みつかりました";
    Object.keys(scopeB).forEach(function (k) { scopeB[k].setAttribute("aria-pressed", k === state.scope); });
    Object.keys(genreB).forEach(function (k) { genreB[k].setAttribute("aria-pressed", k === state.genre); });
    if (jump && $("shelf").getBoundingClientRect().top < 0) window.scrollTo({ top: $("shelf").offsetTop, behavior: "instant" });
  }

  /* ---------- 挿す ---------- */
  var dlg = $("play"), tv = $("tv"), deck = $("deck"), con = $("console"), drop = $("drop"), run = 0, now = null, nTimer = 0;
  var UP = "translateY(-80px)", IN = "translateY(34px)";
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, calm ? 0 : ms); }); };
  function move(node, frames, ms, ease) {
    if (calm) { return Promise.resolve(); }
    return node.animate(frames, { duration: ms, easing: ease || "ease-out" }).finished.catch(function () {});
  }
  function snow(on) {
    clearInterval(nTimer); tv.classList.toggle("noise", on); if (!on) return;
    var c = $("noise"), g = c.getContext("2d"), d = g.createImageData(c.width, c.height);
    var draw = function () { for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); };
    draw(); nTimer = setInterval(draw, 50);
  }
  function shake() { return move(con, [{ transform: "none" }, { transform: "translateY(6px)" }, { transform: "translateY(-2px)" }, { transform: "none" }], 170); }

  async function insert(c, from) {
    var id = ++run, rect = from && from.getBoundingClientRect();
    now = c;
    $("pTitle").textContent = c.t; $("pText").textContent = c.x;
    $("pMeta").textContent = "No." + String(c.no).padStart(3, "0") + "  " + c.d.replace(/-/g, ".") + "  " + G[c.g][0] + (c.n ? "  100日チャレンジ " + c.n + "日目" : "") + (c.r ? "  作り直し" : "");
    $("goBtn").href = "play.html?g=" + encodeURIComponent(c.id); $("tvImg").src = "thumbs/" + c.id + ".webp"; $("tvImg").alt = c.t + "の画面";
    drop.textContent = ""; drop.style.setProperty("--c", G[c.g][1]); drop.appendChild(cartBody(c));
    tv.className = "tv"; deck.classList.remove("live"); snow(false);
    document.querySelector(".room").style.setProperty("--glow", "#2a1c2a");
    if (!dlg.open) { dlg.showModal(); document.documentElement.style.overflow = "hidden"; }
    dlg.scrollTop = 0; $("goBtn").focus({ preventScroll: true });
    drop.style.transform = UP;
    SND.pick(c.no); SND.duck(true);
    var to = drop.getBoundingClientRect();
    var start = rect && rect.width ? "translate(" + (rect.left + rect.width / 2 - to.left - to.width / 2) + "px," + (rect.top - to.top - 80) + "px) scale(" + rect.width / to.width + ")" : "translateY(-260px) rotate(-8deg)";
    drop.style.transformOrigin = "50% 0"; drop.style.zIndex = 3;
    await move(drop, [{ transform: start }, { transform: UP }], 420, "cubic-bezier(.3,.9,.3,1)");
    if (id !== run) return;
    drop.style.zIndex = 1; await wait(90); if (id !== run) return;
    await push(); if (id !== run) return;
    /* たまに接触が悪い。ふーっとして挿し直す */
    if (!calm && Math.random() < 0.09) {
      deck.classList.add("live"); tv.classList.add("glitch"); SND.buzz(); await wait(700); if (id !== run) return;
      tv.classList.remove("glitch"); deck.classList.remove("live"); SND.eject();
      await move(drop, [{ transform: IN }, { transform: UP }], 160); drop.style.transform = UP; if (id !== run) return;
      SND.blow(); await move(drop, [{ transform: UP }, { transform: UP + " rotate(-5deg)" }, { transform: UP + " rotate(4deg)" }, { transform: UP + " rotate(-5deg)" }, { transform: UP }], 720); if (id !== run) return;
      await push(); if (id !== run) return;
    }
    deck.classList.add("live"); snow(true); SND.power(); SND.snow(0.3); await wait(300); if (id !== run) return;
    snow(false); tv.classList.add("on");
    document.querySelector(".room").style.setProperty("--glow", G[c.g][1] + "88");
  }
  async function push() {
    var a = move(drop, [{ transform: UP }, { transform: IN }], 150, "cubic-bezier(.6,0,1,.7)");
    drop.style.transform = IN; SND.insert(); await a;
    if (navigator.vibrate) navigator.vibrate(18);
    await shake();
  }
  async function eject() {
    if (!dlg.open) return;
    var id = ++run; SND.eject(); snow(false); tv.className = "tv"; deck.classList.remove("live");
    await move(drop, [{ transform: getComputedStyle(drop).transform }, { transform: "translateY(-300px) rotate(6deg)" }], 260, "cubic-bezier(.2,.8,.4,1)");
    if (id === run) dlg.close();
  }
  dlg.addEventListener("cancel", function (e) { e.preventDefault(); eject(); });
  dlg.addEventListener("close", function () { run++; snow(false); SND.duck(false); document.documentElement.style.overflow = ""; });
  $("ejectBtn").addEventListener("click", eject);
  function lucky() { var p = current().filter(function (c) { return c !== now; }); if (!p.length) p = CARTS; insert(p[Math.floor(Math.random() * p.length)]); }
  $("luckyBtn").addEventListener("click", lucky);
  $("againBtn").addEventListener("click", lucky);
  $("goBtn").addEventListener("click", function () { if (!now) return; SND.start(); played[now.id] = 1; store.set("played", played); keep(); });

  /* ゲームから戻ったら、同じしぼりこみ・同じ位置の棚を開く */
  function keep() { try { sessionStorage.setItem("tg.2026.back", JSON.stringify({ s: state, y: scrollY })); } catch (e) {} }
  function back() {
    var b = null; try { b = JSON.parse(sessionStorage.getItem("tg.2026.back")); sessionStorage.removeItem("tg.2026.back"); } catch (e) {}
    if (dlg.open) dlg.close();
    played = store.get("played", {});
    if (b && b.s && scopeB[b.s.scope] && genreB[b.s.genre]) { state = b.s; $("q").value = state.q; }
    render();
    if (b) requestAnimationFrame(function () { scrollTo({ top: b.y, behavior: "instant" }); });
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) back(); });

  /* ---------- 音の切りかえ ---------- */
  var se = store.get("se", true), bgm = store.get("bgm", true);
  function paint() { $("seBtn").setAttribute("aria-pressed", se); $("bgmBtn").setAttribute("aria-pressed", bgm); }
  SND.setSe(se); paint();
  /* 自動再生は禁止されているので、最初に画面をさわった時に曲を始める */
  ["click", "keydown"].forEach(function (t) { document.addEventListener(t, function go(e) { document.removeEventListener(t, go, true); if (!$("bgmBtn").contains(e.target)) SND.setBgm(bgm); }, true); });
  $("seBtn").addEventListener("click", function () { se = !se; SND.setSe(se); store.set("se", se); SND.tap(); paint(); });
  $("bgmBtn").addEventListener("click", function () { bgm = !bgm; SND.setBgm(bgm); store.set("bgm", bgm); paint(); });

  back();
})();
