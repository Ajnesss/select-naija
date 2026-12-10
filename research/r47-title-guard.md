# Round 47 — famous-title guard (0.26.0, not deployed)

## Problem
Mum searches her watchlist by name. Several famous titles returned a different film:
- "Oversabi Aunty" → Sálọ́yá (an Okiki Tv+ copy once titled Oversabi Aunty, frame-merged into Sálọ́yá).
- "Orisa", "Warlord", "Jagun Jagun" → Okiki Tv+ uploads with other casts.
- "Bestie" → Ogun Ogo (an Okiki copy once titled Bestie).

The existing TMDB identity check only compared an upload with TMDB films of the same year (±1), so a 2025 "Orisa" upload was never compared with the 2023 film.

## What changed
- `data/releases.json` holds 14 hand-verified notable releases (cast, dates, runtime, sources, UK offers seen on a dated source). Adunni and The Thin Line are excluded because their identity is unconfirmed.
- `src/title-guard.js` and `scripts/title-guard.js` produce `data/title-guard.json`:
  - 43 comparisons: older 11, different 8, unconfirmed 5, matches 1, unverifiable 18 (release has no credits on file).
  - 15 entries are affected:
    - 12 get a note and are listed last under the famous name: 7 "not the film", 5 "not confirmed".
    - 3 have a hidden alternative name: Sálọ́yá/"Oversabi Aunty", Ogun Ogo/"Bestie", The Last Call/"Gangs of Lagos".
- Search:
  - A release comes first when its name is searched.
  - Whole words rank above parts of words.
  - Guarded entries are listed last under the famous name only.
- Information rows (marked ℹ) appear only when nothing plays and nothing opens.

## Ada Omo Daddy: local vs live
This was not a data fault. `buildStreams()` defaults to `apps = true` (outside links on), but the server's default install has `apps: false`. My earlier audit called `buildStreams` without settings, so it saw the Tubi link; Mum's default install never gets it.

Fix:
- The default install now shows an information row: "Where to watch: Tubi (free, UK, checked 2026-12-07) — does not play in Nuvio".
- Tests pin both settings.
- The function default is unchanged, because tests and audit scripts rely on it.

## Release gate (research/r47-release-gate.js; base = main ac9f143)
- Identical:
  - titles 18,202;
  - ID set;
  - redirect map (1,343);
  - `data/id-registry.json`;
  - `data/id-moves.json`;
  - links 38,511.
- Stream lists for 23,989 requests under both settings: 0 changed.
  - In-app streams: 36,713 (outside links off); 36,713 + 198 outside links (on).
- Browse rows: 0 changed.
- Added:
  - 4 information rows (default install), 3 (outside links on).
  - 9 release pages answer by IMDb ID.
- Own-name search, sampled over 2,293 films: in the top 10 before 2,293, after 2,292. The one change is intended: Okiki's "Jagun Jagun" (2026), now last under that name.
- Tests: 254/254 (12 new in `test/title-guard.test.js`).

## Not done / needs approval
- Re-running `scripts/title-guard.js` after each rebuild means adding a step to the existing nightly workflow. Until then, new uploads are not guarded. A stale file cannot mislabel: verdicts apply only while the entry's name is unchanged.
- 18 comparisons are unverifiable: the catalogue releases have no credits on file. Examples are Okiki's "King of Boys", "To Kill a Monkey" and "Far From Home". They need TMDB credits (the server's key) in the nightly run.
- Releases without an IMDb ID (The Four, Bestie 2026, Baba Segi, King Kosoko, Eleko) are not listed in search. They would need new IDs.
- Display names are unchanged. Proposed: "Title · Channel" for guarded entries, and Okiki entries named after their own non-borrowed upload title (e.g. "Timeless Love" is really Oko Orun).
