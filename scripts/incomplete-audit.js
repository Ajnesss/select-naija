// Classifies every incomplete film's missing parts using the stored upload lists (no API calls).
// private   – the missing part is in the uploader's list but private/unlisted/unpublished
// candidate – a public upload on the same channel parses to the same name and part but has not been joined
//             (e.g. too short to be accepted, or a trailer); it counts only once joined and verified playable.
//             Uploads on other channels are not candidates: channels split films differently (one channel's
//             "part 7" of ~35-minute parts is not another's part 7 of ~100-minute parts).
// notFound  – no upload of the missing part in any stored list
const fs = require('fs');
const { parseTitle, groupKey } = require('./discover-dailymotion.js');
const videos = require('../data/youtube-videos.json');
const titles = require('../data/youtube.json').titles;
const idx = new Map();
for (const [cid, c] of Object.entries(videos)) for (const v of c.videos) {
  let p; try { p = parseTitle(v.title); } catch { continue; }
  if (!p?.name || !p.part) continue;
  const k = `${groupKey(p.name).replace(/ /g, '')}|${p.part}`;
  if (!idx.has(k)) idx.set(k, []);
  idx.get(k).push({ id: v.id, channel: c.title, private: !!v.private || v.status !== 'published', title: v.title, duration: v.duration });
}
const rows = []; const tally = { films: 0, private: 0, candidate: 0, notFound: 0 };
for (const t of titles.filter((t) => t.type === 'movie' && t.partsMissing?.length)) {
  tally.films += 1; const key = groupKey(t.name).replace(/ /g, '');
  const per = t.partsMissing.map((n) => {
    const hits = (idx.get(`${key}|${n}`) || []).filter((h) => !t.parts.some((p) => p.videoId === h.id));
    const own = hits.filter((h) => h.channel === t.channelName);
    if (own.some((h) => h.private)) return { part: n, status: 'private' };
    const pub = own.filter((h) => !h.private && h.duration >= 12 * 60); // under 12 min: a trailer, not the part
    if (pub.length) return { part: n, status: 'candidate', uploads: pub.slice(0, 3) };
    return { part: n, status: 'notFound' };
  });
  // a film is classed by its weakest missing part: notFound > private > candidate
  const s = per.some((p) => p.status === 'notFound') ? 'notFound' : per.some((p) => p.status === 'private') ? 'private' : 'candidate';
  tally[s] += 1; rows.push({ id: t.id, name: t.name, channel: t.channelName, have: t.parts.map((p) => p.part), status: s, missing: per });
}
fs.writeFileSync('reports/incomplete.json', JSON.stringify({ generatedAt: new Date().toISOString(), tally, films: rows }, null, 1));
console.log(tally);
for (const r of rows.filter((r) => r.status === 'candidate')) console.log('CAND', r.name, '|', r.channel, r.have, '→', r.missing.map((m) => m.part + ':' + (m.uploads || []).map((u) => `${u.channel} "${u.title.slice(0, 60)}" ${Math.round(u.duration / 60)}m`).join(' / ')).join(' ; '));
