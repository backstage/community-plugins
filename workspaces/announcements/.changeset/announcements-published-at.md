---
'@backstage-community/plugin-announcements-backend': minor
'@backstage-community/plugin-announcements-common': minor
'@backstage-community/plugin-announcements-react': minor
---

Announcements now have a `published_at` date, set by the backend: when the announcement was first activated, or its start date if that is later. Deactivating and activating it again keeps the date. It is empty for drafts. You can also sort announcements by `published_at`.

A database migration sets it for existing active announcements, to their creation date or to their start date if they haven't started yet. Announcements that are inactive when you upgrade count as never published, so they are new when they are activated.
