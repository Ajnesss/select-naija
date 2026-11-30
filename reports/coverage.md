# Playable coverage — 2026-11-30 14:05 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 17808 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 17808 | 100% |
| At least one playable stream | 15806 | 88.8% |
| Several playable streams, same provider | 1400 | 7.9% |
| …of which on several YouTube channels | 36 | 0.2% |
| Playable from 2+ independent providers | 15 | 0.1% |
| Stream listed, none playable at last check | 24 | 0.1% |
| Incomplete: some parts never uploaded (not counted as playable) | 375 | 2.1% |
| No in-app stream at all | 1603 | 9.0% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1453 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 13323 | 74.8% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 5804 |
| Playable | 5799 (99.9%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 458 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 15791 | 5782 |
| …YouTube only | 15776 | 5782 |
| Playable via an independent provider | 30 | 17 |
| …independent provider only (not on YouTube) | 15 | 17 |
| …FaithStream | 30 | 17 |
| Both YouTube and an independent provider | 15 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 15806 | 5799 | 458 |
| Newly playable | 3628 | 2093 | |
| …via YouTube | 3628 | 2093 | |
| …via an independent provider | 1 | 0 | |
| Playable at the start, not now | 357 | | |

## Films with a working stream, by language

| Language | Working | Listed |
| --- | --- | --- |
| en | 12107 | 12128 |
| yo | 2990 | 2992 |
| ig | 1537 | 1540 |
| ha | 890 | 890 |
| bin | 252 | 252 |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.25%
- faithstream: 0.00%
