# Playable coverage — 2026-11-29 15:15 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 14139 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 14139 | 100% |
| At least one playable stream | 12181 | 86.2% |
| Several playable streams, same provider | 1332 | 9.4% |
| …of which on several YouTube channels | 24 | 0.2% |
| Playable from 2+ independent providers | 14 | 0.1% |
| Stream listed, none playable at last check | 18 | 0.1% |
| Incomplete: some parts never uploaded (not counted as playable) | 329 | 2.3% |
| No in-app stream at all | 1611 | 11.4% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1461 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 12142 | 85.9% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 3960 |
| Playable | 3956 (99.9%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 273 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 12165 | 3939 |
| …YouTube only | 12151 | 3939 |
| Playable via an independent provider | 30 | 17 |
| …independent provider only (not on YouTube) | 16 | 17 |
| …FaithStream | 30 | 17 |
| Both YouTube and an independent provider | 14 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 12181 | 3956 | 273 |
| Newly playable | 209 | 326 | |
| …via YouTube | 209 | 326 | |
| …via an independent provider | 14 | 0 | |
| Playable at the start, not now | 563 | | |

## Films with a working stream, by language

| Language | Working | Listed |
| --- | --- | --- |
| en | 11074 | 11091 |
| ig | 1294 | 1296 |
| yo | 890 | 890 |
| ha | 373 | 373 |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.26%
- faithstream: 0.00%
