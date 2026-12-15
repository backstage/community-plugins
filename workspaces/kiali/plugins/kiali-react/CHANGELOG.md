# @backstage-community/plugin-kiali-react

## 0.9.0

### Minor Changes

- 35e6fc3: Added new frontend system support (`./alpha`) for RHDH 2.1 and later, and bumped Backstage to 1.54.9. PatternFly and topology styles now load correctly in dynamic plugins (badges, health colors, traffic graph). The traffic graph uses viewport-based height so it fills the page when embedded in Red Hat Developer Hub.

  The catalog tab and the traffic graph card are now registered as new frontend system extensions, so they appear in RHDH 2.1+ and other new-frontend apps without legacy mount-point configuration. Navigation tabs and the initial redirect now derive their URLs from the registered routes, so the Kiali page keeps working when it is mounted at a custom path instead of `/kiali`.

  The backend no longer throws an unhandled rejection when a request references a provider that is not configured; it now returns a validation error response only.

### Patch Changes

- Updated dependencies [35e6fc3]
  - @backstage-community/plugin-kiali-common@0.12.0

## 0.8.0

### Minor Changes

- 6b28131: Dependency upgrade

### Patch Changes

- 4e81f8d: Updated dependency `@patternfly/react-topology` to `6.7.0`.
  Updated dependency `cytoscape` to `3.34.4`.
- f14f418: Updated dependency `@types/supertest` to `7.2.1`.
  Updated dependency `@patternfly/react-topology` to `6.6.0`.
  Updated dependency `cytoscape` to `3.34.2`.

## 0.7.4

### Patch Changes

- 6d02d79: Bumped Backstage dependencies to 1.52.0 for Red Hat Developer Hub 1.11 compatibility.
- Updated dependencies [6d02d79]
  - @backstage-community/plugin-kiali-common@0.11.2

## 0.7.3

### Patch Changes

- e9247c7: Bumped Backstage dependencies to 1.49.4 for Red Hat Developer Hub 1.10 compatibility.
- Updated dependencies [e9247c7]
  - @backstage-community/plugin-kiali-common@0.11.1

## 0.7.2

### Patch Changes

- Updated dependencies [9ae7745]
  - @backstage-community/plugin-kiali-common@0.11.0

## 0.7.1

### Patch Changes

- Updated dependencies [93d62a4]
  - @backstage-community/plugin-kiali-common@0.10.0

## 0.7.0

### Minor Changes

- 29027aa: Fix health issue. Update backstage version. Update styles for OpenShift version.React-topology update.

## 0.6.0

### Minor Changes

- 6de187e: Dependency upgrade: react-icons, supertest, monorepo

### Patch Changes

- Updated dependencies [6de187e]
  - @backstage-community/plugin-kiali-common@0.9.0

## 0.5.2

### Patch Changes

- Updated dependencies [f1697c9]
  - @backstage-community/plugin-kiali-common@0.8.0

## 0.5.1

### Patch Changes

- Updated dependencies [2312f93]
  - @backstage-community/plugin-kiali-common@0.7.0

## 0.5.0

### Minor Changes

- 5e4b727: Backstage update to 1.44.1

### Patch Changes

- Updated dependencies [5e4b727]
  - @backstage-community/plugin-kiali-common@0.6.0

## 0.4.0

### Minor Changes

- 6de7980: Fix for issue: Could not fetch health
  Fix for: The Istio Config drawer is blank
  Fix Incorrect column names in the resources tables (All are named config)
  Improve header styles
  Backstage version update (1.42.5 -> 1.43.3)

### Patch Changes

- Updated dependencies [6de7980]
  - @backstage-community/plugin-kiali-common@0.5.0

## 0.3.0

### Minor Changes

- d0926d5: Upgrade backstage 1.42.5

### Patch Changes

- 396515d: Fix for graph loading issue – it was not rendering when the page was first displayed, only after a refresh.
  Added detail pages as a drawer that opens when clicking on each workload, service, or application link.
- Updated dependencies [d0926d5]
  - @backstage-community/plugin-kiali-common@0.4.0

## 0.2.0

### Minor Changes

- 1c08f79: Upgrade backstage to 1.39.1

### Patch Changes

- Updated dependencies [1c08f79]
  - @backstage-community/plugin-kiali-common@0.3.0

## 0.1.2

### Patch Changes

- 1df9013: remove product theme from dev dependencies and dev app

## 0.1.1

### Patch Changes

- 9e58717: Make `@backstage-community/plugin-kiali-react` public
