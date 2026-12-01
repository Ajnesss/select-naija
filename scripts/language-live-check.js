#!/usr/bin/env node
'use strict';
// Manual check of the deployed addon for the Hausa/Igbo round (0.22.0): representative Hausa series episodes and
// films return YouTube streams in Nuvio's format (ytId), episodes uploaded in pieces return "Part n of m" in order,
// search finds the new series, AREWA24 talk shows are gone, and the Igbo row lists only films with Igbo evidence.
// Reads expectations from the repository's data files. Exits 1 on any failure. Research/verification only.
const fs = require('fs');
const path = require('path');

const BASE = (process.env.ADDON_URL || 'https://select-naija.92-5-24-2.sslip.io').replace(/\/+$/, '');
const root = path.join(__dirname, '..');
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles;
const want = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const get = async (p) => {
  const res = await fetch(`${BASE}${p}`, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${p} → HTTP ${res.status}`);
  return res.json();
};
const find = (channel, name) => yt.find((t) => t.channelName === channel && t.name === name);

const EPISODES = [
  ['MURYAR HAUSA TV', 'Wata Shida', 1, 1], ['MURYAR HAUSA TV', 'Wata Shida', 4, 10],
  ['Zinariya Hausa TV', 'A Duniya', 1, 120], ['Zinariya Hausa TV', 'Bayan Ta Mutu', 2, 10],
  ['BAKAN GIZO TV', 'Laure', 1, 1], ['BAKAN GIZO TV', 'Musaya', 3, 39],
  ['M SOJA CONCEPT ', 'Jikokin Mai Gari', 4, 9], ['Dan Hajiya Films Production', 'Umarni', 3, 13],
  ['Dan Hajiya Films Production', 'Mai Unguwa', 1, 1], ['Mansurah Isah TV', 'Bakandamiya', 1, 11],
  ['EL-MUSTAPHA TV', 'Biloniya Uban Masu Kudi', 1, 12],
  ['AREWA24', "Kwana Casa'in", 1, 1], ['AREWA24', 'Zabi Biyu', 2, 13], ['AREWA24', 'Dadin Kowa', 1, 10],
  ['Saira Movies', 'Labarina', null, null], ['Ali Nuhu', 'Alaqa', null, null],
];
const FILMS = [['EL-MUSTAPHA TV', 'Saraki'], ['EL-MUSTAPHA TV', 'Girma'], ['BAKAN GIZO TV', 'Dayan Biyun'], ['Mansurah Isah TV', 'Fanan'], ['Ali Nuhu', 'Martaba']];

(async () => {
  try {
    const health = await get('/health');
    check(health.version === want, `server version ${health.version} (repository ${want}), commit ${String(health.commit || '').slice(0, 7)}`);
    for (const [ch, name, s, e] of EPISODES) {
      const t = find(ch, name);
      if (!t) { check(false, `${name}: not in data/youtube.json`); continue; }
      const { meta } = await get(`/meta/series/${t.id}.json`);
      const vids = meta?.videos || [];
      const ep = s == null ? vids[0] : vids.find((v) => v.season === s && v.episode === e);
      const local = s == null ? t.episodes[0] : t.episodes.find((x) => x.season === s && x.episode === e);
      if (!ep || !local) { check(false, `${name} S${s}E${e}: episode missing (${vids.length} episodes listed)`); continue; }
      const { streams = [] } = await get(`/stream/series/${ep.id}.json`);
      const ids = streams.map((x) => x.ytId).filter(Boolean);
      const expected = (local.parts || [local]).map((p) => p.videoId);
      const pieces = local.parts ? streams.filter((x) => /Part \d+ of \d+/.test(`${x.name || ''} ${x.title || ''} ${x.description || ''}`)) : [];
      check(expected.every((v) => ids.includes(v)) && streams.every((x) => x.ytId || x.url || x.externalUrl)
        && (!local.parts || pieces.length >= local.parts.length),
      `${name} S${ep.season}E${ep.episode} (${ch.trim()}): ${streams.length} stream(s), ${ids.length} YouTube ids${local.parts ? `, ${pieces.length} labelled parts` : ''}; meta lists ${vids.length} episodes (data ${t.episodes.length})`);
    }
    for (const [ch, name] of FILMS) {
      const t = find(ch, name);
      if (!t) { check(false, `${name}: not in data/youtube.json`); continue; }
      const { streams = [] } = await get(`/stream/movie/${t.id}.json`);
      const ids = streams.map((x) => x.ytId).filter(Boolean);
      check(t.parts.every((p) => ids.includes(p.videoId)), `film ${name} (${ch.trim()}): ${t.parts.length} part(s), ${ids.length} YouTube stream(s)`);
    }
    for (const q of ['Wata Shida', 'A Duniya', 'Jikokin Mai Gari', 'Umarni', 'Laure']) {
      const { metas = [] } = await get(`/catalog/series/snaija-search/search=${encodeURIComponent(q)}.json`);
      check(metas.some((m) => m.name.toLowerCase() === q.toLowerCase()), `search "${q}": ${metas.length} series, first "${metas[0]?.name || ''}"`);
    }
    for (const q of ['Gari Ya Waye', 'Mata a Yau', 'Akushi Da Rufi', 'Prefects']) {
      const res = await Promise.all(['series', 'movie'].map((ty) => get(`/catalog/${ty}/snaija-search/search=${encodeURIComponent(q)}.json`)));
      const hits = res.flatMap((r) => r.metas || []).filter((m) => m.name.toLowerCase().startsWith(q.toLowerCase()));
      check(hits.length === 0, `AREWA24 programme "${q}" no longer listed (${hits.length})`);
    }
    // Igbo row: page through it; every film must have Igbo evidence of its own.
    const igbo = [];
    for (let skip = 0; skip < 2000; skip += 50) {
      const { metas = [] } = await get(`/catalog/movie/snaija-igbo/skip=${skip}.json`);
      igbo.push(...metas);
      if (metas.length < 50) break;
    }
    // A film's own description or declared audio can still make it Igbo (data/language-evidence.json).
    const evidence = JSON.parse(fs.readFileSync(path.join(root, 'data', 'language-evidence.json'), 'utf8'));
    const ownIgbo = (t) => (t.parts || []).some((p) => evidence[p.videoId]?.lang === 'ig');
    const english = new Set(yt.filter((t) => t.languageFrom === 'channel' && !(t.languages || []).includes('ig') && !ownIgbo(t)).map((t) => t.id));
    const wrong = igbo.filter((m) => english.has(m.id));
    check(igbo.length > 0 && igbo.length < 200 && wrong.length === 0, `Igbo row: ${igbo.length} films, ${wrong.length} from English-labelled channels`);
  } catch (err) {
    check(false, err.message);
  }
  console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nAll language checks passed');
  process.exit(fails.length ? 1 : 0);
})();
