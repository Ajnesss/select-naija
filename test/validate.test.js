'use strict';

require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const { validateStream, expiryOf, parsePlaylist } = require('../src/engine/validate');
const { createEngine } = require('../src/engine');

const ts = Buffer.alloc(188, 0); ts[0] = 0x47;
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from('ftypisom'), Buffer.alloc(20)]);
const html = Buffer.from('<!doctype html><html>');
const jwt = (exp) => `x.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.y`;

function server(routes) {
  return async (url, opts = {}) => {
    const r = routes[url.replace(/\?.*$/, '')];
    if (!r) return new Response('nope', { status: 404 });
    const body = typeof r.body === 'function' ? r.body(opts) : r.body;
    const res = new Response(body, { status: r.status || 200, headers: r.headers || {} });
    Object.defineProperty(res, 'url', { value: url });
    return res;
  };
}
const MASTER = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1280x720\nv720.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=640x360\nv360.m3u8\n';
const MEDIA = (n = 3) => `#EXTM3U\n#EXT-X-TARGETDURATION:6\n${Array.from({ length: n }, (_, i) => `#EXTINF:6.0,\ns${i}.ts`).join('\n')}\n#EXT-X-ENDLIST\n`;

test('HLS: master → variant → segments checked; heights, duration and format reported', async () => {
  const f = server({
    'https://c/m.m3u8': { body: MASTER, headers: { 'content-type': 'application/vnd.apple.mpegurl' } },
    'https://c/v720.m3u8': { body: MEDIA(20) },
    'https://c/s0.ts': { body: ts, status: 206 },
    'https://c/s10.ts': { body: ts, status: 206 },
  });
  const v = await validateStream('https://c/m.m3u8', { fetchImpl: f });
  assert.equal(v.ok, true, v.reason);
  assert.deepEqual(v.heights, [720, 360]);
  assert.equal(v.durationMinutes, 2);
  assert.equal(v.segmentFormat, 'mpegts');
});

test('HLS: a missing middle segment, DRM, or an HTML page are failures even with HTTP 200 on the playlist', async () => {
  const base = { 'https://c/m.m3u8': { body: MASTER }, 'https://c/v720.m3u8': { body: MEDIA(20) }, 'https://c/s0.ts': { body: ts } };
  assert.match((await validateStream('https://c/m.m3u8', { fetchImpl: server(base) })).reason, /segment HTTP 404/);
  const drm = server({ 'https://c/m.m3u8': { body: '#EXTM3U\n#EXT-X-SESSION-KEY:METHOD=SAMPLE-AES,URI="skd://x",KEYFORMAT="com.apple.streamingkeydelivery"\n#EXT-X-STREAM-INF:BANDWIDTH=1\nv.m3u8\n' } });
  assert.match((await validateStream('https://c/m.m3u8', { fetchImpl: drm })).reason, /DRM/);
  const notTs = server({ ...base, 'https://c/s10.ts': { body: html }, 'https://c/s0.ts': { body: html } });
  assert.match((await validateStream('https://c/m.m3u8', { fetchImpl: notTs })).reason, /not video data/);
  const page = server({ 'https://c/m.m3u8': { body: '<html>login</html>' } });
  assert.match((await validateStream('https://c/m.m3u8', { fetchImpl: page })).reason, /no #EXTM3U/);
});

test('Files: MP4 bytes accepted, an HTML error page served as .mp4 rejected', async () => {
  assert.equal((await validateStream('https://c/f.mp4', { fetchImpl: server({ 'https://c/f.mp4': { body: mp4, status: 206 } }) })).segmentFormat, 'mp4');
  assert.match((await validateStream('https://c/f.mp4', { fetchImpl: server({ 'https://c/f.mp4': { body: html } }) })).reason, /does not start like/);
});

test('Expiry: read from JWT tokens and Expires=; expired links fail without a request', async () => {
  const now = Date.UTC(2026, 10, 29, 12);
  assert.equal(expiryOf(`https://c/m.m3u8?playbackToken=${jwt(now / 1000 + 3600)}`), new Date(now + 3600e3).toISOString());
  assert.equal(expiryOf('https://c/f.mp4?Expires=1800000000&Signature=z'), new Date(1800000000e3).toISOString());
  let called = false;
  const v = await validateStream(`https://c/m.m3u8?playbackToken=${jwt(now / 1000 - 10)}`, { now, fetchImpl: async () => { called = true; } });
  assert.equal(v.reason, 'link already expired');
  assert.equal(called, false);
});

test('parsePlaylist resolves relative URIs and finds keys', () => {
  const p = parsePlaylist('#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="k.key"\n#EXTINF:4,\nseg/a.ts\n#EXT-X-ENDLIST', 'https://c/x/m.m3u8');
  assert.deepEqual(p.segments, ['https://c/x/seg/a.ts']);
  assert.equal(p.keys[0].method, 'AES-128');
});

test('engine: validating providers drop dead links (next upload moves up) and never cache past a link\'s expiry', async () => {
  const t0 = Date.UTC(2026, 10, 29, 12);
  let t = t0;
  let calls = 0;
  const good = `https://c/m.m3u8?playbackToken=${jwt(t0 / 1000 + 3600)}`;
  const fetchImpl = server({ 'https://c/m.m3u8': { body: MASTER }, 'https://c/v720.m3u8': { body: MEDIA(4) }, 'https://c/s0.ts': { body: ts }, 'https://c/s2.ts': { body: ts } });
  const provider = { key: 'p', types: ['movie'], resolve: async () => { calls += 1; return [{ title: 'F', url: 'https://c/dead.m3u8' }, { title: 'F', url: good }]; } };
  const config = { engine: { providerTimeoutMs: 5000, totalTimeoutMs: 6000, failureThreshold: 3, pauseMinutes: 10, negativeCacheMinutes: 30 }, providers: { p: { name: 'P', enabled: true, validate: true, cacheHours: 6 } } };
  const engine = createEngine({ config, env: {}, providers: [provider], fetchImpl, now: () => t });
  const r1 = await engine.run({ type: 'movie', name: 'F' });
  assert.deepEqual(r1.streams.map((s) => s.url), [good]);
  assert.equal(r1.reports[0].dropped, 1);
  t = t0 + 30 * 60000; await engine.run({ type: 'movie', name: 'F' });
  assert.equal(calls, 1); // cached: 30 min in, link valid for another 30
  t = t0 + 41 * 60000; await engine.run({ type: 'movie', name: 'F' });
  assert.equal(calls, 2); // within 20 min of expiry: fetched fresh
});
