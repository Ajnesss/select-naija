# Round 56 (10 Dec 2026): watchlist update for December releases, and the Adunni check (research only)

Nothing here is a Nuvio source. Cinema-only and paid-service titles are recorded for information only.
`data/releases.json` is unchanged; proposed edits are listed at the end.

## December 2026 releases (confirmed from dated press)

| Title | Confirmed release | Where to watch now (UK) | Free in Nuvio? |
| --- | --- | --- | --- |
| The Secret Lives of Baba Segi's Wives (EbonyLife, dir. Daniel Oriahi) | Nigerian cinemas 4 Dec 2026; UK/US/Canada/Ireland cinemas from 11 Dec (Nairametrics, 3 Dec) | Cinemas only. Biggest Nollywood opening of 2026, ₦162.6m (Technext). No streaming partner confirmed | No |
| Jagun Jagun 2: War of Warriors (Femi Adebayo) | Netflix from 4 Dec 2026, 2h41m (AceShowbiz; Brand Spur 6 Dec) | Netflix (subscription). UK availability not yet checked on a UK listing | No (paid) |
| The Four: No One Fights Alone (Funke Akindele, FilmOne) | UK cinemas from 4 Dec 2026 (30+ Odeon sites, plus Ireland); Nigeria 11 Dec (Nairametrics 5 Dec; Techloy) | Cinemas only | No |
| Bestie (Toyin Abraham) | Nigerian cinemas 16 Dec 2026 (BellaNaija) | Not yet released; no UK date found | No |

"Everything Is New Again" (Mercy Aigbe), which one December round-up lists, is a 30 Jan 2026 cinema release. It is not a December title and is not added.

## Status changes for existing watchlist entries
- Jagun Jagun 2: the date and Netflix destination are now confirmed (it was "Netflix exclusive from 4 Dec, UK not verified"). The runtime of 161 min (2h41m) differs from the 162 on file by one minute; keep 162 until TMDB confirms.
- The Four: correct `release` to "UK cinemas from 4 Dec 2026; Nigeria from 11 Dec" (it was "Global cinema release 11 Dec").
- Baba Segi: `release` is still correct (Nigeria 4 Dec, international 11 Dec); add "UK cinemas from 11 Dec".
- Warlord: Olori Ogun: JustWatch UK shows no streaming offer (checked 10 Dec). Unchanged.
- Orisa: Prime Video (subscription). Unchanged.
- Oversabi Aunty: FlixPatrol shows it in Netflix's Nigeria/Kenya top 10. There is no UK listing and no date, so it is unverified and not recorded.

None of these titles has a free, authorised, UK, DRM-free source. No source is added.

## Adunni (Eniola Ajao Films TV, iP_v1RFghEQ): already in the catalogue
- Entry: `snaija-yt-adunni-2026`, unchanged and with the same ID.
  - The registry has listed it since 29 Nov 2026 with status live.
- Identity: the upload title and description name Eniola Ajao, Odunlade Adekola, Latif Adedimeji and Kehinde Bankole. It is a Yoruba film.
  - The channel posted a separate trailer, vx_UjLCsTlY (91 s), the day before.
- Channel: UCJvspAiM9Md-DD5burA0zMA "Eniola Ajao Films Tv". It is on the approved list as the actress-producer's official channel.
- Completeness:
  - 7,731 s (2 h 9 min), one part, HD.
  - The health check passed all 7 checks on 9 Dec.
- Playback: the live `/stream` for this ID returns one YouTube stream (`ytId` iP_v1RFghEQ). Nuvio plays it in-app.
  - The checked-in line shows it was "checked 5 h ago" on 10 Dec.
  - It has not been tested on the Fire Stick.
- IMDb/TMDB: TMDB lookup "adunni|2026" found no match on 29 Nov, and no IMDb title was found for this film.
  - An Xperience request by IMDb/TMDB ID therefore cannot reach it. Search by name in the Select Naija catalogue does.
  - Nothing was mapped by title.
- Kept separate (different films): `snaija-yt-adunni-ten-over-ten-2025` and `snaija-yt-adunni-mi-2025` (Okiki Tv+, 98 and 81 min).
  - Also unrelated: "Adunni: Ogidan Binrin" (Funmi Ogidan Bello, cinemas 2025), Uche Agbo's "Adunni" (Ruth Kadiri) and a short of that name.
- Year 2026 is the upload year (yearIsUpload).

## Proposed edits to data/releases.json (not applied; 0.26.0 is unreleased)
- Jagun Jagun 2: `release` = "Netflix from 4 Dec 2026"; `checked` 2026-12-10.
- The Four: `release` = "UK cinemas from 4 Dec 2026; Nigerian cinemas from 11 Dec (FilmOne)".
- Baba Segi: append "; UK cinemas from 11 Dec".
- Do not add Adunni to releases.json. It is a YouTube premiere, not a cinema release, and its identity has no IMDb ID.

Sources: nairametrics.com 2026/12/03 and 2026/12/05; technext24.com/d8vk; brandspurng.com 2026/12/06; aceshowbiz.com 00263773; techloy.com (The Four UK release); bellanaija.com ?p=1792766; thenollywoodreporter.com ?p=16527; justwatch.com/uk/movie/warlord-olori-ogun; flixpatrol.com/title/oversabi-aunty; nollywire.com ?p=44841; watch.plex.tv/movie/adunni.
