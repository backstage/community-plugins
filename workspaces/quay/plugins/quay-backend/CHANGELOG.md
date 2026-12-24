# @backstage-community/plugin-quay-backend

## 1.21.1

### Patch Changes

- c1974ab: Moved development and test-only Backstage packages from `dependencies` to `devDependencies`.

## 1.21.0

### Minor Changes

- de66383: Backstage version bump to v1.58.0

### Patch Changes

- Updated dependencies [de66383]
  - @backstage-community/plugin-quay-common@1.26.0

## 1.20.0

### Minor Changes

- fa14d51: Backstage version bump to v1.57.4

### Patch Changes

- Updated dependencies [534f42d]
- Updated dependencies [fa14d51]
  - @backstage-community/plugin-quay-common@1.25.0

## 1.19.0

### Minor Changes

- c5dc2b0: Backstage version bump to v1.56.2

### Patch Changes

- Updated dependencies [c5dc2b0]
  - @backstage-community/plugin-quay-common@1.24.0

## 1.18.1

### Patch Changes

- de33bfd: Backstage version bump to v1.54.7
- Updated dependencies [de33bfd]
  - @backstage-community/plugin-quay-common@1.23.1

## 1.18.0

### Minor Changes

- 2f52648: Backstage version bump to v1.54.6

### Patch Changes

- Updated dependencies [2f52648]
  - @backstage-community/plugin-quay-common@1.23.0

## 1.17.1

### Patch Changes

- 9e957a4: Added contributor guides and a local scaffolder `dev/` harness. Strengthened automated tests for backend plugin mount, router validation, shared permission contracts, and `quay:create-repository` registration.
- Updated dependencies [9e957a4]
  - @backstage-community/plugin-quay-common@1.22.1

## 1.17.0

### Minor Changes

- 03eff44: Backstage version bump to v1.52.0

### Patch Changes

- Updated dependencies [03eff44]
  - @backstage-community/plugin-quay-common@1.22.0

## 1.16.0

### Minor Changes

- d4e8668: Backstage version bump to v1.51.0

### Patch Changes

- Updated dependencies [d4e8668]
  - @backstage-community/plugin-quay-common@1.21.0

## 1.15.0

### Minor Changes

- 07b8314: Backstage version bump to v1.50.4

### Patch Changes

- Updated dependencies [07b8314]
  - @backstage-community/plugin-quay-common@1.20.0

## 1.14.0

### Minor Changes

- cfd52e1: Backstage version bump to v1.49.2

### Patch Changes

- Updated dependencies [cfd52e1]
  - @backstage-community/plugin-quay-common@1.19.0

## 1.13.1

### Patch Changes

- 8a6b81c: Updated dependency `@types/supertest` to `^7.0.0`.
- 46068bd: Backstage version bump to v1.48.5
- Updated dependencies [46068bd]
  - @backstage-community/plugin-quay-common@1.18.1

## 1.13.0

### Minor Changes

- c9adc64: Backstage version bump to v1.48.4

### Patch Changes

- Updated dependencies [c9adc64]
  - @backstage-community/plugin-quay-common@1.18.0

## 1.12.1

### Patch Changes

- b133c9d: Updated dependency `@types/supertest` to `^6.0.0`.
- f4d1bd1: Removed unused dependencies
- Updated dependencies [f4d1bd1]
  - @backstage-community/plugin-quay-common@1.17.1

## 1.12.0

### Minor Changes

- c4a2eb9: Backstage version bump to v1.47.2

### Patch Changes

- Updated dependencies [c4a2eb9]
  - @backstage-community/plugin-quay-common@1.17.0

## 1.11.0

### Minor Changes

- c89d117: Backstage version bump to v1.46.2

### Patch Changes

- Updated dependencies [c89d117]
  - @backstage-community/plugin-quay-common@1.16.0

## 1.10.1

### Patch Changes

- 6d3ed24: Updated dependency `supertest` to `^7.0.0`.

## 1.10.0

### Minor Changes

- 482a213: Backstage version bump to v1.45.3

### Patch Changes

- Updated dependencies [482a213]
  - @backstage-community/plugin-quay-common@1.15.0

## 1.9.0

### Minor Changes

- 40d312e: **BREAKING**: Added support for multiple Quay instances. Backend plugin routes now require an `:instance-name` parameter to support multiple Quay instances:

  - `/repository/:org/:repo/tag` → `/:instanceName/repository/:org/:repo/tag`
  - `/repository/:org/:repo/manifest/{digest}` → `/:instanceName/repository/:org/:repo/manifest/{digest}`
  - `/repository/:org/:repo/manifest/{digest}/labels` → `/:instanceName/repository/:org/:repo/manifest/{digest}/labels`
  - `/repository/:org/:repo/manifest/{digest}/security` → `/instanceName/repository/:org/:repo/manifest/{digest}/security`

### Patch Changes

- Updated dependencies [40d312e]
  - @backstage-community/plugin-quay-common@1.14.0

## 1.8.0

### Minor Changes

- 54a1b43: Backstage version bump to v1.44.0

### Patch Changes

- Updated dependencies [54a1b43]
  - @backstage-community/plugin-quay-common@1.13.0

## 1.7.0

### Minor Changes

- 5c7023b: Backstage version bump to v1.43.2

### Patch Changes

- Updated dependencies [5c7023b]
  - @backstage-community/plugin-quay-common@1.12.0

## 1.6.0

### Minor Changes

- f1dab24: Backstage version bump to v1.42.3

### Patch Changes

- Updated dependencies [f1dab24]
  - @backstage-community/plugin-quay-common@1.11.0

## 1.5.0

### Minor Changes

- 78bb7a9: Backstage version bump to v1.41.1

### Patch Changes

- Updated dependencies [78bb7a9]
  - @backstage-community/plugin-quay-common@1.10.0

## 1.4.0

### Minor Changes

- 0341770: Add more context for debugging access issues with Quay

## 1.3.1

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json
- Updated dependencies [6a59fcf]
  - @backstage-community/plugin-quay-common@1.9.1

## 1.3.0

### Minor Changes

- 279c9ba: Backstage version bump to v1.39.1

### Patch Changes

- Updated dependencies [279c9ba]
  - @backstage-community/plugin-quay-common@1.9.0

## 1.2.1

### Patch Changes

- 1d7aaba: Update supported version metadata to 1.38.1
- Updated dependencies [1d7aaba]
  - @backstage-community/plugin-quay-common@1.8.1

## 1.2.0

### Minor Changes

- e172aba: Bump backstage version to v1.38.1

### Patch Changes

- Updated dependencies [e172aba]
  - @backstage-community/plugin-quay-common@1.8.0

## 1.1.3

### Patch Changes

- 16c57cc: chore: Remove usage of @spotify/prettier-config
- Updated dependencies [16c57cc]
  - @backstage-community/plugin-quay-common@1.7.2

## 1.1.2

### Patch Changes

- 088781b: Publish config.d.ts

## 1.1.1

### Patch Changes

- f84ad73: chore: remove homepage field from package.json
- Updated dependencies [f84ad73]
  - @backstage-community/plugin-quay-common@1.7.1

## 1.1.0

### Minor Changes

- 110b103: Add scalprum configuration for generating OCI artifacts
- 1f3ea2f: Backstage version bump to v1.36.1

### Patch Changes

- acf8999: Added missing `@backstage/plugin-permission-node` dependency
- Updated dependencies [973a5ef]
- Updated dependencies [1f3ea2f]
  - @backstage-community/plugin-quay-common@1.7.0

## 1.0.0

### Major Changes

- 6f747d0: release quay-backend plugin

### Patch Changes

- Updated dependencies [e541edd]
- Updated dependencies [e541edd]
  - @backstage-community/plugin-quay-common@1.6.0
