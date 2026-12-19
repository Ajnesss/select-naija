'use strict';

// Round 67 (19 Dec 2026): Jakada Hausa TV (Darasi), Al-Rahuz Films Production (Wani Dare), KenomaTV (Keleke).
// Each title has producer-side release evidence naming the channel (channels.json "why").

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createServer } = require('../src/server');

const DATA = path.join(__dirname, '..', 'data');
const titles = JSON.parse(fs.readFileSync(path.join(DATA, 'youtube.json'), 'utf8')).titles;
const seq = (n) => Array.from({ length: n }, (_, i) => i + 1);
const eps = (t, s) => t.episodes.filter((e) => e.season === s).map((e) => e.episode);

test('Darasi: seasons 1-4 complete (13 each); the season 4 finale joins its two uploads in order', () => {
  const t = titles.find((x) => x.id === 'snaija-yt-darasi-2024');
  assert.deepEqual(t.languages, ['ha']);
  for (const s of [1, 2, 3, 4]) assert.deepEqual(eps(t, s).slice(0, 13), seq(13), `season ${s}`);
  const fin = t.episodes.find((e) => e.season === 4 && e.episode === 13);
  assert.deepEqual(fin.parts.map((p) => p.videoId), ['_sLQkAzJeMY', 'VzvxJGoYDj8']);
});

test('Wani Dare: seasons 1 and 2 complete (13 each), Hausa', () => {
  const t = titles.find((x) => x.id === 'snaija-yt-wani-dare-2026');
  assert.deepEqual(t.languages, ['ha']);
  for (const s of [1, 2]) assert.deepEqual(eps(t, s).slice(0, 13), seq(13), `season ${s}`);
});

test('Keleke: both parts in order; other KenomaTV films held', () => {
  const t = titles.find((x) => x.id === 'snaija-yt-keleke-2026');
  assert.equal(t.type, 'movie');
  assert.deepEqual(t.parts.map((p) => p.videoId), ['0AU85IrqeFc', 'wZbEXbpRUF0']);
  const used = new Set(titles.flatMap((x) => (x.parts || x.episodes || []).map((v) => v.videoId)));
  // Yemoja 1/2, Being Annabel, Udochukwu: held.
  for (const v of ['3kL7jdTTq9A', '8tU83_c-QGM', 'vgpKqZ4skEI', 'Fe9E1kVTul8']) assert.ok(!used.has(v), v);
});

test('round 67 titles stream in Nuvio and are found by name', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await (await fetch(base + p)).json());
  const yt = async (p) => (await get(p)).streams.map((s) => s.ytId).filter(Boolean);
  try {
    assert.deepEqual(await yt('/stream/series/snaija-yt-darasi-2024:1:1.json'), ['ldvQQ2S7zjQ']);
    assert.deepEqual(await yt('/stream/series/snaija-yt-darasi-2024:4:13.json'), ['_sLQkAzJeMY', 'VzvxJGoYDj8']);
    assert.deepEqual(await yt('/stream/series/snaija-yt-wani-dare-2026:2:13.json'), ['jI9wFIQSFUw']);
    assert.deepEqual(await yt('/stream/movie/snaija-yt-keleke-2026.json'), ['0AU85IrqeFc', 'wZbEXbpRUF0']);
    for (const [type, q, id] of [['series', 'Darasi', 'snaija-yt-darasi-2024'], ['series', 'Wani Dare', 'snaija-yt-wani-dare-2026'], ['movie', 'Keleke', 'snaija-yt-keleke-2026']])
      assert.ok((await get(`/catalog/${type}/snaija-search/search=${encodeURIComponent(q)}.json`)).metas.some((m) => m.id === id), q);
  } finally { await new Promise((r) => server.close(r)); }
});
