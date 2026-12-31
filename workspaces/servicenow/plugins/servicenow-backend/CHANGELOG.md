# @backstage-community/plugin-servicenow-backend

## 1.18.1

### Patch Changes

- 79f8bda: Moved development and test-only Backstage packages from `dependencies` to `devDependencies`.
  - @backstage-community/plugin-servicenow-common@1.18.1

## 1.18.0

### Minor Changes

- 9682d05: Backstage version bump to v1.58.0

### Patch Changes

- Updated dependencies [9682d05]
  - @backstage-community/plugin-servicenow-common@1.18.0

## 1.17.0

### Minor Changes

- 48c86fc: Backstage version bump to v1.57.1

### Patch Changes

- Updated dependencies [48c86fc]
  - @backstage-community/plugin-servicenow-common@1.17.0

## 1.15.0

### Minor Changes

- c21ab18: Backstage version bump to v1.56.3

### Patch Changes

- Updated dependencies [c21ab18]
  - @backstage-community/plugin-servicenow-common@1.14.0

## 1.14.1

### Patch Changes

- 3b2eddd: Backstage version bump to v1.54.7
- Updated dependencies [3b2eddd]
  - @backstage-community/plugin-servicenow-common@1.13.1

## 1.14.0

### Minor Changes

- ede61dd: Backstage version bump to v1.54.5

### Patch Changes

- 7640966: Improve automated coverage for plugin init, Table API client query contracts, and frontend backend client wiring so Backstage version bumps fail in CI when those surfaces break. The backend client now includes the entity annotation field in ServiceNow incident queries.
- Updated dependencies [7640966]
- Updated dependencies [ede61dd]
  - @backstage-community/plugin-servicenow-common@1.13.0

## 1.13.1

### Patch Changes

- 27ea591: Updated dependency `axios` to `^1.18.0`.

## 1.13.0

### Minor Changes

- 2603949: Backstage version bump to v1.51.0
- 2e296d0: Backstage version bump to v1.52.0

### Patch Changes

- Updated dependencies [2603949]
- Updated dependencies [2e296d0]
  - @backstage-community/plugin-servicenow-common@1.12.0

## 1.12.0

### Minor Changes

- 5399656: Backstage version bump to v1.50.4

### Patch Changes

- Updated dependencies [5399656]
  - @backstage-community/plugin-servicenow-common@1.11.0

## 1.11.1

### Patch Changes

- 85f6e69: Bump axios to 1.16.0 to include different security fixes.

## 1.11.0

### Minor Changes

- 8754ccb: Backstage version bump to v1.50.2

### Patch Changes

- Updated dependencies [8754ccb]
  - @backstage-community/plugin-servicenow-common@1.10.0

## 1.10.0

### Minor Changes

- a229130: Backstage version bump to v1.49.2

### Patch Changes

- 8a6b81c: Updated dependency `@types/supertest` to `^7.0.0`.
- Updated dependencies [a229130]
  - @backstage-community/plugin-servicenow-common@1.9.0

## 1.9.0

### Minor Changes

- d578507: Backstage version bump to v1.48.4

### Patch Changes

- Updated dependencies [d578507]
  - @backstage-community/plugin-servicenow-common@1.8.0

## 1.8.0

### Minor Changes

- 5a2919f: Backstage version bump to v1.47.3

### Patch Changes

- b133c9d: Updated dependency `@types/supertest` to `^6.0.0`.
- Updated dependencies [5a2919f]
  - @backstage-community/plugin-servicenow-common@1.7.0

## 1.7.0

### Minor Changes

- 5f5fdf1: Backstage version bump to v1.46.2

### Patch Changes

- Updated dependencies [5f5fdf1]
  - @backstage-community/plugin-servicenow-common@1.6.0

## 1.6.1

### Patch Changes

- 4df0e5f: Fix broken servicenow incident link.

## 1.6.0

### Minor Changes

- 8472540: Support custom ServiceNow incident table fields in entity annotations

## 1.5.1

### Patch Changes

- 6d3ed24: Updated dependency `supertest` to `^7.0.0`.

## 1.5.0

### Minor Changes

- 8907942: Backstage version bump to v1.45.1

### Patch Changes

- Updated dependencies [8907942]
  - @backstage-community/plugin-servicenow-common@1.5.0

## 1.4.0

### Minor Changes

- 5525f41: Backstage version bump to v1.43.2

### Patch Changes

- Updated dependencies [5525f41]
  - @backstage-community/plugin-servicenow-common@1.4.0

## 1.3.0

### Minor Changes

- 39c3ef0: Backstage version bump to v1.42.5

### Patch Changes

- Updated dependencies [39c3ef0]
  - @backstage-community/plugin-servicenow-common@1.3.0

## 1.2.0

### Minor Changes

- 6be0265: Export the catalog entity tab content as `EntityServicenowContent` instead of `ServicenowPage` to align it with the Backstage naming conventions.

  The `ServicenowPage` is still exported for now, but marked as **deprecated**. It might be removed or replaced in a future release.

### Patch Changes

- 6be0265: Create and export new catalog entity filter function isServicenowAvailable
- Updated dependencies [6be0265]
- Updated dependencies [6be0265]
  - @backstage-community/plugin-servicenow-common@1.2.0

## 1.1.0

### Minor Changes

- cbfb5c5: Backstage version bump to v1.41.1

### Patch Changes

- Updated dependencies [cbfb5c5]
  - @backstage-community/plugin-servicenow-common@1.1.0

## 1.0.0

### Major Changes

- 3d708ba: First version of ServiceNow plugin

### Patch Changes

- Updated dependencies [3d708ba]
  - @backstage-community/plugin-servicenow-common@1.0.0
