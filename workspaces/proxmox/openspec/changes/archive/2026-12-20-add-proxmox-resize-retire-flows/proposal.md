# Proposal

## Why

The self-service templates cover the first day of a guest: "Request a virtual machine" and "Request a container". What comes after is still a ticket to the platform team: the machine turned out too small, or too large, or is no longer needed. The actions to change and delete a VM exist, a container cannot be resized through an action at all, and nothing protects a delete against a mistyped VMID.

## What Changes

- **New action `proxmox:update-container-config`**: changes cores, memory, swap, hostname, tags and description of a container; the counterpart of `proxmox:update-vm-config`. With an example template.
- **`proxmox:delete-vm` and `proxmox:delete-container` accept `expectedName`**: when given, a guest with another name is not deleted. Optional; without it they behave as before.
- **Four self-service templates**, next to the two requests:
  - "Resize a virtual machine" and "Resize a container": pick a size (small, medium, large), as in the requests.
  - "Retire a virtual machine" and "Retire a container": name the guest, confirm, and it is stopped if needed and deleted, with its backup jobs and HA configuration.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/actions`: the container configuration action, and the name check of the delete actions.
- `proxmox/software-templates`: the resize and retire templates.

## Impact

- `@backstage-community/plugin-proxmox-backend` (minor): one action (25 in all), one optional input on two actions, five templates. No change for existing templates.
- The connection needs `VM.Config.CPU`, `VM.Config.Memory` and `VM.Config.Options` on containers for the new action, as it does on VMs for `update-vm-config`.
- Disks are out of scope: Proxmox can only grow them, through another endpoint.
