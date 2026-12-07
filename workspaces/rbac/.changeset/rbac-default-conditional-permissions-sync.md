---
'@backstage-community/plugin-rbac-backend': minor
---

Conditional permissions configured in `permission.rbac.defaultPermissions.conditionalPermissions` are now applied to the default role. They are stored when the backend starts and kept in sync with the configuration, replacing the default role's other conditional permissions. If `conditionalPermissions` is not set, the default role's existing conditional permissions are left unchanged. When the default role is removed or renamed, the previous role's conditional permissions are deleted.

`basicPermissions` is now optional: the default role requires at least one entry in `basicPermissions` or `conditionalPermissions`.
