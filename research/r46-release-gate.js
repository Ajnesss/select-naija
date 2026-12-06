// Round 46 release gate for ID continuity (read-only on data/: restores every file it touches).
// Usage: node research/r46-release-gate.js <live commit>   e.g. origin/main
// 1. offline rebuild of the YouTube catalogue with the new code == the live commit's youtube.json (titles byte-identical)
// 2. the 120 0.24.0 films identical; 3. register and redirects unchanged by the rebuild; 4. the server loads the same
// titles, links and aliases with old and new code; 5. the 40 split cases have no redirect and stay recorded for review;
// 6. register consistent with the catalogue files.
const fs = require('fs');
const { execSync } = require('child_process');
const live = process.argv[2] || 'origin/main';
const sh = (c) => execSync(c, { maxBuffer: 1 << 30 }).toString();
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`); };
const liveYt = JSON.parse(sh(`git show ${live}:data/youtube.json`));
const keep = ['data/youtube.json', 'data/id-registry.json', 'data/id-moves.json', 'data/youtube-videos.json', 'data/youtube-channels.json'].map((f) => [f, fs.readFileSync(f)]);
try {
  check('working catalogue equals live', JSON.stringify(JSON.parse(fs.readFileSync('data/youtube.json', 'utf8')).titles) === JSON.stringify(liveYt.titles));
  sh('node scripts/discover-youtube.js --reparse');
  const b = JSON.parse(fs.readFileSync('data/youtube.json', 'utf8'));
  check('rebuild: titles byte-identical to live (IDs, order, parts, backups, episodes, aliases, languages)', JSON.stringify(b.titles) === JSON.stringify(liveYt.titles), `${b.titles.length} vs ${liveYt.titles.length}`);
  const f24 = (t) => t.filter((x) => ['MRLATINTV', 'ANIKE AMI TV'].includes(x.channelName));
  check('0.24.0 films identical', JSON.stringify(f24(b.titles)) === JSON.stringify(f24(liveYt.titles)) && f24(b.titles).length === 120, `${f24(b.titles).length} films`);
  check('register unchanged by rebuild', fs.readFileSync('data/id-registry.json').equals(keep[1][1]));
  check('redirects unchanged by rebuild', fs.readFileSync('data/id-moves.json').equals(keep[2][1]));
} finally { for (const [f, buf] of keep) fs.writeFileSync(f, buf); }
// Server: old code (live commit) vs new code on the same data.
fs.rmSync('/tmp/gate-old', { recursive: true, force: true });
sh(`git worktree add -q --detach /tmp/gate-old ${live}`);
try {
  const N = require('../src/data').loadData('data'); const O = require('/tmp/gate-old/src/data').loadData('data');
  const same = (f) => JSON.stringify(f(O)) === JSON.stringify(f(N));
  check('server: titles identical', same((d) => d.titles.map((t) => [t.id, t.name, t.languages])), `${N.titles.length}`);
  check('server: links identical', same((d) => d.allLinks.map((l) => [l.id, l.titleId])), `${N.allLinks.length}`);
  check('server: aliases identical', same((d) => [...d.alias]), `${N.alias.size}`);
  check('server: no redirect rejected', (N.rejectedMoves || []).length === 0);
} finally { sh('git worktree remove --force /tmp/gate-old'); }
// Split cases.
const split = JSON.parse(fs.readFileSync('research/out/r46-split-review.json', 'utf8')).map((r) => r.id);
const moves = JSON.parse(fs.readFileSync('data/id-moves.json', 'utf8'));
const reg = JSON.parse(fs.readFileSync('data/id-registry.json', 'utf8')).ids;
check('40 split cases: no redirect', split.length === 40 && split.every((id) => !moves[id]));
check('40 split cases: recorded, not live', split.every((id) => reg[id] && reg[id].s === 'gone'));
// Register consistency.
const listed = new Set(['data/youtube.json', 'data/dailymotion.json'].flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')).titles.map((t) => t.id)));
check('register: every listed ID registered live', [...listed].every((id) => reg[id] && reg[id].s === 'live'), `${listed.size} IDs`);
check('register: every registered live ID listed', Object.entries(reg).every(([id, r]) => r.s !== 'live' || listed.has(id)));
check('redirects: every target registered', Object.values(moves).every((to) => reg[to]));
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exitCode = failed ? 1 : 0;
