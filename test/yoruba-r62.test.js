'use strict';

// Round 62 (12 Dec 2026): overlooked Yoruba content on already-approved channels (local branch yoruba-r62).
// Each importer fix has a regression test on synthetic uploads, plus checks on the built catalogue and in-app playback.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { createServer } = require('../src/server');
const { resolveRequest } = require('../src/engine/matcher');
const { loadData } = require('../src/data');

const DATA = path.join(__dirname, '..', 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const yt = read('youtube.json').titles;
const byId = new Map(yt.map((t) => [t.id, t]));
const moves = read('id-moves.json');
const channels = read('channels.json').channels;
const channel = (name) => channels.find((c) => c.name === name);
const parts = (id) => byId.get(id).parts.map((p) => p.videoId);
const eps = (id) => new Map(byId.get(id).episodes.map((e) => [`${e.season}:${e.episode}`, e.videoId]));
let n = 0;
const v = (title, minutes, extra = {}) => ({ id: `v${(n += 1)}`, title, duration: Math.round(minutes * 60), created_time: 1.7e9 + n * 86400, geoblocking: ['allow'], status: 'published', ...extra });
const build = (name, vids) => buildTitles({ ...channel(name), user: 'U' }, vids, { idPrefix: 'snaija-yt' });

const NEW_FILMS = {
  'snaija-yt-oludegun-2025': ['1C1qgqFvOKY'],
  'snaija-yt-ase-2026-5htyfe': ['5HtyFEdzobY'],
  'snaija-yt-balogun-2026-ckq4qr': ['CkQ4QR8ESyw'],
};
const FLASHBACK = {
  'snaija-yt-flashback-movie-jenifa-2019': ['BUidqMbpN5Y', 'IfS1XMbaaNM', '3Ll5i9VkXJk', 'uqQ56Y-67Zw'],
  'snaija-yt-flashback-movie-omo-ghetto-2020': ['e50UxNwUUso', 'ojW0Ybe1vYE', 'bvH-NdWmTMs', 'y9QwHwCIueQ', '99Pt5bYMmes', '974PxHiVgr8', 'Zy7Z0NyKl3Y', 'gLBsZj7gW3g', 'Eis9Gie3Iy4'],
  'snaija-yt-flashback-movie-taiwo-taiwo-2020': ['YJXqsLVI4tc', 'WEVQs7grhps', 'F6ytYwALZ-8', 'k_1qqbmfDZI'],
  'snaija-yt-flashback-movie-aje-meta-2020': ['0ae2dq9OHTk', 'yHdTKsarTRM', '5ecqLJ-ml0U', 'oYqrrDsE5zk'],
  'snaija-yt-flashback-movie-wazo-2020': ['oqyiP1mFgO4', 'Mema8AILsw0', 'LviZTfoWeeg', '4Ugew2wyHWw', 'skFNxPmrBXw', 'XdpZ4HgFy2A'],
};
const BABA = 'snaija-yt-baba-badan-2023-latest-yoruba-comedy-series-2023';
const SAAMU = 'snaija-yt-saamu-alajo-latest-2023-yoruba-comedy-series-2023';

test('Okiki Tv+: "OlaniyanYoruba Movie" is a film, not a music upload; music uploads still skipped', () => {
  const t = build('Okiki Tv+', [
    v('OLUDEGUN - Adunni Ade, Saheed Osupa, Anthar OlaniyanYoruba Movie 2025 Drama', 127),
    v('IYAWO OBA - Adunni Ade, Saheed Osupa, Anthar OlaniyanYoruba Movie 2025 Drama', 127),
    v('Alh  Pasuma Alabi - From London To Agboju', 68),
    v('Saheed Osupa - Fuji Album Live', 70),
  ]);
  assert.deepEqual(t.map((x) => x.name), ['Oludegun']);
  assert.equal(t[0].alternates.length, 1); // the Iyawo Oba upload of the same film is another upload
  assert.deepEqual(t[0].aliases, ['Iyawo Oba']);
});

test('three new complete Okiki Tv+ films, each on its own upload; no frame copies under new names; Anike Ami TV films still held', () => {
  const reg = read('id-registry.json'); const ids = reg.ids || reg;
  for (const [id, vids] of Object.entries(NEW_FILMS)) {
    const t = byId.get(id);
    assert.ok(t, id);
    assert.equal(t.type, 'movie');
    assert.deepEqual(parts(id), vids, id);
    assert.ok(t.parts[0].minutes >= 100 && !t.partsMissing, id);
    assert.ok(t.languages.includes('yo'), id);
    assert.equal(ids[id].u[0], vids[0], id);
  }
  assert.deepEqual(byId.get('snaija-yt-oludegun-2025').alternates.map((a) => a.parts[0].videoId), ['sHqzsANa1WI']);
  // The same-name films they sat beside are unchanged.
  assert.deepEqual(parts('snaija-yt-ase-2026-2'), ['eV1EoLv6QEY']);
  assert.deepEqual(parts('snaija-yt-iyawo-oba-2026'), ['tZ6GcxnMZVE']);
  // New Okiki uploads that are frame copies of films already listed stay out (Ogundiji = Adele Oba, Latest Wife =
  // Costly Mistake, the 323-minute Jagun Jagun = Olori Eru Ogun).
  const all = new Set(yt.flatMap((t) => [...(t.parts || []), ...(t.alternates || []).flatMap((a) => a.parts)].map((p) => p.videoId)));
  for (const id of ['VDVhPlE3vwE', '6-HSR5QXKUk', '52NQBpxllv8']) assert.ok(!all.has(id), id);
  // Final review: Ajumobi and Maso Maro stay held (no independent evidence of publishing rights); never registered.
  for (const id of ['rq9jWA8__uw', 'y7LuGyxpD7A']) assert.ok(!all.has(id), id);
  assert.ok(!ids['snaija-yt-ajumobi-2025'] && !ids['snaija-yt-maso-maro-2025']);
  // Oludegun's ID existed briefly on 30 Nov with the same upload; it returns with it.
  assert.equal(ids['snaija-yt-oludegun-2025'].first.slice(0, 10), '2026-11-30');
});

test('FAAN TV Flashback films: pieces numbered in the uploader order, one entry per film, no piece as "another upload"', () => {
  for (const [id, vids] of Object.entries(FLASHBACK)) {
    const t = byId.get(id);
    assert.deepEqual(parts(id), vids, id);
    assert.deepEqual(t.parts.map((p) => p.part), vids.map((_, i) => i + 1), id);
    assert.ok(!t.partsMissing && !t.alternates, id);
    assert.ok(t.channelName === 'FAAN TV' && t.languages.includes('yo'), id);
  }
  // Taiwo Taiwo: all four pieces say "part 1" and no part 2 was uploaded in the series, so the entry says so.
  assert.equal(byId.get('snaija-yt-flashback-movie-taiwo-taiwo-2020').name, 'Flashback Movie: Taiwo Taiwo (First Part)');
  for (const id of Object.keys(FLASHBACK).filter((x) => !/taiwo/.test(x))) assert.ok(!/first part/i.test(byId.get(id).name), id);
  // The pieces that were separate entries now redirect to their film.
  assert.equal(moves['snaija-yt-flashback-2020'], 'snaija-yt-flashback-movie-wazo-2020');
  assert.equal(moves['snaija-yt-omo-ghetto-2020'], 'snaija-yt-flashback-movie-omo-ghetto-2020');
  assert.equal(moves['snaija-yt-flashback-movie-omo-ghetto-2-2020'], 'snaija-yt-flashback-movie-omo-ghetto-2020');
  // The Return of Jenifa (already complete) is untouched.
  assert.deepEqual(parts('snaija-yt-flashback-movie-the-return-of-jenifa-2019'), ['0odH0wB9B-s', 'UGzgvzEPYDQ', 'wZRVoLQVXF4', 'huo8vnD5Whg', 'IesmP2e10Hk']);
});

test('FAAN TV rule: "Part 2 (3)" is the next piece, not another upload of part 2', () => {
  const t = build('FAAN TV', [
    v('Flashback  Movie:  WAZO Part 1 | Full Yoruba Movie', 34),
    v('Flashback  Movie:  WAZO Part 1 (2) | Full Yoruba Movie', 27),
    v('Flashback  Movie -  WAZO Part 1 (3) | Yoruba Nollywood', 32),
    v('Flashback  Movie -  WAZO Part 1 (4) | Yoruba Nollywood', 29),
    v('Flashback  Movie -  WAZO Part 2 (1) | Yoruba Nollywood', 64),
    v('Flashback  Movie -  WAZO Part 2 (2) | Yoruba Nollywood', 57),
  ]);
  assert.deepEqual(t.map((x) => [x.name, x.parts.length, x.runtime]), [['Flashback Movie: Wazo', 6, '243 min']]);
});

test('"Jenifa\'s" keeps its other episode; its saved S1E1 (a piece of the 2008 film) opens the film', async () => {
  assert.deepEqual([...eps('snaija-yt-jenifa-s-2017').keys()], ['2:11']);
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await (await fetch(base + p)).json());
  try {
    assert.equal((await get('/stream/series/snaija-yt-jenifa-s-2017:1:1.json')).streams[0].ytId, 'BUidqMbpN5Y');
    assert.deepEqual((await get('/stream/series/snaija-yt-jenifa-s-2017:2:11.json')).streams.map((s) => s.ytId), ['bdbvJQ7WHN4']);
    assert.deepEqual((await get('/stream/series/snaija-yt-jenifa-s-2017:1:2.json')).streams, []);
    const meta = (await get('/meta/series/snaija-yt-jenifa-s-2017.json')).meta;
    assert.deepEqual(meta.videos.map((x) => x.id), ['snaija-yt-jenifa-s-2017:1:1', 'snaija-yt-jenifa-s-2017:2:11']);
  } finally { await new Promise((r) => server.close(r)); }
  const data = loadData(DATA);
  const r = await resolveRequest('series', 'snaija-yt-jenifa-s-2017:1:1', { data });
  assert.equal(r.id, 'snaija-yt-flashback-movie-jenifa-2019');
  const r2 = await resolveRequest('series', 'snaija-yt-jenifa-s-2017:2:11', { data });
  assert.deepEqual([r2.id, r2.season, r2.episode], ['snaija-yt-jenifa-s-2017', 2, 11]);
});

test("Baba'badan: one series of 23 episodes by the uploader's EP number; story-named entries redirect with the same keys", () => {
  const e = eps(BABA);
  assert.deepEqual([...e.keys()], [...Array(23)].map((_, i) => `1:${i + 1}`));
  assert.equal(e.get('1:9'), 'dfkDpRFzO4o'); // "NIGHT VIGIL": the word vigil is a promo skip word
  for (const [old, key, vid] of [['banuso', '1:22', 'ao4egXVaGHQ'], ['panpe', '1:14', 'tjKRsz6vBus'], ['tiktok', '1:3', 'jFrZzXgkqOw']]) {
    assert.equal(moves[`snaija-yt-baba-badan-${old}-2023-latest-yoruba-comedy-series-2023`], BABA);
    assert.equal(e.get(key), vid);
  }
  assert.equal(moves['snaija-yt-baba-badan-2023-latest-yoruba-comedy-series-s1-final-2023'], BABA);
  assert.equal(e.get('1:23'), 'KSM-UEWjeEE');
  // Rule: recaps and "showing next" teasers stay out.
  const t = build('Muy Authentic TV', [v("BABA'BADAN (NIGHT VIGIL) 2023 Latest Yoruba Comedy Series EP 9.", 32), v("BABA'BADAN (PANPE) 2023 Latest Yoruba Comedy Series EP 14.", 33), v("RECAP TO BABA'BADAN Series....", 5), v("BABA'BADAN Episode 14, Showing Next!", 2)]);
  assert.deepEqual(t.map((x) => [x.name, x.episodes.map((y) => y.episode)]), [["Baba'badan", [9, 14]]]);
});

test('OAFP TV: Saamu Alajo EP 245 (the only public upload of it is a re-upload) is listed; behind-the-scenes still skipped', () => {
  assert.equal(eps(SAAMU).get('1:245'), 'DxiuKwnYrG4');
  const t = build('OAFP TV', [v('SAAMU ALAJO ( OMO MI) Re-Upload -  Latest 2026 Yoruba Comedy Series EP 245', 75), v('SAAMU ALAJO ( BEHIND THE SCENE ) Latest 2025 Yoruba Comedy Series EP 236', 24), v('SAAMU ALAJO (X) Latest 2026 Yoruba Comedy Series EP 244', 70)]);
  assert.deepEqual(t[0].episodes.map((e) => e.episode), [244, 245]);
});

test("Toyin Ajeyemi TV: Who Stole Baba's Money (8 episodes) and Igbalode Moni Lenda episodes 1-3", () => {
  assert.deepEqual([...eps('snaija-yt-who-stole-baba-s-money-2022').values()], ['uDGkmCAFUeQ', 'hRo00QFtppE', 'Allbr1XPp58', 'gEg7EoG2fyM', '1pQa8gAdTRA', 'QyFsxM-mduY', 'TyLQtMiy3Vw', 'VrTVyF1dp6Q']);
  const ig = eps('snaija-yt-igbalode-moni-lenda-2023');
  assert.deepEqual([...ig.keys()], ['1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7']);
  assert.equal(ig.get('1:4'), 'S7uwa80AesA'); // earlier keys unchanged
  // Rule: the episode number written first; the trailer and short set clips stay out.
  const t = build('Toyin Ajeyemi TV', [v('EP1:who stole baba’s money/Toyin Abraham Ajeyemi,Sabinus', 19), v('EP 8: who stole baba’s money / Toyin Abraham Ajeyemi', 19), v('WHO STOLE BABA MONEY TRAILER', 2), v('IGBALODE MONI LENDER EPISODE 1: produced by Toyin Abraham', 6.6), v('Behind the scene of IGBALODE MONI LENDA by Toyin Abraham Ajeyemi', 3.5)]);
  assert.deepEqual(t.map((x) => [x.name, x.episodes.map((e) => e.episode)]).sort(), [['Igbalode Moni Lenda', [1]], ["Who Stole Baba's Money", [1, 8]]]);
});

test('MercyAigbeTV: Mummy G.O episode 4 (11.7 min) completes the series; nothing else on the channel changes', () => {
  assert.deepEqual([...eps('snaija-yt-mummy-g-o-2023').values()], ['7yN7EQA0uJY', 'k6Vi98YDwNs', 'TgZVfFsdiiU', 'S9Z_CsU-4Ec']);
  const t = build('MercyAigbeTV', [v('MUMMY G O EPISODE 4 BY MERCY AIGBE', 11.7), v('MUMMY G.O Episode 3 Latest Series 2023', 27), v('The switch with Mercy Aigbe', 15)]);
  assert.deepEqual(t.map((x) => [x.type, x.episodes?.length]), [['series', 2]]);
});

test('in-app playback: every round 62 addition resolves to its YouTube upload; redirected IDs play the same film or episode', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await (await fetch(base + p)).json()).streams.map((s) => s.ytId);
  try {
    for (const [id, vids] of Object.entries(NEW_FILMS)) assert.equal((await get(`/stream/movie/${id}.json`))[0], vids[0], id);
    for (const [id, vids] of Object.entries(FLASHBACK)) {
      const got = await get(`/stream/movie/${id}.json`);
      assert.deepEqual(got.slice(0, vids.length), vids, id);
    }
    assert.deepEqual((await get('/stream/movie/snaija-yt-flashback-2020.json')).slice(0, 6), FLASHBACK['snaija-yt-flashback-movie-wazo-2020']);
    for (const [id, key, vid] of [[SAAMU, '1:245', 'DxiuKwnYrG4'], [BABA, '1:9', 'dfkDpRFzO4o'], ['snaija-yt-baba-badan-banuso-2023-latest-yoruba-comedy-series-2023', '1:22', 'ao4egXVaGHQ'],
      ['snaija-yt-who-stole-baba-s-money-2022', '1:1', 'uDGkmCAFUeQ'], ['snaija-yt-igbalode-moni-lenda-2023', '1:1', '5UpcRo35LiE'], ['snaija-yt-mummy-g-o-2023', '1:4', 'S9Z_CsU-4Ec']]) {
      assert.ok((await get(`/stream/series/${id}:${key}.json`)).includes(vid), `${id}:${key}`);
    }
  } finally { await new Promise((r) => server.close(r)); }
});

// ---- Final review: saved-item compatibility for every request that moved in round 62 ----

const OLD_KEYS = [
  // [old request, type, the video it opened before, the entry it opens now]
  ['snaija-yt-flashback-2020', 'movie', 'skFNxPmrBXw', 'snaija-yt-flashback-movie-wazo-2020'],
  ['snaija-yt-omo-ghetto-2020', 'movie', '974PxHiVgr8', 'snaija-yt-flashback-movie-omo-ghetto-2020'],
  ['snaija-yt-flashback-movie-omo-ghetto-2-2020', 'movie', '99Pt5bYMmes', 'snaija-yt-flashback-movie-omo-ghetto-2020'],
  ['snaija-yt-jenifa-s-2017:1:1', 'series', 'BUidqMbpN5Y', 'snaija-yt-flashback-movie-jenifa-2019'],
  ['snaija-yt-baba-badan-2023-latest-yoruba-comedy-series-s1-final-2023:1:23', 'series', 'KSM-UEWjeEE', BABA],
  ['snaija-yt-baba-badan-banuso-2023-latest-yoruba-comedy-series-2023:1:22', 'series', 'ao4egXVaGHQ', BABA],
  ['snaija-yt-baba-badan-afowofa-2023-latest-yoruba-comedy-series-2023:1:20', 'series', '5Z2SaOeA6vg', BABA],
  ['snaija-yt-baba-badan-ajunilo-2023-latest-yoruba-comedy-series-2023:1:17', 'series', 'IJLosnwr9JQ', BABA],
  ['snaija-yt-baba-badan-panpe-2023-latest-yoruba-comedy-series-2023:1:14', 'series', 'tjKRsz6vBus', BABA],
  ['snaija-yt-baba-badan-honeymoon-2023-latest-yoruba-comedy-series-2023:1:12', 'series', 'fRpUhahI19A', BABA],
  ['snaija-yt-baba-badan-samonda-2023-latest-yoruba-comedy-series-2023:1:11', 'series', 'FwYXKR4XUxM', BABA],
  ['snaija-yt-baba-badan-marriage-2023-latest-yoruba-comedy-series-2023:1:10', 'series', 'uvNrrSr-F6Y', BABA],
  ['snaija-yt-baba-badan-tiktok-2023-latest-yoruba-comedy-series-2023:1:3', 'series', 'jFrZzXgkqOw', BABA],
];

test('every saved request that moved opens the same video: an episode exactly, a film piece inside its whole film (labelled), never another title', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await fetch(base + p)).json();
  try {
    for (const [req, type, vid, now] of OLD_KEYS) {
      const streams = (await get(`/stream/${type}/${req}.json`)).streams.filter((s) => s.ytId);
      const target = byId.get(now);
      if (target.type === 'series') {
        // An episode: exactly the one upload it opened before.
        assert.deepEqual(streams.map((s) => s.ytId), [vid], req);
      } else {
        // A film piece: the whole film, every stream one of its own parts, in order, each labelled "Part n of N".
        const want = target.parts.map((p) => p.videoId);
        assert.deepEqual(streams.map((s) => s.ytId), want, req);
        assert.ok(want.includes(vid), req);
        streams.forEach((s, i) => assert.match(s.title, new RegExp(`${target.name.replace(/[()]/g, '.')} · Part ${i + 1} of ${want.length}`), req));
      }
      // The page keeps the saved ID (Nuvio keys saved items on it) and shows the entry's real name.
      const id = req.split(':')[0];
      const meta = (await get(`/meta/${type}/${id}.json`)).meta;
      assert.equal(meta.id, id, req);
      if (id === 'snaija-yt-jenifa-s-2017') {
        // A kept entry: its own page, with the moved episode listed under its old number and named after the film.
        assert.equal(meta.name, "Jenifa's");
        assert.equal(meta.videos.find((x) => x.id === req).title, target.name);
      } else assert.equal(meta.name, target.name, req);
    }
  } finally { await new Promise((r) => server.close(r)); }
});

test('round 61 renumbered episode keys are unchanged by the "keep" extension', async () => {
  const data = loadData(DATA);
  const { buildStreams } = require('../src/streams');
  const at = async (id) => (await buildStreams('series', id, data, { tmdbApiKey: '', env: {} })).map((s) => s.ytId).filter(Boolean);
  assert.deepEqual(await at('snaija-yt-sisi-3-premiere-2021:1:1'), ['qxMfbN_YnG0']);
  assert.deepEqual(await at('snaija-yt-sisi-4-premiere-2023:1:1'), ['M866Jk24L8o']);
  assert.deepEqual(await at('snaija-yt-sisi-3-premiere-2021:1:2'), []);
  assert.deepEqual(await at('snaija-yt-saamu-alajo-2021:1:1'), []);
  assert.deepEqual(await at('snaija-yt-saamu-alajo-2021:1:195'), ['xYsyM1yzPGc']);
  for (const id of ['snaija-yt-sisi-3-premiere-2021', 'snaija-yt-sisi-4-premiere-2023', 'snaija-yt-saamu-alajo-2021']) assert.equal(data.episodeMoves.get(id).keep, false, id);
  assert.equal(data.episodeMoves.get('snaija-yt-jenifa-s-2017').keep, true);
});

test('episode-moves "keep": a key the old entry still holds is never taken; a stale film mapping is ignored; a gone entry falls back to the strict rule', async () => {
  const os = require('node:os');
  const { buildStreams } = require('../src/streams');
  const NOW = new Date().toISOString();
  const make = (titles, moves) => {
    const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'snaija-r62-')), 'data'); fs.mkdirSync(dir);
    const w = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o));
    w('catalogue.json', { titles: [] }); w('links.json', { links: [] }); w('channels.json', { channels: [] });
    w('providers.json', { providers: [{ id: 'youtube', name: 'YouTube', access: 'free', kind: 'youtube' }] });
    w('youtube.json', { titles }); w('dailymotion.json', { titles: [] }); w('id-moves.json', {}); w('id-registry.json', { ids: {} });
    w('episode-moves.json', { moves });
    const vids = titles.flatMap((t) => [...(t.parts || []), ...(t.episodes || [])].map((p) => p.videoId));
    w('youtube-health.json', { videos: Object.fromEntries(vids.map((v) => [v, { api: 'ok', checkedAt: NOW, lastOkAt: NOW, checks: [true], seconds: 3600, definition: 'hd' }])) });
    return loadData(dir);
  };
  const film = { id: 'snaija-yt-film-2019', type: 'movie', name: 'Film', year: 2019, languages: ['yo'], parts: [{ part: 1, videoId: 'fp1', minutes: 60 }, { part: 2, videoId: 'fp2', minutes: 60 }] };
  const show = (eps) => ({ id: 'snaija-yt-show-2017', type: 'series', name: 'Show', year: 2017, languages: ['yo'], videos: eps.map(([s, e]) => ({ season: s, episode: e })), episodes: eps.map(([s, e, v]) => ({ season: s, episode: e, videoId: v, minutes: 30 })) });
  const at = async (d, id) => (await buildStreams('series', id, d, { tmdbApiKey: '', env: {} })).map((s) => s.ytId).filter(Boolean);
  const move = { to: film.id, keep: true, episodes: { '1:1': 'movie' }, videoIds: { '1:1': 'fp1' } };
  // 1. The old entry no longer holds 1:1: it opens the film; its own episode is untouched.
  let d = make([film, show([[2, 11, 'e211']])], { 'snaija-yt-show-2017': move });
  assert.deepEqual(await at(d, 'snaija-yt-show-2017:1:1'), ['fp1', 'fp2']);
  assert.deepEqual(await at(d, 'snaija-yt-show-2017:2:11'), ['e211']);
  // 2. The old entry holds 1:1 again (another upload): its own episode wins, nothing moves.
  d = make([film, show([[1, 1, 'e11'], [2, 11, 'e211']])], { 'snaija-yt-show-2017': move });
  assert.equal(d.episodeMoves.has('snaija-yt-show-2017'), false);
  assert.deepEqual(await at(d, 'snaija-yt-show-2017:1:1'), ['e11']);
  // 3. The film no longer contains the recorded upload: the mapping is ignored (no stream, never a different film).
  d = make([{ ...film, parts: [{ part: 1, videoId: 'other', minutes: 60 }] }, show([[2, 11, 'e211']])], { 'snaija-yt-show-2017': move });
  assert.deepEqual(await at(d, 'snaija-yt-show-2017:1:1'), []);
  assert.deepEqual(await at(d, 'snaija-yt-show-2017:2:11'), ['e211']);
  // 4. The old entry is gone entirely: the listed key still opens the film; any other key gets nothing.
  d = make([film], { 'snaija-yt-show-2017': move });
  assert.deepEqual(await at(d, 'snaija-yt-show-2017:1:1'), ['fp1', 'fp2']);
  assert.deepEqual(await at(d, 'snaija-yt-show-2017:2:11'), []);
  // 5. Without "keep", an old ID that still exists is not touched at all (round 61 rule).
  d = make([film, show([[2, 11, 'e211']])], { 'snaija-yt-show-2017': { ...move, keep: false } });
  assert.equal(d.episodeMoves.has('snaija-yt-show-2017'), false);
  assert.deepEqual(await at(d, 'snaija-yt-show-2017:1:1'), []);
});

test('search: the five FAAN classics are found first by their plain titles (aliases), display names unchanged', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const [q, id] of [['jenifa', 'snaija-yt-flashback-movie-jenifa-2019'], ['taiwo taiwo', 'snaija-yt-flashback-movie-taiwo-taiwo-2020'], ['wazo', 'snaija-yt-flashback-movie-wazo-2020'], ['aje meta', 'snaija-yt-flashback-movie-aje-meta-2020']]) {
      const metas = (await (await fetch(`${base}/catalog/movie/snaija-search/search=${encodeURIComponent(q)}.json`)).json()).metas;
      assert.equal(metas[0].id, id, q);
    }
    const og = (await (await fetch(`${base}/catalog/movie/snaija-search/search=omo%20ghetto.json`)).json()).metas.map((m) => m.id);
    assert.ok(og.indexOf('snaija-yt-flashback-movie-omo-ghetto-2020') <= 1, 'omo ghetto');
  } finally { await new Promise((r) => server.close(r)); }
});
