// Lists every film merge made by the same-name rule (data.mergeLog), with the evidence for each pair.
// Output: research/identity/legacy-merges.json (input for the frame fetch and the classification).
const fs = require('fs');
const path = require('path');
const { loadData } = require('../src/data');
const root = path.join(__dirname, '..');
const data = loadData(path.join(root, 'data'));
const src = new Map();
for (const f of ['youtube.json', 'dailymotion.json', 'faithstream.json', 'tubi.json', 'catalogue.json']) {
  const j = JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
  for (const t of j.titles || []) if (t.id && !src.has(t.id)) src.set(t.id, t);
}
const sameFilm = JSON.parse(fs.readFileSync(path.join(root, 'data', 'same-film.json'), 'utf8')).groups;
const frameVerified = new Set(sameFilm.flatMap((g) => g.titles));
const words = (s) => new Set(String(s || '').toLowerCase().replace(/https?:\S+/g, '').match(/[a-z]{4,}/g) || []);
const BOIL = words('subscribe channel nollywood nigerian movie movies latest full watch please like comment share notification realnollytv youtube part only place ghanaian ghallywood shows events trending enjoy thanks');
const overlap = (a, b) => { const A = [...words(a)].filter((w) => !BOIL.has(w)); const B = new Set([...words(b)].filter((w) => !BOIL.has(w))); return A.length < 4 || B.size < 4 ? null : +(A.filter((w) => B.has(w)).length / Math.min(A.length, B.size)).toFixed(2); };
const side = (id) => {
  const t = src.get(id) || data.byId.get(id) || {};
  const platform = /^snaija-yt-/.test(id) ? 'youtube' : /^snaija-dm-/.test(id) ? 'dailymotion' : /^snaija-fs/.test(id) ? 'faithstream' : /^tt\d/.test(id) ? 'imdb' : /^snaija-tmdb/.test(id) ? 'tmdb' : /^snaija-tubi/.test(id) ? 'tubi' : 'catalogue';
  return { id, platform, name: t.name, channel: t.channelName || t.sources?.all || null, year: t.year, runtime: t.runtime, cast: t.cast || [], description: (t.description || '').slice(0, 400),
    parts: (t.parts || []).map((p) => ({ part: p.part, videoId: p.videoId, minutes: p.minutes })), alternates: (t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId)) };
};
const merges = data.mergeLog.filter((m) => m.type === 'movie').map((m) => {
  const a = side(m.home), b = side(m.absorbed);
  return { home: a, absorbed: b, reason: m.reason, descriptionOverlap: overlap(a.description, b.description), sharedCast: a.cast.filter((c) => b.cast.includes(c)),
    // the rule predates frame matching (0.16.0); a pair is independently verified only if listed in data/same-film.json
    madeBy: 'same-name rule (pre-0.16.0)', verified: frameVerified.has(m.home) && frameVerified.has(m.absorbed) };
});
fs.writeFileSync(path.join(root, 'research', 'identity', 'legacy-merges.json'), JSON.stringify({ generatedAt: new Date().toISOString(), films: merges.length, series: data.mergeLog.filter((m) => m.type === 'series').length, merges }, null, 1));
const yt = new Set(), dm = new Set();
for (const m of merges) for (const s of [m.home, m.absorbed]) for (const v of [...s.parts.map((p) => p.videoId), ...s.alternates]) (s.platform === 'youtube' ? yt : s.platform === 'dailymotion' ? dm : new Set()).add(v);
fs.writeFileSync(path.join(root, 'research', 'identity', 'legacy-video-ids.json'), JSON.stringify({ youtube: [...yt], dailymotion: [...dm] }));
console.log({ filmMerges: merges.length, entriesAbsorbed: new Set(merges.map((m) => m.absorbed.id)).size, keptEntries: new Set(merges.map((m) => m.home.id)).size, alreadyVerified: merges.filter((m) => m.verified).length, youtubeVideos: yt.size, dailymotionVideos: dm.size });
