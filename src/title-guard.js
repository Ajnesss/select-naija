'use strict';
// 0.26.0 famous-title guard. Channel uploads (YouTube, Dailymotion) sometimes carry the title of a well-known
// release they are not: a distributor re-titles an older film "Oversabi Aunty" or "Warlord" while the real film is in
// cinemas. Without a guard, searching the famous title shows that upload as if it were the film.
//
// For every channel entry whose own name, or a searchable alternative name, is the name of a NOTABLE release, the
// upload's own data (credited cast, upload date, running time, director, producer) is compared with the release's
// credits using the tested TMDB identity verdict (src/tmdb-identity.js). Name matching only selects what to
// compare; it never decides anything. Outcomes:
//   matches       same film: nothing changes.
//   older         uploaded (or dated in its title) before the release: an older film of the same name. Kept as is;
//                 the release is listed first when its name is searched.
//   different     hard conflict (casts share no one, other director/producer): kept, with a note saying it is not
//                 the release; listed after other results for that release's name.
//   unconfirmed   neither: kept, with a note saying it is not confirmed as the release; listed after other results.
//   unverifiable  the release has no credits on file: nothing changes until credits exist.
// An alternative name that belongs to a different film (a re-titled copy merged into its real film) stops answering
// searches for that name. The ID redirect from the old entry is untouched, so saved films keep opening.
// Nothing here removes a stream, changes an ID or a redirect, or merges anything.
//
// Notable releases: data/releases.json (hand-verified, sourced) and catalogue entries with an IMDb/TMDB ID (present
// because TMDB/JustWatch list a UK offer). Other TMDB records never trigger the guard: uploads under those names
// are often the genuine classic (e.g. a 1994 "Glamour Girls").
const fs = require('fs');
const path = require('path');
const { normalize } = require('./text');
const { identifyTmdb, uploadCredits, uploadProducer, uploadDirector } = require('./tmdb-identity');

const readJson = (f, fallback) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; } };
const minutes = (r) => { const m = String(r ?? '').match(/(\d+)/); return m ? Number(m[1]) : null; };
const nameKey = (s) => normalize(s || '').replace(/^the /, '').trim();

/** Search keys of a release name: the full name and its main title (before ":" or "("), without a leading "the". */
function keysOf(name) {
  const out = new Set();
  const add = (s) => { const k = nameKey(s); if (k.length >= 3) out.add(k); };
  add(name);
  const main = String(name || '').split(/\s*[:(]\s*|\s+-\s+/)[0];
  if (main && main !== name) add(main);
  return out;
}

function references(data, dataDir) {
  const refs = [];
  for (const r of readJson(path.join(dataDir, 'releases.json'), { releases: [] }).releases || []) {
    refs.push({ ...r, from: 'releases', countries: ['NG'] });
  }
  // Credits for catalogue releases come from TMDB records already cached by scripts/match-tmdb.js.
  const credits = new Map();
  for (const x of Object.values(readJson(path.join(dataDir, 'tmdb-matches.json'), {}))) {
    const m = x?.match;
    if (!m?.evidence) continue;
    const c = { date: m.evidence.date, cast: m.evidence.cast || [], directors: m.evidence.directors || [], producers: m.evidence.producers || [],
      companies: m.evidence.companies || [], countries: m.evidence.countries || [], overview: m.evidence.overview || '', runtime: m.evidence.runtime || m.runtime };
    if (m.imdbId) credits.set(m.imdbId, c);
    if (m.tmdbId) credits.set(`tmdb:${m.tmdbId}`, c);
  }
  for (const t of data.titles) {
    if (!/^(tt\d+|snaija-tmdb-)/.test(t.id)) continue;
    if (refs.some((r) => r.imdb === t.id)) continue;
    const c = credits.get(t.id) || (t.tmdbId && credits.get(`tmdb:${t.tmdbId}`)) || {};
    refs.push({ title: t.name, year: t.year, runtime: minutes(t.runtime), imdb: /^tt/.test(t.id) ? t.id : null, ...c,
      countries: c.countries || [], from: 'catalogue' });
  }
  for (const r of refs) {
    r.catalogueId = r.imdb && data.byId.has(r.imdb) ? r.imdb : (r.from === 'catalogue' ? r.imdb : null);
    r.keys = new Set([...keysOf(r.title), ...(r.akas || []).flatMap((a) => [...keysOf(a)])]);
  }
  return refs;
}

function uploadFacts(t, data, videos) {
  const ups = (data.linksByTitle?.get(t.id) || data.allLinks.filter((l) => l.titleId === t.id))
    .filter((l) => l.provider === 'youtube').map((l) => videos.get(l.ytId || String(l.id).slice(3))).filter(Boolean);
  const titles = ups.map((u) => u.title || '');
  const descs = [...ups.map((u) => u.description || ''), t.description || ''];
  const dates = ups.map((u) => (u.created_time ? new Date(u.created_time * 1000).toISOString().slice(0, 10) : null)).filter(Boolean).sort();
  // No per-video date (Dailymotion): when the entry's year is its upload year, the upload happened by 31 Dec that year.
  const first = dates[0] || (t.yearIsUpload && t.year ? `${t.year}-12-31` : null);
  const longest = ups.reduce((m, u) => Math.max(m, u.duration || 0), 0);
  return {
    name: t.name, year: t.year, yearIsUpload: t.yearIsUpload, uploadDate: first, uploadYear: first ? Number(first.slice(0, 4)) : null,
    channel: ups[0]?.channel || t.channelName || null, cast: [...new Set([...(t.cast || []), ...uploadCredits(titles, descs, t.name)])],
    minutes: longest ? Math.round(longest / 60) : minutes(t.runtime), text: [...titles, ...descs].join(' '),
    producer: uploadProducer(descs), director: uploadDirector(descs),
  };
}

/** Outcome for one upload against one release (see the header). */
function judge(ref, up) {
  if (!(ref.cast || []).length) return { outcome: 'unverifiable', evidence: [], conflicts: [] };
  const v = identifyTmdb({ date: ref.date || null, year: ref.year, countries: ref.countries || [], companies: ref.companies || [], cast: ref.cast,
    directors: ref.directors || [], producers: ref.producers || [], overview: ref.overview || '', runtime: ref.runtime || null }, up);
  const before = v.conflicts.some((c) => /is after the upload/.test(c));
  const statedOlder = up.yearIsUpload === false && up.year && ref.year && up.year < ref.year - 1;
  let outcome;
  // One shared star is not enough to call an upload the famous film: distributors credit big names freely.
  if (v.verdict === 'same' && v.confidence === 'high') outcome = 'matches';
  else if (before || statedOlder) outcome = 'older';
  else if (v.verdict === 'different') outcome = 'different';
  else outcome = 'unconfirmed';
  return { outcome, evidence: v.evidence, conflicts: v.conflicts };
}

function filmLabel(ref) {
  const who = (ref.cast || []).slice(0, 2).join(', ');
  return `the ${ref.year ? `${ref.year} ` : ''}film "${ref.title}"${who ? ` (${who})` : ''}`;
}

/**
 * Builds the guard for loaded data. Returns:
 *   notes: Map entryId -> note shown at the top of its description
 *   demote: Map entryId -> Set of search keys under which it is listed last
 *   hiddenNames: Map entryId -> Set of normalised alternative names that no longer answer searches
 *   releases: release records (with keys), findings: every comparison made (for review and tests)
 */
function buildGuard(data, dataDir, { videos } = {}) {
  const refs = references(data, dataDir);
  const byKey = new Map();
  for (const r of refs) for (const k of r.keys) { if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(r); }
  if (!videos) {
    videos = new Map();
    const yv = readJson(path.join(dataDir, 'youtube-videos.json'), {});
    for (const c of Object.values(yv)) for (const v of c.videos || []) videos.set(v.id, { ...v, channel: (c.title || '').trim() });
  }
  const notes = new Map();
  const demote = new Map();
  const hiddenNames = new Map();
  const findings = [];
  const add = (m, k, v) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(v); };
  for (const t of data.titles) {
    if (!/^snaija-(yt|dm)-/.test(t.id)) continue;
    const names = [{ name: t.name, via: 'title' }, ...(t.aliases || []).map((a) => ({ name: a, via: 'alias' }))];
    const pairs = [];
    for (const n of names) {
      for (const r of byKey.get(nameKey(n.name)) || []) {
        if (r.catalogueId === t.id || pairs.some((p) => p.r === r)) continue;
        pairs.push({ r, ...n });
      }
    }
    if (!pairs.length) continue;
    const up = uploadFacts(t, data, videos);
    for (const { r, name, via } of pairs) {
      const j = judge(r, up);
      findings.push({ entry: t.id, name, via, release: r.title, year: r.year, imdb: r.imdb || null, channel: up.channel, ...j });
      const key = nameKey(name);
      if (j.outcome === 'older' || j.outcome === 'different') {
        if (via === 'alias') add(hiddenNames, t.id, normalize(name));
      }
      if (via !== 'title') continue;
      if (j.outcome === 'different') {
        notes.set(t.id, `Not ${filmLabel(r)}. This is a different film${up.channel ? ` uploaded by ${up.channel}` : ''}.`);
        add(demote, t.id, key);
      } else if (j.outcome === 'unconfirmed') {
        notes.set(t.id, `Not confirmed as ${filmLabel(r)}${up.channel ? `. Uploaded by ${up.channel}` : ''}.`);
        add(demote, t.id, key);
      }
    }
  }
  const releases = refs.filter((r) => r.from === 'releases');
  return { notes, demote, hiddenNames, releases, findings };
}

/** One line on where a release can be watched, from its dated, sourced record. Information only. */
function availabilityLine(rel) {
  const offers = (rel.availabilityUK || []).map((a) => `${a.provider} (${a.offer === 'free' ? 'free' : a.offer}, UK, checked ${a.checked})`);
  if (offers.length) return `Where to watch: ${offers.join('; ')}.`;
  return rel.release ? `${rel.release}.` : '';
}

module.exports = { buildGuard, keysOf, nameKey, judge, availabilityLine };

/**
 * Server side: reads data/title-guard.json (written by scripts/title-guard.js) and data/releases.json. A verdict is
 * applied only while the entry still exists under the name it was judged by, so a stale file cannot mislabel a
 * changed entry. Missing file: no guard (behaviour as before 0.26.0), releases still answer searches.
 */
function loadGuard(data, dataDir) {
  const file = readJson(path.join(dataDir, 'title-guard.json'), { entries: {} });
  const notes = new Map();
  const demote = new Map();
  const hiddenNames = new Map();
  let applied = 0;
  let stale = 0;
  for (const [id, e] of Object.entries(file.entries || {})) {
    const t = data.byId.get(id);
    if (!t || t.name !== e.name) { stale += 1; continue; }
    applied += 1;
    if (e.note) notes.set(id, e.note);
    if (e.demote?.length) demote.set(id, new Set(e.demote));
    const own = new Set((t.aliases || []).map(normalize));
    const hide = (e.hiddenNames || []).filter((n) => own.has(n));
    if (hide.length) hiddenNames.set(id, new Set(hide));
  }
  const releases = (readJson(path.join(dataDir, 'releases.json'), { releases: [] }).releases || []).map((r) => ({
    ...r, keys: new Set([...keysOf(r.title), ...(r.akas || []).flatMap((a) => [...keysOf(a)])]),
  }));
  const releaseByImdb = new Map(releases.filter((r) => r.imdb).map((r) => [r.imdb, r]));
  return { notes, demote, hiddenNames, releases, releaseByImdb, applied, stale, generatedAt: file.generatedAt || null };
}

module.exports.loadGuard = loadGuard;
