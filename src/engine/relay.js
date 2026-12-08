'use strict';

// Expired-link relay (0.27.0), adapted from Select DE's stream pass-through (stream.js: signed /p/ links that look a
// title up again when its link has expired), simplified because no video passes through here.
//
// Some live providers hand out playback links that expire: FaithStream's playlists stop answering one hour after
// they are issued, while its video pieces keep playing (tested 29 Nov 2026). Nuvio keeps a stream's address in
// Continue Watching and asks for it again when a film is resumed, perhaps the next day, by which time the address
// is dead. So streams of providers with `relay: true` (config/providers.js) reach Nuvio as an address on this server:
//
//   /r/<signature>/<data>/index.m3u8
//
// Every request for it looks the title up again through the engine (whose cache only keeps links with 20+ minutes
// left) and answers with a redirect (302) to a fresh playlist address. The player then loads the playlist and the
// video pieces straight from the provider, as before; the video never passes through this server.
//
// The signature uses a key derived from SELECT_NAIJA_PRIVATE_KEY, so only this server can make relay links, and the
// relay only exists where private installs exist. A link holds no credentials: provider, title, which upload and
// quality, and when it lapses (7 days; a stream picked again in Nuvio gets a new link).

const crypto = require('crypto');

// Nuvio replays a saved stream address only with its "Reuse last link" setting, for at most 168 hours (NuvioTV
// PlaybackAutoPlaySettings: 1-168 h, default 24 h; otherwise it asks the addon again). A relay link is never needed
// longer than that, so it lapses after 7 days plus an hour's margin. Changing SELECT_NAIJA_PRIVATE_KEY revokes all.
const VALID_MS = (7 * 24 + 1) * 3600 * 1000;
const b64 = (s) => Buffer.from(s).toString('base64url');
const unb64 = (s) => Buffer.from(s, 'base64url').toString('utf8');

/** createRelay({ secret }) → { link(base, job), read(pathname) } or null when no (long enough) secret is set. */
function createRelay({ secret, now = () => Date.now() } = {}) {
  if (!secret || String(secret).length < 16) return null;
  const key = crypto.createHmac('sha256', String(secret)).update('select-naija relay v1').digest();
  const sign = (data) => crypto.createHmac('sha256', key).update(data).digest('base64url').slice(0, 22);

  /** job: { p: provider, t: type, i: request id, k: which stream (provider's relayKey) } */
  function link(base, job) {
    const data = b64(JSON.stringify({ p: job.p, t: job.t, i: job.i, k: job.k, x: now() + VALID_MS }));
    return `${base}/r/${sign(data)}/${data}/index.m3u8`;
  }

  /** → { job } | { error: 'bad link' | 'expired' } */
  function read(pathname) {
    const m = String(pathname || '').match(/^\/r\/([\w-]+)\/([\w-]+)\/[\w.-]*$/);
    if (!m) return { error: 'bad link' };
    const want = Buffer.from(sign(m[2]));
    const got = Buffer.from(m[1]);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return { error: 'bad link' };
    let job;
    try { job = JSON.parse(unb64(m[2])); } catch { return { error: 'bad link' }; }
    if (!job || !job.p || !job.t || !job.i || !job.k) return { error: 'bad link' };
    if (!(job.x > now())) return { error: 'expired' };
    return { job };
  }

  return { link, read };
}

module.exports = { createRelay, VALID_MS };
