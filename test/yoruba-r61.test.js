'use strict';

// Round 61: more of the approved Yoruba sources reach the catalogue.
//  - Okiki Tv+ re-uses short titles for different films ("Spiritual (Emi)", "Oko Mi"). Same-name uploads with a
//    different running time were dropped; 20 that match no catalogue upload by frames (not copies) and whose
//    credits differ from the same-name entry are their own entries (data/different-uploads.json, "alone").
//    Okiki Premium TV "EKURO (SHOWING NOW)" is the full film, not a promo.
//  - Saamu Alajo (OAFP TV) was split by year in its titles into 9 series; one series numbered by the uploader's EP
//    number, with every earlier ID redirected and every saved episode key still opening the same video.
//  - Sisi (Femi Adebayo TV): 6-12 minute episodes were below the 12-minute episode floor (channel minEpisodeMinutes).
//  - Jenifa's Diary S19 E6-7 ("The Election Campaign") were caught by the promo skip word "campaign".
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { createServer } = require('../src/server');
const { resolveRequest } = require('../src/engine/matcher');
const { loadData } = require('../src/data');

const DATA = path.join(__dirname, '..', 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const yt = read('youtube.json').titles;
const byId = new Map(yt.map((t) => [t.id, t]));
const moves = read('id-moves.json');
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'r61-episodes.json'), 'utf8'));
const SAAMU = 'snaija-yt-saamu-alajo-latest-2023-yoruba-comedy-series-2023';
const NEW_FILMS = {
  'snaija-yt-ekuro-2024': 'A73-7UmMT38', 'snaija-yt-iyawo-ile-2026-dl1sqx': 'DL1sQXQ7fD4', 'snaija-yt-the-other-side-2026-299tdj': '299tdJ2u6DE',
  'snaija-yt-iyawo-meji-2026-ethpxd': 'etHPXD9TR5c', 'snaija-yt-ife-bi-iku-2026-ze2hch': 'Z_e2hchvNzQ', 'snaija-yt-oju-ori-2026-cdvcek': 'CDvcEk18Tck',
  'snaija-yt-alumutu-2026-ydd2ui': 'ydD2UIl3TcE', 'snaija-yt-iku-de-2026-5nfess': '5nFe_sSKngI', 'snaija-yt-eje-mi-2026-m9xvvh': 'm9xvVHRAzVc',
  'snaija-yt-iyawo-wahala-2026-xtjpsl': 'xTjPsLhosUw', 'snaija-yt-jealousy-ifura-2026-0j9mij': '0-J9MIJpcMs', 'snaija-yt-spiritual-emi-2026-zpicy5': '_ZPicy5hwj8',
  'snaija-yt-spiritual-emi-2026-v8p0ei': 'V8P0EiDr2EE', 'snaija-yt-oko-mi-2026-bdmbir': 'BDmbirJt14k', 'snaija-yt-ekun-iyawo-2026-exvbk0': 'e_XvBK00hko',
  'snaija-yt-oko-mi-2026-glyyhc': 'glYyHCThu0I', 'snaija-yt-ajosepo-2025-7btyq2': '7bTYQ2g10Cs', 'snaija-yt-ajosepo-2025-vecg23': 'VeCg23UVHnc',
  'snaija-yt-oko-ore-mi-2025-tomun5': 'Tomun5oyWso', 'snaija-yt-iyawo-mi-2025-4nrrfa': '4nr-rfAf0A8', 'snaija-yt-rahmon-jago-2025-ywwfi0': 'Y_wwFI0t6a0',
};

test('21 new Yoruba films: one complete upload each, Yoruba, registered to their own upload', () => {
  const reg = read('id-registry.json'); const ids = reg.ids || reg;
  for (const [id, vid] of Object.entries(NEW_FILMS)) {
    const t = byId.get(id);
    assert.ok(t, id);
    assert.equal(t.type, 'movie');
    assert.deepEqual(t.parts.map((p) => p.videoId), [vid], id);
    assert.ok(t.parts[0].minutes >= 60 && !t.partsMissing, id);
    assert.ok(t.languages.includes('yo'), id);
    assert.deepEqual(ids[id].u, [vid]);
  }
  // Held back: famous-name uploads (Oversabi Aunty, Jagun Jagun), a 52-minute "Gen Z Wife", Anike Ami TV's
  // ownership-held Ajumobi / Maso Maro, and 92 frame copies of films already listed.
  const vids = new Set(yt.flatMap((t) => (t.parts || []).map((p) => p.videoId)));
  for (const v of ['T2D9KcNrJmA', '8L8E7dmxeB4', 'E--EGwamibY', 'rq9jWA8__uw', 'y7LuGyxpD7A']) assert.ok(!vids.has(v), v);
});

test('Saamu Alajo is one series in episode order; every earlier ID redirects; saved episode keys open the same video', () => {
  const s = byId.get(SAAMU);
  assert.equal(s.name, 'Saamu Alajo');
  assert.equal(s.episodes.length, 222); // 221 in round 61; EP 245 (its re-upload) added in round 62
  assert.ok(s.episodes.every((e) => e.season === 1));
  const nums = s.episodes.map((e) => e.episode);
  assert.deepEqual(nums, [...nums].sort((a, b) => a - b));
  const at = new Map(s.episodes.map((e) => [`${e.season}:${e.episode}`, e.videoId]));
  for (const [id, season, episode, vid] of OLD.saamu) {
    if (id !== SAAMU) assert.equal(moves[id], SAAMU, id);
    assert.equal(at.get(`${season}:${episode}`), vid, `${id}:${season}:${episode}`);
  }
  assert.equal(yt.filter((t) => t.channelName === 'OAFP TV' && /saamu/i.test(t.name)).length, 1);
});

test('Sisi: four complete seasons (18/23/28/11), earlier episode keys unchanged, premiere entries redirected', () => {
  const s = byId.get('snaija-yt-sisi-2021');
  const per = {}; for (const e of s.episodes) per[e.season] = (per[e.season] || []).concat(e.episode);
  assert.deepEqual(Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.length])), { 1: 18, 2: 23, 3: 28, 4: 11 });
  for (const v of Object.values(per)) assert.deepEqual(v.sort((a, b) => a - b), v.map((_, i) => i + 1));
  const at = new Map(s.episodes.map((e) => [`${e.season}:${e.episode}`, e.videoId]));
  for (const [, season, episode, vid] of OLD.sisi) assert.equal(at.get(`${season}:${episode}`), vid);
  assert.equal(moves['snaija-yt-sisi-3-premiere-2021'], 'snaija-yt-sisi-2021');
  assert.equal(moves['snaija-yt-sisi-4-premiere-2023'], 'snaija-yt-sisi-2021');
});

test('old renumbered IDs (Sisi premieres, Saamu Alajo 2021): the saved S1E1 opens exactly the premiere it was saved for; nothing else under them plays', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const [id, vid, label] of [['snaija-yt-sisi-3-premiere-2021', 'qxMfbN_YnG0', 'Season 3 Episode 1'], ['snaija-yt-sisi-4-premiere-2023', 'M866Jk24L8o', 'Season 4 Episode 1']]) {
      const meta = (await (await fetch(`${base}/meta/series/${id}.json`)).json()).meta;
      assert.equal(meta.id, id);
      assert.deepEqual(meta.videos.map((v) => [v.id, v.title]), [[`${id}:1:1`, label]]);
      const at = async (k) => (await (await fetch(`${base}/stream/series/${id}:${k}.json`)).json()).streams.map((s) => s.ytId);
      assert.deepEqual(await at('1:1'), [vid]);
      assert.deepEqual(await at('1:2'), []);
      assert.ok(!(await at('3:1')).length, 'never a different episode');
    }
    // Old 2021 Saamu Alajo entry: its "episode 1" was a making-of video (now skipped), so it plays nothing rather than
    // the real episode 1; its episodes 195-196 still open the same uploads.
    const old = 'snaija-yt-saamu-alajo-2021';
    const at = async (k) => (await (await fetch(`${base}/stream/series/${old}:${k}.json`)).json()).streams.map((s) => s.ytId);
    assert.deepEqual(await at('1:1'), []);
    assert.deepEqual(await at('1:195'), ['xYsyM1yzPGc']);
    assert.deepEqual(await at('1:196'), ['59wePDdRDkQ']);
  } finally { await new Promise((r) => server.close(r)); }
});

test("Jenifa's Diary season 19 is complete (13 episodes)", () => {
  const s = byId.get('snaija-yt-jenifa-s-diary-2016');
  assert.deepEqual(s.episodes.filter((e) => e.season === 19).map((e) => e.episode).sort((a, b) => a - b), [...Array(13)].map((_, i) => i + 1));
});

test('minEpisodeMinutes keeps short numbered episodes only for channels that set it', () => {
  const ep = (n, min) => ({ id: `v${n}`, title: `Show Season 1 Episode ${n}`, duration: min * 60, created_time: 1.7e9 + n, geoblocking: ['allow'], status: 'published' });
  const vids = [ep(1, 9), ep(2, 10), ep(3, 14)];
  const count = (ch) => (buildTitles({ name: 'X', languages: ['yo'], user: 'U', ...ch }, vids, { idPrefix: 'snaija-yt' }).find((t) => t.type === 'series')?.episodes || []).length;
  assert.equal(count({}), 1);
  assert.equal(count({ minEpisodeMinutes: 5 }), 3);
});

test('in-app playback: new films and old/new episode IDs resolve to their YouTube videos', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await (await fetch(base + p)).json()).streams;
  try {
    for (const [id, vid] of Object.entries(NEW_FILMS)) assert.deepEqual((await get(`/stream/movie/${id}.json`)).map((s) => s.ytId), [vid], id);
    for (const [id, season, episode, vid] of [...OLD.saamu.slice(0, 40), ...OLD.sisi]) {
      assert.ok((await get(`/stream/series/${id}:${season}:${episode}.json`)).some((s) => s.ytId === vid), `${id}:${season}:${episode}`);
    }
    const s = byId.get(SAAMU).episodes.at(-1);
    assert.ok((await get(`/stream/series/${SAAMU}:${s.season}:${s.episode}.json`)).some((x) => x.ytId === s.videoId));
  } finally { await new Promise((r) => server.close(r)); }
});

test('live-provider lookups follow the same episode mapping (never a different episode)', async () => {
  const data = loadData(DATA);
  const r3 = await resolveRequest('series', 'snaija-yt-sisi-3-premiere-2021:1:1', { data });
  assert.equal(r3.id, 'snaija-yt-sisi-2021');
  assert.deepEqual([r3.season, r3.episode], [3, 1]);
  const r4 = await resolveRequest('series', 'snaija-yt-sisi-4-premiere-2023:1:1', { data });
  assert.deepEqual([r4.id, r4.season, r4.episode], ['snaija-yt-sisi-2021', 4, 1]);
  assert.equal(await resolveRequest('series', 'snaija-yt-sisi-3-premiere-2021:1:2', { data }), null);
  assert.equal(await resolveRequest('series', 'snaija-yt-saamu-alajo-2021:1:1', { data }), null);
  const r195 = await resolveRequest('series', 'snaija-yt-saamu-alajo-2021:1:195', { data });
  assert.deepEqual([r195.id, r195.season, r195.episode], ['snaija-yt-saamu-alajo-latest-2023-yoruba-comedy-series-2023', 1, 195]);
});
