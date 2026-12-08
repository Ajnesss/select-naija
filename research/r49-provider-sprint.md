# Round 49 — provider sprint (branch provider-sprint, not deployed)

## Select DE patterns adopted (architecture only; none of its sources)
- Signed relay links (`/r/<sig>/<job>/index.m3u8`): Nuvio keeps a link that never goes stale; each play asks the
  provider for a fresh URL (cached link reused while it has >20 min left). Private installs only, HMAC-signed with the
  private key, 14-day validity, no-store 302. 410 expired / 403 tampered / 502 provider gave nothing.
- Per-provider switch (`relay: true` in config/providers.js); only FaithStream uses it (1-hour playback URLs).
- /status shows `configured`, `privateOnly`, `relay` per provider, never the secrets.
- Already in place before this sprint: concurrent allSettled + timeouts, pause after repeated failures, playlist →
  variant → segment validation with DRM detection, duration-based identity for matched catalogue titles.
- Not yet adopted: background play-check reordering and health hiding (low value with one live provider).

## FaithStream expansion
- "SIMS 1" + "SIMS 2" → one film, Stepping Into Maggie's Shoes (2 parts, Deep Thots Films, Lagos).
- Winny the Boss (Deep Thots Films, 55 min).
- Films in parts now count all parts' running time for the 40-minute fragment rule.
- Takes effect at the next nightly discovery run (needs the server's credentials); the playable check still applies.

## New providers
None passed. Blockers are recorded in SOURCES.md round 48: Kava (paid), NolliStream / Okiki app / Circuits (DRM),
TvNolly (defunct), Edimulo (not launched), Dailymotion channels (in-app play needs the channel owner's API keys).
