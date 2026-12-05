'use strict';

// 0.22.4: Yoruba coverage. Okiki Tv+ films starring fuji musicians (Saheed Osupa, Pasuma) were skipped by the
// channel's music filter; Okiki reuses one title for different films, and uploads one film under several titles.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { loadData } = require('../src/data');

const channels = require('../data/channels.json').channels;
const okiki = channels.find((c) => c.name === 'Okiki Tv+');
const skip = new RegExp(okiki.skip, 'i');

test('Okiki music filter: films starring fuji musicians are kept, music uploads are still skipped', () => {
  assert.equal(skip.test('OGUN AMOTEKUN - Yoruba Movie 2026 Drama Ibrahim Chatta, Saheed Osupa, Iteledicon #trending'), false);
  assert.equal(skip.test('KOKO ZARIA - Yoruba Movie 2025 Drama Itele Ibrahim Yekini, Pasuma Alabi, Kemity'), false);
  assert.equal(skip.test('Alh  Pasuma Alabi - From London To Agboju'), true);
  assert.equal(skip.test('Remi Aluko - Ifa Olokun'), true);
  assert.equal(skip.test('K1 DE ULTIMATE  - Oruka'), true);
});

test('Okiki films with a musician in the cast reach the catalogue', () => {
  const yt = require('../data/youtube.json').titles;
  const has = (v) => yt.some((t) => (t.parts || []).some((p) => p.videoId === v));
  for (const v of ['NY7s4I1lUOA', 'eMFj22RbFFM', 'sCfIxtWvPnE', '14m7tQRm0ek']) assert.ok(has(v), v);
});

const data = loadData(path.join(__dirname, '..', 'data'));
const holder = (v) => data.titles.find((t) => [...(t.parts || []), ...(t.alternates || []).flatMap((a) => a.parts || [])].some((p) => p.videoId === v));

test('one Okiki film uploaded under several titles is one entry; the other titles are backup streams', () => {
  const id = 'snaija-yt-alukoro-the-uprising-2025';
  const streams = (data.linksByTitle.get(id) || []).map((l) => l.ytId).sort();
  assert.deepEqual(streams, ['Nwj6wwoLkS0', 'jFhmP3INGwg', 'p9xlNmPvu8Y'].sort());
  assert.ok(!data.byId.get('snaija-yt-aaro-ilu-2026') || data.alias.get('snaija-yt-aaro-ilu-2026') === id);
  assert.equal(data.alias.get('snaija-yt-aaro-ilu-2026'), id);
  assert.ok(data.titles.find((t) => t.id === id).aliases.includes('Aaro Ilu'));
});

test('same-title different films (no shared credited cast) are separate entries; the existing entry keeps its upload', () => {
  const oja = holder('9JQzlQihUp0');
  const existing = data.titles.find((t) => t.id === 'snaija-yt-oja-market-2026');
  assert.ok(oja && existing && oja.id !== existing.id);
  assert.ok(!(existing.alternates || []).some((a) => a.parts.some((p) => p.videoId === '9JQzlQihUp0')));
  // Ajanaku (2024, Apa) is not the 2019 Odunlade Adekola film.
  assert.notEqual(holder('v4mv85mdg24').id, holder('BJO1AREYKX0').id);
});

test('re-yeared entries keep their old IDs working', () => {
  for (const [from, to] of [['snaija-yt-omo-odo-2020', 'snaija-yt-omo-odo-2019'], ['snaija-yt-ogun-ife-2026', 'snaija-yt-ogun-ife-2025']]) {
    // 0.22.5 may consolidate the re-yeared entry further (Ogun Ife is a confirmed copy of Agbo Meji): follow the redirect.
    const final = data.alias.get(to) || to;
    assert.equal(data.alias.get(from), final);
    assert.ok(data.byId.get(final));
  }
});

test('a flagged retitled copy is not added twice', () => {
  // OMO AJE / OMO IYA AJE (Okiki, 175 min) are one film: only the earlier upload is its own entry.
  assert.ok(holder('6n7F6LHtXbI'));
  assert.equal(holder('RJhad7wouJI'), undefined);
});

test('buildTitles: an Okiki title shared by two films keeps one entry unless the other upload is flagged', () => {
  const ch = { ...okiki, user: 'UCok' };
  const up = (id, min, cast) => ({ id, title: `WARLORD - Yoruba Movie 2026 Drama ${cast}`, duration: min * 60, created_time: 1767225600, geoblocking: ['allow'], status: 'published' });
  const vids = [up('aaaaaaaaaaa', 120, 'Ibrahim Chatta, Peju Ogunmola'), up('bbbbbbbbbbb', 160, 'Ronke Odusanya, Apa')];
  assert.equal(buildTitles(ch, vids, { idPrefix: 'snaija-yt' }).length, 1);
  const different = Object.assign(new Set(['aaaaaaaaaaa']), { alone: new Set(['aaaaaaaaaaa']) });
  assert.equal(buildTitles(ch, vids, { idPrefix: 'snaija-yt', different }).length, 2);
});
