// Re-titled uploads on Nigerian Movies Plus (offline; evidence from research/identity/nmp-evidence.json).
// Entries are compared through their uploads (main parts and alternates) with running times within 5%.
// Merge only on the existing standard: an upload of each entry matches the kept entry's directly on 2+ of 3 frames
// (runtime within 2%: same film; 2–5%: a different cut of it). Everything else is classified and left apart.
const fs = require('fs');
const path = require('path');
const { verdict, hamming } = require('./frames');
const { castsConflict } = require('./alternate-features');
const root = path.join(__dirname, '..');
const NAME = 'Nigerian Movies Plus';
const ev = require('../research/identity/nmp-evidence.json');
const H = require('../data/youtube-health.json').videos;
const titles = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles.filter((t) => t.channelName === NAME && t.type === 'movie');
const fr = (v) => (ev.images[v]?.hq2 ? ['hq1', 'hq2', 'hq3'].map((k) => ev.images[v][k]) : null);
const secs = (v, min) => H[v]?.seconds || (min ? min * 60 : null);
const cast = (v) => { const d = `${ev.meta[v]?.title || ''}\n${ev.meta[v]?.description || ''}`; const out = new Set(); for (const m of d.matchAll(/(?:starring|staring|cast)\s*[:;-]?\s*([^\n#]{4,200})/gi)) for (const n of m[1].split(/\s*(?:,|&|\/|\band\b|\|)\s*/)) { const x = n.trim().toLowerCase(); if (/^[a-z]+(?:[ -][a-z]+){1,2}$/.test(x)) out.add(x); } return out; };
const uploads = (t) => [...(t.parts || []).map((p) => ({ v: p.videoId, m: p.minutes, part: p.part })), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => ({ v: p.videoId, m: p.minutes, part: p.part })))];
// Comparable uploads: single-part entries, or the same part number of multi-part entries.
const items = [];
for (const t of titles) for (const u of uploads(t)) { const s = secs(u.v, u.m); if (s && fr(u.v)) items.push({ t, ...u, s, single: (t.parts || []).length === 1 }); }
items.sort((a, b) => a.s - b.s);
const pairs = new Map(); // entryA|entryB → best evidence
for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length && items[j].s <= items[i].s * 1.05; j++) {
  const a = items[i], b = items[j];
  if (a.t.id === b.t.id) continue;
  if (!(a.single && b.single) && a.part !== b.part) continue;
  const r = verdict(fr(a.v), fr(b.v), a.s, b.s);
  if (r.close < 1) continue;
  const k = [a.t.id, b.t.id].sort().join('|');
  const pa = ev.images[a.v]?.hqdefault, pb = ev.images[b.v]?.hqdefault;
  const poster = pa && pb && pa[1] >= 12 && pb[1] >= 12 ? hamming(pa[0], pb[0]) : null;
  const rec = { a: a.v, b: b.v, close: r.close, runtimePct: +(100 * Math.abs(a.s - b.s) / Math.max(a.s, b.s)).toFixed(2), poster, castConflict: castsConflict(cast(a.v), cast(b.v)) };
  const prev = pairs.get(k); if (!prev || rec.close > prev.close || (rec.close === prev.close && rec.runtimePct < prev.runtimePct)) pairs.set(k, rec);
}
const classOf = (p) => (p.close >= 2 && !p.castConflict ? (p.runtimePct <= 2 ? 'same' : 'cut') : p.close >= 2 ? 'unable' : p.castConflict ? 'different' : p.close === 1 && p.poster != null && p.poster <= 6 ? 'likely' : 'unable');
const byId = new Map(titles.map((t) => [t.id, t]));
const rows = [...pairs.entries()].map(([k, p]) => ({ entries: k.split('|'), names: k.split('|').map((id) => byId.get(id).name), ...p, cls: classOf(p) }));
// Star groups around a kept entry: prefer the original "SHORT| subtitle" naming, then most parts, then earliest upload.
const linked = rows.filter((r) => r.cls === 'same' || r.cls === 'cut');
const adj = new Map(); for (const r of linked) for (const [x, y] of [r.entries, [...r.entries].reverse()]) { if (!adj.has(x)) adj.set(x, new Set()); adj.get(x).add(y); }
const firstUpload = (t) => Math.min(...uploads(t).map((u) => Date.parse(ev.meta[u.v]?.published || '2100')));
const order = (a, b) => (/: /.test(b.name) - /: /.test(a.name)) || (b.parts.length - a.parts.length) || (firstUpload(a) - firstUpload(b));
const done = new Set(); const groups = [];
for (const id of [...adj.keys()].map((x) => byId.get(x)).sort(order).map((t) => t.id)) {
  if (done.has(id)) continue;
  const members = [...adj.get(id)].filter((x) => !done.has(x));
  if (!members.length) continue;
  done.add(id); members.forEach((m) => done.add(m));
  groups.push({ keep: id, titles: [id, ...members], evidence: 'frames', note: 'Nigerian Movies Plus re-titled upload: 2+ of 3 automatic frames match the kept entry directly' });
}
const tally = rows.reduce((o, r) => ((o[r.cls] = (o[r.cls] || 0) + 1), o), {});
fs.writeFileSync(path.join(root, 'research', 'identity', 'nmp-classified.json'), JSON.stringify({ tally, groups, rows }, null, 1));
// data/same-film.json: replace this channel's frame groups, keep everything else.
const file = path.join(root, 'data', 'same-film.json'); const cur = JSON.parse(fs.readFileSync(file, 'utf8'));
const nmpIds = new Set(titles.map((t) => t.id));
cur.groups = [...cur.groups.filter((g) => !(g.evidence === 'frames' && g.titles.every((x) => nmpIds.has(x)))), ...groups];
fs.writeFileSync(file, JSON.stringify(cur, null, 1));
console.log({ comparableUploads: items.length, entryPairsWithAFrameMatch: rows.length, ...tally, mergeGroups: groups.length, entriesAbsorbed: groups.reduce((n, g) => n + g.titles.length - 1, 0) });
