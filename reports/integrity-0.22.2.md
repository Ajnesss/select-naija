# 0.22.2 legacy data integrity repair

## In Her Shoes (AFOREVO MAX TV, xYHT9d-NQ4U, 130 min)

The missing backup was not one of four "In Her Shoes" uploads: AFOREVO STAGE gave four different uploads one
plot-summary title, "Drop Everything You Intend To Do And And Watch This MindBlowing Family Movie". Each was compared
individually. The descriptions are identical channel boilerplate (no cast or plot), so the evidence is runtime and
YouTube's automatic frames at 25/50/75% (research/identity/r39-frames.json, all uploads re-hashed 3 Dec 2026).

| Upload | Length | Closest match (frames within 10 bits) | Runtime | Verdict |
| --- | --- | --- | --- | --- |
| ZVtUQc4mh-4 (26 Nov) | 130 min | In Her Shoes: 1 / 41 / 0 bits | −0.5% | probable, not confirmed |
| 90M8Wy-war0 (19 Nov, other STAGE title) | 130 min | ZVtUQc4mh-4: 0 / 0 / 0 bits | identical | same upload as ZVtUQc4mh-4 |
| _k-n0puBPxA (29 Nov) | 109 min | The Fake Fiancé (AFOREVO MAX, CALQW8Gv-zI): 0 / 0 / 0 | identical | same film as The Fake Fiancé |
| ThTF-qES3-g (22 Nov) | 90 min | none | — | a different, unidentified film |
| A92f0g4yhpk (1 Dec) | 190 min | none (In Her Shoes: no close frame) | +46% | a different film |

ZVtUQc4mh-4 matches In Her Shoes on two frames, but the first (38383838383a3a20) is generic: it is within 10 bits of
frames from 15 other AFOREVO STAGE films. That leaves one distinctive frame plus runtime, below the cross-channel
standard (scripts/frames.js: two distinctive frames). It is not restored as a backup.

Cause of the live defect: only the longest upload with a given name becomes the entry, so the entry ID
snaija-yt-drop-everything-...-2026 held ZVtUQc4mh-4 (130 min) until 1 Dec, then A92f0g4yhpk (190 min). The same-film
group keyed on that entry ID merged the new film into In Her Shoes. Since 2 Dec, In Her Shoes served a different
190-minute film as a second stream.

Fix: the stale group is removed; every group in data/same-film.json is pinned to the uploads it was verified on
(scripts/pin-same-film.js); src/data.js merges an entry only while it still holds a pinned upload. Drift audit
(scripts/same-film-drift.js): 503 of 503 remaining group members still match their kept entry on frames.

## Woman King

Three different films: RuthKadiri247 (174 min), Nigerian Movies Plus "Woman King: The Bald Maiden..." (145 min), Okiki
Tv+ "Woman King (Oba Obinrin)" (Yoruba, 221 min). Cause: Nigerian Movies Plus keeps its ID from the previous build
(snaija-yt-woman-king-2026-2, held since at least 17 Nov). When Okiki Tv+ was added on 30 Nov, its film was the second
plain "woman-king-2026" and the cross-channel de-duplication gave it "-2" without checking that "-2" was taken.
Fix: duplicates take the next free suffix. Okiki Tv+'s film is snaija-yt-woman-king-2026-3 (stream XXSb1Da8fQM, all 7
status checks ok, UK allowed); the other two keep their IDs. No other duplicate ID exists in any data file.

## Legacy merge check (0.22.1: restored legacy entries 253/257)

| Entry | 0.22.1 | Cause | 0.22.2 |
| --- | --- | --- | --- |
| Saint Ossai | all 6 parts, expected 2 | intended: one six-part film (0.22.1) | expectation revised to the 6 parts |
| Oso Ossia | all 6 parts, not found by name | intended grouping; the old name was lost from search (a genuine minor defect) | name is a search alias; expectation revised |
| Diamond Ossai | as Oso Ossia | as Oso Ossia | as Oso Ossia |
| In Her Shoes | A92f0g4yhpk + own upload, expected ZVtUQc4mh-4 + own | genuine defect: wrong film served | own upload only; expectation revised |

Revised records in reports/legacy-restore.json keep the earlier expectation and the reason ("revised").

## Streams

Every stream served before 0.22.2 is still served (35,209 distinct; one added: XXSb1Da8fQM). The one backup stream
removed is A92f0g4yhpk from In Her Shoes; it is now its own entry. Like-for-like (same status data): playable films
15,636 → 15,638 (+Woman King, Okiki Tv+; +the 190-minute AFOREVO STAGE film), episodes unchanged.

## Not changed

- ZVtUQc4mh-4, 90M8Wy-war0, _k-n0puBPxA and ThTF-qES3-g are still not listed: the longest-upload rule hides them. The
  same rule hides 155 full-length uploads that share a title with a longer one (124 on AFOREVO STAGE under 47 titles).
  Fixing that needs frame evidence for each; out of scope for this repair.

## Live checks (0.22.2, commit 1c695ee)

- Server: version 0.22.2, commit 1c695eee5b58. Language live check passed.
- Live merge check: kept 431/431 (0.22.1: 432 — the In Her Shoes group removed), old IDs 527/527 (528 — the
  190-minute film no longer absorbed), restored legacy entries 257/257 exact and 257/257 found by name (253 and 255),
  alternates 1,374/1,374, Nigerian Movies Plus 2,641, cross-channel 62/62, oEmbed 7,013/7,013. Unchanged from 0.22.1:
  8 search misses (long AFOREVO titles absorbed into differently named films) and 2 flagged same-channel alternates
  (Eve, Blind Evil).
