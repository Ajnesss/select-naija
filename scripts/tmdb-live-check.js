#!/usr/bin/env node
'use strict';
// Manual check of the deployed addon for the 0.22.7 TMDB identity fix (reports/tmdb-identity-0.22.7.json): every
// audited channel title shows TMDB details (poster, year) only if its TMDB record was verified as the same film, and
// still returns its YouTube streams. Metadata only: this checks what the addon describes, not playback. No credentials.
const fs = require('fs');
const path = require('path');

const BASE = (process.env.ADDON_URL || 'https://select-naija.92-5-24-2.sslip.io').replace(/\/+$/, '');
const audit = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'reports', 'tmdb-identity-0.22.7.json'), 'utf8'));
const want = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')).version;
const counts = {};
const fails = [];
const check = (ok, kind, msg) => { counts[kind] = counts[kind] || [0, 0]; counts[kind][ok ? 0 : 1] += 1; if (!ok) { fails.push(msg); console.log(`FAIL ${msg}`); } };
const get = async (p) => {
  for (let i = 0; i < 4; i++) {
    try { const r = await fetch(`${BASE}${p}`, { signal: AbortSignal.timeout(30000) }); if (r.ok) return r.json(); } catch {}
    await new Promise((s) => setTimeout(s, 2000 * (i + 1)));
  }
  throw new Error(`${p} failed`);
};

(async () => {
  try {
    const health = await get('/health');
    check(health.version === want, 'version', `server version ${health.version} (repository ${want})`);
    console.log(`server ${health.version}, commit ${String(health.commit || '').slice(0, 7)}`);
  } catch (e) { check(false, 'request', String(e.message || e)); }
  const seen = new Set();
  for (const r of audit.rows) {
    if (!r.servedAs || seen.has(r.servedAs)) continue;
    seen.add(r.servedAs);
    try {
      const { meta } = await get(`/meta/${r.type || 'movie'}/${encodeURIComponent(r.servedAs)}.json`);
      const tmdbPoster = /image\.tmdb\.org/.test(meta?.poster || '');
      if (r.outcome === 'kept') check(tmdbPoster === /image\.tmdb\.org/.test(r.served.poster || '') && String(meta.releaseInfo || '').startsWith(String(r.served.year)), 'verified TMDB details shown', `${r.servedAs}: poster ${meta?.poster}, year ${meta?.releaseInfo}`);
      else check(!tmdbPoster || /image\.tmdb\.org/.test(r.served.poster || ''), 'rejected or uncertain TMDB details absent', `${r.servedAs}: TMDB poster still shown`);
      if (r.type === 'series' && r.source === 'tubi') { /* a Tubi series opens Tubi: no episodes here */ } else if (r.type === 'series') check((meta?.videos || []).length > 0, 'series episodes listed', `${r.servedAs}: no episodes`);
      else if (r.youtubeStreams.length) {
        const s = ((await get(`/stream/movie/${encodeURIComponent(r.servedAs)}.json`)).streams || []).map((x) => x.ytId).filter(Boolean);
        check(r.youtubeStreams.every((v) => s.includes(v)), 'YouTube streams unchanged', `${r.servedAs}: ${s.length} returned, expected ${r.youtubeStreams.length}`);
      }
    } catch (e) { check(false, 'request', String(e.message || e)); }
  }
  for (const [k, [ok, bad]] of Object.entries(counts)) console.log(`${bad ? 'FAIL' : 'ok  '} ${k}: ${ok} passed, ${bad} failed`);
  console.log(`\n${fails.length ? `${fails.length} check(s) failed` : 'all checks passed'}`);
  if (fails.length) process.exitCode = 1;
})();
