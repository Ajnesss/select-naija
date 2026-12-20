'use strict';

// R69 diagnosis on a test machine: runs the Dailymotion and Tubi providers for one film each, prints every step
// and the stream check, without the server. Usage (in the test folder): node scripts\r69-diag.js
// Prints no secrets.

const { createClient } = require('../src/engine/http');
const { validateStream } = require('../src/engine/validate');
const dm = require('../src/providers/dailymotion');
const tubi = require('../src/providers/tubi');

const env = { ...process.env, DM_AUTHORISED: process.env.DM_AUTHORISED || 'realnollywoodmovies,yorubaplay', TUBI_AUTHORISED: process.env.TUBI_AUTHORISED || 'test', TUBI_DIRECT: process.env.TUBI_DIRECT || '1' };

async function run(label, provider, request) {
  console.log(`\n== ${label}`);
  const steps = [];
  const ctx = { env, client: createClient({ timeoutMs: 9000 }), log: (s) => steps.push(s), match: () => {} };
  let results = [];
  try { results = await provider.resolve(request, ctx); } catch (err) { console.log(`   error: ${err.message}`); }
  for (const s of steps) console.log(`   step: ${s}`);
  console.log(`   streams: ${results.length}`);
  for (const r of results) {
    const v = await validateStream(r.url, { headers: r.headers }).catch((e) => ({ ok: false, reason: e.message }));
    console.log(`   part ${r.part || 1}: check ${v.ok ? 'OK' : `FAILED (${v.reason})`} ${v.heights ? `${v.heights[0]}p` : ''} host ${new URL(r.url).host}`);
  }
}

(async () => {
  await run('Dailymotion: Power Parade (3 parts)', dm, { id: 'snaija-dm-power-parade-2018', type: 'movie', name: 'Power Parade', year: 2018 });
  await run('Tubi: The Man I Married', tubi, { id: 'snaija-tubi-100048301', type: 'movie', name: 'The Man I Married', year: 2025, minutes: 84 });
  await run('Tubi: Gwoza', tubi, { id: 'tt37539115', type: 'movie', name: 'Gwoza', year: 2025, minutes: 114 });
})();
