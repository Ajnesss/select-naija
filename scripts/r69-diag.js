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

// Which request headers Dailymotion's stream address accepts (one part, fresh address).
(async () => {
  await new Promise((r) => setTimeout(r, 15000));
  const { DEFAULT_UA } = require('../src/engine/http');
  const client = createClient({ timeoutMs: 9000 });
  const meta = await client.getJson('https://www.dailymotion.com/player/metadata/video/x6upsb9', { headers: dm.STREAM_HEADERS });
  const url = meta.qualities.auto[0].url;
  console.log('\n== Dailymotion header check (part 1)');
  const tries = {
    'same UA + Referer/Origin': dm.STREAM_HEADERS,
    'same UA only': { 'User-Agent': DEFAULT_UA },
    'Fire TV UA': { 'User-Agent': 'Mozilla/5.0 (Linux; Android 12; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36' },
  };
  for (const [name, headers] of Object.entries(tries)) {
    const r = await fetch(url, { headers }).catch((e) => ({ status: e.message }));
    let seg = '';
    if (r.status === 200) {
      const t = await r.text();
      const v = t.split('\n').find((l) => l && !l.startsWith('#'));
      const vr = v ? await fetch(new URL(v, r.url || url), { headers }).catch(() => null) : null;
      seg = vr ? `, quality playlist ${vr.status}` : '';
    }
    console.log(`   ${name}: playlist ${r.status}${seg}`);
  }
})();
