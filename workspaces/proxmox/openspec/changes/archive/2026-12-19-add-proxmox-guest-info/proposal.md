# Proposal

## Why

The first thing people need from a virtual machine is its address, and the Proxmox views do not have it: the configuration shows MAC addresses and bridges, but the IP addresses are only known inside the guest. Proxmox can ask the QEMU guest agent, and it knows the interfaces of a container itself.

## What Changes

- **Guest information API (backend):** new read-only endpoints return what a running guest reports about itself: its network interfaces with their IP addresses and, for a virtual machine with the QEMU guest agent, its hostname, operating system and kernel. One endpoint per way a guest is addressed (by entity, as a member of an entity's group, by instance and id), with the access rules of the details next to it.
- **Honest about what is missing:** a stopped guest, a virtual machine without an enabled or running agent, and a connection that may not ask the agent are answered with an explanation instead of an error.
- **"Guest system" card (frontend):** the "Proxmox" tab and the guest page of the Proxmox page show hostname, operating system, kernel and a table of the interfaces with their addresses, or the explanation why there is nothing to show.
- **IP addresses on the entity card:** the Overview card of a running guest lists its addresses.

The information is read separately from the details and less often, because asking the agent is slow compared to everything else and must not hold up the status and the graphs.

## Capabilities

### New Capabilities

- `proxmox/guest-info`: what a virtual machine or container reports from the inside (network addresses, hostname, operating system), how the backend reads it, who may read it, and where the frontend shows it.

### Modified Capabilities

None.

## Impact

- `@backstage-community/plugin-proxmox-common`: new types for the guest information (minor).
- `@backstage-community/plugin-proxmox-backend`: a service and three `GET` routes (minor). Up to three more requests to Proxmox per read for a virtual machine, one for a container.
- `@backstage-community/plugin-proxmox`: new API client methods, the "Guest system" card and the addresses on the entity card (minor).
- Proxmox privileges: asking the guest agent needs `VM.Monitor` (Proxmox VE 8) or `VM.GuestAgent.Audit` (Proxmox VE 9) on the virtual machine; container interfaces need `VM.Audit`. Without them the card says so.
- Virtual machines need the QEMU guest agent installed and enabled; this is documented, not changed.
