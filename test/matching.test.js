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
  // Series never merge by name and episode lengths (6 Dec 2026): only verified episode identity may join them.
  assert.ok(!sameWork(s1, { episodes: [{ season: 1, episode: 1, minutes: 22 }, { season: 1, episode: 2, minutes: 24 }] }));
  assert.ok(!sameWork(s1, { episodes: [{ season: 1, episode: 1, minutes: 45 }, { season: 1, episode: 2, minutes: 44 }] }));
});

test('live-provider titles merge into catalogue titles only when year or running time agrees', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sn-'));
  const src = path.join(__dirname, '..', 'data');
  for (const f of fs.readdirSync(src)) if (f.endsWith('.json')) fs.copyFileSync(path.join(src, f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'faithstream.json'), JSON.stringify({ titles: [
    { id: 'snaija-fs-stranded', type: 'movie', name: 'Stranded', live: ['faithstream'], fsIds: ['a'] }, // no year/runtime: must stay separate
    { id: 'snaija-fs-x', type: 'movie', name: 'Stranded', runtime: '76 min', live: ['faithstream'], fsIds: ['b'] }, // runtime agrees with a 75-min catalogue film
  ] }));
  const { loadData } = require('../src/data');
  const d = loadData(dir);
  const catalogue = d.titles.filter((t) => t.name === 'Stranded' && t.year === 2022);
  if (catalogue.length) {
    assert.ok(d.byId.has('snaija-fs-stranded'), 'a FaithStream film with no year/runtime must not be merged by name');
    assert.deepEqual(catalogue[0].fsIds, ['b']);
  }
});

test('series from two providers merge only when episode running times agree', () => {
  const { sameEpisodes } = require('../src/data');
  const yt = [{ season: 1, episode: 1, minutes: 52 }, { season: 1, episode: 2, minutes: 48 }, { season: 1, episode: 3, minutes: 50 }];
  assert.ok(sameEpisodes(yt, [{ season: 1, episode: 1, minutes: 53 }, { season: 1, episode: 2, minutes: 47 }]));
  assert.ok(!sameEpisodes(yt, [{ season: 1, episode: 1, minutes: 21 }, { season: 1, episode: 2, minutes: 22 }]), 'different show, same name');
  assert.ok(!sameEpisodes(yt, [{ season: 1, episode: 1, minutes: 52 }]), 'one shared episode is not enough');
  assert.ok(!sameEpisodes(yt, [{ season: 1, episode: 1 }, { season: 1, episode: 2 }]), 'no running times, no evidence');
});

test('channel rules leave out event livestreams and talk shows, keep films and episodes', () => {
  const { buildTitles } = require('../scripts/discover-dailymotion');
  const ch = require('../data/channels.json').channels.find((c) => c.channelId === 'UCGyPHwlkRV_Ai7aLRXpXJow');
  const v = (id, title, min) => ({ id, title, duration: min * 60, status: 'published' });
  const titles = buildTitles({ ...ch, user: 'u' }, [
    v('a', 'LAND OF FURY || Mount Zion Movie', 80),
    v('b', "OVERCOMERS' CONFERENCE 2026 || DAY 2 || AFTERNOON SESSION", 204),
    v('c', 'Abattoir 24/7 Stream', 504),
    v('d', 'I AM PREGNANT|| TRUE TALK with TOLU, ELLA and DARA|| Episode 27', 27),
    v('e', 'All Mothers Summit 4.0 || Spirit of Deborah || Day 1', 185),
  ], { idPrefix: 'snaija-yt' });
  assert.deepEqual(titles.map((t) => t.name), ['Land of Fury']);
});

test('Kannywood volume pairs ("Mela 1&2", "Mela 3&4") are the parts of one film', () => {
  const { parseTitle, kannywoodVolumes } = require('../scripts/discover-dailymotion');
  const p = (t) => parseTitle(kannywoodVolumes(t));
  assert.deepEqual([p('MELA 1&2 ORIGINAL').part, p('MELA 3&4 ORIGINAL').part], [1, 2]);
  assert.equal(p('MELA 3&4 ORIGINAL').name, 'Mela');
  assert.equal(p('Tom & Jerry').part, null);
  assert.equal(parseTitle('Deep Lust 11&12').part, null, 'only applied on Hausa channels');
});

test('FaithStream: a thinly described film counts as Nigerian when two credited cast names are distinctively Nigerian', () => {
  const { isNigerian } = faithDiscover;
  assert.ok(isNigerian({ title: 'WOUNDED', description: 'WOUNDED', cast: ['Femi Adebayo', 'Chioma Okafor'] }, 'Wounded'));
  assert.ok(!isNigerian({ title: 'Million Dollar Baby', description: 'An old coach trains a boxer', cast: ['Clint Eastwood', 'Hilary Swank'] }, 'Million Dollar Baby'));
  assert.ok(!isNigerian({ title: 'X', description: '', cast: ['Chris Pratt', 'Chiwetel Ejiofor'] }, 'X'), 'one Nigerian-looking name is not enough');
});

test('series uploads with slash separators and "Episode EP12" parse; 12-minute sitcom episodes count', () => {
  const { parseTitle, buildTitles } = require('../scripts/discover-dailymotion');
  assert.deepEqual(['season', 'episode'].map((k) => parseTitle("THE MEN'S CLUB / SEASON 2 / EPISODE 10 / A THIN LINE")[k]), [2, 10]);
  assert.equal(parseTitle("THE MEN'S CLUB / SEASON 2 / EPISODE 10 / A THIN LINE").name, "The Men's Club");
  assert.deepEqual(['season', 'episode'].map((k) => parseTitle("Jenifa's Diary Season 15 Episode EP12 - THE INVESTIGATOR")[k]), [15, 12]);
  const v = (id, title, min) => ({ id, title, duration: min * 60, status: 'published', created_time: 1700000000 });
  const t = buildTitles({ name: 'x', user: 'u', platform: 'youtube' }, [
    v('a', "Papa Ajasco and Company Classics 'SWEET MONICA' Episode 3", 16),
    v('b', "Papa Ajasco and Company Classics 'SWEET MONICA' Episode 4", 17),
    v('c', 'Some Film Trailer Clip', 15),
  ], { idPrefix: 't' });
  assert.equal(t.length, 1); assert.equal(t[0].episodes.length, 2);
});

test('films whose earlier parts were never uploaded are flagged incomplete; "X" + "X Final" join as parts 1 and 2', () => {
  const { buildTitles } = require('../scripts/discover-dailymotion');
  const v = (id, title, min) => ({ id, title, duration: min * 60, status: 'published', created_time: 1700000000 });
  const t = buildTitles({ name: 'x', user: 'u', platform: 'youtube', finalIsPart: true }, [
    v('a', 'Ukinebo', 60), v('b', 'Ukinebo Final', 35), v('c', 'Okuo Final', 38),
  ], { idPrefix: 't' });
  const u = t.find((x) => x.name === 'Ukinebo'); const o = t.find((x) => x.name === 'Okuo');
  assert.deepEqual(u.parts.map((p) => p.part), [1, 2]); assert.equal(u.partsMissing, undefined);
  assert.deepEqual(o.partsMissing, [1]);
});

test('language comes from what the upload title says, not just the channel ("igbo" in Yoruba means forest)', () => {
  const { languagesFor } = require('../scripts/discover-dailymotion');
  assert.deepEqual(languagesFor('ASIRI IGBO Latest Yoruba Movie 2026', { languages: ['yo'] }), ['yo']);
  // Round 38: "Igbo Movie" names the region, not the language (most such films are in English); the language must be stated.
  assert.deepEqual(languagesFor('Nneka Igbo Movie', { languages: ['en'] }), ['en']);
  assert.deepEqual(languagesFor('Nneka - Igbo Language Movie', { languages: ['en'] }), ['ig']);
  assert.deepEqual(languagesFor('NOSAKAHRE [COMPLETE BENIN MOVIE]', { languages: ['bin', 'en'] }), ['bin']);
  assert.deepEqual(languagesFor('Benin City Love Story', { languages: ['en'] }), ['en']);
});

test('one distributor is not evidence: same-name films on sister channels need close running times, cast or synopsis', () => {
  const { sameWork } = require('../src/data');
  const a = { id: 'snaija-yt-a', type: 'movie', runtime: '168 min', family: 'okiki', channel: 'c1' };
  const b = { id: 'snaija-yt-b', type: 'movie', runtime: '200 min', family: 'okiki', channel: 'c2' };
  assert.ok(!sameWork(a, b), 'Okiki Tv+ and Okiki Premium both have an "Ajele"; they are different films');
  assert.ok(!sameWork({ id: 'snaija-yt-x', type: 'movie', runtime: '97 min' }, { id: 'snaija-yt-y', type: 'movie', runtime: '102 min' }), 'Baby Fever (Royal Arts) is not Baby Fever (Uche Nancy)');
  assert.ok(!sameWork({ id: 'snaija-yt-x', type: 'movie', runtime: '130 min' }, { id: 'snaija-yt-y', type: 'movie', runtime: '127 min' }), 'In Her Shoes: 130 vs 127 min, different films');
  // 0.22.6: a Tubi title never joins another film by name and running time (only scripts/tubi-identity.js).
  assert.ok(!sameWork({ id: 'tt1234567', type: 'movie', runtime: '130 min' }, { id: 'snaija-tubi-1', type: 'movie', runtime: '127 min' }));
});

test('data/same-film.json: confirmed re-titled uploads become one entry with alternative streams and search aliases', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const { loadData } = require('../src/data');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snaija-'));
  const w = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o));
  w('catalogue.json', { titles: [] }); w('links.json', { links: [] }); w('providers.json', { providers: [{ id: 'youtube', name: 'YouTube', access: 'free' }] });
  w('channels.json', { channels: [] });
  const film = (id, name, ch, vid) => ({ id, type: 'movie', name, aliases: [], channelName: ch, channel: ch, languages: ['en'], parts: [{ part: 1, videoId: vid, minutes: 120 }] });
  w('youtube.json', { titles: [
    film('snaija-yt-stage-1', 'He Pretended to Be Broke to Test His Lover', 'AFOREVO STAGE', 'v1'),
    film('snaija-yt-stage-2', 'He Lost Everything & Became Miserable', 'AFOREVO STAGE', 'v2'),
    film('snaija-yt-max-1', 'The Test of Love', 'AFOREVO MAX TV', 'v3'),
    film('snaija-yt-other', 'Something Else', 'AFOREVO STAGE', 'v4'),
  ] });
  w('same-film.json', { groups: [{ titles: ['snaija-yt-stage-1', 'snaija-yt-stage-2', 'snaija-yt-max-1'], evidence: 'frames' }] });
  const d = loadData(dir, { inAppOnly: '0' });
  const names = d.titles.filter((t) => t.type === 'movie').map((t) => t.name).sort();
  assert.deepEqual(names, ['Something Else', 'The Test of Love']);
  const kept = d.byId.get('snaija-yt-max-1');
  assert.ok(kept.aliases.includes('He Lost Everything & Became Miserable'));
  assert.deepEqual(d.allLinks.filter((l) => l.titleId === 'snaija-yt-max-1' && l.ytId).map((l) => l.ytId).sort(), ['v1', 'v2', 'v3']);
});

test('short numbered parts (12-20 min) fill gaps in a multi-part film but never stand alone', () => {
  const { buildTitles } = require('../scripts/discover-dailymotion');
  const v = (id, title, min) => ({ id, title, duration: min * 60, status: 'published', created_time: 1700000000 });
  const t = buildTitles({ name: 'x', user: 'u', platform: 'youtube', languages: ['en'] }, [
    v('a', 'The Engagement Season 1 - Latest Nollywood', 26), v('b', 'The Engagement Season 2 - Latest Nollywood', 19),
    v('c', 'The Engagement Season 3 - Latest Nollywood', 23),
    v('d', 'Lonely Clip Part 1 - Latest Nollywood', 15),
  ], { idPrefix: 't' });
  const e = t.find((x) => x.name === 'The Engagement');
  assert.deepEqual(e.parts.map((p) => p.part), [1, 2, 3]);
  assert.ok(!e.partsMissing);
  assert.ok(!t.some((x) => x.name === 'Lonely Clip'));
});

test('a lone "part" of 7+ is part of the name; leftover show uploads are not offered as incomplete films', () => {
  const { buildTitles } = require('../scripts/discover-dailymotion');
  const v = (id, title, min) => ({ id, title, duration: min * 60, status: 'published', created_time: 1700000000 });
  const t = buildTitles({ name: 'x', user: 'u', platform: 'youtube' }, [
    v('a', 'Cloud 9 - Latest Nollywood', 99),
    v('b', 'ABEJOYE SEASON 9 || EPISODE ONE', 55), v('c', 'ABEJOYE SEASON 9 || EPISODE TWO', 57), v('d', 'ABEJOYE 3 || LATEST MOUNT ZION MOVIE', 80),
  ], { idPrefix: 't' });
  const cloud = t.find((x) => x.name === 'Cloud 9');
  assert.ok(cloud && !cloud.partsMissing);
  assert.deepEqual(t.filter((x) => x.type === 'movie').map((x) => x.name), ['Cloud 9']);
});

test('language evidence: a language stated in the description fills in only where the upload title is silent', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const { loadData } = require('../src/data');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snaija-'));
  const w = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o));
  w('catalogue.json', { titles: [] }); w('links.json', { links: [] }); w('providers.json', { providers: [{ id: 'youtube', name: 'YouTube', access: 'free' }] });
  const film = (id, vid, languages, languageFrom) => ({ id, type: 'movie', name: id, channelName: 'c', languages, languageFrom, parts: [{ part: 1, videoId: vid, minutes: 90 }] });
  w('youtube.json', { titles: [film('a', 'v1', ['en', 'ig'], 'channel'), film('b', 'v2', ['yo'], 'title')] });
  w('language-evidence.json', { v1: { lang: 'ig', from: 'description' }, v2: { lang: 'ha', from: 'declared' } });
  const d = loadData(dir, { inAppOnly: '0' });
  assert.equal(d.byId.get('a').languages[0], 'ig'); assert.equal(d.byId.get('a').languageFrom, 'description');
  assert.deepEqual(d.byId.get('b').languages, ['yo'], 'a language named in the title is not overridden');
});
