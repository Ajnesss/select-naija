# Round 64: content expansion sprint (15 Dec 2026, local branch sprint-r64)

Branch sprint-r64 is built on production 61b3c85. It contains R62 and R63, rebuilt on that commit, plus the changes below. It is not pushed, merged or deployed.

## P1: three new channels (R63, rebuilt here)

| Film | Channel | Language | Runtime | Upload(s) |
|---|---|---|---|---|
| Oba Adekiitan (2026) | Kiitan Bukola TV | Yoruba | 94 min | 4CpMcayZyjM |
| Tomorrow (Ola) (2025) | Kiitan Bukola TV | Yoruba | 100 min | N08B7mNJrHU |
| Believers (2025) | Kiitan Bukola TV | Yoruba | 70 min | dBO2rEdIKG8 |
| Frenemy (2025) | Kiitan Bukola TV | Yoruba | 68 min | sIaqFOswp5s |
| Inequality (2025) | Kiitan Bukola TV | Yoruba | 92 min | cVyi23VT90A |
| Omotara Johnson (2008), **incomplete** | Bukky Wright TV | Yoruba | 210 min, parts 1-2 of 4 uploads | KvTnn75LSTg, YECBOn-bgvk |
| Toriola (2026) | Kira Ogogo TV | Yoruba | 72 min | ruz9iyNYA5w |
| Alasepe (2022) | Kunle Afod TV | Yoruba | 99 min | (R63) |

Held:
- Right Time (Kiitan Bukola TV): no independent mention.
- Thanksgiving and God Fearing Baddie (Kiitan Bukola TV): both refuse embedding (oEmbed 401).
- Nine Kunle Afod films: they have no evidence for each title.

## P3: known episode gaps

### Mount Zion: Abattoir and Abejoye (Damilola Mike-Bamiloye)

Titles write "SEASON 4 || EPISODE THREE". The importer lost the season at "||" and did not read episode numbers written as words.

Every Abattoir upload was filed as season 1. Its 15 season-1 slots held episodes from seasons 4 to 6.

Explicit channel rules now read the season and episode as written. Results:
- **Abattoir:** 15 episodes before, now 59 (S1 6, S2 6, S3 8, S4 10, S5 14, S6 15).
- **Abejoye:** 15 episodes across two entries before, now 30 in one series (S4 4, S5 4, S6 4, S7 5, S8 5, S9 8).
- **Abejoye S1 and S3** stay the two-part films they were.
- **Abejoye S2** is private on the channel.

Recaps, "the making" videos, 24/7 streams, live shows and the complete-season compilation stay out.

Saved items, as recorded in data/episode-moves.json:
- Abattoir S1E7 to S1E15 keep opening the same uploads, now under their true numbers. This is a "keep" move onto the same ID; the old keys are not listed twice in the episode list.
- Abattoir S1E1 to S1E6 now hold the real season-1 episodes. Before, they held season 4–6 uploads that were labelled as season 1.
- snaija-yt-abejoye-2020 (14 keys) and snaija-yt-abejoye-s4-2020 S1E1: every saved key opens the same upload.

### FAAN TV: Industreet

Seasons 1–3, episodes 2–13 were uploaded as two halves of about 30 minutes each. The second half had been passed over as a backup upload.

- 37 episodes now play Part 1 of 2 and then Part 2 of 2.
- S1E1 is a single 60-minute upload.
- S3E1 Part 1 (hu_X2BOMfwk) is private, so S3E1 is still half an episode.
- Frame hashes show that no two halves of an episode are the same video. The S3E13 duplicate "Part 2" (YqvSR8Eg8lc) is a re-upload of XUHjQZHnmdc.
- Three duplicate part-2 re-uploads are no longer listed as backup streams: RfYAQMvNz9M, 53s_hS8IQr0 and YqvSR8Eg8lc. The same-length copy of each is listed.

### Furuci (Muryar Hausa TV)

There are still 8 episodes, the last uploaded on 12 June 2026. The descriptions carry no credits, so the series stays held. Wata Shida only.

## More gaps closed on channels already approved

These were found by a check for films or series with missing part numbers where a matching unused upload exists on the same channel:
- **The Forgotten Ones (2020):** part 3 added ("FORGOTTEN ONES 3"). It is now complete in 4 parts, 471 min.
- **Dirty Game (2025):** chapters 2 and 3 added. It is now complete in 3 parts, 220 min.
- **Jay & Josh Series:** season 2 compilation added (74 min).
- **The Haunting Shadows (2020):** parts 2 and 3 added, alongside part 4. No upload is labelled part 1; that part of the story is the 2018 eight-episode Haunting Shadows series. The film is **not complete**.
- **Once Upon a Village (Ruth Kadiri 247, 2026):** now all 10 episodes. Episodes 1–4 and 10 were missing because their titles were not numbered as episodes. Episode 5 had been a separate film; the saved film keeps playing that episode (new episode-moves key "movie").
- **The Neighbours (Uche Nancy TV, 2016):** episodes 4–13. Episodes 1–3 are not on the channel.

Checked and not changed:
- Abarwa Rai: only a 2024 recut of parts 1–3 plus "5 Final"; part 4 is missing.
- You Must Fall: parts 1–8 missing.
- Musaya, Labarina, Gidan Danger, Izzar So: the unused uploads are subtitled or other re-uploads.
- Family Next Door 3, Gbemi 2026, Land of Fury 2026, Shackles 2024: re-uploads.

## P2: new channels

No new channel qualified this round.
- IRENITEMI TV+: Leadership names it as the premiere channel of Ago Alago, but that film is not among its uploads, and the other uploads have no evidence for each title.
- Every producer channel found in press searches (Fespris TV, OAFP TV, LibraTv, Iteledicon, Apata TV+, Mide Martins TV and others) is already approved.

## Checks

- All 96 new uploads from P3 and all 20 from the later fixes are embeddable (oEmbed 200), each attributed to its own channel.
- Tests: 319/319 pass.
- Gate against production 61b3c85:
  - 44,532 stream keys in common. 68 changed; 18 of them lost a video: Abattoir S1E1–6 (corrected) and three Industreet duplicate re-uploads.
  - 76 removed keys (38 IDs): 37 open the same upload, and abejoye-2020:1:1 opens its primary upload without its mixed-in alternate.
  - 264 keys added.
  - All 1,355 production redirects still play; redirects grow to 1,369; redirectsRejected is 0.
  - The manifest is identical.

## Corrections (15 Dec 2026, later)

- Omotara Johnson: sources disagree on how the release is divided. Shockng says "Parts 1 and 2" are on BukkyWrightTV, WithinNigeria says "Omotara Johnson 1–4, released between 2008 and 2011", and Bukky Wright has described parts 2 and 3 as sequels written later. Part 3 runs only 40 minutes. The entry now lists parts 1–2 only (210 min). Its description starts "Incomplete: only parts 1 and 2 of the four uploads are listed…" (new channels.json "incomplete" label). Parts 3 (tORVERIo05U) and 4 (SgsjQpeaRCw) are held. The ID stays snaija-yt-omotara-johnson-2008, which is not yet in production.
- Alasepe: one entry only (snaija-yt-alasepe-2022, Kunle Afod TV, 34v9cg_Ya1Y, 99 min), added in R63. R64 added no Alasepe. The name appears nowhere else in the catalogue, and its frames match no other upload.
- Counts: 7 new complete films and 1 new incomplete film (Omotara Johnson); 2 existing films made complete (The Forgotten Ones, Dirty Game); 1 existing film still incomplete with 2 parts added (The Haunting Shadows, labelled "part 1 isn't available"); Jay & Josh Series gains its season 2 compilation.

## Final safety check against production 61b3c85

- **Removed keys:** all 38 removed IDs and keys open their primary upload.
- **In-app streams:** every in-app production stream key (22,208) still returns a stream.
- **Redirects:** all 1,355 production redirects still play. There are now 1,369 redirects.
- **IDs:** all 19,021 live production IDs resolve.
- **New episodes:** 185 episode pieces were checked (Abattoir, Abejoye, Once Upon a Village, The Neighbours, Industreet). Each one's upload title matches its season and episode, and each serves that upload. Industreet halves play in order: part 1 first, then part 2.
- **Manifest:** identical.
- **Search:** each new or completed title is found under its own name.
- **Changed channels:** only the channels named in R62, R63 and R64.
- **Tests:** 320/320 pass.
