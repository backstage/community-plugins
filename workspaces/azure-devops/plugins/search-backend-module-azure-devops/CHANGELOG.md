# @backstage-community/plugin-search-backend-module-azure-devops

## 0.14.0

### Minor Changes

- f38e4ee: Backstage version bump to v1.58.0

## 0.13.0

### Minor Changes

- b508921: Backstage version bump to v1.57.1

## 0.12.0

### Minor Changes

- 3e68cd4: Backstage version bump to v1.56.2

## 0.11.0

### Minor Changes

- 9af3130: Backstage version bump to v1.55.1

## 0.10.0

### Minor Changes

- 4fcd1ca: Added support for non-PAT credentials (service principals, managed identities) via `DefaultAzureDevOpsCredentialsProvider` from `@backstage/integration`. The `token` config field is now deprecated in favor of `integrations.azure`. The `baseUrl` config field is now optional, defaulting to `https://dev.azure.com`.

## 0.9.0

### Minor Changes

- 6c8035e: Backstage version bump to v1.54.5

## 0.8.0

### Minor Changes

- 6213c8b: Backstage version bump to v1.53.0

## 0.7.0

### Minor Changes

- 9f8f870: Backstage version bump to v1.51.0
- 5b83efb: Backstage version bump to v1.52.0

## 0.6.0

### Minor Changes

- f2f1e66: Backstage version bump to v1.50.2

## 0.5.0

### Minor Changes

- 7c1dfa3: Backstage version bump to v1.49.2

## 0.4.1

### Patch Changes

- a5203e4: Backstage version bump to v1.48.4

## 0.4.0

### Minor Changes

- 00555dc: Backstage version bump to v1.48.2

## 0.3.0

### Minor Changes

- 5f512a6: Backstage version bump to v1.47.2

## 0.2.2

### Patch Changes

- 568c68b: Updated dependency `axios-retry` to `^4.0.0`.

## 0.2.1

### Patch Changes

- 50fe5c4: Updated the `titleSuffix` to be optional in the config schema, the code already handles it as optional everywhere else.

## 0.2.0

### Minor Changes

- f9618c9: Backstage version bump to v1.46.2

## 0.1.2

### Patch Changes

- 4d58c3f: Corrected config syntax for array

## 0.1.1

### Patch Changes

- 5b5125a: Added missing `configSchema` to `package.json`

## 0.1.0

### Minor Changes

- 293b051: Added forked Azure DevOps Wiki collator
