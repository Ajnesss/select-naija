# Round 56 (10 Dec 2026): watchlist update for December releases, and the Adunni check (research only)

Nothing here is a Nuvio source. Cinema-only and paid-service titles are recorded for information only.
`data/releases.json` is unchanged; proposed edits are listed at the end.

## December 2026 releases (confirmed from dated press, corrected 10 Dec)

Three columns are kept apart: cinema, paid streaming, and free Select Naija playback. None of these titles has a free Select Naija source.

| Title | Cinema | Paid streaming | Free in Select Naija |
| --- | --- | --- | --- |
| The Secret Lives of Baba Segi's Wives (EbonyLife, dir. Daniel Oriahi) | Nigeria from 4 Dec 2026; UK, US, Canada and Ireland from 11 Dec (Nairametrics, 3 Dec). Biggest Nollywood opening of 2026, ₦162.6m (Technext) | None announced | No |
| Jagun Jagun 2: War of Warriors (Femi Adebayo) | None found | Netflix from 4 Dec 2026, 2h41m (AceShowbiz; Brand Spur, 6 Dec). Global date from press. **UK availability not confirmed** on a UK listing (JustWatch UK etc. not yet checked) | No |
| The Four: No One Fights Alone (Funke Akindele, FilmOne) | **UK from 4 Dec 2026** (30+ Odeon sites, plus Ireland, after a 29 Nov London premiere); Nigeria from 11 Dec (Nairametrics, 5 Dec; Techloy) | None announced | No |
| Bestie (Toyin Abraham) | Nigeria from 16 Dec 2026 (BellaNaija); no UK date found | None announced | No |

"Everything Is New Again" (Mercy Aigbe) appears in one December round-up, but it was released in cinemas on 30 Jan 2026. It is not a December title and is not added.

## Other watchlist entries checked
- Warlord: Olori Ogun: JustWatch UK shows no streaming offer (10 Dec). Unchanged.
- Orisa: Prime Video (subscription). Unchanged.
- Oversabi Aunty: FlixPatrol shows it in Netflix's Nigeria/Kenya top 10. There is no UK listing and no date, so it is unverified and not recorded.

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

## Applied to data/releases.json (0.26.0 branch data; not released)
- Jagun Jagun 2: `release` "On Netflix from 4 Dec 2026 (global release date per press reports). UK availability not confirmed on a UK listing". `availabilityUK` stays empty, because it only holds offers seen on a dated UK source.
- The Four: `date` 2026-12-11 → 2026-12-04 (first public cinema date, UK). `release` "UK cinemas from 4 Dec 2026 (30+ Odeon sites, plus Ireland); Nigerian cinemas from 11 Dec (FilmOne)".
- Baba Segi: `release` "Nigerian cinemas from 4 Dec 2026; UK, US, Canada and Ireland cinemas from 11 Dec".
- Bestie: `release` "Nigerian cinemas from 16 Dec 2026; no UK date found".
- Sources were added and `checked` set to 2026-12-10 on all four.
- `scripts/title-guard.js` re-run: identical verdicts. Only `generatedAt` changed, and that change was not kept.
- Adunni is not added to releases.json. It is a YouTube premiere with no IMDb ID, not a cinema release.

Sources: nairametrics.com 2026/12/03 and 2026/12/05; technext24.com/d8vk; brandspurng.com 2026/12/06; aceshowbiz.com 00263773; techloy.com (The Four UK release); bellanaija.com ?p=1792766; thenollywoodreporter.com ?p=16527; justwatch.com/uk/movie/warlord-olori-ogun; flixpatrol.com/title/oversabi-aunty; nollywire.com ?p=44841; watch.plex.tv/movie/adunni.
