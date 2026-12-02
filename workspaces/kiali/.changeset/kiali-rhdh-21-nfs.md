---
'@backstage-community/plugin-kiali': minor
'@backstage-community/plugin-kiali-backend': minor
'@backstage-community/plugin-kiali-common': minor
'@backstage-community/plugin-kiali-react': minor
---

Added new frontend system support (`./alpha`) for RHDH 2.1 and later, and bumped Backstage to 1.54.9. PatternFly and topology styles now load correctly in dynamic plugins (badges, health colors, traffic graph). The traffic graph uses viewport-based height so it fills the page when embedded in Red Hat Developer Hub.

The catalog tab and the traffic graph card are now registered as new frontend system extensions, so they appear in RHDH 2.1+ and other new-frontend apps without legacy mount-point configuration. Navigation tabs and the initial redirect now derive their URLs from the registered routes, so the Kiali page keeps working when it is mounted at a custom path instead of `/kiali`.

The backend no longer throws an unhandled rejection when a request references a provider that is not configured; it now returns a validation error response only.
