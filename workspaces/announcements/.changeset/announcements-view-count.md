---
'@backstage-community/plugin-announcements-backend': minor
'@backstage-community/plugin-announcements-common': minor
'@backstage-community/plugin-announcements-react': minor
'@backstage-community/plugin-announcements': minor
---

Announcements now have a view count. Opening an announcement, or fetching it through `GET /api/announcements/announcements/:id` or the MCP `announcements:get-announcement` action, adds a view; listing announcements does not. The count is a total, not a number of unique users. It is shown on announcement cards, on the announcement page and in a sortable **Views** column of the admin table, and lists can be sorted with `sortby=views`.

The backend adds a `views` column to the `announcements` table; the migration runs on startup. To hide the count on the cards and the announcement page, set `hideViewCount: true` on the `page:announcements` extension, or pass `hideViewCount` to `AnnouncementsPage` in the legacy frontend system. The admin table always shows it. For more detailed analytics, use the analytics API support provided by the announcements plugin.
