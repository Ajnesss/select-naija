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
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'faithstream.json'), 'utf8')).titles;
  const out = {
    ranAt: new Date().toISOString(), videos: videos.length, languages,
    offered: list.map((t) => ({ id: t.id, type: t.type, name: t.name, runtime: t.runtime, languages: t.languages, uploads: t.fsIds?.length, episodes: t.videos?.map((v) => `S${v.season}E${v.episode}:${v.minutes || '?'}`) })),
    all: videos,
  };
  fs.mkdirSync(path.join(__dirname, '..', 'research', 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'research', 'out', 'r52-faithstream-audit.json'), `${JSON.stringify(out, null, 1)}\n`);
  console.log(`languages: ${JSON.stringify(languages)}; offered ${list.length} titles`);
}

main().catch((err) => { console.error(err); process.exit(1); });
