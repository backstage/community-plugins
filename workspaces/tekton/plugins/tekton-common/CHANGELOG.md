# @backstage-community/plugin-tekton-common

## 1.27.0

### Minor Changes

- 747bf1a: Backstage version bump to v1.58.0

## 1.26.0

### Minor Changes

- 14b7cf7: Backstage version bump to v1.57.4

## 1.25.0

### Minor Changes

- bfc301d: Backstage version bump to v1.56.4

## 1.24.1

### Patch Changes

- 8ff1dd1: Added an extension `if` predicate so the Tekton entity tab is only shown when the user is authorized for `kubernetes.clusters.read` and `kubernetes.resources.read`.
- d0f4c91: Backstage version bump to v1.54.7

## 1.24.0

### Minor Changes

- 77c4615: Backstage version bump to v1.54.5
  Added New Frontend System development entrypoints and e2e coverage for both NFS and legacy.

## 1.23.0

### Minor Changes

- 3ad9785: Backstage version bump to v1.52.0

## 1.22.0

### Minor Changes

- bbdacfc: Backstage version bump to v1.51.0

## 1.21.0

### Minor Changes

- 91220cb: Backstage version bump to v1.50.4

## 1.20.0

### Minor Changes

- 701b9e7: Backstage version bump to v1.49.2

## 1.19.1

### Patch Changes

- f5dd5e1: Backstage version bump to v1.48.5

## 1.19.0

### Minor Changes

- 1f270b5: Backstage version bump to v1.48.4

## 1.18.1

### Patch Changes

- 4818f35: Updated the `repository.url` value to just be an HTTP URL in the `package.json` file following the common convention in this repo.

## 1.18.0

### Minor Changes

- d3e6dbe: Backstage version bump to v1.47.2

## 1.17.0

### Minor Changes

- 5ac7a59: Backstage version bump to v1.46.2

## 1.16.0

### Minor Changes

- 477b7e1: Migrate shared-react usage to tekton-react

## 1.15.0

### Minor Changes

- 776a43f: Backstage version bump to v1.45.3

## 1.14.0

### Minor Changes

- 547b888: Backstage version bump to v1.44.0

## 1.13.0

### Minor Changes

- f9604b7: Backstage version bump to v1.43.2

## 1.12.0

### Minor Changes

- 8878087: Backstage version bump to v1.42.5

## 1.11.0

### Minor Changes

- 8e74b11: Backstage version bump to v1.41.1

## 1.10.1

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json

## 1.10.0

### Minor Changes

- 40d7a3b: Bump to backstage version 1.39.1

## 1.9.1

### Patch Changes

- 1d7aaba: Update supported version metadata to 1.38.1

## 1.9.0

### Minor Changes

- 692fc75: Backstage version bump to v1.38.1

## 1.8.1

### Patch Changes

- f84ad73: chore: remove homepage field from package.json

## 1.8.0

### Minor Changes

- de82c49: Bump backstage version to 1.36.1

## 1.7.0

### Minor Changes

- d5a2be5: Update Kubernetes plugin dependencies

## 1.6.0

### Minor Changes

- 48e0647: Use Kubernetes plugin permissions for Tekton plugin, remove tekton-specific permissions from tekton-common plugin

## 1.5.0

### Minor Changes

- 2f344ca: Backstage version bump to v1.35.0

## 1.4.0

### Minor Changes

- fa93564: Migrate Tekton plugin from Janus-IDP community to Backstage community-plugins

  - The plugin now recommends and supports a new annotation to show Tekton PipelineRuns on the CI/CD tab: `tekton.dev/cicd: "true"`
  - The old annotation `janus-idp.io/tekton` is still supported. Any value there enables the plugin.
  - The plugin doesn't export `TEKTON_CI_ANNOTATION`, please use `TektonAnnotations.CICD` from `@backstage-community/plugin-tekton-common` instead. This is a minor breaking change since an update also requires a npm package change.

## 1.3.1

### Patch Changes

- 0e6bfd3: feat: update Backstage to the latest version

  Update to Backstage 1.32.5

## 1.3.0

### Minor Changes

- 8244f28: chore(deps): update to backstage 1.32

## 1.2.0

### Minor Changes

- d9551ae: feat(deps): update to backstage 1.31

### Patch Changes

- d9551ae: change deps to peer deps in common packages
- d9551ae: upgrade to yarn v3
