// Brings data/id-registry.json up to date with catalogue builds made by code that did not maintain it (e.g. scheduled
// runs before ID continuity was deployed). Keeps every existing register entry; applies the same continuity
// bookkeeping (scripts/id-continuity.js) to each change between two commits' catalogue files. Never changes a catalogue
// ID: if continuity would have kept or moved an ID differently, it stops and lists the cases for review.
//   node scripts/id-registry-reconcile.js <commit the register was last up to date with>
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { carryIds, readRegistry, writeRegistry, writeMoves, differentPairs, confirmedCopies } = require('./id-continuity');

const ROOT = path.join(__dirname, '..');
const from = process.argv[2];
if (!from) throw new Error('usage: node scripts/id-registry-reconcile.js <commit>');
const registry = readRegistry();
const before = Object.keys(registry.ids).length;
const report = {};
const moves = {};
// Uploads still on the channels (YouTube upload cache) tell "removed by the channel" from "not listed".
const ytAvailable = new Set(Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'youtube-videos.json'), 'utf8'))).flatMap((c) => (c.videos || []).map((v) => v.id)));
for (const [file, prefix] of [['data/youtube.json', 'snaija-yt-'], ['data/dailymotion.json', 'snaija-dm-']]) {
  const old = JSON.parse(execSync(`git -C ${ROOT} show ${from}:${file}`, { maxBuffer: 1 << 30 })).titles;
  const cur = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')).titles;
  const next = JSON.parse(JSON.stringify(cur));
  const r = carryIds(old, next, { registry, prefix, different: differentPairs(), copies: confirmedCopies(), now: new Date().toISOString(), available: prefix === 'snaija-yt-' ? ytAvailable : null });
  const differs = next.map((t, i) => [cur[i].id, t.id]).filter(([a, b]) => a !== b);
  if (differs.length) throw new Error(`${file}: continuity would change ${differs.length} IDs, review first: ${differs.slice(0, 10).map((d) => d.join(' → ')).join('; ')}`);
  Object.assign(moves, r.moves);
  report[file] = { moves: r.moves, accounted: r.accounted };
}
if (Object.keys(registry.ids).length < before) throw new Error('register would lose entries');
writeRegistry(registry);
const added = writeMoves(moves);
console.log(JSON.stringify({ registered: Object.keys(registry.ids).length, before, newRedirects: added, report }, null, 1));
