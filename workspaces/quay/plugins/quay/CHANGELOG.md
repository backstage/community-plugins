# @backstage-community/plugin-quay

## 1.41.1

### Patch Changes

- 2c3d50a: Add German, Spanish, French, Italian, and Japanese translations.
- 2c3d50a: The entity tab title in the new frontend system can now be translated. A new translation ref is exported for this.

## 1.41.0

### Minor Changes

- de66383: Backstage version bump to v1.58.0

### Patch Changes

- f37f3e0: Updated dependency `@playwright/test` to `1.66.0`.
- dafba62: Updated dependency `@playwright/test` to `1.66.1`.
- Updated dependencies [de66383]
  - @backstage-community/plugin-quay-common@1.26.0

## 1.40.0

### Minor Changes

- fa14d51: Migrate repository and tag detail tables from the Material UI-based Table in `@backstage/core-components` to the Backstage UI `Table` component, and wrap the views in `EntityInfoCard` so they align with Backstage UI Cards.
- fa14d51: Backstage version bump to v1.57.4

### Patch Changes

- 534f42d: Declared `@types/react` as an optional peer dependency because the published types use React types, and added the missing `@backstage/plugin-permission-common` dependency that `@backstage-community/plugin-quay-common` requires as a peer. Removed the unused `@backstage/theme` dependency, which required `@material-ui/core` as a peer. This fixes type errors and missing peer dependencies with package managers that don't hoist dependencies, such as pnpm.
- Updated dependencies [534f42d]
- Updated dependencies [fa14d51]
  - @backstage-community/plugin-quay-common@1.25.0

## 1.39.0

### Minor Changes

- c5dc2b0: Backstage version bump to v1.56.2

### Patch Changes

- 37d664e: Updated dependency `@playwright/test` to `1.65.0`.
- 028bee3: Updated dependency `@playwright/test` to `1.64.0`.
  Updated dependency `start-server-and-test` to `3.0.13`.
- 5ad0a7c: Updated dependency `@playwright/test` to `1.65.1`.
- 86762ee: Updated dependency `@playwright/test` to `1.64.1`.
- Updated dependencies [c5dc2b0]
  - @backstage-community/plugin-quay-common@1.24.0

## 1.38.3

### Patch Changes

- 986f0d0: Limited `@remixicon/react` dependency to versions below 4.9.0 due to a license change in that release.

## 1.38.2

### Patch Changes

- cc80d00: Assign the Quay entity content to the development group.

## 1.38.1

### Patch Changes

- 20e651a: Updated dependency `@playwright/test` to `1.63.0`.
- de33bfd: Backstage version bump to v1.54.7
- Updated dependencies [de33bfd]
  - @backstage-community/plugin-quay-common@1.23.1

## 1.38.0

### Minor Changes

- 2f52648: Backstage version bump to v1.54.6

### Patch Changes

- d68f5f9: Updated dependency `start-server-and-test` to `3.0.12`.
- 7eee6b2: Updated dependency `@remixicon/react` to `<4.10.0`.
  Updated dependency `@playwright/test` to `1.62.1`.
- Updated dependencies [2f52648]
  - @backstage-community/plugin-quay-common@1.23.0

## 1.37.2

### Patch Changes

- 9e957a4: Added contributor guides and a local scaffolder `dev/` harness. Strengthened automated tests for backend plugin mount, router validation, shared permission contracts, and `quay:create-repository` registration.
- Updated dependencies [9e957a4]
  - @backstage-community/plugin-quay-common@1.22.1

## 1.37.1

### Patch Changes

- f3536fd: Fixed nested interactive controls accessibility violation in tag and security scan tables by disabling column dragging

## 1.37.0

### Minor Changes

- 07a0064: Migrate Quay plugin to the new frontend system (NFS). Legacy (OFS) exports remain available from the main entry point.

### Patch Changes

- 6622075: Updated dependency `@playwright/test` to `1.61.1`.
- dc80f66: Updated dependency `start-server-and-test` to `3.0.11`.

## 1.36.0

### Minor Changes

- 03eff44: Backstage version bump to v1.52.0

### Patch Changes

- Updated dependencies [03eff44]
  - @backstage-community/plugin-quay-common@1.22.0

## 1.35.0

### Minor Changes

- c58c3c0: Migrated the Quay plugin and dev app from Material UI to Backstage UI (BUI). Replaced `@material-ui/*` with `@backstage/ui` components and `@remixicon/react` icons. Removed direct MUI dependencies; no breaking API changes to plugin exports.

  **Note for consuming apps:** import `@backstage/ui/css/styles.css` in your app entry point if it is not already included.

## 1.34.0

### Minor Changes

- d4e8668: Backstage version bump to v1.51.0

### Patch Changes

- Updated dependencies [d4e8668]
  - @backstage-community/plugin-quay-common@1.21.0

## 1.33.0

### Minor Changes

- 07b8314: Backstage version bump to v1.50.4

### Patch Changes

- Updated dependencies [07b8314]
  - @backstage-community/plugin-quay-common@1.20.0

## 1.32.1

### Patch Changes

- a63b0b6: Updated dependency `start-server-and-test` to `3.0.2`.

## 1.32.0

### Minor Changes

- cfd52e1: Backstage version bump to v1.49.2

### Patch Changes

- Updated dependencies [cfd52e1]
  - @backstage-community/plugin-quay-common@1.19.0

## 1.31.2

### Patch Changes

- 0467b33: Updated dependency `@testing-library/react` to `^16.0.0`.
  Updated dependency `@testing-library/dom` to `10.4.1`.
  Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- 46068bd: Backstage version bump to v1.48.5
- Updated dependencies [46068bd]
  - @backstage-community/plugin-quay-common@1.18.1

## 1.31.1

### Patch Changes

- da31305: Updated dependency `filesize` to `^11.0.0`.
- d22bce2: Updated dependency `start-server-and-test` to `2.1.5`.

## 1.31.0

### Minor Changes

- c9adc64: Backstage version bump to v1.48.4

### Patch Changes

- Updated dependencies [c9adc64]
  - @backstage-community/plugin-quay-common@1.18.0

## 1.30.1

### Patch Changes

- f4d1bd1: Removed unused dependencies
- Updated dependencies [f4d1bd1]
  - @backstage-community/plugin-quay-common@1.17.1

## 1.30.0

### Minor Changes

- c4a2eb9: Backstage version bump to v1.47.2

### Patch Changes

- 658c2c9: Updated dependency `start-server-and-test` to `2.1.3`.
- Updated dependencies [c4a2eb9]
  - @backstage-community/plugin-quay-common@1.17.0

## 1.29.0

### Minor Changes

- c89d117: Backstage version bump to v1.46.2

### Patch Changes

- Updated dependencies [c89d117]
  - @backstage-community/plugin-quay-common@1.16.0

## 1.28.1

### Patch Changes

- 6fbecf3: fix inconsistent date rendering in quay repository table
- 699c87f: Updated dependency `cross-fetch` to `4.1.0`.

## 1.28.0

### Minor Changes

- 482a213: Backstage version bump to v1.45.3

### Patch Changes

- Updated dependencies [482a213]
  - @backstage-community/plugin-quay-common@1.15.0

## 1.27.0

### Minor Changes

- 40d312e: **BREAKING**: Added support for multiple Quay instances. Backend plugin routes now require an `:instance-name` parameter to support multiple Quay instances:

  - `/repository/:org/:repo/tag` → `/:instanceName/repository/:org/:repo/tag`
  - `/repository/:org/:repo/manifest/{digest}` → `/:instanceName/repository/:org/:repo/manifest/{digest}`
  - `/repository/:org/:repo/manifest/{digest}/labels` → `/:instanceName/repository/:org/:repo/manifest/{digest}/labels`
  - `/repository/:org/:repo/manifest/{digest}/security` → `/instanceName/repository/:org/:repo/manifest/{digest}/security`

### Patch Changes

- Updated dependencies [40d312e]
  - @backstage-community/plugin-quay-common@1.14.0

## 1.26.0

### Minor Changes

- 54a1b43: Backstage version bump to v1.44.0

### Patch Changes

- Updated dependencies [54a1b43]
  - @backstage-community/plugin-quay-common@1.13.0

## 1.25.0

### Minor Changes

- 5c7023b: Backstage version bump to v1.43.2

### Patch Changes

- 9ffcad1: Updated dependency `start-server-and-test` to `2.1.2`.
- Updated dependencies [5c7023b]
  - @backstage-community/plugin-quay-common@1.12.0

## 1.24.0

### Minor Changes

- f1dab24: Backstage version bump to v1.42.3

### Patch Changes

- Updated dependencies [f1dab24]
  - @backstage-community/plugin-quay-common@1.11.0

## 1.23.2

### Patch Changes

- 4b2569f: Updated dependency `start-server-and-test` to `2.0.13`.

## 1.23.1

### Patch Changes

- d942f33: remove product theme from dev dependencies and dev app

## 1.23.0

### Minor Changes

- 78bb7a9: Backstage version bump to v1.41.1

### Patch Changes

- Updated dependencies [78bb7a9]
  - @backstage-community/plugin-quay-common@1.10.0

## 1.22.1

### Patch Changes

- 19fe3ed: Aligned `formatDate` utility with `ADR012 using Luxon`.

## 1.22.0

### Minor Changes

- 0341770: Add more context for debugging access issues with Quay

## 1.21.1

### Patch Changes

- 042cea7: Replaced internal usage of `formatByteSize` with a local implementation using the `filesize` library, matching the original output format.
- 6a59fcf: remove support and lifecycle keywords in package.json
- Updated dependencies [6a59fcf]
  - @backstage-community/plugin-quay-common@1.9.1

## 1.21.0

### Minor Changes

- 279c9ba: Backstage version bump to v1.39.1

### Patch Changes

- Updated dependencies [279c9ba]
  - @backstage-community/plugin-quay-common@1.9.0

## 1.20.3

### Patch Changes

- 7d6d70f: Updated dependency `start-server-and-test` to `2.0.12`.

## 1.20.2

### Patch Changes

- 1d7aaba: Update supported version metadata to 1.38.1
- Updated dependencies [1d7aaba]
  - @backstage-community/plugin-quay-common@1.8.1

## 1.20.1

### Patch Changes

- fa53ba5: Updated dependency `@playwright/test` to `1.52.0`.

## 1.20.0

### Minor Changes

- e172aba: Bump backstage version to v1.38.1

### Patch Changes

- Updated dependencies [e172aba]
  - @backstage-community/plugin-quay-common@1.8.0

## 1.19.2

### Patch Changes

- 16c57cc: chore: Remove usage of @spotify/prettier-config
- Updated dependencies [16c57cc]
  - @backstage-community/plugin-quay-common@1.7.2

## 1.19.1

### Patch Changes

- f84ad73: chore: remove homepage field from package.json
- 3bd5e99: remove unused dependencies: @types/node
- c31699d: Updated dependency `@playwright/test` to `1.51.1`.
- f16f56e: Updated dependency `start-server-and-test` to `2.0.11`.
- 61cf479: Fixed a bug where link to Quay repository was not displayed when `@backstage-community/plugin-quay-backend` was used with key `quay.apiUrl`
- Updated dependencies [f84ad73]
  - @backstage-community/plugin-quay-common@1.7.1

## 1.19.0

### Minor Changes

- 110b103: Add scalprum configuration for generating OCI artifacts
- 1f3ea2f: Backstage version bump to v1.36.1

### Patch Changes

- 973a5ef: remove prettier from devDevpendencies
- c222ea4: Updated dependency `@playwright/test` to `1.51.0`.
- Updated dependencies [973a5ef]
- Updated dependencies [1f3ea2f]
  - @backstage-community/plugin-quay-common@1.7.0

## 1.18.1

### Patch Changes

- 3e35324: Updated dependency `start-server-and-test` to `2.0.10`.

## 1.18.0

### Minor Changes

- a7730fc: Update shared react library @janus-idp/shared-react to version 2.16.0 with newer @kubernetes/client-node@1.0.0-rc7.

## 1.17.0

### Minor Changes

- e541edd: Adds a new quay-backend plugin and updates the frontend quay plugin to use this new backend.
- e541edd: Add a quay-backend plugin to query the quay.io API
- 4a04fa7: Update documentation on the Proxy and new Quay backend functionality

### Patch Changes

- Updated dependencies [e541edd]
- Updated dependencies [e541edd]
  - @backstage-community/plugin-quay-common@1.6.0

## 1.16.0

### Minor Changes

- 7226329: Backstage version bump to v1.35.0

### Patch Changes

- Updated dependencies [7226329]
  - @backstage-community/plugin-quay-common@1.5.0

## 1.15.0

### Minor Changes

- 7daf65a: Backstage version bump to v1.34.2

### Patch Changes

- 0f5c451: Updated dependency `prettier` to `3.4.2`.
- 064b809: Updated dependency `start-server-and-test` to `2.0.9`.
- 18f9d9d: Updated dependency `@types/node` to `18.19.68`.
- 4eef4d1: Updated dependency `@playwright/test` to `1.49.1`.
- Updated dependencies [0f5c451]
- Updated dependencies [7daf65a]
  - @backstage-community/plugin-quay-common@1.4.0

## 1.14.6

### Patch Changes

- 1af220c: Clean up api report warnings and remove unnecessary files
- aa02f04: Updated dependency `@playwright/test` to `1.49.0`.
- Updated dependencies [1af220c]
  - @backstage-community/plugin-quay-common@1.3.4

## 1.14.5

### Patch Changes

- 41a3d82: Updated dependency `@playwright/test` to `1.48.2`.

## 1.14.4

### Patch Changes

- a6e850f: Updated dependency `msw` to `1.3.5`.

## 1.14.3

### Patch Changes

- Updated dependencies [8c4c579]
  - @backstage-community/plugin-quay-common@1.3.3

## 1.14.2

### Patch Changes

- 00c79ed: Migrated from [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins).
- Updated dependencies [00c79ed]
  - @backstage-community/plugin-quay-common@1.3.2

## 1.14.1

### Patch Changes

- 0e6bfd3: feat: update Backstage to the latest version

  Update to Backstage 1.32.5

- Updated dependencies [0e6bfd3]
  - @janus-idp/shared-react@2.13.1
  - @backstage-community/plugin-quay-common@1.3.1

## 1.14.0

### Minor Changes

- 8244f28: chore(deps): update to backstage 1.32

### Patch Changes

- Updated dependencies [8244f28]
  - @janus-idp/shared-react@2.13.0
  - @backstage-community/plugin-quay-common@1.3.0

## 1.13.1

### Patch Changes

- 7342e9b: chore: remove @janus-idp/cli dep and relink local packages

  This update removes `@janus-idp/cli` from all plugins, as it’s no longer necessary. Additionally, packages are now correctly linked with a specified version.

## 1.13.0

### Minor Changes

- d9551ae: feat(deps): update to backstage 1.31

### Patch Changes

- d9551ae: Change local package references to a `*`
- d9551ae: pin the @janus-idp/cli package
- d9551ae: upgrade to yarn v3
- Updated dependencies [d9551ae]
- Updated dependencies [d9551ae]
- Updated dependencies [d9551ae]
- Updated dependencies [d9551ae]
  - @janus-idp/shared-react@2.12.0
  - @backstage-community/plugin-quay-common@1.2.0

* **@janus-idp/cli:** upgraded to 1.15.2

### Dependencies

- **@janus-idp/cli:** upgraded to 1.15.1

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.11.1
- **@janus-idp/cli:** upgraded to 1.15.0

### Dependencies

- **@backstage-community/plugin-quay-common:** upgraded to 1.1.0
- **@janus-idp/shared-react:** upgraded to 2.11.0
- **@janus-idp/cli:** upgraded to 1.14.0

### Dependencies

- **@janus-idp/cli:** upgraded to 1.13.2

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.3

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.2

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.1

### Dependencies

- **@janus-idp/cli:** upgraded to 1.13.1

### Dependencies

- **@backstage-community/plugin-quay-common:** upgraded to 1.0.2

### Dependencies

- **@backstage-community/plugin-quay-common:** upgraded to 1.0.0

## @backstage-community/plugin-quay [1.10.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.10.1...@backstage-community/plugin-quay@1.10.2) (2024-08-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.0

## @backstage-community/plugin-quay [1.10.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.10.0...@backstage-community/plugin-quay@1.10.1) (2024-07-26)

### Documentation

- **quay:** add documentation for the new credential settings in proxy backend ([#1902](https://github.com/janus-idp/backstage-plugins/issues/1902)) ([e04d231](https://github.com/janus-idp/backstage-plugins/commit/e04d2310efe40da60a7b5c314ca6051ccdae99ba))

## @backstage-community/plugin-quay [1.10.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.9.0...@backstage-community/plugin-quay@1.10.0) (2024-07-26)

### Features

- **deps:** update to backstage 1.29 ([#1900](https://github.com/janus-idp/backstage-plugins/issues/1900)) ([f53677f](https://github.com/janus-idp/backstage-plugins/commit/f53677fb02d6df43a9de98c43a9f101a6db76802))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.9.0

## @backstage-community/plugin-quay [1.9.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.8.2...@backstage-community/plugin-quay@1.9.0) (2024-07-24)

### Features

- **deps:** update to backstage 1.28 ([#1891](https://github.com/janus-idp/backstage-plugins/issues/1891)) ([1ba1108](https://github.com/janus-idp/backstage-plugins/commit/1ba11088e0de60e90d138944267b83600dc446e5))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.8.0

## @backstage-community/plugin-quay [1.8.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.8.1...@backstage-community/plugin-quay@1.8.2) (2024-07-17)

### Bug Fixes

- **quay:** add mock data to quay dev mode tests ([#1860](https://github.com/janus-idp/backstage-plugins/issues/1860)) ([cbfcc49](https://github.com/janus-idp/backstage-plugins/commit/cbfcc4995f57d276abab4896efe8729761eff22f))

## @backstage-community/plugin-quay [1.8.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.8.0...@backstage-community/plugin-quay@1.8.1) (2024-06-19)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.7.1
- **@janus-idp/cli:** upgraded to 1.11.1

## @backstage-community/plugin-quay [1.8.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.10...@backstage-community/plugin-quay@1.8.0) (2024-06-13)

### Features

- **deps:** update to backstage 1.27 ([#1683](https://github.com/janus-idp/backstage-plugins/issues/1683)) ([a14869c](https://github.com/janus-idp/backstage-plugins/commit/a14869c3f4177049cb8d6552b36c3ffd17e7997d))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.7.0
- **@janus-idp/cli:** upgraded to 1.11.0

## @backstage-community/plugin-quay [1.7.10](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.9...@backstage-community/plugin-quay@1.7.10) (2024-06-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.1

## @backstage-community/plugin-quay [1.7.9](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.8...@backstage-community/plugin-quay@1.7.9) (2024-06-10)

## @backstage-community/plugin-quay [1.7.8](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.7...@backstage-community/plugin-quay@1.7.8) (2024-06-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.0

## @backstage-community/plugin-quay [1.7.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.6...@backstage-community/plugin-quay@1.7.7) (2024-06-04)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.4

## @backstage-community/plugin-quay [1.7.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.5...@backstage-community/plugin-quay@1.7.6) (2024-06-03)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.9.0

## @backstage-community/plugin-quay [1.7.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.4...@backstage-community/plugin-quay@1.7.5) (2024-05-31)

## @backstage-community/plugin-quay [1.7.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.3...@backstage-community/plugin-quay@1.7.4) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.10

## @backstage-community/plugin-quay [1.7.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.2...@backstage-community/plugin-quay@1.7.3) (2024-05-29)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.3
- **@janus-idp/cli:** upgraded to 1.8.9

## @backstage-community/plugin-quay [1.7.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.1...@backstage-community/plugin-quay@1.7.2) (2024-05-17)

### Bug Fixes

- **quay:** remove unuseful link ([#1692](https://github.com/janus-idp/backstage-plugins/issues/1692)) ([ae27d91](https://github.com/janus-idp/backstage-plugins/commit/ae27d919a312f66d592bc5a48837f78e82302903))

## @backstage-community/plugin-quay [1.7.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.7.0...@backstage-community/plugin-quay@1.7.1) (2024-05-16)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.2
- **@janus-idp/cli:** upgraded to 1.8.7

## @backstage-community/plugin-quay [1.7.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.6.7...@backstage-community/plugin-quay@1.7.0) (2024-05-14)

### Features

- **deps:** use RHDH themes in the backstage app and dev pages ([#1480](https://github.com/janus-idp/backstage-plugins/issues/1480)) ([8263bf0](https://github.com/janus-idp/backstage-plugins/commit/8263bf099736cbb0d0f2316082d338ba81fa6927))

## @backstage-community/plugin-quay [1.6.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.6.6...@backstage-community/plugin-quay@1.6.7) (2024-05-09)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.1
- **@janus-idp/cli:** upgraded to 1.8.6

## @backstage-community/plugin-quay [1.6.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.6.5...@backstage-community/plugin-quay@1.6.6) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.5

## @backstage-community/plugin-quay [1.6.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.6.4...@backstage-community/plugin-quay@1.6.5) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.4

## @backstage-community/plugin-quay [1.6.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.6.3...@backstage-community/plugin-quay@1.6.4) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.3

## @backstage-community/plugin-quay [1.6.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.6.2...@backstage-community/plugin-quay@1.6.3) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.2

## @backstage-community/plugin-quay [1.6.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.6.1...@backstage-community/plugin-quay@1.6.2) (2024-04-30)

### Bug Fixes

- **ui:** remove extra inline style ([#1548](https://github.com/janus-idp/backstage-plugins/issues/1548)) ([4f38030](https://github.com/janus-idp/backstage-plugins/commit/4f3803068f9b5e3007d85feaf7fb12e837ce09d5))

## @backstage-community/plugin-quay [1.6.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.6.0...@backstage-community/plugin-quay@1.6.1) (2024-04-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.1

## @backstage-community/plugin-quay [1.6.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.17...@backstage-community/plugin-quay@1.6.0) (2024-04-15)

### Features

- checkPluginVersion.sh bump plugins for 1.2.0 release ([#1511](https://github.com/janus-idp/backstage-plugins/issues/1511)) ([73c6588](https://github.com/janus-idp/backstage-plugins/commit/73c6588adb7e8c20907b06f2a8ef248cfd4332e4))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.0
- **@janus-idp/cli:** upgraded to 1.8.0

## @backstage-community/plugin-quay [1.5.17](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.16...@backstage-community/plugin-quay@1.5.17) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.10

## @backstage-community/plugin-quay [1.5.16](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.15...@backstage-community/plugin-quay@1.5.16) (2024-04-09)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.5

## @backstage-community/plugin-quay [1.5.15](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.14...@backstage-community/plugin-quay@1.5.15) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.9

## @backstage-community/plugin-quay [1.5.14](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.13...@backstage-community/plugin-quay@1.5.14) (2024-04-08)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.4

## @backstage-community/plugin-quay [1.5.13](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.12...@backstage-community/plugin-quay@1.5.13) (2024-04-05)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.4
- **@janus-idp/cli:** upgraded to 1.7.8

## @backstage-community/plugin-quay [1.5.12](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.11...@backstage-community/plugin-quay@1.5.12) (2024-04-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.7

## @backstage-community/plugin-quay [1.5.11](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.10...@backstage-community/plugin-quay@1.5.11) (2024-03-29)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.3
- **@janus-idp/cli:** upgraded to 1.7.6

## @backstage-community/plugin-quay [1.5.10](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.9...@backstage-community/plugin-quay@1.5.10) (2024-03-26)

### Bug Fixes

- **quay:** add queued status for tags waiting for scan ([#1400](https://github.com/janus-idp/backstage-plugins/issues/1400)) ([ef37ae1](https://github.com/janus-idp/backstage-plugins/commit/ef37ae10727a3d0ba3dd5e02f2048fad79f63157))

## @backstage-community/plugin-quay [1.5.9](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.8...@backstage-community/plugin-quay@1.5.9) (2024-03-04)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.5

## @backstage-community/plugin-quay [1.5.8](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.7...@backstage-community/plugin-quay@1.5.8) (2024-02-27)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.4

## @backstage-community/plugin-quay [1.5.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.6...@backstage-community/plugin-quay@1.5.7) (2024-02-26)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.3

## @backstage-community/plugin-quay [1.5.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.5...@backstage-community/plugin-quay@1.5.6) (2024-02-21)

### Other changes

- **quay:** add first playwright tests ([#1201](https://github.com/janus-idp/backstage-plugins/issues/1201)) ([a7e936d](https://github.com/janus-idp/backstage-plugins/commit/a7e936d88e0c21f2948cb4f46da491ec878f4c9b))
- **tekton:** add playwright tests for the plugin ([#1228](https://github.com/janus-idp/backstage-plugins/issues/1228)) ([705afc2](https://github.com/janus-idp/backstage-plugins/commit/705afc2892839f39a8cbad39f51c959aa3ac4c8a))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.2
- **@janus-idp/cli:** upgraded to 1.7.2

## @backstage-community/plugin-quay [1.5.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.4...@backstage-community/plugin-quay@1.5.5) (2024-02-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.1

## @backstage-community/plugin-quay [1.5.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.3...@backstage-community/plugin-quay@1.5.4) (2024-02-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.1

## @backstage-community/plugin-quay [1.5.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.2...@backstage-community/plugin-quay@1.5.3) (2024-01-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.0

## @backstage-community/plugin-quay [1.5.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.1...@backstage-community/plugin-quay@1.5.2) (2024-01-30)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.0

## @backstage-community/plugin-quay [1.5.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.5.0...@backstage-community/plugin-quay@1.5.1) (2024-01-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.6.0

## @backstage-community/plugin-quay [1.5.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.21...@backstage-community/plugin-quay@1.5.0) (2024-01-17)

### Features

- **quay:** fix sorting in quay table and tag details ([#1044](https://github.com/janus-idp/backstage-plugins/issues/1044)) ([ceb16a9](https://github.com/janus-idp/backstage-plugins/commit/ceb16a97870f939e88b1424b3ce208ca24eb868a))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.4.0

## @backstage-community/plugin-quay [1.4.21](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.20...@backstage-community/plugin-quay@1.4.21) (2023-12-22)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.3.0

## @backstage-community/plugin-quay [1.4.20](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.19...@backstage-community/plugin-quay@1.4.20) (2023-12-21)

### Bug Fixes

- **quay:** fix sorting and ordering of vulneribilities based on severity ([#1033](https://github.com/janus-idp/backstage-plugins/issues/1033)) ([d3fdcdf](https://github.com/janus-idp/backstage-plugins/commit/d3fdcdfb51d782e8f22a9eecdb5091def8ff4176))

## @backstage-community/plugin-quay [1.4.19](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.18...@backstage-community/plugin-quay@1.4.19) (2023-12-21)

### Bug Fixes

- **quay:** fix infinite progress bar when scan is unsupported ([#1031](https://github.com/janus-idp/backstage-plugins/issues/1031)) ([2c050db](https://github.com/janus-idp/backstage-plugins/commit/2c050dbcfe4fae55ce89f9a8b54c8c4550b804f8))

## @backstage-community/plugin-quay [1.4.18](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.17...@backstage-community/plugin-quay@1.4.18) (2023-12-20)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.2.0

## @backstage-community/plugin-quay [1.4.17](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.16...@backstage-community/plugin-quay@1.4.17) (2023-12-14)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.1.0

## @backstage-community/plugin-quay [1.4.16](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.15...@backstage-community/plugin-quay@1.4.16) (2023-12-07)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.7

## @backstage-community/plugin-quay [1.4.15](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.14...@backstage-community/plugin-quay@1.4.15) (2023-11-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.6

## @backstage-community/plugin-quay [1.4.14](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.13...@backstage-community/plugin-quay@1.4.14) (2023-11-23)

### Bug Fixes

- add config partials for dynamic frontend plugins ([#965](https://github.com/janus-idp/backstage-plugins/issues/965)) ([b01e55e](https://github.com/janus-idp/backstage-plugins/commit/b01e55e877278afc5de8d28a4c687a6989566bdc))

## @backstage-community/plugin-quay [1.4.13](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.12...@backstage-community/plugin-quay@1.4.13) (2023-11-23)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.0.1

## @backstage-community/plugin-quay [1.4.12](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.11...@backstage-community/plugin-quay@1.4.12) (2023-11-22)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.5

## @backstage-community/plugin-quay [1.4.11](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.10...@backstage-community/plugin-quay@1.4.11) (2023-11-21)

### Bug Fixes

- sync versions in dynamic assets and publish derived packages as additional packages ([#963](https://github.com/janus-idp/backstage-plugins/issues/963)) ([7d0a386](https://github.com/janus-idp/backstage-plugins/commit/7d0a38609b4a18b54c75378a150e8b5c3ba8ff43))

## @backstage-community/plugin-quay [1.4.10](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.9...@backstage-community/plugin-quay@1.4.10) (2023-11-20)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.4

## @backstage-community/plugin-quay [1.4.9](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.8...@backstage-community/plugin-quay@1.4.9) (2023-11-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.3

## @backstage-community/plugin-quay [1.4.8](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.7...@backstage-community/plugin-quay@1.4.8) (2023-11-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.2

## @backstage-community/plugin-quay [1.4.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.6...@backstage-community/plugin-quay@1.4.7) (2023-11-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.1

## @backstage-community/plugin-quay [1.4.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.5...@backstage-community/plugin-quay@1.4.6) (2023-11-07)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.0

## @backstage-community/plugin-quay [1.4.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.4...@backstage-community/plugin-quay@1.4.5) (2023-11-06)

### Bug Fixes

- **cli:** add default scalprum config ([#909](https://github.com/janus-idp/backstage-plugins/issues/909)) ([d74fc72](https://github.com/janus-idp/backstage-plugins/commit/d74fc72ab7e0a843da047c7b6570d8a6fbc068e1))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.3.3

## @backstage-community/plugin-quay [1.4.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.3...@backstage-community/plugin-quay@1.4.4) (2023-11-06)

### Documentation

- update frontend plugin docs to use EntityLayout instead of EntityPageLayout ([#907](https://github.com/janus-idp/backstage-plugins/issues/907)) ([aa91bba](https://github.com/janus-idp/backstage-plugins/commit/aa91bba4c7a43de416258eb019724e21c7cf4bb8))

## @backstage-community/plugin-quay [1.4.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.2...@backstage-community/plugin-quay@1.4.3) (2023-11-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.3.2

## @backstage-community/plugin-quay [1.4.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.1...@backstage-community/plugin-quay@1.4.2) (2023-10-26)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.3.1

## @backstage-community/plugin-quay [1.4.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.4.0...@backstage-community/plugin-quay@1.4.1) (2023-10-23)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.0.0

## @backstage-community/plugin-quay [1.4.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.3.4...@backstage-community/plugin-quay@1.4.0) (2023-10-23)

### Features

- **cli:** add frontend dynamic plugins base build config ([#747](https://github.com/janus-idp/backstage-plugins/issues/747)) ([91e06da](https://github.com/janus-idp/backstage-plugins/commit/91e06da8ab108c17fd2a6531f25e01c7a7350276)), closes [#831](https://github.com/janus-idp/backstage-plugins/issues/831)

## @backstage-community/plugin-quay [1.3.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.3.3...@backstage-community/plugin-quay@1.3.4) (2023-10-20)

### Bug Fixes

- **quay:** add visual indicator to security scan when it is still loading ([#848](https://github.com/janus-idp/backstage-plugins/issues/848)) ([71ff2a8](https://github.com/janus-idp/backstage-plugins/commit/71ff2a87ede8094df5f03efaf55b2ca70bcc33e5))

## @backstage-community/plugin-quay [1.3.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.3.2...@backstage-community/plugin-quay@1.3.3) (2023-10-19)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.3

## @backstage-community/plugin-quay [1.3.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.3.1...@backstage-community/plugin-quay@1.3.2) (2023-10-16)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.2

## @backstage-community/plugin-quay [1.3.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.3.0...@backstage-community/plugin-quay@1.3.1) (2023-09-22)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.1

## @backstage-community/plugin-quay [1.3.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.15...@backstage-community/plugin-quay@1.3.0) (2023-08-14)

### Features

- **ts:** transpile each plugin separately ([#634](https://github.com/janus-idp/backstage-plugins/issues/634)) ([b94c4dc](https://github.com/janus-idp/backstage-plugins/commit/b94c4dc50ada328e5ce1bed5fb7c76f64607e1ee))

## @backstage-community/plugin-quay [1.2.15](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.14...@backstage-community/plugin-quay@1.2.15) (2023-07-25)

### Bug Fixes

- **plugins:** add bearer token to request headers when sending requests, authmiddleware issue ([#498](https://github.com/janus-idp/backstage-plugins/issues/498)) ([86881c3](https://github.com/janus-idp/backstage-plugins/commit/86881c37321d1b446f15ff59b2fcb8ebc8500786))

## @backstage-community/plugin-quay [1.2.14](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.13...@backstage-community/plugin-quay@1.2.14) (2023-07-25)

## @backstage-community/plugin-quay [1.2.13](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.12...@backstage-community/plugin-quay@1.2.13) (2023-06-14)

### Other changes

- **quay:** add unit tests for quay plugin ([#441](https://github.com/janus-idp/backstage-plugins/issues/441)) ([e9d7ed5](https://github.com/janus-idp/backstage-plugins/commit/e9d7ed54b7da5e8246993e586ea1b5379f757322))
- reorder imports via prettier ([#419](https://github.com/janus-idp/backstage-plugins/issues/419)) ([17f1e6a](https://github.com/janus-idp/backstage-plugins/commit/17f1e6a689bd793a619ec5e42e5cdda0998f78a5))

### Documentation

- update plugin README formatting ([#396](https://github.com/janus-idp/backstage-plugins/issues/396)) ([9b39056](https://github.com/janus-idp/backstage-plugins/commit/9b39056f6c66e9a6a0a5d0c4059420dff66db263)), closes [#295](https://github.com/janus-idp/backstage-plugins/issues/295) [#369](https://github.com/janus-idp/backstage-plugins/issues/369) [#295](https://github.com/janus-idp/backstage-plugins/issues/295) [#369](https://github.com/janus-idp/backstage-plugins/issues/369)

## @backstage-community/plugin-quay [1.2.12](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.11...@backstage-community/plugin-quay@1.2.12) (2023-05-30)

## @backstage-community/plugin-quay [1.2.11](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.10...@backstage-community/plugin-quay@1.2.11) (2023-05-30)

## @backstage-community/plugin-quay [1.2.10](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.9...@backstage-community/plugin-quay@1.2.10) (2023-05-22)

### Documentation

- **Quay:** update user doc ([#353](https://github.com/janus-idp/backstage-plugins/issues/353)) ([f8d143f](https://github.com/janus-idp/backstage-plugins/commit/f8d143f243db069e8877f6b8a053790fabe078cf))

## @backstage-community/plugin-quay [1.2.9](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.8...@backstage-community/plugin-quay@1.2.9) (2023-05-18)

### Documentation

- update plugin READMEs ([#373](https://github.com/janus-idp/backstage-plugins/issues/373)) ([478560e](https://github.com/janus-idp/backstage-plugins/commit/478560e38cceaa40d976bccf4785956ed58b5221))

## @backstage-community/plugin-quay [1.2.8](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.7...@backstage-community/plugin-quay@1.2.8) (2023-05-17)

### Bug Fixes

- **deps:** update all non-major dependencies ([#358](https://github.com/janus-idp/backstage-plugins/issues/358)) ([086a9ed](https://github.com/janus-idp/backstage-plugins/commit/086a9ed839f3a6dd1460f0f87b71453a7ed62ea3))

## @backstage-community/plugin-quay [1.2.7](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.6...@backstage-community/plugin-quay@1.2.7) (2023-05-15)

## @backstage-community/plugin-quay [1.2.6](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.5...@backstage-community/plugin-quay@1.2.6) (2023-05-15)

## @backstage-community/plugin-quay [1.2.5](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.4...@backstage-community/plugin-quay@1.2.5) (2023-05-11)

### Bug Fixes

- **deps:** update all non-major dependencies ([#339](https://github.com/janus-idp/backstage-plugins/issues/339)) ([d19d96d](https://github.com/janus-idp/backstage-plugins/commit/d19d96de7b55c205e0f77528e476104c0685aad2))

## @backstage-community/plugin-quay [1.2.4](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.3...@backstage-community/plugin-quay@1.2.4) (2023-05-09)

### Bug Fixes

- **plugins:** remove React.FC types ([#335](https://github.com/janus-idp/backstage-plugins/issues/335)) ([f3d40af](https://github.com/janus-idp/backstage-plugins/commit/f3d40af9c6e55e5699ed78d07ae6617e25b33c18))

## @backstage-community/plugin-quay [1.2.3](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.2...@backstage-community/plugin-quay@1.2.3) (2023-05-09)

### Other changes

- **deps:** update all non-major dependencies ([#333](https://github.com/janus-idp/backstage-plugins/issues/333)) ([dce0ea4](https://github.com/janus-idp/backstage-plugins/commit/dce0ea4a9b9f517bd864d39f0b364c68e6a2e143))

## @backstage-community/plugin-quay [1.2.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.1...@backstage-community/plugin-quay@1.2.2) (2023-05-04)

### Documentation

- review for Quay plugin ([#281](https://github.com/janus-idp/backstage-plugins/issues/281)) ([b3717ce](https://github.com/janus-idp/backstage-plugins/commit/b3717ce5cddedb1d0250ee1df4b425d8fd7567d6))

### Other changes

- **deps:** update all non-major dependencies ([#127](https://github.com/janus-idp/backstage-plugins/issues/127)) ([a9d359f](https://github.com/janus-idp/backstage-plugins/commit/a9d359f01448d1b9b4b4d3d9b087052fb6ff16b3))

## @backstage-community/plugin-quay [1.2.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.2.0...@backstage-community/plugin-quay@1.2.1) (2023-04-27)

### Bug Fixes

- **quay:** indicate when a layer has no security vulnerabilities detected ([#298](https://github.com/janus-idp/backstage-plugins/issues/298)) ([1285e10](https://github.com/janus-idp/backstage-plugins/commit/1285e102d875696781a2d45f60c61408405896ba))

## @backstage-community/plugin-quay [1.2.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.1.2...@backstage-community/plugin-quay@1.2.0) (2023-04-25)

### Features

- **quay:** add quay link to repository ([#207](https://github.com/janus-idp/backstage-plugins/issues/207)) ([eb44446](https://github.com/janus-idp/backstage-plugins/commit/eb44446edff67a9a5877846fd1a797acde8d24c9))
- **quay:** add quay security details ([#240](https://github.com/janus-idp/backstage-plugins/issues/240)) ([c163943](https://github.com/janus-idp/backstage-plugins/commit/c16394371436e78ba7e41dba2c502864cc235ec7))

## @backstage-community/plugin-quay [1.1.2](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.1.1...@backstage-community/plugin-quay@1.1.2) (2023-03-31)

### Bug Fixes

- **quay:** change http link to https ([#217](https://github.com/janus-idp/backstage-plugins/issues/217)) ([dca6a5a](https://github.com/janus-idp/backstage-plugins/commit/dca6a5a174b86ce63d5aa93465526537e4be6bfa))

## @backstage-community/plugin-quay [1.1.1](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.1.0...@backstage-community/plugin-quay@1.1.1) (2023-03-06)

### Bug Fixes

- **metadata:** adding default metadata to current plugins ([06776da](https://github.com/janus-idp/backstage-plugins/commit/06776dafdbab6d4fa85b92d5b676f65d97bbdb44)), closes [#155](https://github.com/janus-idp/backstage-plugins/issues/155) [#155](https://github.com/janus-idp/backstage-plugins/issues/155)

# @backstage-community/plugin-quay [1.1.0](https://github.com/janus-idp/backstage-plugins/compare/@backstage-community/plugin-quay@1.0.0...@backstage-community/plugin-quay@1.1.0) (2023-02-16)

### Features

- **quay:** Add expiration and style hash ([8f48279](https://github.com/janus-idp/backstage-plugins/commit/8f48279e80dba50a2699af5af64dec8e5f82a784))

# @backstage-community/plugin-quay 1.0.0 (2023-02-07)

### Features

- Remove backend plugins and use proxy instead ([e57d31f](https://github.com/janus-idp/backstage-plugins/commit/e57d31fd3a7f7cbb62b365b0be04bcbc864acd19))
