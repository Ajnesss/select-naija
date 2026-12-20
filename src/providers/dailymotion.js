'use strict';

// Dailymotion films from owner-authorised channels, played in Nuvio (R69). Runs only for channels listed in
// DM_AUTHORISED (comma-separated Dailymotion user names, e.g. "realnollywoodmovies,yorubaplay"), each backed by the
// owner's authorisation recorded in research/AUTHORISATIONS.md. Private installs only.
//
// Which films: the channel's own films already in the catalogue (data/dailymotion.json, scripts/discover-dailymotion.js),
// every part in order. Identity is by video id, and each part's player record must still name the same channel.
//
// How: Dailymotion's player record (www.dailymotion.com/player/metadata/video/<id>) gives a plain HLS address when
// the video has no protected delivery. Dailymotion's terms allow extraction with the uploader's written authorisation
// (6.1 ix). Those addresses only play from the connection that asked for them, so this provider is `proxy: true`: the
// server passes the playlist and pieces through (src/engine/hlsproxy.js, from Select DE). When the owner supplies a
// Partner API key instead (DM_<CHANNEL>_CLIENT_ID/_SECRET, src/resolvers/dailymotion.js), that route serves the
// channel's films with addresses that play anywhere, and this provider stands aside for that channel.

const fs = require('fs');
const path = require('path');
const { credentialsFor } = require('../resolvers/dailymotion');
const { DEFAULT_UA } = require('../engine/http');

// Dailymotion ties a player address to the client that asked for it (address, and browser identity): the playlist
// and pieces must be fetched with the same User-Agent and page as the player record (403 otherwise, 20 Dec 2026).
const STREAM_HEADERS = { 'User-Agent': DEFAULT_UA, Referer: 'https://www.dailymotion.com/', Origin: 'https://www.dailymotion.com' };

const DATA = path.join(__dirname, '..', '..', 'data');
let index = null;
function loadIndex(dataDir = DATA) {
  if (index && index.dir === dataDir) return index;
  let dm = { titles: [] };
  let channels = [];
  try { dm = JSON.parse(fs.readFileSync(path.join(dataDir, 'dailymotion.json'), 'utf8')); } catch { /* none */ }
  try { channels = JSON.parse(fs.readFileSync(path.join(dataDir, 'channels.json'), 'utf8')); } catch { /* none */ }
  const list = Array.isArray(channels) ? channels : channels.channels || [];
  index = { dir: dataDir, byId: new Map((dm.titles || []).map((t) => [t.id, t])), channels: new Map(list.filter((c) => c.platform === 'dailymotion').map((c) => [c.user, c])) };
  return index;
}

const authorisedChannels = (env) => new Set(String(env.DM_AUTHORISED || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));

/** A part's playable address from a Dailymotion player record, or the reason it is left out. */
function fromRecord(j, channel) {
  if (!j || j.error) return { why: `Dailymotion: ${j?.error?.title || 'no record'}` };
  const owner = String(j.owner?.username || '').toLowerCase();
  if (owner !== channel.toLowerCase()) return { why: `owner is ${owner || 'unknown'}, not ${channel}` };
  if (j.protected_delivery) return { why: 'protected delivery' };
  const hls = (j.qualities?.auto || []).find((q) => /mpegurl/i.test(q.type || '') && q.url);
  if (!hls) return { why: 'no HLS address' };
  return { url: hls.url, seconds: j.duration || null };
}

module.exports = {
  key: 'dailymotion',
  types: ['movie'],
  private: true,
  fromRecord,
  STREAM_HEADERS,
  loadIndex,

  async resolve(request, ctx) {
    const { client, env } = ctx;
    const { byId, channels } = loadIndex(env.SELECT_NAIJA_DATA_DIR || DATA);
    const film = byId.get(request.id);
    if (!film) { ctx.log('not a Dailymotion channel film in the catalogue'); return []; }
    if (!authorisedChannels(env).has(String(film.channel).toLowerCase())) { ctx.log(`${film.channel}: not in DM_AUTHORISED`); return []; }
    if (credentialsFor(channels.get(film.channel) || {}, env)) { ctx.log(`${film.channel}: served by the owner's API key`); return []; }
    const parts = (film.parts || []).slice().sort((a, b) => a.part - b.part);
    const got = await Promise.all(parts.map(async (p) => {
      const j = await client.getJson(`https://www.dailymotion.com/player/metadata/video/${encodeURIComponent(p.videoId)}`, { headers: STREAM_HEADERS }).catch((e) => ({ error: { title: e.message } }));
      return { p, ...fromRecord(j, film.channel) };
    }));
    const missing = got.filter((g) => !g.url);
    // A film is only offered whole: every part, in order.
    if (missing.length) { ctx.log(`left out: part ${missing.map((g) => `${g.p.part} (${g.why})`).join(', ')}`); return []; }
    const expiresAt = new Date(Date.now() + 2 * 3600 * 1000).toISOString(); // player addresses are short-lived
    return got.map((g) => ({
      title: request.name,
      url: g.url,
      headers: STREAM_HEADERS, // used by the server's pass-through and the stream check, never sent by Nuvio
      part: parts.length > 1 ? g.p.part : undefined,
      partCount: parts.length > 1 ? parts.length : undefined,
      groupKey: `dm:${film.id}`,
      relayKey: `dm:${g.p.videoId}`,
      expiresAt,
      identity: 'id',
      note: `Dailymotion · ${film.sources?.all?.match(/channel ([^(]+)/)?.[1]?.trim() || film.channel}`,
    }));
  },
};
