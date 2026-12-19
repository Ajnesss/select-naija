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

test('entries: 25 Blessing Obasi TV + 20 Chika Ike TV films, complete, unique IDs, embedding-refused uploads excluded', () => {
  const yt = read('youtube.json').titles;
  const mine = yt.filter((t) => Object.values(CH).includes(t.channel));
  assert.ok(mine.filter((t) => t.channel === CH['Blessing Obasi TV']).length >= 25);
  // At least the 20 verified in round 59; the nightly refresh adds the channel's new uploads (Hearts for Hire, 19 Dec 2026).
  assert.ok(mine.filter((t) => t.channel === CH['Chika Ike TV']).length >= 20);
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
