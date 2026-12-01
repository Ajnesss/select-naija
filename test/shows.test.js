'use strict';

// wapTV-style sitcoms whose weekly episodes are named by story ("shows" channel rule), plus the quote-casing fix and
// the keepFilms exception for series-only channels.
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTitle, buildTitles } = require('../scripts/discover-dailymotion');
const { keepTitle } = require('../scripts/discover-youtube');

const at = (iso) => Math.floor(Date.parse(iso) / 1000);
const vid = (id, title, minutes, iso) => ({ id, title, duration: minutes * 60, created_time: at(iso), geoblocking: ['allow'], status: 'published', definition: 'hd' });

const channel = {
  platform: 'youtube', name: 'wapTV', user: 'UCwap', languages: ['en'], seriesOnly: true, minEpisodes: 3,
  skip: '\\b(interview|on trends\\.com|best of \\d{4})\\b',
  shows: [
    { match: '^akpan (?:and|&) oduma\\b(?!\\s+movies?\\b)', name: 'Akpan and Oduma', seasons: 'year' },
    { match: "^papa ajasco(?: (?:and|&) company)?\\s*(?:classics?)?\\s*[:'\"]", name: 'Papa Ajasco and Company Classics' },
  ],
  keepFilms: '\\bakpan and oduma movies?\\b',
};

const videos = [
  vid('a1', "Akpan and Oduma 'Christmas Spirit'", 15, '2021-12-20T10:00:00Z'),
  vid('a2', "Akpan and Oduma 'Prison Break' | Latest Nigerian Comedy | 2021 Skit", 13, '2021-03-01T10:00:00Z'),
  vid('a3', "Akpan and Oduma 'Christmas Spirit - Remastered'", 15, '2022-12-19T10:00:00Z'),
  vid('a4', "Akpan and Oduma 'Secret Marriage Pt 1'", 14, '2024-06-24T10:00:00Z'),
  vid('a5', "Akpan and Oduma 'Secret Marriage Pt 2'", 15, '2024-07-01T10:00:00Z'),
  vid('a6', 'Akpan and Oduma on Trends.com', 29, '2021-05-04T10:00:00Z'),
  vid('a7', 'Akpan and Oduma Season 4 - Episode 1', 23, '2019-01-07T10:00:00Z'),
  vid('a8', "Akpan and Oduma 'Short Clip'", 4, '2024-01-01T10:00:00Z'),
  vid('m1', 'Akpan and Oduma Movies: LOVE & CHAOS | Politics, Love & Betrayal', 150, '2026-11-01T10:00:00Z'),
  vid('p1', "Papa Ajasco and Company Classics 'Two Bad Apples' 1", 20, '2026-10-01T10:00:00Z'),
  vid('p2', "Papa Ajasco and Company Classics 'Two Bad Apples' 2", 19, '2026-10-08T10:00:00Z'),
  vid('p3', "Papa Ajasco and Company Classics 'Phone Palava 2'", 21, '2026-09-08T10:00:00Z'),
  vid('p4', 'PAPA AJASCO CLASSICS: MISCHIEF MAKER', 21, '2025-01-01T10:00:00Z'),
  vid('s1', "Papa Ajasco and Company Classics 'Mischief Maker' Episode 1", 20, '2022-01-01T10:00:00Z'),
  vid('s2', "Papa Ajasco and Company Classics 'Mischief Maker' Episode 2", 20, '2022-01-08T10:00:00Z'),
  vid('s3', "Papa Ajasco and Company Classics 'Mischief Maker' Episode 3", 20, '2022-01-15T10:00:00Z'),
];

const built = () => buildTitles(channel, videos, { idPrefix: 'snaija-yt' }).filter((t) => keepTitle(channel, t, videos));

test('story-titled sitcom uploads become titled episodes of one show, seasons by upload year', () => {
  const akpan = built().find((t) => t.name === 'Akpan and Oduma');
  assert.ok(akpan && akpan.type === 'series');
  const ep = (videoId) => akpan.episodes.find((e) => e.videoId === videoId || (e.alternates || []).some((a) => a.videoId === videoId));
  // The word "skit" in an episode title does not drop it (it does for films).
  assert.equal(ep('a2').title, 'Prison Break');
  assert.equal(ep('a2').season, 2021);
  // A numbered upload of the same show keeps its own season/episode.
  assert.deepEqual([ep('a7').season, ep('a7').episode], [4, 1]);
  // Story parts are consecutive episodes.
  assert.deepEqual([ep('a4').title, ep('a5').title], ['Secret Marriage (Part 1)', 'Secret Marriage (Part 2)']);
  assert.equal(ep('a5').episode, ep('a4').episode + 1);
  // Talk-show uploads and short clips are not episodes.
  assert.equal(ep('a6'), undefined);
  assert.equal(ep('a8'), undefined);
  // The meta lists episode titles for Nuvio.
  assert.ok(akpan.videos.some((v) => v.title === 'Prison Break'));
});

test('a later "Remastered" re-upload stays with the original story as a backup stream, not a new episode', () => {
  const akpan = built().find((t) => t.name === 'Akpan and Oduma');
  const xmas = akpan.episodes.filter((e) => e.title === 'Christmas Spirit');
  assert.equal(xmas.length, 1);
  assert.equal(xmas[0].season, 2021);
  assert.deepEqual(xmas[0].alternates.map((a) => a.videoId), ['a3']);
});

test('stories that already form a numbered series are not repeated in the show', () => {
  const titles = built();
  const classics = titles.find((t) => t.name === 'Papa Ajasco and Company Classics');
  assert.ok(classics);
  assert.ok(!classics.episodes.some((e) => /mischief/i.test(e.title)));
  assert.ok(titles.some((t) => t.type === 'series' && /Mischief Maker/.test(t.name) && t.episodes.length === 3));
  // Numbers inside the closing quote are parts too.
  assert.ok(classics.episodes.some((e) => e.title === 'Phone Palava (Part 2)'));
  assert.ok(classics.episodes.some((e) => e.title === 'Two Bad Apples (Part 1)'));
});

test('a series-only channel keeps the complete films its keepFilms rule names, and nothing else', () => {
  const films = built().filter((t) => t.type === 'movie');
  assert.deepEqual(films.map((t) => t.parts[0].videoId), ['m1']);
  assert.equal(keepTitle({ seriesOnly: true }, { type: 'movie', parts: [{ videoId: 'm1' }] }, videos), false);
});

test('a word opening a quote is capitalised, apostrophes inside words are not', () => {
  assert.equal(parseTitle("Superstory 'THE OTHER SIDE' Episode 3").name, "Superstory 'The Other Side'");
  assert.equal(parseTitle("Papa Ajasco and Company Classics 'money palava' Episode 2").name, "Papa Ajasco and Company Classics 'Money Palava'");
  assert.equal(parseTitle("GENTLEMAN'S DISEASE").name, "Gentleman's Disease");
});

// Round 35 (0.21.1): audit fixes.
test('a part marker right after the dash is kept even when the cast follows ("JANE\'S ORDEAL - Part1 CAST")', () => {
  const ch = { platform: 'youtube', name: 'Ada', user: 'UCada', languages: ['en'] };
  const vids = [
    vid('j1', "JANE'S ORDEAL - Part1 UCHECHI TREASURE OKONKWO, IFEOMA NEBE, IFEYINWA NWOKOCHA", 91, '2024-04-05T10:00:00Z'),
    vid('j2', "JANE'S ORDEAL - Part2 UCHECHI TREASURE OKONKWO (Adakirikiri) IFEYINWA NWOKOCHA", 99, '2024-04-16T10:00:00Z'),
  ];
  const [film] = buildTitles(ch, vids, { idPrefix: 'snaija-yt' });
  assert.deepEqual(film.parts.map((p) => [p.part, p.videoId]), [[1, 'j1'], [2, 'j2']]);
  assert.ok(!film.partsMissing || !film.partsMissing.length);
});

test('an unnumbered "FINAL EPISODE" upload is the last episode of its series, not a film of its own', () => {
  const ch = { platform: 'youtube', name: 'UN', user: 'UCun', languages: ['en'] };
  const vids = [1, 2, 3].map((n) => vid(`e${n}`, `RETURN OF DEAR QUEEN (EPISODE ${n}) -2020 LATEST`, 30, `2020-01-0${n}T10:00:00Z`))
    .concat(vid('fin', 'RETURN OF DEAR QUEEN (FINAL EPISODE )-2020 LATEST', 37, '2020-01-09T10:00:00Z'));
  const titles = buildTitles(ch, vids, { idPrefix: 'snaija-yt' });
  assert.equal(titles.filter((t) => t.type === 'movie').length, 0);
  const show = titles.find((t) => t.type === 'series');
  assert.deepEqual(show.episodes.map((e) => e.videoId), ['e1', 'e2', 'e3', 'fin']);
  assert.equal(show.episodes[3].episode, 4);
});

test('a story with too few numbered episodes joins the show; an excluded upload fills its own series\' gap only', () => {
  const vids2 = videos.concat([
    vid('f1', "Papa Ajasco and Company Classics 'Fuel Matter' Episode 1", 21, '2026-08-01T10:00:00Z'),
    vid('f2', "Papa Ajasco and Company Classics 'Fuel Matter' Episode 2", 18, '2026-08-08T10:00:00Z'),
    vid('r1', "Papa Ajasco and Company Classics 'Radio Africa' Episode 2", 20, '2025-03-01T10:00:00Z'),
    vid('r2', "Papa Ajasco and Company Classics 'Radio Africa' Episode 3", 20, '2025-03-08T10:00:00Z'),
    vid('r3', "Papa Ajasco and Company Classics 'Radio Africa' Episode 4", 20, '2025-03-15T10:00:00Z'),
    vid('r0', "Papa Ajasco and Company Classics 'Radio Africa'", 20, '2025-02-22T10:00:00Z'),
  ]);
  const titles = buildTitles(channel, vids2, { idPrefix: 'snaija-yt' }).filter((t) => keepTitle(channel, t, vids2));
  const classics = titles.find((t) => t.name === 'Papa Ajasco and Company Classics');
  assert.deepEqual(classics.episodes.filter((e) => /Fuel Matter/.test(e.title)).map((e) => e.title), ['Fuel Matter (Part 1)', 'Fuel Matter (Part 2)']);
  const radio = titles.find((t) => /Radio Africa/.test(t.name));
  assert.deepEqual(radio.episodes.map((e) => [e.episode, e.videoId]), [[1, 'r0'], [2, 'r1'], [3, 'r2'], [4, 'r3']]);
  // Mischief Maker already has episodes 1–3, so its unnumbered upload does not replace any of them.
  const mischief = titles.find((t) => /Mischief Maker/.test(t.name));
  assert.deepEqual(mischief.episodes.map((e) => e.videoId), ['s1', 's2', 's3']);
});
