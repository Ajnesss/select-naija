# Round 65: content expansion (15 Dec 2026, local branch r65 from production 6ed05b4)

99 new complete films from six producer channels, with no changes to existing titles.

Each upload list was read from the channel's public uploads playlist in the built-in browser. Nothing commits to main, and no workflow was run. Every film:
- is embeddable by its own channel (oEmbed 200);
- plays in-app through the addon, with parts in order;
- is found by name in search;
- has no same-name clash in the catalogue that a frame check did not clear.

## Added

| Channel | Language | Films | Evidence |
|---|---|---|---|
| IK Ogbonna TV | English | 14 | BellaNaija (Nov 2026): My Brother's Shoes on IK Ogbonna TV, produced by IK Ogbonna. Guardian and BellaNaija (2017): Excess Luggage produced by IK Ogbonna. QED: he launched the channel for his own productions. Teasers on the channel announce each premiere. |
| Kanayo O Kanayo TV (re-enabled) | English | 43 | BellaNaija (Nov 2026): Bitter Union on Kanayo O. Kanayo TV, "under the Kanayo O. Kanayo TV banner". IK Ogbonna TV points to Old Wounds on this channel. Only films whose titles credit Kanayo O. Kanayo are listed. |
| Only Good Films TV | English | 12 | Shockng (Dec 2025): channel launch, producers Vincent Nwachukwu and JBlaze. BellaNaija (Mar and Dec 2026): For Better Or Worse and We Are All Guilty, produced by Vincent Nwachukwu. |
| Love Story Media | English | 14 | BellaNaija (Dec 2026): When Silence Sings on Love Story Media. AfricanMovieStar: Love Story Media is Stan Nze's presenting banner. |
| Amzadol Production TV (Dayo Amusa) | Yoruba 9, English 2 | 11 | Vanguard (Mar 2026): That Which Binds Us on "her official channel", produced by Amzadol Productions. Guardian (2022): Indu by Amzadol. |
| Peju Johnson TV | Yoruba | 5 | Legit.ng (Mar 2026): Right Thing "premiered on her YouTube channel". |

## Held

- **Ekwueme** (Kanayo O Kanayo TV, zHDNbFPdHmg): the same film as KOK TV's two-part Ekwueme (frame match).
- **Split** (Love Story Media): the 2019 film is already listed from Tubi.
- **Right Thing** (Peju Johnson TV): refuses embedding (oEmbed 401).
- **Kanayo O Kanayo TV:**
  - Everything In-Between and Beyond Betrayal: their titles don't name Kanayo O. Kanayo.
  - Lethargy: a single 31-minute series episode.
  - A clothing try-on clip and a chieftaincy video.
- **Love Story Media:** Unbound and Why I Will Not Carry My Sister's Baby are 30-40 minute shorts; one review video.
- **Dewunmi Iberu** (Amzadol): 2017 music launch videos.

## Investigated, not added (no independent evidence tying the channel to the producer)

| Channel | Full films |
|---|---|
| Biola Adebayo Ent. | 5 films (the rest is the Talk-to-B podcast) |
| OGIDAN TV | 35 Mide Martins / Afeez Owo films; Mide Martins TV is already approved |
| Jumoke Odetola | 12 |
| Lola Idije TV | 11 |
| Yewande Adekoya TV | 10 |
| Funmi Awelewa TV | 4 |

BammybestowedTV has no full films; When Silence Sings premiered on Love Story Media. Sagadeolu TV has 2 films.

## Revisited

- **Omotara Johnson:** Bukky Wright TV still has parts 3 (40 min) and 4 only. No change.
- **The Haunting Shadows:** no part 1 upload on any cached channel. No change.

## Checks against production 6ed05b4

- Titles: 18,334 → 18,433 (+99).
- Stream keys: 44,796 common, 0 changed, 0 removed, 198 added.
- Redirects: 1,369 unchanged; redirectsRejected 0.
- Manifest: identical.
- Tests: 323/323 pass.

## 19 Dec 2026: final 48-hour push (branch r65-rc, rebuilt on production main 445aa19)

Added:
- Deza The Great TV: 16 English films. Evidence: The Guardian says he "has recently been uploading on his own YouTube channel". The 81-minute interview is held.
- Kemz Mama: 2 English films (My Alien Lover, My Sunshine). Evidence: Shockng says the films were released directly through her channel.
- With Chude: Madam President, an English series, 3/3 episodes. Evidence: Brand Spur and BellaNaija name Joy, Inc. / Chude Jideonwo as producer; oEmbed author is With Chude.

Removed from the R65 set before release:
- 10 Kanayo O Kanayo TV films. Their frames match AFOREVO STAGE, AFOREVO MAX TV and NollyReel uploads already in the catalogue under other titles (2 of 3 frames ≤12 bits). The films are already in the catalogue under those titles.
- Twin Pranks (Amzadol). All three sampled frames are one still image, so the content can't be checked.

Rejected:
- Abazee Productions TV: the same films uploaded repeatedly under new titles.
- ChudeFilms: trailers and clips only.

Watchlist (15 titles), result on 19 Dec:
- Adunni: already playable in-app.
- Ada Omo Daddy: Tubi external link only.
- No legitimate free in-app source for the other 13: Jagun Jagun 2, Oversabi Aunty, The Thin Line, Orisa, Lakatabu, Ori: Rebirth, The Four, Bestie, Owambe Thieves, Baba Segi's Wives, King Kosoko, Warlord: Olori Ogun, Eleko. They are cinema, Netflix or Prime releases, or (The Thin Line) have no source found. YouTube copies found were re-uploads on unrelated channels, or different films with the same name.

Test fix: channel film counts are now minimums. The nightly refresh on main added Chika Ike TV's Hearts for Hire on 19 Dec, which made test/channels-r59.test.js fail on production main itself.
