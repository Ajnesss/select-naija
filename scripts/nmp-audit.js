// Verifies Nigerian Movies Plus through the server's own code (no network). Output: reports/nmp-audit.json
// (also the expected streams for the live check).
const fs = require('fs');
const path = require('path');
const { loadData } = require('../src/data');
const { buildStreams } = require('../src/streams');
const { queryCatalog } = require('../src/catalog');
const root = path.join(__dirname, '..');
const NAME = 'Nigerian Movies Plus';
const data = loadData(path.join(root, 'data'));
const H = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube-health.json'), 'utf8')).videos || {};
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles.filter((t) => t.channelName === NAME);
const base = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'nmp-inventory-0.18.0.json'), 'utf8')).rows;
(async () => {
  const rows = [];
  for (const t of yt) {
    const home = data.alias.get(t.id) || t.id;
    const own = [...new Set([...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))])];
    const homeVideos = new Set(data.allLinks.filter((l) => l.titleId === home && l.ytId).map((l) => l.ytId));
    const streams = (await buildStreams('movie', home, data, { fallback: false })).map((s) => s.ytId).filter(Boolean);
    const short = t.name.includes(': ') ? t.name.split(': ')[0] : null;
    const found = queryCatalog('movie', 'snaija-search', { search: data.byId.get(home)?.name || t.name }, data).some((m) => m.id === home);
    rows.push({ id: t.id, home, merged: home !== t.id, name: t.name, own: own.length, linked: own.filter((v) => homeVideos.has(v)).length,
      returnsOnlyHome: streams.every((v) => homeVideos.has(v)), duplicates: streams.length - new Set(streams).size,
      availableNotReturned: own.filter((v) => H[v]?.api === 'ok' && !streams.includes(v)).length, unavailableReturned: streams.filter((v) => H[v] && H[v].api !== 'ok').length,
      found, shortFinds: short ? queryCatalog('movie', 'snaija-search', { search: short }, data).length > 0 : null, expectedYt: streams });
  }
  const ids = new Set(yt.flatMap((t) => [...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))]));
  const oldIds = [...new Set(base.filter((r) => r.entry).map((r) => r.entry))];
  const oldOk = oldIds.filter((id) => data.byId.get(data.alias.get(id) || id)).length;
  const s = (f) => rows.filter(f).length;
  const summary = { entries: rows.length, mergedIntoAnother: s((r) => r.merged), allUploadsLinked: s((r) => r.linked === r.own), returnOnlyOwnFilm: s((r) => r.returnsOnlyHome),
    withDuplicates: s((r) => r.duplicates), availableNotReturned: s((r) => r.availableNotReturned), unavailableReturned: s((r) => r.unavailableReturned), foundByName: s((r) => r.found),
    previousUploadsStillInCatalogue: `${base.filter((r) => r.inCatalogue).filter((r) => ids.has(r.id)).length} of ${base.filter((r) => r.inCatalogue).length}`, previousEntryIdsResolving: `${oldOk} of ${oldIds.length}` };
  fs.writeFileSync(path.join(root, 'reports', 'nmp-audit.json'), JSON.stringify({ generatedAt: new Date().toISOString(), summary, rows }, null, 1));
  console.log(summary);
  for (const r of rows.filter((r) => r.linked < r.own || !r.returnsOnlyHome || r.duplicates || r.availableNotReturned || r.unavailableReturned || !r.found).slice(0, 6)) console.log('PROBLEM', JSON.stringify({ ...r, expectedYt: undefined }));
})();
