#!/usr/bin/env node
'use strict';
// Research only (manual workflow): look up candidate YouTube channels and report who they appear to belong to and
// whether they carry complete films. For each candidate ({ q: "@handle" | "name", note }): channel title,
// description, subscribers, uploads, and from the latest 50 uploads how many run 40+ minutes, with sample titles.
// A name search costs 100 quota units, a handle lookup 1, so handles are preferred.
// Input research/channel-candidates.json; output research/out/channels.json. Approval stays a manual decision.
const fs = require('fs');
const path = require('path');

const API = 'https://www.googleapis.com/youtube/v3';
const key = process.env.YOUTUBE_API_KEY;
if (!key) { console.error('YOUTUBE_API_KEY missing'); process.exit(1); }
const api = async (q) => {
  const res = await fetch(`${API}/${q}&key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(30000) });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error?.message || `HTTP ${res.status}`);
  return body;
};
const iso = (d) => { const m = String(d).match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 60 + (+m[2] || 0) + (+m[3] || 0) / 60; };

async function describe(id) {
  const c = (await api(`channels?part=snippet,statistics,contentDetails&id=${id}`)).items?.[0];
  if (!c) return null;
  const uploads = c.contentDetails.relatedPlaylists.uploads;
  const items = (await api(`playlistItems?part=contentDetails&maxResults=50&playlistId=${uploads}`)).items || [];
  const ids = items.map((i) => i.contentDetails.videoId).join(',');
  const vids = ids ? (await api(`videos?part=snippet,contentDetails&id=${ids}`)).items || [] : [];
  const long = vids.filter((v) => iso(v.contentDetails.duration) >= 40);
  return {
    id, title: c.snippet.title, handle: c.snippet.customUrl, country: c.snippet.country,
    description: (c.snippet.description || '').replace(/\s+/g, ' ').slice(0, 400),
    subscribers: Number(c.statistics.subscriberCount), videos: Number(c.statistics.videoCount),
    latest50: vids.length, fullLength: long.length,
    samples: long.slice(0, 8).map((v) => `${Math.round(iso(v.contentDetails.duration))}m ${v.snippet.title.slice(0, 90)}`),
  };
}

// Inventory mode (research only): candidates marked "inventory": true with an @handle get their complete upload list,
// read with discovery's own code and in its cache format, written to research/out/inventory.json, so a channel's
// films and episodes can be classified offline before it is approved.
async function inventory(list) {
  const { resolveChannel, channelVideos } = require('./discover-youtube');
  const out = {};
  for (const cand of list.filter((c) => c.inventory && c.q.startsWith('@'))) {
    try {
      const info = await resolveChannel({ handle: cand.q }, key);
      const got = await channelVideos(info.uploads, key, null);
      out[info.id] = { ...got, title: info.title, subscribers: info.subscribers, handle: cand.q };
      console.log(`inventory ${cand.q}: ${info.title}, ${got.videos.length} uploads`);
    } catch (err) { console.log(`inventory ${cand.q}: ERROR ${err.message}`); }
  }
  fs.mkdirSync(path.join(__dirname, '..', 'research', 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'research', 'out', 'inventory.json'), JSON.stringify(out));
}

(async () => {
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'research', 'channel-candidates.json'), 'utf8'));
  if (list.some((c) => c.inventory)) return inventory(list);
  const out = [];
  for (const cand of list) {
    try {
      let ids = [];
      if (cand.q.startsWith('@')) {
        const c = (await api(`channels?part=id&forHandle=${encodeURIComponent(cand.q)}`)).items?.[0];
        if (c) ids = [c.id];
      } else if (cand.q.startsWith('UC')) ids = [cand.q];
      else ids = ((await api(`search?part=snippet&type=channel&maxResults=3&q=${encodeURIComponent(cand.q)}`)).items || []).map((i) => i.snippet.channelId);
      const found = [];
      for (const id of ids) found.push(await describe(id));
      out.push({ ...cand, found: found.filter(Boolean) });
      console.log(`${cand.q}: ${found.filter(Boolean).map((f) => `${f.title} (${f.handle}) ${f.subscribers} subs, ${f.fullLength}/${f.latest50} full-length`).join(' | ') || 'not found'}`);
    } catch (err) { out.push({ ...cand, error: err.message }); console.log(`${cand.q}: ERROR ${err.message}`); }
  }
  fs.mkdirSync(path.join(__dirname, '..', 'research', 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'research', 'out', 'channels.json'), `${JSON.stringify(out, null, 1)}\n`);
})();
