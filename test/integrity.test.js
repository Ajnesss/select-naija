'use strict';

// 0.22.2: legacy data integrity. Woman King (an ID handed to a second film) and In Her Shoes (a same-film group that
// followed an entry ID onto a different upload). Synthetic fixtures for the rules, then the real data.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { uniqueIds } = require('../scripts/discover-youtube');
const { loadData } = require('../src/data');

test('duplicate IDs get the next free suffix, never one another entry already holds', () => {
  // Nigerian Movies Plus keeps "woman-king-2026-2" from the previous build; Okiki Tv+'s "Woman King" was added later.
  const t = uniqueIds([{ id: 'woman-king-2026' }, { id: 'woman-king-2026-2' }, { id: 'woman-king-2026' }]);
  assert.deepEqual(t.map((x) => x.id), ['woman-king-2026', 'woman-king-2026-2', 'woman-king-2026-3']);
  // Unchanged where there is no collision: the second and third copies still get -2 and -3.
  assert.deepEqual(uniqueIds([{ id: 'a' }, { id: 'a' }, { id: 'a' }]).map((x) => x.id), ['a', 'a-2', 'a-3']);
  assert.deepEqual(uniqueIds([{ id: 'a' }, { id: 'b' }]).map((x) => x.id), ['a', 'b']);
  // A later entry built as "a-2" is not displaced: the duplicate skips past it.
  assert.deepEqual(uniqueIds([{ id: 'a' }, { id: 'a' }, { id: 'a-2' }]).map((x) => x.id), ['a', 'a-3', 'a-2']);
});

const fixture = (pinnedUpload, memberUpload) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snaija-pin-'));
  const w = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o));
  w('catalogue.json', { titles: [] }); w('links.json', { links: [] }); w('channels.json', { channels: [] });
  w('providers.json', { providers: [{ id: 'youtube', name: 'YouTube', access: 'free' }] });
  const film = (id, name, ch, v, min) => ({ id, type: 'movie', name, channelName: ch, languages: ['en'], parts: [{ part: 1, videoId: v, minutes: min }] });
  w('youtube.json', { titles: [film('snaija-yt-in-her-shoes-2026-2', 'In Her Shoes', 'AFOREVO MAX TV', 'xYHT9d-NQ4U', 130), film('snaija-yt-drop-everything-2026', 'Drop Everything', 'AFOREVO STAGE', memberUpload, memberUpload === 'A92f0g4yhpk' ? 190 : 130)] });
  w('same-film.json', { groups: [{ keep: 'snaija-yt-in-her-shoes-2026-2', titles: ['snaija-yt-in-her-shoes-2026-2', 'snaija-yt-drop-everything-2026'], evidence: 'frames', pinned: { 'snaija-yt-in-her-shoes-2026-2': ['xYHT9d-NQ4U'], 'snaija-yt-drop-everything-2026': [pinnedUpload] } }] });
  return loadData(dir);
};
const streams = (d, id) => (d.linksByTitle.get(id) || []).map((l) => l.ytId).sort();

test('a same-film group merges an entry only while it still holds the upload the group was verified on', () => {
  const ok = fixture('ZVtUQc4mh-4', 'ZVtUQc4mh-4');
  assert.equal(ok.alias.get('snaija-yt-drop-everything-2026'), 'snaija-yt-in-her-shoes-2026-2');
  assert.deepEqual(streams(ok, 'snaija-yt-in-her-shoes-2026-2'), ['ZVtUQc4mh-4', 'xYHT9d-NQ4U']);
  // The entry ID now holds a different 190-minute film: it stays its own entry, In Her Shoes keeps only its own stream.
  const drifted = fixture('ZVtUQc4mh-4', 'A92f0g4yhpk');
  assert.equal(drifted.alias.get('snaija-yt-drop-everything-2026'), undefined);
  assert.deepEqual(streams(drifted, 'snaija-yt-in-her-shoes-2026-2'), ['xYHT9d-NQ4U']);
  assert.deepEqual(streams(drifted, 'snaija-yt-drop-everything-2026'), ['A92f0g4yhpk']);
});

test('real data: In Her Shoes no longer serves the 190-minute AFOREVO STAGE film, which is listed on its own', () => {
  const d = loadData(path.join(__dirname, '..', 'data'));
  const drop = 'snaija-yt-drop-everything-you-intend-to-do-and-and-watch-this-mindblowing-family-2026';
  // 5 Dec: AFOREVO STAGE deleted its 190-minute upload; In Her Shoes moved to the plain ID and the old ID redirects.
  const shoes = d.alias.get('snaija-yt-in-her-shoes-2026-2') || 'snaija-yt-in-her-shoes-2026-2';
  assert.ok(!streams(d, shoes).includes('A92f0g4yhpk'));
  assert.ok(streams(d, shoes).includes('xYHT9d-NQ4U'));
  if (d.byId.has(drop)) assert.equal(d.alias.get(drop), undefined);
});

test('real data: the three Woman King films each keep their own ID and upload', () => {
  const d = loadData(path.join(__dirname, '..', 'data'));
  const want = { 'snaija-yt-woman-king-2026': 'bhckSppkkIY', 'snaija-yt-woman-king-2026-2': 'dZcNAnIhkxo', 'snaija-yt-woman-king-2026-3': 'XXSb1Da8fQM' };
  // 0.22.5: the Okiki Woman King is also uploaded as "Oba Ologbon" (frame-identical, same cast), now a backup stream.
  for (const [id, v] of Object.entries(want)) assert.ok(streams(d, id).includes(v) && Object.values(want).filter((w) => w !== v).every((w) => !streams(d, id).includes(w)), id);
  assert.equal(d.byId.get('snaija-yt-woman-king-2026-3').channelName, 'Okiki Tv+');
});

test('real data: no duplicate entry IDs, and every same-film group is pinned for all its entries', () => {
  const root = path.join(__dirname, '..', 'data');
  for (const f of ['youtube.json', 'dailymotion.json']) {
    const ids = JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')).titles.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length, `${f} has duplicate IDs`);
  }
  const groups = JSON.parse(fs.readFileSync(path.join(root, 'same-film.json'), 'utf8')).groups;
  const unpinned = groups.filter((g) => !g.pinned || g.titles.some((id) => !(g.pinned[id] || []).length));
  assert.deepEqual(unpinned.map((g) => g.keep || g.titles[0]), [], 'run scripts/pin-same-film.js after an identity script');
});

test('Saint Ossai keeps the uploader\'s other names searchable after its six parts were grouped', () => {
  const { buildTitles } = require('../scripts/discover-dailymotion');
  const ch = { ...require('../data/channels.json').channels.find((c) => c.name === 'Nollywood RealnollyTV'), user: 'UCx' };
  const v = (id, t) => ({ id, title: t, duration: 3900, created_time: 1400000000, geoblocking: ['allow'], status: 'published' });
  const [t] = buildTitles(ch, [v('a', 'Saint Ossai 1 - Nigerian Igbo Movie Subtitled in English'), v('b', 'Oso Ossia 3 - Nigerian Igbo Movie Subtitled in English')], { idPrefix: 'snaija-yt' });
  assert.deepEqual(t.aliases, ['Oso Ossia', 'Diamond Ossai']);
  const { queryCatalog } = require('../src/catalog');
  const d = loadData(path.join(__dirname, '..', 'data'));
  for (const q of ['Oso Ossia', 'Diamond Ossai']) assert.equal(queryCatalog('movie', 'snaija-search', { search: q }, d)[0]?.id, 'snaija-yt-saint-ossai-2014', q);
});

test('legacy-restore expectations revised in 0.22.2 keep their earlier values and a reason', () => {
  const r = require('../reports/legacy-restore.json').entries.filter((e) => e.revised);
  assert.deepEqual(r.map((e) => e.id).sort(), ['snaija-yt-diamond-ossai-2014', 'snaija-yt-in-her-shoes-2026-2', 'snaija-yt-oso-ossia-2014', 'snaija-yt-saint-ossai-2014']);
  for (const e of r) assert.ok(e.revised.reason && e.revised.expectedYtBefore.length, e.id);
});
