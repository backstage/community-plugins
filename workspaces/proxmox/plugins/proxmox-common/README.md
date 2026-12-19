# @backstage-community/plugin-proxmox-common

Shared by the Proxmox plugins, for use in both frontend and backend packages:

- the names of the `proxmox.com/` entity annotations;
- the `proxmox.inventory.read` and `proxmox.guest.power` permissions, their
  resource type and resource references;
- the types of the entity details, of the guest information, of the
  snapshots and backups of a guest and of the inventory that
  [`@backstage-community/plugin-proxmox-backend`](../proxmox-backend) returns
  and [`@backstage-community/plugin-proxmox`](../proxmox) shows.

## Annotations

| Annotation             | Value                                                                        |
| ---------------------- | ---------------------------------------------------------------------------- |
| `proxmox.com/instance` | Host and port of the Proxmox connection, e.g. `pve.example.com:8006`         |
| `proxmox.com/node`     | Name of a node                                                               |
| `proxmox.com/vmid`     | Numeric id of a virtual machine or container, or several separated by commas |
| `proxmox.com/tag`      | One or several Proxmox tags; selects the guests that have one of them        |
| `proxmox.com/pool`     | Name of a resource pool; selects the guests in it                            |

The [frontend plugin README](../proxmox/README.md) explains how they are used.

## Usage history

`ProxmoxUsageHistory` and `ProxmoxUsagePoint` describe the usage of an
instance, node, virtual machine or container over the last hour, as the
backend plugin returns it for the graphs of the frontend plugin.

## Permissions

| Permission               | Allows                                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `proxmox.inventory.read` | Viewing the Proxmox page: all instances, nodes, virtual machines and containers of every connection, with their full configuration |
| `proxmox.guest.power`    | Starting, shutting down, rebooting and stopping virtual machines and containers from the views, for guests the user can see anyway |

Both are resource permissions of the type `proxmox-resource`
(`PROXMOX_RESOURCE_TYPE`), so a permission policy can allow them for some
resources only; the
[backend README](../proxmox-backend/README.md#permissions-for-some-resources-only)
shows how. `stringifyProxmoxResourceRef` and `parseProxmoxResourceRef` write
and read the resource references that permission checks use, for example
`guest:pve.example.com:8006/101`.

The Proxmox card and tab of a catalog entity do not need
`proxmox.inventory.read`; they are available to everyone who may read the
entity.
