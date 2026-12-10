#!/usr/bin/env node
'use strict';
// 0.26.0: writes data/title-guard.json — the famous-title guard's verdicts (src/title-guard.js) for channel entries
// whose name or alternative name is the name of a notable release. Reads only; changes no catalogue data, ID,
// redirect or stream. Run after a catalogue rebuild: node scripts/title-guard.js
const fs = require('fs');
const path = require('path');
const { loadData } = require('../src/data');
const { buildGuard } = require('../src/title-guard');

function writeGuard(dataDir) {
  const data = loadData(dataDir);
  const g = buildGuard(data, dataDir);
  const entries = {};
  const ids = new Set([...g.notes.keys(), ...g.demote.keys(), ...g.hiddenNames.keys()]);
  for (const id of [...ids].sort()) {
    const t = data.byId.get(id);
    entries[id] = {
      name: t.name,
      ...(g.notes.has(id) ? { note: g.notes.get(id) } : {}),
      ...(g.demote.has(id) ? { demote: [...g.demote.get(id)] } : {}),
      ...(g.hiddenNames.has(id) ? { hiddenNames: [...g.hiddenNames.get(id)] } : {}),
      findings: g.findings.filter((f) => f.entry === id && f.outcome !== 'unverifiable').map((f) => ({ name: f.name, via: f.via, release: `${f.release} (${f.year})`, outcome: f.outcome, evidence: f.evidence, conflicts: f.conflicts })),
    };
  }
  const counts = {};
  for (const f of g.findings) counts[f.outcome] = (counts[f.outcome] || 0) + 1;
  const out = { generatedAt: new Date().toISOString(), comparisons: g.findings.length, outcomes: counts, entries };
  fs.writeFileSync(path.join(dataDir, 'title-guard.json'), `${JSON.stringify(out, null, 1)}\n`);
  return out;
}

if (require.main === module) {
  const out = writeGuard(path.join(__dirname, '..', 'data'));
  console.log(`title guard: ${out.comparisons} comparisons`, out.outcomes, `${Object.keys(out.entries).length} entries affected`);
}
module.exports = { writeGuard };
