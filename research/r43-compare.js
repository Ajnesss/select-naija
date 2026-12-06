#!/usr/bin/env node
'use strict';
// Research only (round 43): identity check of the 10 approval candidates' complete films against the existing catalogue
// (all approved YouTube channels), the related approved channels and each other. Offline: frame hashes from
// research/identity/*frames*.json (YouTube automatic frames at 25/50/75%, fixed 12.5% crop, 64-bit dHash), runtimes,
// credited cast and normalised titles. No merges; writes research/out/r43-identity.json.
// Classes (per pair): confirmed (2+ distinctive frames ≤10 bits, runtime ≤2%, casts not conflicting); probable
// (2+ distinctive frames, runtime 2–5% = different cut; or 2+ close frames one of them generic, runtime ≤2% and a
// shared credited actor); uncertain (one distinctive frame, or 2+ generic frames); different (2+ measured frames ≥20 bits).
const fs = require('fs');
const path = require('path');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { CLOSE, FAR, FLAT } = require('../scripts/frames');
const R = (...p) => path.join(__dirname, '..', ...p);
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// Fast 64-bit Hamming on hex strings (two 32-bit halves).
const pc = (x) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
const split = (h) => [parseInt(h.slice(0, 8), 16) >>> 0, parseInt(h.slice(8), 16) >>> 0];
const ham = (a, b) => pc((a[0] ^ b[0]) >>> 0) + pc((a[1] ^ b[1]) >>> 0);

// Frames pool.
const F = new Map();
for (const f of fs.readdirSync(R('research', 'identity'))) {
  if (!f.endsWith('.json')) continue;
  let d; try { d = J(R('research', 'identity', f)); } catch { continue; }
  const first = d && typeof d === 'object' && Object.values(d)[0];
  if (!first || typeof first !== 'object' || !('hq2' in first) || !('channel' in first)) continue;
  for (const [v, x] of Object.entries(d)) {
    if (!x.hq2 || F.has(v)) continue;
    F.set(v, ['hq1', 'hq2', 'hq3'].map((k) => (x[k] ? { h: split(x[k][0]), sd: x[k][1] } : null)));
  }
}

// Existing catalogue: every upload of every YouTube entry (parts, alternates, episodes) → entry.
const yt = J(R('data', 'youtube.json')).titles;
const home = new Map();
for (const t of yt) {
  const add = (v, role) => { if (v && !home.has(v)) home.set(v, { id: t.id, name: t.name, ch: t.channelName, type: t.type, role }); };
  for (const p of t.parts || []) add(p.videoId, 'main');
  for (const a of t.alternates || []) for (const p of a.parts || []) add(p.videoId, 'alternate');
  for (const e of t.episodes || []) add(e.videoId, 'episode');
}
const vids = J(R('data', 'youtube-videos.json'));
const meta = new Map();
for (const c of Object.values(vids)) for (const v of c.videos) meta.set(v.id, { s: v.duration, title: v.title, desc: v.description || '', ch: c.title, private: v.private });

// Candidates.
const inv = J(R('research', 'out', 'inventory.json'));
const classes = J(R('research', 'out', 'r40-classes.json'));
// Handle → channel id from the inventory itself (channels.json is overwritten by later lookups).
const lookup = {}; for (const [id, c] of Object.entries(inv)) if (c.handle) lookup[c.handle] = { id };
const candCh = Object.keys(classes.approve).map((h) => ({ handle: h, id: lookup[h].id, title: inv[lookup[h].id].title }));
for (const c of candCh) for (const v of inv[c.id].videos) meta.set(v.id, { s: v.duration, title: v.title, desc: v.description || '', ch: c.title, cand: c.handle, private: v.private });

const cast = (v) => {
  const m = meta.get(v) || {}; const out = new Set();
  const txt = `${m.title || ''}\n${(m.desc || '').slice(0, 1500)}`;
  const lists = [...txt.matchAll(/(?:starring|staring|cast|ft\.?|featuring)\s*[:;-]?\s*([^\n#]{4,240})/gi)].map((x) => x[1]);
  const t = m.title || ''; const seg = t.split(/\s[-|–]\s|\|/).slice(1).join(',');
  if (seg) lists.push(seg);
  for (const l of lists) for (const n of l.split(/\s*(?:,|&|\/|\band\b|\|)\s*/)) {
    const x = n.replace(/\(.*?\)|\d{4}.*$|latest.*$|nigerian.*$|nollywood.*$|full movie.*$/gi, '').trim().toLowerCase();
    if (/^[a-z'.]+(?:[ -][a-z'.]+){1,2}$/.test(x)) out.add(x);
  }
  return out;
};
const norm = (s) => String(s || '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').split(/\s[-|–—:;]\s|\s*\|\s*/)[0]
  .replace(/\b(full|new|latest|nollywood|nigerian|african|yoruba|movies?|film|hd|20\d\d)\b/g, ' ').replace(/[^a-z0-9]/g, '');

// Comparison pool: every hashed upload with a runtime.
const pool = [...F.keys()].filter((v) => meta.get(v)?.s).map((v) => ({ v, s: meta.get(v).s, cand: meta.get(v).cand })).sort((a, b) => a.s - b.s);
const allFrames = []; for (const p of pool) for (const fr of F.get(p.v)) if (fr && fr.sd >= FLAT) allFrames.push({ h: fr.h, v: p.v });
const genericMemo = new Map();
const generic = (fr) => { const k = fr.h.join(':'); if (!genericMemo.has(k)) { const owners = new Set(); for (const x of allFrames) if (ham(x.h, fr.h) <= CLOSE) { owners.add(home.get(x.v)?.id || x.v); if (owners.size >= 5) break; } genericMemo.set(k, owners.size >= 5); } return genericMemo.get(k); };

function compare(a, b) {
  const A = F.get(a), B = F.get(b); let close = 0, distinct = 0, far = 0, measured = 0;
  for (let i = 0; i < 3; i++) {
    if (!A[i] || !B[i] || A[i].sd < FLAT || B[i].sd < FLAT) continue;
    measured++; const d = ham(A[i].h, B[i].h);
    if (d <= CLOSE) { close++; if (!generic(A[i]) && !generic(B[i])) distinct++; } else if (d >= FAR) far++;
  }
  const sa = meta.get(a).s, sb = meta.get(b).s; const pct = (100 * Math.abs(sa - sb)) / Math.max(sa, sb);
  const ca = cast(a), cb = cast(b); const shared = [...ca].filter((x) => cb.has(x));
  const castConflict = ca.size >= 2 && cb.size >= 2 && shared.length === 0;
  let cls;
  if (distinct >= 2 && !castConflict && pct <= 2) cls = 'confirmed';
  else if (distinct >= 2 && !castConflict && pct <= 5) cls = 'probable';
  else if (close >= 2 && pct <= 2 && shared.length) cls = 'probable';
  else if (distinct === 1 || close >= 2) cls = 'uncertain';
  else if (measured >= 2 && far >= 2) cls = 'different';
  else cls = 'no-evidence';
  return { a, b, close, distinct, far, measured, pct: Math.round(pct * 10) / 10, shared, castConflict, cls };
}

module.exports = { compare, F, meta, home, pool, J, R, generic };
if (require.main === module) {
const out = { channels: {}, films: [], sameTitleChecks: [] };
const rank = { confirmed: 4, probable: 3, uncertain: 2, different: 1, 'no-evidence': 0 };
for (const c of candCh) {
  const videos = inv[c.id].videos;
  const titles = buildTitles({ name: c.title, user: c.id, platform: 'youtube' }, videos, { idPrefix: 'r43' });
  const byId = new Map(videos.map((v) => [v.id, v]));
  const stat = { films: 0, incomplete: 0, series: 0, episodes: 0, newFilms: 0, dupConfirmed: 0, probable: 0, uncertain: 0, noFrames: 0, crossCandidate: 0, yoruba: 0, yorubaNew: 0, unavailable: videos.filter((v) => v.private || (v.status && v.status !== 'published')).length };
  for (const t of titles) {
    if (t.type === 'series') { stat.series++; stat.episodes += (t.episodes || []).length; continue; }
    if (t.partsMissing) { stat.incomplete++; continue; }
    stat.films++;
    const ups = (t.parts || []).map((p) => p.videoId);
    const v0 = byId.get(ups[0]) || {};
    const yo = /\byoruba\b/i.test(`${v0.title} ${(v0.description || '').slice(0, 800)}`);
    if (yo) stat.yoruba++;
    let best = null; const hits = [];
    if (!ups.every((u) => F.has(u))) stat.noFrames++;
    for (const u of ups) {
      if (!F.has(u)) continue;
      const s = meta.get(u).s; const w = Math.max(180, 0.05 * s);
      let lo = 0, hi = pool.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pool[m].s < s - w) lo = m + 1; else hi = m; }
      for (let i = lo; i < pool.length && pool[i].s <= s + w; i++) {
        const p = pool[i]; if (p.v === u || p.cand === c.handle) continue;
        if (!home.has(p.v) && !p.cand) continue; // only catalogue entries and other candidates
        const r = compare(u, p.v);
        if (rank[r.cls] >= 2) { const tgt = p.cand ? { candidate: p.cand, title: meta.get(p.v).title } : { entry: home.get(p.v).id, name: home.get(p.v).name, channel: home.get(p.v).ch, role: home.get(p.v).role }; hits.push({ ...r, target: tgt }); if (!best || rank[r.cls] > rank[best.cls]) best = { ...r, target: tgt }; }
      }
    }
    // Same-name check (titles alone never decide): report what the frames say for every same-name catalogue entry.
    const key = norm(t.name);
    if (key.length >= 4) for (const e of yt) if (norm(e.name) === key && e.type === 'movie') {
      const ev = (e.parts || []).filter((p) => F.has(p.videoId)).map((p) => F.has(ups[0]) ? compare(ups[0], p.videoId) : null).filter(Boolean)[0];
      out.sameTitleChecks.push({ channel: c.title, film: t.name, upload: ups[0], existing: e.id, existingChannel: e.channelName, result: ev ? ev.cls : 'no frames', pct: ev?.pct, close: ev?.close });
    }
    const status = !best ? 'new' : best.cls === 'confirmed' ? (best.target.candidate ? 'new (also on another candidate)' : 'duplicate') : best.cls;
    if (status === 'new') stat.newFilms++;
    else if (status.startsWith('new')) { stat.newFilms++; stat.crossCandidate++; }
    else if (status === 'duplicate') stat.dupConfirmed++;
    else if (status === 'probable') stat.probable++;
    else stat.uncertain++;
    if (yo && status.startsWith('new')) stat.yorubaNew++;
    out.films.push({ channel: c.title, handle: c.handle, name: t.name, uploads: ups, minutes: (t.parts || []).reduce((a, p) => a + (p.minutes || 0), 0), yoruba: yo, status, best, hits: hits.slice(0, 5) });
  }
  out.channels[c.handle] = { title: c.title, id: c.id, ...stat };
}
fs.writeFileSync(R('research', 'out', 'r43-identity.json'), `${JSON.stringify(out, null, 1)}\n`);
console.log('frames pool', F.size, '| comparison pool', pool.length);
console.table(Object.fromEntries(Object.entries(out.channels).map(([h, s]) => [h, { films: s.films, new: s.newFilms, dup: s.dupConfirmed, probable: s.probable, uncertain: s.uncertain, noFrames: s.noFrames, xCand: s.crossCandidate, yoruba: s.yoruba, yoNew: s.yorubaNew, series: s.series, eps: s.episodes, incomplete: s.incomplete, unavailable: s.unavailable }])));
}
