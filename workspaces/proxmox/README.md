# [Proxmox VE](https://www.proxmox.com/en/products/proxmox-virtual-environment/overview) Plugin for [Backstage](https://backstage.io)

This workspace contains:

- [`plugins/proxmox`](plugins/proxmox) — the frontend plugin. It adds a card
  and a "Proxmox" tab with the live status, usage and configuration to the
  entity page of every entity with a `proxmox.com/` annotation, and a
  "Proxmox" page with the inventory of all connected instances, guarded by
  the `proxmox.inventory.read` permission. CPU, memory, network, disk I/O
  and disk usage are drawn as live graphs and as usage bars in the tables.
- [`plugins/proxmox-backend`](plugins/proxmox-backend) — the backend plugin
  with the Proxmox actions for software templates, MCP and the actions API,
  and the read-only API behind the frontend plugin.
- [`plugins/catalog-backend-module-proxmox`](plugins/catalog-backend-module-proxmox)
  — a catalog module that ingests Proxmox instances, nodes, virtual machines
  and containers as entities.
- [`plugins/search-backend-module-proxmox`](plugins/search-backend-module-proxmox)
  — a search module that makes Proxmox instances, nodes, virtual machines and
  containers findable through Backstage search.
- [`plugins/proxmox-node`](plugins/proxmox-node) — the connection
  configuration and API client shared by the backend packages.
- [`plugins/proxmox-common`](plugins/proxmox-common) — the annotation names,
  permissions and API types shared by frontend and backend.

## Development

`yarn start` runs the frontend and the backend dev apps.

[`app-config.yaml`](app-config.yaml) is set up for the Proxmox VE dev instance
that [`pve8`](pve8) and [`pve9`](pve9) start in a container at
`https://localhost:8006`. Start one of them first:

```bash
cd pve8 && sudo podman compose up -d --build
```

The dev backend then offers the actions for that instance, with its full
access token, and ingests it into the catalog with its read-only token. Which
entity types are ingested is set under `catalog.providers.proxmox`. Put other
connections into an untracked `app-config.local.yaml`.

To see the frontend plugin, open the catalog at <http://localhost:3000>,
filter by the kind `Resource` and open one of the ingested entities. The
entities in [`examples/proxmox-entities`](examples/proxmox-entities) are
annotated by hand instead: a component that runs on a virtual machine, a
server that is a Proxmox node, and a component whose virtual machine does not
exist, which shows how a failure looks.
