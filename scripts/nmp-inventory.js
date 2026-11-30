// Inventory of every Nigerian Movies Plus upload (offline): in the catalogue or not, and why not.
// Usage: node scripts/nmp-inventory.js [youtube.json] → reports/nmp-inventory.json
const fs = require('fs');
const path = require('path');
const { parseTitle, groupKey } = require('./discover-dailymotion');
const root = path.join(__dirname, '..');
const NAME = 'Nigerian Movies Plus';
const videos = Object.values(require('../data/youtube-videos.json')).find((c) => c.title === NAME).videos;
const titles = JSON.parse(fs.readFileSync(process.argv[2] || path.join(root, 'data', 'youtube.json'), 'utf8')).titles.filter((t) => t.channelName === NAME);
const health = require('../data/youtube-health.json').videos;
const where = new Map();
for (const t of titles) {
  for (const p of t.parts || []) where.set(p.videoId, { title: t.id, role: (t.parts.length > 1 ? `part ${p.part}` : 'film') });
  for (const a of t.alternates || []) for (const p of a.parts) where.set(p.videoId, { title: t.id, role: a.label });
  for (const e of t.episodes || []) where.set(e.videoId, { title: t.id, role: 'episode' });
}
const src = fs.readFileSync(path.join(__dirname, 'discover-dailymotion.js'), 'utf8');
const SKIP = new RegExp(src.match(/const SKIP = \/(.*)\/i;/)[1], 'i');
const rows = videos.map((v) => {
  const w = where.get(v.id);
  let reason = null;
  if (!w) {
    if (v.private || (v.status && v.status !== 'published')) reason = 'private or not published';
    else if ((v.duration || 0) < 20 * 60) reason = 'under 20 minutes (clip, trailer or short)';
    else if (SKIP.test(v.title || '')) reason = 'trailer/recap/non-film title';
    else {
      const p = parseTitle(v.title || '');
      const key = groupKey(p.name || '').replace(/ /g, '');
      const sameName = titles.find((t) => groupKey(t.name).replace(/ /g, '') === key);
      reason = sameName ? 'same short name as another upload: dropped (not the same length, not a numbered part)' : 'not grouped (other)';
    }
  }
  return { id: v.id, title: v.title, minutes: Math.round((v.duration || 0) / 60), uploaded: new Date((v.created_time || 0) * 1000).toISOString().slice(0, 10),
    hasBar: /\|/.test(v.title || ''), inCatalogue: Boolean(w), entry: w?.title || null, role: w?.role || null, reason, available: health[v.id]?.api || 'unchecked' };
});
const full = rows.filter((r) => r.minutes >= 30);
const tally = (xs, k) => xs.reduce((o, r) => ((o[r[k] || 'in catalogue'] = (o[r[k] || 'in catalogue'] || 0) + 1), o), {});
const summary = { uploads: rows.length, fullLength30plus: full.length, inCatalogue30plus: full.filter((r) => r.inCatalogue).length, missing30plus: full.filter((r) => !r.inCatalogue).length,
  reasonsAll: tally(rows.filter((r) => !r.inCatalogue), 'reason'), reasons30plus: tally(full.filter((r) => !r.inCatalogue), 'reason'),
  missingWithBar: full.filter((r) => !r.inCatalogue && r.hasBar).length, entries: titles.length };
fs.writeFileSync(path.join(root, 'reports', process.env.OUT || 'nmp-inventory.json'), JSON.stringify({ generatedAt: new Date().toISOString(), summary, rows }, null, 1));
console.log(JSON.stringify(summary, null, 1));
