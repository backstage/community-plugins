# @backstage-community/plugin-search-backend-module-proxmox

## [Proxmox Virtual Environment](https://www.proxmox.com/en/products/proxmox-virtual-environment/overview) (Proxmox VE)

A module for the Backstage search backend that makes the resources of
your Proxmox VE instances findable: instances, nodes, virtual machines
and containers, by name, id, tag, node, pool or status. A result leads
to the page of the resource on the Proxmox page of
[`@backstage-community/plugin-proxmox`](../proxmox/README.md), which also
shows the results as what they are.

## Installation

```bash
yarn --cwd packages/backend add @backstage-community/plugin-search-backend-module-proxmox
```

```ts
// packages/backend/src/index.ts
backend.add(import('@backstage/plugin-search-backend'));
backend.add(
  import('@backstage-community/plugin-search-backend-module-proxmox'),
);
```

The module reads Proxmox itself, with the same
[connections](../proxmox-backend/README.md#configuration) as the Proxmox
backend. One run costs one request per connection.

## Configuration

Nothing is required. Both settings are optional:

```yaml
search:
  collators:
    proxmox:
      # How often the inventory is read. Defaults to every 10 minutes.
      schedule:
        frequency: { minutes: 30 }
        timeout: { minutes: 3 }
      # Where the Proxmox page is in your app. Defaults to /proxmox.
      pagePath: /proxmox
```

### Credentials

The module asks for the connections that are available to the plugin
`search`. An `auth` entry without `match.plugins` is; one that is restricted
has to list `search`. This is also how indexing gets a read-only token of its
own (the role `PVEAuditor` is enough):

```yaml
proxmox:
  connections:
    - title: Homelab
      baseUrl: https://pve.example.com:8006
      auth:
        - method: token
          tokenId: backstage@pve!read
          secret: ${PROXMOX_READ_TOKEN}
          match:
            plugins: [catalog, search]
        - method: token
          tokenId: backstage@pve!actions
          secret: ${PROXMOX_ACTIONS_TOKEN}
          match:
            plugins: [proxmox]
```

Without a connection the module logs that there is nothing to index and does
nothing else.

## What is indexed

One document of the type `proxmox` per instance, node, virtual machine and
container (templates included). Storages are not indexed; they have no page.

| Field                                                | Example                                                                                                               |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `title`                                              | `web-01` (a guest without a name: `Virtual machine 101`; an instance: the title of its connection)                    |
| `text`                                               | `Virtual machine 101 on node pve1 of Homelab (pve.example.com:8006). Status: running. Tags: web, prod. Pool: team-a.` |
| `location`                                           | `/proxmox/instances/pve.example.com%3A8006/guests/101`                                                                |
| `kind`                                               | `instance`, `node`, `vm` or `container`                                                                               |
| `instance`                                           | `pve.example.com:8006`                                                                                                |
| `instanceTitle`                                      | `Homelab`                                                                                                             |
| `node`, `vmid`, `status`, `tags`, `pool`, `template` | as far as they apply                                                                                                  |

The type is `ProxmoxSearchDocument` in
`@backstage-community/plugin-proxmox-common`.

The index is as old as the last run: a guest that was just created is found
after the next one, and a deleted guest leads to a page that says so until
then. When a connection cannot be read, the others are still indexed and a
warning names it; when none can be read the run fails and the index stays as
it was.

## Permissions

The documents are guarded by `proxmox.inventory.read`, the permission of the
Proxmox page, and each names the instance, node or guest it describes. With
`permission.enabled: true` the search backend therefore returns a Proxmox
result only to users who may read that resource, also under a
[conditional decision](../proxmox-backend/README.md#permissions-for-some-resources-only):
somebody who sees one pool on the Proxmox page finds the guests of that pool
and nothing else. Conditional decisions are resolved by the Proxmox backend,
which has to be installed for them.
