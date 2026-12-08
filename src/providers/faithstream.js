'use strict';

// FaithStream (thefaithstream.com, House of Faith, non-profit): free, ad-free, donation-funded faith films and
// series, many Nigerian (Mount Zion and others). Viewing needs a free account; this provider signs in with
// Select Naija's own account (FAITHSTREAM_EMAIL / FAITHSTREAM_PASSWORD) exactly as the website does, asks the
// site for a playback URL like its own player, and hands that to Nuvio. Plain HLS (H.264/AAC), no DRM, no ads.
// The site's terms allow personal, non-commercial use, so this provider only serves private installs
// (install URLs carrying SELECT_NAIJA_PRIVATE_KEY); public installs never see it.

const { scoreMatch, cleanTitle, detectPart } = require('../engine/matcher');
const { parsePlaylist } = require('../engine/validate');

const API = 'https://gateway.thefaithstream.com';
// Mount Zion Faith Ministries' own YouTube channels (data/channels.json, approved; owner recorded there).
const PRODUCER_CHANNELS = new Set(['Damilola Mike-Bamiloye', 'MOUNTZIONFILMS', 'Kingdom Mount Zion Movies']);
const SITE = 'https://www.thefaithstream.com';
const CATALOGUE_TTL = 6 * 3600 * 1000;
const SESSION_TTL = 50 * 60 * 1000;

let session = null; // { token, at }
let catalogue = null; // { at, items: [{ id, title, type, year, minutes, language, seriesTitle, season, episode }] }

function findToken(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 5) return null;
  for (const key of ['accessToken', 'access_token', 'token', 'jwt']) if (typeof obj[key] === 'string' && obj[key].length > 20) return obj[key];
  for (const v of Object.values(obj)) { const t = findToken(v, depth + 1); if (t) return t; }
  return null;
}

async function signIn(ctx, force = false) {
  if (!force && session && Date.now() - session.at < SESSION_TTL) return session.token;
  const email = ctx.env.FAITHSTREAM_EMAIL;
  const password = ctx.env.FAITHSTREAM_PASSWORD;
  if (!email || !password) throw new Error('FAITHSTREAM_EMAIL / FAITHSTREAM_PASSWORD not set');
  const res = await ctx.client.request(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: SITE, Referer: `${SITE}/` },
    body: JSON.stringify({ email, password, userIpAddress: '', country: 'United Kingdom', countryCode: 'GB', city: '' }),
  });
  const j = await res.json();
  let token = findToken(j);
  // The site's player uses the viewing profile's token; fall back to the account token.
  try {
    const p = await ctx.client.getJson(`${API}/users/streaming-profiles/with-tokens`, { headers: { Authorization: `Bearer ${token}`, Origin: SITE, Referer: `${SITE}/` } });
    const profiles = Array.isArray(p.data) ? p.data : [];
    const primary = profiles.find((x) => x.isPrimary) || profiles[0];
    if (primary?.accessToken) token = primary.accessToken;
  } catch { /* account token still works for catalogue calls */ }
  if (!token) throw new Error('signed in but no access token in the response');
  session = { token, at: Date.now() };
  ctx.log('signed in to FaithStream');
  return token;
}

async function api(ctx, path) {
  const call = async (token) => ctx.client.getJson(`${API}${path}`, { headers: { Authorization: `Bearer ${token}`, Origin: SITE, Referer: `${SITE}/` } });
  try { return await call(await signIn(ctx)); } catch (err) {
    if (err.status === 401 || err.status === 403) return call(await signIn(ctx, true));
    throw err;
  }
}

const yearOf = (v) => Number(String(v.releaseYear || v.productionYear || v.year || '').slice(0, 4)) || null;

function toItems(list) {
  return list.map((v) => {
    const p = detectPart(v.title || '');
    return {
      id: v.id,
      title: v.title,
      type: v.type || v.contentType?.slug || null,
      typeName: v.contentType?.slug || v.contentType?.name || null,
      year: yearOf(v),
      minutes: v.durationSeconds ? Math.round(v.durationSeconds / 60) : null,
      language: v.language || null,
      seriesTitle: v.series?.title || v.seriesTitle || null,
      season: v.seasonNumber ?? v.season?.seasonNumber ?? p.season ?? null,
      episode: v.episodeNumber ?? p.episode ?? null,
      regions: v.availableRegions || null,
      description: v.description || '',
      poster: (v.thumbnailUrls || [])[0] || null,
      seriesId: v.seriesId || null,
      publisher: v.metadata?.publisherLabel || null,
      uploader: v.uploaderId || null,
      // Credited cast (names only) and keywords: used to recognise Nigerian productions with thin descriptions.
      cast: (Array.isArray(v.casts) ? v.casts : []).map((c) => (typeof c === 'string' ? c : c?.name || c?.fullName || c?.cast?.name || '')).filter(Boolean),
      keywords: Array.isArray(v.keywords) ? v.keywords.map(String) : [],
    };
  }).filter((x) => x.id && x.title);
}

const listOf = (j) => (Array.isArray(j.data) ? j.data : j.data?.items || j.data?.videos || j.data?.data || []);

async function loadCatalogue(ctx) {
  if (catalogue && Date.now() - catalogue.at < CATALOGUE_TTL) return catalogue.items;
  // Series names (episodes refer to their series by id).
  const seriesNames = new Map();
  try {
    for (let page = 1; page <= 10; page += 1) {
      const list = listOf(await api(ctx, `/content/series?limit=100&page=${page}`));
      for (const x of list) seriesNames.set(x.id, x.title);
      if (list.length < 100) break;
    }
  } catch (err) { ctx.log(`series list: ${err.message}`); }
  const items = [];
  for (let page = 1; page <= 20; page += 1) {
    let list;
    try { list = listOf(await api(ctx, `/content?limit=100&page=${page}`)); } catch (err) { ctx.log(`content page ${page}: ${err.message}`); break; }
    items.push(...toItems(list.map((v) => ({ ...v, seriesTitle: v.seriesTitle || v.series?.title || seriesNames.get(v.seriesId) || null }))));
    if (list.length < 100) break;
  }
  const unique = [...new Map(items.map((x) => [x.id, x])).values()];
  catalogue = { at: Date.now(), items: unique };
  ctx.log(`catalogue: ${unique.length} videos, ${seriesNames.size} series`);
  return unique;
}

module.exports = {
  key: 'faithstream',
  types: ['movie', 'series'],
  private: true,

  async resolve(request, ctx) {
    const items = await loadCatalogue(ctx);
    const want = { name: request.name, aliases: request.aliases, year: request.year };
    let hits;
    if (request.type === 'movie' && request.fsIds?.length) {
      // Catalogue title built from FaithStream itself: use its FaithStream ids directly.
      hits = request.fsIds.map((id) => items.find((x) => x.id === id) || { id, title: request.name }).map((x) => ({ x, score: 1 }));
    } else if (request.type === 'series' && request.fsEpisodes?.length) {
      const ep = request.fsEpisodes.find((e) => e.season === request.season && e.episode === request.episode);
      hits = ep ? [{ x: items.find((x) => x.id === ep.fsId) || { id: ep.fsId, title: ep.title || request.name }, score: 1 }] : [];
    } else if (request.type === 'series') {
      hits = items.filter((x) => x.seriesTitle && scoreMatch({ title: x.seriesTitle, year: null }, want) > 0 && x.episode === request.episode && (x.season == null || request.season == null || x.season === request.season))
        .map((x) => ({ x, score: 1 }));
    } else {
      const isFilm = (x) => !x.seriesTitle && (/movie|film/i.test(`${x.type} ${x.typeName}`) || (x.minutes || 0) >= 40);
      hits = items.filter((x) => isFilm(x) && (!Array.isArray(x.regions) || !x.regions.length || x.regions.includes('GB')))
        .map((x) => ({ x, score: scoreMatch({ title: x.title, year: x.year }, want) }))
        .filter((h) => h.score > 0)
        .sort((a, b) => b.score - a.score);
    }
    hits = hits.slice(0, 4);
    for (const h of hits) ctx.match({ title: h.x.title, year: h.x.year, score: Number(h.score.toFixed(2)), ref: `${SITE}/watch/${h.x.id}` });
    // Films split into parts on FaithStream ("Stranded 2" is a sequel, "… Part 2" a part) stay grouped.
    const parts = request.fsParts ? hits : hits.filter((h) => detectPart(h.x.title).part);
    const results = [];
    for (const { x } of hits) {
      let p;
      try { p = await api(ctx, `/content/playback/url/${x.id}?region=GB`); } catch (err) { ctx.log(`${x.title}: ${err.message}`); continue; }
      const url = p.data?.url || p.data?.cloudFrontUrl;
      if (!url) { ctx.log(`${x.title}: no playback URL`); continue; }
      ctx.log(`${x.title}: playback URL issued, expires ${p.data.expiresAt || '?'}`);
      const part = request.fsParts ? hits.findIndex((h) => h.x.id === x.id) + 1 : detectPart(x.title).part;
      // FaithStream's playlists stop answering when the one-hour token expires, but its video segments keep
      // playing (tested 29 Nov 2026). An adaptive (master) stream would need a fresh playlist whenever the player
      // changes quality, which fails after the first hour of a long film. So Nuvio gets fixed-quality streams:
      // the best variant up to 1080p, plus a light ~480p one for slow connections. The master stays a fallback.
      let variants = [];
      try {
        const res = await ctx.client.request(url, { headers: { Referer: `${SITE}/`, Origin: SITE }, timeoutMs: 2500, retries: 0 });
        variants = parsePlaylist(await res.text(), res.finalUrl || url).variants.filter((v) => v.height);
      } catch (err) { ctx.log(`${x.title}: could not read quality list (${err.message}); using the adaptive stream`); }
      const best = variants.filter((v) => v.height <= 1080).sort((a, b) => b.height - a.height || b.bandwidth - a.bandwidth)[0];
      const light = variants.filter((v) => v.height <= 540 && v.height >= 360).sort((a, b) => b.height - a.height)[0];
      const choices = best ? [best, ...(light && light.height < best.height ? [light] : [])].map((v) => ({ url: v.url, quality: v.height, note: v === best ? 'fixed quality' : 'lighter, for slow connections' })) : [{ url, quality: null, note: 'adaptive quality' }];
      for (const ch of choices) {
        results.push({
          title: request.name,
          url: ch.url,
          quality: ch.quality,
          part: parts.length > 1 ? part : null,
          partCount: parts.length > 1 ? parts.length : null,
          season: request.season,
          episode: request.episode,
          headers: { Referer: `${SITE}/`, Origin: SITE },
          expiresAt: p.data.expiresAt || null,
          groupKey: `${parts.length > 1 ? 'parts' : x.id}|${ch.quality || 'auto'}`,
          relayKey: `${x.id}|${ch.quality || 'auto'}`, // which stream a relay link stands for (src/engine/relay.js)
          // 'id': the catalogue title was built from (or merged with) these FaithStream videos; 'name': title search.
          identity: request.fsIds?.length || request.fsEpisodes?.length ? 'id' : 'name',
          // FaithStream carries Mount Zion's films under licence: a catalogue title from Mount Zion's own channels is
          // the same producer, which allows a wider running-time tolerance for a title-search match.
          sameProducer: PRODUCER_CHANNELS.has(request.channelName || ''),
          note: [request.fsIds?.length > 1 && !request.fsParts ? `upload ${request.fsIds.indexOf(x.id) + 1} of ${request.fsIds.length}` : '', ch.note, 'free, no adverts (donation-funded)'].filter(Boolean).join(' · '),
        });
      }
    }
    return results;
  },

  async coverage(ctx) {
    const items = await loadCatalogue(ctx);
    const films = items.filter((x) => !x.seriesTitle && (x.minutes || 0) >= 40);
    const series = [...new Set(items.filter((x) => x.seriesTitle).map((x) => x.seriesTitle))];
    const typeCounts = {};
    for (const x of items) typeCounts[`${x.type}/${x.typeName}`] = (typeCounts[`${x.type}/${x.typeName}`] || 0) + 1;
    return { typeCounts, titles: films.length + series.length, episodes: items.filter((x) => x.seriesTitle).length, sample: [...films.map((x) => `${x.title}${x.minutes ? ` (${x.minutes} min)` : ''}`), ...series.map((s) => `series: ${s}`)].slice(0, 80) };
  },

  loadCatalogue,
  /** Signs in and loads the catalogue ahead of time, so the first play request is fast. */
  async warm(ctx) { await loadCatalogue(ctx); },
  /** True when FaithStream issues a playback URL for this video (used by the nightly catalogue check). */
  async playable(ctx, id) {
    try { const p = await api(ctx, `/content/playback/url/${id}?region=GB`); return Boolean(p.data?.url || p.data?.cloudFrontUrl); } catch { return false; }
  },
  /**
   * Running time of a video in minutes, read from its HLS playlist (FaithStream's catalogue often has no
   * duration). Used by the nightly catalogue run so a FaithStream title can be matched to the same film from
   * another provider by running time. null when it cannot be read.
   */
  async minutes(ctx, id) {
    try {
      const p = await api(ctx, `/content/playback/url/${id}?region=GB`);
      const url = p.data?.url || p.data?.cloudFrontUrl;
      if (!url) return null;
      const headers = { Referer: `${SITE}/`, Origin: SITE };
      const master = await ctx.client.request(url, { headers });
      const list = parsePlaylist(await master.text(), master.finalUrl || url);
      let media = list;
      if (list.variants.length) {
        const v = [...list.variants].sort((a, b) => (a.bandwidth || 0) - (b.bandwidth || 0))[0];
        const res = await ctx.client.request(v.url, { headers });
        media = parsePlaylist(await res.text(), res.finalUrl || v.url);
      }
      return media.duration ? Math.round(media.duration / 60) : null;
    } catch { return null; }
  },
  _token: () => session?.token,
  _reset() { session = null; catalogue = null; },
};
