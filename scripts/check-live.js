#!/usr/bin/env node
'use strict';
// Full stream check of every title served by live providers (FaithStream), run inside the nightly
// "Live providers" job. For each film / episode: ask the provider for a fresh link exactly as Nuvio would,
// then validate it (playlist → variant → segments). Results accumulate in data/live-health.json so the
// coverage report can show which streams survive repeated checks. Never stores URLs or tokens.
const fs = require('fs');
const path = require('path');
const { createEngine } = require('../src/engine');
const { loadData } = require('../src/data');
const { resolveRequest } = require('../src/engine/matcher');

const FILE = path.join(__dirname, '..', 'data', 'live-health.json');
const KEEP = 30;

(async () => {
  const data = loadData(path.join(__dirname, '..', 'data'));
  const prev = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { items: {} };
  const engine = createEngine({});
  await engine.warm();
  const at = new Date().toISOString();
  const targets = [];
  for (const t of data.titles.filter((x) => x.live?.length)) {
    if (t.type === 'series') for (const v of t.videos || []) targets.push({ key: `${t.id}:${v.season}:${v.episode}`, type: 'series', id: `${t.id}:${v.season}:${v.episode}` });
    else targets.push({ key: t.id, type: 'movie', id: t.id });
  }
  let ok = 0;
  for (const x of targets) {
    const req = await resolveRequest(x.type, x.id, { data });
    const { reports } = await engine.run({ ...req, private: true }, { verify: true, useCache: false });
    const results = reports.flatMap((r) => r.results.map((y) => ({ provider: r.provider, v: y.validation })));
    const good = results.filter((y) => y.v?.ok);
    const entry = prev.items[x.key] || { checks: [] };
    const result = good.length ? 'ok' : results.length ? `failed: ${results[0].v?.reason || 'unknown'}` : `no stream: ${reports.map((r) => r.error || r.status).join('; ')}`;
    entry.checks = [...entry.checks, { at, result, streams: results.length, working: good.length, maxHeight: Math.max(0, ...good.flatMap((y) => y.v.heights || [])) || null }].slice(-KEEP);
    entry.provider = results[0]?.provider || entry.provider || data.byId.get(x.id.split(':')[0])?.live?.[0] || null;
    if (good.length) { entry.lastOkAt = at; entry.failingSince = null; ok += 1; } else entry.failingSince = entry.failingSince || at;
    prev.items[x.key] = entry;
    console.log(`${good.length ? 'OK  ' : 'FAIL'} ${x.key} ${good.length ? `${good.length}/${results.length} working${entry.checks.at(-1).maxHeight ? `, up to ${entry.checks.at(-1).maxHeight}p` : ''}` : result}`);
  }
  // Titles no longer served by a live provider (renamed, merged differently, removed) leave the report.
  const current = new Set(targets.map((x) => x.key));
  for (const k of Object.keys(prev.items)) if (!current.has(k)) delete prev.items[k];
  prev.generatedAt = at;
  fs.writeFileSync(FILE, `${JSON.stringify(prev, null, 1)}\n`);
  console.log(`\nlive providers: ${ok}/${targets.length} films/episodes passed the stream check`);
})().catch((e) => { console.error(e); process.exit(1); });
