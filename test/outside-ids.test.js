'use strict';
// Requests from other catalogues (Xperience etc.) arrive with IMDb or TMDB IDs, not Select Naija's own.
const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveRequest, minutesOf } = require('../src/engine/matcher');

test('running time from Cinemeta / TMDB formats', () => {
  assert.equal(minutesOf('110 min'), 110);
  assert.equal(minutesOf('1h 50min'), 110);
  assert.equal(minutesOf('2h'), 120);
  assert.equal(minutesOf(95), 95);
  assert.equal(minutesOf(''), null);
  assert.equal(minutesOf(0), null);
});

test('an IMDb request carries Cinemeta’s running time, so title-search streams can be confirmed', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ meta: { name: 'Youthful Lust', releaseInfo: '2022', runtime: '98 min' } }), { status: 200 });
  const r = await resolveRequest('movie', 'tt99000001', { data: { byId: new Map(), alias: new Map() }, fetchImpl });
  assert.deepEqual({ source: r.source, name: r.name, minutes: r.minutes }, { source: 'cinemeta', name: 'Youthful Lust', minutes: 98 });
});

test('an IMDb ID confirmed at discovery answers as our own title (provider IDs, running time)', async () => {
  const sims = { id: 'snaija-fs-stepping-into-maggie-s-shoes', type: 'movie', name: "Stepping Into Maggie's Shoes", runtime: '120 min', fsIds: ['a1'], imdbId: 'tt11953834' };
  const data = { byId: new Map([[sims.id, sims]]), alias: new Map([['tt11953834', sims.id]]) };
  const r = await resolveRequest('movie', 'tt11953834', { data, fetchImpl: async () => { throw new Error('no network needed'); } });
  assert.deepEqual({ source: r.source, id: r.id, fsIds: r.fsIds, minutes: r.minutes, requestId: r.requestId }, { source: 'catalogue', id: sims.id, fsIds: ['a1'], minutes: 120, requestId: 'tt11953834' });
});

test('a TMDB ID whose IMDb ID is ours answers as our title', async () => {
  const sims = { id: 'snaija-fs-stepping-into-maggie-s-shoes', type: 'movie', name: "Stepping Into Maggie's Shoes", runtime: '120 min', fsIds: ['a1'], imdbId: 'tt11953834' };
  const data = { byId: new Map([[sims.id, sims]]), alias: new Map([['tt11953834', sims.id]]) };
  const fetchImpl = async () => new Response(JSON.stringify({ title: "Stepping Into Maggie's Shoes", imdb_id: 'tt11953834', runtime: 130 }), { status: 200 });
  const r = await resolveRequest('movie', 'tmdb:777001', { data, fetchImpl, tmdbApiKey: 'k' });
  assert.equal(r.source, 'catalogue');
  assert.deepEqual(r.fsIds, ['a1']);
});
