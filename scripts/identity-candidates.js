// Builds candidate pairs for the identity audit (offline, no API calls).
// AFOREVO MAX films vs AFOREVO STAGE uploads with near-identical duration (±3 s),
// plus the Okiki Tv+ / Okiki Premium family merges.
const fs = require('fs');
const videos = require('../data/youtube-videos.json');
const titles = require('../data/youtube.json').titles;
const byName = n => Object.entries(videos).find(([, c]) => c.title === n);
const [, stage] = byName('AFOREVO STAGE');
const vidIndex = new Map();
for (const [cid, c] of Object.entries(videos)) for (const v of c.videos) vidIndex.set(v.id, { ...v, channel: c.title, channelId: cid });

const out = { aforevo: [], okiki: [] };
for (const t of titles.filter(t => t.channelName === 'AFOREVO MAX TV' && t.type === 'movie')) {
  for (const p of t.parts) {
    const mv = vidIndex.get(p.videoId); if (!mv) continue;
    const near = stage.videos.filter(s => Math.abs(s.duration - mv.duration) <= 3 && s.duration >= 1200);
    if (near.length) out.aforevo.push({ max: { id: mv.id, title: mv.title, duration: mv.duration, created: mv.created_time, titleId: t.id, name: t.name },
      stage: near.map(s => ({ id: s.id, title: s.title, duration: s.duration, created: s.created_time })) });
  }
}
// Okiki pairs: same name in both channels (the family merges)
const okp = titles.filter(t => t.channelName === 'Okiki Premium TV' && t.type === 'movie');
const okt = titles.filter(t => t.channelName === 'Okiki Tv+' && t.type === 'movie');
const key = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
for (const a of okt) { const b = okp.find(b => key(b.name) === key(a.name)); if (b) out.okiki.push({ plus: { name: a.name, videos: a.parts.map(p => p.videoId), runtime: a.runtime }, premium: { name: b.name, videos: b.parts.map(p => p.videoId), runtime: b.runtime } }); }
fs.writeFileSync('research/identity/candidates.json', JSON.stringify(out, null, 1));
const ids = new Set(); for (const c of out.aforevo) { ids.add(c.max.id); c.stage.forEach(s => ids.add(s.id)); } for (const c of out.okiki) [...c.plus.videos, ...c.premium.videos].forEach(i => ids.add(i));
fs.writeFileSync('research/identity/video-ids.txt', [...ids].join('\n') + '\n');
console.log('aforevo MAX videos with a STAGE duration match:', out.aforevo.length, '| single match:', out.aforevo.filter(c => c.stage.length === 1).length, '| okiki pairs:', out.okiki.length, '| videos to fetch:', ids.size);
