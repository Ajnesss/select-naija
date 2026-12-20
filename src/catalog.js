'use strict';

const { LANGUAGES } = require('./data');
const { normalize } = require('./text');
const { nameKey, availabilityLine } = require('./title-guard');
const { linkState, isShown } = require('./states');
const { DEFAULT, wantsTitle } = require('./config');
// Library default (tests, scripts): every source. The server always passes the viewer's settings.
const ALL = Object.freeze({ ...DEFAULT, apps: true });

const PAGE_SIZE = 50;
const CLASSIC_BEFORE = 2010;

// Rows shown in Nuvio. Every row supports a filter (genre extra) and paging (skip).
const ROWS = [
  { id: 'snaija-new', type: 'movie', name: 'New on Select Naija', match: () => true, sort: 'newest', option: 'new' },
  { id: 'snaija-english', type: 'movie', name: 'Nollywood (English)', match: (t) => t.languages.includes('en'), lang: 'en' },
  { id: 'snaija-yoruba', type: 'movie', name: 'Yoruba films', match: (t) => t.languages.includes('yo'), lang: 'yo' },
  { id: 'snaija-igbo', type: 'movie', name: 'Igbo films', match: (t) => t.languages.includes('ig'), lang: 'ig' },
  { id: 'snaija-hausa', type: 'movie', name: 'Hausa films', match: (t) => t.languages.includes('ha'), lang: 'ha' },
  { id: 'snaija-other-languages', type: 'movie', name: 'Pidgin & other languages', match: (t) => t.languages.some((l) => !['en', 'yo', 'ig', 'ha'].includes(l)), lang: 'other' },
  { id: 'snaija-series', type: 'series', name: 'Nigerian series', match: () => true, option: 'series' },
  { id: 'snaija-classics', type: 'movie', name: 'Nigerian classics', match: (t) => t.year && t.year < CLASSIC_BEFORE && !t.yearIsUpload, option: 'classics' },
];

function decadeOf(year) {
  return year ? `${Math.floor(year / 10) * 10}s` : null;
}

function accessOptions(title, data, now) {
  const out = new Set();
  for (const link of linksForTitle(title.id, data)) {
    if (!isShown(linkState(data.status.links[link.id], now))) continue;
    const provider = data.providerById.get(link.provider);
    if (provider) out.add(provider.access === 'free' ? 'Free to watch' : 'Subscription or rental');
  }
  return [...out];
}

function linksForTitle(titleId, data) {
  if (data.linksByTitle) return data.linksByTitle.get(titleId) || [];
  const out = [];
  for (const [key, links] of data.linksByStreamId) {
    if (key === titleId || key.startsWith(`${titleId}:`)) out.push(...links);
  }
  return out;
}

// Which titles are available, and their filter labels, worked out once a minute per loaded data set:
// with tens of thousands of titles, doing it per request would take seconds.
const CACHE_MS = 60 * 1000;
const caches = new WeakMap();

function snapshot(data, now) {
  const c = caches.get(data);
  if (c && Math.abs(now - c.at) < CACHE_MS) return c;
  const available = new Set();
  const availableYoutubeOnly = new Set();
  for (const t of data.titles) {
    const shown = linksForTitle(t.id, data).filter((l) => isShown(linkState(data.status.links[l.id], now)));
    if (shown.length) available.add(t.id);
    if (shown.some((l) => l.kind === 'youtube' || l.kind === 'direct')) availableYoutubeOnly.add(t.id);
  }
  const fresh = { at: now, available, availableYoutubeOnly, labels: new Map(), rowOptions: new Map(), sorted: new Map() };
  caches.set(data, fresh);
  return fresh;
}

// A title appears in rows only when at least one of its links is currently shown.
// With "other free sources" switched off, titles only on Tubi, Plex etc. are left out too.
function isAvailable(title, data, now, cfg = ALL) {
  const snap = snapshot(data, now);
  // Titles played through a private-install provider (e.g. FaithStream) only show on private installs.
  if (cfg.private && title.live?.length) return true;
  return (cfg.apps === false ? snap.availableYoutubeOnly : snap.available).has(title.id);
}

// Filter labels a title answers to: its genres, languages, decade, category and access.
function filterLabels(title, data, now) {
  const cache = snapshot(data, now).labels;
  if (cache.has(title.id)) return cache.get(title.id);
  const labels = [...(title.genres || [])];
  for (const l of title.languages || []) if (LANGUAGES[l]) labels.push(LANGUAGES[l]);
  const decade = decadeOf(title.year);
  if (decade) labels.push(decade);
  labels.push(...accessOptions(title, data, now));
  cache.set(title.id, labels);
  return labels;
}

function rowOptions(row, data, now) {
  const cache = snapshot(data, now).rowOptions;
  if (cache.has(row.id)) return cache.get(row.id);
  const set = new Set();
  for (const t of data.titles) {
    if (t.type !== row.type || t.category === 'test' || !row.match(t)) continue;
    if (!isAvailable(t, data, now)) continue;
    for (const label of filterLabels(t, data, now)) set.add(label);
  }
  const options = [...set].sort();
  cache.set(row.id, options);
  return options;
}

function rowEnabled(row, cfg) {
  if (row.lang) return cfg.langs.includes(row.lang);
  return !row.option || cfg.rows.includes(row.option);
}

function manifestCatalogs(data, now = Date.now(), { diagnostics = false, config = DEFAULT } = {}) {
  // Rows with nothing in them right now are left out rather than shown empty.
  const catalogs = ROWS.filter((row) => rowEnabled(row, config) && rowOptions(row, data, now).length && queryCatalog(row.type, row.id, {}, data, now, config).length).map((row) => ({
    type: row.type,
    id: row.id,
    name: row.name,
    extra: [
      { name: 'genre', options: rowOptions(row, data, now), isRequired: false },
      { name: 'skip', isRequired: false },
    ],
  }));
  catalogs.push(
    { type: 'movie', id: 'snaija-search', name: 'Select Naija', extra: [{ name: 'search', isRequired: true }] },
    { type: 'series', id: 'snaija-search', name: 'Select Naija', extra: [{ name: 'search', isRequired: true }] },
  );
  if (diagnostics) {
    catalogs.push({ type: 'movie', id: 'snaija-diagnostics', name: 'Select Naija diagnostics', extra: [] });
  }
  return catalogs;
}

function posterFor(title) {
  if (title.poster) return title.poster;
  const text = encodeURIComponent(`${title.name}${title.year ? `\n(${title.year})` : ''}`);
  return `https://placehold.co/300x450/1b5e20/ffffff/png?font=roboto&text=${text}`;
}

function toPreview(title, data) {
  const note = data?.guard?.notes.get(title.id);
  const rel = data?.guard?.releaseByImdb.get(title.id);
  const relNote = rel ? releaseNote(rel, data) : '';
  return {
    id: title.id,
    type: title.type,
    name: title.name,
    poster: posterFor(title),
    posterShape: title.posterShape || 'poster',
    releaseInfo: title.year ? String(title.year) : undefined,
    genres: title.genres || [],
    description: [note, relNote].filter(Boolean).map((x) => `${x} `).join('') + incompleteNote(title) + (title.description || '') || undefined,
  };
}

/** A release's verified information (data/releases.json). Shown on its page; never a stream. */
function releaseNote(rel, data) {
  const playable = data?.byId.has(rel.imdb) && (data.linksByTitle.get(rel.imdb) || []).some((l) => l.kind === 'youtube' || l.kind === 'direct');
  if (playable) return '';
  const outside = data?.byId.has(rel.imdb) && (data.linksByTitle.get(rel.imdb) || []).length;
  return `${outside ? 'Not playable in Nuvio: Select Naija only has an outside link for this film.' : 'Not playable in Select Naija yet.'} ${availabilityLine(rel)}`.trim();
}

/** Preview for a release Select Naija lists only as information (data/releases.json, IMDb ID). */
function releasePreview(rel, data) {
  const t = data.byId.get(rel.imdb);
  if (t) return toPreview(t, data);
  return { id: rel.imdb, type: 'movie', name: rel.title, poster: undefined, posterShape: 'poster', releaseInfo: rel.year ? String(rel.year) : undefined, genres: [], description: releaseNote(rel, data) };
}

/** Honest label for a film whose earlier parts were never uploaded ("Part 1 isn't available"). */
function incompleteNote(title) {
  if (title.incomplete) return `Incomplete: ${title.incomplete} `;
  const m = title.partsMissing;
  if (!m?.length) return '';
  return `Incomplete: part${m.length > 1 ? 's' : ''} ${m.join(', ')} ${m.length > 1 ? "aren't" : "isn't"} available. `;
}

function searchScore(title, query, data) {
  const q = normalize(query);
  if (!q) return 0;
  // An alternative name that belongs to a different, famous film no longer answers searches (src/title-guard.js).
  const hidden = data?.guard?.hiddenNames.get(title.id);
  const names = [title.name, title.originalName, ...(title.aliases || [])].filter(Boolean).map(normalize).filter((n) => !hidden?.has(n));
  let best = 0;
  for (const n of names) {
    if (n === q) best = Math.max(best, 100);
    else if (n.startsWith(`${q} `)) best = Math.max(best, 80);
    // "ori" is a word of "Ori (Fate)" but only the start of "Original Sin": a whole word ranks above part of one.
    else if (n.startsWith(q)) best = Math.max(best, 45);
    else if (` ${n} `.includes(` ${q} `)) best = Math.max(best, 60);
    else if (q.split(' ').every((w) => n.includes(w))) best = Math.max(best, 40);
  }
  const people = [...(title.cast || []), ...(title.director || [])].map(normalize);
  if (best === 0 && people.some((p) => p.includes(q))) best = 30;
  // "Adunni Eniola Ajao" or "Adunni 2026": a title word plus a credited person's full name (two or more of
  // their name words) or the year, as people type them into Nuvio's search. Every word must be accounted for,
  // at least one by the film's own name. A lone first name ("love", "grace") never counts as a person.
  if (best === 0) {
    const words = q.split(' ');
    const nameWords = new Set(names.join(' ').split(' '));
    const year = title.year ? String(title.year) : '';
    const rest = words.filter((w) => !nameWords.has(w) && w !== year);
    const usedYear = words.includes(year);
    const person = rest.length >= 2 && people.some((p) => { const pw = p.split(' '); return rest.every((w) => pw.includes(w)); });
    if (words.length > 1 && words.some((w) => nameWords.has(w)) && (rest.length === 0 ? usedYear : person)) best = 35;
  }
  // Listed after other results under the name of a famous film it is not (or is not confirmed to be).
  if (best > 0 && data?.guard?.demote.get(title.id)?.has(nameKey(query))) best = Math.min(best, 10);
  return best;
}

/**
 * Answers a catalogue request. extra = { genre, search, skip }.
 * Rows list only titles with a shown link; search finds every catalogued title that has one.
 */
function queryCatalog(type, id, extra, data, now = Date.now(), cfg = ALL) {
  const skip = Math.max(0, parseInt(extra.skip, 10) || 0);

  if (id === 'snaija-search') {
    if (!extra.search) return [];
    // A notable release searched by its name comes first, with its verified information, even when Select Naija
    // has no playable copy (data/releases.json). It is information, not a stream.
    const qk = nameKey(extra.search);
    const rels = type === 'movie' ? (data.guard?.releases || []).filter((r) => r.imdb && r.keys.has(qk)) : [];
    const relIds = new Set(rels.map((r) => r.imdb));
    const found = data.titles
      .filter((t) => t.type === type && t.category !== 'test' && !relIds.has(t.id) && wantsTitle(t, cfg) && isAvailable(t, data, now, cfg))
      .map((t) => ({ t, score: searchScore(t, extra.search, data) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || (b.t.year || 0) - (a.t.year || 0))
      .map((x) => toPreview(x.t, data));
    return [...rels.map((r) => releasePreview(r, data)), ...found].slice(skip, skip + PAGE_SIZE);
  }

  if (id === 'snaija-diagnostics') {
    return data.titles.filter((t) => t.category === 'test' && t.type === type).map((t) => toPreview(t, data));
  }

  const row = ROWS.find((r) => r.id === id && r.type === type);
  if (!row) return [];
  const snap = snapshot(data, now);
  // Private installs list more titles (live providers), so their rows are cached apart from public installs'.
  const langKey = `${cfg.langs.join('.')}|${cfg.apps === false ? 'yt' : 'all'}|${cfg.private ? 'private' : 'public'}`;
  const key = `${row.id}|${extra.genre || ''}|${langKey}`;
  let list = snap.sorted.get(key);
  if (!list) {
    list = data.titles.filter((t) => t.type === type && t.category !== 'test' && row.match(t) && (row.lang || wantsTitle(t, cfg)) && isAvailable(t, data, now, cfg));
    if (extra.genre) list = list.filter((t) => filterLabels(t, data, now).includes(extra.genre));
    // Newest first: when the title (or its latest part or episode) was added, else its release year.
    const when = (t) => t.uploadedAt || (t.year ? `${t.year}-01-01` : '');
    if (row.sort === 'oldest') list.sort((a, b) => (a.year || 9999) - (b.year || 9999) || a.name.localeCompare(b.name));
    else list.sort((a, b) => (when(b) > when(a) ? 1 : when(b) < when(a) ? -1 : a.name.localeCompare(b.name)));
    snap.sorted.set(key, list);
  }
  return list.slice(skip, skip + PAGE_SIZE).map((t) => toPreview(t, data));
}

// An old ID (merged entry or data/id-moves.json redirect) opens the current film, but the reply keeps the ID that was
// asked for: Nuvio keys a saved film, its "saved" state and its watch progress on meta.id.
function metaFor(id, data) {
  const moved = data.episodeMoves?.get(id);
  const t = data.byId.get(moved && !moved.keep ? moved.to : data.alias?.get(id) || id);
  if (!t) {
    const rel = data.guard?.releaseByImdb.get(id);
    return rel ? { ...releasePreview(rel, data), runtime: rel.runtime ? `${rel.runtime} min` : undefined, cast: rel.cast, director: rel.directors?.length ? rel.directors : undefined, country: 'NG' } : null;
  }
  const meta = {
    ...toPreview(t, data),
    id,
    background: t.background || undefined,
    runtime: t.runtime || undefined,
    language: (t.languages || []).map((l) => LANGUAGES[l] || l).join(', ') || undefined,
    cast: t.cast || undefined,
    director: t.director || undefined,
    country: t.country || undefined,
  };
  if (t.type === 'series' && moved && !moved.keep && moved.episodes.movie) {
    // A saved film that is now one episode of a series (round 64): it stays a film, playing that episode.
    const [s, e] = moved.episodes.movie.split(':').map(Number);
    const v = (t.videos || []).find((x) => x.season === s && x.episode === e) || {};
    Object.assign(meta, { type: 'movie', name: `${t.name}: ${v.title || (s > 1 ? `Season ${s} Episode ${e}` : `Episode ${e}`)}` });
  } else if (t.type === 'series' && moved && !moved.keep) {
    // Only the episodes that were saved under this old ID, with their old numbers (see data/episode-moves.json).
    meta.videos = Object.entries(moved.episodes).map(([oldKey, newKey]) => {
      const [season, episode] = oldKey.split(':').map(Number);
      const [s, e] = newKey.split(':').map(Number);
      const v = (t.videos || []).find((x) => x.season === s && x.episode === e) || {};
      return { id: `${id}:${oldKey}`, title: v.title || `Season ${s} Episode ${e}`, season, episode, released: v.released || undefined };
    });
  } else if (t.type === 'series') {
    meta.videos = (t.videos || []).map((v) => ({
      id: `${id}:${v.season}:${v.episode}`,
      title: v.title || `Episode ${v.episode}`,
      season: v.season,
      episode: v.episode,
      released: v.released || undefined,
    }));
    // A kept old entry still lists the episodes that moved out of it, under their old numbers. An entry renumbered
    // in place (moved.to is itself, round 64) does not: those uploads are already listed under their true numbers,
    // and the saved keys still play (src/streams.js).
    if (moved?.keep && moved.to !== id) {
      for (const [oldKey, newKey] of Object.entries(moved.episodes)) {
        const [season, episode] = oldKey.split(':').map(Number);
        const to = data.byId.get(moved.to);
        meta.videos.push({ id: `${id}:${oldKey}`, title: newKey === 'movie' ? to?.name || `Episode ${episode}` : `Season ${season} Episode ${episode}`, season, episode });
      }
      meta.videos.sort((a, b) => a.season - b.season || a.episode - b.episode);
    }
  }
  return meta;
}

module.exports = { ROWS, manifestCatalogs, queryCatalog, metaFor, isAvailable, linksForTitle, searchScore, PAGE_SIZE };
