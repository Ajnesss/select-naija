// Cross-channel re-uploads: Nigerian Movies Plus vs AFOREVO STAGE / AFOREVO MAX (same distributor), offline.
// Evidence: research/identity/nmp-evidence.json and aforevo-evidence-v2.json (same frame method: YouTube's automatic
// frames at 25/50/75%, black bars trimmed, 64-bit dHash). Candidates come from running time, not titles:
//  - upload vs upload with running times within 5% (same positions compared; cross-position matches recorded);
//  - one channel's complete upload vs the other channel's two parts adding up to it (within 5%): the whole film's 25%
//    frame is part 1's 50% frame and its 75% frame is part 2's 50% frame.
// Merge standard (unchanged): 2+ frames within 10 bits, directly between the kept entry and each member; runtime
// within 2% = same film, 2–5% = a different cut. Everything else is classified and left apart.
const fs = require('fs');
const path = require('path');
const { verdict, hamming, CLOSE, crossChannelClass } = require('./frames');
const { castsConflict } = require('./alternate-features');
const { loadData } = require('../src/data');
const root = path.join(__dirname, '..');
const NMP = 'Nigerian Movies Plus'; const AF = ['AFOREVO STAGE', 'AFOREVO MAX TV'];
const ev = {}; for (const f of ['nmp-evidence.json', 'aforevo-evidence-v2.json']) { const j = require(`../research/identity/${f}`); Object.assign(ev, { images: { ...(ev.images || {}), ...j.images }, meta: { ...(ev.meta || {}), ...j.meta } }); }
const H = require('../data/youtube-health.json').videos;
const data = loadData(path.join(root, 'data'));
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles.filter((t) => t.type === 'movie' && [NMP, ...AF].includes(t.channelName));
const K = ['hq1', 'hq2', 'hq3'];
const fr = (v) => (ev.images[v]?.hq2 ? K.map((k) => ev.images[v][k]) : null);
const usable = (x) => x && x[1] >= 12;
const cast = (v) => { const d = `${ev.meta[v]?.title || ''}\n${ev.meta[v]?.description || ''}`; const out = new Set(); for (const m of d.matchAll(/(?:starring|staring|cast)\s*[:;-]?\s*([^\n#]{4,200})/gi)) for (const n of m[1].split(/\s*(?:,|&|\/|\band\b|\|)\s*/)) { const x = n.trim().toLowerCase(); if (/^[a-z]+(?:[ -][a-z]+){1,2}$/.test(x)) out.add(x); } return out; };
// Generic frames: close to frames of 3+ different entries (dark scenes, channel cards). Index by first 16 bits for speed.
const homeOf = new Map(); const items = [];
for (const t of yt) {
  const home = data.alias.get(t.id) || t.id;
  const parts = (t.parts || []).map((p) => ({ v: p.videoId, part: p.part, m: p.minutes }));
  const alts = (t.alternates || []).flatMap((a) => a.parts.map((p) => ({ v: p.videoId, part: p.part, m: p.minutes })));
  for (const u of [...parts, ...alts]) { homeOf.set(u.v, home); const s = H[u.v]?.seconds || u.m * 60; if (fr(u.v)) items.push({ ...u, s, home, ch: t.channelName, nParts: parts.length, side: t.channelName === NMP ? 'N' : 'A' }); }
}
const allFrames = items.flatMap((x) => K.map((k, i) => (usable(fr(x.v)[i]) ? { h: fr(x.v)[i][0], home: x.home } : null)).filter(Boolean));
const genericCache = new Map();
const generic = (h) => { if (!genericCache.has(h)) genericCache.set(h, new Set(allFrames.filter((f) => hamming(f.h, h) <= CLOSE).map((f) => f.home)).size >= 4); return genericCache.get(h); };
const crossPos = (a, b) => { let n = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j && usable(a[i]) && usable(b[j]) && hamming(a[i][0], b[j][0]) <= CLOSE) n++; return n; };
const poster = (a, b) => { const x = ev.images[a]?.hqdefault, y = ev.images[b]?.hqdefault; return usable(x) && usable(y) ? hamming(x[0], y[0]) : null; };
// 1. upload vs upload (same-length window)
const N = items.filter((x) => x.side === 'N').sort((a, b) => a.s - b.s), A = items.filter((x) => x.side === 'A').sort((a, b) => a.s - b.s);
let compared = 0; const pairs = new Map();
const keep = (k, rec) => { const p = pairs.get(k); if (!p || rec.close > p.close || (rec.close === p.close && rec.runtimePct < p.runtimePct)) pairs.set(k, rec); };
let lo = 0;
for (const n of N) {
  while (lo < A.length && A[lo].s < n.s * 0.95) lo++;
  for (let j = lo; j < A.length && A[j].s <= n.s * 1.05; j++) {
    const a = A[j]; if (n.home === a.home) continue;
    if (n.nParts > 1 && a.nParts > 1 && n.part !== a.part) continue;
    compared++;
    const r = verdict(fr(n.v), fr(a.v), n.s, a.s);
    const cp = crossPos(fr(n.v), fr(a.v));
    if (r.close < 1 && cp < 1) continue;
    const matched = r.distances.map((d, i) => (typeof d === 'number' && d <= CLOSE ? i : -1)).filter((i) => i >= 0);
    const distinct = matched.filter((i) => !generic(fr(n.v)[i][0]) && !generic(fr(a.v)[i][0])).length;
    keep([n.home, a.home].sort().join('|'), { kind: 'upload', n: n.v, a: a.v, nCh: n.ch, aCh: a.ch, close: r.close, distinct, crossPos: cp, runtimePct: +(100 * Math.abs(n.s - a.s) / Math.max(n.s, a.s)).toFixed(2), poster: poster(n.v, a.v), castConflict: castsConflict(cast(n.v), cast(a.v)), sharedCast: [...cast(n.v)].filter((x) => cast(a.v).has(x)).length, castKnown: cast(n.v).size >= 2 && cast(a.v).size >= 2 });
  }
}
// 2. complete upload vs two parts on the other channel
const twoPart = new Map(); for (const x of items) if (x.nParts === 2) { if (!twoPart.has(x.home + x.ch)) twoPart.set(x.home + x.ch, {}); twoPart.get(x.home + x.ch)[x.part] = x; }
let splitCompared = 0;
for (const pp of twoPart.values()) {
  const p1 = pp[1], p2 = pp[2]; if (!p1 || !p2) continue;
  const total = p1.s + p2.s;
  for (const w of items.filter((x) => x.side !== p1.side && x.nParts === 1 && Math.abs(x.s - total) <= 0.05 * total)) {
    splitCompared++;
    const W = fr(w.v); const d = [usable(W[0]) && usable(fr(p1.v)[1]) ? hamming(W[0][0], fr(p1.v)[1][0]) : null, usable(W[2]) && usable(fr(p2.v)[1]) ? hamming(W[2][0], fr(p2.v)[1][0]) : null];
    const close = d.filter((x) => x != null && x <= CLOSE).length; if (!close) continue;
    const distinctSplit = [d[0] != null && d[0] <= CLOSE && !generic(W[0][0]), d[1] != null && d[1] <= CLOSE && !generic(W[2][0])].filter(Boolean).length;
    const [nv, av] = w.side === 'N' ? [w, p1] : [p1, w];
    keep([w.home, p1.home].sort().join('|'), { kind: 'whole-vs-parts', n: nv.v, a: av.v, nCh: nv.ch, aCh: av.ch, close, distinct: distinctSplit, crossPos: 0, runtimePct: +(100 * Math.abs(w.s - total) / Math.max(w.s, total)).toFixed(2), poster: poster(w.v, p1.v), castConflict: castsConflict(cast(w.v), cast(p1.v)) });
  }
}
const classOf = crossChannelClass; // scripts/frames.js
const NAMES = { same: 'confirmed same film', cut: 'different cut of the same film', different: 'confirmed different film', likely: 'likely same film', unable: 'unable to determine' };
const byHome = new Map(yt.map((t) => [data.alias.get(t.id) || t.id, t]));
const rows = [...pairs.entries()].map(([k, p]) => ({ entries: k.split('|'), names: k.split('|').map((id) => data.byId.get(id)?.name), ...p, cls: classOf(p) }));
// Star groups around a kept entry: AFOREVO MAX names the film and cast; then Nigerian Movies Plus ("Short: subtitle"); then STAGE.
const rank = (id) => { const ch = byHome.get(id)?.channelName; return ch === 'AFOREVO MAX TV' ? 0 : ch === NMP ? 1 : 2; };
const linked = rows.filter((r) => r.cls === 'same' || r.cls === 'cut');
const adj = new Map(); for (const r of linked) for (const [x, y] of [r.entries, [...r.entries].reverse()]) { if (!adj.has(x)) adj.set(x, new Set()); adj.get(x).add(y); }
const done = new Set(); const groups = [];
for (const id of [...adj.keys()].sort((a, b) => rank(a) - rank(b) || adj.get(b).size - adj.get(a).size)) {
  if (done.has(id)) continue;
  const members = [...adj.get(id)].filter((x) => !done.has(x)); if (!members.length) continue;
  done.add(id); members.forEach((m) => done.add(m));
  const ev2 = members.map((m) => rows.find((r) => r.entries.includes(id) && r.entries.includes(m)));
  groups.push({ keep: id, titles: [id, ...members], evidence: 'frames', note: `cross-channel re-upload (${ev2.map((r) => `${r.cls}, ${r.kind}, ${r.close} frames, runtime ${r.runtimePct}%`).join('; ')})` });
}
const tally = Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [n, rows.filter((r) => r.cls === k).length]));
fs.writeFileSync(path.join(root, 'research', 'identity', 'xchannel-classified.json'), JSON.stringify({ compared, splitCompared, tally, groups, rows }, null, 1));
const file = path.join(root, 'data', 'same-film.json'); const cur = JSON.parse(fs.readFileSync(file, 'utf8'));
cur.groups = [...cur.groups.filter((g) => !/^cross-channel re-upload/.test(g.note || '')), ...groups];
fs.writeFileSync(file, JSON.stringify(cur, null, 1));
const vidsByCh = {}; for (const x of items) vidsByCh[x.ch] = (vidsByCh[x.ch] || 0) + 1;
console.log({ uploadsWithFrames: vidsByCh, uploadPairsCompared: compared, wholeVsPartsCompared: splitCompared, entryPairsWithAFrameMatch: rows.length, ...tally, mergeGroups: groups.length, entriesAbsorbed: groups.reduce((n, g) => n + g.titles.length - 1, 0) });
