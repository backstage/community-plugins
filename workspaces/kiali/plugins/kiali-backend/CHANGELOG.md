# @backstage-community/plugin-kiali-backend

## 1.31.1

### Patch Changes

- b11a6b0: Require Backstage authentication for the Kiali `/proxy` and `/status` endpoints. Unauthenticated callers can no longer use the backend's configured Kiali credentials to read mesh data.

## 1.31.0

### Minor Changes

- 35e6fc3: Added new frontend system support (`./alpha`) for RHDH 2.1 and later, and bumped Backstage to 1.54.9. PatternFly and topology styles now load correctly in dynamic plugins (badges, health colors, traffic graph). The traffic graph uses viewport-based height so it fills the page when embedded in Red Hat Developer Hub.

  The catalog tab and the traffic graph card are now registered as new frontend system extensions, so they appear in RHDH 2.1+ and other new-frontend apps without legacy mount-point configuration. Navigation tabs and the initial redirect now derive their URLs from the registered routes, so the Kiali page keeps working when it is mounted at a custom path instead of `/kiali`.

  The backend no longer throws an unhandled rejection when a request references a provider that is not configured; it now returns a validation error response only.

## 1.30.0

### Minor Changes

- 6b28131: Dependency upgrade

### Patch Changes

- 36898ac: Updated dependency `supertest` to `7.3.2`.
- fdecadf: Updated dependency `supertest` to `7.3.1`.
  Updated dependency `cytoscape` to `3.34.3`.
  Updated dependency `@types/node` to `22.20.5`.
- f14f418: Updated dependency `@types/supertest` to `7.2.1`.
  Updated dependency `@patternfly/react-topology` to `6.6.0`.
  Updated dependency `cytoscape` to `3.34.2`.

## 1.29.3

### Patch Changes

- 6d02d79: Bumped Backstage dependencies to 1.52.0 for Red Hat Developer Hub 1.11 compatibility.

## 1.29.2

### Patch Changes

- e9247c7: Bumped Backstage dependencies to 1.49.4 for Red Hat Developer Hub 1.10 compatibility.

## 1.29.1

### Patch Changes

- c120454: Updated dependency `@types/supertest` to `^7.0.0`.

## 1.29.0

### Minor Changes

- 93d62a4: Fix JS error. Update dependencies

## 1.28.1

### Patch Changes

- af998b7: Updated dependency `supertest` to `7.2.2`.

## 1.28.0

### Minor Changes

- 0a2dc47: Added support for basicAuth in Kiali plugin configuration and fetch. KialiFetcher now includes Authorization header if basicAuth is present.
- 6de187e: Dependency upgrade: react-icons, supertest, monorepo

## 1.27.2

### Patch Changes

- 6d3ed24: Updated dependency `supertest` to `^7.0.0`.

## 1.27.1

### Patch Changes

- 636525d: Updated dependency `@types/express` to `4.17.25`.

## 1.27.0

### Minor Changes

- 5e4b727: Backstage update to 1.44.1

## 1.26.0

### Minor Changes

- 6de7980: Fix for issue: Could not fetch health
  Fix for: The Istio Config drawer is blank
  Fix Incorrect column names in the resources tables (All are named config)
  Improve header styles
  Backstage version update (1.42.5 -> 1.43.3)

## 1.25.0

### Minor Changes

- d0926d5: Upgrade backstage 1.42.5

## 1.24.0

### Minor Changes

- 7989c3b: Issue #4995 related with cookie token. Make it configurable

## 1.23.0

### Minor Changes

- 1c08f79: Upgrade backstage to 1.39.1

## 1.22.2

### Patch Changes

- 4c49556: Updated dependency `@types/express` to `4.17.23`.

## 1.22.1

### Patch Changes

- 6a59fcf: remove support and lifecycle keywords in package.json
- 098b200: Updated dependency `@types/express` to `4.17.22`.

## 1.22.0

### Minor Changes

- 8cb76ee: Migrate types to kiali-common

## 1.21.0

### Minor Changes

- f181693: Support kiali > 1.86
- a428c5d: Upgrade backstage to version 1.38.1

### Patch Changes

- 973a5ef: remove prettier from devDependencies
- f84ad73: chore: remove homepage field from package.json

## 1.20.1

### Patch Changes

- 0b73ce1: Upgrade backstage to 1.35.0 and remove @spotify/prettier-config

## 1.20.0

### Minor Changes

- 117f8e0: Support multi providers in Kiali

## 1.19.5

### Patch Changes

- 59cab9a: The `kiali` and `kiali-backend` plugins from the [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins) repository were migrated to the community plugins, based on commit [92a16c5](https://github.com/janus-idp/backstage-plugins/commit/92a16c5). The migration was performed by following the manual migration steps outlined in the [Community Plugins CONTRIBUTING guide](https://github.com/backstage/community-plugins/blob/main/CONTRIBUTING.md#migrating-a-plugin)

## 1.19.4

### Patch Changes

- fc7e652: Updated dependency `@janus-idp/cli` to `1.19.1`.

## 1.19.3

### Patch Changes

- 0f5c451: Updated dependency `prettier` to `3.4.2`.

## 1.19.2

### Patch Changes

- a6e850f: Updated dependency `msw` to `1.3.5`.

## 1.19.1

### Patch Changes

- 3cde567: Migrated from [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins).
