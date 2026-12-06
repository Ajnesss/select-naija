'use strict';

// 0.22.7: TMDB details reach a channel upload only when the TMDB record is the same film (src/tmdb-identity.js);
// a name match is only a candidate.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { identifyTmdb, uploadCredits, uploadProducer, uploadDirector } = require('../src/tmdb-identity');
const { loadData } = require('../src/data');

const data = loadData(path.join(__dirname, '..', 'data'));
const identity = require('../data/tmdb-identity.json').titles;
const title = (id) => data.byId.get(data.alias.get(id) || id);

test('wrong TMDB records are rejected and their details not imported', () => {
  for (const [id, why] of [
    ['snaija-yt-chief-daddy-2025', /credited casts share no one/], // Rockcelly film; TMDB: EbonyLife's 2018 Chief Daddy
    ['snaija-yt-gangs-of-lagos-2023', /production house ROCKCELLY/], // TMDB: the 2023 Amazon/Greoh film
    ['snaija-yt-turning-tables-2022', /credited casts share no one/], // Uche Nancy TV; TMDB: Austin Nwaolie's film
    ['snaija-yt-oversabi-aunty-2025', /after the upload/], // Okiki upload Oct 2025; TMDB: the Dec 2025 cinema film
    ['snaija-yt-japa-2023', /credited casts share no one/], // Yoruba comedy; TMDB: Japa! (2024)
    ['snaija-yt-in-her-shoes-2025', /credited casts share no one/], // Maurice Sam/Ruth Kadiri; TMDB: the 2013 film
  ]) {
    assert.equal(identity[id]?.verdict, 'different', id);
    assert.match(identity[id].conflicts.join(' '), why, id);
    const t = title(id);
    assert.equal(t.tmdbId, undefined, `${id}: no TMDB id`);
    assert.ok(!String(t.poster || '').includes('image.tmdb.org'), `${id}: no TMDB poster`);
  }
  // Turning Tables keeps its own year, not TMDB's.
  assert.equal(title('snaija-yt-turning-tables-2022').year, 2022);
});

test('correct TMDB matches are kept with their details', () => {
  for (const id of ['snaija-yt-where-love-lives-2025', 'snaija-yt-saworoide-2026', 'snaija-yt-labarina-2021', 'snaija-dm-sister-s-love-2018', 'snaija-yt-stolen-will-2015']) {
    assert.equal(identity[id]?.verdict, 'same', id);
    assert.ok(title(id).tmdbId, `${id} keeps its TMDB id`);
  }
  assert.equal(title('snaija-yt-saworoide-2026').year, 1999); // Tunde Kelani's 1999 classic, uploaded in 2026
});

test('uncertain matches are not imported, and the title keeps its own data', () => {
  for (const id of ['snaija-yt-living-in-bondage-1992', 'snaija-yt-flower-girl-2024', 'snaija-dm-fight-for-freedom-2018']) {
    assert.equal(identity[id]?.verdict, 'uncertain', id);
    assert.equal(title(id).tmdbId, undefined, id);
  }
  assert.equal(title('snaija-yt-living-in-bondage-1992').year, 1992); // from the upload title
});

test('every TMDB detail on a channel title comes from a verified identity', () => {
  let n = 0;
  for (const t of data.titles) {
    if (!/^snaija-(yt|dm|tubi)-/.test(t.id) || !t.tmdbId) continue;
    assert.equal(identity[t.id]?.verdict, 'same', t.id);
    assert.equal(identity[t.id].tmdbId, t.tmdbId, t.id);
    n += 1;
  }
  assert.ok(n >= 40, `${n} verified`);
});

const nolly = { name: 'Gangs of Lagos', channel: 'ROCKCELLY NOLLYWOOD TV', uploadDate: '2023-06-05', uploadYear: 2023, minutes: 120 };

test('same title from another country is not the same film', () => {
  const r = identifyTmdb({ year: 2020, date: '2020-01-01', countries: ['US'], cast: ['A B', 'C D'], overview: 'x' }, { ...nolly, cast: [] });
  assert.equal(r.verdict, 'different');
  assert.match(r.conflicts.join(' '), /production country/);
});

test('same title released in a different year', () => {
  // Released after the upload: impossible.
  assert.equal(identifyTmdb({ date: '2025-12-19', year: 2025, countries: ['NG'], cast: ['Toyin Abraham'] }, { name: 'X', channel: 'TV', uploadDate: '2025-10-05', uploadYear: 2025, cast: ['Toyin Abraham', 'Mercy Aigbe'], text: 'Toyin Abraham, Mercy Aigbe' }).verdict, 'different');
  // A marketing year in the upload title ("Latest 2018") is only a soft conflict; shared credits still confirm it.
  const r = identifyTmdb({ date: '2008-01-01', year: 2008, countries: ['NG'], cast: ['Olu Jacobs', 'Genevieve Nnaji'] }, { name: 'X', year: 2018, yearIsUpload: false, uploadYear: 2018, text: 'Olu Jacobs, Genevieve Nnaji' });
  assert.equal(r.verdict, 'same');
});

test('conflicting cast and director rule a match out', () => {
  assert.equal(identifyTmdb({ countries: ['NG'], cast: ['Oge Okoye', 'Yemi Blaq'] }, { name: 'In Her Shoes', channel: 'TV', cast: ['Maurice Sam', 'Ruth Kadiri'], text: '' }).verdict, 'different');
  assert.equal(identifyTmdb({ countries: ['NG'], directors: ['Seun Sonoiki'], cast: [] }, { name: 'X', channel: 'TV', director: 'Michael Olowojaiye', text: '' }).verdict, 'different');
  // A partly written director name is the same person.
  assert.notEqual(identifyTmdb({ countries: ['NG'], directors: ['Chima Okoroji'], cast: ['Queeneth Agbor'] }, { name: 'X', channel: 'TV', director: 'Chima', text: 'Queeneth Agbor' }).verdict, 'different');
});

test('missing metadata leaves it uncertain; a name never decides', () => {
  assert.equal(identifyTmdb({ countries: ['NG'] }, { name: 'X', channel: 'TV', text: '' }).verdict, 'uncertain');
  assert.equal(identifyTmdb({ countries: ['NG'], cast: ['A B'], overview: 'Short.' }, { name: 'X', channel: 'TV', text: 'X latest movie' }).verdict, 'uncertain');
});

test('uploader credits, director and production house are read from titles and descriptions', () => {
  assert.deepEqual(uploadCredits(['TURNING TABLES (New Movie) Chinenye Nnebe/Ray Emodi/Sonia Uche Latest 2022 Nigerian Nollywood Movie'], [], 'Turning Tables'), ['Chinenye Nnebe', 'Ray Emodi', 'Sonia Uche']);
  assert.deepEqual(uploadCredits(['IN HER SHOES - MAURICE SAM, RUTH KADIRI LATEST FULL NIGERIAN MOVIE'], ['Starring: MAURICE SAM, RUTH KADIRI #x'], 'In Her Shoes'), ['MAURICE SAM', 'RUTH KADIRI']);
  assert.equal(uploadProducer(['CAST:   PRODUCTION HOUSE: ROCKCELLY FILMS LTD.  EXECUTIVE PRODUCER: X']), 'ROCKCELLY FILMS LTD');
  assert.equal(uploadDirector(['Directed by Michael Olowojaiye for Closer Pictures.']), 'Michael Olowojaiye');
});

test('streams are untouched: rejected titles still carry their uploads', () => {
  for (const id of ['snaija-yt-chief-daddy-2025', 'snaija-yt-turning-tables-2022', 'snaija-yt-living-in-bondage-1992']) {
    const yt = (data.linksByTitle.get(data.alias.get(id) || id) || []).map((l) => l.ytId).filter(Boolean);
    assert.ok(yt.length, `${id} has YouTube streams`);
  }
});
