# @backstage-community/plugin-catalog-backend-module-scaffolder-relation-processor

## 2.18.0

### Minor Changes

- 4a0e17c: Backstage version bump to v1.57.1

## 2.17.2

### Patch Changes

- a3e0c82: Fixed template update notifications not being sent for entities with object or array format scaffoldedFrom
- bf47fd9: Updated dependency `@octokit/core` to `^7.0.0`.

## 2.17.1

### Patch Changes

- cb68dc9: Uses the Backstage 1.54.5 versions of the events and notifications packages instead of older pinned dependencies.

## 2.17.0

### Minor Changes

- caaaca2: Backstage version bump to v1.54.5

## 2.16.0

### Minor Changes

- 1534c83: Backstage version bump to v1.53.0

### Patch Changes

- 01d115d: Add module wiring and utility unit tests, a local dev harness, and contributor documentation so Backstage dependency bumps are caught by scoped automated tests. Also document the pullRequests.templateUpdate config option in the config schema.

## 2.15.0

### Minor Changes

- 87577ff: Backstage version bump to v1.52.0

## 2.14.2

### Patch Changes

- 170f85d: Migrate to Jest 30

## 2.14.1

### Patch Changes

- 10451e9: Bump pinned dependencies to resolve to backstage 1.49.3 instead of backstage 1.45.3

## 2.14.0

### Minor Changes

- 7d01570: Backstage version bump to v1.49.3

## 2.13.0

### Minor Changes

- 495ad08: Backstage version bump to v1.48.4

### Patch Changes

- 9e7b674: Updated dependency `@gitbeaker/rest` to `^43.0.0`.

## 2.12.0

### Minor Changes

- b901dce: Backstage version bump to v1.47.3

## 2.11.0

### Minor Changes

- 76bfe5a: Adds ability to automatically create PRs/MRs to keep scaffolded repositories in sync with their source templates. Includes file comparison, multi-VCS support (GitHub/GitLab), and automatic reviewer assignment. By default, the feature is disabled and can be enabled in config.

## 2.10.0

### Minor Changes

- 80d2a5b: Backstage version bump to v1.45.3

## 2.9.0

### Minor Changes

- 071e2dc: Backstage version bump to v1.44.1

## 2.8.0

### Minor Changes

- c729182: Backstage version bump to v1.42.5

## 2.7.0

### Minor Changes

- a271cd6: Add notifications support for scaffolder relation processor to send notifications when template versions are updated. The plugin uses Backstage's notification system to alert users when scaffolder templates have new versions available. This helps teams stay informed about template updates and ensures they can take advantage of the latest improvements and fixes. The notification feature is disabled by default and can be enabled via config.

## 2.6.1

### Patch Changes

- 50b15c7: Added documentation note clarifying that the plugin only processes existing spec.scaffoldedFrom fields.

## 2.6.0

### Minor Changes

- f0fbcb1: Backstage version bump to v1.41.1

## 2.5.0

### Minor Changes

- 8d2a2f5: Backstage version bump to v1.39.0

## 2.4.0

### Minor Changes

- 4de1e1a: Backstage version bump to v1.38.1

## 2.3.0

### Minor Changes

- 9e34e53: Backstage version bump to v1.36.1

## 2.2.0

### Minor Changes

- 6b3f852: Backstage version bump to v1.35.0

## 2.1.0

### Minor Changes

- d102b8f: Backstage version bump to v1.34.2

## 2.0.2

### Patch Changes

- b774194: Removed `export-dynamic` script and Janus IDP cli from the build process and npm release.

## 2.0.1

### Patch Changes

- d5bb854: Backstage version bump to v1.32.2

## 2.0.0

### Major Changes

- 94fb1a0: **Breaking** migrate to the new backend system and remove deprecations

## 1.2.9

### Patch Changes

- cd31d0e: Backstage version bump to v1.31.2

## 1.2.8

### Patch Changes

- ed69246: Updated dependency `@janus-idp/cli` to `1.13.1`.

## 1.2.7

### Patch Changes

- 029a6d1: Backstage version bump to v1.30.2

## 1.2.6

### Patch Changes

- a72ab93: removed references to app-config.janus.yaml in package.json

## 1.2.5

### Patch Changes

- 06226ad: Updated dependency `@janus-idp/cli` to `1.13.0`.

## 1.2.4

### Patch Changes

- a6b6fc0: fix(metadata): update backstage.pluginId and pluginPackage values to align with workspace and plugin names

## 1.2.3

### Patch Changes

- 7b55dc3: Backstage version bump to v1.29.2

## 1.2.2

### Patch Changes

- b3615da: update README.md to reference the correct package name

## 1.2.1

### Patch Changes

- 8288c9c: update package to backstage 1.27.7 and bump version to a version number sematically larger than 1.1.x to replace the janus-idp package.

## 0.2.0

### Minor Changes

- c67f7f4: Initial release of the scaffolder relation catalog processor for backstage
