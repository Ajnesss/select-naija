#!/usr/bin/env node
'use strict';
// Pins every data/same-film.json group to the uploads its entries held when the group was verified:
// group.pinned = { entryId: [videoId, ...] }. src/data.js only merges an entry that still holds one of its pinned
// uploads, so an entry ID that later holds a different film (AFOREVO STAGE reuses one title for several films and
// only the longest upload keeps the entry) stays a separate film instead of becoming a wrong stream.
// Run after any identity script rewrites data/same-film.json. Frame groups are pinned only when the drift audit
// (scripts/same-film-drift.js) still finds their frame match in the current uploads; existing pins are kept.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const file = path.join(root, 'data', 'same-film.json');
const raw = fs.readFileSync(file, 'utf8');
const doc = JSON.parse(raw);
const { out } = require('./same-film-drift');
const drifted = new Set(out.driftRows.map((r) => `${r.keep}|${r.member}`));
const titles = new Map();
for (const f of ['youtube.json', 'dailymotion.json']) {
  const p = path.join(root, 'data', f);
  if (fs.existsSync(p)) for (const t of JSON.parse(fs.readFileSync(p, 'utf8')).titles) titles.set(t.id, t);
}
const own = (t) => [...new Set([...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))])].filter(Boolean);
let pinnedGroups = 0; let kept = 0; const refused = [];
for (const g of doc.groups) {
  if (g.pinned) { kept += 1; continue; }
  const bad = g.titles.filter((id) => id !== g.keep && drifted.has(`${g.keep}|${id}`));
  if (bad.length) { refused.push({ keep: g.keep, drifted: bad }); continue; }
  const pinned = {};
  for (const id of g.titles) { const t = titles.get(id); if (t && own(t).length) pinned[id] = own(t); }
  g.pinned = pinned;
  pinnedGroups += 1;
}
fs.writeFileSync(file, JSON.stringify(doc, null, 1) + (raw.endsWith('\n') ? '\n' : ''));
console.log(JSON.stringify({ groups: doc.groups.length, newlyPinned: pinnedGroups, alreadyPinned: kept, refused }, null, 1));
if (refused.length) process.exitCode = 1;
