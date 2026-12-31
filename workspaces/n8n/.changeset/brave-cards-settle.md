---
'@backstage-community/plugin-n8n': patch
---

The overview cards no longer show `0` workflows, `0` active or `0%` success rate when a request to the n8n backend fails. Workflows and executions are now loaded with `Promise.allSettled`: a failed request no longer hides the data of the other workflows, the cards that depend on it show `–`, and an error panel lists which requests failed and why.
