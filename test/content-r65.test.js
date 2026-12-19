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
  'UCm0KZvpCmZC7Jcc9OofIdRQ': 33, // Kanayo O Kanayo TV (10 more are retitled copies of films already listed)
  'UC_F5rFRNn_VvCz0kEJLjUgg': 12, // Only Good Films TV
  'UCKnp918QQ3gQIsmDXEZ0gdA': 14, // Love Story Media
  'UCBZYak7vSw-YXMKlKDzWrHg': 10, // Amzadol Production TV (Dayo Amusa); Twin Pranks held
  'UCh2akGXil3MezYYgFs5vfAQ': 5, // Peju Johnson TV
  'UCLgCbCi64CFBRbhmAwuiUMg': 16, // Deza The Great TV (19 Dec)
  'UCKrjM68uzaA3llVdm1MrR-Q': 2, // Kemz Mama (19 Dec)
};

test('round 65 channels list (at least) their verified full films', () => {
  for (const [c, n] of Object.entries(CHANNELS)) {
    const list = byChannel(c);
    assert.ok(list.length >= n, c); // nightly refresh may add new uploads
    for (const t of list) {
      assert.equal(t.type, 'movie', t.id);
      assert.ok(!t.partsMissing && !t.incomplete, t.id);
      assert.ok(t.parts.reduce((m, p) => m + p.minutes, 0) >= 60, t.id);
    }
  }
  const ids = new Set(titles.map((t) => t.id));
  for (const id of ['snaija-yt-my-brother-s-shoes-2026', 'snaija-yt-excess-luggage-2017', 'snaija-yt-bitter-union-2026', 'snaija-yt-bro-code-2026',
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
    'qZhSaOs-Gm4', 'C4HIG2x8vI8', 'GttzhCTMgYM', 'byBY7UumRYw', 'XEGpCnzOd70',
    // Kanayo channel films whose frames match AFOREVO / NollyReel uploads already listed under other titles
    'ic5lTMhYG4Q', 'pHDTtKKItxw', 'Mu_9MIp-MfM', 'G4tPnzqdX5U', 'rcA928I_33A', 'TJDRrpouxVQ', 'EJ4RkKTyM2w', 'X4pgRVtE52A', 'WikBl4KR88A', 'sKhIcHXbR-o',
    'Cka23USVg4A', // Twin Pranks: frames are one still image, content unverifiable
    'K03qRk71TLU', // Deza: interview, not a film
  ]) assert.ok(!used.has(v), v);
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
      ['snaija-yt-sade-eleja-2025', ['PJ7wywXRS6c'], 'Sade Eleja'],
      ['snaija-yt-my-alien-lover-2026', ['qCp7HuQXdQA'], 'My Alien Lover'],
    ]) {
      assert.deepEqual((await get(`/stream/movie/${id}.json`)).streams.map((s) => s.ytId).filter(Boolean), vids, id);
      assert.ok((await get(`/catalog/movie/snaija-search/search=${encodeURIComponent(q)}.json`)).metas.some((m) => m.id === id), q);
    }
    const mp = 'snaija-yt-madam-president-2026';
    assert.deepEqual((await get(`/meta/series/${mp}.json`)).meta.videos.map((v) => v.episode), [1, 2, 3]);
    for (const [e, v] of [[1, 'qhXPdmdp1yI'], [2, 'FDgI9eM86aw'], [3, '8b6MRJ4pIeY']])
      assert.deepEqual((await get(`/stream/series/${mp}:1:${e}.json`)).streams.map((s) => s.ytId).filter(Boolean), [v]);
    assert.ok((await get(`/catalog/series/snaija-search/search=Madam%20President.json`)).metas.some((m) => m.id === mp));
  } finally { await new Promise((r) => server.close(r)); }
});
