---
'@backstage-community/plugin-blackduck-backend': minor
'@backstage-community/plugin-blackduck': minor
'@backstage-community/plugin-blackduck-node': patch
---

**BREAKING**: Endpoints now take an `entityRef` in the request body and look up the entity with the caller's credentials. The Black Duck host, project and version come from its `blackduck/project` annotation instead of URL path parameters. The new endpoints are `POST /risk-profile`, `POST /vulns` (with an optional `projectVersion` from the same project) and `POST /project-versions`. The old path-parameter routes have been removed, and the frontend plugin has been updated to use the new endpoints. Requests for a project version that does not exist in Black Duck now return a not found error.
