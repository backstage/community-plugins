---
'@backstage-community/plugin-announcements': minor
---

Announcements are now new from when they are published, not from when they were created. Previously, users could miss an announcement that was written as a draft or scheduled, if they had already seen one created after it. Opening a draft no longer marks it as seen.

The banner, the announcements card and the announcements page also sort by the publish date, and the card and the announcement pages show it. If you render `NewAnnouncementBanner` or `AnnouncementsCard` yourself, you can keep the previous order with `sortBy="created_at"`. With an older version of the backend plugin, the creation date is still used.
