#!/usr/bin/env node
'use strict';
// Manual check of the deployed addon for the 0.22.6 Tubi identity fix. With "other free sources" on, every film
// from the audit (reports/tubi-identity-0.22.6.json) shows the Tubi link only if it was verified as the same film,
// never a removed or uncertain one; its YouTube streams are unchanged; with the setting off no Tubi link appears.
// A Tubi link opens the Tubi app or website: it is not a stream that plays inside Nuvio. No credentials.
const fs = require('fs');
const path = require('path');
const { DEFAULT, encodeConfig } = require('../src/config');

const BASE = (process.env.ADDON_URL || 'https://select-naija.92-5-24-2.sslip.io').replace(/\/+$/, '');
const audit = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'reports', 'tubi-identity-0.22.6.json'), 'utf8'));
const want = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')).version;
const on = encodeConfig({ ...DEFAULT, apps: true });
const off = encodeConfig({ ...DEFAULT, apps: false });
const counts = {};
const fails = [];
const check = (ok, kind, msg) => { counts[kind] = counts[kind] || [0, 0]; counts[kind][ok ? 0 : 1] += 1; if (!ok) { fails.push(msg); console.log(`FAIL ${msg}`); } };
const get = async (p) => {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(`${BASE}${p}`, { signal: AbortSignal.timeout(30000) }); if (r.ok) return r.json(); } catch {}
    await new Promise((s) => setTimeout(s, 1000 * (i + 1)));
  }
  throw new Error(`${p} failed`);
};

(async () => {
  try {
    const health = await get('/health');
    check(health.version === want, 'version', `server version ${health.version} (repository ${want})`);
    console.log(`server ${health.version}, commit ${String(health.commit || '').slice(0, 7)}`);
    const films = [...new Set(audit.rows.map((r) => r.catalogueFilm))];
    const streams = {};
    for (const f of films) {
      try { streams[f] = (await get(`/${on}/stream/movie/${encodeURIComponent(f)}.json`)).streams || []; } catch (e) {
        // One retry after a pause, then count it as a failed request and go on with the rest.
        await new Promise((s) => setTimeout(s, 10000));
        try { streams[f] = (await get(`/${on}/stream/movie/${encodeURIComponent(f)}.json`)).streams || []; } catch (e2) { check(false, 'request', String(e2.message || e2)); streams[f] = null; }
      }
    }
    for (const r of audit.rows) {
      const s = streams[r.catalogueFilm];
      if (!s) continue;
      const has = s.some((x) => new RegExp(`tubitv\\.com/(en-gb/)?movies/${r.tubiId}(/|$)`).test(x.externalUrl || ''));
      if (r.outcome === 'preserved' && r.tubiLinkCheck?.ok === false) check(!has, 'verified but unavailable on Tubi: hidden', `${r.tubi.name} (tubi ${r.tubiId}) shown though Tubi reports it unavailable`);
      else if (r.outcome === 'preserved') check(has, 'verified Tubi link shown', `${r.tubi.name} (tubi ${r.tubiId}) on ${r.catalogueFilm}`);
      else check(!has, 'wrong or uncertain Tubi link absent', `${r.tubi.name} (tubi ${r.tubiId}) still on ${r.catalogueFilm}`);
    }
    for (const f of films.filter((x) => streams[x])) {
      const yt = streams[f].map((x) => x.ytId).filter(Boolean);
      const expected = audit.youtubeStreams[f] || [];
      check(expected.every((v) => yt.includes(v)), 'YouTube streams unchanged', `${f}: ${yt.length} YouTube streams, expected ${expected.length}`);
    }
    for (const f of [...new Set(audit.rows.filter((r) => r.outcome === 'preserved').map((r) => r.catalogueFilm))].slice(0, 20)) {
      const s = (await get(`/${off}/stream/movie/${encodeURIComponent(f)}.json`)).streams || [];
      check(!s.some((x) => /tubitv\.com/.test(x.externalUrl || '')), 'setting off: no Tubi link', `${f}: Tubi link shown with "other free sources" off`);
    }
    const one = await get(`/${on}/meta/movie/snaija-tubi-${audit.extraListing.tubiId}.json`).catch(() => ({}));
    check(!one.meta, 'wrong own listing gone', `snaija-tubi-${audit.extraListing.tubiId} still listed`);
  } catch (e) {
    check(false, 'request', String(e.message || e));
  }
  for (const [k, [ok, bad]] of Object.entries(counts)) console.log(`${bad ? 'FAIL' : 'ok  '} ${k}: ${ok} passed, ${bad} failed`);
  console.log(`\n${fails.length ? `${fails.length} check(s) failed` : 'all checks passed'}`);
  if (fails.length) process.exitCode = 1;
})();
