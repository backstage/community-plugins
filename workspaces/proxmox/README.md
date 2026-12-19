# [Proxmox VE](https://www.proxmox.com/en/products/proxmox-virtual-environment/overview) Plugin for [Backstage](https://backstage.io)

This workspace contains:

- [`plugins/proxmox`](plugins/proxmox) — the frontend plugin.
- [`plugins/proxmox-backend`](plugins/proxmox-backend) — the backend plugin
  with the Proxmox actions for software templates, MCP and the actions API.
- [`plugins/catalog-backend-module-proxmox`](plugins/catalog-backend-module-proxmox)
  — a catalog module that ingests Proxmox instances, nodes, virtual machines
  and containers as entities.
- [`plugins/proxmox-node`](plugins/proxmox-node) — the connection
  configuration and API client shared by the two backend packages.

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
