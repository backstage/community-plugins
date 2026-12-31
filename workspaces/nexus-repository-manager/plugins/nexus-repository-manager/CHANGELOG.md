# @backstage-community/plugin-nexus-repository-manager

## 1.30.1

### Patch Changes

- 4df7588: Removed support for React 16 and 17 in preparation for the React 19 upgrade.
- e7ba4d7: Updated dependency `@testing-library/user-event` to `14.6.15`.
- 95b1a4a: Updated dependency `@playwright/test` to `1.66.1`.
  Updated dependency `@types/node` to `22.20.8`.
- 6cd33e4: The entity tab title in the new frontend system can now be translated.

## 1.30.0

### Minor Changes

- 3469f33: Backstage version bump to v1.58.0

## 1.29.1

### Patch Changes

- 6b015c6: Updated imports to use `@backstage/frontend-plugin-api` instead of `@backstage/core-plugin-api`.

## 1.29.0

### Minor Changes

- a57bbc6: Backstage version bump to v1.57.1

### Patch Changes

- d13f40f: Updated dependency `@types/node` to `22.20.7`.
- 0e866c4: Updated dependency `@testing-library/user-event` to `14.6.12`.
- 08d3e1c: Updated dependency `@testing-library/user-event` to `14.6.13`.
- 624ce1e: Updated dependency `@types/node` to `22.20.6`.

## 1.28.0

### Minor Changes

- 1dba6bd: Backstage version bump to v1.56.2

### Patch Changes

- 41d7878: Updated dependency `@playwright/test` to `1.65.0`.
- 1f3712b: Updated dependency `@playwright/test` to `1.65.1`.
  Updated dependency `@testing-library/user-event` to `14.6.10`.
- e967dcf: Updated dependency `@testing-library/user-event` to `14.6.9`.

## 1.27.5

### Patch Changes

- ed23859: Fix the artifact table's "Modified" column to sort chronologically and search by the displayed date, instead of sorting/searching the raw unformatted value. Also fixed column sorting so clicking any other column (e.g. Size, Checksum) for the first time sorts ascending, rather than inheriting the Modified column's descending order.
- 79c8900: Updated dependency `@playwright/test` to `1.64.1`.
  Updated dependency `@testing-library/user-event` to `14.6.8`.
- 3a51ce0: Updated dependency `@types/node` to `22.20.4`.
- 569c1a6: Updated dependency `@types/node` to `22.20.5`.
- f636552: Updated dependency `@playwright/test` to `1.64.0`.

## 1.27.4

### Patch Changes

- 97d1969: Assign the Build Artifacts entity content to the development group.

## 1.27.3

### Patch Changes

- 5833add: Updated dependency `@types/node` to `22.20.2`.
- 31b965e: Updated dependency `@types/node` to `22.20.3`.

## 1.27.2

### Patch Changes

- aa39b16: Updated dependency `@playwright/test` to `1.62.1`.
  Updated dependency `@testing-library/user-event` to `14.6.6`.
- f7eb124: Updated dependency `@playwright/test` to `1.63.0`.
- 8735687: Updated dependency `@testing-library/user-event` to `14.6.7`.
- c031c0a: Backstage version bump to v1.54.7

## 1.27.1

### Patch Changes

- 4a972e2: Updated dependency `react-router-dom` to `^6.30.5`.

## 1.27.0

### Minor Changes

- 5bb7b05: Backstage version bump to v1.54.5

## 1.26.0

### Minor Changes

- 087a229: Add NFS translations module with default export for `packages: all` discovery

## 1.25.1

### Patch Changes

- 60b0cea: Fixed nested interactive controls accessibility violation in artifact table by disabling column dragging
- 6622075: Updated dependency `@playwright/test` to `1.61.1`.
- 53f1fff: Updated dependency `@hey-api/openapi-ts` to `0.99.0`.
- 72557ed: Updated dependency `@types/node` to `22.20.1`.

## 1.25.0

### Minor Changes

- ea029e4: Backstage version bump to v1.51.0
- 8e77b78: Backstage version bump to v1.52.0

### Patch Changes

- a4d0ef7: Updated dependency `@hey-api/openapi-ts` to `0.98.2`.
- 387d2e9: Updated dependency `@types/node` to `22.19.19`.
- 655f29c: Migrated the Nexus Repository Manager plugin UI from Material UI to Backstage UI (`@backstage/ui`). Removed direct MUI dependencies; no breaking API changes.

  Added `@backstage/frontend-test-utils` as a dev dependency so the alpha dev app (`yarn start:alpha`) can resolve `@backstage/plugin-catalog-react/testUtils`. Bumped `react-router-dom` dev dependency to `^6.30.2` to satisfy the peer requirement from `@backstage/frontend-test-utils`.

  Fixed the alpha dev app so `maven-example` loads correctly: the entity-content filter now uses `isNexusRepositoryManagerExperimentalAvailable` (so Maven annotations show the Build Artifacts tab), and the dev mocks include experimental annotations plus Maven fixture data.

## 1.24.1

### Patch Changes

- 69b9fd3: Translations updated for de/es/fr/it/ja

## 1.24.0

### Minor Changes

- 9b1570c: Backstage version bump to v1.50.4

## 1.23.2

### Patch Changes

- 24acada: Updated dependency `@hey-api/openapi-ts` to `0.97.1`.

## 1.23.1

### Patch Changes

- e9a32f2: Updated dependency `@hey-api/openapi-ts` to `0.95.0`.
- a559dfb: Updated dependency `@types/node` to `22.19.17`.

## 1.23.0

### Minor Changes

- f3daead: Backstage version bump to v1.49.2

## 1.22.3

### Patch Changes

- da31305: Updated dependency `filesize` to `^11.0.0`.

## 1.22.2

### Patch Changes

- c7283a1: Updated dependency `@hey-api/openapi-ts` to `0.93.1`.

## 1.22.1

### Patch Changes

- 1d15595: Translation updated for German and Spanish

## 1.22.0

### Minor Changes

- 3dd6884: Backstage version bump to v1.48.2

### Patch Changes

- 497d5c6: Updated dependency `@types/node` to `22.19.11`.
- 9f0798f: Updated dependency `@hey-api/openapi-ts` to `0.92.4`.

## 1.21.0

### Minor Changes

- 401af6d: Backstage version bump to v1.47.2

### Patch Changes

- a184943: Updated dependency `@types/node` to `22.19.7`.

## 1.20.1

### Patch Changes

- c074f91: Updated fr, it and ja translation files.
- d567697: Updated dependency `@hey-api/openapi-ts` to `0.90.9`.

## 1.20.0

### Minor Changes

- 570d46e: Backstage version bump to v1.46.2

### Patch Changes

- fb94653: Updated dependency `@hey-api/openapi-ts` to `0.90.2`.
- b2c4feb: Updated dependency `@hey-api/openapi-ts` to `0.90.1`.

## 1.19.4

### Patch Changes

- 5cbde4b: Updated fr, it and ja translation files

## 1.19.3

### Patch Changes

- efdad9e: Updated dependency `@types/node` to `22.19.3`.
- 699c87f: Updated dependency `cross-fetch` to `4.1.0`.
- 140bfbb: Updated dependency `@hey-api/openapi-ts` to `0.89.2`.

## 1.19.2

### Patch Changes

- 110e8f3: Updated dependency `@hey-api/openapi-ts` to `0.89.0`.

## 1.19.1

### Patch Changes

- dd24366: Added internationalization (i18n) support for German (de), French (fr), Italian (it), Spanish (es), and Japanese (ja).

## 1.19.0

### Minor Changes

- b0a5ed7: Backstage version bump to v1.45.1

## 1.18.0

### Minor Changes

- 893d1d6: Backstage version bump to v1.44.2

### Patch Changes

- 47d8095: Migrate the `nexus-repository-manager` plugin to the new frontend system.
- 80b07a8: Updated dependency `@hey-api/openapi-ts` to `0.86.11`.
- 9f1486f: Updated dependency `@testing-library/jest-dom` to `6.9.1`.

## 1.17.0

### Minor Changes

- 7e92ec9: Backstage version bump to v1.43.3

## 1.16.0

### Minor Changes

- 0701a10: Backstage version bump to v1.42.5

### Patch Changes

- 4819a06: Updated dependency `@testing-library/jest-dom` to `6.8.0`.
- 4523634: Updated dependency `@testing-library/jest-dom` to `6.7.0`.
- af98d48: Updated dependency `@hey-api/openapi-ts` to `0.82.4`.

## 1.15.1

### Patch Changes

- 60a37cc: Updated dependency `@hey-api/openapi-ts` to `0.80.5`.

## 1.15.0

### Minor Changes

- d7e6708: Backstage version bump to v1.41.1

### Patch Changes

- c6f0aec: remove product theme from dev dependencies and dev app
- 333e98c: Aligned `formatDate` utility with `ADR012 using Luxon`.
- 6877ddc: Updated dependency `@testing-library/jest-dom` to `6.6.4`.

## 1.14.2

### Patch Changes

- 7cfcb00: Updated dependency `@hey-api/openapi-ts` to `0.78.3`.

## 1.14.1

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json

## 1.14.0

### Minor Changes

- 227dae4: Bump to backstage version 1.39.1

### Patch Changes

- 19d4246: Replaced internal usage of `formatByteSize` with a local implementation using the `filesize` library, matching the original output format.
- 31b91ce: Updated dependency `@hey-api/openapi-ts` to `0.67.3`.
- e958f2f: Updated dependency `@types/node` to `22.15.29`.
- fd39ec9: Updated dependency `@hey-api/openapi-ts` to `0.72.2`.
- fcc57ec: Updated dependency `@types/node` to `22.14.1`.

## 1.13.1

### Patch Changes

- 35b813d: Updated dependency `@hey-api/openapi-ts` to `0.66.7`.

## 1.13.0

### Minor Changes

- b0d13f7: Backstage version bump to v1.36.1

## 1.12.2

### Patch Changes

- f84ad73: chore: remove homepage field from package.json and remove legacy maintainers field.

## 1.12.1

### Patch Changes

- 32135b8: Updated dependency `@testing-library/user-event` to `14.6.1`.

## 1.12.0

### Minor Changes

- a7730fc: Update shared react library @janus-idp/shared-react to version 2.16.0 with newer @kubernetes/client-node@1.0.0-rc7.

## 1.11.0

### Minor Changes

- ad66a7a: Backstage version bump to v1.35.1

## 1.10.9

### Patch Changes

- 350250c: Updated dependency `@testing-library/jest-dom` to `6.6.3`.
- 18f9d9d: Updated dependency `@types/node` to `18.19.68`.

## 1.10.8

### Patch Changes

- 3d5311f: Updated dependency `@redhat-developer/red-hat-developer-hub-theme` to `0.4.0`.

## 1.10.7

### Patch Changes

- 8e9239f: Clean up api report warnings and remove unnecessary files

## 1.10.6

### Patch Changes

- 3d6256e: Updated dependency `@hey-api/openapi-ts` to `0.55.3`.

## 1.10.5

### Patch Changes

- a6e850f: Updated dependency `msw` to `1.3.5`.

## 1.10.4

### Patch Changes

- 5e5c1a5: Removed `export-dynamic` script and Janus IDP cli from the build process and npm release.

## 1.10.3

### Patch Changes

- a83d499: Bumping the @janus-cli/shared-react dependency to ^2.13.0

## 1.10.2

### Patch Changes

- 99aaee5: Backstage version bump to v1.32.2

## 1.10.1

### Patch Changes

- 2a9ec07: The [nexus-repository-manager](https://github.com/janus-idp/backstage-plugins/tree/main/plugins/nexus-repository-manager) plugin from the [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins) repository is migrated to the [community plugins](https://github.com/backstage/community-plugins/tree/main).

  The migration was performed by following the manual migration steps outlined in the [Community Plugins CONTRIBUTING guide](https://github.com/backstage/community-plugins/blob/main/CONTRIBUTING.md#migrating-a-plugin).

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

## @janus-idp/backstage-plugin-nexus-repository-manager [1.9.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.9.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.9.2) (2024-08-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.9.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.9.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.9.1) (2024-08-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.9.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.8.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.9.0) (2024-07-26)

### Features

- **deps:** update to backstage 1.29 ([#1900](https://github.com/janus-idp/backstage-plugins/issues/1900)) ([f53677f](https://github.com/janus-idp/backstage-plugins/commit/f53677fb02d6df43a9de98c43a9f101a6db76802))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.9.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.8.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.7.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.8.0) (2024-07-24)

### Features

- **deps:** update to backstage 1.28 ([#1891](https://github.com/janus-idp/backstage-plugins/issues/1891)) ([1ba1108](https://github.com/janus-idp/backstage-plugins/commit/1ba11088e0de60e90d138944267b83600dc446e5))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.8.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.7.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.7.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.7.1) (2024-06-19)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.7.1
- **@janus-idp/cli:** upgraded to 1.11.1

## @janus-idp/backstage-plugin-nexus-repository-manager [1.7.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.11...@janus-idp/backstage-plugin-nexus-repository-manager@1.7.0) (2024-06-13)

### Features

- **deps:** update to backstage 1.27 ([#1683](https://github.com/janus-idp/backstage-plugins/issues/1683)) ([a14869c](https://github.com/janus-idp/backstage-plugins/commit/a14869c3f4177049cb8d6552b36c3ffd17e7997d))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.7.0
- **@janus-idp/cli:** upgraded to 1.11.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.11](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.10...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.11) (2024-06-13)

### Bug Fixes

- missing postversion script is several plugins and missing turbo dependency ([#1811](https://github.com/janus-idp/backstage-plugins/issues/1811)) ([4dfe4f5](https://github.com/janus-idp/backstage-plugins/commit/4dfe4f533e21e79c928c66bfd68684243912be2c))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.1

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.9...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.10) (2024-06-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.8...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.9) (2024-06-04)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.4

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.7...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.8) (2024-06-03)

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.6...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.7) (2024-06-03)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.9.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.5...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.6) (2024-05-31)

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.4...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.5) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.10

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.3...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.4) (2024-05-29)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.3
- **@janus-idp/cli:** upgraded to 1.8.9

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.2...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.3) (2024-05-17)

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.2) (2024-05-16)

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.6.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.1) (2024-05-16)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.2
- **@janus-idp/cli:** upgraded to 1.8.7

## @janus-idp/backstage-plugin-nexus-repository-manager [1.6.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.5.6...@janus-idp/backstage-plugin-nexus-repository-manager@1.6.0) (2024-05-14)

### Features

- **deps:** use RHDH themes in the backstage app and dev pages ([#1480](https://github.com/janus-idp/backstage-plugins/issues/1480)) ([8263bf0](https://github.com/janus-idp/backstage-plugins/commit/8263bf099736cbb0d0f2316082d338ba81fa6927))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.5.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.5.5...@janus-idp/backstage-plugin-nexus-repository-manager@1.5.6) (2024-05-09)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.1
- **@janus-idp/cli:** upgraded to 1.8.6

## @janus-idp/backstage-plugin-nexus-repository-manager [1.5.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.5.4...@janus-idp/backstage-plugin-nexus-repository-manager@1.5.5) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.5

## @janus-idp/backstage-plugin-nexus-repository-manager [1.5.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.5.3...@janus-idp/backstage-plugin-nexus-repository-manager@1.5.4) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.4

## @janus-idp/backstage-plugin-nexus-repository-manager [1.5.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.5.2...@janus-idp/backstage-plugin-nexus-repository-manager@1.5.3) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.3

## @janus-idp/backstage-plugin-nexus-repository-manager [1.5.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.5.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.5.2) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.2

## @janus-idp/backstage-plugin-nexus-repository-manager [1.5.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.5.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.5.1) (2024-04-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.1

## @janus-idp/backstage-plugin-nexus-repository-manager [1.5.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.36...@janus-idp/backstage-plugin-nexus-repository-manager@1.5.0) (2024-04-15)

### Features

- checkPluginVersion.sh bump plugins for 1.2.0 release ([#1511](https://github.com/janus-idp/backstage-plugins/issues/1511)) ([73c6588](https://github.com/janus-idp/backstage-plugins/commit/73c6588adb7e8c20907b06f2a8ef248cfd4332e4))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.0
- **@janus-idp/cli:** upgraded to 1.8.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.36](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.35...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.36) (2024-04-10)

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.35](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.34...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.35) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.10

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.34](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.33...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.34) (2024-04-09)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.5

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.33](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.32...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.33) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.9

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.32](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.31...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.32) (2024-04-08)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.4

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.31](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.30...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.31) (2024-04-05)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.4
- **@janus-idp/cli:** upgraded to 1.7.8

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.30](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.29...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.30) (2024-04-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.7

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.29](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.28...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.29) (2024-03-29)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.3
- **@janus-idp/cli:** upgraded to 1.7.6

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.28](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.27...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.28) (2024-03-04)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.5

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.27](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.26...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.27) (2024-02-27)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.4

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.26](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.25...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.26) (2024-02-26)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.3

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.25](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.24...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.25) (2024-02-21)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.2
- **@janus-idp/cli:** upgraded to 1.7.2

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.24](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.23...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.24) (2024-02-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.1

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.23](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.22...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.23) (2024-02-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.1

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.22](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.21...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.22) (2024-01-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.21](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.20...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.21) (2024-01-30)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.20](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.19...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.20) (2024-01-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.6.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.19](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.18...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.19) (2024-01-17)

### Other changes

- **web-terminal:** remove TerminalComponent test race condition issue ([#1071](https://github.com/janus-idp/backstage-plugins/issues/1071)) ([05ee8dc](https://github.com/janus-idp/backstage-plugins/commit/05ee8dc8812c012217d7fc9de24cd86843ed9642)), closes [#1070](https://github.com/janus-idp/backstage-plugins/issues/1070)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.4.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.18](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.17...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.18) (2024-01-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.5.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.17](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.16...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.17) (2023-12-22)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.3.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.16](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.15...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.16) (2023-12-20)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.2.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.15](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.14...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.15) (2023-12-14)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.1.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.14](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.13...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.14) (2023-12-07)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.7

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.13](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.12...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.13) (2023-11-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.6

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.12](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.11...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.12) (2023-11-23)

### Bug Fixes

- add config partials for dynamic frontend plugins ([#965](https://github.com/janus-idp/backstage-plugins/issues/965)) ([b01e55e](https://github.com/janus-idp/backstage-plugins/commit/b01e55e877278afc5de8d28a4c687a6989566bdc))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.11](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.10...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.11) (2023-11-23)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.0.1

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.9...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.10) (2023-11-22)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.5

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.8...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.9) (2023-11-21)

### Bug Fixes

- sync versions in dynamic assets and publish derived packages as additional packages ([#963](https://github.com/janus-idp/backstage-plugins/issues/963)) ([7d0a386](https://github.com/janus-idp/backstage-plugins/commit/7d0a38609b4a18b54c75378a150e8b5c3ba8ff43))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.7...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.8) (2023-11-20)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.4

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.6...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.7) (2023-11-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.3

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.5...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.6) (2023-11-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.2

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.4...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.5) (2023-11-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.1

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.3...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.4) (2023-11-07)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.2...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.3) (2023-11-06)

### Bug Fixes

- **cli:** add default scalprum config ([#909](https://github.com/janus-idp/backstage-plugins/issues/909)) ([d74fc72](https://github.com/janus-idp/backstage-plugins/commit/d74fc72ab7e0a843da047c7b6570d8a6fbc068e1))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.3.3

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.2) (2023-11-06)

### Documentation

- update frontend plugin docs to use EntityLayout instead of EntityPageLayout ([#907](https://github.com/janus-idp/backstage-plugins/issues/907)) ([aa91bba](https://github.com/janus-idp/backstage-plugins/commit/aa91bba4c7a43de416258eb019724e21c7cf4bb8))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.4.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.1) (2023-11-02)

### Bug Fixes

- **scalprum:** share react-router since various 3rd party plugins use it ([#902](https://github.com/janus-idp/backstage-plugins/issues/902)) ([1a548f2](https://github.com/janus-idp/backstage-plugins/commit/1a548f2b11df92fb44651d8418f6529e22833996))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.3.2

## @janus-idp/backstage-plugin-nexus-repository-manager [1.4.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.3.2...@janus-idp/backstage-plugin-nexus-repository-manager@1.4.0) (2023-11-01)

### Features

- **dynamic-plugins:** publish dynamic assets for all frontend plugins ([#896](https://github.com/janus-idp/backstage-plugins/issues/896)) ([dcfb0ac](https://github.com/janus-idp/backstage-plugins/commit/dcfb0ac56769c82f6b8b2cef2726251e0b60c375))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.3.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.3.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.3.2) (2023-10-23)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.0.0

## @janus-idp/backstage-plugin-nexus-repository-manager [1.3.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.3.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.3.1) (2023-10-19)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.3

## @janus-idp/backstage-plugin-nexus-repository-manager [1.3.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.2.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.3.0) (2023-10-17)

### Features

- **nexus:** initial maven support ([#828](https://github.com/janus-idp/backstage-plugins/issues/828)) ([d54060b](https://github.com/janus-idp/backstage-plugins/commit/d54060be0e62f5945b5062bea7ed85b8a418731d)), closes [/stackoverflow.com/questions/13630849/git-difference-between-assume-unchanged-and-skip-worktree/13631525#13631525](https://github.com/janus-idp//stackoverflow.com/questions/13630849/git-difference-between-assume-unchanged-and-skip-worktree/13631525/issues/13631525)

## @janus-idp/backstage-plugin-nexus-repository-manager [1.2.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.2.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.2.1) (2023-10-16)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.2

## @janus-idp/backstage-plugin-nexus-repository-manager [1.2.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.1.2...@janus-idp/backstage-plugin-nexus-repository-manager@1.2.0) (2023-10-13)

### Features

- **nexus:** sort artifacts by most recent first by default ([#829](https://github.com/janus-idp/backstage-plugins/issues/829)) ([01c28c2](https://github.com/janus-idp/backstage-plugins/commit/01c28c2907d6ae331536f1938e805b3f9b22b8a1))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.1.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.1.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.1.2) (2023-09-26)

### Bug Fixes

- **Nexus:** jsdoc comment fixed ([#802](https://github.com/janus-idp/backstage-plugins/issues/802)) ([e07ef99](https://github.com/janus-idp/backstage-plugins/commit/e07ef99dcbf09cd05c52f35d7f9e86fe289a9823))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.1.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.1.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.1.1) (2023-09-22)

### Bug Fixes

- **nexus:** set accept headers to prefer docker schema 2 v2 when available ([#719](https://github.com/janus-idp/backstage-plugins/issues/719)) ([29d9c89](https://github.com/janus-idp/backstage-plugins/commit/29d9c89c91b6f53b2f439de4b0e0c2e4defe34ee))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.1

## @janus-idp/backstage-plugin-nexus-repository-manager [1.1.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.0.4...@janus-idp/backstage-plugin-nexus-repository-manager@1.1.0) (2023-09-08)

### Features

- **nexus:** support docker manifest 2 schema 1 ([#713](https://github.com/janus-idp/backstage-plugins/issues/713)) ([e7168cb](https://github.com/janus-idp/backstage-plugins/commit/e7168cb5635f29bb704489e350954949f624cbf2))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.0.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.0.3...@janus-idp/backstage-plugin-nexus-repository-manager@1.0.4) (2023-09-07)

### Documentation

- **nexus:** update nexus CONTRIBUTING.md and turbo to ensure generate command is ran ([#718](https://github.com/janus-idp/backstage-plugins/issues/718)) ([19f2f01](https://github.com/janus-idp/backstage-plugins/commit/19f2f018deafa3a521ce8826a26736b15275a9a1))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.0.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.0.2...@janus-idp/backstage-plugin-nexus-repository-manager@1.0.3) (2023-09-06)

### Documentation

- **nexus:** nexus plugin documentation ([#714](https://github.com/janus-idp/backstage-plugins/issues/714)) ([643196e](https://github.com/janus-idp/backstage-plugins/commit/643196e560dd34a5eb5d26c13024ed099ba6ea7f))

## @janus-idp/backstage-plugin-nexus-repository-manager [1.0.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.0.1...@janus-idp/backstage-plugin-nexus-repository-manager@1.0.2) (2023-08-31)

## @janus-idp/backstage-plugin-nexus-repository-manager [1.0.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-nexus-repository-manager@1.0.0...@janus-idp/backstage-plugin-nexus-repository-manager@1.0.1) (2023-08-24)

### Documentation

- **nexus:** update README.md ([#669](https://github.com/janus-idp/backstage-plugins/issues/669)) ([5f48f12](https://github.com/janus-idp/backstage-plugins/commit/5f48f122d2a1f088c60ba456f0aa5f820d8d2b82))

## @janus-idp/backstage-plugin-nexus-repository-manager 1.0.0 (2023-08-22)

### Features

- **nexus:** add nexus repository manager plugin ([#618](https://github.com/janus-idp/backstage-plugins/issues/618)) ([157a58d](https://github.com/janus-idp/backstage-plugins/commit/157a58d5149b7383083363bd13ba384cfc554c99))

### Bug Fixes

- **ci:** add generated files to .prettierignore ([#661](https://github.com/janus-idp/backstage-plugins/issues/661)) ([a273f5d](https://github.com/janus-idp/backstage-plugins/commit/a273f5d61e8625f238eaa90f134851ba8b63b014))
