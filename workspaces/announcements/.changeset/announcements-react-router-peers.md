---
'@backstage-community/plugin-announcements': patch
'@backstage-community/plugin-announcements-react': patch
---

React Router 6.30.2 or later is now required, matching Backstage 1.58. `@backstage-community/plugin-announcements-react` now also declares `react-dom` and `react-router-dom` as peer dependencies, so package managers that don't hoist dependencies, such as pnpm, resolve them from your app.
