'use strict';

// Plex provider (src/providers/plex.js): authorisation gate, copy-protection rule, identity, episodes, and failure
// isolation inside the engine. Plex is never contacted: every response is a stub.

require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const plex = require('../src/providers/plex');
const archive = require('../src/providers/archive');
const { createEngine } = require('../src/engine');
const defaults = require('../config/providers');

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const AUTH = { PLEX_TOKEN: 'tok-123', PLEX_AUTHORISED: 'plex-permission-ref', PLEX_CLIENT_ID: 'cid' };

const media = (drm, height = 1080) => [{ protocol: 'hls', drm, height, duration: 110 * 60000, Part: [{ key: '/library/parts/abc/master.m3u8', Stream: [{ streamType: 2, languageCode: 'ibo' }, { streamType: 2, languageCode: 'eng' }] }] }];
function plexStub({ drm = false, guid = 'imdb://tt22222222', kind = 'movie', log = [] } = {}) {
  return async (url, opts = {}) => {
    const u = String(url);
    log.push({ url: u, token: opts.headers?.['X-Plex-Token'] });
    if (u.includes('/library/search')) return json({ MediaContainer: { SearchResults: [{ SearchResult: [{ Metadata: { ratingKey: 'rk1', title: 'Obidike', year: 2022, type: kind === 'movie' ? 'movie' : 'show', playableKey: 'provider://tv.plex.provider.vod/library/metadata/rk1' } }] }] } });
    if (u.endsWith('/library/metadata/rk1')) return json({ MediaContainer: { Metadata: [{ ratingKey: 'rk1', title: 'Obidike', year: 2022, Guid: [{ id: guid }], ...(kind === 'movie' ? { Media: media(drm) } : {}) }] } });
    if (u.endsWith('/library/metadata/rk1/children')) return json({ MediaContainer: { Metadata: [{ ratingKey: 's1', index: 1 }] } });
    if (u.endsWith('/library/metadata/s1/children')) return json({ MediaContainer: { Metadata: [{ ratingKey: 'e3', index: 3, Media: media(drm, 720) }] } });
    return new Response('not found', { status: 404 });
  };
}
const ctxFor = (env, fetchImpl, steps = []) => ({
  env,
  log: (s) => steps.push(s),
  match: () => {},
  client: { getJson: async (url, opts) => { const r = await fetchImpl(url, opts); if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; } return r.json(); } },
});
const req = { type: 'movie', name: 'Obidike', year: 2022, aliases: [], imdb: 'tt22222222' };

test('Plex is skipped without the permission reference (shipped enabled, gated by PLEX_TOKEN + PLEX_AUTHORISED)', async () => {
  assert.equal(defaults.providers.plex.enabled, true);
  assert.deepEqual(defaults.providers.plex.auth, { token: 'PLEX_TOKEN', permission: 'PLEX_AUTHORISED' });
  const log = [];
  const out = await plex.resolve(req, ctxFor({ PLEX_TOKEN: 'tok' }, plexStub({ log })));
  assert.deepEqual(out, []);
  assert.equal(log.length, 0, 'no request to Plex without PLEX_AUTHORISED');
});

test('a copy-protection-free HLS film matched by IMDb id is returned with the token as a header only', async () => {
  const log = [];
  const [r, ...rest] = await plex.resolve(req, ctxFor(AUTH, plexStub({ log })));
  assert.equal(rest.length, 0);
  assert.equal(r.url, 'https://vod.provider.plex.tv/library/parts/abc/master.m3u8');
  assert.ok(!r.url.includes('tok-123'), 'token never in the address');
  assert.equal(r.headers['X-Plex-Token'], 'tok-123');
  assert.equal(r.identity, 'id');
  assert.equal(r.quality, 1080);
  assert.match(r.note, /audio: Igbo, English/);
  assert.ok(log.every((x) => x.token === 'tok-123'));
});

test('files Plex marks as copy-protected are never returned', async () => {
  const steps = [];
  assert.deepEqual(await plex.resolve(req, ctxFor(AUTH, plexStub({ drm: true }), steps)), []);
  assert.ok(steps.some((s) => /copy-protection-free/.test(s)));
});

test('a Plex record carrying another IMDb id is rejected; one without ids is a name match for the runtime check', async () => {
  assert.deepEqual(await plex.resolve(req, ctxFor(AUTH, plexStub({ guid: 'imdb://tt99999999' }))), []);
  const [r] = await plex.resolve(req, ctxFor(AUTH, plexStub({ guid: 'plex://movie/xyz' })));
  assert.equal(r.identity, 'name');
});

test('series: the requested season and episode only', async () => {
  const [r] = await plex.resolve({ ...req, type: 'series', season: 1, episode: 3 }, ctxFor(AUTH, plexStub({ kind: 'show' })));
  assert.equal(r.episode, 3);
  assert.equal(r.quality, 720);
  assert.deepEqual(await plex.resolve({ ...req, type: 'series', season: 2, episode: 1 }, ctxFor(AUTH, plexStub({ kind: 'show' }))), []);
});

test('a failing Plex cannot break another provider (engine isolation)', async () => {
  const config = { engine: { ...defaults.engine, providerTimeoutMs: 2000, totalTimeoutMs: 2500 }, providers: { plex: { ...defaults.providers.plex, enabled: true, validate: false }, archive: { ...defaults.providers.archive } } };
  const fetchImpl = async (url) => {
    if (String(url).includes('plex.tv')) throw new Error('Plex is down');
    if (String(url).includes('archive.org/advancedsearch')) return json({ response: { docs: [] } });
    return json({});
  };
  const engine = createEngine({ config, env: AUTH, fetchImpl, providers: [plex, archive] });
  const out = await engine.run({ type: 'movie', name: 'Obidike', year: 2022, aliases: [], imdb: 'tt22222222', private: true });
  const reports = Object.fromEntries(out.reports.map((r) => [r.provider, r]));
  assert.equal(reports.plex.status, 'error');
  assert.match(reports.plex.error, /Plex is down/);
  assert.notEqual(reports.archive.status, 'error');
});

test('public installs never reach Plex', async () => {
  const config = { engine: defaults.engine, providers: { plex: { ...defaults.providers.plex, enabled: true } } };
  const log = [];
  const engine = createEngine({ config, env: AUTH, fetchImpl: plexStub({ log }), providers: [plex] });
  const out = await engine.run({ type: 'movie', name: 'Obidike', year: 2022, aliases: [], imdb: 'tt22222222', private: false });
  assert.equal(out.reports[0].status, 'skipped');
  assert.equal(log.length, 0);
});
