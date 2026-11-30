// Classifies every same-channel "another upload" alternate (offline). Inputs: data/youtube.json (current parse),
// research/identity/{legacy-frames,alternate-evidence,alternate-pairs}.json (evidence; original 1,660 pairs).
// Output: research/identity/alternate-classified.json and data/different-uploads.json (alternates to split off).
const fs = require('fs');
const path = require('path');
const { prepare, features, frames } = require('./alternate-features');
const { hamming } = require('./frames');
const root = path.join(__dirname, '..');
// Classify the grouping as parsed, before any split this file causes (CLASSIFY_FROM: a youtube.json built without it).
const titles = JSON.parse(fs.readFileSync(process.env.CLASSIFY_FROM || path.join(root, 'data', 'youtube.json'), 'utf8')).titles;
const original = require('../research/identity/alternate-pairs.json');
const F = require('../research/identity/legacy-frames.json').youtube;
const E = require('../research/identity/alternate-evidence.json');
// Where each original alternate is now (after the 0.18.0 parsing fixes).
const where = new Map();
for (const t of titles) {
  for (const p of t.parts || []) where.set(p.videoId, { title: t.id, as: 'part', part: p.part, type: t.type });
  for (const e of t.episodes || []) { where.set(e.videoId, { title: t.id, as: 'episode', type: t.type }); for (const o of e.alternates || []) where.set(o.videoId, { title: t.id, as: 'episode-alternate', type: t.type }); }
  for (const a of t.alternates || []) for (const p of a.parts) if (!where.has(p.videoId) || where.get(p.videoId).as !== 'part') where.set(p.videoId, { title: t.id, as: a.label === 'another upload' ? 'alternate' : a.label, part: p.part, type: t.type });
}
// Current alternate pairs.
const pairs = [];
for (const t of titles.filter((t) => t.type === 'movie')) for (const a of (t.alternates || []).filter((a) => a.label === 'another upload')) {
  const ap = a.parts[0]; const pp = (t.parts || []).find((p) => p.part === ap.part); if (pp) pairs.push({ title: t.id, channel: t.channelName, part: ap.part, primary: pp.videoId, alternate: ap.videoId });
}
prepare(pairs, (p) => p.channel);
// A frame is generic when it is also close to frames of 2+ other films (dark scenes, channel bumpers).
const all = []; const filmOf = new Map(pairs.flatMap((p) => [[p.primary, p.title], [p.alternate, p.title]]));
for (const [vid, f] of Object.entries(F)) for (const k of ['hq1', 'hq2', 'hq3']) if (f?.[k] && f[k][1] >= 12) all.push({ vid, h: f[k][0] });
const genericFrame = (h, a, b) => new Set(all.filter((x) => x.vid !== a && x.vid !== b && hamming(x.h, h) <= 10).map((x) => filmOf.get(x.vid) || x.vid)).size >= 2;
const NAMES = { 1: 'confirmed same film', 2: 'likely same', 3: 'confirmed different film', 4: 'different cut of the same film', 5: 'unable to determine' };
const rows = pairs.map((p) => {
  const f = features(p);
  const fa = frames(p.primary), fb = frames(p.alternate);
  const i = f.distances.findIndex((d) => typeof d === 'number' && d <= 10);
  const oneDistinct = f.frames === 'one-frame' && i >= 0 && !genericFrame(fa[i][0], p.primary, p.alternate);
  const samePoster = f.poster != null && f.poster <= 6;
  let cls, basis;
  if (f.frames === 'same') { cls = 1; basis = '2+ frames, runtime within 2%'; }
  else if (f.frames === 'same-frames-runtime-differs') { cls = f.sharedCast === 0 ? 5 : 4; basis = '2+ frames, runtime 2-5% apart'; }
  else if (f.sharedCast === 0) { cls = 3; basis = `credited casts do not overlap (${f.castA.slice(0, 3).join(', ')} vs ${f.castB.slice(0, 3).join(', ')})`; }
  // Two full casts of 5+ names sharing at most one actor: two productions (0 of the confirmed same-film pairs).
  else if (f.castA.length >= 5 && f.castB.length >= 5 && f.castA.filter((x) => f.castB.includes(x)).length <= 1) { cls = 3; basis = `5+ credited names each, at most one shared (${f.castA.slice(0, 2).join(', ')} vs ${f.castB.slice(0, 2).join(', ')})`; }
  else if (samePoster && oneDistinct) { cls = 1; basis = 'identical poster + one distinctive frame'; }
  else if (samePoster || oneDistinct) { cls = 2; basis = samePoster ? 'identical poster only' : 'one distinctive frame only'; }
  else { cls = 5; basis = f.frames === 'no-evidence' ? 'no frames' : f.frames === 'one-frame' ? 'one generic frame' : 'frames differ, no conflicting credits'; }
  return { ...f, cls, basis };
});
const tally = Object.fromEntries([1, 2, 3, 4, 5].map((k) => [NAMES[k], rows.filter((r) => r.cls === k).length]));
// Original 1,660: what happened to each.
const now = new Map(rows.map((r) => [r.alternate, r]));
const fate = {};
for (const p of original) {
  const r = now.get(p.alternate); const w = where.get(p.alternate);
  const k = r ? `still an alternate: ${NAMES[r.cls]}` : !w ? 'not found (!)' : w.as === 'part' ? 'now its own part (parsing fix)' : w.as.startsWith('episode') ? 'now a series episode (parsing fix)' : `now: ${w.as}`;
  fate[k] = (fate[k] || 0) + 1;
}
const split = rows.filter((r) => r.cls === 3).map((r) => ({ title: r.title, videoId: r.alternate, basis: r.basis }));
fs.writeFileSync(path.join(root, 'research', 'identity', 'alternate-classified.json'), JSON.stringify({ tally, fate, rows }, null, 1));
fs.writeFileSync(path.join(root, 'data', 'different-uploads.json'), `${JSON.stringify({ about: 'Same-channel uploads grouped as "another upload" that are different films (credited casts do not overlap; scripts/classify-alternates.js). Each becomes its own entry.', uploads: split }, null, 1)}\n`);
console.log('current alternates', rows.length, tally);
console.log('original 1,660:', fate);
console.log('basis of confirmed:', rows.filter((r) => r.cls === 1).reduce((o, r) => ((o[r.basis] = (o[r.basis] || 0) + 1), o), {}));
