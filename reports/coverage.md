# Playable coverage — 2026-11-29 13:14 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 13963 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 13963 | 100% |
| At least one playable stream | 12335 | 88.3% |
| Several playable streams, same provider | 1321 | 9.5% |
| …of which on several YouTube channels | 26 | 0.2% |
| Playable from 2+ independent providers | 0 | 0.0% |
| Stream listed, none playable at last check | 18 | 0.1% |
| No in-app stream at all | 1610 | 11.5% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1460 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 12332 | 88.3% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 3643 |
| Playable | 3642 (100.0%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 210 |

## Films with a working stream, by language

| Language | Working | Listed |
| --- | --- | --- |
| en | 11205 | 11222 |
| ig | 1330 | 1332 |
| yo | 712 | 712 |
| ha | 377 | 377 |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.16%
- faithstream: 0.00%
