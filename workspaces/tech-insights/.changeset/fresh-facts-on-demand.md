---
'@backstage-community/plugin-tech-insights-backend': minor
---

Added `POST /facts/refresh` to refresh the facts of the given entities right away instead of waiting for the next scheduled run. The body takes `entityRefs` and an optional `factRetrieverIds` list that limits which fact retrievers run. Each fact retriever runs once for all given entities.
