'use strict';

// R71: Nigerian films Tubi labels with another country; IMDb ids that belong to another (older) film never route.
require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadData } = require('../src/data');

const data = loadData(path.join(__dirname, '..', 'data'));

test('R71: relabelled Nigerian Tubi titles are listed, playable on private installs, and answer their IMDb ids', () => {
  for (const [id, imdb] of [['snaija-tubi-694533', 'tt21357116'], ['snaija-tubi-100057085', 'tt37986737'], ['snaija-tubi-100021725', 'tt11809212'], ['snaija-tubi-300019039', 'tt36512377']]) {
    const t = data.byId.get(id);
    assert.ok(t, id);
    assert.ok((t.live || []).includes('tubi'), `${id} listed on private installs`);
    assert.equal(data.alias.get(imdb), id);
  }
  assert.equal(data.byId.get('snaija-tubi-300019039').videos.length, 4, 'Road Trip with its 4 episodes');
});

test('an IMDb id far older than the film never routes requests (Tubi: 2016 "Made in Heaven" carries a 1950s id)', () => {
  assert.equal(data.alias.get('tt0044864'), undefined);
  // Made in Heaven (2016, Tubi) stays out: a different 2025 film already uses the name
  assert.ok(!data.byId.get('snaija-tubi-100056710'));
  // every Tubi or Plex IMDb route is plausible for the title's year
  for (const [k, v] of data.alias) {
    if (!/^tt\d+$/.test(k) || !/^snaija-(tubi|plex)-/.test(v)) continue;
    const t = data.byId.get(v);
    const n = Number(k.slice(2));
    if (t?.year >= 2016) assert.ok(n >= 2.4e6, `${k} → ${v} (${t.year})`);
  }
});
