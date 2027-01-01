---
'@backstage-community/plugin-search-backend-module-confluence-collator': minor
---

**BREAKING**: Removed the `parallelismLimit` option, deprecated since multi-instance support was added. It limited how many documents were fetched at once, but the collator now reads document content directly from search results and makes no per-document requests, so the option had nothing left to control.

To migrate, remove `parallelismLimit` from your `confluence` config (both the single-instance and the per-instance forms), and drop it from any `ConfluenceCollatorFactoryOptions` you pass in code. To limit load on Confluence, use `maxRequestsPerSecond` instead.
