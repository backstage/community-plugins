---
'@backstage-community/plugin-ocm': major
---

Added New Frontend System support with a Clusters page, Status entity tab, and cluster info cards.

**BREAKING:** For the old frontend system, the components are now exported under `@backstage-community/plugin-ocm/legacy` but there are some smaller changes:
The export `ClusterAvailableResourceCard` got renamed to `ClusterAvailableResourcesCard`.
`ClusterContextProvider`, `ClusterContextType`, and `useCluster` got removed because all cards and components fetches the API directly, so you no longer wrap them in a context provider.
