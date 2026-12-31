# Proposal

## Why

The Proxmox actions cover single operations, and the example templates expose them one by one for smoke tests. What a developer wants from a portal is one form: "I need a machine for my service." Today nothing shows how to build that from the actions, two pieces are missing for it (a virtual machine can be created empty but not cloned from a template, which is how machines are provisioned in practice; and no action reports the instance in the form the `proxmox.com/instance` annotation needs), and nothing connects the new machine to the component it belongs to.

## What Changes

- **New action `proxmox:clone-vm`:** clones a virtual machine or template to a new virtual machine, with an allocated or given VMID, as a linked or full clone, optionally onto another node, storage or pool.
- **Creating actions report the instance:** `proxmox:create-vm`, `proxmox:create-container` and `proxmox:clone-vm` return `instance`, the host and port of the Proxmox instance, next to the connection title.
- **Self-service templates:** two example templates, "Request a virtual machine" (clone a template, size it, optionally start it) and "Request a container" (create from an OS template in a chosen size). Each asks for the component the guest is for and its owner, and ends by rendering a `catalog-info.yaml` for that component with the `proxmox.com/instance` and `proxmox.com/vmid` annotations of the new guest, so that the component shows it on its "Proxmox" tab. The result links to the guest on the Proxmox page.
- **Per-action template** for `proxmox:clone-vm`, as for every other action.

Publishing the component to a repository and registering it depends on the source control system of the adopter; the templates carry these two steps as a commented block to fill in, and show the rendered `catalog-info.yaml` in their result.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/actions`: a new action to clone a virtual machine, and the creating actions report the instance.
- `proxmox/software-templates`: self-service templates that request a guest for a component.

## Impact

- `@backstage-community/plugin-proxmox-backend`: one new action, one new output field on three actions (minor).
- `@backstage-community/plugin-proxmox-node`: the client reports the host and port of its instance (minor).
- `examples/proxmox-templates`: `clone-vm.yaml`, and a `self-service` folder with two templates and a skeleton; registered in the dev `app-config.yaml`.
- Proxmox privileges for cloning: `VM.Clone` on the source, `VM.Allocate` on the target, `Datastore.AllocateSpace` on the storage; as for creating.
