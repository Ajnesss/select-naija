// Nigerian Movies Plus: one short name, many films, told apart by the subtitle after "|" (channels.json subtitleIdentity).
const test = require('node:test');
const assert = require('node:assert');
const { buildTitles } = require('../scripts/discover-dailymotion');

const DAY = 86400;
const v = (id, title, min, day = 0) => ({ id, title, duration: min * 60, status: 'published', created_time: 1750000000 + day * DAY });
const NMP = { name: 'Nigerian Movies Plus', user: 'nmp', platform: 'youtube', languages: ['en'], subtitleIdentity: true };
const build = (vids, ch = NMP) => buildTitles(ch, vids, { idPrefix: 't', different: new Set() });
const ids = (t) => [...t.parts.map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))];

test('films sharing a short name are separate films, told apart by the subtitle', () => {
  const t = build([
    v('a', 'NNEOMA| The Poor ORPHAN Came With Special Magical Powers To Save The Royal Family - African Movies', 103, 0),
    v('b', 'NNEOMA| I Killed My Boyfriend To Marry A Rich Man But His Ghost Is Back To HUNT Me! - African Movies', 101, 100),
    v('c', 'NNEOMA| Nobody Will Bury My Body Until I Silence Everyone Who KILLED Me! - African Movies', 105, 200),
  ]);
  assert.equal(t.length, 3);
  assert.ok(t.every((x) => x.name.startsWith('Nneoma: ')));
  assert.equal(new Set(t.map((x) => x.id)).size, 3);
});

test('similar subtitles are not merged; harmless spelling, case and punctuation differences are', () => {
  const t = build([
    v('a', 'SHRINE| The Banished Maiden Came Wit Strange Superior Powers To Save Our Kingdom - African Movies', 110, 0),
    v('b', 'SHRINE| The Banished Maiden Came Wit Powers From D Ancient Oracle 2Save Our Kingdom - African Movies', 112, 300),
    v('c', 'Shrine| The banished maiden came with strange superior powers to save our kingdom! - African Movies', 110, 400),
  ]);
  assert.equal(t.length, 2, 'a and c are one title (same subtitle); b is another film');
  assert.deepEqual(ids(t.find((x) => ids(x).includes('a'))).sort(), ['a', 'c']);
});

test('the same subtitle with "2" after the short name is part 2, in order', () => {
  const t = build([
    v('p2', 'NNEOMA 2| The Poor ORPHAN Came With Special Magical Powers To Save The Royal Family - African Movies', 122, 0),
    v('p1', 'NNEOMA| The Poor ORPHAN Came With Special Magical Powers To Save The Royal Family - African Movies', 103, 0),
  ]);
  assert.equal(t.length, 1);
  assert.deepEqual(t[0].parts.map((p) => [p.part, p.videoId]), [[1, 'p1'], [2, 'p2']]);
  assert.ok(!t[0].partsMissing, 'the known Nneoma part 2 issue: no longer an incomplete entry');
});

test('a part 2 with a new subtitle joins the part 1 uploaded closest in time (same day), not another film of that name', () => {
  const t = build([
    v('x1', 'NNEOMA| I Killed My Boyfriend To Marry A Rich Man But His Ghost Is Back To HUNT Me! - African Movies', 101, 50),
    v('x2', "NNEOMA 2| Everyone Rejected Me Because I'm Poor But God SHOCKED Them With My STORY! - African Movies", 122, 50),
    v('y1', 'NNEOMA| The Poor ORPHAN Came With Special Magical Powers To Save The Royal Family - African Movies', 103, 0),
  ]);
  const film = t.find((x) => ids(x).includes('x1'));
  assert.deepEqual(film.parts.map((p) => p.videoId), ['x1', 'x2']);
  assert.deepEqual(ids(t.find((x) => ids(x).includes('y1'))), ['y1']);
});

test('a "2" with no part 1 nearby is a sequel and a complete film; same name but another length stays its own entry', () => {
  const t = build([
    v('s1', "VIPERS 2| They Killed Me So I Won't MARRY D Princess Bt My Ghost Wil SILENCE Dem ALL- African Movies", 169, 0),
    v('s2', "VIPERS 2| They Killed Me So I Won't MARRY D Princess Bt My Ghost Wil SILENCE Dem ALL- African Movies", 72, 30),
  ]);
  assert.equal(t.length, 2, 'nothing dropped');
  assert.ok(t.every((x) => x.name.startsWith('Vipers 2: ') && !x.partsMissing));
  assert.notEqual(t[0].id, t[1].id);
});

test('two uploads of the same title and length are one film with an alternative upload', () => {
  const t = build([v('a', 'EVIL KING| The Banished Maiden Came Wit Powers - African Movies', 110, 0), v('b', 'EVIL KING| The Banished Maiden Came Wit Powers - African Movies', 111, 9)]);
  assert.equal(t.length, 1);
  assert.deepEqual(ids(t[0]).sort(), ['a', 'b']);
});

test('titles with no "|" keep their whole title; the rule stays on this channel only', () => {
  const vids = [
    v('a', 'HUNTED PAST| I Killed My SON To MARRY My New Husband - African Movies', 99, 0),
    v('b', 'HUNTED PAST| Since I killed My Wife And Married Her BEST Friend I Have Lost My PEACE - African Movies', 100, 400),
    v('c', 'My Angry Ghost Will Not Rest Until I Silence Those Who Buried Me - African Movies', 113, 500),
  ];
  const t = build(vids);
  assert.equal(t.length, 3);
  assert.ok(t.find((x) => x.name.startsWith('My Angry Ghost Will Not Rest')));
  const other = build(vids, { ...NMP, subtitleIdentity: undefined });
  assert.ok(other.length < 3, 'other channels keep the general rule (short name grouping)');
});

test('"A Plea For Help| - African Movies": no subtitle, the short name is the title', () => {
  const t = build([v('a', 'A Plea For Help| - African Movies', 69, 0)]);
  assert.equal(t[0].name, 'A Plea for Help');
});
