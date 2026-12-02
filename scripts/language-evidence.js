// Builds data/language-evidence.json from research/identity/evidence.json (no API calls).
// Evidence per upload, strongest first:
//   description – a sentence in this film's own description states the language ("shot in ... (Igbo language)",
//                 "Yoruba movie"; for Igbo a "movie/drama" label alone is not enough); lines repeated across a channel's uploads,
//                 cast lists and setting phrases ("in Igbo land", "Igbo tradition") do not count.
//   declared    – the uploader set the video's audio language to Yoruba, Hausa or Igbo. A declared English is
//                 ignored: channels leave it as a default (AFOREVO STAGE declares Hindi for English films,
//                 Okiki Tv+ declares English for Yoruba films).
const fs = require('fs');
const ev = require('../research/identity/evidence.json').meta;
const titles = require('../data/youtube.json').titles.filter((t) => t.type === 'movie');
const CODE = { igbo: 'ig', yoruba: 'yo', hausa: 'ha', pidgin: 'pcm', edo: 'bin', benin: 'bin' };
const SETTING = /^(land|tradition|traditions|culture|man|men|woman|women|people|community|kingdom|village|custom|customs|son|sons|daughter|wife|family|title)s?\b/i;
const PHRASE = /\b(igbo|yoruba|hausa|pidgin|edo|benin)\s+(?:language\s+)?(?:movies?|films?|drama|comedy|epic|version|nollywood movies?)\b|\((igbo|yoruba|hausa|pidgin|edo) language\)|\b(?:shot|spoken|acted|performed)\s+(?:entirely\s+|purely\s+)?in\s+(?:the\s+)?(igbo|yoruba|hausa|pidgin|edo)\b(?!\s+(?:land|tradition|culture|community|kingdom|village))/gi;
const NOT = /\b(starring|stars|cast|featuring|subscribe|we also have varieties|watch more|click|playlist)\b/i;
const norm = (l) => l.toLowerCase().replace(/\d+/g, '').replace(/https?:\S+/g, '').trim();
const lineCount = new Map(); const chanSize = new Map();
for (const t of titles) { chanSize.set(t.channelName, (chanSize.get(t.channelName) || 0) + 1); for (const p of t.parts) for (const l of ev[p.videoId]?.langLines || []) { const k = `${t.channelName}|${norm(l)}`; lineCount.set(k, (lineCount.get(k) || 0) + 1); } }
const out = {};
for (const t of titles) for (const p of t.parts) {
  const m = ev[p.videoId]; if (!m) continue;
  const said = new Set(); let why = '';
  for (const l of m.langLines || []) {
    const n = lineCount.get(`${t.channelName}|${norm(l)}`) || 0;
    if (n >= 5 || n >= 0.1 * chanSize.get(t.channelName) || NOT.test(l)) continue;
    for (const x of l.matchAll(PHRASE)) {
      const w = (x[1] || x[2] || x[3]).toLowerCase();
      const after = l.slice(x.index + x[0].length).trim();
      if (x[3] && SETTING.test(after)) continue;
      // "an Igbo movie/drama" is a label for South-East films in English; Igbo needs "(Igbo language)", "shot in
      // Igbo" or an Igbo film subtitled in English.
      if (w === 'igbo' && x[1] && !/language/i.test(x[0]) && !/subtitl/i.test(l)) continue;
      said.add(CODE[w]); why = why || l.slice(0, 140);
    }
  }
  if (said.size === 1) { out[p.videoId] = { lang: [...said][0], from: 'description', why }; continue; }
  const a = (m.audio || '').slice(0, 2);
  if (['yo', 'ha', 'ig'].includes(a)) out[p.videoId] = { lang: a, from: 'declared' };
}
fs.writeFileSync('data/language-evidence.json', JSON.stringify(out, null, 0));
const c = {}; for (const v of Object.values(out)) c[`${v.lang}/${v.from}`] = (c[`${v.lang}/${v.from}`] || 0) + 1;
console.log(Object.keys(out).length, 'uploads with language evidence', c);
