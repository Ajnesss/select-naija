'use strict';
// 0.24.0: MRLATINTV and Anike Ami TV (research rounds 44 and 45, research/r45-frame-check.md). These tests pin the
// approved counts, the part joins, the held-out films and the film-level language decisions, so a later rebuild
// cannot quietly undo them.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { buildTitles } = require('../scripts/discover-dailymotion');

const root = path.join(__dirname, '..');
const channels = JSON.parse(fs.readFileSync(path.join(root, 'data', 'channels.json'), 'utf8')).channels;
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles;
const ch = (handle) => channels.find((c) => c.handle === handle);
const v = (id, title, minutes, created = 1700000000) => ({ id, title, duration: minutes * 60, created_time: created, description: '' });
const build = (handle, videos) => buildTitles({ ...ch(handle), user: 'UCtest', platform: 'youtube' }, videos, { idPrefix: 't' });
const byChannel = (name) => yt.filter((t) => t.channelName === name);
const parts = (id) => yt.find((t) => t.id === id).parts.map((p) => p.videoId);

test('0.24.0: both channels approved; 108 + 12 complete films, no series, nothing incomplete', () => {
  assert.ok(ch('@mrlatin1510')?.approved);
  assert.ok(ch('@anikeamitv')?.approved);
  const ml = byChannel('MRLATINTV'); const aa = byChannel('ANIKE AMI TV');
  assert.strictEqual(ml.length, 108);
  assert.strictEqual(aa.length, 12);
  for (const t of [...ml, ...aa]) { assert.strictEqual(t.type, 'movie', t.name); assert.ok(!t.partsMissing, t.name); }
});

test('MRLATINTV: the ten multi-part films join their own uploads in order', () => {
  assert.deepStrictEqual(parts('snaija-yt-bobagunwa-2026'), ['x5NjZSnXNu4', '98u4Y1TRo7M']);
  assert.deepStrictEqual(parts('snaija-yt-surprise-birthday-2026'), ['wql-vRjmUzg', 'ooxuw-MERGM']);
  assert.deepStrictEqual(parts('snaija-yt-my-father-2026'), ['fxK6lEzQlt8', '_GUygDBAO1U']);
  assert.deepStrictEqual(parts('snaija-yt-ida-oba-2026'), ['UaQIC4MNdk8', 'hEVsZqShcV0']);
  assert.deepStrictEqual(parts('snaija-yt-ado-agbara-2026'), ['aXx6Q22vu10', '4iOiB_RLyRk']);
  assert.deepStrictEqual(parts('snaija-yt-the-crown-prince-2026'), ['H7iAySiH13g', 'NoXdgU8Ne4c']);
  assert.deepStrictEqual(parts('snaija-yt-ajagunta-ni-wa-2026'), ['lDy3IzVfz3k', 'p-Xji8VUL4U']);
  assert.deepStrictEqual(parts('snaija-yt-baba-insurance-2023'), ['NandZa5ilbw', 'g01bkgEy6x8']);
  assert.deepStrictEqual(parts('snaija-yt-eru-owo-2023'), ['4QHuFtlFbvY', 'FSOTbMHdYo8']);
  assert.deepStrictEqual(parts('snaija-yt-baba-gomina-2022'), ['6BdnuwplIho', 'zKSVD6aZ628', 'uiZRFkk1fBg']);
  assert.strictEqual(byChannel('MRLATINTV').filter((t) => t.parts.length > 1).length, 10);
});

test('MRLATINTV: no Talongbemu series; Omo Odo and Asan Laye are films; Eeru Eke, compilations and short uploads not listed', () => {
  const ml = byChannel('MRLATINTV');
  assert.ok(!ml.some((t) => /talongbemu/i.test(t.name)));
  assert.deepStrictEqual(parts('snaija-yt-omo-odo-househelp-2021'), ['QmOFiF_Xkho']);
  assert.deepStrictEqual(parts('snaija-yt-asan-laye-2021'), ['bnqbLYofoeE']);
  const listed = new Set(ml.flatMap((t) => t.parts.map((p) => p.videoId)));
  // Eeru Eke (incomplete), the two "best of" compilations, the 22-29 minute uploads and a trailer.
  for (const id of ['iM0p8Gezu_c', 'JVsjOunWZns', 'DIqcNG8FHsk', 'm4iqgTvrnp0', 'Un3lRk-7Irg', 'kTMiVcTY1yo', 'cSpFBTVlqKo', 'Z-W-5MG_9DU', 'HpxjtuuObm0', 'hGCDeGv0Meo']) assert.ok(!listed.has(id), id);
  assert.strictEqual(listed.size, 119); // of 153 uploads: 34 left out
});

test('MRLATINTV: Yoruba only where the film says so (5 films); the rest unconfirmed, no channel default', () => {
  assert.deepStrictEqual(ch('@mrlatin1510').languages, []);
  const yo = byChannel('MRLATINTV').filter((t) => t.languages.includes('yo')).map((t) => t.name).sort();
  assert.deepStrictEqual(yo, ['Ajagunta Ni Wa', 'Asan Laye', 'Baba Gomina', 'Eru Owo', 'Omo Odo (Househelp)']);
  for (const t of byChannel('MRLATINTV')) assert.ok(t.languages.length === 0 || (t.languages.length === 1 && t.languages[0] === 'yo'), t.name);
});

test('MRLATINTV: an unmarked part 1 and its "2/" upload join; a weekly comedy stays a film', () => {
  const t = build('@mrlatin1510', [
    v('a', 'BOBAGUNWA/ MRLATINTV 2026 COMEDY SERIES ', 85),
    v('b', 'BOBAGUNWA Part 2 / MRLATINTV 2026 COMEDY SERIES', 83, 1700600000),
    v('c', 'GREATEST MISTAKE / MRLATINTV 2026 COMEDY SERIES', 92),
  ]);
  assert.deepStrictEqual(t.find((x) => x.name === 'Bobagunwa').parts.map((p) => p.videoId), ['a', 'b']);
  const g = t.find((x) => x.name === 'Greatest Mistake');
  assert.strictEqual(g.type, 'movie');
});

test('Anike Ami TV: Onte is one film of four chapters; Okiri Oko and Emi Kan two parts; all Yoruba', () => {
  assert.deepStrictEqual(parts('snaija-yt-onte-2026'), ['SYIzTYae0vA', 'Vk7nBadW-to', 'WZdK7KiCAlg', 'cOKIFG4s3eA']);
  assert.deepStrictEqual(parts('snaija-yt-okiri-oko-2026'), ['urqYlg8aPsk', 'Cw6ZySqEM6k']);
  assert.deepStrictEqual(parts('snaija-yt-emi-kan-2025'), ['qfp4AJ8gY_Y', 'xCDYRwmcVNA']);
  for (const t of byChannel('ANIKE AMI TV')) assert.deepStrictEqual(t.languages, ['yo'], t.name);
});

test('Anike Ami TV: Ajumobi and Maso Maro held out; trailers not listed', () => {
  const aa = byChannel('ANIKE AMI TV');
  assert.ok(!aa.some((t) => /ajumobi|maso maro/i.test(t.name)));
  const all = new Set(yt.flatMap((t) => [...(t.parts || []), ...(t.episodes || []), ...(t.alternates || []).flatMap((a) => a.parts || [])].map((p) => p.videoId)));
  for (const id of ['rq9jWA8__uw', 'y7LuGyxpD7A', 'qpnuQt4dTgE', 'gW8816IEpbM']) assert.ok(!all.has(id), id);
  const t = build('@anikeamitv', [v('x', 'AJUMOBI - Latest Yoruba Movie Drama 2025 | Anike Ami', 140), v('y', 'MASO MARO - Yoruba Movie 2025 Drama Anike Ami', 135), v('z', 'Iya Aja - Latest Yoruba Movie 2025 | Anike Ami', 83)]);
  assert.deepStrictEqual(t.map((x) => x.name), ['Iya Aja']);
});

test('Kept separate (no merge without identity evidence): Okiki Tv+ "Onte ( Stamp )"; Whispers of Betrayal', () => {
  const okiki = yt.find((t) => t.id === 'snaija-yt-onte-stamp-2026');
  assert.strictEqual(okiki.channelName, 'Okiki Tv+');
  assert.deepStrictEqual(okiki.parts.map((p) => p.videoId), ['M1OBUwDAiHs']);
  assert.ok(!parts('snaija-yt-onte-2026').includes('M1OBUwDAiHs'));
  const w = yt.find((t) => t.id === 'snaija-yt-whispers-of-betrayal-2025');
  assert.ok(!w.parts.some((p) => parts('snaija-yt-the-crown-prince-2026').includes(p.videoId)));
  assert.ok(!(w.alternates || []).length || !w.alternates.some((a) => a.parts.some((p) => ['H7iAySiH13g', 'NoXdgU8Ne4c'].includes(p.videoId))));
});
