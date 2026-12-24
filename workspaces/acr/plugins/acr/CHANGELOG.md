# @backstage-community/plugin-acr

## 1.31.0

### Minor Changes

- 044292f: Backstage version bump to v1.58.0

### Patch Changes

- 0a09876: Updated dependency `@playwright/test` to `1.66.1`.
- 45bc836: The entity tab title in the new frontend system can now be translated.

## 1.30.1

### Patch Changes

- b768625: Updated imports to use `@backstage/frontend-plugin-api` instead of `@backstage/core-plugin-api`.

## 1.30.0

### Minor Changes

- 8eefe42: Backstage version bump to v1.57.1

## 1.29.0

### Minor Changes

- 1702c7b: Backstage version bump to v1.56.3

## 1.28.1

### Patch Changes

- 1b9042b: Assign the ACR images entity content to the development group.
- 2d1cab2: Updated dependency `@playwright/test` to `1.63.0`.
- 6b9f630: Updated dependency `@playwright/test` to `1.62.1`.
  Updated dependency `@testing-library/react` to `16.3.3`.
- bb86d61: Backstage version bump to v1.54.7

## 1.28.0

### Minor Changes

- eb9f155: Backstage version bump to v1.54.6

## 1.27.0

### Minor Changes

- 087a229: Add NFS translations module with default export for `packages: all` discovery

### Patch Changes

- 6622075: Updated dependency `@playwright/test` to `1.61.1`.

## 1.26.0

### Minor Changes

- 94f9df2: Backstage version bump to v1.51.0
- 35d5828: Backstage version bump to v1.52.0

### Patch Changes

- 7201af5: Migrated from Material UI (`@mui/material`) to Backstage UI (`@backstage/ui`). Replaced `Box` and `Chip` components with BUI equivalents (`Box`, `Flex`, `Tag`, `TagGroup`). Removed `@mui/material` and `@backstage/theme` dependencies.

## 1.25.2

### Patch Changes

- aba159f: Migrated MUI-v4 references to MUI-v5. Replaced `@material-ui/core` with `@mui/material` and `@material-ui/icons` with `@mui/icons-material`. Replaced `makeStyles` with `sx` prop and `styled()`. No breaking API changes.

## 1.25.1

### Patch Changes

- 69b9fd3: Translations updated for de/es/fr/it/ja

## 1.25.0

### Minor Changes

- 999fd93: Backstage version bump to v1.50.4

## 1.24.1

### Patch Changes

- 170f85d: Migrate to Jest 30

## 1.24.0

### Minor Changes

- b24127b: Backstage version bump to v1.49.2

## 1.23.1

### Patch Changes

- 0467b33: Updated dependency `@testing-library/react` to `^16.0.0`.
  Updated dependency `@testing-library/dom` to `10.4.1`.
  Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- 9fbefb3: Backstage version bump to v1.48.5

## 1.23.0

### Minor Changes

- e9e547f: Backstage version bump to v1.48.2

### Patch Changes

- 1d15595: Translation updated for German and Spanish

## 1.22.0

### Minor Changes

- 1eff7b7: Backstage version bump to v1.47.2

### Patch Changes

- 8167727: remove unused dependencies

## 1.21.1

### Patch Changes

- c074f91: Updated fr, it and ja translation files.

## 1.21.0

### Minor Changes

- 264c598: Backstage version bump to v1.46.2

## 1.20.2

### Patch Changes

- 78a304d: Updated fr, it and ja translation files.

## 1.20.1

### Patch Changes

- 699c87f: Updated dependency `cross-fetch` to `4.1.0`.

## 1.20.0

### Minor Changes

- 6c3c0ee: Backstage version bump to v1.45.3

## 1.19.1

### Patch Changes

- c83e644: Added internationalization (i18n) support for German (de), French (fr), Italian (it), Spanish (es), and Japanese (ja).

## 1.19.0

### Minor Changes

- 40f287c: Backstage version bump to v1.44.0

### Patch Changes

- 9f1486f: Updated dependency `@testing-library/jest-dom` to `6.9.1`.

## 1.18.0

### Minor Changes

- 8b13979: Backstage version bump to v1.43.3

## 1.17.0

### Minor Changes

- 7a9aec6: Backstage version bump to v1.42.5

### Patch Changes

- 4819a06: Updated dependency `@testing-library/jest-dom` to `6.8.0`.
- 4523634: Updated dependency `@testing-library/jest-dom` to `6.7.0`.

## 1.16.0

### Minor Changes

- 4000b53: Backstage version bump to v1.41.1

### Patch Changes

- 6877ddc: Updated dependency `@testing-library/jest-dom` to `6.6.4`.

## 1.15.2

### Patch Changes

- 561b7b9: Aligned `formatDate` utility with `ADR012 using Luxon`.

## 1.15.1

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json

## 1.15.0

### Minor Changes

- cc6712e: Backstage version bump to v1.39.0

## 1.14.1

### Patch Changes

- 86fc9e2: remove product specific theme (dev dependency only)
- 86fc9e2: remove react import

## 1.14.0

### Minor Changes

- ba585fb: Backstage version bump to v1.38.1

## 1.13.0

### Minor Changes

- 87e3c32: Added functionality to define multiple ACR registries within Backstage.
- cfdcd07: Limit returned images to 100 and sort latest first.

## 1.12.1

### Patch Changes

- f84ad73: chore: remove homepage field from package.json and remove legacy maintainers field.

## 1.12.0

### Minor Changes

- c2ae23e: Backstage version bump to v1.36.1

## 1.11.2

### Patch Changes

- bea2321: remove unused dependencies: @material-ui/lab and @types/node

## 1.11.1

### Patch Changes

- 32135b8: Updated dependency `@testing-library/user-event` to `14.6.1`.

## 1.11.0

### Minor Changes

- a7730fc: Update shared react library @janus-idp/shared-react to version 2.16.0 with newer @kubernetes/client-node@1.0.0-rc7.

## 1.10.0

### Minor Changes

- 182e024: Backstage version bump to v1.35.0

## 1.9.0

### Minor Changes

- 0c1e93a: add support for the new frontend-system (alpha)
- 0c1e93a: Aligned the exported component names with other plugins and the Backstage recommendations. Please use the exported `AcrImagesEntityContent` component instead of `AcrPage`. `AcrPage` is still exported, but deprecated and might be removed in the future.

## 1.8.8

### Patch Changes

- f9270df: fix `react-use` compile issue and update plugin description

## 1.8.7

### Patch Changes

- 350250c: Updated dependency `@testing-library/jest-dom` to `6.6.3`.
- 18f9d9d: Updated dependency `@types/node` to `18.19.68`.

## 1.8.6

### Patch Changes

- a6e850f: Updated dependency `msw` to `1.3.5`.

## 1.8.5

### Patch Changes

- 33adcac: Removed `export-dynamic` script and Janus IDP cli from the build process and npm release.

## 1.8.4

### Patch Changes

- 0fe224c: Bumping the @janus-cli/shared-react dependency to ^2.13.0

## 1.8.3

### Patch Changes

- 562f8fa: Backstage version bump to v1.32.2

## 1.8.2

### Patch Changes

- 6b97b5f: Backstage version bump to v1.31.2

## 1.8.1

### Patch Changes

- e72af66: The acr from the [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins/tree/main/plugins/acr) repository was migrated to the community plugins. The migration was performed by following the manual migration steps outlined in the [Community Plugins CONTRIBUTING guide](https://github.com/backstage/community-plugins/blob/main/CONTRIBUTING.md#migrating-a-plugin)

- **@janus-idp/cli:** upgraded to 1.13.2

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.3

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.2

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.1

### Dependencies

- **@janus-idp/cli:** upgraded to 1.13.1

## @janus-idp/backstage-plugin-acr [1.7.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.7.7...@janus-idp/backstage-plugin-acr@1.7.8) (2024-08-06)

### Bug Fixes

- **acr:** revert downgrade of shared-react and janus-cli ([#2009](https://github.com/janus-idp/backstage-plugins/issues/2009)) ([8c28891](https://github.com/janus-idp/backstage-plugins/commit/8c288913e07a6b744aa1b78afbbb9b267d3aad05))

## @janus-idp/backstage-plugin-acr [1.7.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.7.6...@janus-idp/backstage-plugin-acr@1.7.7) (2024-08-06)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.0.0
- **@janus-idp/cli:** upgraded to 1.0.0

## @janus-idp/backstage-plugin-acr [1.7.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.7.5...@janus-idp/backstage-plugin-acr@1.7.6) (2024-08-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.0

## @janus-idp/backstage-plugin-acr [1.7.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.7.4...@janus-idp/backstage-plugin-acr@1.7.5) (2024-08-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.0

## @janus-idp/backstage-plugin-acr [1.7.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.7.3...@janus-idp/backstage-plugin-acr@1.7.4) (2024-08-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.0

## @janus-idp/backstage-plugin-acr [1.7.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.7.2...@janus-idp/backstage-plugin-acr@1.7.3) (2024-08-02)

### Bug Fixes

- **deps:** downgrade shared-react in acr ([#1996](https://github.com/janus-idp/backstage-plugins/issues/1996)) ([3d669d2](https://github.com/janus-idp/backstage-plugins/commit/3d669d2024bb773cb98db029c3c0a827692e071f))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.0

## @janus-idp/backstage-plugin-acr [1.7.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.7.1...@janus-idp/backstage-plugin-acr@1.7.2) (2024-08-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.10.0

## @janus-idp/backstage-plugin-acr [1.7.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.7.0...@janus-idp/backstage-plugin-acr@1.7.1) (2024-07-26)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.9.0

## @janus-idp/backstage-plugin-acr [1.7.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.6.3...@janus-idp/backstage-plugin-acr@1.7.0) (2024-07-25)

### Features

- **deps:** update to backstage 1.29 ([#1900](https://github.com/janus-idp/backstage-plugins/issues/1900)) ([f53677f](https://github.com/janus-idp/backstage-plugins/commit/f53677fb02d6df43a9de98c43a9f101a6db76802))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.9.0
- **@janus-idp/cli:** upgraded to 1.13.0

## @janus-idp/backstage-plugin-acr [1.6.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.6.2...@janus-idp/backstage-plugin-acr@1.6.3) (2024-07-24)

### Bug Fixes

- **deps:** move backend-test-utils to devDependencies ([#1944](https://github.com/janus-idp/backstage-plugins/issues/1944)) ([9052a3f](https://github.com/janus-idp/backstage-plugins/commit/9052a3f41cae1cd57fb8f52033ea2c6f752f64fe))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.8.0

## @janus-idp/backstage-plugin-acr [1.6.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.6.1...@janus-idp/backstage-plugin-acr@1.6.2) (2024-07-24)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.8.0

## @janus-idp/backstage-plugin-acr [1.6.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.6.0...@janus-idp/backstage-plugin-acr@1.6.1) (2024-07-23)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.8.0

## @janus-idp/backstage-plugin-acr [1.6.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.5.1...@janus-idp/backstage-plugin-acr@1.6.0) (2024-07-23)

### Features

- **deps:** update to backstage 1.28 ([#1891](https://github.com/janus-idp/backstage-plugins/issues/1891)) ([1ba1108](https://github.com/janus-idp/backstage-plugins/commit/1ba11088e0de60e90d138944267b83600dc446e5))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.8.0

## @janus-idp/backstage-plugin-acr [1.5.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.5.0...@janus-idp/backstage-plugin-acr@1.5.1) (2024-06-19)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.7.1
- **@janus-idp/cli:** upgraded to 1.11.1

## @janus-idp/backstage-plugin-acr [1.5.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.14...@janus-idp/backstage-plugin-acr@1.5.0) (2024-06-13)

### Features

- **deps:** update to backstage 1.27 ([#1683](https://github.com/janus-idp/backstage-plugins/issues/1683)) ([a14869c](https://github.com/janus-idp/backstage-plugins/commit/a14869c3f4177049cb8d6552b36c3ffd17e7997d))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.7.0
- **@janus-idp/cli:** upgraded to 1.11.0

## @janus-idp/backstage-plugin-acr [1.4.14](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.13...@janus-idp/backstage-plugin-acr@1.4.14) (2024-06-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.1

## @janus-idp/backstage-plugin-acr [1.4.13](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.12...@janus-idp/backstage-plugin-acr@1.4.13) (2024-06-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.0

## @janus-idp/backstage-plugin-acr [1.4.12](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.11...@janus-idp/backstage-plugin-acr@1.4.12) (2024-06-04)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.4

## @janus-idp/backstage-plugin-acr [1.4.11](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.10...@janus-idp/backstage-plugin-acr@1.4.11) (2024-06-03)

## @janus-idp/backstage-plugin-acr [1.4.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.9...@janus-idp/backstage-plugin-acr@1.4.10) (2024-06-03)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.9.0

## @janus-idp/backstage-plugin-acr [1.4.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.8...@janus-idp/backstage-plugin-acr@1.4.9) (2024-05-31)

## @janus-idp/backstage-plugin-acr [1.4.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.7...@janus-idp/backstage-plugin-acr@1.4.8) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.10

## @janus-idp/backstage-plugin-acr [1.4.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.6...@janus-idp/backstage-plugin-acr@1.4.7) (2024-05-29)

### Bug Fixes

- **release:** change problematic plugins to private ([#1738](https://github.com/janus-idp/backstage-plugins/issues/1738)) ([69176bd](https://github.com/janus-idp/backstage-plugins/commit/69176bd75ccd842a313445e096223ecc339b655b))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.3
- **@janus-idp/cli:** upgraded to 1.8.9

## @janus-idp/backstage-plugin-acr [1.4.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.5...@janus-idp/backstage-plugin-acr@1.4.6) (2024-05-29)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.3

## @janus-idp/backstage-plugin-acr [1.4.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.4...@janus-idp/backstage-plugin-acr@1.4.5) (2024-05-29)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.3

## @janus-idp/backstage-plugin-acr [1.4.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.3...@janus-idp/backstage-plugin-acr@1.4.4) (2024-05-28)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.3
- **@janus-idp/cli:** upgraded to 1.8.8

## @janus-idp/backstage-plugin-acr [1.4.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.2...@janus-idp/backstage-plugin-acr@1.4.3) (2024-05-17)

## @janus-idp/backstage-plugin-acr [1.4.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.1...@janus-idp/backstage-plugin-acr@1.4.2) (2024-05-16)

## @janus-idp/backstage-plugin-acr [1.4.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.4.0...@janus-idp/backstage-plugin-acr@1.4.1) (2024-05-16)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.2
- **@janus-idp/cli:** upgraded to 1.8.7

## @janus-idp/backstage-plugin-acr [1.4.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.3.6...@janus-idp/backstage-plugin-acr@1.4.0) (2024-05-14)

### Features

- **deps:** use RHDH themes in the backstage app and dev pages ([#1480](https://github.com/janus-idp/backstage-plugins/issues/1480)) ([8263bf0](https://github.com/janus-idp/backstage-plugins/commit/8263bf099736cbb0d0f2316082d338ba81fa6927))

## @janus-idp/backstage-plugin-acr [1.3.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.3.5...@janus-idp/backstage-plugin-acr@1.3.6) (2024-05-09)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.1
- **@janus-idp/cli:** upgraded to 1.8.6

## @janus-idp/backstage-plugin-acr [1.3.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.3.4...@janus-idp/backstage-plugin-acr@1.3.5) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.5

## @janus-idp/backstage-plugin-acr [1.3.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.3.3...@janus-idp/backstage-plugin-acr@1.3.4) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.4

## @janus-idp/backstage-plugin-acr [1.3.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.3.2...@janus-idp/backstage-plugin-acr@1.3.3) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.3

## @janus-idp/backstage-plugin-acr [1.3.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.3.1...@janus-idp/backstage-plugin-acr@1.3.2) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.2

## @janus-idp/backstage-plugin-acr [1.3.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.3.0...@janus-idp/backstage-plugin-acr@1.3.1) (2024-04-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.1

## @janus-idp/backstage-plugin-acr [1.3.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.35...@janus-idp/backstage-plugin-acr@1.3.0) (2024-04-15)

### Features

- checkPluginVersion.sh bump plugins for 1.2.0 release ([#1511](https://github.com/janus-idp/backstage-plugins/issues/1511)) ([73c6588](https://github.com/janus-idp/backstage-plugins/commit/73c6588adb7e8c20907b06f2a8ef248cfd4332e4))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.6.0
- **@janus-idp/cli:** upgraded to 1.8.0

## @janus-idp/backstage-plugin-acr [1.2.35](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.34...@janus-idp/backstage-plugin-acr@1.2.35) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.10

## @janus-idp/backstage-plugin-acr [1.2.34](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.33...@janus-idp/backstage-plugin-acr@1.2.34) (2024-04-09)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.5

## @janus-idp/backstage-plugin-acr [1.2.33](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.32...@janus-idp/backstage-plugin-acr@1.2.33) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.9

## @janus-idp/backstage-plugin-acr [1.2.32](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.31...@janus-idp/backstage-plugin-acr@1.2.32) (2024-04-08)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.4

## @janus-idp/backstage-plugin-acr [1.2.31](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.30...@janus-idp/backstage-plugin-acr@1.2.31) (2024-04-05)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.4
- **@janus-idp/cli:** upgraded to 1.7.8

## @janus-idp/backstage-plugin-acr [1.2.30](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.29...@janus-idp/backstage-plugin-acr@1.2.30) (2024-04-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.7

## @janus-idp/backstage-plugin-acr [1.2.29](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.28...@janus-idp/backstage-plugin-acr@1.2.29) (2024-03-29)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.3
- **@janus-idp/cli:** upgraded to 1.7.6

## @janus-idp/backstage-plugin-acr [1.2.28](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.27...@janus-idp/backstage-plugin-acr@1.2.28) (2024-03-04)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.5

## @janus-idp/backstage-plugin-acr [1.2.27](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.26...@janus-idp/backstage-plugin-acr@1.2.27) (2024-02-27)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.4

## @janus-idp/backstage-plugin-acr [1.2.26](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.25...@janus-idp/backstage-plugin-acr@1.2.26) (2024-02-26)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.3

## @janus-idp/backstage-plugin-acr [1.2.25](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.24...@janus-idp/backstage-plugin-acr@1.2.25) (2024-02-21)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.2
- **@janus-idp/cli:** upgraded to 1.7.2

## @janus-idp/backstage-plugin-acr [1.2.24](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.23...@janus-idp/backstage-plugin-acr@1.2.24) (2024-02-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.1

## @janus-idp/backstage-plugin-acr [1.2.23](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.22...@janus-idp/backstage-plugin-acr@1.2.23) (2024-02-02)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.1

## @janus-idp/backstage-plugin-acr [1.2.22](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.21...@janus-idp/backstage-plugin-acr@1.2.22) (2024-01-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.0

## @janus-idp/backstage-plugin-acr [1.2.21](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.20...@janus-idp/backstage-plugin-acr@1.2.21) (2024-01-30)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.5.0

## @janus-idp/backstage-plugin-acr [1.2.20](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.19...@janus-idp/backstage-plugin-acr@1.2.20) (2024-01-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.6.0

## @janus-idp/backstage-plugin-acr [1.2.19](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.18...@janus-idp/backstage-plugin-acr@1.2.19) (2024-01-17)

### Other changes

- **web-terminal:** remove TerminalComponent test race condition issue ([#1071](https://github.com/janus-idp/backstage-plugins/issues/1071)) ([05ee8dc](https://github.com/janus-idp/backstage-plugins/commit/05ee8dc8812c012217d7fc9de24cd86843ed9642)), closes [#1070](https://github.com/janus-idp/backstage-plugins/issues/1070)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.4.0

## @janus-idp/backstage-plugin-acr [1.2.18](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.17...@janus-idp/backstage-plugin-acr@1.2.18) (2024-01-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.5.0

## @janus-idp/backstage-plugin-acr [1.2.17](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.16...@janus-idp/backstage-plugin-acr@1.2.17) (2023-12-22)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.3.0

## @janus-idp/backstage-plugin-acr [1.2.16](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.15...@janus-idp/backstage-plugin-acr@1.2.16) (2023-12-20)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.2.0

## @janus-idp/backstage-plugin-acr [1.2.15](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.14...@janus-idp/backstage-plugin-acr@1.2.15) (2023-12-14)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.1.0

## @janus-idp/backstage-plugin-acr [1.2.14](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.13...@janus-idp/backstage-plugin-acr@1.2.14) (2023-12-07)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.7

## @janus-idp/backstage-plugin-acr [1.2.13](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.12...@janus-idp/backstage-plugin-acr@1.2.13) (2023-11-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.6

## @janus-idp/backstage-plugin-acr [1.2.12](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.11...@janus-idp/backstage-plugin-acr@1.2.12) (2023-11-23)

### Bug Fixes

- add config partials for dynamic frontend plugins ([#965](https://github.com/janus-idp/backstage-plugins/issues/965)) ([b01e55e](https://github.com/janus-idp/backstage-plugins/commit/b01e55e877278afc5de8d28a4c687a6989566bdc))

## @janus-idp/backstage-plugin-acr [1.2.11](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.10...@janus-idp/backstage-plugin-acr@1.2.11) (2023-11-23)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.0.1

## @janus-idp/backstage-plugin-acr [1.2.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.9...@janus-idp/backstage-plugin-acr@1.2.10) (2023-11-22)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.5

## @janus-idp/backstage-plugin-acr [1.2.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.8...@janus-idp/backstage-plugin-acr@1.2.9) (2023-11-21)

### Bug Fixes

- sync versions in dynamic assets and publish derived packages as additional packages ([#963](https://github.com/janus-idp/backstage-plugins/issues/963)) ([7d0a386](https://github.com/janus-idp/backstage-plugins/commit/7d0a38609b4a18b54c75378a150e8b5c3ba8ff43))

## @janus-idp/backstage-plugin-acr [1.2.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.7...@janus-idp/backstage-plugin-acr@1.2.8) (2023-11-20)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.4

## @janus-idp/backstage-plugin-acr [1.2.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.6...@janus-idp/backstage-plugin-acr@1.2.7) (2023-11-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.3

## @janus-idp/backstage-plugin-acr [1.2.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.5...@janus-idp/backstage-plugin-acr@1.2.6) (2023-11-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.2

## @janus-idp/backstage-plugin-acr [1.2.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.4...@janus-idp/backstage-plugin-acr@1.2.5) (2023-11-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.1

## @janus-idp/backstage-plugin-acr [1.2.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.3...@janus-idp/backstage-plugin-acr@1.2.4) (2023-11-07)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.0

## @janus-idp/backstage-plugin-acr [1.2.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.2...@janus-idp/backstage-plugin-acr@1.2.3) (2023-11-06)

### Bug Fixes

- **cli:** add default scalprum config ([#909](https://github.com/janus-idp/backstage-plugins/issues/909)) ([d74fc72](https://github.com/janus-idp/backstage-plugins/commit/d74fc72ab7e0a843da047c7b6570d8a6fbc068e1))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.3.3

## @janus-idp/backstage-plugin-acr [1.2.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.1...@janus-idp/backstage-plugin-acr@1.2.2) (2023-11-06)

### Documentation

- update frontend plugin docs to use EntityLayout instead of EntityPageLayout ([#907](https://github.com/janus-idp/backstage-plugins/issues/907)) ([aa91bba](https://github.com/janus-idp/backstage-plugins/commit/aa91bba4c7a43de416258eb019724e21c7cf4bb8))

## @janus-idp/backstage-plugin-acr [1.2.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.2.0...@janus-idp/backstage-plugin-acr@1.2.1) (2023-11-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.3.2

## @janus-idp/backstage-plugin-acr [1.2.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.1.7...@janus-idp/backstage-plugin-acr@1.2.0) (2023-11-01)

### Features

- **dynamic-plugins:** publish dynamic assets for all frontend plugins ([#896](https://github.com/janus-idp/backstage-plugins/issues/896)) ([dcfb0ac](https://github.com/janus-idp/backstage-plugins/commit/dcfb0ac56769c82f6b8b2cef2726251e0b60c375))

## @janus-idp/backstage-plugin-acr [1.1.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.1.6...@janus-idp/backstage-plugin-acr@1.1.7) (2023-10-23)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 2.0.0

## @janus-idp/backstage-plugin-acr [1.1.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.1.5...@janus-idp/backstage-plugin-acr@1.1.6) (2023-10-19)

### Documentation

- **acr:** updates README and light theme image ([#847](https://github.com/janus-idp/backstage-plugins/issues/847)) ([5f933a5](https://github.com/janus-idp/backstage-plugins/commit/5f933a5618171051ae30f0c7d2e473df386d8944))

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.3

## @janus-idp/backstage-plugin-acr [1.1.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.1.4...@janus-idp/backstage-plugin-acr@1.1.5) (2023-10-16)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.2

## @janus-idp/backstage-plugin-acr [1.1.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.1.3...@janus-idp/backstage-plugin-acr@1.1.4) (2023-09-22)

### Dependencies

- **@janus-idp/shared-react:** upgraded to 1.3.1

## @janus-idp/backstage-plugin-acr [1.1.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.1.2...@janus-idp/backstage-plugin-acr@1.1.3) (2023-09-07)

### Documentation

- **acr:** update acr README.md to show how to create bearer/basic tokens ([#717](https://github.com/janus-idp/backstage-plugins/issues/717)) ([ebb0333](https://github.com/janus-idp/backstage-plugins/commit/ebb0333fbf6ab2a0572bdb2e1ad3b27cfe5c6e1b))

## @janus-idp/backstage-plugin-acr [1.1.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.1.1...@janus-idp/backstage-plugin-acr@1.1.2) (2023-09-05)

### Documentation

- **acr:** updated serviceEntityPage in README ([#701](https://github.com/janus-idp/backstage-plugins/issues/701)) ([fe172f6](https://github.com/janus-idp/backstage-plugins/commit/fe172f6c086b281b177d6859d3b06dc772097428))

## @janus-idp/backstage-plugin-acr [1.1.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.1.0...@janus-idp/backstage-plugin-acr@1.1.1) (2023-08-28)

### Documentation

- acr plugin documentation ([#683](https://github.com/janus-idp/backstage-plugins/issues/683)) ([0073471](https://github.com/janus-idp/backstage-plugins/commit/0073471d6d7b07c1cdf53fd9dd949b740bea12db))

## @janus-idp/backstage-plugin-acr [1.1.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-acr@1.0.0...@janus-idp/backstage-plugin-acr@1.1.0) (2023-08-14)

### Features

- **ts:** transpile each plugin separately ([#634](https://github.com/janus-idp/backstage-plugins/issues/634)) ([b94c4dc](https://github.com/janus-idp/backstage-plugins/commit/b94c4dc50ada328e5ce1bed5fb7c76f64607e1ee))

## @janus-idp/backstage-plugin-acr 1.0.0 (2023-07-25)

### Features

- **acr:** azure container registry plugin ([#483](https://github.com/janus-idp/backstage-plugins/issues/483)) ([b2e6188](https://github.com/janus-idp/backstage-plugins/commit/b2e6188d49e689c306836bb2e9bc72697d687e49))
