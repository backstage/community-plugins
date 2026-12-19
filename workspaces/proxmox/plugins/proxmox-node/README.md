# @backstage-community/plugin-proxmox-node

Node.js library shared by the Proxmox backend packages. It is not installed
into a Backstage backend on its own; it comes along as a dependency of:

- [`@backstage-community/plugin-proxmox-backend`](../proxmox-backend) — the
  Proxmox actions;
- [`@backstage-community/plugin-catalog-backend-module-proxmox`](../catalog-backend-module-proxmox)
  — the catalog entity provider.

## What it contains

- **Connection configuration.** `resolveProxmoxConnections` reads and validates
  the Proxmox entries of the `connections` config and of the
  `proxmox.connections` fallback key. It takes the id of the consuming plugin
  and only returns the connections and auth entries whose `match.plugins`
  allows that plugin. The configuration itself is documented in the
  [backend plugin README](../proxmox-backend/README.md#configuration).
- **Connection lookup.** `DefaultProxmoxConnectionsService` selects one
  connection, by title or host, together with one of the auth methods the
  caller accepts.
- **API client.** `ProxmoxClient` sends authenticated requests to the Proxmox
  VE REST API for one selected connection, with API token or ticket auth, the
  connection's TLS options, error mapping and secret redaction. It says
  which connection (`connectionTitle`) and which instance (`instance`, host
  and port) it talks to.
- **Permission rules.** `proxmoxConditions` and
  `createProxmoxConditionalDecision` let a permission policy allow the
  Proxmox permissions for some resources only: by instance, resource pool,
  tag or kind. `proxmoxPermissionRules` and `proxmoxPermissionResourceRef`
  are the rules and the resource type behind them. The
  [backend plugin README](../proxmox-backend/README.md#permissions-for-some-resources-only)
  has an example policy.

## Testing against a fake Proxmox

`@backstage-community/plugin-proxmox-node/testUtils` exports `FakeProxmox`, a
stand-in for the Proxmox API that is handed to `ProxmoxClient.create` as
`fetchApi`:

```ts
const proxmox = FakeProxmox.create().on('GET', '/nodes', {
  data: [{ node: 'pve1', status: 'online' }],
});
const client = ProxmoxClient.create({ connection, fetchApi: proxmox.fetch });
```
