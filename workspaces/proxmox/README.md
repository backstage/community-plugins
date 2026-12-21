# [Proxmox](https://www.proxmox.com/) Plugin for [Backstage](https://backstage.io)

This is a community project. It is not affiliated with, endorsed by or
sponsored by the Proxmox project or Proxmox Server Solutions GmbH.
Proxmox® is a registered trademark of Proxmox Server Solutions GmbH.

And it covers one Proxmox product at the moment:

## [Proxmox Virtual Environment](https://www.proxmox.com/en/products/proxmox-virtual-environment/overview) (Proxmox VE)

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

The card on the entity page of a virtual machine:

![The Proxmox card on the entity page of a virtual machine](docs/screenshots/catalog-entity-vm-overview.png)

The ingested entities in the catalog:

![The ingested Proxmox entities in the catalog](docs/screenshots/catalog-resources.png)

The overview of the Proxmox page:

![The overview of the Proxmox page](docs/screenshots/proxmox-page-overview.png)

More screenshots are in [`docs/screenshots`](docs/screenshots) and in the
README of the [frontend plugin](plugins/proxmox); `yarn screenshots:update`
takes them again.

## Security and permissions

> [!WARNING]
> A newly scaffolded Backstage app installs the allow-all permission policy,
> and the dev app of this workspace has no policy at all: in both, every
> signed-in user may do everything.

These plugins let users read from Proxmox, including guest configurations
that may contain secrets, and change it: create, reconfigure, migrate, stop
and even delete virtual machines and containers.

Who may do what is decided by the
[Backstage permission framework](https://backstage.io/docs/permissions/concepts).
Your app therefore needs its own
[`PermissionPolicy`](https://backstage.io/docs/permissions/writing-a-policy),
or an existing implementation such as the
[RBAC plugin](https://github.com/backstage/community-plugins/tree/main/workspaces/rbac).
The permissions of these plugins are listed in the
[backend README](plugins/proxmox-backend/README.md#all-permission-keys).

As with any software that gives users access to your infrastructure, we
recommend Proxmox API tokens with the fewest privileges that work, and
testing the plugins, the scaffolder actions in particular, with users of
different access levels.

## Development

`yarn start` runs the frontend and the backend dev apps.

[`app-config.yaml`](app-config.yaml) is set up for the two Proxmox VE demo
instances of this workspace, which start in a container each. Start one of
them, or both, first:

| Instance       | Proxmox VE | Web UI and API           | Connection in the dev app |
| -------------- | ---------- | ------------------------ | ------------------------- |
| [`pve8`](pve8) | 8          | <https://localhost:8008> | Local Proxmox VE 8        |
| [`pve9`](pve9) | 9          | <https://localhost:8009> | Local Proxmox VE 9        |

```bash
(cd pve8 && podman compose up -d --build)
(cd pve9 && podman compose up -d --build)
```

The dev backend then offers the actions for both instances, with their full
access token, and ingests them into the catalog with their read-only token.
Which entity types are ingested is set under `catalog.providers.proxmox`. With
both connections configured, the scaffolder templates ask which one to use.
Put other connections into an untracked `app-config.local.yaml`.

To see the frontend plugin, open the catalog at <http://localhost:3000>,
filter by the kind `Resource` and open one of the ingested entities. The
entities in [`examples/proxmox-entities`](examples/proxmox-entities) are
annotated by hand instead, for the instance of `pve8`: a component that runs
on a virtual machine, a server that is a Proxmox node, and a component whose
virtual machine does not exist, which shows how a failure looks.
