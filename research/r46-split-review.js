// Round 46b (research only): case-by-case review of the 40 split cases the Phase 2 dry run proposed to redirect.
// Strict rule: an old ID redirects only when ALL its recognised surviving uploads are in exactly one current film.
const fs = require('fs');
const { execSync } = require('child_process');
const { uploadsOf, primaryOf } = require('../scripts/id-continuity');
const o = JSON.parse(fs.readFileSync('research/out/r46-phase2-dryrun.json', 'utf8'));
const hist = JSON.parse(fs.readFileSync('/tmp/idscan/hist.json', 'utf8'));
const reg = JSON.parse(fs.readFileSync('data/id-registry.json', 'utf8')).ids;
const raw = [...JSON.parse(fs.readFileSync('data/youtube.json', 'utf8')).titles, ...JSON.parse(fs.readFileSync('data/dailymotion.json', 'utf8')).titles];
const byId = new Map(raw.map((t) => [t.id, t]));
const role = new Map(); // videoId -> {id, role}
for (const t of raw) {
  (t.parts || []).forEach((p) => role.set(p.videoId, { id: t.id, role: `part ${p.part}` }));
  (t.alternates || []).forEach((a) => a.parts.forEach((p) => role.set(p.videoId, { id: t.id, role: `backup (${a.label}) part ${p.part}` })));
  (t.episodes || []).forEach((e) => { role.set(e.videoId, { id: t.id, role: `S${e.season}E${e.episode}` }); (e.alternates || []).forEach((x) => role.set(x.videoId, { id: t.id, role: `backup S${e.season}E${e.episode}` })); });
}
const cache = new Map();
const lastEntry = (id) => { const h = hist[id]; const k = `${h.lastCommit}:${h.file}`; if (!cache.has(k)) cache.set(k, new Map(JSON.parse(execSync(`git show ${k}`, { maxBuffer: 1 << 30 })).titles.map((t) => [t.id, t]))); return cache.get(k).get(id); };
const rows = [];
for (const x of o.cases['R3 split'].filter((c) => c.recommendation.startsWith('redirect'))) {
  const e = lastEntry(x.id);
  const oldRoles = new Map();
  (e.parts || []).forEach((p) => oldRoles.set(p.videoId, `part ${p.part}`));
  (e.alternates || []).forEach((a) => a.parts.forEach((p) => oldRoles.set(p.videoId, `backup (${a.label})`)));
  (e.episodes || []).forEach((ep) => { oldRoles.set(ep.videoId, `S${ep.season}E${ep.episode}`); (ep.alternates || []).forEach((y) => oldRoles.set(y.videoId, `backup S${ep.season}E${ep.episode}`)); });
  for (const v of reg[x.id].u) if (!oldRoles.has(v)) oldRoles.set(v, 'earlier version');
  const uploads = [...oldRoles].map(([v, r]) => ({ v, was: r, now: role.get(v) || null }));
  const main = primaryOf(e); const mainNow = role.get(main);
  const holders = [...new Set(uploads.filter((u) => u.now).map((u) => u.now.id))];
  const elsewhere = uploads.filter((u) => u.now && u.now.id !== mainNow.id);
  const backupsElsewhere = elsewhere.filter((u) => /backup/.test(u.was));
  const mainFilm = byId.get(mainNow.id);
  const oldSize = (e.parts || e.episodes || []).length; const newSize = (mainFilm.parts || mainFilm.episodes || []).length;
  const missingInTarget = uploads.filter((u) => !/backup|earlier/.test(u.was) && (!u.now || u.now.id !== mainNow.id));
  rows.push({
    id: x.id, type: e.type, name: e.name, channel: e.channelName, daysListed: x.daysListed, lastSeen: x.lastSeen,
    oldMain: main, mainNowIn: mainNow.id, mainNowRole: mainNow.role, holders,
    uploads, elsewhere: elsewhere.map((u) => `${u.v} (${u.was}) → ${u.now.id.replace(/^snaija-(yt|dm)-/, '')} ${u.now.role}`),
    backupsElsewhere: backupsElsewhere.length, oldPieces: oldSize, targetPieces: newSize,
    targetLacks: missingInTarget.map((u) => `${u.v} (${u.was})${u.now ? ` now in ${u.now.id.replace(/^snaija-(yt|dm)-/, '')}` : ' gone'}`),
    strictRule: 'fails: surviving uploads are in ' + holders.length + ' current films',
  });
}
// Patterns
const pat = (r) => r.targetLacks.length ? 'target lacks pieces the old entry offered (incomplete)' : r.backupsElsewhere ? 'only a backup upload moved elsewhere' : 'an earlier-version upload moved elsewhere';
for (const r of rows) { r.pattern = pat(r); r.decision = 'review (strict rule not met)'; }
fs.writeFileSync('research/out/r46-split-review.json', JSON.stringify(rows, null, 1));
const t = {}; for (const r of rows) t[r.pattern] = (t[r.pattern] || 0) + 1;
console.log(rows.length, t, 'types', rows.reduce((a, r) => ((a[r.type] = (a[r.type] || 0) + 1), a), {}));
for (const r of rows) console.log(`${r.type.padEnd(6)} ${String(r.daysListed).padStart(2)}d | ${r.name.slice(0, 38).padEnd(38)} | main→ ${r.mainNowIn.slice(9, 45)} (${r.mainNowRole}) | pieces ${r.oldPieces}→${r.targetPieces} | elsewhere: ${r.elsewhere.join('; ').slice(0, 110)}`);
