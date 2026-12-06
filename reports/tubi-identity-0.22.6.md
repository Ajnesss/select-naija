# Select Naija 0.22.6 — Tubi matching integrity fix

Date: 5–6 December 2026. Full per-link evidence: reports/tubi-identity-0.22.6.json.

A Tubi link opens the film in the Tubi app or on Tubi's website, and is shown only with "other free sources" switched on. It is **not** a stream that plays inside Nuvio. Nothing in this release touches YouTube or FaithStream streams.

## Result

| | Count |
|---|---|
| Tubi links on catalogue films before | 151 (150 from Tubi discovery, 1 hand-added) |
| Wrong associations removed (proven different film) | **80** |
| — of the 63 found in 0.22.5 | 60 |
| — additional, not among the 63 | 20 |
| Uncertain associations excluded (not attached) | **17** (3 of them among the 63) |
| Valid associations preserved | **54** (53 verified by evidence + 1 hand-added) |
| Additional wrong *listing* removed | 1: *One Good Turn* (1996, US) was shown as a film of its own after its name-only match target disappeared |
| New attachments | 0 in the audit. The first nightly run with the new code then found the right Tubi film for *Different Worlds* (tt9012782, tubi 586400, same IMDb ID), in place of the wrong one removed (tubi 100021478, US 2024). |

Of the 63 from 0.22.5: 60 are proven different films and 3 are uncertain. All 63 are gone. The 20 extra wrong ones came from the same two routes: 12 name-plus-running-time matches that the 0.22.5 check missed because the years were close (for example *Social Media*, 2022, US, on a 2023 Nollywood film), and 8 links found by matching Tubi's URL slug to an IMDb-listed Nigerian film's name (for example *Antique*, 2008, Korea, and *The Big Fat Lie*, 2018, New Zealand).

## How identity was checked

For every Tubi title, Tubi's own page was read through the London check point (research/identity/tubi-pages.json, 250 of 250 pages): IMDb ID (214 have one), production country, year, actors, directors, synopsis and running time. Each was compared with the catalogue film it was attached to:

- the catalogue IMDb ID (IMDb-listed films);
- the YouTube channel and the uploader's own title and description (cast names, plot). TMDB details that an earlier script attached to uploads by name were **not** used, because they can belong to another film of that name (this is what made *Turning Tables* look like a match);
- TMDB country and synopsis for TMDB-listed films.

**Same** (attached) needs positive evidence and nothing that rules it out: the same IMDb ID; or a credited actor or director on both; or synopses that agree (at least 4 distinctive words and 35% of the shorter one, or two character names in common).
**Different** (removed): a different IMDb ID; a production country that is not Nigerian or Ghanaian for a Nollywood channel film, unless two or more credited people are shared (as with *Mama Cash*); or credited casts with no one in common.
**Uncertain** (not attached): no evidence either way, or only year or running-time disagreements.

A shared name only nominates a candidate. Name plus running time, or name plus year, never attaches a Tubi link.

## What changed in the system

- **src/tubi-identity.js** applies the rules above.
- **scripts/tubi-identity.js** decides each Tubi title's catalogue film, or none, and records the verdict, confidence, evidence and conflicts in data/tubi.json. **scripts/discover-tubi.js** runs it after its nightly refresh (the existing nightly job, no new job).
- **src/data.js** attaches a Tubi link only for the verdict "same". The old name-and-year fallback is gone, and a Tubi title can no longer be merged into another film by name and running time.
- Without a verified match:
  - a title from Tubi's Nollywood collection stays a title of its own (8 that were attached before are now separate);
  - a Tubi film that was found only by name is not shown when another film already has that name or it is not Nigerian or Ghanaian.
- **Discovery:** the title-first route no longer accepts name plus running time; it stores Tubi's page data and needs verdict "same". The sitemap route now stores Tubi's own page data instead of TMDB's. Proven-wrong finds are removed from data/tubi.json and remembered in its `rejected` list, so they are not fetched again (78 added).

## Removed: 80 wrong associations

| Tubi film | Catalogue film it was on | In the 63? | Route | Why it is a different film |
|---|---|---|---|---|
| Stranded (2015, Australia) — tubi 100006273 | Stranded (2022, NG) — tt23849124 | **new** | sitemap slug + name/year | Tubi's IMDb ID tt4678134 is not tt23849124; Tubi lists the production country as Australia; the catalogue film is from NG; year 2015 on Tubi, 2022 in the catalogue |
| Never Saw It Coming (2018, Canada) — tubi 100024025 | Never Saw It Coming (2019, NG) — tt15670174 | **new** | sitemap slug + name/year | Tubi's IMDb ID tt6858948 is not tt15670174; Tubi lists the production country as Canada; the catalogue film is from NG; running time 83 min on Tubi, 60 min in the catalogue |
| Shelter (2017, Israel, France, Germany) — tubi 600991 | Shelter (2014, US) — tt3136112 | **new** | sitemap slug + name/year | Tubi's IMDb ID tt6249434 is not tt3136112; year 2017 on Tubi, 2014 in the catalogue |
| She Said No (1990, United States) — tubi 495757 | She Said No (2026, Omoni Oboli TV) — snaija-yt-she-said-no-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Omoni Oboli TV); year 1990 on Tubi, 2026 in the catalogue |
| The Sisters (1938, United States) — tubi 100063573 | The Sisters (2025, RuthKadiri247) — snaija-yt-the-sisters-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (RuthKadiri247) |
| I Met a Girl (2020, Australia) — tubi 579250 | I Met a Girl (2024, RuthKadiri247) — snaija-yt-i-met-a-girl-2024 | yes | title-first (name + running time) | Tubi lists the production country as Australia; the catalogue film is a Nollywood channel film (RuthKadiri247) |
| Lucky Star (1929, United States) — tubi 100044662 | Lucky Star (2024, RuthKadiri247) — snaija-yt-lucky-star-2024 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (RuthKadiri247) |
| Social Media (2022, United States) — tubi 665817 | Social Media (2023, RuthKadiri247) — snaija-yt-social-media-2023 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (RuthKadiri247) |
| No Way Out (2008, Philippines) — tubi 100003225 | No Way Out (2026, Maurice Sam TV) — snaija-yt-no-way-out-2026 | yes | title-first (name + running time) | Tubi lists the production country as Philippines; the catalogue film is a Nollywood channel film (Maurice Sam TV) |
| I Want Your Man (2025, United States) — tubi 100061985 | I Want Your Man (2025, Maurice Sam TV) — snaija-yt-i-want-your-man-2025 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Maurice Sam TV) |
| Body and Soul (1981, United States) — tubi 466652 | Body and Soul (2025, Maurice Sam TV) — snaija-yt-body-and-soul-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Maurice Sam TV); year 1981 on Tubi, 2025 in the catalogue |
| Whatever It Takes (1998, United States) — tubi 672648 | Whatever It Takes (2025, Maurice Sam TV) — snaija-yt-whatever-it-takes-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Maurice Sam TV); year 1998 on Tubi, 2025 in the catalogue |
| Love Triangle (2013, United States) — tubi 467624 | Love Triangle (2024, Maurice Sam TV) — snaija-yt-love-triangle-2024 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Maurice Sam TV); year 2013 on Tubi, 2024 in the catalogue |
| Kidnapped (1974, Italy) — tubi 100007983 | Kidnapped (2020, FAAN TV) — snaija-yt-kidnapped-2020 | yes | title-first (name + running time) | Tubi lists the production country as Italy; the catalogue film is a Nollywood channel film (FAAN TV) |
| The Intruder (2016, Germany) — tubi 100036792 | The Intruder (2025, GEORGINA IBEH TV) — snaija-yt-the-intruder-2025 | yes | title-first (name + running time) | Tubi lists the production country as Germany; the catalogue film is a Nollywood channel film (GEORGINA IBEH TV); year 2016 on Tubi, 2025 in the catalogue |
| A Second Chance (2013, Australia) — tubi 342037 | A Second Chance (2024, GEORGINA IBEH TV) — snaija-yt-a-second-chance-2024 | yes | title-first (name + running time) | Tubi lists the production country as Australia; the catalogue film is a Nollywood channel film (GEORGINA IBEH TV); year 2013 on Tubi, 2024 in the catalogue |
| First Love (2020, Korea, Republic Of) — tubi 100008913 | First Love (2025, Uduak Isong TV) — snaija-yt-first-love-2025 | yes | title-first (name + running time) | Tubi lists the production country as Korea, Republic Of; the catalogue film is a Nollywood channel film (Uduak Isong TV); credited casts share no one (Daniel Etim Effiong, Debby Felix, Iveren Antiev / Jin Hye-kyoung, Pyo Ye-jin, Eun-Kyung Shin) |
| Finding Love (2024, United States) — tubi 100038718 | 'Finding Love (2023, Uduak Isong TV) — snaija-yt-finding-love-2023 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Uduak Isong TV) |
| Koko (2021, United States) — tubi 579088 | Koko (2022, Uduak Isong TV) — snaija-yt-koko-2022 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Uduak Isong TV) |
| The Initiation (1984, United States) — tubi 100049022 | The Initiation (2015, Nollywood RealnollyTV) — snaija-yt-the-initiation-2015 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Nollywood RealnollyTV); year 1984 on Tubi, 2015 in the catalogue |
| All That Glitters (2010, France) — tubi 100053049 | All That Glitters (2024, IBAKATV) — snaija-yt-all-that-glitters-2024 | yes | title-first (name + running time) | Tubi lists the production country as France; the catalogue film is a Nollywood channel film (IBAKATV); year 2010 on Tubi, 2024 in the catalogue |
| Two Sisters (2019, Malaysia) — tubi 100025072 | Two Sisters (2026, LibraTv) — snaija-yt-two-sisters-2026 | yes | title-first (name + running time) | Tubi lists the production country as Malaysia; the catalogue film is a Nollywood channel film (LibraTv); year 2019 on Tubi, 2026 in the catalogue |
| Boundaries (2024, United States) — tubi 100030683 | Boundaries (2025, LibraTv) — snaija-yt-boundaries-2025 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (LibraTv) |
| Falling for You (1995, United States, Canada, United Kingdom) — tubi 587248 | Falling for You (2025, OrjiTv) — snaija-yt-falling-for-you-2025-2 | yes | title-first (name + running time) | Tubi lists the production country as United States, Canada, United Kingdom; the catalogue film is a Nollywood channel film (OrjiTv); year 1995 on Tubi, 2025 in the catalogue |
| Playing With Fire (2023, United States) — tubi 100027004 | Playing With Fire (2016, Nollywoodpicturestv) — snaija-yt-playing-with-fire-2016 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Nollywoodpicturestv); year 2023 on Tubi, 2016 in the catalogue |
| Entanglement (2021, United States) — tubi 619874 | Entanglement (2015, Nollywoodpicturestv) — snaija-yt-entanglement-2015 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Nollywoodpicturestv); year 2021 on Tubi, 2015 in the catalogue |
| Now and Forever (1983, Australia) — tubi 519032 | Now and Forever (2015, Nollywoodpicturestv) — snaija-yt-now-and-forever-2015 | yes | title-first (name + running time) | Tubi lists the production country as Australia; the catalogue film is a Nollywood channel film (Nollywoodpicturestv) |
| Betrayed (2018, United States) — tubi 574318 | Betrayed: The Powerful Ghost of My Mother Came to Save Me from My Wicked Husband! (2026, Nigerian Movies Plus) — snaija-yt-betrayed-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Nigerian Movies Plus) |
| Nora (2000, Ireland, United Kingdom, Italy, Germany) — tubi 468612 | Nora: The Powerful Ghost of My Mother Came to Save Me from My Evil Heartless Stepmom (2025, Nigerian Movies Plus) — snaija-yt-nora-2025 | yes | title-first (name + running time) | Tubi lists the production country as Ireland, United Kingdom, Italy, Germany; the catalogue film is a Nollywood channel film (Nigerian Movies Plus) |
| Mara (2018, United States) — tubi 570250 | Mara: My Sister and Her Friends Poisoned Me to Death but My Ghost Is Back for Revenge (2025, Nigerian Movies Plus) — snaija-yt-mara-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Nigerian Movies Plus) |
| Dead End (2013, Uganda) — tubi 100058786 | Dead End: You Killed Me So U Can Marry My Daughter but My Ghost Will Stop the Wedding (2025, Nigerian Movies Plus) — snaija-yt-dead-end-2025 | yes | title-first (name + running time) | Tubi lists the production country as Uganda; the catalogue film is a Nollywood channel film (Nigerian Movies Plus) |
| Trapped (2025, China) — tubi 100061687 | Trapped: My Ghost Will Give This Family No Rest Until I Silence Those Who Killed Me (2024, Nigerian Movies Plus) — snaija-yt-trapped-2024 | **new** | title-first (name + running time) | Tubi lists the production country as China; the catalogue film is a Nollywood channel film (Nigerian Movies Plus) |
| The Monster (1994, Italy) — tubi 671673 | The Monster (2025, ROCKCELLY NOLLYWOOD FILMS TV) — snaija-yt-the-monster-2025 | yes | title-first (name + running time) | Tubi lists the production country as Italy; the catalogue film is a Nollywood channel film (ROCKCELLY NOLLYWOOD FILMS TV); year 1994 on Tubi, 2025 in the catalogue |
| My Kingdom (2001, Italy, United Kingdom) — tubi 100033566 | My Kingdom (2025, ROCKCELLY NOLLYWOOD FILMS TV) — snaija-yt-my-kingdom-2025 | yes | title-first (name + running time) | Tubi lists the production country as Italy, United Kingdom; the catalogue film is a Nollywood channel film (ROCKCELLY NOLLYWOOD FILMS TV); year 2001 on Tubi, 2025 in the catalogue |
| Flesh and Blood (2017, United States) — tubi 100008499 | Flesh and Blood (2023, ROCKCELLY NOLLYWOOD FILMS TV) — snaija-yt-flesh-and-blood-2023 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (ROCKCELLY NOLLYWOOD FILMS TV); year 2017 on Tubi, 2023 in the catalogue |
| Blind Date (1984, United States) — tubi 585490 | Blind Date (2020, BTAtv) — snaija-yt-blind-date-2020 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (BTAtv); year 1984 on Tubi, 2020 in the catalogue |
| Endless Love (1981, United States) — tubi 371079 | Endless Love (2022, BTAtv) — snaija-yt-endless-love-2022 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (BTAtv) |
| Obsession (1980, Canada) — tubi 100049747 | Obsession (2022, BTAtv) — snaija-yt-obsession-2022 | yes | title-first (name + running time) | Tubi lists the production country as Canada; the catalogue film is a Nollywood channel film (BTAtv) |
| Love Birds (2020, United States) — tubi 521979 | Love Birds (2020, BTAtv) — snaija-yt-love-birds-2020 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (BTAtv) |
| Heartless (2019, United States) — tubi 100027987 | Heartless (2018, BTAtv) — snaija-yt-heartless-2018 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (BTAtv) |
| You Never Know (2023, United States) — tubi 100002033 | You Never Know (2017, BTAtv) — snaija-yt-you-never-know-2017 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (BTAtv); year 2023 on Tubi, 2017 in the catalogue |
| Wrong Number (2025, United States) — tubi 100053211 | Wrong Number (2024, OLUCHI AFUNDU TV) — snaija-yt-wrong-number-2024 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (OLUCHI AFUNDU TV) |
| Broken (2026, United States) — tubi 100056339 | Broken (2023, OLUCHI AFUNDU TV) — snaija-yt-broken-2023 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (OLUCHI AFUNDU TV); year 2026 on Tubi, 2023 in the catalogue |
| Love Trap (2026, United States) — tubi 100055012 | Love Trap (2025, Uche Nancy tv) — snaija-yt-love-trap-2025 | **new** | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Uche Nancy tv) |
| Crazy Love (2023, United States) — tubi 100006955 | Crazy Love (2025, Uche Nancy tv) — snaija-yt-crazy-love-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Uche Nancy tv) |
| The Surrogate (2020, United States) — tubi 724501 | The Surrogate (2024, Uche Nancy tv) — snaija-yt-the-surrogate-2024 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Uche Nancy tv); credited casts share no one (Chinenye Nnebe, Chuks Omalicha / Jasmine Batchelor, Chris Perfetti, Sullivan Jones); year 2020 on Tubi, 2024 in the catalogue |
| Ignition (2001, Canada, United Kingdom) — tubi 507822 | Ignition (2022, Damilola Mike-Bamiloye) — snaija-yt-ignition-2022 | yes | title-first (name + running time) | Tubi lists the production country as Canada, United Kingdom; the catalogue film is a Nollywood channel film (Damilola Mike-Bamiloye) |
| Legion (1998, United States) — tubi 451361 | Legion (2021, Damilola Mike-Bamiloye) — snaija-yt-legion-2021 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Damilola Mike-Bamiloye) |
| InSight (2011, United States) — tubi 557209 | Insight (2026, AMCChannels) — snaija-yt-insight-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (AMCChannels) |
| What Lies Within (2023, United States) — tubi 100013829 | What Lies Within (2026, AMCChannels) — snaija-yt-what-lies-within-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (AMCChannels) |
| George! (1972, United States) — tubi 311756 | George (2026, AMCChannels) — snaija-yt-george-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (AMCChannels) |
| Surrogate (2022, Australia) — tubi 685728 | Surrogate (2024, AMCChannels) — snaija-yt-surrogate-2024 | yes | title-first (name + running time) | Tubi lists the production country as Australia; the catalogue film is a Nollywood channel film (AMCChannels) |
| The Intruder (1962, United States) — tubi 100060802 | The Intruder (2026, NollyReel) — snaija-yt-the-intruder-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (NollyReel); year 1962 on Tubi, 2026 in the catalogue |
| Love Birds (2011, United States) — tubi 514306 | Love Birds (2026, NollyReel) — snaija-yt-love-birds-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (NollyReel); year 2011 on Tubi, 2026 in the catalogue |
| Meant to Be (2012, United States) — tubi 712845 | Meant to Be (2026, NollyReel) — snaija-yt-meant-to-be-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (NollyReel); year 2012 on Tubi, 2026 in the catalogue |
| Till We Meet Again (2015, United States, Thailand) — tubi 499603 | Till We Meet Again (2026, nollynetwork) — snaija-yt-till-we-meet-again-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States, Thailand; the catalogue film is a Nollywood channel film (nollynetwork) |
| Kiss and Tell (2023, United States) — tubi 100007661 | Kiss and Tell (2025, nollynetwork) — snaija-yt-kiss-and-tell-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (nollynetwork) |
| Entanglement (2017, Canada) — tubi 516048 | Entanglement (2025, nollynetwork) — snaija-yt-entanglement-2025 | yes | title-first (name + running time) | Tubi lists the production country as Canada; the catalogue film is a Nollywood channel film (nollynetwork) |
| Checkmate (2016, United States) — tubi 512559 | Checkmate (2025, Mercyjohnsonokojie TV) — snaija-yt-checkmate-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Mercyjohnsonokojie TV); year 2016 on Tubi, 2025 in the catalogue |
| Boomerang (1992, United States) — tubi 312921 | Boomerang (2023, KolawoleAjeyemi Channel) — snaija-yt-boomerang-2023-2 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (KolawoleAjeyemi Channel); year 1992 on Tubi, 2023 in the catalogue |
| Love Thy Neighbor (2006, United States) — tubi 506536 | Love Thy Neighbor (2025, Royal Arts TV) — snaija-yt-love-thy-neighbor-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Royal Arts TV); year 2006 on Tubi, 2025 in the catalogue |
| Situationship (2025, United Kingdom) — tubi 100046167 | Situationship (2025, Royal Arts TV) — snaija-yt-situationship-2025 | **new** | title-first (name + running time) | Tubi lists the production country as United Kingdom; the catalogue film is a Nollywood channel film (Royal Arts TV) |
| No Way Out (2015, United States) — tubi 100022355 | No Way Out (2020, Royal Arts TV) — snaija-yt-no-way-out-2020 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Royal Arts TV); year 2015 on Tubi, 2020 in the catalogue |
| Insatiable (2023, United States) — tubi 705245 | Insatiable (2026, AFOREVO MAX TV) — snaija-yt-insatiable-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (AFOREVO MAX TV); year 2023 on Tubi, 2026 in the catalogue |
| Blood & Betrayal (2025, United Kingdom, United States) — tubi 100051681 | Blood Betrayal (2026, AFOREVO MAX TV) — snaija-yt-blood-betrayal-2026 | **new** | title-first (name + running time) | Tubi lists the production country as United Kingdom, United States; the catalogue film is a Nollywood channel film (AFOREVO MAX TV) |
| Silent Night (2023, United States, Mexico) — tubi 100067139 | Àwọn Ìgbéyànwò Jinle (2025, Okiki Tv+) — snaija-yt-awon-igbeyanwo-jinle-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States, Mexico; the catalogue film is a Nollywood channel film (Okiki Tv+) |
| The Inheritance (2021, Ukraine, United States) — tubi 611721 | The Inheritance (2026, Okiki Tv+) — snaija-yt-the-inheritance-2026 | yes | title-first (name + running time) | Tubi lists the production country as Ukraine, United States; the catalogue film is a Nollywood channel film (Okiki Tv+); year 2021 on Tubi, 2026 in the catalogue |
| Evil Eyes (2004, United States) — tubi 367688 | Evil Eyes (2026, Okiki Tv+) — snaija-yt-evil-eyes-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Okiki Tv+); year 2004 on Tubi, 2026 in the catalogue |
| Valley of Death (1989, United States) — tubi 711212 | Valley of Death (2026, Okiki Tv+) — snaija-yt-valley-of-death-2026 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Okiki Tv+); year 1989 on Tubi, 2026 in the catalogue |
| Dragon (2006, United States) — tubi 367684 | Ogara Iku (2025, Okiki Tv+) — snaija-yt-ogara-iku-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Okiki Tv+); year 2006 on Tubi, 2025 in the catalogue |
| Cursed (2016, Australia) — tubi 675903 | Cursed (2025, Okiki Tv+) — snaija-yt-cursed-2025 | yes | title-first (name + running time) | Tubi lists the production country as Australia; the catalogue film is a Nollywood channel film (Okiki Tv+); year 2016 on Tubi, 2025 in the catalogue |
| Broken Vows (1987, United States) — tubi 100004404 | Broken Vows (2025, Okiki Tv+) — snaija-yt-broken-vows-2025 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (Okiki Tv+); year 1987 on Tubi, 2025 in the catalogue |
| Accident (2017, South Africa, France) — tubi 694827 | Accident (2013, TECO BENSON TV) — snaija-yt-accident-2020 | yes | title-first (name + running time) | Tubi lists the production country as South Africa, France; the catalogue film is a Nollywood channel film (TECO BENSON TV); year 2017 on Tubi, 2013 in the catalogue; running time 91 min on Tubi, 49 min in the catalogue |
| The Curse (2013, United States) — tubi 449095 | The Curse (2025, AdaKirikiriTv) — snaija-yt-the-curse-2025-2 | yes | title-first (name + running time) | Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (AdaKirikiriTv) |
| The Untamed (2016, Mexico) — tubi 100010257 | The Untamed (2024, AdaKirikiriTv) — snaija-yt-the-untamed-2024 | yes | title-first (name + running time) | Tubi lists the production country as Mexico; the catalogue film is a Nollywood channel film (AdaKirikiriTv); year 2016 on Tubi, 2024 in the catalogue |
| The Accidental Spy (2026, United Kingdom, United States) — tubi 100067469 | The Accidental Spy (2017, NG) — tt6921426 | **new** | sitemap slug + name/year | Tubi's IMDb ID tt32915592 is not tt6921426; Tubi lists the production country as United Kingdom, United States; the catalogue film is from NG; year 2026 on Tubi, 2017 in the catalogue; running time 98 min on Tubi, 144 min in the catalogue |
| The Big Fat Lie (2018, New Zealand) — tubi 519978 | The Big Fat Lie (2019, NG) — tt10348020 | **new** | sitemap slug + name/year | Tubi's IMDb ID tt10874134 is not tt10348020; Tubi lists the production country as New Zealand; the catalogue film is from NG |
| The Visit (2015, Denmark, Austria, Ireland, Finland, Norway, Sweden, Netherlands) — tubi 100022211 | The Visit (2015, NG) — tt15119398 | **new** | sitemap slug + name/year | Tubi's IMDb ID tt3833746 is not tt15119398; Tubi lists the production country as Denmark, Austria, Ireland, Finland, Norway, Sweden, Netherlands; the catalogue film is from NG; running time 84 min on Tubi, 130 min in the catalogue |
| Antique (2008, Korea, Republic Of) — tubi 633216 | The Antique (2014, NG) — tt6794388 | **new** | sitemap slug + name/year | Tubi's IMDb ID tt1205551 is not tt6794388; Tubi lists the production country as Korea, Republic Of; the catalogue film is from NG; year 2008 on Tubi, 2014 in the catalogue |
| Different Worlds (2024, United States) — tubi 100021478 | Different Worlds (2020, NG) — tt9012782 | **new** | sitemap slug + name/year | Tubi lists the production country as United States; the catalogue film is from NG; year 2024 on Tubi, 2020 in the catalogue; running time 43 min on Tubi, 116 min in the catalogue |

## Excluded as uncertain: 17

| Tubi film | Catalogue film it was on | In the 63? | Now | Why uncertain |
|---|---|---|---|---|
| Munachi (2021, Nigeria) — tubi 100048281 | Munachi (2022, NG) — snaija-tmdb-movie-1250484 | no | own Tubi title | no credit, synopsis or IMDb evidence either way |
| Beautiful Liar (2022, Nigeria) — tubi 100003102 | Beautiful Liar (2024, GEORGINA IBEH TV) — snaija-yt-beautiful-liar-2024 | yes | not shown | no credit, synopsis or IMDb evidence either way |
| Out of Time (2025, Nigeria) — tubi 100056864 | Out of Time (2026, Frederick Leonard TV.) — snaija-yt-out-of-time-2026 | no | own Tubi title | running time 93 min on Tubi, 125 min in the catalogue |
| Cruel (2022, Nigeria) — tubi 100049690 | Cruel (2025, Nollywood RealnollyTV) — snaija-yt-cruel-2025 | yes | not shown | year 2022 on Tubi, 2025 in the catalogue |
| In Her Absence (2024, Nigeria) — tubi 100058797 | In Her Absence (2023, Nollywoodpicturestv) — snaija-yt-in-her-absence-2023 | no | not shown | no credit, synopsis or IMDb evidence either way |
| Not My Blood (2024, Nigeria) — tubi 100053521 | Not My Blood (2024, ROCKCELLY NOLLYWOOD FILMS TV) — snaija-yt-not-my-blood-2024 | no | not shown | no credit, synopsis or IMDb evidence either way |
| Crazy Couple (2025, Nigeria) — tubi 100068422 | Crazy Couple (2024, ROCKCELLY NOLLYWOOD FILMS TV) — snaija-yt-crazy-couple-2024 | no | not shown | no credit, synopsis or IMDb evidence either way |
| Love in Strange Places (2022, Nigeria) — tubi 100053958 | Love in Strange Places (2025, BTAtv) — snaija-yt-love-in-strange-places-2025 | yes | not shown | no credit, synopsis or IMDb evidence either way |
| In Between (2022, Nigeria) — tubi 100049691 | In Between (2023, OLUCHI AFUNDU TV) — snaija-yt-in-between-2023 | no | not shown | no credit, synopsis or IMDb evidence either way |
| When Love Ends (2023, Nigeria) — tubi 100061938 | When Love Ends (2023, Uche Nancy tv) — snaija-yt-when-love-ends-2023 | no | own Tubi title | running time 95 min on Tubi, 165 min in the catalogue |
| Entangled (2021, Nigeria) — tubi 100021691 | Entangled (2022, Uche Nancy tv) — snaija-yt-entangled-2022 | no | own Tubi title | running time 80 min on Tubi, 168 min in the catalogue |
| Situationship (2025, Nigeria) — tubi 100056985 | Situationship (2025, Royal Arts TV) — snaija-yt-situationship-2025 | no | own Tubi title | no credit, synopsis or IMDb evidence either way |
| For the Love of Zaram (2025, Nigeria) — tubi 100056965 | For the Love of Zaram (2025, Royal Arts TV) — snaija-yt-for-the-love-of-zaram-2025 | no | own Tubi title | no credit, synopsis or IMDb evidence either way |
| A Million Mercies (2025, Nigeria) — tubi 100057313 | A Million Mercies (2025, Royal Arts TV) — snaija-yt-a-million-mercies-2025 | no | not shown | no credit, synopsis or IMDb evidence either way |
| Chef for Hire (2025, Nigeria) — tubi 100057297 | Chef for Hire (2025, Royal Arts TV) — snaija-yt-chef-for-hire-2025 | no | own Tubi title | no credit, synopsis or IMDb evidence either way |
| Hidden Desires (2024, Nigeria) — tubi 100040546 | Hidden Desires (2024, Royal Arts TV) — snaija-yt-hidden-desires-2024-2 | no | not shown | no credit, synopsis or IMDb evidence either way |
| The Silent Intruder (2024, Nigeria) — tubi 100052531 | The Silent Intruder (2024, NG) — snaija-tmdb-movie-1242837 | no | own Tubi title | no credit, synopsis or IMDb evidence either way |

## Preserved: 53 verified (plus 1 hand-added)

| Tubi film | Catalogue film | Confidence | Evidence | Tubi link check |
|---|---|---|---|---|
| Rattlesnake: The Ahanna Story (2020, Nigeria) — tubi 100061282 | Rattlesnake: The Ahanna Story (2020, NG) — tt13890834 | high | same IMDb ID tt13890834 | ok |
| What No One Knows (2023, Nigeria) — tubi 100037889 | What No One Knows (2024, NG, GB) — tt24215588 | high | same IMDb ID tt24215588 | ok |
| Gwoza (2025, Nigeria) — tubi 100047943 | Gwoza (2025, NG) — tt37539115 | high | same IMDb ID tt37539115; synopses share 8 words (62%) | ok |
| Day of Destiny (2021, Nigeria) — tubi 100063447 | Day of Destiny (2021, NG) — tt15149712 | high | same IMDb ID tt15149712; synopses share 8 words (57%) | ok |
| Yeni (2025, Nigeria) — tubi 100048070 | Yeni (2025, NG) — tt38201042 | high | same IMDb ID tt38201042; synopses share 12 words (80%); synopsis names on both: Brilliant, Yeni | ok |
| Fate of Alakada (2020, Nigeria) — tubi 100060265 | Fate of Alakada (2020, NG) — tt11829884 | high | same IMDb ID tt11829884 | ok |
| A Country Called Ghana (2024, Ghana) — tubi 100051712 | A Country Called Ghana (2024, GH, NG) — tt32167216 | high | same IMDb ID tt32167216; synopses share 5 words (36%) | ok |
| Once Upon a Honeymoon (2024, Nigeria) — tubi 100065427 | Once Upon a Honeymoon (2024, NG) — tt33887354 | high | same IMDb ID tt33887354 | ok |
| Otiti (2022, Nigeria) — tubi 100020752 | Otiti (2022, NG) — tt14643640 | high | same IMDb ID tt14643640; synopses share 7 words (54%) | ok |
| The Thing About Pain (2024, Nigeria) — tubi 100045559 | The Thing About Pain (2024, NG) — tt34773041 | high | same IMDb ID tt34773041; synopses share 8 words (62%) | ok |
| Curse of the River (2025, Nigeria) — tubi 100052032 | Curse of the River (2025, NG) — tt37364062 | high | same IMDb ID tt37364062; synopses share 6 words (43%) | ok |
| In My Head (2022, Nigeria) — tubi 704115 | In My Head (2022, NG) — tt26693465 | medium | synopses share 13 words (93%) | ok |
| The Best Men (2021, Nigeria) — tubi 100013725 | The Best Men (2021, Uduak Isong TV) — snaija-yt-the-best-men-2021 | high | credited on both: Debby Felix, Deyemi Okanlawon, Akin-Tijani Balogun | unavailable on Tubi, hidden until it returns |
| No Truer Love (2024, Nigeria) — tubi 100049698 | No Truer Love (2024, OrjiTv) — snaija-yt-no-truer-love-2024 | high | credited on both: Pamela Okoye, Bryan Okoye, Ijeoma Charles, Ehi Achanya | unavailable on Tubi, hidden until it returns |
| Mama Cash (2026, United States) — tubi 100050306 | Mama Cash (2025, BTAtv) — snaija-yt-mama-cash-2025 | high | credited on both: Roxy Antak, Sandra Samuel (noted: Tubi lists the production country as United States; the catalogue film is a Nollywood channel film (BTAtv)) | ok |
| Mary Mary (2023, Nigeria) — tubi 100009054 | Mary Mary (2023, EDDIE WATSON TV) — snaija-yt-mary-mary-2023 | high | credited on both: Eddie Watson, Ruth Kadiri, Ese Eriata | ok |
| Love Thy Neighbor (2025, Nigeria) — tubi 100058531 | Love Thy Neighbor (2025, Royal Arts TV) — snaija-yt-love-thy-neighbor-2025 | medium | synopses share 7 words (47%) | ok |
| Forever Yours (2025, Nigeria) — tubi 100057321 | Forever Yours (2025, Royal Arts TV) — snaija-yt-forever-yours-2025 | medium | synopses share 7 words (58%) | ok |
| Love Stood Still (2025, Nigeria) — tubi 100057318 | Love Stood Still (2025, Royal Arts TV) — snaija-yt-love-stood-still-2025 | high | credited on both: Daniel Etim-Effiong; synopses share 7 words (50%) | ok |
| Grease to Grace (2025, Nigeria) — tubi 100057146 | Grease to Grace (2025, Royal Arts TV) — snaija-yt-grease-to-grace-2025 | medium | synopses share 9 words (56%) | ok |
| Secrets of the Crown (2025, Nigeria) — tubi 100061795 | Secrets of the Crown (2025, Royal Arts TV) — snaija-yt-secrets-of-the-crown-2025 | medium | synopses share 6 words (40%) | ok |
| Here Comes the Bride (2025, Nigeria) — tubi 100056800 | Here Comes the Bride (2025, Royal Arts TV) — snaija-yt-here-comes-the-bride-2025 | medium | synopses share 8 words (57%) | ok |
| A Ride to Love (2024, Nigeria) — tubi 100057507 | A Ride to Love (2024, Royal Arts TV) — snaija-yt-a-ride-to-love-2024 | medium | synopses share 6 words (46%) | ok |
| Heartbeat (2024, Nigeria) — tubi 100057417 | Heartbeat (2024, Royal Arts TV) — snaija-yt-heartbeat-2024 | high | synopses share 5 words (38%); synopsis names on both: Zik, Dera | ok |
| One Night in Lagos (2024, Nigeria) — tubi 100040596 | One Night in Lagos (2024, Royal Arts TV) — snaija-yt-one-night-in-lagos-2024 | high | credited on both: Miwa Olorunfemi, Bryan Okoye, Chioma Okafor | unavailable on Tubi, hidden until it returns |
| Still Falling (2021, Nigeria) — tubi 100054434 | Still Falling (2021, NG) — tt15149862 | high | same IMDb ID tt15149862; synopses share 5 words (45%) | ok |
| 4th Republic (2019, Nigeria) — tubi 632806 | 4th Republic (2019, US) — tt10279102 | high | same IMDb ID tt10279102 | ok |
| Sylvia (2018, Nigeria) — tubi 627987 | Sylvia (2018, NG) — tt8326250 | high | same IMDb ID tt8326250 | ok |
| Ada Omo Daddy (2023, Nigeria) — tubi 100054255 | Ada Omo Daddy (2023, NG) — tt30454010 | high | same IMDb ID tt30454010 | ok |
| Conversations in Transit (2024, Nigeria) — tubi 100043824 | Conversations in transit (2024, FR, NG) — snaija-tmdb-movie-1475290 | medium | synopses share 13 words (100%) | ok |
| Dinner (2016, Nigeria) — tubi 100056709 | Dinner (2016, NG) — tt6137968 | high | same IMDb ID tt6137968 | ok |
| One Lagos Night (2021, Nigeria) — tubi 100021702 | One Lagos Night (2021, US) — tt14211236 | high | same IMDb ID tt14211236; synopses share 12 words (100%) | ok |
| Mama Drama (2020, Nigeria) — tubi 100059194 | Mama Drama (2020, NG) — tt12424356 | high | same IMDb ID tt12424356; synopses share 5 words (45%) | ok |
| Living in Bondage: Breaking Free (2019, Nigeria) — tubi 100058435 | Living in Bondage: Breaking Free (2019, NG) — tt12539758 | high | same IMDb ID tt12539758 | ok |
| Who's the Boss (2020, Nigeria) — tubi 100066807 | Who's the Boss (2020, NG) — tt13370858 | high | same IMDb ID tt13370858; synopses share 11 words (92%) | ok |
| Timini (2024, Nigeria) — tubi 100054600 | Timini (2024, NG) — tt33317105 | high | same IMDb ID tt33317105; synopses share 13 words (93%) | ok |
| Taxi Driver: Oko Ashewo (2015, Nigeria) — tubi 100052995 | Taxi Driver: Oko Ashewo (2015, NG) — tt5112438 | high | same IMDb ID tt5112438 | ok |
| Lisabi: The Uprising (2024, Nigeria) — tubi 100065869 | Lisabi: The Uprising (2024, NG) — tt33255000 | high | same IMDb ID tt33255000 | ok |
| The Love Between Us (2020, United States) — tubi 680822 | The Love Between Us (2020, NG) — tt10198064 | high | same IMDb ID tt10198064; synopses share 4 words (44%) (noted: Tubi lists the production country as United States; the catalogue film is from NG) | ok |
| The Accidental Spy (2017, Nigeria) — tubi 100056711 | The Accidental Spy (2017, NG) — tt6921426 | high | same IMDb ID tt6921426; synopses share 5 words (36%) (noted: running time 104 min on Tubi, 144 min in the catalogue) | ok |
| Moms at War (2018, Nigeria) — tubi 627666 | Moms at War (2018, NG) — tt8844480 | high | same IMDb ID tt8844480 | ok |
| The Man for the Job (2022, Nigeria) — tubi 100062963 | The Man for the Job (2022, NG) — tt19800436 | high | same IMDb ID tt19800436; synopses share 6 words (46%) (noted: running time 127 min on Tubi, 75 min in the catalogue) | ok |
| Love You Me Single (2023, Nigeria) — tubi 100065514 | LOVE YOU ME SINGLE (2023, NG) — tt33087092 | high | same IMDb ID tt33087092; synopses share 7 words (50%) | ok |
| Out of Luck (2015, Nigeria) — tubi 100066811 | Out of Luck (2015, NG) — tt9440450 | high | same IMDb ID tt9440450 | ok |
| Three Thieves (2019, Nigeria) — tubi 627965 | Three Thieves (2019, NG) — tt11133472 | high | same IMDb ID tt11133472 | ok |
| The Arbitration (2016, Nigeria) — tubi 100053306 | The Arbitration (2016, NG) — tt5811182 | high | same IMDb ID tt5811182 | ok |
| The Department (2015, Nigeria) — tubi 100055486 | The Department (2015, US) — tt3811544 | high | same IMDb ID tt3811544 | ok |
| Soft Work (2020, Nigeria) — tubi 100022915 | Soft Work (2020, NG) — tt14274698 | high | same IMDb ID tt14274698 | ok |
| Couple of Days (2016, Nigeria) — tubi 632808 | Couple of Days (2016, NG) — tt9741588 | high | same IMDb ID tt9741588; synopses share 9 words (60%); synopsis names on both: Trouble, Ibadan | ok |
| Power of 1 (2018, Nigeria) — tubi 627971 | Power of 1 (2018, NG) — tt9220770 | high | same IMDb ID tt9220770; credited on both: Michelle Dede, Alexx Ekubo, Izu Ojukwu | ok |
| Blood & Oil (2019, Nigeria) — tubi 574320 | Blood & Oil (2019, ) — snaija-tmdb-movie-597235 | medium | synopses share 6 words (40%) | ok |
| Knockout Blessing (2018, Nigeria) — tubi 576694 | Knockout Blessing (2018, NG) — tt9208732 | high | same IMDb ID tt9208732; synopses share 6 words (43%) | ok |
| Memories Unforgotten (2022, Nigeria) — tubi 100044747 | Memories Unforgotten (2022, NG) — tt24019236 | high | same IMDb ID tt24019236; synopses share 9 words (69%) | ok |

The hand-added link (*Buddy Goes to Nollywood*, tt8355352, data/links.json) is unchanged. It was not part of Tubi discovery and was not re-verified here.

## Other Tubi titles (not attached to a catalogue film)

107 Tubi titles are listed as titles of their own: the 99 that were already separate (98 from Tubi's own "Nollywood Naija Tales" collection, plus *Light in the Dark*, a Nigerian film found through the sitemap) and the 8 uncertain ones above. These involve no matching: the film shown is Tubi's own entry. Two of the collection titles are not Nigerian (*Payday*, Barbados; *Roses Capsule*, US). Tubi files them under Nollywood, and they are left as they are.

## Tests and live verification

- Full suite: 201 of 201 pass. New: test/tubi-identity.test.js, 10 tests:
  - the known wrong matches are gone (Boomerang, Dragon, Silent Night, She Said No, The Inheritance, Antique, The Big Fat Lie, One Good Turn);
  - valid matches stay (Ada Omo Daddy, Mary Mary, Heartbeat, Mama Cash, The Accidental Spy);
  - uncertain ones stay apart (In Between, Turning Tables, Cruel);
  - every Tubi link on a catalogue film has verdict "same" (53);
  - same title from another country;
  - name and running time alone;
  - missing metadata;
  - conflicting metadata (different IMDb ID; same IMDb ID despite different running times; year/runtime-only conflicts; disjoint casts; shared credits against a foreign country label);
  - no Tubi title merged by name;
  - the loader rules on a fixture.
- Two older tests that encoded the removed behaviour (name-and-year attachment; Tubi merged by running time) were updated to the new rule.
- Offline, against the previous release:
  - 34,871 of 34,871 YouTube title–stream pairs unchanged;
  - the 18 FaithStream titles unchanged;
  - Plex and Prime Video links unchanged;
  - Tubi links 251 → 161 (89 removed from catalogue films, 1 wrong own listing removed).
- **Nightly discovery, first run with the new code** (run 47582099928):
  - title-first checked 21 more channel films against Tubi pages and accepted none;
  - the sitemap route found *Different Worlds* by its IMDb ID;
  - the run showed one bug: Tubi's collection listing has no country or IMDb ID, so the refresh blanked those fields and 7 verified links fell back to "uncertain". Fixed in the follow-up commit: a refresh never blanks a field read earlier, and the fields were restored from the page data. All 54 verified links are "same" again.
- Second nightly run (47583824843): all 173 Tubi titles kept their country and IMDb fields; the 54 verified links are still "same".
- Provider check on the release branch: passed. General live check (47585278706): passed.
- Live Tubi check (run 47585645475; server 0.22.6, commit e487612, the nightly data commit on top of the release), with "other free sources" switched on:
  - 50 of 50 verified links that Tubi currently reports available are shown;
  - the 3 verified links that Tubi reports unavailable (The Best Men, No Truer Love, One Night in Lagos) are hidden, as before, until Tubi has them again;
  - 97 of 97 removed or uncertain links are absent from the films they were on;
  - 147 of 147 audited films still return all their available YouTube streams;
  - with the setting off, 20 of 20 films checked show no Tubi link;
  - *One Good Turn* is no longer listed.
  - An earlier run of the same check stopped after a single request timed out; that request returns normally, and the check now retries and carries on.

## Limitations

- **Missing evidence leaves a link off.** 17 Tubi links that were probably right in some cases (Royal Arts TV films with the same name, year and running time) are not attached, because neither Tubi's credits nor the uploads' own text show a person or plot in common. They come back automatically if the evidence later appears.
- **Credit data is uneven.** The identity check compares only what is written down. A YouTube upload that names no actors can only be confirmed through its synopsis.
- **TMDB matching of YouTube uploads is still by name.** TMDB details (year, synopsis, poster) are attached to channel uploads by name, year and Nigerian origin (scripts/match-tmdb.js). That route can pick another film of the same name (*Turning Tables*). The Tubi check ignores those details, but the catalogue still shows them. Not changed here.
- **Tubi's own collection.** Tubi's own Nollywood collection includes two non-Nigerian films (*Payday*, *Roses Capsule*). They are listed as Tubi titles of their own.
- **Not tested on a device.** No Tubi link was opened on a phone or TV in this release; "shown" means the addon offers it, and "available" means the nightly check reached the Tubi page.

## Deployment

Version 0.22.6. Release commit e0534fc; follow-up cc099d7 (refreshes keep the identity evidence); the server reports 0.22.6 at commit e487612 (nightly data on top).
