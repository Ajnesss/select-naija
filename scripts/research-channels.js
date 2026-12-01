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

// Removed-video mode (research only): research/removed-videos.json { channels: [channel ids], videos: [video ids] }.
// For each video: re-read by the videos API (still missing?), its entry in the channel's uploads playlist (YouTube
// lists a video made private as "Private video" and a deleted one as "Deleted video"; a video missing from the list
// was removed from the channel), and the public oEmbed status (404 not found, 401/403 not embeddable or private).
async function removed(spec) {
  const want = new Set(spec.videos);
  const out = {};
  for (const id of spec.videos) out[id] = { videosApi: 'missing', playlist: 'absent', oembed: null };
  for (let i = 0; i < spec.videos.length; i += 50) {
    const body = await api(`videos?part=status,contentDetails&id=${spec.videos.slice(i, i + 50).join(',')}`);
    for (const v of body.items || []) out[v.id].videosApi = { privacy: v.status.privacyStatus, embeddable: v.status.embeddable, upload: v.status.uploadStatus, rejection: v.status.rejectionReason || null, region: v.contentDetails.regionRestriction || null };
  }
  for (const cid of spec.channels) {
    const c = (await api(`channels?part=contentDetails&id=${cid}`)).items?.[0];
    if (!c) continue;
    let pageToken = '';
    do {
      const body = await api(`playlistItems?part=snippet,status&maxResults=50&playlistId=${c.contentDetails.relatedPlaylists.uploads}${pageToken ? `&pageToken=${pageToken}` : ''}`);
      for (const it of body.items || []) {
        const vid = it.snippet?.resourceId?.videoId;
        if (want.has(vid)) out[vid].playlist = { title: it.snippet.title, privacy: it.status?.privacyStatus || null };
      }
      pageToken = body.nextPageToken || '';
    } while (pageToken);
  }
  for (const id of spec.videos) {
    try { const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`, { signal: AbortSignal.timeout(15000) }); out[id].oembed = r.status; } catch { out[id].oembed = 'error'; }
  }
  fs.mkdirSync(path.join(__dirname, '..', 'research', 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'research', 'out', 'removed.json'), JSON.stringify(out, null, 1));
  const tally = {};
  for (const r of Object.values(out)) { const k = `api:${typeof r.videosApi === 'string' ? r.videosApi : r.videosApi.privacy} list:${typeof r.playlist === 'string' ? r.playlist : r.playlist.title === 'Private video' ? 'private' : r.playlist.title === 'Deleted video' ? 'deleted' : 'listed'} oembed:${r.oembed}`; tally[k] = (tally[k] || 0) + 1; }
  console.log(JSON.stringify(tally, null, 1));
}

(async () => {
  const removedSpec = path.join(__dirname, '..', 'research', 'removed-videos.json');
  if (process.env.RESEARCH_MODE === 'removed' && fs.existsSync(removedSpec)) return removed(JSON.parse(fs.readFileSync(removedSpec, 'utf8')));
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
