// Verifies the reversal of the legacy same-name merges with the server's own code (no network).
// Every entry of every reversed pair must exist on its own, keep all its video IDs, return only its own streams,
// and be found by searching its title. Output: reports/legacy-restore.json.
const fs = require('fs');
const path = require('path');
const { loadData } = require('../src/data');
const { buildStreams } = require('../src/streams');
const { queryCatalog } = require('../src/catalog');
const root = path.join(__dirname, '..');
const data = loadData(path.join(root, 'data'));
const health = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube-health.json'), 'utf8')).videos || {};
const { rows, tally } = JSON.parse(fs.readFileSync(path.join(root, 'research', 'identity', 'legacy-classified.json'), 'utf8'));
const L = new Map(JSON.parse(fs.readFileSync(path.join(root, 'research', 'identity', 'legacy-merges.json'), 'utf8')).merges.map((m) => [m.absorbed.id, m]));
(async () => {
  const out = []; const check = new Map();
  const own = (side) => [...new Set([...side.parts.map((p) => p.videoId), ...side.alternates])];
  for (const r of rows) {
    const m = L.get(r.absorbed);
    for (const side of [m.home, m.absorbed]) {
      if (check.has(side.id)) continue;
      // Follow redirects (data/id-moves.json): an entry renamed by a later re-parse is still the same entry.
      const homeId = data.alias.get(side.id) || side.id;
      const t = data.byId.get(homeId);
      const current = t ? data.allLinks.filter((l) => l.titleId === homeId && l.ytId).map((l) => l.ytId) : [];
      const mine = [...new Set([...own(side), ...current])];
      const streams = t ? await buildStreams('movie', homeId, data, { fallback: false }) : [];
      const yt = streams.map((s) => s.ytId).filter(Boolean);
      const other = r.absorbed === side.id ? own(m.home) : own(m.absorbed);
      const search = t ? queryCatalog('movie', 'snaija-search', { search: t.name }, data).some((x) => x.id === homeId) : false;
      check.set(side.id, { id: side.id, platform: side.platform, standalone: Boolean(t) && (homeId === side.id || !L.has(homeId)), videos: mine.length,
        videosLinked: own(side).filter((v) => data.allLinks.some((l) => l.titleId === homeId && (l.ytId === v || (l.url || '').endsWith(`/${v}`)))).length,
        playableYouTube: mine.filter((v) => health[v]?.api === 'ok').length, returnedYouTube: yt.length,
        returnsOnlyOwn: yt.every((v) => mine.includes(v)), returnsOtherSide: yt.filter((v) => other.includes(v)).length,
        allAvailableReturned: side.platform !== 'youtube' || mine.filter((v) => health[v]?.api === 'ok').every((v) => yt.includes(v)),
        searchable: side.platform === 'youtube' ? search : null, cls: r.cls, name: t ? t.name : side.name, home: homeId, expectedYt: yt });
    }
  }
  const all = [...check.values()];
  const yt = all.filter((x) => x.platform === 'youtube');
  const summary = { classification: tally, entriesInReversedPairs: all.length, standalone: all.filter((x) => x.standalone).length,
    videoIdsKept: `${all.reduce((n, x) => n + x.videosLinked, 0)} of ${all.reduce((n, x) => n + x.videos, 0)}`,
    restoredYouTubeEntries: yt.length, youtubeUploadsPlayable: yt.reduce((n, x) => n + x.playableYouTube, 0), youtubeUploadsReturned: yt.reduce((n, x) => n + x.returnedYouTube, 0),
    returnOnlyOwnStreams: all.filter((x) => x.returnsOnlyOwn && !x.returnsOtherSide).length, allAvailableReturned: all.filter((x) => x.allAvailableReturned).length,
    youtubeEntriesFoundBySearch: yt.filter((x) => x.searchable).length, remainingNameMerges: data.mergeLog.filter((m) => m.type === 'movie').length };
  fs.writeFileSync(path.join(root, 'reports', 'legacy-restore.json'), JSON.stringify({ generatedAt: new Date().toISOString(), summary, entries: all }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
  for (const x of all.filter((x) => !x.standalone || !x.returnsOnlyOwn || x.returnsOtherSide || !x.allAvailableReturned || x.searchable === false).slice(0, 10)) console.log('PROBLEM', JSON.stringify(x));
})();
