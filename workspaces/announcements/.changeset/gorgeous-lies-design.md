---
'@backstage-community/plugin-search-backend-module-announcements': patch
'@backstage-community/plugin-announcements-backend': patch
'@backstage-community/plugin-announcements-react': patch
'@backstage-community/plugin-announcements': patch
---

Admins can now resize the Body column of the announcements table, and the line under an announcement's header now follows the app theme.

React Router 6.30.2 or later is now required, matching Backstage 1.58. `@backstage-community/plugin-announcements-react` now also declares `react-dom` and `react-router-dom` as peer dependencies, so package managers that don't hoist dependencies, such as pnpm, resolve them from your app.
