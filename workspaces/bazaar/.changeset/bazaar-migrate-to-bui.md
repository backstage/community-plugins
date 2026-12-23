---
'@backstage-community/plugin-bazaar': major
---

**BREAKING** Migrated from Material UI (MUI) to Backstage UI (BUI). Backstage UI is now a requirement for this plugin, and your app must load its stylesheet or the Bazaar will appear unstyled. If your app does not already do this, add the following import to `packages/app/src/index.tsx`:

```ts
import '@backstage/ui/css/styles.css';
```

See the Backstage UI [installation documentation](https://ui.backstage.io/get-started/installation) for more details.

Theme settings made with `createUnifiedTheme`, such as `pageTheme.card` and component overrides like `MuiCard` or `BackstageItemCardHeader`, no longer apply to the Bazaar cards and dialogs. Style them with Backstage UI instead, by adding CSS to your app. For example, to give card headers a custom background:

```css
.bui-CardHeader {
  background: linear-gradient(90deg, #005b4b, #1f9e8a);
}
```

This applies to every Backstage UI card in your app, not only the ones in Bazaar.
