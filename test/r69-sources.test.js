'use strict';

// R69 sources: Tubi UK, owner-authorised Dailymotion (with the HLS pass-through) and Plex's checked films.
// No service is contacted: every response is a stub shaped like the real ones recorded on 20 Dec 2026.

require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const tubi = require('../src/providers/tubi');
const dm = require('../src/providers/dailymotion');
const plex = require('../src/providers/plex');
const { createHlsProxy } = require('../src/engine/hlsproxy');
const { createEngine } = require('../src/engine');
const defaults = require('../config/providers');
const { loadData } = require('../src/data');

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const ctxFor = (env, fetchImpl, steps = []) => ({
  env, log: (s) => steps.push(s), match: () => {},
  client: {
    getJson: async (url, opts) => { const r = await fetchImpl(url, opts); if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; } return r.json(); },
    getText: async (url, opts) => { const r = await fetchImpl(url, opts); if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; } return r.text(); },
  },
});
const jwt = (exp) => `e30.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.sig`;

// ---------- Tubi ----------
const GWOZA = { id: 'snaija-tubi-100047943', type: 'movie', name: 'Gwoza', year: 2025, minutes: 114 };
// Shaped like the public title page: the title's record (id, then video_resources) inside the page's data, plus a
// related title with its own id and streams that must not be picked.
const tubiRecord = (resources) => new Response(`<html><script>window.__data={"video":{"byId":{"100047943":{"id":"100047943","title":"Gwoza","duration":6869,"video_resources":${JSON.stringify(resources).replace(/\//g, '\\u002F')}},"555":{"id":"555","video_resources":[{"type":"hlsv6","manifest":{"url":"https://nc-cf.tubi.video/other.m3u8","duration":60}}]}}}}</script></html>`, { headers: { 'content-type': 'text/html' } });
const CLEAR = { type: 'hlsv6', resolution: 'VIDEO_RESOLUTION_720P', manifest: { url: `https://nc-aka.tubi.video/x/ch4heto5lp.m3u8?token=${jwt(1798326000)}`, duration: 6869 } };
const DRM = { type: 'hlsv6_widevine_nonclearlead', license_server: { url: 'https://lic.example' }, resolution: 'VIDEO_RESOLUTION_1080P', manifest: { url: 'https://nc-aka.tubi.video/drm.m3u8', duration: 6869 } };

test('Tubi: off without TUBI_AUTHORISED in the shipped config', () => {
  assert.deepEqual(defaults.providers.tubi.auth, { permission: 'TUBI_AUTHORISED' });
  assert.equal(defaults.providers.tubi.relay, true);
});

test('Tubi: a catalogue Tubi film resolves through the London check point to its DRM-free stream, by id', async () => {
  const seen = [];
  const f = async (url, opts) => { seen.push({ url: String(url), token: opts?.headers?.['x-select-naija-token'] }); return tubiRecord([DRM, CLEAR]); };
  const [r, ...rest] = await tubi.resolve(GWOZA, ctxFor({ TUBI_AUTHORISED: 'ref', UK_EDGE_URL: 'https://edge.example', UK_EDGE_TOKEN: 'secret' }, f));
  assert.equal(rest.length, 0);
  assert.equal(seen[0].url, 'https://edge.example/api/fetch?url=https%3A%2F%2Ftubitv.com%2Fmovies%2F100047943');
  assert.equal(seen[0].token, 'secret');
  assert.equal(r.url, CLEAR.manifest.url);
  assert.equal(r.identity, 'id');
  assert.equal(r.quality, 720);
  assert.equal(r.expiresAt, new Date(1798326000 * 1000).toISOString());
});

test('Tubi: DRM-only, wrong length, unknown title or no UK route → nothing', async () => {
  const env = { TUBI_AUTHORISED: 'ref', TUBI_DIRECT: '1' };
  assert.deepEqual(await tubi.resolve(GWOZA, ctxFor(env, async () => (tubiRecord([DRM])))), []);
  assert.deepEqual(await tubi.resolve({ ...GWOZA, minutes: 60 }, ctxFor(env, async () => (tubiRecord([CLEAR])))), []);
  assert.deepEqual(await tubi.resolve({ ...GWOZA, id: 'tt0000001' }, ctxFor(env, async () => (tubiRecord([CLEAR])))), []);
  const steps = [];
  assert.deepEqual(await tubi.resolve(GWOZA, ctxFor({ TUBI_AUTHORISED: 'ref' }, async () => (tubiRecord([CLEAR])), steps)), []);
  assert.ok(steps.some((s) => /UK_EDGE_URL/.test(s)));
});

// ---------- Dailymotion ----------
const POWER = { id: 'snaija-dm-power-parade-2018', type: 'movie', name: 'Power Parade', year: 2018 };
const dmRecord = (id, extra = {}) => ({ id, owner: { username: 'realnollywoodmovies' }, duration: 3422, protected_delivery: false, qualities: { auto: [{ type: 'application/x-mpegURL', url: `https://cdndirector.dailymotion.com/cdn/manifest/video/${id}.m3u8?sec=abc` }] }, ...extra });

test('Dailymotion: only channels in DM_AUTHORISED; a film is offered whole, every part in order', async () => {
  const f = async (url) => json(dmRecord(String(url).split('/').pop()));
  assert.deepEqual(await dm.resolve(POWER, ctxFor({ DM_AUTHORISED: 'yorubaplay' }, f)), []);
  const out = await dm.resolve(POWER, ctxFor({ DM_AUTHORISED: 'realnollywoodmovies,yorubaplay' }, f));
  assert.deepEqual(out.map((r) => [r.part, r.partCount, r.relayKey]), [[1, 3, 'dm:x6upsb9'], [2, 3, 'dm:x6uprhj'], [3, 3, 'dm:x6upwq7']]);
  assert.ok(out.every((r) => r.identity === 'id' && /Extra Nolly TV/.test(r.note)));
});

test('Dailymotion: a part re-owned, protected or gone drops the whole film', async () => {
  for (const bad of [{ owner: { username: 'someoneelse' } }, { protected_delivery: true }, { qualities: {} }]) {
    const f = async (url) => { const id = String(url).split('/').pop(); return json(id === 'x6uprhj' ? dmRecord(id, bad) : dmRecord(id)); };
    assert.deepEqual(await dm.resolve(POWER, ctxFor({ DM_AUTHORISED: 'realnollywoodmovies' }, f)), []);
  }
});

test('Dailymotion: the owner API key route takes over when the owner supplies a key', async () => {
  const steps = [];
  const out = await dm.resolve(POWER, ctxFor({ DM_AUTHORISED: 'realnollywoodmovies', DM_REALNOLLYWOODMOVIES_CLIENT_ID: 'a', DM_REALNOLLYWOODMOVIES_CLIENT_SECRET: 'b' }, async () => json(dmRecord('x')), steps));
  assert.deepEqual(out, []);
  assert.ok(steps.some((s) => /owner's API key/.test(s)));
});

test('engine: proxied providers reach Nuvio only through the pass-through, never as bare addresses', async () => {
  const config = { engine: { ...defaults.engine, providerTimeoutMs: 3000, totalTimeoutMs: 4000 }, providers: { dailymotion: { ...defaults.providers.dailymotion, enabled: true, validate: false } } };
  const f = async (url) => json(dmRecord(String(url).split('/').pop()));
  const engine = createEngine({ config, env: { DM_AUTHORISED: 'realnollywoodmovies' }, fetchImpl: f, providers: [dm] });
  const without = await engine.run({ ...POWER, private: true, requestId: POWER.id }, {});
  assert.equal(without.streams.length, 0, 'no pass-through, no stream');
  const withProxy = await engine.run({ ...POWER, private: true, requestId: POWER.id }, { proxyLink: (u) => `https://me.example/p/${encodeURIComponent(u)}` });
  assert.equal(withProxy.streams.length, 3);
  assert.ok(withProxy.streams.every((s) => s.url.startsWith('https://me.example/p/') && !s.headers));
  const relayed = await engine.run({ ...POWER, private: true, requestId: POWER.id }, { proxyLink: () => 'https://me.example/p/x', relayLink: (j) => `https://me.example/r/${j.k}/index.m3u8` });
  assert.ok(relayed.streams.every((s) => s.url.startsWith('https://me.example/r/')), 'relayed links are wrapped when the relay answers');
});

// ---------- HLS pass-through ----------
test('pass-through: signed links, allow-listed hosts, playlists rewritten, pieces piped with Range', async () => {
  const SECRET = 'x'.repeat(32);
  const upstream = new Map([
    ['https://cdndirector.dailymotion.com/m.m3u8', { type: 'application/vnd.apple.mpegurl', body: '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=836280\nhttps://vod3.cf.dmcdn.net/sec2(abc)/v.m3u8\n#EXT-X-MEDIA:TYPE=AUDIO,URI="a.m3u8"\n' }],
    ['https://vod3.cf.dmcdn.net/sec2(abc)/v.m3u8', { type: 'application/vnd.apple.mpegurl', body: '#EXTM3U\n#EXTINF:3,\nseg1.ts\n#EXTINF:3,\nhttps://evil.example/seg2.ts\n' }],
    ['https://vod3.cf.dmcdn.net/sec2(abc)/seg1.ts', { type: 'video/mp2t', body: 'G'.repeat(100) }],
  ]);
  const ranges = [];
  const fetchImpl = async (url, opts) => { ranges.push(opts.headers.range || null); const u = upstream.get(String(url)); return u ? new Response(u.body, { status: opts.headers.range ? 206 : 200, headers: { 'content-type': u.type } }) : new Response('no', { status: 404 }); };
  const proxy = createHlsProxy({ secret: SECRET, hosts: ['.dailymotion.com', '.dmcdn.net'], fetchImpl });
  assert.equal(createHlsProxy({ secret: 'short' }), null);
  const server = http.createServer((req, res) => proxy.handle(req, res, new URL(req.url, 'http://x').pathname, base));
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const master = await (await fetch(proxy.link(base, 'https://cdndirector.dailymotion.com/m.m3u8'))).text();
    const lines = master.split('\n');
    assert.ok(lines[2].startsWith(`${base}/p/`), 'variant goes through /p/');
    assert.match(lines[3], new RegExp(`URI="${base}/p/`), 'audio URI rewritten');
    const variantLink = lines[2];
    const variant = await (await fetch(variantLink)).text();
    const vl = variant.split('\n');
    assert.ok(vl[2].startsWith(`${base}/p/`), 'relative piece made absolute and passed through');
    assert.equal(vl[4], 'https://evil.example/seg2.ts', 'hosts off the list are not proxied');
    const piece = await fetch(vl[2], { headers: { range: 'bytes=0-9' } });
    assert.equal(piece.status, 206);
    assert.equal((await piece.text()).length, 100);
    assert.equal(ranges.at(-1), 'bytes=0-9');
    // tampering, other hosts, and lapsed links are refused
    const forged = variantLink.replace(/\/p\/[\w-]+\//, '/p/AAAAAAAAAAAAAAAAAAAAAA/');
    assert.equal((await fetch(forged)).status, 403);
    assert.equal((await fetch(proxy.link(base, 'https://evil.example/x.m3u8'))).status, 403);
    const old = createHlsProxy({ secret: SECRET, hosts: ['.dmcdn.net'], fetchImpl, now: () => Date.now() - 13 * 3600 * 1000 });
    assert.equal((await fetch(old.link(base, 'https://vod3.cf.dmcdn.net/sec2(abc)/seg1.ts'))).status, 410);
  } finally {
    server.close();
  }
});

// ---------- Plex checked films, catalogue ----------
test('Plex: a film checked in data/plex.json is fetched by its Plex key, without a title search', async () => {
  const urls = [];
  const media = [{ protocol: 'hls', drm: false, height: 714, Part: [{ key: '/library/parts/645c0b8f5db8ada4c8448c02-hls.m3u8', Stream: [{ streamType: 2, languageCode: 'en' }] }] }];
  const f = async (url) => { urls.push(String(url)); return String(url).includes('/library/metadata/63600c4e2867c991d294ad03') ? json({ MediaContainer: { Metadata: [{ title: 'Obidike', Guid: [{ id: 'imdb://tt23134206' }], Media: media }] } }) : json({}, 404); };
  const [r] = await plex.resolve({ type: 'movie', id: 'snaija-plex-obidike-2022', imdb: 'tt23134206', name: 'Obidike', year: 2022, aliases: [] }, ctxFor({ PLEX_TOKEN: 't', PLEX_AUTHORISED: 'ref' }, f));
  assert.ok(!urls.some((u) => u.includes('/library/search')));
  assert.equal(r.identity, 'id');
  assert.equal(r.url, 'https://vod.provider.plex.tv/library/parts/645c0b8f5db8ada4c8448c02-hls.m3u8');
});

test('catalogue: Obidike added from Plex; Tubi and Plex films answer Xperience IMDb requests; nothing else moves', () => {
  const data = loadData(require('path').join(__dirname, '..', 'data'));
  const ob = data.byId.get('snaija-plex-obidike-2022');
  assert.equal(ob.name, 'Obidike');
  assert.equal(data.alias.get('tt23134206'), 'snaija-plex-obidike-2022');
  assert.equal(data.alias.get('tt39160430'), 'snaija-tubi-100048301', 'The Man I Married (Tubi) answers its IMDb id');
  assert.ok(data.byId.get('tt37539115'), 'Gwoza stays the catalogue title Tubi was joined to');
  assert.ok(data.byId.get('tt22746502'), 'Oath Keepers stays the existing catalogue title');
  assert.equal(require('../data/plex.json').titles.length, 21);
});
