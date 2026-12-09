---
'@backstage-community/plugin-scaffolder-backend-module-http-request': minor
---

Operators can restrict the `http:backstage:request` action with `scaffolder.http.allowedMethods`, `allowedPlugins`, `allowedPaths`, `allowedHosts`, and `allowUserToken`. `allowedMethods` limits which methods are sent. `allowedHosts`, when set, matches the discovery host that is actually called, including a non-default port, ignoring case and a trailing dot. Relative paths such as `/catalog/entities` work against that host. An empty list still allows every host. `allowedPlugins` and `allowedPaths` are checked against the resolved path, so a template cannot use `..` to leave the plugin or prefix it named. `allowUserToken: false` rejects `useBackstageToken` and the fallback to the caller's raw token. A template `Authorization` header is sent as given.
