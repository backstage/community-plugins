---
'@backstage-community/plugin-n8n': minor
'@backstage-community/plugin-n8n-backend': minor
---

Added the `n8n.readOnly` config option. When set to `true`, the workflows table hides its activate and deactivate column, and the backend does not register the `POST /workflows/:workflowId/activate` and `POST /workflows/:workflowId/deactivate` routes.
