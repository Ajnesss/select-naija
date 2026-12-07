#!/usr/bin/env node
'use strict';
// Round 47 — famous-title guard, DRY RUN. Reads production data; writes only research/out/r47-*.json.
// Question: which channel uploads sit under the title of a known release (cinema / streaming / TMDB film) but are not
// that film, and what does Mum then see in Nuvio search? Nothing here changes data, IDs, aliases or streams.
//
// Identity uses the existing, tested verdict (src/tmdb-identity.js identifyTmdb) against a reference record:
//   same       -> credits/synopsis/producer agree: the upload is (or is very likely) the film. Keep as is.
//   different  -> hard conflict (casts share no one, released after the upload, other director/producer).
//   uncertain  -> neither. Under a famous title that is still a risk: the label must not claim the famous film.
// Name matching only finds candidates to compare; a name match alone never decides anything.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { loadData } = require(path.join(ROOT, 'src/data'));
const { normalize } = require(path.join(ROOT, 'src/text'));
const { identifyTmdb, uploadCredits, uploadProducer, uploadDirector } = require(path.join(ROOT, 'src/tmdb-identity'));
const { queryCatalog, searchScore } = require(path.join(ROOT, 'src/catalog'));

const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const DATA = path.join(ROOT, 'data');
const mins = (r) => { const m = String(r ?? '').match(/(\d+)/); return m ? Number(m[1]) : null; };

// ---- name keys: full title, main title (before ':' or '('), without a leading "the" -------------------------------
function keysOf(name) {
  const out = new Set();
  const add = (s) => { const k = normalize(s || '').replace(/^the /, '').trim(); if (k.length >= 3) out.add(k); };
  add(name);
  const main = String(name || '').split(/\s*[:(]\s*|\s+-\s+/)[0];
  if (main && main !== name) add(main);
  return out;
}

// ---- reference releases ----------------------------------------------------------------------------------------
function buildRefs(d) {
  const refs = [];
  const hand = readJson(path.join(__dirname, 'r47-guard-refs.json'), { watchlist: [] });
  for (const w of hand.watchlist) {
    for (const r of w.refs || []) refs.push({ ...r, from: 'hand', query: w.query, identity: w.identity || 'known', countries: ['NG'] });
  }
  // Not on the watchlist, but the famous title Okiki's "Jagun Jagun" uploads borrow (Wikipedia/IMDb cast).
  refs.push({ title: 'Jagun Jagun', akas: ['Jagun Jagun (The Warrior)'], imdb: 'tt28546464', year: 2023, date: '2023-08-10', runtime: 134,
    cast: ['Femi Adebayo', 'Lateef Adedimeji', 'Odunlade Adekola', 'Ibrahim Yekini'], directors: [], from: 'hand', identity: 'known', countries: ['NG'] });

  // TMDB records cached by scripts/match-tmdb.js (have credits, date, runtime).
  const matches = readJson(path.join(DATA, 'tmdb-matches.json'), {});
  const seen = new Set(refs.map((r) => r.imdb).filter(Boolean));
  const byTmdb = new Map();
  for (const [key, x] of Object.entries(matches)) {
    const m = x.match;
    if (!m?.evidence) continue;
    byTmdb.set(m.tmdbId, { key, m });
  }
  for (const { key, m } of byTmdb.values()) {
    if (m.imdbId && seen.has(m.imdbId)) continue;
    const e = m.evidence;
    refs.push({ title: key.split('|')[1], year: e.year || m.year, date: e.date, runtime: e.runtime || m.runtime, cast: e.cast || [], directors: e.directors || [],
      producers: e.producers || [], companies: e.companies || [], countries: e.countries || [], overview: e.overview || '', imdb: m.imdbId, tmdbId: m.tmdbId, from: 'tmdb-cache', identity: 'known' });
    if (m.imdbId) seen.add(m.imdbId);
  }
  // Catalogue entries that are TMDB/IMDb releases themselves (no credits stored: only year/runtime checks possible).
  for (const t of d.titles) {
    if (!/^(tt\d+|snaija-tmdb-)/.test(t.id)) continue;
    const have = refs.find((r) => r.imdb === t.id || (t.tmdbId && r.tmdbId === t.tmdbId));
    if (have) { have.catalogueId = t.id; continue; }
    refs.push({ title: t.name, year: t.year, runtime: mins(t.runtime), cast: [], directors: [], imdb: /^tt/.test(t.id) ? t.id : null, tmdbId: t.tmdbId, catalogueId: t.id, from: 'catalogue', identity: 'known', countries: [] });
  }
  for (const r of refs) {
    if (!r.catalogueId && r.imdb && d.byId.has(r.imdb)) r.catalogueId = r.imdb;
    r.keys = new Set([...keysOf(r.title), ...(r.akas || []).flatMap((a) => [...keysOf(a)])]);
    // Notable = a release Mum might search for by name: hand-verified watchlist/famous films, or a catalogue entry
    // that exists because TMDB/JustWatch list a UK streaming offer. Other TMDB records (old video films, obscure
    // namesakes) never trigger the guard: uploads under those names are often the genuine classic.
    r.notable = r.from === 'hand' || !!r.catalogueId;
  }
  return refs;
}

// ---- upload facts for a channel entry ---------------------------------------------------------------------------
function uploadFacts(t, d, vid) {
  const links = d.allLinks.filter((l) => l.titleId === t.id);
  const ups = links.filter((l) => l.provider === 'youtube').map((l) => vid.get(l.id.slice(3))).filter(Boolean);
  const titles = ups.map((u) => u.title || '');
  const descs = [...ups.map((u) => u.description || ''), t.description || ''];
  const dates = ups.map((u) => (u.created_time ? new Date(u.created_time * 1000).toISOString().slice(0, 10) : null)).filter(Boolean).sort();
  const longest = ups.reduce((m, u) => Math.max(m, u.duration || 0), 0);
  // No per-video date (Dailymotion): when the entry's year is its upload year, the upload happened by 31 Dec that year.
  const latest = dates[0] || (t.yearIsUpload && t.year ? `${t.year}-12-31` : null);
  return {
    name: t.name, year: t.year, yearIsUpload: t.yearIsUpload, uploadDate: latest, uploadYear: latest ? Number(latest.slice(0, 4)) : null,
    channel: ups[0]?.channel || t.channelName || null, channels: [...new Set(ups.map((u) => u.channel))],
    cast: [...new Set([...(t.cast || []), ...uploadCredits(titles, descs, t.name)])],
    minutes: longest ? Math.round(longest / 60) : mins(t.runtime), text: [...titles, ...descs].join(' '),
    producer: uploadProducer(descs), director: uploadDirector(descs), videoIds: ups.map((u) => u.id), uploadTitles: titles,
  };
}

function classify(ref, up) {
  const ev = { date: ref.date || null, year: ref.year, countries: ref.countries || [], companies: ref.companies || [], cast: ref.cast || [],
    directors: ref.directors || [], producers: ref.producers || [], overview: ref.overview || '', runtime: ref.runtime || null };
  const v = identifyTmdb(ev, up);
  const before = v.conflicts.some((c) => /is after the upload/.test(c));
  let cls;
  // A year stated in the upload title well before the release marks an older film of the same name (e.g. a 1994 classic).
  const statedOlder = up.yearIsUpload === false && up.year && ref.year && up.year < ref.year - 1;
  if (v.verdict === 'same') cls = 'matches';
  else if (before || statedOlder) cls = 'older-namesake';
  else if (v.verdict === 'different' && (ref.cast || []).length) cls = 'borrowed-title';
  else if (!(ref.cast || []).length) cls = 'unverifiable'; // reference has no credits offline: decided only with TMDB credits
  else cls = 'unconfirmed';
  return { ...v, cls };
}

function run() {
  const d = loadData(DATA);
  const yv = readJson(path.join(DATA, 'youtube-videos.json'), {});
  const vid = new Map();
  for (const c of Object.values(yv)) for (const v of c.videos || []) vid.set(v.id, { ...v, channel: (c.title || '').trim() });
  const channels = readJson(path.join(DATA, 'channels.json'), { channels: [] }).channels.filter((c) => c.platform === 'youtube');
  const approvedByName = new Map(channels.map((c) => [normalize(c.name), c]));
  const tmdbIdentity = readJson(path.join(DATA, 'tmdb-identity.json'), { titles: {} }).titles;
  const refs = buildRefs(d);
  const refByKey = new Map();
  for (const r of refs) for (const k of r.keys) { if (!refByKey.has(k)) refByKey.set(k, []); refByKey.get(k).push(r); }

  const now = Date.now();
  const findings = [];
  for (const t of d.titles) {
    if (!/^snaija-(yt|dm)-/.test(t.id)) continue;
    const names = [{ name: t.name, via: 'title' }, ...(t.aliases || []).map((a) => ({ name: a, via: 'alias' }))];
    const pairs = new Map();
    for (const n of names) {
      const k = normalize(n.name).replace(/^the /, '').trim();
      for (const r of refByKey.get(k) || []) {
        if (r.catalogueId === t.id) continue;
        const id = `${r.imdb || r.tmdbId || r.title}|${r.year}`;
        if (!pairs.has(id)) pairs.set(id, { r, via: n.via, name: n.name });
      }
    }
    if (!pairs.size) continue;
    const up = uploadFacts(t, d, vid);
    for (const { r, via, name } of pairs.values()) {
      const known = tmdbIdentity[t.id];
      if (known?.verdict === 'same' && r.tmdbId && known.tmdbId === r.tmdbId) continue;
      const v = classify(r, up);
      const ch = approvedByName.get(normalize(up.channel || ''));
      findings.push({
        entry: t.id, entryName: t.name, matchedName: name, via, shown: d.allLinks.some((l) => l.titleId === t.id),
        channel: up.channel, channelApproved: !!ch?.approved, channelOwner: ch?.owner || null,
        upload: { date: up.uploadDate, minutes: up.minutes, credits: up.cast.slice(0, 6) },
        ref: { title: r.title, year: r.year, date: r.date || null, runtime: r.runtime || null, imdb: r.imdb || null, cast: (r.cast || []).slice(0, 4), from: r.from, notable: r.notable, inCatalogue: r.catalogueId || null, watchlist: r.query || null, identity: r.identity },
        verdict: v.verdict, cls: v.cls, evidence: v.evidence, conflicts: v.conflicts,
      });
    }
  }
  return { d, refs, findings, now };
}

// ---- proposed treatment + search simulation ----------------------------------------------------------------------
const RISK = new Set(['borrowed-title', 'older-namesake', 'unconfirmed']);
function proposal(f) {
  const who = (f.ref.cast || []).slice(0, 2).join(', ');
  const film = `the ${f.ref.year || ''} film "${f.ref.title}"${who ? ` (${who})` : ''}`.replace('the  film', 'the film');
  if (f.cls === 'matches') return { action: 'keep', note: `matches ${film}` };
  if (!f.ref.notable) return { action: 'none', note: 'reference is not a notable release: no change' };
  if (f.ref.identity === 'unconfirmed') return { action: 'none', note: 'watchlist identity unconfirmed: no change' };
  if (f.cls === 'unverifiable') return { action: 'review', note: `reference has no credits or date offline; production run compares against TMDB credits` };
  const label = `${f.entryName} · ${f.channel || 'channel upload'}`;
  if (f.cls === 'older-namesake' && f.via !== 'alias') return { action: 'rank-below', note: `older film with the same name; ${film} ranks first when searched` };
  if (f.via === 'alias' && f.cls !== 'unconfirmed') return { action: 'drop-search-name', note: `remove "${f.matchedName}" from searchable names (ID redirect stays); ${f.entryName} is not ${film}` };
  if (f.cls === 'unconfirmed') return { action: 'annotate', label, note: `Not confirmed as ${film}. Uploaded by ${f.channel}.` };
  return { action: 'disambiguate', label, note: `Not ${film}. A different film uploaded by ${f.channel}${f.upload.credits.length ? `, with ${f.upload.credits.slice(0, 2).join(', ')}` : ''}.` };
}

function simulateSearch(d, findings, queries, refs) {
  const flaggedByEntry = new Map();
  for (const f of findings) {
    const p = proposal(f);
    if (!['disambiguate', 'annotate', 'drop-search-name'].includes(p.action)) continue;
    if (!flaggedByEntry.has(f.entry)) flaggedByEntry.set(f.entry, []);
    flaggedByEntry.get(f.entry).push({ f, p });
  }
  const out = [];
  for (const q of queries) {
    const before = (queryCatalog('movie', 'snaija-search', { search: q }, d) || []).slice(0, 5).map((m) => ({ id: m.id, name: m.name, year: m.releaseInfo }));
    const qk = normalize(q).replace(/^the /, '').trim();
    const hits = refs.filter((r) => r.keys.has(qk) && r.identity !== 'unconfirmed' && r.from === 'hand');
    const after = [];
    for (const r of hits) {
      const avail = (r.availabilityUK || []).map((a) => `${a.provider} (${a.offer}, UK, checked ${a.checked})`);
      const inSn = r.catalogueId && d.allLinks.some((l) => l.titleId === r.catalogueId);
      const head = inSn ? 'In Select Naija as an outside link (does not play in Nuvio).' : 'No copy in Select Naija.';
      after.push({ kind: 'reference', name: `${r.title} (${r.year})`, inCatalogue: r.catalogueId || null,
        info: `${head} ${avail.length ? `Where to watch: ${avail.join('; ')}` : r.release ? `${r.release}.` : ''}`.trim() });
    }
    const rest = before.map((m) => {
      const flags = (flaggedByEntry.get(m.id) || []).filter(({ f }) => f.ref.keys ? true : true).filter(({ f }) => hits.some((r) => (r.imdb && r.imdb === f.ref.imdb) || r.title === f.ref.title));
      const drop = flags.find(({ p }) => p.action === 'drop-search-name');
      const lab = flags.find(({ p }) => p.action === 'disambiguate' || p.action === 'annotate');
      if (drop) return { kind: 'removed-from-this-search', name: m.name, why: drop.p.note };
      if (lab) return { kind: 'upload', name: lab.p.label, note: lab.p.note, demoted: true };
      if (hits.some((r) => r.catalogueId === m.id)) return { kind: 'same-as-reference', name: m.name };
      if (flags.length === 0 && (flaggedByEntry.get(m.id) || []).length === 0) return { kind: 'upload', name: m.name };
      return { kind: 'upload', name: m.name };
    });
    after.push(...rest.filter((x) => !x.demoted && x.kind !== 'removed-from-this-search' && x.kind !== 'same-as-reference'), ...rest.filter((x) => x.demoted), ...rest.filter((x) => x.kind === 'removed-from-this-search'));
    out.push({ query: q, before, after });
  }
  return out;
}

if (require.main === module) {
  const { d, refs, findings } = run();
  const hand = readJson(path.join(__dirname, 'r47-guard-refs.json'), { watchlist: [] });
  const queries = hand.watchlist.map((w) => w.query).concat(['Jagun Jagun', 'Warlord', 'Thin Line', 'Ori']);
  const search = simulateSearch(d, findings, queries, refs);
  const withProp = findings.map((f) => ({ ...f, proposal: proposal(f) }));
  const outDir = path.join(__dirname, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'r47-guard-findings.json'), `${JSON.stringify({ generatedAt: new Date().toISOString(), refs: refs.length, findings: withProp }, null, 1)}\n`);
  fs.writeFileSync(path.join(outDir, 'r47-guard-search.json'), `${JSON.stringify(search, null, 1)}\n`);
  const c = {};
  for (const f of withProp) c[`${f.cls}`] = (c[f.cls] || 0) + 1;
  const a = {};
  for (const f of withProp) a[f.proposal.action] = (a[f.proposal.action] || 0) + 1;
  console.log('references', refs.length, 'by source', refs.reduce((m, r) => ({ ...m, [r.from]: (m[r.from] || 0) + 1 }), {}));
  console.log('entry/reference pairs', withProp.length, 'entries', new Set(withProp.map((f) => f.entry)).size, c, a);
}

module.exports = { run, keysOf, classify, proposal, simulateSearch, buildRefs };
