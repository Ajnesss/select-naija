// Catalogue ID continuity (scripts/id-continuity.js, research/r46-id-continuity.md). Nuvio saves a film by its ID and
// asks for exactly that ID later, so a saved ID must keep opening the same film, and never a different one.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { carryIds, continuityStep, assertContinuity } = require('../scripts/id-continuity');
const { loadData } = require('../src/data');
const { metaFor } = require('../src/catalog');
const { buildStreams } = require('../src/streams');

const root = path.join(__dirname, '..');
const NOW = new Date().toISOString();
const day = (s) => Date.parse(s) / 1000;
const up = (id, title, sec, date) => ({ id, title, duration: sec, created_time: day(date), description: '', definition: 'hd' });

// The real Nomakueyo uploads (Sylvester Uwadiae TV, data/youtube-videos.json at 1b30424).
const P1 = up('MkwF_OULbGA', 'NOMAKUEYO [PART 1] - LATEST BENIN MOVIES 2025', 2858, '2025-07-18');
const P2 = up('q4JEi2S5mDc', 'NOMAKUEYO [PART 2] - LATEST BENIN MOVIES 2025', 2432, '2025-07-20');
const P3 = up('D0Or3O33vCo', 'NOMAKUEYO [PART 3] Final - LATEST BENIN MOVIES 2025', 1910, '2025-07-21');
const TWO = up('1WJEde4lZ0o', 'NOMAKUEYO [2IN1] LATEST BENIN MOVIES 2025', 6895, '2025-12-25');
const COMPLETE = up('S_Oz7c1mHVs', 'NOMAKUEYO [COMPLETE BENIN MOVIE]', 6895, '2026-12-02');
const SYL = { name: 'Sylvester Uwadiae TV', user: 'UCsylvester', platform: 'youtube', languages: ['en'] };

const ytBuild = (channel, videos, keep) => buildTitles(channel, videos, { idPrefix: 'snaija-yt', keepPrimary: keep })
  .map((t) => ({ ...t, channelName: channel.name }));
const dmBuild = (channel, videos) => buildTitles(channel, videos);
const keepOf = (titles) => new Set(titles.filter((t) => t.type === 'movie').flatMap((t) => t.parts.map((p) => p.videoId)));

// A data folder for the server code and the continuity step.
function dataDir({ titles = [], dm = [], moves = {}, registry = { ids: {} }, groups = [], different = [], health = null }) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'snaija-ids-')), 'data'); fs.mkdirSync(dir);
  const w = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o));
  w('catalogue.json', { titles: [] }); w('links.json', { links: [] }); w('channels.json', { channels: [] });
  w('providers.json', { providers: [{ id: 'youtube', name: 'YouTube', access: 'free', kind: 'youtube' }, { id: 'dailymotion', name: 'Dailymotion', access: 'free', kind: 'dailymotion' }] });
  w('youtube.json', { titles }); w('dailymotion.json', { titles: dm }); w('id-moves.json', moves); w('id-registry.json', registry);
  w('same-film.json', { groups }); w('different-uploads.json', { uploads: different });
  const ok = (s = 6895) => ({ api: 'ok', checkedAt: NOW, lastOkAt: NOW, checks: [true], seconds: s, definition: 'hd' });
  const vids = [...titles, ...dm].flatMap((t) => [...(t.parts || []), ...(t.alternates || []).flatMap((a) => a.parts), ...(t.episodes || [])].map((p) => p.videoId));
  w('youtube-health.json', { videos: health || Object.fromEntries(vids.map((v) => [v, ok()])) });
  return dir;
}
const read = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

// One scheduled YouTube rebuild, as discover-youtube.js main() does it: build, settle IDs, write.
function ytRebuild(dir, channel, videos) {
  const previous = read(dir, 'youtube.json').titles;
  const next = ytBuild(channel, videos, keepOf(previous));
  const step = continuityStep(previous, next, { prefix: 'snaija-yt-', dataDir: dir, available: new Set(videos.map((v) => v.id)), builtChannels: new Set([channel.user]) });
  fs.writeFileSync(path.join(dir, 'youtube.json'), JSON.stringify({ titles: next }));
  step.commit();
  return { next, step };
}

function nomakueyoBefore() {
  const titles = ytBuild(SYL, [P1, P2, P3, TWO, COMPLETE]);
  const dir = dataDir({ titles });
  continuityStep([], titles, { prefix: 'snaija-yt-', dataDir: dir }).commit(); // register the IDs as first issued
  return { dir, titles };
}

test('1. Nomakueyo keeps snaija-yt-nomakueyo-2025 after its backup upload is promoted', () => {
  const { dir, titles } = nomakueyoBefore();
  assert.ok(titles.some((t) => t.id === 'snaija-yt-nomakueyo-2025'));
  const { next } = ytRebuild(dir, SYL, [COMPLETE]); // the channel deleted the parts and the 2IN1 upload
  assert.deepStrictEqual(next.map((t) => t.id), ['snaija-yt-nomakueyo-2025']);
  assert.deepStrictEqual(next[0].parts.map((p) => p.videoId), [COMPLETE.id]);
});

test('2. the saved old ID returns the right film and its stream, also when a redirect is needed (two entries joined)', async () => {
  const { dir } = nomakueyoBefore();
  ytRebuild(dir, SYL, [COMPLETE]);
  let data = loadData(dir);
  assert.strictEqual(metaFor('snaija-yt-nomakueyo-2025', data).name, 'Nomakueyo');
  assert.deepStrictEqual((await buildStreams('movie', 'snaija-yt-nomakueyo-2025', data, { fallback: false })).map((s) => s.ytId), [COMPLETE.id]);
  // A forced new ID: two entries the channel had apart become one; the one that does not keep its ID is redirected.
  const a = { id: 'snaija-yt-a-2025', type: 'movie', name: 'A', channel: 'UCx', channelName: 'X', languages: ['en'], parts: [{ part: 1, videoId: 'va1', minutes: 60 }, { part: 2, videoId: 'va2', minutes: 60 }] };
  const b = { id: 'snaija-yt-a-part-2-2025', type: 'movie', name: 'A Part 2', channel: 'UCx', channelName: 'X', languages: ['en'], parts: [{ part: 1, videoId: 'va2', minutes: 60 }] };
  const joined = { ...a, parts: a.parts.map((p) => ({ ...p })) };
  const dir2 = dataDir({ titles: [a, b] });
  continuityStep([], [a, b], { prefix: 'snaija-yt-', dataDir: dir2 }).commit();
  const step = continuityStep([a, b], [joined], { prefix: 'snaija-yt-', dataDir: dir2, builtChannels: new Set(['UCx']) });
  assert.deepStrictEqual(step.moves, { 'snaija-yt-a-part-2-2025': 'snaija-yt-a-2025' });
  fs.writeFileSync(path.join(dir2, 'youtube.json'), JSON.stringify({ titles: [joined] })); step.commit();
  data = loadData(dir2);
  assert.strictEqual(metaFor('snaija-yt-a-part-2-2025', data).name, 'A');
  assert.deepStrictEqual((await buildStreams('movie', 'snaija-yt-a-part-2-2025', data, { fallback: false })).map((s) => s.ytId).sort(), ['va1', 'va2']);
});

test('3. a reply to an old saved ID keeps that ID (movies and series episodes)', async () => {
  const film = { id: 'snaija-yt-new-2026', type: 'movie', name: 'New', channel: 'UCx', channelName: 'X', languages: ['en'], parts: [{ part: 1, videoId: 'v1', minutes: 90 }] };
  const show = { id: 'snaija-yt-show-2026', type: 'series', name: 'Show', channel: 'UCx', channelName: 'X', languages: ['en'], episodes: [{ season: 1, episode: 1, videoId: 'e1', minutes: 30 }, { season: 1, episode: 2, videoId: 'e2', minutes: 30 }], videos: [{ season: 1, episode: 1, title: 'Episode 1' }, { season: 1, episode: 2, title: 'Episode 2' }] };
  const dir = dataDir({ titles: [film, show], moves: { 'snaija-yt-old-2025': 'snaija-yt-new-2026', 'snaija-yt-show-old-2025': 'snaija-yt-show-2026' },
    registry: { ids: { 'snaija-yt-old-2025': { s: 'moved', u: ['v1'] }, 'snaija-yt-show-old-2025': { s: 'moved', u: ['e1'] } } } });
  const data = loadData(dir);
  assert.strictEqual(metaFor('snaija-yt-old-2025', data).id, 'snaija-yt-old-2025');
  assert.strictEqual(metaFor('snaija-yt-new-2026', data).id, 'snaija-yt-new-2026');
  const meta = metaFor('snaija-yt-show-old-2025', data);
  assert.strictEqual(meta.id, 'snaija-yt-show-old-2025');
  assert.deepStrictEqual(meta.videos.map((v) => v.id), ['snaija-yt-show-old-2025:1:1', 'snaija-yt-show-old-2025:1:2']);
  assert.deepStrictEqual((await buildStreams('series', 'snaija-yt-show-old-2025:1:2', data, { fallback: false })).map((s) => s.ytId), ['e2']);
});

test('4. the uncertain Nomakueyo 2IN1 entry gets no redirect (no shared upload; frames uncertain)', () => {
  const { dir, titles } = nomakueyoBefore();
  const twoId = titles.find((t) => t.parts.some((p) => p.videoId === TWO.id)).id;
  const { step } = ytRebuild(dir, SYL, [COMPLETE]);
  assert.strictEqual(step.moves[twoId], undefined);
  assert.strictEqual(step.accounted[twoId], 'removed by the channel');
  assert.strictEqual(metaFor(twoId, loadData(dir)), null);
  assert.strictEqual(read(dir, 'id-registry.json').ids[twoId].s, 'gone');
});

test('5. sequels stay apart: removing "X" never redirects it to "X 2" and never hands "X 2" its ID', () => {
  const ch = { name: 'C', user: 'UCc', platform: 'youtube', languages: ['en'] };
  const one = up('x1aaaaaaaaa', 'MAMA GOLD - Latest Nollywood Movie', 5400, '2025-01-01');
  const two = up('x2aaaaaaaaa', 'MAMA GOLD 2 - Latest Nollywood Movie', 5400, '2025-02-01');
  const titles = ytBuild({ ...ch, family: undefined }, [one, two]);
  const dir = dataDir({ titles });
  continuityStep([], titles, { prefix: 'snaija-yt-', dataDir: dir }).commit();
  const ids = titles.map((t) => t.id);
  const { next, step } = ytRebuild(dir, ch, [two]);
  assert.ok(ids.every((id) => !Object.values(step.moves).includes(id) || next.some((n) => n.id === id)));
  for (const id of ids) if (!next.some((n) => n.id === id)) assert.strictEqual(step.moves[id], undefined, `${id} must not redirect to the sequel`);
  assert.deepStrictEqual(next.map((n) => n.id).sort(), titles.filter((t) => t.parts.some((p) => p.videoId === two.id)).map((t) => t.id));
});

test('6. same-name films: removing one does not move the other\'s "-2" ID; an issued ID is never reused for another film', () => {
  const mk = (id, ch, v) => ({ id, type: 'movie', name: 'Woman King', channel: ch, channelName: ch, languages: ['en'], parts: [{ part: 1, videoId: v, minutes: 120 }] });
  const before = [mk('snaija-yt-woman-king-2026', 'UCa', 'va'), mk('snaija-yt-woman-king-2026-2', 'UCb', 'vb')];
  const registry = { ids: {} };
  carryIds([], before.map((t) => ({ ...t })), { registry, prefix: 'snaija-yt-' });
  // Channel A deleted its film; channel B's film is computed as the plain ID again.
  const next = [mk('snaija-yt-woman-king-2026', 'UCb', 'vb')];
  const r = carryIds(before, next, { registry, prefix: 'snaija-yt-', available: new Set(['vb']), builtChannels: new Set(['UCa', 'UCb']) });
  assert.strictEqual(next[0].id, 'snaija-yt-woman-king-2026-2', 'B keeps its own ID');
  assert.strictEqual(r.moves['snaija-yt-woman-king-2026'], undefined, 'A is not redirected to B');
  // Later a third, different film computes the plain ID: it gets a new one, the old ID stays A's.
  const later = [next[0], mk('snaija-yt-woman-king-2026', 'UCc', 'vc')];
  carryIds(next, later, { registry, prefix: 'snaija-yt-' });
  assert.strictEqual(later[1].id, 'snaija-yt-woman-king-2026-3');
  assert.ok(!later.some((t) => t.id === 'snaija-yt-woman-king-2026'));
  // A's film coming back (same upload) gets its own ID back.
  const back = [later[0], later[1], mk('snaija-yt-woman-king-2026', 'UCa', 'va')];
  carryIds(later, back, { registry, prefix: 'snaija-yt-' });
  assert.strictEqual(back[2].id, 'snaija-yt-woman-king-2026');
});

test('7. a split: no piece keeps the old ID (a piece may lack the rest of the film); no redirect; the ID is reserved and recorded for review', () => {
  // The real pattern (Two Lives Season, 12-29 Nov): the old entry counted the "7&8 Final" upload as part 4; a rule fix
  // moved it to its own entry, so the main piece now lacks the ending.
  const pt = (videoId, part) => ({ part, videoId, minutes: 30 });
  const old = { id: 'snaija-yt-two-lives-season-2022', type: 'movie', name: 'Two Lives Season', channel: 'UCx', parts: [pt('t1', 1), pt('t2', 2), pt('t3', 3), pt('t78', 4)] };
  const main = { id: 'snaija-yt-two-lives-season-2022', type: 'movie', name: 'Two Lives', channel: 'UCx', parts: [pt('t1', 1), pt('t2', 2), pt('t3', 3), pt('t4', 4)] };
  const fin = { id: 'snaija-yt-two-lives-7-8-final-2022', type: 'movie', name: 'Two Lives 7-8 Final', channel: 'UCx', parts: [pt('t78', 1)] };
  const registry = { ids: {} };
  const r = carryIds([old], [main, fin], { registry, prefix: 'snaija-yt-', builtChannels: new Set(['UCx']) });
  assert.notStrictEqual(main.id, 'snaija-yt-two-lives-season-2022', 'the main piece computed the old ID but may not take it');
  assert.strictEqual(fin.id, 'snaija-yt-two-lives-7-8-final-2022');
  assert.deepStrictEqual(r.moves, {});
  assert.match(r.accounted['snaija-yt-two-lives-season-2022'], /^review/);
  assert.strictEqual(registry.ids['snaija-yt-two-lives-season-2022'].s, 'gone');
  // A series whose episodes all stay together keeps its ID.
  const ep = (videoId, episode) => ({ season: 1, episode, videoId, minutes: 40 });
  const s1 = { id: 'snaija-yt-show-2022', type: 'series', name: 'Show', channel: 'UCx', episodes: [ep('e1', 1), ep('e2', 2)] };
  const s2 = { ...s1, id: 'snaija-yt-show-renamed-2022', episodes: [ep('e1', 1), ep('e2', 2), ep('e3', 3)] };
  carryIds([s1], [s2], { registry: { ids: {} }, prefix: 'snaija-yt-' });
  assert.strictEqual(s2.id, 'snaija-yt-show-2022');
});

test('8. two old entries joined into one: one keeps its ID, the other redirects; old uploads elsewhere make it ambiguous (no redirect)', () => {
  const mk = (id, parts) => ({ id, type: 'movie', name: id, channel: 'UCx', parts: parts.map((v, i) => ({ part: i + 1, videoId: v, minutes: 50 })) });
  const r = carryIds([mk('snaija-yt-a', ['p1']), mk('snaija-yt-b', ['p2'])], [mk('snaija-yt-ab', ['p1', 'p2'])], { registry: { ids: {} }, prefix: 'snaija-yt-' });
  assert.deepStrictEqual(r.moves, { 'snaija-yt-b': 'snaija-yt-a' });
  // Uploads spread over two entries and the old main upload gone: neither keeps the ID, no redirect, recorded for review.
  const registry = { ids: {} };
  const amb = carryIds([mk('snaija-yt-c', ['q0', 'q1', 'q2'])], [mk('snaija-yt-q1', ['q1']), mk('snaija-yt-q2', ['q2'])], { registry, prefix: 'snaija-yt-', builtChannels: new Set(['UCx']) });
  assert.deepStrictEqual(amb.titles.map((t) => t.id), ['snaija-yt-q1', 'snaija-yt-q2']);
  assert.deepStrictEqual(amb.moves, {});
  assert.match(amb.accounted['snaija-yt-c'], /^review/);
  assert.strictEqual(registry.ids['snaija-yt-c'].s, 'gone');
});

test('9. a redirect stops working when its target no longer holds a recognised upload of the old film', () => {
  const film = (v) => ({ id: 'snaija-yt-target-2026', type: 'movie', name: 'Target', channel: 'UCx', channelName: 'X', languages: ['en'], parts: [{ part: 1, videoId: v, minutes: 90 }] });
  const registry = { ids: { 'snaija-yt-old-2025': { s: 'moved', to: 'snaija-yt-target-2026', u: ['v-old'] } } };
  const moves = { 'snaija-yt-old-2025': 'snaija-yt-target-2026' };
  assert.ok(metaFor('snaija-yt-old-2025', loadData(dataDir({ titles: [film('v-old')], moves, registry }))));
  const data = loadData(dataDir({ titles: [film('v-other')], moves, registry }));
  assert.strictEqual(metaFor('snaija-yt-old-2025', data), null, 'no film rather than a wrong one');
  assert.strictEqual(data.rejectedMoves[0].from, 'snaija-yt-old-2025');
  // No record of the old ID's uploads: not served either.
  assert.strictEqual(metaFor('snaija-yt-old-2025', loadData(dataDir({ titles: [film('v-old')], moves }))), null);
  // A frame-confirmed copy (same-film group, evidence=frames) counts as recognised.
  const groups = [{ titles: ['snaija-yt-old-2025', 'snaija-yt-target-2026'], evidence: 'frames', pinned: { 'snaija-yt-old-2025': ['v-old'], 'snaija-yt-target-2026': ['v-other'] } }];
  assert.ok(metaFor('snaija-yt-old-2025', loadData(dataDir({ titles: [film('v-other')], moves, registry, groups }))));
});

test('10. an upload declared a different film never carries an ID or a redirect', () => {
  const mk = (id, v) => ({ id, type: 'movie', name: id, channel: 'UCx', parts: [{ part: 1, videoId: v, minutes: 90 }] });
  const before = [{ ...mk('snaija-yt-love-2025', 'l1'), alternates: [{ label: 'another upload', parts: [{ part: 1, videoId: 'l2', minutes: 90 }] }] }];
  const next = [mk('snaija-yt-love-2025-2', 'l2')];
  const r = carryIds(before, next, { registry: { ids: {} }, prefix: 'snaija-yt-', different: new Set(['snaija-yt-love-2025|l2']), builtChannels: new Set(['UCx']), available: new Set(['l2']) });
  assert.strictEqual(next[0].id, 'snaija-yt-love-2025-2');
  assert.strictEqual(r.moves['snaija-yt-love-2025'], undefined);
});

test('11. a rebuild fails safely: an ID that would disappear unaccounted, or be used twice, stops the build before anything is written', () => {
  assert.throws(() => assertContinuity(['a', 'b'], ['a'], {}, {}), /disappear unaccounted/);
  assert.throws(() => assertContinuity(['a'], ['a', 'a'], {}, {}), /share an ID/);
  assert.throws(() => assertContinuity(['a', 'b'], ['a'], { b: 'gone' }, {}), /not live/);
  assert.doesNotThrow(() => assertContinuity(['a', 'b', 'c'], ['a'], { b: 'a' }, { c: 'removed by the channel' }));
  // A missing registry stops the build instead of starting again from nothing.
  const dir = dataDir({}); fs.unlinkSync(path.join(dir, 'id-registry.json'));
  assert.throws(() => continuityStep([], [], { prefix: 'snaija-yt-', dataDir: dir }), /missing/);
  // Both builds settle IDs before their first write.
  for (const f of ['discover-youtube.js', 'discover-dailymotion.js']) {
    const src = fs.readFileSync(path.join(root, 'scripts', f), 'utf8');
    const main = src.slice(src.indexOf('async function main'));
    assert.ok(main.indexOf('continuityStep(') > 0 && main.indexOf('continuityStep(') < main.indexOf('fs.writeFileSync(OUT'), `${f}: IDs settled before writing`);
    assert.ok(!/uniqueIds\(result\.titles\)/.test(main), `${f}: no renaming after continuity`);
  }
});

test('11b. the stored catalogue obeys continuity: every listed ID is registered live, every registered live ID is listed, every redirect target is registered', () => {
  const reg = JSON.parse(fs.readFileSync(path.join(root, 'data', 'id-registry.json'), 'utf8')).ids;
  const listed = new Set(['youtube.json', 'dailymotion.json'].flatMap((f) => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8')).titles.map((t) => t.id)));
  const missing = [...listed].filter((id) => reg[id]?.s !== 'live');
  assert.deepStrictEqual(missing.slice(0, 5), [], `${missing.length} listed IDs not registered live`);
  const stale = Object.entries(reg).filter(([id, r]) => r.s === 'live' && !listed.has(id)).map(([id]) => id);
  assert.deepStrictEqual(stale.slice(0, 5), [], `${stale.length} registered live IDs are no longer listed and not accounted for`);
  const moves = JSON.parse(fs.readFileSync(path.join(root, 'data', 'id-moves.json'), 'utf8'));
  for (const [from, to] of Object.entries(moves)) assert.ok(reg[to] || !/^snaija-(yt|dm)-/.test(to), `${from} → ${to}: target never issued`);
});

test('12. rebuilds are stable, and the Dailymotion build keeps IDs the same way', () => {
  const titles = ytBuild(SYL, [P1, P2, P3, TWO, COMPLETE]);
  const again = ytBuild(SYL, [P1, P2, P3, TWO, COMPLETE]);
  carryIds(titles, again, { registry: { ids: {} }, prefix: 'snaija-yt-' });
  assert.deepStrictEqual(again.map((t) => t.id), titles.map((t) => t.id));
  // Dailymotion: the same promotion keeps the ID through the scheduled build's step.
  const dm = { name: 'D', user: 'dmuser', platform: 'dailymotion', languages: ['en'] };
  const dmv = (id, title, sec, date) => ({ ...up(id, title, sec, date), id });
  const before = dmBuild(dm, [dmv('xa1', 'IJE AWELE PART 1 2024', 3000, '2024-03-01'), dmv('xa2', 'IJE AWELE PART 2 2024', 3000, '2024-03-02'), dmv('xa9', 'IJE AWELE [COMPLETE MOVIE]', 6000, '2026-05-01')]);
  const dir = dataDir({ dm: before });
  continuityStep([], before, { prefix: 'snaija-dm-', dataDir: dir }).commit();
  const after = dmBuild(dm, [dmv('xa9', 'IJE AWELE [COMPLETE MOVIE]', 6000, '2026-05-01')]);
  assert.notStrictEqual(after[0].id, before[0].id, 'without continuity the ID would change');
  continuityStep(before, after, { prefix: 'snaija-dm-', dataDir: dir, available: new Set(['xa9']), builtChannels: new Set(['dmuser']) }).commit();
  assert.strictEqual(after[0].id, before[0].id);
  // The two catalogue files share one registry without touching each other's IDs.
  const reg = read(dir, 'id-registry.json').ids;
  assert.ok(Object.keys(reg).every((id) => id.startsWith('snaija-dm-')));
});

test('the 0.24.0 films and the live catalogue keep their IDs through a rebuild from the stored uploads', () => {
  const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles;
  const sample = yt.filter((t) => ['MRLATINTV', 'ANIKE AMI TV', 'Sylvester Uwadiae TV'].includes(t.channelName));
  const next = JSON.parse(JSON.stringify(sample)).map((t) => ({ ...t, id: `${t.id}-recomputed` }));
  carryIds(sample, next, { registry: { ids: {} }, prefix: 'snaija-yt-' });
  assert.deepStrictEqual(next.map((t) => t.id), sample.map((t) => t.id));
});

test('register failures are loud, never silent: a truncated or missing register stops a reload (previous data kept) and a build', () => {
  const film = { id: 'snaija-yt-target-2026', type: 'movie', name: 'Target', channel: 'UCx', channelName: 'X', languages: ['en'], parts: [{ part: 1, videoId: 'v-old', minutes: 90 }] };
  const dir = dataDir({ titles: [film], moves: { 'snaija-yt-old-2025': 'snaija-yt-target-2026' }, registry: { ids: { 'snaija-yt-old-2025': { s: 'moved', u: ['v-old'] } } } });
  assert.ok(metaFor('snaija-yt-old-2025', loadData(dir)));
  const file = path.join(dir, 'id-registry.json');
  const good = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, good.slice(0, Math.floor(good.length / 2))); // truncated
  assert.throws(() => loadData(dir), /id-registry\.json/);
  assert.throws(() => continuityStep([], [], { prefix: 'snaija-yt-', dataDir: dir }));
  fs.unlinkSync(file);
  assert.throws(() => loadData(dir), /id-registry\.json/);
  // Writes go through a temporary file and a rename: no partial file, no leftovers.
  fs.writeFileSync(file, good);
  continuityStep([film], [film], { prefix: 'snaija-yt-', dataDir: dir }).commit();
  assert.deepStrictEqual(fs.readdirSync(dir).filter((f) => f.includes('.tmp-')), []);
  JSON.parse(fs.readFileSync(file, 'utf8'));
});

test('the 11 unverified older merges are separate again; only frame-confirmed groups merge; series need verified episodes', () => {
  const data = loadData(path.join(root, 'data'));
  const pairs = [
    ['snaija-yt-oba-aderinwale-2026', 'snaija-yt-oba-aderinwale-2025'], ['snaija-yt-aje-ilu-2026', 'snaija-yt-aje-ilu-2025'],
    ['snaija-yt-ona-eburu-2026', 'snaija-yt-ona-eburu-2024'], ['snaija-yt-pelewura-2026', 'snaija-yt-pelewura-2023'],
    ['snaija-yt-ayogo-2026', 'snaija-yt-ayogo-2025'], ['snaija-yt-in-her-head-2026-2', 'snaija-yt-in-her-head-2026'],
    ['snaija-yt-perfect-match-2026-2', 'snaija-yt-perfect-match-2026'], ['snaija-yt-partial-blindness-2026-2', 'snaija-yt-partial-blindness-2026'],
    ['snaija-yt-muna-onye-2015', 'snaija-dm-muna-onye-2018'], ['snaija-yt-gidan-danger-2021-2', 'snaija-yt-gidan-danger-2021'],
    ['snaija-yt-ana-barin-halak-2021-2', 'snaija-yt-ana-barin-halak-2021'],
  ];
  for (const [a, b] of pairs) {
    assert.ok(data.byId.has(a) && data.byId.has(b), `${a} and ${b} both listed`);
    assert.ok(!data.alias.has(a) && !data.alias.has(b), `${a} not merged`);
    assert.strictEqual(metaFor(a, data).name, data.byId.get(a).name);
  }
  // Each entry offers only its own uploads: no Sani Danja Tv episode is offered as a backup for 2EFFECT's Gidan Danger.
  const own = (id) => new Set(data.allLinks.filter((l) => l.titleId === id).map((l) => l.id));
  const sani = own('snaija-yt-gidan-danger-2021-2'); const effect = own('snaija-yt-gidan-danger-2021');
  assert.ok(sani.size > 0 && effect.size > 0);
  assert.ok(![...sani].some((l) => effect.has(l)));
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles.find((t) => t.id === 'snaija-yt-gidan-danger-2021-2');
  for (const e of raw.episodes) assert.ok(!effect.has(`yt:${e.videoId}`), `Sani Danja S${e.season}E${e.episode} not offered on the 2EFFECT entry`);
  // A cast-based group, or a series group without verified episodes, no longer merges.
  const film = (id, v, extra = {}) => ({ id, type: 'movie', name: id, channel: 'UCx', channelName: 'X', languages: ['en'], parts: [{ part: 1, videoId: v, minutes: 90 }], ...extra });
  const show = (id, v) => ({ id, type: 'series', name: 'Show', channel: id, channelName: id, languages: ['ha'], episodes: [{ season: 1, episode: 1, videoId: v, minutes: 40 }], videos: [{ season: 1, episode: 1 }] });
  const d1 = loadData(dataDir({ titles: [film('snaija-yt-a', 'va'), film('snaija-yt-b', 'vb')], groups: [{ titles: ['snaija-yt-a', 'snaija-yt-b'], evidence: 'cast+synopsis' }] }));
  assert.ok(d1.byId.has('snaija-yt-a') && d1.byId.has('snaija-yt-b'));
  const d2 = loadData(dataDir({ titles: [show('snaija-yt-s1', 'e1'), show('snaija-yt-s2', 'e2')], groups: [{ titles: ['snaija-yt-s1', 'snaija-yt-s2'], evidence: 'frames' }] }));
  assert.ok(d2.byId.has('snaija-yt-s1') && d2.byId.has('snaija-yt-s2'), 'series group without verified episodes stays apart');
  const d3 = loadData(dataDir({ titles: [film('snaija-yt-a', 'va'), film('snaija-yt-b', 'vb')], groups: [{ titles: ['snaija-yt-a', 'snaija-yt-b'], evidence: 'frames' }] }));
  assert.strictEqual(d3.alias.get('snaija-yt-b'), 'snaija-yt-a', 'a frame-confirmed group still merges');
});
