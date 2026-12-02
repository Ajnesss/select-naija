'use strict';

// Round 38: Igbo language labels need the language itself to be stated, and films uploaded in numbered parts under
// different names (FKD, Ossai, Nkoli Nwa Nsukka) are one film each. Real channels.json entries, real upload titles.
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildTitles, languagesFor } = require('../scripts/discover-dailymotion');
const { keepTitle } = require('../scripts/discover-youtube');
const channels = require('../data/channels.json').channels;

const at = (iso) => Math.floor(Date.parse(iso) / 1000);
const vid = (id, title, minutes, iso = '2015-01-01T10:00:00Z') => ({ id, title, duration: minutes * 60, created_time: at(iso), geoblocking: ['allow'], status: 'published', definition: 'hd' });
const cfg = (name) => ({ ...channels.find((c) => c.name === name), user: `UC${name.replace(/\W/g, '')}` });
const build = (name, videos) => {
  const c = cfg(name);
  return buildTitles(c, videos, { idPrefix: 'snaija-yt' }).filter((t) => keepTitle(c, t, videos));
};
const en = { languages: ['en'] };

test('"Igbo movie" is a regional label, not a language: only "Igbo language", "in Igbo" or subtitled Igbo count', () => {
  assert.deepEqual(languagesFor('Nkoli Nwa Nsukka Season 1  Latest Nigerian Nollywood Igbo movie', en), ['en']);
  assert.deepEqual(languagesFor('Akwa Ocha - 2017 Latest Nigerian Nollywood Igbo Movie', en), ['en']);
  assert.deepEqual(languagesFor('Saint Ossai 1 - Nigerian Igbo Movie Subtitled in English', en), ['ig']);
  assert.deepEqual(languagesFor('Ojukwu - Igbo Language Movie', en), ['ig']);
  assert.deepEqual(languagesFor('A story told in Igbo', en), ['ig']);
  assert.deepEqual(languagesFor('Ozo N\'Igbo', en), ['en']);
  // Yoruba and Hausa phrases are unchanged.
  assert.deepEqual(languagesFor('Omo Ghetto - Latest Yoruba Movie 2024', en), ['yo']);
  assert.deepEqual(languagesFor('Sabon Shiri - Hausa Movie', en), ['ha']);
});

test('Nollywood RealnollyTV: Saint Ossai, Oso Ossia and Diamond Ossai are the six parts of one Igbo film', () => {
  const titles = build('Nollywood RealnollyTV', [
    vid('o1', 'Saint Ossai 1 - Nigerian Igbo Movie Subtitled in English', 64),
    vid('o2', 'Saint Ossai 2 - Nigerian Igbo Movie Subtitled in English', 63),
    vid('o3', 'Oso Ossia 3 - Nigerian Igbo Movie Subtitled in English', 67),
    vid('o4', 'Oso Ossia 4 - Nigerian Igbo Movie Subtitled in English', 66),
    vid('o5', 'Diamond Ossai 5 - Nigerian Igbo Movie Subtitled in English', 65),
    vid('o6', 'Diamond Ossai 6 - Nigerian Igbo Movie Subtitled in English', 64),
  ]);
  assert.equal(titles.length, 1);
  assert.equal(titles[0].name, 'Saint Ossai');
  assert.deepEqual(titles[0].parts.map((p) => p.videoId), ['o1', 'o2', 'o3', 'o4', 'o5', 'o6']);
  assert.deepEqual(titles[0].languages, ['ig']);
});

test('Nollywoodpicturestv: "Nkoli Nwa Nsukka Season 1–20" is one 20-part film, labelled English', () => {
  const titles = build('Nollywoodpicturestv', [
    vid('n1', 'Nkoli Nwa Nsukka Season 1  Latest Nigerian Nollywood Igbo movie', 52),
    vid('n2', 'Nkoli Nwa Nsukka season 2  Latest Nigerian Nollywood Igbo movie', 49),
    vid('n9', 'Nkoli Nwa Nsukka Season 9  - Latest Nigerian Nollywood Igbo movie', 58),
    vid('n20', 'Nkoli Nwa Nsukka Season 20 - 2016 Latest Nigerian Nollywood igbo Movie', 64),
  ]);
  assert.equal(titles.length, 1);
  assert.equal(titles[0].name, 'Nkoli Nwa Nsukka');
  assert.equal(titles[0].type, 'movie');
  assert.deepEqual(titles[0].languages, ['en']);
});

test('Ali Nuhu: numbered FKD uploads are parts of one film; "Alaqa S 3 Episoeasonde" is an episode', () => {
  const titles = build('Ali Nuhu', [
    vid('a1', 'ADAMSY 1 FKD Movie', 66),
    vid('a2', 'ADAMSY 2 FKD Movie', 61),
    vid('a3', 'ADAMSY 3 FKD Movie', 61),
    vid('k1', 'KHUSUFI FKD Movie', 83),
    vid('k2', 'KHUSUFI 2 FKD Movie', 85),
    vid('d1', 'NI DA KE MUN DACE Part 1 FKD Movie', 48),
    vid('d2', 'NI DA KE MUN DACE Part 2 FKD Movie', 63),
    vid('d3', 'NI DA KE MUN DACE Part 3 FKD Movie', 52),
    vid('d4', 'NI DA KE MUN DACE FKD Movie', 53),
    vid('s1', 'SHARADI FKD Movie', 73),
    vid('q1', 'ALAQA S 3 Episoeasonde 11', 24),
    vid('q2', 'ALAQA Season 3 Episode 12', 25),
  ]);
  const byName = Object.fromEntries(titles.map((t) => [t.name.toLowerCase(), t]));
  assert.deepEqual(Object.keys(byName).sort(), ['alaqa', 'adamsy', 'khusufi', 'ni da ke mun dace', 'sharadi'].sort());
  assert.equal(byName.alaqa.type, 'series');
  assert.deepEqual(byName.alaqa.episodes.map((e) => `S${e.season}E${e.episode}`), ['S3E11', 'S3E12']);
  assert.equal(byName.adamsy.parts.length, 3);
  assert.deepEqual(byName.khusufi.parts.map((p) => p.videoId), ['k1', 'k2']);
  assert.deepEqual(byName['ni da ke mun dace'].parts.map((p) => p.videoId), ['d1', 'd2', 'd3', 'd4']);
  assert.ok((byName.sharadi.parts || []).length <= 1);
  assert.ok(titles.filter((t) => t.name.toLowerCase() !== 'alaqa').every((t) => t.type === 'movie' && JSON.stringify(t.languages) === '["ha"]'));
});

test('Igbo-language films with a cited source (Living in Bondage, Rattlesnake, Onye Ozi) are Igbo; the rest keep the channel default', () => {
  const pn = build('PNATV (Play Network Africa)', [
    vid('lb', 'OLD Living in Bondage Movie Part 1 & 2 - Full Movie', 319, '2019-10-20T10:00:00Z'),
    vid('lb1', 'Living In Bondage Part 1', 71, '2019-10-01T10:00:00Z'),
    vid('rs', 'Rattlesnake Nigerian Movie (1995)', 179, '2020-11-01T10:00:00Z'),
    vid('gg', 'Glamour Girls Nigerian Movie (1994)', 225, '2022-06-01T10:00:00Z'),
    vid('pr', 'LAGOS PREMIERE OF RATTLESNAKE: THE AHANNA STORY', 3),
  ]);
  const by = Object.fromEntries(pn.map((t) => [t.name, t]));
  assert.deepEqual(Object.keys(by).sort(), ['Glamour Girls', 'Living in Bondage', 'Rattlesnake']);
  assert.deepEqual(by['Living in Bondage'].parts.map((p) => p.videoId), ['lb'], 'the 71-minute first half is not a second stream');
  assert.equal(by['Living in Bondage'].year, 1992);
  assert.deepEqual([by['Living in Bondage'].languages, by['Living in Bondage'].languageFrom], [['ig'], 'source']);
  assert.deepEqual(by.Rattlesnake.languages, ['ig']);
  assert.deepEqual([by['Glamour Girls'].languages, by['Glamour Girls'].languageFrom], [['en'], 'channel']);

  const oe = build('Obi Emelonye TV', [
    vid('oz', 'ONYE OZI (The Messenger)', 83, '2020-05-01T10:00:00Z'),
    vid('mb', 'THE MIRROR BOY', 86, '2020-05-01T10:00:00Z'),
    vid('c1', 'THE CALABASH Season 1 Episode 1', 28, '2020-06-01T10:00:00Z'),
    vid('c2', 'calabash episode 2', 30, '2020-06-08T10:00:00Z'),
    vid('bt', 'Oxford Gardens:  The Making of', 28),
  ]);
  const o = Object.fromEntries(oe.map((t) => [t.name, t]));
  assert.deepEqual(Object.keys(o).sort(), ['Onye Ozi', 'The Calabash', 'The Mirror Boy']);
  assert.deepEqual([o['Onye Ozi'].year, o['Onye Ozi'].languages], [2013, ['ig']]);
  assert.deepEqual(o['The Mirror Boy'].languages, ['en']);
  assert.deepEqual(o['The Calabash'].episodes.map((e) => e.episode), [1, 2]);
});

test('a cited-source language is not overridden by description evidence', () => {
  const { loadData } = require('../src/data');
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snaija-'));
  const w = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o));
  w('catalogue.json', { titles: [] }); w('links.json', { links: [] }); w('providers.json', { providers: [{ id: 'youtube', name: 'YouTube', access: 'free' }] });
  w('channels.json', { channels: [] });
  w('youtube.json', { titles: [{ id: 'snaija-yt-x', type: 'movie', name: 'X', channelName: 'c', languages: ['ig'], languageFrom: 'source', parts: [{ part: 1, videoId: 'v1', minutes: 90 }] }] });
  w('language-evidence.json', { v1: { lang: 'yo', from: 'description' } });
  const d = loadData(dir);
  assert.deepEqual([d.byId.get('snaija-yt-x').languages[0], d.byId.get('snaija-yt-x').languageFrom], ['ig', 'source']);
});
