---
'@backstage-community/plugin-tech-insights-react': major
'@backstage-community/plugin-tech-insights-node': major
---

**BREAKING**: `runBulkChecks` on the `TechInsightsClient` these packages provide returns `[]` for an empty entity list instead of running the checks for every entity with facts. To run them for every entity, omit the entity list: `runBulkChecks(undefined, checks)`.
