# @backstage-community/plugin-tech-insights-maturity

## 0.13.0

### Minor Changes

- d5cff01: Backstage version bump to v1.58.0

### Patch Changes

- Updated dependencies [d5cff01]
  - @backstage-community/plugin-tech-insights-common@0.14.0
  - @backstage-community/plugin-tech-insights-maturity-common@0.10.0
  - @backstage-community/plugin-tech-insights-react@1.10.0

## 0.12.0

### Minor Changes

- 4a85dac: Backstage version bump to v1.57.4

### Patch Changes

- 4a85dac: The Maturity page header and content area, and maturity links, now use Backstage UI components in place of deprecated core components.
- Updated dependencies [4a85dac]
  - @backstage-community/plugin-tech-insights-common@0.13.0
  - @backstage-community/plugin-tech-insights-maturity-common@0.9.0
  - @backstage-community/plugin-tech-insights-react@1.9.0

## 0.11.0

### Minor Changes

- eae9590: Backstage version bump to v1.56.2

### Patch Changes

- e47b07f: Mount `entityMaturitySummaryContent` at `/maturity` so `MaturityLink` routes `System`, `Domain`, and `Group` entities to the maturity summary page in the new frontend system, matching legacy apps.

  Note: In the new frontend system, the maturity summary tab moves from `/maturity-summary` to `/maturity`.

- 37506f0: Failed checks now show object and array fact values as JSON instead of `[object Object]`.
- Updated dependencies [eae9590]
  - @backstage-community/plugin-tech-insights-common@0.12.0
  - @backstage-community/plugin-tech-insights-maturity-common@0.8.0
  - @backstage-community/plugin-tech-insights-react@1.8.0

## 0.10.3

### Patch Changes

- 68d32a7: `MaturityPage` shows an empty state when the catalog has no Components, instead of mounting `MaturityChartCard` with an empty list. The card would request check results for that empty list, which the backend reads as every entity with facts.

## 0.10.2

### Patch Changes

- 2127527: `MaturityPage` now mounts `MaturityChartCard` once its Component list has loaded. The card requests check results once, on mount, so it used to send an empty entity list, which the backend reads as every entity with facts, and the chart counted all of them as services. The page shows a progress bar until the list arrives, and the catalog error if the list fails to load.
- Updated dependencies [0a312fd]
  - @backstage-community/plugin-tech-insights-common@0.11.1
  - @backstage-community/plugin-tech-insights-maturity-common@0.7.1
  - @backstage-community/plugin-tech-insights-react@1.7.1

## 0.10.1

### Patch Changes

- 395c31d: Add some entity links tests to the maturity card.

## 0.10.0

### Minor Changes

- efd82d4: Backstage version bump to v1.52.0
- 9fcbc6c: Backstage version bump to v1.54.5

### Patch Changes

- Updated dependencies [efd82d4]
- Updated dependencies [9fcbc6c]
  - @backstage-community/plugin-tech-insights-common@0.11.0
  - @backstage-community/plugin-tech-insights-maturity-common@0.7.0
  - @backstage-community/plugin-tech-insights-react@1.7.0

## 0.9.2

### Patch Changes

- a2decf5: Fixed a build failure caused by a missing configuration definition.

## 0.9.1

### Patch Changes

- 43f04bb: Remove unused `msw` dependency
- 832bfe3: Add a `techInsights.maturity.enableCompoundEntityCheck` config option that lets
  non-Component entities (System, Domain, Group, API, Resource, etc.) have their
  own maturity scorecard. When enabled, the Maturity Summary page additionally
  renders the entity's own scorecard alongside the rollup of its related
  components. Defaults to `false`, preserving existing behavior.

## 0.9.0

### Minor Changes

- b8b1d30: Backstage version bump to v1.51.0

### Patch Changes

- Updated dependencies [bf48378]
- Updated dependencies [b8b1d30]
  - @backstage-community/plugin-tech-insights-maturity-common@0.6.0
  - @backstage-community/plugin-tech-insights-common@0.10.0
  - @backstage-community/plugin-tech-insights-react@1.6.0

## 0.8.0

### Minor Changes

- 1d4f7ea: Introduce new frontend system.

## 0.7.0

### Minor Changes

- 756e05a: - Backstage version bump to v1.50.2.
  - `techInsightsNavItem` has been removed as it's no longer needed.
  - `EntityPredicate` has been replaced with `FilterPredicate` from `@backstage/filter-predicates`.
- e4d7130: add ability to customize rank titles and descriptions via app-config

### Patch Changes

- 3dbf0ae: Make tooltip and reference icon optional so it doesn't show when there is no link configured for the check
- Updated dependencies [756e05a]
  - @backstage-community/plugin-tech-insights-common@0.9.0
  - @backstage-community/plugin-tech-insights-maturity-common@0.5.0
  - @backstage-community/plugin-tech-insights-react@1.5.0

## 0.6.5

### Patch Changes

- Updated dependencies [1a5b5e4]
  - @backstage-community/plugin-tech-insights-react@1.4.0

## 0.6.4

### Patch Changes

- cf9caca: Fixes a typo in the package import in the README example.

## 0.6.3

### Patch Changes

- Updated dependencies [2d9ce90]
  - @backstage-community/plugin-tech-insights-common@0.8.2
  - @backstage-community/plugin-tech-insights-maturity-common@0.4.2
  - @backstage-community/plugin-tech-insights-react@1.3.3

## 0.6.2

### Patch Changes

- Updated dependencies [0b21938]
  - @backstage-community/plugin-tech-insights-react@1.3.2

## 0.6.1

### Patch Changes

- 3ca2b56: Upgrades to Backstage v1.47.2
- Updated dependencies [3ca2b56]
  - @backstage-community/plugin-tech-insights-maturity-common@0.4.1
  - @backstage-community/plugin-tech-insights-common@0.8.1
  - @backstage-community/plugin-tech-insights-react@1.3.1

## 0.6.0

### Minor Changes

- e8743d9: Backstage version bump to v1.46.2

### Patch Changes

- Updated dependencies [e8743d9]
  - @backstage-community/plugin-tech-insights-common@0.8.0
  - @backstage-community/plugin-tech-insights-maturity-common@0.4.0
  - @backstage-community/plugin-tech-insights-react@1.3.0

## 0.5.0

### Minor Changes

- 7de2f90: Display Multiple links
  Display errorInfo facts description and value if check result is false and fact type is not boolean
  Update layout of maturity check accordion summary display
  bugfix: Remove local implementation of accordion

### Patch Changes

- 98fb7ac: Display the check name in the maturity results table instead of the id

## 0.4.1

### Patch Changes

- 34aa972: Updated dependency `@mui/icons-material` to `5.18.0`.
  Updated dependency `@mui/material` to `5.18.0`.
  Updated dependency `@mui/styles` to `5.18.0`.
  Updated dependency `@mui/lab` to `5.0.0-alpha.177`.
- Updated dependencies [ba5bf7b]
  - @backstage-community/plugin-tech-insights-common@0.7.1
  - @backstage-community/plugin-tech-insights-maturity-common@0.3.1
  - @backstage-community/plugin-tech-insights-react@1.2.1

## 0.4.0

### Minor Changes

- 47e26f5: Remove material-ui 4 usage and conflict

## 0.3.0

### Minor Changes

- a01ae4e: Backstage version bump to v1.39.0

### Patch Changes

- 01640b2: Minor update to the API report.
- Updated dependencies [d6411fe]
- Updated dependencies [a01ae4e]
  - @backstage-community/plugin-tech-insights-common@0.7.0
  - @backstage-community/plugin-tech-insights-maturity-common@0.3.0
  - @backstage-community/plugin-tech-insights-react@1.2.0

## 0.2.2

### Patch Changes

- Updated dependencies [ac739ca]
  - @backstage-community/plugin-tech-insights-common@0.6.0
  - @backstage-community/plugin-tech-insights-maturity-common@0.2.1
  - @backstage-community/plugin-tech-insights-react@1.1.1

## 0.2.1

### Patch Changes

- d2113b3: Fixed entity page integration instructions
- a8e2f2c: Updated dependency `@material-ui/lab` to `4.0.0-alpha.61`.
  Updated dependency `@mui/icons-material` to `5.16.14`.
  Updated dependency `@mui/material` to `5.16.14`.
  Updated dependency `@mui/styles` to `5.16.14`.
  Updated dependency `@mui/x-charts` to `6.19.8`.
  Updated dependency `@mui/lab` to `5.0.0-alpha.175`.
- 47f1713: - update imports to come from the tech-insights-react package
  - remove direct dependency on `tech-insights` frontend package

## 0.2.0

### Minor Changes

- e919e53: Backstage version bump to v1.35.1

### Patch Changes

- f015469: Introducing a new tech insights react plugin for reusuable frontend utilities. All migrated components and APIs have been marked as deprecated. Please update your imports to come from `@backstage-community/plugin-tech-insights-react`

  Package json files for each plugin have been updated to reflect the new plugin in the Backstage `pluginPackages` metadata.

- Updated dependencies [f015469]
- Updated dependencies [f015469]
- Updated dependencies [e919e53]
- Updated dependencies [c107e0f]
  - @backstage-community/plugin-tech-insights-maturity-common@0.2.0
  - @backstage-community/plugin-tech-insights-common@0.5.0
  - @backstage-community/plugin-tech-insights@0.5.0
