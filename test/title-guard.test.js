'use strict';
// 0.26.0 famous-title guard (src/title-guard.js, research/r47-*.md). Unit tests pin the verdict rules; real-data tests
// pin what Mum sees for her watchlist searches, that nothing is removed, and that unconfirmed titles are untouched.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { judge, keysOf, nameKey } = require('../src/title-guard');
const { loadData } = require('../src/data');
const { queryCatalog, metaFor, searchScore } = require('../src/catalog');
const { buildStreams } = require('../src/streams');

const REL = { title: 'Warlord: Olori Ogun', year: 2025, date: '2025-11-28', runtime: 144, cast: ['Odunlade Adekola', 'Femi Adebayo', 'Toyin Abraham'], directors: [], countries: ['NG'] };
const up = (o) => ({ name: 'Warlord', year: 2025, yearIsUpload: false, uploadDate: '2025-12-01', minutes: 140, cast: [], text: '', ...o });

test('keys: full name, main title before ":" or "(", without a leading "the"', () => {
  assert.deepStrictEqual([...keysOf('Warlord: Olori Ogun')], ['warlord olori ogun', 'warlord']);
  assert.deepStrictEqual([...keysOf('The Four: No One Fights Alone')], ['four no one fights alone', 'four']);
  assert.strictEqual(nameKey('The Hidden Truth'), 'hidden truth');
});

test('verdict: casts that share no one -> different; shared star only -> unconfirmed; never decided by name', () => {
  assert.strictEqual(judge(REL, up({ cast: ['Antar Laniyan', 'Kemi Apesin'] })).outcome, 'different');
  assert.strictEqual(judge(REL, up({ cast: ['Ronke Odusanya', 'Peju Ogunmola'], text: 'Odunlade Adekola' })).outcome, 'unconfirmed');
  assert.strictEqual(judge(REL, up({ cast: ['Femi Adebayo', 'Toyin Abraham'], text: 'Femi Adebayo Toyin Abraham' })).outcome, 'matches');
});

test('verdict: an upload older than the release is an older film of the same name, not a borrowed title', () => {
  assert.strictEqual(judge(REL, up({ uploadDate: '2020-06-23', cast: ['Wunmi Toriola', 'Funsho Adeolu'] })).outcome, 'older');
  // A year stated in the title well before the release (a 1994 classic re-uploaded in 2021) counts the same way.
  assert.strictEqual(judge({ ...REL, year: 2022, date: '2022-01-01' }, up({ year: 1994, uploadDate: '2021-01-11' })).outcome, 'older');
});

test('verdict: a release without credits on file decides nothing', () => {
  assert.strictEqual(judge({ ...REL, cast: [] }, up({ cast: ['Antar Laniyan', 'Kemi Apesin'] })).outcome, 'unverifiable');
});

test('search: a whole word ranks above part of a word ("Ori" vs "Original Sin")', () => {
  assert.ok(searchScore({ name: 'Ori (Fate)' }, 'Ori') > searchScore({ name: 'Original Sin' }, 'Ori'));
  assert.ok(searchScore({ name: 'Original Sin' }, 'Ori') > 0, 'partial matches still listed');
});

// ---- real data ---------------------------------------------------------------------------------------------------
const data = loadData(path.join(__dirname, '..', 'data'));
const search = (q) => queryCatalog('movie', 'snaija-search', { search: q }, data);
const ids = (q) => search(q).map((m) => m.id);
const noFetch = async () => ({ ok: false, status: 503, json: async () => ({}) });

test('Oversabi Aunty: the real film comes first; Sálọ́yá no longer answers to that name but keeps its own and its old ID', async () => {
  assert.strictEqual(ids('Oversabi Aunty')[0], 'tt38999905');
  assert.ok(!ids('Oversabi Aunty').includes('snaija-yt-saloya-2025'));
  assert.ok(ids('Saloya').includes('snaija-yt-saloya-2025'));
  assert.ok(data.byId.get('snaija-yt-saloya-2025').aliases.includes('Oversabi Aunty'), 'alias data untouched');
  assert.strictEqual(data.alias.get('snaija-yt-oversabi-aunty-2025'), 'snaija-yt-saloya-2025', 'redirect untouched');
  const s = await buildStreams('movie', 'snaija-yt-oversabi-aunty-2025', data, { fetchImpl: noFetch, apps: false, env: {} });
  assert.strictEqual(s.filter((x) => x.ytId).length, 3, 'old ID still plays all three uploads');
});

test('Orisa / Warlord / Jagun Jagun: release first; Okiki uploads stay listed, last, with an honest note and their streams', async () => {
  for (const [q, rel, okiki] of [['Orisa', 'tt28499644', ['snaija-yt-orisa-2025']], ['Warlord', 'tt38961171', ['snaija-yt-warlord-2026', 'snaija-yt-warlord-2025-wn1bye']], ['Jagun Jagun', 'tt28546464', ['snaija-yt-jagun-jagun-2026', 'snaija-yt-jagun-jagun-2025-cex1lf']]]) {
    const list = ids(q);
    assert.strictEqual(list[0], rel, q);
    for (const id of okiki) {
      assert.ok(list.includes(id), `${q}: ${id} still listed`);
      assert.ok(list.indexOf(id) >= list.length - okiki.length, `${q}: ${id} listed last`);
      assert.match(metaFor(id, data).description, /^Not (confirmed as )?the 20\d\d film "/);
      assert.ok((await buildStreams('movie', id, data, { fetchImpl: noFetch, apps: false, env: {} })).some((x) => x.ytId), `${id} still plays`);
    }
  }
});

test('Bestie: Ogun Ogo no longer answers to it; APATA TV\'s own 2020 Bestie stays', () => {
  assert.ok(!ids('Bestie').includes('snaija-yt-ogun-ogo-2026'));
  assert.ok(ids('Bestie').includes('snaija-yt-bestie-2020'));
  assert.ok(ids('Ogun Ogo').includes('snaija-yt-ogun-ogo-2026'));
});

test('Adunni and The Thin Line are untouched: no release record, no note, no search change', () => {
  assert.ok(!data.guard.releases.some((r) => /adunni|thin ?line/i.test(r.title)));
  for (const t of data.titles.filter((x) => /adunni|thin line/i.test(x.name))) assert.ok(!data.guard.notes.has(t.id) && !data.guard.demote.has(t.id) && !data.guard.hiddenNames.has(t.id), t.id);
  assert.strictEqual(ids('Adunni')[0], 'snaija-yt-adunni-2026');
});

test('genuine producer uploads stay discoverable: Ori (Fate) on Muyiwa Ademola\'s channel answers "Ori"', () => {
  assert.ok(ids('Ori').slice(0, 10).includes('snaija-yt-ori-fate-by-muyiwa-ademola-classic-2023'));
  assert.ok(!data.guard.notes.has('snaija-yt-ori-fate-by-muyiwa-ademola-classic-2023'));
});

test('information rows: only when nothing plays or opens; marked, and never a playable stream', async () => {
  // Ada Omo Daddy: default install (outside links off) gets the information row; with them on, the Tubi link only.
  const off = await buildStreams('movie', 'tt30454010', data, { fetchImpl: noFetch, apps: false, env: {} });
  assert.strictEqual(off.length, 1);
  assert.match(off[0].name, /ℹ Info only/);
  assert.match(off[0].title, /Tubi \(free, UK, checked 2026-12-07\)[\s\S]*Does not play in Nuvio/);
  assert.ok(!off[0].ytId && !off[0].url);
  const on = await buildStreams('movie', 'tt30454010', data, { fetchImpl: noFetch, apps: true, env: {} });
  assert.deepStrictEqual(on.map((x) => x.name), ['Select Naija\nTubi ↗']);
  // A film with playable streams never gets one.
  assert.ok(!(await buildStreams('movie', 'snaija-yt-saloya-2025', data, { fetchImpl: noFetch, apps: false, env: {} })).some((x) => /ℹ/.test(x.name)));
  // Subscription offers (free-only mode) become information, not streams.
  const fetchImpl = async () => ({ ok: true, json: async () => ({ results: { GB: { flatrate: [{ provider_id: 9, provider_name: 'Amazon Prime Video' }], link: 'https://www.themoviedb.org/movie/1/watch?locale=GB' } } }) });
  const sub = await buildStreams('movie', 'tt32631962', data, { tmdbApiKey: 'k', fetchImpl, apps: false, env: {}, now: Date.now() + 1e9 });
  assert.ok(sub.length >= 1 && sub.every((x) => /ℹ Info only/.test(x.name) && !x.ytId && !x.url));
});

test('release pages for films not in the catalogue answer with information only', () => {
  const m = metaFor('tt38961171', data);
  assert.strictEqual(m.name, 'Warlord: Olori Ogun');
  assert.match(m.description, /^Not playable in Select Naija yet\./);
  assert.strictEqual(metaFor('tt00000000', data), null);
});
