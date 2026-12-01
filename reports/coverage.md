# Playable coverage — 2026-12-01 17:46 UTC

Definitions:
- **Playable**: YouTube, the official API reports the video available (every 4 h; YouTube streams themselves are not fetched). Live providers (FaithStream), the full stream check passed in the latest nightly run (playlist, variant and video segments recognised).
- **Several streams, same provider**: two or more different playable videos from one provider. Quality variants of one video do not count.
- **Several YouTube channels**: playable uploads from 2+ different channels. Still one provider: if YouTube fails, all fail.
- **Independent providers**: playable streams from 2+ different providers (e.g. YouTube and FaithStream).
- **Nuvio device-tested**: the user confirmed playback on a real device (data/device-playback.json). Automated checks are not device tests.

Every film figure uses the same population: all 18244 films in the catalogue.

| Films | Count | Share of catalogue |
| --- | --- | --- |
| In the catalogue | 18244 | 100% |
| At least one playable stream | 15939 | 87.4% |
| Several playable streams, same provider | 1431 | 7.8% |
| …of which on several YouTube channels | 191 | 1.0% |
| Playable from 2+ independent providers | 15 | 0.1% |
| Stream listed, none playable at last check | 167 | 0.9% |
| Incomplete: some parts never uploaded (not counted as playable) | 323 | 1.8% |
| No in-app stream at all | 1815 | 9.9% |
| …of which only an outside-app link (Tubi, Prime, Netflix…) | 1660 | |
| Stable (playable in ≥ 90% of checks over 14 days) | 15761 | 86.4% |
| Nuvio device-tested (title + provider pairs) | 1 | |

| Episodes | Count |
| --- | --- |
| With a stream source | 6428 |
| Playable | 6423 (99.9%) |
| Playable from 2+ independent providers | 0 |
| Series with playable episodes | 466 |

## Playable coverage by source

YouTube channels count as one provider. Independent providers are streaming services other than YouTube (now: FaithStream).

| | Films | Episodes |
| --- | --- | --- |
| Playable via YouTube | 15924 | 6406 |
| …YouTube only | 15909 | 6406 |
| Playable via an independent provider | 30 | 17 |
| …independent provider only (not on YouTube) | 15 | 17 |
| …FaithStream | 30 | 17 |
| Both YouTube and an independent provider | 15 | 0 |

## This phase (since b81b24b)

| | Films | Episodes | Series with playable episodes |
| --- | --- | --- | --- |
| At the start | 12535 | 3715 | 229 |
| Now | 15939 | 6423 | 466 |
| Newly playable | 4721 | 3101 | |
| …via YouTube | 4721 | 3101 | |
| …via an independent provider | 1 | 0 | |
| Playable at the start, not now | 1317 | | |

## Playable films by language

Primary language: one per film, so the rows add up to the playable total. Evidence, strongest first: the upload title names the language; the film's own description states it, or the uploader declared Yoruba/Hausa/Igbo audio (a declared English is ignored: channels leave it as a default); the channel publishes in one language only. Films from channels that publish in several languages with none of this evidence are "unconfirmed", not guessed. Available in: catalogue labels, including channel defaults, so a film can count in several rows; these are browsing labels, not confirmed spoken language.

| Language | Playable (primary language) | Playable (available in, overlapping) | Listed (available in) |
| --- | --- | --- | --- |
| en | 10390 | 12141 | 12290 |
| yo | 2700 | 2985 | 3003 |
| ig | 31 | 1428 | 1430 |
| ha | 854 | 881 | 881 |
| bin | 239 | 261 | 261 |
| pcm | 0 | 3 | 3 |
| several Nigerian languages | 3 | | |
| unconfirmed (multi-language channel, no evidence) | 1722 | | |
| **Total** | **15939** | | |

## Provider failure rate (share of failed checks: YouTube over its recent checks, live providers over 7 days)

- YouTube: 0.37%
- faithstream: 0.00%
