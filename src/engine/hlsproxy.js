'use strict';

// HLS pass-through (R69), ported from Select DE's stream.js (signed /p/ links, playlist rewriting, piped video
// pieces, daily byte cap), cut down to what Select Naija needs.
//
// Why: some authorised sources issue stream addresses locked to the connection that asked for them (Dailymotion's
// player addresses answer 403 from any other address, tested 12 Nov 2026). The server asks for the address, so the
// server must also fetch the playlist and the video pieces and pass them on to Nuvio. Only providers with
// `proxy: true` in config/providers.js use it, only on private installs, and only for the hosts listed per provider.
//
//   /p/<signature>/<data>/<name>      data = { u: upstream address, h: request headers, x: lapses at }
//
// Links are signed with a key derived from SELECT_NAIJA_PRIVATE_KEY (like the relay), so nobody else can make this
// server fetch anything, and every upstream host must be on the allow list. Playlists are rewritten so every address
// in them (variants, audio, subtitles, keys, init sections, pieces) comes back through /p/. Nothing is stored.

const crypto = require('crypto');
const { Readable } = require('stream');

const VALID_MS = 12 * 3600 * 1000; // one viewing; the playlist itself comes through the relay, which renews it
const b64 = (s) => Buffer.from(s).toString('base64url');
const unb64 = (s) => Buffer.from(s, 'base64url').toString('utf8');
const isPlaylistUrl = (u) => /\.m3u8?(\?|#|$)/i.test(u);

function createHlsProxy({ secret, hosts = [], fetchImpl = fetch, capBytes = 40 * 1024 ** 3, now = () => Date.now(), timeoutMs = 15000 } = {}) {
  if (!secret || String(secret).length < 16) return null;
  const key = crypto.createHmac('sha256', String(secret)).update('select-naija hls proxy v1').digest();
  const sign = (data) => crypto.createHmac('sha256', key).update(data).digest('base64url').slice(0, 22);
  const usage = { day: new Date(now()).toISOString().slice(0, 10), bytes: 0, requests: 0 };
  const allowed = (u) => {
    try {
      const { protocol, hostname } = new URL(u);
      return protocol === 'https:' && hosts.some((h) => (h.startsWith('.') ? hostname.endsWith(h) || hostname === h.slice(1) : hostname === h));
    } catch { return false; }
  };

  function link(base, url, headers = {}) {
    const data = b64(JSON.stringify({ u: url, h: headers && Object.keys(headers).length ? headers : undefined, x: now() + VALID_MS }));
    const name = isPlaylistUrl(url) ? 'index.m3u8' : (new URL(url).pathname.split('/').pop() || 'piece').replace(/[^\w.-]/g, '').slice(-40) || 'piece';
    return `${base}/p/${sign(data)}/${data}/${name}`;
  }

  function read(pathname) {
    const m = String(pathname || '').match(/^\/p\/([\w-]+)\/([\w-]+)\/[\w.-]*$/);
    if (!m) return { error: 'bad link' };
    const want = Buffer.from(sign(m[2]));
    const got = Buffer.from(m[1]);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return { error: 'bad link' };
    let job;
    try { job = JSON.parse(unb64(m[2])); } catch { return { error: 'bad link' }; }
    if (!job || typeof job.u !== 'string') return { error: 'bad link' };
    if (!(job.x > now())) return { error: 'expired' };
    if (!allowed(job.u)) return { error: 'host not allowed' };
    return { job };
  }

  /** Every address in a playlist → a /p/ link (absolute, same headers). */
  function rewrite(text, upstreamUrl, base, headers) {
    const abs = (u) => new URL(u, upstreamUrl).href;
    return text.split(/\r?\n/).map((line) => {
      const t = line.trim();
      if (!t) return line;
      if (t.startsWith('#')) {
        // URI="..." in EXT-X-MEDIA, EXT-X-KEY, EXT-X-MAP, EXT-X-I-FRAME-STREAM-INF, EXT-X-SESSION-KEY
        return line.replace(/URI="([^"]+)"/g, (all, u) => {
          const a = abs(u);
          return allowed(a) ? `URI="${link(base, a, headers)}"` : all;
        });
      }
      const a = abs(t);
      return allowed(a) ? link(base, a, headers) : line;
    }).join('\n');
  }

  function rollDay() {
    const day = new Date(now()).toISOString().slice(0, 10);
    if (day !== usage.day) { usage.day = day; usage.bytes = 0; usage.requests = 0; }
  }

  /** Serves one /p/ request. base = this server's origin. */
  async function handle(req, res, pathname, base) {
    const fail = (status, text) => { res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); res.end(text); };
    const { job, error } = read(pathname);
    if (error) return fail(error === 'expired' ? 410 : 403, error);
    rollDay();
    if (usage.bytes >= capBytes) return fail(503, 'daily pass-through limit reached');
    usage.requests += 1;
    const headers = { ...(job.h || {}) };
    if (req.headers.range && !isPlaylistUrl(job.u)) headers.range = req.headers.range;
    let up;
    try {
      up = await fetchImpl(job.u, { headers, redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
    } catch (err) {
      return fail(502, `upstream: ${err.name === 'TimeoutError' ? 'timeout' : 'network error'}`);
    }
    const type = up.headers.get('content-type') || '';
    if (up.ok && (isPlaylistUrl(job.u) || /mpegurl/i.test(type))) {
      const text = await up.text();
      if (/^#EXTM3U/.test(text.trim())) {
        const body = rewrite(text, up.url || job.u, base, job.h);
        usage.bytes += body.length;
        res.writeHead(200, { 'content-type': 'application/vnd.apple.mpegurl', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
        return res.end(body);
      }
      return fail(502, 'upstream did not send a playlist');
    }
    const out = { 'access-control-allow-origin': '*', 'cache-control': 'no-store', 'content-type': type || 'application/octet-stream' };
    for (const h of ['content-length', 'content-range', 'accept-ranges']) if (up.headers.get(h)) out[h] = up.headers.get(h);
    res.writeHead(up.status, out);
    if (!up.body) return res.end();
    const body = Readable.fromWeb(up.body);
    body.on('data', (chunk) => { usage.bytes += chunk.length; });
    body.on('error', () => res.destroy());
    req.on?.('close', () => body.destroy());
    body.pipe(res);
  }

  return { link, read, rewrite, handle, usage: () => ({ ...usage, capGB: capBytes / 1024 ** 3 }) };
}

module.exports = { createHlsProxy, VALID_MS };
