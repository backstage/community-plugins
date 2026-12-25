---
'@backstage-community/plugin-kafka': minor
---

Migrated the plugin from Material UI to Backstage UI. Sorting by lag now works, offsets are sorted as numbers, and search also covers the lag column. If your app does not already load the Backstage UI stylesheet, add `import '@backstage/ui/css/styles.css';` to your app.
