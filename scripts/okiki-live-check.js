#!/usr/bin/env node
'use strict';
// Manual check of the deployed addon for the 0.22.5 Okiki Tv+ duplicate audit: every consolidated film returns every
// YouTube upload of its copies, each old (absorbed) ID returns the same streams, each old title finds the kept film,
// probable duplicates are still separate films, and every returned video is public and embeddable (YouTube oEmbed,
// no key). Reads reports/okiki-duplicates-0.22.5.json. Exits 1 on any failure. No credentials. Verification only.
const fs = require('fs');
const path = require('path');

const BASE = (process.env.ADDON_URL || 'https://select-naija.92-5-24-2.sslip.io').replace(/\/+$/, '');
const root = path.join(__dirname, '..');
const audit = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'okiki-duplicates-0.22.5.json'), 'utf8'));
const want = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const fails = [];
const counts = {};
const check = (ok, kind, msg) => { counts[kind] = counts[kind] || [0, 0]; counts[kind][ok ? 0 : 1] += 1; if (!ok) { fails.push(msg); console.log(`FAIL ${msg}`); } };
const get = async (p, tries = 3) => {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(`${BASE}${p}`, { signal: AbortSignal.timeout(30000) }); if (r.ok) return r.json(); } catch {}
    await new Promise((s) => setTimeout(s, 1000 * (i + 1)));
  }
  throw new Error(`${p} failed`);
};
const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = items[i++]; try { await fn(k); } catch (e) { check(false, 'request', String(e.message || e)); } } })); };
const ids = async (id) => ((await get(`/stream/movie/${encodeURIComponent(id)}.json`)).streams || []).map((s) => s.ytId).filter(Boolean);

(async () => {
  const health = await get('/health');
  check(health.version === want, 'version', `server version ${health.version} (repository ${want})`);
  console.log(`server ${health.version}, commit ${String(health.commit || '').slice(0, 7)}`);
  const seen = new Set();
  await pool(audit.consolidations, 4, async (c) => {
    const got = await ids(c.keep);
    const expected = c.streams.filter(Boolean);
    expected.forEach((v) => seen.add(v));
    check(expected.every((v) => got.includes(v)) && new Set(got).size === got.length, 'kept film streams', `${c.keep}: ${got.length} returned, expected ${expected.length}`);
    for (const a of c.absorbed) {
      const old = await ids(a.id);
      check(old.length === got.length && old.every((v) => got.includes(v)), 'old ID', `${a.id} → ${c.keep}: ${old.length} stream(s)`);
      const { metas = [] } = await get(`/catalog/movie/snaija-search/search=${encodeURIComponent(a.name)}.json`);
      check(metas.some((m) => m.id === c.keep), 'old title search', `search "${a.name}" finds ${c.keep} (${metas.length} results)`);
    }
  });
  const probable = audit.rows.filter((r) => r.class === 'probable');
  await pool(probable, 4, async (r) => {
    const a = await ids(r.entryA.id);
    const b = await ids(r.entryB.id);
    const sameSet = a.length === b.length && a.every((v) => b.includes(v));
    check(a.length > 0 && b.length > 0 && !sameSet, 'probable kept separate', `${r.entryA.id} / ${r.entryB.id}: ${a.length} and ${b.length} stream(s)`);
  });
  for (const [from, to] of Object.entries(audit.redirects || {})) {
    const a = await ids(from);
    const b = await ids(to);
    check(a.length > 0 && a.join() === b.join(), 'redirected ID', `${from} → ${to}: ${a.length} stream(s)`);
  }
  let n = 0;
  await pool([...seen], 6, async (v) => {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v}`)}`, { signal: AbortSignal.timeout(20000) });
    n += 1;
    check(res.status === 200, 'oEmbed', `oEmbed ${v}: HTTP ${res.status}`);
  });
  for (const [k, [ok, bad]] of Object.entries(counts)) console.log(`${bad ? 'FAIL' : 'ok  '} ${k}: ${ok} passed, ${bad} failed`);
  console.log(`\n${fails.length ? `${fails.length} check(s) failed` : 'all checks passed'}`);
  if (fails.length) process.exitCode = 1;
})();
