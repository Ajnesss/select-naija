# Round 49 — provider sprint (branch provider-sprint, not deployed)

## Select DE patterns adopted (architecture only; none of its sources)
- Signed relay links (`/r/<sig>/<job>/index.m3u8`): Nuvio keeps a link that never goes stale; each play asks the
  provider for a fresh URL (cached link reused while it has >20 min left). Private installs only, HMAC-signed with the
  private key, 14-day validity, no-store 302. 410 expired / 403 tampered / 502 provider gave nothing.
- Per-provider switch (`relay: true` in config/providers.js); only FaithStream uses it (1-hour playback URLs).
- /status shows `configured`, `privateOnly`, `relay` per provider, never the secrets.
- Already in place before this sprint: concurrent allSettled + timeouts, pause after repeated failures, playlist →
  variant → segment validation with DRM detection, duration-based identity for matched catalogue titles.
- Not yet adopted: background play-check reordering and health hiding (low value with one live provider).

## FaithStream expansion
- "SIMS 1" + "SIMS 2" → one film, Stepping Into Maggie's Shoes (2 parts, Deep Thots Films, Lagos).
- Winny the Boss (Deep Thots Films, 55 min).
- Films in parts now count all parts' running time for the 40-minute fragment rule.
- Takes effect at the next nightly discovery run (needs the server's credentials); the playable check still applies.

## New providers
None passed. Blockers are recorded in SOURCES.md round 48: Kava (paid), NolliStream / Okiki app / Circuits (DRM),
TvNolly (defunct), Edimulo (not launched), Dailymotion channels (in-app play needs the channel owner's API keys).

## Round 49b (8 Dec 2026): relay lifecycle check, FaithStream titles, wider discovery

### Relay: what the code and Nuvio actually do
- Nuvio TV (NuvioMedia/NuvioTV, read 8 Dec): Continue Watching opens the stream screen, which asks every addon
  again (fresh resolution). Only with the optional "Reuse last link" setting (off by default, 24 h window) does it
  replay the saved URL without asking: that is the case the relay fixes.
- media3 1.8.0 (Nuvio TV's player): playlists are parsed against the address after redirects
  (ParsingLoadable uses dataSource.getUri(); OkHttp/DefaultHttpDataSource return the final URL), so a 302 to the
  provider's playlist resolves its segments correctly. Player HTTP read timeout 15 s.
- Changes: the relay answers within 10 s; it uses the checked stream list (cache) when a link still has 20+ min,
  otherwise a quick lookup without the stream check, kept in a relay-only cache (never reused by the stream list).
- Cost: one 302 per start; a fresh lookup is ~2-3 FaithStream API calls; no video through the server.
- Bearer link: anyone holding a relay link can start that one stream for 14 days; links cannot be made or altered
  without the server key (HMAC, checked in constant time; tampered → 403, expired → 410).

### FaithStream titles
- Stepping Into Maggie's Shoes: IMDb tt11953834 (2020, 2 h 10 min), Deep Thots Films / Opeyemi Akintunde
  Productions, Lagos premiere (Weekend Trust 7 Nov 2020; Nairaland "SIMS" Oct 2020). FaithStream: SIMS 1 (no
  duration listed) + SIMS 2 (77 min). Kept only if both parts play and the parts add up to ≥85% of 130 min.
- Winny the Boss: FaithStream label "A DT Movie Production" (same label as SIMS 2; Deep Thots is now Deep Thoughts TV).
  No independent record of the film found; 55 min. Identity: probable, not confirmed.
- Neither is a duplicate of an existing title (checked youtube, tmdb matches, id registry).
- Not validated: needs the server's FaithStream credentials (next nightly run on this branch's code).
- Unverified FaithStream uploads re-checked, no Nigerian evidence: In The Gap, Triumph, Wounded, The Ark, Ithaca,
  Loosed to Love and Marry Pt2 (Freetown, Just Let Go, Magic of Belle Isle, Legend of Bagger Vance: not Nigerian).

### New sources checked (not in the register before)
| Source | Finding | Verdict |
|---|---|---|
| Speed Films (web.speedfilmstv.com, Ololade Ebong; Yoruba films Ogeere, Etutu, Itansan Oorun) | Next.js site; "Starts at ₦100. Cancel anytime", sign-up wall | No (paid) |
| Olaniitv (app) | Subscription ₦1,500 / $9.99 | No (paid) |
| Oloflix (app) | Subscription ("cancel anytime") | No (paid) |
| Omoni Oboli TV (omonioboli.tv) | Site for her YouTube films | YouTube only |
| Kunle Remi TV | YouTube channel | YouTube only |
| NGMovies, Nigerian Nolly Movies, Yoruba Movies 2026 (apps) | YouTube aggregators ("YouTube embedded player") | YouTube only |
| Vimeo public Nollywood uploads (afrodb Nation, PTV1, Keenen Smith…) | Third-party re-uploads of producers' films | No (not rights holders) |
| GO Africa (YWAM, Vimeo, many languages) | Owner-published; US-made documentary set in Port Harcourt | Not a Nigerian production |
| MTV Shuga Naija | YouTube (MTV Base) and licensed platforms | YouTube / paid only |
| nigerianmoviesonline.com | Not reachable | Offline |

## Round 49c (8 Dec 2026): check with the server's FaithStream account (branch workflow, run 2, 20:41–21:45 UTC)
- SIMS 1: playback issued, plays 120 min (no length listed). SIMS 2: plays 77 min on its own. Together 197 min,
  against 130 min for the film (IMDb) → they are not two halves of one cut. Fix: SIMS 1 alone is Stepping Into
  Maggie's Shoes (120 of 130 min, 92%); SIMS 2 is unidentified and stays out. The length check now works both ways
  (within 15%).
- Winny the Boss: plays, 55 min (listed 55). Nigerian origin probable (same "DT Movie Production" label), not
  confirmed.
- Relay, end to end on this branch's addon (private install, throwaway key), 10 streams over 4 films: every relay
  link answered 302 in 0.41–0.56 s and the stream checked (playlist → variant → video). After 62 minutes the
  original FaithStream addresses answered 401; the same relay links answered 302 with fresh addresses that checked
  10/10. Public install: no FaithStream streams. Stream lists took 1.3–3.2 s.
- Not checked: playback in Nuvio on a device.

## Round 52 (8 Dec 2026): full FaithStream audit with the server account (branch workflow, 22:22–22:28 UTC)
Output: research/out/r52-faithstream-audit.json (no tokens or stream addresses).
- 161 videos (was 152 on 29 Nov). Types as FaithStream labels them: Movies/movie 52, movie (no subtype) 23,
  Series/series-episode 25, series_episode 19 (mostly the "Beneath the Surface" talk show), PrayerStreams 27,
  Animations 7, Podcasts 5, Devotionals 3. FaithStream issued playback for 151; running time measured for 149.
- Language field: "en" on all 161 videos, including prayer streams and Mount Zion's Yoruba-titled films. It is a
  stated value, so titles carry English with source "faithstream"; it looks like a platform default and is not
  evidence of the audio language. Missing or unrecognised values would give no language (tests), never English.
- Offered by this branch's discovery: 30 films + 3 series (Abattoir 8 episodes, Corper's Lodge 7, Gbemi 1), all
  playable at audit time. Changes from production: + Stepping Into Maggie's Shoes (SIMS 1, 120 min), + Winny the
  Boss (55 min, Nigerian origin probable); − Stranded and Broken Pitcher (partial uploads), − Abattoir S2E4 (18 min).
- Not added (no confirmed Nigerian identity or not complete): SIMS 2 (77 min, unidentified), The Peacemaker 2
  (54 min; part 1 not playable), In The Gap 97, Triumph 99, The Ark 88, Wounded 54, Ithaca 93 (origin unknown),
  Loosed to Love and Marry Pt2 (32 min, part 2 only); talk-show and devotional episodes (not films).
- Title-search matches through the branch addon with the real account: the 3 same-producer films get FaithStream
  streams (2 each); all 13 wrong or partial matches get none, including both Breaking Point (2026) films.
- Mount Zion's own app (Amazon Appstore, iOS; Google Play listing removed June 2024): free, Mount Zion-hosted, but
  needs a member sign-up; mountzionfilm.com → mzfm.org is still an invitation-only preview. Not usable (account).
