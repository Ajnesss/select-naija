#!/usr/bin/env node
'use strict';
// Provider-sprint check, run with the server's FaithStream account (GitHub secrets) on the provider-sprint branch.
// 1) Finds the new titles' uploads in FaithStream's own catalogue.
// 2) Runs the nightly discovery (data/faithstream.json in this checkout only).
// 3) Starts this branch's addon with a throwaway private key and, for each title, asks for streams like Nuvio does,
//    opens each relay link, follows its redirect and checks the stream (playlist → variant → video bytes).
// 4) With --after-expiry: waits 62 minutes, shows the original FaithStream address has lapsed, and opens the same
//    relay links again (the Continue Watching / "Reuse last link" case).
// Writes research/out/r49-faithstream-verify.json. No tokens: every URL is cut at "?".
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('../src/engine/http');
const { validateStream } = require('../src/engine/validate');
const faithstream = require('../src/providers/faithstream');

const NEW = ["Stepping Into Maggie's Shoes", 'Winny the Boss'];
const CONTROLS = ['God Calling', 'Love & Porridge']; // already offered, for comparison
const bare = (u) => String(u || '').split('?')[0];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HEADERS = { Referer: 'https://www.thefaithstream.com/', Origin: 'https://www.thefaithstream.com' };

async function main() {
  const afterExpiry = process.argv.includes('--after-expiry');
  const out = { ranAt: new Date().toISOString(), catalogue: [], discovery: null, titles: [], afterExpiry: null };
  const ctx = { client: createClient({ timeoutMs: 15000, rateLimit: 4 }), env: process.env, log: (m) => console.log(`  › ${m}`), match: () => {} };

  // 1) FaithStream's own records for the uploads.
  const items = await faithstream.loadCatalogue(ctx);
  for (const x of items.filter((i) => /^(sims\s*\d|winny the boss)/i.test(i.title))) {
    out.catalogue.push({ id: x.id, title: x.title, type: x.typeName || x.type, listedMinutes: x.minutes, ukAllowed: !Array.isArray(x.regions) || !x.regions.length || x.regions.includes('GB'), description: x.description, playbackIssued: await faithstream.playable(ctx, x.id), measuredMinutes: await faithstream.minutes(ctx, x.id) });
  }

  // 2) Discovery, as the nightly would run it with this branch's code.
  await require('./discover-faithstream').main();
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'faithstream.json'), 'utf8')).titles;
  out.discovery = { films: list.filter((t) => t.type === 'movie').length, series: list.filter((t) => t.type === 'series').length, newTitles: list.filter((t) => NEW.includes(t.name)).map((t) => ({ id: t.id, name: t.name, year: t.year, runtime: t.runtime, uploads: t.fsIds?.length, parts: Boolean(t.fsParts) })) };

  // 3) This branch's addon, private install, relay on.
  const key = crypto.randomBytes(24).toString('base64url');
  process.env.SELECT_NAIJA_PRIVATE_KEY = key;
  const { createServer } = require('../src/server');
  const server = createServer({ privateKey: key });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  // The addon builds its own links from X-Forwarded-Proto (https behind the real server); here it is plain http.
  const local = { headers: { 'x-forwarded-proto': 'http' } };
  const cfg = Buffer.from(JSON.stringify({ langs: ['en'], rows: [], yt: 'nuvio', apps: false, k: key })).toString('base64url');
  const relayLinks = [];
  for (const name of [...NEW, ...CONTROLS]) {
    const t = list.find((x) => x.name === name);
    const row = { name, id: t?.id || null, inCatalogue: Boolean(t), streams: [] };
    out.titles.push(row);
    if (!t) continue;
    const started = Date.now();
    const streams = (await (await fetch(`${base}/${cfg}/stream/movie/${encodeURIComponent(t.id)}.json`, local)).json()).streams || [];
    row.listMs = Date.now() - started;
    for (const s of streams.filter((x) => x.url && x.url.includes('/r/'))) {
      const r0 = Date.now();
      const res = await fetch(s.url, { redirect: 'manual' });
      const location = res.headers.get('location');
      const check = location ? await validateStream(location, { headers: s.behaviorHints?.proxyHeaders?.request || HEADERS }) : null;
      row.streams.push({ name: s.name, title: (s.title || s.description || '').split('\n')[0], relayStatus: res.status, relayMs: Date.now() - r0, upstream: bare(location), ok: Boolean(check?.ok), reason: check?.reason || null, minutes: check?.durationMinutes ?? null, heights: check?.heights || [], drm: check?.drm || null });
      if (location) relayLinks.push({ name, relay: s.url, upstream: location, headers: s.behaviorHints?.proxyHeaders?.request || HEADERS });
    }
    // Public install: FaithStream must not appear.
    const pub = (await (await fetch(`${base}/stream/movie/${encodeURIComponent(t.id)}.json`, local)).json()).streams || [];
    row.publicInstallFaithStreamStreams = pub.filter((x) => /faithstream/i.test(`${x.name} ${x.title} ${x.description}`)).length;
  }

  // 4) After the one-hour expiry.
  if (afterExpiry && relayLinks.length) {
    console.log('waiting 62 minutes for the FaithStream links to lapse…');
    await sleep(62 * 60 * 1000);
    out.afterExpiry = [];
    for (const l of relayLinks) {
      const old = await fetch(l.upstream, { headers: l.headers }).then((r) => r.status).catch((e) => `error ${e.message}`);
      const res = await fetch(l.relay, { redirect: 'manual' });
      const location = res.headers.get('location');
      const check = location ? await validateStream(location, { headers: l.headers }) : null;
      out.afterExpiry.push({ name: l.name, originalLinkStatus: old, relayStatus: res.status, freshLink: Boolean(location && location !== l.upstream), ok: Boolean(check?.ok), reason: check?.reason || null });
    }
  }
  server.close();
  fs.mkdirSync(path.join(__dirname, '..', 'research', 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'research', 'out', 'r49-faithstream-verify.json'), `${JSON.stringify(out, null, 1)}\n`);
  console.log(JSON.stringify(out, null, 1));
}

main().catch((err) => { console.error(err); process.exit(1); });
