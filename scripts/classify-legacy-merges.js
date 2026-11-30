// Classifies every legacy same-name film merge (research/identity/legacy-merges.json) with frame evidence.
// Same rule as the AFOREVO audit: a part pair is strong when 2+ of the 25/50/75% frames match within 10 bits and
// the running times agree within 2%. Dailymotion frames come from its filmstrip (best of 3 neighbouring frames);
// calibration: 0 two-frame matches in 162,540 Dailymotion/YouTube pairs that cannot be the same video.
// Only parts of similar length (within 15%) are compared: "part 1" of a 6-part upload is not "part 1" of a 2-part one.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const L = require('../research/identity/legacy-merges.json').merges;
const F = require('../research/identity/legacy-frames.json');
const H = require('../data/youtube-health.json').videos;
const ham = (a, b) => { let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };
const frames = (platform, v) => {
  if (platform === 'youtube') { const f = F.youtube[v]; return f && f.hq2 ? ['hq1', 'hq2', 'hq3'].map((k) => (f[k] ? [f[k]] : null)) : null; }
  if (platform === 'dailymotion') { const f = F.dailymotion[v]?.frames; return f ? ['hq1', 'hq2', 'hq3'].map((k) => f[k]) : null; }
  return null;
};
const seconds = (platform, v, minutes) => (platform === 'youtube' ? H[v]?.seconds : F.dailymotion[v]?.duration) || (minutes ? minutes * 60 : null);
const compare = (pa, va, pb, vb) => {
  const A = frames(pa, va), B = frames(pb, vb); if (!A || !B) return null;
  return A.map((xs, i) => { const ys = B[i]; if (!xs || !ys) return null; const a = xs.filter((x) => x[1] >= 12), b = ys.filter((x) => x[1] >= 12); if (!a.length || !b.length) return 'flat'; return Math.min(...a.flatMap((x) => b.map((y) => ham(x[0], y[0])))); });
};
// Catalogue records have no video frames: decided on their own metadata (see research/SOURCES.md round 28).
const MANUAL = {
  tt14990030: [3, 'IMDb: 2022 Netflix film (Samuel, 111 min); the BTAtv upload is 98 min from 2021 with no synopsis: different films'],
  'snaija-tubi-100064942': [3, 'Tubi credits Temitope Adeeko, Uche Montana (122 min); the upload credits Chinenye Nnebe, Ray Emodi, Sonia Uche (113 min): different films'],
  'snaija-tubi-100050326': [2, 'Same title and 152 min on both, no frames or cast on the upload: likely, not established'],
  'snaija-tmdb-movie-1400530': [2, 'TMDB record carries the same channel boilerplate as the upload (probably made from it) but no runtime: likely, not established'],
  tt25573976: [5, 'IMDb 2023 (93 min) vs a 2026 upload (95 min) with no synopsis: cannot tell'],
  'snaija-tmdb-movie-689793': [5, 'TMDB 2017 (108 min) vs a 2019 upload (109 min) with boilerplate only: cannot tell'],
  'snaija-tmdb-movie-686023': [5, 'TMDB 2019 (100 min) vs a 2020 upload (100 min), no synopsis: cannot tell'],
};
const DIFFERENT = {
  'snaija-yt-in-her-shoes-2026-2': 'plots conflict: Uchenna Mbunabo\'s is about Ini, only child of a working-class couple (Dera Osadebe, Majid Michel, Ego Nwosu); AFOREVO MAX\'s about a woman mistreated in the mansion her father built',
  'snaija-yt-crazy-love-2025': 'BTAtv uploaded its Crazy Love in Feb 2022; the other is a 2025 production (Chinenye Nnebe, Victory Michael): a film cannot be uploaded before it was made',
};
const NAMES = { 1: 'confirmed same film', 2: 'likely same, not established', 3: 'different films', 4: 'different cuts of the same film', 5: 'unable to determine' };
const rows = [];
for (const m of L) {
  const a = m.home, b = m.absorbed;
  if (MANUAL[a.id]) { rows.push({ home: a.id, absorbed: b.id, name: a.name, channels: [a.channel, b.channel], cls: MANUAL[a.id][0], why: MANUAL[a.id][1] }); continue; }
  // Dailymotion frames (filmstrip) do not line up in time with YouTube's automatic frames: the positive control
  // (RealnollyTV's own cross-posts) found matches at inconsistent positions, so frames across the two platforms are
  // not valid evidence. Exact part durations are recorded (a file fingerprint) but are not the agreed standard.
  if (a.platform !== b.platform || a.platform === 'dailymotion') {
    const fp = []; for (const x of a.parts) { const y = b.parts.find((p) => p.part === x.part); if (!y) continue; const sa = seconds(a.platform, x.videoId, x.minutes), sb = seconds(b.platform, y.videoId, y.minutes); if (sa && sb) fp.push(Math.abs(sa - sb)); }
    rows.push({ home: a.id, absorbed: b.id, name: a.name, channels: [a.channel, b.channel], platforms: [a.platform, b.platform], reason: m.reason, cls: 5,
      why: 'no comparable frames (Dailymotion filmstrip vs YouTube frames do not align in time)', durationFingerprint: { partsCompared: fp.length, allWithin2s: fp.length > 0 && fp.every((d) => d <= 2), partsWithin2s: fp.filter((d) => d <= 2).length } });
    continue;
  }
  const pairs = [];
  const partsA = a.parts.length ? a.parts : [], partsB = b.parts.length ? b.parts : [];
  for (const x of partsA) for (const y of partsB) {
    const sa = seconds(a.platform, x.videoId, x.minutes), sb = seconds(b.platform, y.videoId, y.minutes);
    if (!sa || !sb || Math.abs(sa - sb) > 0.15 * Math.max(sa, sb)) continue;
    if (partsA.length > 1 && partsB.length > 1 && x.part !== y.part) continue;
    const f = compare(a.platform, x.videoId, b.platform, y.videoId); if (!f) continue;
    const n = f.filter((d) => typeof d === 'number');
    pairs.push({ a: x.videoId, b: y.videoId, partA: x.part, partB: y.part, dRuntimePct: +(100 * Math.abs(sa - sb) / Math.max(sa, sb)).toFixed(1), frames: f, close: n.filter((d) => d <= 10).length, far: n.filter((d) => d >= 20).length, measured: n.length });
  }
  const strong = pairs.filter((p) => p.close >= 2 && p.dRuntimePct <= 2), cut = pairs.filter((p) => p.close >= 2 && p.dRuntimePct > 2);
  const contra = pairs.filter((p) => p.close === 0 && p.far >= 2), weak = pairs.filter((p) => p.close === 1);
  let cls;
  if (!pairs.length) cls = 5;
  else if ((strong.length || cut.length) && contra.length) cls = 5;
  else if (strong.length) cls = 1;
  else if (cut.length) cls = 4;
  // Clearly different frames prove different films only with other evidence: with running times ~1-3% apart the
  // 25/50/75% frames of one film can land on different scenes (a longer intro shifts them). So class 3 needs a
  // conflicting plot or an impossible date (DIFFERENT below); otherwise it is "unable to determine".
  else if (contra.length && !weak.length) cls = DIFFERENT[b.id] || DIFFERENT[a.id] ? 3 : 5;
  else if (weak.length && !contra.length) cls = 2;
  else cls = 5;
  rows.push({ home: a.id, absorbed: b.id, name: a.name, channels: [a.channel, b.channel], platforms: [a.platform, b.platform], reason: m.reason, descriptionOverlap: m.descriptionOverlap, cls, pairs, why: DIFFERENT[b.id] || DIFFERENT[a.id] || undefined });
}
const tally = Object.fromEntries([1, 2, 3, 4, 5].map((k) => [NAMES[k], rows.filter((r) => r.cls === k).length]));
fs.writeFileSync(path.join(root, 'research', 'identity', 'legacy-classified.json'), JSON.stringify({ tally, rows }, null, 1));
console.log(tally);
const by = {}; for (const r of rows) { const k = `${(r.platforms || ['catalogue']).join('-')} ${r.cls}`; by[k] = (by[k] || 0) + 1; } console.log(by);
