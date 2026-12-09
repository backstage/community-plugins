---
'@backstage-community/plugin-ocm': major
---

Added New Frontend System support with a Clusters page, Status entity tab, and cluster info cards. Legacy APIs remain available from the package root and `@backstage-community/plugin-ocm/legacy`.

Migrated the Clusters status table to Backstage UI (`Table` / `useTable`).

**BREAKING:** Removed `ClusterContextProvider`, `useCluster`, and `ClusterContextType`. `ClusterInfoCard` and `ClusterAvailableResourceCard` now fetch cluster data from the OCM API directly using the current catalog entity, so you no longer wrap them in a context provider.
