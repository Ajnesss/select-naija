'use strict';

// Round 37: Hausa/Kannywood channel rules (real channels.json entries) and language labels.
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { keepTitle } = require('../scripts/discover-youtube');
const channels = require('../data/channels.json').channels;

const at = (iso) => Math.floor(Date.parse(iso) / 1000);
const vid = (id, title, minutes, iso = '2025-01-01T10:00:00Z', extra = {}) => ({ id, title, duration: minutes * 60, created_time: at(iso), geoblocking: ['allow'], status: 'published', definition: 'hd', ...extra });
const cfg = (name) => ({ ...channels.find((c) => c.name === name), user: `UC${name.replace(/\W/g, '')}` });
const build = (name, videos) => {
  const c = cfg(name);
  return buildTitles(c, videos, { idPrefix: 'snaija-yt' }).filter((t) => keepTitle(c, t, videos));
};
const seasons = (t) => t.episodes.map((e) => `S${e.season}E${e.episode}`).sort();

test('AREWA24: drama series kept, talk/magazine/cooking programmes and the dubbed Prefects dropped', () => {
  const titles = build('AREWA24', [
    vid('k1', "Kwana Casa'in | English Subtitles | Season 2 | Episode 1", 55),
    vid('k2', "Kwana Casa'in | Zango Na Biyu (2) | Kashi Na Bakwai (7) | AREWA24", 50),
    vid('k3', "Kwana Casa'in | Kashi Na Sha Uku (13) | AREWA24", 114),
    vid('l1', 'Littafi | Zango Na 2 | Kashi Na 1', 29),
    vid('z1', 'Zabi Biyu  |  Zango Na 1  |  Kashi Na 12.0', 28),
    vid('g1', 'Gari Ya Waye | Kashi Na 1 | AREWA24', 48),
    vid('m1', 'MATA A YAU | Kashi Na 1 | AREWA24', 52),
    vid('a1', 'Akushi Da Rufi | Zanago Na 2 | Kashi Na 7', 25),
    vid('p1', 'Prefects | Kashi Na 13', 25),
    vid('s1', 'Sharhin Fina Finai | Kashi Na 60 | Dadin Kowa Sabon Salo | AREWA24', 26),
    vid('d1', 'Dadin Kowa Sabon Salo | Episeod  99 | AREWA24', 46),
  ]);
  const names = titles.map((t) => t.name).sort();
  assert.deepEqual(names, ["Dadin Kowa Sabon Salo", "Kwana Casa'in", 'Littafi', 'Zabi Biyu']);
  assert.ok(titles.every((t) => t.type === 'series'));
  assert.deepEqual(seasons(titles.find((t) => t.name === "Kwana Casa'in")), ['S1E13', 'S2E1', 'S2E7']);
  assert.deepEqual(seasons(titles.find((t) => t.name === 'Littafi')), ['S2E1']);
  assert.deepEqual(seasons(titles.find((t) => t.name === 'Zabi Biyu')), ['S1E12']);
  assert.deepEqual(seasons(titles.find((t) => t.name === 'Dadin Kowa Sabon Salo')), ['S1E99']);
});

test('Zinariya: A Duniya numbering variants become one series; old film fragments and excerpts are left out', () => {
  const titles = build('Zinariya Hausa TV', [
    vid('a1', 'A DUNIYA KASHI NA DAYA', 28, '2020-01-01T10:00:00Z'),
    vid('a2', 'A DUNIYA ¦ZANGO NA 2¦ KASHI NA 11', 27, '2020-06-01T10:00:00Z'),
    vid('a3', 'A DUNIYA KASHI 110', 52, '2024-01-01T10:00:00Z'),
    vid('a4', 'ADUNIYA KASHI 100 With English Subtitles', 58, '2023-06-01T10:00:00Z'),
    vid('a5', 'A DUNIYA NA KASHI 46', 34, '2021-06-01T10:00:00Z'),
    vid('b1', 'BAYAN TA MUTU Episode 001', 49, '2026-01-01T10:00:00Z'),
    vid('b2', 'BAYAN TA MUTU EPISODE 04', 39, '2026-01-21T10:00:00Z'),
    vid('b3', 'BAYAN TA MUTU 2.0 — EPISODE 10 | SIRRI YA KAI KUNNE!  | Hausa Crime Series', 45, '2026-09-01T10:00:00Z'),
    vid('b4', 'BAYAN TA MUTU 2 | EPISODE 6 | WANI SIRRI YA TONU! 😱 | Hausa Series', 33, '2026-08-01T10:00:00Z'),
    vid('b5', 'BAYAN TA MUTU SEASON 2 EPISODE 1', 48, '2026-07-01T10:00:00Z'),
    vid('x1', 'KADAN DAGA CIKIN HAKKIN RAI KASHI 3', 17),
    vid('f1', 'IZNA 1&2 | ADAM A ZANGO MARYAM GIDADO | Latest Hausa Film 2020', 23),
  ]);
  assert.deepEqual(titles.map((t) => t.name).sort(), ['A Duniya', 'Bayan Ta Mutu']);
  assert.deepEqual(seasons(titles.find((t) => t.name === 'A Duniya')), ['S1E1', 'S1E100', 'S1E11', 'S1E110', 'S1E46']);
  assert.deepEqual(seasons(titles.find((t) => t.name === 'Bayan Ta Mutu')), ['S1E1', 'S1E4', 'S2E1', 'S2E10', 'S2E6']);
});

test('Muryar Hausa TV: only Wata Shida episodes, never its "Kadan daga" excerpts or other producers\' films', () => {
  const titles = build('Muryar Hausa TV', [
    vid('w1', 'WATA SHIDA SEASON 1 EPISODE 1 2025 - Muryar Hausa Tv', 63),
    vid('w2', 'WATA SHIDA SEASON 1 EPISODE 2 Muryar Hausa Tv', 75),
    vid('w3', 'WATA SHIDA SEASON 4 EPISODE 10 - Muryar Hausa Tv', 81),
    vid('w4', 'WATA SHIDA KADAN DAGA CIKIN SEASON 3 EPISODE 7', 33),
    vid('w5', 'WATA SHIDA SEASON 4 Official Trailer 2026 - Muryar Hausa Tv', 3),
    vid('f1', 'Adam a Zango DOKIN KARFE 1&2 Hausa Movie Original - Muryar Hausa Tv', 47),
    vid('f2', 'MARTABA Full Hausa Movie', 241),
  ]);
  assert.equal(titles.length, 1);
  assert.equal(titles[0].name, 'Wata Shida');
  assert.deepEqual(seasons(titles[0]), ['S1E1', 'S1E2', 'S4E10']);
});

test('Bakan Gizo TV: multi-episode compilations and recaps are not episodes', () => {
  const titles = build('Bakan Gizo TV', [
    vid('l1', 'LAURE SEASON 1 EPISODE 1', 30), vid('l2', 'LAURE SEASON 1 EPISODE 2', 32), vid('l3', 'LAURE SEASON 1 EPISODE 3', 34),
    vid('c1', 'LAURE S1 EP 1 & 2 Complete', 56), vid('c2', 'LAURE SEASON 9 EPISODE 8 TO 13', 140), vid('c3', 'LAURE SEASON 1 EPISODE 5 & 6', 52),
    vid('r1', 'LAURE TUNA BAYA', 30), vid('s4', 'SEASON 4 LAURE EPISODE 2', 61), vid('o1', 'LAURE SEASON 9 EPISODE 3 ORG', 44),
    vid('m1', 'MUSAYA PART 1', 171), vid('b1', 'BAIWA KO CUTA', 119),
  ]);
  assert.deepEqual(titles.map((t) => t.name), ['Laure']);
  assert.deepEqual(seasons(titles[0]), ['S1E1', 'S1E2', 'S1E3', 'S4E2', 'S9E3']);
});

test('El-Mustapha TV: a film uploaded as "EPISODE 1–6" is one film in parts; interviews are skipped', () => {
  const titles = build('El-Mustapha TV', [
    ...[1, 2, 3].map((n) => vid(`s${n}`, `SARAKI FILM ORG (EPISODE ${n}) daga kamfanin JAGA WORLD. Abba El-Mustapha`, 24)),
    vid('g1', 'GIRMA FILM 2003 DAGA KAMFANIN JAGA WORLD', 76),
    vid('h1', 'HIRA DA Engr ABBA KABIR YUSUF(ABBA GIDA-GIDA) A GIDAN REDIYON RAHAMA', 18),
  ]);
  const saraki = titles.find((t) => t.name === 'Saraki');
  assert.equal(saraki.type, 'movie');
  assert.equal(saraki.parts.length, 3);
  const girma = titles.find((t) => t.name === 'Girma');
  assert.equal(girma.year, 2003);
  assert.equal(titles.length, 2);
});

test('language labels: English-language Igbo-region channels are English; Ali Nuhu (FKD) is Hausa', () => {
  const yt = channels.filter((c) => c.platform === 'youtube' && c.approved);
  assert.ok(!yt.some((c) => JSON.stringify(c.languages) === '["en","ig"]'), 'no channel is labelled English+Igbo by default');
  assert.deepEqual(channels.find((c) => c.name === 'Ali Nuhu').languages, ['ha']);
  for (const n of ['Dan Hajiya Films Production', 'Zinariya Hausa TV', 'Muryar Hausa TV', 'Mansurah Isah TV', 'M Soja Concept', 'Bakan Gizo TV', 'El-Mustapha TV']) {
    const c = channels.find((x) => x.name === n);
    assert.ok(c && c.approved && c.handle && c.owner, n);
    assert.deepEqual(c.languages, ['ha'], n);
  }
});

test('an episode uploaded in numbered pieces is one episode with parts, not one piece plus "another upload"', () => {
  const titles = build('AREWA24', [
    vid('d1', 'Dadin Kowa EPSD 10 Prt 1', 15, '2015-03-01T10:00:00Z'),
    vid('d2', 'Dadin Kowa EPSD 10 Prt 2', 14, '2015-03-01T11:00:00Z'),
    vid('d3', 'Dadin Kowa EPSD 10 Prt 3', 9, '2015-03-01T12:00:00Z'),
    vid('d4', 'DK EPSD 24 part 1', 15, '2015-06-01T10:00:00Z'),
    vid('d5', 'Dadin Kowa 24 Part 2', 16, '2015-06-01T11:00:00Z'),
    vid('d6', 'Dadin  Kowa EP 38', 39, '2016-01-01T10:00:00Z'),
  ]);
  assert.equal(titles.length, 1);
  const eps = titles[0].episodes;
  assert.deepEqual(eps.map((e) => e.episode), [10, 24, 38]);
  assert.deepEqual(eps[0].parts.map((p) => [p.part, p.videoId]), [[1, 'd1'], [2, 'd2'], [3, 'd3']]);
  assert.equal(eps[0].videoId, 'd1');
  assert.equal(eps[0].alternates.length, 0);
  assert.equal(eps[0].minutes, 38);
  assert.deepEqual(eps[1].parts.map((p) => p.videoId), ['d4', 'd5']);
  assert.equal(eps[2].parts, undefined);
});
