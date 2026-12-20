#!/usr/bin/env node
'use strict';
// R72 research (read-only): official YouTube Data API status of uploads on approved channels that the stored
// upload list marks "private" (privacyStatus not public, or embedding off), 60+ minutes. Prints a summary and the
// list of uploads that are now public, embeddable, UK-allowed and not age-restricted. Writes nothing to the repo.
const C = require('../../data/youtube-videos.json');
const channels = require('../../data/channels.json').channels.filter((c) => c.platform === 'youtube' && c.approved);
const key = process.env.YOUTUBE_API_KEY;
const names = new Set(channels.map((c) => String(c.name || '').toLowerCase()));
const handles = new Set(channels.map((c) => String(c.handle || '').toLowerCase()).filter(Boolean));
const ids = [];
const meta = new Map();
for (const [cid, c] of Object.entries(C)) {
  if (!handles.has(String(c.handle || '').toLowerCase()) && !names.has(String(c.title || '').toLowerCase()) && !channels.some((x) => x.channelId === cid)) continue;
  for (const v of c.videos || []) if (v.private && v.duration >= 3600) { ids.push(v.id); meta.set(v.id, [c.title, v.title, Math.round(v.duration / 60)]); }
}
(async () => {
  const res = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=status,contentDetails&id=${ids.slice(i, i + 50).join(',')}&key=${key}`);
    const j = await r.json();
    const got = new Map((j.items || []).map((x) => [x.id, x]));
    for (const id of ids.slice(i, i + 50)) {
      const x = got.get(id);
      const rr = x?.contentDetails?.regionRestriction;
      const uk = !rr || (rr.allowed ? rr.allowed.includes('GB') : !(rr.blocked || []).includes('GB'));
      const state = !x ? 'gone' : x.status.privacyStatus !== 'public' ? x.status.privacyStatus : x.status.embeddable === false ? 'no-embed' : x.contentDetails?.contentRating?.ytRating === 'ytAgeRestricted' ? 'age' : !uk ? 'not-uk' : 'ok';
      res.push([state, id, ...meta.get(id)]);
    }
  }
  const sum = {};
  for (const [s, , ch] of res) { sum[ch] = sum[ch] || {}; sum[ch][s] = (sum[ch][s] || 0) + 1; }
  console.log(`checked ${res.length}`);
  for (const [ch, s] of Object.entries(sum)) console.log(`${ch}: ${JSON.stringify(s)}`);
  console.log('OK-LIST-START');
  for (const r of res.filter((x) => x[0] === 'ok')) console.log(JSON.stringify(r.slice(1)));
  console.log('OK-LIST-END');
})();
