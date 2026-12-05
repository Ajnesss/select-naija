#!/usr/bin/env node
'use strict';

// Reads Tubi UK's own Nollywood collection ("Nollywood Naija Tales") through the London check point and keeps
// data/tubi.json up to date. Tubi only shows each visitor the first 50 titles of a collection, and the
// collection rotates, so titles seen before are kept: each one is re-checked every night as a normal link
// (scripts/verify.js, through the check point) and dropped once it's no longer available in the UK.

const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'data', 'tubi.json');
const COLLECTIONS = ['nollywood_naija_tales'];
// Other Tubi collections whose id or title looks Nigerian/African are read too (found on the collection page).
const RELATED = /nolly|naija|nigeria|african|afro|lagos/i;
const LANG = { english: 'en', yoruba: 'yo', igbo: 'ig', hausa: 'ha', pidgin: 'pcm' };

function pageData(html) {
  const m = html.match(/window\.__data\s*=\s*/);
  if (!m) return null;
  const end = html.indexOf('</script>', m.index);
  const raw = html.slice(m.index + m[0].length, end).trim().replace(/;$/, '').replace(/\bundefined\b/g, 'null');
  return JSON.parse(raw);
}

const https = (u) => (u && u.startsWith('//') ? `https:${u}` : u || null);

/** Turns Tubi's page data into Select Naija entries. Pure, so it can be tested offline. */
function entriesFrom(data, collection) {
  const ids = data?.container?.containerChildrenIdMap?.[collection] || [];
  const byId = data?.video?.byId || {};
  const out = [];
  for (const id of ids) {
    const v = byId[id];
    if (!v || !v.title) continue;
    const languages = [...new Set(String(v.lang || 'English').split(',').map((l) => LANG[l.trim().toLowerCase()]).filter(Boolean))];
    out.push({
      tubiId: String(id),
      type: v.type === 's' ? 'series' : 'movie',
      name: v.title,
      year: v.year || null,
      languages: languages.length ? languages : ['en'],
      genres: (v.tags || []).filter((t) => t !== 'Foreign/International'),
      runtime: v.duration ? `${Math.round(v.duration / 60)} min` : undefined,
      description: v.description || undefined,
      cast: (v.actors || []).slice(0, 8),
      director: (v.directors || []).slice(0, 3),
      poster: https(v.posterarts?.[0]),
      background: https(v.backgrounds?.[0]),
      collection,
      // 0.22.6: identity evidence (scripts/tubi-identity.js). Collection listings carry less than a film's own page,
      // so a field is only set when present: a refresh never blanks country, IMDb ID or credits read earlier.
      ...(v.country ? { country: v.country } : {}),
      ...(v.imdb_id ? { imdbId: v.imdb_id } : {}),
    });
    const e = out[out.length - 1];
    if (!e.cast.length) delete e.cast;
    if (!e.director.length) delete e.director;
    if (!e.description) delete e.description;
    if (!e.runtime) delete e.runtime;
  }
  return out;
}

/** Collection ids mentioned in Tubi's page data that look Nigerian or African. */
function relatedCollections(data) {
  const byId = data?.container?.containerIdMap || data?.container?.containerChildrenIdMap || {};
  const ids = new Set(Object.keys(data?.container?.containerChildrenIdMap || {}));
  for (const [id, c] of Object.entries(byId)) if (c && typeof c === 'object' && RELATED.test(`${id} ${c.title || ''}`)) ids.add(id);
  return [...ids].filter((id) => RELATED.test(id) || RELATED.test(byId[id]?.title || ''));
}

/** Search results in Tubi's page data → entries (same shape as a collection). */
function searchEntries(data) {
  const byId = data?.video?.byId || {};
  const ids = data?.search?.hash ? Object.values(data.search.hash).flatMap((h) => h?.videos || h || []) : Object.keys(byId);
  const fake = { container: { containerChildrenIdMap: { search: [...new Set(ids.map(String))] } }, video: { byId } };
  return entriesFrom(fake, 'search');
}

async function edgeGet(base, token, url) {
  const res = await fetch(`${base}/api/fetch?url=${encodeURIComponent(url)}`, { headers: { 'x-select-naija-token': token }, signal: AbortSignal.timeout(30000) });
  if (res.status !== 200 || res.headers.get('x-upstream-status') !== '200') throw new Error(`HTTP ${res.status}/${res.headers.get('x-upstream-status')}`);
  return pageData(await res.text());
}

async function main() {
  const base = process.env.UK_EDGE_URL;
  const token = process.env.UK_EDGE_TOKEN;
  if (!base || !token) {
    console.error('No London check point configured: Tubi collection not read, previous list kept.');
    return;
  }
  let previous = { titles: [] };
  try {
    previous = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  } catch {
    /* first run */
  }
  const now = new Date().toISOString();
  const byId = new Map((previous.titles || []).map((t) => [t.tubiId, t]));
  const queue = [...COLLECTIONS];
  const done = new Set();
  while (queue.length && done.size < 12) {
    const collection = queue.shift();
    if (done.has(collection)) continue;
    done.add(collection);
    try {
      const data = await edgeGet(base, token, `https://tubitv.com/category/${collection}`);
      const related = relatedCollections(data);
      if (done.size === 1) console.log(`Tubi collections on the page: ${Object.keys(data?.container?.containerIdMap || {}).slice(0, 40).join(', ')} | related: ${related.join(', ')}`);
      for (const c of related) if (!done.has(c)) queue.push(c);
      const entries = entriesFrom(data, collection);
      for (const e of entries) byId.set(e.tubiId, { ...byId.get(e.tubiId), ...e, firstSeen: byId.get(e.tubiId)?.firstSeen || now, lastListed: now });
      console.log(`Tubi UK ${collection}: ${entries.length} titles listed today, ${byId.size} known in total`);
    } catch (err) {
      console.error(`Tubi UK ${collection}: ${err.message}; previous list kept`);
    }
  }
  // Films the UK catalogue data (JustWatch via TMDB) lists on Tubi: find each on Tubi's own search page so the
  // stream opens that film in the Tubi app, not a search.
  const { normalize } = require('../src/text');
  let wanted = [];
  try {
    wanted = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'discovered.json'), 'utf8')).entries
      .filter((e) => (e.offers || []).some((o) => /tubi/i.test(o.providerName || '')));
  } catch { /* none */ }
  const known = new Set([...byId.values()].map((t) => `${normalize(t.name)}|${t.year || ''}`));
  const rejected = new Set(previous.rejected || []);
  let found = 0;
  // Tubi's public sitemap lists every film's address (/movies/<id>/<slug>): match wanted films by slug.
  const { slugify } = require('../src/text');
  const bySlug = new Map();
  try {
    const raw = async (url) => {
      const res = await fetch(`${base}/api/fetch?url=${encodeURIComponent(url)}`, { headers: { 'x-select-naija-token': token }, signal: AbortSignal.timeout(60000) });
      return res.status === 200 && res.headers.get('x-upstream-status') === '200' ? res.text() : '';
    };
    const index = await raw('https://tubitv.com/sitemap.xml');
    const maps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => /movie|series|video|title/i.test(u));
    console.log(`Tubi sitemap: ${maps.length} film/series sitemaps (${index.length} bytes index) ${maps.slice(0, 3).join(' ')}`);
    for (const m of maps.slice(0, 40)) {
      const xml = await raw(m);
      for (const [, kind, id, slug] of xml.matchAll(/tubitv\.com\/(movies|series)\/(\d+)\/([a-z0-9-]+)/g)) if (!bySlug.has(slug)) bySlug.set(slug, { kind, id });
    }
    console.log(`Tubi sitemap: ${bySlug.size} titles indexed`);
  } catch (err) {
    console.error(`Tubi sitemap: ${err.message}`);
  }
  for (const e of wanted) {
    const slug = slugify(e.title.name);
    const hitSlug = [slug, slug.replace(/^the-/, ''), `${slug}-${e.title.year}`, slug.replace(/-and-/g, '-'), slug.replace(/-a-/g, '-')]
      .map((k) => bySlug.get(k)).find(Boolean);
    if (hitSlug && !known.has(`${normalize(e.title.name)}|${e.title.year || ''}`) && !rejected.has(`sitemap|${hitSlug.id}`)) {
      // 0.22.6: a slug only names a candidate. Store Tubi's own page data (IMDb ID, country, cast, synopsis) so
      // scripts/tubi-identity.js can decide whether it is the film the catalogue lists; the slug alone matched
      // Hollywood and other films of the same name before.
      let entry = null;
      try {
        const page = await edgeGet(base, token, `https://tubitv.com/${hitSlug.kind}/${hitSlug.id}`);
        const v = page?.video?.byId?.[hitSlug.id] || Object.values(page?.video?.byId || {}).find((x) => String(x?.id) === hitSlug.id);
        if (v) [entry] = entriesFrom({ container: { containerChildrenIdMap: { sitemap: [hitSlug.id] } }, video: { byId: { [hitSlug.id]: v } } }, 'sitemap');
      } catch { /* page not read: try again another night */ }
      if (entry) {
        byId.set(hitSlug.id, { ...byId.get(hitSlug.id), ...entry, poster: entry.poster || e.title.poster, wantedId: e.title.id, firstSeen: byId.get(hitSlug.id)?.firstSeen || now, lastListed: now });
        known.add(`${normalize(e.title.name)}|${e.title.year || ''}`);
        found += 1;
      }
      continue;
    }
    if (bySlug.size) continue;
    const key = `${normalize(e.title.name)}|${e.title.year || ''}`;
    if (known.has(key)) continue;
    try {
      const data = await edgeGet(base, token, `https://tubitv.com/search/${encodeURIComponent(e.title.name)}`);
      const results = searchEntries(data);
      if (!results.length && !found) console.log('Tubi search page data keys:', Object.keys(data || {}).join(','), '| search:', JSON.stringify(data?.search || {}).slice(0, 300));
      const hit = results.find((x) => normalize(x.name) === normalize(e.title.name) && (!x.year || !e.title.year || Math.abs(x.year - e.title.year) <= 1));
      if (hit) {
        byId.set(hit.tubiId, { ...byId.get(hit.tubiId), ...hit, collection: 'search', firstSeen: byId.get(hit.tubiId)?.firstSeen || now, lastListed: now });
        found += 1;
      }
    } catch (err) {
      console.error(`Tubi search "${e.title.name}": ${err.message}`);
    }
  }
  // Title-first: every channel film in the catalogue whose name is a Tubi UK title becomes a second source when
  // Tubi's own page shows the same film (running time within 5%, or 15% with a shared actor). Up to 400 pages a night.
  let matched = 0;
  let checked = 0;
  try {
    const yt = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'youtube.json'), 'utf8')).titles || [];
    const linked = new Set([...byId.values()].map((t) => t.matchTitleId).filter(Boolean));
    const { identify } = require('../src/tubi-identity');
    const { tubiMeta } = require('./tubi-identity');
    let uploads = {};
    try { uploads = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'youtube-videos.json'), 'utf8')); } catch { /* none */ }
    const upText = new Map();
    for (const c of Object.values(uploads)) for (const u of c.videos || []) upText.set(u.id, `${u.title || ''} ${u.description || ''}`);
    for (const t of yt) {
      if (checked >= 400) break;
      if (t.type !== 'movie' || linked.has(t.id)) continue;
      const minutes = (t.parts || []).reduce((n, p) => n + (p.minutes || 0), 0);
      if (minutes < 60) continue;
      const hit = bySlug.get(slugify(t.name));
      if (!hit || hit.kind !== 'movies' || rejected.has(`${t.id}|${hit.id}`)) continue;
      checked += 1;
      let v = null;
      try {
        const data = await edgeGet(base, token, `https://tubitv.com/movies/${hit.id}`);
        v = data?.video?.byId?.[hit.id] || Object.values(data?.video?.byId || {}).find((x) => String(x.id) === hit.id);
      } catch { continue; }
      if (!v?.duration) continue;
      // 0.22.6: name and running time are not identity (they attached Eddie Murphy's Boomerang to a Nollywood
      // Boomerang). Tubi's own page data must show the same film: src/tubi-identity.js.
      const [entry] = entriesFrom({ container: { containerChildrenIdMap: { match: [hit.id] } }, video: { byId: { [hit.id]: v } } }, 'match');
      const text = (t.parts || []).map((p) => upText.get(p.videoId) || '').join(' ');
      const verdict = entry ? identify(tubiMeta(entry), t, text).verdict : 'uncertain';
      if (verdict === 'same') {
        byId.set(hit.id, { ...byId.get(hit.id), ...entry, matchTitleId: t.id, firstSeen: byId.get(hit.id)?.firstSeen || now, lastListed: now });
        matched += 1;
      } else rejected.add(`${t.id}|${hit.id}`);
    }
    previous.rejected = [...rejected];
  } catch (err) {
    console.error(`Tubi title matching: ${err.message}`);
  }
  console.log(`Tubi title-first: ${checked} channel films checked against Tubi pages, ${matched} confirmed as the same film`);
  console.log(`Tubi UK: ${done.size} collections read; ${found} of ${wanted.length} catalogue films matched on Tubi search; ${byId.size} titles known`);
  // 0.22.6: decide each Tubi title's catalogue film (if any) from evidence; a Tubi film found only by name that is
  // a different film is dropped and remembered, so it is not fetched again.
  const doc = { generatedAt: now, titles: [...byId.values()], rejected: [...rejected] };
  try {
    require('./tubi-identity').assignIdentities(doc, path.join(__dirname, '..', 'data'));
    const keep = [];
    for (const e of doc.titles) {
      if (e.collection === 'match' && e.identity?.verdict === 'different') doc.rejected.push(`${e.matchTitleId}|${e.tubiId}`);
      else if (e.collection === 'sitemap' && e.identity?.verdict === 'different') doc.rejected.push(`sitemap|${e.tubiId}`);
      else keep.push(e);
    }
    doc.titles = keep;
    doc.rejected = [...new Set(doc.rejected)];
  } catch (err) {
    console.error(`Tubi identity: ${err.message}`);
  }
  fs.writeFileSync(OUT, `${JSON.stringify(doc, null, 1)}\n`);
}

if (require.main === module) main();

module.exports = { entriesFrom, pageData, relatedCollections, searchEntries };
