---
'@backstage-community/plugin-tech-radar': minor
'@backstage-community/plugin-tech-radar-backend': minor
'@backstage-community/plugin-tech-radar-common': minor
---

Add multi-radar support with a database-backed store: list radars on a new index page, browse each radar at `/tech-radar/:radarId`, and create, edit, and delete database-managed radars through the backend REST API (`techRadar.manage` permission required).

Radar sources now accept three dialects — the upstream loader-response JSON, the Zalando-derived community format (with tolerant `moved` handling), and the Spotify internal radar manifest — and UI-supplied URL sources are read only when their host is allowlisted in `backend.reading.allow`.

The legacy single-radar `techRadar.url` config and the backend `GET /data` endpoint continue to work; `techRadar.url` becomes an implicit config-defined radar with id `default`.
