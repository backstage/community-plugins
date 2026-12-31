---
'@backstage-community/plugin-rbac': patch
---

Fix header select-all checkbox size in Add Members modal (RHDHBUGS-4264)

The BUI Table select-all checkbox in `.bui-TableHeadSelection` rendered smaller than row checkboxes when the dialog's flex layout constrained the header cell. Explicitly pin the header checkbox indicator to `1rem` with matching font size so all checkboxes are uniformly sized.
