'use strict';
// R70: builds data/tubi-extra.json from the UK Tubi sweep (research/r70/tubi-*-raw.json, built-in browser, 20 Dec 2026).
// Films and series Tubi lists with country Nigeria, DRM-free HLS, not already in data/tubi.json.
// Joins a catalogue title only on the same IMDb id; a name already used by another catalogue title is left out.
const fs = require('fs');
const path = require('path');
const { loadData } = require('../../src/data');
const { normalize } = require('../../src/text');

const root = path.join(__dirname, '..', '..');
// The catalogue as it stands without this file's previous output.
try { fs.unlinkSync(path.join(root, 'data', 'tubi-extra.json')); } catch { /* first run */ }
const data = loadData(path.join(root, 'data'));
const tubi = JSON.parse(fs.readFileSync(path.join(root, 'data', 'tubi.json'), 'utf8'));
// R71: Nigerian productions Tubi labels with another country, checked by hand (research/r71/tubi-relabelled-raw.json).
const relabelled = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'r71', 'tubi-relabelled-raw.json'), 'utf8'));
const films = [...JSON.parse(fs.readFileSync(path.join(__dirname, 'tubi-films-raw.json'), 'utf8')), ...relabelled.films];
const series = [...JSON.parse(fs.readFileSync(path.join(__dirname, 'tubi-series-raw.json'), 'utf8')), ...relabelled.series];
// IMDb ids are issued in order: an id far below what titles of that year received is someone else's film.
const plausibleImdb = (imdb, year) => {
  const n = Number(String(imdb || '').match(/^tt(\d+)$/)?.[1]);
  if (!n || !year) return false;
  const min = year >= 2019 ? 8e6 : year >= 2016 ? 4e6 : year >= 2013 ? 2.3e6 : year >= 2010 ? 1.2e6 : year >= 2005 ? 4e5 : 0;
  return n >= min * 0.6;
};

const strip = (id) => String(id).replace(/^0+/, '');
const known = new Map(tubi.titles.map((e) => [strip(e.tubiId), e]));
const byImdb = new Map();
for (const t of data.titles) {
  if (/^tt\d+$/.test(t.id)) byImdb.set(t.id, t.id);
  if (/^tt\d+$/.test(t.imdbId || '')) byImdb.set(t.imdbId, t.id);
}
for (const [k, v] of data.alias) if (/^tt\d+$/.test(k)) byImdb.set(k, v);
const nameTaken = new Map();
for (const t of data.titles) if (!/^snaija-tubi-/.test(t.id)) nameTaken.set(normalize(t.name), t);
const LANG = { English: 'en', Yoruba: 'yo', Igbo: 'ig', Hausa: 'ha' };
const langs = (s) => [...new Set(String(s || '').split(/,\s*/).map((x) => LANG[x.trim()]).filter(Boolean))];
const today = '2026-12-20';

const out = { generatedAt: new Date().toISOString(), source: 'Tubi UK search sweep (research/r70)', titles: [], episodes: {} };
const report = { filmsSeen: films.length, filmsAlready: 0, filmsNew: 0, filmsJoined: 0, filmsShort: [], filmsNameTaken: [], filmsNotNigerian: [], seriesNew: [], seriesEpisodesFor: [], seriesSkipped: [] };

for (const f of films) {
  const [id, title, year, minutes, lang, imdbRaw, res, actors, directors, genres, desc, poster, bg, country] = f;
  const imdb = plausibleImdb(imdbRaw, year) ? imdbRaw : '';
  if (known.has(strip(id))) { report.filmsAlready++; continue; }
  if (!/nigeria/i.test(country || '')) { report.filmsNotNigerian.push(title); continue; }
  if (minutes < 45) { report.filmsShort.push(`${title} (${minutes} min)`); continue; }
  const e = { tubiId: id, type: 'movie', name: title, year, languages: langs(lang).length ? langs(lang) : ['en'], genres, runtime: `${minutes} min`, description: desc, cast: actors, director: directors, poster, background: bg, collection: 'search', firstSeen: today, lastListed: today, country, imdbId: imdb || undefined, quality: res };
  const joined = imdb && byImdb.get(imdb);
  if (joined) {
    e.identity = { titleId: joined, verdict: 'same', confidence: 'high', evidence: [`same IMDb ID ${imdb}`], conflicts: [] };
    report.filmsJoined++;
  } else if (nameTaken.has(normalize(title))) {
    report.filmsNameTaken.push(`${title} (${year}) vs ${nameTaken.get(normalize(title)).id}`);
    continue;
  } else {
    report.filmsNew++;
  }
  out.titles.push(e);
}

const seenSeries = new Set();
for (const s of series) {
  const k = strip(s.id);
  const eps = s.eps.map(([season, episode, tubiId, minutes, t]) => ({ season, episode, tubiId, minutes, title: t || `Episode ${episode}` }))
    .filter((v) => Number.isFinite(v.season) && Number.isFinite(v.episode));
  const dupKey = normalize(s.title);
  const existing = known.get(k);
  if (existing) {
    out.episodes[existing.tubiId] = eps;
    seenSeries.add(dupKey);
    report.seriesEpisodesFor.push(`${s.title}: ${eps.length}`);
    continue;
  }
  if (seenSeries.has(dupKey)) { report.seriesSkipped.push(`${s.title} (${s.id}): second Tubi listing`); continue; }
  if (nameTaken.has(dupKey)) { report.seriesSkipped.push(`${s.title}: name used by ${nameTaken.get(dupKey).id}`); continue; }
  if (eps.length < 2) { report.seriesSkipped.push(`${s.title}: ${eps.length} episode listed (not a complete series)`); continue; }
  if (/staywellworld/i.test(s.title)) { report.seriesSkipped.push(`${s.title}: health-education anthology, not drama`); continue; }
  seenSeries.add(dupKey);
  out.titles.push({ tubiId: s.id, type: 'series', name: s.title, year: s.year, languages: langs(s.lang).length ? langs(s.lang) : ['en'], genres: s.tags, description: s.desc, cast: s.actors, director: s.directors, poster: s.poster, background: s.bg, collection: 'search', firstSeen: today, lastListed: today, country: s.country, imdbId: plausibleImdb(s.imdb, s.year) ? s.imdb : undefined });
  out.episodes[s.id] = eps;
  report.seriesNew.push(`${s.title} (${s.year}): ${eps.length}`);
}
// Second listings of series already in tubi.json share names; drop any new series whose name matches a known one.
const knownSeriesNames = new Set(tubi.titles.filter((e) => e.type === 'series').map((e) => normalize(e.name)));
out.titles = out.titles.filter((e) => e.type !== 'series' || !knownSeriesNames.has(normalize(e.name)) || (report.seriesSkipped.push(`${e.name} (${e.tubiId}): already in tubi.json`), delete out.episodes[e.tubiId], false));

// Tubi ids with a DRM-free, full-length stream from the UK, checked title by title: the R69 check of data/tubi.json
// (research/r69/tubi-scan.json) and every title of this sweep. Private installs list these titles (data.js).
const r69 = JSON.parse(fs.readFileSync(path.join(root, 'research', 'r69', 'tubi-scan.json'), 'utf8'));
out.playable = [...new Set([...r69.clearHls, ...out.titles.map((e) => e.tubiId), ...Object.keys(out.episodes)])];
fs.writeFileSync(path.join(root, 'data', 'tubi-extra.json'), `${JSON.stringify(out, null, 1)}\n`);
fs.writeFileSync(path.join(__dirname, 'tubi-extra-report.json'), `${JSON.stringify(report, null, 1)}\n`);
console.log(JSON.stringify({ ...report, filmsShort: report.filmsShort.length, filmsNameTaken: report.filmsNameTaken.length, notNigerian: report.filmsNotNigerian.length }, null, 1));
