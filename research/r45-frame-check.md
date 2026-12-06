# Round 45 — MRLATINTV and Anike Ami TV: frame check and proposed rules (research only)

6 December 2026. Nothing activated: `data/channels.json`, the catalogue, providers and streams are unchanged.
Funmilayo Omikunle TV was not looked at (still "investigate further", round 44).

Files: `research/r45-proposed-rules.json` (proposed rules, `approved: false`), `research/r45-compare.js` →
`research/out/r45-identity.json` (frame check), `research/r45-language.js` → `research/out/r45-language.json`
(film-level language), `research/out/r45-gbarada-playlist.json` (the GbaradaTv+ playlist).

## Method

- Uploads: complete upload lists of both channels (`research/out/inventory.json`, YouTube Data API).
- Grouping: the proposed rules run through discovery's own code (`buildTitles` in `scripts/discover-dailymotion.js`),
  so the counts below are what the addon would list, not a hand count.
- Identity: YouTube's automatic frames at 25/50/75%, 64-bit dHash, same rules as round 43. Confirmed = 2+ distinctive
  matching frames and runtime within 2%; probable/uncertain kept separate; never a merge on title.
  Every part of every proposed film was compared with every catalogue upload within ±5% runtime (all approved
  channels including the 0.23.0 ten), and with the other channel. Coverage: 99.98% of the 206,933 catalogue uploads in
  those runtime windows have frames (99.8% of Yoruba-channel uploads).
- Language: a film counts as Yoruba only if one of its own uploads says so (title, full API description, tags or
  declared audio). Cast and channel identity were not counted.

## Results

| | MRLATINTV | Anike Ami TV |
|---|---|---|
| Uploads | 153 | 67 |
| Complete films proposed | **108** | **14** |
| Films joined from parts | 10 (21 uploads) | 3 (8 uploads) |
| Series / episodes | 0 / 0 | 0 / 0 |
| Confirmed duplicates in catalogue | 0 | 0 |
| Probable matches | 0 | 0 |
| Uncertain matches | 1 (resolved as different, kept separate) | 0 frame matches; 1 same-title film kept separate |
| Confirmed new complete films | **108** | **14** |
| Film-level Yoruba confirmed | **5** | **14** |
| Total runtime | ~7,540 min | ~1,800 min |

### Uncertain / related matches (kept separate)

1. **The Crown Prince (part 2) ↔ "Whispers of Betrayal" (Mercyjohnsonokojie TV)**: one close frame, two frames ≥20
   bits apart, runtime 0.7%. By rule "uncertain"; everything else says different (English Mercy Johnson drama vs
   Yoruba cultural epic). Not merged.
2. **Anike Ami "Onte" ↔ Okiki Tv+ "Onte ( Stamp )"** (catalogue, 174 min, "starring Anike Ami", uploaded 8 May 2026,
   a week after chapter 1). No frame within 10 bits at any position against any of the four chapters; runtime
   matches no chapter (chapters 86/85/78/127 min). Same title, same lead, same year, so possibly a different cut or
   another release of the same story — unresolved. Kept as two separate entries; nothing removed.
3. Within the channels: "My Past" (Jan 2024, 26 min) and Talongbemu episode 8 "My Past" (2021, 26 min) share one frame
   and an identical runtime — almost certainly a re-upload. Both are under 30 minutes, so neither lists. The Nov 2024
   "My Past" (53 min) is a different film (no frame match) and lists. Okiri Oko parts 1 and 2 share one frame (recap).

## MRLATINTV

**Structure.** The weekly "MRLATINTV / COMEDY SERIES" uploads (2024–26) are standalone stories, each 31–92 min with
its own title and cast — films, not episodes. Real multi-part films (part 1 is usually unmarked; part 2 says "2" or
"PART2"):

| Film | Parts | Minutes |
|---|---|---|
| Baba Gomina | 3 | 125 |
| Ado Agbara (2026) | 2 | 199 |
| Ajagunta Ni Wa | 2 | 187 |
| The Crown Prince | 2 | 182 |
| Bobagunwa | 2 | 168 |
| My Father | 2 | 140 |
| Surprise Birthday | 2 | 134 |
| Ida Oba | 2 | 129 |
| Baba Insurance | 2 | 89 |
| Eru Owo | 2 | 80 |

No film is left incomplete: every part 2 on the channel has its part 1 (the "unmarked part 1s", e.g. "BOBAGUNWA /",
"MY FATHER /", "IDA OBA/", are joined by explicit rules, not by name similarity).

**Talongbemu (2021–23).** A genuine anthology series ("TALONGBEMU the series", numbered episodes, standalone stories
with Mr Latin), but the channel holds only a broken run: episodes 1, 2, 7, 8, 9, 12, plus four unnumbered uploads
(Atenuje, Gbogbo Ejo, Black Market, an untitled 2023 one). Episodes 3–6, 10 and 11 are missing, and episode 7
(Eeru Eke) is a "concluding part" whose first part is not on the channel. Proposal: **no series**. The two
feature-length episodes (Omo Odo, 86 min; Asan Laye, 52 min) list as standalone films; Eeru Eke is skipped as
incomplete; the rest are under the 30-minute film minimum.

**Excluded (34 uploads, none listed):**
- 2 compilations: "Best of Mr Latin and Friends" (34 min), "Abobaku / Best of Mr Latin" (48 min) — clips, not films.
- 7 uploads of 22–29 min, dropped by the existing 30-minute single-film minimum: Stealing by Trick (29), Atunse (28),
  Atenuje (26), My Past ×2 (26, 26 — the same film), Wrong Calculation (23), Eeru Eke (22, incomplete).
- 11 short comedies of 12–19 min and 5 sketches of 7–11 min (under the film floor).
- 9 trailers and announcements.

**Language.** No upload declares an audio language; titles are English; descriptions are mostly empty. Only 5 films
state Yoruba themselves: Ajagunta Ni Wa, Eru Owo, Baba Gomina (titles) and Asan Laye, Omo Odo (descriptions). Those 5
are confirmed Yoruba. The other 103 are **unconfirmed** — very likely Yoruba-language comedies, but the evidence is
channel and cast identity, which this round does not count.

**The GbaradaTv+ "MR LATIN MOVIES" playlist** (151 videos, 149 visible, read 6 Dec 2026). It is not a repackaging of
MRLATINTV's own uploads: it collects older full-length Yoruba features in which Mr Latin acts, mostly made by other
producers (Odunlade Adekola, Okiki Tv+ releases and others). No title overlaps with any MRLATINTV film; runtime
coincidences with eight MRLATINTV uploads are at the rate expected by chance and the titles and casts differ.
Six playlist items have the same name and same runtime (to the second) as **Okiki Tv+ films already in the
catalogue** (Adele Oba, Oludari, Ana Oba, Lawonloju, Iseju Marun, Orisa Aje), and one runtime (2:20:09) appears under
five different titles — the channel re-uploads and retitles other producers' films. GbaradaTv+ stays an unapproved
aggregator: none of its uploads can be an alternative stream. Alternative uploads of MRLATINTV films: **none found** on
any approved channel. (One announcement says Mr Latin's feature "Ade Boy 2" premiered on YorubaHood, which is not an
approved channel.)

## Anike Ami TV

**Structure.** All 19 long uploads belong to 14 films; the other 48 uploads are trailers, teasers and clips.

- **Onte = one film in four chapters**: "Onte ( Stamp )" (1 May 2026, 86 min), "Chapter 2" (31 Jul, 85), "Chapter 3"
  (4 Sep, 78), "Final Chapter" (2 Oct, 127). The descriptions call them instalments of one mystery that the final
  chapter resolves. Proposed as one film with 4 parts (376 min), the addon's existing convention for chapters.
  Alternative if preferred: a 4-episode series. Either way it stays complete.
- **Okiri Oko** (75 + 79 min, "pt 2 … the concluding story") and **Emi Kan** (48 + 59 min, "Pt 2") are 2-part films.
- The other 11 are complete single uploads (72–144 min).

**Language.** All 14 confirmed Yoruba at film level ("Latest Yoruba Movie" in every title, plus Yoruba descriptions/tags).

**Production credits (flags requested).**

| Credit in the film's own description | Films |
|---|---|
| Producer/director credit: "Produced and Directed by Abiodun Jimoh", "Directed by Abiodun Jimoh", "Produced by @anike_ami", "@abeyjomo" | Onte, Ajoji Laba, Asorokele, Aworan Mi, Egbe Obinrin, Ika Leeyan, Dangerous Twins (7) |
| Cast list only (Anike Ami leads; house cast incl. Abiodun Jimoh, Rai Jomo) + trailers on the channel before release | The House Party, Okiri Oko, Abeke Ati Alake, Iya Aja, Emi Kan (5) |
| **No credit and no cast list** — only the channel's own trailers and "Anike Ami" in the title | **Ajumobi, Maso Maro (2)** |

Note: "Abiodun Jimoh" and "@abeyjomo" are probably the same person, but that was not independently established, so
it is not relied on. Ajumobi also shares its name with a different 89-minute film (Antar Laniyan, Fausat Balogun) on
GbaradaTv+ — different runtime and cast, not the same film.

## Proposed rules (summary; full text in `research/r45-proposed-rules.json`)

MRLATINTV:
- Skip: trailer, teaser, BTS, live streams, "best of" compilations, and "Eeru Eke" (incomplete concluding part).
- Parts: explicit rules for each part 2 ("X 2/", "X PART2:", "(2026)" → part 2 of Ado Agbara) and each unmarked part 1
  ("BOBAGUNWA /", "SURPRISE BIRTHDAY /", "MY FATHER /", "IDA OBA /"); spelling fix SUPRISE → SURPRISE; "Ajagunta Ni Wa 2
  (Full Movie)" as part 2; Baba Insurance/Eru Owo/Baba Gomina via their numbering.
- Talongbemu: names rewritten so Omo Odo and Asan Laye list as films; no series rule.
- Name clean-up: strip "/ MRLATINTV …", "COMEDY SERIES 20xx", "20xx COMEDY SERIES".
- Minimums: existing ones unchanged (20 min per upload, 30 min per single-part film; parts below 30 only when marked).
- Language: `languages: []` — see decision below.

Anike Ami TV:
- Skip: trailer, teaser, clip, interview, celebration, shorts.
- Parts: "Onte ( Stamp )" → part 1, "Onte Chapter N" → part N, "Onte Final Chapter" → part 4; "Emi Kan Pt 2",
  "Okiri Oko pt 2" → part 2.
- Language: `["yo"]` (each film also states it).

Nothing is hard-coded that the uploads do not show; each rule matches named uploads seen in the inventory.

## Decisions for you

1. **MRLATINTV language**: (a) `[]` — 5 films in "Yoruba films", 103 only in "New on Select Naija" and search; or
   (b) `["yo"]` as for the other Yoruba comedy channels — puts all 108 in the Yoruba row, on channel-level evidence.
   A quick watch of two or three films would settle (b) properly.
2. **Anike Ami flags**: list Ajumobi and Maso Maro (channel trailers + title credit), or hold them back.
3. **Onte**: one 4-part film (proposed) or a 4-episode series.
