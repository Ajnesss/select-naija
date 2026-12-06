// One-off: creates data/id-registry.json (scripts/id-continuity.js) from the current catalogue files and every
// committed version of them in git. Read-only on everything else; writes only data/id-registry.json.
//   node scripts/id-registry-seed.js
// Coverage is limited to what git holds: data/youtube.json and data/dailymotion.json as committed from their first
// commits (11-12 Nov 2026). IDs that existed only in a build never committed, or before those files existed, are not
// known. No redirect is created here: IDs that no longer resolve are recorded as "gone" for later review.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { uploadsOf, writeRegistry } = require('./id-continuity');

const ROOT = path.join(__dirname, '..');
const FILES = ['data/youtube.json', 'data/dailymotion.json'];
const git = (args) => execSync(`git -C ${ROOT} ${args}`, { maxBuffer: 1 << 30 }).toString();

const ids = {};
const note = (t, date, state) => {
  const r = ids[t.id] || (ids[t.id] = { first: date, c: t.channel, t: t.type, u: [] });
  r.u = [...new Set([...r.u, ...uploadsOf(t)])];
  r.last = date; r.c = t.channel; r.t = t.type;
  if (state) r.s = state;
};
const firstCommit = {};
for (const file of FILES) {
  const commits = git(`log --reverse --format=%H%x09%cI -- ${file}`).trim().split('\n').filter(Boolean);
  firstCommit[file] = commits[0] && commits[0].split('\t')[1];
  for (const line of commits) {
    const [c, date] = line.split('\t');
    let j; try { j = JSON.parse(git(`show ${c}:${file}`)); } catch { continue; }
    for (const t of j.titles || []) note(t, date);
  }
}
const now = new Date().toISOString();
const live = new Set();
for (const file of FILES) for (const t of JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')).titles || []) { note(t, now, 'live'); live.add(t.id); }
const moves = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'id-moves.json'), 'utf8'));
for (const [id, r] of Object.entries(ids)) {
  if (live.has(id)) continue;
  if (moves[id]) { r.s = 'moved'; r.to = moves[id]; } else { r.s = 'gone'; r.why = 'before continuity: not resolved (review, research/r46-id-continuity.md)'; }
}
const reg = {
  about: 'Every catalogue ID issued for YouTube/Dailymotion films, with the uploads it has held (u), its channel (c), type (t) and state (s: live, moved → to, gone + why). Written by every rebuild (scripts/id-continuity.js); IDs are never removed. A new ID registered to uploads an entry does not hold is never reused for it.',
  coverage: {
    from: firstCommit,
    seededAt: now,
    limits: 'Seeded from git history: only builds that were committed are covered (from the first commit of each file). IDs that existed only in uncommitted builds, or before these files existed, are unknown. FaithStream, Tubi, TMDB and hand-curated IDs are not covered (FaithStream IDs are name-based and are left unchanged).',
  },
  ids,
};
writeRegistry(reg, path.join(ROOT, 'data', 'id-registry.json'));
const states = {}; for (const r of Object.values(ids)) states[r.s] = (states[r.s] || 0) + 1;
console.log({ ids: Object.keys(ids).length, states });
