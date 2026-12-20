'use strict';

const http = require('http');
const path = require('path');
const { loadData } = require('./data');
const { manifestCatalogs, queryCatalog, metaFor } = require('./catalog');
const { buildStreams } = require('./streams');
const { DEFAULT, decodeConfig, configurePage } = require('./config');
const { createEngine } = require('./engine');
const { createRelay } = require('./engine/relay');
const { createHlsProxy } = require('./engine/hlsproxy');
const pkg = require('../package.json');

const RELOAD_MS = 10 * 60 * 1000;
// The git commit the server is running (code and data ship together), read at each data reload so /health shows
// exactly what is deployed. Reads .git directly: no shell, no git binary needed.
function deployedCommit() {
  try {
    const fs = require('fs');
    const git = path.join(__dirname, '..', '.git');
    const head = fs.readFileSync(path.join(git, 'HEAD'), 'utf8').trim();
    if (!head.startsWith('ref: ')) return head.slice(0, 12);
    const ref = head.slice(5);
    const loose = path.join(git, ref);
    if (fs.existsSync(loose)) return fs.readFileSync(loose, 'utf8').trim().slice(0, 12);
    const packed = fs.readFileSync(path.join(git, 'packed-refs'), 'utf8').split('\n').find((l) => l.endsWith(` ${ref}`));
    return packed ? packed.slice(0, 12) : null;
  } catch { return null; }
}
const { PAGE: PLAYTEST_PAGE } = require('../scripts/check-youtube-playback');

function buildManifest(data, { diagnostics, config = DEFAULT }) {
  return {
    id: 'community.selectnaija',
    version: pkg.version,
    name: 'Select Naija',
    description:
      'Nigerian films and series in Yoruba, Igbo, Hausa, English and more, from legitimate sources only. Every link is checked before it is shown.',
    resources: [
      'catalog',
      { name: 'meta', types: ['movie', 'series'], idPrefixes: ['snaija'] },
      { name: 'stream', types: ['movie', 'series'], idPrefixes: ['tt', 'snaija'] },
    ],
    types: ['movie', 'series'],
    catalogs: manifestCatalogs(data, Date.now(), { diagnostics, config }),
    behaviorHints: { configurable: true, configurationRequired: false },
  };
}

// "/catalog/movie/snaija-yoruba/genre=Yoruba&skip=50.json" → { genre, skip }
function parseExtra(segment) {
  const extra = {};
  if (!segment) return extra;
  for (const part of segment.split('&')) {
    const [k, v = ''] = part.split('=');
    extra[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
  }
  return extra;
}

// Install URLs of private installs carry the private key in their first segment (the settings): never logged.
function redactUrl(u) {
  const [p, q] = String(u || '').split('?');
  const parts = p.split('/');
  if (parts[1] && decodeConfig(parts[1])?.k) parts[1] = '<private-settings>';
  if (parts[1] === 'r' && parts.length > 3) parts.splice(2, 2, '<relay>');
  return parts.join('/') + (q ? '?…' : '');
}

function createServer(options = {}) {
  const dataDir = options.dataDir || path.join(__dirname, '..', 'data');
  const diagnostics = options.diagnostics ?? process.env.SELECT_NAIJA_DIAGNOSTICS === '1';
  const tmdbApiKey = options.tmdbApiKey ?? process.env.TMDB_API_KEY;
  const fetchImpl = options.fetchImpl || fetch;
  // Live providers (src/providers): on unless SELECT_NAIJA_LIVE_PROVIDERS=0 or options.engine === null.
  const engine = options.engine !== undefined ? options.engine : process.env.SELECT_NAIJA_LIVE_PROVIDERS === '0' ? null : createEngine({ fetchImpl });
  // Private installs (household use): the install URL carries the server's SELECT_NAIJA_PRIVATE_KEY.
  const privateKey = options.privateKey ?? process.env.SELECT_NAIJA_PRIVATE_KEY;
  // Sign in / load catalogues of live providers now and every 5 hours (inside this process, no extra job).
  if (engine && options.engine === undefined) {
    engine.warm().catch(() => {});
    setInterval(() => engine.warm().catch(() => {}), 5 * 3600 * 1000).unref();
  }
  const isPrivateInstall = (cfg) => Boolean(privateKey && privateKey.length >= 16 && cfg.k === privateKey);
  // Expired-link relay for live providers whose links lapse (src/engine/relay.js); only where private installs exist.
  const relay = engine ? createRelay({ secret: privateKey }) : null;
  // HLS pass-through for providers whose addresses only play from this server (config `proxy: true`); same key.
  const proxyHosts = engine ? [...new Set(Object.values(engine.settings).filter((x) => x?.proxy).flatMap((x) => x.proxyHosts || []))] : [];
  const proxy = engine && proxyHosts.length ? createHlsProxy({ secret: privateKey, hosts: proxyHosts, fetchImpl: fetchImpl || fetch }) : null;
  let data = loadData(dataDir);
  let loadedAt = new Date().toISOString();

  function reload() {
    try {
      data = loadData(dataDir);
      loadedAt = new Date().toISOString();
    } catch (err) {
      // Keep serving the last good data if a new file is malformed.
      console.error(`[reload] kept previous data: ${err.message}`);
    }
  }

  function sendHtml(res, html) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(html);
  }

  function send(res, status, body, maxAge = 0) {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store',
    });
    res.end(JSON.stringify(body));
  }

  const server = http.createServer(async (req, res) => {
    const started = Date.now();
    try {
      if (req.method === 'OPTIONS') return send(res, 204, {});
      const url = new URL(req.url, 'http://localhost');
      // Relay link of a live provider stream: look the stream up again and send the player to its current address.
      if (url.pathname.startsWith('/p/')) {
        if (!proxy) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
        return await proxy.handle(req, res, url.pathname, `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers['x-forwarded-host'] || req.headers.host}`);
      }
      if (url.pathname.startsWith('/r/')) {
        const plain = (status, text) => { res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); res.end(text); };
        if (!relay) return plain(404, 'not found');
        const { job, error } = relay.read(url.pathname);
        if (error) return plain(error === 'expired' ? 410 : 403, error === 'expired' ? 'link expired: pick the stream again in Nuvio' : 'bad link');
        const fresh = await engine.refresh(job, { data, tmdbApiKey }).catch(() => null);
        if (!fresh) return plain(502, 'the provider did not issue a playback link right now');
        const upstream = engine.settings[job.p]?.upstreamHeaders === 'dailymotion' ? require('./providers/dailymotion').STREAM_HEADERS : undefined;
        const location = engine.settings[job.p]?.proxy ? (proxy ? proxy.link(`${req.headers['x-forwarded-proto'] || 'https'}://${req.headers['x-forwarded-host'] || req.headers.host}`, fresh, upstream) : null) : fresh;
        if (!location) return plain(502, 'pass-through not available');
        res.writeHead(302, { location, 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
        return res.end();
      }
      let rawParts = url.pathname.replace(/^\/+/, '').replace(/\.json$/, '').split('/');
      // Settings in the install URL: /<config>/manifest.json, /<config>/catalog/...
      const RESOURCES = new Set(['', 'manifest', 'catalog', 'meta', 'stream', 'health', 'configure', 'playtest', 'providers']);
      const config = !RESOURCES.has(rawParts[0]) ? decodeConfig(rawParts[0]) : null;
      if (config) rawParts = rawParts.slice(1);
      const cfg = config ? { ...config, private: isPrivateInstall(config) } : DEFAULT;
      const parts = rawParts.map(decodeURIComponent);
      const origin = `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers['x-forwarded-host'] || req.headers.host}`;

      if (parts[0] === 'configure') return sendHtml(res, configurePage(origin, cfg));
      // Page for the nightly playback test: one video in YouTube's official embedded player (IFrame API).
      if (parts[0] === 'playtest') return sendHtml(res, PLAYTEST_PAGE);
      if (url.pathname === '/' && !config) return sendHtml(res, configurePage(origin, cfg));
      if (parts[0] === 'manifest' || parts[0] === '') {
        return send(res, 200, buildManifest(data, { diagnostics, config: cfg }), 3600);
      }
      if (parts[0] === 'health') {
        return send(res, 200, {
          ok: true,
          version: pkg.version,
          commit: deployedCommit(),
          titles: data.titles.length,
          links: data.allLinks.length,
          statusGeneratedAt: data.statusGeneratedAt,
          dataLoadedAt: loadedAt,
          // Old IDs in data/id-moves.json not served because the target no longer holds the old film's uploads.
          redirectsRejected: (data.rejectedMoves || []).length,
        });
      }
      if (parts[0] === 'providers') {
        return send(res, 200, { providers: engine ? engine.status() : [] });
      }
      if (parts[0] === 'catalog' && parts.length >= 3) {
        const metas = queryCatalog(parts[1], parts[2], parseExtra(rawParts[3]), data, Date.now(), cfg);
        return send(res, 200, { metas }, 3600);
      }
      if (parts[0] === 'meta' && parts.length === 3) {
        const meta = metaFor(parts[2], data);
        return meta ? send(res, 200, { meta }, 3600) : send(res, 404, { meta: null });
      }
      if (parts[0] === 'stream' && parts.length === 3) {
        const [catalogue, live] = await Promise.all([
          buildStreams(parts[1], parts[2], data, { tmdbApiKey, fetchImpl, youtube: cfg.yt, apps: cfg.apps === true, fallback: false }),
          engine ? engine.streamsFor(parts[1], parts[2], { data, tmdbApiKey, private: cfg.private === true, relayLink: relay ? (job) => relay.link(origin, job) : null, proxyLink: proxy ? (u, h) => proxy.link(origin, u, h) : null }) : [],
        ]);
        // Streams that play in Nuvio first (catalogue, then live providers), links that open elsewhere last.
        const plays = (s) => Boolean(s.url || s.ytId);
        const seen = new Set();
        const streams = [...catalogue.filter(plays), ...live, ...catalogue.filter((s) => !plays(s))].filter((s) => {
          const key = s.url || s.ytId || s.externalUrl;
          return seen.has(key) ? false : seen.add(key);
        });
        return send(res, 200, { streams }, 600);
      }
      return send(res, 404, { error: 'not found' });
    } catch (err) {
      console.error(`[error] ${redactUrl(req.url)}: ${err.stack || err.message}`);
      return send(res, 500, { error: 'internal error' });
    } finally {
      if (process.env.LOG_REQUESTS === '1') console.log(`${req.method} ${redactUrl(req.url)} ${Date.now() - started}ms`);
    }
  });

  const timer = setInterval(reload, RELOAD_MS);
  timer.unref();
  server.on('close', () => clearInterval(timer));
  server.reload = reload;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 8100;
  const host = process.env.HOST || '127.0.0.1';
  // A Plex link made with scripts/plex-link.js on this machine (token file, mode 600) when PLEX_TOKEN is not set.
  if (!process.env.PLEX_TOKEN) {
    try {
      const f = require('path').join(process.env.STATE_DIR || require('path').join(require('os').homedir(), '.select-naija'), 'plex.json');
      const st = JSON.parse(require('fs').readFileSync(f, 'utf8'));
      if (st.token) { process.env.PLEX_TOKEN = st.token; process.env.PLEX_CLIENT_ID = process.env.PLEX_CLIENT_ID || st.clientId; console.log('Plex: using the account linked on this machine'); }
    } catch { /* not linked here */ }
  }
  createServer().listen(port, host, () => console.log(`Select Naija ${pkg.version} on http://${host}:${port}`));
}

module.exports = { createServer, parseExtra, buildManifest, redactUrl };
