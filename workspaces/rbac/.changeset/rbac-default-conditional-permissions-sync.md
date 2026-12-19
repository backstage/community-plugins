---
'@backstage-community/plugin-rbac-backend': minor
---

Conditional permissions configured in `permission.rbac.defaultPermissions.conditionalPermissions` are now applied to the default role. They are stored when the backend starts and kept in sync with the configuration, replacing the default role's other conditional permissions. If `conditionalPermissions` is not set, the default role's existing conditional permissions are left unchanged. When the default role is removed or renamed, the previous role's conditional permissions are deleted. If storing them fails, the backend now fails to start instead of starting with outdated conditional permissions.

The REST API now rejects creating, updating or deleting conditional policies of roles that were not created through the REST API, such as the default role from the configuration or roles from the CSV file, with a `403`. This matches how permission policies of those roles are already handled. Conditional policies already stored for those roles are kept.

`basicPermissions` is now optional: the default role requires at least one entry in `basicPermissions` or `conditionalPermissions`.
