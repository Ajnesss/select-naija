'use strict';

// 0.22.6: a Tubi link joins a catalogue film only when the evidence shows the same film (src/tubi-identity.js);
// a shared name, or name plus running time, never does.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { identify } = require('../src/tubi-identity');
const { loadData } = require('../src/data');

const dataDir = path.join(__dirname, '..', 'data');
const data = loadData(dataDir);
const tubiOf = (id) => (data.linksByTitle.get(data.alias.get(id) || id) || []).filter((l) => (l.id || '').startsWith('tubi:')).map((l) => l.id);
const holder = (tubiId) => [...data.linksByTitle].find(([, L]) => L.some((l) => l.id === `tubi:${tubiId}`))?.[0];

test('known wrong matches are gone: Hollywood and other foreign films no longer sit on Nollywood films', () => {
  for (const [tubiId, film] of [
    ['312921', 'snaija-yt-boomerang-2023-2'], // Boomerang (1992, Eddie Murphy)
    ['367684', 'snaija-yt-ogara-iku-2025'], // Dragon (2006, US fantasy), via Okiki's "Dragon"
    ['100067139', 'snaija-yt-awon-igbeyanwo-jinle-2025'], // Silent Night (2023, Joel Kinnaman)
    ['495757', 'snaija-yt-she-said-no-2026'], // She Said No (1990, US)
    ['611721', 'snaija-yt-the-inheritance-2026'], // The Inheritance (2021, Ukraine/US horror)
    ['633216', 'tt6794388'], // Antique (2008, Korea) on a Nigerian IMDb title
    ['519978', 'tt10348020'], // The Big Fat Lie (2018, New Zealand)
    ['488347', null], // One Good Turn (1996, US): was listed as a film of its own
  ]) {
    if (film) assert.ok(!tubiOf(film).includes(`tubi:${tubiId}`), `${tubiId} not on ${film}`);
    assert.equal(holder(tubiId), undefined, `tubi:${tubiId} not served anywhere`);
  }
});

test('valid Tubi matches stay: same IMDb ID, shared credits or the same synopsis', () => {
  for (const [tubiId, film] of [
    ['100054255', 'tt30454010'], // Ada Omo Daddy: same IMDb ID
    ['100009054', 'snaija-yt-mary-mary-2023'], // Mary Mary: Eddie Watson, Ruth Kadiri, Ese Eriata on both
    ['100057417', 'snaija-yt-heartbeat-2024'], // Heartbeat: Zik and Dera in both synopses
    ['100050306', 'snaija-yt-mama-cash-2025'], // Mama Cash: Tubi says US, but two credited actors are shared
    ['100056711', 'tt6921426'], // The Accidental Spy: same IMDb ID despite different running times
  ]) assert.ok(tubiOf(film).includes(`tubi:${tubiId}`), `${tubiId} on ${film}`);
});

test('uncertain matches are kept apart: never attached, reported with their identity verdict', () => {
  const doc = JSON.parse(fs.readFileSync(path.join(dataDir, 'tubi.json'), 'utf8'));
  for (const [tubiId, film] of [
    ['100049691', 'snaija-yt-in-between-2023'], // In Between: no credit or synopsis in common
    ['100064942', 'snaija-yt-turning-tables-2022'], // Turning Tables: only a TMDB synopsis attached to the upload by name
    ['100049690', 'snaija-yt-cruel-2025'], // Cruel: only conflicting years
  ]) {
    assert.ok(!tubiOf(film).includes(`tubi:${tubiId}`), `${tubiId} not on ${film}`);
    const e = doc.titles.find((t) => t.tubiId === tubiId);
    if (e) assert.notEqual(e.identity?.verdict, 'same');
  }
});

test('every Tubi link on a catalogue film has identity "same" for that film (hand-added links aside)', () => {
  const doc = JSON.parse(fs.readFileSync(path.join(dataDir, 'tubi.json'), 'utf8'));
  // R70: titles from the Tubi search sweep (data/tubi-extra.json) follow the same rule
  try { doc.titles.push(...JSON.parse(fs.readFileSync(path.join(dataDir, 'tubi-extra.json'), 'utf8')).titles); } catch { /* none */ }
  const hand = new Set(JSON.parse(fs.readFileSync(path.join(dataDir, 'links.json'), 'utf8')).links.map((l) => l.id));
  let n = 0;
  for (const [tid, L] of data.linksByTitle) {
    for (const l of L) {
      if (!(l.id || '').startsWith('tubi:') || /^snaija-tubi-/.test(tid) || hand.has(l.id)) continue;
      const e = doc.titles.find((t) => `tubi:${t.tubiId}` === l.id);
      assert.equal(e?.identity?.verdict, 'same', `${l.id} on ${tid}`);
      assert.equal(data.alias.get(e.identity.titleId) || e.identity.titleId, tid);
      n += 1;
    }
  }
  assert.ok(n >= 53, `${n} verified Tubi links`);
});

const nolly = { id: 'snaija-yt-boomerang-2023-2', name: 'Boomerang', year: 2023, yearIsUpload: false, channelName: 'KolawoleAjeyemi Channel', cast: ['Kolawole Ajeyemi', 'Toyin Abraham'], runtime: '118 min' };

test('same title from another country is a different film', () => {
  const r = identify({ name: 'Boomerang', year: 1992, country: 'United States', imdbId: 'tt0103859', cast: ['Eddie Murphy', 'Robin Givens'], runtime: '117 min' }, nolly);
  assert.equal(r.verdict, 'different');
  assert.match(r.conflicts.join(' '), /United States/);
});

test('name and running time alone never make a match', () => {
  const r = identify({ name: 'Boomerang', year: 2023, cast: ['Someone Else', 'Another Actor'], runtime: '118 min' }, { ...nolly, cast: [] });
  assert.equal(r.verdict, 'uncertain');
});

test('missing metadata: no cast, no synopsis, no IMDb ID → uncertain', () => {
  assert.equal(identify({ name: 'X', year: 2024, country: 'Nigeria' }, { id: 'snaija-yt-x-2024', name: 'X', year: 2024, channelName: 'Some TV' }).verdict, 'uncertain');
});

test('conflicting metadata', () => {
  // A different IMDb ID rules it out whatever else agrees.
  assert.equal(identify({ imdbId: 'tt1', year: 2019, country: 'Nigeria', cast: ['A B'] }, { id: 'tt2', year: 2019, country: 'NG', description: 'A B' }).verdict, 'different');
  // The same IMDb ID wins over a running-time disagreement (metadata error).
  assert.equal(identify({ imdbId: 'tt6921426', runtime: '104 min' }, { id: 'tt6921426', runtime: '144 min' }).verdict, 'same');
  // Only year and running time disagree, nothing in common: not attached.
  assert.equal(identify({ year: 2022, runtime: '80 min', country: 'Nigeria' }, { id: 'snaija-yt-a', year: 2025, runtime: '168 min', channelName: 'TV' }).verdict, 'uncertain');
  // Credited casts with no one in common rule it out.
  assert.equal(identify({ cast: ['Wole Ojo', 'Mike Uchegbu'], country: 'Nigeria' }, { id: 'snaija-yt-b', channelName: 'TV', cast: ['Maurice Sam', 'Ebube Nwagbo'] }).verdict, 'different');
  // Two shared credited people outweigh a foreign country label.
  assert.equal(identify({ cast: ['Roxy Antak', 'Sandra Samuel'], country: 'United States' }, { id: 'snaija-yt-c', channelName: 'TV', description: 'starring Roxy Antak and Sandra Samuel' }).verdict, 'same');
});

test('a Tubi title is never merged into another film by name', () => {
  const merges = data.mergeLog.filter((m) => /snaija-tubi-/.test(`${m.home} ${m.absorbed}`));
  assert.deepEqual(merges, []);
});

test('loader: only identity "same" attaches; collection titles otherwise stand alone; name-only finds are hidden', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tubi-'));
  for (const f of fs.readdirSync(dataDir)) if (f !== 'tubi.json') fs.symlinkSync(path.join(dataDir, f), path.join(dir, f));
  const base = { type: 'movie', year: 2023, languages: ['en'], genres: [], description: 'x' };
  fs.writeFileSync(path.join(dir, 'tubi.json'), JSON.stringify({ titles: [
    { ...base, tubiId: '1', name: 'Ada Omo Daddy', collection: 'nollywood_naija_tales', country: 'Nigeria' }, // no identity: own title
    { ...base, tubiId: '2', name: 'Ada Omo Daddy', collection: 'nollywood_naija_tales', country: 'Nigeria', identity: { verdict: 'same', titleId: 'tt30454010' } },
    { ...base, tubiId: '3', name: 'Boomerang', collection: 'match', country: 'United States', matchTitleId: 'snaija-yt-boomerang-2023-2', identity: { verdict: 'different', titleId: 'snaija-yt-boomerang-2023-2' } },
    { ...base, tubiId: '4', name: 'Antique', collection: 'sitemap', country: 'Korea, Republic Of' },
    { ...base, tubiId: '5', name: 'Some Unlisted Nigerian Film', collection: 'sitemap', country: 'Nigeria' },
  ] }));
  const d = loadData(dir);
  fs.rmSync(dir, { recursive: true, force: true });
  const where = (id) => [...d.linksByTitle].find(([, L]) => L.some((l) => l.id === `tubi:${id}`))?.[0];
  assert.equal(where('1'), 'snaija-tubi-1');
  assert.equal(where('2'), 'tt30454010');
  assert.equal(where('3'), undefined);
  assert.equal(where('4'), undefined);
  assert.equal(where('5'), 'snaija-tubi-5');
});
