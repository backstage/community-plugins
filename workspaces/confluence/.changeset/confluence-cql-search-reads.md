---
'@backstage-community/plugin-search-backend-module-confluence-collator': patch
'@backstage-community/plugin-techdocs-backend-module-confluence': patch
---

Fixed Confluence Cloud support after Atlassian removed the v1 content endpoints. Pages, page lookups by title, and attachments are now read through the Confluence CQL search API, which works on both Confluence Cloud and Data Center. The collator now takes document content straight from search results, so it no longer ends with zero documents when the per-page endpoint answers `410 Gone`. The collator also now fails the run, rather than ending with an empty index, when search finds documents but none of them can be indexed.
