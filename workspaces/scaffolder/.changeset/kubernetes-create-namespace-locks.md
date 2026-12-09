---
'@backstage-community/plugin-scaffolder-backend-module-kubernetes': major
---

Cluster references are read as the signed-in user, and the Resource must be a kubernetes-cluster. Kubernetes API URLs must use https. Skipping TLS certificate verification is logged.

**BREAKING** Plain http API URLs are no longer accepted. A catalog Resource whose type is not kubernetes-cluster no longer resolves to an API URL. The Resource is read with the signed-in user's catalog credentials, so that user needs permission to read it.

Operators can set `scaffolder.kubernetes.allowUrl`, `allowSkipTlsVerify`, `allowedHosts`, and `allowUserToken`. These default to the previous behavior. When `allowUserToken` is false, template `token`, `caData`, and `skipTLSVerify: true` are rejected. The API URL still comes from the template `url` or the cluster reference, and that host must match a `serviceAccount` cluster in `kubernetes.clusterLocatorMethods`. That cluster supplies the token and TLS settings. Unusable service-account entries are reported once at startup.
