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
  // Resolves to the kept film; the reply keeps the requested ID (Nuvio keys saved items and progress on meta.id).
  assert.equal(metaFor('stage-b', data).name, metaFor('max', data).name);
  assert.equal(metaFor('stage-b', data).id, 'stage-b');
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

const { verdict } = require('../scripts/frames');
const fr = (h, sd = 40) => [h, sd];

test('frame rule: two matching frames with runtimes within 2% are required; one frame is never enough', () => {
  const a = [fr('ffff0000ffff0000'), fr('0f0f0f0f0f0f0f0f'), fr('00ff00ff00ff00ff')];
  const twoMatch = [fr('ffff0000ffff0001'), fr('0f0f0f0f0f0f0f0e'), fr('ff00ff00ff00ff00')];
  const oneMatch = [fr('ffff0000ffff0000'), fr('f0f0f0f0f0f0f0f0'), fr('ff00ff00ff00ff00')];
  assert.equal(verdict(a, a, 7200, 7200).result, 'same');
  assert.equal(verdict(a, twoMatch, 7200, 7250).result, 'same');
  assert.equal(verdict(a, oneMatch, 7200, 7200).result, 'one-frame');
  assert.equal(verdict(a, twoMatch, 7200, 7500).result, 'same-frames-runtime-differs', '4% apart: a different cut, investigated, not merged automatically');
});

test('frame rule: blank or flat frames are not evidence; missing frames give no verdict', () => {
  const flat = [fr('0000000000000000', 2), fr('0000000000000000', 3), fr('0000000000000000', 1)];
  assert.equal(verdict(flat, flat, 7200, 7200).result, 'no-evidence', 'two black screens are not the same film');
  assert.equal(verdict([null, null, null], [fr('ffff0000ffff0000'), null, null], 7200, 7200).result, 'no-evidence');
});

test('a reversed false merge keeps every video: each restored film returns only its own streams, search finds both', async () => {
  const b = base();
  b.titles.push(
    film('snaija-yt-ihs-uchenna', 'In Her Shoes', 'Uchenna Mbunabo Tv', ['u-ihs'], { year: 2023, parts: [{ part: 1, videoId: 'u-ihs', minutes: 127 }] }),
    film('snaija-yt-ihs-max', 'In Her Shoes', 'AFOREVO MAX TV', ['m-ihs'], { year: 2026, parts: [{ part: 1, videoId: 'm-ihs', minutes: 130 }] }),
  );
  b.health['u-ihs'] = ok(7620); b.health['m-ihs'] = ok(7800);
  const { data } = fixture(b);
  assert.ok(data.byId.get('snaija-yt-ihs-uchenna') && data.byId.get('snaija-yt-ihs-max'), 'same name, 127 vs 130 min: two films');
  assert.deepEqual((await buildStreams('movie', 'snaija-yt-ihs-uchenna', data, { fallback: false })).map((s) => s.ytId), ['u-ihs']);
  assert.deepEqual((await buildStreams('movie', 'snaija-yt-ihs-max', data, { fallback: false })).map((s) => s.ytId), ['m-ihs']);
  const ids = new Set(data.allLinks.map((l) => l.ytId));
  assert.ok(ids.has('u-ihs') && ids.has('m-ihs'), 'no video ID lost');
  const found = queryCatalog('movie', 'snaija-search', { search: 'In Her Shoes' }, data).map((m) => m.id).sort();
  assert.deepEqual(found, ['snaija-yt-ihs-max', 'snaija-yt-ihs-uchenna']);
});

test('different films with the same name from the same channel stay separate entries', () => {
  const b = base();
  b.titles.push(film('snaija-yt-rs-1', 'Royal Storm', 'Nollywoodpicturestv', ['rs1'], { year: 2015 }), film('snaija-yt-rs-2', 'Royal Storm', 'Nollywoodpicturestv', ['rs2'], { year: 2016 }));
  b.health.rs1 = ok(); b.health.rs2 = ok();
  const { data } = fixture(b);
  assert.ok(data.byId.get('snaija-yt-rs-1') && data.byId.get('snaija-yt-rs-2'));
  assert.equal(data.mergeLog.length, 0);
});

test('old entry IDs replaced by a re-parse keep working (data/id-moves.json)', async () => {
  const b = base();
  const { dir } = fixture(b);
  fs.writeFileSync(path.join(dir, 'id-moves.json'), JSON.stringify({ 'snaija-yt-who-owns-the-child-1-malik-milton-2020': 'max' }));
  // The old ID's own upload (registry) is now held by the kept film: the redirect is served.
  fs.writeFileSync(path.join(dir, 'id-registry.json'), JSON.stringify({ ids: { 'snaija-yt-who-owns-the-child-1-malik-milton-2020': { s: 'moved', to: 'max', u: ['s1b'] } } }));
  const data = loadData(dir);
  assert.equal(metaFor('snaija-yt-who-owns-the-child-1-malik-milton-2020', data).name, 'The Test of Love');
  assert.equal(metaFor('snaija-yt-who-owns-the-child-1-malik-milton-2020', data).id, 'snaija-yt-who-owns-the-child-1-malik-milton-2020');
  assert.deepEqual((await buildStreams('movie', 'snaija-yt-who-owns-the-child-1-malik-milton-2020', data, { fallback: false })).map((s) => s.ytId).sort(), ['m1', 's1', 's1b']);
});

const { crossChannelClass } = require('../scripts/frames');

test('cross-channel re-uploads: two distinctive frames are required; generic or single frames never merge', () => {
  assert.equal(crossChannelClass({ close: 2, distinct: 2, runtimePct: 0.3, castConflict: false }), 'same');
  assert.equal(crossChannelClass({ close: 3, distinct: 2, runtimePct: 4.1, castConflict: false }), 'cut');
  assert.equal(crossChannelClass({ close: 2, distinct: 1, runtimePct: 0.2, castConflict: false }), 'unable', 'one of the two frames is generic footage');
  assert.equal(crossChannelClass({ close: 2, distinct: 2, runtimePct: 0.2, castConflict: true }), 'unable', 'frames and credits disagree: left apart');
  assert.equal(crossChannelClass({ close: 1, distinct: 1, runtimePct: 0.1, castConflict: true }), 'different');
  assert.equal(crossChannelClass({ close: 1, distinct: 1, runtimePct: 0.1, castConflict: false, poster: 3 }), 'likely');
  assert.equal(crossChannelClass({ close: 0, distinct: 0, runtimePct: 0.1, castConflict: false, poster: 0 }), 'unable', 'a matching poster alone proves nothing');
});

test('a cross-channel merge keeps the AFOREVO MAX title, every upload, and the Nigerian Movies Plus title as a search alias', async () => {
  const b = base();
  b.titles.push(
    film('snaija-yt-nmp-zara', 'Zara: The Powerful Ghost of My Daughter Came to Save Me', 'Nigerian Movies Plus', ['z-nmp']),
    film('snaija-yt-max-zara', 'The Maid Who Became a Bride', 'AFOREVO MAX TV', ['z-max']),
    film('snaija-yt-nmp-zara-2', 'Zara 2: The Ghost Returns', 'Nigerian Movies Plus', ['z-seq']),
  );
  b.health['z-nmp'] = ok(); b.health['z-max'] = ok(); b.health['z-seq'] = ok();
  b.groups.push({ keep: 'snaija-yt-max-zara', titles: ['snaija-yt-max-zara', 'snaija-yt-nmp-zara'], evidence: 'frames' });
  const { data } = fixture(b);
  assert.equal(data.alias.get('snaija-yt-nmp-zara'), 'snaija-yt-max-zara');
  assert.deepEqual((await buildStreams('movie', 'snaija-yt-max-zara', data, { fallback: false })).map((s) => s.ytId).sort(), ['z-max', 'z-nmp']);
  assert.equal(queryCatalog('movie', 'snaija-search', { search: 'Zara: The Powerful Ghost of My Daughter Came to Save Me' }, data)[0].id, 'snaija-yt-max-zara');
  assert.ok(data.byId.get('snaija-yt-nmp-zara-2'), 'the sequel is not part of the group: stays its own film');
  assert.deepEqual((await buildStreams('movie', 'snaija-yt-nmp-zara', data, { fallback: false })).map((s) => s.ytId).sort(), ['z-max', 'z-nmp'], 'old ID still works');
});
