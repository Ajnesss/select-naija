'use strict';

// Plex free films and series (Plex's ad-supported "free movies & TV"), ported from Select DE's plex-provider.js.
//
// OFF until Plex agrees. Plex's terms of service bar using the Plex service to build something that "performs
// substantially the same functionality" and make its content "non-transferable", so this provider only runs when
// all of these hold:
//   - config/providers.js `plex.enabled` (or SELECT_NAIJA_PROVIDERS_ENABLE=plex)
//   - PLEX_TOKEN: the token of the owner's own Plex account, linked with Plex's "link a device" PIN flow
//     (scripts/plex-link.js; the owner signs in on plex.tv himself, Select Naija never sees a password)
//   - PLEX_AUTHORISED: the reference of Plex's written permission (e.g. "plex-email-2027-01-05"). Without it the
//     engine skips the provider ("needs PLEX_AUTHORISED").
// It serves private installs only, like FaithStream.
//
// Rules carried over from Select DE (checked there against Plex's catalogue on 9 Nov 2026):
//   - only Plex's free (AVOD) titles: playableKey provider://tv.plex.provider.vod
//   - only files Plex itself marks drm:false, delivered as HLS. Files with copy protection are never used
//     (Nuvio cannot play DRM, and getting round it is not allowed).
//   - identity: a title counts by id when Plex's own record carries the catalogue title's IMDb id; otherwise it is a
//     name match, which the engine only keeps when the measured running time confirms it (engine runtimeMismatch).
// Differences from Select DE: no German-audio rule (the audio language is reported instead), and no video relay:
// the player fetches Plex's playlist directly from the viewer's own connection in the UK, with the token sent as a
// request header to Plex only, so nothing here changes where the video is watched from.

const { scoreMatch, cleanTitle } = require('../engine/matcher');

const VOD = 'https://vod.provider.plex.tv';
const DISCOVER = 'https://discover.provider.plex.tv';
const PRODUCT = 'Select Naija';

function plexHeaders(env, extra = {}) {
  return {
    Accept: 'application/json',
    'X-Plex-Product': PRODUCT,
    'X-Plex-Version': '1.0',
    'X-Plex-Client-Identifier': env.PLEX_CLIENT_ID || 'select-naija',
    'X-Plex-Platform': 'Web',
    'X-Plex-Device': 'Server',
    'X-Plex-Language': 'en',
    ...(env.PLEX_TOKEN ? { 'X-Plex-Token': env.PLEX_TOKEN } : {}),
    ...extra,
  };
}

const LANG = { en: 'English', eng: 'English', yo: 'Yoruba', yor: 'Yoruba', ig: 'Igbo', ibo: 'Igbo', ha: 'Hausa', hau: 'Hausa', pcm: 'Pidgin' };

/** The first playable file of a Plex metadata item: HLS without copy protection. Null otherwise. */
function playable(meta) {
  for (const m of meta?.Media || []) {
    if (m.protocol !== 'hls' || m.drm !== false) continue;
    const part = (m.Part || [])[0];
    if (!part || !part.key) continue;
    const audio = (part.Stream || []).filter((s) => s.streamType === 2).map((s) => LANG[String(s.languageCode || '').toLowerCase()] || s.language || s.languageCode).filter(Boolean);
    return { url: VOD + part.key, height: Number(m.height) || 0, audio: [...new Set(audio)], minutes: m.duration ? Math.round(m.duration / 60000) : (meta.duration ? Math.round(meta.duration / 60000) : null) };
  }
  return null;
}

const sameImdb = (meta, imdb) => Boolean(imdb) && (meta?.Guid || []).some((g) => g.id === `imdb://${imdb}`);

module.exports = {
  key: 'plex',
  types: ['movie', 'series'],
  private: true,
  playable,
  sameImdb,

  async resolve(request, ctx) {
    const { client, env } = ctx;
    if (!env.PLEX_TOKEN || !env.PLEX_AUTHORISED) { ctx.log('not authorised: PLEX_TOKEN and PLEX_AUTHORISED are both required'); return []; }
    const headers = plexHeaders(env);
    const get = async (url) => {
      try { return (await client.getJson(url, { headers }))?.MediaContainer || {}; } catch (err) { if (err.status === 404) return null; throw err; }
    };
    const series = request.type === 'series';
    const want = { name: request.name, aliases: request.aliases, year: request.year };

    // 1. Plex's free titles for the name (discover search, AVOD only).
    const found = new Map();
    for (const q of [request.name, ...(request.aliases || [])].filter(Boolean).slice(0, 3)) {
      const url = `${DISCOVER}/library/search?query=${encodeURIComponent(cleanTitle(q))}&limit=20&searchTypes=${series ? 'tv' : 'movies'}&searchProviders=discover,plexAVOD&includeMetadata=1`;
      const d = await get(url);
      ctx.log(`search "${q}"`);
      for (const g of d?.SearchResults || []) for (const x of g.SearchResult || []) {
        const m = x.Metadata || {};
        if (!String(m.playableKey || '').startsWith('provider://tv.plex.provider.vod')) continue;
        if (m.type !== (series ? 'show' : 'movie')) continue;
        const score = scoreMatch({ title: m.title, year: m.year || null }, want);
        if (score > 0) found.set(m.ratingKey, { ...m, score });
      }
      if (found.size) break;
    }
    const hits = [...found.values()].sort((a, b) => b.score - a.score).slice(0, 3);
    hits.forEach((h) => ctx.match({ title: h.title, year: h.year || null, score: Number(h.score.toFixed(2)), ref: `plex:${h.ratingKey}` }));

    // 2. Each hit's record: identity, then the episode for series, then a playable file.
    const results = [];
    for (const hit of hits) {
      const item = ((await get(`${VOD}/library/metadata/${hit.ratingKey}`)) || {}).Metadata?.[0];
      if (!item) continue;
      const byId = sameImdb(item, request.imdb);
      if (request.imdb && (item.Guid || []).some((g) => /^imdb:\/\//.test(g.id)) && !byId) { ctx.log(`${item.title}: Plex record is another IMDb title`); continue; }
      let target = item;
      if (series) {
        const seasons = ((await get(`${VOD}/library/metadata/${hit.ratingKey}/children`)) || {}).Metadata || [];
        const s = seasons.find((x) => Number(x.index) === Number(request.season));
        if (!s) { ctx.log(`${item.title}: no season ${request.season} on Plex`); continue; }
        const eps = ((await get(`${VOD}/library/metadata/${s.ratingKey}/children`)) || {}).Metadata || [];
        target = eps.find((x) => Number(x.index) === Number(request.episode));
        if (!target) { ctx.log(`${item.title}: no episode ${request.episode} on Plex`); continue; }
        if (!target.Media) target = ((await get(`${VOD}/library/metadata/${target.ratingKey}`)) || {}).Metadata?.[0] || target;
      }
      const p = playable(target);
      if (!p) { ctx.log(`${item.title}: no copy-protection-free HLS file (left out)`); continue; }
      results.push({
        title: request.name,
        url: p.url,
        quality: p.height || null,
        season: request.season,
        episode: request.episode,
        headers: { 'X-Plex-Token': env.PLEX_TOKEN, 'X-Plex-Client-Identifier': env.PLEX_CLIENT_ID || 'select-naija', 'X-Plex-Product': PRODUCT },
        groupKey: `plex:${target.ratingKey}`,
        relayKey: `plex:${target.ratingKey}`,
        identity: byId ? 'id' : 'name',
        note: ['Plex free', p.audio.length ? `audio: ${p.audio.join(', ')}` : ''].filter(Boolean).join(' · '),
      });
    }
    return results;
  },
};
