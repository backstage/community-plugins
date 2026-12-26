---
'@backstage-community/plugin-kafka': minor
---

**BREAKING** Migrated the plugin from Material UI to Backstage UI. React 16 and 17 are no longer supported (React 18 is required), and `react-router-dom` must now be `^6.30.2`. Sorting by lag now works, offsets are sorted as numbers, and search also covers the lag column. If your app does not already load the Backstage UI stylesheet, add `import '@backstage/ui/css/styles.css';` to your app.
