# Playable coverage — 2026-11-30 17:55 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 17327 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 17327 | 100% |
| At least one playable stream | 15351 | 88.6% |
| Several playable streams, same provider | 1404 | 8.1% |
| …of which on several YouTube channels | 147 | 0.8% |
| Playable from 2+ independent providers | 15 | 0.1% |
| Stream listed, none playable at last check | 24 | 0.1% |
| Incomplete: some parts never uploaded (not counted as playable) | 348 | 2.0% |
| No in-app stream at all | 1604 | 9.3% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1455 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 15349 | 88.6% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 5782 |
| Playable | 5777 (99.9%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 445 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 15336 | 5760 |
| …YouTube only | 15321 | 5760 |
| Playable via an independent provider | 30 | 17 |
| …independent provider only (not on YouTube) | 15 | 17 |
| …FaithStream | 30 | 17 |
| Both YouTube and an independent provider | 15 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 15351 | 5777 | 445 |
| Newly playable | 3606 | 2130 | |
| …via YouTube | 3606 | 2130 | |
| …via an independent provider | 1 | 0 | |
| Playable at the start, not now | 790 | | |

## Playable films by language

Primary language: one per film, so the rows add up to the playable total. Evidence, strongest first: the upload title names the language; the film's own description states it, or the uploader declared Yoruba/Hausa/Igbo audio (a declared English is ignored: channels leave it as a default); the channel publishes in one language only. Films from channels that publish in several languages with none of this evidence are "unconfirmed", not guessed. Available in: catalogue labels, including channel defaults, so a film can count in several rows; these are browsing labels, not confirmed spoken language.

| Language | Playable (primary language) | Playable (available in, overlapping) | Listed (available in) |
| --- | --- | --- | --- |
| en | 9787 | 11560 | 11582 |
| yo | 2691 | 2961 | 2963 |
| ig | 31 | 1473 | 1475 |
| ha | 855 | 882 | 882 |
| bin | 242 | 263 | 263 |
| several Nigerian languages | 4 | | |
| unconfirmed (multi-language channel, no evidence) | 1741 | | |
| **Total** | **15351** | | |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.23%
- faithstream: 0.00%
