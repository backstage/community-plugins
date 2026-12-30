# @backstage-community/plugin-sonarqube-react

## 1.6.0

### Minor Changes

- 0287b18: Backstage version bump to v1.58.0

## 1.5.1

### Patch Changes

- 935dace: Dropped React 16 and 17 and React Router versions before 6.30.2 from the supported peer dependency ranges. React 18 and React Router 6.30.2 or later are now required.

## 1.5.0

### Minor Changes

- e3b8fb7: Backstage version bump to v1.57.1

## 1.4.0

### Minor Changes

- 4b874dd: Backstage version bump to v1.56.2

## 1.3.0

### Minor Changes

- 90d3e26: The SonarQube card now displays the number of security hotspots and the technical debt alongside the existing hotspot review percentage and code smell information.

  Technical debt is formatted as a work duration. The working day length can be configured globally with `sonarqube.technicalDebt.hoursInDay` and overridden per SonarQube instance using `sonarqube.instances[].technicalDebt.hoursInDay`. The default is 8 hours, matching SonarQube's default.

  The keys of the public `Metrics` type are now optional. They were required, so every added metric key broke the consumers building a `FindingSummary`, which is what made adding `security_hotspots` and `sqale_index` a breaking change rather than an additive one.

## 1.2.0

### Minor Changes

- 65ec51e: Backstage version bump to v1.50.2
- 70c356d: Backstage version bump to v1.54.5

## 1.1.0

### Minor Changes

- 188e3e6: Backstage version bump to v1.49.3

## 1.0.0

### Major Changes

- 39ef4af: A new `GET /entities/:kind/:namespace/:name/summary` endpoint has been introduced, which resolves the entity, reads the `sonarqube.org/project-key` annotation, and fetches findings and instance URL server-side. This replaces the old `/findings` and `/instanceUrl` endpoints (now deprecated), removing the need for the frontend to parse annotations or pass project keys directly.

  **BREAKING**: The `SonarQubeApi` interface has been consolidated from two methods (`getFindingSummary` and `getFindingSummaries`) into a single `getSummaries` method that accepts an array of `Entity` objects (instead of `componentKey`/`projectInstance` options).

  The `<SonarQubeCard />` component now displays more specific error messages.

## 0.15.0

### Minor Changes

- 3b18fd5: Backstage version bump to v1.47.2

## 0.14.0

### Minor Changes

- 7a2bd54: Backstage version bump to v1.46.1

## 0.13.0

### Minor Changes

- 5125502: Backstage version bump to v1.45.1

## 0.12.0

### Minor Changes

- 87abf0b: Backstage version bump to v1.44.0

## 0.11.0

### Minor Changes

- 28530b1: Backstage version bump to v1.43.2

## 0.10.0

### Minor Changes

- dcffece: Backstage version bump to v1.42.3

## 0.9.0

### Minor Changes

- 6d6b976: Backstage version bump to v1.41.1

## 0.8.1

### Patch Changes

- b64dc92: Fixed bug in SonarQubeRelatedEntitiesOverview where the projectInstance was always undefined

## 0.8.0

### Minor Changes

- ad4279b: Backstage version bump to v1.40.2

## 0.7.0

### Minor Changes

- f3284e7: Backstage version bump to v1.39.0

## 0.6.0

### Minor Changes

- 8be1894: Upgraded to Backstage release 1.38

## 0.5.0

### Minor Changes

- a751abb: Backstage version bump to v1.37.0

## 0.4.0

### Minor Changes

- dc47683: Backstage version bump to v1.35.1

## 0.3.0

### Minor Changes

- fb4e8b5: Backstage version bump to v1.34.1

## 0.2.3

### Patch Changes

- 4d0cdf5: Backstage version bump to v1.32.2

## 0.2.2

### Patch Changes

- 3ef2d79: Backstage version bump to v1.31.2

## 0.2.1

### Patch Changes

- 2143e5e: Backstage version bump to v1.30.2

## 0.2.0

### Minor Changes

- 389e0a2: Enhancement to support tabular list of sonarqube views

## 0.1.17

### Patch Changes

- eabcfbf: version:bump to v1.29.1

## 0.1.16

### Patch Changes

- 193a2a3: Migrated from the [backstage/backstage](https://github.com/backstage/backstage) monorepo.

## 0.1.15

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.2
  - @backstage/catalog-model@1.4.5

## 0.1.14

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.5
  - @backstage/core-plugin-api@1.9.1

## 0.1.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/catalog-model@1.4.5-next.0

## 0.1.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/core-plugin-api@1.9.1-next.0

## 0.1.13

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.4
  - @backstage/core-plugin-api@1.9.0

## 0.1.13-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/catalog-model@1.4.4-next.0

## 0.1.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/core-plugin-api@1.8.3-next.0

## 0.1.12

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2
  - @backstage/catalog-model@1.4.3

## 0.1.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/catalog-model@1.4.3

## 0.1.11

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/catalog-model@1.4.3

## 0.1.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/catalog-model@1.4.3

## 0.1.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/catalog-model@1.4.3

## 0.1.10

### Patch Changes

- 6c2b872153: Add official support for React 18.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.0
  - @backstage/catalog-model@1.4.3

## 0.1.10-next.0

### Patch Changes

- 6c2b872153: Add official support for React 18.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/catalog-model@1.4.3

## 0.1.9

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.7.0
  - @backstage/catalog-model@1.4.3

## 0.1.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.7.0-next.1
  - @backstage/catalog-model@1.4.3-next.0

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/catalog-model@1.4.2

## 0.1.8

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/catalog-model@1.4.2
  - @backstage/core-plugin-api@1.6.0

## 0.1.8-next.3

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/catalog-model@1.4.2-next.2
  - @backstage/core-plugin-api@1.6.0-next.3

## 0.1.8-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.6.0-next.2
  - @backstage/catalog-model@1.4.2-next.1

## 0.1.8-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.2-next.0
  - @backstage/core-plugin-api@1.6.0-next.1

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.6.0-next.0
  - @backstage/catalog-model@1.4.1

## 0.1.7

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.5.3
  - @backstage/catalog-model@1.4.1

## 0.1.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.5.3-next.1
  - @backstage/catalog-model@1.4.1-next.0

## 0.1.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.5.3-next.0

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.1-next.0
  - @backstage/core-plugin-api@1.5.2

## 0.1.6

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.5.2
  - @backstage/catalog-model@1.4.0

## 0.1.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.0-next.1
  - @backstage/core-plugin-api@1.5.2-next.0

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.0-next.0
  - @backstage/core-plugin-api@1.5.2-next.0

## 0.1.5

### Patch Changes

- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-plugin-api@1.5.1
  - @backstage/catalog-model@1.3.0

## 0.1.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.3.0-next.0
  - @backstage/core-plugin-api@1.5.1-next.1

## 0.1.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/catalog-model@1.2.1

## 0.1.5-next.0

### Patch Changes

- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-plugin-api@1.5.1-next.0
  - @backstage/catalog-model@1.2.1

## 0.1.4

### Patch Changes

- 928a12a9b3e: Internal refactor of `/alpha` exports.
- 8ae65a0bc1d: Moved imports from `/alpha` to main public exports.
- Updated dependencies
  - @backstage/core-plugin-api@1.5.0
  - @backstage/catalog-model@1.2.1

## 0.1.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.5.0-next.2

## 0.1.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.4.1-next.1
  - @backstage/catalog-model@1.2.1-next.1

## 0.1.4-next.0

### Patch Changes

- 928a12a9b3: Internal refactor of `/alpha` exports.
- 8ae65a0bc1: Moved imports from `/alpha` to main public exports.
- Updated dependencies
  - @backstage/core-plugin-api@1.4.1-next.0
  - @backstage/catalog-model@1.2.1-next.0

## 0.1.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.0
  - @backstage/core-plugin-api@1.4.0

## 0.1.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.0-next.1
  - @backstage/core-plugin-api@1.3.0

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.6-next.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5
  - @backstage/core-plugin-api@1.3.0

## 0.1.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.3.0-next.1
  - @backstage/catalog-model@1.1.5-next.1

## 0.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.1
  - @backstage/core-plugin-api@1.2.1-next.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.0
  - @backstage/core-plugin-api@1.2.0

## 0.1.0

### Minor Changes

- 6b59903bfa: Parts of plugin-sonarqube have been moved into a new plugin-sonarqube-react package. Additionally some types that were
  previously internal to plugin-sonarqube have been made public and will allow access for third-parties. As the sonarqube
  plugin has not yet reached 1.0 breaking changes are expected in the future. As such exports of plugin-sonarqube-react
  require importing via the `/alpha` entrypoint:

  ```ts
  import { sonarQubeApiRef } from '@backstage-community/plugin-sonarqube-react/alpha';

  const sonarQubeApi = useApi(sonarQubeApiRef);
  ```

  Moved from plugin-sonarqube to plugin-sonarqube-react:

  - isSonarQubeAvailable
  - SONARQUBE_PROJECT_KEY_ANNOTATION

  Exports that been introduced to plugin-sonarqube-react are documented in the [API report](https://github.com/backstage/backstage/blob/master/plugins/sonarqube-react/api-report.md).

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.2.0
  - @backstage/catalog-model@1.1.4
