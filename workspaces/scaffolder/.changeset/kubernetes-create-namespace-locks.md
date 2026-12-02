---
'@backstage-community/plugin-scaffolder-backend-module-kubernetes': major
---

Cluster references are read as the signed-in user, and the Resource must be a kubernetes-cluster. Kubernetes API URLs must use https. Skipping TLS certificate verification is logged.

**BREAKING** Plain http API URLs are no longer accepted. A catalog Resource whose type is not kubernetes-cluster no longer resolves to an API URL.

Operators can set `scaffolder.kubernetes.allowUrl`, `allowSkipTlsVerify`, `allowedHosts`, and `allowUserToken`. When user tokens are disabled, service-account clusters are read from `kubernetes.clusterLocatorMethods`.
