// Same-channel alternate uploads and the parsing fixes of 0.18.0.
const test = require('node:test');
const assert = require('node:assert');
const { parseTitle, buildTitles } = require('../scripts/discover-dailymotion');
const { castsConflict } = require('../scripts/alternate-features');
const { verdict } = require('../scripts/frames');

const v = (id, title, min, day = 0) => ({ id, title, duration: min * 60, status: 'published', created_time: 1700000000 + day * 86400 });
const ch = { name: 'x', user: 'u', platform: 'youtube', languages: ['en'] };

test('part and episode markers in braces, brackets and "Full Season" are kept', () => {
  assert.deepEqual([parseTitle('PRINCE DESIRE {SEASON 2} - (NEW HIT MOVIE) - 2020').part, parseTitle('HAPPY SURVIVAL {Part 4} - New Movie').part], [2, 4]);
  assert.equal(parseTitle('GRAVE REVENGE (Full Season 1) Mercy Kenneth 2023 Movie').name, 'Grave Revenge');
  assert.equal(parseTitle('GRAVE REVENGE (Full Season 1) Mercy Kenneth 2023 Movie').part, 1);
  const e = parseTitle('EYAN [EPISODE 2] - LATEST BENIN MOVIES');
  assert.deepEqual([e.season, e.episode], [1, 2]);
  assert.equal(parseTitle('SWITCH (Chapter 3) - LATEST 2019 NIGERIAN NOLLYWOOD MOVIES').part, 3);
});

test('a part number after a dash or in a later "|" segment is kept; a cast list after the dash is not the name', () => {
  assert.deepEqual([parseTitle('EZE - NWANYI IN TROUBLE PT 5 - (New Movie) Lizzy Gold').name, parseTitle('EZE - NWANYI IN TROUBLE PT 5').part], ['Eze - Nwanyi in Trouble', 5]);
  assert.equal(parseTitle('Badariyya | Kashi Na 6').part, 6);
  assert.ok(!/jombo|oko/i.test(parseTitle('AFTER 25 - (Almost 25 Part2) Uche Jombo/ omeche oko/ steve onu').name));
  assert.equal(parseTitle('IVBI-ERHA-EVBA (TWO BROTHERS [PART 1] - LATEST BENIN MOVIES 2023').name, 'Ivbi-Erha-Evba');
});

test('a sequel number in the name is not a part ("Wife Market 2 (Part 2)"), but "Season 2 Part 2" is', () => {
  assert.equal(parseTitle('WIFE MARKET 2 -(PART 2) OBY TITUS').part, null);
  assert.equal(parseTitle('GIRLS THREE - (season 3) LATEST NIGERIAN 2018').part, null);
  assert.equal(parseTitle('Complete Sisi Season 2 Part 2|| Femi Adebayo').part, 2);
});

test('"Zango Na 1B" episodes continue season 1 after the first half', () => {
  const t = buildTitles({ ...ch, languages: ['ha'], episodic: true }, [
    v('a1', 'So Sanadi | Zango Na 1 | Kashi Na 1 | AREWA24', 50), v('a2', 'So Sanadi | Zango Na 1 | Kashi Na 2 | AREWA24', 50),
    v('b1', 'So Sanadi | Zango Na 1B | Kashi Na 1 | AREWA24', 50), v('b2', 'So Sanadi | Zango Na 1B | Kashi Na 2 | AREWA24', 50),
  ], { idPrefix: 't' });
  const s = t.find((x) => x.type === 'series');
  assert.deepEqual(s.episodes.map((e) => [e.season, e.episode, e.videoId]), [[1, 1, 'a1'], [1, 2, 'a2'], [1, 3, 'b1'], [1, 4, 'b2']]);
});

test('a season finale is the last part, and a "Final ..." sequel is its own film', () => {
  const t = buildTitles(ch, [
    v('r1', 'ROYAL BIRTH RIGHT SEASON 1 - (New Movie) 2018', 60), v('r2', 'ROYAL BIRTH RIGHT SEASON 2 - (New Movie) 2018', 60),
    v('rf', 'ROYAL BIRTH RIGHT SEASON FINALE - (New Movie) 2019', 61),
    v('c1', 'Coincidence - Nigerian Nollywood Movie', 90), v('c2', 'Final Coincidence - Nigerian Nollywood Movie', 91),
  ], { idPrefix: 't' });
  assert.deepEqual(t.find((x) => x.name === 'Royal Birth Right').parts.map((p) => [p.part, p.videoId]), [[1, 'r1'], [2, 'r2'], [3, 'rf']]);
  assert.ok(t.find((x) => x.name === 'Coincidence') && t.find((x) => x.name === 'Final Coincidence'));
});

test('one upload as long as all the parts is the film when the numbered set has gaps (Oringo Bus)', () => {
  const vids = [v('w', 'ORINGO BUS', 300), ...[1, 2, 3, 4, 5, 6, 8, 9, 10].map((n) => v(`p${n}`, `ORINGO BUS (SEASON ${n}) NEW BLOCKBUSTER MOVIE`, 32))];
  const t = buildTitles(ch, vids, { idPrefix: 't' })[0];
  assert.deepEqual(t.parts.map((p) => p.videoId), ['w']);
  assert.ok(!t.partsMissing);
  assert.equal(t.alternates.find((a) => a.label === 'in parts').parts.length, 9, 'the parts are kept as an alternative');
});

test('a behind-the-scenes upload never takes the place of a part', () => {
  const t = buildTitles(ch, [v('o1', 'ONLY SON (CHAPTER 1) - 2019', 33), v('o2', 'ONLY SON (CHAPTER 2) - 2019', 34), v('bts', 'ONLY SON (BEHIND THE SCENE 2) - 2019', 41)], { idPrefix: 't' });
  assert.deepEqual(t.find((x) => x.name === 'Only Son').parts.map((p) => p.videoId), ['o1', 'o2']);
  assert.ok(t.find((x) => /Behind the Scenes/.test(x.name)));
});

test('confirmed different films are separated into productions by upload date; nothing is lost', () => {
  const vids = [
    ...[1, 2, 3].map((n) => v(`a${n}`, `SECRET OF WEALTH SEASON ${n}(Trending New Movie HD) 2021 Latest Nigerian Nollywood`, 30, n)),
    ...[1, 2, 3].map((n) => v(`b${n}`, `SECRET OF WEALTH SEASON ${n} - (New Movie) Zubby Michael - 2024 Latest Nigerian Nollywood Movie`, 30, 1200 + n)),
  ];
  const before = buildTitles(ch, vids, { idPrefix: 't', different: new Set() });
  assert.equal(before.length, 1, 'without evidence: one film, the other uploads as alternatives');
  const after = buildTitles(ch, vids, { idPrefix: 't', different: new Set(['b2']) });
  assert.equal(after.length, 2);
  const ids = (t) => [...t.parts.map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))].sort();
  assert.deepEqual(after.map(ids).sort(), [['a1', 'a2', 'a3'], ['b1', 'b2', 'b3']]);
  assert.notEqual(after[0].id, after[1].id);
});

test('uncertain alternates stay grouped: different frames alone never split a film', () => {
  const vids = [v('x1', 'LOVE AFFAIR - LATEST NOLLYWOOD MOVIE', 100), v('x2', 'LOVE AFFAIR - NEW NIGERIAN MOVIE', 102)];
  const t = buildTitles(ch, vids, { idPrefix: 't', different: new Set() });
  assert.equal(t.length, 1);
  assert.equal(t[0].alternates.filter((a) => a.label === 'another upload').length, 1);
  const f = (h) => [[h, 40], [h, 40], [h, 40]];
  assert.equal(verdict(f('ffff0000ffff0000'), f('0000ffff0000ffff'), 6000, 6120).result, 'frames-differ', 'frames differ: recorded, but not a split on its own');
});

test('credited casts: one actress under two names is not a conflict; disjoint or near-disjoint full casts are', () => {
  assert.equal(castsConflict(['mide fm abiodun', 'afeez owo'], ['mide martins', 'sunday jatto']), false);
  assert.equal(castsConflict(['amake edeh', 'ifeanyi azodo'], ['sam obiagu', 'urenna adolphus']), true);
  assert.equal(castsConflict(['zubby micheal', 'adaeze eluke', 'emeka maicon', 'sonia ogene', 'oluchi chiana'], ['uju okoli', 'stephen odimgbe', 'onny micheal', 'kings paul', 'oluchi chiana']), true);
  assert.equal(castsConflict(['a b'], ['c d']), false, 'one credited name each: not enough to call them different');
});
