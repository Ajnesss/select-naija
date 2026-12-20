# R70 production verification (20 Dec 2026)

## Deployment
- main `5d35c16` was pulled by the server at 09:15 UTC.
- The server's own test run passed and the service restarted at 09:23:51 UTC.
- /health: commit 5d35c16, 18,643 titles (18,502 before), redirects rejected 0.
- Deploy log: no failed deploys (06:52 and earlier entries normal).
- Service: active, Plex linked on the machine.
- Full suite on the deployed commit, run with the server's own command (`node --test test/*.test.js`) on a clean checkout: 351/351.

## Catalogue in production
- Jemeji (260 episodes), Hush (260) and Halita (147) are listed with their episodes.
- Notorious, Across the Rising Sun and Funke! are listed.
- Darasi (52 episodes, R67) and Obidike are unchanged.

## Live stream checks (UK, the provider's own method: public Tubi pages signed out, Plex with a linked token)
- 33 of 33 Tubi checks pass:
  - existing films: Gwoza, The Man I Married, Rattlesnake, Ada Omo Daddy, Merry Men, Lisabi;
  - new films: Ogboju Omo (yo), Aunty Maureen (ig), The Sibling Rivalry (yo), Bird in a Cage, Governor's Plea, Flawed, Hurricane in the Rose Garden, The Stand Up, Love Song;
  - episodes: Halita S1E1/E50/E117/S2E1/E30, The Olive S1E1/E7, Dark Moment S1E1/S2E6, Jemeji S1E1/E2/E3/E130/E260, Hush S1E2/E200, My Siblings and I S1E2/E99.
  - Each one: its own record or its own episode (title S0x:E0y matches), full listed length, both playlists 200, a mid piece 200/206, no encryption key, 720p (one 480p).
- Plex passes for Funke! (87 min, 1080p, imdb tt9038270), Obidike and Across the Rising Sun: drm:false, full length, no key.
- Halita S1 on Tubi itself lacks episodes 43, 47 and 88 (117 of 120 listed).

## Isolation and existing content (production)
- Public installs get no Plex, Tubi or FaithStream streams for Gwoza, Jemeji E1, Funke! or Obidike.
- YouTube streams answer as before (Darasi S1E1).
- A forged /r/ link and a forged /p/ link are refused (403).
- A moved id (id-moves) still resolves.
- FaithStream titles are intact.
- /providers.json: no errors. Private providers show 0 requests since the restart, as nobody had played anything yet.

## Issue found and fixed (branch r70-fix, not deployed)
- Problem: with "other free sources" off (the default, and the household install), Select Naija's own rows and search hid every title whose only in-app stream is Tubi or Plex. This dates from R69. Those titles played, but could only be reached through Xperience by IMDb id.
- Fix: titles checked as playable on Tubi (data/tubi-extra.json "playable": R69's 190 checked films plus all R70 titles and series) and the Plex films are listed on private installs, as FaithStream titles already are.
- Scope: public installs are unchanged (gate: 0 changed, 0 added, 0 removed). 379 titles listed on private installs.
- Tests: 352/352.

## Awaiting your return
- One playback check on a Fire Stick: a Jemeji or Halita episode and a new Tubi film, played from the household install.
