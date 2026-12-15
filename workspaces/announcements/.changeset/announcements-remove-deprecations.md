---
'@backstage-community/plugin-announcements': major
---

**BREAKING**: Removed the deprecated `category` and `defaultInactive` options from `AnnouncementsPage` and from the `page:announcements` extension config.

- `category`: to filter the announcements page by category, link to `/announcements?category=<category-slug>` instead.
- `defaultInactive`: the new announcement form now always starts as active. If you passed `defaultInactive` to keep new announcements inactive by default, remove it. Authors can still switch an announcement to inactive in the form.

The announcement pages now use the Backstage UI `Header` and no longer show breadcrumbs.
