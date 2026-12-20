# R71 (20 Dec 2026): Mum-first check, relabelled Tubi films, IMDb safeguard, link-count audit

Branch `r71`, from production b233145. Not pushed or deployed.

## Watchlist (15), by exact identity
| Title | In Nuvio? | Notes |
| --- | --- | --- |
| Ada Omo Daddy (2023, tt30454010) | Yes: Tubi UK, private install | 2h03m, checked full length, 720p |
| Adunni (Eniola Ajao, Odunlade Adekola, Lateef Adedimeji) | Yes: YouTube | Eniola Ajao Films TV (approved producer channel), 2h09m, health check passed 20 Dec 06:41. Not on IMDb/TMDB, so find it with Select Naija search, not Xperience |
| Jagun Jagun 2 | No | Netflix (4 Dec 2026). "Jagun Jagun 2 Experience" on YouTube is a different upload, not the film |
| Oversabi Aunty | No | Cinemas Dec 2025 |
| The Thin Line | No | Identity unconfirmed. "A Thin Line Between You and Me" (2023) and "That Thin Line" (2024) are different films |
| Orisa | No | Prime Video. "Orisa Kudeti", "Orisa Ewa" and "Oju Orisa" are different films |
| Lakatabu | No | Prime Video |
| Ori: Rebirth | No | Cinemas / Kava |
| The Four: No One Fights Alone | No | Cinemas from 4 Dec 2026 |
| Bestie (2026) | No | Cinemas from 16 Dec 2026. "Bestie" (2020, APATATV+, Wunmi Toriola) is a different film |
| Owambe Thieves | No | Cinemas / Kava |
| The Secret Lives of Baba Segi's Wives | No | Cinemas from 4/11 Dec 2026 |
| King Kosoko | No | Cinemas (FilmOne) |
| Warlord: Olori Ogun | No | Cinemas. "Warlord" 2025/2026 (Okiki Tv+) are different films |
| Oba Esugbayi (Eleko) | No | Cinemas (Mar 2026) |

## New content (branch r71)
- Nigerian productions Tubi UK labels with another country, identified by cast, director and story:
  - Klashes (2022, Chioma Akpotha, Zack Orji);
  - Dreaming of America (2025, Taiwo Oduala);
  - Father of Today (2019, Tchidi Chikere);
  - Road Trip (2026, Lagos series, 4 episodes).
- Live check (UK, public pages signed out): 7/7 pass. Full length, own record or episode, no key, 720p.
- Left out:
  - Made in Heaven (2016): a 2025 YouTube film has the name.
  - Diaspora or Ghanaian-led titles: Foreign Love, Yankee Hustle, Love Imbalance, Indebted, Sukura.

## Safeguard
- Tubi listed Made in Heaven (2016) with tt0044864, a 1950s film.
- IMDb ids implausibly old for a title's year are now never used to route Xperience requests (data.js and the Tubi builder).
- No existing route changed.

## Link count (read-only)
- /health "links" = data.allLinks.
  - 233b746: 39,284.
  - 5d35c16, a364606, b233145: 39,432 each.
- The +148 are all Tubi outside links (205 → 353) for the R70 Tubi titles; every other kind is unchanged.
- The 39,284 seen after the R70 deploy was read just before the new process started. Nothing to fix.

## Sources
- Tubi UK: Yoruba is exhausted (10 Yoruba + 5 English/Yoruba films; one Yoruba film is Ghanaian).
- Plex UK: exhausted in R70.
- YouTube: every Yoruba producer channel found in press searches is approved (OAFP TV, Muy Authentic TV, Femi Adebayo TV, Lateef Adedimeji TV, Toyin Abraham TV, Eniola Ajao Films TV, Okiki, APATATV+ and others). New uploads come in nightly.
- AfroLandTV: the remaining concrete candidate. Needs a free account (your approval) and AfroLandTV's agreement.

## Checks
- Tests: 355/355 with the server's command.
- Gate vs production b233145: 18,643 → 18,647 titles, 1,547 → 1,551 IMDb routes, 0 streams changed, removed or added.
