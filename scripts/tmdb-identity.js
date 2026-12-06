#!/usr/bin/env node
'use strict';
// 0.22.7: decides, for every channel title (YouTube, Dailymotion, Tubi) that scripts/match-tmdb.js found a TMDB
// candidate for, whether the TMDB record is the same film. The candidate comes from a name search; the verdict
// (src/tmdb-identity.js) compares TMDB's own record with the uploader's own data. Only verdict "same" lets
// src/data.js import TMDB's year, poster, synopsis, genres, running time and IMDb ID. Writes data/tmdb-identity.json.
// Run by scripts/match-tmdb.js after each nightly run, or on its own: node scripts/tmdb-identity.js
const fs = require('fs');
const path = require('path');
const { groupKey } = require('../src/text');
const { identifyTmdb, uploadCredits, uploadProducer, uploadDirector } = require('../src/tmdb-identity');

const readJson = (f, fallback) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; } };
const minutes = (r) => { const m = String(r ?? '').match(/(\d+)/); return m ? Number(m[1]) : null; };

function assignTmdbIdentities(dataDir) {
  const matches = readJson(path.join(dataDir, 'tmdb-matches.json'), {});
  const videos = readJson(path.join(dataDir, 'youtube-videos.json'), {});
  const vid = new Map();
  for (const c of Object.values(videos)) for (const v of c.videos || []) vid.set(v.id, { ...v, channel: (c.title || '').trim() });
  const raw = [];
  for (const f of ['youtube.json', 'dailymotion.json']) for (const t of readJson(path.join(dataDir, f), { titles: [] }).titles || []) raw.push(t);
  for (const e of readJson(path.join(dataDir, 'tubi.json'), { titles: [] }).titles || []) raw.push({ ...e, id: `snaija-tubi-${e.tubiId}`, tubi: true });
  const out = {};
  for (const t of raw) {
    if (!/^snaija-(yt|dm|tubi)-/.test(t.id)) continue;
    const key = `${t.type}|${groupKey(t.name)}|${t.year || ''}`;
    const m = matches[key]?.match;
    if (!m) continue;
    const rec = { tmdbId: m.tmdbId, key };
    if (!m.evidence) {
      out[t.id] = { ...rec, verdict: 'uncertain', confidence: 'none', evidence: [], conflicts: ['TMDB record not read yet'] };
      continue;
    }
    const ups = (t.parts || t.episodes || []).map((p) => vid.get(p.videoId)).filter(Boolean);
    const titles = ups.map((u) => u.title || '');
    const descs = [...ups.map((u) => u.description || ''), t.description || ''];
    const dates = ups.map((u) => (u.created_time ? new Date(u.created_time * 1000).toISOString().slice(0, 10) : null)).filter(Boolean).sort();
    const seconds = ups.reduce((s, u) => s + (u.duration || 0), 0);
    const upload = t.tubi
      ? { name: t.name, year: t.year, yearIsUpload: false, cast: t.cast || [], minutes: minutes(t.runtime), text: `${t.description || ''} ${(t.cast || []).join(' ')} ${(t.director || []).join(' ')}` }
      : {
        name: t.name, year: t.year, yearIsUpload: t.yearIsUpload, uploadDate: dates[0] || null, uploadYear: dates[0] ? Number(dates[0].slice(0, 4)) : null,
        channel: t.channelName || ups[0]?.channel || null, cast: [...new Set([...(t.cast || []), ...uploadCredits(titles, descs, t.name)])],
        minutes: seconds ? Math.round(seconds / 60) : minutes(t.runtime), text: [...titles, ...descs].join(' '), producer: uploadProducer(descs), director: uploadDirector(descs),
      };
    out[t.id] = { ...rec, ...identifyTmdb(m.evidence, upload) };
  }
  return out;
}

if (require.main === module) {
  const dataDir = path.join(__dirname, '..', 'data');
  const titles = assignTmdbIdentities(dataDir);
  fs.writeFileSync(path.join(dataDir, 'tmdb-identity.json'), `${JSON.stringify({ generatedAt: new Date().toISOString(), titles }, null, 1)}\n`);
  const c = {};
  for (const v of Object.values(titles)) c[v.verdict] = (c[v.verdict] || 0) + 1;
  console.log(`TMDB identity: ${Object.keys(titles).length} channel titles with a TMDB candidate`, c);
}

module.exports = { assignTmdbIdentities };
