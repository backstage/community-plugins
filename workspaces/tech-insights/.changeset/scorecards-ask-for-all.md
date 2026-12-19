---
'@backstage-community/plugin-tech-insights': patch
'@backstage-community/plugin-tech-insights-react': patch
'@backstage-community/plugin-tech-insights-node': patch
---

`runBulkChecks` takes an optional entity list: omit it to run the checks for every entity with facts. `ScorecardsPage` now asks for every entity that way instead of with an empty list.
