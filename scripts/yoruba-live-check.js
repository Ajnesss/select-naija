#!/usr/bin/env node
'use strict';
// Manual check of the deployed addon for the 0.22.4 Yoruba round: every added film returns all its YouTube uploads
// (and backup copies) in Nuvio's format, titles merged as copies and re-yeared IDs still open the film, the requested
// films in the catalogue are served, and every returned video is public and embeddable (YouTube oEmbed, no key).
// Reads reports/yoruba-audit-0.22.4.json. Exits 1 on any failure. No credentials. Research/verification only.
const fs = require('fs');
const path = require('path');

const BASE = (process.env.ADDON_URL || 'https://select-naija.92-5-24-2.sslip.io').replace(/\/+$/, '');
const root = path.join(__dirname, '..');
const audit = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'yoruba-audit-0.22.4.json'), 'utf8'));
const want = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const get = async (p) => {
  const res = await fetch(`${BASE}${p}`, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${p} → HTTP ${res.status}`);
  return res.json();
};
const oembed = async (v) => {
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v}`)}`, { signal: AbortSignal.timeout(20000) });
  return res.status;
};
const streamIds = async (id) => ((await get(`/stream/movie/${encodeURIComponent(id)}.json`)).streams || []).map((s) => s.ytId).filter(Boolean);

(async () => {
  try {
    const health = await get('/health');
    check(health.version === want, `server version ${health.version} (repository ${want}), commit ${String(health.commit || '').slice(0, 7)}`);
    const seen = new Set();
    for (const t of audit.added) {
      const { meta } = await get(`/meta/movie/${t.id}.json`);
      const ids = await streamIds(t.id);
      const expected = [...t.videoIds, ...t.backupStreams];
      expected.forEach((v) => seen.add(v));
      check(Boolean(meta?.name) && expected.every((v) => ids.includes(v)), `${t.name} (${t.id}): meta "${meta?.name}", ${ids.length} stream(s), expected ${expected.length}`);
    }
    for (const { oldId, keep } of audit.mergedTitles) {
      const ids = await streamIds(oldId);
      const kept = await streamIds(keep);
      check(ids.length > 0 && ids.every((v) => kept.includes(v)), `merged title ${oldId} → ${keep}: ${ids.length} stream(s)`);
    }
    for (const [from, to] of Object.entries(audit.movedIds)) {
      const a = await streamIds(from);
      const b = await streamIds(to);
      check(a.length > 0 && a.join() === b.join(), `moved ID ${from} → ${to}: ${a.length} stream(s)`);
    }
    const adunni = await streamIds('snaija-yt-adunni-2026');
    check(adunni.includes('iP_v1RFghEQ'), `Adunni (Eniola Ajao Films TV): ${adunni.join(', ')}`);
    seen.add('iP_v1RFghEQ');
    const { meta: ada } = await get('/meta/movie/tt30454010.json');
    check(Boolean(ada?.name), `Ada Omo Daddy (tt30454010): meta "${ada?.name}" (Tubi link shown only with "other free sources")`);
    for (const [q, id] of [['Adunni', 'snaija-yt-adunni-2026'], ['Ogun Amotekun', 'snaija-yt-ogun-amotekun-2026'], ['Aaro Ilu', 'snaija-yt-alukoro-the-uprising-2025']]) {
      const { metas = [] } = await get(`/catalog/movie/snaija-search/search=${encodeURIComponent(q)}.json`);
      check(metas.some((m) => m.id === id), `search "${q}" finds ${id} (${metas.length} results)`);
    }
    let bad = 0;
    for (const v of seen) { const s = await oembed(v); if (s !== 200) { bad += 1; check(false, `oEmbed ${v}: HTTP ${s}`); } }
    check(bad === 0, `YouTube oEmbed: ${seen.size - bad} of ${seen.size} videos public and embeddable`);
  } catch (e) {
    check(false, String(e.message || e));
  }
  console.log(`\n${fails.length ? `${fails.length} check(s) failed` : 'all checks passed'}`);
  if (fails.length) process.exitCode = 1;
})();
