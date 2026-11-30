// Verifies the cross-channel merges and the three channels against the 0.19.0 baseline (server code, no network).
const fs = require('fs'); const path = require('path');
const { loadData } = require('../src/data'); const { buildStreams } = require('../src/streams'); const { queryCatalog } = require('../src/catalog');
const root = path.join(__dirname, '..');
const data = loadData(path.join(root, 'data'));
const H = require('../data/youtube-health.json').videos;
const base = require('../reports/xchannel-baseline-0.19.0.json');
const X = require('../research/identity/xchannel-classified.json');
(async () => {
  // 1. every baseline video still linked; every baseline stream still returned by its film (now possibly the kept entry)
  const homeNow = (id) => { let h = id; const seen = new Set(); while (data.alias.has(h) && !seen.has(h)) { seen.add(h); h = data.alias.get(h); } return h; };
  const cache = new Map(); const streamsOf = async (id) => { if (!cache.has(id)) cache.set(id, (await buildStreams('movie', id, data, { fallback: false })).map((s) => s.ytId).filter(Boolean)); return cache.get(id); };
  let linked = 0, missingVideos = [], lostStreams = 0, baseStreams = 0;
  const linkedSet = new Set(data.allLinks.filter((l) => l.ytId).map((l) => l.ytId));
  for (const [v] of Object.entries(base.videos)) { if (linkedSet.has(v)) linked++; else missingVideos.push(v); }
  for (const [home, ids] of Object.entries(base.entries)) { const now = await streamsOf(homeNow(home)); for (const v of ids) { baseStreams++; if (!now.includes(v)) lostStreams++; } }
  // 2. merged films: all members' available uploads returned once; both channels' titles find the kept film
  const rows = [];
  for (const g of X.groups) {
    const keep = homeNow(g.keep); const s = await streamsOf(keep);
    const vids = g.titles.flatMap((id) => data.allLinks.filter((l) => l.titleId === keep && l.ytId).map((l) => l.ytId));
    const names = g.titles.map((id) => base.videos && Object.values(base.videos).find((x) => x.entry === id || x.home === id)).filter(Boolean);
    const avail = [...new Set(vids)].filter((v) => H[v]?.api === 'ok');
    const titleSearch = await Promise.all(g.titles.map(async (id) => { const t = require('../data/youtube.json').titles.find((x) => x.id === id); return t ? queryCatalog('movie', 'snaija-search', { search: t.name }, data).some((m) => m.id === keep) : true; }));
    rows.push({ keep, members: g.titles.length, returned: s.length, allAvailable: avail.every((v) => s.includes(v)), duplicates: s.length - new Set(s).size, allTitlesFind: titleSearch.every(Boolean), expectedYt: s });
  }
  const summary = { baselineVideos: Object.keys(base.videos).length, stillLinked: linked, missingVideos: missingVideos.length, baselineStreams: baseStreams, baselineStreamsStillReturned: baseStreams - lostStreams,
    mergedFilms: rows.length, mergedAllAvailableReturned: rows.filter((r) => r.allAvailable).length, mergedWithDuplicates: rows.filter((r) => r.duplicates).length, mergedFoundByEveryOriginalTitle: rows.filter((r) => r.allTitlesFind).length,
    alternativesAdded: rows.reduce((n, r) => n + r.returned, 0) - rows.reduce((n, r) => n + 0, 0) };
  fs.writeFileSync(path.join(root, 'reports', 'xchannel-audit.json'), JSON.stringify({ generatedAt: new Date().toISOString(), summary, missingVideos, rows }, null, 1));
  console.log(summary);
})();
