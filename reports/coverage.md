# Playable coverage — 2026-11-29 15:20 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 15334 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 15334 | 100% |
| At least one playable stream | 12837 | 83.7% |
| Several playable streams, same provider | 1351 | 8.8% |
| …of which on several YouTube channels | 25 | 0.2% |
| Playable from 2+ independent providers | 14 | 0.1% |
| Stream listed, none playable at last check | 549 | 3.6% |
| Incomplete: some parts never uploaded (not counted as playable) | 346 | 2.3% |
| No in-app stream at all | 1602 | 10.4% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1452 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 12798 | 83.5% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 5453 |
| Playable | 5413 (99.3%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 423 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 12821 | 5396 |
| …YouTube only | 12807 | 5396 |
| Playable via an independent provider | 30 | 17 |
| …independent provider only (not on YouTube) | 16 | 17 |
| …FaithStream | 30 | 17 |
| Both YouTube and an independent provider | 14 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 12837 | 5413 | 423 |
| Newly playable | 646 | 1707 | |
| …via YouTube | 646 | 1707 | |
| …via an independent provider | 0 | 0 | |
| Playable at the start, not now | 344 | | |

## Films with a working stream, by language

| Language | Working | Listed |
| --- | --- | --- |
| en | 11578 | 12117 |
| ig | 1495 | 1507 |
| yo | 968 | 970 |
| ha | 473 | 473 |
| bin | 243 | 243 |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.25%
- faithstream: 0.00%
