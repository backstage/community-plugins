# @backstage-community/plugin-proxmox-common

Shared by the Proxmox plugins, for use in both frontend and backend packages:

- the names of the `proxmox.com/` entity annotations;
- the types of the entity details that
  [`@backstage-community/plugin-proxmox-backend`](../proxmox-backend) returns
  and [`@backstage-community/plugin-proxmox`](../proxmox) shows.

## Annotations

| Annotation             | Value                                                                |
| ---------------------- | -------------------------------------------------------------------- |
| `proxmox.com/instance` | Host and port of the Proxmox connection, e.g. `pve.example.com:8006` |
| `proxmox.com/node`     | Name of a node                                                       |
| `proxmox.com/vmid`     | Numeric id of a virtual machine or container                         |

The [frontend plugin README](../proxmox/README.md) explains how they are used.
