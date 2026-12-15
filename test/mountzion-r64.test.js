'use strict';

// Round 64 (15 Dec 2026): Mount Zion's Abattoir and Abejoye lost their season at "||" ("SEASON 4 || EPISODE THREE"),
// so every upload was filed as season 1. Seasons are now read as written; every saved key keeps opening the upload
// it was saved for (data/episode-moves.json), except Abattoir S1E1-S1E6, which now hold the real season-1 episodes.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { createServer } = require('../src/server');

const DATA = path.join(__dirname, '..', 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const byId = new Map(read('youtube.json').titles.map((t) => [t.id, t]));
const channel = read('channels.json').channels.find((c) => c.name === 'Damilola Mike-Bamiloye');
const seasons = (id) => byId.get(id).episodes.reduce((a, e) => ({ ...a, [e.season]: (a[e.season] || 0) + 1 }), {});
const ep = (id, k) => byId.get(id).episodes.find((e) => `${e.season}:${e.episode}` === k)?.videoId;

test('Abattoir and Abejoye titles keep their season (synthetic uploads)', () => {
  let n = 0;
  const v = (title) => ({ id: `v${(n += 1)}`, title, duration: 3600, created_time: 1.6e9 + n * 86400, geoblocking: ['allow'], status: 'published' });
  const built = buildTitles({ ...channel, user: 'U' }, [
    v('ABATTOIR || Episode 1|| MOUNT ZION LATEST MOVIE'),
    v('ABATTOIR || SEASON 2 || EPISODE 1'),
    v('ABATTOIR SEASON 4 || EPISODE THREE'),
    v('ABATTOIR SEASON 6 || EPISODE 15 || SEASON FINALE'),
    v('ABATTOIR SEASON 5 RECAP'),
    v('ABEJOYE S4 EP2|| MOUNT ZION\'S LATEST'),
    v('ABEJOYE SEASON 7 || EPISODE FIVE || SEASON FINALE'),
    v('ABEJOYE COMPLETE SEASON SIX ( with subtitle )'),
  ], { idPrefix: 'snaija-yt' });
  const keys = (re) => built.filter((t) => re.test(t.name)).flatMap((t) => (t.episodes || []).map((e) => `${e.season}:${e.episode}`)).sort();
  assert.deepEqual(keys(/^abattoir$/i), ['1:1', '2:1', '4:3', '6:15']);
  assert.deepEqual(keys(/^abejoye$/i), ['4:2', '7:5']);
  assert.equal(built.length, 2, 'recap and complete-season compilation stay out');
});

test('built catalogue: Abattoir S1-S6 and Abejoye S4-S9 complete under true numbers', () => {
  assert.deepEqual(seasons('snaija-yt-abattoir-2020'), { 1: 6, 2: 6, 3: 8, 4: 10, 5: 14, 6: 15 });
  assert.deepEqual(seasons('snaija-yt-abejoye-s4-2020'), { 4: 4, 5: 4, 6: 4, 7: 5, 8: 5, 9: 8 });
  assert.equal(ep('snaija-yt-abattoir-2020', '1:1'), '1wP5nyzzlcE');
  assert.equal(ep('snaija-yt-abattoir-2020', '6:15'), 'C8jrdOtk3P0');
  assert.equal(ep('snaija-yt-abejoye-s4-2020', '4:1'), 'KENyyYhVTZk');
  assert.ok(!byId.has('snaija-yt-abejoye-2020'));
  // The two-part Abejoye films (S1, S3) are unchanged.
  assert.deepEqual(byId.get('snaija-yt-abejoye-1-2018').parts.map((p) => p.videoId), ['tinRsVNnyh0', 'Cji0r4FmoPo']);
  assert.deepEqual(byId.get('snaija-yt-abejoye-3-2020').parts.map((p) => p.videoId), ['j6qgWEgpqA4', 'MGhYRnpRc3s']);
});

test('every saved Abattoir/Abejoye key opens the upload it was saved for (or the true S1 episode)', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await (await fetch(base + p)).json());
  const yt = async (id) => (await get(`/stream/series/${id}.json`)).streams.map((s) => s.ytId).filter(Boolean);
  try {
    const saved = {
      'snaija-yt-abattoir-2020:1:7': 'lp5_vTmDq2I', 'snaija-yt-abattoir-2020:1:8': 'Ru80jiYi5Zg', 'snaija-yt-abattoir-2020:1:10': 'j0y6XgNycj8',
      'snaija-yt-abattoir-2020:1:15': 'C8jrdOtk3P0', 'snaija-yt-abattoir-2020:1:1': '1wP5nyzzlcE', 'snaija-yt-abattoir-2020:6:4': 'zeDNUZGh6ac',
      'snaija-yt-abejoye-2020:1:1': '9iw3yJy6f2A', 'snaija-yt-abejoye-2020:1:8': '8-VLp-4KLRE', 'snaija-yt-abejoye-2020:4:2': '9zxiimxJ1Ng',
      'snaija-yt-abejoye-2020:5:3': '6J__wqIXzOY', 'snaija-yt-abejoye-s4-2020:1:1': 'KENyyYhVTZk', 'snaija-yt-abejoye-s4-2020:9:8': '8-VLp-4KLRE',
    };
    for (const [id, vid] of Object.entries(saved)) assert.deepEqual(await yt(id), [vid], id);
    assert.deepEqual(await yt('snaija-yt-abejoye-2020:2:1'), []);
    // The renumbered-in-place series lists each upload once, under its true number.
    const meta = (await get('/meta/series/snaija-yt-abattoir-2020.json')).meta;
    assert.equal(meta.videos.length, 59);
    assert.equal(new Set(meta.videos.map((x) => x.id)).size, 59);
    const old = (await get('/meta/series/snaija-yt-abejoye-2020.json')).meta;
    assert.equal(old.videos.length, 14);
  } finally { await new Promise((r) => server.close(r)); }
});

test('Industreet: each two-half episode plays both halves; every earlier upload stays in its episode', async () => {
  const t = byId.get('snaija-yt-industreet-2017');
  const two = t.episodes.filter((e) => e.parts?.length === 2);
  assert.equal(t.episodes.length, 39);
  assert.equal(two.length, 37);
  assert.deepEqual(t.episodes.filter((e) => !e.parts).map((e) => `${e.season}:${e.episode}`), ['1:1', '3:1']);
  const e = (k) => t.episodes.find((x) => `${x.season}:${x.episode}` === k).parts.map((p) => p.videoId);
  assert.deepEqual(e('1:3'), ['SRcZmEecHm4', 'eNyEx_Y9zbk']);
  assert.deepEqual(e('3:13'), ['TWH0wPUTZUQ', 'XUHjQZHnmdc']);
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const s = (await (await fetch(`${base}/stream/series/snaija-yt-industreet-2017:1:3.json`)).json()).streams.filter((x) => x.ytId);
    assert.deepEqual(s.map((x) => x.ytId), ['SRcZmEecHm4', 'eNyEx_Y9zbk']);
  } finally { await new Promise((r) => server.close(r)); }
});

test('films and series completed from their own channels (round 64)', async () => {
  const parts = (id) => byId.get(id).parts.map((p) => p.videoId);
  assert.deepEqual(parts('snaija-yt-the-forgotten-ones-2020'), ['0vkykdmHm4c', 'Xy0NTd8dtas', 'hhVJ-mAUkbE', 'onfmy-SbxvI']);
  assert.deepEqual(parts('snaija-yt-the-haunting-shadows-2020'), ['z4dbJxMmbrY', 'gk90kwY56S0', 'od0vWxGkdGM']);
  assert.deepEqual(parts('snaija-yt-dirty-game-2025'), ['N74zIgI3FwA', 'G29FOf5nHLc', 'U7fbYt7wVHs']);
  assert.deepEqual(parts('snaija-yt-jay-josh-series-2019'), ['kXBhLk5vgis', 'AcQ3n3-yXQs']);
  const ouv = byId.get('snaija-yt-once-upon-a-village-2026').episodes;
  assert.deepEqual(ouv.map((e) => e.episode), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(ouv[4].videoId, 't9G51JJIetE');
  assert.deepEqual(byId.get('snaija-yt-the-neighbours-2016').episodes.map((e) => e.episode), [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  // Episode 5 used to be a separate film: the saved film keeps playing it and stays a film.
  const old = 'snaija-yt-once-upon-a-village-5-profit-loss-diversification-fessa-betty-ajoku-deza-the-great-henrietta-ibekwe-2026';
  assert.ok(!byId.has(old));
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await (await fetch(base + p)).json());
  try {
    assert.deepEqual((await get(`/stream/movie/${old}.json`)).streams.map((s) => s.ytId).filter(Boolean), ['t9G51JJIetE']);
    const meta = (await get(`/meta/movie/${old}.json`)).meta;
    assert.equal(meta.type, 'movie');
    assert.equal(meta.id, old);
    assert.equal(meta.videos, undefined);
    assert.deepEqual((await get('/stream/series/snaija-yt-once-upon-a-village-2026:1:10.json')).streams.map((s) => s.ytId).filter(Boolean), ['Di6QSgFoRoI']);
  } finally { await new Promise((r) => server.close(r)); }
});
