'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { privateInstallUrl, keyFrom } = require('../scripts/private-install-url');
const { decodeConfig, encodeConfig } = require('../src/config');
const { redactUrl } = require('../src/server');

const KEY = 'household-key_0123456789abcdef';

test('private install URL keeps the current settings and adds the key', () => {
  const current = `https://select-naija.example/${encodeConfig({ langs: ['yo', 'en'], rows: ['new'], yt: 'nuvio', apps: false })}/manifest.json`;
  const url = privateInstallUrl(current, KEY);
  assert.match(url, /^https:\/\/select-naija\.example\/[\w-]+\/manifest\.json$/);
  const cfg = decodeConfig(url.split('/')[3]);
  assert.deepEqual({ langs: cfg.langs, rows: cfg.rows, k: cfg.k }, { langs: ['yo', 'en'], rows: ['new'], k: KEY });
  assert.throws(() => privateInstallUrl(current, 'short'), /missing or not/);
  assert.throws(() => privateInstallUrl('https://x.example/nonsense!/manifest.json', KEY), /does not look like/);
  assert.match(privateInstallUrl('', KEY), /^https:\/\/select-naija\.92-5-24-2\.sslip\.io\//);
});

test('key read from the env file format', () => {
  assert.equal(keyFrom(`PORT=8100\nSELECT_NAIJA_PRIVATE_KEY="${KEY}"\n`), KEY);
  assert.equal(keyFrom(`export SELECT_NAIJA_PRIVATE_KEY=${KEY}`), KEY);
  assert.equal(keyFrom('PORT=8100'), null);
});

test('server logs never show a private install’s settings or a relay link', () => {
  const priv = privateInstallUrl('', KEY).replace(/^https:\/\/[^/]+/, '');
  assert.equal(redactUrl(`${priv.replace('manifest.json', 'stream/movie/x.json')}`), '/<private-settings>/stream/movie/x.json');
  assert.equal(redactUrl('/r/sig123/data456/index.m3u8'), '/r/<relay>/index.m3u8');
  const pub = `/${encodeConfig({ langs: ['en'], rows: [], yt: 'nuvio', apps: false })}/manifest.json`;
  assert.equal(redactUrl(pub), pub); // public settings stay readable
  assert.equal(redactUrl('/stream/movie/x.json?a=1'), '/stream/movie/x.json?…');
});
