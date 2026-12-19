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

## 3. Integrations built in R69

`src/providers/plex.js`: a private-installs-only provider, **off** in config/providers.js. It needs PLEX_TOKEN (the owner's
own account, linked by PIN) **and** PLEX_AUTHORISED (a reference to Plex's written permission). Without both, the engine
skips it and no request reaches Plex.

- Search: discover.provider.plex.tv, Plex's free titles only.
- Record: vod.provider.plex.tv/library/metadata. A different IMDb id is rejected; an id match counts as identity `id`; otherwise it is a name match that the engine keeps only if the measured running time agrees.
- Series: season, then episode children.
- Playback: the HLS Part URL is given to Nuvio with the token as a request header to Plex only, never in the address. There is no relay, so the video comes straight to the viewer's own UK connection (Plex free titles vary by region).
- Engine validation (playlist → variant → segments) stays on.

`scripts/plex-link.js`: Plex's official PIN flow. The owner signs in on plex.tv himself, and the token is saved mode 600 and never printed.

Tests: `test/plex-provider.test.js` (7). Off and skipped without permission; drm:true rejected; token never in the URL; a
different IMDb id is rejected; a name match is flagged for the runtime check; correct episode; a Plex outage leaves other
providers working; public installs never reach Plex.

**Playback proof:** not run live. Plex's terms ("shall not … use the Plex Solution to create any service … that performs
substantially the same functionality"; content "non-transferable") mean linking and playing through Select Naija before
Plex agrees would breach them, so the proof is the stubbed contract tests. Live proof is step 1 after permission:
`node scripts/plex-link.js start` → approve → `finish` → run one known free title (e.g. Obidike, 2022, shown "Watch Free"
on watch.plex.tv in the UK) through `/debug` on a private install.

## 4. New complete titles

R69 adds **0** new playable films or episodes; it is infrastructure that waits on permission. Already built and awaiting
deployment approval: R67, with 79 additions (Darasi 52 episodes, Wani Dare 26 episodes, Keleke 1 film in 2 parts).
Gate vs production f265b6b: 18,500 → 18,503 titles, 0 changed, 0 removed.

## 5. Permissions needed

| Who | What | Unlocks |
|---|---|---|
| Plex (partnerships / legal) | Written OK for a private household addon to play Plex free drm:false titles through the owner's own linked account | Plex's free Nollywood titles (count unknown until linked; they need a token to list) |
| Extra Nolly TV (Dailymotion "realnollywoodmovies") | A Dailymotion Private API key with "Generate Stream URLs" | Their Dailymotion catalogue via the built, tested owner resolver |
| iBAKATV / YORUBAWOOD (Dailymotion "yorubaplay", "yorubahood") | Same | Same |
| NollyExtra (Dailymotion) | Same | Same |
| Tubi (Fox) content/partner team | A partner feed or written OK | Free Nollywood titles on Tubi UK (e.g. Ada Omo Daddy) |
| Fawesome (Future Today) | A partner feed or written OK | Their free Nollywood catalogue |

Draft messages are in the chat reply for the owner to approve. None has been sent.

## 6. Tests

337/337 pass (330 before + 7 Plex). The production content gate is unchanged apart from R67's 3 titles. The manifest is
identical, FaithStream is untouched, and the relay, IDs and redirects are unchanged.
