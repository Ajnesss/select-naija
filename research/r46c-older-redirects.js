// Round 46c (research only): the 11 older redirects that are not frame-confirmed (8 same-film groups with cast-based
// evidence, 3 series merged at load by name and episode lengths). Frames: YouTube automatic frames (round 43 method).
const fs = require('fs');
const { compare, F, meta } = require('./r43-compare');
const yv = JSON.parse(fs.readFileSync('data/youtube-videos.json', 'utf8'));
const vt = new Map(); for (const c of Object.values(yv)) for (const v of c.videos) { vt.set(v.id, v); if (!meta.has(v.id)) meta.set(v.id, { s: v.duration, title: v.title, desc: v.description || '' }); }
const raw = new Map([...JSON.parse(fs.readFileSync('data/youtube.json', 'utf8')).titles, ...JSON.parse(fs.readFileSync('data/dailymotion.json', 'utf8')).titles].map((t) => [t.id, t]));
const ev = (() => { try { return JSON.parse(fs.readFileSync('research/identity/evidence.json', 'utf8')).meta; } catch { return {}; } })();
const info = (v) => { const x = vt.get(v); const e = ev[v] || {}; return { v, min: x ? Math.round(x.duration / 60) : null, hashed: F.has(v), title: x ? x.title : null, desc: (e.description || (x && x.description) || '').replace(/\s+/g, ' ').slice(0, 300) }; };
const pairs = (as, bs) => { const out = []; for (const a of as) for (const b of bs) { if (!F.has(a) || !F.has(b)) { out.push({ a, b, cls: 'not hashed' }); continue; } const r = compare(a, b); out.push({ a, b, cls: r.cls, close: r.close, distinct: r.distinct, far: r.far, pct: r.pct }); } return out; };
const groups = JSON.parse(fs.readFileSync('data/same-film.json', 'utf8')).groups.filter((g) => g.evidence !== 'frames');
const out = [];
for (const g of groups) {
  const ids = g.titles; const [a, b] = ids.map((id) => raw.get(id));
  const ua = (a.parts || []).map((p) => p.videoId).concat((a.alternates || []).flatMap((x) => x.parts.map((p) => p.videoId)));
  const ub = (b.parts || []).map((p) => p.videoId).concat((b.alternates || []).flatMap((x) => x.parts.map((p) => p.videoId)));
  out.push({ kind: `same-film group (${g.evidence})`, ids, note: g.note, a: { id: a.id, channel: a.channelName, uploads: ua.map(info) }, b: { id: b.id, channel: b.channelName, uploads: ub.map(info) }, frames: pairs(ua, ub) });
}
for (const [x, y] of [['snaija-yt-muna-onye-2015', 'snaija-dm-muna-onye-2018'], ['snaija-yt-gidan-danger-2021-2', 'snaija-yt-gidan-danger-2021'], ['snaija-yt-ana-barin-halak-2021-2', 'snaija-yt-ana-barin-halak-2021']]) {
  const a = raw.get(x), b = raw.get(y);
  const key = (e) => `${e.season}:${e.episode}`; const bm = new Map((b.episodes || []).map((e) => [key(e), e]));
  const eps = (a.episodes || []).map((e) => { const o = bm.get(key(e)); const f = o ? pairs([e.videoId], [o.videoId])[0] : null; return { ep: key(e), a: e.videoId, aMin: e.minutes, b: o && o.videoId, bMin: o && o.minutes, frames: f && f.cls, close: f && f.close, distinct: f && f.distinct }; });
  out.push({ kind: 'series merged by name + episode lengths', ids: [x, y], a: { id: x, channel: a.channelName, firstEpisodeTitle: info(a.episodes[0].videoId).title, desc: info(a.episodes[0].videoId).desc }, b: { id: y, channel: b.channelName, firstEpisodeTitle: info(b.episodes[0].videoId).title, desc: info(b.episodes[0].videoId).desc }, episodes: eps });
}
fs.writeFileSync('research/out/r46c-older-redirects.json', JSON.stringify(out, null, 1));
for (const o of out) {
  console.log(`\n== ${o.ids.join(' | ')} [${o.kind}]`);
  if (o.frames) {
    for (const s of ['a', 'b']) for (const u of o[s].uploads) console.log(`  ${s} ${o[s].channel} ${u.v} ${u.min}m hashed:${u.hashed} | ${String(u.title).slice(0, 70)} | ${u.desc.slice(0, 120)}`);
    for (const f of o.frames) console.log(`  frames ${f.a}~${f.b}: ${f.cls} close ${f.close} distinct ${f.distinct} far ${f.far} runtime ${f.pct}%`);
  } else {
    console.log(`  a: ${o.a.channel} | ${o.a.firstEpisodeTitle} | ${o.a.desc.slice(0, 100)}`); console.log(`  b: ${o.b.channel} | ${o.b.firstEpisodeTitle} | ${o.b.desc.slice(0, 100)}`);
    const t = {}; for (const e of o.episodes) t[e.frames || 'no counterpart'] = (t[e.frames || 'no counterpart'] || 0) + 1; console.log('  episode frame verdicts', t);
    for (const e of o.episodes.slice(0, 4)) console.log(`   ${e.ep} ${e.a} ${e.aMin}m ~ ${e.b} ${e.bMin}m: ${e.frames} close ${e.close} distinct ${e.distinct}`);
  }
}
