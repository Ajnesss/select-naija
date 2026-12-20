'use strict';

const fs = require('fs');
const path = require('path');
const { loadGuard } = require('./title-guard');
const { FRESH_DAYS, DAY } = require('./states');
const { normalize, groupKey } = require('./text');

const normalizeName = (n) => normalize(String(n || '')).replace(/^the /, '');

const LANGUAGES = {
  en: 'English',
  yo: 'Yoruba',
  ig: 'Igbo',
  ha: 'Hausa',
  pcm: 'Pidgin',
  bin: 'Edo',
};

// IMDb ids are issued in order, so an id far below what titles of that year received belongs to another, older film
// (Tubi lists the 2016 Nigerian "Made in Heaven" with the 1952 film's id). Such ids never route Xperience requests.
function plausibleImdb(imdb, year) {
  const n = Number(String(imdb || '').match(/^tt(\d+)$/)?.[1]);
  if (!n) return false;
  if (!year) return true;
  const min = year >= 2019 ? 8e6 : year >= 2016 ? 4e6 : year >= 2013 ? 2.3e6 : year >= 2010 ? 1.2e6 : year >= 2005 ? 4e5 : 0;
  return n >= min * 0.6;
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Cannot read ${file}: ${err.message}`);
  }
}

/**
 * Loads every data file and builds the lookups the server needs.
 * Throws on a malformed catalogue so a bad deploy fails loudly instead of serving nothing.
 */
// Free only: Fortune's mum has no paid services, so links that need a subscription or rental are left out
// and titles available only that way disappear from the rows. Set SELECT_NAIJA_FREE_ONLY=0 to show them.
const FREE_ACCESS = new Set(['free', 'ads']);
const { credentialsFor } = require('./resolvers/dailymotion');

// Links that open a provider's own app (YouTube, Tubi, Plex, Prime Video free with ads…) are shown: that is how
// those providers allow their films to be watched from another app. Whether a viewer sees them is a setting in
// their install link (config.js). SELECT_NAIJA_IN_APP_ONLY=1 drops them on the server altogether.

/** Total minutes of a channel title (all parts), or null for titles without parts. */
/** Same series? ≥ 2 shared season/episode numbers, ≥ 60% of them with running times within `tolerance` minutes. */
function sameEpisodes(a = [], b = [], tolerance = 3) {
  const len = new Map((a || []).filter((e) => e.minutes).map((e) => [`${e.season}:${e.episode}`, e.minutes]));
  const shared = (b || []).filter((e) => e.minutes && len.has(`${e.season}:${e.episode}`));
  const matching = shared.filter((e) => Math.abs(len.get(`${e.season}:${e.episode}`) - e.minutes) <= tolerance);
  return shared.length >= 2 && matching.length >= 0.6 * shared.length;
}

function totalMinutes(t) {
  const parts = t.parts || [];
  return parts.length ? parts.reduce((n, p) => n + (p.minutes || 0), 0) : null;
}

/**
 * Are two same-named titles the same film or show? Video-channel uploads carry no reliable release year (the
 * upload year), and Nollywood reuses names a lot, so for them the running time decides: within 5% (or 4 minutes),
 * or within 15% when they also share a credited actor. Series need matching episode lengths. Catalogue/TMDB titles
 * keep the release-year rule.
 */
/** Two synopses telling the same story: at least 8 distinctive words each, and ≥ 40% of the shorter one shared. */
function sameStory(a, b) {
  const words = (s) => new Set((String(s || '').toLowerCase().match(/[a-zà-ỹ']{5,}/g) || []).filter((w) => !STORY_STOP.has(w)));
  const A = words(a); const B = words(b);
  if (A.size < 8 || B.size < 8) return false;
  let n = 0; for (const w of A) if (B.has(w)) n += 1;
  return n / Math.min(A.size, B.size) >= 0.4;
}
const STORY_STOP = new Set(['please', 'watch', 'movie', 'movies', 'share', 'subscribe', 'channel', 'comment', 'comments', 'thoughts', 'opinions', 'nollywood', 'nigerian', 'latest', 'starring', 'youtube', 'video', 'videos', 'notification', 'click', 'enjoy', 'about', 'their', 'there', 'which', 'would', 'where', 'after', 'before', 'while', 'other']);

/** Why two same-name entries count as one work (null: they do not). Logged for every merge (data.mergeLog). */
function mergeReason(a, b) {
  // Running time: from the uploaded parts, or the catalogue's stated runtime ("75 min").
  const mins = (t) => totalMinutes(t) || Number(String(t.runtime || '').match(/\d+/)?.[0]) || null;
  const ma = mins(a);
  const mb = mins(b);
  // The same distributor is not evidence by itself: Okiki Tv+ and Okiki Premium both have an "Ajele", and they are
  // different films. Re-titled or re-cut uploads confirmed by other evidence are listed in data/same-film.json.
  // Uploads (YouTube, Dailymotion) are never merged by name, running time, synopsis or year alone: the 0.17.0 audit
  // of the 232 merges that rule made confirmed none and found different films among them ("In Her Shoes", "Crazy
  // Love", "The Man of God", "Turning Tables"). Same film under the same or another name: data/same-film.json only.
  const isUpload = (t) => /^snaija-(yt|dm)-/.test(t.id || '');
  if (a.type === 'movie' && (isUpload(a) || isUpload(b))) return null;
  // A Tubi title joins another film only through scripts/tubi-identity.js, never by name (0.22.6).
  if (/^snaija-tubi-/.test(a.id || '') || /^snaija-tubi-/.test(b.id || '')) return null;
  if (ma && mb) {
    const diff = Math.abs(ma - mb);
    const sharesCast = (a.cast || []).some((c) => (b.cast || []).includes(c));
    // Uploads from two unrelated channels: generic Nollywood names ("True Love", "Baby Fever") recur, so be stricter.
    const uploads = /^snaija-(yt|dm)-/.test(a.id || '') && /^snaija-(yt|dm)-/.test(b.id || '');
    const tolerance = uploads ? Math.max(3, 0.03 * Math.max(ma, mb)) : Math.max(4, 0.05 * Math.max(ma, mb));
    // The same synopsis (most distinctive words shared) is evidence too, e.g. a producer's upload and the distributor's.
    if (diff <= tolerance) return uploads ? 'runtime (uploads)' : 'runtime (catalogue)';
    if (diff <= 0.15 * Math.max(ma, mb)) return sharesCast ? 'cast + runtime within 15%' : sameStory(a.description, b.description) ? 'synopsis + runtime within 15%' : null;
    return null;
  }
  // Series are never merged by name and episode lengths: two channels' uploads of a show can number or cut episodes
  // differently, and a merge offers one channel's episode as a backup for the other's (6 Dec 2026: Gidan Danger, 10
  // of 34 episode pairs looked different). Only episode-by-episode verified identity may join two series.
  if (a.episodes?.length && b.episodes?.length) return null;
  // Without running times, only matching release years confirm it. A missing year is not evidence: Nollywood reuses
  // names so often that "same name, unknown year" merged different films (e.g. two unrelated "Stranded" films).
  return a.year && b.year && Math.abs(a.year - b.year) <= 1 ? 'year' : null;
}

function sameWork(a, b) {
  return Boolean(mergeReason(a, b));
}

function loadData(
  dataDir,
  {
    now = Date.now(),
    freeOnly = process.env.SELECT_NAIJA_FREE_ONLY !== '0',
    inAppOnly = process.env.SELECT_NAIJA_IN_APP_ONLY === '1',
    env = process.env,
  } = {},
) {
  const catalogue = readJson(path.join(dataDir, 'catalogue.json'));
  const links = readJson(path.join(dataDir, 'links.json'));
  const providers = readJson(path.join(dataDir, 'providers.json'));
  // Results from GitHub (unrestricted files) and from the UK check point (region-locked providers) are merged.
  const status = readJson(path.join(dataDir, 'status.json'), { links: {}, providers: {} });
  const statusUk = readJson(path.join(dataDir, 'status-uk.json'), { links: {}, providers: {} });

  const titles = (catalogue.titles || []).filter((t) => !t.hidden);
  const byId = new Map();
  for (const t of titles) {
    if (!t.id || !t.name || !t.type) throw new Error(`Catalogue entry missing id/name/type: ${JSON.stringify(t)}`);
    if (byId.has(t.id)) throw new Error(`Duplicate catalogue id: ${t.id}`);
    byId.set(t.id, t);
  }

  const providerById = new Map((providers.providers || []).map((p) => [p.id, p]));
  const providerByTmdbName = new Map();
  for (const p of providers.providers || []) for (const n of p.tmdbNames || []) providerByTmdbName.set(n.toLowerCase(), p);

  // Titles found automatically (scripts/discover.js). Hand-curated entries always win.
  const discovered = readJson(path.join(dataDir, 'discovered.json'), { entries: [] });
  const appLinks = readJson(path.join(dataDir, 'app-links.json'), {});
  const extraLinks = [];
  const discoveredStatus = {};
  for (const entry of discovered.entries || []) {
    const t = entry.title;
    if (!t?.id || !t.name || !t.type) continue;
    if (!byId.has(t.id)) {
      titles.push(t);
      byId.set(t.id, t);
    }
    for (const offer of entry.offers || []) {
      if (freeOnly && !FREE_ACCESS.has(offer.access)) continue;
      const p = providerByTmdbName.get(String(offer.providerName).toLowerCase()) || providerById.get('other');
      if (!p) continue;
      const slug = p.id === 'other' ? `other-${offer.tmdbProviderId}` : p.id;
      const id = `jw:${slug}:${t.id}`;
      if (discoveredStatus[id]) continue; // e.g. "Prime Video" and "Prime Video with Ads": one link, cheapest offer first
      const serviceId = entry.serviceIds?.[p.id] || appLinks[p.id]?.[t.id];
      // Only a link to the film's own page opens it in the provider's app on a TV; a search or TMDB's page
      // would open a browser, so those links are not shown (Tubi films are linked via data/tubi.json instead).
      if (!serviceId || !p.titleUrl) continue;
      const url = p.titleUrl.replace('{id}', serviceId.includes('/') ? serviceId : encodeURIComponent(serviceId));
      extraLinks.push({
        id,
        titleId: t.id,
        provider: p.id,
        providerName: p.id === 'other' ? offer.providerName : undefined,
        access: offer.access,
        kind: 'external',
        url,
        discovered: true,
        synthetic: true,
      });
      // Being in TMDB's UK list on the last discovery run is the check for these links.
      const at = discovered.generatedAt;
      discoveredStatus[id] = { lastOk: at, lastCheck: at, checks: [{ at, ok: true }], ukSignal: 'justwatch' };
    }
  }

  // links grouped by the stream id Nuvio asks for: "<titleId>" or "<titleId>:<season>:<episode>"
  // Films from approved video channels (scripts/discover-dailymotion.js): one link per part.
  const dm = readJson(path.join(dataDir, 'dailymotion.json'), { titles: [] });
  const yt = readJson(path.join(dataDir, 'youtube.json'), { titles: [] });
  const channels = readJson(path.join(dataDir, 'channels.json'), { channels: [] }).channels || [];
  const channelNames = new Map(channels.map((c) => [c.user || c.channelId, c.name]));
  const authorisedChannels = new Map(
    channels.filter((c) => c.platform === 'dailymotion' && c.ownerAuthorised && credentialsFor(c, env)).map((c) => [c.user, c]),
  );
  const videoTitles = [
    ...(dm.titles || []).map((t) => ({ t, platform: 'dailymotion', at: dm.generatedAt })),
    ...(yt.titles || []).map((t) => ({ t, platform: 'youtube', at: yt.generatedAt })),
  ];
  // Language stated in a film's own description, or declared by the uploader (scripts/language-evidence.js).
  // A language stated in the upload title always wins; evidence only fills in where the title is silent.
  const langEvidence = readJson(path.join(dataDir, 'language-evidence.json'), {});
  for (const { t, platform, at } of videoTitles) {
    if (!t?.id || !t.name || byId.has(t.id)) continue;
    if (t.type === 'movie' && t.languageFrom !== 'title' && t.languageFrom !== 'source') {
      const e = (t.parts || []).map((p) => langEvidence[p.videoId]).find(Boolean);
      if (e) Object.assign(t, { languages: [e.lang, ...(t.languages || []).filter((l) => l !== e.lang)], languageFrom: e.from });
    }
    titles.push(t);
    byId.set(t.id, t);
    // Series episodes become per-episode links (stream id "<title>:<season>:<episode>").
    for (const e of t.episodes || []) {
      const isYt = platform === 'youtube';
      // An episode uploaded in pieces streams as "Part 1 of 3", "Part 2 of 3", … (like a film in parts).
      const pieces = e.parts?.length ? e.parts : [{ videoId: e.videoId, minutes: e.minutes, quality: e.quality }];
      const total = Math.max(...pieces.map((p) => p.part || 1));
      for (const piece of pieces) {
        const id = `${isYt ? 'yt' : 'dm'}:${piece.videoId}`;
        extraLinks.push({
          id,
          titleId: t.id,
          season: e.season,
          episode: e.episode,
          provider: platform,
          kind: isYt ? 'youtube' : 'external',
          ytId: isYt ? piece.videoId : undefined,
          url: isYt ? `https://www.youtube.com/watch?v=${piece.videoId}` : `https://www.dailymotion.com/video/${piece.videoId}`,
          source: t.channelName || channelNames.get(t.channel),
          ...(e.parts?.length ? { label: `Part ${piece.part} of ${total}`, order: piece.part } : {}),
          minutes: piece.minutes,
          quality: piece.quality,
          synthetic: true,
        });
        discoveredStatus[id] = { lastOk: at, lastCheck: at, checks: [{ at, ok: true }], ukSignal: 'provider' };
      }
    }
    const total = (t.parts || []).length;
    for (const part of t.parts || []) {
      const isYt = platform === 'youtube';
      const id = `${isYt ? 'yt' : 'dm'}:${part.videoId}`;
      const owner = isYt ? null : authorisedChannels.get(t.channel);
      extraLinks.push({
        id,
        titleId: t.id,
        provider: platform,
        // YouTube: handed to the app as a video ID it plays itself. Dailymotion: in-app only for an
        // owner-authorised channel (stream address from the owner's own API key), otherwise external.
        kind: isYt ? 'youtube' : owner ? 'direct' : 'external',
        ytId: isYt ? part.videoId : undefined,
        resolve: owner ? { via: 'dailymotion-owner', videoId: part.videoId, channel: owner } : undefined,
        url: isYt ? `https://www.youtube.com/watch?v=${part.videoId}` : `https://www.dailymotion.com/video/${part.videoId}`,
        source: t.channelName || channelNames.get(t.channel),
        label: total > 1 ? `Part ${part.part} of ${total}` : undefined,
        order: part.part,
        minutes: part.minutes,
        quality: part.quality,
        synthetic: true,
      });
      // Listed as public, published and not blocked for the UK on the last nightly read: that is the check.
      discoveredStatus[id] = { lastOk: at, lastCheck: at, checks: [{ at, ok: true }], ukSignal: 'provider' };
    }
    // Backup streams from the same channel: another upload of the same part or episode, or the complete film in
    // one piece. Each is its own option (variant), listed after the main one unless it is healthier.
    if (platform !== 'youtube') continue;
    const source = t.channelName || channelNames.get(t.channel);
    (t.alternates || []).forEach((alt, i) => {
      for (const part of alt.parts) {
        const id = `yt:${part.videoId}`;
        extraLinks.push({
          id, titleId: t.id, provider: 'youtube', kind: 'youtube', ytId: part.videoId, url: `https://www.youtube.com/watch?v=${part.videoId}`,
          source, variant: `alt${i + 1}`,
          label: alt.label === 'complete film' ? 'Complete film' : alt.label === 'in parts' ? `Part ${part.part} (separate uploads)` : total > 1 ? `Part ${part.part} of ${total} (another upload)` : 'Another upload',
          order: part.part, minutes: part.minutes, quality: part.quality, synthetic: true,
        });
        discoveredStatus[id] = { lastOk: at, lastCheck: at, checks: [{ at, ok: true }], ukSignal: 'provider' };
      }
    });
    for (const e of t.episodes || []) {
      (e.alternates || []).forEach((o, i) => {
        const id = `yt:${o.videoId}`;
        extraLinks.push({
          id, titleId: t.id, season: e.season, episode: e.episode, provider: 'youtube', kind: 'youtube', ytId: o.videoId,
          url: `https://www.youtube.com/watch?v=${o.videoId}`, source, variant: `alt${i + 1}`, label: 'Another upload',
          minutes: o.minutes, quality: o.quality, synthetic: true,
        });
        discoveredStatus[id] = { lastOk: at, lastCheck: at, checks: [{ at, ok: true }], ukSignal: 'provider' };
      });
    }
  }

  // Titles served by live providers at play time (scripts/discover-faithstream.js). They have no stored links:
  // the provider fetches a fresh stream when Nuvio asks. An existing catalogue title with the same name (and year,
  // when both have one) gets the live provider instead of a duplicate.
  const live = readJson(path.join(dataDir, 'faithstream.json'), { titles: [] });
  for (const lt of live.titles || []) {
    if (!lt?.id || !lt.name) continue;
    // Same name is not enough (Nollywood reuses names): the year or the running time must also agree.
    const mins = (x) => Number(String(x.runtime || '').match(/\d+/)?.[0]) || null;
    const confirmed = (t) => (t.year && lt.year && Math.abs(t.year - lt.year) <= 1)
      || (mins(t) && mins(lt) && Math.abs(mins(t) - mins(lt)) <= Math.max(4, 0.05 * Math.max(mins(t), mins(lt))))
      // Series: at least two shared episodes, most of them within 3 minutes of each other.
      || (t.type === 'series' && sameEpisodes(t.episodes, lt.videos));
    const same = titles.find((t) => t.type === lt.type && normalizeName(t.name) === normalizeName(lt.name) && confirmed(t));
    if (same) {
      // Keep the provider's own ids on the merged title, so play requests go straight to the right video.
      same.live = [...new Set([...(same.live || []), ...(lt.live || [])])];
      if (lt.fsIds) { same.fsIds = lt.fsIds; if (lt.fsParts) same.fsParts = true; }
      if (lt.videos && same.type === 'series') {
        const byKey = new Map((same.videos || []).map((v) => [`${v.season}:${v.episode}`, v]));
        for (const v of lt.videos) byKey.set(`${v.season}:${v.episode}`, { ...(byKey.get(`${v.season}:${v.episode}`) || {}), ...v });
        same.videos = [...byKey.values()].sort((a, b) => a.season - b.season || a.episode - b.episode);
      }
      continue;
    }
    if (byId.has(lt.id)) continue;
    titles.push(lt);
    byId.set(lt.id, lt);
  }

  // Tubi UK's own Nollywood collection (scripts/discover-tubi.js). A Tubi link joins a catalogue film only when
  // scripts/tubi-identity.js found it to be the same film (identity.verdict "same": IMDb ID, credited people or
  // synopsis, with nothing ruling it out). A shared name, or name and running time, never attaches it (0.22.6: 80
  // wrong attachments that way, e.g. Eddie Murphy's Boomerang on a Nollywood Boomerang). Otherwise a title from
  // Tubi's Nollywood collection stays a title of its own; a Tubi film found only by name (title-first, sitemap) is
  // not shown unless it is Nigerian/Ghanaian and no catalogue film has its name. These links are checked every
  // night through the London check point like any hand-added link.
  const tubi = readJson(path.join(dataDir, 'tubi.json'), { titles: [] });
  // R70: Nigerian Tubi UK films and series found through Tubi's search (data/tubi-extra.json, kept apart from the
  // nightly tubi.json), and episode lists for Tubi series. Same rules as below: joined only on proven identity.
  const tubiExtra = readJson(path.join(dataDir, 'tubi-extra.json'), { titles: [], episodes: {} });
  const tubiEpisodes = tubiExtra.episodes || {};
  const tubiKnown = new Set((tubi.titles || []).map((e) => e.tubiId));
  const tubiAll = [...(tubi.titles || []), ...(tubiExtra.titles || []).filter((e) => !tubiKnown.has(e.tubiId))];
  const moves = readJson(path.join(dataDir, 'id-moves.json'), {});
  const names = new Set(titles.map((t) => normalizeName(t.name)));
  for (const e of tubiAll) {
    const verified = e.identity?.verdict === 'same' && e.identity.titleId;
    let t = verified ? byId.get(e.identity.titleId) || byId.get(moves[e.identity.titleId]) : null;
    if (!t && e.collection !== 'nollywood_naija_tales') {
      // Found by name only (title-first or sitemap): never a title of its own when the name is taken, never foreign.
      if (e.collection === 'match' || names.has(normalizeName(e.name)) || !/nigeria|ghana/i.test(e.country || '')) continue;
    }
    if (!t) {
      t = {
        id: `snaija-tubi-${e.tubiId}`,
        type: e.type,
        name: e.name,
        aliases: [],
        year: e.year,
        languages: e.languages,
        category: e.type === 'series' ? 'series' : 'film',
        genres: e.genres,
        runtime: e.runtime,
        description: e.description,
        cast: e.cast,
        director: e.director,
        poster: e.poster,
        background: e.background,
        sources: { all: 'Tubi UK title page' },
        imdbId: /^tt\d+$/.test(e.imdbId || '') ? e.imdbId : undefined, // Tubi's own IMDb id: Xperience requests (R69)
      };
      if (e.type === 'series' && Array.isArray(tubiEpisodes[e.tubiId])) {
        t.videos = tubiEpisodes[e.tubiId].map((v) => ({ season: v.season, episode: v.episode, title: v.title, minutes: v.minutes }));
      }
      if (byId.has(t.id)) continue;
      titles.push(t);
      byId.set(t.id, t);
    }
    extraLinks.push({
      id: `tubi:${e.tubiId}`,
      titleId: t.id,
      provider: 'tubi',
      kind: 'external',
      url: `https://tubitv.com/${e.type === 'series' ? 'series' : 'movies'}/${e.tubiId}`,
      expectTitle: e.name,
    });
  }

  // Plex's free Nigerian films not otherwise in the catalogue (data/plex.json, checked from the UK: no copy
  // protection, IMDb id on Plex). They play through the Plex provider on private installs (R69); public installs see
  // the title only. Plex films that are already catalogue titles (by IMDb id) need nothing here.
  const plex = readJson(path.join(dataDir, 'plex.json'), { titles: [] });
  const imdbHeld = new Set(titles.map((t) => t.imdbId).filter(Boolean));
  for (const e of plex.titles || []) {
    if (e.titleId || !/^tt\d+$/.test(e.imdb || '') || imdbHeld.has(e.imdb)) continue;
    const id = `snaija-plex-${normalize(e.name).replace(/\s+/g, '-')}-${e.year}`;
    if (byId.has(id) || byId.has(e.imdb)) continue;
    const t = { id, type: 'movie', name: e.name.replace(/\b\w/g, (c) => c.toUpperCase()), aliases: [], year: e.year, languages: ['en'], category: 'film', genres: [], runtime: e.minutes ? `${e.minutes} min` : undefined, description: '', cast: [], sources: { all: 'Plex (free)' }, imdbId: e.imdb };
    titles.push(t);
    byId.set(id, t);
  }

  // Tubi and Plex titles play inside Nuvio on private installs (the providers are private-only), like FaithStream
  // titles: mark them so private installs list them even with "other free sources" off. Only titles checked as
  // playable (DRM-free, full length): data/tubi-extra.json "playable", and the Plex films in data/plex.json.
  const markLive = (id, source) => {
    const t = id && byId.get(id);
    if (t) t.live = [...new Set([...(t.live || []), source])];
  };
  const tubiPlayable = new Set(tubiExtra.playable || []);
  for (const e of tubiAll) {
    if (!tubiPlayable.has(e.tubiId)) continue;
    markLive(`snaija-tubi-${e.tubiId}`, 'tubi');
    if (e.identity?.verdict === 'same') markLive(e.identity.titleId, 'tubi');
  }
  for (const e of plex.titles || []) {
    markLive(e.titleId || `snaija-plex-${normalize(e.name).replace(/\s+/g, '-')}-${e.year}`, 'plex');
  }
  // A direct Tubi page beats a Tubi search link from the JustWatch route for the same title.
  const tubiTitles = new Set(extraLinks.filter((l) => l.id.startsWith('tubi:')).map((l) => l.titleId));
  for (let i = extraLinks.length - 1; i >= 0; i--) {
    const l = extraLinks[i];
    if (l.synthetic && l.provider === 'tubi' && tubiTitles.has(l.titleId)) extraLinks.splice(i, 1);
  }

  const linksByStreamId = new Map();
  const linksByTitle = new Map();
  // TMDB details for channel titles (scripts/match-tmdb.js): real release year, poster, genres, IMDb ID. 0.22.7: a
  // TMDB record found by name is only a candidate; its details are imported only when scripts/tmdb-identity.js found
  // it to be the same film (data/tmdb-identity.json, verdict "same": shared credits, synopsis or producing company,
  // and nothing against it). Before, a name match alone gave e.g. a Rockcelly "Chief Daddy" EbonyLife's poster and year.
  const matches = readJson(path.join(dataDir, 'tmdb-matches.json'), {});
  const tmdbIdentity = readJson(path.join(dataDir, 'tmdb-identity.json'), { titles: {} }).titles || {};
  for (const t of titles) {
    if (!/^snaija-(yt|dm|tubi)-/.test(t.id)) continue;
    const m = matches[`${t.type}|${groupKey(t.name)}|${t.year || ''}`]?.match;
    if (!m) continue;
    const verdict = tmdbIdentity[t.id];
    if (verdict?.verdict !== 'same' || verdict.tmdbId !== m.tmdbId) continue;
    if (m.year) {
      t.year = m.year;
      t.yearIsUpload = false;
    }
    if (m.poster) {
      t.poster = m.poster;
      t.posterShape = 'poster';
    }
    if (m.background) t.background = m.background;
    if (m.description) t.description = m.description;
    if (m.genres?.length) t.genres = m.genres;
    if (m.runtime && t.type === 'movie') t.runtime = m.runtime;
    t.tmdbId = m.tmdbId;
    t.imdbId = m.imdbId || undefined;
  }

  // One title per film: the same film from several channels or services (same name, same type, release
  // years at most a year apart) becomes one title carrying every stream. The kept title is the best
  // described one: an IMDb title first, then TMDB, Tubi, hand-curated, then the source with most streams.
  const alias = new Map();
  const rejectedMoves = []; // old IDs not served (see the id-moves block)
  const mergeLog = []; // same-name merges, with the rule that allowed each
  // What a kept entry takes from an entry merged into it, so nothing useful is lost: other names (searchable),
  // languages, cast, synopsis, poster, genres where the kept entry has at most one, and the earlier year when the
  // kept entry's year is only its upload year (a re-upload is newer than the film).
  const absorbInto = (home, t) => {
    home.aliases = [...new Set([...(home.aliases || []), t.name, ...(t.aliases || [])])].filter((n) => n && n !== home.name);
    home.languages = [...new Set([...(home.languages || []), ...(t.languages || [])])];
    home.cast = [...new Set([...(home.cast || []), ...(t.cast || [])])].slice(0, 10);
    if (!home.description && t.description) home.description = t.description;
    if (!home.poster && t.poster) home.poster = t.poster;
    if ((home.genres || []).length <= 1 && t.genres?.length) home.genres = [...new Set([...(home.genres || []), ...t.genres])].slice(0, 3);
    if (t.year && (!home.year || (home.yearIsUpload && t.year < home.year))) Object.assign(home, { year: t.year, yearIsUpload: Boolean(t.yearIsUpload) });
  };
  // Confirmed same film under different upload titles (data/same-film.json: frame-identical re-uploads, or cuts with
  // the same credited cast and plot). The other entries become alternative streams of one kept entry, and their
  // titles become search aliases. Kept entry: one from a channel that names the film properly (AFOREVO MAX names
  // film and cast; AFOREVO STAGE uses plot-summary titles), else the one with most uploaded parts.
  {
    const sameFilm = readJson(path.join(dataDir, 'same-film.json'), { groups: [] }).groups || [];
    const prefer = (t) => (/AFOREVO MAX|Okiki Premium/.test(t.channelName || '') ? 0 : 1);
    const gone = new Set();
    // A group binds the uploads it was verified on (g.pinned, scripts/pin-same-film.js). An entry that no longer
    // holds any of its pinned uploads is now a different film under the same ID: it stays a separate entry.
    const holdsPinned = (g, t) => {
      const pin = g.pinned && g.pinned[t.id];
      if (!pin) return true;
      const own = [...(t.parts || []), ...(t.alternates || []).flatMap((a) => a.parts || [])].map((p) => p.videoId);
      return own.some((v) => pin.includes(v));
    };
    for (const g of sameFilm) {
      // Strict identity only: at least two distinctive matching frames (evidence=frames). Shared cast, a synopsis or a
      // single frame never joins two entries. A series joins only with every episode pair verified (g.episodesVerified).
      if (g.evidence !== 'frames') continue;
      if (g.titles.some((id) => byId.get(id)?.type === 'series') && !g.episodesVerified) continue;
      if (g.keep && byId.get(g.keep) && !holdsPinned(g, byId.get(g.keep))) continue;
      const list = g.titles.map((id) => byId.get(id)).filter((t) => t && !gone.has(t.id) && holdsPinned(g, t));
      if (list.length < 2) continue;
      // A group names its kept entry when every other member was matched to that entry directly (frames).
      list.sort((a, b) => (b.id === g.keep) - (a.id === g.keep) || prefer(a) - prefer(b) || (b.parts || []).length - (a.parts || []).length || String(a.uploadedAt).localeCompare(String(b.uploadedAt)));
      const [home, ...rest] = list;
      for (const t of rest) {
        alias.set(t.id, home.id);
        gone.add(t.id);
        absorbInto(home, t);
      }
    }
    if (gone.size) for (let i = titles.length - 1; i >= 0; i--) if (gone.has(titles[i].id)) titles.splice(i, 1);
  }
  {
    const rank = (t) => (/^tt\d+$/.test(t.id) ? 0 : /^snaija-tmdb/.test(t.id) ? 1 : /^snaija-tubi/.test(t.id) ? 2 : /^snaija-(yt|dm)-/.test(t.id) ? 4 : 3);
    const size = (t) => (t.parts || t.episodes || []).length;
    const groups = new Map();
    for (const t of titles) {
      if (t.category === 'test' || !t.name) continue;
      // Spaces ignored: Yoruba titles are written both ways ("Iyawo Mi" / "Iyawomi", "Omo Iya Agba" / "Omoiya Agba").
      const k = `${t.type}|${groupKey(t.name).replace(/ /g, '')}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(t);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      list.sort((a, b) => rank(a) - rank(b) || size(b) - size(a));
      const kept = [];
      for (const t of list) {
        const home = kept.find((k) => sameWork(k, t));
        if (!home) {
          kept.push(t);
          continue;
        }
        mergeLog.push({ home: home.id, absorbed: t.id, type: t.type, reason: mergeReason(home, t) });
        alias.set(t.id, home.id);
        absorbInto(home, t);
        if ((t.uploadedAt || '') > (home.uploadedAt || '')) home.uploadedAt = t.uploadedAt;
        if (home.type === 'series') {
          const have = new Set((home.videos || []).map((v) => `${v.season}:${v.episode}`));
          for (const v of t.videos || []) if (!have.has(`${v.season}:${v.episode}`)) (home.videos = home.videos || []).push(v);
          home.videos?.sort((a, b) => a.season - b.season || a.episode - b.episode);
        }
      }
    }
    // Old IDs (data/id-moves.json) keep opening their film, but only while the film they point to still holds one of
    // the old ID's recognised uploads: its own uploads over its life (data/id-registry.json) or the pinned uploads of a
    // frame-confirmed copy (data/same-film.json). Otherwise the old ID is not served (no film rather than a wrong one).
    // A redirect to an ID that itself moved is followed.
    {
      const moves = readJson(path.join(dataDir, 'id-moves.json'), {});
      // With redirects to check, an unreadable register is an error like any other core file: a reload keeps the
      // previous data instead of silently dropping the redirects it verifies (scripts/id-continuity.js).
      const registry = Object.keys(moves).length ? readJson(path.join(dataDir, 'id-registry.json')).ids || {} : {};
      const copies = new Map();
      for (const g of readJson(path.join(dataDir, 'same-film.json'), { groups: [] }).groups || []) {
        if (g.evidence !== 'frames' || !g.pinned) continue;
        const all = Object.values(g.pinned).flat();
        for (const id of g.titles) copies.set(id, [...(copies.get(id) || []), ...all]);
      }
      const final = (id) => { const seen = new Set(); while (alias.has(id) && !seen.has(id)) { seen.add(id); id = alias.get(id); } return id; };
      let held = null; // final entry ID -> uploads it serves (its own and those of entries merged into it)
      const holds = (id, uploads) => {
        if (!held) {
          held = new Map();
          for (const l of extraLinks) {
            const m = /^(?:yt|dm):(.+)$/.exec(l.id || ''); if (!m) continue;
            const k = final(l.titleId); if (!held.has(k)) held.set(k, new Set()); held.get(k).add(m[1]);
          }
        }
        const h = held.get(id); return Boolean(h) && uploads.some((v) => h.has(v));
      };
      rejectedMoves.length = 0;
      for (const from of Object.keys(moves)) {
        if (byId.has(from)) continue;
        let to = moves[from]; const seen = new Set([from]);
        while (!byId.has(to) && moves[to] && !seen.has(to)) { seen.add(to); to = moves[to]; }
        if (!byId.has(to)) continue;
        const recognised = [...((registry[from] || {}).u || []), ...(copies.get(from) || [])];
        if (holds(final(to), recognised)) alias.set(from, to);
        else rejectedMoves.push({ from, to: moves[from], reason: recognised.length ? 'target no longer holds a recognised upload' : 'no recognised uploads on record' });
      }
    }
    // An entry absorbed above may point at one that was itself merged by name: follow to the final entry.
    // A live-provider title whose IMDb ID was confirmed at discovery (e.g. FaithStream's "SIMS 1" = tt11953834) answers
    // Nuvio requests made with that IMDb ID from other catalogues, unless a title of ours already has that ID.
    for (const t of titles) {
      if (/^snaija-(fs|tubi|plex)-/.test(t.id) && plausibleImdb(t.imdbId, t.year) && !byId.has(t.imdbId) && !alias.has(t.imdbId)) alias.set(t.imdbId, t.id);
    }
    for (const [k] of alias) { let v = alias.get(k); const seen = new Set([k]); while (alias.has(v) && !seen.has(v)) { seen.add(v); v = alias.get(v); } alias.set(k, v); }
    if (alias.size) {
      for (let i = titles.length - 1; i >= 0; i--) if (alias.has(titles[i].id)) titles.splice(i, 1);
      for (const id of alias.keys()) byId.delete(id);
      for (const l of extraLinks) if (alias.has(l.titleId)) l.titleId = alias.get(l.titleId);
    }
  }

  const curated = (links.links || []).filter(
    (l) => !freeOnly || FREE_ACCESS.has(l.access || providerById.get(l.provider)?.access),
  );
  const curatedProviders = new Set(curated.map((l) => `${l.titleId}|${l.provider}`));
  const allLinks = [...curated, ...extraLinks.filter((l) => !curatedProviders.has(`${l.titleId}|${l.provider}`))].map((l) =>
    alias.has(l.titleId) ? { ...l, titleId: alias.get(l.titleId) } : l,
  );
  for (const link of allLinks) {
    // YouTube links count as in-app candidates: the app plays them itself (confirmed per device by testing).
    if (inAppOnly && link.kind !== 'direct' && link.kind !== 'youtube') continue;
    // Providers without a TV app that opens the film (providers.json "tvApp": false, e.g. Dailymotion) would
    // open a browser, so their external links are not shown.
    if (link.kind === 'external' && providerById.get(link.provider)?.tvApp === false) continue;
    if (!providerById.has(link.provider)) throw new Error(`Link ${link.id} uses unknown provider ${link.provider}`);
    const key = link.season != null ? `${link.titleId}:${link.season}:${link.episode}` : link.titleId;
    if (!linksByStreamId.has(key)) linksByStreamId.set(key, []);
    linksByStreamId.get(key).push(link);
    if (!linksByTitle.has(link.titleId)) linksByTitle.set(link.titleId, []);
    linksByTitle.get(link.titleId).push(link);
  }

  // YouTube links: the nightly health file (scripts/check-youtube.js + check-youtube-playback.js) replaces the
  // "it was in last night's channel listing" record. API availability and actual playback are kept apart.
  const health = readJson(path.join(dataDir, 'youtube-health.json'), { videos: {} }).videos || {};
  for (const link of allLinks) {
    const h = link.ytId && health[link.ytId];
    if (!h) continue;
    if (h.definition) link.quality = h.definition;
    if (h.seconds) link.minutes = Math.round(h.seconds / 60);
    const playFailed = h.playback?.result === 'failed';
    discoveredStatus[link.id] = {
      lastOk: h.lastOkAt,
      lastCheck: h.checkedAt,
      history: h.checks || [],
      ukSignal: 'youtube-api',
      unavailable: h.api !== 'ok' ? h.reason || h.api : playFailed ? `would not play: ${h.playback.reason}` : null,
      api: h.api,
      playback: h.playback || null,
      lastPlayedAt: h.lastPlayedAt || null,
    };
  }

  // Per link: a UK check from the last 7 days wins (it saw exactly what UK viewers see).
  // Otherwise the nightly hands-off result counts, so nothing depends on the laptop being on.
  const fresh = (iso) => iso && now - Date.parse(iso) <= FRESH_DAYS * DAY;
  const mergedLinks = { ...discoveredStatus, ...(status.links || {}) };
  for (const [id, rec] of Object.entries(statusUk.links || {})) {
    if (fresh(rec.lastCheck) || !mergedLinks[id]) mergedLinks[id] = { ...rec, ukSignal: 'uk-check' };
  }
  const mergedProviders = { ...(status.providers || {}) };
  if (fresh(statusUk.generatedAt)) Object.assign(mergedProviders, statusUk.providers || {});

  // Episode-level redirects (data/episode-moves.json): an old series ID whose episodes were renumbered inside another
  // entry. Only mappings whose target episode still holds the recorded upload are used.
  const episodeMoves = new Map();
  for (const [from, m] of Object.entries(readJson(path.join(dataDir, 'episode-moves.json'), { moves: {} }).moves || {})) {
    const target = byId.get(m.to);
    // "keep": the old entry still exists (with other episodes); only the listed keys, which it no longer holds, move.
    // A listed key may move to a film ("movie"): the saved episode was a piece of that film (round 62).
    const old = byId.get(from);
    if (!target || (old && !(m.keep && old.type === 'series'))) continue;
    const episodes = {};
    for (const [oldKey, newKey] of Object.entries(m.episodes || {})) {
      // oldKey "movie": the old ID was a film that is now one episode of a series (round 64).
      if (oldKey === 'movie' && (old || target.type !== 'series')) continue;
      const [os, oe] = oldKey.split(':').map(Number);
      if (old && (old.episodes || []).some((x) => x.season === os && x.episode === oe)) continue;
      if (newKey === 'movie') {
        if (target.type === 'movie' && (!m.videoIds?.[oldKey] || (target.parts || []).some((p) => p.videoId === m.videoIds[oldKey]))) episodes[oldKey] = newKey;
        continue;
      }
      if (target.type !== 'series') continue;
      const [s, e] = newKey.split(':').map(Number);
      const ep = (target.episodes || []).find((x) => x.season === s && x.episode === e);
      if (ep && (!m.videoIds?.[oldKey] || ep.videoId === m.videoIds[oldKey])) episodes[oldKey] = newKey;
    }
    if (Object.keys(episodes).length) episodeMoves.set(from, { to: m.to, episodes, keep: Boolean(old) });
  }

  const result = {
    titles,
    byId,
    episodeMoves,
    providerById,
    linksByStreamId,
    linksByTitle,
    allLinks,
    alias,
    rejectedMoves,
    mergeLog,
    freeOnly,
    inAppOnly,
    discoveredGeneratedAt: discovered.generatedAt || null,
    status: {
      links: mergedLinks,
      providers: mergedProviders,
    },
    statusGeneratedAt: status.generatedAt || null,
    statusUkGeneratedAt: statusUk.generatedAt || null,
  };
  // 0.26.0: famous-title guard (src/title-guard.js) — notes, search order and verified release information only.
  result.guard = loadGuard(result, dataDir);
  return result;
}

module.exports = { loadData, LANGUAGES, readJson, sameWork, mergeReason, sameEpisodes, totalMinutes };
