# Proposal

## Why

Every Proxmox template asks for the connection, the node and the VMID as text: across the example templates that is 69 `connection`, 50 `node` and 40 `vmid` fields, and storages, pools and container templates are typed the same way. The user has to look the values up on the Proxmox page and copy them, a typo is found only when the run fails, and "Retire a virtual machine" asks for the name on top, to guard against exactly that typo. Proxmox knows what there is.

## What Changes

- **Eight form fields for the scaffolder**, shipped by the frontend plugin, that offer what Proxmox has instead of a text field:

  | `ui:field`                | Offers                                      |
  | ------------------------- | ------------------------------------------- |
  | `ProxmoxConnectionPicker` | the configured connections                  |
  | `ProxmoxNodePicker`       | the nodes                                   |
  | `ProxmoxVmPicker`         | the virtual machines that are not templates |
  | `ProxmoxContainerPicker`  | the containers that are not templates       |
  | `ProxmoxTemplatePicker`   | the guest templates, to clone from          |
  | `ProxmoxStoragePicker`    | the storages, optionally by what they hold  |
  | `ProxmoxPoolPicker`       | the resource pools                          |
  | `ProxmoxOsTemplatePicker` | the container templates on the storages     |

- **The node picker shows the nodes of all connections** unless the template narrows it: to a fixed connection (`ui:options.connection`), or to the connection chosen in another field of the form (`ui:options.connectionField`). The guest, storage, pool and OS template pickers take the same two options, and all but the pool picker the same pair for the node (`node`, `nodeField`).
- **More narrowing:** guests by tag (`tags`) and by resource pool (`pool`, `poolField`), storages by content (`content`), OS templates by storage (`storage`, `storageField`).
- **A pick knows where it is.** With `type: string` or `type: number` a picker yields what the action takes (connection title, node name, VMID, storage name, pool id, volume id). With `type: object` every picker but the connection picker yields the whole address — for a guest `connection`, `node`, `vmid` and `name` — so one field is enough to address a guest.
- **Two new routes of the inventory API**, because the inventory lists neither: `GET /inventory/pools` (the resource pools of all connections) and `GET /inventory/os-templates` (the container templates on the storages that hold them). Both require `proxmox.inventory.read`. With a conditional decision a pool is decided as a resource of the new kind `pool`, which `IS_IN_POOL` and `IS_KIND` match, and an OS template as its storage.
- **The six self-service templates use the pickers.** Retiring no longer asks for the name: it comes with the pick and still ties the deletion to it.
- The 25 per-action templates keep their text fields: they document the inputs of the actions one to one.

## Capabilities

### New Capabilities

- `proxmox/scaffolder-fields`: the form fields and their options.

### Modified Capabilities

- `proxmox/software-templates`: the self-service templates pick instead of ask.
- `proxmox/inventory`: the two new routes.
- `proxmox/permission-rules`: the resource kind `pool`.

## Impact

- `@backstage-community/plugin-proxmox` (minor): eight `scaffolder-form-field` extensions; new dependency `@backstage/plugin-scaffolder-react`; the API of the plugin gains `getPools` and `getOsTemplates`. Installed with the plugin; nothing to wire in an app on the new frontend system.
- `@backstage-community/plugin-proxmox-backend` (minor): the two routes. The token of a connection needs `Pool.Audit` to list pools and `Datastore.Audit` to list templates; what it may not read is left out.
- `@backstage-community/plugin-proxmox-common` (minor): the types of the two lists, and `pool` as a resource kind. `@backstage-community/plugin-proxmox-node` (minor): `IS_KIND` accepts `pool`, `IS_IN_POOL` matches the pool itself.
- The fields read the inventory API, so they need the `proxmox.inventory.read` permission of the user and show what that user may see.
- No new permission: the new routes show less than the inventory already does, so they share its permission.
- Templates that use the fields need the frontend plugin in the app; the example self-service templates now do.
