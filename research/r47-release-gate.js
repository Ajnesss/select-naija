#!/usr/bin/env node
'use strict';
// Round 47 release gate: snapshots one checkout (default: this repo) so two checkouts can be diffed.
//   node research/r47-release-gate.js snapshot <repoDir> <out.json>
//   node research/r47-release-gate.js diff <before.json> <after.json>
// Snapshot = catalogue IDs, alias (redirect) map, ID register, id-moves, and for EVERY title (every episode of a
// series) the playable streams Nuvio receives under both "Other free sources" settings. Information-only rows
// (name starts "Select Naija\nℹ") are counted separately: they never count as streams.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const h = (x) => crypto.createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 16);
const isInfo = (s) => /^Select Naija\nℹ/.test(s.name || '');
const key = (s) => s.ytId ? `yt:${s.ytId}` : s.url ? `url:${s.url.split('?')[0]}` : s.externalUrl ? `ext:${s.externalUrl}` : s.infoHash ? `bt:${s.infoHash}` : JSON.stringify(s);

async function snapshot(repo) {
  const { loadData } = require(path.join(repo, 'src/data'));
  const { buildStreams } = require(path.join(repo, 'src/streams'));
  const cat = require(path.join(repo, 'src/catalog'));
  const dataDir = path.join(repo, 'data');
  const now = Date.parse('2026-12-07T21:00:00Z');
  const d = loadData(dataDir, { now });
  const fetchImpl = async () => ({ ok: false, status: 503, json: async () => ({}) });
  const out = {
    titles: d.titles.length, ids: h(d.titles.map((t) => t.id).sort()), aliases: d.alias.size, aliasMap: h([...d.alias.entries()].sort()),
    registry: h(fs.readFileSync(path.join(dataDir, 'id-registry.json'))), moves: h(fs.readFileSync(path.join(dataDir, 'id-moves.json'))),
    links: d.allLinks.length, streams: {}, info: {}, totals: {},
  };
  const reqs = [];
  for (const t of d.titles) {
    if (t.type === 'series' && t.videos?.length) for (const v of t.videos) reqs.push(['series', `${t.id}:${v.season}:${v.episode}`]);
    else reqs.push([t.type, t.id]);
  }
  for (const a of [...d.alias.keys()].slice(0, 400)) reqs.push([d.byId.get(d.alias.get(a))?.type || 'movie', a]); // redirects still answer
  for (const apps of [false, true]) {
    let n = 0; let inf = 0; let withAny = 0; let inApp = 0; let ext = 0; let withInApp = 0;
    for (const [type, id] of reqs) {
      const s = await buildStreams(type, id, d, { fetchImpl, now, apps, env: {}, youtube: 'nuvio' });
      const play = s.filter((x) => !isInfo(x));
      const info = s.filter(isInfo);
      n += play.length; inf += info.length; if (play.length) withAny += 1;
      const ia = play.filter((x) => x.ytId || x.url).length; inApp += ia; ext += play.length - ia; if (ia) withInApp += 1;
      if (play.length) out.streams[`${apps ? 'A' : 'Y'}|${id}`] = play.map(key).join(',');
      if (info.length) out.info[`${apps ? 'A' : 'Y'}|${id}`] = info.map((x) => x.title.split('\n')[0]);
    }
    out.totals[apps ? 'appsOn' : 'appsOff'] = { requests: reqs.length, streams: n, inApp, externalLinks: ext, infoRows: inf, requestsWithStream: withAny, requestsWithInApp: withInApp };
  }
  out.rows = {};
  for (const r of cat.ROWS || []) out.rows[`${r.type}|${r.id}`] = h(cat.queryCatalog(r.type, r.id, {}, d, now).map((m) => m.id));
  return out;
}

function diff(a, b) {
  const rep = { same: {}, changed: {} };
  for (const k of ['titles', 'ids', 'aliases', 'aliasMap', 'registry', 'moves', 'links']) (a[k] === b[k] ? rep.same : rep.changed)[k] = a[k] === b[k] ? a[k] : [a[k], b[k]];
  const keys = new Set([...Object.keys(a.streams), ...Object.keys(b.streams)]);
  const changed = [...keys].filter((k) => a.streams[k] !== b.streams[k]);
  rep.streamSetsChanged = changed.length;
  rep.streamExamples = changed.slice(0, 10).map((k) => ({ k, before: a.streams[k], after: b.streams[k] }));
  rep.totals = { before: a.totals, after: b.totals };
  rep.infoRowsAdded = Object.keys(b.info).filter((k) => !a.info[k]).length;
  rep.infoExamples = Object.entries(b.info).filter(([k]) => !a.info[k]).slice(0, 12);
  rep.rowsChanged = Object.keys({ ...a.rows, ...b.rows }).filter((k) => a.rows[k] !== b.rows[k]);
  return rep;
}

if (require.main === module) {
  const [cmd, x, y] = process.argv.slice(2);
  if (cmd === 'snapshot') snapshot(path.resolve(x)).then((s) => { fs.writeFileSync(y, JSON.stringify(s)); console.log(JSON.stringify({ ...s, streams: Object.keys(s.streams).length, info: Object.keys(s.info).length }, null, 1)); });
  else if (cmd === 'diff') console.log(JSON.stringify(diff(JSON.parse(fs.readFileSync(x)), JSON.parse(fs.readFileSync(y))), null, 1));
}
module.exports = { snapshot, diff };
