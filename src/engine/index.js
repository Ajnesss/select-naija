'use strict';

// Live provider engine: loads src/providers/*.js, runs the enabled ones in parallel for one request,
// each capped by a timeout, merges their streams, and keeps per-provider health (pauses a provider after
// repeated failures). Results are cached per provider and title.
//
// Provider module contract (see src/providers/_template.js):
//   module.exports = {
//     key: 'archive',                 // matches config/providers.js
//     types: ['movie', 'series'],     // request types it can answer
//     async resolve(request, ctx) {   // → array of results for streamBuilder.build()
//       ctx.client  shared HTTP client for this provider (headers, cookies, rate limit, timeouts)
//       ctx.match(candidate)          record a search hit ({ title, year, score, ref }) for test output
//       ctx.log(step)                 record a step (shown by test.js)
//       ctx.config  provider settings; ctx.env  environment (credentials named in config.auth)
//     },
//     async coverage(ctx) { … }       // optional: { titles, episodes, sample } for reports
//   };

const fs = require('fs');
const path = require('path');
const defaults = require('../../config/providers');
const { createClient } = require('./http');
const { build, finalize } = require('./streamBuilder');
const { resolveRequest } = require('./matcher');
const { validateStream, expiryOf } = require('./validate');

const PROVIDERS_DIR = path.join(__dirname, '..', 'providers');

function settingsFor(config, env) {
  const disabled = new Set(String(env.SELECT_NAIJA_PROVIDERS_DISABLE || '').split(',').map((s) => s.trim()).filter(Boolean));
  const enabled = new Set(String(env.SELECT_NAIJA_PROVIDERS_ENABLE || '').split(',').map((s) => s.trim()).filter(Boolean));
  const out = {};
  for (const [key, p] of Object.entries(config.providers)) out[key] = { ...p, enabled: !disabled.has(key) && (p.enabled || enabled.has(key)) };
  return out;
}

function loadModules(dir) {
  const mods = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) {
    const mod = require(path.join(dir, file));
    if (mod && mod.key && typeof mod.resolve === 'function') mods.push(mod);
  }
  return mods;
}

/**
 * Why a stream found by title search is not this title, or null when its running time confirms it.
 * Streams tied to the title by provider id (identity 'id': the catalogue title was built from, or merged with, those
 * provider videos after the same checks at catalogue time) are exempt. A title-search stream needs running-time
 * evidence, like a catalogue merge (src/data.js sameWork):
 *   - within 5% or 4 minutes (whichever is larger) of the title's running time, or
 *   - within 15% or 10 minutes when the provider confirms the same producer (sameProducer);
 *   - no running time on either side, or a part of a film, cannot be confirmed: left out (no title-only matches).
 */
function runtimeMismatch(r, request) {
  if (r.identity !== 'name') return null;
  const want = request.minutes;
  const got = r.validation?.durationMinutes;
  if (r.part || r.partCount) return 'a part of a film found by title search: cannot be confirmed by running time';
  if (!want || !got) return `no running time to confirm a title-search match (title ${want || '?'} min, stream ${got || '?'} min)`;
  const diff = Math.abs(got - want);
  const allowed = r.sameProducer ? Math.max(10, 0.15 * want) : Math.max(4, 0.05 * want);
  return diff > allowed ? `runs ${Math.round(got)} min, the title ${want} min (allowed ±${Math.round(allowed)}${r.sameProducer ? ', same producer' : ''})` : null;
}

function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms); }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * createEngine({ config, env, fetchImpl, providers, only, includeDisabled, now })
 *   providers: array of modules (tests); default: every module in src/providers
 *   only: array of keys to run (CLI)
 */
function createEngine({ config = defaults, env = process.env, fetchImpl = fetch, providers, only, includeDisabled = false, now = () => Date.now() } = {}) {
  const settings = settingsFor(config, env);
  const mods = (providers || loadModules(PROVIDERS_DIR)).filter((m) => {
    if (only?.length) return only.includes(m.key);
    return includeDisabled || settings[m.key]?.enabled;
  });
  const clients = new Map();
  const cache = new Map();
  const health = new Map(); // key -> { ok, failures, consecutive, pausedUntil, lastError, lastOkAt, lastMs }
  const engineCfg = config.engine;

  const clientFor = (m) => {
    if (!clients.has(m.key)) {
      const s = settings[m.key] || {};
      clients.set(m.key, createClient({ baseUrls: s.baseUrls || [], headers: s.headers || {}, timeoutMs: s.timeoutMs || 8000, rateLimit: s.rateLimit || 0, fetchImpl }));
    }
    return clients.get(m.key);
  };
  const h = (key) => { if (!health.has(key)) health.set(key, { ok: 0, failures: 0, consecutive: 0, pausedUntil: 0, lastError: null, lastOkAt: null, lastMs: null }); return health.get(key); };

  async function runOne(m, request, { verify = false, useCache = true, quick = false, cacheOnly = false } = {}) {
    const s = settings[m.key] || {};
    const report = { provider: m.key, name: s.name || m.key, status: 'ok', ms: 0, matches: [], steps: [], results: [], error: null };
    const st = h(m.key);
    if (!m.types.includes(request.type)) { report.status = 'skipped'; report.error = `does not serve ${request.type}`; return report; }
    if (m.private && !request.private) { report.status = 'skipped'; report.error = 'private installs only'; return report; }
    const missing = Object.values(s.auth || {}).filter((name) => !env[name]);
    if (missing.length) { report.status = 'skipped'; report.error = `needs ${missing.join(', ')}`; return report; }
    if (st.pausedUntil > now()) { report.status = 'paused'; report.error = `paused after ${st.consecutive} failures: ${st.lastError}`; return report; }
    const cacheKey = `${m.key}|${request.type}|${request.imdb || request.id || request.name}|${request.year || ''}|${request.season ?? ''}|${request.episode ?? ''}`;
    const hit = useCache && cache.get(cacheKey);
    if (hit && hit.until > now()) return { ...hit.report, cached: true };
    if (cacheOnly) { report.status = 'miss'; return report; }
    const started = now();
    const ctx = {
      client: clientFor(m),
      config: s,
      env,
      log: (step) => report.steps.push(String(step)),
      match: (c) => report.matches.push(c),
    };
    try {
      const results = await withTimeout(Promise.resolve(m.resolve(request, ctx)), verify ? Math.max(engineCfg.providerTimeoutMs, 30000) : engineCfg.providerTimeoutMs, m.key); // CLI checks start cold (sign-in, full catalogue)
      report.results = (results || []).filter((r) => r && r.url).map((r) => ({ ...r, provider: m.key, providerName: r.providerName || s.name || m.key }));
      for (const r of report.results) r.expiresAt = r.expiresAt || expiryOf(r.url);
      // Deep check (manifest → variant → segments, or container bytes) for the CLI and for providers whose links
      // can break individually (config `validate: true`). Links that fail are dropped, so the next upload or
      // source moves up instead of Nuvio being handed a dead stream.
      if (verify || (s.validate && !quick)) {
        await Promise.all(report.results.map(async (r) => {
          r.validation = await withTimeout(validateStream(r.url, { headers: r.headers, fetchImpl, now: now() }), verify ? 20000 : 5000, 'validation').catch((err) => ({ ok: false, reason: err.message, checks: [] }));
          r.verified = { ok: r.validation.ok, status: r.validation.ok ? 'stream checked' : r.validation.reason, type: r.validation.kind, length: null };
        }));
        const before = report.results.length;
        if (!verify) report.results = report.results.filter((r) => r.validation.ok || /timed out/.test(r.validation.reason || ''));
        // Identity by running time (Select DE's identity.js): a stream found by title search whose measured length
        // is far from the title's own (more than 15% and 10 minutes apart) is another film with the same name.
        // Parts and streams tied to the title by provider id are exempt.
        report.results = report.results.filter((r) => {
          const off = runtimeMismatch(r, request);
          if (!off) return true;
          report.steps.push(`${verify ? 'would leave out' : 'left out'} ${r.title || ''} ${r.quality || ''}: ${off}`.trim());
          if (verify) { r.verified = { ...r.verified, ok: false, status: `different film? ${off}` }; return true; }
          return false;
        });
        report.dropped = before - report.results.length;
      }
      st.ok += 1; st.consecutive = 0; st.lastOkAt = new Date(now()).toISOString();
      report.status = report.results.length ? 'ok' : 'no-match';
    } catch (err) {
      report.status = 'error';
      report.error = err.message;
      st.failures += 1; st.consecutive += 1; st.lastError = err.message;
      if (st.consecutive >= engineCfg.failureThreshold) st.pausedUntil = now() + engineCfg.pauseMinutes * 60000;
    }
    report.ms = now() - started;
    st.lastMs = report.ms;
    // A quick lookup (relay) skips the stream check, so it is not cached for the stream list to reuse.
    if (report.status !== 'error' && !quick) {
      let ttl = report.status === 'ok' ? (s.cacheHours || 6) * 3600000 : engineCfg.negativeCacheMinutes * 60000;
      // Never reuse a link close to its expiry: keep a margin so a film started from the cache can begin playing.
      const expiries = report.results.map((r) => Date.parse(r.expiresAt || '')).filter(Number.isFinite);
      if (expiries.length) ttl = Math.min(ttl, Math.max(0, Math.min(...expiries) - now() - 20 * 60000));
      if (cache.size > 5000) cache.delete(cache.keys().next().value);
      cache.set(cacheKey, { until: now() + ttl, report });
    }
    return report;
  }

  /** Runs every active provider for one resolved request. → { streams, reports } */
  async function run(request, opts = {}) {
    const settled = await Promise.allSettled(mods.map((m) => runOne(m, request, opts)));
    const reports = settled.map((x, i) => (x.status === 'fulfilled' ? x.value : { provider: mods[i].key, status: 'error', error: String(x.reason), results: [], matches: [], steps: [], ms: 0 }));
    // Providers whose links expire (config `relay: true`) are handed to Nuvio as relay links (src/engine/relay.js)
    // when the caller can make them; copies, so the cached report keeps the provider's own addresses.
    const viaRelay = (res) => (opts.relayLink && settings[res.provider]?.relay && res.relayKey && request.requestId
      ? { ...res, url: opts.relayLink({ p: res.provider, t: request.type, i: request.requestId, k: res.relayKey }), relayed: true } : res);
    // Providers whose addresses only play from the connection that asked (config `proxy: true`) reach Nuvio through
    // this server's HLS pass-through (src/engine/hlsproxy.js), private installs only. A relayed stream is wrapped
    // when the relay answers instead (server.js), so its renewed address is passed through too.
    const viaProxy = (res) => (settings[res.provider]?.proxy && opts.proxyLink && !res.relayed
      ? { ...res, url: opts.proxyLink(res.url, res.headers), headers: undefined } : res);
    const streams = finalize(reports.flatMap((r) => r.results
      .filter((res) => !settings[res.provider]?.proxy || opts.proxyLink) // proxied sources cannot play without it
      .map((res) => build(viaProxy(viaRelay(res))))));
    return { streams, reports };
  }

  /**
   * For the relay: looks one stream up again (provider p, Nuvio request id i, stream k) and returns its current
   * address, or null. Uses the engine's cache (links kept only while 20+ minutes remain), then one fresh lookup.
   */
  const relayCache = new Map(); // relay-only: unchecked fresh links, kept like the main cache (20-minute margin)
  async function refresh(job, { data, tmdbApiKey } = {}) {
    const m = mods.find((x) => x.key === job.p);
    if (!m || !settings[m.key]?.relay) return null;
    // Nuvio's player gives up after 15 s without an answer (NuvioTV PlayerPlaybackNetworking: OkHttp read timeout),
    // so the relay answers within 10 s, with a link or with "not now".
    return withTimeout((async () => {
      const request = await resolveRequest(job.t, job.i, { data, fetchImpl, tmdbApiKey });
      if (!request) return null; // any request Nuvio made: our own IDs, or IMDb/TMDB IDs from another catalogue
      const req = { ...request, private: true };
      // 1) the cached list (checked streams whose link still has 20+ minutes left); 2) a quick fresh lookup without
      // the stream check: the stream was checked when Nuvio listed it, and the player is waiting.
      const cached = await runOne(m, req, { cacheOnly: true });
      const hit = cached.results.find((r) => r.relayKey === job.k);
      if (hit) return hit.url;
      if (cached.status === 'skipped' || cached.status === 'paused') return null;
      const k = `${job.p}|${job.i}|${job.k}`;
      const kept = relayCache.get(k);
      if (kept && kept.until > now()) return kept.url;
      const fresh = await runOne(m, req, { useCache: false, quick: true });
      for (const r of fresh.results) {
        const left = Date.parse(r.expiresAt || '') - now() - 20 * 60000;
        if (r.relayKey && left > 0) relayCache.set(`${job.p}|${job.i}|${r.relayKey}`, { url: r.url, until: now() + left });
      }
      if (relayCache.size > 2000) relayCache.delete(relayCache.keys().next().value);
      return fresh.results.find((r) => r.relayKey === job.k)?.url || null;
    })(), 10000, 'relay lookup').catch(() => null);
  }

  /** For the addon: Nuvio's (type, id) → stream objects. Never throws; capped by totalTimeoutMs. */
  async function streamsFor(type, id, { data, tmdbApiKey, private: isPrivate = false, relayLink = null, proxyLink = null } = {}) {
    if (!mods.length) return [];
    try {
      return await withTimeout((async () => {
        const request = await resolveRequest(type, id, { data, fetchImpl, tmdbApiKey });
        // Select Naija answers only for titles in its own (Nigerian) catalogue.
        if (!request || request.source !== 'catalogue') return [];
        return (await run({ ...request, private: isPrivate, requestId: id }, { relayLink: isPrivate ? relayLink : null, proxyLink: isPrivate ? proxyLink : null })).streams;
      })(), engineCfg.totalTimeoutMs, 'live providers');
    } catch (err) {
      console.error(`[providers] ${type}/${id}: ${err.message}`);
      return [];
    }
  }

  const configured = (m) => Object.values(settings[m.key]?.auth || {}).every((name) => Boolean(env[name]));
  const status = () => mods.map((m) => ({ provider: m.key, name: settings[m.key]?.name || m.key, types: m.types, configured: configured(m), privateOnly: Boolean(m.private), relay: Boolean(settings[m.key]?.relay), ...h(m.key), pausedUntil: h(m.key).pausedUntil ? new Date(h(m.key).pausedUntil).toISOString() : null }));

  async function coverage() {
    const out = [];
    for (const m of mods) {
      if (typeof m.coverage !== 'function') { out.push({ provider: m.key, error: 'no coverage() method' }); continue; }
      const missing = Object.values(settings[m.key]?.auth || {}).filter((name) => !env[name]);
      if (missing.length) { out.push({ provider: m.key, error: `needs ${missing.join(', ')}` }); continue; }
      try { out.push({ provider: m.key, ...(await m.coverage({ client: clientFor(m), config: settings[m.key] || {}, env, log: () => {}, match: () => {} })) }); }
      catch (err) { out.push({ provider: m.key, error: err.message }); }
    }
    return out;
  }

  /** Prepares providers that need a session or catalogue (sign-in, listing) so play requests are fast. */
  async function warm() {
    await Promise.all(mods.filter((m) => typeof m.warm === 'function').map(async (m) => {
      const missing = Object.values(settings[m.key]?.auth || {}).filter((name) => !env[name]);
      if (missing.length) return;
      try { await m.warm({ client: clientFor(m), config: settings[m.key] || {}, env, log: () => {}, match: () => {} }); } catch (err) { h(m.key).lastError = `warm-up: ${err.message}`; }
    }));
  }

  return { run, runOne, refresh, streamsFor, status, coverage, warm, providers: mods.map((m) => m.key), settings };
}

module.exports = { createEngine, loadModules, settingsFor, withTimeout, runtimeMismatch, PROVIDERS_DIR };
