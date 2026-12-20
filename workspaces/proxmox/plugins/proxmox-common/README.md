# @backstage-community/plugin-proxmox-common

Shared by the Proxmox plugins, for use in both frontend and backend packages:

- the names of the `proxmox.com/` entity annotations;
- the permissions of the Proxmox plugins, their resource type and resource
  references;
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

| Permission                      | Allows                                                                                         |
| ------------------------------- | ---------------------------------------------------------------------------------------------- |
| `proxmox.inventory.read`        | Viewing the Proxmox page: all instances, nodes, storages, pools and guests of every connection |
| `proxmox.entity.read`           | Seeing the Proxmox resource a catalog entity refers to, on its card and tab                    |
| `proxmox.usage.read`            | Reading the usage history behind the graphs                                                    |
| `proxmox.guest.info.read`       | Reading what a guest reports about itself: addresses, host name, operating system              |
| `proxmox.guest.protection.read` | Reading the snapshots and backups of a guest                                                   |
| `proxmox.health.read`           | Reading the health of an instance                                                              |
| `proxmox.task.read`             | Reading the task history of a guest or node                                                    |
| `proxmox.report.read`           | Reading the reports                                                                            |
| `proxmox.capacity.read`         | Reading the capacity                                                                           |
| `proxmox.maintenance.read`      | Reading what is pending on the nodes                                                           |
| `proxmox.guest.power`           | Starting, shutting down, rebooting and stopping guests the user can see anyway                 |
| `proxmox.guest.create`          | Running the actions that create or clone a guest                                               |
| `proxmox.guest.update`          | Running the actions that change the configuration of a guest                                   |
| `proxmox.guest.delete`          | Running the actions that delete a guest                                                        |
| `proxmox.guest.migrate`         | Running the actions that move guests to another node                                           |
| `proxmox.pool.manage`           | Running the actions that create, change and delete resource pools                              |

`proxmoxPermissions` lists them all. What each guards, route by route and
action by action, is in the
[backend README](../proxmox-backend/README.md#permissions).

All are resource permissions of the type `proxmox-resource`
(`PROXMOX_RESOURCE_TYPE`), so a permission policy can allow them for some
resources only; the
[backend README](../proxmox-backend/README.md#permissions-for-some-resources-only)
shows how. `stringifyProxmoxResourceRef` and `parseProxmoxResourceRef` write
and read the resource references that permission checks use, for example
`guest:pve.example.com:8006/101`.

`ProxmoxAccess` is what the backend says about all of them for one user,
before any resource is named, for a view to leave out what would be refused.
