# Playable coverage — 2026-12-21 12:09 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 18216 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 18216 | 100% |
| At least one playable stream | 15866 | 87.1% |
| Several playable streams, same provider | 1789 | 9.8% |
| …of which on several YouTube channels | 193 | 1.1% |
| Playable from 2+ independent providers | 15 | 0.1% |
| Stream listed, none playable at last check | 357 | 2.0% |
| Incomplete: some parts never uploaded (not counted as playable) | 314 | 1.7% |
| No in-app stream at all | 1679 | 9.2% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1528 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 15862 | 87.1% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 6953 |
| Playable | 5926 (85.2%) |
| Playable from 2+ independent providers | 8 |
| Series with playable episodes | 388 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 15850 | 5906 |
| …YouTube only | 15835 | 5898 |
| Playable via an independent provider | 31 | 28 |
| …independent provider only (not on YouTube) | 16 | 20 |
| …FaithStream | 31 | 28 |
| Both YouTube and an independent provider | 15 | 8 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 15866 | 5926 | 388 |
| Newly playable | 5044 | 3747 | |
| …via YouTube | 5040 | 3735 | |
| …via an independent provider | 5 | 17 | |
| Playable at the start, not now | 1713 | | |

## Playable films by language

Primary language: one per film, so the rows add up to the playable total. Evidence, strongest first: the upload title names the language; the film's own description states it, or the uploader declared Yoruba/Hausa/Igbo audio (a declared English is ignored: channels leave it as a default); the channel publishes in one language only. Films from channels that publish in several languages with none of this evidence are "unconfirmed", not guessed. Available in: catalogue labels, including channel defaults, so a film can count in several rows; these are browsing labels, not confirmed spoken language.

| Language | Playable (primary language) | Playable (available in, overlapping) | Listed (available in) |
| --- | --- | --- | --- |
| en | 12269 | 12590 | 12925 |
| yo | 2371 | 2656 | 2686 |
| ha | 572 | 572 | 574 |
| bin | 243 | 266 | 266 |
| unknown | 0 | 103 | 103 |
| ig | 6 | 6 | 12 |
| pcm | 0 | 3 | 3 |
| several Nigerian languages | 3 | | |
| unconfirmed (multi-language channel, no evidence) | 402 | | |
| **Total** | **15866** | | |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.26%
- faithstream: 47.00%
- tubi: 100.00%
- plex: 100.00%
