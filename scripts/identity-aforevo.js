// Identity audit for AFOREVO STAGE / AFOREVO MAX TV (offline; uses research/identity/*.json).
// Same film = at least 2 of YouTube's 3 automatic frames (25/50/75% of the video) match within 10 bits
// AND running times agree within 2%. Random pairs of different uploads match on one frame 0.03% of the time,
// so two matching frames is content evidence, not a runtime coincidence. Flat frames (black/title cards) are ignored.
const fs = require('fs');
const F = require('../research/identity/channel-frames.json');
const cand = require('../research/identity/candidates.json').aforevo;
const meta = require('../research/identity/evidence.json').meta;
const titles = require('../data/youtube.json').titles;
const ham = (a, b) => { let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };
const frameCmp = (a, b) => ['hq1', 'hq2', 'hq3'].map((k) => { const x = F[a]?.[k], y = F[b]?.[k]; if (!x || !y) return null; if (x[1] < 12 || y[1] < 12) return 'flat'; return ham(x[0], y[0]); });
const verdict = (a, b) => { const f = frameCmp(a, b); const n = f.filter((x) => typeof x === 'number'); return { f, close: n.filter((x) => x <= 10).length, far: n.filter((x) => x >= 20).length, measured: n.length }; };
const ids = Object.keys(F).filter((i) => F[i].hq2);
// union-find over all AFOREVO uploads (sorted by duration so only near-equal runtimes are compared)
ids.sort((a, b) => F[a].duration - F[b].duration);
const parent = new Map(ids.map((i) => [i, i])); const find = (i) => (parent.get(i) === i ? i : (parent.set(i, find(parent.get(i))), parent.get(i)));
let links = 0;
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length && F[ids[j]].duration <= F[ids[i]].duration * 1.02; j++) {
  if (verdict(ids[i], ids[j]).close >= 2) { parent.set(find(ids[j]), find(ids[i])); links++; }
}
const clusters = new Map(); for (const i of ids) { const r = find(i); if (!clusters.has(r)) clusters.set(r, []); clusters.get(r).push(i); }
const multi = [...clusters.values()].filter((c) => c.length > 1);
// catalogue entries (one per film title) for each upload
const titleOf = new Map(); for (const t of titles) if (t.type === 'movie') for (const p of t.parts || []) titleOf.set(p.videoId, t);
// classification of the MAX candidates
const words = (s) => new Set((String(s || '').toLowerCase().match(/[a-z]{4,}/g) || []));
const BOIL = words('subscribe notifications like button comment share movie movies nollywood nigerian latest channel enjoyed watch watching thanks support please full trending africa african drama romance stage aforevo turn hit bell video videos also more best new released focus bring very door step stay tune experience worth every moment online hello there entertainment don forget');
const syn = (a, b) => { const A = [...words(a)].filter((w) => !BOIL.has(w)); const B = new Set([...words(b)].filter((w) => !BOIL.has(w))); return A.length < 5 || B.size < 5 ? null : A.filter((w) => B.has(w)).length / Math.min(A.length, B.size); };
const rows = [];
for (const c of cand) {
  const a = c.max.id; const sc = c.stage.map((s) => ({ s, ...verdict(a, s.id) })).sort((x, y) => y.close - x.close);
  const best = sc[0];
  let cls;
  if (best.close >= 2) cls = 1; else if (best.close === 1 && best.far === 0) cls = 2;
  else if (sc.every((x) => x.measured >= 2 && x.close === 0)) cls = 3; else cls = 4;
  const ma = meta[a] || {}, mb = meta[best.s.id] || {};
  rows.push({ cls, max: { id: a, title: c.max.title }, stage: { id: best.s.id, title: best.s.title }, dSeconds: Math.abs(best.s.duration - c.max.duration), frames: best.f, synopsisOverlap: syn(ma.description, mb.description) });
}
const tally = [1, 2, 3, 4].map((k) => rows.filter((r) => r.cls === k).length);
// Merges. Each group is a star around one kept entry: an entry is merged only if one of its uploads matches one of
// the kept entry's uploads directly (2+ frames). Entries connected only through a third entry are not merged with
// it; they are grouped again among themselves by the same rule, or stay separate.
const entryVids = (t) => [...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))].filter((v) => F[v]);
const direct = (a, b) => entryVids(a).some((v) => entryVids(b).some((w) => verdict(v, w).close >= 2));
const prefer = (t) => (/AFOREVO MAX/.test(t.channelName) ? 0 : 1);
const order = (a, b) => prefer(a) - prefer(b) || (b.parts || []).length - (a.parts || []).length || String(a.uploadedAt).localeCompare(String(b.uploadedAt));
const sameFilm = [];
let absorbed = 0, crossChannel = 0, withinStage = 0, withinMax = 0, leftApart = 0;
for (const c of multi) {
  let pending = [...new Map(c.map((v) => titleOf.get(v)).filter(Boolean).map((t) => [t.id, t])).values()].sort(order);
  while (pending.length >= 2) {
    const [keep, ...rest] = pending;
    const members = rest.filter((t) => direct(keep, t));
    pending = rest.filter((t) => !members.includes(t));
    if (!members.length) { leftApart += 1; continue; }
    const ts = [keep, ...members]; const chans = new Set(ts.map((t) => t.channelName));
    absorbed += members.length;
    if (chans.size > 1) crossChannel += 1; else if (chans.has('AFOREVO STAGE')) withinStage += 1; else withinMax += 1;
    sameFilm.push({ keep: keep.id, titles: ts.map((t) => t.id), names: ts.map((t) => t.name), evidence: 'frames' });
  }
  if (pending.length === 1 && pending[0]) leftApart += 0;
}
fs.writeFileSync('research/identity/aforevo-classified.json', JSON.stringify({ tally: { confirmed: tally[0], likely: tally[1], different: tally[2], undetermined: tally[3] }, rows }, null, 1));
fs.writeFileSync('research/identity/aforevo-clusters.json', JSON.stringify(sameFilm, null, 1));
// data/same-film.json: hand-checked groups (non-frame evidence) kept as they are; frame groups regenerated.
{
  const file = 'data/same-film.json'; const cur = JSON.parse(fs.readFileSync(file, 'utf8'));
  cur.groups = [...cur.groups.filter((g) => g.evidence !== 'frames'), ...sameFilm.map((g) => ({ keep: g.keep, titles: g.titles, evidence: 'frames', note: '2+ of 3 automatic frames match the kept entry directly, runtime within 2%' }))];
  fs.writeFileSync(file, JSON.stringify(cur, null, 1));
}
console.log({ uploads: ids.length, frameLinks: links, clustersWith2plus: multi.length, mergeGroups: sameFilm.length, entriesAbsorbed: absorbed, crossChannel, withinStage, withinMax, entriesWithoutDirectMatchToKept: leftApart });
console.log('MAX candidates', rows.length, { confirmed: tally[0], likely: tally[1], different: tally[2], undetermined: tally[3] });
const conf = rows.filter((r) => r.cls === 1); console.log('confirmed: dSeconds max', Math.max(...conf.map((r) => r.dSeconds)), '| synopsis overlap ≥0.3:', conf.filter((r) => r.synopsisOverlap >= 0.3).length);
