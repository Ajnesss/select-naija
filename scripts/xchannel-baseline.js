// Records, for NMP / AFOREVO STAGE / AFOREVO MAX, every video → entry association and each entry's stream result.
const fs = require('fs'); const path = require('path');
const { loadData } = require('../src/data'); const { buildStreams } = require('../src/streams');
const root = path.join(__dirname, '..');
const CH = ['Nigerian Movies Plus', 'AFOREVO STAGE', 'AFOREVO MAX TV'];
const data = loadData(path.join(root, 'data'));
const yt = JSON.parse(fs.readFileSync(path.join(root, 'data', 'youtube.json'), 'utf8')).titles.filter((t) => CH.includes(t.channelName));
(async () => {
  const videos = {}; const entries = {};
  for (const t of yt) {
    const home = data.alias.get(t.id) || t.id;
    for (const v of [...(t.parts || []).map((p) => p.videoId), ...(t.alternates || []).flatMap((a) => a.parts.map((p) => p.videoId))]) videos[v] = { entry: t.id, home, channel: t.channelName };
    if (!entries[home]) entries[home] = (await buildStreams('movie', home, data, { fallback: false })).map((s) => s.ytId).filter(Boolean);
  }
  const out = process.argv[2] || 'reports/xchannel-baseline-0.19.0.json';
  fs.writeFileSync(path.join(root, out), JSON.stringify({ generatedAt: new Date().toISOString(), videos, entries }));
  const by = {}; for (const v of Object.values(videos)) by[v.channel] = (by[v.channel] || 0) + 1;
  console.log({ videosByChannel: by, homes: Object.keys(entries).length, streams: Object.values(entries).reduce((n, s) => n + s.length, 0) });
})();
