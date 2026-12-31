# Proposal

## Why

The actions that change Proxmox — create, clone, configure, power, delete, migrate, drain, pools — act with the rights of the connection, whoever invokes them. The reading actions of the inventory check a Backstage permission of the caller, and so does the power API of the plugin; the writing actions check nothing. Whoever may start a template, or reach the actions through an agent, can delete any guest the connection can delete, also one that a conditional `proxmox.guest.power` or `proxmox.inventory.read` decision keeps them away from elsewhere.

## What Changes

- **Every action that changes Proxmox requires a permission of whoever invokes it**, decided before Proxmox is asked to do anything:

  | Permission              | Actions                                           | Decided for            |
  | ----------------------- | ------------------------------------------------- | ---------------------- |
  | `proxmox.guest.create`  | `create-vm`, `clone-vm`, `create-container`       | the node it is made on |
  | `proxmox.guest.update`  | `update-vm-config`, `update-container-config`     | the guest              |
  | `proxmox.guest.power`   | `set-vm-power-state`, `set-container-power-state` | the guest              |
  | `proxmox.guest.delete`  | `delete-vm`, `delete-container`                   | the guest              |
  | `proxmox.guest.migrate` | `migrate-vm`, `migrate-container`; `drain-node`   | the guest; the node    |
  | `proxmox.pool.manage`   | `create-pool`, `update-pool`, `delete-pool`       | the instance           |

- The permissions belong to the `proxmox-resource` type, so a policy can answer with the existing conditions: "may delete guests tagged `dev`", "may create on the instance `lab`".
- `proxmox.guest.power` is the permission the power API already uses; the power actions now ask for it too.
- **BREAKING** for installations whose permission policy denies what it does not know: templates and agents that use these actions fail until the policy allows the new permissions. Nothing changes where the permission framework is off or the policy allows by default.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/actions`: the writing actions are guarded.
- `proxmox/permission-rules`: the new permissions of the resource type.

## Impact

- `@backstage-community/plugin-proxmox-common` (minor): five permissions.
- `@backstage-community/plugin-proxmox-backend` (minor, breaking as above): the check, before every writing action.
- The actions that only read a single resource (`get-vm`, `get-container`, `list-nodes`, the two waiting actions) are not part of this change and stay as they are.
