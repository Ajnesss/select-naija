'use strict';

// Round 66 (19 Dec 2026): Funmi Awelewa TV (FAAB TV) and Sadau Pictures TV, each with independent publishing evidence (channels.json "why").

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createServer } = require('../src/server');

const DATA = path.join(__dirname, '..', 'data');
const titles = JSON.parse(fs.readFileSync(path.join(DATA, 'youtube.json'), 'utf8')).titles;
const FUNMI = 'UCyVllV51e1ilmavqavvMMLA';
const SADAU = 'UCvY-fP6OOMc4WmyGzujJDOw';

test('Funmi Awelewa TV: baseline films present, complete, Yoruba', () => {
  const list = titles.filter((t) => t.channel === FUNMI);
  const have = new Map(list.map((t) => [t.id, t]));
  for (const id of ['snaija-yt-abawon-ife-2026', 'snaija-yt-lanlehin-2025', 'snaija-yt-alice-mama-latest-comedy-2025', 'snaija-yt-a-wish-2023']) assert.ok(have.has(id), id);
  for (const t of list) {
    assert.equal(t.type, 'movie', t.id);
    assert.deepEqual(t.languages, ['yo'], t.id);
    assert.ok(!t.partsMissing && !t.incomplete, t.id);
    assert.ok(t.parts.reduce((m, p) => m + p.minutes, 0) >= 70, t.id);
  }
  // Alice Mama and Alice Mama 2: one story, one trailer, uploaded a week apart, in order.
  assert.deepEqual(have.get('snaija-yt-alice-mama-latest-comedy-2025').parts.map((p) => p.videoId), ['RMy6j4POJE8', '1HQpIJYGTSU']);
});

test('Sadau Pictures TV: complete seasons of Amaryar Lalle and Matar Aure season 2; Ruwan Ido and previews held', () => {
  const al = titles.find((t) => t.id === 'snaija-yt-amaryar-lalle-2025');
  const ma = titles.find((t) => t.id === 'snaija-yt-matar-aure-2023');
  const eps = (t, s) => t.episodes.filter((e) => e.season === s).map((e) => e.episode);
  const seq = (n) => Array.from({ length: n }, (_, i) => i + 1);
  assert.deepEqual(eps(al, 1), seq(13));
  assert.deepEqual(eps(al, 2), seq(13));
  assert.deepEqual(eps(al, 3).slice(0, 7), seq(7));
  assert.deepEqual([...new Set(ma.episodes.map((e) => e.season))], [2]);
  assert.deepEqual(eps(ma, 2), seq(13));
  for (const t of [al, ma]) assert.deepEqual(t.languages, ['ha'], t.id);
  assert.ok(!titles.some((t) => t.channel === SADAU && /ruwan ido/i.test(t.name)));
  const used = new Set(titles.flatMap((t) => (t.parts || t.episodes || []).map((x) => x.videoId)));
  for (const v of ['XsO1wMhq3S8', 'PMfWDc1Qu68', 'XeA1e1uNh6I', 'pozxfvYC5C0', 'ZxCJYJMo_Tk']) assert.ok(!used.has(v), v);
});

test('round 66 titles play in Nuvio (YouTube in-app) and are found by name', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await (await fetch(base + p)).json());
  try {
    assert.deepEqual((await get('/stream/movie/snaija-yt-lanlehin-2025.json')).streams.map((s) => s.ytId).filter(Boolean), ['1tJhFVQxndw']);
    assert.ok((await get('/catalog/movie/snaija-search/search=Lanlehin.json')).metas.some((m) => m.id === 'snaija-yt-lanlehin-2025'));
    assert.deepEqual((await get('/stream/series/snaija-yt-amaryar-lalle-2025:1:1.json')).streams.map((s) => s.ytId).filter(Boolean), ['eRW18PkyGj8']);
    assert.deepEqual((await get('/stream/series/snaija-yt-matar-aure-2023:2:13.json')).streams.map((s) => s.ytId).filter(Boolean), ['-vCq17cT9mI']);
    assert.ok((await get('/catalog/series/snaija-search/search=Amaryar%20Lalle.json')).metas.some((m) => m.id === 'snaija-yt-amaryar-lalle-2025'));
  } finally { await new Promise((r) => server.close(r)); }
});
