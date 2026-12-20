---
'@backstage-community/plugin-tech-insights-common': major
---

**BREAKING**: `TechInsightsClient.runBulkChecks` returns `[]` for an empty entity list without calling the backend. Call it without an entity list to run the checks for every entity with facts: it then sends `all: true`, and backends older than that flag still read its empty list as every entity.
