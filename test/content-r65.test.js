'use strict';

// Round 65 (15 Dec 2026): six new producer channels, each with independent publishing evidence (channels.json "why").

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createServer } = require('../src/server');

const DATA = path.join(__dirname, '..', 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const titles = read('youtube.json').titles;
const byChannel = (c) => titles.filter((t) => t.channel === c);

const CHANNELS = {
  'UCqePXuC7OuaB4dueOgn3QHg': 14, // IK Ogbonna TV
  'UCm0KZvpCmZC7Jcc9OofIdRQ': 43, // Kanayo O Kanayo TV
  'UC_F5rFRNn_VvCz0kEJLjUgg': 12, // Only Good Films TV
  'UCKnp918QQ3gQIsmDXEZ0gdA': 14, // Love Story Media
  'UCBZYak7vSw-YXMKlKDzWrHg': 11, // Amzadol Production TV (Dayo Amusa)
  'UCh2akGXil3MezYYgFs5vfAQ': 5, // Peju Johnson TV
};

test('round 65 channels list exactly their verified full films', () => {
  for (const [c, n] of Object.entries(CHANNELS)) {
    const list = byChannel(c);
    assert.equal(list.length, n, c);
    for (const t of list) {
      assert.equal(t.type, 'movie', t.id);
      assert.ok(!t.partsMissing && !t.incomplete, t.id);
      assert.ok(t.parts.reduce((m, p) => m + p.minutes, 0) >= 60, t.id);
    }
  }
  const ids = new Set(titles.map((t) => t.id));
  for (const id of ['snaija-yt-my-brother-s-shoes-2026', 'snaija-yt-excess-luggage-2017', 'snaija-yt-bitter-union-2026', 'snaija-yt-old-wounds-2026',
    'snaija-yt-we-are-all-guilty-2026', 'snaija-yt-when-silence-sings-2026', 'snaija-yt-that-which-binds-us-2026', 'snaija-yt-indu-2022',
    'snaija-yt-aroba-2025', 'snaija-yt-the-wrongs-2026']) assert.ok(ids.has(id), id);
  assert.deepEqual(titles.find((t) => t.id === 'snaija-yt-aroba-2025').parts.map((p) => p.videoId), ['D_17e9gIhrY', 'wYxK5aJVI-o']);
  assert.deepEqual(titles.find((t) => t.id === 'snaija-yt-love-at-sunrise-2025').languages, ['en']);
});

test('held uploads stay out: duplicates, unembeddable, non-film', () => {
  const used = new Set(titles.flatMap((t) => (t.parts || t.episodes || []).map((x) => x.videoId)));
  for (const v of ['zHDNbFPdHmg', // Ekwueme: same film as KOK TV's two-part Ekwueme
    'bUe156enOxU', // Split: the 2019 film is already listed from Tubi
    'dXSk_6V3chk', // Right Thing: refuses embedding
    'BkBvflSvdZo', 'uBlaJRLY_Iw', 'uBlLDokbNSw', 'R5e0vKa9Wi0', 'VVraNUxoOf8', // Kanayo channel non-films / films without him
    'qZhSaOs-Gm4', 'C4HIG2x8vI8', 'GttzhCTMgYM', 'byBY7UumRYw', 'XEGpCnzOd70']) assert.ok(!used.has(v), v);
  assert.equal(titles.filter((t) => t.name === 'Ekwueme' && t.year === 2026).length, 1);
});

test('new films play in Nuvio (YouTube in-app) and are found by name', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await (await fetch(base + p)).json());
  try {
    for (const [id, vids, q] of [
      ['snaija-yt-my-brother-s-shoes-2026', ['mH-PmtSIvMM'], "My Brother's Shoes"],
      ['snaija-yt-bitter-union-2026', ['JGyZkAPYxqU'], 'Bitter Union'],
      ['snaija-yt-for-better-or-worse-2026', ['yDgTnjHNPlI'], 'For Better or Worse'],
      ['snaija-yt-zero-balance-2026', ['7r6qiuOC4zY'], 'Zero Balance'],
      ['snaija-yt-aroba-2025', ['D_17e9gIhrY', 'wYxK5aJVI-o'], 'Aroba'],
      ['snaija-yt-arinola-2026', ['8xBO1ek50Ks'], 'Arinola'],
    ]) {
      assert.deepEqual((await get(`/stream/movie/${id}.json`)).streams.map((s) => s.ytId).filter(Boolean), vids, id);
      assert.ok((await get(`/catalog/movie/snaija-search/search=${encodeURIComponent(q)}.json`)).metas.some((m) => m.id === id), q);
    }
  } finally { await new Promise((r) => server.close(r)); }
});
