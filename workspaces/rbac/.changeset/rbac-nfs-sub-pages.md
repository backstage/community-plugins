---
'@backstage-community/plugin-rbac': minor
---

The RBAC page tabs (Roles, Permissions by plugin and Access check) now have their own URLs instead of a `?view=` query parameter, and the page uses the Backstage UI header with tabs in both the old and the new frontend system.

In the new frontend system, each tab is a separate sub-page extension: `sub-page:rbac/roles`, `sub-page:rbac/permissions` and `sub-page:rbac/accessCheck`. You can disable a tab or change its path or title in `app-config.yaml`.

The URLs changed as follows. Update any bookmarks or links that point to the old ones:

| Page                  | Before                               | After                                     |
| --------------------- | ------------------------------------ | ----------------------------------------- |
| Roles                 | `/rbac`                              | `/rbac/roles` (`/rbac` redirects here)    |
| Permissions by plugin | `/rbac?view=permissions`             | `/rbac/permissions`                       |
| Access check          | `/rbac?view=access-check`            | `/rbac/access-check`                      |
| Create role           | `/rbac/role/new`                     | `/rbac/roles/new`                         |
| Edit role             | `/rbac/role/:kind/:namespace/:name`  | `/rbac/roles/:kind/:namespace/:name/edit` |
| Role overview         | `/rbac/roles/:kind/:namespace/:name` | unchanged                                 |
