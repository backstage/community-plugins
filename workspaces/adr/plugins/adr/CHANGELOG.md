# @backstage-community/plugin-adr

## 0.34.1

### Patch Changes

- e5d0737: The entity tab title in the new frontend system can now be translated.

## 0.34.0

### Minor Changes

- 699ecff: Backstage version bump to v1.58.0

### Patch Changes

- Updated dependencies [699ecff]
  - @backstage-community/plugin-adr-common@0.28.0

## 0.33.0

### Minor Changes

- dd56d2f: Backstage version bump to v1.57.1

### Patch Changes

- Updated dependencies [dd56d2f]
  - @backstage-community/plugin-adr-common@0.27.0

## 0.32.1

### Patch Changes

- e496cc4: Fixed unnecessary directory requests and resulting errors when opening the ADR tab before an ADR is selected.

## 0.32.0

### Minor Changes

- 919cb7d: Backstage version bump to v1.56.2

### Patch Changes

- Updated dependencies [919cb7d]
  - @backstage-community/plugin-adr-common@0.26.0

## 0.31.0

### Minor Changes

- b6c1ab9: Migrate the ADR plugin interface to Backstage UI. This drops support for React 16/17 and React Router versions below 6.30.2 because Backstage UI requires React 18 and React Router 6.30.2 or later. Before upgrading, update your app to React 18 and React Router 6.30.2 or later.

  **Note for consuming apps:** import `@backstage/ui/css/styles.css` in your app entry point if it is not already included.

## 0.30.1

### Patch Changes

- Updated dependencies [41203d6]
  - @backstage-community/plugin-adr-common@0.25.0

## 0.30.0

### Minor Changes

- 82fdc04: Backstage version bump to v1.55.1

### Patch Changes

- Updated dependencies [82fdc04]
  - @backstage-community/plugin-adr-common@0.24.0

## 0.29.0

### Minor Changes

- 9f1ee1a: Backstage version bump to v1.54.5

### Patch Changes

- Updated dependencies [9f1ee1a]
  - @backstage-community/plugin-adr-common@0.23.0

## 0.28.0

### Minor Changes

- ce13433: Update new frontend system extension definitions to remove unnecessary compatibility wrappers

  **BREAKING** The extension name for `adrEntityContentExtension` and `adrApiExtension` has been removed since it was unnecessary

## 0.27.0

### Minor Changes

- e585d96: Backstage version bump to v1.53.0

### Patch Changes

- Updated dependencies [e585d96]
  - @backstage-community/plugin-adr-common@0.22.0

## 0.26.0

### Minor Changes

- 69dc36f: Backstage version bump to v1.52.0

### Patch Changes

- Updated dependencies [69dc36f]
  - @backstage-community/plugin-adr-common@0.21.0

## 0.25.0

### Minor Changes

- f58d4b7: Backstage version bump to v1.51.0

### Patch Changes

- Updated dependencies [f58d4b7]
  - @backstage-community/plugin-adr-common@0.20.0

## 0.24.0

### Minor Changes

- e43abbc: Backstage version bump to v1.50.3

### Patch Changes

- Updated dependencies [e43abbc]
  - @backstage-community/plugin-adr-common@0.19.0

## 0.23.0

### Minor Changes

- da3bcc2: Backstage version bump to v1.49.2

### Patch Changes

- Updated dependencies [da3bcc2]
  - @backstage-community/plugin-adr-common@0.18.0

## 0.22.0

### Minor Changes

- 729f169: Bugfixes:

  - Container title was hard-coded to be grey[700]. This does not work in dark mode. Updated to use text secondary color from theme.
  - If there's no date on the ADR, the status chip would move all the way to the left. Updated to insert blank div to keep the status from moving.
  - In the ADR list container title, text was getting cut off. Changed to ellipsize instead.
  - Leading slashes on relative links would break the relative link in content. Trimming leading slashed now.

  Feature:

  - Adds the ability to provide a custom ADR status component

## 0.21.1

### Patch Changes

- 91887fc: Backstage version bump to v1.48.4
- Updated dependencies [91887fc]
  - @backstage-community/plugin-adr-common@0.17.1

## 0.21.0

### Minor Changes

- 1249d04: Backstage version bump to v1.48.2

### Patch Changes

- Updated dependencies [1249d04]
  - @backstage-community/plugin-adr-common@0.17.0

## 0.20.0

### Minor Changes

- addf166: Backstage version bump to v1.47.2

### Patch Changes

- Updated dependencies [addf166]
  - @backstage-community/plugin-adr-common@0.16.0

## 0.19.0

### Minor Changes

- c16049d: Backstage version bump to v1.46.1

### Patch Changes

- Updated dependencies [c16049d]
  - @backstage-community/plugin-adr-common@0.15.0

## 0.18.1

### Patch Changes

- 0b42b41: Switch for errors from `WarningPanel` to `ErrorPanel` to allow users to see error stacktraces

## 0.18.0

### Minor Changes

- 1afca36: Backstage version bump to v1.45.1

### Patch Changes

- 685783e: FrontMatter decorator shows now a local date without time and timezone instead of a full `Date.toString()` string. It also uppercase the first character for lowercase-only strings.
- 7bc52c7: Change status badge (tag/chip) to more colorful variants:

  1. "good" labels for the status "accepted" from the primary theme color to the success palette color.
  2. "warning" labels for the status "deprecated" from the secondary theme color to the warning palette color.
  3. "dangerous" labels for the status "rejected" from the secondary theme color to the error palette color.

- Updated dependencies [1afca36]
  - @backstage-community/plugin-adr-common@0.14.0

## 0.17.2

### Patch Changes

- 2fdcd62: Add support for showing svg images in ADR documents

## 0.17.1

### Patch Changes

- 5caccb0: Added documentation for the New Frontend System

## 0.17.0

### Minor Changes

- f9ce1d4: Backstage version bump to v1.44.0

### Patch Changes

- Updated dependencies [f9ce1d4]
  - @backstage-community/plugin-adr-common@0.13.0

## 0.16.0

### Minor Changes

- 8b6e15f: feat: add filename context to AdrContentDecorator

  Enhanced the `AdrContentDecorator` interface to include an optional `filename` parameter, enabling decorators to access the ADR filename for more content transformations.

  **Breaking Changes**: None - the `filename` parameter is optional and maintains full backward compatibility.

## 0.15.0

### Minor Changes

- 603ae9e: Backstage version bump to v1.43.2

### Patch Changes

- Updated dependencies [603ae9e]
  - @backstage-community/plugin-adr-common@0.12.0

## 0.14.0

### Minor Changes

- bf9bd69: Backstage version bump to v1.42.3

### Patch Changes

- Updated dependencies [bf9bd69]
  - @backstage-community/plugin-adr-common@0.11.0

## 0.13.0

### Minor Changes

- c5f6243: Backstage version bump to v1.41.1

### Patch Changes

- Updated dependencies [c5f6243]
  - @backstage-community/plugin-adr-common@0.10.0

## 0.12.0

### Minor Changes

- e368185: Backstage version bump to v1.40.2

### Patch Changes

- Updated dependencies [e368185]
  - @backstage-community/plugin-adr-common@0.9.0

## 0.11.0

### Minor Changes

- fc4fa2c: Backstage version bump to v1.39.0

### Patch Changes

- Updated dependencies [fc4fa2c]
  - @backstage-community/plugin-adr-common@0.8.0

## 0.10.0

### Minor Changes

- e22d803: Backstage version bump to v1.38.1

### Patch Changes

- Updated dependencies [e22d803]
  - @backstage-community/plugin-adr-common@0.7.0

## 0.9.2

### Patch Changes

- 4aad9f3: remove unused devDependency `canvas`

## 0.9.1

### Patch Changes

- Updated dependencies [b397bd6]
  - @backstage-community/plugin-adr-common@0.6.0

## 0.9.0

### Minor Changes

- b075789: Backstage version bump to v1.37.0

### Patch Changes

- Updated dependencies [b075789]
  - @backstage-community/plugin-adr-common@0.5.0

## 0.8.0

### Minor Changes

- d527ea3: Backstage version bump to v1.35.1

### Patch Changes

- Updated dependencies [d527ea3]
  - @backstage-community/plugin-adr-common@0.4.0

## 0.7.0

### Minor Changes

- d5e54af: Backstage version bump to v1.34.1

### Patch Changes

- Updated dependencies [d5e54af]
  - @backstage-community/plugin-adr-common@0.3.0

## 0.6.28

### Patch Changes

- e657f8d: Add default filtering based on required annotation to the new frontend system components

## 0.6.27

### Patch Changes

- b9f6780: Backstage version bump to v1.32.2
- Updated dependencies [b9f6780]
  - @backstage-community/plugin-adr-common@0.2.30

## 0.6.26

### Patch Changes

- 5b56188: Backstage version bump to v1.31.1
- Updated dependencies [5b56188]
  - @backstage-community/plugin-adr-common@0.2.29

## 0.6.25

### Patch Changes

- 5c63ed0: Adds entity content and API extensions for the new frontend system

## 0.6.24

### Patch Changes

- f18c579: Backstage version bump to v1.30.2
- Updated dependencies [f18c579]
  - @backstage-community/plugin-adr-common@0.2.28

## 0.6.23

### Patch Changes

- Updated dependencies [5541765]
  - @backstage-community/plugin-adr-common@0.2.27

## 0.6.22

### Patch Changes

- 72e8c01: version:bump to v1.29.1
- Updated dependencies [72e8c01]
  - @backstage-community/plugin-adr-common@0.2.26

## 0.6.21

### Patch Changes

- Updated dependencies [7ba08a5]
  - @backstage-community/plugin-adr-common@0.2.25

## 0.6.20

### Patch Changes

- 7ebbafb: Fixed bug where images from private repositories weren't accessible by the ADR plugin. Added `/image` API endpoint to adr-backend plugin which allows frontend to fetch images via backend with auth.

## 0.6.19

### Patch Changes

- 207b758: Update dependencies to Backstage version 1.27
- Updated dependencies [207b758]
  - @backstage-community/plugin-adr-common@0.2.24

## 0.6.18

### Patch Changes

- 193a2a3: Migrated from the [backstage/backstage](https://github.com/backstage/backstage) monorepo.
- Updated dependencies [193a2a3]
  - @backstage-community/plugin-adr-common@0.2.23

## 0.6.17

### Patch Changes

- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- cb1e3b0: Updated dependency `@testing-library/dom` to `^10.0.0`.
- Updated dependencies
  - @backstage/plugin-search-react@1.7.10
  - @backstage/plugin-catalog-react@1.11.3
  - @backstage/core-components@0.14.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.4
  - @backstage/integration-react@1.1.26
  - @backstage/catalog-model@1.4.5
  - @backstage-community/plugin-adr-common@0.2.22
  - @backstage/plugin-search-common@1.2.11

## 0.6.17-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.4-next.1
  - @backstage/catalog-model@1.4.5
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/integration-react@1.1.26-next.0
  - @backstage-community/plugin-adr-common@0.2.22-next.0
  - @backstage/plugin-catalog-react@1.11.3-next.1
  - @backstage/plugin-search-common@1.2.11
  - @backstage/plugin-search-react@1.7.10-next.1

## 0.6.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.4-next.0
  - @backstage/catalog-model@1.4.5
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.4-next.0
  - @backstage/integration-react@1.1.26-next.0
  - @backstage-community/plugin-adr-common@0.2.22-next.0
  - @backstage/plugin-catalog-react@1.11.3-next.0
  - @backstage/plugin-search-common@1.2.11
  - @backstage/plugin-search-react@1.7.10-next.0

## 0.6.16

### Patch Changes

- e8f026a: Use ESM exports of react-use library
- Updated dependencies
  - @backstage/core-components@0.14.3
  - @backstage/plugin-catalog-react@1.11.2
  - @backstage/plugin-search-react@1.7.9
  - @backstage/frontend-plugin-api@0.6.3
  - @backstage/integration-react@1.1.25
  - @backstage/core-plugin-api@1.9.1
  - @backstage/catalog-model@1.4.5
  - @backstage-community/plugin-adr-common@0.2.21
  - @backstage/plugin-search-common@1.2.11

## 0.6.15

### Patch Changes

- e8f026a: Use ESM exports of react-use library
- Updated dependencies
  - @backstage/core-components@0.14.2
  - @backstage/plugin-catalog-react@1.11.1
  - @backstage/plugin-search-react@1.7.8
  - @backstage/frontend-plugin-api@0.6.2
  - @backstage/integration-react@1.1.25
  - @backstage/core-plugin-api@1.9.1
  - @backstage/catalog-model@1.4.5
  - @backstage-community/plugin-adr-common@0.2.21
  - @backstage/plugin-search-common@1.2.11

## 0.6.14

### Patch Changes

- 5335634: Fixed Azure DevOps ADR file path reading
- 669efc6: Remove unused package dependencies
- 38b92a0: Added ESLint rule `no-top-level-material-ui-4-imports` in the ADR plugin to migrate the Material UI imports.
- Updated dependencies
  - @backstage-community/plugin-adr-common@0.2.21
  - @backstage/core-components@0.14.1
  - @backstage/integration-react@1.1.25
  - @backstage/plugin-catalog-react@1.11.0
  - @backstage/plugin-search-common@1.2.11
  - @backstage/catalog-model@1.4.5
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.1
  - @backstage/plugin-search-react@1.7.7

## 0.6.14-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.2
  - @backstage/plugin-catalog-react@1.11.0-next.2
  - @backstage/integration-react@1.1.25-next.2
  - @backstage-community/plugin-adr-common@0.2.21-next.2
  - @backstage/frontend-plugin-api@0.6.1-next.2
  - @backstage/plugin-search-react@1.7.7-next.2
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/plugin-search-common@1.2.11-next.1

## 0.6.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.1
  - @backstage/plugin-catalog-react@1.10.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/integration-react@1.1.25-next.1
  - @backstage/frontend-plugin-api@0.6.1-next.1
  - @backstage/plugin-search-react@1.7.7-next.1
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage-community/plugin-adr-common@0.2.21-next.1
  - @backstage/plugin-search-common@1.2.11-next.1

## 0.6.14-next.0

### Patch Changes

- 5335634: Fixed Azure DevOps ADR file path reading
- 669efc6: Remove unused package dependencies
- Updated dependencies
  - @backstage-community/plugin-adr-common@0.2.21-next.0
  - @backstage/core-components@0.14.1-next.0
  - @backstage/integration-react@1.1.25-next.0
  - @backstage/plugin-catalog-react@1.10.1-next.0
  - @backstage/plugin-search-common@1.2.11-next.0
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/core-plugin-api@1.9.1-next.0
  - @backstage/plugin-search-react@1.7.7-next.0
  - @backstage/frontend-plugin-api@0.6.1-next.0

## 0.6.13

### Patch Changes

- 0b03962: Updated README
- 987f565: Fix alignment of text in `AdrSearchResultListItem`. Update size and font to match other `SearchResultListItem`.
- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0
  - @backstage/plugin-catalog-react@1.10.0
  - @backstage/core-components@0.14.0
  - @backstage/catalog-model@1.4.4
  - @backstage/core-plugin-api@1.9.0
  - @backstage/plugin-search-react@1.7.6
  - @backstage/integration-react@1.1.24
  - @backstage-community/plugin-adr-common@0.2.20
  - @backstage/plugin-search-common@1.2.10

## 0.6.13-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.0-next.2
  - @backstage/plugin-catalog-react@1.10.0-next.3
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.3
  - @backstage/integration-react@1.1.24-next.2
  - @backstage-community/plugin-adr-common@0.2.20-next.1
  - @backstage/plugin-search-common@1.2.10
  - @backstage/plugin-search-react@1.7.6-next.3

## 0.6.13-next.2

### Patch Changes

- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- Updated dependencies
  - @backstage/core-components@0.14.0-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.2
  - @backstage/plugin-catalog-react@1.10.0-next.2
  - @backstage/plugin-search-react@1.7.6-next.2
  - @backstage/integration-react@1.1.24-next.1
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage-community/plugin-adr-common@0.2.20-next.0
  - @backstage/plugin-search-common@1.2.10

## 0.6.13-next.1

### Patch Changes

- 987f565: Fix alignment of text in `AdrSearchResultListItem`. Update size and font to match other `SearchResultListItem`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0-next.1
  - @backstage/core-components@0.14.0-next.0
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/plugin-catalog-react@1.9.4-next.1
  - @backstage/plugin-search-react@1.7.6-next.1
  - @backstage/integration-react@1.1.24-next.0
  - @backstage-community/plugin-adr-common@0.2.20-next.0
  - @backstage/plugin-search-common@1.2.10

## 0.6.13-next.0

### Patch Changes

- 0b03962: Updated README
- Updated dependencies
  - @backstage/plugin-catalog-react@1.9.4-next.0
  - @backstage/frontend-plugin-api@0.5.1-next.0
  - @backstage/core-components@0.13.10
  - @backstage/plugin-search-react@1.7.6-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.2
  - @backstage/integration-react@1.1.23
  - @backstage-community/plugin-adr-common@0.2.19
  - @backstage/plugin-search-common@1.2.10

## 0.6.12

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/frontend-plugin-api@0.5.0
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/plugin-catalog-react@1.9.3
  - @backstage/plugin-search-react@1.7.5
  - @backstage/integration-react@1.1.23
  - @backstage/catalog-model@1.4.3
  - @backstage-community/plugin-adr-common@0.2.19
  - @backstage/plugin-search-common@1.2.10

## 0.6.12-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.1-next.2
  - @backstage/plugin-catalog-react@1.9.3-next.2
  - @backstage/plugin-search-react@1.7.5-next.2
  - @backstage/integration-react@1.1.23-next.0

## 0.6.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/core-components@0.13.10-next.1
  - @backstage/frontend-plugin-api@0.4.1-next.1
  - @backstage/integration-react@1.1.23-next.0
  - @backstage/plugin-catalog-react@1.9.3-next.1
  - @backstage/plugin-search-react@1.7.5-next.1
  - @backstage/catalog-model@1.4.3
  - @backstage-community/plugin-adr-common@0.2.18
  - @backstage/plugin-search-common@1.2.9

## 0.6.12-next.0

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10-next.0
  - @backstage/frontend-plugin-api@0.4.1-next.0
  - @backstage/plugin-catalog-react@1.9.3-next.0
  - @backstage/integration-react@1.1.22
  - @backstage/plugin-search-react@1.7.5-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.1
  - @backstage-community/plugin-adr-common@0.2.18
  - @backstage/plugin-search-common@1.2.9

## 0.6.11

### Patch Changes

- 5814122: Updated `/alpha` exports to fit new naming patterns.
- 36c94b8: Refactor of the alpha exports due to API change in how extension IDs are constructed.
- fb8f3bd: Updated alpha translation message keys to use nested format and camel case.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/frontend-plugin-api@0.4.0
  - @backstage/plugin-catalog-react@1.9.2
  - @backstage/core-components@0.13.9
  - @backstage/theme@0.5.0
  - @backstage/plugin-search-react@1.7.4
  - @backstage/integration-react@1.1.22
  - @backstage/catalog-model@1.4.3
  - @backstage-community/plugin-adr-common@0.2.18
  - @backstage/plugin-search-common@1.2.9

## 0.6.11-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.9-next.3
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/frontend-plugin-api@0.4.0-next.3
  - @backstage/integration-react@1.1.22-next.1
  - @backstage/theme@0.5.0-next.1
  - @backstage-community/plugin-adr-common@0.2.18-next.1
  - @backstage/plugin-catalog-react@1.9.2-next.3
  - @backstage/plugin-search-common@1.2.8
  - @backstage/plugin-search-react@1.7.4-next.3

## 0.6.11-next.2

### Patch Changes

- 36c94b8: Refactor of the alpha exports due to API change in how extension IDs are constructed.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.0-next.2
  - @backstage/theme@0.5.0-next.1
  - @backstage/plugin-catalog-react@1.9.2-next.2
  - @backstage/plugin-search-react@1.7.4-next.2
  - @backstage/catalog-model@1.4.3
  - @backstage/core-components@0.13.9-next.2
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/integration-react@1.1.22-next.1
  - @backstage-community/plugin-adr-common@0.2.18-next.1
  - @backstage/plugin-search-common@1.2.8

## 0.6.11-next.1

### Patch Changes

- fb8f3bdbc2: Updated alpha translation message keys to use nested format and camel case.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.0-next.1
  - @backstage/core-components@0.13.9-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/plugin-catalog-react@1.9.2-next.1
  - @backstage/plugin-search-react@1.7.4-next.1
  - @backstage/integration-react@1.1.22-next.1
  - @backstage/catalog-model@1.4.3
  - @backstage/theme@0.5.0-next.0
  - @backstage-community/plugin-adr-common@0.2.18-next.1
  - @backstage/plugin-search-common@1.2.8

## 0.6.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/plugin-catalog-react@1.9.2-next.0
  - @backstage/core-components@0.13.9-next.0
  - @backstage/plugin-search-react@1.7.4-next.0
  - @backstage/theme@0.5.0-next.0
  - @backstage/frontend-plugin-api@0.3.1-next.0
  - @backstage/integration-react@1.1.22-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage-community/plugin-adr-common@0.2.18-next.0
  - @backstage/plugin-search-common@1.2.8

## 0.6.9

### Patch Changes

- 6c2b872153: Add official support for React 18.
- 4aa43f62aa: Updated dependency `cross-fetch` to `^4.0.0`.
- fdb5e23602: Import `MissingAnnotationEmptyState` from `@backstage/plugin-catalog-react` to remove the cyclical dependency
- Updated dependencies
  - @backstage/plugin-catalog-react@1.9.0
  - @backstage/core-components@0.13.8
  - @backstage/frontend-plugin-api@0.3.0
  - @backstage/integration-react@1.1.21
  - @backstage/core-plugin-api@1.8.0
  - @backstage/plugin-search-react@1.7.2
  - @backstage/theme@0.4.4
  - @backstage/catalog-model@1.4.3
  - @backstage-community/plugin-adr-common@0.2.17
  - @backstage/plugin-search-common@1.2.8

## 0.6.9-next.2

### Patch Changes

- [#20842](https://github.com/backstage/backstage/pull/20842) [`fdb5e23602`](https://github.com/backstage/backstage/commit/fdb5e2360299c5faa30f4d4236fc548b94d37446) Thanks [@benjdlambert](https://github.com/benjdlambert)! - Import `MissingAnnotationEmptyState` from `@backstage/plugin-catalog-react` to remove the cyclical dependency

- Updated dependencies
  - @backstage/core-components@0.13.8-next.2
  - @backstage/frontend-plugin-api@0.3.0-next.2
  - @backstage/plugin-catalog-react@1.9.0-next.2
  - @backstage/integration-react@1.1.21-next.1
  - @backstage/plugin-search-react@1.7.2-next.2

## 0.6.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.3.0-next.1
  - @backstage/plugin-catalog-react@1.9.0-next.1
  - @backstage/plugin-search-react@1.7.2-next.1
  - @backstage/integration-react@1.1.21-next.1
  - @backstage-community/plugin-adr-common@0.2.17-next.0
  - @backstage/core-components@0.13.8-next.1
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/plugin-search-common@1.2.7

## 0.6.9-next.0

### Patch Changes

- 6c2b872153: Add official support for React 18.
- Updated dependencies
  - @backstage/core-components@0.13.7-next.0
  - @backstage/frontend-plugin-api@0.3.0-next.0
  - @backstage/plugin-catalog-react@1.9.0-next.0
  - @backstage/integration-react@1.1.21-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/plugin-search-react@1.7.2-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage-community/plugin-adr-common@0.2.16
  - @backstage/plugin-search-common@1.2.7

## 0.6.8

### Patch Changes

- 499e34656e: Fix icon alignment in `AdrSearchResultListItem`
- 9a1fce352e: Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- f95af4e540: Updated dependency `@testing-library/dom` to `^9.0.0`.
- 1204e7628e: Create an experimental `AdrSearchResultItemExtension` for declarative integration with Backstage; it can be accessed via the `/alpha` import.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.5
  - @backstage/frontend-plugin-api@0.2.0
  - @backstage/core-plugin-api@1.7.0
  - @backstage/core-components@0.13.6
  - @backstage/integration-react@1.1.20
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-search-react@1.7.1
  - @backstage/theme@0.4.3
  - @backstage-community/plugin-adr-common@0.2.16
  - @backstage/plugin-search-common@1.2.7

## 0.6.8-next.2

### Patch Changes

- 499e34656e: Fix icon alignment in `AdrSearchResultListItem`
- Updated dependencies
  - @backstage/frontend-plugin-api@0.2.0-next.2
  - @backstage/integration-react@1.1.20-next.2
  - @backstage/core-components@0.13.6-next.2
  - @backstage/core-plugin-api@1.7.0-next.1
  - @backstage/catalog-model@1.4.3-next.0
  - @backstage/plugin-catalog-react@1.8.5-next.2
  - @backstage/plugin-search-react@1.7.1-next.2
  - @backstage/theme@0.4.3-next.0
  - @backstage-community/plugin-adr-common@0.2.16-next.1
  - @backstage/plugin-search-common@1.2.7-next.0

## 0.6.8-next.1

### Patch Changes

- 1204e7628e: Create an experimental `AdrSearchResultItemExtension` for declarative integration with Backstage; it can be accessed via the `/alpha` import.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.1.1-next.1
  - @backstage/core-components@0.13.6-next.1
  - @backstage/plugin-search-react@1.7.1-next.1
  - @backstage/integration-react@1.1.20-next.1
  - @backstage/plugin-catalog-react@1.8.5-next.1
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/catalog-model@1.4.2
  - @backstage/theme@0.4.2
  - @backstage-community/plugin-adr-common@0.2.16-next.0
  - @backstage/plugin-search-common@1.2.6

## 0.6.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.5-next.0
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/core-components@0.13.6-next.0
  - @backstage/integration-react@1.1.20-next.0
  - @backstage-community/plugin-adr-common@0.2.16-next.0
  - @backstage/plugin-search-react@1.7.1-next.0
  - @backstage/catalog-model@1.4.2
  - @backstage/theme@0.4.2
  - @backstage/plugin-search-common@1.2.6

## 0.6.7

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- aa844e704a32: support for i18n feature
- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/integration-react@1.1.19
  - @backstage/plugin-catalog-react@1.8.4
  - @backstage/core-components@0.13.5
  - @backstage/catalog-model@1.4.2
  - @backstage/core-plugin-api@1.6.0
  - @backstage-community/plugin-adr-common@0.2.15
  - @backstage/plugin-search-common@1.2.6
  - @backstage/plugin-search-react@1.7.0
  - @backstage/theme@0.4.2

## 0.6.7-next.3

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- aa844e704a32: support for i18n feature
- Updated dependencies
  - @backstage/catalog-model@1.4.2-next.2
  - @backstage/core-components@0.13.5-next.3
  - @backstage/core-plugin-api@1.6.0-next.3
  - @backstage/integration-react@1.1.19-next.3
  - @backstage-community/plugin-adr-common@0.2.15-next.3
  - @backstage/plugin-catalog-react@1.8.4-next.3
  - @backstage/plugin-search-common@1.2.6-next.2
  - @backstage/plugin-search-react@1.7.0-next.3
  - @backstage/theme@0.4.2-next.0

## 0.6.7-next.2

### Patch Changes

- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/integration-react@1.1.19-next.2
  - @backstage/core-components@0.13.5-next.2
  - @backstage/core-plugin-api@1.6.0-next.2
  - @backstage/plugin-catalog-react@1.8.4-next.2
  - @backstage/plugin-search-react@1.7.0-next.2
  - @backstage/catalog-model@1.4.2-next.1
  - @backstage/theme@0.4.1
  - @backstage-community/plugin-adr-common@0.2.15-next.2
  - @backstage/plugin-search-common@1.2.6-next.1

## 0.6.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.4-next.1
  - @backstage/core-components@0.13.5-next.1
  - @backstage/plugin-search-react@1.7.0-next.1
  - @backstage/integration-react@1.1.19-next.1
  - @backstage/catalog-model@1.4.2-next.0
  - @backstage/core-plugin-api@1.6.0-next.1
  - @backstage-community/plugin-adr-common@0.2.15-next.1
  - @backstage/theme@0.4.1
  - @backstage/plugin-search-common@1.2.6-next.0

## 0.6.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.1.18-next.0
  - @backstage/core-plugin-api@1.6.0-next.0
  - @backstage/core-components@0.13.5-next.0
  - @backstage/catalog-model@1.4.1
  - @backstage/theme@0.4.1
  - @backstage-community/plugin-adr-common@0.2.14-next.0
  - @backstage/plugin-catalog-react@1.8.3-next.0
  - @backstage/plugin-search-common@1.2.5
  - @backstage/plugin-search-react@1.6.5-next.0

## 0.6.4

### Patch Changes

- 12a8c94eda8d: Add package repository and homepage metadata
- Updated dependencies
  - @backstage/integration-react@1.1.16
  - @backstage/core-components@0.13.4
  - @backstage/plugin-catalog-react@1.8.1
  - @backstage/core-plugin-api@1.5.3
  - @backstage/plugin-search-react@1.6.4
  - @backstage/catalog-model@1.4.1
  - @backstage/theme@0.4.1
  - @backstage-community/plugin-adr-common@0.2.12
  - @backstage/plugin-search-common@1.2.5

## 0.6.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.1-next.1
  - @backstage/integration-react@1.1.16-next.1

## 0.6.4-next.1

### Patch Changes

- 12a8c94eda8d: Add package repository and homepage metadata
- Updated dependencies
  - @backstage/integration-react@1.1.16-next.1
  - @backstage/catalog-model@1.4.1
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/theme@0.4.1
  - @backstage-community/plugin-adr-common@0.2.11
  - @backstage/plugin-catalog-react@1.8.1-next.0
  - @backstage/plugin-search-common@1.2.5
  - @backstage/plugin-search-react@1.6.4-next.0

## 0.6.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/plugin-catalog-react@1.8.1-next.0
  - @backstage/plugin-search-react@1.6.4-next.0
  - @backstage/catalog-model@1.4.1
  - @backstage/integration-react@1.1.16-next.0
  - @backstage/theme@0.4.1
  - @backstage-community/plugin-adr-common@0.2.11
  - @backstage/plugin-search-common@1.2.5

## 0.6.3

### Patch Changes

- 2b4513abb784: fixed error with date parsing.
- Updated dependencies
  - @backstage/theme@0.4.1
  - @backstage/plugin-catalog-react@1.8.0
  - @backstage/core-components@0.13.3
  - @backstage/core-plugin-api@1.5.3
  - @backstage-community/plugin-adr-common@0.2.11
  - @backstage/catalog-model@1.4.1
  - @backstage/integration-react@1.1.15
  - @backstage/plugin-search-common@1.2.5
  - @backstage/plugin-search-react@1.6.3

## 0.6.3-next.2

### Patch Changes

- 2b4513abb784: fixed error with date parsing.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.0-next.2
  - @backstage/theme@0.4.1-next.1
  - @backstage/core-plugin-api@1.5.3-next.1
  - @backstage/core-components@0.13.3-next.2
  - @backstage-community/plugin-adr-common@0.2.11-next.1
  - @backstage/catalog-model@1.4.1-next.0
  - @backstage/integration-react@1.1.15-next.2
  - @backstage/plugin-search-common@1.2.5-next.0
  - @backstage/plugin-search-react@1.6.3-next.2

## 0.6.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1-next.0
  - @backstage/core-components@0.13.3-next.1
  - @backstage/core-plugin-api@1.5.3-next.0
  - @backstage/integration-react@1.1.15-next.1
  - @backstage/plugin-catalog-react@1.7.1-next.1
  - @backstage/plugin-search-react@1.6.3-next.1

## 0.6.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.3-next.0
  - @backstage/catalog-model@1.4.1-next.0
  - @backstage/core-plugin-api@1.5.2
  - @backstage/integration-react@1.1.15-next.0
  - @backstage/theme@0.4.0
  - @backstage-community/plugin-adr-common@0.2.11-next.0
  - @backstage/plugin-catalog-react@1.7.1-next.0
  - @backstage/plugin-search-common@1.2.5-next.0
  - @backstage/plugin-search-react@1.6.3-next.0

## 0.6.2

### Patch Changes

- 58524588448c: Render table of front matter metadata when displaying MADR v3 formatted ADR
- Updated dependencies
  - @backstage/core-plugin-api@1.5.2
  - @backstage/plugin-search-react@1.6.2
  - @backstage/core-components@0.13.2
  - @backstage/theme@0.4.0
  - @backstage/plugin-catalog-react@1.7.0
  - @backstage/catalog-model@1.4.0
  - @backstage-community/plugin-adr-common@0.2.10
  - @backstage/integration-react@1.1.14
  - @backstage/plugin-search-common@1.2.4

## 0.6.2-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-react@1.6.2-next.3
  - @backstage/core-components@0.13.2-next.3
  - @backstage/catalog-model@1.4.0-next.1
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/integration-react@1.1.14-next.3
  - @backstage/theme@0.4.0-next.1
  - @backstage-community/plugin-adr-common@0.2.10-next.1
  - @backstage/plugin-catalog-react@1.7.0-next.3
  - @backstage/plugin-search-common@1.2.4-next.0

## 0.6.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.0-next.1
  - @backstage/plugin-catalog-react@1.7.0-next.2
  - @backstage/core-components@0.13.2-next.2
  - @backstage/integration-react@1.1.14-next.2
  - @backstage/plugin-search-react@1.6.1-next.2
  - @backstage/core-plugin-api@1.5.2-next.0

## 0.6.1-next.1

### Patch Changes

- 58524588448c: Render table of front matter metadata when displaying MADR v3 formatted ADR
- Updated dependencies
  - @backstage/plugin-search-react@1.6.1-next.1
  - @backstage/core-components@0.13.2-next.1
  - @backstage/plugin-catalog-react@1.7.0-next.1
  - @backstage/catalog-model@1.4.0-next.0
  - @backstage-community/plugin-adr-common@0.2.10-next.0
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/integration-react@1.1.14-next.1
  - @backstage/theme@0.4.0-next.0
  - @backstage/plugin-search-common@1.2.4-next.0

## 0.6.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.7.0-next.0
  - @backstage/theme@0.4.0-next.0
  - @backstage/core-components@0.13.2-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/integration-react@1.1.14-next.0
  - @backstage/plugin-search-react@1.6.1-next.0
  - @backstage/catalog-model@1.3.0
  - @backstage-community/plugin-adr-common@0.2.9
  - @backstage/plugin-search-common@1.2.3

## 0.6.0

### Minor Changes

- b12cd5dc221: render SupportButton only if config is set

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.3.0
  - @backstage/plugin-catalog-react@1.6.0
  - @backstage/plugin-search-react@1.6.0
  - @backstage/core-components@0.13.1
  - @backstage/integration-react@1.1.13
  - @backstage/catalog-model@1.3.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage-community/plugin-adr-common@0.2.9
  - @backstage/plugin-search-common@1.2.3

## 0.5.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.3.0-next.0
  - @backstage/core-components@0.13.1-next.1
  - @backstage/plugin-search-react@1.6.0-next.2
  - @backstage/integration-react@1.1.13-next.2
  - @backstage/plugin-catalog-react@1.6.0-next.2
  - @backstage/core-plugin-api@1.5.1

## 0.5.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.1-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/plugin-catalog-react@1.6.0-next.1
  - @backstage/plugin-search-react@1.6.0-next.1
  - @backstage/integration-react@1.1.13-next.1

## 0.5.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.6.0-next.0
  - @backstage/plugin-search-react@1.6.0-next.0
  - @backstage/integration-react@1.1.13-next.0
  - @backstage-community/plugin-adr-common@0.2.9-next.0
  - @backstage/core-components@0.13.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/catalog-model@1.3.0
  - @backstage/theme@0.2.19
  - @backstage/plugin-search-common@1.2.3

## 0.5.0

### Minor Changes

- a2218363301: Use `fetchApi` instead of raw `fetch` in order to pass auth header if necessary.

### Patch Changes

- 77aa3a4d47e: use path attribute to fetch files instead of name and update the UI to navigate over subdirectories
- 7d75f6d9b8f: chore: Improve API Reference documentation
- 8e00acb28db: Small tweaks to remove warnings in the console during development (mainly focusing on techdocs)
- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-components@0.13.0
  - @backstage/plugin-catalog-react@1.5.0
  - @backstage/plugin-search-react@1.5.2
  - @backstage-community/plugin-adr-common@0.2.8
  - @backstage/integration-react@1.1.12
  - @backstage/theme@0.2.19
  - @backstage/core-plugin-api@1.5.1
  - @backstage/catalog-model@1.3.0
  - @backstage/plugin-search-common@1.2.3

## 0.4.2-next.3

### Patch Changes

- 77aa3a4d47e: use path attribute to fetch files instead of name and update the UI to navigate over subdirectories
- Updated dependencies
  - @backstage-community/plugin-adr-common@0.2.8-next.1
  - @backstage/plugin-catalog-react@1.5.0-next.3
  - @backstage/catalog-model@1.3.0-next.0
  - @backstage/core-components@0.13.0-next.3
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/integration-react@1.1.12-next.3
  - @backstage/theme@0.2.19-next.0
  - @backstage/plugin-search-common@1.2.3-next.0
  - @backstage/plugin-search-react@1.5.2-next.3

## 0.4.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.6-next.2
  - @backstage/plugin-catalog-react@1.4.1-next.2
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/catalog-model@1.2.1
  - @backstage/integration-react@1.1.12-next.2
  - @backstage/theme@0.2.19-next.0
  - @backstage-community/plugin-adr-common@0.2.8-next.0
  - @backstage/plugin-search-common@1.2.3-next.0
  - @backstage/plugin-search-react@1.5.2-next.2

## 0.4.2-next.1

### Patch Changes

- 7d75f6d9b8f: chore: Improve API Reference documentation
- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-components@0.12.6-next.1
  - @backstage/integration-react@1.1.12-next.1
  - @backstage/core-plugin-api@1.5.1-next.0
  - @backstage/plugin-catalog-react@1.4.1-next.1
  - @backstage/plugin-search-react@1.5.2-next.1
  - @backstage/theme@0.2.19-next.0
  - @backstage/catalog-model@1.2.1
  - @backstage-community/plugin-adr-common@0.2.8-next.0
  - @backstage/plugin-search-common@1.2.3-next.0

## 0.4.2-next.0

### Patch Changes

- 8e00acb28db: Small tweaks to remove warnings in the console during development (mainly focusing on techdocs)
- Updated dependencies
  - @backstage/core-components@0.12.6-next.0
  - @backstage/plugin-search-react@1.5.2-next.0
  - @backstage/plugin-catalog-react@1.4.1-next.0
  - @backstage/integration-react@1.1.12-next.0
  - @backstage/core-plugin-api@1.5.0
  - @backstage/catalog-model@1.2.1
  - @backstage/theme@0.2.18
  - @backstage-community/plugin-adr-common@0.2.7
  - @backstage/plugin-search-common@1.2.2

## 0.4.1

### Patch Changes

- d293f4aaf83: Updated readme instructions
- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- Updated dependencies
  - @backstage/core-components@0.12.5
  - @backstage/plugin-catalog-react@1.4.0
  - @backstage/plugin-search-react@1.5.1
  - @backstage/core-plugin-api@1.5.0
  - @backstage/catalog-model@1.2.1
  - @backstage/integration-react@1.1.11
  - @backstage/theme@0.2.18
  - @backstage-community/plugin-adr-common@0.2.7
  - @backstage/plugin-search-common@1.2.2

## 0.4.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.5-next.2
  - @backstage/plugin-catalog-react@1.4.0-next.2
  - @backstage/plugin-search-react@1.5.1-next.2
  - @backstage/core-plugin-api@1.5.0-next.2
  - @backstage/integration-react@1.1.11-next.2

## 0.4.1-next.1

### Patch Changes

- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- Updated dependencies
  - @backstage/core-components@0.12.5-next.1
  - @backstage/core-plugin-api@1.4.1-next.1
  - @backstage/integration-react@1.1.11-next.1
  - @backstage/theme@0.2.18-next.0
  - @backstage/plugin-catalog-react@1.4.0-next.1
  - @backstage/catalog-model@1.2.1-next.1
  - @backstage-community/plugin-adr-common@0.2.7-next.1
  - @backstage/plugin-search-common@1.2.2-next.0
  - @backstage/plugin-search-react@1.5.1-next.1

## 0.4.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.4.0-next.0
  - @backstage/core-plugin-api@1.4.1-next.0
  - @backstage/catalog-model@1.2.1-next.0
  - @backstage/core-components@0.12.5-next.0
  - @backstage/integration-react@1.1.11-next.0
  - @backstage/theme@0.2.17
  - @backstage-community/plugin-adr-common@0.2.7-next.0
  - @backstage/plugin-search-common@1.2.1
  - @backstage/plugin-search-react@1.5.1-next.0

## 0.4.0

### Minor Changes

- 0a32911d8a: Display title, status and date in ADR navigation, sourced from ADR content and reverse order.
- ec34b535c0: The `AdrSearchResultListItem` component is now a search result extension. This means that when rendered as a child of components that render search extensions, the `result`, `rank`, and `highlight` properties are optional. See the [documentation](https://backstage.io/docs/features/search/how-to-guides#how-to-render-search-results-using-extensions) for more details.

### Patch Changes

- ec34b535c0: Support displaying an icon on `AdrSearchResultListItem`
- 496cf6aff0: Render the common `<MissingAnnotationEmptyState />` component when the `backstage.io/adr-location` annotation is missing from the component
- Updated dependencies
  - @backstage/core-components@0.12.4
  - @backstage/catalog-model@1.2.0
  - @backstage/theme@0.2.17
  - @backstage/core-plugin-api@1.4.0
  - @backstage/plugin-catalog-react@1.3.0
  - @backstage/plugin-search-react@1.5.0
  - @backstage/integration-react@1.1.10
  - @backstage-community/plugin-adr-common@0.2.6
  - @backstage/plugin-search-common@1.2.1

## 0.4.0-next.2

### Minor Changes

- ec34b535c0: The `AdrSearchResultListItem` component is now a search result extension. This means that when rendered as a child of components that render search extensions, the `result`, `rank`, and `highlight` properties are optional. See the [documentation](https://backstage.io/docs/features/search/how-to-guides#how-to-render-search-results-using-extensions) for more details.

### Patch Changes

- ec34b535c0: Support displaying an icon on `AdrSearchResultListItem`
- Updated dependencies
  - @backstage/catalog-model@1.2.0-next.1
  - @backstage/plugin-search-react@1.5.0-next.1
  - @backstage/core-components@0.12.4-next.1
  - @backstage/core-plugin-api@1.3.0
  - @backstage/integration-react@1.1.10-next.1
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.6-next.1
  - @backstage/plugin-catalog-react@1.3.0-next.2
  - @backstage/plugin-search-common@1.2.1

## 0.3.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.4-next.0
  - @backstage/plugin-search-react@1.5.0-next.0
  - @backstage/plugin-catalog-react@1.3.0-next.1
  - @backstage/catalog-model@1.1.6-next.0
  - @backstage/core-plugin-api@1.3.0
  - @backstage/integration-react@1.1.10-next.0
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.6-next.0
  - @backstage/plugin-search-common@1.2.1

## 0.3.1-next.0

### Patch Changes

- 496cf6aff0: Render the common `<MissingAnnotationEmptyState />` component when the `backstage.io/adr-location` annotation is missing from the component
- Updated dependencies
  - @backstage/plugin-catalog-react@1.3.0-next.0
  - @backstage/catalog-model@1.1.6-next.0
  - @backstage-community/plugin-adr-common@0.2.6-next.0
  - @backstage/integration-react@1.1.9

## 0.3.0

### Minor Changes

- e4469d0ec1: The ADR plugin can now work with sites other than GitHub. Expanded the ADR backend plugin to provide endpoints to facilitate this.

  **BREAKING** The ADR plugin now requires the `@backstage-community/plugin-adr-backend` plugin to be installed by using the `createRouter` method to add into your `backend`. You read more in the [install instructions](https://github.com/backstage/backstage/blob/master/plugins/adr-backend/README.md#install)

### Patch Changes

- 21ffbdd5ee: Clarify that default ADR parsers support MADR specification v2.x
- 80ce4e8c29: Small updates to some components to ensure theme typography properties are inherited correctly.
- Updated dependencies
  - @backstage/catalog-model@1.1.5
  - @backstage/plugin-catalog-react@1.2.4
  - @backstage/core-components@0.12.3
  - @backstage/plugin-search-react@1.4.0
  - @backstage/core-plugin-api@1.3.0
  - @backstage/integration-react@1.1.9
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.5
  - @backstage/plugin-search-common@1.2.1

## 0.3.0-next.2

### Minor Changes

- e4469d0ec1: The ADR plugin can now work with sites other than GitHub. Expanded the ADR backend plugin to provide endpoints to facilitate this.

  **BREAKING** The ADR plugin now uses UrlReaders. You will have to [configure integrations](https://backstage.io/docs/integrations/index#configuration) for all sites you want to get ADRs from. If you would like to create your own implementation that has different behavior, you can override the AdrApi [just like you can with other apis.](https://backstage.io/docs/api/utility-apis#app-apis) The previously used Octokit implementation has been completely removed.

### Patch Changes

- 21ffbdd5ee: Clarify that default ADR parsers support MADR specification v2.x
- Updated dependencies
  - @backstage/plugin-search-react@1.4.0-next.2
  - @backstage/core-plugin-api@1.3.0-next.1
  - @backstage/plugin-catalog-react@1.2.4-next.2
  - @backstage/catalog-model@1.1.5-next.1
  - @backstage/core-components@0.12.3-next.2
  - @backstage/integration-react@1.1.9-next.2
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.5-next.1
  - @backstage/plugin-search-common@1.2.1-next.0

## 0.2.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.1
  - @backstage/core-components@0.12.3-next.1
  - @backstage/core-plugin-api@1.2.1-next.0
  - @backstage/integration-react@1.1.9-next.1
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.5-next.1
  - @backstage/plugin-catalog-react@1.2.4-next.1
  - @backstage/plugin-search-common@1.2.1-next.0
  - @backstage/plugin-search-react@1.3.2-next.1

## 0.2.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.0
  - @backstage/plugin-catalog-react@1.2.4-next.0
  - @backstage/core-components@0.12.3-next.0
  - @backstage/core-plugin-api@1.2.0
  - @backstage/integration-react@1.1.9-next.0
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.5-next.0
  - @backstage/plugin-search-common@1.2.0
  - @backstage/plugin-search-react@1.3.2-next.0

## 0.2.5

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.2
  - @backstage/integration-react@1.1.8
  - @backstage/plugin-catalog-react@1.2.3
  - @backstage/plugin-search-react@1.3.1

## 0.2.4

### Patch Changes

- a19cffbeed: Update search links to only have header as linkable text
- 3280711113: Updated dependency `msw` to `^0.49.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.2.0
  - @backstage/plugin-search-react@1.3.0
  - @backstage/core-components@0.12.1
  - @backstage/plugin-catalog-react@1.2.2
  - @backstage/integration-react@1.1.7
  - @backstage/plugin-search-common@1.2.0
  - @backstage/catalog-model@1.1.4
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.4

## 0.2.4-next.4

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.1-next.4
  - @backstage/plugin-catalog-react@1.2.2-next.4
  - @backstage/plugin-search-react@1.3.0-next.4
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/integration-react@1.1.7-next.4
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.4-next.3
  - @backstage/plugin-search-common@1.2.0-next.3

## 0.2.4-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.1-next.3
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/integration-react@1.1.7-next.3
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.4-next.2
  - @backstage/plugin-catalog-react@1.2.2-next.3
  - @backstage/plugin-search-common@1.2.0-next.2
  - @backstage/plugin-search-react@1.3.0-next.3

## 0.2.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/plugin-search-react@1.3.0-next.2
  - @backstage/core-components@0.12.1-next.2
  - @backstage/plugin-catalog-react@1.2.2-next.2
  - @backstage/plugin-search-common@1.2.0-next.2
  - @backstage/integration-react@1.1.7-next.2
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.4-next.2

## 0.2.4-next.1

### Patch Changes

- a19cffbeed: Update search links to only have header as linkable text
- Updated dependencies
  - @backstage/core-components@0.12.1-next.1
  - @backstage/plugin-search-react@1.2.2-next.1
  - @backstage/core-plugin-api@1.1.1-next.1
  - @backstage/plugin-catalog-react@1.2.2-next.1
  - @backstage/integration-react@1.1.7-next.1
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.4-next.1
  - @backstage/plugin-search-common@1.1.2-next.1

## 0.2.4-next.0

### Patch Changes

- 3280711113: Updated dependency `msw` to `^0.49.0`.
- Updated dependencies
  - @backstage/core-components@0.12.1-next.0
  - @backstage/core-plugin-api@1.1.1-next.0
  - @backstage/integration-react@1.1.7-next.0
  - @backstage/plugin-catalog-react@1.2.2-next.0
  - @backstage/catalog-model@1.1.4-next.0
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.4-next.0
  - @backstage/plugin-search-common@1.1.2-next.0
  - @backstage/plugin-search-react@1.2.2-next.0

## 0.2.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.2.1
  - @backstage/core-components@0.12.0
  - @backstage/core-plugin-api@1.1.0
  - @backstage/catalog-model@1.1.3
  - @backstage/integration-react@1.1.6
  - @backstage/plugin-search-react@1.2.1
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.3
  - @backstage/plugin-search-common@1.1.1

## 0.2.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.0-next.1
  - @backstage/catalog-model@1.1.3-next.0
  - @backstage/core-plugin-api@1.1.0-next.0
  - @backstage/integration-react@1.1.6-next.1
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.3-next.0
  - @backstage/plugin-catalog-react@1.2.1-next.1
  - @backstage/plugin-search-common@1.1.1-next.0
  - @backstage/plugin-search-react@1.2.1-next.1

## 0.2.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.2.1-next.0
  - @backstage/core-components@0.12.0-next.0
  - @backstage/core-plugin-api@1.1.0-next.0
  - @backstage/catalog-model@1.1.3-next.0
  - @backstage/integration-react@1.1.6-next.0
  - @backstage/plugin-search-react@1.2.1-next.0
  - @backstage-community/plugin-adr-common@0.2.3-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.1.1-next.0

## 0.2.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.2
  - @backstage/plugin-catalog-react@1.2.0
  - @backstage/core-components@0.11.2
  - @backstage/plugin-search-react@1.2.0
  - @backstage/plugin-search-common@1.1.0
  - @backstage-community/plugin-adr-common@0.2.2
  - @backstage/integration-react@1.1.5
  - @backstage/core-plugin-api@1.0.7
  - @backstage/theme@0.2.16

## 0.2.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.2.0-next.2
  - @backstage/plugin-search-common@1.1.0-next.2
  - @backstage/catalog-model@1.1.2-next.2
  - @backstage/core-components@0.11.2-next.2
  - @backstage/core-plugin-api@1.0.7-next.2
  - @backstage/integration-react@1.1.5-next.2
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.2-next.2
  - @backstage/plugin-search-react@1.2.0-next.2

## 0.2.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.2.0-next.1
  - @backstage/plugin-search-react@1.2.0-next.1
  - @backstage/plugin-search-common@1.1.0-next.1
  - @backstage/core-components@0.11.2-next.1
  - @backstage/core-plugin-api@1.0.7-next.1
  - @backstage/catalog-model@1.1.2-next.1
  - @backstage/integration-react@1.1.5-next.1
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.2.2-next.1

## 0.2.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.2-next.0
  - @backstage/core-components@0.11.2-next.0
  - @backstage-community/plugin-adr-common@0.2.2-next.0
  - @backstage/plugin-catalog-react@1.1.5-next.0
  - @backstage/integration-react@1.1.5-next.0
  - @backstage/plugin-search-react@1.1.1-next.0
  - @backstage/core-plugin-api@1.0.7-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-search-common@1.0.2-next.0

## 0.2.1

### Patch Changes

- 817f3196f6: Updated React Router dependencies to be peer dependencies.
- eadf56bbbf: Bump `git-url-parse` version to `^13.0.0`
- 7d47def9c4: Removed dependency on `@types/jest`.
- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- c8bb0ff8ce: Minor cleanup of the public API surface to reduce the number of warnings
- b489de83b1: Fix parsing of ADR location which includes a trailing slash
- Updated dependencies
  - @backstage/core-components@0.11.1
  - @backstage/core-plugin-api@1.0.6
  - @backstage/plugin-catalog-react@1.1.4
  - @backstage/plugin-search-react@1.1.0
  - @backstage/catalog-model@1.1.1
  - @backstage/integration-react@1.1.4
  - @backstage-community/plugin-adr-common@0.2.1
  - @backstage/plugin-search-common@1.0.1

## 0.2.1-next.3

### Patch Changes

- 7d47def9c4: Removed dependency on `@types/jest`.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.1.4-next.2
  - @backstage/catalog-model@1.1.1-next.0
  - @backstage/core-components@0.11.1-next.3
  - @backstage/core-plugin-api@1.0.6-next.3
  - @backstage/integration-react@1.1.4-next.2
  - @backstage-community/plugin-adr-common@0.2.1-next.1

## 0.2.1-next.2

### Patch Changes

- eadf56bbbf: Bump `git-url-parse` version to `^13.0.0`
- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- Updated dependencies
  - @backstage/core-components@0.11.1-next.2
  - @backstage/core-plugin-api@1.0.6-next.2
  - @backstage/integration-react@1.1.4-next.1
  - @backstage/plugin-search-react@1.1.0-next.2

## 0.2.1-next.1

### Patch Changes

- 817f3196f6: Updated React Router dependencies to be peer dependencies.
- b489de83b1: Fix parsing of ADR location which includes a trailing slash
- Updated dependencies
  - @backstage/core-components@0.11.1-next.1
  - @backstage/core-plugin-api@1.0.6-next.1
  - @backstage/plugin-catalog-react@1.1.4-next.1
  - @backstage/plugin-search-react@1.0.2-next.1

## 0.2.1-next.0

### Patch Changes

- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- c8bb0ff8ce: Minor cleanup of the public API surface to reduce the number of warnings
- Updated dependencies
  - @backstage/core-plugin-api@1.0.6-next.0
  - @backstage/core-components@0.11.1-next.0
  - @backstage/integration-react@1.1.4-next.0
  - @backstage/plugin-catalog-react@1.1.4-next.0
  - @backstage/plugin-search-react@1.0.2-next.0
  - @backstage-community/plugin-adr-common@0.2.1-next.0
  - @backstage/plugin-search-common@1.0.1-next.0

## 0.2.0

### Minor Changes

- bfc7c50a09: Display associated entity as a chip in `AdrSearchResultListItem`

  BREAKING: `AdrDocument` now includes a `entityRef` property, if you have a custom `AdrParser` you will have to supply this property in your returned documents

### Patch Changes

- Updated dependencies
  - @backstage-community/plugin-adr-common@0.2.0
  - @backstage/core-components@0.11.0
  - @backstage/core-plugin-api@1.0.5
  - @backstage/plugin-catalog-react@1.1.3
  - @backstage/integration-react@1.1.3
  - @backstage/plugin-search-react@1.0.1

## 0.2.0-next.2

### Minor Changes

- bfc7c50a09: Display associated entity as a chip in `AdrSearchResultListItem`

  BREAKING: `AdrDocument` now includes a `entityRef` property, if you have a custom `AdrParser` you will have to supply this property in your returned documents

### Patch Changes

- Updated dependencies
  - @backstage-community/plugin-adr-common@0.2.0-next.1

## 0.1.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.1.3-next.2
  - @backstage/core-components@0.11.0-next.2
  - @backstage/integration-react@1.1.3-next.1
  - @backstage/plugin-search-react@1.0.1-next.1

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.0.5-next.0
  - @backstage/integration-react@1.1.3-next.0
  - @backstage-community/plugin-adr-common@0.1.3-next.0
  - @backstage/plugin-catalog-react@1.1.3-next.0
  - @backstage/core-components@0.10.1-next.0
  - @backstage/plugin-search-react@1.0.1-next.0

## 0.1.2

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- 8006d0f9bf: Updated dependency `msw` to `^0.44.0`.
- 511f49ee43: Updated dependency `octokit` to `^2.0.0`.
- e2d7b76f43: Upgrade git-url-parse to 12.0.0.

  Motivation for upgrade is transitively upgrading parse-url which is vulnerable
  to several CVEs detected by Snyk.

  - SNYK-JS-PARSEURL-2935944
  - SNYK-JS-PARSEURL-2935947
  - SNYK-JS-PARSEURL-2936249

- 7d47e7e512: Track discover event and result rank for `AdrSearchResultListItem`
- Updated dependencies
  - @backstage/core-components@0.10.0
  - @backstage/plugin-search-react@1.0.0
  - @backstage/plugin-search-common@1.0.0
  - @backstage/core-plugin-api@1.0.4
  - @backstage/integration-react@1.1.2
  - @backstage/plugin-catalog-react@1.1.2
  - @backstage/theme@0.2.16
  - @backstage-community/plugin-adr-common@0.1.2

## 0.1.2-next.3

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- 511f49ee43: Updated dependency `octokit` to `^2.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.0.4-next.0
  - @backstage/core-components@0.10.0-next.3
  - @backstage/integration-react@1.1.2-next.3
  - @backstage/plugin-catalog-react@1.1.2-next.3
  - @backstage/plugin-search-react@0.2.2-next.3

## 0.1.2-next.2

### Patch Changes

- e2d7b76f43: Upgrade git-url-parse to 12.0.0.

  Motivation for upgrade is transitively upgrading parse-url which is vulnerable
  to several CVEs detected by Snyk.

  - SNYK-JS-PARSEURL-2935944
  - SNYK-JS-PARSEURL-2935947
  - SNYK-JS-PARSEURL-2936249

- Updated dependencies
  - @backstage/core-components@0.10.0-next.2
  - @backstage/plugin-search-react@0.2.2-next.2
  - @backstage/theme@0.2.16-next.1
  - @backstage/plugin-catalog-react@1.1.2-next.2
  - @backstage/integration-react@1.1.2-next.2

## 0.1.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.6-next.1
  - @backstage/theme@0.2.16-next.0
  - @backstage/integration-react@1.1.2-next.1
  - @backstage-community/plugin-adr-common@0.1.2-next.1
  - @backstage/plugin-catalog-react@1.1.2-next.1
  - @backstage/plugin-search-common@0.3.6-next.0
  - @backstage/plugin-search-react@0.2.2-next.1

## 0.1.2-next.0

### Patch Changes

- 7d47e7e512: Track discover event and result rank for `AdrSearchResultListItem`
- Updated dependencies
  - @backstage/core-components@0.9.6-next.0
  - @backstage-community/plugin-adr-common@0.1.2-next.0
  - @backstage/plugin-catalog-react@1.1.2-next.0
  - @backstage/integration-react@1.1.2-next.0
  - @backstage/plugin-search-react@0.2.2-next.0

## 0.1.1

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- a6458a120b: Adding term highlighting support to `AdrSearchResultListItem`
- Updated dependencies
  - @backstage/plugin-catalog-react@1.1.1
  - @backstage/plugin-search-common@0.3.5
  - @backstage/plugin-search-react@0.2.1
  - @backstage/core-components@0.9.5
  - @backstage/core-plugin-api@1.0.3
  - @backstage/integration-react@1.1.1
  - @backstage-community/plugin-adr-common@0.1.1

## 0.1.1-next.1

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- Updated dependencies
  - @backstage/core-components@0.9.5-next.1
  - @backstage/core-plugin-api@1.0.3-next.0
  - @backstage/integration-react@1.1.1-next.1
  - @backstage/plugin-catalog-react@1.1.1-next.1
  - @backstage/plugin-search-react@0.2.1-next.0
  - @backstage/plugin-search-common@0.3.5-next.0
  - @backstage-community/plugin-adr-common@0.1.1-next.1

## 0.1.1-next.0

### Patch Changes

- a6458a120b: Adding term highlighting support to `AdrSearchResultListItem`
- Updated dependencies
  - @backstage/plugin-catalog-react@1.1.1-next.0
  - @backstage/core-components@0.9.5-next.0
  - @backstage/integration-react@1.1.1-next.0
  - @backstage-community/plugin-adr-common@0.1.1-next.0

## 0.1.0

### Minor Changes

- e73075a301: Implement ADR plugin

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.4
  - @backstage-community/plugin-adr-common@0.1.0
  - @backstage/core-plugin-api@1.0.2
  - @backstage/plugin-catalog-react@1.1.0
  - @backstage/integration-react@1.1.0

## 0.1.0-next.0

### Minor Changes

- e73075a301: Implement ADR plugin

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.4-next.0
  - @backstage-community/plugin-adr-common@0.1.0-next.0
  - @backstage/core-plugin-api@1.0.2-next.0
  - @backstage/plugin-catalog-react@1.1.0-next.1
  - @backstage/integration-react@1.1.0-next.1
