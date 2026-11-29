# Playable coverage — 2026-11-29 14:21 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 15074 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 15074 | 100% |
| At least one playable stream | 13443 | 89.2% |
| Several playable streams, same provider | 1374 | 9.1% |
| …of which on several YouTube channels | 28 | 0.2% |
| Playable from 2+ independent providers | 13 | 0.1% |
| Stream listed, none playable at last check | 20 | 0.1% |
| No in-app stream at all | 1611 | 10.7% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1461 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 12719 | 84.4% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 4792 |
| Playable | 4789 (99.9%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 337 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 13427 | 4772 |
| …YouTube only | 13414 | 4772 |
| Playable via an independent provider | 29 | 17 |
| …independent provider only (not on YouTube) | 16 | 17 |
| …FaithStream | 29 | 17 |
| Both YouTube and an independent provider | 13 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 13443 | 4789 | 337 |
| Newly playable | 1059 | 1088 | |
| …via YouTube | 1059 | 1088 | |
| …via an independent provider | 0 | 0 | |
| Playable at the start, not now | 151 | | |

## Films with a working stream, by language

| Language | Working | Listed |
| --- | --- | --- |
| en | 11905 | 11923 |
| ig | 1583 | 1586 |
| yo | 1168 | 1169 |
| ha | 572 | 572 |
| bin | 247 | 247 |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.23%
- faithstream: 0.00%
