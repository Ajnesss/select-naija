#!/usr/bin/env node
'use strict';
// Full FaithStream audit with the server's account (run by the branch workflow sprint-audit.yml):
// every video's own metadata (raw language value, type, series, cast, keywords, publisher, description), whether
// FaithStream issues playback for it, and its running time measured from the playlist; plus how this branch's
// discovery classifies it. Writes research/out/r52-faithstream-audit.json. No tokens or stream addresses.
const fs = require('fs');
const path = require('path');
const { createClient } = require('../src/engine/http');
const faithstream = require('../src/providers/faithstream');
const discovery = require('./discover-faithstream');

async function main() {
  const ctx = { client: createClient({ timeoutMs: 15000, rateLimit: 4 }), env: process.env, log: (m) => console.log(`  › ${m}`), match: () => {} };
  const items = await faithstream.loadCatalogue(ctx);
  const languages = {};
  const videos = [];
  for (const x of items) {
    const raw = x.language == null ? '(none)' : JSON.stringify(x.language);
    languages[raw] = (languages[raw] || 0) + 1;
    videos.push({
      id: x.id, title: x.title, type: x.type, typeName: x.typeName, language: x.language ?? null, mappedLanguages: discovery.languagesOf(x),
      series: x.seriesTitle, season: x.season, episode: x.episode, listedMinutes: x.minutes, year: x.year,
      publisher: x.publisher, uploader: x.uploader, cast: x.cast, keywords: x.keywords,
      ukAllowed: !Array.isArray(x.regions) || !x.regions.length || x.regions.includes('GB'),
      nigerianByRule: discovery.isNigerian(x, x.title), description: String(x.description || '').slice(0, 400),
      playable: await faithstream.playable(ctx, x.id),
      measuredMinutes: await faithstream.minutes(ctx, x.id),
    });
  }
  await discovery.main();

  // Title-search matches through this branch's addon (private install, throwaway key): which catalogue films get a
  // FaithStream stream. Expected: only the three Mount Zion films; never either Breaking Point (2026) film.
  const crypto = require('crypto');
  const key = crypto.randomBytes(24).toString('base64url');
  const { createServer } = require('../src/server');
  const server = createServer({ privateKey: key });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cfg = Buffer.from(JSON.stringify({ langs: ['en', 'yo'], rows: [], yt: 'nuvio', apps: false, k: key })).toString('base64url');
  const MATCHES = {
    keep: ['snaija-yt-youthful-lust-2022', 'snaija-yt-journey-in-a-circle-2022', 'snaija-yt-ina-abe-aso-2016'],
    exclude: ['tt23849124', 'snaija-yt-the-manager-2022', 'snaija-yt-the-wounded-2023', 'snaija-yt-wounded-2020', 'snaija-yt-stranded-2023', 'snaija-yt-enoch-2023', 'snaija-yt-haunted-2022', 'snaija-yt-stalker-2022', 'snaija-yt-broken-pitcher-2018', 'snaija-yt-dying-with-the-king-2018', 'snaija-yt-breaking-point-2026', 'snaija-yt-obara-2026', 'snaija-yt-breaking-point-2026-3'],
  };
  const titleSearch = [];
  for (const [expect, ids] of Object.entries(MATCHES)) {
    for (const id of ids) {
      const streams = (await (await fetch(`${base}/${cfg}/stream/movie/${encodeURIComponent(id)}.json`, { headers: { 'x-forwarded-proto': 'http' } })).json()).streams || [];
      const fsStreams = streams.filter((x) => /faithstream/i.test(`${x.name} ${x.title} ${x.description}`));
      titleSearch.push({ id, expect, faithStreamStreams: fsStreams.length, ok: expect === 'keep' ? fsStreams.length > 0 : fsStreams.length === 0, otherStreams: streams.length - fsStreams.length });
    }
  }
  server.close();
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'faithstream.json'), 'utf8')).titles;
  const out = {
    ranAt: new Date().toISOString(), videos: videos.length, languages, titleSearch,
    offered: list.map((t) => ({ id: t.id, type: t.type, name: t.name, runtime: t.runtime, languages: t.languages, uploads: t.fsIds?.length, episodes: t.videos?.map((v) => `S${v.season}E${v.episode}:${v.minutes || '?'}`) })),
    all: videos,
  };
  fs.mkdirSync(path.join(__dirname, '..', 'research', 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'research', 'out', 'r52-faithstream-audit.json'), `${JSON.stringify(out, null, 1)}\n`);
  console.log(`languages: ${JSON.stringify(languages)}; offered ${list.length} titles`);
}

main().catch((err) => { console.error(err); process.exit(1); });
