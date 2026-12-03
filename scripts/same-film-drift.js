#!/usr/bin/env node
'use strict';
// Offline audit: every frame-evidence group in data/same-film.json was made from a direct frame match (2+ of 3 frames
// within 10 bits) between an upload of the kept entry and an upload of each member. Groups are keyed by entry ID, and
// an entry ID can later hold a different upload (AFOREVO STAGE reuses one plot-summary title for several films, and
// only the longest upload keeps the entry). This lists members for which no current upload pair still matches.
// Uploads never frame-hashed cannot be judged and are reported separately, not as drift.
const fs = require('fs');
const path = require('path');
const { verdict } = require('./frames');
const root = path.join(__dirname, '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const F = {};
for (const f of fs.readdirSync(path.join(root, 'research', 'identity'))) {
  if (!/frames\.json$|evidence(-v2)?\.json$/.test(f)) continue;
  const j = read(`research/identity/${f}`);
  for (const src of [j, j.youtube, j.videos, j.images, j.hashes].filter((x) => x && typeof x === 'object')) {
    for (const [id, v] of Object.entries(src)) if (v && (Array.isArray(v.hq1) || Array.isArray(v.hq2) || Array.isArray(v.hq3))) (F[id] = F[id] || []).push(v);
  }
}
// Every stored hash set of an upload counts (hash runs differ slightly); a pair matches if any two sets match.
const sets = (v) => F[v].map((x) => ({ frames: ['hq1', 'hq2', 'hq3'].map((k) => (Array.isArray(x[k]) ? x[k] : null)), seconds: x.duration }));
const pairMatches = (v, w) => sets(v).some((a) => sets(w).some((b) => verdict(a.frames, b.frames, a.seconds, b.seconds).close >= 2));
const titles = new Map([...read('data/youtube.json').titles, ...(fs.existsSync(path.join(root, 'data/dailymotion.json')) ? read('data/dailymotion.json').titles : [])].map((t) => [t.id, t]));
const uploads = (t) => [...new Set([...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))])];
// A member may itself be the kept entry of another group (an AFOREVO STAGE pair), and a cross-channel group can match
// it through an upload it absorbed: judge an entry by every upload it serves.
const groupsAll = read('data/same-film.json').groups;
const served = (id, seen = new Set()) => {
  if (seen.has(id)) return [];
  seen.add(id);
  const t = titles.get(id);
  const own = t ? uploads(t) : [];
  const absorbed = groupsAll.filter((g) => g.keep === id).flatMap((g) => g.titles.filter((x) => x !== id).flatMap((x) => served(x, seen)));
  return [...new Set([...own, ...absorbed])];
};
const rows = [];
for (const g of groupsAll.filter((x) => x.evidence === 'frames')) {
  const keep = titles.get(g.keep);
  if (!keep) continue;
  for (const id of g.titles) {
    if (id === g.keep) continue;
    const t = titles.get(id);
    if (!t) continue;
    const a = served(g.keep, new Set([id])).filter((v) => F[v]); const b = served(id, new Set([g.keep])).filter((v) => F[v]);
    if (!a.length || !b.length) { rows.push({ keep: g.keep, member: id, status: 'unhashed', uploads: uploads(t) }); continue; }
    const match = a.some((v) => b.some((w) => pairMatches(v, w)));
    rows.push({ keep: g.keep, member: id, status: match ? 'match' : 'drift', uploads: uploads(t) });
  }
}
const count = (s) => rows.filter((r) => r.status === s).length;
const out = { checkedAt: new Date().toISOString(), hashedUploads: Object.keys(F).length, members: rows.length, match: count('match'), drift: count('drift'), unhashed: count('unhashed'), driftRows: rows.filter((r) => r.status === 'drift'), unhashedRows: rows.filter((r) => r.status === 'unhashed') };
if (require.main === module) {
  fs.writeFileSync(path.join(root, 'reports', 'same-film-drift.json'), `${JSON.stringify(out, null, 1)}\n`);
  console.log(JSON.stringify({ ...out, driftRows: out.driftRows.map((r) => `${r.keep} <- ${r.member} [${r.uploads.join(',')}]`), unhashedRows: out.unhashedRows.length }, null, 1));
}
module.exports = { out };
