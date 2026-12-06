// Round 45 (research only): film-level language evidence for the proposed MRLATINTV / Anike Ami TV films.
// Evidence per upload: declared audio language and language lines/tags (research/identity/evidence.json, YouTube Data API),
// plus the upload's own title and full API description (the discovery cache truncates some descriptions). A film counts as confirmed Yoruba only when one of its own uploads says so
// (declared audio "yo", a "Yoruba" tag, or "Yoruba" in its title or description). Cast or channel identity alone never counts.
const fs = require('fs');
const { buildTitles } = require('../scripts/discover-dailymotion');
const inv = require('./out/inventory.json');
const ev = require('./identity/evidence.json').meta;
const rules = require('./r45-proposed-rules.json').channels;
const IDS = { '@mrlatin1510': 'UCLgh90mrjuFP6ZMw09Fp2SA', '@anikeamitv': 'UCWmDPWdD8LyL-Pvc79lGGGg' };
const out = [];
for (const ch of rules) {
  const id = IDS[ch.handle]; const vids = new Map(inv[id].videos.map((v) => [v.id, v]));
  for (const t of buildTitles({ ...ch, user: id }, inv[id].videos, { idPrefix: 'r45' })) {
    if (t.type !== 'movie') continue;
    const why = new Set();
    for (const p of t.parts) {
      const v = vids.get(p.videoId); const e = ev[p.videoId] || {};
      if (e.audio && /^yo/i.test(e.audio)) why.add('declared audio yo');
      if ((e.langTags || []).some((x) => /yoruba/i.test(x))) why.add('tag');
      if (/yoruba/i.test(v.title)) why.add('title');
      if (/yoruba/i.test(e.description || v.description || '')) why.add('description');
      if ((e.tags || []).some((x) => /yoruba/i.test(x))) why.add('tag');
    }
    out.push({ channel: ch.name, name: t.name, parts: t.parts.map((p) => p.videoId), minutes: t.parts.reduce((a, p) => a + p.minutes, 0), yoruba: [...why], audio: [...new Set(t.parts.map((p) => (ev[p.videoId] || {}).audio || null))] });
  }
}
fs.writeFileSync(`${__dirname}/out/r45-language.json`, JSON.stringify(out, null, 1));
for (const c of ['MRLATINTV', 'Anike Ami TV']) { const f = out.filter((o) => o.channel === c); console.log(c, f.length, 'films;', f.filter((o) => o.yoruba.length).length, 'with film-level Yoruba evidence; audio', JSON.stringify(f.reduce((a, o) => { for (const x of o.audio) a[x] = (a[x] || 0) + 1; return a; }, {}))); }
for (const o of out) console.log(o.channel.slice(0, 5), String(o.minutes).padStart(4), o.parts.length, o.yoruba.join('+') || '-', '|', o.name);
