# @backstage-community/plugin-catalog-backend-module-keycloak

## 3.25.1

### Patch Changes

- 07dc58d: Updated dependency `@keycloak/keycloak-admin-client` to `26.8.2`.
  Updated dependency `@types/lodash` to `4.17.28`.

## 3.25.0

### Minor Changes

- f70e3d2: Backstage version bump to v1.57.1

## 3.24.0

### Minor Changes

- dacb77c: Add independent user and group namespace configuration under `userNamespace` and `groupNamespace`.

### Patch Changes

- a25958d: Rename the Keycloak auth module source folder so it matches the published package name. Update the catalog module contributor docs that link to that folder.
- 6641b9c: Updated dependency `@keycloak/keycloak-admin-client` to `26.8.1`.
  Updated dependency `@types/lodash` to `4.17.26`.
- c165f5b: Updated dependency `@keycloak/keycloak-admin-client` to `26.7.4`.

## 3.23.1

### Patch Changes

- c527604: Bumps `@keycloak/keycloak-admin-client` to `26.7.3`

## 3.23.0

### Minor Changes

- e227b30: Backstage version bump to v1.54.5

### Patch Changes

- d987b27: Updated dependency `@keycloak/keycloak-admin-client` to `26.7.2`.
  Updated dependency `@types/lodash` to `4.17.25`.

## 3.22.1

### Patch Changes

- 040750f: Add contributor guides, dev harnesses, and bump-trust test coverage for the Keycloak auth and catalog backend modules.

  - Auth: `dev/` harness, module wiring and auth↔catalog sanitization contract tests
  - Catalog: transformer extension-point, schedule contract, batch-failure metrics, and `ensureTokenValid` tests
  - Workspace: README index and CONTRIBUTING guides with validation/smoke checklists

## 3.22.0

### Minor Changes

- 70d7508: Backstage version bump to v1.53.0

### Patch Changes

- 936f69a: Updated dependency `@keycloak/keycloak-admin-client` to `26.7.0`.

## 3.21.0

### Minor Changes

- b4fd326: Backstage version bump to v1.52.0

## 3.20.0

### Minor Changes

- e1a38d3: Backstage version bump to v1.51.0

## 3.19.4

### Patch Changes

- eb0dd58: Updated dependency `@keycloak/keycloak-admin-client` to `26.6.3`.

## 3.19.3

### Patch Changes

- 203c5e6: Updated dependency `@keycloak/keycloak-admin-client` to `26.6.1`.
- 5a7e85f: Updated dependency `open-cli` to `^9.0.0`.

## 3.19.2

### Patch Changes

- 170f85d: Migrate to Jest 30

## 3.19.1

### Patch Changes

- e8b7471: Fixes group fetching to default to the recursive subgroup strategy when the Keycloak server version cannot be determined from `serverInfo`. Previously, the version check could silently produce an unexpected result if `systemInfo.version` was absent; now the plugin defaults to `processGroupsRecursively` for all versions except those explicitly detected as 22 or lower, which continue to use the flat `traverseGroups` approach.

## 3.19.0

### Minor Changes

- 4fc4345: Backstage version bump to v1.49.3

## 3.18.0

### Minor Changes

- e8105de: Backstage version bump to v1.48.4

### Patch Changes

- 95eca61: Updated dependency `@types/lodash` to `4.17.24`.
- f788dc3: Updated dependency `@keycloak/keycloak-admin-client` to `26.5.6`.

## 3.17.2

### Patch Changes

- 5c9737a: Updated dependency `@keycloak/keycloak-admin-client` to `26.5.4`.

## 3.17.1

### Patch Changes

- 26fee66: Removed unused "pg-format" dependency

## 3.17.0

### Minor Changes

- 4716bd5: Backstage version bump to v1.47.3

### Patch Changes

- fc2a6fc: Updated dependency `@types/lodash` to `4.17.23`.

## 3.16.0

### Minor Changes

- 16e9fae: Backstage version bump to v1.45.3

### Patch Changes

- b5310cb: Updated dependency `@types/lodash` to `4.17.21`.

## 3.15.0

### Minor Changes

- bc9ce12: Backstage version bump to v1.44.1

## 3.14.2

### Patch Changes

- 150b47c: Updated dependency `@keycloak/keycloak-admin-client` to `26.3.4`.

## 3.14.1

### Patch Changes

- 9872171: Updated dependency `@keycloak/keycloak-admin-client` to `26.3.3`.

## 3.14.0

### Minor Changes

- 46ce843: Backstage version bump to v1.42.4

## 3.13.1

### Patch Changes

- 069adf6: Updated dependency `@keycloak/keycloak-admin-client` to `26.3.2`.

## 3.13.0

### Minor Changes

- 804e03a: Backstage version bump to v1.41.1

## 3.12.2

### Patch Changes

- 1d0b86f: Updated dependency `@keycloak/keycloak-admin-client` to `26.3.1`.
- f818001: Updated dependency `@types/lodash` to `4.17.20`.

## 3.12.1

### Patch Changes

- 4dce226: Adds the `sanitizeGroupNameTransformer` and `sanitizeUserNameTransformer` transformers and sets them to be applied by default.

## 3.12.0

### Minor Changes

- e37a7a6: Backstage version bump to v1.39.0

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json
- 8fa8ece: Updated dependency `@types/lodash` to `4.17.17`.

## 3.11.1

### Patch Changes

- 66fc757: ensure subgroups are fetched from the correct realm

## 3.11.0

### Minor Changes

- 02c9383: Backstage version bump to v1.38.1

## 3.10.1

### Patch Changes

- f84ad73: chore: remove homepage field from package.json

## 3.10.0

### Minor Changes

- 797add4: Implement open-telemetry metrics for catalog backend module keycloak.

## 3.9.0

### Minor Changes

- 3836318: remove inclusion and use dynamic imports to load ESM modules instead

### Patch Changes

- 3836318: remove unused dependencies (@spotify/prettier-config and @common.js/p-limit)

## 3.8.1

### Patch Changes

- c55b868: Updated dependency `@keycloak/keycloak-admin-client` to `26.1.4`.

## 3.8.0

### Minor Changes

- 9ab7992: Backstage version bump to v1.36.1

### Patch Changes

- 3199ac1: Updated dependency `@types/lodash` to `4.17.16`.

## 3.7.0

### Minor Changes

- f32a370: Extend support to Keycloak v26 and RHBK v26

### Patch Changes

- 61697c6: Updated dependency `@keycloak/keycloak-admin-client` to `26.1.2`.

## 3.6.0

### Minor Changes

- 984800c: Adding briefRepresentation flag to config to fetch additional group and user attributes

## 3.5.3

### Patch Changes

- 208e250: Updated dependency `@types/uuid` to `^10.0.0`.

## 3.5.2

### Patch Changes

- 0ac3320: Updated dependency `@types/lodash` to `4.17.15`.

## 3.5.1

### Patch Changes

- 8e5b0de: Updated dependency `jsonwebtoken` to `^9.0.0`.

## 3.5.0

### Minor Changes

- 75d5f97: Backstage version bump to v1.35.1

## 3.4.1

### Patch Changes

- f64bb64: Fixed the token update issue when the plugin uses the Keycloak client library. Added the ability to configure a maxConcurrency limit to control the number of parallel requests to the Keycloak server, preventing potential DoS attacks. Significantly improved the performance of parsing Keycloak user and group information.

## 3.4.0

### Minor Changes

- f7dfe8e: Update keycloak-admin-client to the latest version.

## 3.3.0

### Minor Changes

- bd47f3a: Backstage version bump to v1.34.2

## 3.2.4

### Patch Changes

- 0f5c451: Updated dependency `prettier` to `3.4.2`.

## 3.2.3

### Patch Changes

- 74902d9: Clean up api report warnings and remove unnecessary files

## 3.2.2

### Patch Changes

- 3c72e65: Update Keycloak metadata to reflect dual maintenance support
- d3d078b: Updated dependency `@types/lodash` to `4.17.13`.

## 3.2.1

### Patch Changes

- b6d0d27: Fix pluginId and pluginPackage metadata in the package.json file

## 3.2.0

### Minor Changes

- e6f036e: Bump Keycloak version to rebase changes from janus/backstage-plugins

## 3.1.1

### Patch Changes

- bc4f802: Migrated from [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins).

## 3.1.0

### Minor Changes

- 8244f28: chore(deps): update to backstage 1.32

## 3.0.1

### Patch Changes

- 7342e9b: chore: remove @janus-idp/cli dep and relink local packages

  This update removes `@janus-idp/cli` from all plugins, as it’s no longer necessary. Additionally, packages are now correctly linked with a specified version.

## 3.0.0

### Major Changes

- d9551ae: Include embedded folder to release package

### Minor Changes

- d9551ae: feat(deps): update to backstage 1.31

### Patch Changes

- d9551ae: Change local package references to a `*`
- d9551ae: pin the @janus-idp/cli package
- d9551ae: upgrade to yarn v3
- d9551ae: Change the export-dynamic script to no longer use any flags and remove the tracking of the dist-dynamic folder

* **@janus-idp/cli:** upgraded to 1.15.2

### Dependencies

- **@janus-idp/cli:** upgraded to 1.15.1

### Dependencies

- **@janus-idp/cli:** upgraded to 1.15.0

### Dependencies

- **@janus-idp/cli:** upgraded to 1.14.0

### Dependencies

- **@janus-idp/cli:** upgraded to 1.13.2

### Dependencies

- **@janus-idp/cli:** upgraded to 1.13.1

## @backstage-community/plugin-keycloak-backend [1.13.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.12.0...@backstage-community/plugin-keycloak-backend@1.13.0) (2024-07-26)

### Features

- **deps:** update to backstage 1.29 ([#1900](https://github.com/janus-idp/backstage-plugins/issues/1900)) ([f53677f](https://github.com/janus-idp/backstage-plugins/commit/f53677fb02d6df43a9de98c43a9f101a6db76802))

## @backstage-community/plugin-keycloak-backend [1.12.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.11.1...@backstage-community/plugin-keycloak-backend@1.12.0) (2024-07-24)

### Features

- **deps:** update to backstage 1.28 ([#1891](https://github.com/janus-idp/backstage-plugins/issues/1891)) ([1ba1108](https://github.com/janus-idp/backstage-plugins/commit/1ba11088e0de60e90d138944267b83600dc446e5))

## @backstage-community/plugin-keycloak-backend [1.11.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.11.0...@backstage-community/plugin-keycloak-backend@1.11.1) (2024-06-28)

### Documentation

- **keycloak-backend:** update keycloak documentation ([#1832](https://github.com/janus-idp/backstage-plugins/issues/1832)) ([e7c59f5](https://github.com/janus-idp/backstage-plugins/commit/e7c59f55449166a853ded7d193db94075d4cd629))

## @backstage-community/plugin-keycloak-backend [1.11.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.10.1...@backstage-community/plugin-keycloak-backend@1.11.0) (2024-06-19)

### Features

- **keycloak:** expose keycloak user/group transformer extension point ([#1825](https://github.com/janus-idp/backstage-plugins/issues/1825)) ([3f85578](https://github.com/janus-idp/backstage-plugins/commit/3f85578c9a7c4c4de796ceab3d2fcc8e8190af1e))

## @backstage-community/plugin-keycloak-backend [1.10.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.10.0...@backstage-community/plugin-keycloak-backend@1.10.1) (2024-06-19)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.1

## @backstage-community/plugin-keycloak-backend [1.10.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.13...@backstage-community/plugin-keycloak-backend@1.10.0) (2024-06-13)

### Features

- **deps:** update to backstage 1.27 ([#1683](https://github.com/janus-idp/backstage-plugins/issues/1683)) ([a14869c](https://github.com/janus-idp/backstage-plugins/commit/a14869c3f4177049cb8d6552b36c3ffd17e7997d))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.0

## @backstage-community/plugin-keycloak-backend [1.9.13](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.12...@backstage-community/plugin-keycloak-backend@1.9.13) (2024-06-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.1

## @backstage-community/plugin-keycloak-backend [1.9.12](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.11...@backstage-community/plugin-keycloak-backend@1.9.12) (2024-06-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.0

## @backstage-community/plugin-keycloak-backend [1.9.11](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.10...@backstage-community/plugin-keycloak-backend@1.9.11) (2024-06-04)

## @backstage-community/plugin-keycloak-backend [1.9.10](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.9...@backstage-community/plugin-keycloak-backend@1.9.10) (2024-06-03)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.9.0

## @backstage-community/plugin-keycloak-backend [1.9.9](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.8...@backstage-community/plugin-keycloak-backend@1.9.9) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.10

## @backstage-community/plugin-keycloak-backend [1.9.8](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.7...@backstage-community/plugin-keycloak-backend@1.9.8) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.9

## @backstage-community/plugin-keycloak-backend [1.9.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.6...@backstage-community/plugin-keycloak-backend@1.9.7) (2024-05-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.7

## @backstage-community/plugin-keycloak-backend [1.9.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.5...@backstage-community/plugin-keycloak-backend@1.9.6) (2024-05-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.6

## @backstage-community/plugin-keycloak-backend [1.9.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.4...@backstage-community/plugin-keycloak-backend@1.9.5) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.5

## @backstage-community/plugin-keycloak-backend [1.9.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.3...@backstage-community/plugin-keycloak-backend@1.9.4) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.4

## @backstage-community/plugin-keycloak-backend [1.9.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.2...@backstage-community/plugin-keycloak-backend@1.9.3) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.3

## @backstage-community/plugin-keycloak-backend [1.9.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.1...@backstage-community/plugin-keycloak-backend@1.9.2) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.2

## @backstage-community/plugin-keycloak-backend [1.9.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.9.0...@backstage-community/plugin-keycloak-backend@1.9.1) (2024-04-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.1

## @backstage-community/plugin-keycloak-backend [1.9.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.11...@backstage-community/plugin-keycloak-backend@1.9.0) (2024-04-15)

### Features

- checkPluginVersion.sh bump plugins for 1.2.0 release ([#1511](https://github.com/janus-idp/backstage-plugins/issues/1511)) ([73c6588](https://github.com/janus-idp/backstage-plugins/commit/73c6588adb7e8c20907b06f2a8ef248cfd4332e4))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.0

## @backstage-community/plugin-keycloak-backend [1.8.11](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.10...@backstage-community/plugin-keycloak-backend@1.8.11) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.10

## @backstage-community/plugin-keycloak-backend [1.8.10](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.9...@backstage-community/plugin-keycloak-backend@1.8.10) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.9

## @backstage-community/plugin-keycloak-backend [1.8.9](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.8...@backstage-community/plugin-keycloak-backend@1.8.9) (2024-04-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.8

## @backstage-community/plugin-keycloak-backend [1.8.8](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.7...@backstage-community/plugin-keycloak-backend@1.8.8) (2024-04-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.7

## @backstage-community/plugin-keycloak-backend [1.8.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.6...@backstage-community/plugin-keycloak-backend@1.8.7) (2024-03-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.6

## @backstage-community/plugin-keycloak-backend [1.8.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.5...@backstage-community/plugin-keycloak-backend@1.8.6) (2024-03-20)

## @backstage-community/plugin-keycloak-backend [1.8.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.4...@backstage-community/plugin-keycloak-backend@1.8.5) (2024-03-04)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.5

## @backstage-community/plugin-keycloak-backend [1.8.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.3...@backstage-community/plugin-keycloak-backend@1.8.4) (2024-02-27)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.4

## @backstage-community/plugin-keycloak-backend [1.8.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.2...@backstage-community/plugin-keycloak-backend@1.8.3) (2024-02-26)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.3

## @backstage-community/plugin-keycloak-backend [1.8.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.1...@backstage-community/plugin-keycloak-backend@1.8.2) (2024-02-21)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.2

## @backstage-community/plugin-keycloak-backend [1.8.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.8.0...@backstage-community/plugin-keycloak-backend@1.8.1) (2024-02-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.1

## @backstage-community/plugin-keycloak-backend [1.8.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.13...@backstage-community/plugin-keycloak-backend@1.8.0) (2024-01-30)

### Features

- add new backend system support for existing backend plugins that have not been migrated over yet ([#1132](https://github.com/janus-idp/backstage-plugins/issues/1132)) ([06e16fd](https://github.com/janus-idp/backstage-plugins/commit/06e16fdcf64257dd08297cb727445d9a8a23c522))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.0

## @backstage-community/plugin-keycloak-backend [1.7.13](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.12...@backstage-community/plugin-keycloak-backend@1.7.13) (2024-01-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.6.0

## @backstage-community/plugin-keycloak-backend [1.7.12](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.11...@backstage-community/plugin-keycloak-backend@1.7.12) (2024-01-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.5.0

## @backstage-community/plugin-keycloak-backend [1.7.11](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.10...@backstage-community/plugin-keycloak-backend@1.7.11) (2023-12-21)

### Bug Fixes

- **keycloak:** fix [#591](https://github.com/janus-idp/backstage-plugins/issues/591): Cleanup some small code smells in Keycloak plugin ([#1022](https://github.com/janus-idp/backstage-plugins/issues/1022)) ([74cb7b1](https://github.com/janus-idp/backstage-plugins/commit/74cb7b1ea552e4e52128e3bb87c4713eb22f1d92))

## @backstage-community/plugin-keycloak-backend [1.7.10](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.9...@backstage-community/plugin-keycloak-backend@1.7.10) (2023-12-07)

### Bug Fixes

- attempt to force a bump of backend plugins ([#1007](https://github.com/janus-idp/backstage-plugins/issues/1007)) ([7a37225](https://github.com/janus-idp/backstage-plugins/commit/7a372254fb7e8107aa794f7900a6511eee096677))

## @backstage-community/plugin-keycloak-backend [1.7.9](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.8...@backstage-community/plugin-keycloak-backend@1.7.9) (2023-12-07)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.7

## @backstage-community/plugin-keycloak-backend [1.7.8](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.7...@backstage-community/plugin-keycloak-backend@1.7.8) (2023-11-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.6

## @backstage-community/plugin-keycloak-backend [1.7.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.6...@backstage-community/plugin-keycloak-backend@1.7.7) (2023-11-22)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.5

## @backstage-community/plugin-keycloak-backend [1.7.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.5...@backstage-community/plugin-keycloak-backend@1.7.6) (2023-11-22)

### Bug Fixes

- **keycloak:** embed keycloak admin dependency for dynamic export ([#968](https://github.com/janus-idp/backstage-plugins/issues/968)) ([2f005a0](https://github.com/janus-idp/backstage-plugins/commit/2f005a0bbbe16bebaa047ba364b17a4d4453589a))

## @backstage-community/plugin-keycloak-backend [1.7.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.4...@backstage-community/plugin-keycloak-backend@1.7.5) (2023-11-21)

### Bug Fixes

- sync versions in dynamic assets and publish derived packages as additional packages ([#963](https://github.com/janus-idp/backstage-plugins/issues/963)) ([7d0a386](https://github.com/janus-idp/backstage-plugins/commit/7d0a38609b4a18b54c75378a150e8b5c3ba8ff43))

## @backstage-community/plugin-keycloak-backend [1.7.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.3...@backstage-community/plugin-keycloak-backend@1.7.4) (2023-11-20)

### Bug Fixes

- **keycloak:** don't log sensitive authentication data ([#938](https://github.com/janus-idp/backstage-plugins/issues/938)) ([63d0678](https://github.com/janus-idp/backstage-plugins/commit/63d0678a6ea4decfd7677d6e16d1193722ba0f76))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.4

## @backstage-community/plugin-keycloak-backend [1.7.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.2...@backstage-community/plugin-keycloak-backend@1.7.3) (2023-11-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.3

## @backstage-community/plugin-keycloak-backend [1.7.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.1...@backstage-community/plugin-keycloak-backend@1.7.2) (2023-11-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.2

## @backstage-community/plugin-keycloak-backend [1.7.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.7.0...@backstage-community/plugin-keycloak-backend@1.7.1) (2023-11-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.1

## @backstage-community/plugin-keycloak-backend [1.7.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.6.0...@backstage-community/plugin-keycloak-backend@1.7.0) (2023-11-08)

### Features

- update entity provider schedulers ([#827](https://github.com/janus-idp/backstage-plugins/issues/827)) ([19731d1](https://github.com/janus-idp/backstage-plugins/commit/19731d1449a9d8ffa67aec069d2214e45bfe54ff))

## @backstage-community/plugin-keycloak-backend [1.6.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.5.7...@backstage-community/plugin-keycloak-backend@1.6.0) (2023-11-07)

### Features

- make backend plugins dynamic (first round) ([#910](https://github.com/janus-idp/backstage-plugins/issues/910)) ([60523e5](https://github.com/janus-idp/backstage-plugins/commit/60523e588ba374cdcfd453afa2c17fc1a7a1ca2d))
- update Keycloak plugin for dynamic backend ([#869](https://github.com/janus-idp/backstage-plugins/issues/869)) ([a68b38d](https://github.com/janus-idp/backstage-plugins/commit/a68b38d7b25cbfaa267fe5bb28777434ebfaaff3))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.0

## @backstage-community/plugin-keycloak-backend [1.5.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.5.6...@backstage-community/plugin-keycloak-backend@1.5.7) (2023-10-24)

## @backstage-community/plugin-keycloak-backend [1.5.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.5.5...@backstage-community/plugin-keycloak-backend@1.5.6) (2023-10-19)

## @backstage-community/plugin-keycloak-backend [1.5.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.5.4...@backstage-community/plugin-keycloak-backend@1.5.5) (2023-09-28)

### Bug Fixes

- **keycloak:** respect fetch size for members ([#806](https://github.com/janus-idp/backstage-plugins/issues/806)) ([759fdb1](https://github.com/janus-idp/backstage-plugins/commit/759fdb199675930fa3a12b6cd8d121bc8e05b9f5))

## @backstage-community/plugin-keycloak-backend [1.5.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.5.3...@backstage-community/plugin-keycloak-backend@1.5.4) (2023-09-07)

### Bug Fixes

- **keycloak:** fix keycloak user displayname ([#693](https://github.com/janus-idp/backstage-plugins/issues/693)) ([dfef9a3](https://github.com/janus-idp/backstage-plugins/commit/dfef9a3a0adb4ea2b966746da2d041d40b6aea73))

### Other changes

- **keycloak:** add pagination/traversal test cases ([#697](https://github.com/janus-idp/backstage-plugins/issues/697)) ([b2ab403](https://github.com/janus-idp/backstage-plugins/commit/b2ab403d45f43e929d477e008f560c9777ce0f8c))

## @backstage-community/plugin-keycloak-backend [1.5.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.5.2...@backstage-community/plugin-keycloak-backend@1.5.3) (2023-08-24)

### Bug Fixes

- **keycloak:** fix schedule type in config.d.ts ([#665](https://github.com/janus-idp/backstage-plugins/issues/665)) ([4403ac3](https://github.com/janus-idp/backstage-plugins/commit/4403ac378c424f869a57b7bd3f9dcbd80d3d37bf))

## @backstage-community/plugin-keycloak-backend [1.5.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.5.1...@backstage-community/plugin-keycloak-backend@1.5.2) (2023-08-23)

### Bug Fixes

- **config types:** inline types in config.d.ts ([#664](https://github.com/janus-idp/backstage-plugins/issues/664)) ([ae1aea1](https://github.com/janus-idp/backstage-plugins/commit/ae1aea1f4890c0034d1c2602223d59463c61206b))

## @backstage-community/plugin-keycloak-backend [1.5.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.5.0...@backstage-community/plugin-keycloak-backend@1.5.1) (2023-08-22)

### Bug Fixes

- **keycloak:** fix config loader issue on backstage v1.17 ([#650](https://github.com/janus-idp/backstage-plugins/issues/650)) ([1799a1f](https://github.com/janus-idp/backstage-plugins/commit/1799a1f65fd2c1a9b8cf95fa0aca8b6debebba7b))

## @backstage-community/plugin-keycloak-backend [1.5.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.4.1...@backstage-community/plugin-keycloak-backend@1.5.0) (2023-08-14)

### Features

- **ts:** transpile each plugin separately ([#634](https://github.com/janus-idp/backstage-plugins/issues/634)) ([b94c4dc](https://github.com/janus-idp/backstage-plugins/commit/b94c4dc50ada328e5ce1bed5fb7c76f64607e1ee))

## @backstage-community/plugin-keycloak-backend [1.4.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.4.0...@backstage-community/plugin-keycloak-backend@1.4.1) (2023-07-26)

## @backstage-community/plugin-keycloak-backend [1.4.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.11...@backstage-community/plugin-keycloak-backend@1.4.0) (2023-07-25)

### Features

- **keycloak:** add userTransformer and groupTransformer ([#542](https://github.com/janus-idp/backstage-plugins/issues/542)) ([15a5e8c](https://github.com/janus-idp/backstage-plugins/commit/15a5e8cab5014def95c274d891e5c0e423016424))

## @backstage-community/plugin-keycloak-backend [1.3.11](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.10...@backstage-community/plugin-keycloak-backend@1.3.11) (2023-07-25)

## @backstage-community/plugin-keycloak-backend [1.3.10](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.9...@backstage-community/plugin-keycloak-backend@1.3.10) (2023-06-21)

### Documentation

- **keycloak:** fixes in readme file ([#454](https://github.com/janus-idp/backstage-plugins/issues/454)) ([eeb1333](https://github.com/janus-idp/backstage-plugins/commit/eeb133359cd39e2abefffccd60c5d0355e05995d))

## @backstage-community/plugin-keycloak-backend [1.3.9](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.8...@backstage-community/plugin-keycloak-backend@1.3.9) (2023-06-14)

### Documentation

- update plugin README formatting ([#396](https://github.com/janus-idp/backstage-plugins/issues/396)) ([9b39056](https://github.com/janus-idp/backstage-plugins/commit/9b39056f6c66e9a6a0a5d0c4059420dff66db263)), closes [#295](https://github.com/janus-idp/backstage-plugins/issues/295) [#369](https://github.com/janus-idp/backstage-plugins/issues/369) [#295](https://github.com/janus-idp/backstage-plugins/issues/295) [#369](https://github.com/janus-idp/backstage-plugins/issues/369)

## @backstage-community/plugin-keycloak-backend [1.3.8](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.7...@backstage-community/plugin-keycloak-backend@1.3.8) (2023-06-12)

### Other changes

- **keycloak:** add tests ([#437](https://github.com/janus-idp/backstage-plugins/issues/437)) ([1872d7c](https://github.com/janus-idp/backstage-plugins/commit/1872d7c997cb372d4a2501c472698b660a025e49))
- reorder imports via prettier ([#419](https://github.com/janus-idp/backstage-plugins/issues/419)) ([17f1e6a](https://github.com/janus-idp/backstage-plugins/commit/17f1e6a689bd793a619ec5e42e5cdda0998f78a5))

## @backstage-community/plugin-keycloak-backend [1.3.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.6...@backstage-community/plugin-keycloak-backend@1.3.7) (2023-05-30)

## @backstage-community/plugin-keycloak-backend [1.3.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.5...@backstage-community/plugin-keycloak-backend@1.3.6) (2023-05-30)

## @backstage-community/plugin-keycloak-backend [1.3.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.4...@backstage-community/plugin-keycloak-backend@1.3.5) (2023-05-22)

### Documentation

- **Quay:** update user doc ([#353](https://github.com/janus-idp/backstage-plugins/issues/353)) ([f8d143f](https://github.com/janus-idp/backstage-plugins/commit/f8d143f243db069e8877f6b8a053790fabe078cf))

## @backstage-community/plugin-keycloak-backend [1.3.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.3...@backstage-community/plugin-keycloak-backend@1.3.4) (2023-05-18)

### Documentation

- fix misc README issues ([#375](https://github.com/janus-idp/backstage-plugins/issues/375)) ([7ae8876](https://github.com/janus-idp/backstage-plugins/commit/7ae88760c322694b29b558bac78cbc4eb768695c))

## @backstage-community/plugin-keycloak-backend [1.3.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.2...@backstage-community/plugin-keycloak-backend@1.3.3) (2023-05-18)

### Documentation

- update plugin READMEs ([#373](https://github.com/janus-idp/backstage-plugins/issues/373)) ([478560e](https://github.com/janus-idp/backstage-plugins/commit/478560e38cceaa40d976bccf4785956ed58b5221))

## @backstage-community/plugin-keycloak-backend [1.3.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.1...@backstage-community/plugin-keycloak-backend@1.3.2) (2023-05-11)

### Documentation

- **keycloak:** update user doc ([#342](https://github.com/janus-idp/backstage-plugins/issues/342)) ([9cdba4a](https://github.com/janus-idp/backstage-plugins/commit/9cdba4a5652a1b6737ec9fd50b13b4893b51a171))

## @backstage-community/plugin-keycloak-backend [1.3.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.3.0...@backstage-community/plugin-keycloak-backend@1.3.1) (2023-05-04)

### Documentation

- review for Keycloak plugin ([#277](https://github.com/janus-idp/backstage-plugins/issues/277)) ([105fc05](https://github.com/janus-idp/backstage-plugins/commit/105fc052f817eaeb976f32a388c0f8fa0a09de89))

### Other changes

- **deps:** update all non-major dependencies ([#127](https://github.com/janus-idp/backstage-plugins/issues/127)) ([a9d359f](https://github.com/janus-idp/backstage-plugins/commit/a9d359f01448d1b9b4b4d3d9b087052fb6ff16b3))

## @backstage-community/plugin-keycloak-backend [1.3.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.2.0...@backstage-community/plugin-keycloak-backend@1.3.0) (2023-04-25)

### Features

- **keycloak:** add support for user and group pagination ([#259](https://github.com/janus-idp/backstage-plugins/issues/259)) ([b6e8a49](https://github.com/janus-idp/backstage-plugins/commit/b6e8a49497c068cb7bd5623bb3d810a5f0323e1a))

## @backstage-community/plugin-keycloak-backend [1.2.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.1.0...@backstage-community/plugin-keycloak-backend@1.2.0) (2023-04-20)

### Features

- **keycloak:** Add support for scheduler in config file ([#247](https://github.com/janus-idp/backstage-plugins/issues/247)) ([dcf345f](https://github.com/janus-idp/backstage-plugins/commit/dcf345f8f0ca27f85cb4bf158a1d223cb706bb60))

## @backstage-community/plugin-keycloak-backend [1.1.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.0.4...@backstage-community/plugin-keycloak-backend@1.1.0) (2023-04-19)

### Features

- **keycloak:** Add missing config schema ([#141](https://github.com/janus-idp/backstage-plugins/issues/141)) ([e7f30ea](https://github.com/janus-idp/backstage-plugins/commit/e7f30eaf0a3c2f8ebcd78668342dc51bb8130a5b))

## @backstage-community/plugin-keycloak-backend [1.0.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.0.3...@backstage-community/plugin-keycloak-backend@1.0.4) (2023-03-06)

### Bug Fixes

- **metadata:** adding default metadata to current plugins ([06776da](https://github.com/janus-idp/backstage-plugins/commit/06776dafdbab6d4fa85b92d5b676f65d97bbdb44)), closes [#155](https://github.com/janus-idp/backstage-plugins/issues/155) [#155](https://github.com/janus-idp/backstage-plugins/issues/155)

## @backstage-community/plugin-keycloak-backend [1.0.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.0.2...@backstage-community/plugin-keycloak-backend@1.0.3) (2023-01-25)

### Bug Fixes

- **deps:** update all non-major dependencies ([d971f33](https://github.com/janus-idp/backstage-plugins/commit/d971f33c3f79ac4ec36dfb8b579f07d8dbcef8f1))

## @backstage-community/plugin-keycloak-backend [1.0.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.0.1...@backstage-community/plugin-keycloak-backend@1.0.2) (2022-12-12)

### Bug Fixes

- **keycloak:** Downgrade to keycloak client v18 ([#46](https://github.com/janus-idp/backstage-plugins/issues/46)) ([24d40ec](https://github.com/janus-idp/backstage-plugins/commit/24d40ec26ad45681b97df16191be6ac6469a9bc6))

## @backstage-community/plugin-keycloak-backend [1.0.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-keycloak-backend@1.0.0...@backstage-community/plugin-keycloak-backend@1.0.1) (2022-12-08)

### Bug Fixes

- **deps:** update dependency @keycloak/keycloak-admin-client to v20 ([2bce9a3](https://github.com/janus-idp/backstage-plugins/commit/2bce9a3c328ed8cc694c42fec437abc2e08c6448))
- **deps:** update dependency uuid to v9 ([50e01ad](https://github.com/janus-idp/backstage-plugins/commit/50e01ad91af4de530ba16a4d3d33a9dbf86413e0))

# @backstage-community/plugin-keycloak-backend 1.0.0 (2022-12-07)

### Bug Fixes

- typo in keycloak annotations ([#9](https://github.com/janus-idp/backstage-plugins/issues/9)) ([07f99cf](https://github.com/janus-idp/backstage-plugins/commit/07f99cff02467a3a627c310d14cdb7105009a67a))

### Features

- rename and release keycloak plugin ([#7](https://github.com/janus-idp/backstage-plugins/issues/7)) ([6b5ff5c](https://github.com/janus-idp/backstage-plugins/commit/6b5ff5c3cf657ce05c6566ae2960cb0fb01fb5a9))
