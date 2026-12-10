# Round 59 (10 Dec 2026): producer channels approved on independent evidence; 45 new films (local branch)

Method:
- Started from round 40's "investigate" list. Those channels' owners are plausible, and their full upload lists were already stored from the YouTube API (`research/out/inventory.json`, research-channels inventory run).
- Looked for evidence that does not come from the channel itself: press items that name the channel, or name a film with its premiere date and the channel matches it.
- Approved channels were built with the normal importer (`node scripts/discover-youtube.js --reparse`): no API run, no new job.
- Availability: every accepted video was re-checked today through YouTube oEmbed in the built-in browser (UK). This confirms public, embeddable and the owner name.

## Approved (2)
| Channel | ID | Owner | Independent evidence |
| --- | --- | --- | --- |
| Blessing Obasi TV (@blessingobasitv) | UCIT1gRMia48fegizq1baniw | Blessing Jessica Obasi-Nze (D'Esparanza Media) | **Vanguard, 30 Dec 2025:** she releases up to two films a month "primarily through her YouTube channel" via D'Esparanza Media. **BellaNaija:** "Keep Loving on Blessing Obasi TV" (poster from her Instagram). The channel premiered KEEP LOVING (VONTRirz2IM, 14 Nov 2026) with "showing ONLY on BLESSING OBASI TV" promos. |
| Chika Ike TV (@chikaikenancy) | UCW6esd6iIQBxBKxIC6Gw8ag | Chika Nancy Ike (Chika Ike Production) | **The Guardian (Nigeria):** names Chika Ike among producers running YouTube channels, and her "Who Comes First?" premiering on 10 July. The channel premiered WHO COMES FIRST? (X_4dK4azaSY) on 10 July 2026 after a "Friday 10th July, 6PM" notice. Wikipedia gives her full name, Chika Nancy Ike, which matches the handle. |

Both channels' films are English-language Nollywood (Igbo/Edo-set romance and family dramas). No language is stated beyond English, and no subtitles are stated.

## Accepted films (45): all complete single uploads, 61–158 min, HD, English

Two Blessing Obasi uploads are excluded because they refuse playback outside YouTube (oEmbed 403), so Nuvio cannot play them: Blood and Hustle (4aKTeICUPQs) and Fall on Me (2a-8vXPFN4A). They are excluded with the channel `skip` rule.

| Channel | Title | Entry ID | Video | Runtime | Uploaded |
| --- | --- | --- | --- | --- | --- |
| Blessing Obasi TV | Baddie in Training | `snaija-yt-baddie-in-training-2026` | P-bexhinBp8 | 109 min | 2026-12-05 |
| Blessing Obasi TV | Bitter Sweet | `snaija-yt-bitter-sweet-2026` | UwXzT0LY4Wg | 113 min | 2026-05-26 |
| Blessing Obasi TV | Chasing Zaya | `snaija-yt-chasing-zaya-2025` | FgdAGxbfs3w | 84 min | 2025-02-28 |
| Blessing Obasi TV | Choosing You | `snaija-yt-choosing-you-2026-2` | sv7wTBALl6o | 71 min | 2026-02-12 |
| Blessing Obasi TV | Echoes of Us | `snaija-yt-echoes-of-us-2024` | G_p_3aiURow | 77 min | 2024-06-21 |
| Blessing Obasi TV | Finding Me | `snaija-yt-finding-me-2024` | nzR4kkBAhAU | 140 min | 2024-03-01 |
| Blessing Obasi TV | Husband Man | `snaija-yt-husband-man-2023` | vPJ74JrUWBo | 128 min | 2023-12-30 |
| Blessing Obasi TV | Irresistible You | `snaija-yt-irresistible-you-2025` | qIFaBXYz38s | 102 min | 2025-01-25 |
| Blessing Obasi TV | Keep Loving | `snaija-yt-keep-loving-2026` | VONTRirz2IM | 113 min | 2026-11-14 |
| Blessing Obasi TV | Keeping the Enemy | `snaija-yt-keeping-the-enemy-2023` | I74X6tkGHGM | 125 min | 2023-04-20 |
| Blessing Obasi TV | Lost Connection | `snaija-yt-lost-connection-2026` | DhTG5hSFUvw | 122 min | 2026-08-22 |
| Blessing Obasi TV | Love Beyond Words | `snaija-yt-love-beyond-words-2026` | xSXyNn1bgpQ | 124 min | 2026-04-19 |
| Blessing Obasi TV | Love and Other Problems | `snaija-yt-love-and-other-problems-2026` | DqtQTGKCyuo | 131 min | 2026-07-12 |
| Blessing Obasi TV | Love's Signature | `snaija-yt-love-s-signature-2026` | Cka3AXRBkvw | 139 min | 2026-10-23 |
| Blessing Obasi TV | Our Perfect Match | `snaija-yt-our-perfect-match-2026` | apRTBP_nkxE | 120 min | 2026-03-07 |
| Blessing Obasi TV | Rise Again | `snaija-yt-rise-again-2026` | 3ujHxEJMteg | 111 min | 2026-01-10 |
| Blessing Obasi TV | Shattered Grace | `snaija-yt-shattered-grace-2025` | RRfef40eNDQ | 106 min | 2025-08-02 |
| Blessing Obasi TV | Silver Cord | `snaija-yt-silver-cord-2024` | yK06AriIR0c | 124 min | 2024-02-09 |
| Blessing Obasi TV | Sister Agatha | `snaija-yt-sister-agatha-2026` | xK9YDX2G2NQ | 108 min | 2026-09-25 |
| Blessing Obasi TV | The Ex in Extra | `snaija-yt-the-ex-in-extra-2025` | AL0Z7dMPpvY | 64 min | 2025-05-24 |
| Blessing Obasi TV | The Recipient | `snaija-yt-the-recipient-2022` | 2NRj_2uc5X0 | 116 min | 2022-12-27 |
| Blessing Obasi TV | The Tenant | `snaija-yt-the-tenant-2024` | ACQjkFmFvuM | 115 min | 2024-01-12 |
| Blessing Obasi TV | Unguarded | `snaija-yt-unguarded-2024` | s93tXVaFDg8 | 124 min | 2024-08-09 |
| Blessing Obasi TV | Walls Between Us | `snaija-yt-walls-between-us-2025` | nNBISa5Znc0 | 132 min | 2025-11-22 |
| Blessing Obasi TV | Work It Out | `snaija-yt-work-it-out-2024` | enz5CWNDMJs | 61 min | 2024-05-03 |
| Chika Ike TV | A Safe Heart | `snaija-yt-a-safe-heart-2026` | L5kqxngFWsk | 158 min | 2026-05-29 |
| Chika Ike TV | Boss Man | `snaija-yt-boss-man-2025` | dapUIw8cUmg | 85 min | 2025-04-23 |
| Chika Ike TV | Closure | `snaija-yt-closure-2025` | lhL193COJQs | 135 min | 2025-11-21 |
| Chika Ike TV | Crossed Paths | `snaija-yt-crossed-paths-2024` | WlJ-arJf57Q | 82 min | 2024-10-09 |
| Chika Ike TV | Dreaming of You | `snaija-yt-dreaming-of-you-2026-2` | MrlidcuN7dk | 107 min | 2026-03-06 |
| Chika Ike TV | Healing Roxanne | `snaija-yt-healing-roxanne-2024` | W65IBUUWn3w | 87 min | 2024-12-04 |
| Chika Ike TV | In His Heart | `snaija-yt-in-his-heart-2025` | QCJENmHtdwA | 102 min | 2025-08-08 |
| Chika Ike TV | Lifetime of Lies | `snaija-yt-lifetime-of-lies-2026` | CxfRL2CMdlw | 137 min | 2026-08-07 |
| Chika Ike TV | Love Recipe | `snaija-yt-love-recipe-2026` | mD9acsfeEq8 | 132 min | 2026-09-04 |
| Chika Ike TV | More Than Love | `snaija-yt-more-than-love-2024` | QvQ0rXl_6Vg | 98 min | 2024-08-28 |
| Chika Ike TV | My Father’s Wife | `snaija-yt-my-father-s-wife-2026` | rH6b29Qmnl0 | 127 min | 2026-04-24 |
| Chika Ike TV | Paint My Love | `snaija-yt-paint-my-love-2025` | bYr1NcHQpiE | 102 min | 2025-06-18 |
| Chika Ike TV | The Lens of Love | `snaija-yt-the-lens-of-love-2024` | RMScF9rR3Qo | 125 min | 2024-06-05 |
| Chika Ike TV | The Only Way | `snaija-yt-the-only-way-2024` | 1LpSXZcShS4 | 99 min | 2024-05-09 |
| Chika Ike TV | The Wrong Bride | `snaija-yt-the-wrong-bride-2026` | ttG3KFXvB5U | 135 min | 2026-10-16 |
| Chika Ike TV | The Young Daddy | `snaija-yt-the-young-daddy-2024` | ElqRfX7vUvI | 127 min | 2024-09-18 |
| Chika Ike TV | Too Much Trouble | `snaija-yt-too-much-trouble-2026` | 090kx7EjR44 | 126 min | 2026-11-27 |
| Chika Ike TV | Trouble for Rent | `snaija-yt-trouble-for-rent-2026` | G5PwyHl3Wag | 126 min | 2026-01-30 |
| Chika Ike TV | Who Comes First ? | `snaija-yt-who-comes-first-2026` | X_4dK4azaSY | 137 min | 2026-07-10 |
| Chika Ike TV | Who He Loves | `snaija-yt-who-he-loves-2024` | jQhBLGXov4s | 111 min | 2024-08-14 |

Duplicate check: 7 titles share a name with an existing entry. Every one is a different film (year/runtime/channel differ), and they stay separate:
- Love Beyond Words: Uchenna Mbunabo 2025, 148 min; BTAtv 2022, 164 min.
- Choosing You: Rockcelly 2026, 213 min.
- Finding Me: TMDB tt36188455 2025, 155 min.
- Husband Man: 2018, 113 min.
- My Father's Wife: 2022, 442 min.
- Dreaming of You: NollyReel 2026, 134 min.
- More Than Love: 2021 and 2022 entries.

No other existing entry is affected by the new uploads.

## Still "investigate" (no independent link found this round)
- Funmilayo Omikunle TV: the only Yoruba candidate, with Ponle and What Is Marriage? 1–3. Still no press or company post naming the channel.
- Pamela Okoye TV: the Tribune profile (1 Aug 2026) names her company Pamela Okoye Production Ltd but not the channel. Only celebrity-bio sites name "Pamela Okoye TV".
- onyiialexTV, CHIOMA NWAOHA PREMIUM TV, CHIZZYFLIX (Chizzy Alichi), Uche Nancy Update Tv, AWELE HANSEL TV 365: searched with recent film titles; nothing ties a channel to its person.
- The rest of round 40's investigate list was not re-searched.

## Leads needing an inventory run first (not inventoried, so the importer cannot build them yet)
Producer channels named by the press but not in the stored lists. Verified uploads can only be listed with an API run, which needs approval because the research workflow commits to main:
- IK Ogbonna TV (BellaNaija: "My Brother's Shoes on IK Ogbonna TV").

## Result
- Titles go from 18,230 to 18,275 (+45). Links go from 38,555 to 38,600.
- In-app streams go from 36,757 to 36,802 (+45). Every new entry plays in-app (ytId).
- Existing IDs, redirects (1,345), ID moves and the registry entries are unchanged; 45 new registry entries were added.
- Manifests are unchanged. One browse row (English) gains the new films.
