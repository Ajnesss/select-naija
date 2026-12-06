#!/usr/bin/env node
'use strict';
// One-off research (manual workflow): reads TMDB's own record (details, credits, external IDs, alternative titles)
// for every TMDB film or series that data/tmdb-matches.json attaches to a channel upload, for the 0.22.7 identity
// audit. Writes research/identity/tmdb-evidence.json. Needs TMDB_API_KEY (free API key, no account access).
const fs = require('fs');
const path = require('path');

const API = 'https://api.themoviedb.org/3';
const OUT = path.join(__dirname, '..', 'research', 'identity', 'tmdb-evidence.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(p, key) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(`${API}${p}${p.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(20000) });
    if (res.status === 429) { await sleep(2000 * (i + 1)); continue; }
    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    return res.json();
  }
  throw new Error('TMDB rate limit');
}

(async () => {
  const key = process.env.TMDB_API_KEY;
  if (!key) { console.error('No TMDB_API_KEY.'); process.exit(1); }
  const matches = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'tmdb-matches.json'), 'utf8'));
  const want = new Map();
  for (const [k, v] of Object.entries(matches)) if (v.match?.tmdbId) want.set(`${k.split('|')[0] === 'series' ? 'tv' : 'movie'}/${v.match.tmdbId}`, true);
  const out = {};
  for (const id of want.keys()) {
    try {
      const d = await get(`/${id}?append_to_response=credits,external_ids,alternative_titles`, key);
      out[id] = {
        title: d.title || d.name, originalTitle: d.original_title || d.original_name, language: d.original_language,
        date: d.release_date || d.first_air_date || null, runtime: d.runtime || (d.episode_run_time || [])[0] || null,
        countries: [...new Set([...(d.production_countries || []).map((x) => x.iso_3166_1), ...(d.origin_country || [])])],
        companies: (d.production_companies || []).map((x) => x.name), overview: d.overview || '',
        cast: (d.credits?.cast || []).slice(0, 20).map((x) => x.name),
        directors: (d.credits?.crew || []).filter((x) => x.job === 'Director').map((x) => x.name),
        writers: (d.credits?.crew || []).filter((x) => /Writer|Screenplay|Story/.test(x.job)).map((x) => x.name).slice(0, 5),
        producers: (d.credits?.crew || []).filter((x) => /Producer/.test(x.job)).map((x) => x.name).slice(0, 8),
        imdbId: d.external_ids?.imdb_id || null,
        alternativeTitles: (d.alternative_titles?.titles || d.alternative_titles?.results || []).map((x) => x.title),
        poster: d.poster_path || null,
      };
    } catch (e) {
      out[id] = { error: String(e.message || e) };
    }
    await sleep(60);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify({ fetchedAt: new Date().toISOString(), records: out }, null, 1)}\n`);
  console.log(`TMDB evidence: ${Object.values(out).filter((x) => !x.error).length} of ${want.size} records read`);
})();
