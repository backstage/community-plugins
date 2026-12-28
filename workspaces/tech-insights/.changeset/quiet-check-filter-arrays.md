---
'@backstage-community/plugin-tech-insights-backend-module-jsonfc': patch
---

Fixed a startup error when a check `filter` in `app-config.yaml` is a list of filters. The `filter` option is now part of the config schema.
