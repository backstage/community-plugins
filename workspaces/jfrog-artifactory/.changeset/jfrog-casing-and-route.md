---
'@backstage-community/plugin-jfrog-artifactory': minor
---

Corrected public API naming to use `JFrog` casing and removed the unused legacy plugin route.

- `isJfrogArtifactoryAvailable` → `isJFrogArtifactoryAvailable`
- `JfrogArtifactoryPage` → `JFrogArtifactoryEntityTab`

**BREAKING CHANGE**: The unused `root` route was removed from `jfrogArtifactoryPlugin`. It was never used by the plugin, but this is still a breaking change for any app that referenced `jfrogArtifactoryPlugin.routes.root`.
