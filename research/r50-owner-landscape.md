# Round 50 (8 Dec 2026): content-owner landscape and decisions

Built from the repo's own data (data/youtube.json, data/dailymotion.json, register rounds 5–49), not a fresh search.
Owners are ranked by the Yoruba films they publish. Classes:
A = ready for an in-app provider; B = technically compatible, permission required; C = publicly accessible but not
playable in Nuvio; D = paid or protected; E = no playback source beyond YouTube.

| Owner / distributor | Library we hold | Own outlet(s) | Class | Evidence |
|---|---|---|---|---|
| Okiki (Okiki Tv+, Okiki Premium TV) | 2,074 + 48 Yoruba films (YouTube) | Okiki app (Soulsapp, UK) | D (own app: DRM) / YouTube | r48 |
| ApataTV+ | 339 Yoruba (YouTube) | apatatv site = YouTube front-end | E | r20 |
| Mount Zion / Damilola Mike-Bamiloye | 231 (YouTube) | FaithStream (non-profit, plain HLS) | **A — integrated** (private installs) | r29–r49 |
| LibraTv (Yoruba distributor) | 171 Yoruba (YouTube) | Describes itself as a streaming/distribution service; releases go to its YouTube channel | E | Tribune interview; Legit.ng 2025 list |
| TK Òpómúléró (Tunde Kelani, Mainframe) | 58 Yoruba (YouTube) | mainframe domain does not resolve | E | r14 |
| wapTV (Wale Adenuga) | 48 + 354 series episodes (YouTube) | VOD only inside the wapTV app | C/D (app-only) | r33 |
| FAAN TV (Funke Akindele) | 47 + 504 episodes (YouTube) | SceneOne TV (paid) | D | r23 |
| BTAtv | 1,408 (33 Yoruba) (YouTube) | none found | E | channel data |
| iBAKATV | 12 (YouTube) + 64 Yoruba (Dailymotion YORUBAWOOD) | iBAKATV app/site: subscription | B (Dailymotion) / D (own) | r1, r15 |
| Extra Nolly TV | 1,447 English films (Dailymotion only) | — | **B** (largest non-YouTube pool) | r1, r44 |
| KAP Motion Pictures (Kunle Afolayan) | 7 (KAP Stream, YouTube) | KAP Stream is a YouTube channel; major titles on Netflix | E / D | Nollycritic, QED 2025 |
| OAFP (Odunlade), Femi Adebayo, Toyin Abraham, Bimbo Ademoye, Eniola Ajao | 6–17 each (YouTube) | Big releases on Netflix / Prime / cinemas | E / D | r47 watchlist |
| Deep Thots / Deep Thoughts TV (Opeyemi Akintunde) | YouTube | FaithStream (SIMS, Winny the Boss) | **A — via FaithStream**, pending check | r49 |
| Speed Films (Ololade Ebong) | — | own web app, from ₦100, sign-up | D | r49b |
| Zera Media (ZeraTV) | — | Vimeo, domain-locked to zeratv.com | C | r5 |
| AfroLandTV (OTTera) | Gwoza, Asiri Ilu Awon Osu… | free account required | B (login) | r44 |
| Fawesome, Tubi UK | Chance, Living in Bondage: Breaking Free… | plain HLS, own ad-funded players | B | r32 |
| NolliStream, Circuits, Mansa, AVO TV, Netflix, Prime | — | DRM | D | r48 |

## Decision
- Class A: FaithStream is the only independent provider that qualifies; it is integrated. No new prototype is
  justified: nothing else is in class A.
- Class B is where the coverage is: Dailymotion's Extra Nolly (1,447 films) and YORUBAWOOD (64 Yoruba films) are
  owner-published and DRM-free, and the owner-authorised Dailymotion route is already built
  (src/resolvers/dailymotion.js, switched on per channel when owner API keys exist). Fawesome, Tubi UK and
  AfroLandTV are also B. All need the owner's or service's permission, which needs contact (not approved).
- Yoruba owners publish to YouTube first; their own outlets are paid apps (Okiki, iBAKATV, SceneOne, wapTV app,
  Speed Films) or YouTube front-ends.
