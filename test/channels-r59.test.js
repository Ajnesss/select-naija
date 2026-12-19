'use strict';

// Round 59: two producer channels approved on independent evidence (Blessing Obasi TV, Chika Ike TV), built with the
// normal importer from the stored upload lists. Pins: approval data, the two uploads that refuse playback outside
// YouTube stay out, every new entry is new (no existing ID touched) and plays in-app.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createServer } = require('../src/server');

const DATA = path.join(__dirname, '..', 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const CH = { 'Blessing Obasi TV': 'UCIT1gRMia48fegizq1baniw', 'Chika Ike TV': 'UCW6esd6iIQBxBKxIC6Gw8ag' };

test('both channels are approved with owner, handle, channel ID and evidence', () => {
  const channels = read('channels.json').channels;
  for (const [name, id] of Object.entries(CH)) {
    const c = channels.find((x) => x.name === name);
    assert.ok(c && c.approved && c.platform === 'youtube', name);
    assert.equal(c.channelId, id);
    assert.ok(c.handle && c.owner && c.why, name);
  }
});

test('entries: baseline 25 Blessing Obasi TV + 20 Chika Ike TV films present, complete, unique IDs, embedding-refused uploads excluded', () => {
  const yt = read('youtube.json').titles;
  const mine = yt.filter((t) => Object.values(CH).includes(t.channel));
  // Baseline: every film these channels list on production main 445aa19 must still be there, by ID.
  // The nightly refresh may add the channels' new uploads (Chika Ike TV's Hearts for Hire, 19 Dec 2026);
  // extra titles are allowed but must pass the same completeness checks below.
  const BASELINE = {
    'Blessing Obasi TV': [
      'snaija-yt-baddie-in-training-2026',
      'snaija-yt-bitter-sweet-2026',
      'snaija-yt-chasing-zaya-2025',
      'snaija-yt-choosing-you-2026-2',
      'snaija-yt-echoes-of-us-2024',
      'snaija-yt-finding-me-2024',
      'snaija-yt-husband-man-2023',
      'snaija-yt-irresistible-you-2025',
      'snaija-yt-keep-loving-2026',
      'snaija-yt-keeping-the-enemy-2023',
      'snaija-yt-lost-connection-2026',
      'snaija-yt-love-and-other-problems-2026',
      'snaija-yt-love-beyond-words-2026',
      'snaija-yt-love-s-signature-2026',
      'snaija-yt-our-perfect-match-2026',
      'snaija-yt-rise-again-2026',
      'snaija-yt-shattered-grace-2025',
      'snaija-yt-silver-cord-2024',
      'snaija-yt-sister-agatha-2026',
      'snaija-yt-the-ex-in-extra-2025',
      'snaija-yt-the-recipient-2022',
      'snaija-yt-the-tenant-2024',
      'snaija-yt-unguarded-2024',
      'snaija-yt-walls-between-us-2025',
      'snaija-yt-work-it-out-2024',
    ],
    'Chika Ike TV': [
      'snaija-yt-a-safe-heart-2026',
      'snaija-yt-boss-man-2025',
      'snaija-yt-closure-2025',
      'snaija-yt-crossed-paths-2024',
      'snaija-yt-dreaming-of-you-2026-2',
      'snaija-yt-healing-roxanne-2024',
      'snaija-yt-in-his-heart-2025',
      'snaija-yt-lifetime-of-lies-2026',
      'snaija-yt-love-recipe-2026',
      'snaija-yt-more-than-love-2024',
      'snaija-yt-my-father-s-wife-2026',
      'snaija-yt-paint-my-love-2025',
      'snaija-yt-the-lens-of-love-2024',
      'snaija-yt-the-only-way-2024',
      'snaija-yt-the-wrong-bride-2026',
      'snaija-yt-the-young-daddy-2024',
      'snaija-yt-too-much-trouble-2026',
      'snaija-yt-trouble-for-rent-2026',
      'snaija-yt-who-comes-first-2026',
      'snaija-yt-who-he-loves-2024',
    ],
  };
  for (const [name, list] of Object.entries(BASELINE)) {
    const have = new Set(mine.filter((t) => t.channel === CH[name]).map((t) => t.id));
    for (const id of list) assert.ok(have.has(id), `${name}: ${id}`);
    assert.ok(have.size >= list.length, name);
  }
  assert.ok(mine.every((t) => t.type === 'movie' && !t.partsMissing && t.parts.every((p) => p.minutes >= 60)));
  const vids = mine.flatMap((t) => t.parts.map((p) => p.videoId));
  assert.ok(!vids.includes('4aKTeICUPQs') && !vids.includes('2a-8vXPFN4A'));
  assert.equal(new Set(yt.map((t) => t.id)).size, yt.length);
  const names = mine.map((t) => t.name);
  assert.ok(names.includes('Keep Loving') && names.includes('Who Comes First ?') && names.includes('Chasing Zaya') && names.includes('Irresistible You'));
  // Registered as new IDs for their own uploads only.
  const reg = read('id-registry.json'); const ids = reg.ids || reg;
  for (const t of mine) assert.deepEqual(ids[t.id].u, t.parts.map((p) => p.videoId), t.id);
});

test('every new entry resolves to its in-app YouTube stream(s)', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const mine = read('youtube.json').titles.filter((t) => Object.values(CH).includes(t.channel));
    for (const t of mine) {
      const streams = (await (await fetch(`${base}/stream/movie/${t.id}.json`)).json()).streams;
      assert.deepEqual(streams.filter((s) => s.ytId).map((s) => s.ytId), t.parts.map((p) => p.videoId), t.id);
    }
    const metas = (await (await fetch(`${base}/catalog/movie/snaija-search/search=${encodeURIComponent('Who Comes First')}.json`)).json()).metas;
    assert.equal(metas[0].id, 'snaija-yt-who-comes-first-2026');
  } finally { await new Promise((r) => server.close(r)); }
});
