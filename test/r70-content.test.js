'use strict';

// R70: Tubi UK sweep (films and series with episodes) and Plex full-catalogue additions.
require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const tubi = require('../src/providers/tubi');
const { loadData } = require('../src/data');

const data = loadData(path.join(__dirname, '..', 'data'));
const extra = require('../data/tubi-extra.json');
const page = (id, seconds) => new Response(`<script>window.__data={"video":{"byId":{"${id}":{"id":"${id}","video_resources":[{"type":"hlsv6","resolution":"VIDEO_RESOLUTION_720P","manifest":{"url":"https://nc-aka.tubi.video/x/${id}.m3u8?token=e30.eyJleHAiOjE3OTgzMjYwMDB9.s","duration":${seconds}}}]}}}}</script>`);
const ctx = (fetchImpl, steps = []) => ({ env: { TUBI_AUTHORISED: 'ref', TUBI_DIRECT: '1' }, log: (s) => steps.push(s), match: () => {}, client: { getText: async (u) => (await fetchImpl(u)).text() } });

test('Tubi series: each episode resolves from its own public episode page', async () => {
  const halita = data.byId.get('snaija-tubi-0300008372');
  assert.equal(halita.type, 'series');
  assert.equal(halita.videos.length, 147);
  const ep = extra.episodes['0300008372'].find((v) => v.season === 1 && v.episode === 1);
  const urls = [];
  const [r] = await tubi.resolve({ id: 'snaija-tubi-0300008372', type: 'series', season: 1, episode: 1, name: 'Halita', minutes: ep.minutes }, ctx(async (u) => { urls.push(u); return page(ep.tubiId, ep.minutes * 60); }));
  assert.equal(urls[0], `https://tubitv.com/tv-shows/${ep.tubiId}`);
  assert.equal(r.episode, 1);
  assert.equal(r.identity, 'id');
  const none = await tubi.resolve({ id: 'snaija-tubi-0300008372', type: 'series', season: 9, episode: 1, name: 'Halita' }, ctx(async () => page('1', 60)));
  assert.deepEqual(none, []);
});

test('Tubi series: an episode of the wrong length is left out', async () => {
  const ep = extra.episodes['0300008372'][0];
  const out = await tubi.resolve({ id: 'snaija-tubi-0300008372', type: 'series', season: ep.season, episode: ep.episode, name: 'Halita', minutes: ep.minutes }, ctx(async () => page(ep.tubiId, (ep.minutes + 20) * 60)));
  assert.deepEqual(out, []);
});

test('R70 catalogue: Tubi sweep titles, joins only by IMDb id, no duplicate Plex title', () => {
  const films = extra.titles.filter((t) => t.type === 'movie');
  assert.ok(films.length >= 130);
  for (const t of extra.titles) assert.match(t.country, /Nigeria/);
  for (const t of films.filter((x) => x.identity)) assert.match(t.identity.evidence[0], /same IMDb ID tt\d+/);
  assert.ok(data.byId.get('snaija-tubi-300000732').videos.length === 260, 'Jemeji with all 260 episodes');
  assert.equal(data.titles.filter((t) => /^across the rising sun$/i.test(t.name)).length, 1);
  assert.ok(data.byId.get('snaija-plex-funke-2018'));
  // Existing IDs untouched
  for (const id of ['tt37539115', 'snaija-plex-obidike-2022', 'snaija-tubi-100048301']) assert.ok(data.byId.get(id) || data.alias.get(id), id);
});

test('Tubi episode pages carry every episode: the record is read by its own id, not by position', () => {
  const mk = (id, sec) => `"${id}":{"author":undefined,"video_resources":[{"type":"hlsv6","manifest":{"url":"https://nc-aka.tubi.video/${id}.m3u8","duration":${sec}}}],"id":"${id}"}`;
  const html = `<script>window.__data={"video":{"byId":{${mk('200039459', 1538)},${mk('200039807', 3238)},${mk('200039441', 1689)}}}};</script>`;
  assert.equal(tubi.recordFromPage(html, '200039807').duration, 3238);
  assert.equal(tubi.recordFromPage(html, '200039441').duration, 1689);
  assert.equal(tubi.recordFromPage(html, '999'), null);
  assert.equal(tubi.recordFromPage('<html>no state</html>', '200039807'), null);
});

test('private installs list playable Tubi and Plex titles even with "other free sources" off; public installs unchanged', () => {
  const { isAvailable } = require('../src/catalog');
  const now = Date.now();
  const priv = { private: true, apps: false };
  const pub = { private: false, apps: false };
  for (const id of ['snaija-tubi-300000732', 'snaija-tubi-0300008372', 'snaija-plex-funke-2018', 'snaija-tubi-100025543']) {
    const t = data.byId.get(id);
    assert.ok(isAvailable(t, data, now, priv), `${id} listed on private installs`);
    assert.ok(!isAvailable(t, data, now, pub), `${id} not listed on public installs (no public stream)`);
  }
  // A Tubi title without a checked stream stays hidden
  const fading = data.byId.get('snaija-tubi-100022908');
  if (fading) assert.ok(!isAvailable(fading, data, now, priv));
});

test('catalogue rows: private and public installs never share a cached row (same data, either order)', () => {
  const { queryCatalog, PAGE_SIZE } = require('../src/catalog');
  const fresh = loadData(path.join(__dirname, '..', 'data'));
  const cfg = (p) => ({ langs: ['en', 'yo', 'ig', 'ha', 'other'], rows: ['series'], yt: 'nuvio', apps: false, private: p });
  const ids = (p) => { const out = []; for (let s = 0; ; s += PAGE_SIZE) { const r = queryCatalog('series', 'snaija-series', { skip: s }, fresh, 1, cfg(p)); out.push(...r.map((m) => m.id)); if (r.length < PAGE_SIZE) break; } return out; };
  const pub1 = ids(false);
  const priv = ids(true);
  const pub2 = ids(false);
  assert.ok(priv.includes('snaija-tubi-300000732'), 'Jemeji in the private series row');
  assert.ok(!pub1.includes('snaija-tubi-300000732') && !pub2.includes('snaija-tubi-300000732'), 'not in the public row');
  assert.deepEqual(pub1, pub2);
  assert.ok(priv.length > pub1.length);
});
