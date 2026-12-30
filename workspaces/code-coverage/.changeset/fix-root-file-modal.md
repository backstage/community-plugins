---
'@backstage-community/plugin-code-coverage': patch
---

Fixed the file explorer not opening the coverage view for files at the root of the source directory. A warning is now shown in the coverage view when a file's coverage data cannot be found, instead of the explorer disappearing.
