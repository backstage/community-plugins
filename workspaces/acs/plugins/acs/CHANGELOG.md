# @backstage-community/plugin-acs

## 0.4.0

### Minor Changes

- 6dde1cb: The ACS Security tab is now available on catalog entities with the `acs/deployment-name` annotation in apps using the new Backstage frontend system.

### Patch Changes

- 0fc5c4d: Keep the catalog entity title readable in dark mode after opening the ACS Security tab.
- 0fc5c4d: Keep CVE links underlined in the ACS Security findings table.
- 0fc5c4d: Make the ACS Security findings heading and subtitle readable in dark mode.
- 0fc5c4d: Align the chips below the CVE and entity detail headings and preserve spacing when the chips wrap.

  Long namespace and workload names now wrap inside their chips so the full labels stay readable in narrow tables.

- 0fc5c4d: Align the Advanced Cluster Security link with the Security findings header and give it a separate row when space is limited.

## 0.3.1

### Patch Changes

- 88a2799: Removed dependencies that the plugin declared but never used, including `@mui/material`, `@mui/x-data-grid`, `@apollo/client`, `date-fns`, and several PatternFly packages. There is no change in behavior. If your app relied on any of these being installed through this plugin, add them to your own `package.json`.
- c2c27bd: Updated dependency `@patternfly/react-core` to `6.6.1`.
  Updated dependency `@patternfly/react-topology` to `6.6.0`.

## 0.3.0

### Minor Changes

- bbfdfa6: Backstage version bump to v1.54.8

### Patch Changes

- ce0eaa2: Updated dependency `@patternfly/react-core` to `6.6.0`.
- fd1df40: Updated dependency `@patternfly/react-core` to `6.4.3`.

## 0.2.0

### Minor Changes

- 54e5879: Backstage version bump to v1.49.4

### Patch Changes

- f99931a: Updated dependency `@apollo/client` to `^4.0.0`.
- 9881304: Updated dependency `@patternfly/react-topology` to `6.4.0`.

## 0.1.1

### Patch Changes

- 9b77dac: Updated dependency `@patternfly/react-component-groups` to `^6.0.0`.

## 0.1.0

### Minor Changes

- ff51971: Backstage version bump to v1.40.2

## 0.0.5

### Patch Changes

- 46e83d3: Resolve async handling bug in useFetchACSData by consolidating vulnerability workload fetch into a single batched query

## 0.0.4

### Patch Changes

- f9f43e2: This patch fixed local runs of the acs plugin by adding/updating the required resolution in the package.json file. This also fixes a bug where the backend url doesn't get set which causes the query to the ACS API to fail.
- 74ec6eb: Updated dependency `@patternfly/react-styles` to `5.4.1`.
- ba3a15f: Updated dependency `@patternfly/react-charts` to `7.4.9`.
- 0d59491: Updated dependency `@patternfly/react-topology` to `5.4.1`.
- 900a6d7: Updated dependency `@patternfly/react-table` to `5.4.16`.

## 0.0.3

### Patch Changes

- 7eb2266: Removed all references to RHDH from README and files

## 0.0.2

### Patch Changes

- f879fa6: Updated dependency `@patternfly/react-core` to `5.4.14`.
- 2eef873: Updated dependency `@patternfly/react-icons` to `5.4.2`.

## 0.0.1

### Patch Changes

- 591d005: A Backstage plugin for viewing vulnerability data from Advanced Cluster Security (ACS)
