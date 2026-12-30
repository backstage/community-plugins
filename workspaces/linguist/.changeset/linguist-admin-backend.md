---
'@backstage-community/plugin-linguist-backend': minor
---

Added admin endpoints for viewing Linguist configuration, schedule status and processing progress, and for requesting that a single entity is reprocessed. They are protected by the new `linguist.admin.read` and `linguist.entity.refresh` permissions.
