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
const { loadData } = require('../src/data');

const DAY = 864e5;
const root = path.join(__dirname, '..');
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
const add = (key, title, src, working, stable) => {
  if (!targets.has(key)) targets.set(key, { title, sources: new Map() });
  const t = targets.get(key);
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
  add(key, t, { key: `youtube:${link.source || link.channel || 'unknown'}`, provider: 'YouTube' }, working, stab);
}
for (const [key, e] of Object.entries(live)) {
  const t = data.byId.get(key.split(':')[0]);
  if (!t) continue;
  const last = e.checks.at(-1);
  add(key, t, { key: e.provider || 'live', provider: e.provider || 'live' }, last?.result === 'ok', stability(e.checks, (c) => c.result === 'ok'));
}

const listedWithoutStream = data.titles.filter((t) => t.type === 'movie' && !targets.has(t.id)).length;
const films = [...targets.entries()].filter(([k, t]) => t.title.type === 'movie' && !k.includes(':'));
const eps = [...targets.entries()].filter(([k, t]) => t.title.type === 'series' && k.includes(':'));
const working = (t) => [...t.sources.values()].filter((s) => s.working);
const providersOf = (t) => new Set(working(t).map((s) => s.provider));
const summarise = (list) => ({
  total: list.length,
  working: list.filter(([, t]) => working(t).length).length,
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
const seriesPlayable = new Set(eps.filter(([, t]) => working(t).length).map(([k]) => k.split(':')[0])).size;

// Provider reliability: share of failed checks over the last 7 days.
const fails = { YouTube: { checks: 0, failed: 0 }, };
for (const h of Object.values(yt)) for (const c of h.checks || []) { fails.YouTube.checks += 1; if (c !== true) fails.YouTube.failed += 1; }
for (const e of Object.values(live)) { const p = e.provider || 'live'; fails[p] = fails[p] || { checks: 0, failed: 0 }; for (const c of e.checks) if (now - Date.parse(c.at) <= 7 * DAY) { fails[p].checks += 1; if (c.result !== 'ok') fails[p].failed += 1; } }

const out = { generatedAt: new Date(now).toISOString(), listedWithoutStream, films: summarise(films), episodes: { ...summarise(eps), seriesWithPlayableEpisodes: seriesPlayable }, byLanguage: byLang, providerFailureRate7d: Object.fromEntries(Object.entries(fails).map(([k, v]) => [k, v.checks ? Number((v.failed / v.checks).toFixed(4)) : null])) };
const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1)}%` : '–');
const md = [
  `# Playable coverage — ${out.generatedAt.slice(0, 16).replace('T', ' ')} UTC`,
  '',
  '"Working" = YouTube says available (checked every 4 h) or the live provider\'s stream passed the full stream check (nightly).',
  '"Stable" = working in ≥ 90% of checks over 14 days. Device playback in Nuvio is recorded separately.',
  '',
  '| | Films | Episodes |',
  '| --- | --- | --- |',
  `| With at least one working stream | ${out.films.working} of ${out.films.total} (${pct(out.films.working, out.films.total)}) | ${out.episodes.working} of ${out.episodes.total} (${pct(out.episodes.working, out.episodes.total)}) |`,
  `| With 2+ working independent sources | ${out.films.twoSources} | ${out.episodes.twoSources} |`,
  `| …of which from 2+ different providers | ${out.films.twoProviders} | ${out.episodes.twoProviders} |`,
  `| Stable (survive repeated checks) | ${out.films.stable} | ${out.episodes.stable} |`,
  `| A source failed but another still works (recovered) | ${out.films.recovered} | ${out.episodes.recovered} |`,
  `| Series with playable episodes | | ${seriesPlayable} |`,
  `| Films in the catalogue with no stream source at all | ${listedWithoutStream} | |`,
  '',
  '## Films with a working stream, by language',
  '',
  '| Language | Working | Listed |',
  '| --- | --- | --- |',
  ...Object.entries(byLang).sort((a, b) => b[1].working - a[1].working).map(([l, v]) => `| ${l} | ${v.working} | ${v.total} |`),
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
