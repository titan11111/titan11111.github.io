// 再生回数をカウンター（Abacus）から集めて1つのJSONにする。GitHub Actions から実行
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
const out = process.argv[2];
const NS = "https://abacus.jasoncameron.dev/get/titan-cassette-2026/";
const PREV = "https://raw.githubusercontent.com/titan11111/titan11111.github.io/play-counts/counts.json";
const ids = [...readFileSync(new URL("./data.js", import.meta.url), "utf8").matchAll(/^\{"id": "([^"]+)"/gm)].map((m) => m[1]);
if (ids.length < 200) throw new Error("data.js を読めていない: " + ids.length);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let prev = {};
try { const r = await fetch(PREV); if (r.ok) prev = (await r.json()).plays || {}; } catch {}

const plays = {};
let failed = 0;
for (const id of ids) {
  let n = null;
  for (let t = 0; t < 3 && n === null; t++) {
    try {
      const r = await fetch(NS + id, { signal: AbortSignal.timeout(10000) });
      if (r.status === 404) n = 0;
      else if (r.ok) n = Number((await r.json()).value) || 0;
      else await wait(11000);
    } catch { await wait(2000); }
  }
  if (n === null) failed++;
  // 数え先が止まったり消えたりしても、前に集めた数より減らさない
  n = Math.max(n || 0, prev[id] || 0);
  if (n) plays[id] = n;
  if (failed > 10) break;
  await wait(380); // 上限（10秒に30回）より少しゆっくり
}
if (failed > 10) for (const id in prev) plays[id] = Math.max(plays[id] || 0, prev[id]);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), failed, plays }));
console.log("games", ids.length, "played", Object.keys(plays).length, "failed", failed);
