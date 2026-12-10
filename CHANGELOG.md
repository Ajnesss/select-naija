# Changelog

## 0.26.0
- Famous-title guard (src/title-guard.js, research/r47-title-guard.md). Channel uploads that carry the name of a well-known Nigerian release they are not (e.g. Okiki Tv+ re-titling other films "Oversabi Aunty", "Warlord", "Orisa") no longer pass as that film:
  - Each channel entry named like a notable release (data/releases.json, hand-verified and sourced, plus catalogue entries with an IMDb/TMDB ID) is compared with the release's credits by the existing identity verdict. A name match only selects what to compare. A match needs two or more shared credits; one shared star is not enough.
  - Different film: a note at the top of its description ("Not the 2025 film …") and it is listed after other results for that name. Not confirmed: the same, worded "Not confirmed as …". Older film of the same name: unchanged. Release without credits on file: unchanged.
  - A searchable alternative name that belongs to a different film (a re-titled copy merged into its real film, e.g. "Oversabi Aunty" on Sálọ́yá, "Bestie" on Ogun Ogo) stops answering searches for that name. The alias data and the old ID's redirect are unchanged.
  - Verdicts are computed by scripts/title-guard.js into data/title-guard.json; the server applies one only while the entry keeps the name it was judged by.
- Search: a notable release searched by its name is listed first with its verified information, even without a playable copy (information only). A whole-word prefix ranks above part of a word ("Ori" finds Ori (Fate) before "Original Sin").
- Information rows: a film with an IMDb ID that has no playable stream and no outside link now answers with one row marked "ℹ Info only — does not play in Nuvio": the dated, sourced line from data/releases.json, or a subscription offer from JustWatch via TMDB (free-only mode). They are never counted as streams and never appear when anything plays.
- Search: a title word plus a credited person's full name or the year also finds a film ("Adunni Eniola Ajao", "Eniola Ajao Adunni", "Adunni 2026"). Every word must be accounted for, at least one by the film's own name; a lone first name never counts. Only searches that found nothing before can change; famous-title demotion still applies last. test/search-discovery.test.js pins that Nuvio's search screen (which asks every addon catalog with a "search" extra) finds films without IMDb/TMDB IDs, such as Adunni (snaija-yt-adunni-2026), under their existing IDs.
- Release information (data/releases.json, research/r56-watchlist-december.md): The Four in UK cinemas from 4 Dec 2026 (Nigeria 11 Dec); The Secret Lives of Baba Segi's Wives in UK cinemas from 11 Dec; Jagun Jagun 2 on Netflix from 4 Dec (UK availability not confirmed); Bestie in Nigerian cinemas from 16 Dec. Information only, never a stream.
- Unchanged (release gate research/r47-release-gate.js, against 0.25.0 at 1a1c6d1): titles 18,227, IDs, redirects (1,344), ID register, ID moves, links (38,547), every stream list for 24,014 film/episode requests under both settings, browse rows. Added: 7 information rows (4 default install, 3 with outside links on). Adunni (Mum's watchlist entry) and The Thin Line are not release entries (identity unconfirmed).

## 0.25.0
- Catalogue ID continuity (research/r46-id-continuity.md). Nuvio saves a film by its ID, so an ID now keeps opening the same film:
  - A rebuild keeps an entry's ID while it holds that entry's uploads (same channel and type), even when its name or year changes (Nomakueyo: a backup upload promoted after the channel deleted the parts used to turn snaija-yt-nomakueyo-2025 into -2026).
  - An ID no entry keeps redirects only when all its surviving uploads (or a frame-confirmed copy) are in exactly one entry. Split, ambiguous or uncertain cases get no redirect and are recorded for review.
  - No issued ID is reused for other uploads. data/id-registry.json records every ID (seeded from the committed history since 11/12 Nov 2026; earlier or never-committed IDs are not covered).
  - A rebuild stops before writing if an ID would disappear unaccounted; the register is written atomically, and a missing or damaged register stops a build or a data reload (previous data kept).
  - Redirects are served only while the target still holds the old film's uploads. A reply to an old saved ID keeps that ID, so Nuvio keeps the saved state and progress.
  - Covers the YouTube (scheduled and offline) and Dailymotion builds. Dailymotion is tested with sample data only, not against the live service. FaithStream unchanged.
- The 11 older merges without verified identity are separate again (research/r46c-older-redirects.md): 8 cast-based same-film groups removed, and the Muna Onye, Gidan Danger and Ana Barin Halak series merges stopped. Each old ID now opens exactly its own uploads. Titles 18,185 → 18,196, links unchanged (38,504), no upload lost.
- Series are no longer merged by name and episode lengths, and only frame-confirmed groups merge (a series needs every episode verified). Films keep the strict standard.
- Phase 2 (historical redirects) is a dry run only (research/r46-phase2-dryrun.md); none written. The 40 split cases stay review-only.

## 0.24.0
- Two rights-holder YouTube channels (research rounds 44 and 45; reports/channels-0.24.0.md): MRLATINTV (Bolaji Amusan, "Mr Latin") and Anike Ami TV (Anike Ami Studios).
- 120 new complete films: MRLATINTV 108 (10 joined from parts), Anike Ami TV 12 (Onte as one film of four chapters; Okiri Oko and Emi Kan in two parts). Frame check against all catalogue uploads in their runtime windows: no copies; nothing merged.
- Language from the film itself only: 17 Yoruba (Anike Ami 12; MRLATINTV 5). MRLATINTV has no channel language, so its other 103 films carry no language label.
- Held out: Anike Ami "Ajumobi" and "Maso Maro" (no production credit). Not listed: compilations, uploads under the film minimum, sketches, trailers; no Talongbemu series from the incomplete run.
- Kept separate: The Crown Prince part 2 / Whispers of Betrayal; Anike Ami "Onte" / Okiki Tv+ "Onte ( Stamp )".
- Nothing else changes: all 17,276 existing YouTube entries, IDs, aliases, streams and alternative uploads are identical. Tests: test/channels-0.24.test.js.

## 0.23.0
- Ten rights-holder YouTube channels added (research rounds 40 and 43; reports/channels-0.23.0.md). Found through two YouTube index sites (Vuma+, FilmFlux); owner named by the channel and confirmed by a second source. Yoruba first: Apankufor TV (Sanusi Izihaq), The Damilola Oni TV, SeilatTV (Seilat Adebowale); then Fespris TV (Iyabo Ojo), Bolaji Ogunmola TV, Tana Adelana TV, Sarian Martin TV, Uche Jombo TV, One And Two Films TV (Uchenna Mbunabo), BabarexTV (Nosa Rex).
- 266 new films (264 confirmed new by frame evidence, 2 uncertain) and 4 series with 53 episodes. 44 of the films are Yoruba. Every film's uploads were compared with all 41,851 hashed catalogue uploads and the other new channels (YouTube automatic frames at 25/50/75%; research/identity/r43-frames.json): no copy of any of them is in the catalogue, and none is shared between the new channels.
- Kept separate, not merged: Uche Jombo's "Salt & Honey" and "Bad Faith" each share one frame with another upload (Nigerian Movies Plus "Benita…", a Neptune3 episode). Same-name films are separate entries with their own IDs (e.g. Brotherly Love, Matters of the Heart, Gen Z School): frames show they are different films.
- Channel rules: Fespris "Concluding Part" is part 2 and "| S1 EPSn" uploads are Mama Gold Empire episodes (Agbako Twins left out: most episodes are under the episode floor); BabarexTV lists Oga Osas as one series of two seasons (complete-season compilations left out, "(Next to Last) Episode (13)" is episode 13), separates "Nosa Rex - <title>" films, leaves out skits and family videos and series with fewer than 2 episodes; Apankufor's numbered continuations are parts; Uche Jombo's Mystery Man 2 is a sequel. Scheduled premieres, live streams and trailers are not listed.
- Nothing else changes: all 17,003 existing YouTube entries, every ID, alias, stream and alternative upload, and the existing merges are identical.

## 0.22.7
- TMDB identity for channel uploads (reports/tmdb-identity-0.22.7.md and .json). All 100 catalogue entries that carried TMDB details through scripts/match-tmdb.js were audited against TMDB's own records (research/identity/tmdb-evidence.json): 54 confirmed and kept, 21 proven to be another film (details removed), 25 uncertain (details no longer imported).
- src/tmdb-identity.js and scripts/tmdb-identity.js: a TMDB record found by name is only a candidate. Its year, poster, synopsis, genres, running time and IMDb ID are imported (src/data.js) only when the uploader's own data and TMDB's record share a credited person, the synopsis or the producing company, and nothing rules it out (casts with no one in common, another director or production house, a release after the upload, a foreign production). Verdicts in data/tmdb-identity.json, recomputed by the nightly TMDB step, which now keeps TMDB's full record (credits included) with each candidate.
- Nothing else changes: no title added, removed, merged or renamed; all 35,069 links, all aliases and ID redirects, FaithStream, and the 0.22.6 Tubi identity verdicts are identical.
- Manual checks: scripts/tmdb-evidence.js (one-off TMDB record reader) and scripts/tmdb-live-check.js.

## 0.22.6
- Tubi matching integrity (reports/tubi-identity-0.22.6.md and .json). Every Tubi page was read for its own IMDb ID, country, year, cast, directors, synopsis and running time (research/identity/tubi-pages.json) and compared with the catalogue film it was on. Of 151 Tubi links on catalogue films: 80 were a different film and are removed (60 of the 63 found in 0.22.5, plus 20 more), 17 are uncertain and no longer attached, 53 are verified and kept, and 1 hand-added link is unchanged. *One Good Turn* (1996, US), shown as a film of its own, is removed.
- src/tubi-identity.js and scripts/tubi-identity.js: a Tubi link joins a catalogue film only with positive evidence (same IMDb ID, a credited person in common, or the same synopsis) and nothing against it (a different IMDb ID, a non-Nigerian/Ghanaian production for a Nollywood channel film, casts with no one in common). Name, name and year, or name and running time never attach one. src/data.js uses only these verdicts. Tubi titles are never merged with other films by name. Discovery (title-first and sitemap) stores Tubi's own page data and keeps only verified finds; proven-wrong finds are remembered in `rejected`.
- YouTube, FaithStream, Plex and Prime Video links are unchanged. Tubi links still appear only with "other free sources" switched on, and open Tubi; they do not play in Nuvio.
- Manual checks: scripts/tubi-pages.js (one-off Tubi page reader) and scripts/tubi-live-check.js.

## 0.22.5
- Okiki Tv+ duplicate audit (reports/okiki-duplicates-0.22.5.md and .json): all 585 suspected duplicate entries compared upload by upload (YouTube automatic frames at 25/50/75%, running time to the second, part structure, credited cast and synopsis from the upload titles and descriptions). 543 confirmed duplicates, 42 probable, 0 different films, 0 unresolved.
- The 543 confirmed duplicates are consolidated into 358 films (pinned same-film groups, evidence=frames). Each kept film keeps its own upload, year, cast and description; every upload of its copies is a backup stream; every other title is a search name; every old ID opens the kept film. Probable duplicates stay separate.
- Confirmed standard: every part of both entries matches with at least 2 distinctive frames within 10 bits and running times within 10 seconds (or all 3 frames within 2%), and the parts line up one to one. When the credits in the upload titles disagree, only all 3 frames and the same running time to the second confirm a match.
- Okiki Tv+ now lists 1,526 films (was 2,068). No YouTube stream lost: 34,866 served before and after.
- In Her Shoes (AFOREVO MAX TV) moved to the plain ID after AFOREVO STAGE deleted its other film of that name on 5 Dec; the old ID redirects. Tests updated for that and for Woman King (Okiki), now also holding its "Oba Ologbon" copy.
- Five old IDs that stopped opening after channels deleted uploads on 4–5 Dec now redirect to the surviving copy of the same film (earlier same-film groups whose kept upload was deleted, and Oosa (My Spirit) re-yeared by the refresh).
- Manual live check for the consolidations (scripts/okiki-live-check.js). The live merge check may run up to 4 hours (it now covers 1,096 absorbed entries).

## 0.22.4
- Requested Yoruba films audit (reports/yoruba-audit-0.22.4.md): the 15 titles on the family list checked against the full catalogue, every stored upload of the approved YouTube channels, FaithStream, Tubi and the discovery list. Two are in the catalogue (Adunni, Eniola Ajao's own 2026 upload; Ada Omo Daddy, Tubi app link); the other 13 have no complete free upload on any approved source (cinema releases now on Netflix, Prime Video or Kava, or not yet released).
- Okiki Tv+: the channel's music filter skipped any title naming Saheed Osupa or Pasuma, so 28 film uploads starring them never reached the catalogue. Titles that say "Yoruba Movie" are no longer skipped; music uploads still are. Frames show Okiki uploaded several of these films under two to four titles: 13 films, the other titles kept as backup streams and search names (8 pinned same-film groups).
- 50 uploads hidden behind a same-title film (Okiki Tv+ 46, APATATV+ 3, LibraTv 1) are separate films: no credited cast in common with the upload the entry holds, different running time, and no frame match in any of the 24 approved Yoruba channels. Each is now its own entry ("alone" in data/different-uploads.json). Two Okiki films uploaded twice under different titles are added once.
- Seven existing entries had taken their year from a hidden different film's title; their IDs follow the corrected year and the old IDs keep working (data/id-moves.json).
- Not changed: 585 existing Okiki Tv+ entries are frame-identical re-uploads of other entries under new titles. Listed in the audit for a separate decision.

## 0.22.3
- AFOREVO merge integrity audit (reports/aforevo-audit-0.22.3.md): 158 hidden same-title uploads, 506 merged entries and 2,040 same-channel alternate uploads checked against the two-distinctive-frame standard.
- 21 hidden AFOREVO STAGE uploads are confirmed copies of 19 films already in the catalogue on other channels (The Fake Fiancé, Love at War, Enemy in My Camp, ...): now backup streams of those films (data/different-uploads.json "alone", pinned same-film groups). No new catalogue entries.
- A new, longer upload with the same title no longer replaces the upload a film entry already holds (discovery keeps the previous build's choice).
- Nothing unmerged or removed: 48 merges and 298 alternates that fail the stricter standard show no evidence of different films and are listed for review.

## 0.22.2
- Entry IDs: when two films on different channels share a name and year, the second gets the next free suffix. Okiki Tv+'s "Woman King" (Yoruba, 221 min) had been given snaija-yt-woman-king-2026-2, which Nigerian Movies Plus's "Woman King: The Bald Maiden..." already held, so it was hidden; it is now snaija-yt-woman-king-2026-3.
- Same-film groups are pinned to the uploads they were verified on (data/same-film.json "pinned"; scripts/pin-same-film.js). An entry that later holds a different upload stays a separate film instead of becoming a wrong stream of another. This removes the 190-minute AFOREVO STAGE upload A92f0g4yhpk from In Her Shoes: AFOREVO STAGE gives several different films one plot-summary title, and only the longest keeps the entry, so the group set up for the 130-minute upload followed the entry ID onto a different film.
- scripts/same-film-drift.js: offline audit that every frame-matched group still matches on frames in the current uploads (503 of 504 members; the one that did not was In Her Shoes).
- FaithStream token-expiry test follows the fixed-quality streams the provider has returned since 29 Nov 2026 (it assumed an adaptive master playlist and stopped).

## 0.22.1
- Igbo labels: "Igbo movie" in an upload title is a regional label (most such films are in English), so it no longer makes a film Igbo; Igbo needs "Igbo language", "in Igbo", an Igbo film "subtitled in English", the film's own description, declared audio, or a cited source. Nollywoodpicturestv (15) and BTAtv (5) films labelled Igbo by title alone are English.
- Igbo-language films: two official channels added — PNATV (Play Network Africa, which acquired the rights to Living in Bondage, Rattlesnake and Glamour Girls) and Obi Emelonye TV (his own back catalogue). Living in Bondage (1992), Rattlesnake (1995) and Onye Ozi (2013) are Igbo on cited sources (channels.json titleLanguages); Glamour Girls, The Mirror Boy and The Calabash (26 episodes) are listed with the channel default.
- Films uploaded in numbered parts under one name are one film: Ali Nuhu's FKD films (Adamsy 1–3, Mujadala, Kuduri, Khusufi, Carbin Kwai, Madubin Dubawa 1–4, Ni Da Ke Mun Dace 1–4), Nkoli Nwa Nsukka "Season 1–20", and Saint Ossai / Oso Ossia / Diamond Ossai (one six-part film). "Alaqa S 3 Episoeasonde 11" is an Alaqa episode, not a film.

## 0.22.0
- Hausa/Kannywood: seven official channels added (Dan Hajiya Films Production, Zinariya Hausa TV, Muryar Hausa TV for Wata Shida, Mansurah Isah TV, M. Soja Concept, Bakan Gizo TV, El-Mustapha TV); channel-specific parsing for their numbering (Kashi/Zango, Hausa number words, "2.0" seasons, compilations and excerpts left out).
- AREWA24: drama series only (Dadin Kowa, Kwana Casa'in, Zabi Biyu, Littafi, So Sanadi, Badariyya, Duniyar Nan, Tashe). Talk, magazine, cooking, music, sports, kids and education programmes are not films or series and are no longer listed; Prefects (a Kenyan-Ugandan series dubbed into Hausa) is left out.
- Episodes uploaded in numbered pieces ("Dadin Kowa EPSD 10 Prt 1/2/3") are one episode streamed as "Part 1 of 3", … instead of one piece with the others shown as "Another upload"; Dadin Kowa's early season is complete again.
- Language labels: channels of English-language Igbo-region producers are English (their uploads declare English audio); Igbo is listed only where a film's own title, description or declared audio says so. Ali Nuhu (FKD Production) is Hausa. Making-of uploads left out.

## 0.20.0
- Cross-channel re-uploads between Nigerian Movies Plus and AFOREVO STAGE / AFOREVO MAX (same distributor): all three channels re-hashed with one frame method; 62 confirmed films consolidated (39 same film, 23 different cuts), 125 alternative streams added. Both matching frames must be distinctive (not generic footage).
- The cross-channel class rule is in scripts/frames.js and tested.

## 0.19.0
- Nigerian Movies Plus: films identified by short name + subtitle (channels.json subtitleIdentity); a part 2 with a new subtitle joins the part 1 uploaded closest in time; a "2" with no part 1 is a sequel. All 669 missing full-length uploads recovered; no incomplete entries left on the channel.
- Re-titled uploads on the channel checked with frames, posters and credited casts; 14 confirmed duplicates merged as alternative streams.
- Renamed entries keep their previous IDs when their first upload is the same; the 4 that change redirect.

## 0.18.0
- Same-channel alternates (1,660) classified with frames, posters, credited casts and runtimes (scripts/classify-alternates.js).
- Uploads confirmed as different films (credited casts do not overlap) separated; films mixing two productions rebuilt per production by upload date (Secret of Wealth, Game of Love, My Daughter's Love, Love and Betrayal).
- Title parsing: part/season/episode markers in braces, brackets and "(Full Season N)", "Chapter N", Hausa "Kashi Na"/"Zango Na 1B", part numbers after a dash or "|", season finales as last parts, "Final ..." sequels, sequel numbers, behind-the-scenes uploads kept apart, complete uploads preferred over gapped part sets. 265 previously dropped uploads now in the catalogue; no video lost.
- Old entry IDs replaced by the re-parse redirect to their new entry (data/id-moves.json).

## 0.17.0
- Legacy same-name merges audited (232 film merges): none confirmed by frames; all reversed, every video ID kept, each restored film returns only its own streams (reports/legacy-restore.json).
- Uploads are no longer merged by name, running time, synopsis or year: only confirmed groups in data/same-film.json merge them. Catalogue records (IMDb, TMDB, Tubi) still match each other as before.
- The frame rule in one tested module (scripts/frames.js); merge reasons logged (data.mergeLog).

## 0.16.1
- Merged films verified end to end (scripts/merge-audit.js; reports/merge-audit.json): every absorbed upload is kept and returned by the stream endpoint.
- Each frame-matched entry must match the kept entry directly (5 entries linked only through a third upload are no longer merged that way; 422 merged).
- Merging carries aliases, cast, genres and the earlier year through chained merges (an old title was unsearchable after a name merge).
- /health reports the deployed git commit.
- Regression tests for merged films (tests/merge.test.js).

## 0.16.0
- Identity audit: re-titled AFOREVO STAGE / MAX re-uploads confirmed by identical video frames merged as alternative streams (data/same-film.json); different films with coincidental runtimes kept apart.
- "Same distributor" is no longer merge evidence; Okiki Tv+ / Premium pairs decided individually (5 same film, Ajele different, 2 undetermined kept apart).
- Main language from evidence only (title, the film's own description, declared Yoruba/Hausa/Igbo audio, single-language channel); otherwise "unconfirmed".
- Short numbered parts (12–20 min) fill gaps in multi-part films; incomplete-film audit script (reports/incomplete.json).
- Cooking show and a tour vlog removed.

## 0.15.0
- Audit of the 0.13/0.14 channel additions (reports/audit.md): music, events, talk shows and leftover part numbers removed; typo and spacing duplicates merged.
- Stricter matching across channels (runtime within 3 min/3% unless cast or synopsis agree); same-distributor re-uploads merged as alternative streams.
- Language counted once per film (primary) from title phrases; overlapping "available in" counts shown separately.
- Teco Benson TV added.

## 0.14.0
- Amart Entertainment (Kannywood), Okiki Tv+ (Yoruba) and Lancelot Imasuen TV added; KAPTV disabled (no films).

## 0.13.0
- Series recovery: 12–20 min episodes, slash-separated and 'Episode EP12' titles; talk shows filtered (wapTV, FAAN TV, NdaniTV, REDTV).
- Films with parts never uploaded are flagged and labelled incomplete, not counted as playable.
- Part joining rules per channel (Kannywood volumes, numbered halves, 'Final' parts, episodic uploads).
- 6 more official channels (Royal Arts TV, AFOREVO MAX TV, AFOREVO TV, Sani Danja TV, MOUNTZIONFILMS, The Philm Republic).
- Fix: YouTube quota errors no longer drop channels added by handle.

## 0.12.0
- 34 official rights-holder YouTube channels added after credit-by-credit research (Kannywood, Yoruba, Igbo/English, Edo, series studios), with per-channel rules that keep films and episodes only (seriesOnly, minEpisodes, skip, maxMinutes).
- Five impostor channel matches disabled.
- FaithStream: cast and keywords used to recognise Nigerian films; Harmony Deal and Breaking Point added.
- Kannywood DVD-volume uploads (1&2, 3&4) grouped as parts of one film.
- Edo language label.
- Coverage report: by source and gains against a stored baseline.

## 0.11.0
- Second independent provider for FaithStream films: the producer's own YouTube channel (Damilola Mike-Bamiloye, Mount Zion), with rules that leave out its livestreams, trailers and talk shows. 12 films now play from two independent providers.
- FaithStream running times read from the playlists (the catalogue has none), so titles can be matched across providers; series match by episode lengths.
- FaithStream fragments under 40 minutes are no longer offered as films.
- Coverage report: one population (all catalogue films); same-provider vs several YouTube channels vs independent providers; Nuvio device tests recorded separately.

## 0.10.1
- FaithStream: fixed-quality streams (≤1080p and ~480p) so films over an hour keep playing after the playlist token expires.
- Stricter merge evidence (name + runtime or both years).
- CLI stream checks allow a cold start.

## 0.10.0 — 29 Nov 2026

- Stream validation beyond HTTP 200 (`src/engine/validate.js`): HLS master → variant → first and middle segment
  (MPEG-TS / fMP4 bytes), DRM and AES-128 key detection; files checked by their first bytes (MP4/WebM/MKV) and
  range support; link expiry read from tokens.
- Engine: providers with `validate: true` (FaithStream) drop links that fail the check, so the next upload moves up;
  results are never cached within 20 minutes of a link's expiry.
- Matching: sequel numbers must agree ("Stranded" ≠ "Stranded 2", roman numerals and words too); apostrophes ignored;
  "S2 EP6" style episodes; regression suite (`test/matching.test.js`).
- Playable coverage report (`scripts/coverage.js` → reports/coverage.md): films/episodes with a working stream,
  2+ independent sources, stability across repeated checks, provider failure rates. Full nightly stream check of
  every live-provider title (`scripts/check-live.js` → data/live-health.json), inside the existing nightly job.
- `node test.js` shows per-stream results: PLAYABLE/NOT PLAYABLE, qualities, duration, format, expiry, check chain.

## 0.9.0 — 17 Nov 2026

- Live provider engine: `config/providers.js` (enable/disable, base-URL fallbacks, headers, rate limits, credentials by env name),
  `src/engine/http.js` (cookie jar, redirect tracking, retries, timeouts, media probe), `matcher.js` (catalogue → Cinemeta → TMDB
  resolution; tag stripping, Part/Season/Episode detection, ±1 year), `streamBuilder.js` (Nuvio stream schema with headers,
  parts kept together), `index.js` (parallel providers, 8 s each, caching, pausing failing providers).
- Providers: Internet Archive (open-licence, Nigeria-tagged items only) and Wikimedia Commons; `_template.js` reference provider.
- `node test.js "<title>" | <imdb id>` CLI; `/providers` status endpoint; nightly `Live providers` workflow with a report.

## 0.8.0 (15 Nov 2026)

- Everything plays inside Nuvio by default: YouTube films play in Nuvio's own player again (the viewer's choice; Nuvio's built-in YouTube support is not allowed by YouTube's terms, which the settings page says). Tubi, Plex and Prime Video links (they open other apps) and the "Open in the YouTube app" fallback are off by default; both remain optional in the settings.
- Link test title removed.

## 0.7.0 (15 Nov 2026)

- YouTube playback follows YouTube's terms by default: YouTube films open in the YouTube app (YouTube's own player and adverts). Nuvio has no YouTube player: its sideloaded builds fetch the video file themselves and its store builds open YouTube, so that is the compliant route. Nuvio's in-app playback remains an opt-in setting, labelled as not allowed by YouTube's terms.
- Free UK services as sources: films listed on Tubi and Plex in the UK open on the film's own page in that service's app. Links that would only open a search or TMDB's page are no longer shown; Dailymotion (no Fire TV app) stays hidden.
- Tubi: every Nigerian/African collection found on Tubi UK is read, and films the UK catalogue data lists on Tubi are looked up on Tubi's search so the link opens the film.
- Plex: films listed on Plex in the UK get their watch.plex.tv page, confirmed from London (scripts/resolve-app-links.js).
- Setting: "Other free sources" (on by default).
- Report and live check count non-YouTube sources and fail on any stream that would open a search page.

## 0.6.0 (15 Nov 2026)

- Backup streams: other uploads of the same film part or episode on a channel, and a complete-film upload next to the parts, are kept as extra stream options (only when the length matches). Before, they were thrown away, and a complete upload was wrongly shown as "Part 1".
- Fallback: every title with a YouTube stream also lists "Open in the YouTube app" after all in-app options.
- Setting: YouTube films can play in Nuvio's player (default) or open in the YouTube app (YouTube's own player and adverts, as YouTube's terms require).
- Playback test page served by the addon (/playtest). YouTube asks GitHub's servers to sign in ("confirm you're not a bot") for every video, so the nightly playback test runs as a 30-video canary and never marks streams broken on that basis.

## 0.5.0 (15 Nov 2026)

- Real YouTube stream health instead of "it was in last night's listing": every video is checked nightly through the official Data API (deleted, private, still processing, blocked in the UK, embedding not allowed, age-restricted), with verified HD/SD and duration.
- Separate playback test: a rolling batch of videos is played muted in YouTube's official embedded player each night; "played", "failed" (video fault) and "inconclusive" (test-server problem) are kept apart from API status.
- Failing videos are hidden, never deleted: re-checked every night and restored when they pass. A title with no working stream left is hidden until one returns.
- Stream order: confirmed playing → available per API → HD before SD; a film's parts from one channel stay together and the option is ranked by its weakest part.
- Stream text says which: "✓ played in YouTube's player 2 days ago" or "available on YouTube, not yet play-tested".
- Nightly report: stream health section.
- Duplicate matching fixed: same-named uploads from different channels are merged only when their running times match (within 5% or 4 minutes, 15% with a shared actor). The old year rule merged about 135 pairs of different films that share a name; those are now separate titles, so a stream is never for the wrong film.

## 0.4.0 (14 Nov 2026)

- Catalogue clean-up: removed three wrongly matched YouTube channels (a meditation channel, a Congolese channel and an actress's vlog); livestreams, talk shows, masterclasses, recaps and clips under 30 minutes no longer appear as films.
- Better names: clickbait ("Don't leave YouTube without watching…"), cast lists, bracketed names and channel labels are stripped from titles.
- Films uploaded in parts are one title (e.g. "Amare", parts 1–2); Hausa "Zango/Kashi" numbering and French "Saison/Épisode" are read as seasons and episodes; split shows ("Aiyetoro" / "Aiyetoro Town") are merged.
- AREWA24's Hausa drama series are now series with episodes.
- Rows open on the newest titles; genres and story descriptions are filled in; credits and "subscribe" text removed.
- Streams show HD/SD (once YouTube reports it), running time, part and channel.
- Settings page (/configure): choose languages and extra rows; the choice is carried in the install link.
- Empty rows and the diagnostics row are hidden; daily end-to-end check of the live addon.

Versions follow semantic versioning. Each release passes `npm test` and `node scripts/report.js --gate`.

## 0.3.0 (2026-11-12)

- In-app only by default: a stream is shown only if it plays inside Nuvio's own player. External links
  (browser, Netflix/Tubi/Plex apps, Dailymotion pages) are no longer shown, and titles without an in-app
  stream leave the rows. Coverage reports count in-app streams only. `SELECT_NAIJA_IN_APP_ONLY=0` restores links.
- Owner-authorised Dailymotion playback: when a channel owner supplies a Partner API key with the "Generate
  Stream URLs" permission, their films play in Nuvio from permanent stream addresses Dailymotion issues for
  the owner (no IP lock, no expiry). Ready for Extra Nolly TV and YORUBAWOOD; inactive until they agree.
- Research: source register with in-app playability and authorisation checks (`research/SOURCES.md`),
  research probes and a playback test that can run through the London check point.

## 0.2.1 (2026-11-11)

- Free only by default: subscription and rental links are hidden, so every title shown can be watched
  without a paid service (Tubi, Plex, Prime Video's free section, BBC iPlayer, Channel 4, Filmzie).
  `SELECT_NAIJA_FREE_ONLY=0` shows paid services again.
- Netflix links open the film itself (Netflix IDs from Wikidata) instead of a search.

## 0.2.0 (2026-11-11)

- Nightly discovery of Nigerian films and series watchable in the UK (TMDB, UK data from JustWatch):
  224 titles on the first run (Prime Video, Netflix, Tubi, Plex, Filmzie, MUBI, BBC iPlayer and more).
- Seed list for titles TMDB's country and language filters miss.
- New providers: Prime Video, Filmzie, and a catch-all for other UK services (named by TMDB).
- Netflix, Prime Video and Tubi links open that service's search for the title.

## 0.1.1 (2026-11-11)

- Fully hands-off checking: the nightly run now checks provider links too, using JustWatch's UK data
  (via TMDB) to catch titles that aren't available in the UK. No computer needs to be on.
- The UK check from Fortune's PC is now an optional extra; a UK result from the last 7 days wins.
- Links whose UK availability can't be confirmed are labelled in Nuvio and ranked after confirmed ones.

## 0.1.0 (2026-11-11)

- Provider pages only count as verified when checked from a UK connection (first GitHub run passed
  Tubi from the US while the UK showed "Content unavailable"). UK check point: `scripts/verify-uk.ps1`.
- Addon server with no dependencies: manifest, catalogue rows by language with filters and paging,
  accent-insensitive search, detail pages for Select Naija IDs, streams for IMDb and Select Naija IDs.
- Three resolver layers: TMDB/JustWatch UK offers, provider index, verified direct files.
- Verifier with link states, provider "unavailable" detection, redirect resolution, provider scoring.
- Coverage report, release gate, nightly verification and test workflows.
- Setup script for a dedicated Oracle Micro server.
- Seed data: two documentaries and one diagnostic test title. The catalogue grows from v0.2.
- Release gate for 0.1.0 passed 2026-11-11: custom-ID title, its detail page and in-app playback
  confirmed on the Fire TV through the Select Naija AIOStreams config. External links confirmed in
  Nuvio (iPhone, 2026-11-10) through the same config.
- Hosted on its own Oracle E2.1.Micro server (Frankfurt, AD 2), network select-naija-vcn,
  address select-naija.92-5-24-2.sslip.io. Nothing shared with Select DE.
