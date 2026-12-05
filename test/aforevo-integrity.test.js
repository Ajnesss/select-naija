'use strict';

// 0.22.3: AFOREVO merge integrity. Several different films can share one plot-summary title on AFOREVO STAGE; a
// longer upload must not take over an entry, flagged copies of other catalogue films become backups of those films,
// and nothing is restored or merged on a title alone.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { loadData } = require('../src/data');

const ch = { name: 'AFOREVO STAGE', languages: ['en'], user: 'UCx' };
const T = 'Drop Everything You Intend To Do And Watch This MindBlowing Family Movie';
const up = (id, minutes, day) => ({ id, title: T, duration: minutes * 60, created_time: Date.UTC(2026, 10, day) / 1000, geoblocking: ['allow'], status: 'published' });
const films = (vids, opts = {}) => buildTitles(ch, vids, { idPrefix: 'snaija-yt', ...opts }).filter((t) => t.type === 'movie');
const ids = (t) => [...t.parts, ...(t.alternates || []).flatMap((a) => a.parts)].map((p) => p.videoId);

test('generic-title collision: a later, longer upload with the same title does not replace the film the entry holds', () => {
  const before = films([up('shortFilm01', 130, 26)]);
  assert.deepEqual(ids(before[0]), ['shortFilm01']);
  const keepPrimary = new Set(['shortFilm01']);
  const after = films([up('shortFilm01', 130, 26), up('longFilm001', 190, 30)], { keepPrimary });
  assert.equal(after.length, 1);
  assert.equal(after[0].id, before[0].id, 'same entry ID');
  assert.deepEqual(ids(after[0]), ['shortFilm01'], 'the 190-minute upload is not a stream of this film');
});

test('without a previous build the longest upload still represents the title (unchanged behaviour)', () => {
  const t = films([up('shortFilm01', 130, 26), up('longFilm001', 190, 30)]);
  assert.deepEqual(ids(t[0]), ['longFilm001']);
});

test('the previous upload stops representing the title only when it is gone', () => {
  const t = films([up('longFilm001', 190, 30)], { keepPrimary: new Set(['shortFilm01']) });
  assert.deepEqual(ids(t[0]), ['longFilm001']);
});

test('uploads flagged "alone" become one entry each; nothing else in the title group moves', () => {
  const different = Object.assign(new Set(['copyOfX0001', 'copyOfY0001']), { alone: new Set(['copyOfX0001', 'copyOfY0001']) });
  const vids = [up('repFilm0001', 190, 30), up('copyOfX0001', 109, 29), up('copyOfY0001', 90, 22), up('unknown0001', 120, 20)];
  const t = films(vids, { different });
  const byFirst = Object.fromEntries(t.map((x) => [x.parts[0].videoId, x]));
  assert.deepEqual(Object.keys(byFirst).sort(), ['copyOfX0001', 'copyOfY0001', 'repFilm0001']);
  assert.ok(!t.some((x) => ids(x).includes('unknown0001')), 'an unflagged upload is not restored on its title alone');
  assert.match(byFirst.copyOfX0001.id, /-copyof$/i);
  assert.notEqual(byFirst.copyOfX0001.id, byFirst.copyOfY0001.id);
});

test('a plain Set of flags (no "alone") keeps the original grouping rule', () => {
  const vids = [up('repFilm0001', 190, 30), up('flagA000001', 109, 29), up('flagB000001', 90, 22)];
  const t = films(vids, { different: new Set(['flagA000001', 'flagB000001']) });
  assert.equal(t.length, 2, 'flagged uploads stay together as before');
});

test('private uploads are never restored', () => {
  const t = films([up('repFilm0001', 190, 30), { ...up('private0001', 109, 29), private: true }], { different: Object.assign(new Set(['private0001']), { alone: new Set(['private0001']) }) });
  assert.ok(!t.some((x) => ids(x).includes('private0001')));
});

test('real data: confirmed copies are backup streams of the film they copy, not new catalogue entries', () => {
  const d = loadData(path.join(__dirname, '..', 'data'));
  const streams = (id) => (d.linksByTitle.get(id) || []).map((l) => l.ytId);
  const cases = {
    'snaija-yt-the-fake-fiance-2026': ['CALQW8Gv-zI', '_k-n0puBPxA'],
    'snaija-yt-love-at-war-2026': ['WDjAur1q3PI', '7ZTYbaEK4tI'],
    'snaija-yt-enemy-in-my-camp-2026': ['J1MptmiwIHE', '8JASuXd_Dyw', 'MT4uXXqDn_s'],
  };
  for (const [film, want] of Object.entries(cases)) for (const v of want) assert.ok(streams(film).includes(v), `${film} serves ${v}`);
  const groups = require('../data/same-film.json').groups.filter((g) => /^0\.22\.3/.test(g.note || ''));
  assert.equal(groups.length, 21);
  for (const g of groups) {
    const member = g.titles.find((x) => x !== g.keep);
    assert.equal(d.alias.get(member), g.keep, `${member} is served as ${g.keep}`);
    assert.deepEqual(g.pinned[member].length, 1);
  }
});

test('real data: In Her Shoes still serves only its own upload', () => {
  const d = loadData(path.join(__dirname, '..', 'data'));
  const id = d.alias.get('snaija-yt-in-her-shoes-2026-2') || 'snaija-yt-in-her-shoes-2026-2'; // moved 5 Dec (see data/id-moves.json)
  assert.deepEqual((d.linksByTitle.get(id) || []).map((l) => l.ytId), ['xYHT9d-NQ4U']);
});
