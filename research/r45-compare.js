// Round 45 (research only): identity check of the PROPOSED MRLATINTV and Anike Ami TV films (research/r45-proposed-rules.json)
// against the whole catalogue (data/youtube.json, incl. 0.23.0) and each other. Same rules as round 43 (r43-compare.js).
const fs = require('fs');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { compare, F, meta, home, pool } = require('./r43-compare');
const inv = require('./out/inventory.json');
const rules = require('./r45-proposed-rules.json').channels;
const IDS = { '@mrlatin1510': 'UCLgh90mrjuFP6ZMw09Fp2SA', '@anikeamitv': 'UCWmDPWdD8LyL-Pvc79lGGGg' };
const films = [];
for (const ch of rules) {
  const id = IDS[ch.handle];
  for (const v of inv[id].videos) meta.set(v.id, { s: v.duration, title: v.title, desc: v.description || '', ch: ch.name, cand: ch.handle });
  for (const t of buildTitles({ ...ch, user: id }, inv[id].videos, { idPrefix: 'r45' })) if (t.type === 'movie') films.push({ ch: ch.name, handle: ch.handle, t });
}
// Candidate uploads join the comparison pool (so the two channels are checked against each other too).
const extra = films.flatMap((f) => f.t.parts.map((p) => ({ v: p.videoId, s: meta.get(p.videoId).s, cand: f.handle }))).filter((x) => F.has(x.v));
const all = [...pool, ...extra];
const rank = { confirmed: 4, probable: 3, uncertain: 2 };
const out = [];
for (const f of films) {
  let best = null; const hits = [];
  for (const p of f.t.parts) {
    if (!F.has(p.videoId)) continue;
    const s = meta.get(p.videoId).s; const w = Math.max(180, 0.05 * s);
    for (const q of all) {
      if (q.v === p.videoId || q.s < s - w || q.s > s + w) continue;
      const sameFilm = f.t.parts.some((x) => x.videoId === q.v); if (sameFilm) continue;
      if (!home.has(q.v) && !q.cand) continue;
      const r = compare(p.videoId, q.v);
      if (!rank[r.cls]) continue;
      const target = home.has(q.v) ? { entry: home.get(q.v).id, name: home.get(q.v).name, channel: home.get(q.v).ch } : { candidate: q.cand, title: meta.get(q.v).title.slice(0, 70), video: q.v };
      hits.push({ ...r, target }); if (!best || rank[r.cls] > rank[best.cls]) best = { ...r, target };
    }
  }
  out.push({ channel: f.ch, name: f.t.name, parts: f.t.parts.map((p) => p.videoId), minutes: f.t.parts.reduce((a, p) => a + p.minutes, 0), hashed: f.t.parts.every((p) => F.has(p.videoId)), best, hits: hits.slice(0, 4) });
}
fs.writeFileSync(`${__dirname}/out/r45-identity.json`, JSON.stringify(out, null, 1));
const by = {}; for (const o of out) { const k = o.channel; by[k] = by[k] || { films: 0, clean: 0, confirmed: 0, probable: 0, uncertain: 0, notHashed: 0 }; by[k].films++; if (!o.hashed) by[k].notHashed++; if (!o.best) by[k].clean++; else by[k][o.best.cls]++; }
console.table(by);
for (const o of out) if (o.best || !o.hashed) console.log(o.best ? o.best.cls : 'NOT HASHED', '|', o.channel, '|', o.name, '->', o.best ? `${o.best.target.name || o.best.target.title} (${o.best.target.channel || o.best.target.candidate}) close ${o.best.close} distinct ${o.best.distinct} runtime ${o.best.pct}%` : o.parts.join(','));
