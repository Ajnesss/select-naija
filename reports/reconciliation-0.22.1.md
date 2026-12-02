# Coverage reconciliation: 0.21.1 → 0.22.0 → 0.22.1

All comparisons use one definition (scripts/coverage.js: a film is playable when a complete upload is available on
YouTube at the latest status check; one primary language per film) and one set of status data (0.21.1's and 0.22.0's
merged, so a video checked at either point has a status). Figures marked "pre-release" do not yet include the status
check of the six new films and 26 new episodes, which runs after deployment.

## Hausa films

| | 0.21.1 | 0.22.0 | 0.22.1 (pre-release) |
| --- | --- | --- | --- |
| Hausa, as reported by coverage.js | 854 | 583 | 573 |
| Like-for-like (AREWA24 drama only + Ali Nuhu as Hausa) | 575 | 583 | 573 |

- 0.21.1 → 0.22.0: −303 AREWA24 non-drama entries (talk, magazine, cooking; including the interview "Tattaunawa ... Dadin
  Kowa", which the 0.22.0 report wrongly counted as drama), −3 AREWA24 drama entries folded into series episodes (Kwana
  Casa'in ×2, Dadin Kowa Sabon Salo), +24 Ali Nuhu films moved from "unconfirmed" (27 minus his 3 making-of uploads),
  +11 new: El-Mustapha 7 (Malam Zalimu, Saraki, Sawun Giwa, El-Mustapha, 'Yan Afrika Da Turawa, Qamshi, Girma), Bakan
  Gizo 2 (Dayan Biyun, Laure Munafuka), Dan Hajiya 1 (Dan Mallam Yaki Halin Mallam), Mansurah Isah 1 (Fanan).
  Like-for-like: 575 + 11 − 3 = 583.
- 0.22.0 → 0.22.1: −10. Ali Nuhu's FKD films had one entry per part: 16 part entries become 7 films (Adamsy 3→1, Mujadala
  2→1, Kuduri 2→1, Khusufi 2→1, Carbin Kwai 2→1, Madubin Dubawa 3→1, Ni Da Ke Mun Dace 2→1: −9), and "Alaqa S 3
  Episoeasonde 11" was an episode, not a film (−1; Alaqa now has 65 episodes).

## Igbo

| | 0.21.1 | 0.22.0 | 0.22.1 (pre-release) | 0.22.1 after status check |
| --- | --- | --- | --- | --- |
| Igbo row: titles listed | 1,428 playable labelled Igbo | 35 | 6 | 6 |
| Igbo-language playable films (primary) | 31 by title label | 31 | 3 | 6 if all three new uploads embed |

- The 0.22.0 row's 35 titles were 31 complete films plus 4 incomplete entries (Nchogha, part 11 missing; Nkoli Nwa
  Nsukka 1–8; Oso Ossia; Diamond Ossai). The report's "31" counted complete films; the row also lists incomplete ones.
- Of the 31, three have explicit Igbo-language evidence: Nwanyi Udi and Nwanyi Udi Na Omugwo (description: "shot in
  the rural tongue (Igbo language)"), Saint Ossai ("Nigerian Igbo Movie Subtitled in English"; with Oso Ossia and Diamond
  Ossai the six parts of one film). The other 28 had only "Latest Nigerian Nollywood Igbo movie" in the title — a label for
  South-East productions, most of them in English — and BTAtv's uploads declare English audio. 0.22.1 lists them as
  English (Nollywoodpicturestv 15, BTAtv 5 playable; the remaining were Nkoli Nwa Nsukka parts, now one English film).
- New Igbo-language films (cited sources, channels.json titleLanguages): Living in Bondage (1992) and Rattlesnake (1995)
  on PNATV; Onye Ozi (2013) on Obi Emelonye TV. Igbo-language episodes: 0.

## Totals

| | 0.21.1 | 0.22.0 | 0.22.1 pre-release | change 0.22.0 → 0.22.1 |
| --- | --- | --- | --- | --- |
| Films listed | 16,106 | 15,809 | 15,798 (+6 new not yet checked) | −11 folded/reclassified, +6 new |
| Films playable | 15,939 | 15,642 | 15,625 | −17 now, +6 expected after the check |
| Films unavailable | 167 | 167 | 167 | 0 |
| Episodes listed | 6,428 | 5,487 | 5,514 | +26 The Calabash, +1 Alaqa |
| Episodes playable | 6,423 | 5,481 | 5,482 | +1 now, +26 expected after the check |
| Series | 466 | 397 | 398 | +1 (The Calabash) |

Films 0.21.1 → 0.22.0 (playable): −303 AREWA24 non-drama, −3 AREWA24 drama folded into episodes, −3 Ali Nuhu making-of,
−1 Okiki Omonide re-upload (new video ID), +11 new Hausa films, +2 others (Omonide under its new ID; one Nigerian Movies
Plus upload). Episodes 0.21.1 → 0.22.0: −1,503 AREWA24 non-drama, −15 AREWA24 pieces regrouped, +36 AREWA24 drama, +540
from the new Hausa channels.

The 17-film drop 0.22.0 → 0.22.1 is entirely duplicate counting removed: Ali Nuhu parts (−9), the Alaqa episode (−1),
Nkoli Nwa Nsukka 8 part entries → 1 film (−7). No video was removed: every upload is still in a film or episode.

Language categories (playable films, primary): en 11,788 → 11,809 (+20 relabelled, +1 Nkoli); ha 583 → 573; ig 31 → 3;
yo 2,700, bin 239, several 3, unconfirmed 298 unchanged.

Backup ("alternative") streams 0.21.1 → 0.22.0: films 1,700 → 1,678 (the 22 removed were backups of AREWA24 non-drama
entries); episodes 220 → 104 (AREWA24 non-drama gone). Real backups added: +23 (AREWA24 drama 7 → 28, i.e. +21, after 3
former "backups" turned out to be episode pieces; new channels +2), not the "+20" reported. 0.22.1 adds none.
Films/episodes on more than one provider: 206 / 41, unchanged.

## Found, not changed

Two different films share the ID snaija-yt-woman-king-2026-2 (Okiki Tv+ "Woman King" and Nigerian Movies Plus "Woman
King: The Bald Maiden ..."), so only the first (Nigerian Movies Plus) is served and Okiki Tv+'s is hidden. Present since before 0.22.0; outside this round's scope.

AFOREVO STAGE now has four different uploads with the same title ("Drop Everything You Intend To Do And And Watch This
MindBlowing Family Movie", 90–190 min, 22 Nov – 1 Dec). Since the fourth arrived (the 2 Dec 00:06 refresh, before
0.22.1), none of them is listed, so In Her Shoes (AFOREVO MAX) lost its confirmed second stream ZVtUQc4mh-4: the only
regression in the 0.22.1 live merge check apart from the intended Ossai regrouping. Existing title logic, not changed here.

## Live checks (0.22.1, commit 006dd48)

- Language live check: all passed; Igbo row 6 films, none from English-labelled channels.
- Live merge check: kept 432/432, old IDs 528/528, alternates 1,372/1,372, Nigerian Movies Plus 2,637/2,637,
  cross-channel 62/62, oEmbed 7,009/7,009. Restored legacy entries 253/257: Saint Ossai, Oso Ossia and Diamond Ossai now
  return the six parts of the one film (intended), and In Her Shoes as above. Search misses 8 (8 in 0.22.0).
