'use strict';
// Dailymotion network check: fetches the player record and the stream playlist over IPv4 only, IPv6 only, and the
// default, and prints the status and Dailymotion's reason for any refusal. Prints no secrets.
const https = require('https');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
function get(url, family) {
  return new Promise((resolve) => {
    const req = https.get(url, { family, headers: { 'User-Agent': UA, Referer: 'https://www.dailymotion.com/' }, timeout: 10000 }, (res) => {
      let body = '';
      res.on('data', (c) => { if (body.length < 400000) body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body, location: res.headers.location, ip: res.socket && res.socket.remoteAddress }));
    });
    req.on('timeout', () => { req.destroy(); resolve({ status: 'timeout' }); });
    req.on('error', (e) => resolve({ status: `error ${e.code || e.message}` }));
  });
}
(async () => {
  for (const [name, family] of [['IPv4', 4], ['IPv6', 6], ['default', 0]]) {
    const meta = await get('https://www.dailymotion.com/player/metadata/video/x6upsb9', family);
    if (meta.status !== 200) { console.log(`${name}: player record ${meta.status}`); continue; }
    let url;
    try { url = JSON.parse(meta.body).qualities?.auto?.[0]?.url; } catch { /* long body */ }
    if (!url) { const m = meta.body.match(/"url":"(https:[^"]*cdndirector[^"]*)"/); url = m && m[1].replace(/\\\//g, '/'); }
    if (!url) { console.log(`${name}: no stream address in the player record`); continue; }
    let r = await get(url, family);
    let hops = 0;
    while (r.location && hops++ < 3) r = await get(new URL(r.location, url).href, family);
    console.log(`${name}: player record 200, playlist ${r.status}${r.status === 200 ? '' : ` reason: ${String(r.body).replace(/\s+/g, ' ').slice(0, 160)}`}`);
  }
})();
