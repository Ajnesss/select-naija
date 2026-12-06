// Round 46, Phase 2 DRY RUN (research only; writes nothing in data/). Proposes what to do with every catalogue ID
// that no longer resolves, using upload identity only (data/id-registry.json, git history of the catalogue files).
// Output: research/out/r46-phase2-dryrun.json. Needs /tmp/idscan/hist.json (git history scan, research/r46-id-continuity.md).
const fs = require('fs');
const { execSync } = require('child_process');
const { loadData } = require('../src/data');
const { uploadsOf, primaryOf } = require('../scripts/id-continuity');
const hist = JSON.parse(fs.readFileSync('/tmp/idscan/hist.json', 'utf8'));
const reg = JSON.parse(fs.readFileSync('data/id-registry.json', 'utf8')).ids;
const d = loadData('data');
const raw = [...JSON.parse(fs.readFileSync('data/youtube.json', 'utf8')).titles, ...JSON.parse(fs.readFileSync('data/dailymotion.json', 'utf8')).titles];
const rawById = new Map(raw.map((t) => [t.id, t]));
const owner = new Map(); for (const t of raw) for (const v of uploadsOf(t)) owner.set(v, t.id);
const resolves = (id) => d.byId.has(id) || d.alias.has(id);
const different = new Set((JSON.parse(fs.readFileSync('data/different-uploads.json', 'utf8')).uploads || []).map((u) => `${u.title}|${u.videoId}`));
let frames = null; try { frames = require('./r43-compare').F; } catch { /* no frame data */ }
const lastEntry = (id) => { const h = hist[id]; const j = JSON.parse(execSync(`git show ${h.lastCommit}:${h.file}`, { maxBuffer: 1 << 30 })); return j.titles.find((t) => t.id === id); };
// Live IDs whose uploads now share nothing with an earlier version of the same ID.
const reusedLive = new Map();
for (const [id, h] of Object.entries(hist)) {
  const t = rawById.get(id); if (!t) continue;
  const cur = new Set(uploadsOf(t));
  const earlier = h.versions.filter((x) => x.v && !x.v.split(',').some((v) => cur.has(v)));
  if (earlier.length) reusedLive.set(id, earlier.map((x) => ({ date: x.date.slice(0, 10), name: x.name, uploads: x.v.split(',') })));
}
const out = { generatedAt: new Date().toISOString(), coverage: JSON.parse(fs.readFileSync('data/id-registry.json', 'utf8')).coverage, classes: {}, cases: {} };
const add = (k, x) => { (out.cases[k] = out.cases[k] || []).push(x); };
for (const [id, h] of Object.entries(hist)) {
  if (resolves(id)) continue;
  const r = reg[id] || {};
  const ups = (r.u || []).filter((v) => !different.has(`${id}|${v}`));
  const owners = {}; for (const v of ups) { const o = owner.get(v); if (o) owners[o] = (owners[o] || 0) + 1; }
  const holders = Object.keys(owners);
  const base = { id, name: h.name, channel: h.channel, firstSeen: h.first.slice(0, 10), lastSeen: h.last.slice(0, 10), daysListed: Math.round((Date.parse(h.last) - Date.parse(h.first)) / 864e5), uploads: ups.length };
  if (!holders.length) { add('R5 removed', { ...base }); continue; }
  const target = holders[0];
  if (holders.length > 1) {
    const e = lastEntry(id); const p = e && primaryOf(e); const ph = p && owner.get(p);
    add('R3 split', { ...base, holders: owners, oldMainUpload: p, mainUploadNowIn: ph || null,
      recommendation: ph && owners[ph] === Math.max(...Object.values(owners)) && Object.values(owners).filter((n) => n === owners[ph]).length === 1 ? `redirect to ${ph} (holds the old main upload and most uploads)` : ph ? `review: ${ph} holds the old main upload but not most uploads` : 'review: old main upload gone; no single successor' });
    continue;
  }
  const finalTarget = d.alias.get(target) || target;
  if (reusedLive.has(target)) {
    const earlier = reusedLive.get(target);
    const hashed = frames ? ups.filter((v) => frames.has(v)).length : null;
    add('R4 target ID reused', { ...base, target, targetNow: rawById.get(target)?.name, targetEarlier: earlier, shared: owners[target],
      framesAvailable: hashed, recommendation: 'redirect only after a frame check confirms the target is this film (the target ID itself once held a different upload set); until then no redirect' });
    continue;
  }
  const all = owners[target] === ups.length;
  // Names are never evidence, but a number that differs between the two names (Isioma / Isioma 2) is a warning that
  // the old grouping itself may have joined a sequel: those go to review instead of a redirect.
  // Part, episode and season numbers mark pieces of one film or show, not sequels: they are left out of the check.
  const nums = (n) => (String(n).replace(/\b(?:part|pt|episode|ep|eps|season|s|e|vol|volume|chapter)\.?\s*\d{1,3}\b/gi, ' ').replace(/\bs\d{1,2}\s*e\d{1,3}\b/gi, ' ')
    .match(/\b\d{1,2}\b/g) || []).sort().join(',');
  const targetName = rawById.get(target)?.name || '';
  const sequelRisk = nums(h.name) !== nums(targetName);
  const e2 = all ? null : lastEntry(id); const mainSurvives = e2 ? owner.get(primaryOf(e2)) === target : true;
  add(all ? 'R1 all uploads in one film' : 'R2 survivors in one film', { ...base, target: finalTarget, targetName, shared: owners[target], sequelRisk, mainUploadSurvives: mainSurvives,
    recommendation: sequelRisk ? 'review: names differ by a number (possible sequel joined by the old grouping)'
      : all ? 'redirect (every upload of the old ID is in the target)'
        : 'redirect (the surviving uploads are all in the target; the rest were removed by the channel)' });
}
out.reusedLive = [...reusedLive].map(([id, earlier]) => ({ id, now: rawById.get(id)?.name, nowUploads: uploadsOf(rawById.get(id)), earlier, recommendation: 'frame-check the earlier and current uploads; if different films, the old saved ID opens a different film today: decide per case (new ID for one of them + redirect), never automatically' }));
for (const [k, list] of Object.entries(out.cases)) out.classes[k] = { ids: list.length, listedAtLeastADay: list.filter((x) => x.daysListed >= 1).length, lastSeenFrom16Nov: list.filter((x) => x.lastSeen >= '2026-11-16').length };
out.classes['live IDs that now hold a different upload set'] = { ids: out.reusedLive.length };
fs.writeFileSync('research/out/r46-phase2-dryrun.json', JSON.stringify(out, null, 1));
console.log(out.classes);
