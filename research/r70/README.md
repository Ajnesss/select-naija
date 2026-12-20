# R70 (20 Dec 2026): full Tubi UK and Plex catalogues, Tubi series, new-source attempts

Branch `r70`, from production cfdd360. Not pushed or deployed.
All checks were run from the UK in the built-in browser.

## Tubi UK
- Sweep:
  - both Nollywood collections, read in full (200 titles each);
  - 124 searches (languages, places, actors), then 250 more on the cast and directors of the Nigerian titles found;
  - 7,922 candidate titles, each checked against its own record.
- Result: 362 titles with country Nigeria, all DRM-free.
  - 331 films; 182 were already in data/tubi.json.
  - 24 series listings.
- data/tubi-extra.json (kept apart from the nightly data/tubi.json):
  - 127 new films (one short of 45 min left out);
  - 9 films joined to existing catalogue titles by the same IMDb id;
  - 12 left out because another catalogue title already has the name;
  - 14 new series with 745 episodes;
  - episode lists for the 5 Tubi series already in the catalogue, which had none (178 episodes);
  - left out: Unbroken and Clinically Speaking (name already used by YouTube series), a one-episode listing, a health anthology.
- Provider:
  - series support: each episode plays from its own public episode page;
  - the record is read from the page's embedded state by id. Episode pages carry the whole season, so reading by text position gave neighbouring episodes; a regression test covers this.
- Live check (public pages, signed out): 25 of 25 pass.
  - 9 new films and 16 episodes (Jemeji S1E1/2/100/259, Hush S1E1/130/260, My Siblings and I S1E1/60/120, Halita S1E1/S2E30, Diary of a Naija Girl S1E1/S3E10, Fatty and Sons Autos S1E13, The Olive S1E13).
  - Each one: full listed length, no encryption key, 720p.

## Plex (full UK free catalogue)
- Crawled 18,742 titles (17,790 films, 952 shows).
- Checked the country of all 8,474 titles from the two distributors that carry Nigerian films (Filmhub, Echelon Studios).
- Found 19 Nigerian films and 1 Ghanaian, 17 of them already mapped in R69.
- New: Funke! (2018, tt9038270, new title) and Across the Rising Sun (2020, tt8323996, also a new Tubi film, so Plex is its second source).
- No Nigerian series on Plex UK.

## New sources attempted
| Source | Finding | Verdict |
| --- | --- | --- |
| AfroLandTV (OTTera) | Public catalogue API; films need a free account; client-side IMA ads; terms warn against unauthorised use | Needs technical access: a free account (your approval) and AfroLandTV's agreement |
| Filmzie | Free AVOD; 2 Nigerian titles (earlier round); its search found no Nigerian titles | Not worth an integration |
| Pluto TV, Samsung TV Plus, Rakuten, DistroTV | Nigerian content is live FAST channels; Pluto's terms bar other tools | Not viable (live only / terms) |
| NolliStream, Circuits, Kava, Netflix, Prime | DRM or paid | Not viable |
| Dailymotion, Fawesome | Set aside as instructed | — |

## Watchlist (15)
- Ada Omo Daddy: playable since R69 (Tubi UK).
- No change for the other 14: paid, cinema-only, or not on Tubi UK or Plex.
- The Thin Line: only "A Thin Line Between You and Me" (2023) is on Tubi UK, a different film.

## Catalogue gate vs production cfdd360
- Titles: 18,510 → 18,651.
- Changed: 0.
- IDs: all kept.
- 5 series-level keys became per-episode keys for the 5 Tubi series that now list episodes (same series IDs).
- Tests: 351/351.
