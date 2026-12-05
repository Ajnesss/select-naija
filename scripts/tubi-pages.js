#!/usr/bin/env node
'use strict';
// One-off research (manual workflow): reads every Tubi film/series page that data/tubi.json links to, through the
// London check point, and records Tubi's own metadata (title, year, actors, directors, description, running time,
// country/language when given) in research/identity/tubi-pages.json for the 0.22.6 identity audit. No account,
// no playback. Usage: UK_EDGE_URL=... UK_EDGE_TOKEN=... node scripts/tubi-pages.js
const fs = require('fs');
const path = require('path');
const { pageData } = require('./discover-tubi');

const OUT = path.join(__dirname, '..', 'research', 'identity', 'tubi-pages.json');
const pick = (v) => ({
  title: v.title, year: v.year || null, actors: v.actors || [], directors: v.directors || [], description: v.description || '',
  seconds: v.duration || null, lang: v.lang || null, country: v.country || v.countries || null, tags: v.tags || [],
  rating: (v.ratings || [])[0]?.value || null, imdb: v.imdb_id || null, imdbFields: v.imdb_fields || null, gracenote: v.gn_fields || null, keys: Object.keys(v).slice(0, 80),
});

(async () => {
  const base = process.env.UK_EDGE_URL;
  const token = process.env.UK_EDGE_TOKEN;
  if (!base || !token) { console.error('No London check point configured.'); process.exit(1); }
  const tubi = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'tubi.json'), 'utf8')).titles;
  const out = {};
  let ok = 0;
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < tubi.length) {
      const t = tubi[i++];
      const url = `https://tubitv.com/${t.type === 'series' ? 'series' : 'movies'}/${t.tubiId}`;
      try {
        const res = await fetch(`${base}/api/fetch?url=${encodeURIComponent(url)}`, { headers: { 'x-select-naija-token': token }, signal: AbortSignal.timeout(30000) });
        const up = res.headers.get('x-upstream-status');
        if (res.status !== 200 || up !== '200') { out[t.tubiId] = { error: `HTTP ${res.status}/${up}` }; continue; }
        const data = pageData(await res.text());
        const byId = data?.video?.byId || {};
        const v = byId[t.tubiId] || Object.values(byId).find((x) => String(x?.id) === String(t.tubiId));
        out[t.tubiId] = v ? pick(v) : { error: 'no video data on page' };
        if (v) ok += 1;
      } catch (e) {
        out[t.tubiId] = { error: String(e.message || e) };
      }
    }
  }));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify({ fetchedAt: new Date().toISOString(), pages: out }, null, 1)}\n`);
  console.log(`Tubi pages: ${ok} of ${tubi.length} read`);
})();
