# @backstage-community/plugin-scaffolder-backend-module-kubernetes

## 3.0.0

### Major Changes

- 98d3bac: Cluster references are read as the signed-in user, and the Resource must be a kubernetes-cluster. Kubernetes API URLs must use https. Skipping TLS certificate verification is logged.

  **BREAKING** Plain http API URLs are no longer accepted. A catalog Resource whose type is not kubernetes-cluster no longer resolves to an API URL. The Resource is read with the signed-in user's catalog credentials, so that user needs permission to read it.

  Operators can set `scaffolder.kubernetes.allowUrl`, `allowSkipTlsVerify`, `allowedHosts`, and `allowUserToken`. These default to the previous behavior. When `allowUserToken` is false, template `token`, `caData`, and `skipTLSVerify: true` are rejected. The API URL still comes from the template `url` or the cluster reference, and that host must match a `serviceAccount` cluster in `kubernetes.clusterLocatorMethods`. That cluster supplies the token and TLS settings. Unusable service-account entries are reported once at startup.

## 2.22.0

### Minor Changes

- e5b25f4: Backstage version bump to v1.57.1

### Patch Changes

- 382de0a: Updated the Kubernetes client used by the create-namespace scaffolder action.

## 2.21.2

### Patch Changes

- 7cfc67c: Move the scaffolder action modules into a shared workspace. Their published package names and behavior remain unchanged.

## 2.21.1

### Patch Changes

- 94537ec: Rename the plugin source folder so it matches the published package name.

## 2.21.0

### Minor Changes

- 3503442: Backstage version bump to v1.54.5

## 2.20.1

### Patch Changes

- 9a486a6: Add module wiring tests, scaffolder-node input schema coverage, Kubernetes API error-path tests, a local `dev/` harness, and contributor documentation so Backstage dependency bumps are caught by scoped automated tests.

## 2.20.0

### Minor Changes

- df706be: Backstage version bump to v1.53.0

## 2.19.0

### Minor Changes

- 6e3f2d5: Backstage version bump to v1.52.0

## 2.18.0

### Minor Changes

- 1f964ea: Backstage version bump to v1.51.0

## 2.17.1

### Patch Changes

- 170f85d: Migrate to Jest 30

## 2.17.0

### Minor Changes

- d1e083d: Backstage version bump to v1.49.3

## 2.16.0

### Minor Changes

- 5a697e5: Backstage version bump to v1.48.4

## 2.15.0

### Minor Changes

- 08529af: Backstage version bump to v1.47.3

## 2.14.0

### Minor Changes

- 65b2acf: Backstage version bump to v1.46.2

### Patch Changes

- 536b783: Updated dependency `@kubernetes/client-node` to `1.4.0`.

## 2.13.0

### Minor Changes

- 023193c: Backstage version bump to v1.45.3

## 2.12.0

### Minor Changes

- 126f782: Backstage version bump to v1.44.1

## 2.11.0

### Minor Changes

- c9a5d76: Backstage version bump to v1.43.3

## 2.10.1

### Patch Changes

- 416ee3c: Update @kubernetes/client-node to 1.1.2

## 2.10.0

### Minor Changes

- da12da9: Backstage version bump to v1.42.5

## 2.9.0

### Minor Changes

- f9a8eec: Backstage version bump to v1.41.1

## 2.8.1

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json

## 2.8.0

### Minor Changes

- 698f577: Backstage version bump to v1.39.0

## 2.7.0

### Minor Changes

- eca0a59: Backstage version bump to v1.38.1

### Patch Changes

- 475b232: remove lifecycle keywords from package.json

## 2.6.1

### Patch Changes

- 973a5ef: remove prettier from devDevpendencies

## 2.6.0

### Minor Changes

- 6f4321d: Backstage version bump to v1.36.1

## 2.5.0

### Minor Changes

- 7bed8e0: Update @kubernetes/client-node.

## 2.4.0

### Minor Changes

- ab88651: Backstage version bump to v1.35.1

## 2.3.0

### Minor Changes

- c7d242b: Backstage version bump to v1.34.2

### Patch Changes

- 0f5c451: Updated dependency `prettier` to `3.4.2`.
- 40e2594: Updated dependency `msw` to `1.3.5`.

## 2.2.2

### Patch Changes

- 599be1e: The [scaffolder-backend-module-kubernetes](https://github.com/janus-idp/backstage-plugins/tree/main/plugins/kubernetes-actions) plugin from the [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins) repository was migrated to the [community plugins](https://github.com/backstage/community-plugins), based on commit `9671df5d`.

  The migration was performed by following the manual migration steps outlined in the [Community Plugins CONTRIBUTING guide](https://github.com/backstage/community-plugins/blob/main/CONTRIBUTING.md#migrating-a-plugin).

## 2.2.1

### Patch Changes

- 0e6bfd3: feat: update Backstage to the latest version

  Update to Backstage 1.32.5

## 2.2.0

### Minor Changes

- 8244f28: chore(deps): update to backstage 1.32

## 2.1.2

### Patch Changes

- 7342e9b: chore: remove @janus-idp/cli dep and relink local packages

  This update removes `@janus-idp/cli` from all plugins, as it’s no longer necessary. Additionally, packages are now correctly linked with a specified version.

## 2.1.1

### Patch Changes

- ffe2546: Fix CVE-2024-21534 by upgrading @kubernetes/client-node package to 0.22.1

## 2.1.0

### Minor Changes

- d9551ae: feat(deps): update to backstage 1.31

### Patch Changes

- d9551ae: Change local package references to a `*`
- d9551ae: pin the @janus-idp/cli package
- d9551ae: upgrade to yarn v3
- d9551ae: Change the export-dynamic script to no longer use any flags and remove the tracking of the dist-dynamic folder

* **@janus-idp/cli:** upgraded to 1.15.2

### Dependencies

- **@janus-idp/cli:** upgraded to 1.15.1

### Dependencies

- **@janus-idp/cli:** upgraded to 1.15.0

### Dependencies

- **@janus-idp/cli:** upgraded to 1.14.0

### Dependencies

- **@janus-idp/cli:** upgraded to 1.13.2

### Dependencies

- **@janus-idp/cli:** upgraded to 1.13.1

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.7.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.6.0...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.7.0) (2024-07-26)

### Features

- **deps:** update to backstage 1.29 ([#1900](https://github.com/janus-idp/backstage-plugins/issues/1900)) ([f53677f](https://github.com/janus-idp/backstage-plugins/commit/f53677fb02d6df43a9de98c43a9f101a6db76802))

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.6.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.5.2...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.6.0) (2024-07-24)

### Features

- **deps:** update to backstage 1.28 ([#1891](https://github.com/janus-idp/backstage-plugins/issues/1891)) ([1ba1108](https://github.com/janus-idp/backstage-plugins/commit/1ba11088e0de60e90d138944267b83600dc446e5))

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.5.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.5.1...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.5.2) (2024-06-25)

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.5.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.5.0...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.5.1) (2024-06-19)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.1

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.5.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.14...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.5.0) (2024-06-13)

### Features

- **deps:** update to backstage 1.27 ([#1683](https://github.com/janus-idp/backstage-plugins/issues/1683)) ([a14869c](https://github.com/janus-idp/backstage-plugins/commit/a14869c3f4177049cb8d6552b36c3ffd17e7997d))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.0

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.14](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.13...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.14) (2024-06-13)

### Bug Fixes

- missing postversion script is several plugins and missing turbo dependency ([#1811](https://github.com/janus-idp/backstage-plugins/issues/1811)) ([4dfe4f5](https://github.com/janus-idp/backstage-plugins/commit/4dfe4f533e21e79c928c66bfd68684243912be2c))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.1

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.13](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.12...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.13) (2024-06-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.0

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.12](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.11...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.12) (2024-06-04)

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.11](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.10...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.11) (2024-06-03)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.9.0

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.9...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.10) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.10

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.8...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.9) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.9

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.7...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.8) (2024-05-17)

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.6...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.7) (2024-05-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.7

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.5...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.6) (2024-05-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.6

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.4...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.5) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.5

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.3...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.4) (2024-05-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.4

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.2...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.3) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.3

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.1...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.2) (2024-04-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.2

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.0...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.1) (2024-04-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.1

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.4.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.11...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.4.0) (2024-04-15)

### Features

- checkPluginVersion.sh bump plugins for 1.2.0 release ([#1511](https://github.com/janus-idp/backstage-plugins/issues/1511)) ([73c6588](https://github.com/janus-idp/backstage-plugins/commit/73c6588adb7e8c20907b06f2a8ef248cfd4332e4))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.0

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.11](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.10...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.11) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.10

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.9...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.10) (2024-04-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.9

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.8...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.9) (2024-04-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.8

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.7...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.8) (2024-04-02)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.7

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.6...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.7) (2024-03-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.6

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.5...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.6) (2024-03-11)

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.4...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.5) (2024-03-04)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.5

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.3...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.4) (2024-02-27)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.4

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.2...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.3) (2024-02-26)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.3

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.1...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.2) (2024-02-21)

### Bug Fixes

- **kubernetes-actions:** support adding labels while creating namespace ([#1223](https://github.com/janus-idp/backstage-plugins/issues/1223)) ([2b266bc](https://github.com/janus-idp/backstage-plugins/commit/2b266bc123e3446c18bdaa0dda34fe7e53b16404))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.2

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.0...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.1) (2024-02-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.1

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.3.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.7...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.3.0) (2024-01-30)

### Features

- add new backend system support for existing backend plugins that have not been migrated over yet ([#1132](https://github.com/janus-idp/backstage-plugins/issues/1132)) ([06e16fd](https://github.com/janus-idp/backstage-plugins/commit/06e16fdcf64257dd08297cb727445d9a8a23c522))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.7.0

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.2.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.6...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.7) (2024-01-25)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.6.0

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.2.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.5...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.6) (2024-01-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.5.0

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.2.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.4...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.5) (2023-12-07)

### Bug Fixes

- attempt to force a bump of backend plugins ([#1007](https://github.com/janus-idp/backstage-plugins/issues/1007)) ([7a37225](https://github.com/janus-idp/backstage-plugins/commit/7a372254fb7e8107aa794f7900a6511eee096677))

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.2.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.3...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.4) (2023-12-07)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.7

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.2.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.2...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.3) (2023-11-30)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.6

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.2.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.1...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.2) (2023-11-22)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.4.5

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.2.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.0...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.1) (2023-11-21)

### Bug Fixes

- sync versions in dynamic assets and publish derived packages as additional packages ([#963](https://github.com/janus-idp/backstage-plugins/issues/963)) ([7d0a386](https://github.com/janus-idp/backstage-plugins/commit/7d0a38609b4a18b54c75378a150e8b5c3ba8ff43))

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.2.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.1.2...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.2.0) (2023-11-21)

### Features

- make all backend plugins dynamic ([#954](https://github.com/janus-idp/backstage-plugins/issues/954)) ([1b4338a](https://github.com/janus-idp/backstage-plugins/commit/1b4338a45c3b92f5607391b2bfc17c4d29050ce3))

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.1.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.1.1...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.1.2) (2023-10-19)

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.1.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.1.0...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.1.1) (2023-08-30)

### Bug Fixes

- **kubernetes-actions:** fix code smells ([#686](https://github.com/janus-idp/backstage-plugins/issues/686)) ([ea58682](https://github.com/janus-idp/backstage-plugins/commit/ea5868235af3d1e7163ecc5f7c81b91cb08fcd43))

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.1.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.4...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.1.0) (2023-08-14)

### Features

- **ts:** transpile each plugin separately ([#634](https://github.com/janus-idp/backstage-plugins/issues/634)) ([b94c4dc](https://github.com/janus-idp/backstage-plugins/commit/b94c4dc50ada328e5ce1bed5fb7c76f64607e1ee))

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.0.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.3...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.4) (2023-07-25)

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.0.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.2...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.3) (2023-06-14)

### Documentation

- update plugin README formatting ([#396](https://github.com/janus-idp/backstage-plugins/issues/396)) ([9b39056](https://github.com/janus-idp/backstage-plugins/commit/9b39056f6c66e9a6a0a5d0c4059420dff66db263)), closes [#295](https://github.com/janus-idp/backstage-plugins/issues/295) [#369](https://github.com/janus-idp/backstage-plugins/issues/369) [#295](https://github.com/janus-idp/backstage-plugins/issues/295) [#369](https://github.com/janus-idp/backstage-plugins/issues/369)

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.0.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.1...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.2) (2023-06-08)

### Bug Fixes

- **monorepo:** update test script ([#436](https://github.com/janus-idp/backstage-plugins/issues/436)) ([0f1f3ff](https://github.com/janus-idp/backstage-plugins/commit/0f1f3ff25176225076a112f90412d5dcd6f28a75))

### Other changes

- reorder imports via prettier ([#419](https://github.com/janus-idp/backstage-plugins/issues/419)) ([17f1e6a](https://github.com/janus-idp/backstage-plugins/commit/17f1e6a689bd793a619ec5e42e5cdda0998f78a5))

## @janus-idp/backstage-scaffolder-backend-module-kubernetes [1.0.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.0...@janus-idp/backstage-scaffolder-backend-module-kubernetes@1.0.1) (2023-05-31)

## @janus-idp/backstage-scaffolder-backend-module-kubernetes 1.0.0 (2023-05-31)

### Features

- **k8s-actions:** add create namespace action ([#292](https://github.com/janus-idp/backstage-plugins/issues/292)) ([00ef86f](https://github.com/janus-idp/backstage-plugins/commit/00ef86f0dcc9dec3bc7e2939827459c57b576859))
