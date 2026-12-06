#!/usr/bin/env node
'use strict';

// Finds a TMDB candidate for each channel film or series, for its real release year, a proper poster, genres and an
// IMDb ID. A candidate has the same name (ignoring accents, punctuation and "Season"), is a Nigerian production
// (TMDB production/origin country NG), and fits the year: within a year of a year stated in the upload title, or
// released no later than the upload. Results, including "no match", are kept in data/tmdb-matches.json so each
// title is looked up once (no-match entries are retried after 30 days). Runs nightly with TMDB_API_KEY.
// 0.22.7: a name match is only a candidate. Each candidate keeps TMDB's own record (cast, directors, producers,
// companies, release date, synopsis, running time) and scripts/tmdb-identity.js decides per title whether it is
// the same film (data/tmdb-identity.json); only then does src/data.js import its details.

const fs = require('fs');
const path = require('path');
const { loadData } = require('../src/data');
const { groupKey } = require('../src/text');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'tmdb-matches.json');
const API = 'https://api.themoviedb.org/3';
const LIMIT = Number(process.env.TMDB_MATCH_LIMIT || 4000);
const RETRY_MS = 30 * 24 * 3600 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tmdb(p, key) {
  for (let i = 0; i < 3; i++) {
    const res = await fetch(`${API}${p}${p.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(15000) });
    if (res.status === 429) {
      await sleep(2000 * (i + 1));
      continue;
    }
    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    return res.json();
  }
  throw new Error('TMDB rate limit');
}

/** Picks the TMDB entry that is the same Nigerian title, or null. Pure apart from the details lookups. */
async function findMatch(title, key, lookup = tmdb) {
  const kind = title.type === 'series' ? 'tv' : 'movie';
  const want = groupKey(title.name);
  const body = await lookup(`/search/${kind}?query=${encodeURIComponent(title.name)}&include_adult=false`, key);
  const candidates = (body.results || []).filter((r) => {
    const names = [r.title, r.name, r.original_title, r.original_name].filter(Boolean).map(groupKey);
    return names.includes(want) && ['en', 'yo', 'ig', 'ha', 'pcm'].includes(r.original_language);
  });
  for (const c of candidates.slice(0, 3)) {
    const d = await lookup(`/${kind}/${c.id}?append_to_response=external_ids,credits`, key);
    const countries = [...(d.production_countries || []).map((x) => x.iso_3166_1), ...(d.origin_country || [])];
    if (!countries.includes('NG')) continue;
    const date = d.release_date || d.first_air_date || '';
    const year = date ? Number(date.slice(0, 4)) : null;
    if (year && title.year) {
      if (title.yearIsUpload ? year > title.year + 1 : Math.abs(year - title.year) > 1) continue;
    }
    return {
      tmdbId: d.id,
      imdbId: d.external_ids?.imdb_id || d.imdb_id || null,
      year,
      poster: d.poster_path ? `https://image.tmdb.org/t/p/w342${d.poster_path}` : null,
      background: d.backdrop_path ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}` : null,
      description: d.overview || null,
      genres: (d.genres || []).map((g) => g.name),
      runtime: d.runtime ? `${d.runtime} min` : null,
      evidence: evidenceOf(d),
    };
  }
  return null;
}

/** TMDB's own record, kept for the identity check (scripts/tmdb-identity.js). */
function evidenceOf(d) {
  const date = d.release_date || d.first_air_date || null;
  return {
    date,
    year: date ? Number(date.slice(0, 4)) : null,
    countries: [...new Set([...(d.production_countries || []).map((x) => x.iso_3166_1), ...(d.origin_country || [])])],
    companies: (d.production_companies || []).map((x) => x.name),
    cast: (d.credits?.cast || []).slice(0, 20).map((x) => x.name),
    directors: (d.credits?.crew || []).filter((x) => x.job === 'Director').map((x) => x.name),
    producers: (d.credits?.crew || []).filter((x) => /Producer/.test(x.job)).map((x) => x.name).slice(0, 8),
    overview: d.overview || '',
    runtime: d.runtime || (d.episode_run_time || [])[0] || null,
  };
}

async function main() {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    console.error('No TMDB_API_KEY: matching skipped.');
    return;
  }
  let cache = {};
  try {
    cache = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  } catch {
    /* first run */
  }
  const data = loadData(path.join(ROOT, 'data'), { inAppOnly: false, freeOnly: false });
  const now = Date.now();
  const todo = data.titles.filter((t) => {
    if (!/^snaija-(yt|dm|tubi)-/.test(t.id) || t.category === 'test') return false;
    const c = cache[`${t.type}|${groupKey(t.name)}|${t.year || ''}`];
    return !c || (!c.match && now - Date.parse(c.at) > RETRY_MS);
  });
  let done = 0;
  let matched = 0;
  for (const t of todo.slice(0, LIMIT)) {
    try {
      const match = await findMatch(t, key);
      cache[`${t.type}|${groupKey(t.name)}|${t.year || ''}`] = { at: new Date().toISOString(), match };
      if (match) matched++;
    } catch (err) {
      console.warn(`${t.name}: ${err.message}`);
    }
    done++;
    await sleep(30);
  }
  // Candidates found before 0.22.7 have no TMDB record yet: read it once.
  let backfilled = 0;
  for (const [k, v] of Object.entries(cache)) {
    if (!v.match || v.match.evidence) continue;
    try {
      const d = await tmdb(`/${k.startsWith('series|') ? 'tv' : 'movie'}/${v.match.tmdbId}?append_to_response=credits`, key);
      v.match.evidence = evidenceOf(d);
      backfilled++;
    } catch (err) {
      console.warn(`${k}: ${err.message}`);
    }
    await sleep(30);
  }
  fs.writeFileSync(OUT, JSON.stringify(cache));
  console.log(`TMDB matching: ${done} looked up, ${matched} candidates, ${backfilled} records read, ${Math.max(0, todo.length - done)} left for later runs`);
  // 0.22.7: decide per title whether the candidate is the same film.
  const { assignTmdbIdentities } = require('./tmdb-identity');
  const titles = assignTmdbIdentities(path.join(ROOT, 'data'));
  fs.writeFileSync(path.join(ROOT, 'data', 'tmdb-identity.json'), `${JSON.stringify({ generatedAt: new Date().toISOString(), titles }, null, 1)}\n`);
  const c = {};
  for (const v of Object.values(titles)) c[v.verdict] = (c[v.verdict] || 0) + 1;
  console.log('TMDB identity:', c);
}

if (require.main === module) main();

module.exports = { findMatch, evidenceOf };
