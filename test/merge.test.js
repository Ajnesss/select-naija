// Regression tests for merged films (0.16.x): one catalogue entry, every valid upload still offered.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { loadData, sameWork } = require('../src/data');
const { buildStreams } = require('../src/streams');
const { queryCatalog, metaFor } = require('../src/catalog');

const NOW = new Date().toISOString();
const ok = (seconds = 7200) => ({ api: 'ok', checkedAt: NOW, lastOkAt: NOW, checks: [true, true], seconds, definition: 'hd' });
const gone = () => ({ api: 'gone', reason: 'deleted', checkedAt: NOW, checks: [true, false, false] });
const film = (id, name, channel, vids, extra = {}) => ({ id, type: 'movie', name, aliases: [], channelName: channel, channel, languages: ['en'], year: 2025, genres: ['Drama'],
  parts: [{ part: 1, videoId: vids[0], minutes: 120, quality: 'hd' }], alternates: vids.slice(1).map((v) => ({ label: 'another upload', parts: [{ part: 1, videoId: v, minutes: 120 }] })), ...extra });

function fixture({ titles, groups = [], health = {}, live = { items: {} } }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'snaija-merge-'));
  const dir = path.join(root, 'data'); fs.mkdirSync(dir);
  const w = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o));
  w('catalogue.json', { titles: [] }); w('links.json', { links: [] }); w('channels.json', { channels: [] });
  w('providers.json', { providers: [{ id: 'youtube', name: 'YouTube', access: 'free', kind: 'youtube' }] });
  w('youtube.json', { titles }); w('same-film.json', { groups }); w('youtube-health.json', { videos: health }); w('live-health.json', live);
  return { root, dir, data: loadData(dir) };
}

const base = () => ({
  titles: [
    film('max', 'The Test of Love', 'AFOREVO MAX TV', ['m1'], { cast: ['Uche Montana'], year: 2026, yearIsUpload: true }),
    film('stage-a', 'He Pretended to Be Broke to Test His Lover', 'AFOREVO STAGE', ['s1', 's1b'], { year: 2025, yearIsUpload: true, genres: ['Romance'] }),
    film('stage-b', 'He Lost Everything & Became Miserable', 'AFOREVO STAGE', ['s2']),
    film('other', 'The Test of Loyalty', 'AFOREVO STAGE', ['o1']),
    film('uncertain', 'He Lost Everything But Was Testing Her', 'AFOREVO STAGE', ['u1']),
  ],
  groups: [{ keep: 'max', titles: ['max', 'stage-a', 'stage-b'], evidence: 'frames' }],
  health: { m1: ok(), s1: ok(), s1b: ok(), s2: gone(), o1: ok(), u1: ok() },
});

test('merging genuine duplicates keeps one entry and every original video ID', () => {
  const { data } = fixture(base());
  const names = data.titles.filter((t) => t.type === 'movie').map((t) => t.id).sort();
  assert.deepEqual(names, ['max', 'other', 'uncertain']);
  const ids = data.allLinks.filter((l) => l.titleId === 'max' && l.ytId).map((l) => l.ytId).sort();
  assert.deepEqual(ids, ['m1', 's1', 's1b', 's2']);
});

test('the stream endpoint returns every available upload once, hides the deleted one, and keeps the rest', async () => {
  const { data } = fixture(base());
  const streams = await buildStreams('movie', 'max', data, { fallback: false });
  const ids = streams.map((s) => s.ytId);
  assert.deepEqual([...ids].sort(), ['m1', 's1', 's1b'], 's2 is deleted on YouTube: not offered, and the others still are');
  assert.equal(new Set(ids).size, ids.length, 'no upload offered twice');
  assert.ok(streams.every((s) => s.title.startsWith('▶ The Test of Love')), 'every stream is labelled as the kept film');
});

test('old IDs keep working: streams and metadata of an absorbed entry resolve to the kept film', async () => {
  const { data } = fixture(base());
  const viaOld = (await buildStreams('movie', 'stage-a', data, { fallback: false })).map((s) => s.ytId).sort();
  const viaKept = (await buildStreams('movie', 'max', data, { fallback: false })).map((s) => s.ytId).sort();
  assert.deepEqual(viaOld, viaKept);
  assert.equal(metaFor('stage-b', data).id, 'max');
});

test('old titles stay searchable and find the one kept entry; the preferred title finds it once; no duplicates reappear', () => {
  const { data } = fixture(base());
  const search = (q) => queryCatalog('movie', 'snaija-search', { search: q }, data).map((m) => m.id);
  assert.deepEqual(search('He Pretended to Be Broke to Test His Lover'), ['max']);
  assert.deepEqual(search('He Lost Everything & Became Miserable').filter((id) => id === 'max'), ['max']);
  assert.equal(search('The Test of Love').filter((id) => id === 'max').length, 1);
  assert.ok(!search('He Pretended to Be Broke').includes('stage-a'), 'absorbed entry never listed on its own');
});

test('merging keeps metadata: cast, genres, the earlier year when the kept year is only an upload year', () => {
  const { data } = fixture(base());
  const t = data.byId.get('max');
  assert.ok(t.cast.includes('Uche Montana'));
  assert.equal(t.year, 2025, 'the 2025 upload shows the film existed before the 2026 re-upload');
  assert.ok(t.aliases.includes('He Lost Everything & Became Miserable'));
});

test('a kept entry later merged by name into another channel\'s film carries its aliases along (In Her Shoes case)', () => {
  const b = base();
  b.titles.push(film('uchenna', 'The Test of Love', 'Uchenna Mbunabo Tv', ['x1'], { parts: [{ part: 1, videoId: 'x1', minutes: 121 }] }));
  b.health.x1 = ok();
  const { data } = fixture(b);
  const home = data.alias.get('stage-a');
  assert.ok(['max', 'uchenna'].includes(home));
  const kept = data.byId.get(home);
  assert.ok(kept.aliases.includes('He Pretended to Be Broke to Test His Lover'));
  assert.equal(queryCatalog('movie', 'snaija-search', { search: 'He Pretended to Be Broke to Test His Lover' }, data)[0].id, home);
});

test('different films with similar titles, and uncertain matches, stay separate', () => {
  const { data } = fixture(base());
  assert.ok(data.byId.get('other'), '"The Test of Loyalty" is not "The Test of Love"');
  assert.ok(data.byId.get('uncertain'), 'not in a confirmed group: stays its own entry');
  assert.ok(!sameWork({ id: 'snaija-yt-a', type: 'movie', runtime: '97 min' }, { id: 'snaija-yt-b', type: 'movie', runtime: '102 min' }));
  assert.ok(!sameWork({ id: 'snaija-yt-a', type: 'movie', runtime: '168 min', family: 'okiki', channel: 'a' }, { id: 'snaija-yt-b', type: 'movie', runtime: '200 min', family: 'okiki', channel: 'b' }));
});

test('a group only merges members listed with it: a confirmed group never pulls in other entries', () => {
  const b = base(); b.groups = [{ keep: 'max', titles: ['max', 'stage-a'], evidence: 'frames' }];
  const { data } = fixture(b);
  assert.ok(data.byId.get('stage-b'));
  assert.equal(data.alias.get('stage-a'), 'max');
});

test('provider diversity: several YouTube channels are one provider; independent providers counted apart', () => {
  const b = base();
  const { root } = fixture(b);
  execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'coverage.js')], { env: { ...process.env, SNAIJA_ROOT: root }, stdio: 'pipe' });
  const c = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'coverage.json'), 'utf8'));
  assert.equal(c.films.working, 3);
  assert.equal(c.films.sameProviderMulti, 1, 'the merged film has several playable YouTube uploads');
  assert.equal(c.films.twoSources - c.films.twoProviders, 1, 'uploads from two YouTube channels');
  assert.equal(c.films.twoProviders, 0, 'two YouTube channels are still one provider ecosystem');
});

test('provider diversity: a FaithStream stream on the merged film makes two independent providers', () => {
  const b = base();
  b.live = { items: { max: { provider: 'faithstream', checks: [{ at: NOW, result: 'ok' }] } } };
  const { root } = fixture(b);
  execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'coverage.js')], { env: { ...process.env, SNAIJA_ROOT: root }, stdio: 'pipe' });
  const c = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'coverage.json'), 'utf8'));
  assert.equal(c.films.twoProviders, 1);
  assert.equal(c.films.working, 3, 'still three films: providers add streams, not entries');
});
