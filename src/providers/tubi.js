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
  let extra = { titles: [], episodes: {} };
  try { extra = JSON.parse(fs.readFileSync(path.join(dataDir, 'tubi-extra.json'), 'utf8')); } catch { /* none */ }
  const byTitle = new Map();
  const seen = new Set((tubi.titles || []).map((e) => e.tubiId));
  for (const e of [...(tubi.titles || []), ...(extra.titles || []).filter((x) => !seen.has(x.tubiId))]) {
    byTitle.set(`snaija-tubi-${e.tubiId}`, e);
    if (e.identity?.verdict === 'same' && e.identity.titleId) {
      byTitle.set(e.identity.titleId, e);
      if (moves[e.identity.titleId]) byTitle.set(moves[e.identity.titleId], e);
    }
  }
  index = { dir: dataDir, byTitle, episodes: extra.episodes || {} };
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

/**
 * The title's own record ({ duration, video_resources }) from a Tubi title or episode page, or null.
 * The page embeds its state as `window.__data={...}` (JSON apart from bare `undefined` values). Episode pages carry
 * every episode of the season, so the record is read by its own id (video.byId[id]), never by position in the text.
 */
function recordFromPage(html, tubiId) {
  const text = String(html || '');
  const s = text.indexOf('window.__data=');
  if (s === -1) return null;
  const e = text.indexOf('</script>', s);
  let payload = text.slice(s + 'window.__data='.length, e === -1 ? undefined : e).trim().replace(/;\s*$/, '');
  payload = payload.replace(/:undefined\b/g, ':null');
  let state;
  try { state = JSON.parse(payload); } catch { return null; }
  const v = state?.video?.byId?.[String(tubiId)];
  if (!v || !Array.isArray(v.video_resources) || !v.video_resources.length) return null;
  return { video_resources: v.video_resources, duration: v.duration || v.video_resources[0]?.manifest?.duration || null };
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
  types: ['movie', 'series'],
  private: true,
  pickStream,
  recordFromPage,
  tokenExpiry,
  loadIndex,

  async resolve(request, ctx) {
    const { client, env } = ctx;
    const idx = loadIndex(env.SELECT_NAIJA_DATA_DIR || DATA);
    const entry = idx.byTitle.get(request.id);
    if (!entry || entry.type !== request.type) { ctx.log('not a Tubi UK title in the catalogue'); return []; }
    // Series: the requested episode's own Tubi id (data/tubi-extra.json episode lists).
    let videoId = entry.tubiId;
    let expectMinutes = request.minutes;
    if (entry.type === 'series') {
      const ep = (idx.episodes[entry.tubiId] || []).find((v) => v.season === Number(request.season) && v.episode === Number(request.episode));
      if (!ep) { ctx.log(`no Tubi episode S${request.season}E${request.episode}`); return []; }
      videoId = ep.tubiId;
      expectMinutes = ep.minutes || request.minutes;
    }
    // The public title page (what any UK visitor's browser receives, no sign-in) carries the title's stream list.
    const page = `https://tubitv.com/${entry.type === 'series' ? 'tv-shows' : 'movies'}/${encodeURIComponent(videoId)}`;
    let html;
    if (env.UK_EDGE_URL && env.UK_EDGE_TOKEN) {
      html = await client.getText(`${env.UK_EDGE_URL.replace(/\/$/, '')}/api/fetch?url=${encodeURIComponent(page)}`, { headers: { 'x-select-naija-token': env.UK_EDGE_TOKEN } });
    } else if (env.TUBI_DIRECT === '1') {
      html = await client.getText(page);
    } else {
      ctx.log('needs UK_EDGE_URL + UK_EDGE_TOKEN (London check point) or TUBI_DIRECT=1 on a UK connection');
      return [];
    }
    const j = recordFromPage(html, videoId);
    ctx.log(`Tubi ${videoId}: ${(j?.video_resources || []).length} stream(s)`);
    const s = pickStream(j);
    if (!s) { ctx.log('no stream without DRM'); return []; }
    if (expectMinutes && s.seconds && Math.abs(s.seconds / 60 - expectMinutes) > Math.max(entry.type === 'series' ? 3 : 10, expectMinutes * 0.15)) {
      ctx.log(`running time ${Math.round(s.seconds / 60)} min vs ${expectMinutes} min: left out`);
      return [];
    }
    return [{
      title: request.name,
      url: s.url,
      quality: s.height,
      season: entry.type === 'series' ? Number(request.season) : undefined,
      episode: entry.type === 'series' ? Number(request.episode) : undefined,
      groupKey: `tubi:${videoId}`,
      relayKey: `tubi:${videoId}`,
      expiresAt: tokenExpiry(s.url),
      identity: 'id',
      note: 'Tubi UK',
    }];
  },
};
