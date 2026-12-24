# @backstage-community/plugin-stack-overflow

## 0.25.0

### Minor Changes

- 0592e5d: Backstage version bump to v1.58.0

## 0.24.2

### Patch Changes

- 935dace: Dropped React 16 and 17 and React Router versions before 6.30.2 from the supported peer dependency ranges. React 18 and React Router 6.30.2 or later are now required.

## 0.24.1

### Patch Changes

- fee9ed3: Remove unused dependencies reported by Knip.

## 0.24.0

### Minor Changes

- 6bdec50: Backstage version bump to v1.57.1

### Patch Changes

- 6bdec50: The question and search result links now use the Backstage UI `Link` component. Questions on the home page card open in a new tab.

## 0.23.0

### Minor Changes

- 8b05c25: Backstage version bump to v1.56.2

## 0.22.0

### Minor Changes

- 44bdad1: Backstage version bump to v1.55.1

## 0.21.0

### Minor Changes

- 850e63f: Backstage version bump to v1.54.5

## 0.20.0

### Minor Changes

- e72d713: Backstage version bump to v1.53.0

## 0.19.0

### Minor Changes

- bf34ea3: Backstage version bump to v1.52.0

## 0.18.0

### Minor Changes

- 816f860: Backstage version bump to v1.51.0

## 0.17.0

### Minor Changes

- 6056e8a: Backstage version bump to v1.50.2

## 0.16.0

### Minor Changes

- 19f286a: Backstage version bump to v1.49.2

## 0.15.0

### Minor Changes

- c682282: Backstage version bump to v1.48.2

## 0.14.1

### Patch Changes

- fc67402: Updated dependency `qs` to `^6.14.2`.

## 0.14.0

### Minor Changes

- 3789137: Backstage version bump to v1.47.2

## 0.13.0

### Minor Changes

- 9dc6598: Backstage version bump to v1.46.1

## 0.12.0

### Minor Changes

- 46430b1: Backstage version bump to v1.45.1

## 0.11.0

### Minor Changes

- be33f5f: Backstage version bump to v1.44.0

## 0.10.0

### Minor Changes

- 27b8761: Backstage version bump to v1.43.2

## 0.9.0

### Minor Changes

- f72bb73: Backstage version bump to v1.42.5

### Patch Changes

- f72bb73: Fixed an issue causing the `StackOverflowSearchResultListItem` component to have extra indentation in its layout.

## 0.8.0

### Minor Changes

- 40bc45b: Backstage version bump to v1.40.2

## 0.7.0

### Minor Changes

- b7635f9: Backstage version bump to v1.39.0

## 0.6.0

### Minor Changes

- 8d80ddb: Backstage version bump to v1.38.1

## 0.5.1

### Patch Changes

- 4aad9f3: remove unused devDependency `canvas`

## 0.5.0

### Minor Changes

- 59f21b2: Backstage version bump to v1.37.0

## 0.4.0

### Minor Changes

- 7d15ec1: Backstage version bump to v1.36.1

## 0.3.0

### Minor Changes

- 6404095: Backstage version bump to v1.35.1

## 0.2.0

### Minor Changes

- 453e8ae: Backstage version bump to v1.34.1

## 0.1.33

### Patch Changes

- bd443d6: Backstage version bump to v1.32.2

## 0.1.32

### Patch Changes

- 04b3ce4: Backstage version bump to v1.30.2

## 0.1.31

### Patch Changes

- aeaa815: version:bump to v1.29.1

## 0.1.30

### Patch Changes

- 193a2a3: Migrated from the [backstage/backstage](https://github.com/backstage/backstage) monorepo.

## 0.1.29

### Patch Changes

- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- cb1e3b0: Updated dependency `@testing-library/dom` to `^10.0.0`.
- Updated dependencies
  - @backstage/plugin-search-react@1.7.10
  - @backstage/plugin-home-react@0.1.12
  - @backstage/core-components@0.14.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.4
  - @backstage/config@1.2.0
  - @backstage/plugin-search-common@1.2.11

## 0.1.29-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.4-next.1
  - @backstage/config@1.2.0
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/plugin-home-react@0.1.12-next.0
  - @backstage/plugin-search-common@1.2.11
  - @backstage/plugin-search-react@1.7.10-next.1

## 0.1.29-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.4-next.0
  - @backstage/config@1.2.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.4-next.0
  - @backstage/plugin-home-react@0.1.12-next.0
  - @backstage/plugin-search-common@1.2.11
  - @backstage/plugin-search-react@1.7.10-next.0

## 0.1.28

### Patch Changes

- e8f026a: Use ESM exports of react-use library
- Updated dependencies
  - @backstage/core-components@0.14.3
  - @backstage/plugin-search-react@1.7.9
  - @backstage/frontend-plugin-api@0.6.3
  - @backstage/plugin-home-react@0.1.11
  - @backstage/core-plugin-api@1.9.1
  - @backstage/config@1.2.0
  - @backstage/plugin-search-common@1.2.11

## 0.1.27

### Patch Changes

- e8f026a: Use ESM exports of react-use library
- Updated dependencies
  - @backstage/core-components@0.14.2
  - @backstage/plugin-search-react@1.7.8
  - @backstage/frontend-plugin-api@0.6.2
  - @backstage/plugin-home-react@0.1.10
  - @backstage/core-plugin-api@1.9.1
  - @backstage/config@1.2.0
  - @backstage/plugin-search-common@1.2.11

## 0.1.26

### Patch Changes

- c6779ac: fix: fix decode issues in title and author fields in `StackOverflowSearchResultListItem`
- 6429213: Added ESLint rule `no-top-level-material-ui-4-imports` in the `stack-overflow` plugin to migrate the Material UI imports.
- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/core-components@0.14.1
  - @backstage/plugin-search-common@1.2.11
  - @backstage/plugin-home-react@0.1.9
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.1
  - @backstage/plugin-search-react@1.7.7

## 0.1.26-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.2
  - @backstage/frontend-plugin-api@0.6.1-next.2
  - @backstage/plugin-home-react@0.1.9-next.2
  - @backstage/plugin-search-react@1.7.7-next.2
  - @backstage/config@1.2.0-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/plugin-search-common@1.2.11-next.1

## 0.1.26-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0-next.1
  - @backstage/core-components@0.14.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/frontend-plugin-api@0.6.1-next.1
  - @backstage/plugin-home-react@0.1.9-next.1
  - @backstage/plugin-search-react@1.7.7-next.1
  - @backstage/plugin-search-common@1.2.11-next.1

## 0.1.26-next.0

### Patch Changes

- c6779ac: fix: fix decode issues in title and author fields in `StackOverflowSearchResultListItem`
- Updated dependencies
  - @backstage/core-components@0.14.1-next.0
  - @backstage/plugin-search-common@1.2.11-next.0
  - @backstage/plugin-home-react@0.1.9-next.0
  - @backstage/config@1.1.2-next.0
  - @backstage/core-plugin-api@1.9.1-next.0
  - @backstage/plugin-search-react@1.7.7-next.0
  - @backstage/frontend-plugin-api@0.6.1-next.0

## 0.1.25

### Patch Changes

- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- c1bc331: Fixes a bug that made the API return questions not related to the tags provided
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0
  - @backstage/core-components@0.14.0
  - @backstage/core-plugin-api@1.9.0
  - @backstage/plugin-search-react@1.7.6
  - @backstage/plugin-home-react@0.1.8
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.10

## 0.1.25-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.0-next.2
  - @backstage/plugin-home-react@0.1.8-next.3
  - @backstage/config@1.1.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.3
  - @backstage/plugin-search-common@1.2.10
  - @backstage/plugin-search-react@1.7.6-next.3

## 0.1.25-next.2

### Patch Changes

- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- Updated dependencies
  - @backstage/core-components@0.14.0-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.2
  - @backstage/plugin-search-react@1.7.6-next.2
  - @backstage/plugin-home-react@0.1.8-next.2
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.10

## 0.1.25-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0-next.1
  - @backstage/core-components@0.14.0-next.0
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/plugin-search-react@1.7.6-next.1
  - @backstage/plugin-home-react@0.1.8-next.1
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.10

## 0.1.25-next.0

### Patch Changes

- c1bc331: Fixes a bug that made the API return questions not related to the tags provided
- Updated dependencies
  - @backstage/frontend-plugin-api@0.5.1-next.0
  - @backstage/plugin-home-react@0.1.8-next.0
  - @backstage/core-components@0.13.10
  - @backstage/plugin-search-react@1.7.6-next.0
  - @backstage/config@1.1.1
  - @backstage/core-plugin-api@1.8.2
  - @backstage/plugin-search-common@1.2.10

## 0.1.24

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/frontend-plugin-api@0.5.0
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/plugin-home-react@0.1.7
  - @backstage/plugin-search-react@1.7.5
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.10

## 0.1.24-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.1-next.2
  - @backstage/plugin-home-react@0.1.7-next.2
  - @backstage/plugin-search-react@1.7.5-next.2

## 0.1.24-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/core-components@0.13.10-next.1
  - @backstage/frontend-plugin-api@0.4.1-next.1
  - @backstage/plugin-home-react@0.1.7-next.1
  - @backstage/plugin-search-react@1.7.5-next.1
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.9

## 0.1.24-next.0

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10-next.0
  - @backstage/frontend-plugin-api@0.4.1-next.0
  - @backstage/plugin-home-react@0.1.7-next.0
  - @backstage/plugin-search-react@1.7.5-next.0
  - @backstage/config@1.1.1
  - @backstage/core-plugin-api@1.8.1
  - @backstage/plugin-search-common@1.2.9

## 0.1.23

### Patch Changes

- 5814122: Updated `/alpha` exports to fit new naming patterns.
- 36c94b8: Refactor of the alpha exports due to API change in how extension IDs are constructed.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/frontend-plugin-api@0.4.0
  - @backstage/core-components@0.13.9
  - @backstage/theme@0.5.0
  - @backstage/plugin-search-react@1.7.4
  - @backstage/plugin-home-react@0.1.6
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.9

## 0.1.23-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home-react@0.1.6-next.3
  - @backstage/core-components@0.13.9-next.3
  - @backstage/config@1.1.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/frontend-plugin-api@0.4.0-next.3
  - @backstage/theme@0.5.0-next.1
  - @backstage/plugin-search-common@1.2.8
  - @backstage/plugin-search-react@1.7.4-next.3

## 0.1.23-next.2

### Patch Changes

- 36c94b8: Refactor of the alpha exports due to API change in how extension IDs are constructed.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.0-next.2
  - @backstage/theme@0.5.0-next.1
  - @backstage/plugin-search-react@1.7.4-next.2
  - @backstage/config@1.1.1
  - @backstage/core-components@0.13.9-next.2
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/plugin-home-react@0.1.6-next.2
  - @backstage/plugin-search-common@1.2.8

## 0.1.23-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.0-next.1
  - @backstage/core-components@0.13.9-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/plugin-search-react@1.7.4-next.1
  - @backstage/plugin-home-react@0.1.6-next.1
  - @backstage/config@1.1.1
  - @backstage/theme@0.5.0-next.0
  - @backstage/plugin-search-common@1.2.8

## 0.1.23-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/core-components@0.13.9-next.0
  - @backstage/plugin-search-react@1.7.4-next.0
  - @backstage/plugin-home-react@0.1.6-next.0
  - @backstage/theme@0.5.0-next.0
  - @backstage/frontend-plugin-api@0.3.1-next.0
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.8

## 0.1.22

### Patch Changes

- 6c2b872153: Add official support for React 18.
- b168d7e7ea: Migrate package to the new Frontend system, the new module is distributed with a `/alpha` subpath.
- 4aa43f62aa: Updated dependency `cross-fetch` to `^4.0.0`.
- Updated dependencies
  - @backstage/core-components@0.13.8
  - @backstage/frontend-plugin-api@0.3.0
  - @backstage/core-plugin-api@1.8.0
  - @backstage/plugin-search-react@1.7.2
  - @backstage/plugin-home-react@0.1.5
  - @backstage/theme@0.4.4
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.8

## 0.1.22-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.8-next.2
  - @backstage/frontend-plugin-api@0.3.0-next.2
  - @backstage/plugin-home-react@0.1.5-next.2
  - @backstage/plugin-search-react@1.7.2-next.2

## 0.1.22-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.3.0-next.1
  - @backstage/plugin-search-react@1.7.2-next.1
  - @backstage/core-components@0.13.8-next.1
  - @backstage/config@1.1.1
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/plugin-home-react@0.1.5-next.1
  - @backstage/plugin-search-common@1.2.7

## 0.1.22-next.0

### Patch Changes

- 6c2b872153: Add official support for React 18.
- b168d7e7ea: Migrate package to the new Frontend system, the new module is distributed with a `/alpha` subpath.
- Updated dependencies
  - @backstage/core-components@0.13.7-next.0
  - @backstage/frontend-plugin-api@0.3.0-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/plugin-search-react@1.7.2-next.0
  - @backstage/plugin-home-react@0.1.5-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.7

## 0.1.21

### Patch Changes

- 9a1fce352e: Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- f95af4e540: Updated dependency `@testing-library/dom` to `^9.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.7.0
  - @backstage/core-components@0.13.6
  - @backstage/plugin-search-react@1.7.1
  - @backstage/plugin-home-react@0.1.4
  - @backstage/theme@0.4.3
  - @backstage/config@1.1.1
  - @backstage/plugin-search-common@1.2.7

## 0.1.21-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.6-next.2
  - @backstage/core-plugin-api@1.7.0-next.1
  - @backstage/plugin-search-react@1.7.1-next.2
  - @backstage/theme@0.4.3-next.0
  - @backstage/config@1.1.1-next.0
  - @backstage/plugin-home-react@0.1.4-next.2
  - @backstage/plugin-search-common@1.2.7-next.0

## 0.1.21-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.6-next.1
  - @backstage/plugin-search-react@1.7.1-next.1
  - @backstage/plugin-home-react@0.1.4-next.1
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/config@1.1.0
  - @backstage/theme@0.4.2
  - @backstage/plugin-search-common@1.2.6

## 0.1.21-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/core-components@0.13.6-next.0
  - @backstage/config@1.1.0
  - @backstage/plugin-home-react@0.1.4-next.0
  - @backstage/plugin-search-react@1.7.1-next.0
  - @backstage/theme@0.4.2
  - @backstage/plugin-search-common@1.2.6

## 0.1.20

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/plugin-home-react@0.1.3
  - @backstage/core-components@0.13.5
  - @backstage/config@1.1.0
  - @backstage/core-plugin-api@1.6.0
  - @backstage/plugin-search-common@1.2.6
  - @backstage/plugin-search-react@1.7.0
  - @backstage/theme@0.4.2

## 0.1.20-next.3

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/config@1.1.0-next.2
  - @backstage/core-components@0.13.5-next.3
  - @backstage/core-plugin-api@1.6.0-next.3
  - @backstage/plugin-home-react@0.1.3-next.3
  - @backstage/plugin-search-common@1.2.6-next.2
  - @backstage/plugin-search-react@1.7.0-next.3
  - @backstage/theme@0.4.2-next.0

## 0.1.20-next.2

### Patch Changes

- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/core-components@0.13.5-next.2
  - @backstage/core-plugin-api@1.6.0-next.2
  - @backstage/plugin-home-react@0.1.3-next.2
  - @backstage/config@1.1.0-next.1
  - @backstage/plugin-search-react@1.7.0-next.2
  - @backstage/theme@0.4.1
  - @backstage/plugin-search-common@1.2.6-next.1

## 0.1.20-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.5-next.1
  - @backstage/config@1.1.0-next.0
  - @backstage/plugin-search-react@1.7.0-next.1
  - @backstage/plugin-home-react@0.1.3-next.1
  - @backstage/core-plugin-api@1.6.0-next.1
  - @backstage/theme@0.4.1
  - @backstage/plugin-search-common@1.2.6-next.0

## 0.1.20-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home-react@0.1.3-next.0
  - @backstage/core-plugin-api@1.6.0-next.0
  - @backstage/core-components@0.13.5-next.0
  - @backstage/config@1.0.8
  - @backstage/theme@0.4.1
  - @backstage/plugin-search-common@1.2.5
  - @backstage/plugin-search-react@1.6.5-next.0

## 0.1.19

### Patch Changes

- 12a8c94eda8d: Add package repository and homepage metadata
- Updated dependencies
  - @backstage/plugin-home-react@0.1.2
  - @backstage/core-components@0.13.4
  - @backstage/core-plugin-api@1.5.3
  - @backstage/plugin-search-react@1.6.4
  - @backstage/config@1.0.8
  - @backstage/theme@0.4.1
  - @backstage/plugin-search-common@1.2.5

## 0.1.19-next.1

### Patch Changes

- 12a8c94eda8d: Add package repository and homepage metadata
- Updated dependencies
  - @backstage/config@1.0.8
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/theme@0.4.1
  - @backstage/plugin-home-react@0.1.2-next.0
  - @backstage/plugin-search-common@1.2.5
  - @backstage/plugin-search-react@1.6.4-next.0

## 0.1.19-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home-react@0.1.2-next.0
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/plugin-search-react@1.6.4-next.0
  - @backstage/config@1.0.8
  - @backstage/theme@0.4.1
  - @backstage/plugin-search-common@1.2.5

## 0.1.18

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1
  - @backstage/core-components@0.13.3
  - @backstage/plugin-home-react@0.1.1
  - @backstage/core-plugin-api@1.5.3
  - @backstage/config@1.0.8
  - @backstage/plugin-search-common@1.2.5
  - @backstage/plugin-search-react@1.6.3

## 0.1.18-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home-react@0.1.1-next.2
  - @backstage/theme@0.4.1-next.1
  - @backstage/core-plugin-api@1.5.3-next.1
  - @backstage/core-components@0.13.3-next.2
  - @backstage/config@1.0.8
  - @backstage/plugin-search-common@1.2.5-next.0
  - @backstage/plugin-search-react@1.6.3-next.2

## 0.1.18-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1-next.0
  - @backstage/core-components@0.13.3-next.1
  - @backstage/core-plugin-api@1.5.3-next.0
  - @backstage/plugin-search-react@1.6.3-next.1
  - @backstage/plugin-home-react@0.1.1-next.1
  - @backstage/config@1.0.8

## 0.1.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.3-next.0
  - @backstage/config@1.0.8
  - @backstage/core-plugin-api@1.5.2
  - @backstage/theme@0.4.0
  - @backstage/plugin-home-react@0.1.1-next.0
  - @backstage/plugin-search-common@1.2.5-next.0
  - @backstage/plugin-search-react@1.6.3-next.0

## 0.1.17

### Patch Changes

- 41e8037a8a6d: Extract new plugin-home-react package and deprecate createCardExtension in plugin-home
- Updated dependencies
  - @backstage/core-plugin-api@1.5.2
  - @backstage/plugin-search-react@1.6.2
  - @backstage/core-components@0.13.2
  - @backstage/theme@0.4.0
  - @backstage/plugin-home-react@0.1.0
  - @backstage/config@1.0.8
  - @backstage/plugin-search-common@1.2.4

## 0.1.17-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-react@1.6.2-next.3
  - @backstage/core-components@0.13.2-next.3
  - @backstage/config@1.0.7
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/theme@0.4.0-next.1
  - @backstage/plugin-home-react@0.1.0-next.3
  - @backstage/plugin-search-common@1.2.4-next.0

## 0.1.16-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.0-next.1
  - @backstage/core-components@0.13.2-next.2
  - @backstage/plugin-home-react@0.1.0-next.2
  - @backstage/plugin-search-react@1.6.1-next.2
  - @backstage/config@1.0.7
  - @backstage/core-plugin-api@1.5.2-next.0

## 0.1.16-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-react@1.6.1-next.1
  - @backstage/core-components@0.13.2-next.1
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/plugin-home-react@0.1.0-next.1
  - @backstage/config@1.0.7
  - @backstage/theme@0.4.0-next.0
  - @backstage/plugin-search-common@1.2.4-next.0

## 0.1.16-next.0

### Patch Changes

- 41e8037a8a6d: Extract new plugin-home-react package and deprecate createCardExtension in plugin-home
- Updated dependencies
  - @backstage/plugin-home-react@0.1.0-next.0
  - @backstage/theme@0.4.0-next.0
  - @backstage/config@1.0.7
  - @backstage/core-components@0.13.2-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/plugin-search-react@1.6.1-next.0
  - @backstage/plugin-search-common@1.2.3

## 0.1.15

### Patch Changes

- c1ff65f315a: StackOverflowSearchResultListItem can now accept an empty result prop so that it can be rendered in the suggested SearchResultListItem pattern.
- Updated dependencies
  - @backstage/plugin-home@0.5.2
  - @backstage/theme@0.3.0
  - @backstage/plugin-search-react@1.6.0
  - @backstage/core-components@0.13.1
  - @backstage/config@1.0.7
  - @backstage/core-plugin-api@1.5.1
  - @backstage/plugin-search-common@1.2.3

## 0.1.15-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home@0.5.2-next.2
  - @backstage/theme@0.3.0-next.0
  - @backstage/core-components@0.13.1-next.1
  - @backstage/plugin-search-react@1.6.0-next.2
  - @backstage/config@1.0.7
  - @backstage/core-plugin-api@1.5.1

## 0.1.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home@0.5.2-next.1
  - @backstage/core-components@0.13.1-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/plugin-search-react@1.6.0-next.1
  - @backstage/config@1.0.7

## 0.1.14-next.0

### Patch Changes

- c1ff65f315a: StackOverflowSearchResultListItem can now accept an empty result prop so that it can be rendered in the suggested SearchResultListItem pattern.
- Updated dependencies
  - @backstage/plugin-search-react@1.6.0-next.0
  - @backstage/plugin-home@0.5.1-next.0
  - @backstage/core-components@0.13.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/config@1.0.7
  - @backstage/theme@0.2.19
  - @backstage/plugin-search-common@1.2.3

## 0.1.13

### Patch Changes

- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-components@0.13.0
  - @backstage/plugin-search-react@1.5.2
  - @backstage/plugin-home@0.5.0
  - @backstage/theme@0.2.19
  - @backstage/core-plugin-api@1.5.1
  - @backstage/config@1.0.7
  - @backstage/plugin-search-common@1.2.3

## 0.1.13-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.0-next.3
  - @backstage/config@1.0.7
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/theme@0.2.19-next.0
  - @backstage/plugin-home@0.4.33-next.3
  - @backstage/plugin-search-common@1.2.3-next.0
  - @backstage/plugin-search-react@1.5.2-next.3

## 0.1.13-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.6-next.2
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/config@1.0.7
  - @backstage/theme@0.2.19-next.0
  - @backstage/plugin-home@0.4.33-next.2
  - @backstage/plugin-search-common@1.2.3-next.0
  - @backstage/plugin-search-react@1.5.2-next.2

## 0.1.13-next.1

### Patch Changes

- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-components@0.12.6-next.1
  - @backstage/core-plugin-api@1.5.1-next.0
  - @backstage/plugin-search-react@1.5.2-next.1
  - @backstage/theme@0.2.19-next.0
  - @backstage/plugin-home@0.4.33-next.1
  - @backstage/config@1.0.7
  - @backstage/plugin-search-common@1.2.3-next.0

## 0.1.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.6-next.0
  - @backstage/plugin-search-react@1.5.2-next.0
  - @backstage/plugin-home@0.4.33-next.0
  - @backstage/core-plugin-api@1.5.0
  - @backstage/config@1.0.7
  - @backstage/theme@0.2.18
  - @backstage/plugin-search-common@1.2.2

## 0.1.12

### Patch Changes

- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- 3ef5fb09ca5: Export api ref and StackOverflowApi type
- Updated dependencies
  - @backstage/core-components@0.12.5
  - @backstage/plugin-search-react@1.5.1
  - @backstage/core-plugin-api@1.5.0
  - @backstage/plugin-home@0.4.32
  - @backstage/config@1.0.7
  - @backstage/theme@0.2.18
  - @backstage/plugin-search-common@1.2.2

## 0.1.12-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.5-next.2
  - @backstage/plugin-search-react@1.5.1-next.2
  - @backstage/core-plugin-api@1.5.0-next.2
  - @backstage/plugin-home@0.4.32-next.2
  - @backstage/config@1.0.7-next.0

## 0.1.12-next.1

### Patch Changes

- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- Updated dependencies
  - @backstage/core-components@0.12.5-next.1
  - @backstage/core-plugin-api@1.4.1-next.1
  - @backstage/plugin-home@0.4.32-next.1
  - @backstage/config@1.0.7-next.0
  - @backstage/theme@0.2.18-next.0
  - @backstage/plugin-search-common@1.2.2-next.0
  - @backstage/plugin-search-react@1.5.1-next.1

## 0.1.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.4.1-next.0
  - @backstage/config@1.0.6
  - @backstage/core-components@0.12.5-next.0
  - @backstage/theme@0.2.17
  - @backstage/plugin-home@0.4.32-next.0
  - @backstage/plugin-search-common@1.2.1
  - @backstage/plugin-search-react@1.5.1-next.0

## 0.1.11

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.4
  - @backstage/plugin-home@0.4.31
  - @backstage/theme@0.2.17
  - @backstage/core-plugin-api@1.4.0
  - @backstage/plugin-search-react@1.5.0
  - @backstage/config@1.0.6
  - @backstage/plugin-search-common@1.2.1

## 0.1.11-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-react@1.5.0-next.1
  - @backstage/core-components@0.12.4-next.1
  - @backstage/config@1.0.6
  - @backstage/core-plugin-api@1.3.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-home@0.4.31-next.2
  - @backstage/plugin-search-common@1.2.1

## 0.1.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home@0.4.31-next.1
  - @backstage/core-components@0.12.4-next.0
  - @backstage/plugin-search-react@1.5.0-next.0
  - @backstage/config@1.0.6
  - @backstage/core-plugin-api@1.3.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.2.1

## 0.1.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home@0.4.31-next.0

## 0.1.10

### Patch Changes

- 27a5e90e97: Small updates to some paragraph components to ensure theme typography properties are inherited correctly.
- Updated dependencies
  - @backstage/core-components@0.12.3
  - @backstage/plugin-home@0.4.30
  - @backstage/plugin-search-react@1.4.0
  - @backstage/core-plugin-api@1.3.0
  - @backstage/config@1.0.6
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.2.1

## 0.1.10-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-react@1.4.0-next.2
  - @backstage/core-plugin-api@1.3.0-next.1
  - @backstage/config@1.0.6-next.0
  - @backstage/core-components@0.12.3-next.2
  - @backstage/theme@0.2.16
  - @backstage/plugin-home@0.4.30-next.2
  - @backstage/plugin-search-common@1.2.1-next.0

## 0.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.0.6-next.0
  - @backstage/core-components@0.12.3-next.1
  - @backstage/core-plugin-api@1.2.1-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-home@0.4.30-next.1
  - @backstage/plugin-search-common@1.2.1-next.0
  - @backstage/plugin-search-react@1.3.2-next.1

## 0.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.3-next.0
  - @backstage/config@1.0.5
  - @backstage/core-plugin-api@1.2.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-home@0.4.30-next.0
  - @backstage/plugin-search-common@1.2.0
  - @backstage/plugin-search-react@1.3.2-next.0

## 0.1.9

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.2
  - @backstage/plugin-home@0.4.29
  - @backstage/plugin-search-react@1.3.1

## 0.1.8

### Patch Changes

- a19cffbeed: Update search links to only have header as linkable text
- 3280711113: Updated dependency `msw` to `^0.49.0`.
- c981e83612: The `<StackOverflowSearchResultListItem />` component is now able to highlight the result title and/or text when provided. To take advantage of this, pass in the `highlight` prop, similar to how it is done on other result list item components.
- Updated dependencies
  - @backstage/core-plugin-api@1.2.0
  - @backstage/plugin-search-react@1.3.0
  - @backstage/core-components@0.12.1
  - @backstage/plugin-home@0.4.28
  - @backstage/plugin-search-common@1.2.0
  - @backstage/config@1.0.5
  - @backstage/theme@0.2.16

## 0.1.8-next.4

### Patch Changes

- c981e83612: The `<StackOverflowSearchResultListItem />` component is now able to highlight the result title and/or text when provided. To take advantage of this, pass in the `highlight` prop, similar to how it is done on other result list item components.
- Updated dependencies
  - @backstage/core-components@0.12.1-next.4
  - @backstage/plugin-home@0.4.28-next.4
  - @backstage/plugin-search-react@1.3.0-next.4
  - @backstage/config@1.0.5-next.1
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.2.0-next.3

## 0.1.8-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.1-next.3
  - @backstage/config@1.0.5-next.1
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/theme@0.2.16
  - @backstage/plugin-home@0.4.28-next.3
  - @backstage/plugin-search-common@1.2.0-next.2

## 0.1.8-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/core-components@0.12.1-next.2
  - @backstage/plugin-search-common@1.2.0-next.2
  - @backstage/plugin-home@0.4.28-next.2
  - @backstage/config@1.0.5-next.1
  - @backstage/theme@0.2.16

## 0.1.8-next.1

### Patch Changes

- a19cffbeed: Update search links to only have header as linkable text
- Updated dependencies
  - @backstage/core-components@0.12.1-next.1
  - @backstage/core-plugin-api@1.1.1-next.1
  - @backstage/plugin-home@0.4.28-next.1
  - @backstage/config@1.0.5-next.1
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.1.2-next.1

## 0.1.8-next.0

### Patch Changes

- 3280711113: Updated dependency `msw` to `^0.49.0`.
- Updated dependencies
  - @backstage/core-components@0.12.1-next.0
  - @backstage/core-plugin-api@1.1.1-next.0
  - @backstage/plugin-home@0.4.28-next.0
  - @backstage/config@1.0.5-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.1.2-next.0

## 0.1.7

### Patch Changes

- e32d5643e3: `StackOverflowSearchResultListItem` now accept optional rank property to be able to capture rank analytics data.
- Updated dependencies
  - @backstage/core-components@0.12.0
  - @backstage/core-plugin-api@1.1.0
  - @backstage/plugin-home@0.4.27
  - @backstage/config@1.0.4
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.1.1

## 0.1.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.0-next.1
  - @backstage/config@1.0.4-next.0
  - @backstage/core-plugin-api@1.1.0-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-home@0.4.27-next.1
  - @backstage/plugin-search-common@1.1.1-next.0

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.0-next.0
  - @backstage/core-plugin-api@1.1.0-next.0
  - @backstage/plugin-home@0.4.27-next.0
  - @backstage/config@1.0.4-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.1.1-next.0

## 0.1.6

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.11.2
  - @backstage/plugin-search-common@1.1.0
  - @backstage/plugin-home@0.4.26
  - @backstage/core-plugin-api@1.0.7
  - @backstage/config@1.0.3
  - @backstage/theme@0.2.16

## 0.1.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-common@1.1.0-next.2
  - @backstage/config@1.0.3-next.2
  - @backstage/core-components@0.11.2-next.2
  - @backstage/core-plugin-api@1.0.7-next.2
  - @backstage/theme@0.2.16
  - @backstage/plugin-home@0.4.26-next.2

## 0.1.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-common@1.1.0-next.1
  - @backstage/plugin-home@0.4.26-next.1
  - @backstage/core-components@0.11.2-next.1
  - @backstage/core-plugin-api@1.0.7-next.1
  - @backstage/config@1.0.3-next.1
  - @backstage/theme@0.2.16

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.11.2-next.0
  - @backstage/plugin-home@0.4.26-next.0
  - @backstage/config@1.0.3-next.0
  - @backstage/core-plugin-api@1.0.7-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.0.2-next.0

## 0.1.5

### Patch Changes

- 7d47def9c4: Removed dependency on `@types/jest`.
- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- b8190af939: Create a front end API.
- a720c44070: Support showing HTML entity references from the API response before rendering the question title to the list component.
- Updated dependencies
  - @backstage/core-components@0.11.1
  - @backstage/core-plugin-api@1.0.6
  - @backstage/plugin-home@0.4.25
  - @backstage/config@1.0.2
  - @backstage/plugin-search-common@1.0.1

## 0.1.5-next.3

### Patch Changes

- 7d47def9c4: Removed dependency on `@types/jest`.
- Updated dependencies
  - @backstage/config@1.0.2-next.0
  - @backstage/core-components@0.11.1-next.3
  - @backstage/core-plugin-api@1.0.6-next.3
  - @backstage/plugin-home@0.4.25-next.3

## 0.1.5-next.2

### Patch Changes

- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- b8190af939: Create a front end API.
- Updated dependencies
  - @backstage/core-components@0.11.1-next.2
  - @backstage/core-plugin-api@1.0.6-next.2
  - @backstage/plugin-home@0.4.25-next.2

## 0.1.5-next.1

### Patch Changes

- a720c44070: Support showing HTML entity references from the API response before rendering the question title to the list component.
- Updated dependencies
  - @backstage/core-components@0.11.1-next.1
  - @backstage/core-plugin-api@1.0.6-next.1
  - @backstage/plugin-home@0.4.25-next.1

## 0.1.5-next.0

### Patch Changes

- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.0.6-next.0
  - @backstage/core-components@0.11.1-next.0
  - @backstage/plugin-home@0.4.25-next.0
  - @backstage/plugin-search-common@1.0.1-next.0

## 0.1.4

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home@0.4.24
  - @backstage/core-components@0.11.0
  - @backstage/core-plugin-api@1.0.5

## 0.1.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.11.0-next.2
  - @backstage/plugin-home@0.4.24-next.2

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.0.5-next.0
  - @backstage/core-components@0.10.1-next.0
  - @backstage/plugin-home@0.4.24-next.0

## 0.1.3

### Patch Changes

- 12ae3eed2f: - Publicly exports `StackOverflowIcon`.
  - `HomePageStackOverflowQuestions` accepts optional icon property.
- a70869e775: Updated dependency `msw` to `^0.43.0`.
- 8006d0f9bf: Updated dependency `msw` to `^0.44.0`.
- 52b4f796e3: app-config is now picked up properly.
- Updated dependencies
  - @backstage/core-components@0.10.0
  - @backstage/plugin-search-common@1.0.0
  - @backstage/core-plugin-api@1.0.4
  - @backstage/plugin-home@0.4.23
  - @backstage/theme@0.2.16

## 0.1.3-next.3

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.0.4-next.0
  - @backstage/core-components@0.10.0-next.3
  - @backstage/plugin-home@0.4.23-next.3

## 0.1.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.10.0-next.2
  - @backstage/theme@0.2.16-next.1
  - @backstage/plugin-home@0.4.23-next.2

## 0.1.3-next.1

### Patch Changes

- 52b4f796e3: app-config is now picked up properly.
- Updated dependencies
  - @backstage/core-components@0.9.6-next.1
  - @backstage/plugin-home@0.4.23-next.1
  - @backstage/theme@0.2.16-next.0
  - @backstage/plugin-search-common@0.3.6-next.0

## 0.1.3-next.0

### Patch Changes

- 12ae3eed2f: - Publicly exports `StackOverflowIcon`.
  - `HomePageStackOverflowQuestions` accepts optional icon property.
- Updated dependencies
  - @backstage/core-components@0.9.6-next.0
  - @backstage/plugin-home@0.4.23-next.0

## 0.1.2

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- Updated dependencies
  - @backstage/plugin-search-common@0.3.5
  - @backstage/core-components@0.9.5
  - @backstage/core-plugin-api@1.0.3
  - @backstage/plugin-home@0.4.22

## 0.1.2-next.1

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- Updated dependencies
  - @backstage/core-components@0.9.5-next.1
  - @backstage/core-plugin-api@1.0.3-next.0
  - @backstage/plugin-home@0.4.22-next.1
  - @backstage/plugin-search-common@0.3.5-next.0

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.5-next.0
  - @backstage/plugin-home@0.4.22-next.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.4
  - @backstage/core-plugin-api@1.0.2
  - @backstage/plugin-home@0.4.21
  - @backstage/config@1.0.1
  - @backstage/plugin-search-common@0.3.4

## 0.1.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.4-next.1
  - @backstage/config@1.0.1-next.0
  - @backstage/plugin-search-common@0.3.4-next.0
  - @backstage/core-plugin-api@1.0.2-next.1
  - @backstage/plugin-home@0.4.21-next.2

## 0.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.4-next.0
  - @backstage/core-plugin-api@1.0.2-next.0
  - @backstage/plugin-home@0.4.21-next.1

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home@0.4.21-next.0

## 0.1.0

### Minor Changes

- ac323de4ad: Add stack overflow plugin

### Patch Changes

- 24254fd433: build(deps): bump `@testing-library/user-event` from 13.5.0 to 14.0.0
- 230ad0826f: Bump to using `@types/node` v16
- Updated dependencies
  - @backstage/plugin-home@0.4.20
  - @backstage/core-components@0.9.3
  - @backstage/core-plugin-api@1.0.1
  - @backstage/plugin-search-common@0.3.3

## 0.1.0-next.1

### Patch Changes

- 24254fd433: build(deps): bump `@testing-library/user-event` from 13.5.0 to 14.0.0
- 230ad0826f: Bump to using `@types/node` v16
- Updated dependencies
  - @backstage/plugin-home@0.4.20-next.3
  - @backstage/core-components@0.9.3-next.2
  - @backstage/core-plugin-api@1.0.1-next.0

## 0.1.0-next.0

### Minor Changes

- ac323de4ad: Add stack overflow plugin

### Patch Changes

- Updated dependencies
  - @backstage/plugin-home@0.4.20-next.1
  - @backstage/plugin-search-common@0.3.3-next.1
