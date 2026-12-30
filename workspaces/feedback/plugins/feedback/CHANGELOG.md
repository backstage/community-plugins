# @backstage-community/plugin-feedback

## 1.9.1

### Patch Changes

- d5eb96f: Removed support for React 16 and 17 in preparation for the React 19 upgrade.

## 1.9.0

### Minor Changes

- 754eab7: Add new frontend system support for the Feedback page, catalog tab, and floating feedback button through the `@backstage-community/plugin-feedback/alpha` entry point.

  Move the Feedback pages, table, and dialogs to Backstage UI. Ensure the app loads `@backstage/ui/css/styles.css`. In the new frontend system, Feedback notifications appear as toasts that dismiss after five seconds.

  Update Backstage dependencies to the versions shipped with Backstage 1.57.4. Upgrade the Feedback frontend and backend together for linked Jira ticket details.

### Patch Changes

- 9cadb2a: Updated dependency `react-router-dom` to `^6.30.6`.
- 8307bf5: Updated dependency `@types/nodemailer` to `^8.0.1`.
  Updated dependency `@types/supertest` to `^7.2.1`.
  Updated dependency `@testing-library/user-event` to `^14.6.6`.
- Updated dependencies [754eab7]
  - @backstage-community/plugin-feedback-common@1.0.2

## 1.8.8

### Patch Changes

- e136701: patch: fix yarn lock state
- Updated dependencies [e136701]
  - @backstage-community/plugin-feedback-common@1.0.1

## 1.8.7

### Patch Changes

- 59725e0: Refactored the frontend to consume feedback constants directly from the common `@backstage-community/plugin-feedback-common` package instead of local definitions.
- Updated dependencies [59725e0]
  - @backstage-community/plugin-feedback-common@1.0.0

## 1.8.6

### Patch Changes

- 9f1486f: Updated dependency `@testing-library/jest-dom` to `6.9.1`.

## 1.8.5

### Patch Changes

- 8f94e2b: Added functionality to disable a feedback type by providing an empty list of values in the app config.

## 1.8.4

### Patch Changes

- 773c07a: Fix broken url in package.json

## 1.8.3

### Patch Changes

- 4819a06: Updated dependency `@testing-library/jest-dom` to `6.8.0`.

## 1.8.2

### Patch Changes

- 4523634: Updated dependency `@testing-library/jest-dom` to `6.7.0`.

## 1.8.1

### Patch Changes

- 6877ddc: Updated dependency `@testing-library/jest-dom` to `6.6.4`.

## 1.8.0

### Minor Changes

- 351aa49: Backstage version bump to v1.41.1

### Patch Changes

- 57f1bd7: remove devDependency on `@redhat-developer/red-hat-developer-hub-theme`

## 1.7.4

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json

## 1.7.3

### Patch Changes

- f84ad73: chore: remove homepage field from package.json

## 1.7.2

### Patch Changes

- 1a5c83c: reset fields after submitting feedback

## 1.7.1

### Patch Changes

- 32135b8: Updated dependency `@testing-library/user-event` to `14.6.1`.

## 1.7.0

### Minor Changes

- 46a3e25: - added customizations for frontend plugin
  - added new component to collect feedback
  - added httpAuth service to backend plugin

## 1.6.15

### Patch Changes

- f34426f: fixed newline characters causing error in summary field

## 1.6.14

### Patch Changes

- 4b2e17c: update backstage to 1.34.2 and replace `@spotify/prettier-config` by `@backstage/cli/config/prettier`

## 1.6.13

### Patch Changes

- 4789af2: Fixed some minor issues in feedback plugin
- 350250c: Updated dependency `@testing-library/jest-dom` to `6.6.3`.

## 1.6.12

### Patch Changes

- 3d5311f: Updated dependency `@redhat-developer/red-hat-developer-hub-theme` to `0.4.0`.

## 1.6.11

### Patch Changes

- 1e170c1: Clean up api report warnings and remove unnecessary files

## 1.6.10

### Patch Changes

- a6e850f: Updated dependency `msw` to `1.3.5`.

## 1.6.9

### Patch Changes

- f9314f0: Removed `export-dynamic` script and Janus IDP cli from the build process and npm release.

## 1.6.8

### Patch Changes

- 8d37fb7: update theme handling for light and dark mode

## 1.6.7

### Patch Changes

- 133e87e: Backstage version bump to v1.32.2

## 1.6.6

### Patch Changes

- ee94c55: Updated dependency `@redhat-developer/red-hat-developer-hub-theme` to `0.2.0`.

## 1.6.5

### Patch Changes

- 6e8c531: Backstage version bump to v1.31.1

## 1.6.4

### Patch Changes

- 808ba0b: chore(docs-update) update Feedback Plugin README.md file to include EntityFeedbackPage component

## 1.6.3

### Patch Changes

- 2436cfa: fix typo in backend package.json
  fix typo in frontend app-config.backstage-community.yaml filename

## 1.6.2

### Patch Changes

- c5cfbd8: chore: update namespace janus-idp to backstage-community

## 1.6.1

### Patch Changes

- 4827a7f: The feedback and feedback-backend plugins from the [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins/tree/main/plugins/) repository was migrated to the community plugins, based on commit a8fe67c2. The migration was performed by following the manual migration steps outlined in the [Community Plugins CONTRIBUTING guide](https://github.com/backstage/community-plugins/blob/main/CONTRIBUTING.md#migrating-a-plugin)

### Features

- **deps:** update to backstage 1.29 ([#1900](https://github.com/janus-idp/backstage-plugins/issues/1900)) ([f53677f](https://github.com/janus-idp/backstage-plugins/commit/f53677fb02d6df43a9de98c43a9f101a6db76802))

## @janus-idp/backstage-plugin-feedback [1.5.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.4.2...@janus-idp/backstage-plugin-feedback@1.5.0) (2024-07-24)

### Features

- **deps:** update to backstage 1.28 ([#1891](https://github.com/janus-idp/backstage-plugins/issues/1891)) ([1ba1108](https://github.com/janus-idp/backstage-plugins/commit/1ba11088e0de60e90d138944267b83600dc446e5))

## @janus-idp/backstage-plugin-feedback [1.4.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.4.1...@janus-idp/backstage-plugin-feedback@1.4.2) (2024-07-05)

### Bug Fixes

- **feedback:** fixed feedback creation ([#1863](https://github.com/janus-idp/backstage-plugins/issues/1863)) ([eb2f3ac](https://github.com/janus-idp/backstage-plugins/commit/eb2f3ac372e92e2537a46aab71c4ced6480d71ec))

## @janus-idp/backstage-plugin-feedback [1.4.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.4.0...@janus-idp/backstage-plugin-feedback@1.4.1) (2024-06-19)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.1

## @janus-idp/backstage-plugin-feedback [1.4.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.13...@janus-idp/backstage-plugin-feedback@1.4.0) (2024-06-13)

### Features

- **deps:** update to backstage 1.27 ([#1683](https://github.com/janus-idp/backstage-plugins/issues/1683)) ([a14869c](https://github.com/janus-idp/backstage-plugins/commit/a14869c3f4177049cb8d6552b36c3ffd17e7997d))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.0

## @janus-idp/backstage-plugin-feedback [1.3.13](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.12...@janus-idp/backstage-plugin-feedback@1.3.13) (2024-06-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.1

## @janus-idp/backstage-plugin-feedback [1.3.12](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.11...@janus-idp/backstage-plugin-feedback@1.3.12) (2024-06-07)

### Bug Fixes

- **feedback:** update EntityPage component ([#1798](https://github.com/janus-idp/backstage-plugins/issues/1798)) ([f5b04b5](https://github.com/janus-idp/backstage-plugins/commit/f5b04b5f5431cb6c710613b699ee81c9fec6d10d))

## @janus-idp/backstage-plugin-feedback [1.3.11](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.10...@janus-idp/backstage-plugin-feedback@1.3.11) (2024-06-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.0

## @janus-idp/backstage-plugin-feedback [1.3.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.9...@janus-idp/backstage-plugin-feedback@1.3.10) (2024-06-04)

## @janus-idp/backstage-plugin-feedback [1.3.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.8...@janus-idp/backstage-plugin-feedback@1.3.9) (2024-06-04)

## @janus-idp/backstage-plugin-feedback [1.3.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.7...@janus-idp/backstage-plugin-feedback@1.3.8) (2024-06-03)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.9.0

## @janus-idp/backstage-plugin-feedback [1.3.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.6...@janus-idp/backstage-plugin-feedback@1.3.7) (2024-05-31)

## @janus-idp/backstage-plugin-feedback [1.3.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.5...@janus-idp/backstage-plugin-feedback@1.3.6) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.10

## @janus-idp/backstage-plugin-feedback [1.3.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.4...@janus-idp/backstage-plugin-feedback@1.3.5) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.9

## @janus-idp/backstage-plugin-feedback [1.3.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.3...@janus-idp/backstage-plugin-feedback@1.3.4) (2024-05-28)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.8

## @janus-idp/backstage-plugin-feedback [1.3.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.2...@janus-idp/backstage-plugin-feedback@1.3.3) (2024-05-23)

### Bug Fixes

- **deps:** upgrade devex plugins to mui v5 ([#1696](https://github.com/janus-idp/backstage-plugins/issues/1696)) ([06d9cf0](https://github.com/janus-idp/backstage-plugins/commit/06d9cf0d8c134212329eb691ac21eb78ae155c09))

## @janus-idp/backstage-plugin-feedback [1.3.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.1...@janus-idp/backstage-plugin-feedback@1.3.2) (2024-05-16)

## @janus-idp/backstage-plugin-feedback [1.3.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.3.0...@janus-idp/backstage-plugin-feedback@1.3.1) (2024-05-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.7

## @janus-idp/backstage-plugin-feedback [1.3.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.2.0...@janus-idp/backstage-plugin-feedback@1.3.0) (2024-05-14)

### Features

- **deps:** use RHDH themes in the backstage app and dev pages ([#1480](https://github.com/janus-idp/backstage-plugins/issues/1480)) ([8263bf0](https://github.com/janus-idp/backstage-plugins/commit/8263bf099736cbb0d0f2316082d338ba81fa6927))

## @janus-idp/backstage-plugin-feedback [1.2.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.1.7...@janus-idp/backstage-plugin-feedback@1.2.0) (2024-05-14)

### Features

- **feedback:** use backstage auth service in backend plugin ([#1646](https://github.com/janus-idp/backstage-plugins/issues/1646)) ([7d9ee11](https://github.com/janus-idp/backstage-plugins/commit/7d9ee11d1ed0dbc1ff026de3b1e50f2888c3f542)), closes [#1626](https://github.com/janus-idp/backstage-plugins/issues/1626)

## @janus-idp/backstage-plugin-feedback [1.1.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.1.6...@janus-idp/backstage-plugin-feedback@1.1.7) (2024-05-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.6

## @janus-idp/backstage-plugin-feedback [1.1.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.1.5...@janus-idp/backstage-plugin-feedback@1.1.6) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.5

## @janus-idp/backstage-plugin-feedback [1.1.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.1.4...@janus-idp/backstage-plugin-feedback@1.1.5) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.4

## @janus-idp/backstage-plugin-feedback [1.1.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.1.3...@janus-idp/backstage-plugin-feedback@1.1.4) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.3

## @janus-idp/backstage-plugin-feedback [1.1.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.1.2...@janus-idp/backstage-plugin-feedback@1.1.3) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.2

## @janus-idp/backstage-plugin-feedback [1.1.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.1.1...@janus-idp/backstage-plugin-feedback@1.1.2) (2024-04-30)

### Bug Fixes

- **feedback:** add support for jira cloud instance ([#1582](https://github.com/janus-idp/backstage-plugins/issues/1582)) ([5425e54](https://github.com/janus-idp/backstage-plugins/commit/5425e5494c9b8301e6732f534d5ede889996342c)), closes [#1543](https://github.com/janus-idp/backstage-plugins/issues/1543)

## @janus-idp/backstage-plugin-feedback [1.1.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.1.0...@janus-idp/backstage-plugin-feedback@1.1.1) (2024-04-15)

### Bug Fixes

- **feedback-docs:** move out collapsed screenshots ([#1496](https://github.com/janus-idp/backstage-plugins/issues/1496)) ([562364d](https://github.com/janus-idp/backstage-plugins/commit/562364d80633178302fc2f9e759465cea482ce8a)), closes [#discussion_r1560988756](https://github.com/janus-idp/backstage-plugins/issues/discussion_r1560988756)

## @janus-idp/backstage-plugin-feedback [1.1.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.0.3...@janus-idp/backstage-plugin-feedback@1.1.0) (2024-04-09)

### Features

- **feedback:** add capture events in feedback plugin ([#1472](https://github.com/janus-idp/backstage-plugins/issues/1472)) ([36a12e3](https://github.com/janus-idp/backstage-plugins/commit/36a12e332cb9d75bd367004948116697af9ff885))

## @janus-idp/backstage-plugin-feedback [1.0.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.0.2...@janus-idp/backstage-plugin-feedback@1.0.3) (2024-04-05)

## @janus-idp/backstage-plugin-feedback [1.0.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.0.1...@janus-idp/backstage-plugin-feedback@1.0.2) (2024-03-29)

## @janus-idp/backstage-plugin-feedback [1.0.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-feedback@1.0.0...@janus-idp/backstage-plugin-feedback@1.0.1) (2024-02-21)

## @janus-idp/backstage-plugin-feedback 1.0.0 (2024-01-18)

### Features

- **#1019:** implemented feedback plugin ([#1045](https://github.com/janus-idp/backstage-plugins/issues/1045)) ([34c312e](https://github.com/janus-idp/backstage-plugins/commit/34c312e3c8522e81d04621abdcb174c0ecb25733)), closes [#1019](https://github.com/janus-idp/backstage-plugins/issues/1019)
