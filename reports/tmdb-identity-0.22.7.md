# Select Naija 0.22.7 — TMDB film identity matching

Date: 6 December 2026. Per-title evidence: reports/tmdb-identity-0.22.7.json. TMDB's own records, read for this audit: research/identity/tmdb-evidence.json.

This is about **metadata**: the year, poster, synopsis, genres, running time and IMDb ID that the catalogue shows for a channel upload. It says nothing about whether a stream plays, and no stream was changed.

## Result

| | Count |
|---|---|
| Catalogue entries carrying TMDB details (associations audited) | **100** (63 YouTube, 12 Dailymotion, 25 Tubi titles) |
| Confirmed correct, details kept | **54** (55 after the first nightly run: *Withered* on Tubi) |
| Proven wrong, details removed | **21** |
| Uncertain, details no longer imported | **25** |
| Films or entries deleted, merged or renamed | 0 |
| Streams changed | 0 (35,069 links before and after) |

After the change, 46 of these titles show their own upload data again (the uploader's year, thumbnail and description), and 46 served titles keep TMDB details. Before, 89 served titles had them; the difference is titles that several entries share after earlier same-film merges.

TMDB's cache also holds 78 more name matches for titles that no longer exist under that name. None of them is applied without a "same" verdict.

## How the old matching worked, and why it went wrong

scripts/match-tmdb.js searched TMDB by the upload's name. It took the first result that had the same name, a Nigerian production country, and a year no later than the upload. It then copied TMDB's year, poster, synopsis, genres, running time and IMDb ID onto the upload. Name, country and a loose year were the whole test.

Nollywood reuses titles all the time. So a Rockcelly *Chief Daddy* (Kanayo O. Kanayo, Destiny Etiko) got the poster, year and synopsis of EbonyLife's 2018 *Chief Daddy*, and Uche Nancy TV's *Turning Tables* got another film's synopsis, which then looked like Tubi evidence.

## The new rule

A name match is only a **candidate**. scripts/tmdb-identity.js compares TMDB's own record with the uploader's own data:
- **TMDB's record:** cast, directors, producers, production companies, release date, countries, synopsis and running time.
- **The uploader's data:** names credited in the upload titles and in "Starring:"/"Cast:" lines, the director and production house it names, the channel, the upload date, the synopsis and the running time of all parts.

It applies these verdicts (src/tmdb-identity.js):
- **Same** (details imported): positive evidence and nothing against it. Positive evidence is a credited person on both, matching synopses (at least 4 distinctive words, 35% of the shorter, or two names other than title words), or TMDB's production company being the channel. Two credited people in common, or two kinds of evidence, outweigh a running-time or title-year difference.
- **Different** (details removed): any of these, unless two credited people are shared:
  - credited casts with no one in common;
  - a director the uploader names who is not TMDB's director;
  - a production house the uploader names that is not one of TMDB's companies;
  - a TMDB release more than 30 days after the upload;
  - a non-Nigerian/Ghanaian production for a Nollywood channel upload.
- **Uncertain** (details not imported): no evidence either way, or only soft conflicts. Soft conflicts are a running-time difference or a year in the upload title, which is often marketing ("Latest 2018" on a 2008 classic).

src/data.js imports TMDB details only for verdict "same" with the same TMDB ID. Nothing is invented: an uncertain title simply keeps what the uploader gave it.

The nightly job (scripts/match-tmdb.js, in the existing nightly verification) now stores TMDB's full record with each candidate. That includes credits, which it reads once for older candidates. The nightly job then writes data/tmdb-identity.json. No new job.

## Significant errors found

- *Chief Daddy* (Rockcelly, 2025) showed EbonyLife's 2018 *Chief Daddy*: different cast; the uploader names Rockcelly Films as the production house.
- *Gangs of Lagos* (Rockcelly, 2023, Queen Nwokoye) showed the Amazon/Greoh 2023 film: production house Rockcelly vs Greoh Studios and Amazon Studios.
- *Oversabi Aunty* (Okiki, uploaded 5 Oct 2025) showed Toyin Abraham's cinema film, released 19 Dec 2025, after the upload. This matches the 0.22.4 finding that Okiki's film is a different one.
- *Turning Tables* (Uche Nancy TV, 2022: Chinenye Nnebe, Ray Emodi) showed Austin Nwaolie's film.
- *Japa* (APATATV+ Yoruba comedy, 2023) showed *Japa!* (2024, Adesua Etomi-Wellington).
- *In Her Shoes* (Maurice Sam, Ruth Kadiri, 2025) showed the 2013 film (Oge Okoye).
- Films with entirely different casts:
  - *My Blood* (2022), *Vanity*, *Pretty Liar*, *Put a Ring on It*, *A Father's Love*, *Alive Till Dawn* and two Okiki *Iyawo Ore Mi* uploads;
  - *Money Power* and *King of Thieves* (Rockcelly) were also given other companies' films.
- *Mother's Love* (Rockcelly), *Someone Special* and *Broken Mirror*: the uploader names a different production house or director.
- *My Blood* (2021) and *The Man of God* (2021) were given films released after the upload. The Netflix *The Man of God* came out in April 2022.

## Proven wrong: 21

| Upload (catalogue entry) | TMDB record it was given | Why it is a different film |
|---|---|---|
| Japa — snaija-yt-japa-2023 (APATATV+, uploaded 2023-12-02) | Japa! (2024-03-07; Adesua Etomi-Wellington, Bolaji Ogunmola; dir. Isioma Osaje) | credited casts share no one (upload: Sisi Quadri, Olaide Oyedeji; TMDB: Adesua Etomi-Wellington, Bolaji Ogunmola, Seun Ajayi); TMDB release 2024-03-07 is after the upload (2023-12-02) |
| A Father's Love — snaija-yt-a-father-s-love-2024 (Uchenna Mbunabo Tv, uploaded 2024-04-29) | A Father's Love (2024-05-31; Yvonne Jegede, Uche Jombo; dir. Sebastian Ukwa) | credited casts share no one (upload: FREDERICK LEONARD, CLINTON JOSHUA, LINDA OSIFO; TMDB: Yvonne Jegede, Uche Jombo, David Jones David); TMDB release 2024-05-31 is after the upload (2024-04-29) |
| In Her Shoes — snaija-yt-in-her-shoes-2025 (Maurice Sam TV, uploaded 2025-01-07) | In Her Shoes (2013-05-25; Oge Okoye, Yemi Blaq; dir. Rukky Sanda) | credited casts share no one (upload: MAURICE SAM, RUTH KADIRI; TMDB: Oge Okoye, Yemi Blaq, Rukky Sanda) |
| Someone Special — snaija-yt-someone-special-2023 (Uduak Isong TV, uploaded 2023-03-16) | Someone special (no date; no cast; dir. Seun "Sheffy" Sonoiki) | the uploader credits director Michael Olowojaiye; TMDB lists Seun "Sheffy" Sonoiki |
| My Blood — snaija-yt-my-blood-2021 (Nollywoodpicturestv, uploaded 2021-04-16) | My Blood (2022-08-26; Nancy Isime, Bolanle Ninalowo; dir. Kayode Kasum) | TMDB release 2022-08-26 is after the upload (2021-04-16); running time 100 min on TMDB, 249 min uploaded |
| Mother's Love — snaija-yt-mother-s-love-2026 (ROCKCELLY NOLLYWOOD FILMS TV, uploaded 2026-02-20) | Mother's Love (2025-09-06; Omotola Jalade-Ekeinde, Ifeanyi Kalu; dir. Omotola Jalade-Ekeinde) | the uploader names the production house ROCKCELLY FILMS LTD; TMDB lists RedHot Concepts; running time 102 min on TMDB, 288 min uploaded |
| Chief Daddy — snaija-yt-chief-daddy-2025 (ROCKCELLY NOLLYWOOD FILMS TV, uploaded 2025-03-01) | Chief Daddy (2018-12-14; Dakore Egbuson, Funke Akindele; dir. Niyi Akinmolayan) | credited casts share no one (upload: KANAYO O KANAYO, DESTINY ETIKO, ADAEZE ELUKE; TMDB: Dakore Egbuson, Funke Akindele, Zainab Balogun); the uploader names the production house ROCKCELLY FILMS LTD; TMDB lists EbonyLife Films; running time 98 min on TMDB, 179 min uploaded |
| Money & Power — snaija-yt-money-power-2024 (ROCKCELLY NOLLYWOOD FILMS TV, uploaded 2024-02-01) | Money Power (1984-01-01; Mary Folake Adejumo, Funsho Adeolu; dir. Ola Balogun) | credited casts share no one (upload: KEN RICS, YUL EDOCHIE, KANAYO O. KANAYO; TMDB: Mary Folake Adejumo, Funsho Adeolu, Jab Adu); the uploader names the production house ROCKCELLY FILMS LTD; TMDB lists Alawada Movies ltd; running time 150 min on TMDB, 209 min uploaded |
| King of Thieves — snaija-yt-king-of-thieves-2023 (ROCKCELLY NOLLYWOOD FILMS TV, uploaded 2023-11-05) | King Of Thieves (2022-04-08; Femi Adebayo, Odunlade Adekola; dir. Tope Adebayo) | credited casts share no one (upload: ZUBBY MICHAEL, JERRY WILLIAMS, NGOZI EZEONU; TMDB: Femi Adebayo, Odunlade Adekola, Toyin Abraham); the uploader names the production house ROCKCELLY FILMS LTD; TMDB lists Anthill Studios, Euphoria 360 |
| Gangs of Lagos — snaija-yt-gangs-of-lagos-2023 (ROCKCELLY NOLLYWOOD FILMS TV, uploaded 2023-06-05) | Gangs of Lagos (2023-04-07; Demi Banwo, Adesua Etomi-Wellington; dir. Jadesola Osiberu) | the uploader names the production house ROCKCELLY FILMS LTD; TMDB lists Greoh Studios, Amazon Studios; running time 124 min on TMDB, 234 min uploaded |
| The Man of God — snaija-yt-the-man-of-god-2021 (BTAtv, uploaded 2021-12-05) | The Man of God (2022-04-16; Akah Nnani, Osas Ighodaro; dir. Bolanle Austen-Peters) | TMDB release 2022-04-16 is after the upload (2021-12-05) |
| Pretty Liar — snaija-yt-pretty-liar-2023 (OLUCHI AFUNDU TV, uploaded 2023-08-11) | Pretty Liars (2014-05-30; Funke Akindele, Queen Nwokoye; dir. Tchidi Chikere) | credited casts share no one (upload: MAURICE SAM, STELLA UDEZE, KINGSLEY NWACHUKWU; TMDB: Funke Akindele, Queen Nwokoye, Kse Ikpe Etim); running time 66 min on TMDB, 142 min uploaded |
| My Blood — snaija-yt-my-blood-2022 (Uche Nancy tv, uploaded 2022-06-02) | My Blood (2022-08-26; Nancy Isime, Bolanle Ninalowo; dir. Kayode Kasum) | credited casts share no one (upload: Ebube Obio, Sambasa Nzeribe, Ebube Nwaguru; TMDB: Nancy Isime, Bolanle Ninalowo, Deyemi Okanlawon); TMDB release 2022-08-26 is after the upload (2022-06-02); running time 100 min on TMDB, 168 min uploaded |
| Turning Tables — snaija-yt-turning-tables-2022 (Uche Nancy tv, uploaded 2022-04-04) | Turning Tables (no date; Temitope Adeeko, Chinenye Aniemenam; dir. Austin Nwaolie) | credited casts share no one (upload: Chinenye Nnebe, Ray Emodi, Sonia Uche; TMDB: Temitope Adeeko, Chinenye Aniemenam, Hamzat Babatunde) |
| Vanity — snaija-yt-vanity-2021 (Uche Nancy tv, uploaded 2021-01-27) | Vanity (2022-07-15; Uzor Arukwe, Patrick Diabuah; dir. Emeka Bishop Nwabunze) | credited casts share no one (upload: Chinenye Nnebe, Sonia Uche, Eddie Watson; TMDB: Uzor Arukwe, Patrick Diabuah, Kachi Nnochiri); TMDB release 2022-07-15 is after the upload (2021-01-27); running time 116 min on TMDB, 270 min uploaded |
| Broken Mirror — snaija-yt-broken-mirror-2024 (nollynetwork, uploaded 2024-02-23) | Broken Mirror (2013-01-01; no cast; dir. Okey-Zubelu Okoh) | the uploader credits director Charles Ugo; TMDB lists Okey-Zubelu Okoh; running time 165 min on TMDB, 99 min uploaded |
| Put a Ring on It — snaija-yt-put-a-ring-on-it-2024 (Ini Edo Tv, uploaded 2024-12-25) | Put A Ring On It (2017-03-28; Michael Godson, Theresa Edem; dir. Akin Balogun) | credited casts share no one (upload: INI EDO, UZOR ARUKWE, CHIKE DANIELS; TMDB: Michael Godson, Theresa Edem, Sunkanmi Adebayo); running time 84 min on TMDB, 118 min uploaded |
| Iyawo Ore Mi — snaija-yt-iyawo-ore-mi-2026 (Okiki Tv+, uploaded 2026-04-06) | Wife of my Friend (no date; Odunlade Adekola, Ronke Odusanya) | credited casts share no one (upload: Juliet Jatto, Michelle Onamade, Anike Ami; TMDB: Odunlade Adekola, Ronke Odusanya, Ireti Osayemi-Bakare) |
| Alive Till Dawn — snaija-yt-alive-till-dawn-2026 (Okiki Tv+, uploaded 2026-02-15) | Alive Till Dawn (no date; Chisom Agoawuike, Uzor Arukwe) | credited casts share no one (upload: Kelvin Ikeduba, Itele D Icon, Odunlade Adekola; TMDB: Chisom Agoawuike, Uzor Arukwe, Michael Dappa); running time 90 min on TMDB, 125 min uploaded |
| Oversabi Aunty — snaija-yt-oversabi-aunty-2025 (Okiki Tv+, uploaded 2025-10-05) | Oversabi Aunty (2025-12-19; Toyin Abraham, Tana Egbo-Adelana; dir. Toyin Abraham) | TMDB release 2025-12-19 is after the upload (2025-10-05) |
| Iyawo Ore Mi — snaija-yt-iyawo-ore-mi-2026-wzo4hz (Okiki Tv+, uploaded 2026-03-01) | Wife of my Friend (no date; Odunlade Adekola, Ronke Odusanya) | credited casts share no one (upload: Mide FM Abiodun, Fathia Williams; TMDB: Odunlade Adekola, Ronke Odusanya, Ireti Osayemi-Bakare) |

## Uncertain, not imported: 25

| Upload (catalogue entry) | TMDB candidate | Evidence and conflicts |
|---|---|---|
| Flower Girl — snaija-yt-flower-girl-2024 (RuthKadiri247, uploaded 2024-09-02) | Flower Girl (2013-02-14; Damilola Adegbite, Chris Attoh; dir. Michelle Bello) | no credit, synopsis or company evidence either way |
| Win Or Lose — snaija-yt-win-or-lose-2023 (RuthKadiri247, uploaded 2023-12-21) | Win or Lose (2022-10-21; Odunlade Adekola, Funky Mallam; dir. James Amuta) | no credit, synopsis or company evidence either way |
| The Hidden Truth — snaija-yt-the-hidden-truth-2022 (Nollywood RealnollyTV, uploaded 2022-08-24) | The Hidden Truth (2021-05-24; Akin Lewis, Dolapo Orisajobi; dir. Oladele Matti) | no credit, synopsis or company evidence either way |
| Painful Victory — snaija-yt-painful-victory-2015 (Nollywoodpicturestv, uploaded 2015-03-11) | Painful Victory (2011-01-01; Mercy Johnson Okojie; dir. Okey-Zubelu Okoh) | no credit, synopsis or company evidence either way |
| Cold Revenge — snaija-yt-cold-revenge-2014 (Nollywoodpicturestv, uploaded 2014-09-20) | Cold Revenge (2010-01-01; Sam Dede, John Dumelo; dir. Ugezu J. Ugezu) |  — running time 61 min on TMDB, 44 min uploaded |
| Soul of a Maiden — snaija-yt-soul-of-a-maiden-2013 (Nollywoodpicturestv, uploaded 2013-01-22) | Soul of a Maiden (no date; Mike Ezuruonye, Mercy Johnson; dir. Tchidi Chikere) | no credit, synopsis or company evidence either way |
| Last Burial — snaija-yt-last-burial-2025 (ROCKCELLY NOLLYWOOD FILMS TV, uploaded 2025-01-11) | Last Burial (2000-12-23; no cast; dir. Lancelot Oduwa Imasuen) |  — running time 102 min on TMDB, 183 min uploaded |
| A Kitchen Affair — snaija-yt-a-kitchen-affair-2025 (BTAtv, uploaded 2025-05-09) | A kitchen affair (no date; no cast; dir. Chima Okoroju) | no credit, synopsis or company evidence either way |
| Mr and Mrs — snaija-yt-mr-and-mrs-2020 (BTAtv, uploaded 2020-07-17) | Mr. and Mrs. (2012-03-17; Nse Ikpe-Etim, Joseph Benjamin; dir. Ikechukwu Onyeka) | no credit, synopsis or company evidence either way |
| Not Good Enough — snaija-yt-not-good-enough-2019 (BTAtv, uploaded 2019-09-18) | Not Good Enough (2017-02-11; Daniel Llyod, Chelsea Eze) | no credit, synopsis or company evidence either way |
| Treasure — snaija-yt-treasure-2018 (BTAtv, uploaded 2018-08-12) | Treasure (2017-03-04; Yul Edochie, Cha Cha Eke Faani) | no credit, synopsis or company evidence either way |
| Efunsetan Aniwura — snaija-yt-efunsetan-aniwura-2025 (TK ÒPÓMÚLÉRÓ, uploaded 2025-04-10) | Efunsetan Aniwura (2005-01-31; Kareem Adepoju, Deji Aderemi; dir. Tunde Kelani) | no credit, synopsis or company evidence either way |
| Ruwan Dare — snaija-yt-ruwan-dare-2018 (Saira Movies, uploaded 2018-12-15) | RUWAN DARE (2018-07-20; sadiq sani sadiq, aminu sharif momo; dir. Yaseen auwal) |  — running time 66 min on TMDB, 107 min uploaded |
| Monica — snaija-yt-monica-2024 (wapTVchannel, uploaded 2024-11-05) | MONICA (no date; Uche Montana) | no credit, synopsis or company evidence either way |
| Iyalode — snaija-yt-iyalode-2026 (Okiki Tv+, uploaded 2026-04-11) | Ìyálóde (2025-06-06; no cast; dir. Adebayo Tijani) | no credit, synopsis or company evidence either way |
| Gingerrr — snaija-yt-gingerrr-2025 (Okiki Tv+, uploaded 2025-09-11) | Gingerrr (2025-09-26; Bisola Aiyeola, Adebowale Adedayo; dir. Yemi Morafa) | no credit, synopsis or company evidence either way |
| The Beginning of the End — snaija-yt-the-beginning-of-the-end-2025 (Okiki Tv+, uploaded 2025-09-02) | The Beginning of the End (no date; no cast; dir. Damilola Mike-Bamiloye) |  — running time 91 min on TMDB, 197 min uploaded |
| Glamour Girls — snaija-yt-glamour-girls-1994 (PNATV, uploaded 2021-01-11) | Glamour Girls (1994-01-07; Liz Benson, Jennifer Okere; dir. Chika Onukwafor) |  — running time 125 min on TMDB, 225 min uploaded |
| Living in Bondage — snaija-yt-living-in-bondage-1992 (PNATV, uploaded 2019-10-26) | Living in Bondage (1992-01-01; Francis Agu, Grace Ayozie; dir. Chris Obi Rapu) |  — running time 163 min on TMDB, 319 min uploaded |
| Fight for Freedom — snaija-dm-fight-for-freedom-2018 (dailymotion, uploaded —) | Fight for Freedom (1979-01-01; Ade-Love; dir. Ola Balogun) | no credit, synopsis or company evidence either way |
| I Have a Dream — snaija-dm-i-have-a-dream-2018 (dailymotion, uploaded —) | I Have a Dream (2003-06-10; Omotola Jalade-Ekeinde, Bob-Manuel Udokwu; dir. Reginald Ebere) | no credit, synopsis or company evidence either way |
| Intervention — snaija-dm-intervention-2018 (dailymotion, uploaded —) | Intervention (2017-11-16; Chelsea Eze, Bolanle Ninalowo; dir. Kabat Esosa Egbon) | no credit, synopsis or company evidence either way |
| Pretty Liars — snaija-dm-pretty-liars-2014 (dailymotion, uploaded —) | Pretty Liars (2014-05-30; Funke Akindele, Queen Nwokoye; dir. Tchidi Chikere) |  — running time 66 min on TMDB, 118 min uploaded |
| Hitler — snaija-dm-hitler-2018 (dailymotion, uploaded —) | Hitler (2007-01-01; no cast; dir. Simi Opeoluwa) | no credit, synopsis or company evidence either way |
| The Python — snaija-dm-the-python-2018 (dailymotion, uploaded —) | The Python (2003-01-01; Stephen Ahanaonu, Pete Edochie; dir. Amayo Uzo Philips) |  — running time 60 min on TMDB, 89 min uploaded |

Several of these are probably right, for example *Living in Bondage* (1992) on PNATV and *Glamour Girls* (1994). But neither the uploads nor TMDB name a person or plot in common, so their TMDB details stay off until such evidence exists. Their year comes from the upload title.

## Confirmed correct: 54

| Upload (catalogue entry) | TMDB record | Confidence | Evidence |
|---|---|---|---|
| Treasure in the Sky — snaija-yt-treasure-in-the-sky-2024 (Uchenna Mbunabo Tv, uploaded 2024-01-31) | Treasure in the sky (2023-06-01; no cast) | medium | synopsis names on both: Clinton, Joshua |
| Omo Ghetto the Saga — snaija-yt-omo-ghetto-the-saga-2026 (FAAN TV, uploaded 2026-05-23) | Omo Ghetto: The Saga (2020-12-25; Funke Akindele, Chioma Chukwuka; dir. Funke Akindele) | high | credited on both: Funke Akindele, Eniola Badmus, Bimbo Thomas (noted: running time 110 min on TMDB, 76 min uploaded) |
| Where Love Lives — snaija-yt-where-love-lives-2025 (Bimbo Ademoye TV, uploaded 2025-12-24) | Where Love Lives (2025-12-24; Uzor Arukwe, Bimbo Ademoye; dir. Great Valentine Edochie) | high | credited on both: Uzor Arukwe, Bimbo Ademoye, Chioma Nwosu, Osas Ighodaro |
| Shining Star — snaija-yt-shining-star-2024 (Bimbo Ademoye TV, uploaded 2024-06-14) | Shining Star (2024-06-14; Fiyinfoluwa Asenuga, Ernest Obi; dir. Great Valentine Edochie) | high | credited on both: Ernest Obi, Bimbo Ademoye |
| Hire a Woman — snaija-yt-hire-a-woman-2026 (ChinneyLoveEze Tv, uploaded 2026-02-11) | Hire a Woman (2019-03-29; Uzor Arukwe, Grace-Charis Bassey; dir. Ifeanyi Ikpoenyi) | high | credited on both: Nancy Isime, Erica Nlewedim |
| Pretty Liars — snaija-yt-pretty-liars-2014 (Nollywood RealnollyTV, uploaded 2014-05-30) | Pretty Liars (2014-05-30; Funke Akindele, Queen Nwokoye; dir. Tchidi Chikere) | high | credited on both: Funke Akindele, Queen Nwokoye; synopses share 21 words; synopsis names on both: Cleo, Funke, Akindele, Alice, Nwokoye, Shania, Nse, Ikpe, Etim; TMDB production company RealnollyTV is the channel (noted: running time 66 min on TMDB, 117 min uploaded) |
| Secret Adventure — snaija-yt-secret-adventure-2012 (Nollywood RealnollyTV, uploaded 2012-05-14) | Secret Adventure (2005-01-01; Osita Iheme, Chinedu Ikedieze; dir. Andy Amenechi) | high | credited on both: Chinedu Ikedieze; synopses share 21 words; synopsis names on both: Ikenga, Amanze, Akabo, Mgbada, Eneh (noted: running time 82 min on TMDB, 167 min uploaded) |
| Critical Decision — snaija-yt-critical-decision-2015 (Nollywoodpicturestv, uploaded 2015-07-27) | Critical Decision (2004-06-14; Genevieve Nnaji, Richard Mofe-Damijo; dir. Lancelot Oduwa Imasuen) | high | synopses share 18 words; synopsis names on both: Coker, Jacqueline, Christian, Victor |
| Royal Covenant — snaija-yt-royal-covenant-2015 (Nollywoodpicturestv, uploaded 2015-06-08) | Royal Covenant (2008-01-01; Pat Asore, Jim Iyke; dir. Prince Emeka Ani) | high | credited on both: Jim Iyke; synopses share 15 words; synopsis names on both: Prince, Arinze, Kasie, However, Just (noted: running time 74 min on TMDB, 156 min uploaded) |
| Stolen Will — snaija-yt-stolen-will-2015 (Nollywoodpicturestv, uploaded 2015-01-16) | Stolen Will (2015-01-16; Jim Iyke, Ngozi Ezeonu; dir. Ugezu J. Ugezu) | high | credited on both: Jim Iyke, Van Vicker; synopses share 29 words; synopsis names on both: Kiss, Umejesi, Dan, Van, Vicker, Victor, Jim, Iyke, Now (noted: running time 57 min on TMDB, 116 min uploaded) |
| Yahoo Millionaire — snaija-yt-yahoo-millionaire-2013 (Nollywoodpicturestv, uploaded 2013-01-26) | Yahoo Millionaire (2007-01-01; Uche Jombo, Rita Dominic; dir. Lancelot Oduwa Imasuen) | high | credited on both: Desmond Elliot; synopses share 26 words; synopsis names on both: Jerry, Desmond, Elliot, Chizy, Fred, Aseroma, Oyinda, And, Find, Compelling (noted: running time 64 min on TMDB, 173 min uploaded) |
| Guli — snaija-yt-guli-2024 (Neptune3 Studios, uploaded 2024-11-09) | Guli (2024-11-09; Jeiel Damina, David Ezekiel; dir. Jemima Damina) | high | credited on both: Jeiel Damina, David Ezekiel, Symphony Biosah; synopses share 20 words; TMDB production company Neptune3 Studios is the channel |
| Chief Daddy — snaija-yt-chief-daddy-2019 (EbonyLife Films, uploaded 2019-01-08) | Chief Daddy (2018-12-14; Dakore Egbuson, Funke Akindele; dir. Niyi Akinmolayan) | high | synopses share 23 words; TMDB production company EbonyLife Films is the channel (noted: running time 98 min on TMDB, 65 min uploaded) |
| Love and Sham — snaija-yt-love-and-sham-2024 (OLUCHI AFUNDU TV, uploaded 2024-01-19) | Love and Sham (no date; Frederick Leonard.) | medium | credited on both: Frederick Leonard. |
| The Narrow Path — snaija-yt-the-narrow-path-2026 (TK ÒPÓMÚLÉRÓ, uploaded 2026-10-06) | The Narrow Path (2006-01-01; no cast; dir. Tunde Kelani) | medium | credited on both: Tunde Kelani |
| Saworoide — snaija-yt-saworoide-2026 (TK ÒPÓMÚLÉRÓ, uploaded 2026-08-19) | Saworoide (1999-01-01; Kola Oyewo, Bukky Wright; dir. Tunde Kelani) | medium | credited on both: Tunde Kelani |
| Abattoir — snaija-yt-abattoir-2020 (Damilola Mike-Bamiloye, uploaded 2023-09-10) | Abattoir (2020-07-05; no cast) | medium | synopsis names on both: Mike, Bamiloye |
| Labarina — snaija-yt-labarina-2021 (Saira Movies, uploaded 2021-07-02) | Labarina (no date; Nafisa Abdullahi) | medium | TMDB production company saira movies is the channel |
| Breaking Cord — snaija-yt-breaking-cord-2025 (nollynetwork, uploaded 2025-04-21) | Breaking Cord (2023-01-01; Queeneth Agbor, Maureen O. Asogwa; dir. Chima Okoroji) | high | credited on both: Queeneth Agbor; synopsis names on both: Tonna, Emelia (noted: running time 53 min on TMDB, 100 min uploaded) |
| Mission to Nowhere — snaija-yt-mission-to-nowhere-2020 (TECO BENSON TV, uploaded 2020-11-24) | Mission to Nowhere (no date; Tunde Adeyemo, Michael Amosu; dir. Teco Benson) | high | credited on both: Sam Dede, Teco Benson; synopses share 18 words; synopsis names on both: Mrs, Naomi, Adams, Coincidentally (noted: running time 68 min on TMDB, 109 min uploaded) |
| Accident — snaija-yt-accident-2020 (TECO BENSON TV, uploaded 2020-07-09) | Accident (2013-01-01; Chioma Chukwuka, Kalu Ikeagwu; dir. Teco Benson) | high | credited on both: Frederick Leonard, Teco Benson (noted: running time 49 min on TMDB, 92 min uploaded) |
| This Very Christmas — snaija-yt-this-very-christmas-2024 (AdaKirikiriTv, uploaded 2024-12-20) | This Very Christmas (2024-12-20; Uchechi Treasure Okonkwo, Mama G. (Patience Ozokwor); dir. John Osemeke) | high | credited on both: Uchechi Treasure Okonkwo, Toosweet Annan; synopsis names on both: Kathie, Biancay (noted: running time 105 min on TMDB, 213 min uploaded) |
| The Mirror Boy — snaija-yt-the-mirror-boy-2011 (Obi Emelonye PhD, uploaded 2020-01-03) | The Mirror Boy (2011-06-10; Genevieve Nnaji, Edward Kagutuzi; dir. Obi Emelonye) | medium | credited on both: Obi Emelonye |
| Sister's Love — snaija-dm-sister-s-love-2018 (dailymotion, uploaded —) | Sister's Love (2008-01-01; Genevieve Nnaji, Olu Jacobs; dir. Lancelot Oduwa Imasuen) | high | credited on both: Olu Jacobs; synopsis names on both: Senator, Nancy, Whitney (noted: the upload title says 2018, TMDB 2008) |
| Cat & Rat — snaija-dm-cat-rat-2018 (dailymotion, uploaded —) | Cat & Rat (2006-01-01; Osita Iheme, Chinedu Ikedieze; dir. Charles Inojie) | high | credited on both: Osita Iheme, Chinedu Ikedieze |
| The Wrath of God — snaija-dm-the-wrath-of-god-2018 (dailymotion, uploaded —) | The Wrath of God (2001-01-01; Ejike Asiegbu, Femi Fatoba; dir. Simi Opeoluwa) | high | credited on both: Ejike Asiegbu; synopses share 26 words; synopsis names on both: Ejike, Asiegbu, Anti, Christ, Satan |
| Market Seller — snaija-dm-market-seller-2018 (dailymotion, uploaded —) | Market Seller (2003-04-12; Omotola Jalade-Ekeinde, Bob-Manuel Udokwu; dir. Tchidi Chikere) | medium | credited on both: Patience Ozokwor |
| Secret Adventure — snaija-dm-secret-adventure-2018 (dailymotion, uploaded —) | Secret Adventure (2005-01-01; Osita Iheme, Chinedu Ikedieze; dir. Andy Amenechi) | high | credited on both: Osita Iheme, Chinedu Ikedieze; synopses share 26 words; synopsis names on both: Ikenga, Amanze, Akabo, Mgbada, Eneh (noted: running time 82 min on TMDB, 167 min uploaded) |
| Golden Moon — snaija-dm-golden-moon-2018 (dailymotion, uploaded —) | Golden Moon (2005-01-01; no cast; dir. Andy Amenechi) | high | synopses share 22 words; synopsis names on both: Saint, Obi, Monalisa, Chinda, Oby, Edozie (noted: running time 79 min on TMDB, 164 min uploaded) |
| Rattlesnake: The Ahanna Story — snaija-tubi-100061282 (tubi, uploaded —) | Rattlesnake: The Ahanna Story (2020-11-13; Stan Nze, Osas Ighodaro; dir. Ramsey Nouah) | high | credited on both: Stan Nze, Osas Ighodaro, Bucci Franklin, Odera Adimorah, Efa Iwara |
| Brotherhood — snaija-tubi-100055846 (tubi, uploaded —) | Brotherhood (2022-09-23; Jide Kene Achufusi, Dorathy Bachor; dir. Loukman Ali) | high | credited on both: Jide Kene Achufusi, Loukman Ali; synopses share 8 words |
| Ada Omo Daddy — snaija-tubi-100054255 (tubi, uploaded —) | Ada Omo Daddy (2023-12-15; Taiwo Adeyemi, Chiwetalu Agu; dir. Akay Mason) | high | credited on both: Taiwo Adeyemi, Chiwetalu Agu, Omowunmi Dada, Mercy Aigbe, Akay Mason |
| When I See You — snaija-tubi-100050088 (tubi, uploaded —) | When I See You (no date; Inem King, Blessing Jessica Obasi-Nze; dir. Uche Alexmoore) | high | credited on both: Inem King, Chris Okagbue, Uche Alexmoore |
| Abujaa — snaija-tubi-100059229 (tubi, uploaded —) | Abujaa (no date; Allwell Ademola, Muyiwa Ademola; dir. Adebayo Tijani) | high | credited on both: Muyiwa Ademola, Omowunmi Dada, SOLA SOBOWALE, MUYIWA ADEMOLA, Adebayo Tijani; synopses share 12 words |
| One Lagos Night — snaija-tubi-100021702 (tubi, uploaded —) | One Lagos Night (2021-05-29; Frank Donga, Gold Ikponmwosa; dir. Ekene Som Mekwunye) | high | credited on both: Frank Donga, Ekene Som Mekwunye; synopses share 12 words |
| The Silent Intruder — snaija-tubi-100052531 (tubi, uploaded —) | The Silent Intruder (2024-02-09; Uche Montana, Onyekachi Nnochiri; dir. Uyoyou Adia) | high | credited on both: Uche Montana, Venita Akpofure, Pere Egbi, Dotun Oloniyo, Lydia Achebe |
| Goodluck Charm — snaija-tubi-100060292 (tubi, uploaded —) | Goodluck Charm (2026-11-12; Linda Osifo, Mofe Duncan; dir. EMMANUEL JEFF OKHUELEGBE) | high | credited on both: Linda Osifo, Mofe Duncan, Ruth Jacob; synopses share 8 words |
| Devil in Disguise — snaija-tubi-100052484 (tubi, uploaded —) | Devil In Disguise (2025-01-10; Uzor Arukwe, Omowunmi Dada; dir. Moyinoluwa Ezekiel) | high | credited on both: Uzor Arukwe, Omowunmi Dada, Efa Iwara, Jide Kosoko, Ebosele Mercy |
| Living in Bondage: Breaking Free — snaija-tubi-100058435 (tubi, uploaded —) | Living in Bondage: Breaking Free (2019-11-08; Ramsey Nouah, Kanayo O. Kanayo; dir. Ramsey Nouah) | high | credited on both: Ramsey Nouah, Kenneth Okonkwo, Enyinna Nwigwe, Shawn Faqua |
| Mothers in Love — snaija-tubi-100050071 (tubi, uploaded —) | Mothers In Love (no date; Stan Nze, Chioma Nwosu; dir. Michel Babatunde Oduwole) | high | credited on both: Stan Nze, Chioma Nwosu, Osereme Inegbenebor, Harriet Akinola, Inem King; synopses share 8 words |
| Turning Tables — snaija-tubi-100064942 (tubi, uploaded —) | Turning Tables (no date; Temitope Adeeko, Chinenye Aniemenam; dir. Austin Nwaolie) | high | credited on both: Temitope Adeeko, Chinenye Aniemenam, Hamzat Babatunde, Uche Montana, Austin Nwaolie |
| Lily's Voice — snaija-tubi-100061659 (tubi, uploaded —) | Lily’s Voice (no date; Benita Onyiuke, Benita Onyiuke; dir. Diamond Akater Boshi) | high | credited on both: Benita Onyiuke, Ray Emodi, Diamond Akater Boshi; synopses share 14 words |
| Halita — snaija-tubi-0300008372 (tubi, uploaded —) | Halita (2019-04-02; Chisom Agoawuike) | high | credited on both: Chisom Agoawuike; synopses share 11 words |
| Timini — snaija-tubi-100054600 (tubi, uploaded —) | Timini (2024-09-08; no cast; dir. Chibuike Ibe) | high | credited on both: Chibuike Ibe; synopses share 13 words |
| Agabala: Goddess of Justice — snaija-tubi-100026684 (tubi, uploaded —) | Agabala: Goddess of Justice (2022-06-01; Chiwetalu Agu, Christopher Omenyi; dir. Mario Emmanuel) | high | credited on both: Christopher Omenyi, Cy Standard Igwe, Elvis Chukwubuike, Mario Emmanuel; synopses share 12 words |
| Taxi Driver: Oko Ashewo — snaija-tubi-100052995 (tubi, uploaded —) | Taxi Driver: Oko Ashewo (2015-11-13; Odunlade Adekola, Ijeoma Grace Agu; dir. Daniel Emeke Oriahi) | high | credited on both: Odunlade Adekola, Ijeoma Grace Agu |
| Lisabi: The Uprising — snaija-tubi-100065869 (tubi, uploaded —) | Lisabi: The Uprising (2024-09-27; Boma Akpore, Adebowale Adedayo; dir. Niyi Akinmolayan) | high | credited on both: Adebowale Adedayo, Ibrahim Chatta, Lateef Adedimeji, Odunlade Adekola, Adebimpe Oyebade |
| Light in the Dark — snaija-tubi-100021910 (tubi, uploaded —) | Light in the Dark (2020-05-18; Rita Dominic, Kalu Ikeagwu; dir. Ekene Som Mekwunye) | high | credited on both: Rita Dominic, Kalu Ikeagwu, Kiki Omeili, Ekene Som Mekwunye |
| A Ride With Forever — snaija-tubi-100055487 (tubi, uploaded —) | A Ride with Forever (no date; Benita Onyiuke, Ben Toui Tou; dir. Benita Onyiuke Ugochukwu) | high | credited on both: Benita Onyiuke, Kamdi Ugochukwu; synopses share 7 words |
| Just the Two of Us — snaija-tubi-100048276 (tubi, uploaded —) | Just the two of Us (2024-01-15; Uche Montana, Uzor Arukwe; dir. Best Okoduwa) | high | credited on both: Uche Montana, Uzor Arukwe, Best Okoduwa; synopses share 8 words |
| Soft Work — snaija-tubi-100022915 (tubi, uploaded —) | Soft Work (2020-03-27; Alexx Ekubo, Frank Donga; dir. Darasen Richards) | high | credited on both: Alexx Ekubo, Frank Donga, Mofe Duncan, Rolake Faluyi, Darasen Richards |
| The Bling Lagosians — snaija-tubi-100058445 (tubi, uploaded —) | The Bling Lagosians (2019-06-28; Bunmi Aboderin, Toyin Abraham; dir. Bolanle Austen-Peters) | high | credited on both: Toyin Abraham, Osas Ighodaro, Bisola Aiyeola, Alexx Ekubo, Bolanle Austen-Peters |
| Guilty Pleasures — snaija-tubi-100061776 (tubi, uploaded —) | Guilty Pleasures (2009-04-13; Mercy Johnson, Desmond Elliot; dir. Daniel Ademinokan) | high | credited on both: Mercy Johnson, Desmond Elliot, Majid Michel, Ramsey Nouah, Daniel Ademinokan (noted: running time 133 min on TMDB, 68 min uploaded) |
| Contention — snaija-tubi-100059238 (tubi, uploaded —) | Contention (no date; Desmond Elliot, Chinyere Wilfred; dir. Uduak-Obong Patrick) | high | credited on both: Chinyere Wilfred, Neo Akpofure, Lina Idoko, Uduak-Obong Patrick |


## Checks that nothing else changed (offline, against 0.22.6)

- 17,795 titles before and after; no title added, removed or renamed; all search aliases and ID redirects identical; the same 3 same-name merges.
- 35,069 links (YouTube, Dailymotion, Plex, Prime Video, Tubi) before and after, none lost or added.
- The 18 FaithStream titles are identical.
- Tubi (0.22.6 rules): all 173 Tubi identity verdicts are unchanged when recomputed on the new data (54 same, 26 uncertain, 93 no candidate). Tubi's check reads the uploader's own data and never used TMDB details, so it does not depend on this change.

## Tests and live verification

- Full suite: 211 of 211 pass. New: test/tmdb-identity.test.js, 10 tests:
  - known wrong matches rejected, without TMDB id or poster (Chief Daddy, Gangs of Lagos, Turning Tables, Oversabi Aunty, Japa, In Her Shoes);
  - correct matches kept (Where Love Lives, Saworoide 1999, Labarina, Sister's Love, Stolen Will);
  - uncertain matches not imported (Living in Bondage, Flower Girl, Fight for Freedom);
  - every TMDB detail on a channel title comes from a "same" verdict;
  - same title from another country;
  - different years (release after the upload; a marketing year only soft);
  - conflicting cast and director;
  - missing metadata;
  - credit, director and production-house reading;
  - rejected titles keep their YouTube streams.
- The 0.22.6 Tubi tests are unchanged and pass.
- Nightly verification run with the new code (47636004012): TMDB matching looked up 3 new titles and found 1 candidate. Its identity was checked and accepted: *Withered* (Tubi, 2020), with five credited actors on both and the same synopsis. The total is now 55 verified, 21 different and 25 uncertain.
- Provider check on the release branch: passed.
- Live server (0.22.7, commit b62e9bb, the nightly data commit on top of the release):
  - TMDB check (47637578469): for all 46 served titles from the audit, verified TMDB details are shown; all 46 rejected or uncertain titles show no TMDB poster; 61 of 61 films still return all their available YouTube streams; 2 of 2 YouTube series still list their episodes.
  - Tubi check (47637580353, 0.22.6 rules): 50 of 50 available verified Tubi links shown; 97 of 97 wrong or uncertain ones absent; 147 of 147 films keep their YouTube streams; no Tubi link with "other free sources" off.
  - General live check (47638057510) and language check (47638060399): passed. Their first runs (47637582019, 47637583873) got HTTP 502 from the server in the same minute while it restarted for the nightly data deploy. Both passed when repeated a few minutes later.

## Limitations

- **Uncertain titles show less.** 25 titles lose TMDB posters and years that were in some cases probably right, because the evidence does not show it. They will regain them automatically if a later TMDB record or upload description supplies a credited person or plot in common.
- **Credits are read from text.** The uploader's credits come from upload titles and descriptions. Names written without separators ("DERA OSADEBE VIVIAN GABRIEL JIDE OYEGBILE") cannot be split, which leaves a title uncertain rather than different.
- **TMDB itself can be thin.** Some records have no cast, no date or a short synopsis; those can only be confirmed by credits or the producing company.
- **Same-film links are unchanged.** Titles already merged as the same film earlier share whatever their kept entry has; no merge was changed.
