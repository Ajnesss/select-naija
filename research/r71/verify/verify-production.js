#!/usr/bin/env node
'use strict';
// R71 post-deploy check from outside the server (GitHub runner). Public install only (no private key here);
// Tubi records are read through the London check point with the same code the addon uses. Prints PASS/FAIL lines.
const BASE = 'https://select-naija.92-5-24-2.sslip.io';
const path = require('path');
const tubi = require('../../../src/providers/tubi');
const { validateStream } = require('../../../src/engine/validate');
const expected = require('./expected-public.json');
let fails = 0;
const report = (ok, t) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${t}`); };
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const cfgFor = (apps) => enc({ langs: ['en', 'yo', 'ig', 'ha', 'other'], rows: [], yt: 'nuvio', apps });
const j = async (p) => { const r = await fetch(BASE + p, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${p} ${r.status}`); return r.json(); };
const key = (s) => s.ytId ? `yt:${s.ytId}` : s.url ? `url:${s.url.split('?')[0]}` : s.externalUrl ? `ext:${s.externalUrl}` : s.infoHash ? `bt:${s.infoHash}` : JSON.stringify(s);
const isInfo = (s) => /^Select Naija\nℹ/.test(s.name || '');

(async () => {
  const h = await j('/health');
  report(String(h.commit).startsWith('6a3d0ba'), `production commit ${String(h.commit).slice(0, 12)}`);
  report(h.titles === 18647, `catalogue ${h.titles} titles (expected 18,647)`);
  const p = await j('/providers.json');
  const prov = p.providers || p;
  for (const k of ['tubi', 'plex']) { const x = prov.find((y) => y.provider === k); report(Boolean(x && x.configured && x.privateOnly), `provider ${k}: ${JSON.stringify(x)}`); }

  // New titles: metadata served by production; episode ids.
  const NEW = [['movie', 'snaija-tubi-694533', 'Klashes'], ['movie', 'snaija-tubi-100057085', 'Dreaming of America'], ['movie', 'snaija-tubi-100021725', 'Father of Today'], ['series', 'snaija-tubi-300019039', 'Road Trip']];
  for (const [type, id, name] of NEW) {
    let m = null; try { m = (await j(`/meta/${type}/${id}.json`)).meta; } catch (e) { m = null; }
    report(m && m.name === name && (type === 'movie' || (m.videos || []).length === 4), `meta ${name}: ${m ? `${m.name} ${m.releaseInfo || ''} ${type === 'series' ? `${(m.videos || []).length} episodes` : ''}` : 'missing'}`);
    const pubSearch = (await j(`/${cfgFor(false)}/catalog/${type}/${type === 'movie' ? 'snaija-search' : 'snaija-search'}/search=${encodeURIComponent(name)}.json`).catch(() => ({ metas: [] }))).metas || [];
    report(!pubSearch.some((x) => x.id === id), `public search does not list ${name} (private-only)`);
    const ps = ((await j(`/stream/${type}/${type === 'series' ? `${id}:1:1` : id}.json`)).streams || []).filter((s) => !isInfo(s));
    report(ps.length === 0, `public install gets no stream for ${name}`);
  }
  // IMDb year safeguard: new aliases route; implausible old id does not.
  for (const [tt, type, name] of [['tt21357116', 'movie', 'Klashes'], ['tt37986737', 'movie', 'Dreaming of America'], ['tt11809212', 'movie', 'Father of Today'], ['tt36512377', 'series', 'Road Trip']]) {
    let m = null; try { m = (await j(`/meta/${type}/${tt}.json`)).meta; } catch { m = null; }
    report(m?.name === name, `IMDb ${tt} (Xperience/Nuvio by IMDb) resolves to ${m ? m.name : 'nothing'}`);
  }
  let old = null; try { old = (await j('/meta/movie/tt0044864.json')).meta; } catch { old = null; }
  report(!old || old.name !== 'Made in Heaven', `safeguard: tt0044864 (1950s film) is not routed to Tubi's Made in Heaven (${old ? old.name : 'no meta'})`);

  // Existing public streams: production must still offer every expected stream (sample of the release gate).
  let same = 0; const bad = [];
  const entries = Object.entries(expected);
  for (let i = 0; i < entries.length; i += 8) {
    await Promise.all(entries.slice(i, i + 8).map(async ([k, want]) => {
      const [mode, id] = k.split('|');
      const type = id.split(':').length === 3 ? 'series' : 'movie';
      try {
        const got = ((await j(`/${cfgFor(mode === 'A')}/stream/${type}/${encodeURIComponent(id)}.json`)).streams || []).filter((s) => !isInfo(s)).map(key);
        const miss = want.split(',').filter((w) => !got.includes(w));
        if (miss.length) bad.push([k, miss.slice(0, 2)]); else same++;
      } catch (e) { bad.push([k, e.message]); }
    }));
  }
  report(bad.length === 0, `existing streams: ${same}/${entries.length} sampled requests keep every stream${bad.length ? ` ; missing: ${JSON.stringify(bad.slice(0, 6))}` : ''}`);

  // Isolation and security.
  for (const id of ['snaija-fs-god-calling', 'snaija-tubi-300013468:1:1']) {
    const t = id.includes(':') ? 'series' : 'movie';
    const s = ((await j(`/stream/${t}/${id}.json`).catch(() => ({ streams: [] }))).streams || []).filter((x) => !isInfo(x));
    report(s.length === 0, `public install: no private stream for ${id}`);
  }
  for (const pth of ['/r/AAAA.BBBB', '/p/AAAA.BBBB/x.m3u8']) { const r = await fetch(BASE + pth, { redirect: 'manual' }); report(r.status === 403 || r.status === 404, `forged ${pth.slice(0, 3)} link refused (${r.status})`); }

  // Live Tubi: the 7 new records, read exactly as the addon does (London check point), stream validated.
  const env = { UK_EDGE_URL: process.env.UK_EDGE_URL, UK_EDGE_TOKEN: process.env.UK_EDGE_TOKEN };
  const extra = require('../../../data/tubi-extra.json');
  const eps = extra.episodes['300019039'] || [];
  const LIVE = [['movies', '694533', 109, 'Klashes'], ['movies', '100057085', null, 'Dreaming of America'], ['movies', '100021725', null, 'Father of Today'], ...eps.map((e) => ['tv-shows', e.tubiId, e.minutes, `Road Trip S${e.season}E${e.episode}`])];
  const byId = new Map((extra.titles || []).map((t) => [String(t.tubiId), t]));
  for (const [kind, vid, mins0, label] of LIVE) {
    const mins = mins0 || parseInt(byId.get(String(vid))?.runtime, 10) || null;
    try {
      const page = `https://tubitv.com/${kind}/${vid}`;
      const r = await fetch(`${env.UK_EDGE_URL.replace(/\/$/, '')}/api/fetch?url=${encodeURIComponent(page)}`, { headers: { 'x-select-naija-token': env.UK_EDGE_TOKEN }, signal: AbortSignal.timeout(30000) });
      const rec = tubi.recordFromPage(await r.text(), vid);
      const s = tubi.pickStream(rec);
      const v = s ? await validateStream(s.url, {}) : null;
      const lenOk = !mins || !s?.seconds || Math.abs(s.seconds / 60 - mins) <= Math.max(kind === 'tv-shows' ? 3 : 10, mins * 0.15);
      report(Boolean(s && v?.ok && lenOk), `live Tubi ${label}: ${s ? `${Math.round(s.seconds / 60)} min (listed ${mins || '?'}), ${s.height}p, DRM-free, ${v?.ok ? 'playlist→variant→segments OK' : `validate: ${v?.reason}`}` : 'no DRM-free stream'}`);
    } catch (e) { report(false, `live Tubi ${label}: ${e.message}`); }
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
