'use strict';

// Stream validation that goes beyond "the server answered 200".
//   HLS: master playlist parses (#EXTM3U), has variants (or is a media playlist), a variant playlist has segments,
//        the first segment answers with media bytes (MPEG-TS sync byte 0x47, or fMP4 box), and encryption is
//        reported (AES-128 with a reachable key is fine; SAMPLE-AES / key formats = DRM → not playable by us).
//   MP4/WebM/MKV: a 1-byte range of the start answers with partial content; the first bytes look like the
//        container (ftyp box for MP4, EBML header for WebM/MKV).
//   Expiry: reads an expiry from the URL (JWT `exp` in token-like query parameters, or Expires=) and reports
//        how long the link stays valid, and whether segment/variant URLs carry the same token.
// A passing check means "Nuvio's player should be able to start this stream"; it is not proof of playback in
// Nuvio on a given device, which is recorded separately.

const UA = 'Mozilla/5.0 (Linux; Android 12; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';

function expiryOf(url) {
  try {
    const u = new URL(url);
    for (const [k, v] of u.searchParams) {
      if (/^(expires|exp|e)$/i.test(k) && /^\d{9,11}$/.test(v)) return new Date(Number(v) * 1000).toISOString();
      if (/token|jwt|auth/i.test(k) && v.split('.').length === 3) {
        const payload = JSON.parse(Buffer.from(v.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        if (payload.exp) return new Date(payload.exp * 1000).toISOString();
      }
    }
  } catch { /* not a URL we can read */ }
  return null;
}

const tokenParams = (url) => { try { return [...new URL(url).searchParams.keys()].filter((k) => /token|signature|policy|key-pair|expires|auth/i.test(k)); } catch { return []; } };

async function get(fetchImpl, url, headers, { range, timeoutMs = 8000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { headers: { 'User-Agent': UA, ...headers, ...(range ? { Range: range } : {}) }, signal: ctrl.signal, redirect: 'follow' });
    return res;
  } finally { clearTimeout(t); }
}

async function firstBytes(res, n = 16) {
  const reader = res.body?.getReader?.();
  if (!reader) { const b = Buffer.from(await res.arrayBuffer()); return b.subarray(0, n); }
  const chunks = [];
  let total = 0;
  while (total < n) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    total += value.length;
  }
  reader.cancel().catch(() => {});
  return Buffer.concat(chunks).subarray(0, n);
}

function looksLikeMedia(bytes) {
  if (!bytes?.length) return null;
  if (bytes[0] === 0x47) return 'mpegts';
  const box = bytes.subarray(4, 8).toString('latin1');
  if (/ftyp|styp|moof|sidx|moov/.test(box)) return 'mp4';
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return 'matroska';
  if (bytes.subarray(0, 3).toString('latin1') === 'ID3') return 'id3+audio';
  if (bytes[0] === 0xff && (bytes[1] & 0xf0) === 0xf0) return 'aac';
  return null;
}

function parsePlaylist(text, base) {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const variants = [];
  const segments = [];
  const keys = [];
  let pendingVariant = null;
  for (const line of lines) {
    if (line.startsWith('#EXT-X-STREAM-INF')) {
      const bw = Number(line.match(/BANDWIDTH=(\d+)/)?.[1]) || 0;
      const res = line.match(/RESOLUTION=(\d+)x(\d+)/);
      pendingVariant = { bandwidth: bw, height: res ? Number(res[2]) : null, codecs: line.match(/CODECS="([^"]+)"/)?.[1] || null };
    } else if (line.startsWith('#EXT-X-KEY') || line.startsWith('#EXT-X-SESSION-KEY')) {
      keys.push({ method: line.match(/METHOD=([A-Z0-9-]+)/)?.[1] || '?', uri: line.match(/URI="([^"]+)"/)?.[1] || null, keyformat: line.match(/KEYFORMAT="([^"]+)"/)?.[1] || null });
    } else if (line && !line.startsWith('#')) {
      const abs = new URL(line, base).toString();
      if (pendingVariant) { variants.push({ ...pendingVariant, url: abs }); pendingVariant = null; } else segments.push(abs);
    }
  }
  const targetDuration = Number(text.match(/#EXT-X-TARGETDURATION:(\d+)/)?.[1]) || null;
  const duration = [...text.matchAll(/#EXTINF:([\d.]+)/g)].reduce((s, m) => s + Number(m[1]), 0);
  return { isPlaylist: lines[0] === '#EXTM3U', variants, segments, keys, targetDuration, duration, endList: text.includes('#EXT-X-ENDLIST') };
}

function drmOf(keys) {
  const drm = keys.find((k) => k.method === 'SAMPLE-AES' || k.method === 'SAMPLE-AES-CTR' || (k.keyformat && !/identity/i.test(k.keyformat)));
  return drm ? `${drm.method}${drm.keyformat ? ` (${drm.keyformat})` : ''}` : null;
}

/**
 * validateStream(url, { headers, fetchImpl }) →
 * { ok, kind, reason, checks: [...], expiresAt, secondsLeft, variants, heights, durationMinutes, segmentFormat, tokenOnSegments, drm }
 */
async function validateStream(url, { headers = {}, fetchImpl = fetch, now = Date.now() } = {}) {
  const out = { ok: false, kind: null, reason: null, checks: [], expiresAt: expiryOf(url), secondsLeft: null, variants: 0, heights: [], durationMinutes: null, segmentFormat: null, tokenOnSegments: null, drm: null };
  if (out.expiresAt) out.secondsLeft = Math.round((Date.parse(out.expiresAt) - now) / 1000);
  const fail = (reason) => { out.reason = reason; return out; };
  if (out.secondsLeft != null && out.secondsLeft <= 0) return fail('link already expired');
  let res;
  try { res = await get(fetchImpl, url, headers); } catch (err) { return fail(`no answer: ${err.name === 'AbortError' ? 'timeout' : err.message}`); }
  out.checks.push(`GET ${res.status} ${res.headers.get('content-type') || ''}`);
  if (res.status >= 400) { res.body?.cancel?.().catch(() => {}); return fail(`HTTP ${res.status}`); }
  const ct = res.headers.get('content-type') || '';
  const isHls = /mpegurl/i.test(ct) || /\.m3u8(\?|$)/i.test(url);
  if (isHls) {
    out.kind = 'hls';
    const master = parsePlaylist(await res.text(), res.url || url);
    if (!master.isPlaylist) return fail('not an HLS playlist (no #EXTM3U)');
    out.drm = drmOf(master.keys);
    if (out.drm) return fail(`DRM-protected (${out.drm})`);
    let media = master;
    let mediaUrl = res.url || url;
    if (master.variants.length) {
      out.variants = master.variants.length;
      out.heights = [...new Set(master.variants.map((v) => v.height).filter(Boolean))].sort((a, b) => b - a);
      out.tokenOnSegments = master.variants.every((v) => tokenParams(v.url).length > 0) || tokenParams(url).length === 0 ? true : 'variants lack the token';
      // Check the variant a TV would most likely pick first (highest), then fall back to the lowest.
      const pick = [...master.variants].sort((a, b) => b.bandwidth - a.bandwidth);
      let vres = null;
      for (const v of [pick[0], pick[pick.length - 1]]) {
        try { vres = await get(fetchImpl, v.url, headers); } catch { vres = null; }
        out.checks.push(`variant ${v.height || '?'}p ${vres ? vres.status : 'no answer'}`);
        if (vres && vres.status < 400) { mediaUrl = vres.url || v.url; break; }
        vres?.body?.cancel?.().catch(() => {});
        vres = null;
      }
      if (!vres) return fail('no variant playlist answered');
      media = parsePlaylist(await vres.text(), mediaUrl);
      if (!media.isPlaylist) return fail('variant is not an HLS playlist');
    }
    const drm = drmOf(media.keys);
    if (drm) { out.drm = drm; return fail(`DRM-protected (${drm})`); }
    if (!media.segments.length) return fail('playlist has no segments');
    out.durationMinutes = media.duration ? Math.round(media.duration / 60) : null;
    if (out.tokenOnSegments === null) out.tokenOnSegments = media.segments.every((s) => tokenParams(s).length > 0) || tokenParams(url).length === 0 ? true : 'segments lack the token';
    const aes = media.keys.find((k) => k.method === 'AES-128' && k.uri);
    if (aes) {
      try { const kr = await get(fetchImpl, new URL(aes.uri, mediaUrl).toString(), headers); out.checks.push(`AES-128 key ${kr.status}`); kr.body?.cancel?.().catch(() => {}); if (kr.status >= 400) return fail(`encryption key not reachable (HTTP ${kr.status})`); } catch (err) { return fail(`encryption key not reachable: ${err.message}`); }
    }
    // First and middle segment: the middle one catches playlists whose later segments are missing.
    for (const seg of [media.segments[0], media.segments[Math.floor(media.segments.length / 2)]]) {
      let sres;
      try { sres = await get(fetchImpl, seg, headers, { range: 'bytes=0-187' }); } catch (err) { return fail(`segment not reachable: ${err.message}`); }
      out.checks.push(`segment ${sres.status} ${sres.headers.get('content-type') || ''}`);
      if (sres.status >= 400) { sres.body?.cancel?.().catch(() => {}); return fail(`segment HTTP ${sres.status}`); }
      const fmt = looksLikeMedia(await firstBytes(sres, 12));
      if (!fmt && !aes) return fail('segment is not video data');
      out.segmentFormat = out.segmentFormat || fmt || 'encrypted';
    }
    out.ok = true;
    return out;
  }
  // Progressive file.
  out.kind = 'file';
  res.body?.cancel?.().catch(() => {});
  let rres;
  try { rres = await get(fetchImpl, res.url || url, headers, { range: 'bytes=0-31' }); } catch (err) { return fail(`range request failed: ${err.message}`); }
  out.checks.push(`range ${rres.status} ${rres.headers.get('content-range') || ''}`);
  if (rres.status >= 400) { rres.body?.cancel?.().catch(() => {}); return fail(`HTTP ${rres.status} on range request`); }
  if (rres.status !== 206) out.checks.push('server ignores ranges: seeking may not work');
  const fmt = looksLikeMedia(await firstBytes(rres, 12));
  if (!fmt) return fail('file does not start like MP4/WebM/MKV');
  out.segmentFormat = fmt;
  out.ok = true;
  return out;
}

module.exports = { validateStream, expiryOf, parsePlaylist, looksLikeMedia, drmOf };
