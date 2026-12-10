'use strict';

// Round 58: Alaafin Aje (Eniola Ajao Films TV) is one film in two parts. Part 1 was uploaded as "ALAAFIN AJE (2026)"
// (w0tyjAigwp8, 99 min) and part 2 as "ALAAFIN AJE (PART 2)" (ArVjDFSaT3w, 86 min), so the build made two entries:
// part 2 alone under the plain name ("Incomplete: part 1 isn't available") and part 1 as "Alaafin Aje (2026)".
// A channel spelling rule (channels.json "replace") reads the first upload as part 1. ID continuity keeps part 1's
// entry ID and redirects part 2's old ID (data/id-moves.json), so both saved IDs open the joined film.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { createServer } = require('../src/server');

const DATA = path.join(__dirname, '..', 'data');
const KEPT = 'snaija-yt-alaafin-aje-2026-2026'; // part 1's entry ID since 29 Nov 2026
const OLD = 'snaija-yt-alaafin-aje-2026'; // part 2's entry ID since 29 Nov 2026
const P1 = 'w0tyjAigwp8';
const P2 = 'ArVjDFSaT3w';

const channel = JSON.parse(fs.readFileSync(path.join(DATA, 'channels.json'), 'utf8')).channels.find((c) => c.handle === '@eniolaajaofilmstv');
const up = (id, title, seconds, day, month = 1) => ({ id, title, duration: seconds, created_time: Date.UTC(2026, month, day) / 1000, geoblocking: ['allow'], status: 'published' });
const uploads = [
  up(P1, 'ALAAFIN AJE (2026) | Eniola Ajao, Odunlade Adekola, Tina Mba, Dele Odule | Official Movie', 5935, 13),
  up(P2, 'ALAAFIN AJE (PART 2) | Eniola Ajao, Odunlade Adekola, Tina Mba, Dele Odule | Official Yoruba Movie', 5178, 27),
  up('1YXn-BpnBYw', 'ALAAFIN AJE (OFFICIAL TRAILER)', 120, 11),
  up('0J6djCrE4kA', 'ALAAFIN AJE PART 2 - ENIOLA AJAO, ODUNLADE ADEKOLA, TINA MBA, SEUN AKINDELE - OFFICIAL TRAILER', 60, 26),
  up('bDS30U6wEvw', 'EKO (2026) | ENIOLA AJAO, PEJU OGUNMOLA, KOLAWOLE AJEYEMI | YORUBA MOVIE #trendingyorubamovie', 7200, 27, 2),
];
const build = (ch) => buildTitles({ ...ch, user: 'UCJvspAiM9Md-DD5burA0zMA' }, uploads, { idPrefix: 'snaija-yt' }).filter((t) => t.type === 'movie');

test('channel rule: the two uploads become one film, parts in order, nothing missing; other films unaffected', () => {
  const films = build(channel);
  const aje = films.filter((t) => /alaafin/i.test(t.name));
  assert.equal(aje.length, 1);
  assert.equal(aje[0].name, 'Alaafin Aje');
  assert.deepEqual(aje[0].parts.map((p) => [p.part, p.videoId, p.minutes]), [[1, P1, 99], [2, P2, 86]]);
  assert.equal(aje[0].partsMissing, undefined);
  assert.equal(aje[0].runtime, '185 min');
  const eko = films.find((t) => /eko/i.test(t.name));
  assert.equal(eko.name, 'Eko (2026)', 'the rule touches only Alaafin Aje');
  assert.ok(!films.some((t) => /trailer/i.test(t.name)), 'trailers stay out');
});

test('without the rule the build splits them (the defect this rule fixes)', () => {
  const { replace, ...bare } = channel;
  const aje = build(bare).filter((t) => /alaafin/i.test(t.name));
  assert.equal(aje.length, 2);
  assert.deepEqual(aje.find((t) => t.parts[0].videoId === P2).partsMissing, [1]);
});

test('catalogue data: one entry, the old part-2 ID redirects to it, both uploads registered to the kept ID', () => {
  const yt = JSON.parse(fs.readFileSync(path.join(DATA, 'youtube.json'), 'utf8')).titles;
  const aje = yt.filter((t) => t.channel === 'UCJvspAiM9Md-DD5burA0zMA' && /alaafin/i.test(t.name));
  assert.deepEqual(aje.map((t) => t.id), [KEPT]);
  assert.deepEqual(aje[0].parts.map((p) => [p.part, p.videoId]), [[1, P1], [2, P2]]);
  assert.ok(!yt.some((t) => t.id === OLD), 'part 2 is no longer an entry of its own');
  const moves = JSON.parse(fs.readFileSync(path.join(DATA, 'id-moves.json'), 'utf8'));
  assert.equal(moves[OLD], KEPT);
  const reg = JSON.parse(fs.readFileSync(path.join(DATA, 'id-registry.json'), 'utf8'));
  const ids = reg.ids || reg;
  assert.equal(ids[OLD].s, 'moved');
  assert.equal(ids[OLD].to, KEPT);
  assert.deepEqual(ids[KEPT].u, [P1, P2]);
  // Source runtimes recorded by the health check (YouTube API seconds) match the parts.
  const health = JSON.parse(fs.readFileSync(path.join(DATA, 'youtube-health.json'), 'utf8'));
  const h = health.videos || health;
  assert.equal(Math.round(h[P1].seconds / 60), aje[0].parts[0].minutes);
  assert.equal(Math.round(h[P2].seconds / 60), aje[0].parts[1].minutes);
});

async function withServer(fn) {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try { await fn(`http://127.0.0.1:${server.address().port}`); } finally { await new Promise((r) => server.close(r)); }
}

test('both saved IDs open the joined film and play both parts in order, in-app (ytId)', async () => {
  await withServer(async (base) => {
    for (const id of [KEPT, OLD]) {
      const meta = (await (await fetch(`${base}/meta/movie/${id}.json`)).json()).meta;
      assert.equal(meta.id, id, 'reply keeps the ID Nuvio asked for');
      assert.equal(meta.name, 'Alaafin Aje');
      assert.equal(meta.runtime, '185 min');
      const streams = (await (await fetch(`${base}/stream/movie/${id}.json`)).json()).streams;
      assert.deepEqual(streams.map((s) => s.ytId), [P1, P2], id);
      assert.match(streams[0].title, /Part 1 of 2/);
      assert.match(streams[1].title, /Part 2 of 2/);
      assert.ok(!streams.some((s) => /incomplete|isn't available/i.test(s.title)));
    }
  });
});

test('search lists Alaafin Aje once, as the whole film', async () => {
  await withServer(async (base) => {
    for (const q of ['Alaafin Aje', 'alaafin aje eniola ajao']) {
      const metas = (await (await fetch(`${base}/catalog/movie/snaija-search/search=${encodeURIComponent(q)}.json`)).json()).metas;
      assert.equal(metas[0].id, KEPT, q);
      assert.equal(metas.filter((m) => /alaafin aje/i.test(m.name)).length, 1, q);
      assert.ok(!metas.some((m) => m.id === OLD));
    }
  });
});
