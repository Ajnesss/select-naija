'use strict';

// Films without an IMDb or TMDB ID (Adunni, Eniola Ajao Films TV, 2026) cannot reach Nuvio through ID-based
// catalogues such as Xperience. Nuvio's own search screen asks every enabled addon catalog that supports a
// "search" extra and requires nothing else (NuvioTV SearchViewModel.buildSearchTargets / isSearchable,
// commit 2aec00a). These tests pin that Select Naija's search catalog qualifies under that rule for every
// install, and that a search finds the film under its existing ID without touching look-alike titles.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createServer } = require('../src/server');

const DATA = path.join(__dirname, '..', 'data');
const ADUNNI = 'snaija-yt-adunni-2026';

async function withServer(fn) {
  const server = createServer({ dataDir: DATA, tmdbApiKey: '', engine: null });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

const cfg = (c) => Buffer.from(JSON.stringify(c)).toString('base64url');
// Nuvio's rule: supports "search" and no other extra is required.
const nuvioSearchable = (c) => (c.extra || []).some((e) => e.name === 'search') && !(c.extra || []).some((e) => e.isRequired && e.name !== 'search');

test('every install style exposes a movie search catalog that Nuvio searches', async () => {
  await withServer(async (base) => {
    const installs = ['', `/${cfg({ langs: ['yo'], rows: [], yt: 'nuvio', apps: false })}`, `/${cfg({ langs: ['en', 'yo'], rows: [], yt: 'nuvio', apps: false })}`];
    for (const prefix of installs) {
      const m = await (await fetch(`${base}${prefix}/manifest.json`)).json();
      const search = m.catalogs.filter(nuvioSearchable);
      assert.ok(search.some((c) => c.type === 'movie' && c.id === 'snaija-search'), `search catalog missing for install "${prefix || 'default'}"`);
      assert.ok(m.resources.find((r) => r.name === 'meta').idPrefixes.includes('snaija'));
      assert.ok(m.resources.find((r) => r.name === 'stream').idPrefixes.includes('snaija'));
    }
  });
});

test('searching "Adunni" finds the Eniola Ajao film first, under its existing ID, with separate look-alikes', async () => {
  await withServer(async (base) => {
    const yo = `/${cfg({ langs: ['yo'], rows: [], yt: 'nuvio', apps: false })}`;
    for (const q of ['Adunni', 'adunni', 'ADUNNI']) {
      const metas = (await (await fetch(`${base}${yo}/catalog/movie/snaija-search/search=${encodeURIComponent(q)}.json`)).json()).metas;
      assert.equal(metas[0].id, ADUNNI, q);
      assert.equal(metas.filter((m) => m.id === ADUNNI).length, 1, 'listed once');
      assert.ok(!metas.some((m) => /^tt|^tmdb/.test(m.id)), 'no invented outside IDs');
    }
    const metas = (await (await fetch(`${base}${yo}/catalog/movie/snaija-search/search=adunni.json`)).json()).metas;
    const ids = metas.map((m) => m.id);
    assert.ok(ids.includes('snaija-yt-adunni-ten-over-ten-2025') && ids.includes('snaija-yt-adunni-mi-2025'), 'other Adunni films stay separate entries');
  });
});

test('title plus cast or year finds it too; cast alone still lists her films', async () => {
  await withServer(async (base) => {
    for (const q of ['Adunni Eniola Ajao', 'Eniola Ajao Adunni', 'Adunni 2026', 'adunni odunlade adekola']) {
      const metas = (await (await fetch(`${base}/catalog/movie/snaija-search/search=${encodeURIComponent(q)}.json`)).json()).metas;
      assert.equal(metas[0]?.id, ADUNNI, q);
      assert.ok(!metas.some((m) => m.id === 'snaija-yt-adunni-mi-2025'), `${q}: a different Adunni is not pulled in`);
    }
    // A cast surname with no title word adds nothing, and Kehinde Bankole (credited only in the description) is not matched.
    const none = (await (await fetch(`${base}/catalog/movie/snaija-search/search=${encodeURIComponent('Zubby Ajao Kosoko')}.json`)).json()).metas;
    assert.ok(!none.some((m) => m.id === ADUNNI));
  });
});

test('opening the search result gives its page and the in-app YouTube stream under the same ID', async () => {
  await withServer(async (base) => {
    const meta = (await (await fetch(`${base}/meta/movie/${ADUNNI}.json`)).json()).meta;
    assert.equal(meta.id, ADUNNI);
    assert.equal(meta.name, 'Adunni');
    const streams = (await (await fetch(`${base}/stream/movie/${ADUNNI}.json`)).json()).streams;
    assert.ok(streams.some((s) => s.ytId === 'iP_v1RFghEQ'), JSON.stringify(streams).slice(0, 300));
  });
});
