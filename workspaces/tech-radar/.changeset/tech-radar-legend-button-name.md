---
'@backstage-community/plugin-tech-radar': patch
---

Fixed two accessibility issues in the ring list: the ring legend buttons now have an accessible name, so screen readers announce which ring's legend each one opens, and the ring titles and entries are now headings one level apart (`h3` and `h4` under the page title) instead of plain text followed by `h5`.
