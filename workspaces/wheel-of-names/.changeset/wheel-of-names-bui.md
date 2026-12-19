---
'@backstage-community/plugin-wheel-of-names': minor
---

Migrated the plugin from Material UI to Backstage UI (`@backstage/ui`). Apps that use this plugin must load the Backstage UI stylesheet (`@backstage/ui/css/styles.css`). The search field now has an accessible label, and the unused `EntityPicker` component was removed.
