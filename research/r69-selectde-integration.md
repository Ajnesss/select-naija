# R69: Select DE's multi-source playback, applied to Select Naija

Branch `r69` (local only, from r68). Nothing pushed, merged or deployed, no one contacted, and no accounts created.
Select DE was studied from a read-only clone (github.com/Ajnesss/German-Providers-Addon @ d61ff15). Its server was not touched.

## 1. Architecture comparison

| Concern | Select DE | Select Naija (before R69) |
|---|---|---|
| Catalogue discovery | Per-source search: Plex discover search, MediathekViewWeb API, watch4/wedotv lists, open JSON feeds | Pre-built catalogue (YouTube channel imports, FaithStream, Archive) plus live providers in src/providers |
| Resolve → native player | Each provider returns plain HLS/MP4 to Nuvio | Same: the engine returns plain HLS/MP4; YouTube goes through the existing resolver |
| Identity | Plex: IMDb/TMDB Guid must match; others match by title and year | id match, or a name match confirmed by measured running time (engine `runtimeMismatch`): stricter |
| Hosters/resolvers | Many unlicensed hoster resolvers (veev, byse, vidsst, …) | None, by rule |
| Free-account auth | Plex PIN "link a device" flow; token stored mode 600 and added server-side | FaithStream private credentials; Dailymotion owner keys (built, dormant) |
| Embedded players | Scraped from piracy sites | Not used |
| Broadcasters | ARD/ZDF/arte via MediathekViewWeb, DMAX/TLC/Tele5, Pluto, Netzkino | No Nigerian equivalent publishes an open API (R68: Nollywood broadcasters are DRM, account-gated or app-only) |
| Redirects, expiry, headers | Video proxied via Frankfurt for Plex; header pass-through | Signed `/r/` relay with 302 to a fresh playlist (already ported from Select DE), `expiresAt`, per-stream headers |
| Failure isolation | try/catch per provider, timeouts | Per-provider timeout, pause after 3 failures, negative cache, playlist→variant→segment validation: stronger |
| Language check | HLS `#EXT-X-MEDIA` audio tracks (streamorigin.js) | Title/channel language tags; Plex audio languages now reported from Plex metadata |

Conclusion: Select Naija's engine already matches or beats Select DE on isolation, validation and identity. What Select DE
has that Naija lacks is **sources**, and most of Select DE's sources are piracy scrapers (serienstream, aniworld,
filmpalast, megakino, hdfilme, kinoking, moflix, huhuto, kellerkino, flixitv, filmfrei24, filmo and their hoster
resolvers). Those are excluded here.

## 2. Transferable methods

1. **Plex free (AVOD) via PIN-linked account.** Ported in R69 (`src/providers/plex.js`, `scripts/plex-link.js`), with the same rules: only `provider://tv.plex.provider.vod`, only `drm:false` HLS, and IMDb Guid matching.
2. **Owner-authorised API keys.** Already in Naija as the Dailymotion owner resolver (`src/resolvers/dailymotion.js`). It needs keys from the channel owners.
3. **Open broadcaster APIs (MediathekViewWeb pattern).** No Nigerian broadcaster offers one (checked in R68). Nothing to port.
4. **Open JSON feeds with plain HLS (dailyme/wedotv pattern).** No Nollywood distributor found publishing one. Fawesome and Tubi have feeds only for partners, so it is a permission route.
5. **Audio-track language check.** Plex exposes audio language in metadata, which is used. A general HLS check can be added if a multi-audio source appears.

## 3. Integrations built in R69 (revised 20 Dec 2026: permission obtained, research/AUTHORISATIONS.md)

All three run on private installs only, each gated by its permission variable, and keep every existing check:
- engine timeouts, pausing and the negative cache;
- validation of playlist → variant → pieces;
- identity by provider id (or running time for name matches);
- the relay for expiring links.

| Source | Code | How it plays in Nuvio | Live evidence (UK, built-in browser, 20 Dec 2026) |
| --- | --- | --- | --- |
| Plex free | `src/providers/plex.js` (+ `data/plex.json`, `scripts/plex-link.js`) | Plex's HLS master with the linked token as a request header; pieces from Plex's CDN | Link flow completed (account approved "Select Naija"). Obidike: drm:false, IMDb tt23134206, 1,106 pieces = 1h50m40s, up to 1280×714, no encryption key, pieces 200 |
| Tubi UK | `src/providers/tubi.js` | Tubi's plain HLS (token valid ~7 days, plays anywhere), renewed through the relay | 190 of 209 catalogue Tubi films have DRM-free HLS now (168 at 720p); every stream length matches the listed running time. Gwoza: 1,603 pieces = 1h54m29s, no key |
| Dailymotion (owner-authorised channels) | `src/providers/dailymotion.js` + `src/engine/hlsproxy.js` (from Select DE's stream.js) | Player record → HLS address (locked to the asking connection) → passed through this server under signed /p/ links; whole films only, parts in order | Power Parade part 1 (Extra Nolly TV): protected_delivery false, 1,140 pieces = 57 min, no key, pieces 200. Sample of 100 catalogue films: see research/r69/dm-sample.json |

Catalogue additions:
- Obidike (2022) is a new title, `snaija-plex-obidike-2022`.
- 79 new IMDb aliases mean Xperience's IMDb requests reach the Tubi and Plex films, as FaithStream titles already did.

Fawesome: not built. From the UK its site API returned no categories and no Nigerian titles. Its access method is
recorded as an open item in research/AUTHORISATIONS.md.

## 4. New complete titles playable in Nuvio (private installs, once the variables are set)

- Tubi UK: 189 catalogue films (DRM-free, full length).
- Plex: 21 films. 17 are a second source for Tubi films; 4 are Plex-only (Obidike, Oath Keepers, Love Me a Little
  More, Butterflies). In total, Tubi and Plex give 193 complete films.
- Dailymotion: up to 1,511 catalogue films (2,949 parts) from Extra Nolly TV and YORUBAWOOD. Each film is checked
  part by part at play time; the sampled availability is in research/r69/dm-sample.json.
- R67, still waiting for deployment approval: 52 + 26 episodes and Keleke.

## 5. Still technically needed (no further permission requests)

See research/AUTHORISATIONS.md:
- PLEX_TOKEN on the server;
- UK_EDGE_URL and UK_EDGE_TOKEN on the server (Tubi UK lists titles only to UK connections);
- DM_AUTHORISED;
- the written authorisation records and their scope (outside-player playback, adverts);
- NollyExtra's catalogue import;
- Fawesome's access method.

## 6. Tests

See the R69 report. Production is untouched: nothing pushed, merged or deployed.
