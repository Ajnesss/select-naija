#!/usr/bin/env node
'use strict';
// One-off test: does a FaithStream stream keep playing after its one-hour playback token expires?
// Gets a playback URL for a long film, validates it, keeps the variant playlist and segment URLs a player would
// use, waits until 5 minutes after the token's expiry, then requests them again (as a player would mid-film).
// Prints only statuses and timings — never URLs or tokens.
const { createClient } = require('../src/engine/http');
const faithstream = require('../src/providers/faithstream');
const { validateStream, parsePlaylist, expiryOf } = require('../src/engine/validate');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const client = createClient({ timeoutMs: 15000, rateLimit: 4 });
  const ctx = { client, env: process.env, log: () => {}, match: () => {} };
  const items = await faithstream.loadCatalogue(ctx);
  const film = items.find((x) => /god calling/i.test(x.title)) || items.find((x) => (x.minutes || 0) > 90);
  const results = await faithstream.resolve({ type: 'movie', name: film.title, aliases: [], year: null, fsIds: [film.id], private: true }, ctx);
  const url = results[0].url;
  const headers = results[0].headers || {};
  const v = await validateStream(url, { headers });
  console.log(`film: ${film.title} (${film.minutes} min)`);
  console.log(`now: ok=${v.ok} ${v.reason || ''} variants=${v.variants} heights=${v.heights.join('/')} duration=${v.durationMinutes}min segments=${v.segmentFormat} tokenOnSegments=${v.tokenOnSegments} expires in ${Math.round(v.secondsLeft / 60)} min`);
  const master = parsePlaylist(await (await fetch(url, { headers })).text(), url);
  const top = master.variants.sort((a, b) => b.bandwidth - a.bandwidth)[0];
  const media = parsePlaylist(await (await fetch(top.url, { headers })).text(), top.url);
  const late = media.segments[Math.floor(media.segments.length * 0.85)];
  console.log(`segment expiry: ${expiryOf(late) || 'none in URL'}; variant expiry: ${expiryOf(top.url) || 'none in URL'}`);
  const waitMs = Math.max(0, Date.parse(v.expiresAt) - Date.now()) + 5 * 60 * 1000;
  console.log(`waiting ${Math.round(waitMs / 60000)} min until 5 min after expiry…`);
  await sleep(waitMs);
  const st = async (u, range) => { try { const r = await fetch(u, { headers: { ...headers, ...(range ? { Range: 'bytes=0-187' } : {}) } }); r.body?.cancel?.().catch(() => {}); return r.status; } catch (e) { return `error ${e.message}`; } };
  console.log(`after expiry: master ${await st(url)} · variant playlist ${await st(top.url)} · late segment (85% in) ${await st(late, true)}`);
  const again = await faithstream.resolve({ type: 'movie', name: film.title, aliases: [], year: null, fsIds: [film.id], private: true }, ctx);
  const v2 = await validateStream(again[0].url, { headers });
  console.log(`fresh link after expiry: ok=${v2.ok} ${v2.reason || ''}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
