# @backstage-community/plugin-npm

## 1.31.1

### Patch Changes

- f6d96f0: Removed support for React 16 and 17 in preparation for the React 19 upgrade.
  - @backstage-community/plugin-npm-common@1.31.1

## 1.31.0

### Minor Changes

- bc68489: Backstage version bump to v1.58.0

### Patch Changes

- Updated dependencies [bc68489]
  - @backstage-community/plugin-npm-common@1.31.0

## 1.30.1

### Patch Changes

- 5f685f1: - Updated Backstage to v1.57.4
  - Updated also `express`, `express-promise-router`, `luxon` and `react-use` to their latest versions.
- Updated dependencies [5f685f1]
  - @backstage-community/plugin-npm-common@1.30.1

## 1.30.0

### Minor Changes

- aa1848f: Migrated all components to the latest Front-end system 1.0 and Backstage UI
- aa1848f: Backstage version bump to v1.57.1

### Patch Changes

- Updated dependencies [aa1848f]
  - @backstage-community/plugin-npm-common@1.30.0

## 1.29.0

### Patch Changes

- @backstage-community/plugin-npm-common@1.29.0

## 1.28.0

### Minor Changes

- a37be92: Cleanup and version alignment to prepare the migration from Material UI to Backstage UI.

  - The minimum supported Backstage version is now 1.54.
  - The frontend plugin uses the new frontend plugin APIs for translations and backend requests.
  - The unused root route of the legacy frontend plugin was removed.

### Patch Changes

- @backstage-community/plugin-npm-common@1.28.0

## 1.27.0

### Minor Changes

- 6927980: Backstage version bump to v1.56.2

### Patch Changes

- Updated dependencies [6927980]
  - @backstage-community/plugin-npm-common@1.27.0

## 1.26.0

### Minor Changes

- 6c24111: Backstage version bump to v1.55.1

### Patch Changes

- Updated dependencies [6c24111]
  - @backstage-community/plugin-npm-common@1.26.0

## 1.25.3

### Patch Changes

- 4eaa4a3: Assign the Npm Releases entity content to the development group.
  - @backstage-community/plugin-npm-common@1.25.3

## 1.25.2

### Patch Changes

- a6f14c0: Backstage version bump to v1.54.7
- Updated dependencies [a6f14c0]
  - @backstage-community/plugin-npm-common@1.25.2

## 1.25.1

### Patch Changes

- 395995e: Backstage version bump to v1.54.6
- Updated dependencies [395995e]
  - @backstage-community/plugin-npm-common@1.25.1

## 1.25.0

### Minor Changes

- 69488f7: Backstage version bump to v1.54.5

### Patch Changes

- Updated dependencies [69488f7]
  - @backstage-community/plugin-npm-common@1.25.0

## 1.24.0

### Minor Changes

- 3f2bb98: Backstage version bump to v1.53.0

### Patch Changes

- Updated dependencies [3f2bb98]
  - @backstage-community/plugin-npm-common@1.24.0

## 1.23.0

### Minor Changes

- 2637c7a: Backstage version bump to v1.52.0

### Patch Changes

- Updated dependencies [2637c7a]
  - @backstage-community/plugin-npm-common@1.23.0

## 1.22.0

### Minor Changes

- 98e0e2f: Backstage version bump to v1.51.0

### Patch Changes

- Updated dependencies [98e0e2f]
  - @backstage-community/plugin-npm-common@1.22.0

## 1.21.1

### Patch Changes

- 8833c60: Remove any from exported alpha types so that they are now correctly typed.
  - @backstage-community/plugin-npm-common@1.21.1

## 1.21.0

### Minor Changes

- 57f14ed: Backstage version bump to v1.50.2

### Patch Changes

- 90b17c9: Export a new `app` module for translations, which needs to be manually imported:

  ```tsx
  import npmPlugin, {
    npmTranslationsModule,
  } from '@backstage-community/plugin-npm/alpha';

  // ...

  export default createApp({
    features: [
      // ...other plugins
      npmPlugin,
      npmTranslationsModule,
    ],
  });
  ```

- Updated dependencies [57f14ed]
  - @backstage-community/plugin-npm-common@1.21.0

## 1.20.0

### Minor Changes

- 38b66a1: Backstage version bump to v1.49.2

### Patch Changes

- Updated dependencies [38b66a1]
  - @backstage-community/plugin-npm-common@1.20.0

## 1.19.1

### Patch Changes

- f934f69: Backstage version bump to v1.48.5
- Updated dependencies [f934f69]
  - @backstage-community/plugin-npm-common@1.19.1

## 1.19.0

### Minor Changes

- 35645d6: Backstage version bump to v1.48.4

### Patch Changes

- Updated dependencies [35645d6]
  - @backstage-community/plugin-npm-common@1.19.0

## 1.18.1

### Patch Changes

- 1d15595: Translation updated for German and added for Spanish
  - @backstage-community/plugin-npm-common@1.18.1

## 1.18.0

### Minor Changes

- 3f67411: Backstage version bump to v1.48.1

### Patch Changes

- Updated dependencies [3f67411]
  - @backstage-community/plugin-npm-common@1.18.0

## 1.17.0

### Minor Changes

- c235037: **Breaking change in the alpha export / New Frontend System adopters**:

  Backstage v1.47.0 [deprecates](https://backstage.io/docs/releases/v1.47.0#deprecation-and-upcoming-restrictions-of-blueprints-for-app-customization-in-backstagefrontend-plugin-api) `TranslationBlueprint` in `@backstage/frontend-plugin-api` and that plugins can add translation resource to their own extensions list.

  The `npm` plugin is following this and doesn't export an `npmTranslation` extension anymore.

  It also doesn't add the `TranslationBlueprint` to the plugin extensions anymore.

  To enable translation support for the npm plugin again you must add this extension to your app (in many cases `App.tsx`):

  ```tsx
  import { TranslationBlueprint } from '@backstage/plugin-app-react';

  import npmPlugin, {
    npmTranslations,
  } from '@backstage-community/plugin-npm/alpha';

  const npmTranslation = TranslationBlueprint.make({
    name: 'npmTranslation',
    params: {
      resource: npmTranslations,
    },
  });

  export default createApp({
    features: [
      createFrontendModule({
        pluginId: 'app',
        extensions: [
          // ...other extensions
          npmTranslation,
        ],
      }),
      // ...other plugins
      npmPlugin,
    ],
  });
  ```

- c235037: Backstage version bump to v1.47.2

### Patch Changes

- Updated dependencies [c235037]
  - @backstage-community/plugin-npm-common@1.17.0

## 1.16.0

### Minor Changes

- d4dad74: Backstage version bump to v1.46.2

### Patch Changes

- Updated dependencies [d4dad74]
  - @backstage-community/plugin-npm-common@1.16.0

## 1.15.0

### Minor Changes

- 8716cb6: Backstage version bump to v1.45.1

### Patch Changes

- Updated dependencies [8716cb6]
  - @backstage-community/plugin-npm-common@1.15.0

## 1.14.0

### Minor Changes

- 945db23: This version changes the translation import from `@backstage/core-plugin-api/alpha` to the new frontend system import `@backstage/frontend-plugin-api` and exports now a TranslationBlueprint also in the NFS `/alpha` export.

### Patch Changes

- @backstage-community/plugin-npm-common@1.14.0

## 1.13.0

### Minor Changes

- bb724ca: Backstage version bump to v1.44.0

### Patch Changes

- Updated dependencies [bb724ca]
  - @backstage-community/plugin-npm-common@1.13.0

## 1.12.0

### Minor Changes

- fcd92b0: Backstage version bump to v1.43.2

### Patch Changes

- Updated dependencies [fcd92b0]
  - @backstage-community/plugin-npm-common@1.12.0

## 1.11.0

### Minor Changes

- 3bf54c8: Backstage version bump to v1.42.3

### Patch Changes

- Updated dependencies [3bf54c8]
  - @backstage-community/plugin-npm-common@1.11.0

## 1.10.1

### Patch Changes

- bff3611: Remove unused @backstage/catalog-client dependency from the backend and other test devDependencies
- 4d64513: Export `npmTranslationRef` and `npmTranslations` also in the stable/'old' frontend system build.
- Updated dependencies [bff3611]
  - @backstage-community/plugin-npm-common@1.10.1

## 1.10.0

### Minor Changes

- e5c0edf: Backstage version bump to v1.41.1

### Patch Changes

- Updated dependencies [e5c0edf]
  - @backstage-community/plugin-npm-common@1.10.0

## 1.9.0

### Minor Changes

- 9df5e2a: Add new npm registry option `extraRequestHeaders` to pass for example non-standard authentification headers.

### Patch Changes

- Updated dependencies [9df5e2a]
  - @backstage-community/plugin-npm-common@1.9.0

## 1.8.0

### Minor Changes

- 4bfc2ec: Backstage version bump to v1.40.1

### Patch Changes

- Updated dependencies [4bfc2ec]
  - @backstage-community/plugin-npm-common@1.8.0

## 1.7.0

### Minor Changes

- c42ca51: Backstage version bump to v1.39.1

### Patch Changes

- Updated dependencies [c42ca51]
  - @backstage-community/plugin-npm-common@1.7.0

## 1.6.1

### Patch Changes

- c33ba27: Improve error handling when the npm plugin is used without the existing `isNpmAvailable` condition for catalog entities and without the `npm/package` annotation. A generic error was shown instead of the expected missing annotation component (`MissingAnnotationEmptyState`).

## 1.6.0

### Minor Changes

- bd99a7e: Backstage version bump to v1.38.1

### Patch Changes

- Updated dependencies [bd99a7e]
  - @backstage-community/plugin-npm-common@1.6.0

## 1.5.1

### Patch Changes

- c1bcca6: Update docs to install correct npm backend plugin

## 1.5.0

### Minor Changes

- 2adb0e5: Backstage version bump to v1.37.1

### Patch Changes

- Updated dependencies [2adb0e5]
  - @backstage-community/plugin-npm-common@1.5.0

## 1.4.0

### Minor Changes

- 7bbeaca: Add translation support and demo translation for German
- b1fc69d: Change overview card links from html links to Backstage Links to make them more readable and enable analytics support.
- 841f97f: Backstage version bump to v1.36.1

### Patch Changes

- 6819636: Add missing backend api ref to alpha export to support private or alternative npm registries also with the new frontend system.
- Updated dependencies [841f97f]
  - @backstage-community/plugin-npm-common@1.4.0

## 1.3.0

### Minor Changes

- 4b7f4b6: Backstage version bump to 1.35

### Patch Changes

- Updated dependencies [4b7f4b6]
  - @backstage-community/plugin-npm-common@1.3.0

## 1.2.0

### Minor Changes

- 5c776e6: Added support for custom and private npm registries like GitHub and GitLab via a new backend plugin. Other npm registries that works with the npm cli should work as well.

### Patch Changes

- Updated dependencies [5c776e6]
  - @backstage-community/plugin-npm-common@1.2.0

## 1.1.0

### Minor Changes

- 1271dac: add support for the new frontend-system (alpha)
- 9dd37d9: Backstage version bump to v1.34.2

## 1.0.2

### Patch Changes

- fa1521c: export deprecated card components to be backward compatible

## 1.0.1

### Patch Changes

- 12d5926: Add standalone demo application

## 1.0.0

### Major Changes

- 394506b: Initial version that shows meta info and latest versions from a npm registry
