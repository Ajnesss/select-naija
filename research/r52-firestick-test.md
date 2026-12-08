# Mum's Fire Stick: private install and the FaithStream resume test

Prerequisite: provider-sprint deployed (needs approval). Nothing below changes production by itself.

## A. Put the private install on the Fire Stick without the key leaving the server
1. SSH to the Select Naija server (not the Select DE server).
2. Check the key exists (prints only yes/no): `sudo grep -q '^SELECT_NAIJA_PRIVATE_KEY=' /etc/select-naija.env && echo yes || echo no`.
   If "no": stop. Setting a key is a credentials change and needs a separate decision.
3. In Nuvio on the Fire Stick: Settings → Addons → copy (or note) the current Select Naija install URL. The script
   keeps its languages and rows. If it cannot be copied, run the script without it (default settings).
4. On the server: `sudo node /opt/select-naija/scripts/private-install-url.js "<current URL>"`. The private URL is
   printed once in your terminal; it is not written to disk or any log (the server now redacts private settings
   and relay links from its logs; Caddy keeps no access log).
5. On the Fire Stick: Nuvio → Addons → "Manage from phone" (shows a QR code). Scan it with a phone on the same Wi-Fi, paste
   the private URL into the page that opens, install. The URL goes phone → TV over the home network only.
6. Check Select Naija appears once; then remove the old public Select Naija entry (watch progress is kept: Nuvio
   stores it by film, not by addon address).
7. Do not paste the URL into chat, email, GitHub or screenshots. If it ever leaks, changing the server key revokes
   every private install and relay link at once (then repeat A).

## B. Stepping Into Maggie's Shoes (FaithStream) on the Fire Stick
1. Search "Stepping Into Maggie's Shoes" in Nuvio (or browse Select Naija). Open it.
2. Streams: expect "FaithStream" entries (best quality and a lighter one). Note what is listed.
3. Play the best-quality stream. Record: starts (yes/no), seconds to start, picture and sound OK.
4. Let it play about 5 minutes; skip forward once (e.g. +10 min). Record: seek works (yes/no).
5. Stop playback (Back). Note the position.
6. Wait more than 1 hour (the FaithStream link from step 3 has then expired).
7. Home → Continue Watching → Stepping Into Maggie's Shoes. Nuvio asks the addon again (default setting); pick the
   same stream. Record: offered to resume at the saved position (yes/no), starts (yes/no), seconds to start.
8. Optional (the relay case): Nuvio Settings → Playback → Auto-play → "Reuse Last Link" ON ("Last Link Cache Duration" 24 h). Repeat 3, 5, 6 and 7: Nuvio now
   reopens the saved address itself; it must still start (the relay fetches a fresh FaithStream link).
9. Report: one line per step with yes/no and anything odd. Physical playback is only confirmed by this test.
