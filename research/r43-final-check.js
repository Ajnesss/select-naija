// Release check (0.23.0): identity of every new entry built by discovery, compared upload by upload with every
// pre-existing catalogue upload (snapshot passed as argv[2]) and the other new channels. Same rules as r43-compare.js.
const fs = require('fs');
const { compare, F, meta, pool } = require('./r43-compare');
const before = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).titles;
const oldHome = new Map(); for (const t of before) for (const u of [...(t.parts || []), ...(t.alternates || []).flatMap((a) => a.parts), ...(t.episodes || [])]) if (u.videoId) oldHome.set(u.videoId, t);
const now = JSON.parse(fs.readFileSync(`${__dirname}/../data/youtube.json`, 'utf8')).titles;
const oldIds = new Set(before.map((t) => t.id));
const added = now.filter((t) => !oldIds.has(t.id));
const newHome = new Map(); for (const t of added) for (const u of [...(t.parts || []), ...(t.alternates || []).flatMap((a) => a.parts), ...(t.episodes || [])]) newHome.set(u.videoId, t);
const rank = { confirmed: 4, probable: 3, uncertain: 2 };
const out = [];
for (const t of added.filter((x) => x.type === 'movie')) {
  let best = null;
  for (const p of t.parts || []) {
    if (!F.has(p.videoId)) continue;
    const s = meta.get(p.videoId).s; const w = Math.max(180, 0.05 * s);
    for (const q of pool) {
      if (q.s < s - w || q.s > s + w || q.v === p.videoId) continue;
      const other = oldHome.get(q.v) || newHome.get(q.v);
      if (!other || other.id === t.id) continue;
      const r = compare(p.videoId, q.v);
      if (rank[r.cls] && (!best || rank[r.cls] > rank[best.cls])) best = { ...r, other: other.id, otherChannel: other.channelName, otherIsNew: !oldHome.has(q.v) };
    }
  }
  out.push({ id: t.id, channel: t.channelName, name: t.name, parts: (t.parts || []).length, hashed: (t.parts || []).every((p) => F.has(p.videoId)), best });
}
const by = {}; for (const o of out) { const k = o.channel; by[k] = by[k] || { films: 0, clean: 0, confirmed: 0, probable: 0, uncertain: 0, notHashed: 0 }; by[k].films++; if (!o.hashed) by[k].notHashed++; if (!o.best) by[k].clean++; else by[k][o.best.cls]++; }
console.table(by);
for (const o of out) if (o.best) console.log(o.best.cls, '|', o.channel, '|', o.name, '->', o.best.other, `(${o.best.otherChannel})`, o.best.close, 'frames', o.best.pct + '%');
fs.writeFileSync(`${__dirname}/out/r43-final-check.json`, JSON.stringify(out, null, 1));
