# 0.22.3 AFOREVO merge integrity audit

Per-upload and per-merge evidence: reports/aforevo-audit-0.22.3.json. Frames: research/identity (all stored hash
sets; r40-frames.json hashed the 33 uploads that had none).

## Standard (unchanged)

scripts/frames.js. Same film: 2+ of 3 automatic frames within 10 bits, runtime within 2% (2–5%: different cut).
Merges also need 2+ distinctive frames (a frame within 10 bits of frames of 4+ other films is generic) and no
conflicting credited cast. Different film: conflicting credited cast, or a confirmed copy of a different catalogue
film. Applied with two corrections to how it was measured, neither of which loosens it:
- Hashes are compared only within one method: hash-channel-frames.py crops a fixed 12.5% top and bottom, the evidence
  scripts trim black bars; across methods the same film can look different.
- "Other films" for the generic test excludes uploads that are copies of the film being judged (the same film on
  several channels made its own distinctive scenes look generic; 116 merges were "generic-only" before, 48 after).

Frames differing is not evidence of a different film when lengths differ: frames sit at 25/50/75% of each upload, so
two cuts of one film are sampled at different moments. AFOREVO STAGE descriptions and tags are channel boilerplate
(no cast), so most AFOREVO pairs cannot be shown to be different films.

## 1. Hidden uploads (158 on 4 Dec; 155 on 3 Dec — three uploaded since)

Uploads of 40+ minutes with the same exact title as a longer upload on the same channel, in no entry: AFOREVO STAGE
127, BTAtv 16, Nollywood RealnollyTV 5, NollyReel 5, AFOREVO MAX TV, ABNUR ENTERTAINMENT, AdaKirikiriTv,
Damilola Mike-Bamiloye and ROCKCELLY NOLLYWOOD FILMS TV 1 each.

| Class | Uploads | Finding | Action |
| --- | --- | --- | --- |
| 1 Same film or duplicate | 8 | 7 share footage with the upload they are hidden under (2–3 distinctive frames) but are 5–58% shorter or longer: a part, a shorter cut or a longer edit; 1 shares footage with another upload of that film | unchanged |
| 2 Different film | 21 | each a confirmed copy of a different film already in the catalogue (2–3 distinctive frames, runtime ≤2%; the upload it was hidden under differs on every frame) — 19 films | attached as backup streams |
| 3 Unresolved | 115 | 93 frames differ from the representative and match nothing in the catalogue (probably different films; no admissible evidence); 9 copies of another hidden upload only; 5 match two different catalogue films; 5 one matching frame; 2 two close frames, under 2 distinctive; 1 no frames | unchanged, for review |
| 4 Not a playable film | 14 | private uploads (BTAtv 9, RealnollyTV 4, Damilola Mike-Bamiloye 1) | unchanged |

No hidden upload was shown to be a film missing from the catalogue: the 21 different films are all already listed
under another channel; the 93 probably-different films cannot be confirmed.

## 2. Existing merges (506 group members: 503 frame-matched + 3 hand-checked)

| Class | Members |
| --- | --- |
| 2+ distinctive frames (pass) | 455 |
| Generic-only (2+ close frames, under 2 distinctive) | 48 |
| Hand-checked (credited cast + frame) | 3 |
| Combining different films (conflicting cast, or frames differing with runtime ≤2%) | 0 |

The 48 fail the stricter standard but show no evidence of different films (runtime ≤2% in 47, no cast conflict, at
most one frame far apart; several are three exact frame matches at identical runtimes). Left merged, for review.

## 3. Same-channel alternates (2,040 upload rows)

562 confirmed (2+ distinctive), 421 one frame + identical poster (round 29's confirmed class), 167 generic-only, 102
one frame, 171 frames differ but identical poster, 127 frames differ (poster differs or unknown), 1 cast "conflict"
(The Sunday Couple, Okiki Tv+: "Mide FM Abiodun" and "Mide Martins" are one actor; identical runtime — not a
conflict), 129 no frames or evidence, 360 parts of 51 "in parts" alternates. None confirmed attached to the wrong
film; the 298 with differing frames are listed for review. Four "in parts" alternates are much shorter than the film
(Sisters Love 103/174 min, Traditional Ritualist 154/305, Not Lucky Yet Blessed 119/173, Better Tomorrow 146/232):
possibly incomplete, for review.

## Repairs

- 21 confirmed copies: data/different-uploads.json ("alone": one entry per upload) and 21 pinned same-film groups;
  served as backup streams of 19 films. No new catalogue entries.
- Discovery keeps the upload that represented a title in the previous build; a new, longer upload with the same title
  stays hidden instead of taking over the entry (the In Her Shoes failure, 0.22.2).
- Nothing unmerged, nothing removed.

## Totals (same status data, 4 Dec 18:44)

Playable films 15,653 before and after (backups only). Films with several playable streams 1,427 → 1,444 (19 films
gained a stream; 2 already had several); on several YouTube channels 190 → 206. Playable episodes 5,511, unchanged.
Served entries 18,401, unchanged; distinct streams 35,253 → 35,274, none lost. The 21 new streams: YouTube status
check ok (4 Dec 18:44).

## Live checks (0.22.3)

- Language live check: passed; server 0.22.3 (code commit 699d8e6).
- Live merge check, run 1 (18:55–20:16, server data from 699d8e6): kept 445/448, old IDs 545/548, restored 257/257,
  alternates 1,395/1,395, cross-channel 62/62, oEmbed 7,043/7,043; Nigerian Movies Plus 1 mismatch.
- Run 2 (20:18–21:39, server data from b82c17e): kept 448/448, old IDs 548/548, alternates 1,395/1,395,
  cross-channel 62/62, oEmbed 7,030/7,030; restored 253/257 (4 "HTTP error": no answer in 3 tries; 1 HTTP 200).
- The failures differ between runs and none reproduces offline: src/streams.js and src/catalog.js on the deployed data
  return every expected stream for all of them (kept, old IDs, restored 257/257). Most likely intermittent server
  responses; not verified beyond that.
- Nigerian Movies Plus "Melissa": the channel uploaded "Melissa 2|" at 17:00 on 4 Dec; the film now has its part 2
  (channel rule), and reports/nmp-audit.json, generated before that upload, still expects one part. Not a defect.
- Unchanged from 0.22.2: 8 search misses, 2 flagged same-channel alternates (Eve, Blind Evil).
