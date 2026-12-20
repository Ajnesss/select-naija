'use strict';

// Central provider settings. Each live provider in src/providers/<key>.js has an entry here.
//   enabled     — off providers are never loaded (override: SELECT_NAIJA_PROVIDERS_DISABLE=key1,key2 / _ENABLE=...)
//   baseUrls    — first is used; others are fallbacks tried in order when the first fails (domains change)
//   timeoutMs   — per HTTP request; the whole provider run is also capped by engine.providerTimeoutMs
//   rateLimit   — max requests per second to this provider (shared by all requests in the process)
//   headers     — sent with every request to the provider
//   auth        — names of environment variables holding credentials for providers that need a (legitimate) login
//   cacheHours  — how long a successful result for one title is reused
//   relay       — the provider's links expire: private installs get relay links instead (src/engine/relay.js)
module.exports = {
  engine: {
    providerTimeoutMs: 8000,
    totalTimeoutMs: 9000,
    failureThreshold: 3, // consecutive failures before a provider is paused
    pauseMinutes: 10,
    negativeCacheMinutes: 30, // remember "nothing found" this long
  },
  providers: {
    archive: {
      name: 'Internet Archive',
      enabled: true,
      baseUrls: ['https://archive.org'],
      timeoutMs: 7000,
      rateLimit: 4,
      headers: {},
      cacheHours: 24,
    },
    commons: {
      name: 'Wikimedia Commons',
      enabled: true,
      baseUrls: ['https://commons.wikimedia.org'],
      timeoutMs: 7000,
      rateLimit: 4,
      // Wikimedia asks API clients to identify themselves.
      headers: { 'User-Agent': 'SelectNaija/0.9 (https://github.com/Ajnesss/select-naija; Nuvio addon)' },
      cacheHours: 24,
    },
    faithstream: {
      name: 'FaithStream',
      enabled: true, // also needs FAITHSTREAM_EMAIL/PASSWORD and a private install (see src/providers/faithstream.js)
      baseUrls: ['https://gateway.thefaithstream.com'],
      timeoutMs: 7000,
      rateLimit: 4,
      headers: {},
      auth: { email: 'FAITHSTREAM_EMAIL', password: 'FAITHSTREAM_PASSWORD' },
      cacheHours: 0.75, // playback URLs expire after an hour (cache also stops 20 min before a link's expiry)
      validate: true, // check each stream (playlist → variant → segments) before handing it to Nuvio
      relay: true, // links expire after an hour: Nuvio gets relay links that fetch a fresh one on every start/resume
    },
    plex: {
      name: 'Plex (free)',
      // Authorised by Plex (research/AUTHORISATIONS.md). Runs only with PLEX_TOKEN and PLEX_AUTHORISED set; private installs.
      enabled: true,
      baseUrls: ['https://vod.provider.plex.tv'],
      timeoutMs: 7000,
      rateLimit: 2,
      headers: {},
      auth: { token: 'PLEX_TOKEN', permission: 'PLEX_AUTHORISED' },
      cacheHours: 6,
      validate: true, // playlist → variant → segments checked, and the running time measured for name matches
    },
    tubi: {
      name: 'Tubi UK',
      // Authorised by Tubi (research/AUTHORISATIONS.md). Runs only with TUBI_AUTHORISED set; private installs.
      enabled: true,
      baseUrls: ['https://tubitv.com'],
      timeoutMs: 9000,
      rateLimit: 2,
      headers: {},
      auth: { permission: 'TUBI_AUTHORISED' },
      cacheHours: 6,
      relay: true, // stream tokens last ~7 days; Continue Watching gets a renewed address
      validate: true,
    },
    dailymotion: {
      name: 'Dailymotion',
      // Owner-authorised channels only (DM_AUTHORISED; research/AUTHORISATIONS.md). Private installs.
      // OFF (20 Dec 2026): Dailymotion's stream director refuses player addresses requested by a server (403, from
      // the same connection where a browser plays them; not cookies, headers or IPv4/IPv6). Making the server look like
      // a browser would be getting round Dailymotion's delivery protection, so the authorised route is the owners'
      // Partner API keys (src/resolvers/dailymotion.js, already built). Kept for reference.
      enabled: false,
      baseUrls: ['https://www.dailymotion.com'],
      timeoutMs: 9000,
      rateLimit: 4,
      headers: {},
      auth: { permission: 'DM_AUTHORISED' },
      cacheHours: 1,
      relay: true, // player addresses are short-lived
      proxy: true, // and only play from the connection that asked: passed through this server (src/engine/hlsproxy.js)
      proxyHosts: ['.dailymotion.com', '.dmcdn.net', '.dailymotion.net'],
      // Sent upstream by the pass-through for addresses the relay renews (the provider sends the same with each stream)
      upstreamHeaders: 'dailymotion',
      validate: true,
    },
    template: {
      name: 'Template',
      enabled: false, // reference implementation only (src/providers/_template.js)
      baseUrls: ['https://commons.wikimedia.org'],
      timeoutMs: 7000,
      rateLimit: 2,
      headers: { 'User-Agent': 'SelectNaija/0.9 (https://github.com/Ajnesss/select-naija; Nuvio addon)' },
      cacheHours: 1,
    },
  },
};
