# Playable coverage — 2026-11-29 14:36 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 14783 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 14783 | 100% |
| At least one playable stream | 13152 | 89.0% |
| Several playable streams, same provider | 1371 | 9.3% |
| …of which on several YouTube channels | 27 | 0.2% |
| Playable from 2+ independent providers | 14 | 0.1% |
| Stream listed, none playable at last check | 20 | 0.1% |
| No in-app stream at all | 1611 | 10.9% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1461 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 13152 | 89.0% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 4691 |
| Playable | 4688 (99.9%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 324 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 13136 | 4671 |
| …YouTube only | 13122 | 4671 |
| Playable via an independent provider | 30 | 17 |
| …independent provider only (not on YouTube) | 16 | 17 |
| …FaithStream | 30 | 17 |
| Both YouTube and an independent provider | 14 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 13152 | 4688 | 324 |
| Newly playable | 768 | 987 | |
| …via YouTube | 768 | 987 | |
| …via an independent provider | 0 | 0 | |
| Playable at the start, not now | 151 | | |

## Films with a working stream, by language

| Language | Working | Listed |
| --- | --- | --- |
| en | 11850 | 11868 |
| ig | 1530 | 1533 |
| yo | 1012 | 1013 |
| ha | 494 | 494 |
| bin | 244 | 244 |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.23%
- faithstream: 0.00%
