'use strict';
// 0.27.0 expired-link relay (src/engine/relay.js): private-install streams of providers whose links lapse reach
// Nuvio as signed addresses on this server; each start or resume is answered with a redirect to a fresh link.

const test = require('node:test');
const assert = require('node:assert/strict');
const { createRelay, VALID_MS } = require('../src/engine/relay');
const { createEngine } = require('../src/engine');
const { createServer } = require('../src/server');
const { writeData } = require('./helpers');

const SECRET = 'abcdefghijklmnop1234';
const JOB = { p: 'expiring', t: 'movie', i: 'snaija-iyalode-2025', k: 'v1|1080' };

test('relay links: signed, tamper-proof, lapse after 7 days (the longest Nuvio reuse window), carry no credentials', () => {
  let t = 1_000_000;
  const relay = createRelay({ secret: SECRET, now: () => t });
  const link = relay.link('https://addon.example', JOB);
  assert.match(link, /^https:\/\/addon\.example\/r\/[\w-]{22}\/[\w-]+\/index\.m3u8$/);
  assert.ok(!link.includes(SECRET));
  const path = new URL(link).pathname;
  assert.deepEqual({ ...relay.read(path).job, x: undefined }, { ...JOB, x: undefined });
  // A changed character in the data or the signature is refused.
  const [, , sig, data] = path.split('/');
  const flip = (s) => (s[5] === 'A' ? `${s.slice(0, 5)}B${s.slice(6)}` : `${s.slice(0, 5)}A${s.slice(6)}`);
  assert.equal(relay.read(`/r/${flip(sig)}/${data}/index.m3u8`).error, 'bad link');
  assert.equal(relay.read(`/r/${sig}/${flip(data)}/index.m3u8`).error, 'bad link');
  assert.equal(relay.read('/r/x/y').error, 'bad link');
  // Another server (another key) cannot make links this one accepts.
  assert.equal(createRelay({ secret: 'another-key-0123456789' }).read(path).error, 'bad link');
  assert.equal(VALID_MS, 169 * 3600e3); // Nuvio replays a saved address for at most 168 h
  t += VALID_MS + 1;
  assert.equal(relay.read(path).error, 'expired');
  // No relay without a private key.
  assert.equal(createRelay({ secret: '' }), null);
  assert.equal(createRelay({ secret: 'short' }), null);
});

// A provider whose links lapse: every lookup issues a new token, valid for one hour.
function expiringProvider(state) {
  return {
    key: 'expiring',
    types: ['movie'],
    private: true,
    async resolve() {
      state.lookups += 1;
      if (state.down) throw new Error('provider down');
      const token = `t${state.lookups}`;
      return [
        { title: 'Iyalode', url: `https://cdn.example/v1_1080p.m3u8?token=${token}`, quality: 1080, relayKey: 'v1|1080', expiresAt: new Date(state.now() + 3600e3).toISOString() },
        { title: 'Iyalode', url: `https://cdn.example/v1_480p.m3u8?token=${token}`, quality: 480, relayKey: 'v1|480', expiresAt: new Date(state.now() + 3600e3).toISOString() },
      ];
    },
  };
}
const config = (relay) => ({
  engine: { providerTimeoutMs: 500, totalTimeoutMs: 1000, failureThreshold: 3, pauseMinutes: 10, negativeCacheMinutes: 30 },
  providers: { expiring: { name: 'Expiring', enabled: true, relay, cacheHours: 0.75 } },
});
const data = { byId: new Map([['snaija-iyalode-2025', { id: 'snaija-iyalode-2025', type: 'movie', name: 'Iyalode', year: 2025 }]]), alias: new Map() };

test('engine: relay providers get relay links on private installs only; cached reports keep the real links', async () => {
  const state = { lookups: 0, now: () => Date.now() };
  const engine = createEngine({ config: config(true), env: {}, providers: [expiringProvider(state)] });
  const relayLink = (job) => `https://addon.example/r/sig/${job.k}`;
  const priv = await engine.streamsFor('movie', 'snaija-iyalode-2025', { data, private: true, relayLink });
  assert.deepEqual(priv.map((s) => s.url), ['https://addon.example/r/sig/v1|1080', 'https://addon.example/r/sig/v1|480']);
  assert.equal(priv[0].behaviorHints.bingeGroup, 'selectnaija-expiring-1080p');
  // Public installs never see a private provider, relay or not.
  assert.deepEqual(await engine.streamsFor('movie', 'snaija-iyalode-2025', { data, private: false, relayLink }), []);
  // The engine's cache still holds the provider's own addresses: the relay resolves from it without a new lookup.
  assert.equal(await engine.refresh(JOB, { data }), 'https://cdn.example/v1_1080p.m3u8?token=t1');
  assert.equal(state.lookups, 1);
  // A provider without `relay` keeps its own links.
  const plain = createEngine({ config: config(false), env: {}, providers: [expiringProvider({ lookups: 0, now: () => Date.now() })] });
  const direct = await plain.streamsFor('movie', 'snaija-iyalode-2025', { data, private: true, relayLink });
  assert.match(direct[0].url, /^https:\/\/cdn\.example\/v1_1080p\.m3u8\?token=t1$/);
});

test('engine.refresh: reuses a link with time left, fetches a fresh one once it is close to expiry', async () => {
  let t = Date.parse('2026-12-08T12:00:00Z');
  const state = { lookups: 0, now: () => t };
  const engine = createEngine({ config: config(true), env: {}, providers: [expiringProvider(state)], now: () => t });
  // Nuvio lists the streams first (checked and cached), then the player opens the relay link.
  await engine.streamsFor('movie', 'snaija-iyalode-2025', { data, private: true, relayLink: (j) => `r/${j.k}` });
  const first = await engine.refresh(JOB, { data });
  assert.equal(first, 'https://cdn.example/v1_1080p.m3u8?token=t1');
  t += 30 * 60000; // 30 minutes later: 30 left, more than the 20-minute margin → same link, no new lookup
  assert.equal(await engine.refresh(JOB, { data }), first);
  assert.equal(state.lookups, 1);
  t += 15 * 60000; // 45 minutes after issue: inside the margin → a fresh link
  assert.equal(await engine.refresh(JOB, { data }), 'https://cdn.example/v1_1080p.m3u8?token=t2');
  // The player asking again (a retry, or the 480p stream) uses that fresh lookup, without another one.
  assert.equal(await engine.refresh(JOB, { data }), 'https://cdn.example/v1_1080p.m3u8?token=t2');
  assert.equal(await engine.refresh({ ...JOB, k: 'v1|480' }, { data }), 'https://cdn.example/v1_480p.m3u8?token=t2');
  assert.equal(state.lookups, 2);
  t += 24 * 3600e3; // the next day (Continue Watching): fresh again
  assert.equal(await engine.refresh({ ...JOB, k: 'v1|480' }, { data }), 'https://cdn.example/v1_480p.m3u8?token=t3');
  // Unknown stream, unknown title, provider without relay, provider down → null (the server answers 502).
  assert.equal(await engine.refresh({ ...JOB, k: 'v9|1080' }, { data }), null);
  assert.equal(await engine.refresh({ ...JOB, i: 'snaija-nope' }, { data }), null);
  assert.equal(await engine.refresh({ ...JOB, p: 'other' }, { data }), null);
  t += 24 * 3600e3;
  state.down = true;
  assert.equal(await engine.refresh(JOB, { data }), null);
});

test('server: private install streams carry relay links that redirect to a fresh link; public installs unaffected', async () => {
  const state = { lookups: 0, now: () => Date.now() };
  const engine = createEngine({ config: config(true), env: {}, providers: [expiringProvider(state)] });
  const server = createServer({ dataDir: writeData(), tmdbApiKey: '', engine, privateKey: SECRET });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cfg = (extra) => Buffer.from(JSON.stringify({ langs: ['yo'], ...extra })).toString('base64url');
  try {
    const priv = await (await fetch(`${base}/${cfg({ k: SECRET })}/stream/movie/snaija-iyalode-2025.json`, { headers: { 'x-forwarded-proto': 'http' } })).json();
    const relayed = priv.streams.filter((s) => /\/r\//.test(s.url || ''));
    assert.equal(relayed.length, 2);
    assert.ok(relayed.every((s) => s.url.startsWith(base)), 'relay links point at this server');
    // Starting (or resuming) the stream: a redirect to the provider's current link, nothing proxied.
    const go = await fetch(relayed[0].url, { redirect: 'manual' });
    assert.equal(go.status, 302);
    assert.match(go.headers.get('location'), /^https:\/\/cdn\.example\/v1_1080p\.m3u8\?token=t\d+$/);
    assert.equal(go.headers.get('cache-control'), 'no-store');
    // Tampered or foreign links are refused.
    assert.equal((await fetch(relayed[0].url.replace(/\/r\/(.)/, (m, c) => `/r/${c === 'A' ? 'B' : 'A'}`), { redirect: 'manual' })).status, 403);
    assert.equal((await fetch(`${base}/r/abc/def/index.m3u8`, { redirect: 'manual' })).status, 403);
    // Public install: no private provider streams at all.
    const pub = await (await fetch(`${base}/${cfg({})}/stream/movie/snaija-iyalode-2025.json`)).json();
    assert.ok(!pub.streams.some((s) => /\/r\//.test(s.url || '')));
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('server: provider down → a clear 502 from the relay, never a crash', async () => {
  const state = { lookups: 0, now: () => Date.now(), down: true };
  const engine = createEngine({ config: config(true), env: {}, providers: [expiringProvider(state)] });
  const server = createServer({ dataDir: writeData(), tmdbApiKey: '', engine, privateKey: SECRET });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const link = createRelay({ secret: SECRET }).link(base, JOB);
    const r = await fetch(link, { redirect: 'manual' });
    assert.equal(r.status, 502);
    assert.match(await r.text(), /did not issue a playback link/);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('server: no private key → no relay route and no relay links', async () => {
  const engine = createEngine({ config: config(true), env: {}, providers: [expiringProvider({ lookups: 0, now: () => Date.now() })] });
  const server = createServer({ dataDir: writeData(), tmdbApiKey: '', engine, privateKey: '' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await fetch(`${base}/r/abc/def/index.m3u8`, { redirect: 'manual' })).status, 404);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('provider status says whether a provider is set up, without revealing credentials', () => {
  const cfg = { engine: config(true).engine, providers: { expiring: { name: 'Expiring', enabled: true, relay: true, auth: { email: 'X_EMAIL', password: 'X_PASSWORD' } } } };
  const off = createEngine({ config: cfg, env: {}, providers: [expiringProvider({ lookups: 0, now: () => Date.now() })] }).status()[0];
  assert.equal(off.configured, false);
  assert.equal(off.privateOnly, true);
  assert.equal(off.relay, true);
  const on = createEngine({ config: cfg, env: { X_EMAIL: 'a@b.c', X_PASSWORD: 'secret-pass' }, providers: [expiringProvider({ lookups: 0, now: () => Date.now() })] }).status()[0];
  assert.equal(on.configured, true);
  assert.ok(!JSON.stringify(on).includes('secret-pass'));
});

test('engine.refresh: a quick relay lookup is not reused by the stream list (which checks its streams)', async () => {
  const state = { lookups: 0, now: () => Date.now() };
  const engine = createEngine({ config: config(true), env: {}, providers: [expiringProvider(state)] });
  // Relay asked first (e.g. Continue Watching with "reuse last link" on): one quick lookup.
  assert.equal(await engine.refresh(JOB, { data }), 'https://cdn.example/v1_1080p.m3u8?token=t1');
  assert.equal(state.lookups, 1);
  // The stream list does its own (checked) lookup rather than reusing the unchecked one.
  await engine.streamsFor('movie', 'snaija-iyalode-2025', { data, private: true, relayLink: (j) => `r/${j.k}` });
  assert.equal(state.lookups, 2);
  // And the relay now prefers that checked, cached list.
  assert.equal(await engine.refresh(JOB, { data }), 'https://cdn.example/v1_1080p.m3u8?token=t2');
  assert.equal(state.lookups, 2);
});

test('engine: title-search streams need running-time evidence; provider-id streams are exempt', async () => {
  const { createEngine: make, runtimeMismatch: off } = require('../src/engine');
  const R = (got, extra = {}) => ({ identity: 'name', validation: { durationMinutes: got }, ...extra });
  const t = (minutes) => ({ minutes });
  // Same film: within 5% / 4 min.
  assert.equal(off(R(96), t(95)), null); // Journey in the Circle: 95 vs 96
  assert.equal(off(R(124), t(120)), null); // 4 min on 120
  assert.equal(off(R(30), t(28)), null); // short film: 4-minute floor
  // Different cut or extended edition beyond 5%: only with same-producer evidence, up to 15% / 10 min.
  assert.match(off(R(92), t(98)), /allowed ±5/); // 6 min on 98, no producer evidence → out
  assert.equal(off(R(92, { sameProducer: true }), t(98)), null); // Youthful Lust (Mount Zion on both) → kept
  assert.equal(off(R(138, { sameProducer: true }), t(120)), null); // extended edition +15%
  assert.match(off(R(94, { sameProducer: true }), t(121)), /allowed ±18/); // Broken Pitcher: partial upload → out
  // Wrong films with the same name.
  assert.match(off(R(61), t(71)), /allowed ±4/); // Breaking Point (2022, 61 min) vs another Breaking Point (71)
  assert.match(off(R(61), t(135)), /61 min/); // alias match to a different film
  // Trailers, fragments.
  assert.match(off(R(3), t(90)), /3 min/);
  assert.match(off(R(10, { sameProducer: true }), t(50)), /10 min/); // Haunted fragment
  // No evidence → not confirmed (no title-only matches).
  assert.match(off(R(null), t(90)), /no running time/);
  assert.match(off(R(90), t(null)), /no running time/);
  assert.match(off(R(45, { part: 2, partCount: 2 }), t(90)), /part of a film/);
  // Episodes: the episode's own running time.
  assert.equal(off(R(44), t(45)), null);
  assert.match(off(R(22), t(45)), /22 min/);
  // Provider-id streams (catalogue title built from / merged with these videos): exempt, parts included.
  assert.equal(off({ identity: 'id', validation: { durationMinutes: 45 }, part: 1, partCount: 2 }, t(130)), null);
  assert.equal(off({ validation: { durationMinutes: 45 } }, t(130)), null); // providers that do not search by title

  // Through the engine: wrong-length title-search streams never reach Nuvio.
  const playlist = (mins) => `#EXTM3U\n#EXT-X-TARGETDURATION:600\n${Array.from({ length: mins / 2 }, (_, i) => `#EXTINF:120,\nseg${i}.ts`).join('\n')}\n#EXT-X-ENDLIST\n`;
  const fetchImpl = async (url) => {
    const m = String(url).match(/len(\d+)/);
    if (String(url).endsWith('.m3u8')) return new Response(playlist(Number(m[1])), { status: 200, headers: { 'content-type': 'application/vnd.apple.mpegurl' } });
    const b = Buffer.alloc(376); b[0] = 0x47; b[188] = 0x47; return new Response(b, { status: 206 });
  };
  const provider = (identity) => ({ key: 'p', types: ['movie'], async resolve() {
    return [{ title: 'Iyalode', url: 'https://cdn.example/len118/a.m3u8', identity }, { title: 'Iyalode', url: 'https://cdn.example/len40/b.m3u8', identity }];
  } });
  const cfg = { engine: { providerTimeoutMs: 3000, totalTimeoutMs: 4000, failureThreshold: 3, pauseMinutes: 10, negativeCacheMinutes: 30 }, providers: { p: { name: 'P', enabled: true, validate: true } } };
  const d = { byId: new Map([['snaija-iyalode-2025', { id: 'snaija-iyalode-2025', type: 'movie', name: 'Iyalode', year: 2025, runtime: '120 min' }]]), alias: new Map() };
  const byName = await make({ config: cfg, env: {}, providers: [provider('name')], fetchImpl }).streamsFor('movie', 'snaija-iyalode-2025', { data: d });
  assert.deepEqual(byName.map((s) => s.url), ['https://cdn.example/len118/a.m3u8']);
  const byId = await make({ config: cfg, env: {}, providers: [provider('id')], fetchImpl }).streamsFor('movie', 'snaija-iyalode-2025', { data: d });
  assert.equal(byId.length, 2);
});
