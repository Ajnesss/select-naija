'use strict';

// Round 63 (13 Dec 2026, final review): Kunle Afod TV (Alasepe only) and three Yoruba producer channels confirmed by the
// press: Kiitan Bukola TV, Bukky Wright TV, Kira Ogogo TV. Each film is listed by name; everything else is held.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { buildTitles } = require('../scripts/discover-dailymotion');
const { createServer } = require('../src/server');

const DATA = path.join(__dirname, '..', 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const yt = read('youtube.json').titles;
const channels = read('channels.json').channels;
const ch = (n) => channels.find((c) => c.name === n);

const FILMS = {
  'snaija-yt-alasepe-2022': ['UC2Mcq6YxFFRZqdD-ZAOoCuQ', ['34v9cg_Ya1Y'], 'Alasepe'],
  'snaija-yt-oba-adekiitan-2026': ['UCmz1UUMYmBNYEis0eeoBSBA', ['4CpMcayZyjM'], 'Oba Adekiitan'],
  'snaija-yt-tomorrow-ola-2025': ['UCmz1UUMYmBNYEis0eeoBSBA', ['N08B7mNJrHU'], 'Tomorrow (Ola)'],
  'snaija-yt-believers-2025': ['UCmz1UUMYmBNYEis0eeoBSBA', ['dBO2rEdIKG8'], 'Believers'],
  'snaija-yt-frenemy-2025': ['UCmz1UUMYmBNYEis0eeoBSBA', ['sIaqFOswp5s'], 'Frenemy'],
  'snaija-yt-inequality-2025': ['UCmz1UUMYmBNYEis0eeoBSBA', ['cVyi23VT90A'], 'Inequality'],
  // Round 64 correction: only parts 1-2 of the four uploads are listed, labelled incomplete; parts 3 and 4 are held.
  'snaija-yt-omotara-johnson-2008': ['UCIh6_kxIIretSR-pSItZtng', ['KvTnn75LSTg', 'YECBOn-bgvk'], 'Omotara Johnson'],
  'snaija-yt-toriola-2026': ['UCptmwq0EA666xRKwfWM1i4w', ['ruz9iyNYA5w'], 'Toriola'],
};
const CHANNELS = ['UC2Mcq6YxFFRZqdD-ZAOoCuQ', 'UCmz1UUMYmBNYEis0eeoBSBA', 'UCIh6_kxIIretSR-pSItZtng', 'UCptmwq0EA666xRKwfWM1i4w'];

test('exactly the 8 films from these four channels, all Yoruba, parts in order', () => {
  const mine = yt.filter((t) => CHANNELS.includes(t.channel));
  assert.deepEqual(mine.map((t) => t.id).sort(), Object.keys(FILMS).sort());
  for (const t of mine) {
    const [channel, vids, name] = FILMS[t.id];
    assert.equal(t.channel, channel, t.id);
    assert.equal(t.name, name, t.id);
    assert.equal(t.type, 'movie', t.id);
    assert.deepEqual(t.parts.map((p) => p.videoId), vids, t.id);
    assert.deepEqual(t.parts.map((p) => p.part), vids.map((_, i) => i + 1), t.id);
    assert.deepEqual(t.languages, ['yo'], t.id);
    assert.ok(!t.partsMissing && !t.alternates, t.id);
    assert.equal(Boolean(t.incomplete), t.id === 'snaija-yt-omotara-johnson-2008', t.id);
  }
  assert.equal(yt.find((t) => t.id === 'snaija-yt-omotara-johnson-2008').year, 2008);
});

test('held: nine Kunle Afod films, three Kiitan Bukola uploads; their IDs are not live', () => {
  const all = new Set(yt.flatMap((t) => (t.parts || []).map((p) => p.videoId)));
  for (const id of ['_FefeuoeQlg', 'nDKmQDcwW5Y', 'sEr5q-dSF3M', 'xK5xdEa1mSM', 'X-PHE0uVE94', '3NCAXEWrxD0', 'T9Hhu1KLsi8', 'AifM6YWPcnM', 'yP0p8s_39BA', 'mmNX_CH0aa0', 'aT9JBysuuns', '-yBgf9JD2bw',
    'bZGsWQTh90E', 'lYH50B5RrC4', 'TVFFIsVd0bQ', 'tORVERIo05U', 'SgsjQpeaRCw']) assert.ok(!all.has(id), id);
  const reg = read('id-registry.json'); const ids = reg.ids || reg;
  for (const id of ['snaija-yt-sanmori-2025', 'snaija-yt-ajoje-2024', 'snaija-yt-akosejaiye-2026']) assert.equal(ids[id].s, 'gone', id);
  assert.ok(!ids['snaija-yt-esin-baba-2023']);
});

test('channel rules: listed films only; trailers, launches, interviews and held films stay out', () => {
  let n = 0;
  const v = (title, minutes) => ({ id: `c${(n += 1)}`, title, duration: minutes * 60, created_time: 1.75e9 + n * 86400, geoblocking: ['allow'], status: 'published' });
  const names = (name, vids) => buildTitles({ ...ch(name), user: 'C' }, vids, { idPrefix: 'snaija-yt' }).map((t) => [t.name, t.parts.length]);
  assert.deepEqual(names('Kunle Afod TV', [v('Alasepe –Latest Yoruba Movie 2022 Drama Starring Kunle Afod', 99), v('SANMORI - Latest Yoruba Movie 2025 Kunle Afod, Femi Adebayo', 70), v('ILE IMO SEASON 3 EPISODE 21 BATTLE', 70)]), [['Alasepe', 1]]);
  assert.deepEqual(names('Kiitan Bukola TV', [v('TOMORROW (OLA) YORUBA MOVIE 2025 | KIITAN BUKOLA, IBRAHIM CHATTA', 100), v('RIGHT TIME(IGBA TOTO) - Latest Yoruba Movie |Kiitan Bukola', 83), v('Oba Adekiitan & God Fearing Baddie Movie Launch.', 59), v('GOD FEARING BADDIE TRAILER', 1.5)]), [['Tomorrow (Ola)', 1]]);
  assert.deepEqual(names('Bukky Wright TV', [v('Omotara Johnson Part 1 - Latest Yoruba movie 2026 Drama', 118), v('Omotara Johnson Part 2 - Omotara Johnson Part 1 - Latest Yoruba movie 2026 Drama', 92), v('Omotara Johnson Part 3', 40), v('Omotara Johnson Part 4', 75), v('Bukky Wright Interview - The Return of Omotara Johnson', 25)]), [['Omotara Johnson', 2]]);
  assert.deepEqual(names('Kira Ogogo TV', [v('TORIOLA Latest Yoruba Movie 2026. Lanre Adediwura', 72), v('TORIOLA Official Trailer Showing from 20th Nov. 2026', 1.2), v('On behalf of DADDY, we say THANK YOU!!!', 6.7)]), [['Toriola', 1]]);
});

test('every new film plays in-app (its YouTube uploads, in order) and is found by search', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => (await fetch(base + p)).json();
  try {
    for (const [id, [, vids, name]] of Object.entries(FILMS)) {
      assert.deepEqual((await get(`/stream/movie/${id}.json`)).streams.filter((s) => s.ytId).map((s) => s.ytId), vids, id);
      const metas = (await get(`/catalog/movie/snaija-search/search=${encodeURIComponent(name.replace(/[()]/g, ''))}.json`)).metas.map((m) => m.id);
      assert.ok(metas.slice(0, 3).includes(id), `${name}: ${metas.slice(0, 3)}`);
    }
  } finally { await new Promise((r) => server.close(r)); }
});

test('Omotara Johnson is labelled incomplete in its description', async () => {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    const meta = (await (await fetch(`http://127.0.0.1:${server.address().port}/meta/movie/snaija-yt-omotara-johnson-2008.json`)).json()).meta;
    assert.match(meta.description, /^Incomplete: only parts 1 and 2/);
  } finally { await new Promise((r) => server.close(r)); }
});
