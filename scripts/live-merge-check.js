// One-off live check (manual workflow): asks the deployed server exactly what Nuvio asks, for every merged film.
// - /stream/movie/<kept>.json: every available upload of the film is returned once; nothing unavailable is.
// - /stream/movie/<old id>.json: an old (absorbed) ID still returns the kept film's streams.
// - /catalog/movie/snaija-search/search=<old title>.json: the old title finds the kept film.
// - YouTube oEmbed (public, no API key, no quota) for every returned video: it exists and is embeddable.
// Input reports/merge-audit.json (expected); output reports/live-merge-check.json. No credentials involved.
const fs = require('fs');
const BASE = process.env.BASE || 'https://select-naija.92-5-24-2.sslip.io';
const audit = JSON.parse(fs.readFileSync('reports/merge-audit.json', 'utf8'));
const get = async (url, tries = 3) => { for (let i = 0; i < tries; i++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (r.status === 404) return { status: 404 }; if (r.ok) return { status: r.status, body: await r.json() }; } catch {} await new Promise((s) => setTimeout(s, 1000 * (i + 1))); } return { status: 'error' }; };
const pool = async (items, n, fn) => { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } })); return out; };
(async () => {
  const health = await get(`${BASE}/health`);
  const kept = await pool(audit.kept, 3, async (k) => {
    const r = await get(`${BASE}/stream/movie/${encodeURIComponent(k.home)}.json`);
    const ids = (r.body?.streams || []).map((s) => s.ytId).filter(Boolean);
    const expected = audit.absorbed.filter((a) => a.home === k.home).flatMap((a) => a.videos.filter((v) => v.available).map((v) => v.v));
    return { home: k.home, status: r.status, returned: ids.length, unique: new Set(ids).size, missingAbsorbed: expected.filter((v) => !ids.includes(v)), ids };
  });
  const old = await pool(audit.absorbed, 3, async (a) => {
    const s = await get(`${BASE}/stream/movie/${encodeURIComponent(a.id)}.json`);
    const q = await get(`${BASE}/catalog/movie/snaija-search/search=${encodeURIComponent(a.name)}.json`);
    const k = kept.find((x) => x.home === a.home);
    const ids = (s.body?.streams || []).map((x) => x.ytId).filter(Boolean);
    return { id: a.id, home: a.home, streamStatus: s.status, searchStatus: q.status, oldIdOk: s.status === 200 && k && ids.length === k.ids.length && ids.every((v) => k.ids.includes(v)), searchFindsKept: (q.body?.metas || []).some((m) => m.id === a.home), searchRank: (q.body?.metas || []).findIndex((m) => m.id === a.home) };
  });
  // Legacy same-name merges reversed in 0.17.0: each restored YouTube entry returns exactly its own streams.
  const restoredPath = 'reports/legacy-restore.json';
  const restoredIn = fs.existsSync(restoredPath) ? JSON.parse(fs.readFileSync(restoredPath, 'utf8')).entries.filter((e) => e.platform === 'youtube') : [];
  const restored = await pool(restoredIn, 3, async (e) => {
    const r = await get(`${BASE}/stream/movie/${encodeURIComponent(e.id)}.json`);
    const q = await get(`${BASE}/catalog/movie/snaija-search/search=${encodeURIComponent(e.name)}.json`);
    const ids = (r.body?.streams || []).map((s) => s.ytId).filter(Boolean);
    return { id: e.id, status: r.status, exact: ids.length === e.expectedYt.length && ids.every((v) => e.expectedYt.includes(v)), found: (q.body?.metas || []).some((m) => m.id === (e.home || e.id)), ids };
  });
  // Same-channel alternates (0.18.0): every film with alternates returns exactly what the code returns; split-off
  // films are found by name.
  const altPath = 'reports/alternates-audit.json';
  const altIn = fs.existsSync(altPath) ? JSON.parse(fs.readFileSync(altPath, 'utf8')).rows : [];
  const alts = await pool(altIn, 4, async (e) => {
    const r = await get(`${BASE}/stream/movie/${encodeURIComponent(e.home)}.json`);
    const ids = (r.body?.streams || []).map((x) => x.ytId).filter(Boolean);
    const q = e.split ? await get(`${BASE}/catalog/movie/snaija-search/search=${encodeURIComponent(e.name)}.json`) : null;
    return { id: e.home, status: r.status, exact: ids.length === e.expectedYt.length && ids.every((v) => e.expectedYt.includes(v)), dup: ids.length - new Set(ids).size, found: q ? (q.body?.metas || []).some((m) => m.id === e.home) : true, ids };
  });
  // Nigerian Movies Plus (0.19.0): every entry returns exactly the expected streams and is found by its name.
  const nmpPath = 'reports/nmp-audit.json';
  const nmpIn = fs.existsSync(nmpPath) ? JSON.parse(fs.readFileSync(nmpPath, 'utf8')).rows.filter((r) => !r.merged && r.expectedYt.length) : [];
  const nmp = await pool(nmpIn, 4, async (e) => {
    const r = await get(`${BASE}/stream/movie/${encodeURIComponent(e.home)}.json`);
    const q = await get(`${BASE}/catalog/movie/snaija-search/search=${encodeURIComponent(e.name)}.json`);
    const ids = (r.body?.streams || []).map((x) => x.ytId).filter(Boolean);
    return { id: e.home, status: r.status, exact: ids.length === e.expectedYt.length && ids.every((v) => e.expectedYt.includes(v)), found: (q.body?.metas || []).some((m) => m.id === e.home), ids };
  });
  // Cross-channel re-uploads (0.20.0): each merged film returns exactly the expected streams.
  const xPath = 'reports/xchannel-audit.json';
  const xIn = fs.existsSync(xPath) ? JSON.parse(fs.readFileSync(xPath, 'utf8')).rows : [];
  const xch = await pool(xIn, 4, async (e) => {
    const r = await get(`${BASE}/stream/movie/${encodeURIComponent(e.keep)}.json`);
    const ids = (r.body?.streams || []).map((x) => x.ytId).filter(Boolean);
    return { id: e.keep, status: r.status, exact: ids.length === e.expectedYt.length && ids.every((v) => e.expectedYt.includes(v)), dup: ids.length - new Set(ids).size, ids };
  });
  const allIds = [...new Set([...kept.flatMap((k) => k.ids), ...restored.flatMap((x) => x.ids), ...alts.flatMap((x) => x.ids), ...nmp.flatMap((x) => x.ids), ...xch.flatMap((x) => x.ids)])];
  const oembed = await pool(allIds, 8, async (v) => { const r = await get(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${v}&format=json`); return { v, ok: r.status === 200, title: r.body?.title || null }; });
  const summary = {
    server: health.body, keptChecked: kept.length, keptHttpOk: kept.filter((k) => k.status === 200).length,
    keptAllAbsorbedReturned: kept.filter((k) => !k.missingAbsorbed.length).length, keptTwoPlus: kept.filter((k) => k.unique >= 2).length,
    keptDuplicateIds: kept.filter((k) => k.returned !== k.unique).length,
    absorbedChecked: old.length, oldIdReturnsKeptStreams: old.filter((o) => o.oldIdOk).length, oldTitleFindsKept: old.filter((o) => o.searchFindsKept).length, oldTitleTop: old.filter((o) => o.searchRank === 0).length,
    restoredChecked: restored.length, restoredExactStreams: restored.filter((x) => x.exact).length, restoredFoundBySearch: restored.filter((x) => x.found).length,
    alternatesFilmsChecked: alts.length, alternatesExact: alts.filter((x) => x.exact).length, alternatesDuplicates: alts.filter((x) => x.dup).length, splitFoundBySearch: alts.filter((x) => x.found).length,
    nmpEntriesChecked: nmp.length, nmpExactStreams: nmp.filter((x) => x.exact).length, nmpFoundBySearch: nmp.filter((x) => x.found).length,
    crossChannelChecked: xch.length, crossChannelExact: xch.filter((x) => x.exact && !x.dup).length,
    videosReturned: allIds.length, videosOembedOk: oembed.filter((o) => o.ok).length,
    failures: { kept: kept.filter((k) => k.status !== 200 || k.missingAbsorbed.length).map((k) => k.home), oldId: old.filter((o) => !o.oldIdOk).map((o) => `${o.id} (HTTP ${o.streamStatus})`), search: old.filter((o) => !o.searchFindsKept).map((o) => `${o.id} (HTTP ${o.searchStatus})`), oembed: oembed.filter((o) => !o.ok).map((o) => o.v), restored: restored.filter((x) => !x.exact || !x.found).map((x) => `${x.id} (HTTP ${x.status})`), alternates: alts.filter((x) => !x.exact || x.dup || !x.found).map((x) => `${x.id} (HTTP ${x.status})`), nmp: nmp.filter((x) => !x.exact || !x.found).map((x) => `${x.id} (HTTP ${x.status})`), crossChannel: xch.filter((x) => !x.exact || x.dup).map((x) => `${x.id} (HTTP ${x.status})`) },
  };
  fs.writeFileSync('reports/live-merge-check.json', JSON.stringify({ checkedAt: new Date().toISOString(), summary, oembed }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
})();
