# Select Naija source register

Every candidate source of Nigerian films and series for UK viewers, assessed against the rules: free to
watch, legitimate (rights-holder or licensed platform), no YouTube, no paid services. Updated as probes run
(`research/probes.json`, results in `research/out/`).

| Source | Free in UK | Legitimacy | Size (Nigerian) | Languages | How it opens on Fire TV | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Tubi UK | Yes, ads | Licensed AVOD (Fox) | 98 titles: UK-only "Nollywood Naija Tales" collection (50 shown per visit, rotates; seen titles kept and re-checked) plus TMDB matches | Mostly English, some Yoruba/Hausa | Tubi app (title link to test) | **Live**, checked nightly from London |
| Prime Video free section (ex-Freevee, MX Player) | Yes, ads; Amazon account only | Licensed | 22 via TMDB | English | Prime Video app (link to test) | **Live** via TMDB |
| Plex free | Yes, ads | Licensed AVOD | 12 via TMDB | English | Plex app | **Live** via TMDB |
| BBC iPlayer, Channel 4 | Yes | Broadcaster | 3 | English | iPlayer / Channel 4 apps | **Live** via TMDB |
| Filmzie | Yes, ads | Licensed AVOD | 2 | English | Browser | **Live** via TMDB |
| Dailymotion: Extra Nolly TV (`realnollywoodmovies`) | Yes, ads | Dailymotion-verified partner channel | 5,720 videos → 1,641 films | English, some Igbo | Browser (Silk), tested: plays | **Live** (nightly) |
| Dailymotion: YORUBAWOOD (`yorubaplay`, iBAKATV's channel) | Yes, ads | Verified; official channel of distributor iBAKATV | 64 films | Yoruba | Browser (Silk) | **Live** (nightly) |
| Dailymotion: Yorubahood, NollyExtra | Yes | Partner but **not verified**; both UK accounts created the same minute in 2015, owner unconfirmed (iROKO's own brands are NollywoodLove and YorubaLove) | 482 / 178 | Yoruba / English | Browser | Hold until rights confirmed |
| NolliStream | Yes (AVOD) | Licensed; filmmakers upload directly | Unknown | Unknown | Mobile apps only; no web catalogue | Investigate catalogue access |
| KALLO (Hausa) | Yes, "free, always" | Spacekraft, launched as a Hausa platform | Unknown | Hausa | App (HLS) | Investigate: key for Hausa coverage |
| Northflix (Kannywood) | No (subscription) | Licensed | — | Hausa | — | Excluded (paid) |
| AfroLandTV | Yes ("watch free anywhere") | Licensed AVOD (content submission) | Unknown | Mixed African | Android TV app | Investigate catalogue access |
| BFI Player free | Yes | BFI | Few | English | Browser | Low priority |
| Internet Archive `nollywood_movies` | — | YouTube rips by third parties | — | — | — | **Excluded** (not rights-holders; YouTube) |
| Netflix, Prime Video subscription, Kava, IrokoTV, Circuits, Arewa24 On Demand | No | Licensed | — | — | — | Excluded (paid) |
| YouTube (incl. official channels) | — | — | — | — | — | Excluded by rule |

## UK check point

`uk-edge/` runs on Vercel's free plan in London (`lhr1`, confirmed: AWS eu-west-2, GB). The nightly run
reads Tubi UK and checks every region-locked provider page through it; it only fetches allow-listed
provider sites and needs a secret token. If it's down or not in the UK, checks fall back to JustWatch UK data.

## Open leads

- Tubi: deeper than the first 50 of a collection needs Tubi's app API (token); the rotating collection is
  accumulated instead for now.
- Hausa: KALLO (free) has no web catalogue; Arewa24 free content; more verified Dailymotion channels.
- Yoruba: confirm owners of Yorubahood / NollyExtra; NolliStream catalogue; AfroLandTV catalogue.

## In-app playability (tested 12 Nov 2026, `scripts/playtest.js`)

The requirement is playback inside Nuvio's own player, so each source was tested for a direct stream address.

| Source | Stream the source itself serves | Encrypted (DRM)? | Login/paywall? | Plays from another address? | In-app route |
| --- | --- | --- | --- | --- | --- |
| Tubi UK | Plain HLS (`hlsv6`), address in the public title page, no licence server | No | No | Yes: issued in London, played from the US; valid ~7 days | Server resolves through the London check point at request time |
| Dailymotion (approved channels) | Plain HLS from the public player metadata, `protected_delivery: false` | No | No | **No**: 403 from any other address | Resolve on the viewer's device (Nuvio plugin) or relay through the Select Naija server |
| Internet Archive (CC/public domain) | MP4 | No | No | Yes | Direct, but almost no Nollywood films with a reliable licence (447 hits, nearly all news, lectures, self-labelled uploads) |
| PeerTube (Sepia search) | MP4/HLS | No | No | Yes | Nothing Nigerian found |
| KALLO, AfroLandTV, NolliStream | App-only; no public web catalogue or API found | ? | Kallo: Wikipedia says subscription; site says free | — | Not reachable |
| Plex, Prime Video free, Netflix | Widevine DRM | Yes | Prime/Netflix: yes | — | Excluded |
| Existing Nollywood Stremio/Nuvio addons | Scrape unlicensed download sites (netnaija-type) | — | — | — | Excluded: not legitimate |

Trade-off to decide: Tubi and Dailymotion fund free films with ads shown by their own players. Playing their
plain streams in Nuvio involves no DRM, login or paywall, but skips those ads and is against both services'
terms of use, which only allow viewing through their apps and players.

## Authorisation check (12 Nov 2026)

**Dailymotion.** Terms of use: no automated access without Dailymotion's written approval (2.6), no
blocking ads (1.10a), no extraction without written authorisation from Dailymotion *or the uploader* (6.1 ix).
Authorised route: Dailymotion's API lets a channel owner, with a Private API key that has the "Generate
Stream URLs" permission, create stream addresses for their own videos, including addresses with
`no_ip_lock=1` and `no_expire=1` for delivery to their own audience. So an owner such as Extra Nolly TV or
iBAKATV could authorise and supply in-app streams. The IP lock seen in testing is the default for public
playback; it isn't something to work around.

**Tubi.** No public or third-party playback API. Its partner integrations are device platforms (Fire TV,
Roku) that open the Tubi app, plus ad-tech. Its terms bar automated access. Only route: license the films
from their owners (the distributors who supply Tubi), not from Tubi.



Scope: films and series only. Live TV is out of scope. Select Naija does not seek licences from rights-holders.

## ZeraTV (tested 14 Nov 2026, `scripts/probe-zeratv.js`, results in `research/out/zeratv.json`)

| Check | Result |
| --- | --- |
| Catalogue | 683 posts (Movies 672 over 56 pages; Yoruba 7; Igbo 4; no Hausa). Vimeo IDs date from 2017–2018 |
| Player per film | YouTube embed 386 (57%), Vimeo 243 (36%), other 43 |
| Vimeo owner | "Zera Media" account |
| Vimeo oEmbed (public video info) | 404 for all 12 tested: hidden from Vimeo's public listings |
| Vimeo player opened directly (London) | 403 for 11, 404 for 1: playback is locked to zeratv.com (domain-restricted embed) |
| Vimeo download | Not offered on any tested film |
| Vimeo API | Direct files (`play`, `files`, `download`) are only returned to the video owner's own token |
| ZeraTV terms | Claims no ownership of third-party content; allows only "a simple video embed"; "Unauthorized use … not allowed" |

Result: ZeraTV's Vimeo films can only be played on zeratv.com. Getting their streams into Nuvio would mean
defeating Vimeo's domain lock, so they are excluded unless Zera Media supplies streams. Its YouTube embeds
are third-party uploads; any from an approved official channel are already in the YouTube source.

## Round 3 leads (14 Nov 2026)

| Source | Tested | Result | Non-YouTube titles added |
| --- | --- | --- | --- |
| AVO TV (player.avo.tv, Tulix platform) | Web player in a browser; terms of service | Mostly live channels; films sit behind a log-in; terms: personal viewing only, no scraping, no redistribution or retransmission, no API or partner access | 0 |
| Aforevo Max (MBI) | mbi247.com, aforevo.com/max | App only; no web catalogue or player found (aforevo.com/max: 404) | 0 |
| Revo+ (MBI) | revoplus.com | Site refuses visitors (403); no live service found | 0 |
| Aflik TV | afliktv.com | Distributes to Amazon, Netflix, iTunes, Hulu, Vudu (paid or DRM) and its own YouTube channels: NollyReel, NollyNetwork, Movie More, Waka TV, Syworld TV, Nollyvids. The YouTube channels are added as approved rights-holder channels | 0 (YouTube channels added) |
| NaijasPride, Edimulo | Web and app-store search | No platform found under these names | 0 |

Rights-holder YouTube channels added this round: KAP Stream (Kunle Afolayan), NollywoodLove and YorubaLove
(iROKO), Biodun Stephen TV, Chioma Chukwuka TV, AMCChannels (African Movie Channel UK), Okiki Premium TV,
YorubaPlay (iBAKA), Scene One TV, and Aflik's six channels.

## Round 4 (14 Nov 2026): MuviDB, African Movie Channel, Glo TV and title-level tracing

| Source | What was tested | Result |
| --- | --- | --- |
| MuviDB (muvidb.com) | Site and "where to watch" index rendered in a browser; developer API page | Film database (about 20,400 titles). Platforms it tracks: Netflix, Prime Video, YouTube, Kava, Docuth, EbonyLife ON Plus, Circuits, NolliStream, HomiTV, Filmporte. Every non-YouTube one is paid, app-only or rental (below). Bulk data needs its free Community API key; reading its internal database key was not used |
| HomiTV (homitv.com) | Film pages, subscription page, terms | Plain HLS files, but subscription only ($1/day, $3.99/month, $42/year, 7-day trial). Terms: personal use on Homi platforms only. **Excluded (paid)** |
| Docuth | Site | Pay-per-rental app. **Excluded (paid)** |
| Kava | Launch coverage, MuviDB links | Subscription (N1,500 / $2.99 per month, no free tier). **Excluded (paid)** |
| Filmporte | Film page | VHX storefront with account; earlier test failed. **Excluded** |
| African Movie Channel / AMCOP | Site, products page, platform list | Pay-TV channels plus the free Nolly Africa HD channel, which is live only (Freeview 287, Samsung TV Plus, Rakuten, LG, Plex, Distro). AMCOP originals are shown on those channels; no on-demand catalogue outside apps. Free AMC films are on its official YouTube channel (AMCChannels, 75 films, already included). **No new in-app source** |
| Glo TV (myglotv.com) | Web app rendered; app listing | Built on TV Anywhere Africa; app listing says the service is only for Globacom prepaid/postpaid subscribers in Nigeria. **Excluded (Nigeria SIM only)** |
| Odysee (re-checked) | Channel survey | Nigerian films there are re-uploads by third parties; stream URLs return 401 to outside players. **Excluded** |

Title-level tracing: every platform MuviDB records for a film was checked. None offers a free, permitted in-app stream in
the UK, so tracing individual YouTube films to those platforms adds 0 non-YouTube playable titles. The nightly report now
counts unique non-YouTube playable titles separately, so any future source shows up on its own line.

## Round 5 (14 Nov 2026): El's Movies, NolliStream recheck, Vuma+, FilmFlux

| Source | What was tested | Result |
| --- | --- | --- |
| El's Streaming (elsmovies.com/stream) | Home, film list, two film pages rendered in a browser; FAQ; terms; WordPress API index | WordPress site, free fan registration. Catalogue: 7 films (Awuf Wife, What Men Want, Divided Heart, Wicked Princes, Madam Hoha, Driver Lover, Face Mask). Every film page plays a **YouTube embed** (e.g. Awuf Wife = youtube `axdlxPY1_3A`, uploaded by El's own channel EL'S NOLLY TV, @elsnollytv77). No self-hosted files, no HLS/MP4. Terms are a template copied from "Digiflex". **Integrated via its official YouTube channel** (rights-holder) |
| NolliStream (nollistream.net, app v10) | Web home and two film pages rendered | Free AVOD, but every page redirects to a sign-up wall; app v10 notes "tightened security". Playback only after an account login inside its apps/web, ad-funded; no public API or partner feed. **Excluded** (account-gated, ad-supported player; streaming into Nuvio would strip its ads) |
| Vuma+ (vumaplus.com) | Home, browse, terms; data calls | Its own terms: "Content is streamed via YouTube's embedded player"; catalogue table is `yt_catalog` of YouTube video IDs from many channels (official and fan re-upload). **No independent source** |
| FilmFlux (filmflux.app) | Site (Cloudflare bot wall), App Store listing | Listing: films "picked from the best YouTube creators". **No independent source** |

## Round 6 (14 Nov 2026): video infrastructure behind Nigerian producer and distributor websites

Method: `scripts/infra-probe.js` (workflow "Research infrastructure probe") opens each site's home page and up to five
film/video pages in headless Chromium and fingerprints what the page loads: Bunny Stream, Cloudflare Stream, Mux,
JW Player, Vimeo/VHX, Wistia, Brightcove, api.video, Dacast, VdoCipher, Kaltura, cloud storage (S3/Spaces/Linode),
plain MP4/HLS/DASH and DRM licence calls. 40 sites tested in two batches.

| Finding | Sites |
| --- | --- |
| Own hosting found | **Olaniitv**: Bunny Stream MP4 (`vz-….b-cdn.net/<id>/play_1080p.mp4`), but its own page says it is a subscription service. **kweliTV**: own MP4/HLS, subscription. **HomiTV** (round 4): Linode HLS, subscription |
| YouTube embeds only | Anthill Studios, FilmOne, Nemsia Studios, iRep, NollywoodWeek, AfriDocs (plus one Vimeo), El's Movies (round 5) |
| No player / rental or ticket sites | Blue Pictures (cinema listings, Instagram clips), Gidi Box Office (rent), Trino Studios (rent), Kunle Afolayan (rent/buy), AFRIFF (tickets), AbidonTV (subscribe/rent), Ndani.tv (sign-in/rent), Afrinolly, Greoh, Scene One, OTTera (B2B site) |
| Bot wall or offline | TvNolly, Lights Camera Africa, Documentary Africa, NaijaPals, EbonyLife ON Plus, cAfrica (Cloudflare/403); NollyLand 401; Mount Zion 522; RED TV, Accelerate TV, Mainframe, MZFMI, nvivo, AFree TV, MTN One TV, eVOD, FreeVision Play (domains not resolving) |

AVAZ: OTTera and Blue Pictures' Nollywood channel is a 24-hour FAST channel (live) on FAST platforms. `avaz.tv` is an
unrelated Bosnian news site, and Blue Pictures' own "Avaz" page is its restaurant (Avaz Kitchen). No on-demand library
or feed found. Result: no free, permitted, directly playable source in this round.

## Round 7 (14 Nov 2026): free AVOD, archives, other free routes

| Lead | Nigerian films? | Free? | UK? | Web player? | Delivery | Third-party playback | Titles |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NolliStream (nollistream.com, apps v10) | Yes (claims 2,000+; new original "Blood & Secrets" 20 Nov) | Yes, with ads, account required | Apps listed in UK | Web onboarding at nollistream.net, sign-up wall | Own apps; press says DRM and automated piracy detection | **No.** Terms s.6: may not "circumvent DRM, copy, or pirate Content" or "use automated tools to scrape or access Content"; s.5 ads (pre/mid-roll) fund it; s.4 personal streaming licence only. No partner API or feed | 0 |
| Edimulo (edimulo.com, Beauld Communications) | Preview lists 60 films/series from 21 countries | Planned free-with-ads tier | n/a | Preview only | n/a | **Not operational.** Site banner: "edimulo has not launched yet — nothing here takes payment and accounts are not live", launching late 2026. Producer portal studio.edimulo.com. Re-check after launch | 0 |
| NFC National Film, Video and Sound Archive (Jos) | Yes | No public access | — | None | Physical/celluloid; restorations (Shaihu Umar 1976, Kulba Na Barna) shown at festivals, DVDs to universities | **No online access**; rights held by NFC | 0 |
| Internet Archive (5,000 items surveyed, title by title, via `scripts/archive-survey.js`) | Nollywood items exist (e.g. Day Break 1997, Heartbeat, Crisis in the Family) | Yes | Yes | Yes | Direct MP4 | **No for Nollywood items**: all are third-party uploads with no licence or rights statement. Only 13 items carry a CC/PD licence and none is a Nigerian film (TV livestream, news clips, an American ethnographic short, NGO video) | 0 |

## Round 8 (15 Nov 2026): integration candidates and 20-title check

| Provider | Web player / delivery (tested in a headless browser) | Login | Terms | Can it play inside Nuvio? |
| --- | --- | --- | --- | --- |
| Kava | Vimeo OTT (VHX): embed.vhx.tv → player.vimeo.com config → signed, expiring HLS on vod-adaptive-ak.vimeocdn.com; without a subscription only trailers play; reCAPTCHA Enterprise on the site | Paid subscription | "use any robot, spider, scraper or other automated means to access the Kava service" and circumventing "content protections" prohibited; personal use | No: paid, session-signed streams, terms forbid automated access |
| Circuits | Univtec Insight player, `drmEnabled: true` (FairPlay/Widevine licence server), Google DAI ad insertion on FreeFlex | Log in; FreeFlex free with ads, rest pay-per-view | Same automated-access and circumvention prohibitions | No: DRM and server-inserted ads |
| Tubi | Ad-supported HLS | None | Third-party playback prohibited (round 2) | No |
| Docuth | Rental storefront ("buy") | Paid | — | No: paid |
| Filmporte | Vimeo OTT (VHX), same as Kava | Account | — | No |
| HomiTV | HLS on Linode storage | Subscription | Personal use on Homi platforms only | No: paid |
| EbonyLife ON Plus | 403 from outside Nigeria; subscription | Paid | — | No |
| NolliStream | Own apps, DRM | Account, ads | Automated access and DRM circumvention prohibited | No |

20-title check (TMDB/JustWatch UK, scripts/title-first.js): King of Boys, Lionheart, Anikulapo, Jagun Jagun, The Black Book,
Elesin Oba, Chief Daddy, Shanty Town, Blood Sisters, Far From Home → Netflix only. Battle on Buka Street, A Tribe Called Judah,
Gangs of Lagos → Prime Video only. The Wedding Party → Prime Video free with ads, MX Player, Runtime. Living in Bondage:
Breaking Free → Prime Video, Tubi. Merry Men → Tubi. Mami Wata → BFI Player rental. Brotherhood, Omo Ghetto: The Saga,
October 1 → no UK provider. No title has a provider whose playback can legitimately run inside Nuvio.

## Round 9 (15 Nov 2026): MyTelevision, AbiPlay, Tazama Africa

| Service | What the browser found | Login | Terms | Status |
| --- | --- | --- | --- | --- |
| Tazama Africa | 15 titles; film pages are placeholders (same cast "Ama Boateng / Tendai Moyo" on every title, "TEST_def2c0" title, canned reviews). The "Nigerian Yoruba feature" Lagos Hustle (1h 4m, 2026) is "Premium — Subscribe to Watch" | Subscription for Premium | — | Not a working catalogue (demo/test content); excluded |
| MyTelevision | Next.js site; films, series and replays "Free with an account"; no catalogue or player without login | Free account (email) | May: stream for personal, private use on your compatible devices. May not: circumvent protection or geo-restriction, copy or redistribute content. No licence beyond the personal viewing right | Player untested: needs a logged-in account |
| AbiPlay | "Free with Ads … supported by in-page and direct video ads"; /webmovie redirects to login | Google, Apple or email account | Published terms are a privacy policy only | Player untested: needs a logged-in account; ad-funded (playing in Nuvio would drop its video ads) |

## Round 10 (15 Nov 2026): MyTelevision and AbiPlay without an account; EnfiTV

| Service | Catalogue evidence | Delivery / model | Verdict (no account needed to decide) |
| --- | --- | --- | --- |
| MyTelevision | Sitemap: 50 marketing pages only, no title pages. Browse: "Live TV — more than 40 live channels, from France and beyond", "Movies — films in French and English". No Nigerian title visible anywhere public | Free with an email account; browser, iPhone, Android; terms: personal use on the service, no circumvention, no redistribution | Not a viable candidate: no evidence of a Nigerian catalogue; French-focused |
| AbiPlay | No sitemap (404); every catalogue page redirects to login | "Free, ad-supported streaming… supported by in-page and direct video ads"; Google/Apple/email login | Not viable: the service is paid for by video adverts in its player; serving its streams in Nuvio would drop them |
| EnfiTV (new lead) | Catalogue incl. The Secret Life of a Troll, 12 Hours, Alaise, Erimorara, The Last Call | Subscription ₦5,000/month after a 3-day trial; creators paid per view | Not viable: paid subscription |

## Round 11 (15 Nov 2026): AbiPlay re-check; broadcasters, FAST/AVOD, producer sites, non-profits

Method: headless page loads with a keyword scan of every script each page loads (ad SDKs, server-side
ad insertion, players, DRM, hosting, embed routes, partner APIs), plus each site's public data calls.

| Lead | Nigerian content | Complete films free? | Delivery / ads | Third-party playback | Verdict |
| --- | --- | --- | --- | --- | --- |
| AbiPlay | Unknown (sign-in wall) | Free account | Plyr/react-player (Wistia support); only ad code is Google AdSense page ads; no IMA/VAST, no server-side ad insertion, no embed or partner API (only Firebase auth calls); terms/privacy URLs 404 | Ads sit on its own pages, so any outside playback removes them | **Ruled out** |
| AfroLandTV (OTTera) | Yes: e.g. Gwoza (Nigeria 2025, Meg Otanwa, Ini Dima-Okojie), Asiri Ilu Awon Osu 1–2, Sword of God; public catalogue API (api-ott.afrolandtv.com, ~1,150 related objects) | Films: "You must be logged in to watch this" (free account); some rentals | Films: client-side Google IMA ads. Live channels (incl. /linear/nollywood): server-side stitched ads via stream.ads.ottera.tv (`delivery_type=fast`) | Films: outside playback drops the IMA ads. Live Nollywood channel: ads would survive, but the stream URL is a FAST distribution endpoint (app bundle/device macros) for contracted platforms; terms say unauthorised use may give rise to a claim | **Films: no. Live channel: only with AfroLandTV's agreement** (live, not per-title) |
| Ewaen Studios (producer site) | Yes, own films (Shackles of Fate, Atonement in Blue, Omoatama, Integrity) | "Subscribe to Watch"; free plan 480p after sign-up; paid 1080p/4K | Plyr + IMA VAST (aniview) | Terms: personal, non-commercial use of the Service; "duplication and copy strictly prohibited" | No (account; ad-funded player) |
| FaithStream (House of Faith, non-profit) | Nigerian-led; catalogue empty for a US visitor ("TOP 10 in Unknown") | Free with email account, **no ads**, donation-funded | Next.js app, gateway.thefaithstream.com API (401 without token), CloudFront images | No published terms page (404); account required | Possible candidate: needs a look inside with an account, then the operator's permission |
| Wanzami TV | Own originals (Quicksand, Ruin, Traffick) | Pay-per-view | CloudFront | — | No (paid) |
| NTA (nta.ng), TVC Entertainment, Lagos TV | Live channels | No on-demand film/drama archive | Signed 10-minute HLS (NTA), plain HLS (TVC, LTV); site videos are YouTube embeds | Live only | Not film sources |
| Pluto TV, Samsung TV Plus, Rakuten TV, DistroTV | Nolly Africa HD / Demand Africa FAST channels | Live channels, some VOD | Own apps | Pluto ToS s.5.2(a) bars access via other tools; same model elsewhere | No |
| Filmjoint | Shorts | — | Domain for sale | — | Defunct |
| Ebrohimie Road (Olongo Africa) | Yes | 7-day free window ended; now Vimeo On Demand | Vimeo OTT | — | No (rental) |

## Round 12 (17 Nov 2026): live engine run; open archives; PeerTube; open-source integrations

- Engine 0.9.0 ran live against 20 Nigerian titles (reports/providers-live.md).
- Internet Archive (open licence + Nigeria tag): 200 items, none a Nigerian feature film (sermons, dances, a Katsina TV
  livestream, clips). 0 of 20 test titles.
- Wikimedia Commons: Daybreak in Udi (1949, filmed in Nigeria, public domain), 2 links answered as video. 1 of 20 titles.
- PeerTube (Sepia Search, 480 hits for "nollywood"): fuzzy matches on Hollywood/Bollywood; no Nigerian films.
- GitHub (repos/code mentioning Nollywood/Nigerian movies/Yoruba): YouTube-based apps, datasets, AI tools; no provider
  integration with an authorised non-YouTube source.

## Round 13 (17 Nov 2026): FaithStream integrated

- Signed in with Select Naija's own free account. API: gateway.thefaithstream.com (`/auth/login`, `/content?limit=100&page=N`,
  `/content/playback/url/<id>` → HLS on the gateway with a viewer `playbackToken`, valid 1 hour). H.264/AAC, 144p–720p,
  no DRM, no adverts. Terms: content is for personal, non-commercial use → provider serves private installs only.
- Catalogue: 139 videos; 29 Nigerian films identified (Mount Zion and other Nigerian faith films, God Calling).
  Series episodes not yet mapped to series names (Abejoye, Corper's Lodge) — next.
- Live check: God Calling, Stranded, Land of Fury, The Train, Ipenija, Eternal Verdict — playback URLs issued and
  answered as HLS from GitHub's servers.
- 17 Nov 2026 23:38: **playback verified in Nuvio** (user's device, private install): God Calling via FaithStream.
  Server /providers: FaithStream ok, no failures, ~4.1 s for the first (signed-in) request.

## Round 14 (18 Nov 2026): faith platforms and free TV apps

| Lead | Finding | Verdict |
| --- | --- | --- |
| AVO TV (player.avo.tv, UK company, free, 120+ channels, Nollywood VOD) | Web player loads Widevine/PlayReady/FairPlay (Axinom) and client-side Google IMA ads; VOD now promoted via "Trybe"/subscriptions | No: DRM and player-side adverts |
| OH Prime (RCCG / Dove Media) | Live channels only; ohprime.com parked, no web player found | No on-demand films |
| NSKY TV | Website "under construction"; Roku/Android TV live channels | Re-check after launch |
| Mount Zion own app | Not found (searches return unrelated US churches) | Mount Zion films reach us via FaithStream |
| FaithStream "Love and Porridge" (original, 20 Nov) | Added to the known-Nigerian list so the nightly run picks it up | Pending release |

## Round 15 (18 Nov 2026): Hausa / Kannywood platforms, studio libraries

| Lead | Finding | Verdict |
| --- | --- | --- |
| AREWA24 On Demand | Subscription (in-app $3.99) | No (paid) |
| Kallo.ng | Subscription service | No (paid) |
| Northflix.ng (described as free Hausa films) | Domain no longer resolves | Defunct |
| ArewaFlix (free Hausa app) | arewaflix.com "Account Suspended" | Defunct |
| IBAKATV, Flicks ON | Subscription | No (paid) |

## Round 16 (18 Nov 2026): public broadcasters and cultural film libraries

| Lead | Finding | Verdict |
| --- | --- | --- |
| TV5MONDE+ (free, global) | Cinémathèque Afrique: 15 restored African classics (francophone); no Nigerian films found | No Nigerian content |
| BFI Player free collection | African Odysseys free shorts are mostly Black British; Nigerian features are subscription/rental | No free Nigerian films |
| ARTE | Only a 13-minute 2009 report on Nollywood | No |
| Goethe on Demand | German films (free after registration) | No Nigerian films |

YouTube reliability: status of all ~27,500 listed videos now read every 4 hours (was daily), new uploads on approved
channels picked up at the same time. Cross-channel "same title" pairs checked: almost all are different films with the
same name (running times differ), so they are not added as backups.

## Round 17 (20 Nov 2026): state broadcasters; FaithStream Love & Porridge

- FaithStream: "Love & Porridge" (77 min) added after fixing '&' matching; playback URL issued in the live check. 33 films, 3 series.
- NSKY TV: still "coming soon" (re-check scheduled 1 Dec).
- State broadcasters (ABS Anambra, OSRC Ondo and others): sites are news/live pages with YouTube embeds; several
  domains no longer resolve; DBS Asaba behind a bot check. No on-demand film or drama libraries found.

## Round 18 (20 Nov 2026): film festivals and filmmaker self-distribution

- AFRIFF (Lagos, 1–7 Nov), Nollywood Week Paris, Nollywood in Hollywood, AAIFF (28 Nov, Lagos), Kingdom Film Festival
  (25–28 Nov, Lagos): in-person screenings; no free online screenings found.
- Ema Edosio (When Nigeria Happens, Kasala, Otiti) self-distributes on emaedosio.com: ₦10,000 ticket, time-limited. Paid.

## Round 19 (20 Nov 2026): revisits and new discovery

| Lead | Finding | Verdict |
| --- | --- | --- |
| NSKY TV (revisit) | Website still "coming soon". On Lightcast/Android TV it is a multi-channel app: Nsky Cinema, Nsky Movies Yoruba/Igbo/Hausa, OGTV, Oodua TV — live linear channels, app-only, no web player | Not per-title streams; re-check 1 Dec |
| Love & Porridge (revisit) | On FaithStream since 20 Nov; integrated | Done |
| AbidonTV (abidontv.com) | WordPress "Streamit" site, Plyr; 28 films (Yoruba/Nollywood: Moranugba 1–2, Ojiji Omo Eni, Ayani Lowo Ipa…), 2 series; film pages say "Subscribe or Login to Watch"; $3/month; terms: subscription licence, personal use | Paid as checked; a free tier is offered by the site's filter but could not be confirmed without an account |
| StarTimes ON | VIP in-app subscriptions | No (paid) |
| cLoveWorld (Christ Embassy) | LoveWorld channels + VOD (sermons/ministry) | No Nollywood films |
| Hadassah TV / HCENTV (Doris Ariole) | iOS app only; hadassahtv.com / hcentv.com do not resolve | No web; re-check if a site appears |
| Flicks ON | theflickson.com parked/for sale | Defunct web |
| KingsView, Fliika | Subscription | No (paid) |
| Circuits FreeFlex (revisit) | Free tier exists but DRM (Widevine/FairPlay) + Google DAI | Still no |

## Round 20 — 29 Nov 2026: playback reliability audit

- **FaithStream token expiry (tested, faithstream-expiry workflow):** the playback token lasts 60 min. After expiry the master and variant playlists answer 401, but video segments still answer 206. A film played straight through survives; an adaptive stream that re-fetches a playlist to switch quality would fail after the first hour. **Decision:** Nuvio now gets fixed-quality variant playlists (best ≤1080p, plus ~480p for slow connections); the master is only a fallback. Cache TTL stays under token expiry − 20 min.
- **Merge evidence tightened:** a title only merges into another when the names match AND runtime or both years confirm it. A missing year no longer counts. This removed 8 unsupported merges (incl. FaithStream *Stranded* wrongly joined to the 2022 IMDb *Stranded*).
- **Checked, not viable:** NaijaStreams, TvNolly, Naijapals (no licensed, playable catalogue reachable without bypassing restrictions).
- Regression after the change: nightly live check 50/50 passing; CLI shows PLAYABLE fixed-quality streams with tokens masked.

## Round 21 (29 Nov 2026): independent providers as the main priority

Scope: platforms not covered in rounds 1–20, checked in a headless browser (`research/out/xhr/`) plus web sources.

| Lead | What was found (delivery, access) | Verdict |
| --- | --- | --- |
| YouVersion (bible.com), publisher "Damilola Bamiloye" (Mount Zion) | Free, no ads; but the publisher page lists **no videos**; /videos sits behind a bot challenge | Nothing to integrate |
| Mansa (mansa.com) | 460 titles incl. a few Nigerian (Big Man Wahala, Chidera, Dan Bature Kudawa); Bitmovin player with **Axinom DRM**; RevenueCat/Stripe subscriptions | No (DRM) |
| Ugonna Village | Wix site, "Pricing Plans", log-in | No (paid) |
| Flixora (Martins Osuofia) | Viewers pay $1/film or $5/month; site behind a Vercel bot check | No (paid) |
| Naija Prime | Pay-per-stream (₦50–100), Nigeria only | No (paid) |
| ArewaFlix (new iOS app, Dec 2025) | App only, "screen-capture protection"; arewaflix.com does not resolve | No web route; protected |
| NolliStream (re-check) | Website is marketing only (GoDaddy); app-only, DRM (round 8) | No |
| MTN One TV | Country-gated MTN service | No |
| Openview Stream (eMedia, FAST) | Kenya, Ghana, Rwanda, Zambia, Botswana, Namibia, Mauritius only | Not available in the UK |
| SABC+ | Geo-restricted to South Africa | Not available in the UK |
| Afree TV (Sentech / Freevision Play) | Mostly SA programmes; site not reachable by name | No Nigerian film library found |
| Mount Zion own site (mzfm.org) | "Under development", invited reviewers only | Re-check later |
| Apata TV, Nigerian Nolly Movies, FilmFlux, Vuma+ | YouTube front-ends | Not independent |

**Underlying video infrastructure (rounds 6–21 combined).** Nigerian platforms do not share one host that could be
used legitimately. What sits behind them: YouTube embeds (most producer sites and several "apps"); Vimeo OTT/VHX
with signed, expiring HLS for subscribers (Kava, Filmporte, Ebrohimie Road) and domain-locked Vimeo embeds (ZeraTV);
OTTera with client-side Google IMA ads (AfroLandTV, AVAZ); Univtec + Widevine/FairPlay (Circuits); Bitmovin + Axinom
DRM (Mansa, AVO TV); Bunny Stream MP4 behind a subscription (Olaniitv); Linode HLS behind a subscription (HomiTV);
CloudFront pay-per-view (Wanzami TV); TV Anywhere (Glo TV, AfriPlay); Dailymotion's player with IP-locked HLS
(Extra Nolly TV, YORUBAWOOD); FaithStream's own gateway (free account, no ads, no DRM — integrated). Each route is
either paid, DRM-protected, ad-funded in its own player, IP/domain-locked, or limited by terms to the platform's
own apps. Finding a shared host does not grant access, so none of these is used.

**What did work: a second independent provider for FaithStream films.** The producer's own YouTube channel
(Damilola Mike-Bamiloye, Mount Zion; 1,625 uploads) was never ingested: the name search for "Mount Zion Film
Productions" returned this channel under a different name and it was skipped. Added by channel ID, with rules that
leave out its event livestreams, trailers and talk shows (235 films/series kept). FaithStream titles had no running
times (the catalogue omits them), so they could not be matched; the nightly run now reads the running time from
each video's playlist. Matching stays strict (name + running time within 5%, or matching episode lengths).
Result: films playable from two independent providers went from 0 to 12 (Land of Fury, Undersiege, Legion, Jailer,
Fiwajomi, Burning Coles, Apoti Eri, Recitation, Tribulation Night, Family Riot, The Accountant, The Manager).
Not merged, correctly: Abattoir (FaithStream cuts its episodes differently: S1E1 45 vs 87 min), Broken Pitcher
(94 vs 121 min), Youthful Lust (92 vs 98), Ina Abe Aso (64 vs 69). FaithStream "films" under 40 min (Haunted 10,
Dying with the King 23, Stalker 26, Rapture Nightmare 23, Eternal Verdict 24) turned out to be fragments of
longer films and are now left out.

## Round 22 (29 Nov 2026): coverage phase — official channels by credits, FaithStream cast data

Method: worked from producers, directors and actor-producers per industry (Yoruba, Kannywood, Igbo/English, Edo,
series studios), looked each up with the YouTube API (`scripts/research-channels.js`, manual workflow; handle lookups
first, name searches only where needed) and approved a channel only when it identifies itself as the rights-holder's
own (named person or company, "official channel of …"). Every new channel was spot-checked; uploads that are not
films or episodes (interviews, conferences, ceremonies, talk shows, try-ons, birthdays) are filtered per channel.

Found by this method and added: Ali Nuhu, Dorayi Films (Gidan Badamasi), Matashiya Films, Fauziyya D Sulaiman,
Sadiq Sani Sadiq, Hadiza Gabon (Kannywood); OAFP/Odunlade Adekola, Femi Adebayo, Muyiwa Ademola, Kolawole and Toyin
Ajeyemi, Eniola Ajao, Wumi Toriola, Lateef Adedimeji, Mide Martins, Yinka Quadri, Mercy Aigbe (Yoruba); Mercy Johnson
Okojie, Destiny Etiko, Yul Edochie, Uju Okoli, Ini Edo, Mike Ezuruonye, Ebele Okaro, Angela Eguavoen, Ekene Umenwa,
Lizzy Gold, Patience Ozokwo, KOK TV (Kanayo O. Kanayo), Tonto Dikeh (Igbo/English); Sylvester Uwadiae (Edo-language);
wapTV (Wale Adenuga: Super Story, Papa Ajasco), NdaniTV, REDTV (series only).

Corrected: five channels the old name search had matched to impostor or near-empty accounts (Funke Akindele TV,
Ken Erics TV, FKD Production, SceneOne TV, YorubaLove: 20–8,860 subscribers) are disabled. iROKO's NollywoodLove and
YorubaLove channels no longer exist under those names. Not approved (owner unconfirmed or aggregator): Yorubaplus,
Nollywood Vintage TV, Yoruba Pictures TV, Oyinmomo TV, Adekaz Premium, African Family TV, Exclusive Films TV, Muryar
Hausa TV, Danny Studio; disabled after review: Kunle Afod TV (mostly gist/interviews), Kanayo O Kanayo Tv (unrelated
uploads). Shuga Global left out (mostly non-Nigerian seasons).

FaithStream: full catalogue reviewed (`reports/faithstream-catalogue.json`). Credited cast and keywords are now read;
Harmony Deal (Nigerian cast) and Breaking Point (cast Okoligwe Macdonald, Peace Iboi, Elizabeth Okerinu) added —
both are also on their producers' YouTube channels, so they became two-provider films. The remaining films are
Hollywood titles (Million Dollar Baby, Bagger Vance, Hachiko…), devotionals, or uploads without any metadata.

Independent providers: nothing new could be integrated; see rounds 1–21 for the restriction behind each candidate
(paid, DRM, app-only, ad-funded own player, IP/domain lock, not available in the UK).

## Round 23 (29 Nov 2026): series recovery, parts, older libraries

- **Series recovered from channels we already read.** Episodes of 12–20 minutes were being dropped (the 20-minute film floor
  applied to episodes too), slash-separated titles ("THE MEN'S CLUB / SEASON 2 / EPISODE 10") and "Season 15 Episode EP12"
  were not parsed, and talk shows were mixed in. Now: wapTV 43 series / 354 episodes (Super Story, Papa Ajasco and Company
  classics, Akpan and Oduma; was 164), FAAN TV 504 episodes (Jenifa's Diary 354, Aiyetoro Town, Industreet, House Helps 38),
  NdaniTV 196 (Skinny Girl in Transit 61, Rumour Has It 28, Game On, Lagos Big Boy…), REDTV 148 (The Men's Club 35,
  Inspector K 28, Public Figure…). SceneOne's Jenifa's Diary is on FAAN TV (Funke Akindele's company), not a separate channel.
- **Parts and incomplete films.** Films whose earlier parts were never uploaded (e.g. only "Season 2" of a two-part film) are
  flagged `partsMissing`, labelled "Incomplete: part 1 isn't available" in Nuvio, and no longer counted as playable (346, mostly
  older English uploads). Channel rules join halves: Kannywood "1&2/3&4" volumes and "Sa Adai 1/2" (Dorayi, Matashiya),
  Edo "X" + "X Final" (Sylvester Uwadiae), Destiny Etiko's multi-part uploads become series.
- **20–40 minute group** (45 left after channel rules): complete short Edo films (16, kept), halves of Hausa films (11, now joined
  or flagged), final parts/episodes (8, joined or parsed as episodes), talk shows/vlogs (10, removed).
- **New official channels:** Royal Arts TV (Emem Isong), AFOREVO MAX TV and AFOREVO TV (distributor that licenses films),
  Sani Danja TV, Mount Zion's own MOUNTZIONFILMS channel, The Philm Republic (John Chizoba Vincent). Older Yoruba classics
  (Saworoide, Agogo Èèwò, Thunderbolt) are on TK ÒPÓMÚLÉRÓ, already included.
- **Not approved:** Nollywood Vintage TV (888K, classics, owner unconfirmed), Sarauniya TV (talk/news/trailers), Afristar Media,
  Igbo Amaka TV, MURYAR HAUSA TV (owner unclear), TVC (talk shows).
- **Independent providers:** omonioboli.tv (Omoni Oboli's site) is a front-end for her YouTube uploads — not independent.
- **Incident:** the day's YouTube API quota ran out during a rebuild; channels added by @handle were dropped from the run.
  Fixed: on an API error a channel is rebuilt from its stored uploads. Data restored from the last complete run.

## Round 24 (30 Nov 2026): post-quota follow-up

- The ~535 uploads added on 29 Nov were checked by the next run (all but 24 playable).
- Added: Amart Entertainment Ltd (Abdul Amart's Kannywood company; 432 films, 20 series / 340 episodes), Okiki Tv+
  (Okiki's Yoruba catalogue channel; 2,023 films, ~120 of them also on other channels), Lancelot Imasuen TV (veteran director).
- Disabled after review: KAPTV (events, documentaries, promos — no films).
- Not approved: Kannywood Exclusive TV (news/reviews/trailers, owner unclear), Nollywood Igbo Movies and Best Entertainment TV
  (aggregators), Africa Magic official (clips), Faithia Balogun TV / FB NOLLY TV (ownership unclear), Maryam Yahaya Motion
  Pictures (2 videos). Not found under any handle or search: Iyan-Tama Multimedia, Adam A Zango, Nkem Owoh, Ugezu J Ugezu,
  Chinedu Ikedieze, Professor Johnbull, Amaka Igwe Studios.

## Round 25 (30 Nov 2026): audit of the 0.14.0 expansion

- Per-channel audit in reports/audit.md (entries, availability, complete/short/incomplete films, series, merges).
- Okiki Tv+: 3 Fuji music uploads removed; 18 titles merged with existing entries (8 with Okiki Premium TV as the same distributor's re-uploads). Okiki Premium and Okiki Tv+ titles all state Yoruba.
- AFOREVO MAX TV: ~368 films match AFOREVO STAGE uploads to within seconds of runtime under different titles; none could be confirmed by cast or synopsis, so they are NOT merged. Likely re-titled copies (uncertainty; up to ~380 films may be duplicates).
- AFOREVO TV: events and interviews only; disabled.
- Amart: typo variants and halves joined (complete/complate, Episode typos, "pt N"); 11 films stay incomplete because part 1 is private or never uploaded.
- Matching tightened: two unrelated uploads must agree within max(3 min, 3%) unless cast or synopsis overlap; ~18 earlier cross-channel merges undone (e.g. Baby Fever, Perfect Lie).
- Language: detected from title phrases only; "igbo" (forest) in Yoruba titles and "Benin City" no longer count as language evidence. Primary language reported once per film.
- Talk-like series removed: Ground Zero Reality Show, Ella & Dara Talk Show, AREWA24 culture/breakfast shows, Behind Nollywood.
- Targeted discovery: Teco Benson TV (@realtecobenson, the director's own channel) added: 23 films. No new non-YouTube lead found; earlier ruled-out services not re-checked.

## Round 26 (30 Nov 2026): identity and language audit

- Evidence collected once by the manual workflow identity-evidence (no schedule): full descriptions, tags and declared audio language for 27,133 film uploads (544 API units); 64-bit difference hashes of YouTube's automatic frames (25/50/75% of each video) for all 3,934 AFOREVO STAGE / MAX uploads of 20+ min. Only hashes are stored.
- Calibration: random pairs of different uploads come within 10 bits on one frame 0.03% of the time; "same film" requires 2 of 3 frames within 10 bits and running times within 2%.
- AFOREVO MAX vs STAGE (379 MAX films with a STAGE upload within ±3 s): 94 confirmed same film (frames), 1 likely (one frame), 265 different films (frames differ; the runtime match is chance: ~3,500 STAGE uploads put ~3 unrelated uploads in any ±3 s window), 19 undetermined (frames missing or flat).
- AFOREVO STAGE re-uploads its own films under new plot-summary titles: 241 groups of differently titled STAGE entries are frame-identical. All confirmed groups (360 incl. MAX pairs) are in data/same-film.json; 424 entries absorbed as alternative streams, titles kept as search aliases.
- Okiki Tv+ / Okiki Premium: the "same distributor" rule is removed. Same film (credited cast + plot agree): Oba Aderinwale, Aje Ilu, Ona Eburu, Pelewura, Ayogo (likely). Different films: Ajele (no shared cast, unrelated plot). Undetermined, kept apart: Omo Abami, Iwori Oyeku (Premium synopsis is boilerplate reused from Oba Aderinwale).
- Language: declared audio language is unreliable as English (AFOREVO STAGE declares Hindi on 1,759 English films; Okiki Tv+ declares English on Yoruba films). Only declared Yoruba/Hausa/Igbo is used, plus per-film description statements (channel boilerplate, cast lists and setting phrases such as "Igbo land" excluded). Igbo: 1,342 of 1,507 Igbo-labelled films declare English audio; "Igbo" in their descriptions is mostly surnames (Igbokwe, Njubuigbo) or setting. Consistent with whatkeptmeup.com (2026): "even the so-called Igbo films on YouTube are mostly in English".
- Incomplete films: cross-channel "missing parts" are different splits (Kingdom of Sacrifice: six ~35-min parts on Nollywoodpicturestv vs ~100-min parts on ROCKCELLY), not candidates. 12–20 min numbered parts now fill gaps in a film that has full-length parts (The Engagement, Made in South, Linda's Wedding completed; 11 films gained a short final part).
- Removed: Hadiza Gabon cooking show (was 2 series and 1 incomplete "film"); Frederick Leonard tour vlog.
- Igbo discovery: no new free, legitimate Igbo-language provider found; Obidike (Igbo epic) is on Tubi (outside-app link only).

## Round 27 (30 Nov 2026): merge verification (no discovery)

- Every absorbed entry traced through the server's own stream and search code (reports/merge-audit.json) and against the live server (reports/live-merge-check.json, one-off manual workflow; YouTube oEmbed used to confirm each returned video, no API quota).
- Frame-rule validation (scripts/validate-frames.js): 312,088 AFOREVO pairs that cannot be the same video (runtimes 10%+ apart): 0 matched on two frames, 75 on one. Merges: 281 on three frames, 141 on two. Matching frames: median 1 bit apart. Flat frames ignored (3 of 11,802). No merged upload under 73 minutes. 28 pairs share frames but differ in runtime by 2–10% (likely different cuts): not merged.
- 5 entries were connected to their kept entry only through a third upload; groups are now stars around the kept entry with direct matches only.

## Round 28 (30 Nov 2026): legacy same-name merges

- Population: 232 film merges made by the same-name rule (data.mergeLog): 198 RealnollyTV YouTube uploads into its own Dailymotion entries, 26 YouTube–YouTube across channels, 7 uploads into catalogue records (IMDb, TMDB, Tubi), 1 Dailymotion–Dailymotion. Plus 3 series merges (episode lengths), not part of this audit.
- Frames: 3,638 YouTube uploads (automatic frames) and 481 Dailymotion filmstrips, black bars trimmed. Dailymotion filmstrip frames do not line up in time with YouTube's (positive control on RealnollyTV's own cross-posts: matches at inconsistent positions), so cross-platform frames are not evidence. 191 of the 199 Dailymotion pairs match to the second on every part (recorded, not used).
- Result: 0 confirmed, 4 likely (Pained, Ounje Agba, Rose's Capsule, The Hidden Truth), 4 different (In Her Shoes: conflicting plots and all frames different; Crazy Love: BTAtv upload from 2022 vs a 2025 production; The Man of God: 2022 Netflix film vs a 2021 upload; Turning Tables: different credited cast), 0 cuts, 224 unable to determine. All 232 reversed.
- Same-channel "another upload" alternates (1,660, grouped by name and length within 4 min/5%): 700 confirmed by frames, 15 same frames with runtime 2–5% apart, 511 one frame, 411 frames differ, 23 no evidence. Not changed in this round (decision for the owner).

## Round 29 (30 Nov 2026): same-channel alternates

- Evidence (one-off manual workflow): full descriptions, tags and publish times for 3,090 uploads (62 API units) and custom-thumbnail hashes. Dense frame sampling (YouTube storyboards) would need scraping watch pages, which YouTube's terms do not allow for automated tools: not used.
- Calibration on the 700 frame-confirmed pairs: credited casts with no overlap 0 of 35; low synopsis overlap 3 of 20 (not usable); identical posters 82%. Different films on the same channel share a poster 34 times in 724,975 pairs.
- Classes for the 1,660: 38 were different parts/episodes mis-parsed as alternates (now parts/episodes), 1,043 confirmed same (700 frames; 343 identical poster + a distinctive frame), 344 likely same, 47 confirmed different (credited casts), 15 different cuts, 173 unable to determine.
- One-frame matches: the matching frame is spread evenly over 25/50/75% (not credits); 102 of 511 are generic (close to frames of 2+ other films).
- Found: Nigerian Movies Plus reuses short titles ("NKECHI", "NNEOMA") for different films told apart only by the subtitle after "|": 433 short names over 1,354 subtitles; 669 of its 3,013 full-length uploads never reach the catalogue. Needs subtitle-aware grouping plus frame dedupe (next round).

## Round 30 (30 Nov 2026): Nigerian Movies Plus

- Inventory (reports/nmp-inventory-0.18.0.json): 3,088 uploads, 3,014 of 30+ min, 2,345 in the catalogue; 668 of the 669 missing were dropped because another upload had the same short name (not the same length, not a numbered part); 1 was a lone "VIPERS 2|" re-upload. 74 uploads under 20 min (clips) stay out.
- Channel rule: identity = short name + subtitle (case, punctuation and the channel's abbreviations "Wit", "D", "2", "4" normalised). "X 2|" is part 2 of the "X|" film uploaded closest in time (within 14 days); with none, a sequel. Same identity, clearly different length: separate entries.
- Evidence for all 3,014 uploads (one-off manual workflow, 61 API units): frames, posters, descriptions. Entry pairs with a frame match: 65 — 11 same film, 3 different cuts (merged: 14 groups), 40 different films (one coincidental frame, casts conflict), 11 unable to determine (incl. one with two matching frames but conflicting casts and posters: left apart).
- Not done: comparison with AFOREVO STAGE/MAX (same distributor) — their stored frames use the older fixed crop, not comparable with the trimmed frames; needs a re-hash.

## Round 31 (30 Nov 2026): cross-channel re-uploads (Nigerian Movies Plus × AFOREVO STAGE / MAX)

- Re-hash (one-off manual workflow, 79 API units): 3,936 AFOREVO STAGE/MAX uploads with the same method as Nigerian Movies Plus (automatic frames, black bars trimmed). Old fixed-crop hashes kept (research/identity/channel-frames.json); new in aforevo-evidence-v2.json. The new hashes reproduce all 422 earlier AFOREVO frame merges.
- Calibration: 241,676 NMP×AFOREVO pairs that cannot be the same video (runtimes 10%+ apart): 0 two-frame matches, 0.02% one-frame.
- Candidates by running time, not titles: 1,070,010 upload pairs within 5%, plus 16,567 complete-upload vs two-part comparisons. 799 entry pairs had a frame match: 39 same film, 23 different cuts (merged: 62 groups), 25 different films, 0 likely, 712 unable (361 cross-position only, 301 one frame, 50 two frames but one generic or casts conflicting).
- Titles and descriptions of matched pairs describe unrelated plots: the distributor re-titles films with new clickbait; titles are not evidence either way. Of the 2 confirmed pairs where both credit a cast, both share an actor.

## Round 32 (1 Dec 2026): independent provider discovery, Round 1

| Platform | Finding | Verdict |
|---|---|---|
| **Fawesome** (fawesome.tv, Future Today Inc.) | Free, ad-supported (Google IMA client-side ads), no account needed on the web. Real Nigerian films verified in browser: *Chance* (2022, Mofe Duncan; 1h48m, 1080p) and *Living In Bondage: Breaking Free* (2h29m) both played. Stream = plain HLS on CloudFront (`d8mvsutu6vcns.cloudfront.net/files/…/<id>/s<id>.m3u8`), no query token, no cookies, no referer, CORS `*`, no DRM (mediaKeys false). Stream URL is found through Fawesome's own API, which needs a site-issued `auth-token`; that call was not tested (blocked as unauthorised access). ToS: personal, non-commercial use; linking allowed; official "Embeddable Player" allowed with a link back; automated access only at human rates | **B** — open question: a legitimate way to resolve streams (and keep ads) |
| Demand Africa (watch.demandafrica.com, The Africa Channel) | Mostly subscription ($6.99/month); small "Free" row, no Nigerian films seen; runs on Simplestream. ToS s.5–6 bars automated access, framing, third-party apps and indexing | C |
| Igbowood (igbowood.base44.app) | "App not found" (404) | C — offline |
| videos.igbopeople.org/movies | "No movies found" | C |
| ToriBOX | Vertical micro-drama web app, paid model | C |
| Cinema Yoruba (FreeCast) | Live channel | C |
| Legit.ng "13 free services" list | All are live TV, already logged, or not Nigerian films (cAfrica, eVOD, FreeVision Play, AFree TV, DStv Stream, Rlaxx, Viu, etc.) | C |

### Round 32b (1 Dec 2026): Fawesome official-route feasibility
- Embeddable Player: named only in Future Today's Terms (s.5.2: personal, non-commercial websites, prominent link back). No documentation, embed code or embed URL found. Film pages offer only social share links; the schema.org `embedUrl` is the normal watch page, which is served with `X-Frame-Options: SAMEORIGIN` (cannot be framed by third parties).
- Partner route: futuretodayinc.com "Partner with us" leads to "Distribute Your Content", which is for content owners putting content onto Future Today channels. No developer, API, feed, syndication or third-party app programme is published; terms would need direct contact.
- Nuvio: stream sources are `url`, `ytId`, `infoHash`, `externalUrl` (opened outside the player). No player-frame/WebView stream type and no client-side ad (IMA/VAST) support found in NuvioMedia source.
- Verdict: A not feasible; B only by a negotiated agreement that does not exist publicly; C rejected by the user. Status: on hold pending a decision to contact Future Today.

## Round 33 (1 Dec 2026): fresh discovery for a second independent playable source
| Candidate | Finding | Verdict |
|---|---|---|
| AfroCinema (Freeview 271 via Channelbox) | Live FAST channel; afrocinema.vercel.app is a separate "where to watch / free on YouTube" guide | No: live only / YouTube guide |
| Channelbox | Live channels on Freeview; site unreadable to tools | No: live |
| Nollywood Africa TV (Accra, 2024) | "Affordable rate" subscription, app | No: paid |
| Playhub TV, Cinetie, Aecinemax, FilmRoom, Delonifera TV | App-store listings only; PPV or subscription (Aecinemax, FilmRoom, Delonifera) or no public web catalogue (Playhub, Cinetie) | No: app-only / paid |
| wapTV (Wale Adenuga: Superstory, Papa Ajasco) | VOD only inside the wapTV mobile app; web copies are on YouTube | No: app-only |
| LG Channels, wedotv, Local Now, theGrio, Mometu, ScreenHits | Carry the Nolly Africa HD live channel; VOD is in TV apps | No: live / app-only |
| Northflix | AFP (Jan 2026): shut down in 2023 | Closed |
| Nigerian Movies Hub (iOS) | YouTube embeds | No: YouTube |
| OptimalVid | Documentary platform, paid | No |
| CC / public-domain Nollywood | No Nigerian feature films under open licences beyond the Wikimedia item already logged | No |
Result: no new source passes. Remaining free, legitimate catalogues with clean native streams (Fawesome, Tubi UK) are ad-funded with their own players and need the service's authorisation for in-app playback (same rule as the 12 Nov authorisation check).

## Round 34 (1 Dec 2026): rights-holder catalogues (0.21.0)
- **wapTV** (Wale Adenuga Productions, already approved since round 22) was only partly read: 354 of ~2,000 uploads of 12+ min.
  New channel rules: story-titled sitcom episodes ("Akpan and Oduma 'Fake NGO'", "Papa Ajasco and Company Classics
  'Two Bad Apples' 2", "Chief Olododo 'Pressure'") become titled episodes of one show (`shows`; seasons by upload year
  for the current shows); Superstory episodes with teaser text before the title, "Season Finale (13)", "Part 7" and the
  "PLAVA" spelling are read. Excluded: event coverage, talk shows (D'Beat Zone, Superstory Plus), ASMR, street
  challenges, "Best of" compilations. Result: 47 entries, 696 episodes (was 42 / 354) and 3 complete films (`keepFilms`).
  Three wapTV IDs changed and redirect (data/id-moves.json).
- **Added** (official channels; ownership from channel descriptions and press): Toyin Abraham TV (@toyinabrahamtv1,
  family "ajeyemi" with Toyin Ajeyemi TV; 18 films), Itelediconstudio (Ibrahim Yekini; 10 films incl. Koleoso 1–15,
  1 series), AdaKirikiriTv (116 films), Adakirikiri Studios (27 films, same owner), Bimbo Oshin Studios (7 films),
  Accelerate TV (Access Bank-backed; scripted web series only: Visa on Arrival S1–S9, The Olive, Third Avenue, Corper
  Shun Reloaded, Clinically Speaking, Big Book of Lies, Just Friends; 177 episodes; talk, food and reality shows excluded).
  `episodeTitles` rule: "Visa on Arrival S4: Feminist (EP4)" is S4E4 "Feminist" of "Visa on Arrival".
- **Not added:** Jide Kosoko TV (3.4k subscribers, ownership unclear), Ibrahim Chatta (no full films), aggregators
  (MagicNollyTV, NollywoodMoviesTV, Nolly Express, Sunyrichy, Trending Nollywood Movies: rights unconfirmed), Rahama
  Sadau (uploads playlist not found), AdaKirikiritv Française (French dubs).
- **Same film on two channels:** AdaKirikiriTv × Adakirikiri Studios, 12 same-name pairs hashed: 5 confirmed by frames
  (2 of 3 distinctive frames, runtime ≤1.5%), 3 by credited cast (3 names) + 1 distinctive frame + runtime ≤3%; merged as
  backup streams (data/same-film.json). Love on a Budget, The Lady in My Dream, Silent Ink: one frame only, kept apart.
  Brotherly Love (AdaKirikiriTv × NollyReel): frames differ, runtime 3.6% apart, kept apart. Koleoso (Itelediconstudio,
  15 parts) and Okiki Tv+'s "Koleoso" (390 min) are not compared yet and stay separate entries.
- Inventories were read with the manual research workflow (full upload lists in discovery's cache format,
  research/out/inventory.json); frames with the manual identity workflow (research/identity/ada-*.json).

## Round 35 (1 Dec 2026): 0.21.0 audit, removed uploads, Koleoso (0.21.1)
- **231 removed uploads** (reports/removed-2026-12-01.md/.json): all film uploads (191 main streams, 40 backups; no episodes).
  All three signals agree: not returned by the videos API, absent from the channel's public uploads list, refused by oEmbed
  (403 ×191: consistent with being made private: AFOREVO STAGE 94, Nigerian Movies Plus 64, Okiki Tv+ 16, NollyReel 10,
  AFOREVO MAX 7; 404 ×40: consistent with deletion: Nollywoodpicturestv 34, APATATV+ 4, Uche Nancy 2). No region blocks.
  158 films affected: 156 have no working stream, 1 kept a complete backup, 1 lost only a backup. Recovered: 0. Frames
  (stored hashes for 162 of the 231) found no surviving copy in the hashed pool (AFOREVO STAGE/MAX, NMP and NollyReel are
  fully hashed); no candidate met cast+synopsis (AFOREVO/NMP descriptions are templates; Okiki credits the same producers
  on every film). The films stay hidden while unavailable and return automatically if restored.
- **Koleoso** (Itelediconstudio parts 1–15 vs Okiki Tv+ "pt 10, 12, 13"): same production (Iteledicon's series; same
  credited cast; Okiki's uploads on the same days as Itele's parts 10–12), but a different cut and segmentation: runtimes
  106/178/106 min do not match any of Itele's parts or consecutive sums, and none of Okiki's 9 frames is within 10 bits of
  any of Itele's 45 (closest 18). Kept separate; Okiki's entry stays "incomplete" (not counted as playable).
- **0.21.0 audit fixes:** "Title - Part1 CAST" keeps its part number (Jane's Ordeal was listed complete with part 2 only);
  part 1 found for Alabosi (The Hypocrite), Osodiran (The Origin of Koleoso), Love and Lies ("LOVE & LIES"), Temiyemi Ti E
  Nko ("? LATEST"); "Love's Lies" (different cast) separated from "Love & Lies". Unnumbered finales ("FINAL EPISODE",
  "Season Finale", "Ep 34 - The Grand Finale") become the last episode of their series: 10 Uche Nancy "films" were final
  episodes. Small numbered stories (Papa Ajasco Classics 'Fuel Matter' Ep 1–2…) join the show instead of being dropped;
  excluded uploads fill their own series' missing episode only. Accelerate: real "Christmas Special" episodes were excluded
  by a too-broad "special" rule (fixed). Ada Kirikiri: Her Little Sister merged on frames; Fighting Self and Regardless
  names cleaned (same-channel alternates); the two Premonition uploads (frames differ, 5% runtime) kept apart
  (data/different-uploads.json).

## Round 36 (1 Dec 2026): missing-upload recovery audit after 0.21.1

- Removal totals reconfirmed against live data: 233 uploads (192 main streams, 41 alternates, 0 episodes), including
  kLRjwUQ0ovQ (AFOREVO STAGE) and kbiqwAuanRQ (NollyReel, In Her Shoes), removed later on 1 Dec. All 233: videos API not
  returned, absent from uploads list; oEmbed 403 ×193, 404 ×40. 159 films affected; 158 have no working stream; 1 keeps a
  complete stream (only a backup was lost). The film previously counted as "main lost, backup works" (She Was Broke &
  Miserable…) lost its backup kLRjwUQ0ovQ and is now among the 158.
- Frames: 6,427 surviving uploads on 90 approved channels within 5% runtime of a lost film or part were hashed
  (research/identity/recovery-frames.json; pool 17,391 hashed uploads). 0 candidates with two close frames for any of the
  163 hashed removed uploads; best second-frame distance 13. Single-frame coincidences: 5 distinctive, all different
  productions by title, cast or synopsis. Positive control: 677 of 1,477 same-channel single-part alternate pairs show
  two close frames, so the method finds real duplicates.
- 70 removed uploads (42 films) without retrievable frames: title variants, year, runtime, cast and synopsis checked on all
  approved channels. Same-name candidates only for The Defender (Realnolly: a different film, Hanks Anuku/Alex Usifo) and
  In Her Shoes (three uploads with different casts and runtimes). No same production found.
- Result: 0 films recovered; 158 unavailable. No catalogue change, no deploy. Report: reports/removed-2026-12-01.md.

## Round 37 (1 Dec 2026): Hausa/Kannywood and Igbo coverage (0.22.0)

Audit of the 103 approved channels before any change (playable = official YouTube status "available"):
- Hausa as catalogued: 854 films, 3,518 episodes, 179 series. Of these, 302 "films" and 1,503 episodes (77 series) were
  AREWA24 talk, magazine, cooking, music, sports, kids and education programmes (Gari Ya Waye — the morning show,
  Mata A Yau, Akushi Da Rufi, 77%, Kundin Kannywood, H Hip Hop, Taka Leda, Alawar Yara, Waiwaye, Zamantakewa…, many
  listed as "Part N" films). Hausa drama: 552 films, 2,015 episodes; plus Ali Nuhu's 27 FKD Hausa films and 99 episodes
  counted as "unconfirmed" because the channel was labelled Hausa+English (English subtitles).
- Igbo: 1,428 playable films carried an Igbo label, almost all from 18 channels labelled "English and Igbo" by default;
  1,342 of 1,507 such uploads declare English audio (round 26). Igbo-language films with their own evidence: 31
  (Nollywoodpicturestv 25, BTAtv 5, Nollywood RealnollyTV 1). Igbo-language episodes: 0.
- Inventories: every approved Hausa/Igbo channel's upload list is complete (stored = channel total). Unused long uploads
  on Hausa channels are interviews, livestreams, songs, recaps and talk shows (Hadiza Gabon 195: interviews; AREWA24 301:
  podcasts, studio shows) — not missing films. Exceptions fixed below: Dadin Kowa's early episodes uploaded in pieces.

Research (web, then YouTube API: handle lookups and 14 name searches, ~1,500 units; manual workflow, no schedule):
- Approved (all Hausa; owner and evidence in data/channels.json): Dan Hajiya Films Production (@nazir_danhajiya; Naziru
  Dan Hajiya, producer of Mai Unguwa — Daily Trust 2023), Zinariya Hausa TV (@zinariyahausatv; A Duniya's home channel
  since 2018 — Daily Reality; series only), Muryar Hausa TV (@muryarhausatv; Al Hayat International, Kano; Wata Shida
  only — its episodes credit the company; the channel's other films come from many producers without stated rights, the
  reason it was not approved in round 22), Mansurah Isah TV (@mansurahisahtv; her named channel), M. Soja Concept
  (@msojaconcept; "M. Soja Concept Nig. Ltd, a professional film production company"), Bakan Gizo TV (@bakangizotv-x9s;
  "Managing and Authorized by Bakan Gizo Media Nigeria Limited"), El-Mustapha TV (@el-mustaphatv4065; Abba El-Mustapha's
  JAGA WORLD films, 2003–2008 classics).
- Not approved: Matar Waye TV (Hausa audio novels, not films), Kamal International (6 uploads, incomplete series),
  Hausa Series Hub, Yako TV, Misau TV, Hausa Netflix (aggregators/near-empty), Zango TV and Rahama Sadau (uploads
  list not readable through the API), Sadiq Shanawa/Darasi, Alhaji Sheshe, Jikokin Maigari's own channel (not found
  apart from M. Soja Concept). Igbo: Uche Nnanna TV (3 films, English-language), Nollywood Igbo Movies and IGBOUKWU TV
  (aggregators/re-uploads), Igbo Relish/Okwu Igbo (cooking, education), Africa Magic (clips). No legitimate free source of
  Igbo-language films or series was found; earlier rounds (16, 26, 33) reached the same result.
- AREWA24 drama on YouTube: Dadin Kowa (+ Sabon Salo), Kwana Casa'in, Zabi Biyu, Littafi, So Sanadi, Badariyya, Duniyar
  Nan, Tashe. Prefects is a Kenyan-Ugandan series dubbed into Hausa (Monitor, Kampala Edge Times): left out.

Changes (0.22.0): seven channels added; AREWA24 drama only; episodes uploaded in numbered pieces become one episode with
parts (Dadin Kowa: 31 episodes, 110 in all; Bimbo Ademoye's Sibe E1); channels labelled "English and Igbo" relabelled
English (Igbo only on a film's own evidence; a title about Igbo — "Ozo N'Igbo", "speaking Igbo" — is not evidence);
Ali Nuhu relabelled Hausa and his three making-of uploads left out.

## Round 38 (2 Dec 2026): 0.22.0 reconciliation and focused Igbo search (0.22.1)

Reconciliation (same status data before/after; reports/reconciliation-0.22.1.md):
- Hausa films 0.21.1 → 0.22.0: like-for-like 575 → 583 (+11 new from El-Mustapha 7, Bakan Gizo 2, Dan Hajiya 1, Mansurah
  1; −3 AREWA24 drama entries folded into series episodes). The 0.22.0 report's "552 drama + 27 Ali Nuhu" counted an
  AREWA24 interview and Ali Nuhu's 3 making-of uploads.
- Igbo row in 0.22.0: 35 titles = 31 complete films + 4 incomplete. Of the 31, only 3 have explicit Igbo-language evidence
  (Nwanyi Udi, Nwanyi Udi Na Omugwo — "shot in the rural tongue (Igbo language)"; Saint Ossai — "Igbo Movie Subtitled in
  English"). The rest were "Latest Nigerian Nollywood Igbo movie" titles: a regional label (Wikipedia: "the vast
  majority of the dialogue is in English"); BTAtv's uploads declare English audio.
- Inflation found and fixed: Ali Nuhu's FKD films were split per part (15 entries → 6 films) and an Alaqa episode was a
  film; Nkoli Nwa Nsukka "Season 1–20" is one 20-part film; Saint Ossai, Oso Ossia and Diamond Ossai are one six-part
  film ("The Links for the 6 Parts of this movie"). Frames checked: different footage, same credits (parts, not copies).

Hausa channel ownership (no change to approvals): Dan Hajiya, Muryar Hausa (Wata Shida: IMDb/episode credits Al-Hayat
International), M. Soja Concept (Hausa Wikipedia), Mansurah Isah — high. Zinariya (self-stated "Eagle Eye Brainscope Nig.
Limited (Director Sunusi Dan Yaro)", repeated in BTM 2.0 episode descriptions; no independent source), Bakan Gizo
(self-stated company; @LaureHausaTV lookup returned nothing), El-Mustapha (JAGA WORLD credits on the films; no third-party
link to the channel) — moderate. No contrary ownership claim found for any of them.

Igbo search (YouTube API: 12 name/handle lookups ≈1,200 units, 5 inventories; manual workflow, no schedule):
- Approved: PNATV @playnetworkafricatv ("Official YouTube page for exclusive Play Network Africa content"; Charles
  Okpaleke's company acquired Living in Bondage from Kenneth Nnebue — ThisDay, Guardian, Wikipedia — and the rights to
  Rattlesnake and Glamour Girls — Wikipedia, Pulse). Wikipedia gives the Living in Bondage acquisition as "for a period
  of ten years" (from 2015); no later statement found. Obi Emelonye TV @obiemelonyetv (his own back catalogue, "for free").
- Igbo-language on cited sources: Living in Bondage (1992), Rattlesnake (1995), Onye Ozi (2013: "performed exclusively in
  the Igbo language", BellaNaija; AMVCA 2015 Best Indigenous Language Igbo).
- Not approved: igbowood @igbowood (22 genuine Igbo-language films from 2013, but no producer or rights holder named
  anywhere — Igbowood is an industry movement); Igbo Comedy Tv @igbocomedytv (films of several copyright owners — Damian
  Moses, Zelex Nigeria Limited — no statement that the channel is theirs); Uche Nnanna TV (3 films; channel aims at Igbo
  but no film states its language; NNE-KA, an AMVCA Igbo winner, is only a 5-minute teaser); Infinitynollywood TV
  (aggregator); EBOXoffice9ja (3 uploads, none full-length); Steph Nora Okere, Flavour's Ada Bekee, Diana Nyeche, Ugezu J
  Ugezu, Natives Filmworks, Ofeke, Onyeka Nwelue (no channel or no full films).

## Round 39 (6 Dec 2026): wider provider discovery for mum's watchlist (0.22.8.1, research only)

Scope: Nigerian/African film sites not covered in rounds 1–38, plus a web-wide search for the 15 watchlist titles.
Unlicensed download/streaming sites (netnaija-type) remain excluded by the standing no-piracy rule and were not searched for titles.

| Lead | Finding | Verdict |
| --- | --- | --- |
| Bebuzee (bebuzee.com; relaunched as a "super app", Lagos, Sept 2026) | /streaming redirects to a login page (email, Google, Apple); no public catalogue; partnerships with Nollywood actors announced, not titles | No: account wall (no accounts allowed) |
| "Yoruba Movies - Download" (Android, Mar 2026, com.lizush.yorubadownload) | App-store listing only; publisher not a known rights holder; no web catalogue | No: app-only, rights unestablished |
| Trybe TV (CMA Group) | Linear Nollywood channel on DStv/GOtv | No: live pay-TV |
| ITVX, 5, Channel 4, Rakuten TV free | Nigerian content limited to Iyanu (animated series, ITVX) and FAST channels; none of the 15 titles | Already reached via TMDB where present |
| PartyJollof Africa | Discovery/ratings site, not a player | No |
| Kava (new evidence for Ori: Rebirth) | Review site African Folder: "Stream 'Ori Rebirth' on KAVA" | Ori: Rebirth = paid (Kava) |
| IROKOtv, Showmax | Reported closed in 2026 | Remove from future checks |

Watchlist result: none of the 15 titles found free on any new provider. No new provider passes (free, no account, UK, no DRM, authorised).

## Round 40 (6 Dec 2026): ecosystem map incl. unofficial sites; aggregator channel mining (0.23.0 research, no deployment)

Method: built-in browser on the user's computer (UK) for Vuma+ and FilmFlux; web/press sources for the unofficial
download ecosystem. Unofficial sites were classified from published evidence; no stream extraction was attempted and
none were searched for watchlist titles. The workspace cannot reach these sites; GitHub probe workflows were not run
because they push to main.

| Site | Tested | Finding | Rating |
| --- | --- | --- | --- |
| Vuma+ (vumaplus.com) | Browser, UK | Supabase-backed index of 36,358 YouTube uploads ("streamed from their rights holders' own channels"); no account; AdSense; 112 channels on browse, 87 not in our register | Discovery source (not a provider) |
| FilmFlux (filmflux.app) | Browser, UK | YouTube-creator index with cast/synopsis metadata; 203 channels (top 60 listed, 40 not in our register); box-office page lists current cinema titles | Discovery source |
| NG Movies (ng-movies.piccmaq.com) | Browser | TLS certificate not trusted (ERR_CERT_AUTHORITY_INVALID) | D (security) |
| NetNaija, MovieBox, Nkiri, Fzmovies, O2tvseries, Tvshows4mobile, Onstream, Telegram channels | Press/regulator evidence | Named as unauthorised platforms (BusinessDay 2026); NetNaija founder arraigned by NCC (Mar 2026); MovieBox.ng suspended (Jul 2025); NCC blocked 7 sites (Dec 2025); NCC warns of malware/fraud risk | D (unauthorised) |
| Naijaprey TV (TikTok) | Press | Seller of pirated Owambe Thieves and ThinLine; arrested after FilmOne petition (2025) | D |

Watchlist on Vuma+: none of the 15 found. Misleading uploads: "THE SECRET LIVES OF BABA SEGI'S WIVES" (NollyPlanetTV, 3h09) vs the
EbonyLife film (119 min, in cinemas); "Five Figurines" on the same channel is also a current cinema title -> NollyPlanetTV rejected.
Candidates for owner verification: research/channel-candidates-r40.json (87; 19 aggregator-style names expected to fail).
FilmFlux lists 1,543 films across 39 of the owner/studio-named candidates (its curated subset; channels hold more).
TK OPOMULERO (Tunde Kelani) is already approved; the 0.22.8.1 suggestion to add it was redundant.

### Round 40b (6 Dec 2026): lookup and inventory of the 87 aggregator-found channels
- Runs 47648880151 (lookup) and 47649060713 (inventory, 77 in-scope channels, 50,169 uploads). Counted offline with buildTitles (research/r40-assess.js).
- 33,314 complete films in total, but 31,008 sit on 45 rejected channels (no named owner; 22 publish >10 complete films/month, up to ~100).
- Approve-ready (owner named + outside confirmation): Fespris TV (Iyabo Ojo), Apankufor TV (Sanusi Izihaq), Bolaji Ogunmola TV, The Damilola Oni TV, SeilatTV, Tana Adelana TV, Sarian Martin TV, Uche Jombo TV, One And Two Films TV (Uchenna Mbunabo), BabarexTV (Nosa Rex): 271 complete films, 12 series / 42 episodes.
- Investigate: 22 channels incl. MRLATINTV, Funmilayo Omikunle TV, Anike Ami TV, TvNolly (claims licensed rights). Details: research/r40-channel-assessment.md. Nothing activated.

### Round 43 (6 Dec 2026): frame check of the 10 approval candidates (no activation)
- Hashed 25,999 of 26,022 uploads (run 47651764007; fixed-crop YouTube frames 25/50/75%) -> research/identity/r43-frames.json. Pool: 41,958 hashed uploads (41,851 of the 42,486 approved-channel uploads of 20+ min).
- Comparison: research/r43-compare.js (each candidate upload vs every catalogue/candidate upload within max(3 min, 5%) runtime). Controls (research/r43-control.js): 816 known same-film pairs -> 377 confirmed, 185 probable, 241 uncertain, 13 none; 18,833 impossible pairs (runtime 10%+ apart) -> 0 with two distinctive matching frames.
- Result: 0 confirmed duplicates, 0 probable, 2 uncertain (Uche Jombo "Salt & Honey" vs Nigerian Movies Plus "Benita…", 1 frame, 0.6%; "Bad Faith" vs a Neptune3 episode, 1 frame, 4.7%) kept separate. 47 same-title pairs: all frames differ (different films).
- Related channels: One And Two vs Uchenna Mbunabo Tv 763 pairs, 0 distinctive frames; BabarexTV vs Sandra Okunzuwa TV 122 pairs, 0; both vs Uche Nancy tv 0.
- New: 270 complete films (Fespris "And Love Came Knocking" + "Conclusion" = one film), 2 more uncertain; ~7 series / ~39 episodes after minEpisodes 2. Yoruba-tagged new films: 40 (Apankufor 20, Damilola Oni 12, SeilatTV 8).

## Round 44 (6 Dec 2026): ownership of three Yoruba-heavy channels (research only)
- MRLATINTV: approve (handle @mrlatin1510 = Mr Latin's official Instagram/TikTok/Threads; Threads post points to a film on this channel; Wikipedia: CEO of Mr. Latin TV).
- Anike Ami TV: approve (channel "of Anike Ami Studios", uploads "Produced by @anike_ami"; biography lists YouTube channel Anike Ami TV and Instagram @anike_ami).
- Funmilayo Omikunle TV: investigate further (channel credits her company FMDestiny Productions; no independent link to this channel; uncredited films by other producers, interview clips, a copied description).
- Details: research/r44-ownership.md. Next: frame/identity check and parsing rules before any activation.

## Round 45 (6 Dec 2026): frame check and proposed rules for MRLATINTV and Anike Ami TV (research only)
- Frames (YouTube automatic frames, dHash; research/identity/r45-frames.json) for both channels and the catalogue uploads in their runtime windows; full API descriptions/tags (research/identity/evidence.json).
- MRLATINTV: 108 complete films (10 joined from parts), 0 duplicates, 0 probable, 1 uncertain resolved as different; Yoruba confirmed at film level for 5. Talongbemu not a series (broken run). 34 uploads excluded (compilations, under-30-minute uploads, sketches, trailers).
- Anike Ami TV: 14 complete films (Onte 4 chapters; Okiri Oko, Emi Kan 2 parts), all Yoruba, 0 duplicates; Okiki Tv+ "Onte ( Stamp )" kept separate (uncertain). Ajumobi and Maso Maro carry no production credit or cast list.
- GbaradaTv+ playlist "MR LATIN MOVIES" (PLdbBK2mkoUSSa5-CEQvIjz-HBDm3uZOLB) read in a browser: films with Mr Latin in the cast, mostly other producers' films; re-uploads of Okiki Tv+ catalogue films and retitled duplicates; no MRLATINTV upload; not usable.
- Details: research/r45-frame-check.md; proposed rules research/r45-proposed-rules.json (approved: false). Nothing activated.

## Round 48 (7 Dec 2026): in-app providers beyond YouTube (research only, no outreach)

| Lead | Finding | Verdict |
| --- | --- | --- |
| Kava (Filmhouse/Inkblot) | Holds watchlist films (Owambe Thieves, Ori: Rebirth, Labake Olododo); subscription ₦1,500 / $2.99 a month; Vimeo OTT signed streams (round 8) | No: paid; terms bar third-party access |
| NolliStream (relaunched Aug 2026, free with ads) | Mobile-first; company states it uses DRM and automated detection | No: DRM (Nuvio has no DRM path) |
| TvNolly (tvnolly.com) | Domain redirects to a domain-sale page | Defunct |
| Nolly Africa HD on Samsung TV Plus UK (Feb 2026) | Live FAST channel | No: live only |
| Edimulo | No launch found (round 7: "late 2026") | Re-check later |
| Okiki app (Soulsapp, UK; 2015) | Rent/buy/free Nollywood app; content protected by DRM | No: DRM |
| Fawesome, Tubi UK, Dailymotion partner channels, FaithStream | Unchanged since rounds 12–33: plain streams, but in-app use needs the service's or owner's authorisation | Candidates only with authorisation |

Structural finding: Stremio-protocol clients cannot pass DRM licences, so every DRM platform (Netflix, Prime, Plex, Circuits, Mansa, AVO TV, NolliStream) is technically impossible in Nuvio. Every remaining DRM-free free catalogue is ad-funded in its own player or owner-locked. With no outreach allowed, no new provider passes. Watchlist: 0 of 15 on any provider that could legitimately play in Nuvio.

## Round 68 (19 Dec 2026): non-YouTube routes, watchlist by rights holder (research only, branch r68)

Scope: only leads that are new since round 48 (7 Dec) or where new evidence appeared. Platforms ruled out in rounds 1–48 were not re-tested.

| Lead | New evidence | In-app (Nuvio) verdict |
| --- | --- | --- |
| NolliStream (free with ads since Aug 2026) | Press (Legit.ng, Get Creative Money, Aug 2026) describes an ad-funded, mobile-first service with anti-piracy systems; site: "sign up for free and download our app" | No: account and DRM (rounds 7, 21, 48 unchanged) |
| MTN TV | Announced Nigeria-first, country by country | No: country-gated (as MTN One TV) |
| Dailymotion partner channels (already live: Extra Nolly TV, YORUBAWOOD) | Owner-key resolver already built (src/resolvers/dailymotion.js) | Only with the channel owner's Private API key, which needs outreach (not allowed). Without it, outside-app link only |
| Fawesome, Tubi UK | Unchanged | Need the service's authorisation (rounds 12–33) |
| Kava | Now holds Warlord: Olori Ogun (WhatKeptMeUp, Oct 2026), plus Owambe Thieves and Ori: Rebirth | No: paid, signed Vimeo OTT streams |

Result: no new non-YouTube source can play inside Nuvio without breaking a provider's terms or contacting an owner. No proof of concept was built because no route passed. The only working non-YouTube in-app source is still FaithStream (private installs).

Watchlist (13 titles), by rights holder and distributor:
- Available in Nuvio: none.
- Free, but only in an outside app:
  - Ada Omo Daddy: Tubi UK.
  - The Thin Line: a 2024 Nigerian film of that name is free on Tubi US (117 min). It is not in the Tubi UK collection, and it is unconfirmed whether it is the film Mum means.
- Paid:
  - Jagun Jagun 2: Netflix.
  - Oversabi Aunty: Netflix (charted in Nigeria and Kenya, Oct 2026).
  - Orisa, Lakatabu: Prime Video.
  - Ori: Rebirth, Owambe Thieves, Warlord: Olori Ogun: Kava.
- Not available outside cinemas:
  - King Kosoko: FilmOne, cinemas 28 Aug 2026.
  - Eleko (Oba Esugbayi): Jide Kosoko, cinemas 20 Mar 2026.
  - The Four, Bestie, The Secret Lives of Baba Segi's Wives: cinemas, December 2026.

Igbo and Hausa libraries: no authorised free catalogue found beyond producer YouTube channels. Arewa24 On Demand and Kallo are paid, Northflix is closed, and ArewaFlix is app-only with protection (rounds 15, 21). Daily Trust confirms Al Ismail (Ismail Umar Muhammed, Al-Isma'il Trading and General Merchants Ltd) as a Hausa film producer, which supports R67's Jakada Hausa TV approval.
