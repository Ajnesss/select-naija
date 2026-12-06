#!/usr/bin/env node
'use strict';
// 0.22.6: decides, for every Tubi title in data/tubi.json, which catalogue film (if any) it is the same film as.
// A shared name only nominates candidates; src/tubi-identity.js decides from Tubi's own page data (IMDb ID, country,
// year, actors, directors, synopsis, running time) against each candidate's metadata and the text of its uploads.
// Only verdict "same" attaches a Tubi link to a catalogue film (src/data.js). Run by scripts/discover-tubi.js after
// each refresh, or on its own: node scripts/tubi-identity.js [--report reports/tubi-identity.json]
const fs = require('fs');
const path = require('path');
const { identify } = require('../src/tubi-identity');
const { normalize } = require('../src/text');

const RANK = { high: 2, medium: 1, none: 0 };

function uploadText(dataDir) {
  let videos = {};
  try { videos = JSON.parse(fs.readFileSync(path.join(dataDir, 'youtube-videos.json'), 'utf8')); } catch { /* none */ }
  const byId = new Map();
  for (const c of Object.values(videos)) for (const v of c.videos || []) byId.set(v.id, `${v.title || ''} ${v.description || ''}`);
  return byId;
}

/** Tubi's own metadata for the identity check. */
const tubiMeta = (e) => ({ name: e.name, year: e.year, country: e.country, imdbId: e.imdbId, cast: e.cast, director: e.director, description: e.description, runtime: e.runtime });

/**
 * @param doc      parsed data/tubi.json ({ titles })
 * @param dataDir  directory with the catalogue data (catalogue, youtube, discovered, ...)
 * @returns rows for a report; sets e.identity on every entry of doc.titles
 */
function assignIdentities(doc, dataDir0) {
  const dataDir = path.resolve(dataDir0);
  const { loadData } = require('../src/data');
  // The catalogue as served, without any Tubi link: Tubi titles must not be candidates for each other.
  const empty = fs.mkdtempSync(path.join(require('os').tmpdir(), 'tubi-id-'));
  for (const f of fs.readdirSync(dataDir)) if (f !== 'tubi.json') fs.symlinkSync(path.join(dataDir, f), path.join(empty, f));
  fs.writeFileSync(path.join(empty, 'tubi.json'), '{"titles":[]}');
  const data = loadData(empty);
  fs.rmSync(empty, { recursive: true, force: true });
  let discovered = [];
  try { discovered = JSON.parse(fs.readFileSync(path.join(dataDir, 'discovered.json'), 'utf8')).entries || []; } catch { /* none */ }
  const disc = new Map(discovered.map((x) => [x.title.id, x.title]));
  const text = uploadText(dataDir);
  // Channel uploads: compare with the uploader's own data, not with TMDB details that scripts/match-tmdb.js attached
  // by name (those can belong to another film of that name: e.g. Turning Tables).
  const raw = new Map();
  for (const f of ['youtube.json', 'dailymotion.json']) {
    try { for (const t of JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8')).titles || []) raw.set(t.id, t); } catch { /* none */ }
  }
  const byName = new Map();
  for (const t of data.titles) {
    if (/^snaija-tubi-/.test(t.id)) continue;
    for (const n of [t.name, ...(t.aliases || [])]) {
      const k = normalize(n);
      if (!byName.has(k)) byName.set(k, new Set());
      byName.get(k).add(t);
    }
  }
  const rows = [];
  for (const e of doc.titles) {
    const cands = new Set(byName.get(normalize(e.name)) || []);
    if (e.matchTitleId) {
      const t = data.byId.get(data.alias.get(e.matchTitleId) || e.matchTitleId);
      if (t) cands.add(t);
    }
    const results = [];
    for (const t0 of cands) {
      if (t0.type !== e.type) continue;
      const d = disc.get(t0.id);
      const r = raw.get(t0.id);
      const t = r ? { ...t0, year: r.year, yearIsUpload: r.yearIsUpload, description: r.description, runtime: r.runtime || t0.runtime, cast: r.cast || [] }
        : { ...t0, country: t0.country || d?.country, description: t0.description || d?.description };
      const ids = new Set((data.linksByTitle.get(t.id) || []).map((l) => l.ytId).filter(Boolean));
      for (const p of t.parts || []) ids.add(p.videoId);
      const extra = [...ids].map((v) => text.get(v) || '').join(' ');
      results.push({ titleId: t.id, name: t.name, year: t.year, ...identify(tubiMeta(e), t, extra) });
    }
    const same = results.filter((r) => r.verdict === 'same').sort((a, b) => RANK[b.confidence] - RANK[a.confidence]);
    let pick;
    if (same.length === 1 || (same.length > 1 && RANK[same[0].confidence] > RANK[same[1].confidence])) pick = same[0];
    else if (same.length > 1) pick = { ...same[0], verdict: 'uncertain', confidence: 'none', conflicts: [`${same.length} catalogue films fit equally well: ${same.map((s) => s.titleId).join(', ')}`] };
    else pick = results.find((r) => r.titleId === (data.alias.get(e.matchTitleId) || e.matchTitleId)) || results.find((r) => r.verdict === 'uncertain') || results[0] || null;
    e.identity = pick
      ? { titleId: pick.titleId, verdict: pick.verdict, confidence: pick.confidence, evidence: pick.evidence, conflicts: pick.conflicts }
      : { titleId: null, verdict: 'no candidate', confidence: 'none', evidence: [], conflicts: [] };
    rows.push({ tubiId: e.tubiId, tubi: `${e.name} (${e.year || '?'}, ${e.country || 'country unknown'})`, collection: e.collection, previousMatch: e.matchTitleId || null, candidates: results.length, ...e.identity });
  }
  return rows;
}

if (require.main === module) {
  const dataDir = path.join(__dirname, '..', 'data');
  const file = path.join(dataDir, 'tubi.json');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = assignIdentities(doc, dataDir);
  fs.writeFileSync(file, `${JSON.stringify(doc, null, 1)}\n`);
  const i = process.argv.indexOf('--report');
  if (i > 0) fs.writeFileSync(process.argv[i + 1], `${JSON.stringify({ generatedAt: new Date().toISOString(), rows }, null, 1)}\n`);
  const c = {};
  for (const r of rows) c[r.verdict] = (c[r.verdict] || 0) + 1;
  console.log(`Tubi identity: ${rows.length} Tubi titles`, c);
}

module.exports = { assignIdentities, tubiMeta };
