# @backstage-community/plugin-proxmox

Shows what a catalog entity is in [Proxmox VE](https://www.proxmox.com/en/proxmox-virtual-environment):
the live status, resource usage and configuration of the instance, node,
virtual machine or container it refers to.

It adds two things to the entity page of every entity with a `proxmox.com/`
annotation:

- a **card** on the Overview with the status and the key facts;
- a **"Proxmox" tab** with everything Proxmox reports.

And it adds a **"Proxmox" page** to the main navigation with the inventory of
all connected Proxmox instances: every node, virtual machine and container,
whether the catalog knows it or not. See [The Proxmox page](#the-proxmox-page).

The plugin is built for the
[new frontend system](https://backstage.io/docs/frontend-system/) and with
[Backstage UI](https://ui.backstage.io). It does not provide components for
the legacy frontend system.

## Installation

1. Install and configure
   [`@backstage-community/plugin-proxmox-backend`](../proxmox-backend), which
   reads the details from Proxmox.

2. Add the frontend plugin to your app:

   ```bash
   yarn --cwd packages/app add @backstage-community/plugin-proxmox
   ```

That is all in an app with
[feature discovery](https://backstage.io/docs/frontend-system/architecture/app/#feature-discovery).
Without it, add the plugin to the `features` of `createApp`:

```ts
import proxmoxPlugin from '@backstage-community/plugin-proxmox';

const app = createApp({ features: [proxmoxPlugin] });
```

## Which entities get the views

Every entity that carries at least one of these annotations, whatever its kind:

| Annotation             | Value                                                                     |
| ---------------------- | ------------------------------------------------------------------------- |
| `proxmox.com/vmid`     | Numeric id of a virtual machine or container                              |
| `proxmox.com/node`     | Name of a node                                                            |
| `proxmox.com/instance` | Host and port of the Proxmox connection, or its title from the app-config |

What is shown follows from the annotations: with a `vmid` the virtual machine
or container with that id, otherwise with a `node` that node, otherwise the
instance.

The entities ingested by
[`@backstage-community/plugin-catalog-backend-module-proxmox`](../catalog-backend-module-proxmox)
already have them. To show the virtual machine a service runs on, annotate the
service yourself:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: shop
  annotations:
    proxmox.com/vmid: '101'
    # Only needed when more than one Proxmox connection is configured:
    proxmox.com/instance: pve.example.com:8006
spec:
  type: service
  owner: team-a
  lifecycle: production
```

A `vmid` is enough: the plugin finds out whether it is a virtual machine or a
container and which node it runs on right now, so the views keep working after
a migration.

## What is shown

|                               | Card                                                        | "Proxmox" tab                                                                                                                                            |
| ----------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Virtual machine and container | Status, id, node, connection, CPU, memory, uptime, tags     | The same plus swap, disk, network and disk I/O, HA state and lock; general settings; disks or mount points; network devices; **every configuration key** |
| Node                          | Status, connection, CPU, memory, uptime, number of guests   | Versions, CPU model, CPU, memory, swap, root filesystem, load, uptime; a table of its virtual machines and containers                                    |
| Instance                      | Connection, version, cluster, number of nodes and of guests | The same plus a table of the nodes with status and usage                                                                                                 |

Both views link to the object in the Proxmox web interface.

Things to know:

- The details are read when a view is shown, every 30 seconds while the page
  is visible, and when you press the refresh button. Nothing is cached.
- A running guest shows its current usage; a stopped one shows what is
  configured. Figures Proxmox does not report, such as those of an offline
  node, are shown as "unavailable", never as zero.
- When the details cannot be read, the view says why: the guest no longer
  exists, the entity has to name an instance, Proxmox rejected the
  credentials, or the backend plugin is not installed.
- **The complete guest configuration is visible to everyone who may read the
  entity.** It can contain things like the description, MAC addresses and
  cloud-init settings. Access is decided by the catalog alone; see the
  [backend README](../proxmox-backend/README.md#entity-details-api).
- The views only read. To start, stop or change something, use the actions of
  the backend plugin.

## The Proxmox page

The page at `/proxmox` looks into all configured Proxmox instances at once.

- Three lists, each with an address of its own: **virtual machines and
  containers** (`/proxmox/guests`), **nodes** (`/proxmox/nodes`) and
  **instances** (`/proxmox/instances`). The lists can be sorted and are shown
  in pages of 20 rows.
- A **filter bar** for the instance, node, type, status and tags, and a text
  search on the name or id. Different filters narrow the list, several values
  of one filter widen it. The filters are part of the address, so a filtered
  list can be bookmarked and shared:
  `/proxmox/guests?status=stopped&tag=prod`.
- Every row opens a **page of its own** with the same details as the entity
  tab, for every resource, also for those without a catalog entity. Resources
  with catalog entities link to them; the others are marked "Not in catalog".
- An instance that cannot be read is named with the reason, and the other
  instances are shown all the same.
- The lists are read when the page is opened, on "refresh", and every
  30 seconds while the page is visible.

### Permission

The page shows everything the connection of the backend plugin can see, so it
is guarded by the permission `proxmox.inventory.read`. Users without it see
a note instead of the inventory, and the backend rejects their requests. See
the [backend README](../proxmox-backend/README.md#permission) for a policy
example; without a permission policy every signed-in user may see the page.

The entity card and tab do **not** need this permission; they follow catalog
access.

The navigation item is shown to everyone, since the navigation cannot be
decided per user by a plugin. To hide the page from all users, disable it as
shown below.

## Configuration

The extensions can be switched off or adjusted in the `app-config.yaml`:

```yaml
app:
  extensions:
    # Remove the card from the Overview
    - entity-card:proxmox/details: false
    # Remove the Proxmox page and its navigation item
    - page:proxmox: false
    # Or move and rename the page
    - page:proxmox:
        config:
          path: /infrastructure/proxmox
          title: Virtualization
    # Move the tab to another group, or rename it
    - entity-content:proxmox/details:
        config:
          group: documentation
          title: Virtual machine
```

| Extension                        | What it is                               |
| -------------------------------- | ---------------------------------------- |
| `entity-card:proxmox/details`    | The card on the Overview                 |
| `entity-content:proxmox/details` | The "Proxmox" tab, at the path `proxmox` |
| `page:proxmox`                   | The "Proxmox" page, at `/proxmox`        |
| `api:proxmox`                    | The client of the backend plugin         |

## Development

`yarn start` in the [workspace](../../README.md) runs the frontend and the
backend against a local Proxmox instance, with ingested and hand-annotated
example entities.
