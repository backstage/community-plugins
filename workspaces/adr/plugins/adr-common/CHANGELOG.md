# @backstage-community/plugin-adr-common

## 0.28.0

### Minor Changes

- 699ecff: Backstage version bump to v1.58.0

## 0.27.0

### Minor Changes

- dd56d2f: Backstage version bump to v1.57.1

## 0.26.1

### Patch Changes

- fac6af8: Fixed ADRs failing to load from Bitbucket Server when the entity source location points at the repository without a `/browse/` path.

## 0.26.0

### Minor Changes

- 919cb7d: Backstage version bump to v1.56.2

## 0.25.0

### Minor Changes

- 41203d6: Replaced the unmaintained `front-matter` dependency with a direct, actively-maintained `js-yaml` parser. Front matter is now parsed with the YAML 1.2 Core schema plus timestamps; dates still resolve to `Date` values, while YAML 1.1-only literals such as octal `0755` now parse per YAML 1.2.

  Front matter is now only recognised in the MADR 3.x form: a `---` line at the very start of the file and a closing line containing only `---`. The `= yaml =` opener, the `...` closer and files starting with a byte-order mark are no longer treated as front matter, so such files are parsed without their metadata. If your ADRs rely on these, provide a custom parser.

## 0.24.0

### Minor Changes

- 82fdc04: Backstage version bump to v1.55.1

## 0.23.0

### Minor Changes

- 9f1ee1a: Backstage version bump to v1.54.5

## 0.22.0

### Minor Changes

- e585d96: Backstage version bump to v1.53.0

## 0.21.0

### Minor Changes

- 69dc36f: Backstage version bump to v1.52.0

## 0.20.0

### Minor Changes

- f58d4b7: Backstage version bump to v1.51.0

## 0.19.0

### Minor Changes

- e43abbc: Backstage version bump to v1.50.3

## 0.18.0

### Minor Changes

- da3bcc2: Backstage version bump to v1.49.2

## 0.17.1

### Patch Changes

- 91887fc: Backstage version bump to v1.48.4

## 0.17.0

### Minor Changes

- 1249d04: Backstage version bump to v1.48.2

## 0.16.0

### Minor Changes

- addf166: Backstage version bump to v1.47.2

## 0.15.0

### Minor Changes

- c16049d: Backstage version bump to v1.46.1

## 0.14.0

### Minor Changes

- 1afca36: Backstage version bump to v1.45.1

## 0.13.0

### Minor Changes

- f9ce1d4: Backstage version bump to v1.44.0

## 0.12.0

### Minor Changes

- 603ae9e: Backstage version bump to v1.43.2

## 0.11.0

### Minor Changes

- bf9bd69: Backstage version bump to v1.42.3

## 0.10.0

### Minor Changes

- c5f6243: Backstage version bump to v1.41.1

## 0.9.0

### Minor Changes

- e368185: Backstage version bump to v1.40.2

## 0.8.0

### Minor Changes

- fc4fa2c: Backstage version bump to v1.39.0

## 0.7.0

### Minor Changes

- e22d803: Backstage version bump to v1.38.1

## 0.6.0

### Minor Changes

- b397bd6: Added extension point to backend plugin so that a custom ADR parser can be provided in modules to support additional ADR formats.

## 0.5.0

### Minor Changes

- b075789: Backstage version bump to v1.37.0

## 0.4.0

### Minor Changes

- d527ea3: Backstage version bump to v1.35.1

## 0.3.0

### Minor Changes

- d5e54af: Backstage version bump to v1.34.1

## 0.2.30

### Patch Changes

- b9f6780: Backstage version bump to v1.32.2

## 0.2.29

### Patch Changes

- 5b56188: Backstage version bump to v1.31.1

## 0.2.28

### Patch Changes

- f18c579: Backstage version bump to v1.30.2

## 0.2.27

### Patch Changes

- 5541765: Add missing dependency on `marked`

## 0.2.26

### Patch Changes

- 72e8c01: version:bump to v1.29.1

## 0.2.25

### Patch Changes

- 7ba08a5: Add some methods and types used for the search-collator as part of the common package

## 0.2.24

### Patch Changes

- 207b758: Update dependencies to Backstage version 1.27

## 0.2.23

### Patch Changes

- 193a2a3: Migrated from the [backstage/backstage](https://github.com/backstage/backstage) monorepo.

## 0.2.22

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.10.0
  - @backstage/catalog-model@1.4.5
  - @backstage/plugin-search-common@1.2.11

## 0.2.22-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.10.0-next.0
  - @backstage/catalog-model@1.4.5
  - @backstage/plugin-search-common@1.2.11

## 0.2.21

### Patch Changes

- 5335634: Fixed Azure DevOps ADR file path reading
- Updated dependencies
  - @backstage/integration@1.9.1
  - @backstage/plugin-search-common@1.2.11
  - @backstage/catalog-model@1.4.5

## 0.2.21-next.2

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.9.1-next.2
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/plugin-search-common@1.2.11-next.1

## 0.2.21-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.9.1-next.1
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/plugin-search-common@1.2.11-next.1

## 0.2.21-next.0

### Patch Changes

- 5335634: Fixed Azure DevOps ADR file path reading
- Updated dependencies
  - @backstage/plugin-search-common@1.2.11-next.0
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/integration@1.9.1-next.0

## 0.2.20

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.4
  - @backstage/integration@1.9.0
  - @backstage/plugin-search-common@1.2.10

## 0.2.20-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.9.0-next.1
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/plugin-search-common@1.2.10

## 0.2.20-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/integration@1.9.0-next.0
  - @backstage/plugin-search-common@1.2.10

## 0.2.19

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/integration@1.8.0
  - @backstage/plugin-search-common@1.2.10

## 0.2.18

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.8.0
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-search-common@1.2.9

## 0.2.18-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.8.0-next.1
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-search-common@1.2.8

## 0.2.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.8.0-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-search-common@1.2.8

## 0.2.17

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.7.2
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-search-common@1.2.8

## 0.2.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.7.2-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-search-common@1.2.7

## 0.2.16

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.7.1
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-search-common@1.2.7

## 0.2.16-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.3-next.0
  - @backstage/integration@1.7.1-next.1
  - @backstage/plugin-search-common@1.2.7-next.0

## 0.2.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.7.1-next.0
  - @backstage/catalog-model@1.4.2
  - @backstage/plugin-search-common@1.2.6

## 0.2.15

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/catalog-model@1.4.2
  - @backstage/integration@1.7.0
  - @backstage/plugin-search-common@1.2.6

## 0.2.15-next.3

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/catalog-model@1.4.2-next.2
  - @backstage/integration@1.7.0-next.3
  - @backstage/plugin-search-common@1.2.6-next.2

## 0.2.15-next.2

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.7.0-next.2
  - @backstage/catalog-model@1.4.2-next.1
  - @backstage/plugin-search-common@1.2.6-next.1

## 0.2.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.7.0-next.1
  - @backstage/catalog-model@1.4.2-next.0
  - @backstage/plugin-search-common@1.2.6-next.0

## 0.2.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.7.0-next.0
  - @backstage/catalog-model@1.4.1
  - @backstage/plugin-search-common@1.2.5

## 0.2.12

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.6.0
  - @backstage/catalog-model@1.4.1
  - @backstage/plugin-search-common@1.2.5

## 0.2.11

### Patch Changes

- 2b4513abb784: fixed error with date parsing.
- Updated dependencies
  - @backstage/catalog-model@1.4.1
  - @backstage/integration@1.5.1
  - @backstage/plugin-search-common@1.2.5

## 0.2.11-next.1

### Patch Changes

- 2b4513abb784: fixed error with date parsing.
- Updated dependencies
  - @backstage/catalog-model@1.4.1-next.0
  - @backstage/integration@1.5.1-next.0
  - @backstage/plugin-search-common@1.2.5-next.0

## 0.2.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.1-next.0
  - @backstage/integration@1.5.1-next.0
  - @backstage/plugin-search-common@1.2.5-next.0

## 0.2.10

### Patch Changes

- 58524588448c: Add utility function for parsing MADR front matter
- Updated dependencies
  - @backstage/integration@1.5.0
  - @backstage/catalog-model@1.4.0
  - @backstage/plugin-search-common@1.2.4

## 0.2.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.0-next.1
  - @backstage/integration@1.5.0-next.0
  - @backstage/plugin-search-common@1.2.4-next.0

## 0.2.10-next.0

### Patch Changes

- 58524588448c: Add utility function for parsing MADR front matter
- Updated dependencies
  - @backstage/integration@1.5.0-next.0
  - @backstage/catalog-model@1.4.0-next.0
  - @backstage/plugin-search-common@1.2.4-next.0

## 0.2.9

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.5
  - @backstage/catalog-model@1.3.0
  - @backstage/plugin-search-common@1.2.3

## 0.2.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.5-next.0
  - @backstage/catalog-model@1.3.0
  - @backstage/plugin-search-common@1.2.3

## 0.2.8

### Patch Changes

- 77aa3a4d47e: use path attribute to fetch files instead of name and update the UI to navigate over subdirectories
- Updated dependencies
  - @backstage/catalog-model@1.3.0
  - @backstage/integration@1.4.4
  - @backstage/plugin-search-common@1.2.3

## 0.2.8-next.1

### Patch Changes

- 77aa3a4d47e: use path attribute to fetch files instead of name and update the UI to navigate over subdirectories
- Updated dependencies
  - @backstage/catalog-model@1.3.0-next.0
  - @backstage/integration@1.4.4-next.0
  - @backstage/plugin-search-common@1.2.3-next.0

## 0.2.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.4-next.0
  - @backstage/catalog-model@1.2.1
  - @backstage/plugin-search-common@1.2.3-next.0

## 0.2.7

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.1
  - @backstage/integration@1.4.3
  - @backstage/plugin-search-common@1.2.2

## 0.2.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.3-next.0
  - @backstage/catalog-model@1.2.1-next.1
  - @backstage/plugin-search-common@1.2.2-next.0

## 0.2.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.1-next.0
  - @backstage/integration@1.4.2
  - @backstage/plugin-search-common@1.2.1

## 0.2.6

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.0
  - @backstage/integration@1.4.2
  - @backstage/plugin-search-common@1.2.1

## 0.2.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.0-next.1
  - @backstage/integration@1.4.2
  - @backstage/plugin-search-common@1.2.1

## 0.2.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.6-next.0

## 0.2.5

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5
  - @backstage/integration@1.4.2
  - @backstage/plugin-search-common@1.2.1

## 0.2.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.1
  - @backstage/integration@1.4.2-next.0
  - @backstage/plugin-search-common@1.2.1-next.0

## 0.2.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.0
  - @backstage/integration@1.4.1
  - @backstage/plugin-search-common@1.2.0

## 0.2.4

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.1
  - @backstage/plugin-search-common@1.2.0
  - @backstage/catalog-model@1.1.4

## 0.2.4-next.3

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/integration@1.4.1-next.1
  - @backstage/plugin-search-common@1.2.0-next.3

## 0.2.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-common@1.2.0-next.2
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/integration@1.4.1-next.1

## 0.2.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.1-next.1
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/plugin-search-common@1.1.2-next.1

## 0.2.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.1-next.0
  - @backstage/catalog-model@1.1.4-next.0
  - @backstage/plugin-search-common@1.1.2-next.0

## 0.2.3

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.0
  - @backstage/catalog-model@1.1.3
  - @backstage/plugin-search-common@1.1.1

## 0.2.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.0-next.0
  - @backstage/catalog-model@1.1.3-next.0
  - @backstage/plugin-search-common@1.1.1-next.0

## 0.2.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.2
  - @backstage/plugin-search-common@1.1.0
  - @backstage/integration@1.3.2

## 0.2.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-common@1.1.0-next.2
  - @backstage/catalog-model@1.1.2-next.2
  - @backstage/integration@1.3.2-next.2

## 0.2.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-common@1.1.0-next.1
  - @backstage/catalog-model@1.1.2-next.1
  - @backstage/integration@1.3.2-next.1

## 0.2.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.2-next.0
  - @backstage/integration@1.3.2-next.0
  - @backstage/plugin-search-common@1.0.2-next.0

## 0.2.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.3.1
  - @backstage/catalog-model@1.1.1
  - @backstage/plugin-search-common@1.0.1

## 0.2.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.1-next.0
  - @backstage/integration@1.3.1-next.2

## 0.2.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.3.1-next.0
  - @backstage/plugin-search-common@1.0.1-next.0

## 0.2.0

### Minor Changes

- bfc7c50a09: Display associated entity as a chip in `AdrSearchResultListItem`

  BREAKING: `AdrDocument` now includes a `entityRef` property, if you have a custom `AdrParser` you will have to supply this property in your returned documents

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.3.0

## 0.2.0-next.1

### Minor Changes

- bfc7c50a09: Display associated entity as a chip in `AdrSearchResultListItem`

  BREAKING: `AdrDocument` now includes a `entityRef` property, if you have a custom `AdrParser` you will have to supply this property in your returned documents

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.3.0-next.0

## 0.1.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.0
  - @backstage/plugin-search-common@1.0.0
  - @backstage/integration@1.2.2

## 0.1.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.0-next.1
  - @backstage/integration@1.2.2-next.1
  - @backstage/plugin-search-common@0.3.6-next.0

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.0-next.0
  - @backstage/integration@1.2.2-next.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-common@0.3.5
  - @backstage/integration@1.2.1
  - @backstage/catalog-model@1.0.3

## 0.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.2.1-next.1
  - @backstage/catalog-model@1.0.3-next.0
  - @backstage/plugin-search-common@0.3.5-next.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.2.1-next.0

## 0.1.0

### Minor Changes

- e73075a301: Implement ADR plugin

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.2.0
  - @backstage/plugin-search-common@0.3.4
  - @backstage/catalog-model@1.0.2

## 0.1.0-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-common@0.3.4-next.0
  - @backstage/catalog-model@1.0.2-next.0
  - @backstage/integration@1.2.0-next.1

## 0.1.0-next.0

### Minor Changes

- e73075a301: Implement ADR plugin
