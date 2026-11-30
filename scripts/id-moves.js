// Old entry IDs that a re-parse replaced (fragments that joined their real film) keep working: each points to the
// entry that now holds most of its videos. Usage: node scripts/id-moves.js <old youtube.json>  (adds, never removes)
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'data', 'id-moves.json');
const before = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).titles;
const after = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'youtube.json'), 'utf8')).titles;
const vids = (t) => [...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId)), ...(t.episodes || []).flatMap((e) => [e.videoId, ...(e.alternates || []).map((o) => o.videoId)])];
const owner = new Map(); for (const t of after) for (const v of vids(t)) owner.set(v, t.id);
const ids = new Set(after.map((t) => t.id));
const moves = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
let added = 0, unplaced = 0;
for (const t of before) {
  if (ids.has(t.id) || moves[t.id]) continue;
  const count = new Map(); for (const v of vids(t)) { const o = owner.get(v); if (o) count.set(o, (count.get(o) || 0) + 1); }
  const best = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
  if (best) { moves[t.id] = best[0]; added += 1; } else unplaced += 1;
}
fs.writeFileSync(file, `${JSON.stringify(moves, null, 1)}\n`);
console.log({ added, unplaced, total: Object.keys(moves).length });
