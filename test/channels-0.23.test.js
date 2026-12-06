'use strict';
// 0.23.0: ten rights-holder channels (research rounds 40 and 43). These tests pin the channel rules and the
// identity decisions made with frame evidence, so a later rebuild cannot quietly undo them.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { buildTitles } = require('../scripts/discover-dailymotion');

const root = path.join(__dirname, '..');
const channels = JSON.parse(fs.readFileSync(path.join(root, 'data', 'channels.json'), 'utf8')).channels;
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles;
const ch = (handle) => channels.find((c) => c.handle === handle);
const v = (id, title, minutes, created = 1700000000) => ({ id, title, duration: minutes * 60, created_time: created, description: '' });
const build = (handle, videos) => buildTitles({ ...ch(handle), user: 'UCtest', platform: 'youtube' }, videos, { idPrefix: 't' });

const HANDLES = ['@apankufortv1071', '@thedamilolaoni', '@seilattv', '@fespris-tv', '@bolajiogunmolatv', '@tanaadelanatv', '@sarianmartintv.', '@uchejombotv', '@oneandtwofilmstv', '@babarextv'];

test('0.23.0: the ten channels are approved, Yoruba channels first and labelled Yoruba', () => {
  for (const h of HANDLES) assert.ok(ch(h)?.approved, h);
  const order = HANDLES.map((h) => channels.indexOf(ch(h)));
  assert.deepStrictEqual(order, [...order].sort((a, b) => a - b));
  for (const h of HANDLES.slice(0, 3)) assert.deepStrictEqual(ch(h).languages, ['yo']);
});

test('Fespris: a "Concluding Part" upload is part 2 of its film; "| S1 EPSn" uploads are episodes', () => {
  const t = build('@fespris-tv', [
    v('a', 'AND LOVE CAME KNOCKING, IYABO OJO,BRODA SHAGGI,EDDY OBOH, 2024 FULL NIGERIA MOVIES', 75),
    v('b', 'AND LOVE CAME KNOCKING CONCLUDING PART, IYABO OJO,BRODA SHAGGI,EDDY OBOH, 2024 FULL NIGERIA MOVIES', 51, 1700100000),
    v('c', 'Mama Gold Empire Starring Iyabo Ojo, Broda Shaggi, Quadri Kehinde | S1 EPS8', 49),
    v('d', 'Mama Gold Empire | Episode 1 | Starring Iyabo Ojo, Quadri Kehinde', 36),
  ]);
  const knock = t.find((x) => x.name === 'And Love Came Knocking');
  assert.deepStrictEqual(knock.parts.map((p) => p.videoId), ['a', 'b']);
  assert.ok(!knock.partsMissing);
  const mama = t.find((x) => x.name === 'Mama Gold Empire');
  assert.strictEqual(mama.type, 'series');
  assert.deepStrictEqual(mama.episodes.map((e) => e.episode).sort((a, b) => a - b), [1, 8]);
});

test('BabarexTV: Oga Osas is one series of two seasons; "(Next to Last)" is episode 13; compilations left out', () => {
  const t = build('@babarextv', [
    v('s1e13', 'OGA OSAS Episode 13 / Nosa Rex 2021 Movie... "OGA OSAS"   Showing Every Saturday, 10am', 20),
    v('s1e14', 'OGA OSAS Episode 14 / THE FINALE / Nosa Rex 2021 Movie...', 37),
    v('ntl', 'OGA OSAS (NEXT TO LAST) Episode (13) / Nosa Rex 2021 Movie... Showing Every Saturday, 10am', 20),
    v('s2e1', 'OGA OSAS 2 (Episode 1) / Nosa Rex ft. Ayo Makun, Ninolowo Omobolanle', 16),
    v('s2e2', 'OGA OSAS 2 (Episode 2) / Nosa Rex ft. Ayo Makun, Ninolowo Omobolanle', 19),
    v('c1', 'OGA OSAS  (COMPLETE SEASON 1)', 248),
    v('c2', 'OGA OSAS SEASON 2 (COMPLETE MOVIE): NOSA REX, AYO MAKUN', 292),
  ]);
  assert.deepStrictEqual(t.map((x) => x.type), ['series']);
  const eps = t[0].episodes.map((e) => `${e.season}:${e.episode}`).sort();
  assert.deepStrictEqual(eps, ['1:13', '1:14', '2:1', '2:2']);
  assert.ok(!t.some((x) => (x.parts || []).some((p) => ['c1', 'c2'].includes(p.videoId))));
});

test('BabarexTV: "Nosa Rex - <title>" uploads are separate films; family events are not films; one-episode series dropped', () => {
  const t = build('@babarextv', [
    v('a', 'Nosa Rex - Wike the bad Son', 140),
    v('b', 'Nosa Rex - ONOME THE ROCKSTAR (FULL MOVIE) - Ruth Kadiri || Nosa Rex', 120),
    v('c', "Nosa Rex Father's Burial (Family Dance & Reception) / AY/ Mike Ezuruonye", 87),
    v('d', 'My Angel and I (Episode 4) / Nosa Rex / Mike Godson / 2021', 13),
  ]).filter((x) => !(x.type === 'series' && x.episodes.length < 2));
  assert.deepStrictEqual(t.map((x) => x.name).sort(), ['Onome the Rockstar', 'Wike the Bad Son'].sort((a, b) => a.localeCompare(b)));
});

test('Uche Jombo: Mystery Man 2 is a sequel, not part 2; both uncertain frame matches stay separate films', () => {
  const t = build('@uchejombotv', [
    v('m1', 'MYSTERY MAN / UCHE JOMBO, INI EDO, EMEM INWANG, AKINTAYO FANIRAN / 2023 LATEST NOLLYWOOD MOVIE', 77),
    v('m2', 'MYSTERY MAN 2/ UCHE JOMBO, KIEKIE, TAYO FANIRAN, INI EDO / 2024 LATEST', 94, 1710000000),
  ]);
  assert.strictEqual(t.length, 2);
  // The live catalogue: both uncertain uploads are their own entries, and nothing else holds them.
  for (const [id, name] of [['MAakTOzSo2Q', 'Salt & Honey'], ['NdWzyRN5meQ', 'Bad Faith']]) {
    const holders = yt.filter((x) => [...(x.parts || []), ...(x.alternates || []).flatMap((a) => a.parts)].some((p) => p.videoId === id));
    assert.strictEqual(holders.length, 1, name);
    assert.strictEqual(holders[0].name, name);
    assert.strictEqual(holders[0].channelName, 'Uche Jombo Tv');
  }
});

test('Apankufor: numbered continuations ("X 2", "X 3") are parts of one film', () => {
  const t = build('@apankufortv1071', [
    v('e1', 'ENIYAN 2026 - Latest 2026 Epic Yoruba Movie, Apa', 83, 1786000000),
    v('e2', 'ENIYAN 2 2026 - Latest 2026 Epic Yoruba Movie, Apa', 72, 1786500000),
  ]);
  assert.strictEqual(t.length, 1);
  assert.deepStrictEqual(t[0].parts.map((p) => p.videoId), ['e1', 'e2']);
});

test('0.23.0 catalogue: 266 new films and 4 series from the ten channels, none incomplete', () => {
  const names = new Set(['APANKUFOR TV', 'THE DAMILOLA ONI TV', 'SeilatTV', 'FESPRIS TV', 'BOLAJI OGUNMOLA TV', 'TANA ADELANA TV', 'Sarian Martin Tv', 'Uche Jombo Tv', 'One And Two Films Tv', 'BabarexTV']);
  const mine = yt.filter((t) => names.has(t.channelName));
  const films = mine.filter((t) => t.type === 'movie');
  assert.ok(films.length >= 260, `films ${films.length}`); // channels may add films after the release; never fewer than released (minus removals)
  assert.ok(!films.some((t) => t.partsMissing));
  assert.ok(mine.filter((t) => t.type === 'series').length >= 4);
});
