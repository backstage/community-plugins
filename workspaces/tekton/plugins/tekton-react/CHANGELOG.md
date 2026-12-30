# @backstage-community/plugin-tekton-react

## 0.12.0

### Minor Changes

- 747bf1a: Backstage version bump to v1.58.0

## 0.11.0

### Minor Changes

- 14b7cf7: Backstage version bump to v1.57.4

## 0.10.0

### Minor Changes

- bfc301d: Backstage version bump to v1.56.4

### Patch Changes

- 9ba4b65: Updated dependency `@kubernetes/client-node` to `2.0.2`.
- d12db5f: Declared `@types/react` as an optional peer dependency because the published types use React types. This fixes type errors with package managers that don't hoist dependencies, such as pnpm.

## 0.9.1

### Patch Changes

- 8ff1dd1: Added an extension `if` predicate so the Tekton entity tab is only shown when the user is authorized for `kubernetes.clusters.read` and `kubernetes.resources.read`.
- d0f4c91: Backstage version bump to v1.54.7

## 0.9.0

### Minor Changes

- 77c4615: Backstage version bump to v1.54.5
  Added New Frontend System development entrypoints and e2e coverage for both NFS and legacy.

## 0.8.0

### Minor Changes

- 3ad9785: Backstage version bump to v1.52.0

## 0.7.0

### Minor Changes

- bbdacfc: Backstage version bump to v1.51.0

## 0.6.0

### Minor Changes

- 91220cb: Backstage version bump to v1.50.4

## 0.5.0

### Minor Changes

- 701b9e7: Backstage version bump to v1.49.2

## 0.4.1

### Patch Changes

- f5dd5e1: Backstage version bump to v1.48.5

## 0.4.0

### Minor Changes

- 1f270b5: Backstage version bump to v1.48.4

## 0.3.1

### Patch Changes

- f5ae65c: remove unused dependencies

## 0.3.0

### Minor Changes

- d3e6dbe: Backstage version bump to v1.47.2

## 0.2.0

### Minor Changes

- 5ac7a59: Backstage version bump to v1.46.2

## 0.1.2

### Patch Changes

- 536b783: Updated dependency `@kubernetes/client-node` to `1.4.0`.

## 0.1.1

### Patch Changes

- 2f3a66b: Add missing Topology shared-react usage to tekton-react

## 0.1.0

### Minor Changes

- 477b7e1: Migrate shared-react usage to tekton-react
