#!/usr/bin/env node
'use strict';
// Research only (round 40): classify the inventoried candidate channels offline with discovery's own rules.
// No API calls, no catalogue changes. Reads research/out/inventory.json (+ research/out/channels.json for descriptions),
// writes research/out/r40-assessment.json. "Possibly already in catalogue" and "same film on another candidate" are
// name+runtime FLAGS for later frame checks, never merges.
const fs = require('fs');
const path = require('path');
const { buildTitles } = require('../scripts/discover-dailymotion');

const R = (...p) => path.join(__dirname, '..', ...p);
const inv = JSON.parse(fs.readFileSync(R('research', 'out', 'inventory.json'), 'utf8'));
const norm = (s) => String(s || '').toLowerCase()
  .replace(/\(.*?\)|\[.*?\]/g, ' ')
  .split(/\s[-|–—:;]\s|\s*\|\s*|\s-\s/)[0]
  .replace(/\b(full|new|latest|nollywood|nigerian|african|yoruba|movies?|film|hd|20\d\d|part\s*\d+|season\s*\d+)\b/g, ' ')
  .replace(/[^a-z0-9]/g, '');
const mins = (t) => parseInt(String(t.runtime || '0'), 10) || (t.parts || []).reduce((a, p) => a + (p.minutes || 0), 0);

// Existing catalogue names (all providers) with runtimes.
const existing = new Map();
const addEx = (name, m, src) => { const k = norm(name); if (k.length < 4) return; if (!existing.has(k)) existing.set(k, []); existing.get(k).push({ m, src }); };
for (const f of ['youtube.json', 'dailymotion.json', 'faithstream.json', 'catalogue.json', 'tubi.json']) {
  try {
    const d = JSON.parse(fs.readFileSync(R('data', f), 'utf8'));
    const titles = Array.isArray(d) ? d : (d.titles || Object.values(d.links || {}) || []);
    for (const t of titles) if (t && t.name) addEx(t.name, mins(t), f);
  } catch { /* optional file */ }
}

const CLIP = /\b(trailer|teaser|official clip|clips?|skit|behind the scenes|bts|interview|podcast|reaction|vlog|live stream|livestream|premiere night|red carpet|recap|review)\b/i;
const COMPILATION = /\b(compilation|marathon|all episodes|full season|complete season|season 1 ?- ?\d|binge)\b/i;
const LANG = { yo: /\byoruba\b|\byorùbá\b/i, ig: /\bigbo\b/i, ha: /\bhausa\b|\bkannywood\b/i };
const AI = /\b(ai[- ]generated|ai movie|ai film|created with ai)\b/i;

const out = [];
const allFilms = [];
for (const [id, ch] of Object.entries(inv)) {
  const videos = ch.videos || [];
  const titles = buildTitles({ name: ch.title, user: id, platform: 'youtube' }, videos, { idPrefix: 'r40' });
  const films = titles.filter((t) => t.type === 'movie' && !t.partsMissing);
  const incomplete = titles.filter((t) => t.type === 'movie' && t.partsMissing);
  const series = titles.filter((t) => t.type === 'series');
  const episodes = series.reduce((a, s) => a + (s.episodes || []).length, 0);
  const vids = videos.filter((v) => !v.private);
  const short = vids.filter((v) => (v.duration || 0) < 20 * 60).length;
  const clips = vids.filter((v) => CLIP.test(v.title || '')).length;
  const compil = vids.filter((v) => COMPILATION.test(v.title || '') || (v.duration || 0) > 5 * 3600).length;
  const ai = vids.filter((v) => AI.test(`${v.title} ${v.description}`)).length;
  const byId = new Map(vids.map((v) => [v.id, v]));
  const lang = { yo: 0, ig: 0, ha: 0 };
  let inCat = 0;
  for (const f of films) {
    const v = byId.get(f.parts[0].videoId) || {};
    const txt = `${v.title} ${String(v.description || '').slice(0, 600)}`;
    for (const [k, re] of Object.entries(LANG)) if (re.test(txt)) lang[k]++;
    const m = mins(f);
    const hit = (existing.get(norm(f.name)) || []).find((e) => !e.m || Math.abs(e.m - m) <= Math.max(3, 0.03 * m));
    if (hit) inCat++;
    allFilms.push({ ch: id, key: norm(f.name), m, inCat: !!hit });
  }
  const ages = films.map((f) => Date.parse(f.uploadedAt)).filter(Boolean).sort();
  out.push({
    id, title: ch.title, handle: ch.handle, subscribers: ch.subscribers,
    uploads: vids.length, under20min: short, clipLike: clips, compilationLike: compil, aiMentions: ai,
    completeFilms: films.length, incompleteFilms: incomplete.length, series: series.length, episodes,
    yoruba: lang.yo, igbo: lang.ig, hausa: lang.ha,
    possiblyInCatalogue: inCat,
    firstFilm: ages.length ? new Date(ages[0]).toISOString().slice(0, 10) : null,
    lastFilm: ages.length ? new Date(ages[ages.length - 1]).toISOString().slice(0, 10) : null,
  });
}
// Same film across candidate channels (name + runtime within 3%): flag, count each group once.
const groups = new Map();
for (const f of allFilms) { if (f.key.length < 4) continue; const g = groups.get(f.key) || []; g.push(f); groups.set(f.key, g); }
const crossDup = new Map();
for (const g of groups.values()) {
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
    if (g[i].ch !== g[j].ch && Math.abs(g[i].m - g[j].m) <= Math.max(3, 0.03 * g[i].m)) {
      crossDup.set(g[i].ch, (crossDup.get(g[i].ch) || 0) + 1); crossDup.set(g[j].ch, (crossDup.get(g[j].ch) || 0) + 1);
    }
  }
}
for (const o of out) o.sharedWithOtherCandidates = crossDup.get(o.id) || 0;
fs.writeFileSync(R('research', 'out', 'r40-assessment.json'), `${JSON.stringify(out, null, 1)}\n`);
const sum = (k) => out.reduce((a, o) => a + o[k], 0);
console.log(`channels ${out.length}, uploads ${sum('uploads')}, complete films ${sum('completeFilms')}, incomplete ${sum('incompleteFilms')}, series ${sum('series')}/${sum('episodes')} eps, possibly in catalogue ${sum('possiblyInCatalogue')}, yoruba-tagged ${sum('yoruba')}`);
