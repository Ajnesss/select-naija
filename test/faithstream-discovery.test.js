'use strict';
// Nightly FaithStream discovery, run against a stubbed catalogue (no network, nothing written to disk).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const fsProvider = require('../src/providers/faithstream');
const discovery = require('../scripts/discover-faithstream');

const ITEMS = [
  { id: 'a1', title: 'SIMS 1', type: 'movie', typeName: 'movie', minutes: null, description: 'A Deep Thought Movie Production', keywords: [] },
  { id: 'a2', title: 'SIMS 2', type: 'movie', typeName: 'movie', minutes: 77, description: 'A DT Movie Production', keywords: [] },
  { id: 'w1', title: 'WINNY THE BOSS', type: 'movie', typeName: 'movie', minutes: 55, description: 'A DT Movie Production', keywords: [] },
  { id: 'x1', title: 'WOUNDED', type: 'movie', typeName: 'movie', minutes: 53, description: 'WOUNDED', keywords: [] },
];

async function run({ playable = () => true, minutes = {} } = {}) {
  const saved = { load: fsProvider.loadCatalogue, playable: fsProvider.playable, minutes: fsProvider.minutes, write: fs.writeFileSync, log: console.log };
  const out = {};
  fsProvider.loadCatalogue = async () => ITEMS;
  fsProvider.playable = async (ctx, id) => playable(id);
  fsProvider.minutes = async (ctx, id) => minutes[id] ?? null;
  fs.writeFileSync = (p, s) => { out[path.basename(p)] = s; };
  console.log = () => {};
  try { await discovery.main(); } finally {
    Object.assign(fsProvider, { loadCatalogue: saved.load, playable: saved.playable, minutes: saved.minutes });
    fs.writeFileSync = saved.write; console.log = saved.log;
  }
  return JSON.parse(out['faithstream.json']).titles;
}

test('discovery: SIMS 1 is Stepping Into Maggie’s Shoes; SIMS 2 stays out; Winny the Boss added; unknown origin left out', async () => {
  // Running times as measured with the server account on 8 Dec 2026.
  const titles = await run({ minutes: { a1: 120, a2: 77 } });
  const sims = titles.find((t) => t.name === "Stepping Into Maggie's Shoes");
  assert.deepEqual({ id: sims.id, year: sims.year, runtime: sims.runtime, fsIds: sims.fsIds, fsParts: sims.fsParts },
    { id: 'snaija-fs-stepping-into-maggie-s-shoes', year: 2020, runtime: '120 min', fsIds: ['a1'], fsParts: undefined });
  assert.equal(titles.filter((t) => /sims|maggie/i.test(t.name)).length, 1);
  assert.deepEqual(titles.find((t) => t.name === 'Winny the Boss').fsIds, ['w1']);
  assert.equal(titles.find((t) => /wounded/i.test(t.name)), undefined);
});

test('discovery: SIMS left out when unplayable or when its running time is not the film’s (±15%)', async () => {
  assert.equal((await run({ minutes: { a1: 60, a2: 77 } })).some((t) => /Maggie/.test(t.name)), false);
  assert.equal((await run({ minutes: { a1: 197, a2: 77 } })).some((t) => /Maggie/.test(t.name)), false);
  assert.equal((await run({ playable: (id) => id !== 'a1', minutes: { a1: 120, a2: 77 } })).some((t) => /Maggie/.test(t.name)), false);
});

test('discovery: a FaithStream film well shorter than the producer’s own upload of that name is a partial upload', () => {
  const lengths = discovery.producerLengths([
    { type: 'movie', name: 'Broken Pitcher', runtime: '121 min', channelName: 'Damilola Mike-Bamiloye' },
    { type: 'movie', name: 'Youthful Lust', runtime: '98 min', channelName: 'Damilola Mike-Bamiloye' },
    { type: 'movie', name: 'Broken Pitcher', runtime: '30 min', channelName: 'Someone Else TV' }, // not the producer
  ]);
  assert.match(discovery.partialAgainstProducer('BROKEN PITCHER', 94, lengths), /94 of 121/);
  assert.equal(discovery.partialAgainstProducer('Youthful Lust', 92, lengths), null); // 94%: same film, kept
  assert.equal(discovery.partialAgainstProducer('Recitation', 88, lengths), null); // no producer upload to compare
});

test('discovery: languages come only from FaithStream’s own language field; missing or unknown is not English', () => {
  assert.deepEqual(discovery.languagesOf({ language: 'Yoruba' }), ['yo']);
  assert.deepEqual(discovery.languagesOf({ language: 'yo' }), ['yo']);
  assert.deepEqual(discovery.languagesOf({ language: 'English' }), ['en']);
  assert.deepEqual(discovery.languagesOf({ language: 'English, Yoruba' }), ['en', 'yo']);
  assert.deepEqual(discovery.languagesOf({ language: ['Hausa'] }), ['ha']);
  assert.deepEqual(discovery.languagesOf({ language: null }), []);
  assert.deepEqual(discovery.languagesOf({ language: 'Swahili' }), []);
  assert.deepEqual(discovery.languagesOf({ language: 'Yorubaland stories' }), []); // no loose matches
});

test('discovery: an episode under half its series’ median length is a fragment', () => {
  const abattoir = [45, 43, 59, 58, 64, 18, 42, 59, 31].map((minutes, i) => ({ season: 1, episode: i + 1, minutes }));
  assert.deepEqual(discovery.fragmentEpisodes(abattoir).map((v) => v.minutes), [18]);
  assert.deepEqual(discovery.fragmentEpisodes([{ minutes: 10 }, { minutes: 60 }]), []); // too few to judge
});

test('discovery: "<film> N" matching part N of the producer’s film in parts is a partial upload (Stranded 2)', () => {
  const lengths = discovery.producerLengths([
    { type: 'movie', name: 'Stranded', runtime: '451 min', channelName: 'Damilola Mike-Bamiloye', parts: [89, 83, 86, 89, 104].map((minutes, i) => ({ part: i + 1, minutes })) },
    { type: 'movie', name: 'Ipenija', runtime: '116 min', channelName: 'Damilola Mike-Bamiloye' },
  ]);
  assert.match(discovery.partialAgainstProducer('STRANDED 2', 82, lengths), /part 2 of 5/);
  assert.match(discovery.partialAgainstProducer('STRANDED', 49, lengths), /49 of 451/);
  assert.equal(discovery.partialAgainstProducer('Ipenija 2', 108, lengths), null); // a sequel, not a part
  assert.equal(discovery.partialAgainstProducer('Stranded 2', 140, lengths), null); // not part 2's length
});
