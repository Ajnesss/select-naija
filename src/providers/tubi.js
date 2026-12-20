'use strict';

// Tubi UK films in Nuvio's own player (R69). Runs only with TUBI_AUTHORISED set: a reference to the authorisation
// record in research/AUTHORISATIONS.md. Private installs only.
//
// Which films: only those already in Select Naija from Tubi UK's own Nollywood collection (data/tubi.json, nightly
// scripts/discover-tubi.js), tied to a catalogue title by Tubi id (snaija-tubi-<id>) or by scripts/tubi-identity.js
// ("same": IMDb id, credited people or synopsis). No title search, so no wrong-film risk: identity is 'id'.
//
// How: Tubi's title content record (tubitv.com/oz/videos/<id>/content, the record its web player reads) lists the
// streams. Only plain HLS without a licence server is used (hlsv6, else hlsv3); anything with DRM is left out.
// Tubi UK titles are only listed to UK connections, so the record is read through the London check point
// (uk-edge/, UK_EDGE_URL + UK_EDGE_TOKEN) or, on a server/laptop in the UK, directly with TUBI_DIRECT=1. The
// stream address it returns carries a token valid about 7 days and plays from any connection (tested 12 Nov and
// 20 Dec 2026), so Nuvio loads it directly; the relay renews it for Continue Watching.

const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', '..', 'data');
let index = null;
function loadIndex(dataDir = DATA) {
  if (index && index.dir === dataDir) return index;
  let tubi = { titles: [] };
  let moves = {};
  try { tubi = JSON.parse(fs.readFileSync(path.join(dataDir, 'tubi.json'), 'utf8')); } catch { /* none */ }
  try { moves = JSON.parse(fs.readFileSync(path.join(dataDir, 'id-moves.json'), 'utf8')); } catch { /* none */ }
  const byTitle = new Map();
  for (const e of tubi.titles || []) {
    byTitle.set(`snaija-tubi-${e.tubiId}`, e);
    if (e.identity?.verdict === 'same' && e.identity.titleId) {
      byTitle.set(e.identity.titleId, e);
      if (moves[e.identity.titleId]) byTitle.set(moves[e.identity.titleId], e);
    }
  }
  index = { dir: dataDir, byTitle };
  return index;
}

/** JWT "exp" of Tubi's stream token → ISO time, or null. */
function tokenExpiry(url) {
  try {
    const t = new URL(url).searchParams.get('token');
    const p = JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString('utf8'));
    return p.exp ? new Date(p.exp * 1000).toISOString() : null;
  } catch { return null; }
}

/** The best stream without DRM from a Tubi content record, or null. */
function pickStream(record) {
  const clear = (record?.video_resources || []).filter((r) => !r.license_server && /^hls/.test(r.type || '') && r.manifest?.url);
  const order = ['hlsv6', 'hlsv3'];
  clear.sort((a, b) => (order.indexOf(a.type) + 9) % 9 - (order.indexOf(b.type) + 9) % 9);
  const r = clear[0];
  if (!r) return null;
  const height = Number(String(r.resolution || '').match(/(\d{3,4})P/)?.[1]) || null;
  return { url: r.manifest.url, height, seconds: r.manifest.duration || record.duration || null };
}

module.exports = {
  key: 'tubi',
  types: ['movie'],
  private: true,
  pickStream,
  tokenExpiry,
  loadIndex,

  async resolve(request, ctx) {
    const { client, env } = ctx;
    const entry = loadIndex(env.SELECT_NAIJA_DATA_DIR || DATA).byTitle.get(request.id);
    if (!entry || entry.type !== 'movie') { ctx.log('not a Tubi UK title in the catalogue'); return []; }
    const record = `https://tubitv.com/oz/videos/${encodeURIComponent(entry.tubiId)}/content?video_resources[]=hlsv6&video_resources[]=hlsv3`;
    let j;
    if (env.UK_EDGE_URL && env.UK_EDGE_TOKEN) {
      j = await client.getJson(`${env.UK_EDGE_URL.replace(/\/$/, '')}/api/fetch?url=${encodeURIComponent(record)}`, { headers: { 'x-select-naija-token': env.UK_EDGE_TOKEN } });
    } else if (env.TUBI_DIRECT === '1') {
      j = await client.getJson(record);
    } else {
      ctx.log('needs UK_EDGE_URL + UK_EDGE_TOKEN (London check point) or TUBI_DIRECT=1 on a UK connection');
      return [];
    }
    ctx.log(`Tubi ${entry.tubiId}: ${(j?.video_resources || []).length} stream(s)`);
    const s = pickStream(j);
    if (!s) { ctx.log('no stream without DRM'); return []; }
    if (request.minutes && s.seconds && Math.abs(s.seconds / 60 - request.minutes) > Math.max(10, request.minutes * 0.15)) {
      ctx.log(`running time ${Math.round(s.seconds / 60)} min vs ${request.minutes} min: left out`);
      return [];
    }
    return [{
      title: request.name,
      url: s.url,
      quality: s.height,
      groupKey: `tubi:${entry.tubiId}`,
      relayKey: `tubi:${entry.tubiId}`,
      expiresAt: tokenExpiry(s.url),
      identity: 'id',
      note: 'Tubi UK',
    }];
  },
};
