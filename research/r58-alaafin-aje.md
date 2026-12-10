# Round 58 (10 Dec 2026): Alaafin Aje joined into one film in two parts; Omo Iroko identity check

## Alaafin Aje (Eniola Ajao Films TV, approved channel)
The problem, from round 57: one film was showing as two entries.
- `snaija-yt-alaafin-aje-2026` "Alaafin Aje" held **part 2 only** (ArVjDFSaT3w) and showed as incomplete, missing part 1.
- `snaija-yt-alaafin-aje-2026-2026` "Alaafin Aje (2026)" held part 1 (w0tyjAigwp8).

Sources, checked against the stored API records:
| Part | Video | Upload title | Uploaded | Runtime (API seconds → record) | Health |
| --- | --- | --- | --- | --- | --- |
| 1 | w0tyjAigwp8 | ALAAFIN AJE (2026) \| Eniola Ajao, Odunlade Adekola, Tina Mba, Dele Odule \| Official Movie | 2026-02-13 | 5,935 s → 99 min | ok, HD, 7/7 checks, 10 Dec |
| 2 | ArVjDFSaT3w | ALAAFIN AJE (PART 2) \| same cast \| Official Yoruba Movie | 2026-02-27 | 5,178 s → 86 min | ok, HD, 7/7 checks, 10 Dec |

Evidence that these are parts 1 and 2 of one film:
- Same channel, same credited cast.
- Part 2 has its own trailer, "ALAAFIN AJE PART 2 … OFFICIAL TRAILER", and a promo, "Alaafin Aje 2 Now Showing".

The fix uses the established mechanism, a channel spelling rule (`data/channels.json` "replace" on Eniola Ajao Films TV). `^ALAAFIN AJE \(2026\)` now reads as `ALAAFIN AJE (PART 1)`, so the normal build groups the two uploads as parts 1 and 2. The rule matches only that one upload title.

The rebuild was `node scripts/discover-youtube.js --reparse`, from the stored upload lists with no API calls. Before the change, a reparse reproduced the current catalogue exactly (17,414 YouTube entries, 0 differences).

Result:
- **`snaija-yt-alaafin-aje-2026-2026`** is kept by ID continuity: it already held part 1, the main upload.
  - Name "Alaafin Aje", 2026, Yoruba, 185 min, cast Eniola Ajao, Odunlade Adekola and Tina Mba.
  - Parts: 1 = w0tyjAigwp8 (99 min), then 2 = ArVjDFSaT3w (86 min). Nothing is missing.
  - Streams: "▶ Alaafin Aje · Part 1 of 2" (ytId w0tyjAigwp8), then "▶ Alaafin Aje · Part 2 of 2" (ytId ArVjDFSaT3w).
- **`snaija-yt-alaafin-aje-2026`** (old part-2 ID) redirects to the kept entry.
  - It is in `data/id-moves.json`, and `data/id-registry.json` marks it `moved`.
  - A saved item or Nuvio reference to it opens the joined film under the ID it asked for, with both parts in order.
- The registry now lists both uploads under the kept ID.

Release gate against production 30fa35c:
- Titles go from 18,231 to 18,230: one entry absorbed, not a film lost.
- Redirects go from 1,344 to 1,345, with 0 rejected.
- Links are unchanged at 38,555, and in-app streams total 36,757 before and after.
- Only the two Alaafin Aje IDs changed stream sets. No other entry, stream, row or manifest changed.

Caveat: Nuvio keeps resume progress per ID. Anyone who saved the old part-2 ID partway through now gets Part 1 listed first, so they should pick "Part 2 of 2".

## Omo Iroko: Okiki Tv+ entry vs Bobby Films' serial (not changed)
Checked by comparing YouTube's automatic frames (25/50/75%) and thumbnails, as in the existing identity scripts:
- Okiki Tv+ `snaija-yt-omo-iroko-2026` (24cIidIsIyQ, 114 min, 6 Nov 2026; credits Ibrahim Yekini, Anike Ami, Juliet Jatto).
- Bobby Films Productions "OMO IROKO" parts 1–4 (uDDt9qgbaBs, oIQSoXppPys, 8T4wdYfwRpE, u88POd5DEr4).

Findings:
- None of the 3 Okiki frames matches any of the 12 Bobby frames: different scenes, people and settings.
- Bobby's frames carry the Bobby Films watermark and burned-in English subtitles. Okiki's carry neither.
- The posters differ: Okiki's is a crowded traditional epic; Bobby's shows the three leads, numbered by part.

Conclusion: there is no evidence they are the same production, and the frames point to two different productions that share a title and one actor. The Okiki entry stays as it is.
