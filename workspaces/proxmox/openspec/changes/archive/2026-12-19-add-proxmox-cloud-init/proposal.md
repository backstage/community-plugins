# Proposal

## Why

"Request a virtual machine" hands over a clone of a template in the right size. To log in, the requester still has to open Proxmox: to put a key on the machine, to give it a network, and to find out which address it got. Proxmox does all of that through cloud-init and the guest agent; the actions just do not reach it.

## What Changes

- **Cloud-init settings (action `proxmox:update-vm-config`):** new optional inputs for the user (`ciuser`), the public SSH keys (`sshKeys`), the network of the first interface (`ipconfig0`), DNS (`nameserver`, `searchdomain`), and for enabling the QEMU guest agent (`agent`). The action encodes the keys the way Proxmox wants them. No password input: action inputs are not a place for secrets.
- **New action `proxmox:wait-for-guest-addresses`:** waits until a virtual machine (through its guest agent) or a container reports an IP address, and returns the addresses. Read-only.
- **"Request a virtual machine" template:** asks for user, SSH keys and network, applies them with the size, and — when the machine is started and the requester asks for it — waits for the address and shows it in the result.
- Per-action example templates for the new action and the new inputs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/actions`: cloud-init inputs of the VM configuration action; the new waiting action.
- `proxmox/software-templates`: the virtual machine request sets up access and reports the address.

## Impact

- `@backstage-community/plugin-proxmox-backend` (minor): actions and example templates.
- Cloud-init only takes effect on a template that has a cloud-init drive and an image with cloud-init; the address needs the QEMU guest agent in the image. Both are properties of the Proxmox template, documented, not checked.
- The waiting action polls Proxmox every five seconds until its timeout (default five minutes).
