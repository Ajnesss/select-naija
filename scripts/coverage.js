#!/usr/bin/env node
'use strict';
// Playable coverage: progress measured in titles that work, not catalogue size.
//   working  YouTube: official status "available" at the latest check (every 4 h); live providers: passed the
//            full stream check (playlist → variant → segments) in the latest nightly run.
//   stable   working in at least 90% of its checks over the last 14 days (needs ≥ 3 checks).
//   independent sources: different providers, or different YouTube channels (separate uploaders).
// Writes reports/coverage.md and reports/coverage.json. Playback on devices in Nuvio is recorded separately.
const fs = require('fs');
const path = require('path');
const { loadData, readJson } = require('../src/data');

const DAY = 864e5;
const root = process.env.SNAIJA_ROOT || path.join(__dirname, '..'); // SNAIJA_ROOT: tests run it on a fixture
const data = loadData(path.join(root, 'data'), { inAppOnly: '0' });
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube-health.json'), 'utf8')).videos || {};
const live = fs.existsSync(path.join(root, 'data', 'live-health.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'data', 'live-health.json'), 'utf8')).items : {};
const now = Date.now();

// YouTube keeps a rolling list of recent results (true/false); live providers keep dated entries.
const stability = (checks, okTest) => {
  const recent = (checks || []).filter((c) => typeof c === 'boolean' || now - Date.parse(c.at || 0) <= 14 * DAY);
  if (recent.length < 3) return null;
  return recent.filter(okTest).length / recent.length;
};

// Per stream target (film or episode): list of working sources.
const targets = new Map(); // key -> { title, type, lang, sources: Map(sourceKey -> {provider, working, stable}) }
const add = (key, title, src, working, stable, upload) => {
  if (!targets.has(key)) targets.set(key, { title, sources: new Map(), uploads: new Map() });
  const t = targets.get(key);
  // Distinct playable videos per provider (quality variants of one video are one upload).
  if (working && upload) { if (!t.uploads.has(src.provider)) t.uploads.set(src.provider, new Set()); t.uploads.get(src.provider).add(upload); }
  const prevSrc = t.sources.get(src.key);
  // A source counts as working if any of its uploads works (that is the in-source fallback).
  t.sources.set(src.key, { provider: src.provider, working: working || prevSrc?.working || false, stable: (stable ?? 0) >= 0.9 || prevSrc?.stable || false, checked: stable != null || prevSrc?.checked || false });
};

for (const link of data.allLinks.filter((l) => l.kind === 'youtube' && l.ytId)) {
  const t = data.byId.get(link.titleId);
  if (!t) continue;
  const key = link.season != null ? `${t.id}:${link.season}:${link.episode}` : t.id;
  const h = yt[link.ytId];
  const working = h?.api === 'ok';
  const stab = stability(h?.checks, (c) => c === true);
  add(key, t, { key: `youtube:${link.source || link.channel || 'unknown'}`, provider: 'YouTube' }, working, stab,
    // Parts of one film (Part 1 of 2, …) are one upload, not alternatives. (Simplification: a part counts the set as playable.)
    /^Part \d+ of \d+/i.test(link.label || '') ? `${link.source || 'unknown'}:parts` : link.ytId);
}
for (const [key, e] of Object.entries(live)) {
  const t = data.byId.get(key.split(':')[0]);
  if (!t) continue;
  const last = e.checks.at(-1);
  add(key, t, { key: e.provider || 'live', provider: e.provider || 'live' }, last?.result === 'ok', stability(e.checks, (c) => c.result === 'ok'), key);
}

// One population for every film figure: all films in the catalogue.
const allFilms = data.titles.filter((t) => t.type === 'movie');
const noStream = allFilms.filter((t) => !targets.has(t.id));
const linkKinds = new Map();
for (const l of data.allLinks) { if (!linkKinds.has(l.titleId)) linkKinds.set(l.titleId, new Set()); linkKinds.get(l.titleId).add(l.kind); }
const noStreamExternalOnly = noStream.filter((t) => linkKinds.get(t.id)?.has('external')).length;
const listedWithoutStream = noStream.length;
// Device playback in Nuvio, as reported by the user (data/device-playback.json). Not automated.
const devicePath = path.join(root, 'data', 'device-playback.json');
const device = fs.existsSync(devicePath) ? JSON.parse(fs.readFileSync(devicePath, 'utf8')).tests : [];
const deviceTested = new Set(device.filter((x) => /play/i.test(x.result)).map((x) => `${x.titleId}|${x.provider}`)).size;
// Films with parts never uploaded (only part 2 of 2, …) are not counted as playable films; reported separately.
const incompleteFilms = [...targets.entries()].filter(([k, t]) => t.title.type === 'movie' && !k.includes(':') && (t.title.partsMissing?.length || t.title.incomplete));
const films = [...targets.entries()].filter(([k, t]) => t.title.type === 'movie' && !k.includes(':') && !(t.title.partsMissing?.length || t.title.incomplete));
const eps = [...targets.entries()].filter(([k, t]) => t.title.type === 'series' && k.includes(':'));
const working = (t) => [...t.sources.values()].filter((s) => s.working);
const providersOf = (t) => new Set(working(t).map((s) => s.provider));
const summarise = (list) => ({
  total: list.length,
  working: list.filter(([, t]) => working(t).length).length,
  sameProviderMulti: list.filter(([, t]) => [...t.uploads.values()].some((u) => u.size >= 2)).length,
  twoSources: list.filter(([, t]) => working(t).length >= 2).length,
  twoProviders: list.filter(([, t]) => providersOf(t).size >= 2).length,
  stable: list.filter(([, t]) => working(t).some((s) => s.stable)).length,
  recovered: list.filter(([, t]) => [...t.sources.values()].some((s) => !s.working) && working(t).length).length,
});
const byLang = {};
for (const [, t] of films) {
  for (const l of t.title.languages?.length ? t.title.languages : ['unknown']) {
    byLang[l] = byLang[l] || { total: 0, working: 0 };
    byLang[l].total += 1;
    if (working(t).length) byLang[l].working += 1;
  }
}
// One language per film, so the rows add up to the total: the Nigerian language when one is listed (a Yoruba film
// that also carries an English label is counted as Yoruba), else English; several Nigerian languages → "multiple".
// A channel's default label is not evidence of a film's language: a channel set to "English and Igbo" counts as
// English unless the upload title names the language ("Igbo Movie"). A single-language channel (Okiki Tv+: Yoruba,
// Amart: Hausa — confirmed by its upload titles) keeps its language.
// Main language, one per film. Evidence in order: the upload title states it; the film's own description states
// it, or the uploader declared Yoruba/Hausa/Igbo audio (data/language-evidence.json), or a cited source names it
// (channels.json titleLanguages); the channel publishes in
// one language only. A channel that publishes in several languages is not evidence: such films are "unconfirmed".
const channelLangs = new Map(readJson(path.join(root, 'data', 'channels.json'), { channels: [] }).channels.map((c) => [c.name, c.languages || []]));
const primaryOf = (t) => {
  const langs = t.languages || [];
  if (['title', 'description', 'declared', 'source'].includes(t.languageFrom)) {
    if (t.languageFrom !== 'title') return langs[0];
    const ng = langs.filter((l) => l !== 'en');
    return ng.length === 1 ? ng[0] : ng.length > 1 ? 'multiple' : langs[0] || 'unconfirmed';
  }
  if (t.languageFrom === 'channel') {
    const ch = channelLangs.get(t.channelName) || langs;
    return ch.length === 1 ? ch[0] : 'unconfirmed';
  }
  // Catalogue, TMDB, Tubi and FaithStream titles carry curated or published language metadata.
  const ng = langs.filter((l) => l !== 'en');
  return ng.length === 1 ? ng[0] : ng.length > 1 ? 'multiple' : langs.includes('en') ? 'en' : 'unconfirmed';
};
const byPrimary = {};
for (const [, t] of films) if (working(t).length) { const l = primaryOf(t.title); byPrimary[l] = (byPrimary[l] || 0) + 1; }
const seriesPlayable = new Set(eps.filter(([, t]) => working(t).length).map(([k]) => k.split(':')[0])).size;

// By source, and what this phase added (reports/coverage-baseline.json = playable set at the start of the phase).
const playableFilms = films.filter(([, t]) => working(t).length);
const playableEps = eps.filter(([, t]) => working(t).length);
const has = (t, p) => providersOf(t).has(p);
const bySource = (list) => ({
  youtube: list.filter(([, t]) => has(t, 'YouTube')).length,
  youtubeOnly: list.filter(([, t]) => has(t, 'YouTube') && providersOf(t).size === 1).length,
  independent: list.filter(([, t]) => [...providersOf(t)].some((p) => p !== 'YouTube')).length,
  independentOnly: list.filter(([, t]) => ![...providersOf(t)].includes('YouTube')).length,
  perProvider: Object.fromEntries([...new Set(list.flatMap(([, t]) => [...providersOf(t)]))].map((p) => [p, list.filter(([, t]) => has(t, p)).length])),
});
const basePath = path.join(root, 'reports', 'coverage-baseline.json');
const base = fs.existsSync(basePath) ? JSON.parse(fs.readFileSync(basePath, 'utf8')) : null;
const phase = base && (() => {
  const bf = new Set(base.filmIds); const be = new Set(base.episodeIds);
  const nf = playableFilms.filter(([k]) => !bf.has(k)); const ne = playableEps.filter(([k]) => !be.has(k));
  const lostF = base.filmIds.filter((k) => !playableFilms.some(([j]) => j === k)).length;
  return { since: base.commit, films: { before: base.films, now: playableFilms.length, added: nf.length, noLongerPlayable: lostF, addedBySource: bySource(nf) },
    episodes: { before: base.episodes, now: playableEps.length, added: ne.length, addedBySource: bySource(ne) },
    series: { before: base.series, now: seriesPlayable } };
})();

// Provider reliability: share of failed checks over the last 7 days.
const fails = { YouTube: { checks: 0, failed: 0 }, };
for (const h of Object.values(yt)) for (const c of h.checks || []) { fails.YouTube.checks += 1; if (c !== true) fails.YouTube.failed += 1; }
for (const e of Object.values(live)) { const p = e.provider || 'live'; fails[p] = fails[p] || { checks: 0, failed: 0 }; for (const c of e.checks) if (now - Date.parse(c.at) <= 7 * DAY) { fails[p].checks += 1; if (c.result !== 'ok') fails[p].failed += 1; } }

const out = { incompleteFilms: incompleteFilms.length, phase, filmsBySource: bySource(playableFilms), episodesBySource: bySource(playableEps), generatedAt: new Date(now).toISOString(), catalogueFilms: allFilms.length, listedWithoutStream, noStreamExternalOnly, nuvioDeviceTested: deviceTested, films: summarise(films), episodes: { ...summarise(eps), seriesWithPlayableEpisodes: seriesPlayable }, byLanguage: byLang, byPrimaryLanguage: byPrimary, providerFailureRate7d: Object.fromEntries(Object.entries(fails).map(([k, v]) => [k, v.checks ? Number((v.failed / v.checks).toFixed(4)) : null])) };
const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1)}%` : '–');
const md = [
  `# Playable coverage — ${out.generatedAt.slice(0, 16).replace('T', ' ')} UTC`,
  '',
  'Definitions:',
  '- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).',
  '- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.',
  '- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.',
  '- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).',
  '- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.',
  '',
  `Every film figure uses the same population: all ${out.catalogueFilms} films in the catalogue.`,
  '',
  '| Films | Count | Share of catalogue |',
  '| --- | --- | --- |',
  `| In the catalogue | ${out.catalogueFilms} | 100% |`,
  `| At least one playable stream | ${out.films.working} | ${pct(out.films.working, out.catalogueFilms)} |`,
  `| Several playable streams, same provider | ${out.films.sameProviderMulti} | ${pct(out.films.sameProviderMulti, out.catalogueFilms)} |`,
  `| …of which on several YouTube channels | ${out.films.twoSources - out.films.twoProviders} | ${pct(out.films.twoSources - out.films.twoProviders, out.catalogueFilms)} |`,
  `| Playable from 2+ independent providers | ${out.films.twoProviders} | ${pct(out.films.twoProviders, out.catalogueFilms)} |`,
  `| Stream listed, none playable at last check | ${out.films.total - out.films.working} | ${pct(out.films.total - out.films.working, out.catalogueFilms)} |`,
  `| Incomplete: some parts never uploaded (not counted as playable) | ${out.incompleteFilms} | ${pct(out.incompleteFilms, out.catalogueFilms)} |`,
  `| No in-app stream at all | ${out.listedWithoutStream} | ${pct(out.listedWithoutStream, out.catalogueFilms)} |`,
  `| …of which only an outside-app link (Tubi, Prime, Netflix…) | ${out.noStreamExternalOnly} | |`,
  `| Stable (playable in ≥ 90% of checks over 14 days) | ${out.films.stable} | ${pct(out.films.stable, out.catalogueFilms)} |`,
  `| Nuvio device-tested (title + provider pairs) | ${out.nuvioDeviceTested} | |`,
  '',
  '| Episodes | Count |',
  '| --- | --- |',
  `| With a stream source | ${out.episodes.total} |`,
  `| Playable | ${out.episodes.working} (${pct(out.episodes.working, out.episodes.total)}) |`,
  `| Playable from 2+ independent providers | ${out.episodes.twoProviders} |`,
  `| Series with playable episodes | ${seriesPlayable} |`,
  '',
  '## Playable coverage by source',
  '',
  'YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).',
  '',
  '| | Films | Episodes |',
  '| --- | --- | --- |',
  `| Playable via YouTube | ${out.filmsBySource.youtube} | ${out.episodesBySource.youtube} |`,
  `| …YouTube only | ${out.filmsBySource.youtubeOnly} | ${out.episodesBySource.youtubeOnly} |`,
  `| Playable via an independent provider | ${out.filmsBySource.independent} | ${out.episodesBySource.independent} |`,
  `| …independent provider only (not on YouTube) | ${out.filmsBySource.independentOnly} | ${out.episodesBySource.independentOnly} |`,
  ...Object.entries(out.filmsBySource.perProvider).filter(([p]) => p !== 'YouTube').map(([p, n]) => `| …${p === 'faithstream' ? 'FaithStream' : p} | ${n} | ${out.episodesBySource.perProvider[p] || 0} |`),
  `| Both YouTube and an independent provider | ${out.films.twoProviders} | ${out.episodes.twoProviders} |`,
  '',
  ...(phase ? [
    `## This phase (since ${phase.since})`,
    '',
    '| | Films | Episodes | Series with playable episodes |',
    '| --- | --- | --- | --- |',
    `| At the start | ${phase.films.before} | ${phase.episodes.before} | ${phase.series.before} |`,
    `| Now | ${phase.films.now} | ${phase.episodes.now} | ${phase.series.now} |`,
    `| Newly playable | ${phase.films.added} | ${phase.episodes.added} | |`,
    `| …via YouTube | ${phase.films.addedBySource.youtube} | ${phase.episodes.addedBySource.youtube} | |`,
    `| …via an independent provider | ${phase.films.addedBySource.independent} | ${phase.episodes.addedBySource.independent} | |`,
    `| Playable at the start, not now | ${phase.films.noLongerPlayable} | | |`,
    '',
  ] : []),
  '## Playable films by language',
  '',
  'Primary language: one per film, so the rows add up to the playable total. Evidence, strongest first: the upload title names the language; the film\'s own description states it, or the uploader declared Yoruba/Hausa/Igbo audio (a declared English is ignored: channels leave it as a default); the channel publishes in one language only. Films from channels that publish in several languages with none of this evidence are "unconfirmed", not guessed. Available in: catalogue labels, including channel defaults, so a film can count in several rows; these are browsing labels, not confirmed spoken language.',
  '',
  '| Language | Playable (primary language) | Playable (available in, overlapping) | Listed (available in) |',
  '| --- | --- | --- | --- |',
  ...Object.entries(byLang).sort((a, b) => b[1].working - a[1].working).map(([l, v]) => `| ${l} | ${byPrimary[l] || 0} | ${v.working} | ${v.total} |`),
  ...(byPrimary.multiple ? [`| several Nigerian languages | ${byPrimary.multiple} | | |`] : []),
  ...(byPrimary.unconfirmed ? [`| unconfirmed (multi-language channel, no evidence) | ${byPrimary.unconfirmed} | | |`] : []),
  `| **Total** | **${Object.values(byPrimary).reduce((a, b) => a + b, 0)}** | | |`,
  '',
  '## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)',
  '',
  ...Object.entries(out.providerFailureRate7d).map(([k, v]) => `- ${k}: ${v == null ? 'no checks yet' : `${(v * 100).toFixed(2)}%`}`),
  '',
];
fs.mkdirSync(path.join(root, 'reports'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports', 'coverage.json'), `${JSON.stringify(out, null, 1)}\n`);
fs.writeFileSync(path.join(root, 'reports', 'coverage.md'), md.join('\n'));
console.log(md.join('\n'));
