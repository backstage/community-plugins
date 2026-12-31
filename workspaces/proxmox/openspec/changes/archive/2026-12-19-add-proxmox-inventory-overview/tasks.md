# Tasks

## 1. Overview

- [x] 1.1 `overview/summary.ts`: `summarize(inventory)` and the per-node guest counts, with unit tests (templates, offline node, missing figures, failed instance)
- [x] 1.2 `overview/InventoryOverview.tsx`: summary cards with links to the filtered lists; node cards with status circle, usage bars, uptime, guests, link to the node page
- [x] 1.3 `routes.ts`, `InventoryLists.tsx`, `InventoryFilterBar.tsx`: add the `overview` view as first tab, without filter bar, sharing loading, refresh, failure and limited notes; `/proxmox` opens it
- [x] 1.4 Component tests: the cards of a two-instance inventory, an unreachable instance, a limited view, tab switch and direct path, the default view; update tests that expect guests at `/proxmox`

## 2. Wrap-up

- [x] 2.1 README of the frontend plugin, changeset (minor, names the new landing view), API report
- [x] 2.2 Type check, lint, tests, prettier; look at the tab against the dev instance in light and dark mode
