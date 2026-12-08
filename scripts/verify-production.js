#!/usr/bin/env node
'use strict';
// After a deployment, run ON THE SERVER over SSH:   sudo node /opt/select-naija/scripts/verify-production.js
// Checks the running addon (127.0.0.1) as a private and as a public install, using the private key from
// /etc/select-naija.env. Prints only PASS/FAIL lines and counts: never the key, an install URL or a stream address.
//   1. FaithStream title-search matches: 3 films keep FaithStream streams, 13 wrong or partial matches get none
//   2. public installs get no FaithStream streams
//   3. signed links: answer 302 to a working FaithStream stream; a tampered link is refused (403)
//   4. the service log of the last 30 minutes holds no private key, no private settings and no signed link
const fs = require('fs');
const { execFileSync } = require('child_process');
const { keyFrom } = require('./private-install-url');
const { validateStream } = require('../src/engine/validate');

const ENV_FILE = process.env.SELECT_NAIJA_ENV_FILE || '/etc/select-naija.env';
const KEEP = ['snaija-yt-youthful-lust-2022', 'snaija-yt-journey-in-a-circle-2022', 'snaija-yt-ina-abe-aso-2016'];
const EXCLUDE = ['tt23849124', 'snaija-yt-the-manager-2022', 'snaija-yt-the-wounded-2023', 'snaija-yt-wounded-2020', 'snaija-yt-stranded-2023', 'snaija-yt-enoch-2023', 'snaija-yt-haunted-2022', 'snaija-yt-stalker-2022', 'snaija-yt-broken-pitcher-2018', 'snaija-yt-dying-with-the-king-2018', 'snaija-yt-breaking-point-2026', 'snaija-yt-obara-2026', 'snaija-yt-breaking-point-2026-3'];
const FS_TITLE = 'snaija-fs-god-calling'; // a FaithStream-only title, for the public-install and signed-link checks

let failures = 0;
const report = (ok, text) => { if (!ok) failures += 1; console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`); };

async function main() {
  const env = fs.readFileSync(ENV_FILE, 'utf8');
  const key = process.env.SELECT_NAIJA_PRIVATE_KEY || keyFrom(env);
  if (!key) throw new Error(`no SELECT_NAIJA_PRIVATE_KEY in ${ENV_FILE}`);
  const port = Number((env.match(/^\s*PORT\s*=\s*(\d+)/m) || [])[1]) || 8100;
  const base = `http://127.0.0.1:${port}`;
  const host = { 'x-forwarded-proto': 'https', 'x-forwarded-host': 'select-naija.92-5-24-2.sslip.io' };
  const priv = Buffer.from(JSON.stringify({ langs: ['en', 'yo', 'ig', 'ha', 'other'], rows: [], yt: 'nuvio', apps: false, k: key })).toString('base64url');
  const streams = async (cfg, id, type = 'movie') => ((await (await fetch(`${base}${cfg ? `/${cfg}` : ''}/stream/${type}/${encodeURIComponent(id)}.json`, { headers: host })).json()).streams || []);
  const isFs = (s) => /faithstream/i.test(`${s.name} ${s.title}`);

  const health = await (await fetch(`${base}/health`)).json();
  console.log(`addon ${health.version}, commit ${String(health.commit || '?').slice(0, 7)}, ${health.titles} titles`);

  for (const id of KEEP) report((await streams(priv, id)).filter(isFs).length > 0, `private install: FaithStream offered for ${id}`);
  for (const id of EXCLUDE) report((await streams(priv, id)).filter(isFs).length === 0, `private install: no FaithStream for ${id}`);
  for (const id of [...KEEP, FS_TITLE]) report((await streams('', id)).filter(isFs).length === 0, `public install: no FaithStream for ${id}`);

  const fsStreams = (await streams(priv, FS_TITLE)).filter(isFs);
  report(fsStreams.length > 0 && fsStreams.every((s) => new URL(s.url).pathname.startsWith('/r/')), `private install: ${fsStreams.length} FaithStream stream(s) for ${FS_TITLE}, all signed links`);
  if (fsStreams.length) {
    const path = new URL(fsStreams[0].url).pathname;
    const r = await fetch(`${base}${path}`, { redirect: 'manual', headers: host });
    const to = r.headers.get('location');
    report(r.status === 302 && /thefaithstream\.com$/.test(new URL(to || 'http://x').hostname), `signed link answers ${r.status} to FaithStream`);
    const v = to ? await validateStream(to, { headers: fsStreams[0].behaviorHints?.proxyHeaders?.request || {} }) : null;
    report(Boolean(v?.ok), `stream behind the signed link checks out (playlist → video${v?.durationMinutes ? `, ${v.durationMinutes} min` : ''})${v?.ok ? '' : `: ${v?.reason}`}`);
    const parts = path.split('/');
    parts[2] = parts[2].replace(/^./, (c) => (c === 'A' ? 'B' : 'A'));
    const bad = await fetch(`${base}${parts.join('/')}`, { redirect: 'manual', headers: host });
    report(bad.status === 403, `tampered signed link refused (${bad.status})`);
  }

  let log = '';
  try { log = execFileSync('journalctl', ['-u', 'select-naija', '--since', '-30 min', '--no-pager', '-o', 'cat'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (err) { report(false, `could not read the service log (${err.message.split('\n')[0]})`); }
  {
    console.log(`INFO  service log: ${log ? log.trim().split('\n').length : 0} line(s) in the last 30 minutes`);
    report(!log.includes(key), 'service log: private key never appears');
    report(!log.includes(priv), 'service log: private install settings never appear');
    report(!/\/r\/[\w-]{22}\/[\w-]{20,}/.test(log), 'service log: no signed link appears');
  }
  console.log(failures ? `${failures} check(s) FAILED` : 'all checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((err) => { console.error(`verification stopped: ${err.message}`); process.exit(2); });
