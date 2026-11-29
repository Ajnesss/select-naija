'use strict';

// Matching regression suite: the mistakes that matter most for a stream addon.
// Wrong film, sequel/remake confusion, wrong episode, rejecting valid variants, splitting one film in two.
require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const { scoreMatch, detectPart, sequelNumbers } = require('../src/engine/matcher');
const { sameWork } = require('../src/data');
const faithDiscover = require('../scripts/discover-faithstream');

const want = (name, year, aliases = []) => ({ name, year, aliases });
const match = (title, year, w) => scoreMatch({ title, year }, w) > 0;

test('sequels are different films (both directions, digits, roman numerals, words)', () => {
  assert.equal(sequelNumbers('King of Boys II'), '2');
  assert.ok(!match('Stranded 2', null, want('Stranded')));
  assert.ok(!match('Stranded', null, want('Stranded 2')));
  assert.ok(!match('The Wedding Party 2', 2017, want('The Wedding Party', 2016)));
  assert.ok(match('The Wedding Party 2', 2017, want('Wedding Party 2', 2017)));
  assert.ok(!match('King of Boys II', 2021, want('King of Boys', 2018)));
  assert.ok(match('Ipenija 2 (Yoruba Movie)', null, want('Ipenija 2')));
});

test('remakes and same-name films are told apart by year', () => {
  assert.ok(!match('Living in Bondage', 2019, want('Living in Bondage', 1992)));
  assert.ok(match('Living in Bondage', 1993, want('Living in Bondage', 1992)));
  assert.ok(!match('Osuofia in London', 2003, want('Osuofia in Lagos', 2003)));
});

test('valid variants are not rejected: accents, punctuation, upload noise, "&", case', () => {
  assert.ok(match('ANIKULAPO (Full Movie) [Nollywood]', 2022, want('Anikúlápó', 2022)));
  assert.ok(match("Kongi's Harvest", 1970, want('Kongis Harvest', 1970)));
  assert.ok(match('Love & Porridge', null, want('Love and Porridge')));
  assert.ok(match('Ọ̀ṣun Sẹ̀ẹ̀gẹ̀sí - Latest Yoruba Movie 2024', null, want('Osun Seegesi')));
  assert.ok(match('Gangs of Lagos', 2023, want('Gangs of Lagos', 2023, ['Gangs Of Lagos'])));
});

test('parts and episodes are identified, not mistaken for sequels', () => {
  assert.deepEqual(detectPart('Moranugba Part 2').part, 2);
  assert.ok(match('Moranugba Part 2', null, want('Moranugba')));
  const e = detectPart('ABATTOIR S2 EP6');
  assert.equal(e.season, 2); assert.equal(e.episode, 6);
  assert.deepEqual(faithDiscover.parseEpisode('ABATTOIR 3 EP 1'), { base: 'ABATTOIR', season: 3, episode: 1 });
});

test('YouTube uploads of the same film merge; same-named different films do not', () => {
  const a = { parts: [{ minutes: 118 }] };
  const b = { parts: [{ minutes: 60 }, { minutes: 59 }] }; // same film uploaded in two parts
  const c = { parts: [{ minutes: 92 }] }; // different film, same name
  assert.ok(sameWork(a, b));
  assert.ok(!sameWork(a, c));
  assert.ok(sameWork({ parts: [{ minutes: 100 }], cast: ['Odunlade Adekola'] }, { parts: [{ minutes: 112 }], cast: ['Odunlade Adekola'] }));
  const s1 = { episodes: [{ season: 1, episode: 1, minutes: 22 }, { season: 1, episode: 2, minutes: 23 }] };
  assert.ok(sameWork(s1, { episodes: [{ season: 1, episode: 1, minutes: 22 }, { season: 1, episode: 2, minutes: 24 }] }));
  assert.ok(!sameWork(s1, { episodes: [{ season: 1, episode: 1, minutes: 45 }, { season: 1, episode: 2, minutes: 44 }] }));
});
