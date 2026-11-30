// Reconciles every entry absorbed by data/same-film.json against what the server actually returns.
// Uses the server's own loadData, buildStreams (stream endpoint) and queryCatalog (search). No network calls.
// Output: reports/merge-audit.json and reports/merge-audit.md.
const fs = require('fs');
const path = require('path');
const { loadData } = require('../src/data');
const { buildStreams } = require('../src/streams');
const { queryCatalog, metaFor } = require('../src/catalog');
const { normalize } = require('../src/text');

const root = path.join(__dirname, '..');
const data = loadData(path.join(root, 'data')); // same call as the server
const raw = new Map(JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles.map((t) => [t.id, t]));
const health = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube-health.json'), 'utf8')).videos || {};
const groups = JSON.parse(fs.readFileSync(path.join(root, 'data', 'same-film.json'), 'utf8')).groups;
const videosOf = (t) => [...new Set([...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))])];

(async () => {
  const rows = [];
  const homes = new Map();
  for (const g of groups) {
    for (const id of g.titles) {
      const home = data.alias.get(id);
      if (!home) continue; // the kept entry of its group
      const orig = raw.get(id);
      if (!orig) { rows.push({ id, category: 4, problem: 'absorbed entry not found in youtube.json' }); continue; }
      if (!homes.has(home)) homes.set(home, await buildStreams('movie', home, data, { fallback: false }));
      const streams = homes.get(home);
      const returned = new Set(streams.map((s) => s.ytId).filter(Boolean));
      const viaOldId = new Set((await buildStreams('movie', id, data, { fallback: false })).map((s) => s.ytId).filter(Boolean));
      const homeT = data.byId.get(home);
      const vids = videosOf(orig);
      const links = new Set(data.allLinks.filter((l) => l.titleId === home && l.ytId).map((l) => l.ytId));
      const per = vids.map((v) => ({ v, inLinks: links.has(v), available: health[v]?.api === 'ok', status: health[v]?.api || 'unchecked', returned: returned.has(v) }));
      const aliasKept = [homeT.name, ...(homeT.aliases || [])].map(normalize).includes(normalize(orig.name));
      const hits = queryCatalog('movie', 'snaija-search', { search: orig.name }, data);
      const found = hits.findIndex((m) => m.id === home);
      const meta = metaFor(id, data);
      let category;
      if (per.some((p) => !p.inLinks)) category = 4;
      else if (per.every((p) => p.available && p.returned)) category = 1;
      else if (per.some((p) => !p.available) && per.filter((p) => p.available).every((p) => p.returned)) category = 2;
      else category = 3;
      rows.push({ id, name: orig.name, channel: orig.channelName, home, homeName: homeT.name, evidence: g.evidence, videos: per, aliasKept,
        search: { rank: found, top: hits[0]?.id === home, results: hits.length }, oldIdStreamsMatch: [...viaOldId].join() === [...returned].join(), metaResolves: meta?.id === home, category });
    }
  }
  // Kept entries: every available upload is returned, unavailable ones are not, no duplicate ids.
  const keptRows = [];
  for (const [home, streams] of homes) {
    const t = data.byId.get(home);
    const ids = streams.map((s) => s.ytId).filter(Boolean);
    const all = [...new Set(data.allLinks.filter((l) => l.titleId === home && l.ytId).map((l) => l.ytId))];
    const avail = all.filter((v) => health[v]?.api === 'ok');
    keptRows.push({ home, name: t.name, links: all.length, available: avail.length, returned: ids.length,
      missingAvailable: avail.filter((v) => !ids.includes(v)), unavailableReturned: ids.filter((v) => health[v]?.api !== 'ok'), duplicates: ids.length - new Set(ids).size,
      searchPreferred: queryCatalog('movie', 'snaija-search', { search: t.name }, data).filter((m) => m.id === home).length === 1,
      duplicateEntries: queryCatalog('movie', 'snaija-search', { search: t.name }, data).filter((m) => normalize(m.name) === normalize(t.name) && m.id !== home).length });
  }
  const count = (k) => rows.filter((r) => r.category === k).length;
  const uploads = rows.flatMap((r) => r.videos || []);
  const summary = {
    absorbedEntries: rows.length,
    categories: { preservedPlayable: count(1), preservedUnavailable: count(2), notReturned: count(3), lost: count(4), excluded: count(5) },
    absorbedUploads: uploads.length, uploadsRetained: uploads.filter((u) => u.inLinks).length, uploadsAvailable: uploads.filter((u) => u.available).length, uploadsReturned: uploads.filter((u) => u.returned).length,
    aliasesKept: rows.filter((r) => r.aliasKept).length, oldTitleFindsKept: rows.filter((r) => r.search?.rank >= 0).length, oldTitleTopResult: rows.filter((r) => r.search?.top).length,
    oldIdStillResolves: rows.filter((r) => r.oldIdStreamsMatch && r.metaResolves).length,
    keptEntries: keptRows.length, keptAllAvailableReturned: keptRows.filter((k) => !k.missingAvailable.length).length,
    keptUnavailableReturned: keptRows.filter((k) => k.unavailableReturned.length).length, keptDuplicateStreams: keptRows.filter((k) => k.duplicates).length,
    keptTwoPlusReturned: keptRows.filter((k) => k.returned >= 2).length, preferredTitleFindsOnce: keptRows.filter((k) => k.searchPreferred).length,
    duplicateEntriesInSearch: keptRows.reduce((n, k) => n + k.duplicateEntries, 0),
  };
  fs.writeFileSync(path.join(root, 'reports', 'merge-audit.json'), JSON.stringify({ generatedAt: new Date().toISOString(), summary, absorbed: rows, kept: keptRows }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
  for (const r of rows.filter((r) => r.category !== 1).slice(0, 15)) console.log('CAT', r.category, r.name, '→', r.homeName, JSON.stringify(r.videos));
  for (const r of rows.filter((r) => !(r.search?.rank >= 0)).slice(0, 8)) console.log('SEARCH MISS', r.name, '→', r.homeName, r.search);
  for (const k of keptRows.filter((k) => k.missingAvailable.length || k.unavailableReturned.length).slice(0, 8)) console.log('KEPT', JSON.stringify(k));
})();
