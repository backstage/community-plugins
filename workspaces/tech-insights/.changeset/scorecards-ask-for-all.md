---
'@backstage-community/plugin-tech-insights': patch
---

`ScorecardsPage` asks for every entity with facts by calling `runBulkChecks` without an entity list, instead of with an empty list.
