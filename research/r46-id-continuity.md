# Round 46 — Catalogue ID continuity (investigation and proposal; nothing changed)

6 December 2026. Read-only investigation. No data, rules, providers, streams, IDs or deployment changed.
Reproduction tests: now part of `npm test` as `test/id-continuity.test.js` (Phase 1). Originally: 1 passes = documented the old
behaviour, 4 fail = the required behaviour).

## 1. The Nomakueyo path, exactly

Sylvester Uwadiae TV uploads (from `data/youtube-videos.json`):

| Upload | Title | Length | Uploaded |
|---|---|---|---|
| MkwF_OULbGA, q4JEi2S5mDc, D0Or3O33vCo | NOMAKUEYO [PART 1/2/3] - LATEST BENIN MOVIES 2025 | 48+41+32 min | 18–21 Jul 2025 |
| 1WJEde4lZ0o | NOMAKUEYO [2IN1] LATEST BENIN MOVIES 2025 | 115 min | 25 Dec 2025 |
| S_Oz7c1mHVs | NOMAKUEYO [COMPLETE BENIN MOVIE] | 115 min | 2 Dec 2026 |

1. `.github/workflows/youtube-health.yml` (every 4 h) runs `node scripts/discover-youtube.js` → `main()`, which
   re-reads each approved channel's uploads and rebuilds **all** of `data/youtube.json` from scratch.
2. Per channel it calls `buildTitles()` in `scripts/discover-dailymotion.js`. The ID is computed fresh every run:
   `id = snaija-yt-${slugify(name)}-${year}` (line ~755), where `year` is a year written in an upload title, or else
   **the upload year of the entry's first part**.
3. Before: the three parts said "2025" → `snaija-yt-nomakueyo-2025`; S_Oz7c1mHVs was attached as its
   "complete film" backup (`alternates`, same name, same total length). The 2IN1 upload parsed to a different name and
   was a separate entry, `snaija-yt-nomakueyo-latest-benin-movies-2025-2025`.
4. The channel removed the three parts and the 2IN1 upload. The only upload left, S_Oz7c1mHVs, has no year in its
   title, so the year became its upload year, 2026 → `snaija-yt-nomakueyo-2026`.
5. `keepPrimary` (discover-youtube.js line 167) only decides which of several uploads of the *same part* stays primary.
   Nothing carries the previous ID. The only ID-keeping code (lines ~218–229) is limited to channels marked
   `subtitleIdentity` (Nigerian Movies Plus).
6. `uniqueIds()` then gives -2/-3 suffixes in channel order, and the file is written. Nothing writes
   `data/id-moves.json`; that file is only written by hand with `scripts/id-moves.js`.
7. The server reloads data and `snaija-yt-nomakueyo-2025` returns 404 from `/meta` and no streams.

Frames: S_Oz7c1mHVs and the 2IN1 upload have identical runtimes (6,895 s) but only 1 close frame and 1 far frame,
so they are **uncertain**. The 2IN1 ID must not be redirected. The 2025 ID can be: S_Oz7c1mHVs was that entry's own
backup stream.

## 2. Every code path that can change, merge or reuse an ID

| # | Where | What happens | Stable? |
|---|---|---|---|
| A | `scripts/discover-dailymotion.js` `buildTitles()` (YouTube and Dailymotion) | ID = name slug + year; year from title or **first part's upload date**. It changes whenever the name parse changes (a new channel rule, the uploader renames a video), the primary upload changes (promotion, as above), or parts regroup. | No |
| B | same file, "lone high part number" fix-up (~line 788) | renames, e.g. "Cloud" part 9 → "Cloud 9"; the ID is recomputed | No |
| C | same file, same name and year twice on one channel | suffix by build order | No |
| D | `scripts/discover-youtube.js` `uniqueIds()` | cross-channel -2/-3 suffix by order; when the first film disappears, "-2" becomes the base ID, and a later film can receive an ID a different film had before | No |
| E | `scripts/discover-youtube.js` subtitleIdentity block | keeps the ID when the first upload is unchanged; **NMP only** | Yes, NMP only |
| F | `scripts/discover-dailymotion.js` `main()` (nightly) | same as A–C; has no keepPrimary at all | No |
| G | `scripts/discover-faithstream.js` (providers-live, daily) | ID = normalised name; a renamed film gets a new ID | No |
| H | `src/data.js` load: `data/same-film.json` groups, same-name merges (`sameWork`) | absorbed IDs are aliased to the kept entry, **recomputed every load** | Yes while the merge holds |
| I | `src/data.js` load: `data/id-moves.json` | old → new redirect if the old ID is not live and the target exists (276 entries, written by hand) | Yes, but manual only |
| J | `src/data.js` load: FaithStream title matched to a catalogue title by name + year/runtime | the provider is added to the catalogue title; the `snaija-fs-*` ID gets **no alias** | No |
| K | `src/data.js` Tubi / TMDB entries | `snaija-tubi-<tubiId>`, `tt…`: IDs from the source's own ID | Yes |

Which jobs write IDs: `youtube-health.yml` (5×/day) and `verify.yml` (nightly) run discover-youtube.js;
`verify.yml` runs discover-dailymotion.js; `providers-live.yml` runs discover-faithstream.js; releases run `--reparse`.

## 3. How Nuvio resolves saved items (read from Nuvio's source, tapframe/NuvioStreaming @46f9db6; not device-tested)

- Library: `LibraryItem(id, type, name, poster, …, addonBaseUrl)` (`features/library/LibraryModels.kt`), saved from
  `meta.id`. Opening it calls `/meta/{type}/{id}.json` on the add-ons that claim the ID prefix
  (`features/details/MetaDetailsRepository.kt`, `tryFetchMeta`). No redirects, no aliases: **only the stored ID**.
- "Saved" heart: `LibraryRepository.isSaved(meta.id, meta.type)` (`MetaDetailsScreen.kt:526`), the ID **in the reply**.
- Watch progress / continue watching: keyed on `parentMetaId` (= meta ID) plus video ID
  (`features/watchprogress/WatchProgressModels.kt`).

Consequences:
- An ID that returns 404 leaves a dead item in the parent's library: it shows the stored name and poster but won't open.
- Our aliases do work for opening (`metaFor` and `buildStreams` follow `data.alias`), but `metaFor` replies with
  the **new** ID. Nuvio then shows the film as "not saved" and records progress under the new ID, so resume is lost.
  The reply should echo the ID that was asked for.
- The 15-film watchlist is not affected: those films are not in the catalogue, so no IDs are saved for them.
  `data/device-playback.json` stores names, not IDs.

## 4. What has already happened (every snapshot of youtube.json and dailymotion.json, 12 Nov – 6 Dec, 158 commits)

| | IDs |
|---|---|
| IDs ever written | 33,677 |
| Live now | 17,822 |
| Resolve through an alias or id-moves | 1,356 |
| **Do not resolve** | **14,499** |

Unresolved, classified by where the old entry's own uploads are now (upload identity only, never names):

| Class | IDs | Lived ≥1 day | Last seen on/after 16 Nov | Safe repair? |
|---|---|---|---|---|
| R1. All its uploads are in one live entry | 10,194 | 1,620 | 437 | Yes: redirect (the same streams the parent had) |
| R2. Surviving uploads in one live entry, the rest removed (incl. **Nomakueyo 2025**) | 39 | 10 | 12 | Yes, if the survivor was the old entry's primary or backup |
| R3. Uploads split across several entries (mostly "Season" uploads split into "5-6", "7-8 Final") | 48 | 2 | 48 | Review: redirect to the entry with the old part 1 / episode 1 |
| R4. Target entry's ID earlier held other uploads | 61 | 10 | 7 | Review (see reuse below) |
| R5. No upload survives anywhere (the channel removed the film) | 4,157 | 2,379 | 2,115 | No redirect; the film is not there. Option: an "unavailable" reply instead of 404 |

- 8,142 of the lost IDs disappeared in one run, the 12 Nov nightly, when that day's rule changes reached
  production through the scheduled job. Most lived for under a day.
- **ID reuse (the more dangerous case): 42 live IDs** now hold uploads that share nothing with an earlier version of
  the same ID. A parent who saved one may now open a different film. Examples: `snaija-yt-woman-king-2026-2`, which
  alternated between films for several days; AFOREVO STAGE plot-summary titles; `snaija-yt-amaka-2023`. Some may be
  the same film re-uploaded; each needs a frame check before anything moves.
- `data/id-moves.json`: 2 redirects point at IDs that no longer exist (`gari-ya-waye-2014`,
  `shirin-h-hip-hop-…-2018`).
- `data/same-film.json`: 6 verified groups name only IDs whose films were removed (harmless now).
- FaithStream: IDs are name-based, and an entry absorbed into a catalogue title (J) gets no alias. This affects the
  one device-tested film family only if FaithStream renames it.
- We cannot know which IDs parents actually saved: Nuvio's library is stored on the device. The server's access log
  (requests to `/meta/…` answered 404) would show it, but the workspace has no access to the server. Worth checking
  on the server before the migration.

## 5. Proposed permanent rule

**An ID belongs to a film, and the film is known by its uploads.** Names, slugs and years only create *new* IDs. They
never decide which existing ID a film keeps or where an old ID points.

1. **Keep the ID (preferred).** When rebuilding, a new entry inherits the previous build's ID if it holds that
   entry's primary upload, or failing that one of its backup uploads (parts or alternates). It must be the same
   channel and the same type. Uploads listed in `data/different-uploads.json` never count. If two old IDs claim one
   entry, the one whose primary (part 1 / episode 1) it uses wins; the other gets a redirect. If one old entry splits,
   the piece holding its part 1 keeps the ID. This generalises the NMP-only block (E) to every channel, YouTube and
   Dailymotion.
2. **Redirect when a new ID is unavoidable.** An old ID that is not inherited, but whose own uploads now sit in
   exactly one entry, gets an `id-moves` record written by the build itself (append-only, never removed). No shared
   upload → no redirect: not on title, not on runtime, not on a single frame.
3. **Never reuse an ID.** A new registry (`data/id-registry.json`, append-only) records every ID ever issued with its
   anchor uploads. A fresh ID that is already registered to other uploads gets the next free suffix. This stops the
   "-2 becomes the base" and Woman King cases.
4. **Redirects are checked at load.** `src/data.js` follows a redirect only if the target still holds at least one
   anchor upload of the old ID. Otherwise it returns 404 rather than a wrong film. Chains are followed (as now),
   cycles stopped, and a live ID is never overridden.
5. **The reply keeps the requested ID.** When `/meta` or `/stream` resolves an old ID, the reply carries the ID that
   was asked for (`meta.id`, and series video IDs `oldId:s:e`), so Nuvio keeps the heart and resume on the saved item.

Interaction with the hard cases:
- **Sequels** ("X 2"): different uploads, so no inheritance and no redirect.
- **Different films with the same name** (Ajumobi ×2, Ado Agbara ×2): no shared uploads, so separate IDs; rule 3
  stops either taking the other's old ID.
- **Uncertain identity** (Nomakueyo 2IN1, Anike Ami / Okiki "Onte"): no shared upload, so nothing happens.
  Frame-confirmed groups in `same-film.json` keep working through load-time aliases.
- **Backup attached by name and length** (the weak link): rule 2 uses only uploads the old entry actually offered as
  its own streams, so a redirect never shows anything the parent wasn't already being offered under that saved film.
  Known-wrong pairs (`different-uploads.json`) are excluded.

## 6. Files and functions

| File | Function | Change |
|---|---|---|
| `scripts/id-continuity.js` (new) | `carryIds(previousTitles, nextTitles, { registry, different })` → `{ titles, moves, registry }` | rules 1–3, pure function |
| `scripts/discover-youtube.js` | `main()` (both API and `--reparse` paths), `uniqueIds()` | call `carryIds` before `uniqueIds`; replace the NMP-only block; `uniqueIds` treats inherited and registered IDs as taken |
| `scripts/discover-dailymotion.js` | `main()` | same call for Dailymotion |
| `scripts/id-moves.js` | — | kept for manual use; becomes the migration tool's base |
| `src/data.js` | `loadData()` id-moves block (~line 480) | rule 4 check against `id-registry.json` |
| `src/catalog.js` | `metaFor()` | rule 5 echo |
| `src/streams.js` | `buildStreams()` | already resolves `rid:rest`; keep, test the echo |
| `data/id-registry.json`, `data/id-moves.json` | — | migration (below) |
| FaithStream (`src/data.js` J, `discover-faithstream.js` G) | — | **not changed** (provider boundary). Option for a separate decision: alias an absorbed `snaija-fs-*` ID to the title that absorbed it. |

## 7. Regression tests

1. Nomakueyo promotion: parts removed, backup promoted → the entry keeps `snaija-yt-nomakueyo-2025` (rule 1).
2. Saved-ID resolution after a forced new ID: `/meta` and `/stream` for the old ID return the film and S_Oz7c1mHVs (rule 2).
3. The reply echoes the requested ID for movies; for series, video IDs carry the old ID (rule 5).
4. The 2IN1 entry (no shared upload; frames uncertain) gets no redirect.
5. Sequel: "X" and "X 2" with different uploads stay apart; removing "X" never redirects to "X 2".
6. Same name, different films, different channels: removing the first does not move "-2" to the base ID, and the
   base ID is not reused (rule 3).
7. Split: a "Season" upload set split into "5-6" → the old ID stays with the part-1 piece; the other piece is new.
8. Merge: two old entries joined into one → one inherits, the other redirects.
9. Redirect validation: an id-moves target that no longer holds an anchor upload → 404, not a different film.
10. An upload in `different-uploads.json` never carries an ID or a redirect.
11. A whole-build invariant (runs on every scheduled rebuild through `npm test`): every ID in the previous
    `youtube.json` is still live, redirected, or recorded as removed with none of its uploads left. The job fails
    instead of publishing silent losses.
12. Reruns are stable: building twice from the same uploads gives identical IDs.

Tests 1–4 are already written as the reproduction (4 fail today, as expected).

## 8. Safest implementation plan

**Phase 1 — code, no data migration (one release).**
- Add the module and tests above, wired into the two discovery scripts and the load/meta code.
- Behaviour from then on: IDs stop drifting, and new redirects are written automatically.
- Start `id-registry.json` from the current build: every live ID with its uploads.
- The rebuild must produce a byte-identical `youtube.json` for today's uploads (no existing ID changes), checked
  before release. That proves Phase 1 doesn't move anything.
- After release, run one scheduled health job under watch and confirm the invariant (test 11) holds.

**Phase 2 — reviewed migration (additions only).**
- A dry-run script builds proposed redirects from the git history snapshots for R1 (10,194) and R2 (39), using the
  upload-identity rule only. It also backfills `id-registry.json` with every historical ID and its anchor uploads.
- Output for your review, before anything is written: counts, every Nomakueyo-type case, and a sample per channel.
- The migration only *adds* entries to `id-moves.json` and `id-registry.json`. No live ID changes; no entry, stream
  or alternative upload is touched.
- R3 (48 split) and R4 (61 reused target): redirect to the part-1 / episode-1 holder only after a per-case look.
- R5 (4,157 removed films): no redirect. Optional later: an "unavailable" meta in place of 404, so the library item
  explains itself.
- 42 reused live IDs: frame check each; nothing moves without a confirmed result.
- Fix the 2 dangling id-moves targets by upload identity.
- Verify on live endpoints with a sample of old IDs (including `snaija-yt-nomakueyo-2025`). Device behaviour stays
  untested until you check it in Nuvio.

**Boundaries kept:** no new recurring jobs (the existing jobs just stop dropping IDs), no provider or FaithStream
change, the 0.24.0 entries untouched (Phase 1 must leave every current ID as it is).
