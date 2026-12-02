---
'@backstage-community/plugin-github-deployments': patch
---

Fixed a duplicate key error in the GitHub deployments table when two deployments had the same update time. Rows are now keyed by the deployment ID.
