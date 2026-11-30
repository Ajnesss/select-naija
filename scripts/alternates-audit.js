// Verifies every same-channel alternate through the server's own stream and search code (no network):
// each available upload of a film (main parts and alternates) is returned exactly once, unavailable ones are not,
// and every split-off film returns only its own uploads and is found by its name. Output: reports/alternates-audit.json
const fs = require('fs');
const path = require('path');
const { loadData } = require('../src/data');
const { buildStreams } = require('../src/streams');
const { queryCatalog } = require('../src/catalog');
const root = path.join(__dirname, '..');
const data = loadData(path.join(root, 'data'));
const H = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube-health.json'), 'utf8')).videos || {};
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles;
const different = new Set(JSON.parse(fs.readFileSync(path.join(root, 'data', 'different-uploads.json'), 'utf8')).uploads.map((u) => u.videoId));
(async () => {
  const rows = [];
  for (const t of yt.filter((x) => x.type === 'movie' && ((x.alternates || []).some((a) => a.label === 'another upload') || x.parts.some((p) => different.has(p.videoId))))) {
    const home = data.alias.get(t.id) || t.id;
    const own = [...new Set([...t.parts.map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))])];
    const streams = (await buildStreams('movie', home, data, { fallback: false })).map((s) => s.ytId).filter(Boolean);
    const avail = own.filter((v) => H[v]?.api === 'ok');
    rows.push({ id: t.id, home, split: t.parts.some((p) => different.has(p.videoId)), own: own.length, available: avail.length,
      allReturned: avail.every((v) => streams.includes(v)), unavailableReturned: streams.filter((v) => own.includes(v) && H[v]?.api !== 'ok').length,
      duplicates: streams.length - new Set(streams).size, foreign: home === t.id ? streams.filter((v) => !own.includes(v)).length : null,
      found: queryCatalog('movie', 'snaija-search', { search: t.name }, data).some((m) => m.id === home), name: t.name, expectedYt: streams });
  }
  const s = (f) => rows.filter(f).length;
  const summary = { filmsChecked: rows.length, uploads: rows.reduce((n, r) => n + r.own, 0), available: rows.reduce((n, r) => n + r.available, 0),
    allAvailableReturned: s((r) => r.allReturned), withDuplicateStreams: s((r) => r.duplicates), unavailableReturned: s((r) => r.unavailableReturned),
    splitEntries: s((r) => r.split), splitReturningOnlyOwn: s((r) => r.split && r.foreign === 0), foundBySearch: s((r) => r.found) };
  fs.writeFileSync(path.join(root, 'reports', 'alternates-audit.json'), JSON.stringify({ generatedAt: new Date().toISOString(), summary, rows }, null, 1));
  console.log(summary);
  for (const r of rows.filter((r) => !r.allReturned || r.duplicates || r.unavailableReturned || (r.split && r.foreign) || !r.found).slice(0, 8)) console.log('PROBLEM', JSON.stringify(r));
})();
