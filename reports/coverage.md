# Playable coverage — 2026-11-30 16:02 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 17721 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 17721 | 100% |
| At least one playable stream | 15744 | 88.8% |
| Several playable streams, same provider | 1396 | 7.9% |
| …of which on several YouTube channels | 33 | 0.2% |
| Playable from 2+ independent providers | 15 | 0.1% |
| Stream listed, none playable at last check | 24 | 0.1% |
| Incomplete: some parts never uploaded (not counted as playable) | 349 | 2.0% |
| No in-app stream at all | 1604 | 9.1% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1455 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 13309 | 75.1% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 5786 |
| Playable | 5775 (99.8%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 447 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 15729 | 5758 |
| …YouTube only | 15714 | 5758 |
| Playable via an independent provider | 30 | 17 |
| …independent provider only (not on YouTube) | 15 | 17 |
| …FaithStream | 30 | 17 |
| Both YouTube and an independent provider | 15 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 15744 | 5775 | 447 |
| Newly playable | 3580 | 2129 | |
| …via YouTube | 3580 | 2129 | |
| …via an independent provider | 1 | 0 | |
| Playable at the start, not now | 371 | | |

## Playable films by language

Primary language: one per film, so the rows add up to the playable total; a channel's default label counts only for single-language channels, otherwise the upload title must name the language. Available in: a film labelled with two languages (e.g. Yoruba and English) counts in both rows, so those rows overlap.

| Language | Playable (primary language) | Playable (available in, overlapping) | Listed (available in) |
| --- | --- | --- | --- |
| en | 11954 | 11957 | 11979 |
| yo | 2682 | 2950 | 2952 |
| ig | 28 | 1470 | 1472 |
| ha | 850 | 882 | 882 |
| bin | 226 | 263 | 263 |
| several Nigerian languages | 4 | | |
| **Total** | **15744** | | |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.25%
- faithstream: 0.00%
