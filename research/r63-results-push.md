# Round 63 (13 Dec 2026): final R62/R63 review (local branch content-r63, on top of yoruba-r62)

Not pushed, merged or deployed. No workflow was run. The three new channels were read locally in the browser from each channel's public uploads playlist, so nothing was committed to main. Production baseline: 56fd612 (health: 18,307 titles).

## Additions against production, exactly
| Group | Count | Entries |
| --- | --- | --- |
| R62 new Yoruba films | 3 | Oludegun (1C1qgqFvOKY, 127 min; its second upload sHqzsANa1WI is another upload), Ase (5HtyFEdzobY, 125), Balogun (CkQ4QR8ESyw, 113) |
| R62 Funke Akindele classics made complete (existing IDs) | 4 | Jenifa (4 pieces, 262 min), Omo Ghetto (9, 353), Aje Meta (4, 197), Wazo (6, 243) |
| R62 first part only (existing ID) | 1 | "Flashback Movie: Taiwo Taiwo (First Part)": 4 pieces all labelled part 1, 210 min. Not a complete film. |
| R62 new episodes | 14 | Who Stole Baba's Money E1–E8 (new series); Igbalode Moni Lenda E1–E3; Mummy G.O E4; Saamu Alajo E245; Baba'badan E9 |
| R63 Kunle Afod TV | 1 | Alasepe (34v9cg_Ya1Y, 99 min) |
| R63 new producer channels | 7 | Oba Adekiitan, Tomorrow (Ola), Believers, Frenemy, Inequality (Kiitan Bukola TV); Omotara Johnson (Bukky Wright TV, 4 parts); Toriola (Kira Ogogo TV) |

New complete films in total: 11 (3 + 1 + 7). There are also 4 complete classics now playable in full, 1 first part and 14 episodes.

## Kunle Afod TV: verified one by one
All 13 uploads are on "kunleafod Tv" (@kunleafodtv; oEmbed 200, embeddable). None matches any catalogue upload by frames (stored frames, plus 519 catalogue parts without frames hashed today).

| Film | Video(s), min | Complete? | Rights evidence | Decision |
| --- | --- | --- | --- | --- |
| Alasepe | 34v9cg_Ya1Y, 99 | single feature-length upload | IMDb and its film record credit Kunle Afod as producer, director and writer | **listed** |
| Esin Baba 1–2 | _FefeuoeQlg 80 (+ re-upload nDKmQDcwW5Y 78), sEr5q-dSF3M 60 | part 2 is "the concluding part" (channel's own trailer) | channel upload and cast credit only | held |
| Alagemo | xK5xdEa1mSM, 74 | single upload | same | held |
| Dearest | X-PHE0uVE94, 74 | single upload | same | held |
| Ajoje | 3NCAXEWrxD0, 89 | single upload | same | held |
| Rikisi | T9Hhu1KLsi8, 104 | single upload | same | held |
| Lapalapa | AifM6YWPcnM, 103 | single upload | same | held |
| Sanmori 1–2 | yP0p8s_39BA 70, mmNX_CH0aa0 81 | two uploads a week apart | same | held |
| Ina Emi | aT9JBysuuns, 106 | single upload | same | held |
| Akosejaiye | -yBgf9JD2bw, 146 | single upload | same | held |

Why the nine are held:
- The descriptions carry no producer or rights credit.
- No press item or film record ties these films to Kunle Afod as producer.
- He also appears in other producers' films on other channels (for example Abiamo on ApataTV+, Aditu, Eniola), so a cast credit does not show rights.
- Their IDs stay as they are in production ("gone").

## The three new channels (read locally, branch-only)
| Channel | Uploads read | Evidence for the channel | Listed (min) | Held |
| --- | --- | --- | --- | --- |
| Kiitan Bukola TV (@kiitanbukolatv, UCmz1UUMYmBNYEis0eeoBSBA) | 44 | QED.ng: Oba Adekiitan "will premiere on her official YouTube channel, Kiitan Bukola TV". The Guardian: the channel features Inequality, Frenemy and Believers, and Tomorrow (Ola) "is currently streaming on the channel". | Oba Adekiitan 4CpMcayZyjM (94), Tomorrow (Ola) N08B7mNJrHU (100), Believers dBO2rEdIKG8 (70), Frenemy sIaqFOswp5s (68), Inequality cVyi23VT90A (92) | Right Time (Igba Toto) (no independent mention); Thanksgiving and God Fearing Baddie (no mention; both refuse embedding, oEmbed 401) |
| Bukky Wright TV (@BukkyWrightTV, UCIh6_kxIIretSR-pSItZtng) | 10 | Shockng: "Omotara Johnson Parts 1 and 2 are currently streaming on BukkyWrightTV, her YouTube channel". Nollycritic: she "reintroduced Omotara Johnson on her official YouTube channel". WithinNigeria calls the 2008 classic "Omotara Johnson 1–4". | Omotara Johnson (2008): parts 1–4, KvTnn75LSTg 118, YECBOn-bgvk 92, tORVERIo05U 40, SgsjQpeaRCw 75 | interview, trailers |
| Kira Ogogo TV (@kiraogogotv, UCptmwq0EA666xRKwfWM1i4w) | 3 | Legit.ng: Toriola premiered 20 Nov 2026 "on YouTube via her channel, Kira Ogogo TV" | Toriola ruz9iyNYA5w (72) | trailer, thank-you video |

Notes:
- Omotara Johnson: all four parts the publisher lists are present. Part 3 is shorter (40 min), and none was watched end to end.
- How these three channels' uploads were read:
  - Durations are exact (seconds).
  - Upload dates are approximate; the year comes from each title.
  - The nightly job replaces these lists with full API data once the release is on main. IDs depend on name and title year, so they do not change.
- All listed uploads answer oEmbed 200 from the channel named, with no frame match in the catalogue.

## Release gate against production (56fd612)
- Tests: 314/314.
- Stream requests:
  - 44,522 common, 10 changed (the 4 completed classics and Taiwo Taiwo, in both settings); every earlier video is still offered.
  - 26 removed: 18 open the same stream, and 8 open the whole film containing the earlier video. 0 open nothing, and 0 open a different video.
  - 68 added, every one with an in-app YouTube stream.
- IDs and redirects:
  - All 18,307 production IDs resolve.
  - 1,355 production redirects unchanged, plus 12 new, 0 rejected.
  - 1,432 redirect requests lost no video.
  - Episode moves: 4 (the 3 from round 61 and Jenifa's S1E1).
- Manifest identical.
