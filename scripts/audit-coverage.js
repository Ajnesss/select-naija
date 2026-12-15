#!/usr/bin/env node
'use strict';
// Audit of channel additions (no API calls): per channel, what each upload became and whether it can be trusted.
// Writes reports/audit.md and reports/audit.json.
//
//   node scripts/audit-coverage.js [channel names…]   (default: channels added since 0.12.0)
const fs = require('fs');
const path = require('path');
const { loadData } = require('../src/data');
const { groupKey } = require('../src/text');

const root = path.join(__dirname, '..');
const data = loadData(path.join(root, 'data'), { inAppOnly: '0' });
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8'));
const health = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube-health.json'), 'utf8')).videos;

const DEFAULT = ['Okiki Tv+', 'Amart Entertainment ltd', 'AFOREVO MAX TV', 'Royal Arts TV', 'LANCELOT IMASUEN TV (LITV)',
  'AFOREVO TV', 'Sani Danja Tv', 'MOUNTZIONFILMS', 'THE PHILM REPUBLIC', 'wapTVchannel', 'FAAN TV', 'NdaniTV', 'REDTV',
  'Dorayi Films TV', 'Matashiya Films', 'DestinyEtiko Tv', 'Sylvester Uwadiae TV'];
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT;

const NOT_FILM = /\b(trailer|teaser|official clip|clip|behind the scenes?|bts|interview|premiere|red carpet|reaction|review|podcast|vlog|skit|bloopers?|making of|press|promo|announcement|live stream|livestream|q ?& ?a|meet the cast)\b/i;
const mins = (t) => Number(String(t.runtime || '').match(/\d+/)?.[0]) || 0;
const words = (s) => new Set(String(s || '').toLowerCase().match(/[a-zà-ỹ']{4,}/g) || []);
const overlap = (a, b) => { const A = words(a); const B = words(b); if (!A.size || !B.size) return null; let n = 0; for (const w of A) if (B.has(w)) n += 1; return n / Math.min(A.size, B.size); };

const linksOf = new Map();
for (const l of data.allLinks) { if (!linksOf.has(l.titleId)) linksOf.set(l.titleId, []); linksOf.get(l.titleId).push(l); }
const final = (id) => data.alias.get(id) || id;
const playable = (id) => (linksOf.get(final(id)) || []).some((l) => l.kind !== 'youtube' || health[l.ytId]?.api === 'ok');
const ownPlayable = (t) => [...(t.parts || []), ...(t.episodes || [])].some((p) => health[p.videoId || p.ytId]?.api === 'ok');

const out = { generatedAt: new Date().toISOString(), channels: {}, merges: [] };
const byChannel = new Map();
for (const t of yt.titles) { if (!byChannel.has(t.channelName)) byChannel.set(t.channelName, []); byChannel.get(t.channelName).push(t); }

for (const name of wanted) {
  const list = byChannel.get(name) || [];
  const films = list.filter((t) => t.type === 'movie');
  const series = list.filter((t) => t.type === 'series');
  const r = {
    entries: list.length, films: films.length, series: series.length, episodes: series.reduce((n, t) => n + (t.episodes || []).length, 0),
    passedCheck: list.filter(ownPlayable).length,
    completeFilms: 0, shortFilms: 0, incomplete: 0, notFilm: 0, mergedSameChannel: 0, mergedOtherChannel: 0, mergedCatalogue: 0,
    sameNameUnmerged: 0, uncertain: [], examplesNotFilm: [], examplesShort: [], examplesIncomplete: [],
  };
  const seen = new Map();
  for (const t of films) {
    if (NOT_FILM.test(t.name)) { r.notFilm += 1; r.examplesNotFilm.push(`${t.name} (${t.runtime})`); continue; }
    if (t.partsMissing?.length || t.incomplete) { r.incomplete += 1; r.examplesIncomplete.push(`${t.name} [${(t.parts || []).map((p) => p.part).join(',')}]`); continue; }
    if (mins(t) < 40) { r.shortFilms += 1; r.examplesShort.push(`${t.name} (${t.runtime})`); } else r.completeFilms += 1;
    if (data.alias.has(t.id)) {
      const home = data.byId.get(final(t.id));
      if (!home) continue;
      if (home.channelName === name) r.mergedSameChannel += 1;
      else if (/^snaija-(yt|dm)-/.test(home.id)) r.mergedOtherChannel += 1; else r.mergedCatalogue += 1;
      const d = overlap(t.description, home.description);
      out.merges.push({ channel: name, upload: t.name, minutes: mins(t), into: home.name, intoChannel: home.channelName || home.id, intoMinutes: mins(home) || null, descOverlap: d });
    }
    const k = groupKey(t.name);
    if (seen.has(k) && !data.alias.has(t.id)) r.sameNameUnmerged += 1;
    seen.set(k, t);
  }
  for (const k of ['examplesNotFilm', 'examplesShort', 'examplesIncomplete']) r[k] = r[k].slice(0, 12);
  out.channels[name] = r;
}

// Cross-check merges: same name and running time, but descriptions that share almost nothing → doubtful merge.
const doubtful = out.merges.filter((m) => m.descOverlap !== null && m.descOverlap < 0.15);
out.doubtfulMerges = doubtful.length;

const md = ['# Audit of channel additions', '', `Generated ${out.generatedAt.slice(0, 16)} UTC. No API calls; based on stored uploads and the latest availability check.`, '',
  '| Channel | Entries | Passed availability check | Complete films (≥ 40 min) | Short films (< 40 min) | Incomplete (part missing) | Not a film (trailer, interview…) | Series / episodes | Merged into another entry (same channel / other channel / catalogue) | Same name, kept apart |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
for (const [n, r] of Object.entries(out.channels)) md.push(`| ${n} | ${r.entries} | ${r.passedCheck} | ${r.completeFilms} | ${r.shortFilms} | ${r.incomplete} | ${r.notFilm} | ${r.series} / ${r.episodes} | ${r.mergedSameChannel} / ${r.mergedOtherChannel} / ${r.mergedCatalogue} | ${r.sameNameUnmerged} |`);
md.push('', `Merges checked: ${out.merges.length}; with descriptions that share almost nothing (< 15% of words): ${doubtful.length}.`, '');
for (const m of doubtful.slice(0, 40)) md.push(`- ${m.upload} (${m.minutes} min, ${m.channel}) → ${m.into} (${m.intoMinutes} min, ${m.intoChannel}); description overlap ${(m.descOverlap * 100).toFixed(0)}%`);
fs.writeFileSync(path.join(root, 'reports', 'audit.json'), `${JSON.stringify(out, null, 1)}\n`);
fs.writeFileSync(path.join(root, 'reports', 'audit.md'), `${md.join('\n')}\n`);
console.log(md.slice(4, 4 + Object.keys(out.channels).length + 2).join('\n'));
console.log(`merges ${out.merges.length}, doubtful ${doubtful.length}`);
