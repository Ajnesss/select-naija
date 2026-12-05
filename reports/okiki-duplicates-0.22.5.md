# Select Naija 0.22.5 — Okiki Tv+ duplicate film audit

Date: 5 December 2026. Release commit d00bed6, follow-up 8b66971 (redirects below). Deployed: the server reports 0.22.5, commit 8b66971.

## Summary

| Class | Entries | What it means | Action |
|---|---|---|---|
| Confirmed duplicate | 543 | Same video as another entry: every part matches on distinctive frames and running time | Consolidated into 358 films |
| Probable duplicate | 42 | Strong evidence, short of the confirmed standard | Left as separate films |
| Different film | 0 | — | — |
| Unresolved | 0 | — | — |
| **Total suspected** | **585** | | |

- Okiki Tv+ films listed: 2,068 → 1,526. Of these 1,526, the 42 probable duplicates may hide up to 42 more copies, so the number of genuinely different Okiki films is between 1,484 and 1,526.
- One of the 358 groups is on LibraTv (Boomerang (Àbòwábá) = Abowaba), the other 357 are Okiki Tv+.
- None of the 63 films added in 0.22.4 is in any group: all 63 are still listed, each with every stream it had.

## How each candidate was checked

The 585 come from yesterday's method: uploads in the 24 approved Yoruba channels whose YouTube automatic frames (the frames YouTube itself takes at 25%, 50% and 75% of the video) match, grouped by catalogue entry. Today every upload was hashed again (5,746 uploads, 5,724 with usable frames; 5,715 hashes identical to yesterday's). Then each pair of entries in each group was compared on:

- **Frames:** perceptual hash distance at 25/50/75%; a frame counts only if it is within 10 bits and *distinctive* (not also close to frames of 4 or more uploads of other lengths, which catches logos, black frames and stock shots); frames too flat to compare are ignored.
- **Running time** of every part, to the second, from the YouTube API.
- **Part structure:** every part of one entry has to match a part of the other, and the number of parts has to agree. A two-part film is never merged with a single upload that matches only one part.
- **Metadata:** credited actors from the upload title and the description's "Starring" line (Itele / Iteledicon / Ibrahim Yekini and similar spellings treated as one person), and the synopsis in the description (Okiki's boilerplate removed). Okiki's descriptions are cut to about 300 characters in the API, so most synopses are too short to compare.
- **Upload date and year** in the title, recorded for each upload.

**Confirmed** = every part matches with at least 2 distinctive frames within 10 bits and running times within 10 seconds (or all 3 frames within 10 bits and running times within 2%), parts line up one to one, and the credits and synopsis do not contradict it. If the credits do contradict it, only all 3 frames *and* the same running time to the second confirm a match (8 cases: Okiki lists different actors on different uploads of the same video).

**Probable** = some of that evidence but not all of it (listed below). **Different** would have needed no matching frame plus conflicting credits or running times; **unresolved**, missing frames. No candidate fell into either, because every candidate came from a frame match.

### Strength of the 543 confirmed matches

- 525 have exactly the same running time to the second; 10 are within 10 seconds; 8 are 11 s–2% apart with all 3 frames matching.
- 261 match on all 3 frames, 282 on 2 distinctive frames.
- 525 also share at least one credited actor; 10 have no readable credits; 8 have conflicting title credits (accepted only on 3/3 frames and the same second, as above).
- 511 match the kept film directly; 32 match it through another confirmed copy (each link meets the standard).
- All are single-part films; no multi-part film met the standard.

What this is not: nobody watched the films side by side. Frame hashes plus running time to the second are very strong evidence that two uploads are the same video file, but they are not a viewing.

## What consolidation did

For each of the 358 films (pinned same-film groups in data/same-film.json, evidence "frames"):

- **Kept entry:** the entry whose upload came first on the channel and passed the YouTube check. Its ID, title, year, cast and description are unchanged. Where the kept entry had no description or fewer credited actors, those were filled from its copies (38 descriptions, 14 cast lists); nothing was removed.
- **Streams:** 921 links preserved on the kept films (917 YouTube uploads plus 4 Tubi links that were already attached). No stream lost: 34,866 YouTube streams were served before and after.
- **Search names:** 543 old titles are now search names of the kept film. The live check searched each one (results below).
- **Old IDs:** all 543 absorbed IDs still open the kept film (data alias, and checked live).
- The group only applies while each entry still holds the pinned upload, so a later re-upload cannot drag a different film in.

Group sizes: 235 films had 1 copy, 84 had 2, 25 had 3, 8 had 4, 4 had 5, 1 had 6 and 1 had 7 (Okiki uploaded that one film 8 times).

## Probable duplicates, left separate (42)

| Entry A | Entry B | Why only probable | Frames [25%,50%,75%] and running-time gap |
|---|---|---|---|
| Eni Akoko (DIn6khbZv3E) | Obe Gbigbona (_1bZRVEo7pc) | 2 frames match but running times differ by more than 10 s (possible different cut) | [0,17,2] Δ46s |
| Eewo Oba (UOMxP1uop3c) | Ile Imo (ZG2Vh0g-DHo) | some parts match, others do not | [0,1,2] Δ0s |
| Agba (Elder) (V7bK0IqjXhs) | Oosa (My Spirit) (R8-xNgOpFF8) | some parts match, others do not | [2,0,40] Δ0s |
| Koleoso Ajebo (RHQ4DhM2Xq0) | Ajebo (zAjwEFtkZuQ) | 2 frames match but running times differ by more than 10 s (possible different cut) | [0,24,1] Δ11s |
| Iyawo Alafia (pLQfzM11evM) | Amiwo Eda (AqtGDTwuJfU) | weaker frame match (different cut or generic frames) | [2,1,17] Δ0s |
| Ayogo (OV36TT72GVo+-10MovhckEk) | Price of Love (mdRWpBivYrU) | only some parts match (different part split) | [26,25,4] Δ3748s + [42,27,23] Δ5546s |
| Alagbara (aVwRnlbdV3o) | Ibunu (Anger) (dWs2n6G0JTU) | some parts match, others do not | [41,33,22] Δ126s |
| Awele Olobi (eKZp5nCKqCY+X3P-CTkvhSI) | Omo Iroko (24cIidIsIyQ) | only some parts match (different part split) | [32,20,41] Δ2638s + [0,5,20] Δ0s |
| Awele Olobi (eKZp5nCKqCY+X3P-CTkvhSI) | Oriladimu (bwmqUibaWxo) | only some parts match (different part split) | [2,0,28] Δ0s + [30,23,37] Δ2638s |
| Ogun Eru (aeK0wFOS8Jo) | Odun Terror (sXBKf1JsM3U) | 2 frames match but running times differ by more than 10 s (possible different cut) | [0,1,2] Δ21s |
| Etan Ife (HTe81EiOPzs) | My Better Half and I (aPtodmvOh1c) | some parts match, others do not | [27,8,9] Δ0s |
| Jealous Husband (KG2WfFdex-8) | Aso Oko Mi (ACtvAcpEGGA) | weaker frame match (different cut or generic frames) | [6,17,31] Δ0s |
| Iyawo Ore Mi (My Friends Wife) (hyo8sS858Mk) | Idapo (Union) (8UprQnNkkZI) | weaker frame match (different cut or generic frames) | [33,26,5] Δ0s |
| Igbeyawo Buru (toCs5B-vHdQ) | Ekun (Tears) (Fgwm5XE0IhE) | weaker frame match (different cut or generic frames) | [29,0,16] Δ0s |
| The Flirt (14djHVtUReg) | Alasoniyi (LNf-cHPwfuA) | weaker frame match (different cut or generic frames) | [23,1,7] Δ0s |
| The Truth (NSwZM4xMBps) | Igbese Mi (cbcd6iGmk7w) | 2 frames match but running times differ by more than 10 s (possible different cut) | [32,1,2] Δ139s |
| Adanwo Abiyamo (26I-vVyouQM) | Eni Ibi (-dpkg7JrPCM) | weaker frame match (different cut or generic frames) | [6,3,38] Δ0s |
| Gifts of Life (FjBDZJzOabg) | Aje (Wealth) (MPsI8-YFPMI) | some parts match, others do not | [34,1,1] Δ0s |
| Iyawo Marun (sMGWD5r75uA) | Sugar Daddy (vSY7VJscnTU) | some parts match, others do not | [0,37,32] Δ0s |
| Igbekun (dchKfaSSMuI) | Abe Oru (vgEc56IRNz0) | some parts match, others do not | [39,33,33] Δ406s |
| Igbekun (dchKfaSSMuI) | Childless (Aibi) (n-ZEZJcYODw) | some parts match, others do not | [37,29,30] Δ406s |
| Elese Omo (4cR0N2iGDJg) | Sinners (5zFraaRvG_M) | 2 frames match but running times differ by more than 10 s (possible different cut) | [1,30,0] Δ32s |
| Ghetto Love (SQKSfYg36pc) | Thunder (QC8ksNG34JY) | 2 frames match but running times differ by more than 10 s (possible different cut) | [14,0,0] Δ58s |
| Ogun Ika (0euzqbOwkUQ) | Ayo Ife (-sSZ3dyCxqo) | weaker frame match (different cut or generic frames) | [15,18,2] Δ0s |
| Iyawo Ore Mi (Kw7H2HCrCqA) | Omo Ife (5uGhuw_kVVs) | some parts match, others do not | [38,37,28] Δ243s |
| Day to Remember (JCgt7Rv2GeI) | Iyawo Oba (tZ6GcxnMZVE) | frames and runtime match but metadata conflicts (credited casts share no one) | [34,1,2] Δ0s |
| Cursed (Egun) (84UiTLJ84pw) | Asiri Oyun (uSGkkybOrWs) | some parts match, others do not | [29,26,29] Δ102s |
| Asiri Oyun (uSGkkybOrWs) | Idanwo Ife (Em33F1miOKE) | weaker frame match (different cut or generic frames) | [24,2,41] Δ0s |
| Idije (Competition) (j6bkA8NLcd8) | Pelewura (_6J_2dHsa2E+YUc2BBSxdo0) | only some parts match (different part split) | [0,0,0] Δ0s |
| Osodiran (osrmax2Ql-4) | Koleoso (vJlb0y-mLhA+p9pdeKlkGFk+RwuuSx1R_fk) | only some parts match (different part split) | [0,1,23] Δ0s |
| Osodiran (osrmax2Ql-4) | Koleoso (vJlb0y-mLhA+p9pdeKlkGFk+RwuuSx1R_fk) | only some parts match (different part split) | [0,1,23] Δ0s |
| Boss (Oga) (sVfaEchyiYU) | Emi Ogun (s50-VDI7pxc+K-Oped4E9kc) | only some parts match (different part split) | [0,0,12] Δ0s |
| Emi Ogun (s50-VDI7pxc+K-Oped4E9kc) | Lya Sebili (7_oa2b03f24) | only some parts match (different part split) | [31,31,32] Δ4248s + [0,0,0] Δ0s |
| The Understanding Wife (Akobi) (U9hnKG2Omnk) | Aje (Ritual) (i17SsfkwS60) | weaker frame match (different cut or generic frames) | [12,26,1] Δ0s |
| Ojo Iku (fE0WoOVMCmY) | The Return of Agbabiaka (VAURCAKH19Q) | 2 frames match but running times differ by more than 10 s (possible different cut) | [1,44,1] Δ16s |
| Juwonlo (X_krmXCwi2I) | Eru (Burden) (fcJ5pG4G_VY) | 2 frames match but running times differ by more than 10 s (possible different cut) | [45,1,4] Δ40s |
| Omo Luabi (pnt9AvR4yNY) | Abamo Mi (B28MPs80pnk) | weaker frame match (different cut or generic frames) | [9,35,14] Δ0s |
| Ipase (8zq6bWCpO3k) | Asiri Eke (K28dlbFqI_o) | frames and runtime match but metadata conflicts (credited casts share no one) | [6,0,29] Δ0s |
| Abiku (RT77vbe2n9g) | Love Trap (YQHCTxdCzsE) | frames and runtime match but metadata conflicts (credited casts share no one) | [0,0,39] Δ0s |
| Aye Ti Igbọkọwọ (IZ91GI0UE-8) | Owo (LcfzJIuQzMs) | weaker frame match (different cut or generic frames) | [1,36,3] Δ0s |
| Emi Agba (yQxi0SuJ1nA) | The Tyrant Latest 2025 (yW_62N8_ISE) | 2 frames match but running times differ by more than 10 s (possible different cut) | [1,5,30] Δ144s |
| Apere Iyalode (58VAmVyNwrU) | Iyalode Apere (3spO6oR3ZkQ) | 2 frames match but running times differ by more than 10 s (possible different cut) | [13,0,10] Δ68s |

Yesterday's report gave "Obe Gbigbona = Eni Akoko" as an example of a duplicate. Under today's stricter part-by-part standard it is only probable: 2 frames match but the running times differ by 46 seconds, which could be a different cut.

## Every confirmed consolidation (358)

Kept film, its upload; then each absorbed copy with its upload, upload date, frame distances and running-time gap. Full per-upload records (titles, dates, health status, credits) are in reports/okiki-duplicates-0.22.5.json.

| Kept film | Kept upload | Absorbed copies and evidence |
|---|---|---|
| Boomerang (Àbòwábá) (2017) | Z8HlbI7jvoA 99 min, 2016-12-25 | Abowaba (Xp3-DykgnXQ, 2017-03-21): [30,0,0] Δ0s, 6 actor(s) shared |
| Omo Babalawo (2026) | 6my1mQQCFfM 142 min, 2026-05-29 | Oso Gbewiri (R0Vv5rt7zPw, 2026-12-05): [1,21,0] Δ0s, 2 actor(s) shared |
| Agbegilere (2026) | wUeCRZB6_kE 150 min, 2026-02-25 | Asee (8kqiwid8Ksk, 2026-12-04): [33,1,0] Δ0s, 1 actor(s) shared |
| What Next (2026) | oOeTNKb3NcQ 117 min, 2026-11-26 | Kowope (iU5iSMMj18Y, 2026-12-04): [0,0,23] Δ0s, 1 actor(s) shared |
| Owo Ibinu (the Money of Wrath) (2026) | -EMxvvH7ioE 197 min, 2026-03-26 | Iboju the Mask (8A5O6-vxZew, 2026-10-31): [0,6,14] Δ0s, 1 actor(s) shared; Omoloro (oqLMwW3g8ac, 2026-12-03): [0,2,9] Δ0s, 1 actor(s) shared |
| Omo Oba (2026) | n-R5PMeg90g 172 min, 2026-05-30 | Ijoba (Kingship) (4jcxOiz6tz4, 2026-08-22): [4,0,27] Δ0s, 1 actor(s) shared; Abogunde (SrxogUi8MUY, 2026-12-03): [4,0,2] Δ0s, 1 actor(s) shared |
| The Oath (2025) | 3vfUqued9Gc 91 min, 2025-10-24 | Aye Ati Iku (PvM0vaNQSaw, 2026-09-14): [0,10,0] Δ0s, 2 actor(s) shared; Majemu Mi (the Oath) (VdZQEsdy0uk, 2026-11-30): [0,12,0] Δ0s, 3 actor(s) shared |
| Sidi the Headgirl (2025) | aNxyoCpBH6A 90 min, 2025-11-23 | Ife Ati Igberaga (ijcSLFm_mF8, 2026-09-14): [0,8,0] Δ0s, 2 actor(s) shared; Lazy Nigerian Youths (tiCMGDy0NUo, 2026-11-30): [1,0,0] Δ0s, 2 actor(s) shared; Best Man Wins (2LUMbOGRUew, 2026-06-05): [4,8,0] Δ0s, 2 actor(s) shared |
| Emi Esu (2026) | VDG6L-TbiJs 121 min, 2026-09-14 | Mogun (BkoRYW3PSl8, 2026-11-30): [6,13,0] Δ0s, 3 actor(s) shared |
| Ikumeje Oba Ole (2025) | FvF1Lb3Y7vo 133 min, 2025-06-19 | Omo Ole (mpDGvVaYuhk, 2026-05-28): [0,0,35] Δ0s, 2 actor(s) shared; 7 Rounds (Rhc6z0Xqcuk, 2026-11-29): [0,1,35] Δ0s, 3 actor(s) shared; 33 Bullets (I8qg2nI81EU, 2026-03-23): [0,0,0] Δ0s, 3 actor(s) shared; Die Hard 1 (Ikumeje) (0xiZRGHTTmU, 2025-07-09): [0,0,33] Δ0s, 3 actor(s) shared |
| Iyawo Alafia (2026) | pLQfzM11evM 140 min, 2026-05-23 | Afflictions (GASQIhj6yO0, 2026-11-27): [1,0,2] Δ0s, title credits disagree |
| Ogun Ibile (2025) | Ux2pRhAKQrc 197 min, 2025-06-30 | The Beginning of the End (YbmS1_SibhI, 2025-09-02): [6,2,0] Δ0s, 3 actor(s) shared; Omo Jagun (w3DXVs9WI5k, 2026-11-27): [7,2,25] Δ0s via The Beginning of the End, 1 actor(s) shared |
| Demon Chiild (2025) | btlheIaSkhc 143 min, 2025-08-06 | Etan Aje (naAENMyHsdQ, 2025-12-26): [7,0,4] Δ0s, 3 actor(s) shared; Ina Esisi (KPBaa4nQxG8, 2026-11-27): [10,0,31] Δ0s via Etan Aje, 2 actor(s) shared |
| Sugar Mummy (2026) | fY3pgxdyrlo 158 min, 2026-06-29 | Sidechick (OoN1eKKxnEk, 2026-09-22): [0,5,37] Δ0s, 2 actor(s) shared; My Scars (JMwwjz2PM48, 2026-11-24): [0,6,37] Δ0s, 2 actor(s) shared |
| Loving Us (Ikọrọ) (2025) |  | Iyawo Mi (hUCgQhWJo9I, 2026-09-20): [27,0,0] Δ0s via Iya Ashabi, 3 actor(s) shared; Iya Ashabi (bL04NAxrJLY, 2026-11-22): [0,1,11] Δ0s, 2 actor(s) shared; Olowo (Rich) (9FXLEHKRFiY, 2026-01-29): [0,0,0] Δ0s, 2 actor(s) shared; The Lifestyle (ZivPFV3jikI, 2025-11-16): [2,1,1] Δ0s, 2 actor(s) shared |
| Love and Result (2026) | 5Ni52q8mG_4 144 min, 2026-03-04 | Esi (Result) (DOsVGKbqf_o, 2026-11-21): [10,1,43] Δ0s, 1 actor(s) shared |
| Oko Mi (My Dream) (2026) | GI7l95zcnNI 115 min, 2026-04-03 | After Life (0Q_GM6BDH8k, 2026-11-20): [1,27,0] Δ0s, 2 actor(s) shared |
| Adun Ife (2026) | XXfxc6bgovM 157 min, 2026-07-22 | Olomoyoyo (khJffHAp1_c, 2026-11-19): [9,8,14] Δ0s, 2 actor(s) shared |
| Omo Mama Alakara (2026) | QfoQCrIpBcc 167 min, 2026-07-23 | Omo Iya Alakara (DI2iiqH_BlE, 2026-11-12): [0,0,2] Δ0s, 2 actor(s) shared; Alakara Ogun (HSqSbw94KMo, 2026-11-17): [27,4,0] Δ0s via Omo Iya Alakara, 1 actor(s) shared |
| Ipenija (2026) | LMCDRGs-MUc 121 min, 2026-09-26 | Eru Ajo (l6jrvRIXAb4, 2026-11-16): [2,2,9] Δ0s, 3 actor(s) shared |
| Iseju Meta Aiye (2025) | _zUQZol3cww 133 min, 2025-08-20 | Ogun Aiye (w6KvfnP9p0k, 2026-09-03): [3,0,25] Δ0s, 2 actor(s) shared; Iseju Aiye (5tg8AkuEhG0, 2026-11-15): [3,0,25] Δ0s, 1 actor(s) shared; Journey to Darkness (WT_cctZWjLU, 2026-06-19): [5,8,25] Δ0s, 2 actor(s) shared; Olorun (sHiAL0akxSQ, 2026-04-28): [2,3,25] Δ0s, 1 actor(s) shared; Mystery (nZVs23hlaVQ, 2026-01-03): [5,8,25] Δ0s, 2 actor(s) shared; Aiye Meta (c8RT3iHhPJk, 2025-09-23): [10,3,34] Δ0s via Journey to Darkness, 2 actor(s) shared |
| Ebun Pataki (2026) | BE3JJ0C7FbY 60 min, 2026-05-20 | Iya Eta (8I2mruSd6EI, 2026-08-25): [2,0,28] Δ0s, 4 actor(s) shared; Dear Ex (ZzjDzKWMpIA, 2026-11-14): [2,26,0] Δ0s, 4 actor(s) shared |
| Tani Omo Oba (2026) | Jg65wJVjPJw 211 min, 2026-07-01 | Olugbeja (QiXrmia4pbw, 2026-07-10): [0,0,0] Δ0s, 3 actor(s) shared; Alagbara (aVwRnlbdV3o, 2026-11-12): [1,1,28] Δ0s, 2 actor(s) shared |
| Eje (2025) |  | Eje Ati Etan (PlFRH8Kvnu0, 2026-11-07): [5,28,0] Δ0s via Ibunu (Anger), 2 actor(s) shared; Ibunu (Anger) (dWs2n6G0JTU, 2026-03-16): [3,1,32] Δ0s, 3 actor(s) shared |
| The Last Call (2025) | nkduAyMsdm8 75 min, 2025-10-27 | Zhyno (oTyZ-PGgIlU, 2026-05-03): [26,3,1] Δ0s, 4 actor(s) shared; Gangs of Lagos (UZMu-FcHBSY, 2026-11-08): [32,3,0] Δ0s, 3 actor(s) shared; Omo Ibon (Gunmen) (Ha5QO6nLeJw, 2026-01-11): [0,3,1] Δ0s, 4 actor(s) shared |
| Ota (Enemy) (2026) | KIK-JkBa5w0 161 min, 2026-08-23 | Eru Mi (1QQupDgRYnA, 2026-11-07): [0,9,8] Δ0s, 3 actor(s) shared |
| Ilepa (2025) | XP3KbDTay9A 120 min, 2025-07-31 | Eranko Iku (mrSU5maEcUI, 2026-06-09): [2,2,0] Δ0s, 3 actor(s) shared; Yoruba (IGaRI0i0teI, 2026-09-28): [2,2,1] Δ0s, 3 actor(s) shared; Iku De (XDIWJw7DDjc, 2026-04-13): [1,1,0] Δ0s, 4 actor(s) shared; Iberu Iku (oThdDFWkVvo, 2026-01-04): [2,27,5] Δ0s, 4 actor(s) shared; Esu Abule (qD40ywb9j0M, 2025-11-01): [0,0,0] Δ0s, 4 actor(s) shared |
| Ogun Eru (2026) | aeK0wFOS8Jo 184 min, 2026-04-25 | Terror (DXkWVUqqs8Q, 2026-11-04): [10,1,2] Δ0s, 3 actor(s) shared |
| Abumatan (2026) | 91sIalovXxI 102 min, 2025-08-15 | Ebi Tani (4lyqdlNOwIg, 2026-11-03): [6,4,8] Δ41s, 3 actor(s) shared |
| Aya Eleri (2026) | aR1qkjuNT5k 163 min, 2026-06-17 | Love & Struggles (ntip_iwRreY, 2026-11-03): [1,0,1] Δ0s, 1 actor(s) shared |
| Ekun Iyawo (2026) | QyY1rQ90dE0 126 min, 2026-08-06 | Etan Ife (HTe81EiOPzs, 2026-09-06): [30,7,8] Δ0s, 3 actor(s) shared |
| Young Couple (2026) | vAgDBiHuzOE 90 min, 2026-04-22 | Young Lovers (b-sZzhc08RM, 2026-10-31): [5,5,10] Δ0s, 1 actor(s) shared |
| Iyawo Olola (2026) | sQhXGxaTdQw 138 min, 2026-05-28 | The Second Yes (ZPN2fbX0gbg, 2026-10-30): [3,0,34] Δ0s, 2 actor(s) shared |
| Oje Abujaa (2026) | 6hT1Akp6DcI 99 min, 2026-08-28 | Balogun Madale (dFaVfCx-gWI, 2026-10-26): [0,24,2] Δ0s, 1 actor(s) shared |
| Ole Merin (2025) | fZ1D2HbhCVg 132 min, 2025-08-10 | Jagun Emi Meta (KwEhTdw10_I, 2026-10-25): [1,0,35] Δ0s, 2 actor(s) shared |
| Ebo Oba (2026) | 1OKct1B60gs 198 min, 2026-03-02 | Oro Ogun (vnmPZo7bOz8, 2026-05-31): [2,18,4] Δ0s, 3 actor(s) shared; Ajaka Oko (vvxw0q0frfI, 2026-10-24): [7,32,8] Δ0s, 2 actor(s) shared |
| Obara (2026) | wEGFWCs56R4 135 min, 2026-07-30 | Breaking Point (nClNQZMiD6g, 2026-10-19): [1,0,0] Δ0s, 2 actor(s) shared |
| Okunrin Alagbere (2026) | N2Gtwqbbm6A 132 min, 2026-06-03 | Arasokun (eO8afSw7CUk, 2026-10-19): [15,0,10] Δ0s, 3 actor(s) shared |
| Oko Arike (2026) | l5fAixeWQCY 142 min, 2026-04-11 | Ariyike (wmsefBTdPDg, 2026-10-18): [0,5,30] Δ0s, 2 actor(s) shared |
| Enu Iku (2026) | s0_59ioI1Co 123 min, 2026-04-23 | Ilakosi (c6hJU9TwAuo, 2026-10-12): [24,0,0] Δ0s, 1 actor(s) shared |
| Ìgbà Ibalopo (2025) | oYhhcUpAqsU 128 min, 2025-09-26 | Wondiri Ale (AwwfqnWy8Y4, 2026-10-12): [1,30,0] Δ0s, 4 actor(s) shared |
| Isiro Oba (2025) | iP6UHc0aPcY 170 min, 2025-11-18 | Oba Orisa (QByJWIyj15Y, 2026-07-12): [1,0,1] Δ0s, 3 actor(s) shared; Ajalaruru (yDimcRJ57g4, 2026-10-11): [0,3,1] Δ0s, 3 actor(s) shared; Oba Alase (tsl7yxG8ZTo, 2026-04-12): [8,1,2] Δ0s, 3 actor(s) shared |
| Tainted (2026) | hZs_BnuEBWQ 126 min, 2026-01-11 | Oba Emi (Aqmjum0MBOg, 2026-10-10): [22,4,0] Δ0s, 2 actor(s) shared |
| Jealous Husband (2026) | KG2WfFdex-8 136 min, 2026-05-25 | Aya Ologbon (Umbtpd8rjOY, 2026-10-10): [6,0,28] Δ0s, 1 actor(s) shared |
| Aso Asiri (2025) | K1AxgIQ5kSo 136 min, 2025-08-14 | Aso Oko Mi (ACtvAcpEGGA, 2025-08-18): [7,2,0] Δ0s, 4 actor(s) shared |
| Money Made Man (Dangbana) (2025) | QzF7gmEbIog 116 min, 2025-08-12 | Iyawo Ore Mi (My Friends Wife) (hyo8sS858Mk, 2026-01-04): [34,1,4] Δ0s |
| Nuga Oko Mi (2026) | BkRaZNcJXyU 76 min, 2026-05-05 | Ekun (Tears) (Fgwm5XE0IhE, 2026-10-06): [0,1,16] Δ0s, 1 actor(s) shared |
| Mysterious (Arun) (2026) | y00bX9Y9Lv0 127 min, 2026-03-23 | Maami (JwhUbH6AZbk, 2026-08-02): [1,46,5] Δ0s, 2 actor(s) shared; Ayanmo (lkE00hy-J_M, 2026-10-05): [0,46,7] Δ0s, 2 actor(s) shared |
| Ogbe Oyeku (2025) | tVvZZJolXq8 73 min, 2025-12-08 | Iji (Storm) (wSQiSEmpzJU, 2026-10-05): [15,0,2] Δ0s, 1 actor(s) shared |
| Bashorun Omo Keshinro (2025) | Iq5rLOuKWg4 145 min, 2025-10-20 | Aafin Ogun (Palace of War) (Txzl-NBwTyU, 2026-02-13): [18,0,0] Δ0s, 3 actor(s) shared; Omo Jagun Jagun (MFNd8ixDT-s, 2026-10-04): [0,2,26] Δ0s, 3 actor(s) shared |
| Oko Kimberly (2025) | agYk-bkmG48 112 min, 2025-09-26 | Love and Family (Dsy79mMbkto, 2026-03-02): [0,0,1] Δ0s, 2 actor(s) shared; Aya Ibi (ZuJQmQPYIl8, 2026-10-03): [0,2,2] Δ0s, 1 actor(s) shared |
| Awujo Aododo (2025) | i8VRDRKo2Lw 146 min, 2025-09-28 | Iya Ati Omo (12rr0rKzg0Q, 2026-10-02): [14,4,1] Δ0s, 2 actor(s) shared |
| Ogo Mushin (2026) | CHTbCMoWPFE 148 min, 2026-05-13 | Omo Agba (kgN32CKCJzg, 2026-06-16): [2,0,23] Δ0s, 4 actor(s) shared |
| Inira Ile Onile (2025) | Gt4M7hUNmC0 84 min, 2025-10-13 | The Contract (4y9yZoVktMY, 2026-09-28): [3,32,2] Δ0s, 2 actor(s) shared |
| Àgbà Méta (2025) | PCi4fGlNK5s 72 min, 2025-10-12 | Omo Iya Meta (FTdHhj6Wpj0, 2026-09-27): [0,13,0] Δ0s, 3 actor(s) shared |
| Alani Ologun Eru (2026) | FDlI1XjflUw 211 min, 2026-06-25 | Alagbara Esugbemi (YTqmer_ImMg, 2026-07-20): [34,10,0] Δ0s, 2 actor(s) shared; Sango (sIyxWOHHwqc, 2026-09-22): [1,0,30] Δ0s via Alagbara Esugbemi, 2 actor(s) shared |
| Ipinle (2026) | QZGxQLz8kIg 70 min, 2026-09-10 | Love Affairs (nLe6Wm_8jd0, 2026-09-20): [0,36,1] Δ0s, 3 actor(s) shared |
| Omotola (2026) | 4z9pTDY1Cv4 145 min, 2026-04-01 | Itewogba (TgX-Nu3ZZVA, 2026-09-19): [2,0,0] Δ0s, 2 actor(s) shared |
| Ola Ife (2026) | h70K_WUfcOI 133 min, 2026-04-08 | Oogun Mi (My Sweat) (kdGj1qrcB9w, 2026-07-21): [0,0,4] Δ0s, 1 actor(s) shared; Costly Mistake (AcOIywy6Wow, 2026-09-18): [0,0,16] Δ0s, 3 actor(s) shared; Ibere Ife (Xio5wpjL35Q, 2026-05-03): [0,0,0] Δ12s via Costly Mistake, 3 actor(s) shared |
| Eje Ami (2026) | hVQMjZ-46B0 84 min, 2026-04-22 | Abule Anike Ami (nI7uRgMntwo, 2026-05-09): [44,0,0] Δ0s, 3 actor(s) shared; Oso Wura (12aVLUe5uZ8, 2026-09-18): [14,2,0] Δ0s, 3 actor(s) shared |
| Far From Home (2025) | 6t99cQtGOXw 148 min, 2025-07-28 | Iya (Mother) (v6sLe9Rokqw, 2026-01-10): [0,1,28] Δ0s, 3 actor(s) shared; Iyawo Meji (Ot1jzNscTj8, 2026-09-15): [0,8,1] Δ0s, 2 actor(s) shared |
| The Flirt (2026) | 14djHVtUReg 78 min, 2026-05-10 | Asiri Iyawo Ile (I1Ms-84RYBw, 2026-09-15): [1,32,1] Δ0s, 1 actor(s) shared |
| Omo Iyanu (2026) | 32grAAzV0wE 96 min, 2026-06-12 | Ife Bi Iku (WBe7MedgC-o, 2026-09-13): [9,33,0] Δ0s, 2 actor(s) shared |
| Ewuro (2026) | Ub-r_OeMXzo 135 min, 2026-06-11 | Iyawo Ise (9VmOvDeGFNY, 2026-06-23): [2,0,12] Δ0s, 3 actor(s) shared; Ade Omo (2LXW97zT4WM, 2026-09-12): [0,0,3] Δ0s, 3 actor(s) shared |
| Deeper Obstacles (2025) | Kn8cuuzcAGs 88 min, 2025-07-23 | Gen Z Baddies (4PaKreUI_N0, 2026-09-08): [36,4,4] Δ0s, 2 actor(s) shared |
| Princess Ajara (2025) | YC04Wc6wbEY 162 min, 2025-05-16 | Ikuomola (vvpjycCg1xg, 2026-09-08): [3,0,0] Δ0s, 2 actor(s) shared |
| Cyro Makanaki (2025) |  | Eruku Makanaki (tacjBtfLyiI, 2025-07-18): [4,0,6] Δ52s via Alubarika, 1 actor(s) shared; Alubarika (XQuEn-xxMWc, 2026-09-08): [26,9,6] Δ0s, 1 actor(s) shared |
| Abebi Iya Aye (2025) | WHNABF86ejc 177 min, 2025-11-24 | Orisa Pare (HpLC64IFxCA, 2026-03-16): [0,0,0] Δ0s, 3 actor(s) shared; Oju Ori (q-iZV3FQyF4, 2026-09-07): [34,0,1] Δ0s, 2 actor(s) shared |
| Marriage Problems (2026) | -haxgxRJXPU 123 min, 2026-08-01 | Love Astray (pht4CEVcZUQ, 2026-09-07): [0,0,39] Δ0s, 2 actor(s) shared |
| Mafesekanle (2025) | tYDTOU_DwBE 151 min, 2025-05-17 | Aafin Ina (Palace of Fire) (lFX5qzpoZRE, 2026-02-14): [36,0,2] Δ0s, 3 actor(s) shared; Esugbemi (b0eGnD6Ibj8, 2026-09-07): [37,2,8] Δ0s, 3 actor(s) shared |
| Star Boy (2026) | QPKbn7b3g-c 204 min, 2026-07-16 | Ibinu Malaika (S0oIkBs8Kjg, 2026-09-05): [0,0,0] Δ0s, 3 actor(s) shared |
| Iwori Oyeku (2026) | zSrRNVUXOq4 258 min, 2026-08-28 | Abawon (Z13Ax5iBGa4, 2026-09-04): [0,12,3] Δ0s, 2 actor(s) shared |
| Ojude Oba (2025) | U_Z-UIJdXes 183 min, 2025-06-15 | Apata (0qbgewtFi6Y, 2025-08-26): [1,27,6] Δ0s, 1 actor(s) shared; Awon Ayaba Meta (1pbaotkIDQY, 2026-09-02): [1,8,0] Δ0s, 1 actor(s) shared |
| Death Skull Oludegun Agbariiku (2025) | J-yjyuZQ76M 128 min, 2025-09-22 | Olori Balogun (GOx4eVMr08o, 2026-09-01): [2,23,9] Δ0s, 2 actor(s) shared |
| Ololufe Toriola (2025) | WoFRuahlZNo 180 min, 2025-09-16 | Forbidden Love (E3cdwm2yzN0, 2026-01-09): [0,0,4] Δ0s, 2 actor(s) shared; Oyun Ife (q9VSwE7Otw0, 2026-09-01): [0,10,2] Δ0s, 2 actor(s) shared |
| Addiction (Libido) (2026) | 7O5IHteS_Wo 88 min, 2026-07-09 | Iro Ati Ife (cJWW1pyS08M, 2026-08-30): [0,1,23] Δ1s, 1 actor(s) shared |
| Eyin Oba (2025) | 3URvNFS5KKc 113 min, 2025-05-27 | Olorun Mi (_5FtTl9WjWE, 2026-07-14): [0,0,8] Δ0s, 1 actor(s) shared; Ijalabi (jG7nGvDNXV0, 2026-08-29): [0,0,8] Δ0s; Omo Alale (gJWreXX9kUU, 2026-05-08): [0,0,8] Δ0s, 1 actor(s) shared; Ogun Adanro (nM2yWLAMzHU, 2026-03-29): [0,0,0] Δ0s, 1 actor(s) shared; Oba Lateef (LbdK5ZLZyk4, 2025-11-22): [4,25,8] Δ0s, 1 actor(s) shared; Oba Alaagba (rXOxjdTWUi0, 2025-11-11): [0,0,0] Δ0s, 1 actor(s) shared; Asiri Oba (MTq5bfmhmHs, 2025-09-01): [0,0,0] Δ0s, 1 actor(s) shared |
| Balogun Adekola (2025) | lFOwLIFauDE 160 min, 2025-09-09 | Oba Adekola (NBiKUoCXqvw, 2025-12-01): [0,1,1] Δ0s, 6 actor(s) shared; Balogun (05R9pxb6NDY, 2026-08-28): [2,0,22] Δ0s, 1 actor(s) shared |
| Ole Labi (2026) | XC7_ZiZ_1-Q 132 min, 2026-03-22 | Awon Jagun (P6H8En2hurM, 2026-05-12): [0,32,0] Δ0s, 2 actor(s) shared |
| Ese Iya (2026) | fH-APxfNfbc 91 min, 2026-01-20 | Adanwo Abiyamo (26I-vVyouQM, 2026-03-24): [5,0,0] Δ0s, 3 actor(s) shared |
| Ipo Balogun (2026) | UNISxoAh2xA 114 min, 2026-04-15 | Ayaba Ogun (2lbh3ZDAYWM, 2026-06-06): [2,4,0] Δ5s, 2 actor(s) shared; Agesinkole (oZqdmaLsCjU, 2026-07-27): [2,4,0] Δ5s, 2 actor(s) shared |
| Aye Alaye (2026) | f6UshNIbPQs 72 min, 2026-07-02 | Iyawo Eleran (amLamnmU508, 2026-08-26): [0,1,2] Δ0s, 1 actor(s) shared |
| Irin Ajo (2026) | CZGkVpb1y54 123 min, 2026-07-17 | Baba Ogogo (PG1iuwiRkz0, 2026-08-26): [0,0,0] Δ0s, 1 actor(s) shared |
| Iyanje Aya (2026) |  | Igbeyawo Ewo (L_hPGlSTVhM, 2026-06-23): [0,1,12] Δ0s via Secret Affair (Agbekele), 1 actor(s) shared; Secret Affair (Agbekele) (TowqPc0vNZw, 2026-08-24): [0,16,1] Δ0s, 1 actor(s) shared |
| Fidi Gbore (2026) | 5-kaZhgTgOg 167 min, 2026-03-25 | Eje Mi (I34WgpILR3o, 2026-08-24): [3,4,17] Δ0s, 1 actor(s) shared |
| Oludena (2026) | 5IH7xbXviUs 193 min, 2026-03-25 | Iyawo Ile (PnXZAK1O1cI, 2026-05-31): [0,1,0] Δ0s, 3 actor(s) shared; Iya Mi (oZig_Mamsag, 2026-08-24): [0,1,0] Δ0s, 2 actor(s) shared |
| Alani Omo Iya Osogbo (2026) | SNiEZ8dgr9s 228 min, 2026-03-05 | Omo Orisa (0gQrvKufMPo, 2026-08-22): [22,6,9] Δ0s, 1 actor(s) shared |
| Ogun Afesona (2026) | lip8GWYYkEg 83 min, 2026-04-30 | Ina Imole (z2HsjU2ELVs, 2026-08-21): [0,33,3] Δ0s, 2 actor(s) shared |
| Japa (2026) | g7c5Nuo4bvA 109 min, 2026-05-23 | Idekun (L3MWtDiAjEA, 2026-08-21): [0,1,0] Δ0s, 3 actor(s) shared |
| Aye Anike Ami (2025) | 9LzOFjkNI78 91 min, 2025-09-23 | Asiri Ami (9I-WH_61F-M, 2026-04-18): [0,1,26] Δ0s, 4 actor(s) shared; Evil Cry (1m6HKCwI2SE, 2026-08-21): [0,4,0] Δ2s, 3 actor(s) shared |
| Ise Bara (2025) | jpRVL-uusGs 125 min, 2025-12-25 | Baba (82RPbyrFPMQ, 2026-08-20): [12,3,0] Δ0s, 3 actor(s) shared |
| Asiri Obi (2026) | 8iBzh52DsOA 94 min, 2026-06-08 | Iwa (Character) (VeIiXedtLik, 2026-08-20): [1,0,1] Δ0s, 2 actor(s) shared |
| Wife Vs Sidechick (Igbadun) (2025) | S-Pp4NW8t0Y 91 min, 2025-07-25 | Iyawo Ota (IE3Z3geKDYQ, 2026-05-25): [6,2,1] Δ0s, 3 actor(s) shared; My Baby Daddy (X9kHQ_KeWcw, 2026-08-18): [2,0,0] Δ0s, 2 actor(s) shared; Etan (Trap) (PI61SeNzALQ, 2026-02-03): [0,0,0] Δ0s, 3 actor(s) shared; Iyawo Aburo Mi (honlGiU1o1k, 2025-11-15): [0,0,0] Δ0s, 3 actor(s) shared; Igbadun (JkcbioU762M, 2025-08-24): [0,0,0] Δ0s, title credits disagree |
| The Mastermind (2025) | jBkl-4Im6QQ 145 min, 2025-12-11 | Gifts of Life (FjBDZJzOabg, 2026-05-08): [34,1,1] Δ0s; The Pregnancy (e4SjFL25JwE, 2026-08-18): [6,1,0] Δ0s |
| Social Baddie (ọrọìwòye) (2025) | vfFtBTc6cNk 83 min, 2025-07-06 | Gossip (Aroso) (crJI-JgOcpw, 2026-08-17): [6,26,3] Δ0s, 1 actor(s) shared |
| Love and Trust (2026) | s00XbRCZ9Lc 157 min, 2026-03-24 | Oko Meji (KV9hAdBRHM0, 2026-08-16): [0,0,0] Δ0s, 2 actor(s) shared |
| Billioniare (Olowo) (2026) | MMvjk61dpiI 116 min, 2026-02-03 | Sugar Daddy of Lagos (036t6D7OEP0, 2026-08-15): [3,30,1] Δ0s, 1 actor(s) shared |
| The Inheritance (2026) | gtzcqUXJAFQ 88 min, 2026-01-24 | Egbon Oko Mi (GSzkYsS6JII, 2026-08-15): [4,3,0] Δ0s, 3 actor(s) shared |
| Olori Amolegbe (2025) | OFnSyK4g0ZA 114 min, 2025-08-17 | Aya Oba (U6DmEUGC7yI, 2026-06-27): [37,5,10] Δ0s, 3 actor(s) shared; Ori Ade (bM37-_Rsilk, 2026-08-14): [1,1,1] Δ0s via Aya Oba, 4 actor(s) shared; Alagbara Aye (LficRVnLg9A, 2026-05-04): [36,4,10] Δ0s, 3 actor(s) shared; Oba (King) (Pp-_pSMj_a4, 2026-01-26): [31,4,4] Δ0s, 6 actor(s) shared |
| Alabosi Omo (2025) | t0wQLJDqotg 121 min, 2025-06-08 | Oko Alabosi (Zdu6batj7V8, 2025-10-17): [1,0,1] Δ0s, 3 actor(s) shared; Iyawo Marun (sMGWD5r75uA, 2026-08-11): [30,0,10] Δ0s via Oko Alabosi, 4 actor(s) shared; Iyawo Osinwin (XNgPabPZKYw, 2025-08-24): [1,0,1] Δ0s, 3 actor(s) shared |
| Oloriki Meji (2026) | R0J_OsDMr8c 92 min, 2026-03-18 | Afraid to Love (aBsk7TjFAAU, 2026-05-18): [21,3,10] Δ0s, 2 actor(s) shared; Laarin Wa (zESnS5pL0-o, 2026-08-10): [9,29,0] Δ0s via Afraid to Love, 3 actor(s) shared |
| Oba Ogun (2025) | PGutz7ox38Y 105 min, 2025-06-27 | Aya Olokiki (nmQZ9hTB7nk, 2026-08-09): [7,30,0] Δ0s, 1 actor(s) shared |
| The Killer (2025) | Cw2GQ1-xWlo 72 min, 2025-06-23 | One Kobo (EzBVNhIRkI4, 2026-05-09): [34,10,3] Δ0s, 3 actor(s) shared; Influence (feDoGlSZyGQ, 2026-08-08): [26,5,3] Δ0s via One Kobo, 2 actor(s) shared; Drug Lord (9EBSdJfwIkg, 2025-12-21): [32,10,3] Δ0s, 3 actor(s) shared; Drug Addict (a_Yp4K0HWqc, 2025-09-17): [0,0,0] Δ0s, 3 actor(s) shared |
| Bukky West (2025) | 4PrlPGUSCTk 93 min, 2025-08-08 | Oju Murder (a_ieDh-J12M, 2026-05-31): [0,1,6] Δ0s, title credits disagree; Ibinu Oku (Pnjk3YTPNcc, 2026-08-04): [0,1,0] Δ0s, 1 actor(s) shared; Elimination (66tF_pLQpOQ, 2026-01-21): [1,0,0] Δ0s, 2 actor(s) shared |
| Ji Masun (2025) | cCYwpKJS1lI 127 min, 2025-09-07 | Rahmon Jago (RuJLq6reDls, 2025-10-10): [0,0,0] Δ0s, 5 actor(s) shared; Oniranse Meta (mMymnUgZhjo, 2026-08-04): [30,2,0] Δ0s, 3 actor(s) shared |
| Omo Satani (2025) | U9nn59cNXR0 218 min, 2025-08-25 | Wife Material (m-EBurB8zew, 2026-08-04): [7,29,1] Δ0s, 1 actor(s) shared |
| The Repercussion (2025) | s086Glj9Cjo 142 min, 2025-11-16 | Prison Break (Tr-Hzot6fCw, 2026-03-03): [1,0,45] Δ0s, 2 actor(s) shared; Ija Ogun (RakzhAnUMgQ, 2026-08-03): [1,4,1] Δ0s, 2 actor(s) shared |
| Evil Eyes (2026) | oENr4ANV75I 80 min, 2026-07-08 | Adura Mi (JdNQOUelPkU, 2026-08-03): [35,0,7] Δ0s, 3 actor(s) shared |
| Iya Aye (2025) | r85qgxuOvlQ 174 min, 2025-05-30 | Igbekun (dchKfaSSMuI, 2026-05-12): [0,0,0] Δ0s, 3 actor(s) shared |
| Onibudo (2025) |  | Ese Omo (kGOkR7CUrVY, 2026-05-24): [35,0,1] Δ0s via Iya Oga Ole, 2 actor(s) shared; Iya Oga Ole (CRwnCFM8gSM, 2026-07-28): [0,38,1] Δ0s, 2 actor(s) shared; Ekun Omo (S7AKLTXhFTw, 2025-12-09): [0,38,1] Δ0s, 6 actor(s) shared |
| Egun Aafin (2026) | BuZOaD2aQO0 197 min, 2026-07-01 | Posi Meje (jalHhsQbVxs, 2026-07-27): [2,2,9] Δ0s, 3 actor(s) shared |
| Ase (the Command) (2026) | LteVRy94vmE 111 min, 2026-02-18 | Oro (the Word) (vzhHfiKzRhg, 2026-07-26): [0,1,29] Δ0s, 2 actor(s) shared |
| Silifa (2026) | lGEGVdiSqBU 143 min, 2026-04-22 | Asiri Igbani (pQIBXc5-FjE, 2026-07-24): [2,7,24] Δ0s, 3 actor(s) shared |
| For My Area (2026) | tW-xWtk78Ec 159 min, 2026-07-08 | Bandits (CaEFdoYiRpk, 2026-07-21): [9,1,0] Δ0s, 3 actor(s) shared |
| Ruthless Desires (Òòtò) (2025) | g5wXDqtPpug 145 min, 2025-07-12 | Ikoko Asiri (pGxNQt2o2mg, 2026-01-19): [1,2,18] Δ0s, 3 actor(s) shared; Oyun Iro (U60A2I_ohm4, 2026-07-21): [1,9,0] Δ0s via Ikoko Asiri, 1 actor(s) shared |
| Oga Okiki (2025) | p-pxuDz_EzM 134 min, 2025-10-30 | Sidechick Oko Mi (cQ7jN5Khe9w, 2025-12-05): [0,0,0] Δ0s, 3 actor(s) shared; Ife Ati Gbese (Y0HF-kqBxy8, 2026-07-21): [0,10,28] Δ0s, 3 actor(s) shared |
| Oko Ikun (2026) | Wn2JwgHAoD4 208 min, 2026-07-11 | Oruka Asiri (tdPW-wCMhNA, 2026-07-20): [2,32,3] Δ0s, 3 actor(s) shared |
| Ogun Ogo (2026) | US6q0xBQ3qk 71 min, 2026-07-08 | Bestie (kmjLpvXxDFs, 2026-07-19): [0,0,0] Δ0s, 3 actor(s) shared |
| Elese Omo (2026) | 4cR0N2iGDJg 163 min, 2026-04-10 | Ghetto Love (SQKSfYg36pc, 2026-07-17): [2,21,0] Δ0s, 4 actor(s) shared |
| Scar (2025) | fCs4KijZpe0 163 min, 2025-06-05 | Sinners (5zFraaRvG_M, 2025-09-12): [1,0,0] Δ0s, 3 actor(s) shared |
| Asakasa (2025) | SxxSDcce1kk 160 min, 2025-08-01 | Ore Ati Ota (L8XW0wQzWZc, 2026-05-17): [0,0,0] Δ0s, 2 actor(s) shared; Lagos Baddies (fFrE4Jn_hO4, 2026-07-13): [0,9,29] Δ0s, 1 actor(s) shared; Queen of Secrets (zSYCmrPzIbc, 2026-03-09): [0,0,0] Δ0s, 2 actor(s) shared; Path of Loyalty (ftVx17VrQG8, 2025-11-19): [1,37,2] Δ0s via Lagos Baddies, 2 actor(s) shared; Mandela (IloGorg8fqI, 2025-08-18): [1,12,0] Δ0s, 2 actor(s) shared |
| Sidi Goes to School (2025) | apFH2h2f164 90 min, 2025-10-30 | Gen Z School (qwFqRuNyUrU, 2026-04-20): [0,1,1] Δ0s, 3 actor(s) shared; Olodo Uprising (FcahB0Zwbso, 2026-07-07): [0,1,1] Δ0s, 2 actor(s) shared |
| Timeless Love (2026) | 4Dxmf9Z_pQg 123 min, 2026-01-02 | Ilu Ife (phJL48QXkRU, 2026-04-19): [0,0,0] Δ0s, 2 actor(s) shared; Oko Orun (z4Cuw_CgOK0, 2026-07-07): [1,22,0] Δ0s, 1 actor(s) shared |
| My Dying Wish (2025) | R_mqJmmPeu4 186 min, 2025-08-22 | Aworan Ife (LfNyB0x9Nzg, 2026-04-19): [0,2,4] Δ0s, 1 actor(s) shared; Ireti Omo (s5DEDxtHT0I, 2026-07-06): [0,2,4] Δ0s, 1 actor(s) shared; Oko Mi (4eNACTH73_c, 2026-01-13): [12,0,0] Δ0s, 2 actor(s) shared; Eniyan Ku (vlwaeoamm7Q, 2025-11-27): [12,0,6] Δ0s, 4 actor(s) shared |
| Mama Oko Mi (2025) | OlOBGamyu_g 142 min, 2025-12-28 | Oju Emi (JrLZoTwh5jU, 2026-05-30): [1,2,28] Δ0s, 3 actor(s) shared; Iya Asiri (J3ziJ3ooMuc, 2026-07-06): [1,2,28] Δ0s, 2 actor(s) shared; Iya Oko Mi (My Mother in-Law) (bpIzNfxSOt0, 2026-02-24): [0,2,1] Δ0s, 3 actor(s) shared |
| Oso (2026) | Yv0ptGUmbMI 157 min, 2026-03-12 | Owo Ebo (C1UbAjFPb1I, 2026-05-25): [0,35,8] Δ0s, 3 actor(s) shared; Omo Iya Mi (Lvsm11grjz4, 2026-07-05): [0,35,4] Δ0s, 2 actor(s) shared |
| Iyawo Ore Mi (2026) | Kw7H2HCrCqA 167 min, 2026-04-06 | Okan Meji (N0VxlUkRCxU, 2026-07-05): [33,1,1] Δ0s, 2 actor(s) shared |
| Nine Months for You (2025) | 9U-XCB816ME 163 min, 2025-07-31 | Omo Ife (5uGhuw_kVVs, 2026-06-21): [0,0,0] Δ0s, 2 actor(s) shared; Youth Empowerment (qi4JVU8_dTs, 2026-06-30): [0,0,28] Δ0s, 2 actor(s) shared; Zhyno Makanaki (Qj-y73xoAQw, 2025-08-09): [0,0,0] Δ0s, 3 actor(s) shared |
| Gen Z Wife (2026) | ujuBE3G90tA 126 min, 2026-05-08 | Iyale Mi (4uddKxPsSOo, 2026-07-04): [25,5,1] Δ0s, 3 actor(s) shared |
| Ohun Panda (2025) | XWuQ1b9KtEg 123 min, 2025-07-01 | Padi Oko Mi (dDYffK0Vst8, 2026-07-04): [0,0,34] Δ0s, 2 actor(s) shared |
| Last Night (2025) | 0_KTd-tdLNI 74 min, 2025-09-10 | Ritual (Ale) (FUe9EfGotLo, 2026-02-16): [0,3,1] Δ0s, 2 actor(s) shared; Aya Tuntun (7HgHsIf_5s8, 2026-06-30): [0,3,1] Δ0s, 2 actor(s) shared; One Night Stand (M_rwRMB5joA, 2025-12-07): [0,3,1] Δ0s, 5 actor(s) shared |
| Arin Aye (Destiny) (2026) | zacX65jPLKM 60 min, 2026-01-15 | Oju Ayanmo (Of1UBm53HL8, 2026-06-30): [1,6,10] Δ0s, 1 actor(s) shared |
| Iyawo Dimeji (2025) | 0uqjw2ePbHs 93 min, 2025-11-20 | Iya Ati Iyawo (0k9QB4_hjqE, 2026-04-21): [5,1,1] Δ86s, 1 actor(s) shared; Omo Ati Iya (Vumd9S3leyc, 2026-06-30): [0,0,0] Δ0s, 2 actor(s) shared; Love Beyond Age (05-4wqazu40, 2026-01-04): [0,0,0] Δ0s, 2 actor(s) shared |
| Kanmi Ogbologbo (2025) | xqSq0NzA6cM 150 min, 2025-10-23 | Abebi Ogbologbo (ETZysbcv0WQ, 2026-03-09): [0,0,0] Δ0s, 2 actor(s) shared; Ajanaku (oAZmXm30_PQ, 2026-06-29): [8,9,30] Δ0s, 2 actor(s) shared; Warlord Ogbologbo (zGfqE0V51Qc, 2025-12-07): [8,9,30] Δ0s, 5 actor(s) shared |
| Omo Iya Osun (2025) | uOREjVRKfJg 70 min, 2025-09-20 | Osunsemi (h0HyGVpBHts, 2026-06-29): [5,43,4] Δ0s, 1 actor(s) shared |
| Esan Ikeyin (2025) | -fkCynz7wa8 98 min, 2025-10-22 | Tori Oyun (8PPqzTkiMa4, 2026-06-28): [10,5,14] Δ0s, 2 actor(s) shared |
| Squid Game (2025) | X2aLnCYxr7E 131 min, 2025-06-30 | Egbe Ogun (the Cartel) (0vfqfa0hmkQ, 2026-01-17): [0,4,29] Δ0s, 3 actor(s) shared; Oju Ota (4kc6nwhCq6g, 2026-06-28): [0,4,29] Δ0s, 3 actor(s) shared; Ogun Idan (XA3eZaZvHQc, 2025-08-07): [0,0,0] Δ0s, 3 actor(s) shared |
| Itakun (2026) | NgyCbjH77Ps 167 min, 2026-04-02 | Asiri Tu (u0PI537VMg4, 2026-06-22): [42,1,7] Δ0s, 3 actor(s) shared |
| Ololufemi My Darling (2026) | YgDCKs46_M0 232 min, 2026-06-03 | Asiri Idile (KruEPjZv1KM, 2026-06-22): [1,1,1] Δ0s, 2 actor(s) shared |
| Friday the 7th (2025) | qPAPrroaM2I 95 min, 2025-06-30 | Ile Omo (Q2sO2s3TsVM, 2026-05-07): [0,0,0] Δ0s, 2 actor(s) shared; Erin Eje (MhQUEewTB44, 2026-06-21): [1,0,34] Δ0s, 3 actor(s) shared; Peace Or Revenge (rb8dzSN3i2g, 2026-02-16): [7,25,0] Δ0s via Wind, 5 actor(s) shared; Wind (C27E1ye1Sns, 2026-01-02): [21,3,0] Δ0s via Erin Eje, 5 actor(s) shared; Awon Asise Obi (BZTgy7_uzgg, 2025-09-22): [0,0,0] Δ0s, 3 actor(s) shared |
| Ijoba (Empire) (2026) | UmfkDgrVbXU 156 min, 2026-01-28 | Asiri Olowo (G9iMvQDvfGQ, 2026-04-03): [0,1,32] Δ0s, 3 actor(s) shared; Ile Okunkun (8fs-_sFQMU4, 2026-06-20): [17,1,1] Δ0s, 3 actor(s) shared |
| Ika Eniyan (2025) | LbnTRlj0ZAo 88 min, 2025-10-19 | Ona Meji (L7tRYS1Lmcg, 2026-06-15): [1,19,0] Δ0s, 2 actor(s) shared; Egbon Mi (69oSxIuZ6SY, 2026-06-20): [1,12,0] Δ0s, 2 actor(s) shared |
| Ife Ewon (2025) | ZcDWFYAWMWo 124 min, 2025-12-21 | Oko Eleni (iKulqgnF6Dw, 2026-06-16): [14,1,1] Δ0s, 2 actor(s) shared |
| Couples War (2025) | DEBAdYsjU7Q 95 min, 2025-12-21 | Asiri Oyun (uSGkkybOrWs, 2026-06-13): [0,0,0] Δ0s, 2 actor(s) shared |
| Akoko Igbadun (2025) | cbJqKkJU3OI 92 min, 2025-05-24 | Eri Ife (loiNe13fPOs, 2026-06-09): [0,0,0] Δ0s, 2 actor(s) shared |
| Àìlẹ̀ ẹ̀mí (2025) | 2EXwYISVe5U 76 min, 2025-11-03 | Ala Ikilo (AGF1b7CE29s, 2026-06-08): [33,8,2] Δ0s, 2 actor(s) shared |
| My Wife and I (2025) | gbu_M1OSEQI 86 min, 2025-05-16 | Awon Ajeji Gbegbe (RX5E5aOcEY0, 2025-10-07): [30,1,0] Δ0s, 3 actor(s) shared; Ife Igbeyawo (Y8QNBisFyiQ, 2026-06-07): [28,1,0] Δ0s, 1 actor(s) shared |
| Igbeyawo Mi (2026) | 8yaI3Bh5fzs 122 min, 2026-05-24 | Oju Okunkun (es_8OZrUomo, 2026-06-07): [0,0,0] Δ0s, 1 actor(s) shared |
| Ilu Eje (2025) |  | My Blood (TVnpKp56LvM, 2025-12-20): [32,10,10] Δ0s via Ife Asiri, 2 actor(s) shared; Ife Asiri (RSLnOaoxISI, 2026-06-06): [0,2,31] Δ0s, 2 actor(s) shared; Itele D Icon (-fKl6VJPksI, 2025-09-18): [0,0,0] Δ0s, 3 actor(s) shared |
| Ìlara (2025) | aqIaz3nN9hI 136 min, 2025-06-05 | The Covenant (Imule) (7fBi1yLXRcE, 2026-03-21): [38,2,8] Δ0s, 2 actor(s) shared; Oro Covenant (ZJN3BsG93rM, 2026-06-02): [31,1,0] Δ0s, 2 actor(s) shared |
| Dandan Lade Ori (2025) | IoWRJLNZwMs 66 min, 2025-06-25 | Iyawo Ore Mi (My Wife's Friend) (KRym7sVGJx8, 2026-01-09): [1,2,5] Δ0s, 1 actor(s) shared; Egbon Alanu (UMLktZmgUuw, 2026-06-02): [1,2,5] Δ0s, 1 actor(s) shared; Blood Sisters (1ryICEEdl6s, 2025-10-14): [0,0,2] Δ0s, 2 actor(s) shared; My Sister (22mzbIAjfW8, 2025-08-24): [0,0,1] Δ0s, 1 actor(s) shared |
| Egun Egbe Ile (2025) | ah-1EItpB5A 123 min, 2025-10-11 | Iya Epe (wst5JAIk3ZU, 2026-06-01): [0,1,6] Δ0s, 4 actor(s) shared |
| Woman King (2026) | XXSb1Da8fQM 221 min, 2026-01-22 | Oba Ologbon (I2TsQ0sFgzU, 2026-06-01): [29,0,7] Δ0s, 3 actor(s) shared |
| Koleoso Omo Vawulence (2025) | F0mdC8q3KiE 120 min, 2025-12-18 | Street Life (HMEdhVInEf8, 2026-03-20): [30,0,4] Δ0s, 2 actor(s) shared; Gbe Body (bdh1PNsRj0o, 2026-06-01): [3,34,0] Δ0s via Street Life, 2 actor(s) shared |
| Osomo Womanizer (2026) | KXY7dLpM7sM 159 min, 2026-04-16 | Oju Jealousy (dYHHJxPlt1g, 2026-05-30): [12,4,0] Δ0s, 3 actor(s) shared |
| Emi Ogun(Orogbo) (2025) | YVUqNFMQ3Ho 73 min, 2025-07-07 | Call of Duty (2XirVg6Ufwg, 2026-05-29): [4,1,3] Δ0s, 2 actor(s) shared |
| Iriri Mi (2026) | DEa8oiKMlmU 72 min, 2026-01-14 | Igberaga Ife (xysTjT593jM, 2026-03-03): [0,12,2] Δ0s, 4 actor(s) shared |
| Alagutan (2025) | t9T1cvvqsTg 150 min, 2025-07-31 | Asiri Iyawo (q028wkiyWr4, 2026-01-27): [0,0,0] Δ10s, 3 actor(s) shared; Iyawo Jazz (jpkkkgCtdbE, 2026-05-29): [2,6,8] Δ10s, 3 actor(s) shared; Silent Revenge (mx1vZIosbAA, 2025-11-09): [0,0,0] Δ11s, 3 actor(s) shared; Iyawo Gbajumo (JJN-o6jvixs, 2025-08-03): [0,0,0] Δ11s, 3 actor(s) shared |
| Idije (Competition) (2026) | j6bkA8NLcd8 148 min, 2026-02-12 | Oro Iya (gffyO5sHGys, 2026-05-28): [0,0,0] Δ0s, 1 actor(s) shared |
| Seyi Satani (2025) | UtIusSjGvNs 218 min, 2025-12-08 | Iyawo Esu (Ky_zTX1cFl8, 2026-05-26): [19,0,0] Δ0s, 2 actor(s) shared |
| Ariyo (2025) | 7vqX0Z4qch8 105 min, 2025-10-10 | Oju Oyun (IUItlbrlrXE, 2026-05-26): [4,0,0] Δ0s, title credits disagree |
| Super Story (2025) | pJ9idmIYDf0 196 min, 2025-12-15 | Ife Ati Asiri (sOHL99AuORQ, 2026-05-25): [0,0,35] Δ0s, 3 actor(s) shared |
| Work (Ishe) (2026) | p64giIYnFyY 92 min, 2026-01-28 | Ogun Omo Mi (jTaSToz1mgA, 2026-04-04): [0,3,2] Δ0s, 2 actor(s) shared; Ogun Ishe Omo (stFFgSgldQk, 2026-05-24): [0,23,9] Δ0s via Ogun Omo Mi, 3 actor(s) shared |
| Wrong Decision (2025) | Ux3FO7G1AeQ 66 min, 2025-11-15 | Iyawo Ayo (Fpqa_B_D_aY, 2026-05-23): [2,2,17] Δ0s, 2 actor(s) shared |
| Seven Years (2026) | PbdwkQ6eAog 157 min, 2026-04-24 | Odun Meje (Nwx2zNbMvtI, 2026-05-22): [0,0,0] Δ0s, 1 actor(s) shared |
| Omo Ajele (2026) | hbIiHP-9fhs 156 min, 2026-04-09 | Omo Ogun (0mb2iDQD3P0, 2026-05-21): [1,35,7] Δ0s, 5 actor(s) shared |
| True Love (2026) | m6aP0B42wb8 146 min, 2026-01-08 | Ebi (Guilt) (Izrqichz1Bs, 2026-02-02): [30,0,9] Δ0s, 2 actor(s) shared; Oremi Owon Latest Movies 2026 (8-O3j22_flw, 2026-05-21): [25,0,5] Δ0s, 2 actor(s) shared |
| Money Or Love (2025) | AJI8d2UcHI8 80 min, 2025-11-30 | Iyawo (Bride) (ndw6-YwBQMs, 2026-02-07): [0,0,0] Δ0s, 3 actor(s) shared |
| Eku Omi (2025) |  | Emi Ekun (nhuwAvC6h-g, 2025-10-14): [23,0,10] Δ0s via Ilemoka, 4 actor(s) shared; Ilemoka (6gmjUopl9Lk, 2026-05-20): [1,0,1] Δ0s, 3 actor(s) shared; Eku Oba (7q7-c7B6sbE, 2025-08-15): [0,0,3] Δ0s via Emi Ekun, 2 actor(s) shared |
| Titi Opin (2025) | _5QYMqjHcLs 200 min, 2025-09-08 | Kosija (ue8-UtEK3Fs, 2025-12-13): [1,35,0] Δ0s, 8 actor(s) shared; Agbara (X6M5AIPw_C4, 2026-05-19): [1,32,1] Δ0s, 1 actor(s) shared |
| Iyawo Alujonu (the Spirit Wife) (2026) | Y_KlYiQ3LIk 90 min, 2026-03-18 | Iya Ibeta (ReygWTVf2Yk, 2026-05-18): [27,1,1] Δ0s, 2 actor(s) shared |
| Àwọn Ìgbéyànwò Jinle (2025) | LuRGeuF5AJY 105 min, 2025-06-25 | Silent Night (THIH8FsTWAY, 2025-12-23): [1,0,25] Δ0s, 2 actor(s) shared; The Other Side (W9iPQa4G5VI, 2026-05-18): [5,4,30] Δ0s, 2 actor(s) shared; Igbodan (otPyWPouIL4, 2025-08-02): [1,1,1] Δ0s, 2 actor(s) shared |
| Aafin Agboro Oba (2026) | iN72RcHGHGw 218 min, 2026-03-16 | Oba Buruku (AByzCynmQi4, 2026-05-17): [2,0,37] Δ0s, 3 actor(s) shared |
| Ife Omo (Love) (2026) | _eBvFb-6s8g 119 min, 2026-01-06 | Ife Keji (aWHY2z3BSQo, 2026-05-16): [0,1,33] Δ0s, 3 actor(s) shared |
| Oba Toriola (2025) | dCtt6Fa7JgA 92 min, 2025-11-28 | Oba Wumi Toriola (rlg257X3OAY, 2026-05-16): [1,15,6] Δ0s, 1 actor(s) shared |
| Emi Meji (2025) | IKXjEjB_xVc 106 min, 2025-06-08 | Agbara Idile (MVL04Kgh8bo, 2026-05-04): [1,0,0] Δ0s, 1 actor(s) shared; Go Hard (LwjRJCoaZ5k, 2025-07-26): [0,0,0] Δ0s, 3 actor(s) shared |
| Soldiers of War (2025) | MlO1Fx1N3C0 137 min, 2025-10-12 | Soldiers of Crime (f9zFq9Kmdec, 2026-02-27): [0,0,32] Δ0s; Justice (lwtc4cKOwFM, 2026-05-12): [20,0,4] Δ0s via Soldiers of Crime |
| Ogun Jago (2025) | tMjkbwS89ps 61 min, 2025-08-04 | Boss (Oga) (sVfaEchyiYU, 2026-01-27): [0,1,12] Δ0s, 2 actor(s) shared; Action Figure (HAUp50u-cxQ, 2026-05-12): [7,5,1] Δ0s, 3 actor(s) shared; Emi Jago (1-ag8u9JFt4, 2025-11-22): [7,6,1] Δ0s, 5 actor(s) shared |
| Owo Blow (the Ritual) (2026) | eQIdo3A_SvU 196 min, 2026-02-17 | Adaratan (DzOa_yzbmB0, 2026-05-11): [21,0,0] Δ0s, 2 actor(s) shared |
| Aye Meji (2025) | J9Z3cm0q_Ig 231 min, 2025-09-24 | Agidi Olowo (8Pug1IF18d4, 2026-05-10): [0,0,0] Δ0s, 1 actor(s) shared |
| The 4th Generation (2025) | UUvexv8jpjk 102 min, 2025-07-23 | Curse (Ebi) (o7zkWqesKOk, 2026-02-08): [0,0,0] Δ0s, 3 actor(s) shared; Alakada Gen Z (Xn-ltqK-LCw, 2026-05-09): [0,3,27] Δ0s, 1 actor(s) shared; Abeke the Fearless (TGyXGIYZXEw, 2025-09-30): [0,0,0] Δ0s, 3 actor(s) shared |
| Babla (2026) | 2R3lupcu1XI 114 min, 2026-02-25 | Balogun Ija (bq3kCHmodT4, 2026-05-08): [10,1,7] Δ0s, 3 actor(s) shared |
| The Ofege's (2025) | pmedzm7G_mw 141 min, 2025-09-04 | Aya Mi (6ytNgaR41cQ, 2026-05-05): [0,0,0] Δ0s, 3 actor(s) shared |
| Broken Marriage (2026) | lXJm-4_vr9I 64 min, 2026-01-19 | Ipile (Claws) (byQD1yVMkWU, 2026-05-05): [0,0,0] Δ0s, 2 actor(s) shared |
| Mandale (Ijakumo) (2026) | jOoIQfPChI8 99 min, 2026-01-15 | Madale (nNnSO2pdVjY, 2026-05-04): [0,5,0] Δ0s |
| Alara Odunlade (2025) | JiluiZ-KZPw 122 min, 2025-09-16 | Yeye Alara (NqiAxlqZlE0, 2026-05-03): [0,29,0] Δ0s, 4 actor(s) shared |
| Atona Oba Kan (2025) | yy9dleatFUA 139 min, 2025-08-01 | Sunday Atona (0tr7MrWd5jw, 2025-12-04): [29,1,0] Δ0s, 5 actor(s) shared |
| Ododo Odo (2025) | 0K2WpS3ykDs 141 min, 2025-11-18 | Oba Aje (AJDPydGQPm8, 2026-04-27): [0,0,0] Δ0s, 3 actor(s) shared |
| Destiny Child (2025) | b9ntnM_h2Kw 82 min, 2025-12-09 | Ala (Dream) (z4pAopfZeVE, 2026-02-22): [0,2,31] Δ0s, 3 actor(s) shared |
| Oga Ile Ise (2025) | K7y40UZPriQ 193 min, 2025-10-15 | Tight Settings (QdLknZhN1lo, 2026-04-27): [0,1,0] Δ0s, 1 actor(s) shared |
| Ajagungbade (2025) | il8O6I5bw5g 122 min, 2025-05-19 | Agbara Ogun (v0SHyXHb94k, 2026-04-07): [0,1,0] Δ0s, 1 actor(s) shared; Ala Iku (fGsVEXsPW-M, 2026-04-26): [0,1,0] Δ0s, 2 actor(s) shared |
| Ogara Iku (2025) | JF0jlCANrfc 84 min, 2025-09-02 | Dragon (VO22JcM9Fz8, 2026-02-14): [0,1,1] Δ0s, 1 actor(s) shared; Gangsters (m12Ib7RToT0, 2026-04-26): [0,1,1] Δ0s, 1 actor(s) shared |
| Idajo Orun (2026) | 8vNN4UPzE-Y 71 min, 2026-01-10 | Ife Agbara (Cn5m1B0ZBms, 2026-04-25): [0,0,0] Δ0s, 2 actor(s) shared |
| Abebi Fopomoyo (2025) | JTmZSde-X9c 123 min, 2025-11-20 | Ayaba Iku (WNJt1E_XvYA, 2026-04-25): [0,35,0] Δ0s, 3 actor(s) shared |
| Abuke Ola (the Serpent Girl) (2025) | ZNl6L9NOF74 124 min, 2025-06-19 | Olori Ejo (the Serpent Girl) (mG1ho847QU4, 2025-08-07): [3,0,0] Δ0s, 3 actor(s) shared; Eebu (Cursed) (Ng7X6FyxgNk, 2026-04-24): [4,1,0] Δ0s, 3 actor(s) shared |
| Fisayo Omo Ole (2025) | Y9Whgqe0iOk 148 min, 2025-09-10 | Igi Ayo (EtD-II6t5rU, 2026-04-21): [0,1,1] Δ0s, 2 actor(s) shared |
| Ere Ori Oye (2025) | zqMvlxirQUU 114 min, 2025-06-02 | Iyalode Asake (Lugboso) (EBorqaKj_uU, 2025-07-13): [1,0,0] Δ0s, 2 actor(s) shared; Itan Ogun (_8ye3MIpukM, 2026-04-21): [3,0,0] Δ0s, 3 actor(s) shared |
| Ejo Nla (2025) |  | Woli Agba (the Prophet) (lxuTmFDigYQ, 2026-01-23): [28,9,0] Δ0s via Ara Okun, 2 actor(s) shared; Ara Okun (cLQEKcHWFto, 2026-04-21): [0,0,0] Δ73s, 1 actor(s) shared |
| Privacy (2025) | ioO5kJdjGrc 65 min, 2025-08-27 | Iyawo Itele (oFV_yIAi8bM, 2025-11-23): [1,13,0] Δ0s, 4 actor(s) shared; Ogbe Ife (hj6l792UnWw, 2026-04-20): [1,13,0] Δ0s, 2 actor(s) shared |
| Jogunna Abami Obinrin (2025) | fJLcSnBNalE 141 min, 2025-09-25 | Omo Esu (Child of the Deity) (oS-JUdCy8Oo, 2026-01-11): [0,25,0] Δ0s, 2 actor(s) shared; Ewo Ilu (zod4MbwqNKo, 2026-04-19): [0,30,0] Δ0s, 1 actor(s) shared |
| Mr and Mrs Bakare (2025) | QlTmiKlGi8E 121 min, 2025-08-28 | Egun Ikoko (_eeVo1jo8ns, 2026-04-18): [1,0,1] Δ0s, 2 actor(s) shared |
| Ise Ikeyin (2026) | jiDmUbhYX7M 188 min, 2026-01-07 | Ogun Eje (_gsFuw-HPzo, 2026-04-18): [0,0,0] Δ0s, 3 actor(s) shared |
| Sunday Igboho (2025) | dK5Acx8tGSI 263 min, 2025-08-14 | Omo (Warlord) (CzreAaoPfc0, 2026-01-03): [0,1,35] Δ0s, 5 actor(s) shared; Ogun Sunday Igboho (8fYrspT3Cbg, 2026-04-18): [0,1,35] Δ0s, 2 actor(s) shared; Ghosts Ologbojo (Iye6xSALdcI, 2025-11-02): [2,1,40] Δ0s, 5 actor(s) shared |
| Akufa (2025) | 19T869CFnAA 217 min, 2025-12-24 | Oba Obinrin (z8fo4WEta34, 2026-04-17): [0,0,0] Δ0s, 3 actor(s) shared |
| Oko Iyawo (2026) | BUvDepQexkE 109 min, 2025-11-21 | Idanwo (Test) (sYYd96p3IZA, 2026-02-07): [3,30,1] Δ0s, 2 actor(s) shared; My Hubby (k-tEJ9Rwb1s, 2026-04-17): [0,0,0] Δ0s, 2 actor(s) shared |
| Aye Ososa (2025) | jaWGuzzMicI 127 min, 2025-09-30 | Ogun Laburu (TP2tij6n5-g, 2026-04-17): [29,0,1] Δ0s, 3 actor(s) shared |
| Wura (2026) | KWGy9vhNjHc 137 min, 2025-06-14 | Pregnancy (Omo) (C5_0WYM1IW8, 2026-02-06): [12,0,0] Δ0s, 1 actor(s) shared; Iyanu Oluwa (Lo--G6CI_ec, 2026-04-15): [12,0,1] Δ0s, 1 actor(s) shared |
| Oja Eleye (2025) | 28b7-wdeYXc 329 min, 2025-08-02 | Ogun Awon Oba (cqfI-DfO2R4, 2025-10-29): [37,7,2] Δ0s, 3 actor(s) shared; Ogun Ase (b6mSQUZwsR4, 2026-04-14): [2,4,8] Δ0s, 2 actor(s) shared |
| Ifemi (Omorose) (2025) | YeUh4DUq8M8 97 min, 2025-08-12 | Awon Oko Mi (ZGaNGP1aE8g, 2025-12-15): [40,0,1] Δ0s, 3 actor(s) shared; Oko Onidokudo (PHxQO8-eINI, 2026-04-14): [0,0,51] Δ0s, 1 actor(s) shared |
| Agbo Meji (Love and Crime) (2025) | gc56gHdieA4 209 min, 2025-07-23 | Iyawo Meta (ZVyKMQ4KPNw, 2025-10-01): [0,41,1] Δ0s, 3 actor(s) shared; Iyawo Osinda (n27vnUkaTIM, 2026-04-14): [0,41,1] Δ0s, 1 actor(s) shared; Ogun Ife (qvCJJVrHJ3s, 2025-07-27): [0,41,1] Δ0s, 3 actor(s) shared |
| Okan Kinni (2025) | RaP5B4Is_V8 87 min, 2025-10-31 | Bestie Oko Mi (l0IUcsWhk-A, 2026-04-13): [0,28,3] Δ0s, 2 actor(s) shared |
| Oje Laye (2025) | 77SrhjLgcmw 166 min, 2025-10-08 | Olowo Ere (0PZ_QIBpgkc, 2026-04-13): [17,0,3] Δ0s, 2 actor(s) shared |
| Olowo Aya Mi (2025) | fkkeINAa1X8 156 min, 2025-07-17 | Ife Eke (kem0rwqyOa4, 2026-01-01): [6,0,0] Δ0s, 3 actor(s) shared; Eje Oko Mi (W9dbuEq5X2g, 2026-04-12): [0,0,0] Δ0s, 3 actor(s) shared |
| Latorunwa (2025) | ERuVDvXryIk 207 min, 2025-08-28 | Aafin (Palace) (shpYaVotRBw, 2026-02-15): [0,0,0] Δ0s, 2 actor(s) shared; Oju Okun (aqGv-W3ltuo, 2026-04-12): [0,0,0] Δ0s, 3 actor(s) shared |
| Malaika Dudu (2025) | bpq9m9u-Hl8 140 min, 2025-09-02 | Eran Aje (VUp-2bmGyPQ, 2026-04-11): [1,24,0] Δ0s, 1 actor(s) shared |
| Igbale (Broom) (2025) | xj6QvTbYzww 124 min, 2025-08-14 | Asiri Ile (9PPKXrpDaok, 2026-01-07): [0,3,1] Δ0s, 3 actor(s) shared; Ogun Asiri Oko (aV0sKkPBf04, 2026-04-10): [0,0,0] Δ0s, 2 actor(s) shared; Brotherhood (4Iez2_u4wLw, 2025-11-03): [0,0,0] Δ0s, 2 actor(s) shared |
| Ojo Iku (2025) | fE0WoOVMCmY 234 min, 2025-10-15 | Action (Ise) (xkbWqMUuWMQ, 2026-04-10): [0,0,0] Δ0s, 2 actor(s) shared |
| Adan Eye Ewu (2025) | eKUGUFrriSk 80 min, 2025-12-27 | My Burden Bearer (4PheotYN-2Y, 2026-04-09): [0,0,0] Δ0s, 1 actor(s) shared |
| Sorrow (Ibanuje) (2026) | qx4rmzJ04hY 125 min, 2026-02-05 | Eje Ara (mYpQuR7UD94, 2026-04-07): [0,0,0] Δ0s, 2 actor(s) shared |
| Lion King (Alapotiemi) (2025) | Im5AlM1A_0I 323 min, 2025-10-03 | Eru Ogun (2zYAwUso8CY, 2026-04-07): [0,23,0] Δ0s, 3 actor(s) shared |
| Alufa Aiye (2025) | bxruptENU8Q 138 min, 2025-11-01 | Ibinu Oba (GmRYSKjr-X8, 2026-04-07): [0,0,0] Δ0s, 4 actor(s) shared |
| Ilekun (2025) | hH-WaDKjpmA 147 min, 2025-09-14 | My Story (NdZX5asZ94M, 2026-04-06): [1,8,2] Δ0s, 1 actor(s) shared |
| Poison (2025) | lpUunMD3tgk 139 min, 2025-09-22 | My Future (uFGkL45qdLg, 2026-04-05): [0,0,0] Δ0s, 2 actor(s) shared |
| Oba Aole (2025) | dCBsa6415hQ 226 min, 2025-10-30 | Aare (President) (_zESZ6zYq-M, 2026-01-29): [0,0,0] Δ0s, 3 actor(s) shared; Eje Oba (Fc7e0aE9cPs, 2026-04-05): [0,0,0] Δ0s, 4 actor(s) shared |
| Spiritual House Wife (2025) | wUt3FvJGOag 135 min, 2025-05-23 | Oko Omo Aje (hPRWF1U50c4, 2025-11-29): [0,1,29] Δ0s, 3 actor(s) shared; Aya Mi (My Wives) (rHMZKtY3xHs, 2026-04-04): [1,15,0] Δ0s via Oko Omo Aje, 2 actor(s) shared; Oro Iyawo (4aSG7zYztK4, 2025-06-22): [1,15,6] Δ0s via Oko Omo Aje, 2 actor(s) shared; Iyanu (bGLLmXSJBfU, 2025-06-03): [0,0,0] Δ0s, 3 actor(s) shared |
| Ajele (2025) | 32RsyaOuCGY 123 min, 2025-09-30 | Code 44 (AmwZb2A5uJk, 2026-04-03): [0,0,0] Δ0s |
| Iyawo (Wife) (2026) | 73FBGAn3xAg 119 min, 2026-02-04 | Ara Kan (pPDxS34ZgRQ, 2026-03-31): [0,0,0] Δ0s, 2 actor(s) shared |
| Streets of Hope (2025) | GqOtvFFh8yE 118 min, 2025-09-09 | Iya Iyawo (_uhaj__7CIU, 2025-12-31): [3,2,0] Δ0s, 4 actor(s) shared; Nightmare (Alakaya) (hacQ0DEjXI0, 2026-03-31): [0,0,0] Δ0s, 3 actor(s) shared; Home (Alarina) (IHgYh_0oKeg, 2025-10-10): [0,0,0] Δ0s, 4 actor(s) shared |
| Oba Kudeti (2025) | LkNMWAqpH6w 135 min, 2025-06-29 | Ìjìyà ọlọ́run (IugTbqBvnb4, 2025-10-13): [32,3,0] Δ0s, 3 actor(s) shared; Tipa Tipa (ThVWzYnHnSc, 2026-03-30): [1,3,27] Δ0s via Ìjìyà ọlọ́run, 1 actor(s) shared |
| Killer Beings (2025) | SjTQ6_vJcAU 124 min, 2025-07-09 | Ole Nla (8ESmWFX4p0Q, 2026-03-29): [0,2,0] Δ0s, 2 actor(s) shared |
| Ajeji Ipadede (2025) | tdFfx4utMfQ 161 min, 2025-06-11 | Itumo 1750 (68Sz_Sem5Pk, 2025-12-29): [0,1,0] Δ0s, 3 actor(s) shared; Asiri Esun (ngE6hMkIGcM, 2026-03-29): [0,1,28] Δ0s, 2 actor(s) shared |
| Oba Omoyele (2025) | RgnGSJZse4w 124 min, 2025-11-08 | Asiri Aje (U58PbRWc1as, 2026-03-28): [31,1,2] Δ0s, 2 actor(s) shared |
| Ninioluwa (2025) | iZJyEuA9s_I 166 min, 2025-07-02 | Iyawo Wahala (I58HdOIrQGc, 2025-08-07): [0,0,1] Δ0s, 5 actor(s) shared; Dangerous Love (nHv4fz-mLzQ, 2026-03-28): [0,0,1] Δ0s, 3 actor(s) shared |
| Spiritual (Emi) (2026) | Dqzxs0wQ0F4 163 min, 2026-01-26 | Ogun Ayanmo (YbW31Ao_0YA, 2026-03-26): [0,0,0] Δ0s, 3 actor(s) shared |
| Come Home (2025) | Acq_NJWtzSs 119 min, 2025-07-05 | Ala Iya Oko (Mother-in-Law’s Dream) (2iV_ZuY0KV8, 2026-03-23): [0,0,0] Δ0s, 2 actor(s) shared |
| Awon Owo (2025) | dA4M0ePPZgY 128 min, 2025-05-18 | Agbara (Power) (JSJs6hWFpxQ, 2026-03-23): [0,0,0] Δ0s, 1 actor(s) shared |
| Alejo Oran (2025) | gsnWuJPEkHw 281 min, 2025-10-04 | Ojo Meta (ArCZv6g6LpA, 2026-03-22): [0,1,0] Δ29s, 2 actor(s) shared |
| Se Ife Ni (2025) | V3OsfitwNyo 130 min, 2025-08-29 | Virgin (Wundia) (b-6q7AproQ0, 2025-12-29): [0,0,0] Δ0s, 1 actor(s) shared; Chaotic Lovers (SmNtPCM2ijA, 2026-03-22): [0,0,0] Δ0s, 2 actor(s) shared |
| Egunmogaji (2026) | NC3af1rNNq0 209 min, 2026-02-26 | Omo Aje (3We4f56c7MI, 2026-03-22): [0,0,0] Δ0s, 2 actor(s) shared |
| Abiku Omo (2026) | WvmGoImuXpE 183 min, 2026-03-06 | Omo Oga Mi (LKERseUNFLA, 2026-03-21): [0,0,0] Δ0s, 3 actor(s) shared |
| Okiki (2025) | Q2v7PSWNxmM 113 min, 2025-08-24 | Ole Meji (1yV6ON7NMzc, 2025-12-20): [0,21,1] Δ0s, 1 actor(s) shared; Awon Ole Ogun (v9O1XssfElU, 2026-03-21): [0,3,1] Δ0s, 1 actor(s) shared; Iyawo Ole (zhepxcwiOXA, 2025-11-04): [0,0,9] Δ0s, 1 actor(s) shared |
| Ijakumo: the Uprising (2025) | Gi5B_5IZdoY 133 min, 2025-06-01 | Asiri Omo Mi (My Child's Secret) (PW0MWzroNWs, 2026-03-17): [0,0,35] Δ0s, 3 actor(s) shared |
| Ife Meta (2026) | jF2SfNHL1O8 107 min, 2026-01-08 | Flight Mode (g3sjnPqU1LE, 2026-03-17): [0,0,0] Δ0s, 2 actor(s) shared |
| Ashabi Onileke (2026) | wTOIqunL4AE 137 min, 2026-03-12 | Isekotu (TkxM8lhHyKg, 2026-03-17): [41,1,1] Δ0s, 3 actor(s) shared |
| Opake the Fearless (2025) | MXQpw1YiUyQ 169 min, 2025-12-11 | Aje Ogun Ina (Witch of Fire) (EpXtGHbAssk, 2026-03-16): [1,31,8] Δ0s, 3 actor(s) shared |
| My Path (2025) |  | Aya Meji (kMreMmSY5_8, 2026-01-17): [0,34,0] Δ0s via Olugbeja (the Defender), 1 actor(s) shared; Olugbeja (the Defender) (CQeVeT8p2Lg, 2026-03-16): [0,0,13] Δ0s, 2 actor(s) shared; Life Path (h3up1tEB9Cg, 2025-10-26): [0,26,0] Δ0s via Aya Meji, 2 actor(s) shared |
| Replica (2025) | vmwEucMGLl8 73 min, 2025-08-16 | Asiri Ejire (QIsDaNCG8xc, 2026-03-15): [2,4,14] Δ0s, 3 actor(s) shared |
| Bad Choices (2025) | Nd4_00xxAR0 123 min, 2025-07-16 | Idanwo Ife (Test of Love) (uWeN3W_xUUw, 2026-03-14): [0,0,1] Δ0s, 2 actor(s) shared |
| Ise Okunkun (2025) | qJLWd18pLeg 80 min, 2025-05-20 | Spiritual Debt (p0xaj91uFQQ, 2026-03-14): [,0,0] Δ0s, 2 actor(s) shared |
| Igi Aje (2025) | Vpp-JvqJm6Y 125 min, 2025-05-20 | Love Me (hi4Uhf8dniw, 2025-12-15): [28,0,9] Δ1s, 2 actor(s) shared; Eternal Bond (ajJqniUR7T8, 2026-03-13): [29,0,0] Δ1s, 2 actor(s) shared |
| Aye Kuro (2025) | 26hzqeyl7yU 74 min, 2025-06-17 | Ifura (Suspicion) (MgYIDl62TDc, 2026-03-12): [3,2,7] Δ0s, 1 actor(s) shared |
| Hidden Struggles (2025) | 4o9xTSlESOI 120 min, 2025-11-08 | Asiri Omo (SVCXQ-fJ8Zc, 2026-03-10): [0,0,0] Δ0s, 3 actor(s) shared |
| Ose Kan (2025) | BMaTiMgzed8 85 min, 2025-07-22 | Ogun Ekun (sZYRjGaz-ok, 2026-03-10): [26,0,1] Δ0s, 2 actor(s) shared |
| Osuntomiwa (2025) | wdLEQBLJ7Y8 161 min, 2025-07-05 | Oja Erupe (ElUlZMHNYcM, 2025-10-13): [0,9,1] Δ0s, 3 actor(s) shared; Idajo Olorun (jDnxpsWPFfI, 2026-03-10): [0,9,1] Δ0s, 1 actor(s) shared |
| Delilah Afoju (2025) | Wlc0OBpLyBU 96 min, 2025-09-08 | Iyawo Lamba (TaMFtG9DGSY, 2026-03-09): [0,0,0] Δ0s, 2 actor(s) shared |
| Ìgbà Àgbà (2025) | Q546tgUMN_A 169 min, 2025-06-13 | Omo Iku (ia-di-XKyGg, 2025-10-28): [0,3,0] Δ0s, 3 actor(s) shared; Ogun (War) (Yu8KYDIHiU8, 2026-03-08): [0,3,0] Δ0s, 3 actor(s) shared |
| Betrayed (Okunrin) (2025) | NdDEnR6Qz-c 138 min, 2025-08-09 | Ilu Aje (Wealth) (a7OlkPfFA_8, 2026-03-08): [0,0,19] Δ0s, 1 actor(s) shared |
| Fisayomi (2025) | TtrzQ8o5Drs 88 min, 2025-11-12 | Eewo (Forbidden) (n8len3S38Ls, 2026-03-08): [0,0,0] Δ0s, 1 actor(s) shared |
| Ori Ekun (2025) | 2gE6hOSZy04 162 min, 2025-07-07 | Police Force (Olopa) (FFk_3p69jJo, 2026-03-07): [1,4,0] Δ0s, 3 actor(s) shared |
| Olorun Arugbo (2025) | i7RkWb6HMIM 168 min, 2025-05-30 | Ancient God (h-B2E_yxGMI, 2025-07-19): [0,0,38] Δ0s, 2 actor(s) shared; God of Fire (jjvmL0KW36A, 2026-03-06): [0,0,38] Δ0s, 1 actor(s) shared |
| Aye Eru (2025) | vYGKay8Auz8 75 min, 2025-07-22 | The Demon (N1sJAhPwWtg, 2026-03-03): [8,0,1] Δ0s |
| Eranko (Beast) (2026) | oLwLlZtNRCw 73 min, 2026-01-05 | Bandits & Gangsters (-3HCvSyiBpI, 2026-03-03): [13,5,0] Δ0s, 3 actor(s) shared |
| Seven Doors (the Return of Esusu) (2025) | E2wx9PCbEEU 65 min, 2025-06-01 | My Woman (edwgCaq3u20, 2026-03-01): [0,0,0] Δ0s, 2 actor(s) shared |
| Jayeola (2025) | x9vBESanjKo 150 min, 2025-10-22 | My Brother (y4-G0oMMGjY, 2026-02-28): [0,0,0] Δ0s, 1 actor(s) shared |
| Niniola the Blind Singer (2025) | f_n0YEUsJo0 122 min, 2025-05-21 | Niniola (PutNlda5Qoc, 2025-10-14): [0,7,23] Δ0s, 1 actor(s) shared; Pain (Irora) (izKwNSp5WiM, 2026-02-28): [0,7,23] Δ0s, 1 actor(s) shared |
| Beyioku (2025) | Nx93KEpGq2Y 127 min, 2025-09-03 | Grandma (nk-FdEeWE6Y, 2025-11-07): [0,0,0] Δ0s, 4 actor(s) shared; Secret (Asiri) (azJUIjH70kc, 2026-02-27): [0,0,0] Δ0s, 3 actor(s) shared |
| General Iku (Mantanga) (2025) | cpqo46LBO9o 178 min, 2025-07-08 | Mission Impossible (bOC6ZrshGe4, 2025-11-03): [6,10,7] Δ0s, 4 actor(s) shared; Deadly (Oku) (W8B2rnGl-ek, 2026-02-23): [37,5,0] Δ0s, 3 actor(s) shared |
| Asiri Ololufe (2025) | NF9_isXnTAo 105 min, 2025-10-23 | Queen of Lamba (cEZ_7zUCvKY, 2026-02-21): [0,0,0] Δ0s, 2 actor(s) shared |
| Ijoba Adele (2025) | UtLcMY-vsqQ 92 min, 2025-07-04 | Ijoba Toriola (bHWHDRj0M4E, 2025-09-13): [0,0,0] Δ0s, 3 actor(s) shared; Throne (Ite) (w7UHdr8GeIE, 2026-02-19): [0,0,0] Δ0s, 2 actor(s) shared |
| Omobonike Benson (2025) | ROcomjnni5I 125 min, 2025-07-16 | Alangba (Baddies) (cAioUW9ARAc, 2026-02-19): [0,0,0] Δ0s, 3 actor(s) shared |
| Labake Ika (2025) | r9B-Krniw5M 148 min, 2025-10-21 | Ogo (Glory) (1iBGxrp4Lyg, 2026-02-15): [0,0,0] Δ0s, 1 actor(s) shared |
| Apata Werey (2025) | GvuYc4jyASE 125 min, 2025-07-21 | Igidigbo (mvyMGvcc_ac, 2025-11-02): [32,0,0] Δ0s, 2 actor(s) shared; Alive Till Dawn (igzqwW84NOU, 2026-02-15): [0,0,20] Δ0s, 2 actor(s) shared |
| Night Hustler (2025) | WIVj-exWzSs 115 min, 2025-07-27 | Aje (Witchcraft) (8GOk0oAB1vo, 2026-02-14): [3,5,2] Δ0s, 2 actor(s) shared |
| Kosara (2025) | ivYKVUg2xXs 105 min, 2025-10-21 | Baby Kosora (RZGCiuZnNVk, 2026-02-13): [0,0,0] Δ0s, 3 actor(s) shared |
| Ijoba Aami (2025) | rTecXcbikLM 161 min, 2025-10-20 | Ogun Iyawo (ZdJ0jNLHQ5g, 2026-02-13): [0,0,0] Δ0s, 2 actor(s) shared |
| Awon Iya Buburu (2025) | fFaDzckb4Ew 84 min, 2025-09-25 | Godmother (5N6tkROQvtU, 2025-10-25): [0,0,16] Δ0s, 3 actor(s) shared; Eru (Slave) (pORLFiujl6E, 2026-02-12): [3,22,5] Δ0s via Godmother, 2 actor(s) shared |
| Olori Awon Aye (2025) | yJZJsanR4Ac 129 min, 2025-05-28 | Lemboye (xCoBkkWddCY, 2025-10-16): [0,0,1] Δ0s, 3 actor(s) shared; Okiki (Fame) (ehQ4jS_hUS0, 2026-02-12): [0,0,1] Δ0s, 3 actor(s) shared; Baddie on Budget (atc9n0R1_ew, 2025-07-17): [0,0,0] Δ0s, 2 actor(s) shared |
| Woli Agba Adekola (2025) | z3494oM623M 165 min, 2025-10-09 | Case (Ejo) (gBfGTIyHp5s, 2026-02-10): [0,0,0] Δ0s, 2 actor(s) shared |
| Iya Mario (2025) | NLqASpEUZ_o 105 min, 2025-08-26 | Iya Oko Mi (Mother in Law) (uesPKaJiYy0, 2026-02-10): [0,0,1] Δ0s, 1 actor(s) shared |
| Sálọ́yá (2025) | BrNP4lC1OIo 155 min, 2025-06-02 | Oversabi Aunty (7Vcak-H4c9c, 2025-10-05): [0,5,0] Δ0s, 3 actor(s) shared; Warning (Ikilo) (643Q24h_Qyo, 2026-02-07): [0,5,2] Δ0s, 2 actor(s) shared |
| Lagbondoko (2025) | Dm4NigbOSmo 96 min, 2025-09-18 | Deceit (Itanje) (Y86hwy7ETkU, 2026-02-06): [28,0,0] Δ0s, 2 actor(s) shared |
| Suliyah Iranse (2025) | -rPTHPbR2kU 109 min, 2025-06-09 | Abebi Iku (zq_wYjixu2s, 2025-07-30): [2,1,0] Δ0s, 4 actor(s) shared; Lies (Eke) (IhXrnrgxkw0, 2026-02-06): [0,0,0] Δ0s, 1 actor(s) shared |
| Mama Mayegun (2025) | rjFGOg696kw 174 min, 2025-08-04 | Ija Aje (zi6RrLsHB8k, 2026-02-05): [0,0,0] Δ0s, 2 actor(s) shared |
| Ewure Oro (2025) | W7czOFB1ZWQ 82 min, 2025-11-19 | Alakoso (the Tyrant) (Aipx8FpdSGw, 2026-02-05): [0,1,26] Δ0s, 2 actor(s) shared |
| Oka Ori Ebe (2025) | zpsiAHsODEM 83 min, 2025-09-20 | Sin (Ebi) (AwZqiyYkDjs, 2026-02-03): [0,0,2] Δ0s, 3 actor(s) shared |
| Ayinla the Tailor (2025) | 5fgi3xVR034 79 min, 2025-10-16 | Fate (Kadara) (5PxLNltQ_XI, 2026-02-01): [0,0,0] Δ0s, 2 actor(s) shared |
| Oversabi Husband (2025) | slj5ZSfcw8k 77 min, 2025-09-27 | Emotional Wife (Imora) (ld4KbjF3Sfk, 2026-02-01): [0,0,0] Δ0s, 2 actor(s) shared |
| Akosile (2025) | gdiBqBLa68s 132 min, 2025-11-15 | Ogun Omo (I4oAcr-SSig, 2026-01-31): [0,0,8] Δ0s, 1 actor(s) shared |
| Disclosure (Ifihan) (2025) | hWvdnDgye4Y 139 min, 2025-08-23 | Baba Pada (Father Returns) (BD-iD6SKe9Y, 2026-01-26): [1,1,26] Δ0s, 2 actor(s) shared |
| Oro Word (2025) | mHflZ-61if8 172 min, 2025-12-19 | Aya Giga (XwQWu4UKfl4, 2026-01-25): [0,0,0] Δ0s |
| Emi the Spirit (2025) | Zpgccg-rmUU 154 min, 2025-06-25 | Ife Emi (GohZaZIFzpg, 2026-01-24): [1,5,0] Δ0s, 2 actor(s) shared |
| Deja Vu (Abayomi) (2025) | utBeOk85S1E 75 min, 2025-07-09 | For Better for Worse (szLX7IScseo, 2026-01-24): [1,2,0] Δ0s, 3 actor(s) shared |
| Olosho Merin (2025) | OKaK6CKE58k 61 min, 2025-07-02 | Ina Razor (RcWqWxBKEvQ, 2025-08-20): [0,0,0] Δ0s, 2 actor(s) shared; Asiri Igbeyawo (H19NKsKxsK4, 2026-01-23): [0,5,32] Δ0s, 2 actor(s) shared |
| Not My Mother (Akudaya) (2025) | CMNTlNEA-j8 95 min, 2025-08-25 | Love of Money (5Fv0ePvqHGM, 2026-01-22): [0,0,0] Δ0s, 2 actor(s) shared |
| Yimika's Lies (2025) | L0f3jiUrSew 97 min, 2025-11-14 | Ife Mi (My Choice) (mR_7Gr-upKY, 2026-01-22): [0,0,0] Δ0s, 2 actor(s) shared |
| Omo Ekun (2025) | cBQQYz_guCU 160 min, 2025-07-10 | Princess Love (dTB-Gtw5HHg, 2026-01-22): [1,3,0] Δ0s, 2 actor(s) shared |
| Ife Obinrin (2025) | ISLomHzM1PE 128 min, 2025-09-14 | Ebo Ikun (nbSjYvo3Gps, 2026-01-18): [35,0,0] Δ0s, 2 actor(s) shared |
| Master Chef (2025) | V4aLzzE9U7E 90 min, 2025-11-30 | Itele Alabe (Itele the Chef) (KQMPHhETHLY, 2026-01-18): [4,0,4] Δ0s, 1 actor(s) shared |
| Promiscious (Ìṣẹrẹ) (2025) | pYFUJ2yeJAk 60 min, 2025-07-09 | Asiri Aya (Bd8aD9Q2qdY, 2026-01-16): [0,0,37] Δ0s, 2 actor(s) shared |
| Ajoke Alagbo (2025) | YlSpqSeVtvs 165 min, 2025-08-19 | Eru Ale (DP78tSLelxw, 2026-01-12): [0,21,0] Δ0s, 2 actor(s) shared |
| Anisiwin (2025) | 4mnJTs_fkQs 157 min, 2025-08-28 | Asiri Eye (the Bird's Secret) (AWHFdL3ZFxc, 2026-01-06): [34,1,1] Δ0s, 2 actor(s) shared |
| Ife Gbona (2025) | IRWEnPgn4WQ 157 min, 2025-07-14 | Jealousy (Ifura) (--GiwYIZEUM, 2026-01-06): [0,0,0] Δ0s, 4 actor(s) shared |
| Ninalowo Ifoso (2025) | XZV1Kg8oW2I 151 min, 2025-06-04 | Ore (JZDRkVG8gvw, 2026-01-05): [0,0,1] Δ0s, 3 actor(s) shared |
| Merry Men (2025) | ZnSX5zlrPXc 103 min, 2025-10-26 | Ire Mi (yWzUmu1exHI, 2026-01-03): [8,1,32] Δ0s, 3 actor(s) shared |
| Jagbajantis (2025) | 22YCyQrdv6c 239 min, 2025-08-21 | Ile Eko (hq-d2HiFhHU, 2026-01-01): [36,9,10] Δ0s, 2 actor(s) shared |
| Apalara (2025) | EpEKennIV2k 120 min, 2025-05-22 | Jealousy (Apalara) (DJAAFN9Gt10, 2025-08-20): [7,2,4] Δ0s, 2 actor(s) shared |
| Blacklist (Oloriire) (2025) | MxyNZJkvv90 74 min, 2025-07-09 | Iyawo Keji (iLBvpuqlksE, 2025-12-30): [37,8,0] Δ0s, 3 actor(s) shared |
| Eje Gbodo San (2025) | -Lfi36HPcIg 135 min, 2025-06-22 | Kabiesi (Crown) (_-D_D4plDWM, 2025-12-29): [0,0,0] Δ0s, 2 actor(s) shared |
| Evil Desires (ẹru) (2025) | WFLkBCD23Ug 137 min, 2025-07-06 | Ounje Omo (Fruit of Labour) (aVvD5V9PX0A, 2025-12-22): [0,0,0] Δ0s, title credits disagree |
| Evil Eyes (Olowondara) (2025) | pmCSTZP3CKc 173 min, 2025-07-21 | Olowolayemo (r0yURVbzgEs, 2025-10-15): [0,0,0] Δ0s, 5 actor(s) shared; Boyfriend Issues (QZK8-egYVWI, 2025-12-20): [10,0,7] Δ0s, 5 actor(s) shared |
| Omolabake (2025) | N95d424JIAc 125 min, 2025-06-20 | Alumutu (S1oHtVJa-oI, 2025-12-17): [0,0,0] Δ0s, 1 actor(s) shared |
| Itan Wa (2025) | 0rXUHczkgDM 68 min, 2025-06-07 | Chef Tolu (7wgvEJFTBQE, 2025-08-23): [0,0,0] Δ0s, title credits disagree; Ireti (RdtDRaNrnWI, 2025-12-16): [3,0,0] Δ0s, title credits disagree |
| Ojiji (2025) | vUSaUxHvtzA 208 min, 2025-06-07 | Agbojo (pim_Ax7ut-c, 2025-12-14): [0,0,0] Δ0s, 2 actor(s) shared |
| Eje Ibi Mi (2025) | PCj73WJQH8Y 71 min, 2025-09-08 | Eje Ibi (1x-6zSbvwSM, 2025-12-13): [1,1,1] Δ0s, 6 actor(s) shared |
| Two Sisters (2025) | mdgwIvDYXP0 64 min, 2025-08-23 | Darasimi Onidan (1JWJOHZA4kk, 2025-12-08): [1,34,0] Δ0s, 3 actor(s) shared |
| Omije Irora (2025) | Zs11dFQdYwI 98 min, 2025-05-30 | Timu Timu (N9oEoJCcZsg, 2025-12-07): [4,3,3] Δ0s, 3 actor(s) shared |
| Ida Ife Keji (2025) | MowdY4tDPS0 84 min, 2025-08-28 | Keji (zosAWO8oYIw, 2025-12-06): [10,39,0] Δ0s, 5 actor(s) shared |
| Alase Aye (2025) | yWmrb2tH1uk 209 min, 2025-07-07 | Mufu Oloosha Oko (VBBSxG2_Cs8, 2025-12-05): [20,4,0] Δ0s, 4 actor(s) shared |
| Alabagbe (2025) | SPQZrY-BNjw 105 min, 2025-07-03 | Idan (BldchYGeRpY, 2025-07-11): [0,0,2] Δ0s, 2 actor(s) shared; Okete (vKOj9Mlsfzg, 2025-12-04): [1,0,3] Δ0s, title credits disagree |
| Scandal (2025) | Npa28l3cXzY 66 min, 2025-05-27 | Olododo Ni Mi (ep8R3v4126w, 2025-12-04): [5,0,7] Δ0s, 2 actor(s) shared |
| Oba Ite (2025) | zHn2xyPlBvE 66 min, 2025-07-27 | Obinrin Oba (nUMYLdn6Nu8, 2025-12-02): [0,1,30] Δ0s, 1 actor(s) shared |
| Deep Silence (2025) | hOXTeuATmjU 115 min, 2025-08-30 | Silence (xfZojyNHw1s, 2025-11-30): [0,3,0] Δ0s, 4 actor(s) shared |
| Osun Opo (2025) | _BSdNBs22kw 113 min, 2025-09-01 | Iya Osun (1X91aDWfjzg, 2025-11-26): [25,2,1] Δ0s, 1 actor(s) shared |
| Enu Mi (2025) | IrPBtkTs73A 132 min, 2025-09-15 | Asiri Idile Mi (LanjEK1ZUiE, 2025-11-18): [4,9,29] Δ0s, 2 actor(s) shared |
| Oga Ogun (2025) | vLwhBWd7Ncw 104 min, 2025-06-29 | No Rules (77yz2bnt0PA, 2025-08-25): [0,0,0] Δ0s, 3 actor(s) shared; Atoke Ijogbon (x8RLxlRHH1U, 2025-11-17): [0,6,0] Δ0s, 3 actor(s) shared |
| Idanmu Aye (2025) | B3EfD00aEC0 163 min, 2025-06-05 | Idanmu Adugbo (qRCrVCtJtag, 2025-11-16): [1,0,1] Δ1s, 3 actor(s) shared |
| Okanmiyan the Untold (2025) | 8D5oC_TIQSY 65 min, 2025-07-25 | Iyawo Aladun (ig73he_NZ2A, 2025-11-14): [32,0,0] Δ0s, 2 actor(s) shared |
| Asiri Eto (2025) | iR3_cSKZuQs 76 min, 2025-05-29 | First Love (8Rp8jhZS40c, 2025-11-07): [0,49,1] Δ0s, 4 actor(s) shared |
| Agbegbe Aye (2025) | jJvw47mm82w 74 min, 2025-06-06 | Oba Omo Aye (OVce2P2li7Y, 2025-11-05): [0,0,1] Δ0s, 3 actor(s) shared |
| Golden Boy (2025) | RSkK52VWI2Q 131 min, 2025-07-10 | Iyawo Idan (t71aX2qmEGQ, 2025-11-05): [0,0,0] Δ0s, 1 actor(s) shared |
| Oloro Aye (2025) | SGKHslARaYs 130 min, 2025-05-28 | Olugbeja Aye (_Z604TJ7C3o, 2025-08-13): [32,0,3] Δ0s, 4 actor(s) shared; Orisun Mi (-tDoPDGGGKI, 2025-11-03): [8,0,5] Δ0s, 4 actor(s) shared |
| Ije Ti Okunrin (2025) | HdYrW9FJllc 166 min, 2025-06-07 | Call for Action (H0BtUBOZx_U, 2025-10-28): [0,30,1] Δ0s, 3 actor(s) shared |
| Ede Meta (2025) | mcaBTzDc3Tg 143 min, 2025-06-15 | Ogo Olorun (ccIJsPpTZ20, 2025-10-20): [32,0,7] Δ0s, 3 actor(s) shared |
| Ogun Ole (2025) | 89mtnle3-nc 114 min, 2025-05-26 | Asiko Ife (goQXexoKyOY, 2025-10-19): [17,0,1] Δ0s, 1 actor(s) shared |
| Iran Mi (2025) | FGHSWOtx1UE 72 min, 2025-06-18 | Dead Or Alive (PeK3LQcZXGI, 2025-07-26): [11,5,0] Δ0s, 3 actor(s) shared; Afefe (Wind) (4e2TySzIRMQ, 2025-10-13): [0,0,0] Δ0s, 3 actor(s) shared |
| Ikúrò (2025) | OTT1kQEhBco 91 min, 2025-06-04 | Idajo Buruku (Hnp_2CpJKcU, 2025-10-11): [0,0,0] Δ0s, 2 actor(s) shared |
| Claws of Life (Alawọ) (2025) | rWsds3BmJ6U 64 min, 2025-07-13 | My Mistake (Alawọ) (IIfAtMBIPi4, 2025-09-29): [0,0,1] Δ0s, 3 actor(s) shared |
| Libra (Onileke) (2025) | qAK-_QeuXHs 89 min, 2025-07-24 | Balogun Agba (9wmZv9VfOj0, 2025-09-28): [1,0,0] Δ0s, 2 actor(s) shared |
| Olori Meta (2025) | Uwze8VS1fso 126 min, 2025-05-28 | Fiyin Ero Oja Adekola (QR0dM6QE6Cw, 2025-09-24): [0,0,0] Δ0s, 3 actor(s) shared |
| Iwogbe (2025) | _i5Pm8FeNF0 218 min, 2025-07-23 | Ogo Oba (ZCmmiJi3sd8, 2025-09-22): [2,1,0] Δ0s, 3 actor(s) shared |
| Egbe Ologbon (2025) | OdGSzyaimHw 198 min, 2025-06-05 | Olugbode Oba Ole (2bkvZ3_aSM0, 2025-09-19): [0,0,1] Δ0s, 2 actor(s) shared |
| Awon Ota Mi (2025) | oNs2mXcfCYY 80 min, 2025-05-30 | Sinners (ẹrọwọrọ) (VrXy8JnHBgQ, 2025-09-16): [0,0,0] Δ0s, 1 actor(s) shared |
| Kirakita (2025) | EahFww7wA6I 89 min, 2025-07-24 | Emptiness (O6f8G_50YIA, 2025-09-06): [0,0,0] Δ0s, 3 actor(s) shared |
| Arekereke (2025) | TTS7Qj2QIkc 110 min, 2025-06-01 | Aunty Sidi and Apa (4uq7RYL5TtU, 2025-09-03): [18,1,0] Δ0s, 1 actor(s) shared |
| Top Boy (2025) | TwpV9bLudYE 164 min, 2025-08-27 | Itele and Sidi (BIjYMFmYe68, 2025-09-01): [30,0,1] Δ0s, 5 actor(s) shared |
| Oloore Ofe (2025) | 89zwZA2EMeI 75 min, 2025-05-19 | Oloore Ife Mi (THCNg644xeQ, 2025-08-31): [0,0,0] Δ0s, 2 actor(s) shared |
| Itanran Awon Awo (2025) | h3qYHv4ES3Y 128 min, 2025-05-19 | Aiye Akamara (tifuxUNh1Wg, 2025-08-29): [0,0,0] Δ0s, 2 actor(s) shared |
| Awure Ifa (2025) | Kcd2FAGO5iE 152 min, 2025-06-03 | The Sepeteri Gang (p2zVkZpvgq8, 2025-08-20): [0,0,0] Δ0s, 2 actor(s) shared |
| Omo Emi (2025) | MIxVw6lK954 69 min, 2025-06-12 | Soke Sale (u81JADqP04o, 2025-08-16): [0,0,0] Δ0s, 3 actor(s) shared |
| Olorun Ola (2025) | IXJRR77DQj4 151 min, 2025-06-12 | Ola Olorun (_9cy8XfVBjA, 2025-08-16): [1,0,1] Δ0s, 3 actor(s) shared |
| Old Taker (2025) | 49rAVePfIOI 140 min, 2025-06-19 | Ado Ijongbon (Q6tfVRG8uWI, 2025-08-12): [0,12,0] Δ0s, 3 actor(s) shared |
| Alanu Mi Ni (2025) | cz7YQ2t7sJc 127 min, 2025-06-21 | Opo Osun (the Forbbidden) (ZS5og45sBzY, 2025-08-06): [0,0,0] Δ0s, 4 actor(s) shared |
| God of War (2025) | UVKl1JwlZu0 200 min, 2025-06-28 | Oba Amotekun (1FX5Ujjv4vs, 2025-08-05): [2,30,0] Δ0s, 3 actor(s) shared |
| Aroba Nla (2025) | 5WWZE8CuNeo 144 min, 2025-05-26 | Omo Sango (P2lB5zE-3aQ, 2025-07-29): [28,1,0] Δ0s, 3 actor(s) shared |
| Ilako (2025) | q94-CcDope8 127 min, 2025-06-19 | Slum King (WZZDfvMB53Q, 2025-07-23): [0,0,0] Δ1s, 3 actor(s) shared |
| Ogbontarigi Egbe (2025) | DyuY3xtQYIQ 186 min, 2025-05-31 | Demonic Cat (Orisa) (LXyAWuCJZ44, 2025-07-19): [0,0,0] Δ0s, 2 actor(s) shared |
| Eje Ati Omi (2025) | 7qh_9s4unE8 58 min, 2025-06-06 | Ijoba Iku (OarzHbBlxmo, 2025-07-07): [0,0,0] Δ0s, 1 actor(s) shared |
| Lewa Lai Opolo (2025) | 988kRBiA5vA 73 min, 2025-05-31 | Yetunde Onija (vQKf4EA7Ass, 2025-07-03): [0,0,0] Δ0s, 8 actor(s) shared |

## Totals (automated checks, not device playback)

| | 0.22.4 baseline (4 Dec 23:12) | 0.22.5 (5 Dec 20:40) |
|---|---|---|
| Yoruba films, playable at last automated check | 3,054 | 2,511 (−543) |
| All films, playable at last automated check | 15,719 | 15,181 (−538) |
| Films with 2+ streams from the same provider | 1,453 | 1,796 (+343) |
| Okiki Tv+ films listed | 2,068 | 1,526 |
| Films in catalogue | 17,908 | 17,364 |

The Yoruba figure falls by exactly the 543 consolidated copies. The overall figure falls by 538: the other +5 is the net effect of other channels' 4-hourly refreshes between the two counts. The lower counts are the same films counted once: no stream and no film was removed.

## Tests and live verification

- Test suite: 190 of 190 pass. New: test/okiki-duplicates.test.js (5 tests: every 0.22.5 group carries frame evidence and is pinned, and no entry is in two groups; every upload of every absorbed title is served under the kept film, which keeps its own upload; old IDs and old titles (Ikumeje Oba Ole and its four other titles); probable duplicates stay separate; the 63 additions from 0.22.4 are untouched).
- Updated tests: In Her Shoes (AFOREVO STAGE deleted its other "In Her Shoes" upload on 5 Dec, so the AFOREVO MAX film took the plain ID; the old ID now redirects through data/id-moves.json), Woman King (Okiki) now also holds its frame-identical "Oba Ologbon" copy, and the 0.22.4 re-yeared Ogun Ife now redirects on to Agbo Meji, of which it is a confirmed copy.
- Offline merge audit (server code, no network): 1,096 absorbed entries across all releases, 0 lost, 0 not returned; 1,438 of 1,438 available uploads returned; 1,096 old IDs resolve; 1,095 old titles find the kept film (the one miss is an older merged film, "How the Billionaire Ceo's Son Fell in Love…", whose uploads its channel deleted; unchanged by this release).
- Provider check on the release branch: passed.
- Live server, Okiki check (run 47568266321, commit 36781c8; repeated on 8b66971 as run 47578309617 with the same results plus the redirects below): version 0.22.5; 358 of 358 kept films return all expected streams with no repeats; 543 of 543 old IDs return the kept film's streams; 543 of 543 old titles find the kept film in search; 42 of 42 probable pairs still separate; YouTube oEmbed 917 of 917 videos public and embeddable.
- Live server, 0.22.4 Yoruba check (run 47568268334): all 63 additions, merged titles and moved IDs pass; 80 of 80 videos embeddable.
- Language live check: passed (server 0.22.5).
- Full live merge check (run 47568270653, 1 h 28 min, every merged film from all releases, server commit 36781c8): 804 of 804 kept films return every absorbed upload with no repeats; 1,093 of 1,096 old IDs and 1,092 of 1,096 old titles pass; 7,926 of 7,926 returned videos embeddable (oEmbed). Every reported failure was followed up:
  - 14 requests ended in "HTTP error" (3 old IDs, 3 searches, 8 alternates rows), all long-titled older films. Each one, repeated against the same code and data, returns exactly the expected streams and search result, so these were network errors (as in the 0.22.3 run).
  - 18 rows touched by 0.22.5 (16 alternates, 2 restored) "failed" because their expected stream lists predate this release. Each now returns every expected stream plus the copies added here. Nothing is missing.
  - In Her Shoes: AFOREVO STAGE deleted its other film of that name, so it moved to the plain ID and the old ID redirects.
  - Clara and Grace (6 rows across the older audits) plus two older merged films: their kept uploads were deleted by the channel in the 4 Dec 23:02 refresh, so the old IDs opened nothing. This predates 0.22.5. Follow-up commit 8b66971 redirects those IDs to the surviving copy of the same film (from the original same-film groups), plus Oosa (My Spirit), re-yeared by the same refresh. Live (run 47578309617): Clara, Grace and Oosa now return streams. The other two redirect correctly but return nothing, because every copy of those two films has since been deleted on YouTube, so the live check marks them failed.
  - Melissa: gained a second part on 4 Dec; the expectation is older (known since 0.22.3). The film plays.
  - 4 entries whose uploads the channel deleted (My Mother-in-Law…, Everything Michael Dappa…, She Said Over Her Dead Body…, How the Billionaire Ceo's Son…) and 2 that already expected no streams (Eve, Blind Evil): unchanged by this release.

## Found during the audit, not changed

- **Tubi links matched to the wrong film.** 63 of the 91 Tubi links that the Tubi discovery script matched to an existing catalogue film are a different film with the same name and similar running time, for example Eddie Murphy's *Boomerang* (1992) on Kolawole Ajeyemi's *Boomerang*, *Dragon* (2006, US fantasy) on Okiki's *Dragon* (now *Ogara Iku*), Joel Kinnaman's *Silent Night* (2023) on an Okiki film. They show only with "other free sources" switched on and open the Tubi app. Four of them sit on films consolidated here and moved with them unchanged. They were there before this release; fixing them changes the Tubi matching and is a separate decision.
- **Okiki retitling continues.** Okiki keeps uploading the same films under new titles, so new copies will keep appearing. They will show up as separate films until the next audit.
