#!/usr/bin/env node
'use strict';
// Builds the private install URL for the household's Nuvio, ON THE SERVER, so the key never passes through chat,
// GitHub or any log. Run it over SSH on the Select Naija server:
//
//   sudo node /opt/select-naija/scripts/private-install-url.js "<current install URL from Nuvio>"
//
// It keeps the settings of the install you pass (languages, rows, YouTube choice) and adds the server's private key
// from /etc/select-naija.env (SELECT_NAIJA_PRIVATE_KEY). With no URL it uses the default settings. The result is
// printed once, to your terminal only. Nothing is written anywhere.
const fs = require('fs');
const { DEFAULT, decodeConfig } = require('../src/config');

const ENV_FILE = process.env.SELECT_NAIJA_ENV_FILE || '/etc/select-naija.env';
const VALID = /^[A-Za-z0-9_-]{16,64}$/;

function keyFrom(envText) {
  const line = String(envText || '').split('\n').find((l) => /^\s*(export\s+)?SELECT_NAIJA_PRIVATE_KEY\s*=/.test(l));
  return line ? line.split('=').slice(1).join('=').trim().replace(/^['"]|['"]$/g, '') : null;
}

/** (current install URL or '', private key) → private install URL. Throws with a plain message when it cannot. */
function privateInstallUrl(current, key, fallbackOrigin = 'https://select-naija.92-5-24-2.sslip.io') {
  if (!key || !VALID.test(key)) throw new Error('SELECT_NAIJA_PRIVATE_KEY is missing or not 16–64 letters, digits, - or _');
  let origin = fallbackOrigin;
  let cfg = { ...DEFAULT };
  if (current) {
    const u = new URL(String(current).trim().replace(/^stremio:\/\//, 'https://'));
    origin = `${u.protocol}//${u.host}`;
    const seg = u.pathname.split('/').filter(Boolean)[0];
    const decoded = seg && seg !== 'manifest.json' ? decodeConfig(seg) : null;
    if (seg && seg !== 'manifest.json' && !decoded) throw new Error('that does not look like a Select Naija install URL');
    if (decoded) cfg = decoded;
  }
  const settings = { langs: cfg.langs, rows: cfg.rows, yt: cfg.yt, apps: cfg.apps, k: key };
  return `${origin}/${Buffer.from(JSON.stringify(settings)).toString('base64url')}/manifest.json`;
}

if (require.main === module) {
  try {
    const key = process.env.SELECT_NAIJA_PRIVATE_KEY || keyFrom(fs.readFileSync(ENV_FILE, 'utf8'));
    console.log(privateInstallUrl(process.argv[2] || '', key));
  } catch (err) {
    console.error(`Could not build the private install URL: ${err.code === 'EACCES' ? `cannot read ${ENV_FILE} (run with sudo)` : err.message}`);
    process.exit(1);
  }
}

module.exports = { privateInstallUrl, keyFrom };
