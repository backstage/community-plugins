---
'@backstage-community/plugin-scaffolder-backend-module-http-request': minor
---

Operators can restrict the `http:backstage:request` action with `scaffolder.http.allowedPlugins`, `allowedPaths`, and `allowUserToken`. `allowedHosts`, when set, now matches the host that is actually called, including a non-default port, so relative paths such as `/catalog/entities` work against that host. An empty list still allows every host. `allowUserToken: false` rejects `useBackstageToken` and the fallback to the caller's raw token.
