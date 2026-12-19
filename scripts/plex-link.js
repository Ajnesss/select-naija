'use strict';

// Link the owner's own Plex account to Select Naija with Plex's "link a device" PIN flow (ported from Select DE's
// plex.js). Run only with the owner's approval, and only once Plex has agreed to Select Naija's use (see
// src/providers/plex.js). Nothing here signs up for anything or handles a password:
//   node scripts/plex-link.js start    -> prints a plex.tv page; the owner opens it, signs in there himself, approves
//   node scripts/plex-link.js finish   -> collects the token Plex issues for that approval and prints where it is kept
// The token is written to ~/.select-naija/plex.json (mode 600) and is never printed. Put it in the server's
// environment as PLEX_TOKEN together with PLEX_CLIENT_ID.

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const FILE = path.join(process.env.STATE_DIR || path.join(os.homedir(), '.select-naija'), 'plex.json');
let state = {};
try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { /* first run */ }
state.clientId = state.clientId || `select-naija-${crypto.randomBytes(10).toString('hex')}`;
const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(state), { mode: 0o600 }); };
const headers = { Accept: 'application/json', 'X-Plex-Product': 'Select Naija', 'X-Plex-Version': '1.0', 'X-Plex-Client-Identifier': state.clientId, 'X-Plex-Platform': 'Web', 'X-Plex-Device': 'Server' };

async function main(cmd) {
  if (cmd === 'start') {
    const r = await fetch('https://plex.tv/api/v2/pins?strong=true', { method: 'POST', headers });
    const d = await r.json();
    if (!d.id || !d.code) throw new Error(`Plex PIN: HTTP ${r.status}`);
    state.pin = { id: d.id, code: d.code, at: Date.now() };
    save();
    const q = new URLSearchParams({ clientID: state.clientId, code: d.code, 'context[device][product]': 'Select Naija' });
    console.log(`Open this page, sign in to Plex yourself and allow "Select Naija":\nhttps://app.plex.tv/auth#?${q}`);
  } else if (cmd === 'finish') {
    if (!state.pin) throw new Error('run "start" first');
    const r = await fetch(`https://plex.tv/api/v2/pins/${state.pin.id}`, { headers });
    const d = await r.json();
    if (!d.authToken) { console.log('Not approved yet: open the page from "start", then run "finish" again.'); return; }
    state.token = d.authToken; state.pin = null; state.linkedAt = Date.now(); save();
    console.log(`Linked. Token saved to ${FILE} (not shown). Client id: ${state.clientId}`);
  } else {
    console.log('usage: node scripts/plex-link.js start|finish');
  }
}
main(process.argv[2]).catch((err) => { console.error(err.message); process.exit(1); });
