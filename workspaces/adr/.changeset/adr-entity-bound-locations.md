---
'@backstage-community/plugin-adr-backend': minor
'@backstage-community/plugin-adr': minor
'@backstage-community/plugin-adr-common': minor
'@backstage-community/search-backend-module-adr': minor
---

**BREAKING**: ADRs are now loaded for a catalog entity rather than from a URL, and the ADR location must be in the same repository as the entity source location.

- The `backstage.io/adr-location` annotation can still be a relative path or an absolute URL, but it must point to the repository of the entity's source location. Entities whose ADR location points to another repository no longer show ADRs and are no longer indexed for search. If you keep ADRs in a separate repository, register an entity in that repository with the annotation, and point other entities at it with the new `backstage.io/adr-entity` annotation, which takes an entity ref such as `system:default/platform`. ADR locations are supported for GitHub, GitLab, Gitea, Bitbucket Cloud, Bitbucket Server and Azure DevOps repositories that have an integration configured in `integrations`.
- The `/list`, `/file` and `/image` backend endpoints now take an `entityRef` query parameter, and the entity is looked up in the catalog with the credentials of the caller. `/file` takes the ADR `path` relative to the ADR location instead of a `url`, and `/image` only serves images from the entity's repository. `/list` only lists markdown (`.md`) files and `/file` only serves markdown files.
- `AdrApi.listAdrs` now takes an entity ref, and `AdrApi.readAdr` takes an entity ref and the ADR path. Update any custom `AdrApi` implementations to match.
- `createRouter` now also requires the `config`, `catalog` and `httpAuth` options. If you install the plugin with `backend.add(import('@backstage-community/plugin-adr-backend'))` no change is needed.
- `getAdrLocationUrl` throws when the ADR location is in a different repository or when the ADR file path points outside the ADR location. The new `isUrlInEntityRepository` helper checks whether a URL is in the same repository as an entity.
- ADR search results are now only shown to users who are allowed to read the entity the ADR belongs to, when the permission framework is enabled.
