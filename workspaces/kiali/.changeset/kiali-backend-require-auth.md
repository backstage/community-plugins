---
'@backstage-community/plugin-kiali-backend': patch
---

Require Backstage authentication for the Kiali `/proxy` and `/status` endpoints. Unauthenticated callers can no longer use the backend's configured Kiali credentials to read mesh data.
