# Round 46c — The 11 older redirects that are not frame-confirmed (review only; nothing changed)

6 Dec 2026. Data: research/out/r46c-older-redirects.json and r46c-cross-frames.json (research/r46c-older-redirects.js).
Rules (round 43): confirmed = ≥2 distinctive matching frames and runtime within 2%; probable = ≥2 distinctive at 2–5%,
or ≥2 close frames plus a shared credited actor within 2%; uncertain = one distinctive frame or only generic frames.
For different cuts the automatic frames (25/50/75%) do not line up, so every position of one upload was also compared
with every position of the other.

**None of the 11 is confirmed.** All are kept today by load-time merges (data/same-film.json groups with cast
evidence, and the series rule in `sameWork`): both entries still exist in data/youtube.json / dailymotion.json; the
"redirect" is the absorbed entry's ID opening the kept entry.

| # | Absorbed ID → kept ID | Uploads (runtime) | Evidence | Frames | Class |
|---|---|---|---|---|---|
| 1 | oba-aderinwale-2026 (Okiki Tv+) → oba-aderinwale-2025 (Okiki Premium) | 1×240 min vs 2 parts 146+131 | Ronke Odusanya, Lanre Adediwura credited on both; synopses agree (king haunted by ancestral sins) | 2 close across positions, 1 distinctive; runtimes 13% apart (different cut) | uncertain (probable at best) |
| 2 | aje-ilu-2026 → aje-ilu-2025 | 157 vs 82+101 | Ronke Odusanya, Wunmi Ajiboye on both; synopses agree | 1 distinctive | uncertain |
| 3 | ona-eburu-2026 → ona-eburu-2024 | 139 vs 104+89 | only Saliu Gbolagade shared (leads differ: Saheed Balogun, Kunle Afod vs Peju Ogunmola, Olaiya Igwe) | 1 generic | uncertain |
| 4 | pelewura-2026 → pelewura-2023 | 148 (2 uploads) vs 102+102 | Peju Ogunmola on both; the two Okiki Tv+ uploads credit different co-stars | 2 generic | uncertain |
| 5 | ayogo-2026 → ayogo-2025 | 186 vs 124+94 | Lanre Adediwura on both (Sanyeri vs Damilola Oni otherwise) | 2 close, both generic | uncertain |
| 6 | in-her-head-2026-2 (Adakirikiri Studios) → in-her-head-2026 (AdaKirikiriTv) | 124 vs 120 (2.9%) | same owner (Uchechi Treasure Okonkwo), credited cast agrees | 0 close; 2 frames ≥20 bits at the same positions | uncertain (leans different cut) |
| 7 | perfect-match-2026-2 → perfect-match-2026 | 114 vs 112 (1.4%) | same owner, cast agrees | 1 distinctive | uncertain (probable at best) |
| 8 | partial-blindness-2026-2 → partial-blindness-2026 | 103 vs 101 (1.6%) | same owner, cast agrees | 1 generic | uncertain |
| 9 | muna-onye-2015 (YouTube, 2 episodes) → muna-onye-2018 (Dailymotion, 6 episodes) | 19 min episodes both | same name, episode lengths | none (not hashed; Dailymotion has no automatic frames) | uncertain |
| 10 | gidan-danger-2021-2 (Sani Danja Tv) → gidan-danger-2021 (YAKUBU MOHAMMED 2EFFECT TV) | 36 vs 37 episodes | same name, episode lengths; the 2EFFECT uploads say "ORIGINAL" | per episode: 1 confirmed, 2 probable, 18 uncertain, 10 different, 3 no evidence, 2 without counterpart | same series likely; episode-for-episode match NOT established |
| 11 | ana-barin-halak-2021-2 (Sani Danja Tv) → ana-barin-halak-2021 (2EFFECT) | 7 vs 8 episodes | same name, episode lengths | 1 confirmed, 3 uncertain, 2 different, 1 no evidence | same series likely; episode match NOT established |

"Generic" frames match five or more catalogue entries. Okiki re-uploads the same film many times, so a real shared
frame can count as generic. That weakens rows 3–5 but cannot be used to promote them.

## Recommendation: hold back all 11

Holding back means ending the load-time merge: remove the 8 groups from data/same-film.json and stop the series
name/episode-length merge for these 3. That is not a redirect: both entries already exist, so each saved ID would
open **exactly the uploads it was saved with**. That is the safest outcome for a saved item. No saved ID is lost.

Effects (to be reviewed as its own change, not part of Phase 1):
- 11 more catalogue entries (18,189 → 18,200 titles). No link is lost; each upload stays on its own entry.
- Kept entries stop showing the absorbed uploads as backup streams.
- Series 10–11: the kept series stop offering Sani Danja Tv uploads as backup episodes. Those carry a real risk of
  serving a different episode, because 10 Gidan Danger episode pairs look different.
- Code: the `sameWork` series rule (name plus episode lengths) can still merge series at load. Recommend restricting it
  to frame-confirmed groups, so future merges cannot be title-based.

Where further evidence could settle a case (optional): frames at more positions (beyond YouTube's automatic three)
would be needed for the different cuts (rows 1–5); rows 6–8 need one more distinctive frame each.
