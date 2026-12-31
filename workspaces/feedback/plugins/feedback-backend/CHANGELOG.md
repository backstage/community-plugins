# @backstage-community/plugin-feedback-backend

## 3.0.1

### Patch Changes

- 08479d7: Moved development and test-only Backstage packages from `dependencies` to `devDependencies`.
- d5eb96f: Removed unused React development dependencies.

## 3.0.0

### Major Changes

- 754eab7: The Jira ticket endpoint now looks up the issue linked to the stored feedback record. This limits lookups to tickets associated with feedback and returns the ticket status, assignee display name, and a single avatar URL.

  When calling `GET /:feedbackId/ticket` directly, pass the ID of an existing feedback record with a linked Jira ticket and omit the `ticketId` and `projectId` query parameters. Read `data.avatarUrl` in place of `data.avatarUrls`. The avatar URL and assignee name can be null. Upgrade the Feedback frontend and backend together.

  Update Backstage dependencies to the versions shipped with Backstage 1.57.4.

### Patch Changes

- d0d446d: Preserve feedback authorship and linked Jira tickets when editing feedback.
- 8307bf5: Updated dependency `@types/nodemailer` to `^8.0.1`.
  Updated dependency `@types/supertest` to `^7.2.1`.
  Updated dependency `@testing-library/user-event` to `^14.6.6`.
- 878d65e: Updated dependency `supertest` to `7.3.0`.
- Updated dependencies [754eab7]
  - @backstage-community/plugin-feedback-common@1.0.2

## 2.2.3

### Patch Changes

- 6ebeace: simplify getRequestToken logic for mcp actions

## 2.2.2

### Patch Changes

- 6f6ce47: refactor: Export permissions from the plugin entry point and remove the deprecated or unused feedback actions exports.

## 2.2.1

### Patch Changes

- e136701: patch: fix yarn lock state
- Updated dependencies [e136701]
  - @backstage-community/plugin-feedback-common@1.0.1

## 2.2.0

### Minor Changes

- 59725e0: Registered Model Context Protocol (MCP) actions (`list-feedbacks`, `get-feedback`, `create-feedback`, `update-feedback`, `delete-feedback`) with respective state attributes (`idempotent`, `readOnly`, `destructive`) for granular tooling safety. Secured router endpoints using Backstage permissions.

### Patch Changes

- Updated dependencies [59725e0]
  - @backstage-community/plugin-feedback-common@1.0.0

## 2.1.8

### Patch Changes

- 932f80b: Updated dependency `@types/nodemailer` to `8.0.0`.
- c120454: Updated dependency `@types/supertest` to `^7.0.0`.
- 724aa40: Updated dependency `nodemailer` to `^9.0.0`.

## 2.1.7

### Patch Changes

- 0f455fb: Updated dependency `@types/nodemailer` to `7.0.11`.
- b133c9d: Updated dependency `@types/supertest` to `^6.0.0`.
- af998b7: Updated dependency `supertest` to `7.2.2`.

## 2.1.6

### Patch Changes

- 6d3ed24: Updated dependency `supertest` to `^7.0.0`.

## 2.1.5

### Patch Changes

- 15e62c5: Updated dependency `@types/nodemailer` to `7.0.4`.

## 2.1.4

### Patch Changes

- e7c2fba: Updated dependency `@types/nodemailer` to `7.0.3`.

## 2.1.3

### Patch Changes

- b051519: Updated dependency `@types/nodemailer` to `6.4.21`.

## 2.1.2

### Patch Changes

- 08bfa95: Added optional config setting for supplying the Jira API host, to support using scoped API tokens with Jira Cloud.

## 2.1.1

### Patch Changes

- 3a38b62: Updated dependency `@types/nodemailer` to `6.4.19`.

## 2.1.0

### Minor Changes

- 351aa49: Backstage version bump to v1.41.1

## 2.0.3

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json

## 2.0.2

### Patch Changes

- f84ad73: chore: remove homepage field from package.json

## 2.0.1

### Patch Changes

- 46a3e25: - added customizations for frontend plugin
  - added new component to collect feedback
  - added httpAuth service to backend plugin

## 2.0.0

### Major Changes

- 1140bf4: **BREAKING** Removed support for the legacy backend system. Please refer to the [README](https://github.com/backstage/community-plugins/blob/main/workspaces/feedback/plugins/feedback-backend/README.md) for instructions on how to use the new backend system.

  Removed usages and references of `@backstage/backend-common`

## 1.7.11

### Patch Changes

- 4b2e17c: update backstage to 1.34.2 and replace `@spotify/prettier-config` by `@backstage/cli/config/prettier`

## 1.7.10

### Patch Changes

- 4789af2: Fixed some minor issues in feedback plugin
- ec08aec: Updated dependency `@types/nodemailer` to `6.4.17`.

## 1.7.9

### Patch Changes

- 1e170c1: Clean up api report warnings and remove unnecessary files

## 1.7.8

### Patch Changes

- a6e850f: Updated dependency `msw` to `1.3.5`.

## 1.7.7

### Patch Changes

- f9314f0: Removed `export-dynamic` script and Janus IDP cli from the build process and npm release.

## 1.7.6

### Patch Changes

- 133e87e: Backstage version bump to v1.32.2

## 1.7.5

### Patch Changes

- 639cb05: Feedback backend now supports integration to the Backstage notifications system

## 1.7.4

### Patch Changes

- 6e8c531: Backstage version bump to v1.31.1

## 1.7.3

### Patch Changes

- 2436cfa: fix typo in backend package.json
  fix typo in frontend app-config.backstage-community.yaml filename

## 1.7.2

### Patch Changes

- c5cfbd8: chore: update namespace janus-idp to backstage-community

## 1.7.1

### Patch Changes

- 4827a7f: The feedback and feedback-backend plugins from the [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins/tree/main/plugins/) repository was migrated to the community plugins, based on commit a8fe67c2. The migration was performed by following the manual migration steps outlined in the [Community Plugins CONTRIBUTING guide](https://github.com/backstage/community-plugins/blob/main/CONTRIBUTING.md#migrating-a-plugin)

### Features

- **deps:** update to backstage 1.29 ([#1900](https://github.com/janus-idp/backstage-plugins/issues/1900)) ([f53677f](https://github.com/janus-idp/backstage-plugins/commit/f53677fb02d6df43a9de98c43a9f101a6db76802))

## @janus-idp/backstage-plugin-feedback-backend [1.6.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.5.1...@janus-idp/backstage-plugin-feedback-backend@1.6.0) (2024-07-24)

### Features

- **deps:** update to backstage 1.28 ([#1891](https://github.com/janus-idp/backstage-plugins/issues/1891)) ([1ba1108](https://github.com/janus-idp/backstage-plugins/commit/1ba11088e0de60e90d138944267b83600dc446e5))

## @janus-idp/backstage-plugin-feedback-backend [1.5.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.5.0...@janus-idp/backstage-plugin-feedback-backend@1.5.1) (2024-06-19)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.1

## @janus-idp/backstage-plugin-feedback-backend [1.5.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.4.0...@janus-idp/backstage-plugin-feedback-backend@1.5.0) (2024-06-13)

### Features

- **deps:** update to backstage 1.27 ([#1683](https://github.com/janus-idp/backstage-plugins/issues/1683)) ([a14869c](https://github.com/janus-idp/backstage-plugins/commit/a14869c3f4177049cb8d6552b36c3ffd17e7997d))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.0

## @janus-idp/backstage-plugin-feedback-backend [1.4.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.10...@janus-idp/backstage-plugin-feedback-backend@1.4.0) (2024-06-13)

### Features

- **feedback:** add support for jira component ([#1813](https://github.com/janus-idp/backstage-plugins/issues/1813)) ([4afbc17](https://github.com/janus-idp/backstage-plugins/commit/4afbc171801c1351cb4a89b1884861abe531b2dc))

## @janus-idp/backstage-plugin-feedback-backend [1.3.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.9...@janus-idp/backstage-plugin-feedback-backend@1.3.10) (2024-06-13)

### Bug Fixes

- missing postversion script is several plugins and missing turbo dependency ([#1811](https://github.com/janus-idp/backstage-plugins/issues/1811)) ([4dfe4f5](https://github.com/janus-idp/backstage-plugins/commit/4dfe4f533e21e79c928c66bfd68684243912be2c))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.1

## @janus-idp/backstage-plugin-feedback-backend [1.3.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.8...@janus-idp/backstage-plugin-feedback-backend@1.3.9) (2024-06-12)

### Bug Fixes

- **feedback:** fixed feedback backend plugin crashing ([#1809](https://github.com/janus-idp/backstage-plugins/issues/1809)) ([e4a571e](https://github.com/janus-idp/backstage-plugins/commit/e4a571e737b7697a5ad96a4a43aacf29b2a2179e))

## @janus-idp/backstage-plugin-feedback-backend [1.3.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.7...@janus-idp/backstage-plugin-feedback-backend@1.3.8) (2024-06-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.0

## @janus-idp/backstage-plugin-feedback-backend [1.3.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.6...@janus-idp/backstage-plugin-feedback-backend@1.3.7) (2024-06-04)

## @janus-idp/backstage-plugin-feedback-backend [1.3.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.5...@janus-idp/backstage-plugin-feedback-backend@1.3.6) (2024-06-04)

## @janus-idp/backstage-plugin-feedback-backend [1.3.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.4...@janus-idp/backstage-plugin-feedback-backend@1.3.5) (2024-06-03)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.9.0

## @janus-idp/backstage-plugin-feedback-backend [1.3.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.3...@janus-idp/backstage-plugin-feedback-backend@1.3.4) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.10

## @janus-idp/backstage-plugin-feedback-backend [1.3.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.2...@janus-idp/backstage-plugin-feedback-backend@1.3.3) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.9

## @janus-idp/backstage-plugin-feedback-backend [1.3.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.1...@janus-idp/backstage-plugin-feedback-backend@1.3.2) (2024-05-23)

### Bug Fixes

- **deps:** upgrade devex plugins to mui v5 ([#1696](https://github.com/janus-idp/backstage-plugins/issues/1696)) ([06d9cf0](https://github.com/janus-idp/backstage-plugins/commit/06d9cf0d8c134212329eb691ac21eb78ae155c09))

## @janus-idp/backstage-plugin-feedback-backend [1.3.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.3.0...@janus-idp/backstage-plugin-feedback-backend@1.3.1) (2024-05-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.7

## @janus-idp/backstage-plugin-feedback-backend [1.3.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.2.6...@janus-idp/backstage-plugin-feedback-backend@1.3.0) (2024-05-14)

### Features

- **feedback:** use backstage auth service in backend plugin ([#1646](https://github.com/janus-idp/backstage-plugins/issues/1646)) ([7d9ee11](https://github.com/janus-idp/backstage-plugins/commit/7d9ee11d1ed0dbc1ff026de3b1e50f2888c3f542)), closes [#1626](https://github.com/janus-idp/backstage-plugins/issues/1626)

## @janus-idp/backstage-plugin-feedback-backend [1.2.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.2.5...@janus-idp/backstage-plugin-feedback-backend@1.2.6) (2024-05-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.6

## @janus-idp/backstage-plugin-feedback-backend [1.2.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.2.4...@janus-idp/backstage-plugin-feedback-backend@1.2.5) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.5

## @janus-idp/backstage-plugin-feedback-backend [1.2.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.2.3...@janus-idp/backstage-plugin-feedback-backend@1.2.4) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.4

## @janus-idp/backstage-plugin-feedback-backend [1.2.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.2.2...@janus-idp/backstage-plugin-feedback-backend@1.2.3) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.3

## @janus-idp/backstage-plugin-feedback-backend [1.2.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.2.1...@janus-idp/backstage-plugin-feedback-backend@1.2.2) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.2

## @janus-idp/backstage-plugin-feedback-backend [1.2.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.2.0...@janus-idp/backstage-plugin-feedback-backend@1.2.1) (2024-04-30)

### Bug Fixes

- **feedback:** add support for jira cloud instance ([#1582](https://github.com/janus-idp/backstage-plugins/issues/1582)) ([5425e54](https://github.com/janus-idp/backstage-plugins/commit/5425e5494c9b8301e6732f534d5ede889996342c)), closes [#1543](https://github.com/janus-idp/backstage-plugins/issues/1543)

## @janus-idp/backstage-plugin-feedback-backend [1.2.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.1.6...@janus-idp/backstage-plugin-feedback-backend@1.2.0) (2024-04-15)

### Features

- checkPluginVersion.sh bump plugins for 1.2.0 release ([#1511](https://github.com/janus-idp/backstage-plugins/issues/1511)) ([73c6588](https://github.com/janus-idp/backstage-plugins/commit/73c6588adb7e8c20907b06f2a8ef248cfd4332e4))

## @janus-idp/backstage-plugin-feedback-backend [1.1.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.1.5...@janus-idp/backstage-plugin-feedback-backend@1.1.6) (2024-04-05)

## @janus-idp/backstage-plugin-feedback-backend [1.1.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.1.4...@janus-idp/backstage-plugin-feedback-backend@1.1.5) (2024-04-03)

### Bug Fixes

- **feedback-backend:** fix the feedback url for mail and jira ([#1435](https://github.com/janus-idp/backstage-plugins/issues/1435)) ([f3564c1](https://github.com/janus-idp/backstage-plugins/commit/f3564c1b274dba8b3b5d1df8b534e7b566ff60e4))

## @janus-idp/backstage-plugin-feedback-backend [1.1.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.1.3...@janus-idp/backstage-plugin-feedback-backend@1.1.4) (2024-03-29)

## @janus-idp/backstage-plugin-feedback-backend [1.1.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.1.2...@janus-idp/backstage-plugin-feedback-backend@1.1.3) (2024-03-04)

## @janus-idp/backstage-plugin-feedback-backend [1.1.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.1.1...@janus-idp/backstage-plugin-feedback-backend@1.1.2) (2024-02-27)

## @janus-idp/backstage-plugin-feedback-backend [1.1.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.1.0...@janus-idp/backstage-plugin-feedback-backend@1.1.1) (2024-02-21)

## @janus-idp/backstage-plugin-feedback-backend [1.1.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback-backend@1.0.0...@janus-idp/backstage-plugin-feedback-backend@1.1.0) (2024-01-30)

### Features

- add new backend system support for existing backend plugins that have not been migrated over yet ([#1132](https://github.com/janus-idp/backstage-plugins/issues/1132)) ([06e16fd](https://github.com/janus-idp/backstage-plugins/commit/06e16fdcf64257dd08297cb727445d9a8a23c522))

## @janus-idp/backstage-plugin-feedback-backend 1.0.0 (2024-01-18)

### Features

- **#1019:** implemented feedback plugin ([#1045](https://github.com/janus-idp/backstage-plugins/issues/1045)) ([34c312e](https://github.com/janus-idp/backstage-plugins/commit/34c312e3c8522e81d04621abdcb174c0ecb25733)), closes [#1019](https://github.com/janus-idp/backstage-plugins/issues/1019)
