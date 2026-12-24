# @backstage-community/plugin-argocd

## 3.3.1

### Patch Changes

- 8927cc8: Updated dependency `@playwright/test` to `1.66.1`.

## 3.3.0

### Minor Changes

- 794665e: Backstage version bump to v1.57.4

### Patch Changes

- b1288d8: Pin `@backstage/plugin-kubernetes` in devDependencies so the local NFS harness type-checks against the workspace Backstage version.
- 368907e: Updated dependency `@playwright/test` to `1.66.0`.
- Updated dependencies [794665e]
  - @backstage-community/plugin-argocd-common@1.20.0

## 3.2.1

### Patch Changes

- b1b7547: Updated dependency `@kubernetes/client-node` to `^2.0.0`.
- ba1ce21: Updated dependency `@playwright/test` to `1.65.1`.
- Updated dependencies [b1b7547]
  - @backstage-community/plugin-argocd-common@1.19.1

## 3.2.0

### Minor Changes

- 1e8a01a: Backstage version bump to v1.56.5

### Patch Changes

- 79da234: Updated dependency `@playwright/test` to `1.64.0`.
- 81a8c9b: Updated dependency `@playwright/test` to `1.64.1`.
- c2c7836: Updated dependency `@playwright/test` to `1.65.0`.
- Updated dependencies [1e8a01a]
  - @backstage-community/plugin-argocd-common@1.19.0

## 3.1.3

### Patch Changes

- 4867b66: Assign the Argo CD entity contents to the deployment group.
- 9eec65d: Updated included translations for Germany/Deutsch, Spain/Español, France/Français, Italy/Italiano and Japan/日本語.

## 3.1.2

### Patch Changes

- 59772de: Marked `username` and `password` as optional in config schema and fixed visibility metadata for authentication fields.

## 3.1.1

### Patch Changes

- a25d147: Added Playwright end-to-end coverage for the missing permissions scenario in the NFS dev app.
- a1dbdf9: The Argo CD entity tabs are only shown when the user is authorized for `argocd.view.read`. If you are using a custom permission policy make sure to update it accordingly.
- a1f8834: Updated dependency `@playwright/test` to `1.62.1`.
  Updated dependency `@testing-library/react` to `16.3.3`.
- 9e3b7c8: Updated dependency `@playwright/test` to `1.63.0`.
- b7e9fab: Backstage version bump to v1.54.7
- Updated dependencies [b7e9fab]
  - @backstage-community/plugin-argocd-common@1.18.1

## 3.1.0

### Minor Changes

- 548d597: Backstage version bump to v1.54.5

### Patch Changes

- Updated dependencies [548d597]
  - @backstage-community/plugin-argocd-common@1.18.0

## 3.0.0

### Major Changes

- 43fd19c: Migrate the Argo CD frontend plugin to the new frontend system (NFS). Legacy (OFS) exports are available from the `/legacy` subpath.

  **BREAKING:** The default export is now the NFS plugin created with `createFrontendPlugin`. Named exports (`argocdPlugin`, `ArgocdDeploymentLifecycle`, `ArgocdDeploymentSummary`, `isArgocdConfigured`, `argocdTranslations`, `argocdTranslationRef`) have been moved to the `/legacy` subpath.

  To migrate existing OFS usage, update imports from `@backstage-community/plugin-argocd` to `@backstage-community/plugin-argocd/legacy`:

  ```ts
  import {
    argocdPlugin,
    ArgocdDeploymentLifecycle,
    ArgocdDeploymentSummary,
    isArgocdConfigured,
    argocdTranslations,
  } from '@backstage-community/plugin-argocd/legacy';
  ```

  For the new frontend system, import the default export and add it to your app features together with the translations module. The Deployment Lifecycle and Deployment Summary entity tabs are registered automatically for entities with Argo CD annotations:

  ```ts
  import argocdPlugin, {
    argocdTranslationsModule,
  } from '@backstage-community/plugin-argocd';

  export const app = createApp({
    features: [argocdPlugin, argocdTranslationsModule],
  });
  ```

## 2.11.0

### Minor Changes

- 730c396: Backstage version bump to v1.52.0

### Patch Changes

- d640871: Add CI wiring and permission-contract tests for the Argo CD backend and common packages, plus contributor guides and a minimal backend dev/ harness config so Backstage dependency bumps can be trusted without a full workspace smoke.
- 4cd7a76: Added aria-label to icon-only external link buttons to resolve link-name accessibility violations
- Updated dependencies [d640871]
- Updated dependencies [730c396]
  - @backstage-community/plugin-argocd-common@1.17.0

## 2.10.0

### Minor Changes

- 328f198: Migrated from Material UI v4 (`@material-ui/*`) to MUI v5 (`@mui/material`, `@mui/icons-material`). Replaced `makeStyles`/`createStyles` with MUI v5 `styled()` and `sx` prop patterns. Removed `@material-ui/core`, `@material-ui/icons`, `@material-ui/lab`, and `@material-ui/styles` dependencies.

### Patch Changes

- 12fae1d: Updated dependency `react-use` to `17.6.1`.
- 6622075: Updated dependency `@playwright/test` to `1.61.1`.

## 2.9.0

### Minor Changes

- ed7cb18: Backstage version bump to v1.50.4

### Patch Changes

- da8d33d: Fix HTTP 500 errors and incorrect rendering for multi-source ArgoCD applications that include Helm chart sources.

  When an ArgoCD Application has multiple sources and one is a Helm chart (i.e. `spec.sources[i].chart` is set), the backend was calling the ArgoCD revision metadata endpoint with the chart version string (e.g. `6.33.0`) as the revision ID. The ArgoCD API endpoint `/revisions/{revision}/metadata` only accepts git commit SHAs and returns HTTP 500 for chart version strings, producing a continuous stream of backend errors on every entity page load.

  - `getRevisionDetailsList` now skips the revision metadata API call when the source at the given index is a Helm chart source.
  - `getUniqueRevisions` now excludes Helm chart version strings from multi-source apps so they are not passed to the revision metadata endpoint.
  - `isAppHelmChartType` now correctly returns `true` for multi-source apps that include at least one Helm chart source, fixing the revision link rendering in the Deployment Summary table.
  - Fixed the Revision column in the Deployment Summary table for multi-source apps: the previous `pop()` call mutated the cached history array causing the column to cycle between the commit SHA, the Helm version, and blank on successive React renders. The column now shows a stable combined string (e.g. `6.49.0 / abc1234`) — Helm chart versions in full and git SHAs truncated to 7 characters — linked to the first git source commit URL.

- 170f85d: Fix Jest 30 test compatibility by normalizing color style assertions in rollout status tests.
- Updated dependencies [ed7cb18]
  - @backstage-community/plugin-argocd-common@1.16.0

## 2.8.0

### Minor Changes

- 265995b: Backstage version bump to v1.49.2

### Patch Changes

- Updated dependencies [265995b]
  - @backstage-community/plugin-argocd-common@1.15.0

## 2.7.1

### Patch Changes

- 0467b33: Updated dependency `@testing-library/react` to `^16.0.0`.
  Updated dependency `@testing-library/dom` to `10.4.1`.
  Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- dc8e24e: Backstage version bump to v1.48.5
- Updated dependencies [dc8e24e]
  - @backstage-community/plugin-argocd-common@1.14.1

## 2.7.0

### Minor Changes

- 2cde93e: Add additional functionality to the ArgoCDService and move it to a new argocd-node plugin. These new functions will be used in the ArgoCD Scaffolder plugin.
- c59fa05: Backstage version bump to v1.48.4

### Patch Changes

- 9e0c387: pass namespace to getRevisionDetailsList in DeploymentLifecycle
- Updated dependencies [2cde93e]
- Updated dependencies [c59fa05]
  - @backstage-community/plugin-argocd-common@1.14.0

## 2.6.0

### Minor Changes

- 93c07b8: Add `showInstance` and `showServer` props to deployment components

  Adds optional props to `ArgocdDeploymentSummary` and `ArgocdDeploymentLifecycle` components to control visibility of Instance and Server columns/fields:

  - `showInstance?: boolean` - Show Instance column/field (default: true)
  - `showServer?: boolean` - Show Server column/field (default: true)

  **Example usage:**

  ```tsx
  <ArgocdDeploymentSummary showInstance={false} showServer={false} />
  <ArgocdDeploymentLifecycle showInstance={false} showServer={false} />
  ```

  This is useful when you have a single ArgoCD instance and want to declutter the UI by hiding redundant information.

### Patch Changes

- 1d15595: Translation added for German and Spanish

## 2.5.0

### Minor Changes

- 2ef9a5d: Backstage version bump to v1.47.2

### Patch Changes

- Updated dependencies [2ef9a5d]
  - @backstage-community/plugin-argocd-common@1.13.0

## 2.4.6

### Patch Changes

- 074cfaa: Changes the (mostly internal used) pluginId from `argocd` to `backstage-community-argocd` to resolve a conflict with the Argo CD plugin from Roadie. This will allow users to install both plugins in parallel. Since the Backstage Community Argo CD plugin works fine with the Roadie Argo CD Backend plugin the frontend automatically falls back to the `argocd` backend if there is no `backstage-community-argocd` backend available.
- 40d5b94: Use (mouse) cursor pointer (hand) to show that the deployment lifecycle card is clickable.

## 2.4.5

### Patch Changes

- c78148c: Add missing translations on argocd summary page
- Updated dependencies [4818f35]
  - @backstage-community/plugin-argocd-common@1.12.2

## 2.4.4

### Patch Changes

- c074f91: Added and updated fr, it and ja translation files.

## 2.4.3

### Patch Changes

- ca6aa13: Fixed a bug in DeploymentLifecycle where invalid active item could be displayed when multiple applications shared the same name.

## 2.4.2

### Patch Changes

- 9ed8237: Removed deprecations, switched to using `permissionsRegistry` instead of `permissionIntegrationRouter`. Fixed ERR_HTTP_HEADERS_SENT error when permissions are missing.

## 2.4.1

### Patch Changes

- 536b783: Updated dependency `@kubernetes/client-node` to `1.4.0`.
- Updated dependencies [536b783]
  - @backstage-community/plugin-argocd-common@1.12.1

## 2.4.0

### Minor Changes

- 6d47b9f: Renamed @backstage-community/plugin-redhat-argocd to @backstage-community/plugin-argocd

### Patch Changes

- Updated dependencies [6d47b9f]
  - @backstage-community/plugin-argocd-common@1.12.0

# @backstage-community/plugin-redhat-argocd

## 2.3.0

### Minor Changes

- a23ba3c: Adds ArgoCD application discovery from multiple clusters (ArgoCD instances) per Catalog entity. You can now specify multiple ArgoCD instances to fetch ArgoCD applications from in your entity via `argocd/instance-name` annotation, separated by commas. These instance names must match instance names configured in your `app-config.yaml`. Use `argocd/app-selector` annotation to filter ArgoCD applications for your entity across ArgoCD instances and namespaces. Use `argocd/app-name` annotation to filter out single ArgoCD application per ArgoCD instance. Without the `argocd/instance-name` annotation, the plugin now searches all available ArgoCD instances instead of defaulting to the first one. The order of displayed applications is determined by the order of instance names under `argocd/instance-name` annotation. If this annotation is missing, order is determined by the order of instances in the configuration.

### Patch Changes

- Updated dependencies [a23ba3c]
  - @backstage-community/plugin-redhat-argocd-common@1.11.0

## 2.2.0

### Minor Changes

- c5dc1a5: Backstage version bump to v1.45.1

### Patch Changes

- Updated dependencies [c5dc1a5]
  - @backstage-community/plugin-redhat-argocd-common@1.10.0

## 2.1.0

### Minor Changes

- d49c2a6: Backstage version bump to v1.44.2

### Patch Changes

- c00e4d6: Re-enable the Rollouts feature by adding the Rollouts component back to the Lifecycle Drawer.
- Updated dependencies [d49c2a6]
  - @backstage-community/plugin-redhat-argocd-common@1.9.0

## 2.0.0

### Major Changes

- 05bc849: # What is the breaking change?

  Removes registration of the K8s API factory to prevent issues with the Kubernetes plugin. Users will now need to set up the K8s plugin as a prerequisite using the installation and configuration guides.

  # Why was this needed?

  This removes the external `@janus-idp/shared-react` dependency. This standardizes the plugin to Backstage's standards.

  # How should consumers update their code?

  As a prerequisite, please install and configure the frontend and backend Kubernetes plugins by following the [installation](https://backstage.io/docs/features/kubernetes/installation/) and [configuration](https://backstage.io/docs/features/kubernetes/configuration/) guides.

### Patch Changes

- 9f1486f: Updated dependency `@testing-library/jest-dom` to `6.9.1`.

## 1.25.1

### Patch Changes

- 1d422c1: export alpha module in scalprum config

## 1.25.0

### Minor Changes

- bb1fa55: Add i18n support
- 9de3869: Revert back to using custom K8s API ref to prevent duplicate factory issue

## 1.24.0

### Minor Changes

- d13d63f: Fix issue where Revision data did not render for multi-source apps
- 1f13ecc: add new config showFullDeploymentHistory that allows for duplicate revisions to get shown

### Patch Changes

- 4819a06: Updated dependency `@testing-library/jest-dom` to `6.8.0`.

## 1.23.0

### Minor Changes

- 3131da0: Backstage version bump to v1.42.3

### Patch Changes

- Updated dependencies [3131da0]
  - @backstage-community/plugin-redhat-argocd-common@1.8.0

## 1.22.4

### Patch Changes

- 56b4264: use `usek8sobjects` hook from k8s-react package

## 1.22.3

### Patch Changes

- 4523634: Updated dependency `@testing-library/jest-dom` to `6.7.0`.

## 1.22.2

### Patch Changes

- 6877ddc: Updated dependency `@testing-library/jest-dom` to `6.6.4`.

## 1.22.1

### Patch Changes

- 80baed2: remove product theme from dev dependencies and dev app

## 1.22.0

### Minor Changes

- a0dba77: Backstage version bump to v1.41.1

### Patch Changes

- Updated dependencies [a0dba77]
  - @backstage-community/plugin-redhat-argocd-common@1.7.0

## 1.21.2

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json
- Updated dependencies [6a59fcf]
  - @backstage-community/plugin-redhat-argocd-common@1.6.1

## 1.21.1

### Patch Changes

- 4258454: Add namespace to Deployment Summary header link, if specified

## 1.21.0

### Minor Changes

- a6a149c: Bump backstage version to v1.39.1

### Patch Changes

- Updated dependencies [a6a149c]
  - @backstage-community/plugin-redhat-argocd-common@1.6.0

## 1.20.1

### Patch Changes

- 6cb63d0: Resolve 'React not defined error' due to misconfigured plugin level tsconfig
- Updated dependencies [6cb63d0]
  - @backstage-community/plugin-redhat-argocd-common@1.5.2

## 1.20.0

### Minor Changes

- 90b54c9: allow appNamespace and project to be used with appName

### Patch Changes

- 9c78a8d: Fix issue where backend does not return instance url in the metadata

## 1.19.2

### Patch Changes

- 1d7aaba: Update supported version metadata to 1.38.1
- Updated dependencies [1d7aaba]
  - @backstage-community/plugin-redhat-argocd-common@1.5.1

## 1.19.1

### Patch Changes

- fa53ba5: Updated dependency `@playwright/test` to `1.52.0`.

## 1.19.0

### Minor Changes

- bfc2838: Bump backstage version to v1.38.1

### Patch Changes

- Updated dependencies [bfc2838]
  - @backstage-community/plugin-redhat-argocd-common@1.5.0

## 1.18.0

### Minor Changes

- 1eafdb8: Bump backstage version to 1.36.1

### Patch Changes

- f84ad73: chore: remove homepage field from package.json
- c31699d: Updated dependency `@playwright/test` to `1.51.1`.
- Updated dependencies [f84ad73]
- Updated dependencies [1eafdb8]
  - @backstage-community/plugin-redhat-argocd-common@1.4.0

## 1.17.0

### Minor Changes

- df9d65d: Add backwards compatibility fixes to support RoadieHQ ArgoCD Backend

### Patch Changes

- 32135b8: Updated dependency `@testing-library/user-event` to `14.6.1`.
- c222ea4: Updated dependency `@playwright/test` to `1.51.0`.
- 989bd8c: Remove CSS resets from PatternFly CSS import

## 1.16.0

### Minor Changes

- bba0c01: Add multi-source application support and move application types to plugin-redhat-argocd-common package.

### Patch Changes

- Updated dependencies [bba0c01]
  - @backstage-community/plugin-redhat-argocd-common@1.3.0

## 1.15.0

### Minor Changes

- 8322199: Introduce new Red Hat ArgoCD Backend for the Red Hat ArgoCD Plugin

## 1.14.0

### Minor Changes

- a7730fc: Update shared react library @janus-idp/shared-react to version 2.16.0 with newer @kubernetes/client-node@1.0.0-rc7.

## 1.13.0

### Minor Changes

- b1f7d58: Backstage version bump to v1.35.0

### Patch Changes

- Updated dependencies [b1f7d58]
  - @backstage-community/plugin-redhat-argocd-common@1.2.0

## 1.12.0

### Minor Changes

- 5b0553e: bump backstage to 1.34.2 and remove @spotify/prettier-config

### Patch Changes

- Updated dependencies [5b0553e]
  - @backstage-community/plugin-redhat-argocd-common@1.1.0

## 1.11.3

### Patch Changes

- 693ed35: Updated dependency `react-use` to `17.6.0`.

## 1.11.2

### Patch Changes

- 350250c: Updated dependency `@testing-library/jest-dom` to `6.6.3`.
- 4eef4d1: Updated dependency `@playwright/test` to `1.49.1`.

## 1.11.1

### Patch Changes

- b7f5849: Change argocd to Argo CD in comments or description

## 1.11.0

### Minor Changes

- 8c8ab01: Update Patternfly deps to v6

## 1.10.5

### Patch Changes

- aa02f04: Updated dependency `@playwright/test` to `1.49.0`.

## 1.10.4

### Patch Changes

- a6e850f: Updated dependency `msw` to `1.3.5`.

## 1.10.3

### Patch Changes

- d1cae81: Removed `export-dynamic` script and Janus IDP cli from the build process and npm release.

## 1.10.2

### Patch Changes

- a83d499: Bumping the @janus-cli/shared-react dependency to ^2.13.0

## 1.10.1

### Patch Changes

- 9e73efd: argocd: release 1.8.9 as 1.10.1

## 1.10.0

### Minor Changes

- 1684b7aa: argocd: release 1.8.8 as 1.10.0

## 1.9.1

### Patch Changes

- b8a5ccf5: argocd: release 1.8.7 as 1.9.1

## 1.9.0

### Minor Changes

- d2c0e4d0: argocd: release 1.8.6 as 1.9.0

## 1.8.10

### Patch Changes

- 2b7826d6: fix(deps): upgrade kubernetes/client-node in argocd plugin

## 1.8.9

### Patch Changes

- ef55b90: Updated reference to `@backstage-community/plugin-redhat-argocd-common` in the frontend plugin to use the `workspace:^` version

## 1.8.8

### Patch Changes

- ccc01a0: Backstage version bump to v1.32.2
- Updated dependencies [ccc01a0]
  - @backstage-community/plugin-redhat-argocd-common@1.0.7

## 1.8.7

### Patch Changes

- 3865528: Fix CVE by upgrading kubernetes/client-node to v0.22.1

## 1.8.6

### Patch Changes

- a1313aa: Backstage version bump to v1.31.2
- Updated dependencies [a1313aa]
  - @backstage-community/plugin-redhat-argocd-common@1.0.6

## 1.8.5

### Patch Changes

- c829b80: fetched argo resources timestamp from k8s object

## 1.8.4

### Patch Changes

- 7aa4847: add dynamic plugin assets in argocd package

## 1.8.3

### Patch Changes

- 1f5881c: update sidebar filters for argocd plugin

## 1.8.2

### Patch Changes

- b393cbc: Redesign argocd sidebar layout

## 1.8.1

### Patch Changes

- 7dc8618: Updated dependency `@redhat-developer/red-hat-developer-hub-theme` to `0.2.0`.

## 1.8.0

### Minor Changes

- 2687d9a: Displaying list of resources managed by ArgoCD in the application sidebar

## 1.7.0

### Minor Changes

- 9dc17ff: Add argo rollouts information in the application sidebar

## 1.6.9

### Patch Changes

- 38d858e: regen yarn.lock
- 4431964: fix version range for dependency @backstage-community/plugin-redhat-argocd-common so we can bump to 1.0.4 without the tests failing at https://github.com/backstage/community-plugins/actions/runs/10603150719/job/29386810871?pr=1114
- Updated dependencies [38d858e]
  - @backstage-community/plugin-redhat-argocd-common@1.0.5

## 1.6.8

### Patch Changes

- 576a2d1: chore: update supported-versions to 1.29.2
- Updated dependencies [576a2d1]
  - @backstage-community/plugin-redhat-argocd-common@1.0.4

## 1.6.7

### Patch Changes

- 2436cfa: update link to dynamic plugin info

## 1.6.6

### Patch Changes

- 09499f2: chore: updated janus-idp namespace to backstage-community

## 1.6.5

### Patch Changes

- ed69246: Updated dependency `@janus-idp/cli` to `1.13.1`.

## 1.6.4

### Patch Changes

- aca4c41: Updated dependency `@kubernetes/client-node` to `^0.21.0`.

## 1.6.3

### Patch Changes

- 8907cb6: Backstage version bump to v1.30.2

## 1.6.2

### Patch Changes

- 9710c02: Updated dependency `@playwright/test` to `1.46.1`.

## 1.6.1

### Patch Changes

- 3b45ff6: The `argocd` and `argocd-common` plugins from the [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins) repository were migrated to the community plugins, based on commit [c3232099](https://github.com/janus-idp/backstage-plugins/commit/c3232099). The migration was performed by following the manual migration steps outlined in the [Community Plugins CONTRIBUTING guide](https://github.com/backstage/community-plugins/blob/main/CONTRIBUTING.md#migrating-a-plugin)

### Dependencies

- **@janus-idp/backstage-plugin-redhat-argocd-common:** upgraded to 1.0.0

## @janus-idp/backstage-plugin-redhat-argocd [1.5.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.5.5...@janus-idp/backstage-plugin-redhat-argocd@1.5.6) (2024-08-02)

### Dependencies

- **@janus-idp/backstage-plugin-redhat-argocd-common:** upgraded to 1.0.0

## @janus-idp/backstage-plugin-redhat-argocd [1.5.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.5.4...@janus-idp/backstage-plugin-redhat-argocd@1.5.5) (2024-08-01)

### Dependencies

- **@janus-idp/backstage-plugin-redhat-argocd-common:** upgraded to 1.0.0

## @janus-idp/backstage-plugin-redhat-argocd [1.5.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.5.3...@janus-idp/backstage-plugin-redhat-argocd@1.5.4) (2024-07-31)

### Bug Fixes

- argocd dependency package version ([#1992](https://github.com/janus-idp/backstage-plugins/issues/1992)) ([e3c4419](https://github.com/janus-idp/backstage-plugins/commit/e3c4419318ea3a24f8e6369decfadd26be10ae00))

### Dependencies

- **@janus-idp/backstage-plugin-redhat-argocd-common:** upgraded to 1.0.0

## @janus-idp/backstage-plugin-redhat-argocd [1.5.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.5.2...@janus-idp/backstage-plugin-redhat-argocd@1.5.3) (2024-07-31)

### Bug Fixes

- **argocd:** fix argocd naming ([#1990](https://github.com/janus-idp/backstage-plugins/issues/1990)) ([6b764a8](https://github.com/janus-idp/backstage-plugins/commit/6b764a8105811475c1d71ea2f78077d1b6b6e6d8))

### Dependencies

- **@janus-idp/backstage-plugin-redhat-argocd-common:** upgraded to 1.0.0

## @janus-idp/backstage-plugin-redhat-argocd [1.5.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.5.1...@janus-idp/backstage-plugin-redhat-argocd@1.5.2) (2024-07-31)

### Bug Fixes

- **argocd:** fix argocd-common plugin version ([#1987](https://github.com/janus-idp/backstage-plugins/issues/1987)) ([fb441fe](https://github.com/janus-idp/backstage-plugins/commit/fb441fe637137da08dc7388dbd75e58c775e01ea))

### Dependencies

- **@janus-idp/backstage-plugin-redhat-argocd-common:** upgraded to 1.0.0

## @janus-idp/backstage-plugin-redhat-argocd [1.5.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.5.0...@janus-idp/backstage-plugin-redhat-argocd@1.5.1) (2024-07-31)

### Dependencies

- **@janus-idp/backstage-plugin-redhat-argocd-common:** upgraded to 1.0.0

## @janus-idp/backstage-plugin-redhat-argocd [1.5.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.4.1...@janus-idp/backstage-plugin-redhat-argocd@1.5.0) (2024-07-30)

### Features

- **argocd:** add permission support for argocd ([#1855](https://github.com/janus-idp/backstage-plugins/issues/1855)) ([3b78237](https://github.com/janus-idp/backstage-plugins/commit/3b782377683605ea4d584c43bea14be2f435003d))

## @janus-idp/backstage-plugin-redhat-argocd [1.4.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.4.0...@janus-idp/backstage-plugin-redhat-argocd@1.4.1) (2024-07-26)

### Documentation

- **argocd:** update argocd configuration documentation ([#1875](https://github.com/janus-idp/backstage-plugins/issues/1875)) ([054ceec](https://github.com/janus-idp/backstage-plugins/commit/054ceec2bdca47e1ee251b2d882671b2c95915c6))

## @janus-idp/backstage-plugin-redhat-argocd [1.4.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.3.0...@janus-idp/backstage-plugin-redhat-argocd@1.4.0) (2024-07-25)

### Features

- **deps:** update to backstage 1.29 ([#1900](https://github.com/janus-idp/backstage-plugins/issues/1900)) ([f53677f](https://github.com/janus-idp/backstage-plugins/commit/f53677fb02d6df43a9de98c43a9f101a6db76802))

### Bug Fixes

- **deps:** update dependency react-use to v17.5.1 ([#1943](https://github.com/janus-idp/backstage-plugins/issues/1943)) ([0c05ad5](https://github.com/janus-idp/backstage-plugins/commit/0c05ad5cc1aef3df1d14f1ffa59933850a04ebbc))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.13.0

## @janus-idp/backstage-plugin-redhat-argocd [1.3.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.2.4...@janus-idp/backstage-plugin-redhat-argocd@1.3.0) (2024-07-23)

### Features

- **deps:** update to backstage 1.28 ([#1891](https://github.com/janus-idp/backstage-plugins/issues/1891)) ([1ba1108](https://github.com/janus-idp/backstage-plugins/commit/1ba11088e0de60e90d138944267b83600dc446e5))

### Documentation

- fix argocd naming ([#1904](https://github.com/janus-idp/backstage-plugins/issues/1904)) ([3173d79](https://github.com/janus-idp/backstage-plugins/commit/3173d79b9b226fd994d48f27b392df7d167d4e64))

## @janus-idp/backstage-plugin-redhat-argocd [1.2.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.2.3...@janus-idp/backstage-plugin-redhat-argocd@1.2.4) (2024-07-17)

### Bug Fixes

- **argocd:** fix argocd commit message visibility ([#1874](https://github.com/janus-idp/backstage-plugins/issues/1874)) ([e558d75](https://github.com/janus-idp/backstage-plugins/commit/e558d7549c49a1821eafc9424f174c6d457ce414))

## @janus-idp/backstage-plugin-redhat-argocd [1.2.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.2.2...@janus-idp/backstage-plugin-redhat-argocd@1.2.3) (2024-06-21)

### Bug Fixes

- **argocd:** hide commit section for helm based applications ([#1834](https://github.com/janus-idp/backstage-plugins/issues/1834)) ([a86ce1e](https://github.com/janus-idp/backstage-plugins/commit/a86ce1e5237ac419eb93a9766cb8e2736ba9b8d7))

## @janus-idp/backstage-plugin-redhat-argocd [1.2.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.2.1...@janus-idp/backstage-plugin-redhat-argocd@1.2.2) (2024-06-19)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.1

## @janus-idp/backstage-plugin-redhat-argocd [1.2.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.2.0...@janus-idp/backstage-plugin-redhat-argocd@1.2.1) (2024-06-14)

### Bug Fixes

- **deps:** update dependency react-use to v17.5.0 ([#1780](https://github.com/janus-idp/backstage-plugins/issues/1780)) ([a25bf15](https://github.com/janus-idp/backstage-plugins/commit/a25bf15e14e9fa5a946551c5626c92f6b1f83d2f))

## @janus-idp/backstage-plugin-redhat-argocd [1.2.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.10...@janus-idp/backstage-plugin-redhat-argocd@1.2.0) (2024-06-13)

### Features

- **deps:** update to backstage 1.27 ([#1683](https://github.com/janus-idp/backstage-plugins/issues/1683)) ([a14869c](https://github.com/janus-idp/backstage-plugins/commit/a14869c3f4177049cb8d6552b36c3ffd17e7997d))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.11.0

## @janus-idp/backstage-plugin-redhat-argocd [1.1.10](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.9...@janus-idp/backstage-plugin-redhat-argocd@1.1.10) (2024-06-13)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.1

## @janus-idp/backstage-plugin-redhat-argocd [1.1.9](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.8...@janus-idp/backstage-plugin-redhat-argocd@1.1.9) (2024-06-10)

## @janus-idp/backstage-plugin-redhat-argocd [1.1.8](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.7...@janus-idp/backstage-plugin-redhat-argocd@1.1.8) (2024-06-05)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.10.0

## @janus-idp/backstage-plugin-redhat-argocd [1.1.7](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.6...@janus-idp/backstage-plugin-redhat-argocd@1.1.7) (2024-06-04)

## @janus-idp/backstage-plugin-redhat-argocd [1.1.6](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.5...@janus-idp/backstage-plugin-redhat-argocd@1.1.6) (2024-06-03)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.9.0

## @janus-idp/backstage-plugin-redhat-argocd [1.1.5](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.4...@janus-idp/backstage-plugin-redhat-argocd@1.1.5) (2024-05-31)

## @janus-idp/backstage-plugin-redhat-argocd [1.1.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.3...@janus-idp/backstage-plugin-redhat-argocd@1.1.4) (2024-05-29)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.10

## @janus-idp/backstage-plugin-redhat-argocd [1.1.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.2...@janus-idp/backstage-plugin-redhat-argocd@1.1.3) (2024-05-29)

### Bug Fixes

- **release:** change problematic plugins to private ([#1738](https://github.com/janus-idp/backstage-plugins/issues/1738)) ([69176bd](https://github.com/janus-idp/backstage-plugins/commit/69176bd75ccd842a313445e096223ecc339b655b))

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.9

## @janus-idp/backstage-plugin-redhat-argocd [1.1.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.1...@janus-idp/backstage-plugin-redhat-argocd@1.1.2) (2024-05-28)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.8

## @janus-idp/backstage-plugin-redhat-argocd [1.1.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.1.0...@janus-idp/backstage-plugin-redhat-argocd@1.1.1) (2024-05-16)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.7

## @janus-idp/backstage-plugin-redhat-argocd [1.1.0](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.0.4...@janus-idp/backstage-plugin-redhat-argocd@1.1.0) (2024-05-14)

### Features

- **deps:** use RHDH themes in the backstage app and dev pages ([#1480](https://github.com/janus-idp/backstage-plugins/issues/1480)) ([8263bf0](https://github.com/janus-idp/backstage-plugins/commit/8263bf099736cbb0d0f2316082d338ba81fa6927))

## @janus-idp/backstage-plugin-redhat-argocd [1.0.4](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.0.3...@janus-idp/backstage-plugin-redhat-argocd@1.0.4) (2024-05-14)

### Bug Fixes

- **argocd:** make refreshInterval configuration as optional ([#1647](https://github.com/janus-idp/backstage-plugins/issues/1647)) ([2c24d35](https://github.com/janus-idp/backstage-plugins/commit/2c24d35f050801801c597967e890b6d2e647fb06))

## @janus-idp/backstage-plugin-redhat-argocd [1.0.3](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.0.2...@janus-idp/backstage-plugin-redhat-argocd@1.0.3) (2024-05-09)

### Dependencies

- **@janus-idp/cli:** upgraded to 1.8.6

## @janus-idp/backstage-plugin-redhat-argocd [1.0.2](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.0.1...@janus-idp/backstage-plugin-redhat-argocd@1.0.2) (2024-05-08)

### Bug Fixes

- **argocd:** fix sonarcloud lint warnings in argocd plugin ([#1620](https://github.com/janus-idp/backstage-plugins/issues/1620)) ([66d3763](https://github.com/janus-idp/backstage-plugins/commit/66d3763324d83875fa30d568cd3fd1d69c72a7e7))

## @janus-idp/backstage-plugin-redhat-argocd [1.0.1](https://github.com/janus-idp/backstage-plugins/compare/@janus-idp/backstage-plugin-redhat-argocd@1.0.0...@janus-idp/backstage-plugin-redhat-argocd@1.0.1) (2024-05-07)

### Bug Fixes

- **argocd:** fix argocd configurations visibility ([#1618](https://github.com/janus-idp/backstage-plugins/issues/1618)) ([ade677f](https://github.com/janus-idp/backstage-plugins/commit/ade677f1bccff30b16091c76112c3b6aaf7fa421))

### Other changes

- **argocd:** add playwright dev mode tests ([#1616](https://github.com/janus-idp/backstage-plugins/issues/1616)) ([07c1452](https://github.com/janus-idp/backstage-plugins/commit/07c1452b3098f2a4a59477845a9ab678d1766fba))

## @janus-idp/backstage-plugin-redhat-argocd 1.0.0 (2024-05-07)

### Features

- **argocd:** add argocd deployment lifecycle and summary component ([#1540](https://github.com/janus-idp/backstage-plugins/issues/1540)) ([4c7c533](https://github.com/janus-idp/backstage-plugins/commit/4c7c533cae664efc5deff15f7411ed4d74c287a7))
- **argocd:** create a new plugin for argocd ([#1360](https://github.com/janus-idp/backstage-plugins/issues/1360)) ([a3b6916](https://github.com/janus-idp/backstage-plugins/commit/a3b691688942c53892717f8f05e0e06bdaba6454))
