'use strict';

// 0.22.5: Okiki Tv+ duplicate audit. Confirmed copies (frame-identical uploads of one film under other titles) are
// consolidated into one entry; probable copies stay separate; the 0.22.4 additions are untouched.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { loadData } = require('../src/data');

const data = loadData(path.join(__dirname, '..', 'data'));
const groups = require('../data/same-film.json').groups.filter((g) => /^0\.22\.5 /.test(g.note || ''));
const streams = (id) => (data.linksByTitle.get(id) || []).map((l) => l.ytId).filter(Boolean);

test('0.22.5 groups: frame evidence recorded, every member pinned, no member in two groups', () => {
  assert.equal(groups.length, 358);
  const count = {};
  for (const g of require('../data/same-film.json').groups) for (const t of g.titles) count[t] = (count[t] || 0) + 1;
  for (const g of groups) for (const t of g.titles) assert.equal(count[t], 1, `${t} in one group only`);
  for (const g of groups) {
    assert.equal(g.evidence, 'frames');
    assert.ok(g.titles.includes(g.keep));
    for (const t of g.titles) assert.ok(g.pinned?.[t]?.length, `${g.keep}: ${t} pinned`);
    assert.match(g.note, /distinctive frames within 10 bits/);
  }
});

test('every pinned upload of every consolidated title is served under the kept film, and the kept film keeps its own upload', () => {
  for (const g of groups) {
    const got = streams(g.keep);
    for (const t of g.titles) for (const v of g.pinned[t]) assert.ok(got.includes(v), `${g.keep} serves ${v} (${t})`);
    const keep = data.byId.get(g.keep);
    assert.ok(keep, g.keep);
    for (const p of keep.parts) assert.ok(g.pinned[g.keep].includes(p.videoId) && got.includes(p.videoId), `${g.keep} keeps its own upload ${p.videoId}`);
  }
});

test('consolidated titles stay findable: old IDs open the kept film and old titles are search aliases', () => {
  const id = 'snaija-yt-ikumeje-oba-ole-2025';
  for (const old of ['snaija-yt-omo-ole-2026', 'snaija-yt-7-rounds-2026', 'snaija-yt-33-bullets-2026', 'snaija-yt-die-hard-1-ikumeje-2025']) {
    assert.equal(data.alias.get(old), id, old);
    assert.equal(data.byId.get(old), undefined, `${old} is no longer listed separately`);
  }
  const t = data.byId.get(id);
  for (const name of ['Omo Ole', '7 Rounds', '33 Bullets', 'Die Hard 1 (Ikumeje)']) assert.ok(t.aliases.includes(name), name);
  assert.deepEqual(streams(id).sort(), ['0xiZRGHTTmU', 'FvF1Lb3Y7vo', 'I8qg2nI81EU', 'Rhc6z0Xqcuk', 'mpDGvVaYuhk'].sort());
  assert.equal(t.year, 2025);
});

test('probable duplicates (not confirmed) remain separate films', () => {
  for (const [a, b] of [
    ['snaija-yt-eni-akoko-2026', 'snaija-yt-obe-gbigbona-2017'], // 2 frames match, runtimes differ by more than 10 s
    ['snaija-yt-eewo-oba-2026', 'snaija-yt-ile-imo-2026'], // matches ILE IMO's backup upload only, not its main upload
    ['snaija-yt-agba-elder-2026', 'snaija-yt-oosa-my-spirit-2026'],
  ]) {
    assert.ok(data.byId.get(a) && data.byId.get(b), `${a} and ${b} both listed`);
    assert.notEqual(data.alias.get(a) || a, data.alias.get(b) || b);
  }
});

test('the 63 Yoruba films added in 0.22.4 are untouched', () => {
  const added = require('../reports/yoruba-audit-0.22.4.json').added;
  assert.equal(added.length, 63);
  const grouped = new Set(groups.flatMap((g) => g.titles));
  for (const a of added) {
    assert.ok(data.byId.get(a.id), a.id);
    assert.ok(!grouped.has(a.id), `${a.id} not in a 0.22.5 group`);
    const got = streams(a.id);
    for (const v of [...a.videoIds, ...a.backupStreams]) assert.ok(got.includes(v), `${a.id} serves ${v}`);
  }
});

test('old IDs whose film lost its kept upload upstream (4–5 Dec deletions) open the surviving copy', () => {
  for (const [from, upload] of [
    ['snaija-yt-clara-everyone-called-me-broke-and-hungry-but-god-shocked-them-with-my-testimony-2025', '2UDpq6FMfoY'],
    ['snaija-yt-grace-the-powerful-ghost-of-my-mother-came-to-save-me-from-my-evil-heartless-boss-2025', 'rxpCspZz6AY'],
    ['snaija-yt-oosa-my-spirit-2025', 'R8-xNgOpFF8'],
  ]) {
    const to = data.alias.get(from);
    assert.ok(to && data.byId.get(to), from);
    assert.ok(streams(to).includes(upload), `${from} → ${to} serves ${upload}`);
  }
});
