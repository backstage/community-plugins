---
'@backstage-community/plugin-tech-insights-backend': major
---

**BREAKING**: `POST /checks/run` now evaluates only the entities it names. An empty `entities` list returns `[]` instead of evaluating every entity with facts, which made the cost of one request grow with the whole facts table. To run the checks for every entity with facts, send `"all": true`. Upgrade the frontend plugins with the backend: an older `ScorecardsPage` sends an empty list and shows an empty table against this version.
