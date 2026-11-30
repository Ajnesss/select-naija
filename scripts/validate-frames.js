// Validation of the frame-matching rule on all 3,934 AFOREVO uploads (offline).
const F = require('../research/identity/channel-frames.json');
const C = require('../research/identity/aforevo-clusters.json');
const ham = (a, b) => { let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };
const cmp = (a, b) => ['hq1', 'hq2', 'hq3'].map((k) => { const x = F[a]?.[k], y = F[b]?.[k]; if (!x || !y) return null; if (x[1] < 12 || y[1] < 12) return 'flat'; return ham(x[0], y[0]); });
const close = (f) => f.filter((x) => typeof x === 'number' && x <= 10).length;
const ids = Object.keys(F).filter((i) => F[i].hq2).sort((a, b) => F[a].duration - F[b].duration);
const out = { pairs2: 0, pairs3: 0, flatFramesIgnored: 0 };
// 1. confirmed pairs: 2 vs 3 matching frames; how close the matching frames are
const dists = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length && F[ids[j]].duration <= F[ids[i]].duration * 1.02; j++) {
  const f = cmp(ids[i], ids[j]); const c = close(f);
  if (c >= 2) { c === 3 ? out.pairs3++ : out.pairs2++; dists.push(...f.filter((x) => typeof x === 'number' && x <= 10)); }
}
dists.sort((a, b) => a - b); out.matchingFrameDistance = { median: dists[dists.length >> 1], p90: dists[Math.floor(dists.length * 0.9)], exact: dists.filter((d) => d === 0).length, of: dists.length };
// 2. false-positive test: pairs that cannot be the same encode (durations differ by 10%+). Same rule applied.
let neg = 0, negHits = 0, negOne = 0; const negExamples = [];
for (let n = 0; n < 400000; n++) {
  const a = ids[Math.random() * ids.length | 0], b = ids[Math.random() * ids.length | 0];
  if (a === b || Math.abs(F[a].duration - F[b].duration) < 0.1 * Math.max(F[a].duration, F[b].duration)) continue;
  neg++; const c = close(cmp(a, b)); if (c >= 1) negOne++; if (c >= 2) { negHits++; if (negExamples.length < 5) negExamples.push([a, b, F[a].duration, F[b].duration, cmp(a, b)]); }
}
out.falsePositiveTest = { pairs: neg, oneFrameMatches: negOne, twoFrameMatches: negHits, examples: negExamples };
// 3. same content with runtime differing 2–10% (re-edits / different cuts): seen but deliberately not merged
let recut = 0; const recutEx = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length && F[ids[j]].duration <= F[ids[i]].duration * 1.10; j++) {
  if (F[ids[j]].duration <= F[ids[i]].duration * 1.02) continue;
  if (close(cmp(ids[i], ids[j])) >= 2) { recut++; if (recutEx.length < 3) recutEx.push([ids[i], ids[j], F[ids[i]].duration, F[ids[j]].duration]); }
}
out.sameFramesRuntimeOff2to10pct = { pairs: recut, examples: recutEx };
// 5. flat / repeated frames
let flat = 0, total = 0; const freq = new Map();
for (const v of Object.values(F)) for (const k of ['hq1', 'hq2', 'hq3']) { const x = v[k]; if (!x) continue; total++; if (x[1] < 12) flat++; else freq.set(x[0], (freq.get(x[0]) || 0) + 1); }
out.frames = { total, flatIgnored: flat, maxRepeatsOfOneHash: Math.max(...freq.values()) };
// 6. short videos (20–40 min) among matches

console.log(JSON.stringify(out, null, 1));

// 7. Entry level: every absorbed catalogue entry must match the entry it was merged into DIRECTLY
//    (some upload of each, 2+ frames within 10 bits). Entries linked only through a third entry are uncertain.
{
  const { loadData } = require('../src/data');
  const d = loadData(require('path').join(__dirname, '..', 'data'));
  const raw = new Map(require('../data/youtube.json').titles.map((t) => [t.id, t]));
  const vids = (t) => [...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))].filter((v) => F[v]);
  const groups = require('../data/same-film.json').groups.filter((g) => g.evidence === 'frames');
  let direct = 0, indirect = 0; const indirectList = [];
  for (const g of groups) {
    const keptId = g.keep;
    const kept = g.titles.includes(keptId) ? raw.get(keptId) : null;
    for (const id of g.titles) {
      if (id === keptId) continue;
      const t = raw.get(id);
      // direct to the kept entry, or (kept entry outside the group, merged by name) to the group's preferred member
      const anchors = kept ? [kept] : g.titles.filter((x) => x !== id).map((x) => raw.get(x));
      const ok = anchors.some((a) => vids(t).some((v) => vids(a).some((w) => close(cmp(v, w)) >= 2)));
      if (ok) direct++; else { indirect++; indirectList.push({ id, name: t.name, kept: keptId }); }
    }
  }
  console.log(JSON.stringify({ entryLevel: { direct, indirect, indirectList } }, null, 1));
}
