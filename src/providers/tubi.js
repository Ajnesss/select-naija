'use strict';

// Tubi UK films in Nuvio's own player (R69). Runs only with TUBI_AUTHORISED set: a reference to the authorisation
// record in research/AUTHORISATIONS.md. Private installs only.
//
// Which films: only those already in Select Naija from Tubi UK's own Nollywood collection (data/tubi.json, nightly
// scripts/discover-tubi.js), tied to a catalogue title by Tubi id (snaija-tubi-<id>) or by scripts/tubi-identity.js
// ("same": IMDb id, credited people or synopsis). No title search, so no wrong-film risk: identity is 'id'.
//
// How: the public title page (tubitv.com/movies/<id>, as served to any UK visitor without signing in) carries the
// title's stream list (research/SOURCES.md, 12 Nov 2026). Only plain HLS without a licence server is used (hlsv6, else hlsv3); anything with DRM is left out.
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

/** The title's own record ({ duration, video_resources }) from a Tubi title page, or null. */
function recordFromPage(html, tubiId) {
  const text = String(html || '');
  let best = null;
  for (let i = text.indexOf('"video_resources":'); i !== -1; i = text.indexOf('"video_resources":', i + 1)) {
    const start = text.indexOf('[', i);
    let depth = 0;
    let end = -1;
    let inStr = false;
    for (let k = start; k < text.length; k++) {
      const c = text[k];
      if (inStr) { if (c === '\\') k++; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '[') depth++;
      else if (c === ']') { depth--; if (depth === 0) { end = k; break; } }
    }
    if (end === -1) break;
    let list;
    try { list = JSON.parse(text.slice(start, end + 1)); } catch { continue; }
    if (!list.length) continue;
    // The record holding this list: nearest "id":"<tubiId>" before it (related titles have their own ids).
    const before = text.slice(Math.max(0, i - 20000), i);
    const ids = [...before.matchAll(/"id":"(\d+)"/g)].map((m) => m[1]);
    const own = ids.length && ids[ids.length - 1] === String(tubiId);
    const rec = { video_resources: list, duration: list[0]?.manifest?.duration || null };
    if (own) return rec;
    if (!best) best = rec;
  }
  return best && String(text).includes(`"id":"${tubiId}"`) ? best : null;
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
  recordFromPage,
  tokenExpiry,
  loadIndex,

  async resolve(request, ctx) {
    const { client, env } = ctx;
    const entry = loadIndex(env.SELECT_NAIJA_DATA_DIR || DATA).byTitle.get(request.id);
    if (!entry || entry.type !== 'movie') { ctx.log('not a Tubi UK title in the catalogue'); return []; }
    // The public title page (what any UK visitor's browser receives, no sign-in) carries the title's stream list.
    const page = `https://tubitv.com/movies/${encodeURIComponent(entry.tubiId)}`;
    let html;
    if (env.UK_EDGE_URL && env.UK_EDGE_TOKEN) {
      html = await client.getText(`${env.UK_EDGE_URL.replace(/\/$/, '')}/api/fetch?url=${encodeURIComponent(page)}`, { headers: { 'x-select-naija-token': env.UK_EDGE_TOKEN } });
    } else if (env.TUBI_DIRECT === '1') {
      html = await client.getText(page);
    } else {
      ctx.log('needs UK_EDGE_URL + UK_EDGE_TOKEN (London check point) or TUBI_DIRECT=1 on a UK connection');
      return [];
    }
    const j = recordFromPage(html, entry.tubiId);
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
