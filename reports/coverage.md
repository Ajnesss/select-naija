# Playable coverage — 2026-12-16 00:35 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 17921 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 17921 | 100% |
| At least one playable stream | 15730 | 87.8% |
| Several playable streams, same provider | 1798 | 10.0% |
| …of which on several YouTube channels | 195 | 1.1% |
| Playable from 2+ independent providers | 15 | 0.1% |
| Stream listed, none playable at last check | 24 | 0.1% |
| Incomplete: some parts never uploaded (not counted as playable) | 314 | 1.8% |
| No in-app stream at all | 1853 | 10.3% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1695 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 15716 | 87.7% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 5876 |
| Playable | 5794 (98.6%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 385 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 15716 | 5778 |
| …YouTube only | 15701 | 5778 |
| Playable via an independent provider | 29 | 16 |
| …independent provider only (not on YouTube) | 14 | 16 |
| …FaithStream | 29 | 16 |
| Both YouTube and an independent provider | 15 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 15730 | 5794 | 385 |
| Newly playable | 4860 | 3617 | |
| …via YouTube | 4858 | 3612 | |
| …via an independent provider | 3 | 5 | |
| Playable at the start, not now | 1665 | | |

## Playable films by language

Primary language: one per film, so the rows add up to the playable total. Evidence, strongest first: the upload title names the language; the film's own description states it, or the uploader declared Yoruba/Hausa/Igbo audio (a declared English is ignored: channels leave it as a default); the channel publishes in one language only. Films from channels that publish in several languages with none of this evidence are "unconfirmed", not guessed. Available in: catalogue labels, including channel defaults, so a film can count in several rows; these are browsing labels, not confirmed spoken language.

| Language | Playable (primary language) | Playable (available in, overlapping) | Listed (available in) |
| --- | --- | --- | --- |
| en | 12172 | 12493 | 12507 |
| yo | 2334 | 2619 | 2629 |
| ha | 573 | 573 | 573 |
| bin | 240 | 263 | 263 |
| unknown | 0 | 103 | 103 |
| ig | 6 | 6 | 6 |
| pcm | 0 | 3 | 3 |
| several Nigerian languages | 3 | | |
| unconfirmed (multi-language channel, no evidence) | 402 | | |
| **Total** | **15730** | | |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.11%
- faithstream: 16.04%
