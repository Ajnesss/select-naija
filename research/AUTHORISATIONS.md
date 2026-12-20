# Authorisations

What lets Select Naija play each authorised source inside Nuvio, and what is still technically needed. Each provider
runs only when its permission variable is set on the server, and the value should point at an entry here.

## Recorded 20 Dec 2026, from the owner

Fortune (project owner) stated on 20 Dec 2026 that permission has been obtained from **Plex**, **Tubi**, **Fawesome**
and the **Dailymotion channels Extra Nolly TV (realnollywoodmovies), YORUBAWOOD / iBAKATV (yorubaplay) and NollyExtra**,
and that no further permission requests are to be sent.

The written records (who granted it, date, contact, exact wording) are not in this repository. To complete the
record, add for each: the grantor and contact, the date, a link to or copy of the message, and its scope. In
particular, check whether the scope covers these points:
- playback in Nuvio's own player, outside the service's app and player;
- the service's adverts not being shown (Plex and Tubi insert their adverts in their own players; Dailymotion monetises in its player);
- for Dailymotion, extraction through the public player record with the stream passed through Select Naija's server (Dailymotion's terms 6.1 ix allow extraction with the uploader's written authorisation), as opposed to the owner issuing a Partner API key.

| Source | Permission variable | Reference to use | Still technically needed |
| --- | --- | --- | --- |
| Plex free (AVOD) | `PLEX_AUTHORISED` | `owner-statement-2026-12-20` until the written record is added | `PLEX_TOKEN` on the server: link once with `scripts/plex-link.js` (the account approves "Select Naija" on plex.tv). A link was approved in the built-in browser on 20 Dec 2026 for the live check; its token stayed in that page and is not stored anywhere. |
| Tubi UK | `TUBI_AUTHORISED` | as above | A UK route to Tubi's title records: `UK_EDGE_URL` + `UK_EDGE_TOKEN` (the existing London check point, `uk-edge/`) on the server, or `TUBI_DIRECT=1` on a UK machine. |
| Dailymotion channels | `DM_AUTHORISED` = `realnollywoodmovies,yorubaplay` (add `NollyExtra` once imported) | as above | **Each owner's Partner API key** (`DM_<CHANNEL>_CLIENT_ID/_SECRET`, "Generate Stream URLs" permission). The pass-through route failed the live test on 20 Dec 2026: Dailymotion's stream director answers 403 to player addresses fetched by a server, even from the connection where a browser plays them (cookies, headers and IPv4/IPv6 ruled out). Imitating a browser would get round Dailymotion's delivery protection, so the provider is off and the owner-key resolver (already built) is the route. NollyExtra's films are not yet in the catalogue (no import has run for that channel). |
| Fawesome | (none yet) | — | No provider built. From the UK on 20 Dec 2026, Fawesome's site API (`fawesome.tv/home/new/v476/api`) returned no Home categories and search found no Nigerian titles. The access method in the authorisation (partner feed, API key, or use of the site API) is needed before building. |
