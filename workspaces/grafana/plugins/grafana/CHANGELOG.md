# @backstage-community/plugin-grafana

## 1.4.0

### Minor Changes

- 76894a6: Backstage version bump to v1.58.0

## 1.3.1

### Patch Changes

- 935dace: Dropped React 16 and 17 and React Router versions before 6.30.2 from the supported peer dependency ranges. React 18 and React Router 6.30.2 or later are now required.

## 1.3.0

### Minor Changes

- a05d090: Backstage version bump to v1.57.1

### Patch Changes

- a05d090: The dashboard and alert links now use the Backstage UI `Link` component.

## 1.2.0

### Minor Changes

- 41c9060: Backstage version bump to v1.56.2

## 1.1.0

### Minor Changes

- ec59141: Backstage version bump to v1.55.1

## 1.0.0

### Major Changes

- 0a2a6b3: Migrated from Material UI (MUI) to Backstage UI (BUI).

### Minor Changes

- 36af219: Backstage version bump to v1.54.5

## 0.22.0

### Minor Changes

- ad707b3: Backstage version bump to v1.53.0

## 0.21.0

### Minor Changes

- a14c0fd: Backstage version bump to v1.52.0

## 0.20.0

### Minor Changes

- 527603c: Backstage version bump to v1.51.1

## 0.19.0

### Minor Changes

- 25ddfa9: Added support for multiple Grafana instances. Organizations with multiple Grafana deployments can now configure them all under the `grafana.hosts` config key and associate entities to specific instances via the `grafana/host-id` annotation. The legacy single-instance `grafana.domain` configuration remains fully supported.

## 0.18.0

### Minor Changes

- e86cf28: Backstage version bump to v1.50.2

## 0.17.0

### Minor Changes

- 7c226ff: Backstage version bump to v1.49.2

## 0.16.0

### Minor Changes

- 538e0f5: Backstage version bump to v1.48.2

## 0.15.0

### Minor Changes

- 6a9a915: Backstage version bump to v1.47.2

## 0.14.1

### Patch Changes

- ac1ac86: remove unused dependencies

## 0.14.0

### Minor Changes

- 4477d23: All existing deprecated references have been removed. If you were still using the `GRAFANA_ANNOTATION_TAG_SELECTOR` annotation, it is now required you replace it with the `GRAFANA_ANNOTATION_DASHBOARD_SELECTOR` annotation.

## 0.13.0

### Minor Changes

- ee9bf2c: Backstage version bump to v1.46.1

## 0.12.0

### Minor Changes

- 7872032: Use pagination for Grafana Dashboard search

## 0.11.0

### Minor Changes

- bc8d728: Backstage version bump to v1.45.1

## 0.10.1

### Patch Changes

- 45ce0ac: Added documentation for the New Frontend System

## 0.10.0

### Minor Changes

- 81cd200: Backstage version bump to v1.44.0

## 0.9.0

### Minor Changes

- 59e5a3f: Backstage version bump to v1.43.2

## 0.8.0

### Minor Changes

- c5b6192: Backstage version bump to v1.42.3

## 0.7.1

### Patch Changes

- ede2f03: Updated `DashboardsCard` title styling to align with other components

## 0.7.0

### Minor Changes

- e0159d4: Backstage version bump to v1.41.1

### Patch Changes

- 4281062: Prevent dashboard queries on folderTitle from breaking

## 0.6.0

### Minor Changes

- 993923a: Backstage version bump to v1.40.2

## 0.5.0

### Minor Changes

- ec090b7: Backstage version bump to v1.39.0

## 0.4.0

### Minor Changes

- cbdcf86: Backstage version bump to v1.36.1

## 0.3.0

### Minor Changes

- d18e93e: Backstage version bump to v1.35.1

## 0.2.0

### Minor Changes

- a65a17c: Backstage version bump to v1.34.1

## 0.1.9

### Patch Changes

- e657f8d: Add default filtering based on required annotation to the new frontend system components

## 0.1.8

### Patch Changes

- 4ca895f: Backstage version bump to v1.32.0

## 0.1.7

### Patch Changes

- 10f4f46: Added support for multiple alert selectors.

## 0.1.6

### Patch Changes

- 45fd620: use new FE system syntax (replacing deprecated methods)
- c01b96c: Backstage version bump to v1.30.2

## 0.1.5

### Patch Changes

- ce4dfc1: Make entity cards appear on Components only by default in new FE system

## 0.1.4

### Patch Changes

- 81b18d0: Adds support for Backstage's new frontend system, available via the `/alpha` sub-path export.

## 0.1.3

### Patch Changes

- 43a4002: Backstage version bump to v1.29.2

## 0.1.2

### Patch Changes

- 98a518a: Fix package metadata

## 0.1.1

### Patch Changes

- fa113b1: Backstage v1.28.4 version bump

## 0.1.0

### Minor Changes

- 48dbddf: Initial plugin version. It's a copy of its original [repo](https://github.com/K-Phoen/backstage-plugin-grafana)
