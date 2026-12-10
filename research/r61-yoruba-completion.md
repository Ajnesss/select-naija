# Round 61 (10 Dec 2026): Yoruba coverage from already-approved sources (local branch yoruba-r61)

Baseline: production a435c9d. No new channels and no provider research. Inputs:
- the stored upload lists of the approved channels (data/youtube-videos.json);
- frame hashes already on file (research/identity, 42,640 videos);
- the normal importer (`discover-youtube.js --reparse`);
- availability re-checked today by oEmbed (all 21 new films public, embeddable, owner channel as stated).

## Films: 21 new complete Yoruba films
Why they were missing:
- Okiki Tv+ gives different films the same short title ("Spiritual (Emi)", "Oko Mi", "Ajosepo"). The build keeps one upload per title. A same-title upload of a different length was silently dropped.

What was checked, across 133 dropped long uploads from Yoruba-heavy approved channels:
- **92 are frame copies of films already listed**: 2 of 3 automatic frames match a catalogue upload. These are re-titled re-uploads and are correctly left out.
- **20 Okiki Tv+ uploads match no catalogue upload by frames**, and their credited cast shares at most one name with the same-name entry. Each now has its own entry, through the existing `data/different-uploads.json` "alone" mechanism.
- **Held back:**
  - "Oversabi Aunty" and "Jagun Jagun" uploads (famous titles, identity unproven);
  - "Gen Z Wife" (52 min; could be a part);
  - Anike Ami TV's Ajumobi and Maso Maro (held since 0.24.0 for ownership);
  - ISIPO (LibraTv), five Okiki uploads whose credits don't separate them, and one with no frames.
- **Okiki Premium TV "EKURO (SHOWING NOW)"** (117 min) is the film itself. The words "showing now" matched the promo skip list; a channel spelling rule fixes it.

| Entry | Video | Runtime |
| --- | --- | --- |
| snaija-yt-ekuro-2024 (Ekuro, Okiki Premium TV) | A73-7UmMT38 | 117 |
| snaija-yt-iyawo-ile-2026-dl1sqx | DL1sQXQ7fD4 | 156 |
| snaija-yt-eje-mi-2026-m9xvvh | m9xvVHRAzVc | 151 |
| snaija-yt-spiritual-emi-2026-zpicy5 | _ZPicy5hwj8 | 135 |
| snaija-yt-spiritual-emi-2026-v8p0ei | V8P0EiDr2EE | 118 |
| snaija-yt-oko-ore-mi-2025-tomun5 | Tomun5oyWso | 115 |
| snaija-yt-ajosepo-2025-7btyq2 | 7bTYQ2g10Cs | 106 |
| snaija-yt-ajosepo-2025-vecg23 | VeCg23UVHnc | 105 |
| snaija-yt-jealousy-ifura-2026-0j9mij | 0-J9MIJpcMs | 101 |
| snaija-yt-iyawo-mi-2025-4nrrfa | 4nr-rfAf0A8 | 94 |
| snaija-yt-the-other-side-2026-299tdj | 299tdJ2u6DE | 93 |
| snaija-yt-iyawo-meji-2026-ethpxd | etHPXD9TR5c | 93 |
| snaija-yt-ife-bi-iku-2026-ze2hch | Z_e2hchvNzQ | 91 |
| snaija-yt-iyawo-wahala-2026-xtjpsl | xTjPsLhosUw | 88 |
| snaija-yt-ekun-iyawo-2026-exvbk0 | e_XvBK00hko | 81 |
| snaija-yt-oko-mi-2026-glyyhc | glYyHCThu0I | 80 |
| snaija-yt-alumutu-2026-ydd2ui | ydD2UIl3TcE | 74 |
| snaija-yt-oju-ori-2026-cdvcek | CDvcEk18Tck | 72 |
| snaija-yt-rahmon-jago-2025-ywwfi0 | Y_wwFI0t6a0 | 72 |
| snaija-yt-iku-de-2026-5nfess | 5nFe_sSKngI | 69 |
| snaija-yt-oko-mi-2026-bdmbir | BDmbirJt14k | 60 |

Side effect, a correction: 9 existing same-name entries no longer take their upload date, year or cast from the dropped uploads.
- Alumutu and Iyawo Wahala now show 2025, the year of their own upload.
- Oko Mi shows its own credits only.
- IDs are unchanged.

## Series: 164 more episodes
- **Saamu Alajo (OAFP TV, Odunlade Adekola)**: 106 → **221 episodes**, now one series.
  - The year in each title ("Latest 2024 Yoruba Comedy Series EP 166") split it into 9 year-named series and lost about 115 episodes.
  - It is now numbered by the uploader's EP number. All 105 earlier saved episode keys open the same video, and the 8 earlier IDs redirect.
  - Exception: the old 2021 entry's "episode 1" was "The Making Of" (58 min). It is not an episode, and now goes to the real episode 1.
  - EPs 199–271 not listed are private (members-only) uploads.
  - EP 267 was used for two uploads; the longer one plays.
- **Sisi (Femi Adebayo TV)**: 37 → **80 episodes**, all four seasons complete (18/23/28/11).
  - Its 6–12-minute episodes fell under the 12-minute episode floor. There is a new channel rule, `minEpisodeMinutes: 5`.
  - "Premiere/Finale Episode N" titles are now read as episodes; the two one-episode premiere entries redirect.
  - Earlier episode keys are unchanged.
  - Caveat: someone who saved the old "Sisi 3/4 Premiere" entries lands on Sisi S1E1, not S3E1/S4E1.
- **Ile Alayo (Femi Adebayo TV)**: 16 → **20 episodes** (S1 E8, E10, E11, E20), by the same floor change.
- **Jenifa's Diary (FAAN TV)**: S19 E6–7 "The Election Campaign" added. "Campaign" is a promo skip word; the episodes are now 358 in total.
- **Not fixed:** "Jenifa's" (snaija-yt-jenifa-s-2017) holds the 2008 Jenifa film as "S1E1" plus Diary S2E11. Splitting it would leave its ID with no single target, so it was left as it is.

## Checks
- Language: no Yoruba-titled entry lacks `yo`.
- Release gate against a435c9d:
  - All 43,951 stream requests in both builds return identical streams.
  - 528 new requests (21 films, 164 new episodes and the earlier episodes now under the kept Saamu Alajo ID), under both settings.
  - 162 requests belong to the 10 redirected IDs and resolve through their redirects (tests).
  - Titles go from 18,275 to 18,286. Redirects go from 1,345 to 1,355, with 0 rejected.
  - Manifests are identical.
- Title guard re-run: one new comparison, "unverifiable", and no new notes.

## Saved-item compatibility for renumbered episodes (added before deployment)
There are three old IDs whose saved episode key would otherwise have opened a different video through the plain ID redirect.

They are now handled by `data/episode-moves.json`, applied ahead of `id-moves.json` for those IDs only. A saved key opens exactly the episode it was saved for; any other key under the old ID gets no stream, never a different episode.
- `snaija-yt-sisi-3-premiere-2021:1:1` → Sisi S3E1 (qxMfbN_YnG0, the same upload as before). Its page lists that one episode.
- `snaija-yt-sisi-4-premiere-2023:1:1` → Sisi S4E1 (M866Jk24L8o, the same upload).
- `snaija-yt-saamu-alajo-2021`: E195 and E196 open the same uploads as before.
  - Its old E1 was "The Making of Saamu Alajo" (OdSoV1HboS4). That is behind-the-scenes footage, now skipped, so the old key returns no stream rather than the real episode 1.

Check of every redirected episode key from production (162):
- 160 open the same video as before.
- 2 (the making-of key, under both settings) return no stream.
- 0 open a different video.
